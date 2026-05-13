import cron from "node-cron";
import fetch from "node-fetch";
import JoinTrade from "../models/JoinTrade.js";
import User from "../models/User.js";
import { io } from "../index.js"; // adjust path to where your index.js is
import { getDemoUserSocketId, getUserSocketId, lastEmittedCandleTimes, newLastCandle, } from "./socket.js";
import JoinTradeDemo from "../models/DemoTrade.js";
import Admin from "../models/Admin.js";
import CloseTrade from "../models/CloseTrade.js";
import { trade } from "./trade.js";
import Tournament from "../models/Tournament.js";
import JoinTournament from "../models/JoinTournament.js";
import WebsiteSetting from "../models/WebsiteSetting.js";
import Level from "../models/Level.js";
import Order from "../models/Order.js";
import BidMarker from "../models/BidMarker.js";
import { OTCCandle } from "../models/OtcCandle.js";
import { buildManipulatedCandle, emitTradeActivity } from "../helper/tradeHelper.js";

const POLYGON_API_KEY = "0j1Ywd_6fd2G5ERFwA8YNiDibkVp28PZ";

let isProcessingTrades = false
cron.schedule("* * * * *", async () => {
  console.log("🔁 Running trade result cron...");
  if (isProcessingTrades) return;
  isProcessingTrades = true;
  try {
    const now = new Date();

    // 1. Get all pending trades whose endTime has passed
    const activeTrades = await JoinTrade.find({
      status: "pending",
      endTime: { $lte: now },
    }).sort({ createdAt: -1 });

    if (activeTrades.length == 0) {
      // console.log("⛔ No pending trades to process.");
      return;
    }

    // 2. Group trades by tradePair
    const groupedTrades = {};
    const userIds = new Set();
    const symbolSet = new Set();

    for (const trade of activeTrades) {
      const symbol = trade.tradePair;
      if (!groupedTrades[symbol]) groupedTrades[symbol] = [];
      groupedTrades[symbol].push(trade);
      userIds.add(trade.userId.toString());
      symbolSet.add(symbol);
    }

    // 3. Pre-fetch Users, Levels, Website Settings, Tournaments
    const [usersArr, websiteData] = await Promise.all([
      User.find({ _id: { $in: Array.from(userIds) } }),
      WebsiteSetting.findOne().sort({ createdAt: -1 }),
    ]);

    const usersMap = {};
    const levelIds = new Set();

    for (const user of usersArr) {
      usersMap[user._id.toString()] = user;
      if (user.levelId) levelIds.add(user.levelId.toString());
    }

    const levelsArr = await Level.find({ _id: { $in: Array.from(levelIds) } });
    const levelsMap = {};
    for (const lvl of levelsArr) levelsMap[lvl._id.toString()] = lvl;

    // const tournamentsArr = await JoinTournament.find({
    //   userId: { $in: Array.from(userIds) },
    // }).populate({
    //   path: "tournamentId",
    //   match: { status: "active" },
    // });

    // const tournamentsMap = {};
    // for (const t of tournamentsArr) {
    //   if (!tournamentsMap[t.userId]) tournamentsMap[t.userId] = [];
    //   tournamentsMap[t.userId].push(t);
    // }

    const exchangeRate = Number(websiteData?.dollerToInr) || Number(process.env.USD_TO_INR) || 80;

    // 4. Process each symbol group
    for (const symbol of symbolSet) {
      const trades = groupedTrades[symbol];
      let downAmount = 0, upAmount = 0;


      for (const trade of trades) {
        const amt = Number(trade.amount);
        if (trade.walletUse === "live") {
          let amtInUSD = trade.currency === "inr" ? amt / exchangeRate : amt;  // Convert INR to USD

          if (trade.type === "DOWN") downAmount += amtInUSD;
          if (trade.type === "UP") upAmount += amtInUSD;
        }
      }

      const openPrice = trades[0].openPrice;
      const winningDirection = downAmount >= upAmount ? "UP" : "DOWN";
      const resultPayload = {};
      // 5. Process each trade
      for (const trade of trades) {
        const amount = Number(trade.amount);
        const isWin = trade.type === winningDirection;
        const uid = trade.userId.toString();

        const user = usersMap[uid];
        if (!user) continue;

        const level = levelsMap[user.levelId?.toString()];
        const profitPercent = level?.rateOfReturn || websiteData?.profitPercent || 50;
        const profit = isWin ? (amount * profitPercent) / 100 : 0;
        const totalGain = Number((amount + profit).toFixed(2));

        trade.status = isWin ? "win" : "loss";
        trade.profit = profit;

        // Update user's balance
        if (trade.walletUse === "live") {
          const converted = convertToUserCurrency(totalGain, trade.currency, user.currency, exchangeRate);
          if (isWin) {
            user.liveAmount += converted;
          }

          // const tList = tournamentsMap[uid] || [];
          // for (const t of tList) {
          //   const tGain = trade.currency === 'inr' ? totalGain / exchangeRate : totalGain;
          //   t.tournamentWallet += tGain;
          //   await t.save(); // ✅ Consider batching later for better perf
          // }
        } else if (trade.walletUse === "demo" && isWin) {
          user.demoAmount += totalGain;
        }

        await Promise.all([
          trade.save(),
          user.save(),
        ]);
        if (trade.walletUse == "live") {
          console.log("Emit for trade:", trade._id);
          emitTradeActivity(io, {
            user: user?.nickName || `#${uid.slice(-6)}`,
            amount,
            currency: user.currency,
            symbol: symbol,
            type: trade.type,
            result: isWin ? "WIN" : "LOSS",
            profit: profit,
            time: Date.now()
          });
        }
        if (!resultPayload[uid]) resultPayload[uid] = [];

        resultPayload[uid].push({
          tradeId: trade._id,
          userId: trade.userId,
          tradePair: symbol,
          direction: trade.type,
          result: trade.status,
          profit: trade.profit,
          openPrice: trade.openPrice,
          tradeTime: trade.tradeTime
        });

        // console.log(`✅ Processed trade for UID: ${uid}`);
      }
      // 6. Create/Emit CloseTrade candle — MANIPULATED (direction guaranteed)
      const lastTrade = trades[trades.length - 1];
      const lastEmittedTime = lastEmittedCandleTimes.get(symbol) || 0;
      const newCandleTime = lastEmittedTime + (symbol?.startsWith('OTC') ? 1 : 60);

      if (lastTrade && winningDirection && lastTrade.tradeTime && newCandleTime > lastEmittedTime) {
        const isExist = await CloseTrade.findOne({
          time: lastTrade.tradeTime,
          symbol: lastTrade.tradePair,
        });

        if (!isExist) {
          const openPrice = Number(lastTrade.openPrice);
          const closeData = buildManipulatedCandle({
            symbol,
            openPrice,
            winningDirection,
            candleTime: newCandleTime,
          });

          await CloseTrade.create(closeData);
          await JoinTrade.updateMany({ _id: { $in: trades.map(t => t._id) } }, {
            $set: {
              closingDate: new Date(),
              closingData: closeData
            }
          });

          lastEmittedCandleTimes.set(symbol, newCandleTime);

          // ✅ FIX: OTC engine ka next tick ~1s mein aayega
          // Hum 1.5s baad emit karo — manipulated candle LAST rahega
          // Chart freeze nahi hoga kyunki OTC ticks normal chalte rahenge
          // Sirf last candle override hoga
          setTimeout(() => {
            io.to(symbol).emit("tick", closeData);
            console.log(`📉 [DELAYED] Manipulated candle for ${symbol} → ${winningDirection} | open: ${closeData.open} close: ${closeData.close}`);
          }, 1500);
        }
      }

      // 7. Emit trade results
      console.log("result pay load", resultPayload)
      for (const uid in resultPayload) {
        const socketId = getUserSocketId(uid);
        console.log("socket id", socketId)
        if (socketId) {
          io.to(socketId).emit("tradeResult", {
            tradePair: symbol,
            direction: winningDirection,
            openPrice,
            results: resultPayload[uid],
          });
          console.log(`📤 Emitted trade result to UID: ${uid}`);
        }
      }
    }

  } catch (error) {
    console.error("❌ Error in liveResult():", error);
  } finally {
    isProcessingTrades = false
  }
})

async function demoResult() {
  // console.log("demo cron running")
  const now = Date.now();
  const activeTrades = await JoinTradeDemo.find({
    status: "pending",
    endTime: { $lte: now },
  }).sort({ createdAt: -1 });

  const groupedTrades = {};
  const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 })
  for (const trade of activeTrades) {
    const symbol = trade.tradePair;
    if (!groupedTrades[symbol]) groupedTrades[symbol] = [];
    groupedTrades[symbol].push(trade);
  }
  const exchangeRate = Number(websiteData?.dollerToInr) || Number(process.env.USD_TO_INR) || 80;

  for (const symbol in groupedTrades) {
    const trades = groupedTrades[symbol];
    let downAmount = 0;
    let upAmount = 0;

    for (const trade of trades) {
      const amt = Number(trade.amount);
      if (trade.walletUse === "live") {
        let amtInUSD = trade.currency === "inr" ? amt / exchangeRate : amt;  // Convert INR to USD

        if (trade.type === "DOWN") downAmount += amtInUSD;
        if (trade.type === "UP") upAmount += amtInUSD;
      }
    }

    const openPrice = trades[0].openPrice;
    const winningDirection = downAmount >= upAmount ? "UP" : "DOWN";
    const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 })
    const profitPercent = websiteData?.profitPercent || 2;
    for (const trade of trades) {
      const isWin = trade.type === winningDirection;
      trade.status = isWin ? "win" : "loss";
      trade.profit = isWin ? (trade.amount * profitPercent) / 100 : 0;
      await trade.save();
      const socketId = getDemoUserSocketId(trade.userId);
      if (socketId) {
        io.to(socketId).emit("demoTradeResult", {
          tradePair: symbol,
          direction: winningDirection,
          openPrice,
          results: [
            {
              tradeId: trade._id,
              userId: trade.userId,
              amount: trade.amount,
              result: trade.status,
              profit: trade.profit,
              direction: trade.type,
              tradeTime: trade.tradeTime
            },
          ],
        });
        console.log(`📤 Emitted trade results to user ${trade.userId} for ${symbol}`);
      }
    }
  }
};






cron.schedule("* * * * *", async () => {
  console.log("🔁 Running trade result cron...");

  try {
    const now = new Date();

    // 1. Get all pending trades whose endTime has passed
    const activeTrades = await Order.find({
      status: "active",
      endTime: { $lte: now },
    }).sort({ createdAt: -1 });

    if (activeTrades.length == 0) {
      console.log("⛔ No pending trades to process.");
      return;
    }

    // 2. Group trades by tradePair
    const groupedTrades = {};
    const userIds = new Set();
    const symbolSet = new Set();

    for (const trade of activeTrades) {
      const symbol = trade.tradePair;
      if (!groupedTrades[symbol]) groupedTrades[symbol] = [];
      groupedTrades[symbol].push(trade);
      userIds.add(trade.userId.toString());
      symbolSet.add(symbol);
    }

    // 3. Pre-fetch Users, Levels, Website Settings, Tournaments
    const [usersArr, websiteData] = await Promise.all([
      User.find({ _id: { $in: Array.from(userIds) } }),
      WebsiteSetting.findOne().sort({ createdAt: -1 }),
    ]);

    const usersMap = {};
    const levelIds = new Set();

    for (const user of usersArr) {
      usersMap[user._id.toString()] = user;
      if (user.levelId) levelIds.add(user.levelId.toString());
    }

    const levelsArr = await Level.find({ _id: { $in: Array.from(levelIds) } });
    const levelsMap = {};
    for (const lvl of levelsArr) levelsMap[lvl._id.toString()] = lvl;

    // const tournamentsArr = await JoinTournament.find({
    //   userId: { $in: Array.from(userIds) },
    // }).populate({
    //   path: "tournamentId",
    //   match: { status: "active" },
    // });

    // const tournamentsMap = {};
    // for (const t of tournamentsArr) {
    //   if (!tournamentsMap[t.userId]) tournamentsMap[t.userId] = [];
    //   tournamentsMap[t.userId].push(t);
    // }

    const exchangeRate = Number(websiteData?.dollerToInr) || Number(process.env.USD_TO_INR) || 80;

    // 4. Process each symbol group
    for (const symbol of symbolSet) {
      const trades = groupedTrades[symbol];
      let downAmount = 0, upAmount = 0;
      for (const trade of trades) {
        const amt = Number(trade.amount);
        if (trade.walletUse === "live") {
          let amtInUSD = trade.currency === "inr" ? amt / exchangeRate : amt;  // Convert INR to USD

          if (trade.type === "DOWN") downAmount += amtInUSD;
          if (trade.type === "UP") upAmount += amtInUSD;
        }
      }

      const openPrice = trades[0].openPrice;
      const winningDirection = downAmount >= upAmount ? "UP" : "DOWN";
      const resultPayload = {};

      // 5. Process each trade
      for (const trade of trades) {
        const amount = Number(trade.amount);
        const isWin = trade.type === winningDirection;
        const uid = trade.userId.toString();

        const user = usersMap[uid];
        if (!user) continue;

        const level = levelsMap[user.levelId?.toString()];
        const profitPercent = level?.rateOfReturn || websiteData?.profitPercent || 50;
        const profit = isWin ? (amount * profitPercent) / 100 : 0;
        const totalGain = Number((amount + profit).toFixed(2));

        // trade.status = isWin ? "win" : "loss";
        trade.profit = Number(trade.profit || 0) + profit;

        // Update user's balance
        if (trade.walletUse === "live") {
          const converted = convertToUserCurrency(totalGain, trade.currency, user.currency, exchangeRate);
          if (isWin) {
            user.liveAmount += converted;
          }

          // const tList = tournamentsMap[uid] || [];
          // for (const t of tList) {
          //   const tGain = trade.currency === 'inr' ? totalGain / exchangeRate : totalGain;
          //   t.tournamentWallet += tGain;
          //   await t.save(); 
          // }
        } else if (trade.walletUse === "demo" && isWin) {
          user.demoAmount += totalGain;
        }

        await trade.save();
        await user.save();
        // After await user.save(); and await trade.save();


        const canTrade = hasSufficientBalance(user, trade, exchangeRate);

        if (canTrade) {
          const newEndTime = new Date(Date.now() + 120 * 1000); // 120 seconds from now

          // Deduct amount from user wallet
          let amountToDeduct = Number(trade.amount);
          if (user.currency !== trade.currency) {
            if (user.currency === "inr" && trade.currency === "usd") {
              amountToDeduct *= exchangeRate;
            } else if (user.currency === "usd" && trade.currency === "inr") {
              amountToDeduct /= exchangeRate;
            }
          }

          if (trade.walletUse === "live") {
            user.liveAmount -= amountToDeduct;
          } else {
            user.demoAmount -= amountToDeduct;
          }

          // Update trade for next cycle
          trade.endTime = newEndTime;
          trade.reOrder = trade.reOrder + 1
          trade.tradeTime = new Date(); // Start time
          trade.status = "active";

          await user.save();
          await trade.save();

          console.log(`🔁 Auto-trade reinitiated for user ${user._id}`);
        } else {
          // Not enough balance, mark trade closed
          trade.status = "closed";
          await trade.save();

          console.log(`❌ Auto-trade closed due to insufficient balance for user ${user._id}`);
        }



        // if (!resultPayload[uid]) resultPayload[uid] = [];

        // resultPayload[uid].push({
        //   tradeId: trade._id,
        //   userId: trade.userId,
        //   tradePair: symbol,
        //   direction: trade.type,
        //   result: trade.status,
        //   profit: trade.profit,
        //   openPrice: trade.openPrice,
        //   tradeTime: trade.tradeTime
        // });

        // console.log(`✅ Processed trade for UID: ${uid}`);
      }

      // 6. Create/Emit CloseTrade candle
      const lastTrade = trades[trades.length - 1];
      const lastEmittedTime = lastEmittedCandleTimes.get(symbol) || 0;
      const newCandleTime = lastEmittedTime + (symbol?.startsWith('OTC') ? 1 : 60);

      if (lastTrade && winningDirection && lastTrade.tradeTime && newCandleTime > lastEmittedTime) {
        const isExist = await CloseTrade.findOne({
          time: lastTrade.tradeTime,
          symbol: lastTrade.tradePair,
        });

        if (!isExist) {
          const closeData = {
            time: newCandleTime,
            symbol,
            open: Number((Number(lastTrade.openPrice) + (winningDirection === 'UP' ? 0.01 : -0.01)).toFixed(2)),
            high: Number((Number(lastTrade.high) + (winningDirection === 'UP' ? 0.01 : -0.01)).toFixed(2)),
            low: Number((Number(lastTrade.low) - 0.01).toFixed(2)),
            close: Number((Number(lastTrade.close) + (winningDirection === 'UP' ? 0.1 : -0.01)).toFixed(2))
          };

          // await CloseTrade.create(closeData);
          await Order.updateMany({ _id: { $in: trades.map(t => t._id) } }, {
            $set: {
              closingDate: new Date(),
              closingData: closeData
            }
          });

          // if (candle.symbol === symbol) {
          //   io.emit("candle", closeData);
          //   lastEmittedCandleTimes.set(symbol, newCandleTime);
          // }

          console.log(`📉 Emitted close candle for ${symbol}`);
        }
      }


    }

  } catch (error) {
    console.error("❌ Error in liveResult():", error);
  }
})

cron.schedule("* * * * *", async () => {
  try {
    const bidData = await BidMarker.find()
      .populate({
        path: "tradeId",
        match: { status: { $ne: "pending" } }
      });

    const idsToDelete = bidData
      .filter(item => item.tradeId !== null)
      .map(item => item._id);

    if (idsToDelete.length > 0) {
      await BidMarker.deleteMany({ _id: { $in: idsToDelete } });
    }

  } catch (error) {
    console.error(error);
  }
});
cron.schedule("*/20 * * * *", async () => {

  const oneHoursAgo = new Date(Date.now() - 1 * 60 * 60 * 1000); // 1 hour ago

  const otcDel = await OTCCandle.deleteMany({
    createdAt: { $lt: oneHoursAgo }
  });
  if (otcDel) {
    console.log(otcDel)
  }

});
function hasSufficientBalance(user, trade, exchangeRate) {
  const tradeAmount = Number(trade.amount);

  let userBalance = 0;
  if (trade.walletUse === "live") {
    userBalance = user.liveAmount;
  } else if (trade.walletUse === "demo") {
    userBalance = user.demoAmount;
  }

  // Convert balance if currencies differ
  if (user.currency !== trade.currency) {
    if (user.currency === "inr" && trade.currency === "usd") {
      // Convert user balance INR -> USD
      userBalance = userBalance / exchangeRate;
    } else if (user.currency === "usd" && trade.currency === "inr") {
      // Convert user balance USD -> INR
      userBalance = userBalance * exchangeRate;
    }
  }

  return userBalance >= tradeAmount;
}


// console.log("🕐 Trade result cron scheduled every minute");
export { demoResult };
function convertToUserCurrency(amount, fromCurrency, toCurrency, rate = 87) {
  if (fromCurrency === toCurrency) return amount;
  if (fromCurrency === 'inr' && toCurrency === 'usd') return amount / rate;
  if (fromCurrency === 'usd' && toCurrency === 'inr') return amount * rate;
  return amount; // default fallback
}

