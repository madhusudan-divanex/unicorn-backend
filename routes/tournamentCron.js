import cron from "node-cron";
import mongoose from "mongoose";
import Tournament from "../models/Tournament.js";
import JoinTournament from "../models/JoinTournament.js";
import WebsiteSetting from "../models/WebsiteSetting.js";
import MarketData from "../models/MarketData.js";
import { CRYPTO_PAIRS, FOREX_PAIRS, generateData, get24hChange, getFiveMinProfit, getProfit, OTC_PAIRS, STOCK_PAIRS } from "../helper/tradeHelper.js";
import User from "../models/User.js";
import { sendNotification } from "../helper/sendPush.js";
import JoinTrade from "../models/JoinTrade.js";

// Cron job runs every minute
let isRunning = false;
// cron.schedule('* * * * *', async () => {
//   const now = new Date();
// if (isRunning) return;
//   isRunning = true;
//   try {
//     // Activate pending tournaments whose start time has arrived
//     const activated = await Tournament.updateMany(
//       {
//         status: 'pending',
//         startTime: { $lte: now }
//       },
//       {
//         $set: { status: 'active' }
//       }
//     );

//     // Find tournaments that need to be marked completed
//     const tournamentsToComplete = await Tournament.find({
//       status: 'active',
//       endTime: { $lte: now }
//     });

//     // Mark them as completed
//     if (tournamentsToComplete.length > 0) {
//       const ids = tournamentsToComplete.map(t => t._id);

//       await Tournament.updateMany(
//         { _id: { $in: ids } },
//         { $set: { status: 'completed' } }
//       );
//       // Calculate results
//       await Promise.all(
//   tournamentsToComplete.map(t => calculateTournamentResults(t._id))
// );
//     }

//   } catch (err) {
//     console.error('[CRON] Error updating tournament statuses:', err);
//   } finally{
//     isRunning = false;
//   }
// });
cron.schedule("0 0 * * *", async () => {
  console.log("🔥 Running Daily Market Cron");

  try {
    let allSymbols = [...OTC_PAIRS, ...STOCK_PAIRS, ...CRYPTO_PAIRS, ...FOREX_PAIRS];

    let finalData = [];

    for (let symbol of allSymbols) {
      let marketType = "stock";

      if (symbol.startsWith("OTC")) marketType = "otc";
      else if (CRYPTO_PAIRS.includes(symbol)) marketType = "crypto";
      else if (FOREX_PAIRS.includes(symbol)) marketType = "forex";

      if (marketType === "otc") {
        const otc = get24hChange(symbol);

        if (!otc) continue;

        finalData.push({
          symbol,
          marketType,
          price: otc.price,
          change: otc.change,
          changePercent: otc.changePercent,
          profit: getProfit(otc.changePercent),
          fiveMinute: getFiveMinProfit(otc.changePercent)
        });

      } else {
        finalData.push({
          ...generateData(symbol, (Math.random() * 4 - 2)),
          marketType
        });
      }
    }

    console.log("Final data count:", finalData.length);

    if (finalData.length === 0) {
      console.log("❌ No data generated, skipping DB update");
      return;
    }

    const top20 = finalData

    await MarketData.deleteMany({});
    await MarketData.insertMany(top20);

    console.log("✅ Market data updated");

  } catch (err) {
    console.error("❌ Cron Error:", err);
  }
});
cron.schedule("0 9,12,15,18 * * *", async () => {
  // cron.schedule("* * * * *", async () => {

  console.log("Running personalised trade notification cron...");

  const users = await User.find({ fcmToken: { $exists: true } });

  // 👉 favourite pairs nikaalo
  const favData = await getUserFavouritePairs();
  // 👉 fast lookup bana lo
  const favMap = {};
  favData.forEach(item => {
    favMap[item._id.toString()] = item.favSymbol;
  });

  for (const user of users) {
    const fav = favMap[user._id.toString()];


    let title = "Market Update 📊";
    let body = "Check latest trading signals now!";

    if (fav) {
      title = "Your Favourite Pair 🚀";
      body = `${fav} is moving — don't miss the trade opportunity!`;
    }
    await Promise.all(
      users.map(user => sendNotification([user.fcmToken], title, body))
    );
  }
});
const getUserFavouritePairs = async () => {
  return await JoinTrade.aggregate([
    {
      $group: {
        _id: {
          userId: "$userId",
          tradePair: "$tradePair" // ✅ fix here
        },
        tradeCount: { $sum: 1 }
      }
    },
    {
      $sort: { tradeCount: -1 }
    },
    {
      $group: {
        _id: "$_id.userId",
        favSymbol: { $first: "$_id.tradePair" }, // ✅ fix here
        tradeCount: { $first: "$tradeCount" }
      }
    }
  ]);
};

async function calculateTournamentResults(tournamentId) {
  const tournament = await Tournament.findById(tournamentId);
  if (!tournament) {
    console.error(`❌ Tournament not found: ${tournamentId}`);
    return;
  }

  const prizeMap = new Map();
  for (const p of tournament.prizePosition) {
    prizeMap.set(p.rank, p.prize);
  }

  const participants = await JoinTournament.find({ tournamentId })
    .populate('userId')
    .sort({ tournamentWallet: -1, joinedAt: 1 }); // Handle ties

  for (let i = 0; i < participants.length; i++) {
    const join = participants[i];
    const currentRank = i + 1;
    join.rank = currentRank;

    const prize = prizeMap.get(currentRank) || 0;

    if (prize > 0) {
      join.prize = prize;
      join.status = 'win';
      if (join.userId) {
        const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 })
        const exchangeRate = Number(websiteData.dollerToInr) || process.env.USD_TO_INR
        const finalPrize = join.userId.currency === 'usd'
          ? prize
          : prize * exchangeRate;

        join.userId.liveAmount = (join.userId.liveAmount || 0) + finalPrize;

        await join.userId.save();
      }

    } else {
      join.prize = 0;
      join.status = 'loss';
    }

    await join.save();
  }

  console.log(`✅ Tournament ${tournamentId} results calculated and prizes distributed.`);
}
