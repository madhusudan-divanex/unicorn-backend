// import { lastTickTimeMap } from "../routes/socket.js";

// ─── Helpers (same as socket.js) ─────────────────────────────────────────────
function seededRandom(seed) {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

function pairHash(symbol) {
  let hash = 5381;
  for (let i = 0; i < symbol.length; i++) {
    hash = (hash * 33) ^ symbol.charCodeAt(i);
  }
  return Math.abs(hash);
}

export const BASE_PRICES = {
  'OTCEUR/USD': 1.0850, 'OTCGBP/USD': 1.2650, 'OTCUSD/JPY': 149.50,
  'OTCAUD/USD': 0.6450, 'OTCUSD/CAD': 1.3650, 'OTCUSD/CHF': 0.8950,
  'OTCNZD/USD': 0.5950, 'OTCEUR/GBP': 0.8580, 'OTCEUR/JPY': 162.30,
  'OTCGBP/JPY': 189.20, 'OTCAUD/JPY': 96.50, 'OTCAUD/NZD': 1.0850,
  'OTCCHF/JPY': 167.20, 'OTCEUR/CHF': 0.9700, 'OTCAUD/CAD': 0.8810,
  'OTCNZD/JPY': 89.30, 'OTCCAD/CHF': 0.6550, 'OTCUSD/MXN': 17.150,
  'OTCUSD/BRL': 4.9700, 'OTCUSD/RUB': 92.500, 'OTCZAR/USD': 0.0536,
  'OTCUSD/CNH': 7.2400, 'OTCUSD/COP': 3950.0, 'OTCUSD/ARS': 850.00,
  'OTCUSD/MYR': 4.6500, 'OTCUSD/VND': 24500.0, 'OTCCHF/NOK': 11.850,
  'OTCUSD/CLP': 950.00, 'OTCQAR/CNY': 1.9500, 'OTCNGN/USD': 0.65,
  'OTCAED/CNY': 1.9300, 'OTCBHD/CNY': 18.800, 'OTCYER/USD': 0.400,
};
export const STOCK_PAIRS = [
  "AAPL",   // Apple
  "TSLA",   // Tesla
  "NVDA",   // Nvidia
  "MSFT",   // Microsoft
  "AMZN",   // Amazon
  "META",   // Meta
  "GOOGL",  // Google
  "NFLX",   // Netflix
  "AMD",    // AMD
  "INTC",   // Intel
  "XOM",    // ExxonMobil
  "JPM",    // JPMorgan
  "BA",     // Boeing
  "UBER",   // Uber
  "PLTR"    // Palantir
];
export const OTC_PAIRS = [
  'OTCEUR/USD', 'OTCGBP/USD', 'OTCUSD/JPY',
  'OTCAUD/USD', 'OTCUSD/CAD', 'OTCUSD/CHF',
  'OTCNZD/USD', 'OTCEUR/GBP', 'OTCEUR/JPY',
  'OTCGBP/JPY', 'OTCAUD/JPY', 'OTCAUD/NZD',
  'OTCCHF/JPY', 'OTCEUR/CHF', 'OTCAUD/CAD',
  'OTCNZD/JPY', 'OTCCAD/CHF', 'OTCUSD/MXN',
  'OTCUSD/BRL', 'OTCUSD/RUB', 'OTCZAR/USD',
  'OTCUSD/CNH', 'OTCUSD/COP', 'OTCUSD/ARS',
  'OTCUSD/MYR', 'OTCUSD/VND', 'OTCCHF/NOK',
  'OTCUSD/CLP', 'OTCQAR/CNY', 'OTCNGN/USD',
  'OTCAED/CNY', 'OTCBHD/CNY', 'OTCYER/USD',
];
export const CRYPTO_PAIRS = [
  "BTCUSDT",
  "ETHUSDT",
  "BNBUSDT",
  "SOLUSDT",
  "XRPUSDT",
  "ADAUSDT",
  "DOGEUSDT",
  "MATICUSDT",
  "LTCUSDT",
  "DOTUSDT",
  "TRXUSDT",
  "AVAXUSDT"
];

export const FOREX_PAIRS = [
  "EURUSD",
  "GBPUSD",
  "USDJPY",
  "AUDUSD",
  "USDCAD",
  "USDCHF",
  "NZDUSD",
  "EURGBP",
  "EURJPY",
  "GBPJPY"
];
function getBasePrice(symbol) {
  return BASE_PRICES[symbol.toUpperCase()] || 1.0;
}

function getPriceScale(symbol) {
  const base = getBasePrice(symbol);

  if (base > 1000) return base * 0.0005;   // 🔥 HIGH VALUE FIX
  if (base > 100) return base * 0.0002;

  const s = symbol.toUpperCase();

  if (s.includes('JPY')) return 0.05;
  if (s.includes('BRL') || s.includes('MXN') || s.includes('MYR') ||
    s.includes('CNH') || s.includes('CNY') || s.includes('ZAR')) return 0.005;

  return 0.0008;
}

// ─── OPTIMIZED: Puri price history ek baar compute karo, cache karo ──────────
// Day boundary cross hone pe bhi seamless continuity milegi
const priceCache = new Map(); // key: "SYMBOL_dayStart" → Float32Array

// ─── Cold start ko fix karo — epoch se nahi, sirf 7 din pehle se walk karo ───
function buildDayCache(symbol, dayStart) {
  const cacheKey = `${symbol}_${dayStart}`;
  if (priceCache.has(cacheKey)) return priceCache.get(cacheKey);

  const hash = pairHash(symbol);
  const scale = getPriceScale(symbol);
  const base = getBasePrice(symbol);

  let startPrice;
  const prevDayStart = dayStart - 86400;
  const prevKey = `${symbol}_${prevDayStart}`;

  if (priceCache.has(prevKey)) {
    const prev = priceCache.get(prevKey);
    startPrice = prev[prev.length - 1];
  } else {
    // ✅ FIX: Epoch se nahi — sirf 7 din pehle se walk karo
    // Aur base price ke aaspaas ±5% mein clamp karo
    const walkStart = dayStart - 7 * 86400;
    let p = base; // ← base price se shuru karo, kisi random value se nahi
    for (let t = walkStart; t < dayStart; t++) {
      const seed = hash + t * 0.001;
      p += (seededRandom(seed) - 0.488) * scale;
      // ✅ CRITICAL: Tight clamp — base ke ±10% ke bahar jaane mat do
      p = Math.max(base * 0.90, Math.min(base * 1.10, p));
    }
    startPrice = p;
  }

  const prices = new Float64Array(86401);
  prices[0] = startPrice;
  for (let s = 1; s <= 86400; s++) {
    const t = dayStart + s - 1;
    const seed = hash + t * 0.001;
    let next = prices[s - 1] + (seededRandom(seed) - 0.488) * scale;
    // ✅ CRITICAL: Har second clamp karo — drift rokne ke liye
    next = Math.max(base * 0.90, Math.min(base * 1.10, next));
    prices[s] = next;
  }

  priceCache.set(cacheKey, prices);

  if (priceCache.size > 10) {
    const oldest = priceCache.keys().next().value;
    priceCache.delete(oldest);
  }

  return prices;
}

// Kisi bhi unix second ka price — day boundary seamless
function getPriceAtSecond(symbol, targetSec) {
  const dayStart = Math.floor(targetSec / 86400) * 86400;
  const secondIdx = targetSec - dayStart; // 0..86399
  const prices = buildDayCache(symbol, dayStart);
  return prices[secondIdx];
}

// ─── Allowed tickers ──────────────────────────────────────────────────────────
const allowedTickers = [
  "AXP", "BA", "MCD", "MSFT", "META", "INTC",
  "JNJ", "PFE", "NI225", "XJO", "DJI", "PX1", "FTSE", "IBEX",
];

// ─── History candle generator — 7 days support ───────────────────────────────
/**
 * Generates historical candles for OTC pairs.
 * Ab 7 din ka data bhi seamlessly generate hoga — day boundary pe koi jump nahi.
 *
 * @param {string} symbol     - e.g. "OTCEUR/USD"
 * @param {number} timeframe  - candle size in seconds (5, 15, 30, 60, 300…)
 * @param {number} endTime    - unix seconds — last candle ends here
 * @param {number} count      - how many candles to return
 *                              7 din = 7*86400/timeframe
 *                              e.g. 1M timeframe → 7*1440 = 10080 candles
 *                              Tip: frontend par max 500-1000 hi dikhao
 */
function generateHistoryCandles({ symbol, timeframe, endTime, count = 100 }) {
  const scale = getPriceScale(symbol);
  const hash = pairHash(symbol);
  const candles = [];

  // Pehle saare relevant days ka cache build karo (fast loop ke liye)
  const oldestTime = endTime - count * timeframe;
  let dayPtr = Math.floor(oldestTime / 86400) * 86400;
  const lastDay = Math.floor(endTime / 86400) * 86400;
  while (dayPtr <= lastDay) {
    buildDayCache(symbol, dayPtr);
    dayPtr += 86400;
  }

  // Ab candles generate karo
  for (let i = count - 1; i >= 0; i--) {
    const bucketTime = endTime - (i + 1) * timeframe;
    const bucketEnd = bucketTime + timeframe - 1;

    const openPrice = getPriceAtSecond(symbol, bucketTime);
    const closePrice = getPriceAtSecond(symbol, bucketEnd);

    // Deterministic wicks
    const wickSeed = hash + bucketTime * 0.007;
    const wickUp = seededRandom(wickSeed) * scale * 0.5;
    const wickDown = seededRandom(wickSeed + 1) * scale * 0.5;

    candles.push({
      time: bucketTime,
      open: +openPrice.toFixed(5),
      high: +(Math.max(openPrice, closePrice) + wickUp).toFixed(5),
      low: +(Math.min(openPrice, closePrice) - wickDown).toFixed(5),
      close: +closePrice.toFixed(5),
    });
  }

  return candles;
}
function get24hChange(symbol) {
  const now = Math.floor(Date.now() / 1000);

  const currentPrice = getPriceAtSecond(symbol, now);
  const prevPrice = getPriceAtSecond(symbol, now - 86400); // 24h ago

  const change = currentPrice - prevPrice;
  const changePercent = (change / prevPrice) * 100;

  return {
    change: +change.toFixed(5),
    changePercent: +changePercent.toFixed(2),
    price: +currentPrice.toFixed(5),
  };
}
function getProfit(changePercent) {
  const volatility = Math.abs(changePercent);

  let profit = 70 + volatility * 2;

  if (profit > 95) profit = 95;
  if (profit < 70) profit = 70;

  return Math.round(profit);
}
function getFiveMinProfit(profit) {
  const variation = Math.floor(Math.random() * 5) - 2; // -2 to +2
  let value = profit + variation;

  if (value > 95) value = 95;
  if (value < 70) value = 70;

  return value;
}
const getStockLiveData = async (symbols) => {
  try {
    const apiKey = process.env.POLYGON_API_KEY;

    const res = await axios.get(
      `https://api.polygon.io/v2/snapshot/locale/us/markets/stocks/tickers?apiKey=${apiKey}`
    );

    const tickers = res.data?.tickers || [];

    // Map bana lo fast lookup ke liye
    const stockMap = new Map();
    tickers.forEach(t => {
      stockMap.set(t.ticker, t);
    });

    return symbols.map(symbol => {
      const s = stockMap.get(symbol);

      if (!s) {
        // fallback
        return {
          symbol,
          price: 0,
          change: 0,
          changePercent: 0,
          profit: 70,
          fiveMinute: 70
        };
      }

      const changePercent = s.todaysChangePerc || 0;

      return {
        symbol,
        price: s.lastTrade?.p || s.day?.c || 0,
        change: s.todaysChange || 0,
        changePercent,
        profit: getProfit(changePercent),
        fiveMinute: getFiveMinProfit(changePercent)
      };
    });

  } catch (err) {
    console.error("Stock API error:", err.message);
    return [];
  }
};
const generateData = (symbol, changePercent) => {
  const price = +(Math.random() * 50000).toFixed(2);
  const change = +(price * (changePercent / 100)).toFixed(2);

  return {
    symbol,
    price,
    change,
    changePercent,
    profit: getProfit(changePercent),
    fiveMinute: getFiveMinProfit(changePercent)
  };
};
function emitTradeActivity(io, data) {
  console.log("🚀 EMITTING ACTIVITY:", data);
  io.emit("tradeActivity", {
    user: data.user || "Trader",
    amount: data.amount,
    symbol: data.symbol,
    type: data.type, // UP / DOWN
    result: data.result, // WIN / LOSS / null
    profit: data.profit || 0,
    time: Date.now(),
  });
}
function isMarketLive() {
  const now = new Date();

  // Convert to US Eastern Time
  const est = new Date(
    now.toLocaleString("en-US", { timeZone: "America/New_York" })
  );

  const day = est.getDay(); // 0 = Sunday
  const hours = est.getHours();
  const minutes = est.getMinutes();

  const totalMinutes = hours * 60 + minutes;

  const marketOpen = 9 * 60 + 30;  // 9:30 AM
  const marketClose = 16 * 60;     // 4:00 PM

  const isWeekday = day >= 1 && day <= 5;

  return isWeekday && totalMinutes >= marketOpen && totalMinutes < marketClose;
}
function getCachedPrice(symbol, time) {
  const key = `${symbol}_${time}`;

  if (priceCache.has(key)) return priceCache.get(key);

  const price = getPriceAtSecond(symbol, time);
  priceCache.set(key, price);

  return price;
}
function getCandleMoveSize(symbol) {
  const s = symbol.toUpperCase();

  // High-value pairs (JPY, COP, VND, etc.) — bade numbers
  if (s.includes('JPY') || s.includes('CLP') || s.includes('COP') || s.includes('VND'))
    return 0.08;

  // Medium pairs (BRL, MXN, RUB, CNH, etc.)
  if (s.includes('BRL') || s.includes('MXN') || s.includes('RUB') ||
    s.includes('MYR') || s.includes('CNH') || s.includes('CNY') ||
    s.includes('ZAR') || s.includes('ARS'))
    return 0.008;

  // Standard forex pairs
  return 0.0012;
}

// ─── Manipulated candle banao — direction guaranteed ─────────────────────────
function buildManipulatedCandle({ symbol, openPrice, winningDirection, candleTime }) {
  const move = getCandleMoveSize(symbol);

  // Close price open se thoda upar ya neeche — direction ke hisaab se
  // Natural lagane ke liye move ka 60-90% use karo (pure ±move nahi)
  const closeOffset = move * (0.6 + Math.random() * 0.3); // 60–90% of move
  const close = winningDirection === 'UP'
    ? openPrice + closeOffset
    : openPrice - closeOffset;

  // Wicks — realistic lagein, lekin close ko cross na karein
  const wickSize = move * (0.2 + Math.random() * 0.3); // 20–50% of move

  const high = winningDirection === 'UP'
    ? close + wickSize                // UP candle: wick close ke upar
    : openPrice + wickSize * 0.5;    // DOWN candle: small upper wick on open side

  const low = winningDirection === 'DOWN'
    ? close - wickSize               // DOWN candle: wick close ke neeche
    : openPrice - wickSize * 0.5;   // UP candle: small lower wick on open side

  const decimals = symbol.toUpperCase().includes('JPY') ||
    symbol.toUpperCase().includes('CLP') ||
    symbol.toUpperCase().includes('COP') ||
    symbol.toUpperCase().includes('VND') ? 3 : 5;

  return {
    time: candleTime,
    symbol,
    open: +openPrice.toFixed(decimals),
    high: +high.toFixed(decimals),
    low: +low.toFixed(decimals),
    close: +close.toFixed(decimals),
  };
}

export { allowedTickers, isMarketLive, emitTradeActivity, getPriceAtSecond, generateHistoryCandles, get24hChange, getProfit, getFiveMinProfit, getStockLiveData, generateData, getCachedPrice, getCandleMoveSize, buildManipulatedCandle };