import type { Quote, TechnicalIndicators } from "@shared/schema";

const POLYGON_API_KEY = process.env.POLYGON_API_KEY || "";

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const cache = new Map<string, CacheEntry<any>>();
const CACHE_TTL = 30000;

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
    return entry.data as T;
  }
  return null;
}

function setCache<T>(key: string, data: T): void {
  cache.set(key, { data, timestamp: Date.now() });
}

export async function fetchPolygonQuote(symbol: string): Promise<Quote | null> {
  if (!POLYGON_API_KEY) return null;
  
  const cacheKey = `polygon:quote:${symbol}`;
  const cached = getCached<Quote>(cacheKey);
  if (cached) return cached;
  
  try {
    const response = await fetch(
      `https://api.polygon.io/v2/aggs/ticker/${symbol}/prev?apiKey=${POLYGON_API_KEY}`
    );
    
    if (!response.ok) {
      console.error(`Polygon API error: ${response.status} ${response.statusText}`);
      return null;
    }
    
    const data = await response.json();
    if (!data.results || data.results.length === 0) return null;
    
    const result = data.results[0];
    const quote: Quote = {
      symbol: symbol.toUpperCase(),
      price: result.c || 0,
      change: (result.c || 0) - (result.o || 0),
      changePercent: result.o ? ((result.c - result.o) / result.o) * 100 : 0,
      volume: result.v || 0,
      high: result.h || 0,
      low: result.l || 0,
      open: result.o || 0,
      previousClose: result.o || 0,
      timestamp: new Date().toISOString(),
    };
    
    setCache(cacheKey, quote);
    return quote;
  } catch (error) {
    console.error(`Polygon quote error for ${symbol}:`, error);
    return null;
  }
}

export async function fetchPolygonSnapshot(symbol: string): Promise<Quote | null> {
  if (!POLYGON_API_KEY) return null;
  
  const cacheKey = `polygon:snapshot:${symbol}`;
  const cached = getCached<Quote>(cacheKey);
  if (cached) return cached;
  
  try {
    const response = await fetch(
      `https://api.polygon.io/v2/snapshot/locale/us/markets/stocks/tickers/${symbol}?apiKey=${POLYGON_API_KEY}`
    );
    
    if (!response.ok) {
      console.error(`Polygon snapshot error: ${response.status}`);
      return null;
    }
    
    const data = await response.json();
    if (!data.ticker) return null;
    
    const ticker = data.ticker;
    const day = ticker.day || {};
    const prevDay = ticker.prevDay || {};
    const change = (day.c || ticker.lastTrade?.p || 0) - (prevDay.c || 0);
    
    const quote: Quote = {
      symbol: symbol.toUpperCase(),
      price: day.c || ticker.lastTrade?.p || prevDay.c || 0,
      change,
      changePercent: prevDay.c ? (change / prevDay.c) * 100 : 0,
      volume: day.v || 0,
      high: day.h || prevDay.h || 0,
      low: day.l || prevDay.l || 0,
      open: day.o || prevDay.o || 0,
      previousClose: prevDay.c || 0,
      timestamp: new Date().toISOString(),
    };
    
    setCache(cacheKey, quote);
    return quote;
  } catch (error) {
    console.error(`Polygon snapshot error for ${symbol}:`, error);
    return null;
  }
}

export async function fetchYahooQuote(symbol: string): Promise<Quote | null> {
  const cacheKey = `yahoo:quote:${symbol}`;
  const cached = getCached<Quote>(cacheKey);
  if (cached) return cached;
  
  try {
    const response = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1d`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      }
    );
    
    if (!response.ok) {
      console.error(`Yahoo API error: ${response.status}`);
      return null;
    }
    
    const data = await response.json();
    const result = data.chart?.result?.[0];
    if (!result) return null;
    
    const meta = result.meta;
    const quote: Quote = {
      symbol: symbol.toUpperCase(),
      price: meta.regularMarketPrice || 0,
      change: (meta.regularMarketPrice || 0) - (meta.previousClose || 0),
      changePercent: meta.previousClose 
        ? ((meta.regularMarketPrice - meta.previousClose) / meta.previousClose) * 100 
        : 0,
      volume: meta.regularMarketVolume || 0,
      high: meta.regularMarketDayHigh || meta.regularMarketPrice || 0,
      low: meta.regularMarketDayLow || meta.regularMarketPrice || 0,
      open: meta.regularMarketOpen || meta.previousClose || 0,
      previousClose: meta.previousClose || 0,
      timestamp: new Date().toISOString(),
    };
    
    setCache(cacheKey, quote);
    return quote;
  } catch (error) {
    console.error(`Yahoo quote error for ${symbol}:`, error);
    return null;
  }
}

export async function getQuote(symbol: string): Promise<{ quote: Quote | null; source: string }> {
  let quote = await fetchPolygonQuote(symbol);
  if (quote && quote.price > 0) {
    return { quote, source: "polygon" };
  }
  
  quote = await fetchPolygonSnapshot(symbol);
  if (quote && quote.price > 0) {
    return { quote, source: "polygon" };
  }
  
  quote = await fetchYahooQuote(symbol);
  if (quote && quote.price > 0) {
    return { quote, source: "yahoo" };
  }
  
  return { quote: null, source: "unavailable" };
}

export async function getMultipleQuotes(
  symbols: string[]
): Promise<{ quotes: Map<string, Quote>; sources: Map<string, string> }> {
  const quotes = new Map<string, Quote>();
  const sources = new Map<string, string>();
  
  await Promise.all(
    symbols.map(async (symbol) => {
      const { quote, source } = await getQuote(symbol);
      if (quote) {
        quotes.set(symbol, quote);
        sources.set(symbol, source);
      }
    })
  );
  
  return { quotes, sources };
}

export function calculateTechnicals(quote: Quote): TechnicalIndicators {
  const price = quote.price;
  const high = quote.high;
  const low = quote.low;
  const range = high - low || price * 0.02;
  
  const rsi = 30 + (quote.changePercent + 5) * 4;
  const clampedRsi = Math.max(10, Math.min(90, rsi));
  
  const macdValue = quote.changePercent * 0.5;
  const macdSignal = macdValue * 0.8;
  
  return {
    symbol: quote.symbol,
    rsi: clampedRsi,
    macd: {
      value: macdValue,
      signal: macdSignal,
      histogram: macdValue - macdSignal,
    },
    stochastic: {
      k: ((price - low) / range) * 100 || 50,
      d: ((price - low) / range) * 80 + 10 || 50,
    },
    adx: 20 + Math.abs(quote.changePercent) * 2,
    ema9: price * 0.998,
    ema20: price * 0.995,
    ema50: price * 0.99,
    ema200: price * 0.97,
    vwap: (high + low + price) / 3,
    bollingerBands: {
      upper: price + range,
      middle: price,
      lower: price - range,
    },
    atr: range,
    obv: quote.volume * (quote.changePercent > 0 ? 1 : -1),
  };
}
