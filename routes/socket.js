import { websocketClient } from '@polygon.io/client-js';
import dotenv from 'dotenv';
import WebSocket from 'ws';
import CloseTrade from '../models/CloseTrade.js';
import { demoResult } from './resultCron.js';
import JoinTrade from '../models/JoinTrade.js';
import { OTCCandle } from '../models/OtcCandle.js';
import https from 'https';
import { BASE_PRICES, getPriceAtSecond, isMarketLive, getCachedPrice } from '../helper/tradeHelper.js';
dotenv.config();

const POLYGON_API_KEY = process.env.POLYGON_API_KEY;

// ─── User socket maps ─────────────────────────────────────────────────────────
const userSocketMap = new Map(); // userId    → socket.id
const demoUserSocketMap = new Map(); // sessionId → socket.id
const priceCache = new Map();
export const getUserSocketId = (userId) => {
  return userSocketMap.get(userId?.toString());
};

export function setUserSocketId(sessionId, socketId) {
  demoUserSocketMap.set(sessionId, socketId);
}

export function getDemoUserSocketId(sessionId) {
  return demoUserSocketMap.get(sessionId);
}

export let newLastCandle = {};
export const lastEmittedCandleTimes = new Map(); // symbol → last emitted candle time
export const lastCandleMap = new Map();          // symbol → last candle object
export const lastTickTimeMap = new Map(); // symbol → last tick timestamp
// ─── OTC Pairs ────────────────────────────────────────────────────────────────
const OTC_PAIRS = [
  "OTCEUR/USD", "OTCAUD/NZD", "OTCAUD/USD", "OTCCHF/JPY", "OTCEUR/GBP",
  "OTCGBP/JPY", "OTCGBP/USD", "OTCUSD/CAD", "OTCUSD/CHF", "OTCUSD/JPY",
  "OTCUSD/VND", "OTCUSD/MXN", "OTCUSD/BRL", "OTCYER/USD", "OTCQAR/CNY",
  "OTCNGN/USD", "OTCZAR/USD", "OTCEUR/CHF", "OTCUSD/RUB", "OTCUSD/COP",
  "OTCUSD/CNH", "OTCAUD/CAD", "OTCCAD/CHF", "OTCEUR/JPY", "OTCAED/CNY",
  "OTCNZD/JPY", "OTCBHD/CNY", "OTCUSD/ARS", "OTCUSD/MYR", "OTCCHF/NOK", "OTCUSD/CLP"
];

// ═══════════════════════════════════════════════════════════════════════════════
// ✅ DETERMINISTIC RANDOM — replaces Math.random() for OTC
// ═══════════════════════════════════════════════════════════════════════════════
function seededRandom(seed) {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

function pairHash(pair) {
  let hash = 5381;
  for (let i = 0; i < pair.length; i++) {
    hash = (hash * 33) ^ pair.charCodeAt(i);
  }
  return Math.abs(hash);
}


function getBasePrice(symbol) {
  return BASE_PRICES[symbol.toUpperCase()] || 1.0;
}

function getPriceScale(symbol) {
  const s = symbol.toUpperCase();
  if (s.includes('JPY') || s.includes('CLP') || s.includes('COP') ||
    s.includes('RUB') || s.includes('VND') || s.includes('ARS') ||
    s.includes('NGN') || s.includes('YER')) return 0.05;
  if (s.includes('BRL') || s.includes('MXN') || s.includes('MYR') ||
    s.includes('CNH') || s.includes('CNY') || s.includes('ZAR')) return 0.005;
  return 0.0008;
}

function generateDeterministicCandle(symbol) {
  const nowSec = Math.floor(Date.now() / 1000);

  const openTime = nowSec - 1; // previous second
  const closeTime = nowSec;

  const last = lastCandleMap.get(symbol);

  const openPrice = last ? last.close : getCachedPrice(symbol, openTime);
  const closePrice = getCachedPrice(symbol, closeTime);

  const scale = getPriceScale(symbol);
  const hash = pairHash(symbol);

  const wickSeed = hash + nowSec * 0.007;
  const wickUp = seededRandom(wickSeed) * scale * 0.5;
  const wickDown = seededRandom(wickSeed + 1) * scale * 0.5;

  const candle = {
    symbol,
    time: nowSec,
    open: +openPrice.toFixed(5),
    close: +closePrice.toFixed(5),
    high: +(Math.max(openPrice, closePrice) + wickUp).toFixed(5),
    low: +(Math.min(openPrice, closePrice) - wickDown).toFixed(5),
  };

  return candle;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN SETUP
// ═══════════════════════════════════════════════════════════════════════════════
export default function setupSocket(io) {
  let polygonWS;
  let isWebSocketReady = false;
  const subscribedSymbols = new Set();
  const candleBuffers = new Map();
  const bidIntervals = {};

  // ─── Reusable Reconnection Logic ──────────────────────────────────────────
  function connectPolygon() {
    console.log('🔄 Attempting to connect to Polygon.io...');

    polygonWS = new WebSocket('wss://socket.polygon.io/stocks', {
      agent: new https.Agent({ rejectUnauthorized: false }),
    });

    polygonWS.on('open', () => {
      console.log('✅ Connected to Polygon.io Stocks WebSocket');

      // 1. Authenticate
      polygonWS.send(JSON.stringify({
        action: 'auth',
        params: POLYGON_API_KEY,
      }));

      // 2. Critical: Restore subscriptions after reconnect
      if (subscribedSymbols.size > 0) {
        const symbolsToResub = Array.from(subscribedSymbols).filter(s => s.startsWith('A.'));
        if (symbolsToResub.length > 0) {
          polygonWS.send(JSON.stringify({
            action: 'subscribe',
            params: symbolsToResub.join(',')
          }));
        }
      }

      isWebSocketReady = true;
    });

    polygonWS.on('message', (data) => {
      let parsed;
      try { parsed = JSON.parse(data); } catch { return; }


      parsed.forEach((tick) => {
        if (tick.ev !== 'A') return;
        lastTickTimeMap.set(tick.sym, Date.now());
        const obj = {
          symbol: tick.sym,
          time: tick.s / 1000,
          open: tick.o,
          high: tick.h,
          low: tick.l,
          close: tick.c,
        };

        io.sockets.adapter.rooms.forEach((_, room) => {
          if (typeof room !== 'string') return;
          if (room.startsWith(tick.sym)) {
            const tf = parseInt(room.split('_')[1]);
            if (tf) aggregateCandle(obj, tf);
          }
        });
      });
    });

    polygonWS.on('error', err => console.log('❌ Polygon error:', err.message));

    polygonWS.on('close', (code, reason) => {
      isWebSocketReady = false;
      console.log(`❌ Polygon closed (Code: ${code}). Reconnecting in 5s...`);
      polygonWS.removeAllListeners(); // Prevent listener buildup
      setTimeout(connectPolygon, 5000);
    });
  }

  // Initial call to start the loop
  connectPolygon();



  // ─── Aggregate tick into timeframe candle & emit ──────────────────────────
  function aggregateCandle(tick, timeframe) {
    const symbol = tick.symbol;
    const nowSec = Math.floor(tick.time);
    const bucketTime = nowSec - (nowSec % timeframe);
    const key = `${symbol}_${timeframe}`;
    const buffer = candleBuffers.get(key) || {};

    const bucketKeys = Object.keys(buffer).map(Number).sort((a, b) => a - b);
    if (bucketKeys.length > 200) {
      bucketKeys.slice(0, bucketKeys.length - 200).forEach(k => delete buffer[k]);
    }

    if (!buffer[bucketTime]) {
      buffer[bucketTime] = {
        time: bucketTime,
        symbol,
        open: tick.close,
        high: tick.close,
        low: tick.close,
        close: tick.close,
      };
    } else {
      const c = buffer[bucketTime];
      c.close = tick.close;
      c.high = Math.max(c.high, tick.close);
      c.low = Math.min(c.low, tick.close);
    }

    candleBuffers.set(key, buffer);
    io.to(`${symbol}_${timeframe}`).emit('tick', { ...buffer[bucketTime] });
  }

  // ─── OTC Engine ───────────────────────────────────────────────────────────
  function startOTCEngine() {
    console.log('🚀 OTC ENGINE STARTED (deterministic mode)');
    setInterval(() => {
      OTC_PAIRS.forEach(symbol => {
        const tick = generateDeterministicCandle(symbol);
        const timeframes = [5, 15, 30, 60, 300, 600];
        timeframes.forEach(tf => aggregateCandle(tick, tf));
      });
      // liveResult();
    }, 1000);
  }
  startOTCEngine();

  // ─── Market Status Watcher (non-OTC pairs) ────────────────────────────────
  // Har 60 second me check karo — agar status change hua to broadcast karo
  let lastMarketStatus = null;
  setInterval(() => {
    const currentStatus = isMarketLive();
    if (currentStatus === lastMarketStatus) return; // koi change nahi
    lastMarketStatus = currentStatus;

    // Sabhi active rooms me se non-OTC wale dhundho
    io.sockets.adapter.rooms.forEach((_, room) => {
      if (typeof room !== 'string') return;
      const symbol = room.split('_')[0];
      if (!symbol.startsWith('OTC')) {
        io.to(room).emit('marketStatus', { symbol, isOpen: currentStatus });
      } else {
        io.to(room).emit('marketStatus', { symbol, isOpen: true });

      }
    });

    console.log(`📢 Market status changed → ${currentStatus ? 'OPEN' : 'CLOSED'}`);
  }, 60 * 1000);

  // ─── Polygon subscribe helper ──────────────────────────────────────────────
  function subscribePolygon(symbol) {
    const channel = `A.${symbol}`;
    if (!subscribedSymbols.has(channel)) {
      subscribedSymbols.add(channel);
      if (isWebSocketReady && polygonWS.readyState === WebSocket.OPEN) {
        polygonWS.send(JSON.stringify({ action: 'subscribe', params: channel }));
      }
    }
  }

  // ─── Socket.IO connections ─────────────────────────────────────────────────
  io.on('connection', (socket) => {
    console.log('🟢 client connected', socket.id);

    socket.on('subscribeTicker', ({ ticker, timeframe }) => {
      const tf = parseInt(timeframe) || 60;
      const symbol = ticker.toUpperCase();
      const room = `${symbol}_${tf}`;

      socket.join(room);

      if (symbol.startsWith('OTC')) {
        // OTC always open 24/7
        socket.emit('marketStatus', { symbol, isOpen: true });
      } else {
        subscribePolygon(symbol);
        // Turant current market status bhejo
        const open = isMarketLive();
        socket.emit('marketStatus', { symbol, isOpen: open });
      }
    });

    socket.on('unsubscribeTicker', ({ ticker, timeframe }) => {
      const tf = parseInt(timeframe) || 60;
      const symbol = ticker.toUpperCase();
      const room = `${symbol}_${tf}`;

      socket.leave(room);

      const roomSet = io.sockets.adapter.rooms.get(room);
      if (!roomSet || roomSet.size === 0) {
        if (!symbol.startsWith('OTC')) {
          const channel = `A.${symbol}`;
          if (isWebSocketReady) {
            polygonWS.send(JSON.stringify({ action: 'unsubscribe', params: channel }));
          }
          subscribedSymbols.delete(channel);
        }
      }
    });

    socket.on('registerUser', (userId) => {
      if (userId) {
        userSocketMap.set(userId.toString(), socket.id);
        console.log(`✅ Registered user ${userId} → ${socket.id}`);
      }
    });

    socket.on('registerDemoUser', (sessionId) => {
      if (sessionId) setUserSocketId(sessionId, socket.id);
    });

    socket.on('bidData', (ticker) => {
      socket.join(ticker);
      if (bidIntervals[ticker]) return;

      bidIntervals[ticker] = setInterval(async () => {
        const result = await JoinTrade.aggregate([
          { $match: { tradePair: ticker, status: 'pending' } },
          { $group: { _id: '$type', count: { $sum: 1 } } },
        ]);

        let upCount = 0, downCount = 0;
        result.forEach(i => {
          if (i._id === 'UP') upCount = i.count;
          if (i._id === 'DOWN') downCount = i.count;
        });

        const total = upCount + downCount;
        io.to(ticker).emit('bidPercentage', {
          symbol: ticker,
          upPercentage: total > 0 ? ((upCount / total) * 100).toFixed(2) : 0,
          downPercentage: total > 0 ? ((downCount / total) * 100).toFixed(2) : 0,
          upCount,
          downCount,
        });
      }, 1000);
    });

    socket.on('disconnect', () => {
      for (const [uid, sid] of userSocketMap.entries()) {
        if (sid === socket.id) { userSocketMap.delete(uid); break; }
      }
      for (const [sid, ssid] of demoUserSocketMap.entries()) {
        if (ssid === socket.id) { demoUserSocketMap.delete(sid); break; }
      }
    });
  });
}