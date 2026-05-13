import axios from "axios";
import { restClient } from '@polygon.io/client-js';
import { allowedTickers, generateHistoryCandles, get24hChange, getFiveMinProfit, getProfit, getStockLiveData, OTC_PAIRS, STOCK_PAIRS } from "../helper/tradeHelper.js";
import JoinTrade from "../models/JoinTrade.js";
import User from "../models/User.js";
import mongoose from "mongoose";
import CloseTrade from "../models/CloseTrade.js";
import WebsiteSetting from "../models/WebsiteSetting.js";
import { lastCandleMap } from "../routes/socket.js";
import { OTCCandle } from "../models/OtcCandle.js";
import MarketData from "../models/MarketData.js";
import Withdraw from "../models/Withdraw.js";


// ─── Polygon candle fetch ─────────────────────────────────────────────────────
async function fetchPolygonCandles(pair, intervalSeconds, fromDate, toDate, apiKey, target) {
  // ✅ FIX: Polygon v2 aggs endpoint milliseconds maangta hai, seconds nahi
  const fromMs = fromDate.getTime();
  const toMs = toDate.getTime();

  let multiplier;
  let timespan;

  if (intervalSeconds < 60) {
    multiplier = intervalSeconds;
    timespan = "second";
  } else if (intervalSeconds < 3600) {
    multiplier = intervalSeconds / 60;
    timespan = "minute";
  } else {
    multiplier = intervalSeconds / 3600;
    timespan = "hour";
  }

  const url = `https://api.polygon.io/v2/aggs/ticker/${pair}/range/${multiplier}/${timespan}/${fromMs}/${toMs}?adjusted=true&sort=asc&limit=${Math.min(target, 500)}&apiKey=${apiKey}`;

  const response = await axios.get(url, { timeout: 10000 });
  return response.data;
}

// ─── History endpoint ─────────────────────────────────────────────────────────
async function pastTradeController(req, res) {
  try {
    const {
      pair,
      before,
      count = 100,
      endDate = new Date().toISOString(),
    } = req.query;

    // ✅ FIX: `minutes` variable nahi tha — `timeframe` use karo
    const timeframe = parseInt(req.query.timeframe || req.query.minutes || 60);

    if (!pair) {
      return res.status(400).json({ error: 'Missing required query parameter: pair' });
    }

    // ── OTC pairs — deterministic generator ──
    // pastTradeController mein OTC block — count badha do
    if (pair.toUpperCase().startsWith('OTC')) {
      const tf = timeframe;
      const endTime = before ? parseInt(before) : Math.floor(Date.now() / 1000);

      // 7 din ka count — timeframe ke hisaab se automatic
      const SEVEN_DAYS_SEC = 7 * 24 * 60 * 60; // 604800
      const maxCandles = Math.floor(SEVEN_DAYS_SEC / tf);

      // User ne count diya ho to use karo, warna 7 din ka full data
      const requestedCount = parseInt(count) || maxCandles;
      const finalCount = Math.min(requestedCount, maxCandles);

      const candles = generateHistoryCandles({
        symbol: pair,
        timeframe: tf,
        endTime,
        count: finalCount,
      });

      return res.json({ pair, data: candles });
    }

    // ── Real pairs — Polygon API ──
    const apiKey = process.env.POLYGON_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Missing POLYGON_API_KEY in environment variables' });
    }

    const target = 500;

    // Fetch enough candles going backwards in time
    const toDate = before
      ? new Date((parseInt(before) - timeframe) * 1000) // 👈 shift back
      : new Date(endDate);
    const fromDate = new Date(toDate.getTime() - (timeframe * target * 1000));

    let allCandles = [];
    let currentTo = toDate;
    let attempts = 0;

    while (allCandles.length < target && attempts < 10) {
      const fromDate = new Date(currentTo.getTime() - (timeframe * target * 1000));

      const result = await fetchPolygonCandles(
        pair,
        timeframe,
        fromDate,
        currentTo,
        apiKey,
        target
      );

      const candles = result?.results || [];

      if (candles.length > 0) {
        allCandles = [...candles, ...allCandles];
      }

      // 👇 move further back in time
      currentTo = fromDate;
      attempts++;
    }

    if (allCandles.length === 0) {
      return res.status(200).json({ message: 'No candles found', data: [] });
    }

    // Deduplicate + sort
    const dedupedCandles = allCandles.slice(-target);

    // Enrich with DB close prices + build candle objects
    const times = dedupedCandles.map(c => Math.floor(c.t / 1000));

    const dbCandles = await CloseTrade.find({
      symbol: pair,
      time: { $in: times }
    }).lean();

    const dbMap = new Map(
      dbCandles.map(c => [c.time, c])
    );

    const candles = dedupedCandles.map(c => {
      const candleTime = Math.floor(c.t / 1000);
      const existing = dbMap.get(candleTime);

      if (existing) {
        return {
          time: candleTime,
          open: existing.open,
          high: existing.high,
          low: existing.low,
          close: existing.close,
        };
      }

      return {
        time: candleTime,
        open: c.o,
        high: c.h,
        low: c.l,
        close: c.c,
      };
    });

    const validCandles = candles.filter(Boolean);

    // ✅ FIX: Outlier filter — unrealistic prices hata do
    // (e.g. CloseTrade mein galat data stored hai to chart bigad jaata tha)
    if (validCandles.length > 3) {
      const closes = validCandles.map(c => c.close).sort((a, b) => a - b);
      const median = closes[Math.floor(closes.length / 2)];

      // ✅ Pehle sirf ±10% range rakho (pehle ±70% tha — bahut loose)
      const filtered = validCandles.filter(c =>
        c.close > median * 0.90 &&
        c.close < median * 1.10 &&
        c.open > median * 0.90 &&
        c.open < median * 1.10
      );

      return res.json({
        data: filtered.length > 5 ? filtered : validCandles,
        symbol: pair
      });
    }

    return res.json({ data: validCandles, symbol: pair });

  } catch (error) {
    console.error('Error in pastTradeController:', error?.response?.data || error.message || error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}


// ─── Market data ──────────────────────────────────────────────────────────────
async function getAllMarketData(req, res) {
  try {
    const { cursor, market, search } = req.query;

    // FIX: Guard against unsupported markets (e.g. "commodities" tab uses
    // static OTC data on the frontend and should never hit this endpoint).
    const SUPPORTED_MARKETS = ['stocks', 'crypto', 'fx'];
    if (!market || !SUPPORTED_MARKETS.includes(market)) {
      return res.status(200).json({
        allPair: { results: [] },
        nextCursor: null,
        success: true,
      });
    }

    const apiKey = process.env.POLYGON_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Missing POLYGON_API_KEY' });
    }

    // ── Step 1: Ticker list ──────────────────────────────────────────────────
    const baseUrl = 'https://api.polygon.io/v3/reference/tickers';
    let url = `${baseUrl}?market=${market}&active=true&order=asc&limit=10&sort=ticker`;
    if (cursor) url += `&cursor=${cursor}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    url += `&apiKey=${apiKey}`;

    const stocksRes = await axios.get(url);
    const data = stocksRes.data || {};
    const tickers = data?.results || [];

    if (!tickers.length) {
      return res.json({ allPair: { results: [] }, nextCursor: null, success: true });
    }

    // ── Step 2: Snapshot — different endpoint per market type ────────────────
    // stocks  → /v2/snapshot/locale/us/markets/stocks/tickers
    // crypto  → /v2/snapshot/locale/global/markets/crypto/tickers
    // fx      → /v2/snapshot/locale/global/markets/forex/tickers
    const snapshotEndpoints = {
      stocks: `https://api.polygon.io/v2/snapshot/locale/us/markets/stocks/tickers?apiKey=${apiKey}`,
      crypto: `https://api.polygon.io/v2/snapshot/locale/global/markets/crypto/tickers?apiKey=${apiKey}`,
      fx: `https://api.polygon.io/v2/snapshot/locale/global/markets/forex/tickers?apiKey=${apiKey}`,
    };

    const snapRes = await axios.get(snapshotEndpoints[market]);
    const snapshot = snapRes.data?.tickers || [];

    // ── Step 3: Build snapshot map keyed by ticker ───────────────────────────
    // FIX: Store the full snapshot object, not just a boolean presence flag.
    const liveMap = new Map();
    snapshot.forEach(s => {
      const hasPrice = (s.lastTrade?.p > 0) || (s.lastQuote?.P > 0) || (s.day?.c > 0);
      const hasVolume = s.day?.v > 0;
      if (hasPrice && hasVolume) {
        liveMap.set(s.ticker, s);
      }
    });

    // ── Step 4: Filter to live tickers AND merge snapshot data ───────────────
    // FIX: Previously only filtered. Now attaches live price/change to each ticker.
    const enrichedResults = tickers
      .filter(t => liveMap.has(t.ticker))
      .map(t => {
        const snap = liveMap.get(t.ticker);
        return {
          ...t,
          // Live price (prefer lastTrade, fall back to day close)
          lastPrice: snap.lastTrade?.p || snap.day?.c || 0,
          // 24h change — these come directly from the snapshot object
          todaysChange: snap.todaysChange ?? 0,
          todaysChangePerc: snap.todaysChangePerc ?? 0,
          // Volume for sorting/display
          volume: snap.day?.v ?? 0,
        };
      });

    return res.status(200).json({
      allPair: {
        ...data,
        results: enrichedResults,
      },
      nextCursor: data?.next_url
        ? new URL(data.next_url).searchParams.get('cursor')
        : null,
      success: true,
    });

  } catch (err) {
    console.error('❌ Error fetching market data:', err.response?.data || err.message);
    return res.status(200).json({
      error: 'Failed to fetch market data',
      message: err.response?.data?.error || err.message,
      success: false,
    });
  }
}
const getStaticMarketData = async (req, res) => {
  try {
    const { market, search, page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;

    // 🔹 Mix OTC + STOCK
    let allData = interleaveData(OTC_PAIRS, STOCK_PAIRS);

    // 🔹 Market filter
    if (market === "otc") {
      allData = allData.filter(item => item.startsWith("OTC"));
    } else if (market === "stock") {
      allData = allData.filter(item => !item.startsWith("OTC"));
    }

    // 🔍 SEARCH
    if (search) {
      const searchText = search.toLowerCase();
      allData = allData.filter(item =>
        item.toLowerCase().includes(searchText)
      );
    }

    const total = allData.length;

    // 🔹 Pagination
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedSymbols = allData.slice(startIndex, startIndex + limitNum);

    // ✅ 🔥 MAIN LOGIC (IMPORTANT)
    // 🔹 Split symbols
    const otcSymbols = paginatedSymbols.filter(s => s.startsWith("OTC"));
    const stockSymbols = paginatedSymbols.filter(s => !s.startsWith("OTC"));

    // 🟢 OTC
    const otcData = otcSymbols.map(symbol => {
      const otc = get24hChange(symbol);

      return {
        symbol,
        price: otc.price,
        change: otc.change,
        changePercent: otc.changePercent,
        profit: getProfit(otc.changePercent),
        fiveMinute: getFiveMinProfit(otc.changePercent)
      };
    });

    // 🔵 STOCK (REAL DATA)
    const stockData = await getStockLiveData(stockSymbols);

    // 🔥 FINAL MERGE (IMPORTANT ORDER MAINTAIN KARO)
    const finalData = paginatedSymbols.map(symbol => {

      // 🟢 OTC
      if (symbol.startsWith("OTC")) {
        return otcData.find(d => d.symbol === symbol);
      }

      // 🔵 STOCK
      const stock = stockData.find(d => d.symbol === symbol);

      // ✅ FIX: fallback
      if (!stock) {
        const fakeChange = (Math.random() * 2 - 1);

        return {
          symbol,
          price: +(Math.random() * 500).toFixed(2),
          change: +fakeChange.toFixed(2),
          changePercent: +fakeChange.toFixed(2),
          profit: getProfit(fakeChange),
          fiveMinute: getFiveMinProfit(fakeChange)
        };
      }

      return stock;
    });

    return res.status(200).json({
      success: true,
      data: finalData,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      }
    });

  } catch (err) {
    console.error('❌ Error:', err.message);

    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};
export const getMarketData = async (req, res) => {
  const {market,search}=req.query
  try {
    let filter={}
    if (market === "forex") {
      filter.marketType = "forex";
    } else if (market === "crypto") {
      filter.marketType = "crypto";
    } else if (market === "stocks") {
      filter.marketType = "stock";
    } else if (market === "commodities") {
      filter.marketType = "otc";
    }
    if(search){
      filter.symbol={$regex:search,$options:"i"}
    }
    const data = await MarketData.find(filter).sort({ updatedAt: -1 });

    return res.json({
      success: true,
      data
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// ─── Leaderboard ──────────────────────────────────────────────────────────────

async function getLeaderBoardController(req, res) {
  const userId = req.query.userId;

  try {
    const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 });
    const exchangeRate = Number(websiteData?.dollerToInr || process.env.USD_TO_INR || 87);

    const leaderboardRaw = await JoinTrade.aggregate([
      { $match: { status: 'win', walletUse: 'live' } },
      {
        $addFields: {
          convertedProfit: {
            $cond: [
              { $eq: ['$currency', 'inr'] },
              { $divide: ['$profit', exchangeRate] },
              '$profit'
            ]
          }
        }
      },
      {
        $group: {
          _id: '$userId',
          totalProfit: { $sum: '$convertedProfit' },
          tradeCount: { $sum: 1 }
        }
      },
      { $sort: { totalProfit: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$user._id',
          name: '$user.nickName',
          email: '$user.email',
          photo: '$user.photo',
          country: '$user.country',
          totalProfit: 1,
          tradeCount: 1
        }
      }
    ]);

    const leaderboard = leaderboardRaw.map((user, index) => ({
      ...user,
      position: index + 1
    }));

    let currentUser = null;

    if (userId) {
      const rankedUsers = await JoinTrade.aggregate([
        { $match: { status: 'win', walletUse: 'live' } },
        {
          $addFields: {
            convertedProfit: {
              $cond: [
                { $eq: ['$currency', 'inr'] },
                { $divide: ['$profit', exchangeRate] },
                '$profit'
              ]
            }
          }
        },
        {
          $group: {
            _id: '$userId',
            totalProfit: { $sum: '$convertedProfit' },
            tradeCount: { $sum: 1 }
          }
        },
        { $sort: { totalProfit: -1 } }
      ]);

      const userIndex = rankedUsers.findIndex(u => u._id.toString() === userId);
      if (userIndex !== -1) {
        const userStats = rankedUsers[userIndex];
        const userDetails = await User.findById(userId).select('nickName email photo');
        if (userDetails) {
          currentUser = {
            userId: userDetails._id,
            name: userDetails.nickName,
            email: userDetails.email,
            photo: userDetails.photo,
            totalProfit: userStats.totalProfit,
            tradeCount: userStats.tradeCount,
            position: userIndex + 1
          };
        }
      }
    }

    return res.status(200).json({
      success: true,
      leaderboard: leaderboard.slice(0, 20),
      currentUser
    });

  } catch (error) {
    console.error("leaderboard", error);
    return res.status(500).json({ success: false, message: error.message });
  }
}


// ─── Leaderboard user detail ──────────────────────────────────────────────────
async function getLeaderBoardDataController(req, res) {
  const id = req.params.id;
  try {
    const findUser = await User.findById(id).select('-password');
    if (!findUser) {
      return res.status(200).json({ message: "user not found", success: false });
    }

    const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 });
    const exchangeRate = Number(websiteData?.dollerToInr || process.env.USD_TO_INR || 87);

    const usersTrade = await JoinTrade.countDocuments({ userId: id });
    const profitableTrade = await JoinTrade.countDocuments({ userId: id, status: 'win' });

    const userStats = await JoinTrade.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(id) } },
      {
        $addFields: {
          convertedProfit: {
            $cond: [
              { $eq: ['$currency', 'inr'] },
              { $divide: ['$profit', exchangeRate] },
              '$profit'
            ]
          },
          convertedAmount: {
            $cond: [
              { $eq: ['$currency', 'inr'] },
              { $divide: ['$amount', exchangeRate] },
              '$amount'
            ]
          }
        }
      },
      {
        $group: {
          _id: '$userId',
          minAmount: { $min: '$convertedAmount' },
          maxAmount: { $max: '$convertedAmount' },
          totalProfit: { $sum: '$convertedProfit' },
          averageProfit: { $avg: '$convertedProfit' },
          totalTrades: { $sum: 1 }
        }
      }
    ]);

    return res.status(200).json({
      message: 'data fetch',
      success: true,
      data: {
        user: findUser,
        stats: userStats[0] || {},
        profitableTrade,
        usersTrade
      }
    });

  } catch (error) {
    return res.status(200).json({ message: error.message, success: false });
  }
}
function interleaveData(otc, stocks) {
  const result = [];
  let i = 0, j = 0;

  while (i < otc.length || j < stocks.length) {
    if (i < otc.length) result.push(otc[i++]);
    if (i < otc.length) result.push(otc[i++]);
    if (j < stocks.length) result.push(stocks[j++]);
  }

  return result;
}
async function platFormStatus(req, res) {
  try {
    const websiteData=await WebsiteSetting.findOne().sort({createdAt:-1})
    const exchangeRate =websiteData?.dollerToInr || 83; // example: 1 USD = 83 INR (dynamic bhi le sakte ho)

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // 🔹 Withdraw (today)
    const withdraws = await Withdraw.find({
      createdAt: { $gte: startOfDay, $lte: endOfDay },status:"complete"
    });

    // 🔹 USD conversion
    const totalWithdrawUSD = withdraws.reduce((sum, item) => {
      let amount = item.amount || 0;

      if (item.currency && item.currency.toLowerCase() !== "usd") {
        amount = amount / exchangeRate;
      }

      return sum + amount;
    }, 0);

    // 🔹 Trades
    const totalTrades = await JoinTrade.find({
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    });

    const winTrades = await JoinTrade.find({
      status: "win",
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    });

    const lossTrades = await JoinTrade.find({
      status: "loss",
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    });

    return res.status(200).json({data:{
      totalPayout: totalWithdrawUSD.toFixed(2),
      totalTrades: totalTrades.length,
      winTrades: winTrades.length,
      lossTrades: lossTrades.length,
    },
      success: true
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message,
      success: false
    });
  }
}
export { pastTradeController, getAllMarketData, getLeaderBoardController, getLeaderBoardDataController, getStaticMarketData ,platFormStatus};