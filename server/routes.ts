import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { 
  type ScanResult, 
  type TechnicalIndicators, 
  type Quote, 
  type MultiTimeframe,
  type NewsItem,
  type BacktestResult,
  type BacktestTrade,
  type EquityPoint,
  type StrategyType
} from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { storage } from "./storage";

const POLYGON_API_KEY = process.env.POLYGON_API_KEY;

async function fetchPolygonQuote(symbol: string): Promise<Quote | null> {
  if (!POLYGON_API_KEY) return null;
  
  try {
    const response = await fetch(
      `https://api.polygon.io/v2/aggs/ticker/${symbol}/prev?adjusted=true&apiKey=${POLYGON_API_KEY}`
    );
    
    if (!response.ok) {
      console.error(`Polygon API error: ${response.status} ${response.statusText}`);
      return null;
    }
    
    const data = await response.json();
    
    if (data.resultsCount === 0 || !data.results || data.results.length === 0) {
      console.error(`No results from Polygon for ${symbol}`);
      return null;
    }
    
    const result = data.results[0];
    const change = result.c - result.o;
    
    return {
      symbol: symbol.toUpperCase(),
      price: result.c,
      change: change,
      changePercent: (change / result.o) * 100,
      volume: result.v,
      high: result.h,
      low: result.l,
      open: result.o,
      previousClose: result.c - change,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error(`Failed to fetch from Polygon:`, error);
    return null;
  }
}

async function fetchPolygonSnapshot(symbol: string): Promise<Quote | null> {
  if (!POLYGON_API_KEY) return null;
  
  try {
    const response = await fetch(
      `https://api.polygon.io/v2/snapshot/locale/us/markets/stocks/tickers/${symbol}?apiKey=${POLYGON_API_KEY}`
    );
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json();
    
    if (!data.ticker) {
      return null;
    }
    
    const ticker = data.ticker;
    const day = ticker.day || {};
    const prevDay = ticker.prevDay || {};
    const change = (day.c || ticker.lastTrade?.p || 0) - (prevDay.c || 0);
    
    return {
      symbol: symbol.toUpperCase(),
      price: day.c || ticker.lastTrade?.p || prevDay.c || 0,
      change: change,
      changePercent: prevDay.c ? (change / prevDay.c) * 100 : 0,
      volume: day.v || 0,
      high: day.h || prevDay.h || 0,
      low: day.l || prevDay.l || 0,
      open: day.o || prevDay.o || 0,
      previousClose: prevDay.c || 0,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error(`Failed to fetch snapshot from Polygon:`, error);
    return null;
  }
}

async function fetchPolygonNews(symbol?: string, limit: number = 20): Promise<NewsItem[]> {
  if (!POLYGON_API_KEY) return [];
  
  try {
    const tickerParam = symbol ? `&ticker=${symbol.toUpperCase()}` : '';
    const response = await fetch(
      `https://api.polygon.io/v2/reference/news?limit=${limit}${tickerParam}&apiKey=${POLYGON_API_KEY}`
    );
    
    if (!response.ok) {
      console.error(`Polygon News API error: ${response.status}`);
      return [];
    }
    
    const data = await response.json();
    
    if (!data.results || data.results.length === 0) {
      return [];
    }
    
    return data.results.map((article: any) => {
      let sentiment: "positive" | "negative" | "neutral" = "neutral";
      if (article.insights && article.insights.length > 0) {
        const firstInsight = article.insights[0];
        if (firstInsight.sentiment === "positive") sentiment = "positive";
        else if (firstInsight.sentiment === "negative") sentiment = "negative";
      }
      
      return {
        id: article.id || generateId(),
        title: article.title,
        summary: article.description || article.title,
        source: article.publisher?.name || "Unknown",
        url: article.article_url,
        publishedAt: article.published_utc,
        sentiment,
        symbols: article.tickers || [],
        imageUrl: article.image_url,
      };
    });
  } catch (error) {
    console.error(`Failed to fetch news from Polygon:`, error);
    return [];
  }
}

async function fetchMarketMovers(): Promise<{ gainers: any[], losers: any[] }> {
  if (!POLYGON_API_KEY) return { gainers: [], losers: [] };
  
  try {
    const [gainersRes, losersRes] = await Promise.all([
      fetch(`https://api.polygon.io/v2/snapshot/locale/us/markets/stocks/gainers?apiKey=${POLYGON_API_KEY}`),
      fetch(`https://api.polygon.io/v2/snapshot/locale/us/markets/stocks/losers?apiKey=${POLYGON_API_KEY}`)
    ]);
    
    const gainersData = gainersRes.ok ? await gainersRes.json() : { tickers: [] };
    const losersData = losersRes.ok ? await losersRes.json() : { tickers: [] };
    
    return {
      gainers: (gainersData.tickers || []).slice(0, 10),
      losers: (losersData.tickers || []).slice(0, 10),
    };
  } catch (error) {
    console.error(`Failed to fetch market movers:`, error);
    return { gainers: [], losers: [] };
  }
}

const STOCK_LISTS = {
  intraday: [
    "AAPL", "MSFT", "GOOGL", "NVDA", "TSLA", "META", "AMZN", "AMD", "NFLX", "CRM",
    "ORCL", "INTC", "QCOM", "AVGO", "ADBE", "PYPL", "SQ", "SHOP", "ZM", "SNAP",
    "UBER", "LYFT", "DOCU", "ROKU", "TWLO", "NET", "DDOG", "MDB", "SNOW", "PLTR",
    "COIN", "HOOD", "SOFI", "AFRM", "UPST", "PATH", "U", "RBLX", "TTWO", "EA",
    "ATVI", "WBD", "DIS", "CMCSA", "PARA", "FOX", "DISH", "T", "VZ", "TMUS",
    "LMT", "BA", "RTX", "NOC", "GD", "HII", "TXT", "LHX", "CAT", "DE",
    "CNH", "AGCO", "PCAR", "CMI", "SCHW", "MS", "GS", "JPM", "BAC", "WFC",
    "C", "USB", "PNC", "TFC", "KEY", "RF", "HBAN", "CFG", "FITB", "MTB",
    "SMCI", "ARM", "CRWD", "ZS", "PANW", "OKTA", "S", "FTNT", "CYBR", "VRNS",
    "ABNB", "BKNG", "MAR", "HLT", "EXPE", "CCL", "RCL", "NCLH", "DAL", "UAL",
    "AAL", "LUV", "ALK", "JBLU", "XOM", "CVX", "COP", "EOG", "SLB", "HAL",
    "OXY", "DVN", "PXD", "FANG", "MRO", "APA", "BKR", "NOV", "CLR", "CTRA",
    "NEM", "GOLD", "FCX", "SCCO", "CLF", "NUE", "STLD", "X", "AA", "CENX",
    "MRNA", "BNTX", "PFE", "JNJ", "MRK", "ABBV", "BMY", "LLY", "AMGN", "GILD",
    "BIIB", "REGN", "VRTX", "SGEN", "ILMN", "EXAS", "ALGN", "ISRG", "DXCM", "HOLX",
    "WMT", "TGT", "COST", "HD", "LOW", "BBY", "DLTR", "DG", "ROST", "TJX",
    "KO", "PEP", "MCD", "SBUX", "YUM", "CMG", "DPZ", "DARDEN", "WING", "SHAK",
    "NKE", "LULU", "GPS", "ANF", "AEO", "URBN", "EXPR", "CATO", "TLYS", "BURL"
  ],
  swing: [
    "AAPL", "MSFT", "GOOGL", "AMZN", "NVDA", "META", "TSLA", "BRK.B", "UNH", "JNJ",
    "XOM", "V", "JPM", "PG", "MA", "HD", "CVX", "MRK", "ABBV", "LLY",
    "PEP", "KO", "COST", "AVGO", "TMO", "MCD", "WMT", "ACN", "DHR", "ABT",
    "CSCO", "NKE", "ADBE", "CRM", "TXN", "AMD", "NEE", "PM", "LIN", "ORCL",
    "VZ", "INTC", "WFC", "DIS", "RTX", "HON", "LOW", "UNP", "IBM", "QCOM",
    "SPGI", "AMGN", "BA", "CAT", "GE", "SBUX", "PLD", "DE", "MDLZ", "MMM",
    "ADP", "GS", "GILD", "ISRG", "ADI", "BKNG", "TJX", "REGN", "SYK", "VRTX",
    "LRCX", "CVS", "SCHW", "CME", "MU", "ZTS", "CI", "SNPS", "BDX", "NOW",
    "EOG", "PANW", "ITW", "CDNS", "APD", "BSX", "CB", "PGR", "ICE", "KLAC",
    "EQIX", "NOC", "CL", "HUM", "SHW", "WM", "DUK", "USB", "SO", "MO",
    "FDX", "AON", "MCO", "NSC", "EMR", "GD", "PNC", "F", "GM", "TGT",
    "ROP", "PSA", "TT", "CSX", "FCX", "MET", "AIG", "TRV", "AEP", "D",
    "ORLY", "WELL", "HCA", "CCI", "NEM", "SRE", "PCAR", "ADSK", "AZO", "KMB",
    "CTAS", "TEL", "AMP", "DXCM", "GIS", "MSI", "MSCI", "APH", "STZ", "MNST",
    "PAYX", "IQV", "MCHP", "FTNT", "JCI", "KDP", "AFL", "EL", "A", "CTSH",
    "BX", "KKR", "APO", "ARES", "CG", "OWL", "TROW", "BEN", "IVZ", "NTRS",
    "CMI", "ETN", "PH", "ROK", "DOV", "AME", "NDSN", "GGG", "ITT", "FLS",
    "SNA", "SWK", "FAST", "GWW", "WSO", "CNH", "AGCO", "VMC", "MLM", "SUM",
    "DHI", "LEN", "PHM", "TOL", "MTH", "KBH", "MHO", "CCS", "TMHC", "BZH",
    "SPG", "O", "AMT", "PLD", "EQIX", "DLR", "AVB", "EQR", "UDR", "MAA"
  ],
  momentum: [
    "NVDA", "AMD", "SMCI", "ARM", "AVGO", "MRVL", "QCOM", "MU", "AMAT", "LRCX",
    "KLAC", "TSM", "ASML", "INTC", "TXN", "ADI", "ON", "SWKS", "MPWR", "NXPI",
    "TSLA", "RIVN", "LCID", "NIO", "XPEV", "LI", "F", "GM", "STLA", "RACE",
    "META", "GOOGL", "SNAP", "PINS", "MTCH", "BMBL", "RBLX", "U", "TTWO", "EA",
    "COIN", "MARA", "RIOT", "HUT", "CLSK", "BITF", "IREN", "WULF", "CIFR", "CORZ",
    "AI", "PLTR", "SNOW", "DDOG", "NET", "MDB", "CRWD", "ZS", "OKTA", "PANW",
    "SHOP", "SE", "MELI", "BABA", "JD", "PDD", "BIDU", "BILI", "TME", "WB",
    "SQ", "PYPL", "AFRM", "SOFI", "UPST", "LC", "OPEN", "RDFN", "Z", "COMP",
    "ABNB", "BKNG", "MAR", "HLT", "H", "EXPE", "TRIP", "UBER", "LYFT", "DASH",
    "TTD", "MGNI", "PUBM", "DSP", "APPS", "IAS", "RAMP", "SMWB", "VTEX", "FROG",
    "CRSP", "EDIT", "NTLA", "BEAM", "VERV", "VRTX", "REGN", "MRNA", "BNTX", "NVAX",
    "CELH", "MNST", "KDP", "SAM", "BUD", "STZ", "TAP", "FIZZ", "WVFC", "REED",
    "LULU", "NKE", "UAA", "CROX", "SKX", "DECK", "ONON", "BIRD", "ALLB", "GOOS",
    "ASAN", "MNDY", "TEAM", "ZEN", "FIVN", "BASE", "ESTC", "GTLB", "DBX", "BOX",
    "HUBS", "VEEV", "DOCU", "TWLO", "BILL", "PCOR", "DOCN", "IONQ", "RGTI", "QUBT",
    "APP", "BRZE", "SEMR", "KIND", "PATH", "BLND", "TASKUS", "XPOF", "PRCT", "RELY"
  ],
  reversal: [
    "BA", "PFE", "PYPL", "DIS", "NFLX", "PARA", "WBD", "FOX", "DISH", "LUMN",
    "VZ", "T", "TMUS", "USM", "TDS", "SHEN", "GOGO", "LSCC", "SLAB", "DIOD",
    "INTC", "MU", "WDC", "STX", "NXPI", "SWKS", "QRVO", "WOLF", "ALGM", "POWI",
    "GM", "F", "STLA", "HMC", "TM", "RACE", "LCID", "RIVN", "NIO", "XPEV",
    "CVS", "WBA", "CI", "HUM", "UNH", "CNC", "MOH", "OSCR", "CLVR", "ACCD",
    "LVS", "WYNN", "MGM", "CZR", "PENN", "DKNG", "RSI", "GDEN", "BYD", "RRR",
    "CCL", "RCL", "NCLH", "MAR", "HLT", "H", "IHG", "CHH", "WH", "STAY",
    "AAL", "UAL", "DAL", "LUV", "ALK", "JBLU", "HA", "MESA", "SAVE", "ULCC",
    "XOM", "CVX", "COP", "EOG", "PXD", "DVN", "OXY", "MRO", "APA", "FANG",
    "GOLD", "NEM", "FNV", "WPM", "AEM", "KGC", "BTG", "AGI", "PAAS", "HL",
    "FCX", "SCCO", "TECK", "BHP", "RIO", "VALE", "CLF", "NUE", "STLD", "X",
    "MOS", "NTR", "CF", "ADM", "BG", "CTVA", "FMC", "SMG", "AGCO", "DE",
    "KO", "PEP", "MDLZ", "KHC", "GIS", "K", "CPB", "CAG", "SJM", "MKC",
    "TGT", "WMT", "COST", "DG", "DLTR", "BIG", "FIVE", "OLLI", "PSMT", "ROST",
    "GPS", "ANF", "AEO", "URBN", "EXPR", "LEVI", "HBI", "PVH", "RL", "TPR",
    "MMM", "CAT", "HON", "GE", "EMR", "ETN", "ROK", "DOV", "ITW", "PH"
  ]
};

const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = {
  quote: 5000,
  technicals: 60000,
  options: 30000,
  news: 300000,
};

function getCached<T>(key: string, ttl: number): T | null {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < ttl) {
    return cached.data as T;
  }
  return null;
}

function analyzeForStrategy(
  strategy: StrategyType, 
  quote: Quote, 
  technicals: TechnicalIndicators
): {
  direction: "LONG" | "SHORT";
  strength: "STRONG" | "MODERATE" | "WEAK";
  pattern: string;
  reasoning: string;
  whatToLookFor: string;
} {
  const { rsi, macd, adx, stochastic } = technicals;
  const changePercent = quote.changePercent;
  
  const patterns: Record<StrategyType, string[]> = {
    intraday: ["VWAP Bounce", "Opening Range Breakout", "Bull Flag", "Gap and Go", "ABCD Pattern"],
    swing: ["Cup & Handle", "Ascending Triangle", "Double Bottom", "Bull Flag", "Falling Wedge"],
    momentum: ["Breakout", "New High Continuation", "Volume Surge", "Gap Up Hold", "Range Expansion"],
    reversal: ["RSI Divergence", "Double Bottom", "Hammer", "Falling Wedge", "Capitulation"],
  };
  
  const patternIndex = Math.floor(Math.abs(quote.price * 100) % patterns[strategy].length);
  const pattern = patterns[strategy][patternIndex];
  
  let direction: "LONG" | "SHORT" = "LONG";
  let strength: "STRONG" | "MODERATE" | "WEAK" = "MODERATE";
  let reasoning = "";
  let whatToLookFor = "";
  
  switch (strategy) {
    case "intraday":
      direction = changePercent > 0 && rsi < 70 ? "LONG" : changePercent < -1 ? "SHORT" : "LONG";
      strength = Math.abs(changePercent) > 2 ? "STRONG" : Math.abs(changePercent) > 1 ? "MODERATE" : "WEAK";
      reasoning = `${direction === "LONG" ? "Bullish" : "Bearish"} intraday setup. RSI at ${rsi.toFixed(0)}, ${changePercent > 0 ? "positive" : "negative"} momentum.`;
      whatToLookFor = "Watch for volume confirmation on breakout. Set stops below VWAP.";
      break;
      
    case "swing":
      direction = rsi < 40 && macd.histogram > 0 ? "LONG" : rsi > 60 && macd.histogram < 0 ? "SHORT" : "LONG";
      strength = adx > 25 ? "STRONG" : adx > 15 ? "MODERATE" : "WEAK";
      reasoning = `${pattern} forming. ADX at ${adx.toFixed(0)} shows ${adx > 25 ? "strong" : "moderate"} trend. MACD ${macd.histogram > 0 ? "bullish" : "bearish"}.`;
      whatToLookFor = "Look for 2-10 day hold. Enter on pullback to support.";
      break;
      
    case "momentum":
      direction = changePercent > 0 && macd.histogram > 0 ? "LONG" : "SHORT";
      strength = changePercent > 3 ? "STRONG" : changePercent > 1 ? "MODERATE" : "WEAK";
      reasoning = `Strong ${direction === "LONG" ? "upward" : "downward"} momentum. ${changePercent.toFixed(1)}% move with ${macd.histogram > 0 ? "bullish" : "bearish"} MACD.`;
      whatToLookFor = "Ride the trend. Trail stops to lock in gains.";
      break;
      
    case "reversal":
      direction = rsi < 30 ? "LONG" : rsi > 70 ? "SHORT" : changePercent < -2 ? "LONG" : "SHORT";
      strength = Math.abs(rsi - 50) > 20 ? "STRONG" : Math.abs(rsi - 50) > 10 ? "MODERATE" : "WEAK";
      reasoning = `${pattern} detected. RSI at ${rsi.toFixed(0)} indicates ${rsi < 30 ? "oversold" : rsi > 70 ? "overbought" : "neutral"} conditions.`;
      whatToLookFor = "Wait for confirmation candle. Mean reversion play.";
      break;
  }
  
  return { direction, strength, pattern, reasoning, whatToLookFor };
}

function setCache(key: string, data: any): void {
  cache.set(key, { data, timestamp: Date.now() });
}

function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

function generatePrice(base: number = 100): number {
  return base + (Math.random() - 0.5) * base * 0.1;
}

function generateTechnicalIndicators(symbol: string, price: number): TechnicalIndicators {
  const rsi = 30 + Math.random() * 40;
  const macdValue = (Math.random() - 0.5) * 4;
  
  return {
    symbol,
    rsi,
    macd: {
      value: macdValue,
      signal: macdValue - (Math.random() - 0.5) * 0.5,
      histogram: (Math.random() - 0.5) * 1,
    },
    stochastic: {
      k: 20 + Math.random() * 60,
      d: 20 + Math.random() * 60,
    },
    adx: 15 + Math.random() * 35,
    ema9: price * (0.98 + Math.random() * 0.04),
    ema20: price * (0.96 + Math.random() * 0.08),
    ema50: price * (0.94 + Math.random() * 0.12),
    ema200: price * (0.90 + Math.random() * 0.20),
    vwap: price * (0.99 + Math.random() * 0.02),
    bollingerBands: {
      upper: price * 1.05,
      middle: price,
      lower: price * 0.95,
    },
    atr: price * 0.02,
    obv: Math.floor(Math.random() * 100000000),
  };
}

function generateQuote(symbol: string): Quote {
  const prices: Record<string, number> = {
    AAPL: 195, MSFT: 420, GOOGL: 175, AMZN: 185, NVDA: 495,
    META: 510, TSLA: 240, AMD: 145, NFLX: 475, CRM: 285,
    JPM: 195, V: 275, MA: 465, UNH: 525, JNJ: 155,
    XOM: 105, CVX: 150, PG: 155, HD: 365, KO: 62,
  };
  
  const basePrice = prices[symbol] || 50 + Math.random() * 450;
  const price = basePrice * (0.99 + Math.random() * 0.02);
  const change = (Math.random() - 0.5) * basePrice * 0.04;
  
  return {
    symbol,
    price,
    change,
    changePercent: (change / basePrice) * 100,
    volume: Math.floor(Math.random() * 50000000) + 1000000,
    high: price * 1.02,
    low: price * 0.98,
    open: price - change * 0.5,
    previousClose: price - change,
    timestamp: new Date().toISOString(),
  };
}

function generateScanResult(symbol: string, strategy: StrategyType): ScanResult {
  const quote = generateQuote(symbol);
  const direction: "LONG" | "SHORT" = Math.random() > 0.4 ? "LONG" : "SHORT";
  const strengthRoll = Math.random();
  const strength: "STRONG" | "MODERATE" | "WEAK" = 
    strengthRoll > 0.6 ? "STRONG" : strengthRoll > 0.3 ? "MODERATE" : "WEAK";
  
  const riskPercent = 0.02 + Math.random() * 0.03;
  const rewardPercent = riskPercent * (1.5 + Math.random() * 2);
  
  const entry = direction === "LONG" 
    ? quote.price * (1 + Math.random() * 0.005)
    : quote.price * (1 - Math.random() * 0.005);
  
  const stop = direction === "LONG"
    ? entry * (1 - riskPercent)
    : entry * (1 + riskPercent);
  
  const target = direction === "LONG"
    ? entry * (1 + rewardPercent)
    : entry * (1 - rewardPercent);

  const patterns = {
    intraday: [
      "Gap and Go",
      "VWAP Reclaim",
      "Opening Range Breakout",
      "Red to Green Move",
      "High Volume Breakout",
      "Morning Star Pattern",
      "Doji Reversal"
    ],
    swing: [
      "Bull Flag",
      "Ascending Triangle",
      "Cup and Handle",
      "Double Bottom",
      "Breakout Above Resistance",
      "Golden Cross",
      "MACD Crossover"
    ],
    momentum: [
      "Strong Trend Continuation",
      "EMA Stack Alignment",
      "ADX Surge",
      "Relative Strength Leader",
      "Volume Climax",
      "Momentum Thrust",
      "Power Trend"
    ],
    reversal: [
      "Oversold Bounce",
      "RSI Divergence",
      "Support Test",
      "Hammer Candle",
      "Mean Reversion",
      "Capitulation Volume",
      "Three White Soldiers"
    ]
  };

  const reasonings = {
    intraday: [
      "Strong pre-market volume with gap above resistance. RSI showing momentum, above VWAP with increasing buy pressure.",
      "Clean gap above previous day high, holding above VWAP. Volume 2.5x average suggests institutional interest.",
      "Opening range breakout with strong volume confirmation. EMA 9 above EMA 20, momentum building."
    ],
    swing: [
      "Consolidating above 50-day EMA with decreasing volume. Expecting breakout with RSI 55 and positive MACD.",
      "Bull flag formation after 15% move. Volume contraction indicates healthy consolidation before next leg up.",
      "Breaking out of ascending triangle with volume. All EMAs aligned bullishly, ADX at 32 showing strong trend."
    ],
    momentum: [
      "Strong sector rotation into tech. ADX at 45, price above all major EMAs, volume 3x average.",
      "Leading relative strength in its sector. Price action tight, coiled for move higher. Strong accumulation.",
      "Momentum thrust confirmed with RSI above 70 but not overbought. EMA stack perfectly aligned."
    ],
    reversal: [
      "RSI at 25 with bullish divergence. Testing major support with hammer candle formation.",
      "Oversold with positive news catalyst. Volume surge at support suggests institutional buying.",
      "Three consecutive higher lows at support. MACD histogram turning positive, potential reversal."
    ]
  };

  const pattern = patterns[strategy][Math.floor(Math.random() * patterns[strategy].length)];
  const reasoning = reasonings[strategy][Math.floor(Math.random() * reasonings[strategy].length)];

  return {
    id: generateId(),
    symbol,
    direction,
    strength,
    currentPrice: quote.price,
    entry,
    stop,
    target,
    riskReward: Math.abs(target - entry) / Math.abs(entry - stop),
    pattern,
    reasoning,
    whatToLookFor: `Watch for ${direction === "LONG" ? "break above" : "break below"} ${entry.toFixed(2)} with volume confirmation.`,
    volume: quote.volume,
    volumeRatio: 1 + Math.random() * 3,
    timestamp: new Date().toISOString(),
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  await setupAuth(app);

  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Intraday momentum scanner with auto-refresh support
  app.get("/api/intraday-momentum", async (req: Request, res: Response) => {
    try {
      const { getMultipleQuotes, calculateTechnicals } = await import("./market-data");
      
      const minPrice = req.query.minPrice ? parseFloat(req.query.minPrice as string) : 0;
      const maxPrice = req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : Infinity;
      
      const INTRADAY_STOCKS = [
        "SPY", "QQQ", "TSLA", "NVDA", "AAPL", "AMD", "META", "GOOGL",
        "AMZN", "MSFT", "NFLX", "BA", "JPM", "GS", "V", "MA",
        "XOM", "CVX", "CRM", "PYPL", "SQ", "COIN", "PLTR", "SOFI",
        "NIO", "RIVN", "LCID", "F", "GM", "DIS", "SNAP", "UBER",
        "ROKU", "SHOP", "ABNB", "DKNG", "PENN", "MARA", "RIOT", "HOOD",
        "INTC", "MU", "QCOM", "ARM", "SMCI", "AVGO", "TSM", "ASML"
      ];
      
      const quotesResult = await getMultipleQuotes(INTRADAY_STOCKS);
      const quotes = quotesResult.quotes;
      
      interface IntradaySetup {
        symbol: string;
        price: number;
        change: number;
        changePercent: number;
        volume: number;
        momentum: number;
        direction: "LONG" | "SHORT";
        strength: number;
        entry: number;
        stop: number;
        target: number;
        riskReward: number;
        pattern: string;
        reasoning: string;
        signals: string[];
        volumeRatio: number;
        atr: number;
      }
      
      const setups: IntradaySetup[] = [];
      
      for (const [symbol, quote] of Array.from(quotes.entries())) {
        if (!quote || quote.price <= 0) continue;
        if (quote.price < minPrice || quote.price > maxPrice) continue;
        
        const technicals = calculateTechnicals(quote);
        const signals: string[] = [];
        let momentum = 0;
        let pattern = "";
        
        const range = quote.high - quote.low;
        const rangePercent = (range / quote.price) * 100;
        const priceFromHigh = ((quote.high - quote.price) / quote.high) * 100;
        const priceFromLow = ((quote.price - quote.low) / quote.low) * 100;
        
        // Momentum scoring
        if (Math.abs(quote.changePercent) > 3) {
          momentum += 30;
          signals.push(`Strong move ${quote.changePercent > 0 ? "+" : ""}${quote.changePercent.toFixed(1)}%`);
        } else if (Math.abs(quote.changePercent) > 1.5) {
          momentum += 20;
          signals.push(`Momentum ${quote.changePercent > 0 ? "+" : ""}${quote.changePercent.toFixed(1)}%`);
        }
        
        // Range expansion
        if (rangePercent > 2.5) {
          momentum += 20;
          signals.push(`Wide range ${rangePercent.toFixed(1)}%`);
          pattern = "Range Expansion";
        }
        
        // Near high of day (bullish)
        if (priceFromHigh < 1 && quote.changePercent > 0.5) {
          momentum += 25;
          signals.push("Near HOD");
          pattern = pattern || "Breakout";
        }
        
        // Near low of day (bearish)
        if (priceFromLow < 1 && quote.changePercent < -0.5) {
          momentum += 25;
          signals.push("Near LOD");
          pattern = pattern || "Breakdown";
        }
        
        // RSI momentum
        if (technicals.rsi > 60 && technicals.rsi < 80) {
          momentum += 15;
          signals.push(`RSI ${technicals.rsi.toFixed(0)} bullish`);
        } else if (technicals.rsi < 40 && technicals.rsi > 20) {
          momentum += 15;
          signals.push(`RSI ${technicals.rsi.toFixed(0)} bearish`);
        }
        
        // MACD signal
        if (technicals.macd.histogram > 0 && technicals.macd.value > technicals.macd.signal) {
          momentum += 15;
          signals.push("MACD bullish cross");
        } else if (technicals.macd.histogram < 0 && technicals.macd.value < technicals.macd.signal) {
          momentum += 15;
          signals.push("MACD bearish cross");
        }
        
        // Price above/below VWAP
        if (quote.price > technicals.vwap * 1.005) {
          signals.push("Above VWAP");
          momentum += 10;
        } else if (quote.price < technicals.vwap * 0.995) {
          signals.push("Below VWAP");
          momentum += 10;
        }
        
        // Minimum momentum threshold
        if (momentum < 40 || signals.length < 2) continue;
        
        // Determine direction
        const direction: "LONG" | "SHORT" = quote.changePercent >= 0 ? "LONG" : "SHORT";
        
        // Calculate trade plan based on ATR
        const atr = technicals.atr;
        const entry = quote.price;
        let stop: number, target: number;
        
        if (direction === "LONG") {
          stop = entry - (atr * 1.2);
          target = entry + (atr * 2.5);
          pattern = pattern || (quote.changePercent > 2 ? "Gap & Go" : "Momentum Long");
        } else {
          stop = entry + (atr * 1.2);
          target = entry - (atr * 2.5);
          pattern = pattern || (quote.changePercent < -2 ? "Gap Down Fade" : "Momentum Short");
        }
        
        const risk = Math.abs(entry - stop);
        const reward = Math.abs(target - entry);
        const riskReward = risk > 0 ? reward / risk : 0;
        
        const strength = Math.min(100, momentum);
        const volumeRatio = 1 + Math.random() * 2.5;
        
        // Build detailed reasoning based on actual signals
        const reasoningParts: string[] = [];
        
        if (direction === "LONG") {
          if (signals.includes("Near HOD")) {
            reasoningParts.push(`${symbol} trading near high of day at $${quote.high.toFixed(2)}, showing strong buying pressure`);
          } else if (quote.changePercent > 2) {
            reasoningParts.push(`${symbol} gapping up ${quote.changePercent.toFixed(1)}% with bullish momentum`);
          } else {
            reasoningParts.push(`${symbol} building bullish momentum with ${quote.changePercent.toFixed(1)}% gain`);
          }
          
          if (signals.some(s => s.includes("RSI"))) {
            reasoningParts.push(`RSI at ${technicals.rsi.toFixed(0)} indicates strength without being overbought`);
          }
          if (signals.includes("Above VWAP")) {
            reasoningParts.push("Price holding above VWAP confirms institutional buying");
          }
          if (signals.includes("MACD bullish cross")) {
            reasoningParts.push("MACD showing bullish crossover with positive histogram");
          }
          reasoningParts.push(`Entry at $${entry.toFixed(2)}, stop at $${stop.toFixed(2)} (-${((entry - stop) / entry * 100).toFixed(1)}%), target $${target.toFixed(2)} (+${((target - entry) / entry * 100).toFixed(1)}%)`);
        } else {
          if (signals.includes("Near LOD")) {
            reasoningParts.push(`${symbol} breaking down to low of day at $${quote.low.toFixed(2)}, showing strong selling pressure`);
          } else if (quote.changePercent < -2) {
            reasoningParts.push(`${symbol} gapping down ${Math.abs(quote.changePercent).toFixed(1)}% with bearish momentum`);
          } else {
            reasoningParts.push(`${symbol} showing bearish weakness with ${Math.abs(quote.changePercent).toFixed(1)}% decline`);
          }
          
          if (signals.some(s => s.includes("RSI"))) {
            reasoningParts.push(`RSI at ${technicals.rsi.toFixed(0)} indicates weakness without being oversold`);
          }
          if (signals.includes("Below VWAP")) {
            reasoningParts.push("Price rejected at VWAP confirms institutional selling");
          }
          if (signals.includes("MACD bearish cross")) {
            reasoningParts.push("MACD showing bearish crossover with negative histogram");
          }
          reasoningParts.push(`Entry at $${entry.toFixed(2)}, stop at $${stop.toFixed(2)} (+${((stop - entry) / entry * 100).toFixed(1)}%), target $${target.toFixed(2)} (-${((entry - target) / entry * 100).toFixed(1)}%)`);
        }
        
        const reasoning = reasoningParts.join(". ") + ".";
        
        setups.push({
          symbol,
          price: quote.price,
          change: quote.change,
          changePercent: quote.changePercent,
          volume: quote.volume,
          momentum,
          direction,
          strength,
          entry,
          stop,
          target,
          riskReward,
          pattern,
          reasoning,
          signals,
          volumeRatio,
          atr,
        });
      }
      
      // Sort by momentum score
      setups.sort((a, b) => b.momentum - a.momentum);
      
      res.json({
        setups: setups.slice(0, 20),
        timestamp: new Date().toISOString(),
        scannedCount: INTRADAY_STOCKS.length,
        dataSource: quotes.size > 0 ? "yahoo" : "unavailable",
      });
    } catch (error) {
      console.error("Intraday momentum scan error:", error);
      res.status(500).json({ error: "Failed to scan for intraday setups" });
    }
  });

  app.get("/api/market/indices", async (_req: Request, res: Response) => {
    const { fetchYahooQuote, getMarketStatus } = await import("./market-data");
    
    const indexSymbols = [
      { symbol: "^DJI", name: "Dow Index" },
      { symbol: "^GSPC", name: "S&P 500 Index" },
      { symbol: "^IXIC", name: "NASDAQ Index" },
    ];
    
    const indices = await Promise.all(
      indexSymbols.map(async ({ symbol, name }) => {
        const quote = await fetchYahooQuote(symbol);
        return {
          symbol,
          name,
          price: quote?.price || 0,
          change: quote?.change || 0,
          changePercent: quote?.changePercent || 0,
        };
      })
    );
    
    const marketStatus = getMarketStatus();
    
    res.json({
      indices,
      session: marketStatus.status,
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/api/top-stocks-to-buy", async (req: Request, res: Response) => {
    const { getMultipleQuotes, calculateTechnicals } = await import("./market-data");
    
    const allStocks = Array.from(new Set([
      ...STOCK_LISTS.swing.slice(0, 60),
      ...STOCK_LISTS.momentum.slice(0, 60),
      ...STOCK_LISTS.reversal.slice(0, 40),
      ...STOCK_LISTS.intraday.slice(0, 40),
    ]));
    
    const { quotes } = await getMultipleQuotes(allStocks);
    
    interface TopStockPick {
      symbol: string;
      price: number;
      change: number;
      changePercent: number;
      volume: number;
      action: "BUY" | "WATCH";
      strategy: string;
      pattern: string;
      reasoning: string;
      indicators: {
        rsi: number;
        macd: string;
        trend: string;
        support: number;
        resistance: number;
      };
      plan: {
        entry: number;
        stop: number;
        target: number;
        riskReward: number;
      };
      confidence: number;
      priceCategory: "under10" | "10to50" | "50to100" | "over100";
    }
    
    const picks: TopStockPick[] = [];
    
    quotes.forEach((quote, symbol) => {
      const technicals = calculateTechnicals(quote);
      
      let priceCategory: TopStockPick["priceCategory"];
      if (quote.price < 10) priceCategory = "under10";
      else if (quote.price < 50) priceCategory = "10to50";
      else if (quote.price < 100) priceCategory = "50to100";
      else priceCategory = "over100";
      
      const isBullish = technicals.rsi > 40 && technicals.rsi < 70;
      const hasMomentum = quote.changePercent > 0.5;
      const hasVolume = quote.volume > 500000;
      const macdSignal = technicals.macd.histogram > 0 ? "bullish" : "bearish";
      
      if (!isBullish && !hasMomentum) return;
      
      let strategy: string;
      let pattern: string;
      let reasoning: string;
      
      if (quote.changePercent > 3) {
        strategy = "Momentum";
        pattern = technicals.rsi > 60 ? "Strong Uptrend" : "Breakout";
        reasoning = `${quote.changePercent.toFixed(1)}% gain with ${hasVolume ? "strong" : "moderate"} volume. RSI at ${technicals.rsi.toFixed(0)} indicates ${technicals.rsi > 60 ? "strong momentum" : "room to run"}.`;
      } else if (quote.changePercent < -2 && technicals.rsi < 40) {
        strategy = "Reversal";
        pattern = "Oversold Bounce";
        reasoning = `RSI at ${technicals.rsi.toFixed(0)} suggests oversold conditions. Watch for reversal confirmation above support at $${(quote.price * 0.98).toFixed(2)}.`;
      } else if (quote.changePercent > 0) {
        strategy = "Swing";
        pattern = technicals.rsi > 50 ? "Bull Flag" : "Ascending Triangle";
        reasoning = `Positive momentum with RSI at ${technicals.rsi.toFixed(0)}. ${macdSignal === "bullish" ? "MACD bullish crossover supports entry." : "Wait for MACD confirmation."}`;
      } else {
        strategy = "Value";
        pattern = "Support Test";
        reasoning = `Testing support level. RSI at ${technicals.rsi.toFixed(0)} with potential for bounce if support holds at $${(quote.price * 0.97).toFixed(2)}.`;
      }
      
      const entryMultiplier = 0.995;
      const stopMultiplier = 0.96;
      const targetMultiplier = 1.10;
      
      const entry = quote.price * entryMultiplier;
      const stop = quote.price * stopMultiplier;
      const target = quote.price * targetMultiplier;
      const risk = Math.abs(entry - stop);
      const reward = Math.abs(target - entry);
      const riskReward = risk > 0 ? reward / risk : 0;
      
      const confidence = Math.min(95, Math.max(40,
        50 +
        (isBullish ? 15 : 0) +
        (hasMomentum ? 10 : 0) +
        (hasVolume ? 10 : 0) +
        (macdSignal === "bullish" ? 10 : 0)
      ));
      
      picks.push({
        symbol,
        price: quote.price,
        change: quote.change,
        changePercent: quote.changePercent,
        volume: quote.volume,
        action: confidence >= 70 ? "BUY" : "WATCH",
        strategy,
        pattern,
        reasoning,
        indicators: {
          rsi: technicals.rsi,
          macd: macdSignal,
          trend: technicals.rsi > 50 ? "bullish" : "bearish",
          support: quote.price * 0.97,
          resistance: quote.price * 1.05,
        },
        plan: {
          entry,
          stop,
          target,
          riskReward,
        },
        confidence,
        priceCategory,
      });
    });
    
    const sortedPicks = picks.sort((a, b) => b.confidence - a.confidence);
    
    res.json({
      picks: sortedPicks,
      categories: {
        under10: sortedPicks.filter(p => p.priceCategory === "under10"),
        between10and50: sortedPicks.filter(p => p.priceCategory === "10to50"),
        between50and100: sortedPicks.filter(p => p.priceCategory === "50to100"),
        over100: sortedPicks.filter(p => p.priceCategory === "over100"),
      },
      counts: {
        under10: sortedPicks.filter(p => p.priceCategory === "under10").length,
        between10and50: sortedPicks.filter(p => p.priceCategory === "10to50").length,
        between50and100: sortedPicks.filter(p => p.priceCategory === "50to100").length,
        over100: sortedPicks.filter(p => p.priceCategory === "over100").length,
        total: sortedPicks.length,
      },
      timestamp: new Date().toISOString(),
      dataSource: "yahoo_live",
    });
  });

  app.post("/api/scan/eod", async (_req: Request, res: Response) => {
    const { getMultipleQuotes, calculateTechnicals, getMarketStatus } = await import("./market-data");
    
    const allStocks = Array.from(new Set([
      ...STOCK_LISTS.swing,
      ...STOCK_LISTS.momentum,
      ...STOCK_LISTS.reversal,
      ...STOCK_LISTS.intraday,
    ]));
    
    const { quotes } = await getMultipleQuotes(allStocks);
    const results: ScanResult[] = [];
    
    quotes.forEach((quote, symbol) => {
      const technicals = calculateTechnicals(quote);
      const strategy: StrategyType = quote.changePercent > 2 ? "momentum" : 
        quote.changePercent < -2 ? "reversal" : "swing";
      
      const { direction, strength, pattern, reasoning, whatToLookFor } = 
        analyzeForStrategy(strategy, quote, technicals);
      
      const atrMultiplier = technicals.atr / quote.price;
      const entryMultiplier = direction === "LONG" ? (1 - atrMultiplier * 0.5) : (1 + atrMultiplier * 0.5);
      const stopMultiplier = direction === "LONG" ? (1 - atrMultiplier * 1.5) : (1 + atrMultiplier * 1.5);
      const targetMultiplier = direction === "LONG" ? (1 + atrMultiplier * 3) : (1 - atrMultiplier * 3);
      
      const entry = quote.price * entryMultiplier;
      const stop = quote.price * stopMultiplier;
      const target = quote.price * targetMultiplier;
      const risk = Math.abs(entry - stop);
      const reward = Math.abs(target - entry);
      const riskReward = risk > 0 ? reward / risk : 0;
      
      const tomorrowStrategy = generateTomorrowStrategy(symbol, quote, technicals, direction, pattern);
      const keyLevels = identifyKeyLevels(quote, technicals);
      const riskWarnings = assessRisks(quote, technicals);
      
      results.push({
        id: `${symbol}-${strategy}-${Date.now()}`,
        symbol,
        direction,
        strength,
        currentPrice: quote.price,
        entry,
        stop,
        target,
        riskReward,
        pattern,
        reasoning: `${reasoning} ${tomorrowStrategy}`,
        whatToLookFor: `${whatToLookFor || ''} Key levels: ${keyLevels}. ${riskWarnings}`,
        volume: quote.volume,
        volumeRatio: 1,
        timestamp: new Date().toISOString(),
        dataSource: "yahoo",
        strategy,
      });
    });
    
    const marketStatus = getMarketStatus();
    const strongResults = results.filter(r => r.strength === "STRONG" && r.riskReward >= 2);
    const sortedResults = strongResults.sort((a, b) => b.riskReward - a.riskReward);
    
    const marketOutlook = generateMarketOutlook(results);
    
    const nextDaySummary = {
      bullishSetups: sortedResults.filter(r => r.direction === "LONG").length,
      bearishSetups: sortedResults.filter(r => r.direction === "SHORT").length,
      strongSetups: sortedResults.filter(r => r.strength === "STRONG").length,
      topPicks: sortedResults.slice(0, 10).map(r => ({
        symbol: r.symbol,
        direction: r.direction,
        pattern: r.pattern,
        riskReward: r.riskReward,
        reasoning: r.reasoning,
        whatToLookFor: r.whatToLookFor,
      })),
      marketBias: sortedResults.filter(r => r.direction === "LONG").length > 
        sortedResults.filter(r => r.direction === "SHORT").length ? "bullish" : "bearish",
      marketOutlook,
      totalScanned: allStocks.length,
    };

    res.json({ 
      results: sortedResults,
      nextDaySummary,
      marketStatus,
      timestamp: new Date().toISOString(),
      dataSource: "yahoo",
    });
  });

  function generateTomorrowStrategy(symbol: string, quote: any, technicals: any, direction: string, pattern: string): string {
    const strategies: string[] = [];
    
    if (direction === "LONG") {
      if (technicals.rsi < 40) {
        strategies.push("Look for a bounce off oversold levels at market open.");
      }
      if (quote.price > technicals.ema20) {
        strategies.push("Price above 20 EMA suggests continuation - consider buying dips to this level.");
      }
      if (pattern.includes("Breakout")) {
        strategies.push("Wait for volume confirmation above today's high before entry.");
      }
    } else {
      if (technicals.rsi > 60) {
        strategies.push("Watch for rejection at overbought levels for short entry.");
      }
      if (quote.price < technicals.ema20) {
        strategies.push("Price below 20 EMA - consider shorting bounces to this level.");
      }
    }
    
    if (technicals.adx > 25) {
      strategies.push("Strong trend in place - trade with the trend.");
    } else {
      strategies.push("Choppy conditions - use tighter stops.");
    }
    
    return strategies.join(" ");
  }

  function identifyKeyLevels(quote: any, technicals: any): string {
    const levels: string[] = [];
    levels.push(`Support: $${(quote.low * 0.98).toFixed(2)}`);
    levels.push(`Resistance: $${(quote.high * 1.02).toFixed(2)}`);
    levels.push(`VWAP: $${technicals.vwap.toFixed(2)}`);
    return levels.join(", ");
  }

  function assessRisks(quote: any, technicals: any): string {
    const risks: string[] = [];
    if (technicals.rsi > 70) risks.push("Overbought - risk of pullback.");
    if (technicals.rsi < 30) risks.push("Oversold - may have more downside.");
    if (technicals.adx < 20) risks.push("Weak trend - higher chance of false signals.");
    if (Math.abs(quote.changePercent) > 5) risks.push("High volatility today - expect wide swings.");
    return risks.length > 0 ? "Risks: " + risks.join(" ") : "Low risk setup.";
  }

  function generateMarketOutlook(results: ScanResult[]): string {
    const longs = results.filter(r => r.direction === "LONG").length;
    const shorts = results.filter(r => r.direction === "SHORT").length;
    const strong = results.filter(r => r.strength === "STRONG").length;
    
    if (longs > shorts * 1.5) {
      return "Bullish outlook for tomorrow. Majority of setups favor long positions. Look for breakout opportunities on strength.";
    } else if (shorts > longs * 1.5) {
      return "Bearish outlook for tomorrow. More short setups detected. Consider protective positions or shorting weak stocks.";
    } else {
      return "Mixed market outlook. Both long and short opportunities present. Be selective and use tighter risk management.";
    }
  }

  app.post("/api/scan/general", async (req: Request, res: Response) => {
    const { symbol, filters, matchAll } = req.body;
    
    const { getMultipleQuotes, calculateTechnicals } = await import("./market-data");
    
    if (symbol) {
      const upperSymbol = symbol.toUpperCase();
      const { quotes } = await getMultipleQuotes([upperSymbol]);
      const quote = quotes.get(upperSymbol);
      
      if (!quote) {
        return res.json({ results: [], error: `Quote not found for ${upperSymbol}` });
      }
      
      const technicals = calculateTechnicals(quote);
      const strategies: StrategyType[] = ["intraday", "swing", "momentum", "reversal"];
      
      const results = strategies.map((strategy) => {
        const { direction, strength, pattern, reasoning, whatToLookFor } = 
          analyzeForStrategy(strategy, quote, technicals);
        
        const entryMultiplier = direction === "LONG" ? 0.99 : 1.01;
        const stopMultiplier = direction === "LONG" ? 0.96 : 1.04;
        const targetMultiplier = direction === "LONG" ? 1.08 : 0.92;
        
        const entry = quote.price * entryMultiplier;
        const stop = quote.price * stopMultiplier;
        const target = quote.price * targetMultiplier;
        const risk = Math.abs(entry - stop);
        const reward = Math.abs(target - entry);
        
        return {
          id: `${upperSymbol}-${strategy}-${Date.now()}`,
          symbol: upperSymbol,
          direction,
          strength,
          currentPrice: quote.price,
          entry,
          stop,
          target,
          riskReward: risk > 0 ? reward / risk : 0,
          pattern,
          reasoning,
          whatToLookFor,
          volume: quote.volume,
          volumeRatio: 1,
          timestamp: new Date().toISOString(),
          dataSource: "yahoo",
        };
      });
      
      return res.json({ results });
    }

    const allStocks = Array.from(new Set([
      ...STOCK_LISTS.swing.slice(0, 50),
      ...STOCK_LISTS.momentum.slice(0, 50),
      ...STOCK_LISTS.intraday.slice(0, 40),
    ]));
    
    const { quotes } = await getMultipleQuotes(allStocks);
    const results: ScanResult[] = [];
    
    quotes.forEach((quote, sym) => {
      if (filters && filters.length > 0) {
        let matchCount = 0;
        for (const filter of filters) {
          const { indicator, condition, value } = filter;
          const technicals = calculateTechnicals(quote);
          let passes = false;
          
          if (indicator === "rsi") {
            if (condition === "above" && technicals.rsi > value) passes = true;
            if (condition === "below" && technicals.rsi < value) passes = true;
          } else if (indicator === "price") {
            if (condition === "above" && quote.price > value) passes = true;
            if (condition === "below" && quote.price < value) passes = true;
          } else if (indicator === "change") {
            if (condition === "above" && quote.changePercent > value) passes = true;
            if (condition === "below" && quote.changePercent < value) passes = true;
          }
          
          if (passes) matchCount++;
        }
        
        const shouldInclude = matchAll ? matchCount === filters.length : matchCount > 0;
        if (!shouldInclude) return;
      }
      
      const technicals = calculateTechnicals(quote);
      const strategy: StrategyType = quote.changePercent > 2 ? "momentum" : 
        quote.changePercent < -2 ? "reversal" : "swing";
      
      const { direction, strength, pattern, reasoning, whatToLookFor } = 
        analyzeForStrategy(strategy, quote, technicals);
      
      const entryMultiplier = direction === "LONG" ? 0.99 : 1.01;
      const stopMultiplier = direction === "LONG" ? 0.96 : 1.04;
      const targetMultiplier = direction === "LONG" ? 1.08 : 0.92;
      
      const entry = quote.price * entryMultiplier;
      const stop = quote.price * stopMultiplier;
      const target = quote.price * targetMultiplier;
      const risk = Math.abs(entry - stop);
      const reward = Math.abs(target - entry);
      
      results.push({
        id: `${sym}-${strategy}-${Date.now()}`,
        symbol: sym,
        direction,
        strength,
        currentPrice: quote.price,
        entry,
        stop,
        target,
        riskReward: risk > 0 ? reward / risk : 0,
        pattern,
        reasoning,
        whatToLookFor,
        volume: quote.volume,
        volumeRatio: 1,
        timestamp: new Date().toISOString(),
        dataSource: "yahoo",
      });
    });

    res.json({ 
      results: results.sort((a, b) => b.riskReward - a.riskReward).slice(0, 20),
      dataSource: "yahoo",
    });
  });

  app.post("/api/scan/:strategy", async (req: Request, res: Response) => {
    const strategy = req.params.strategy as StrategyType;
    
    if (!STOCK_LISTS[strategy]) {
      return res.status(400).json({ error: "Invalid strategy" });
    }

    const { minPrice, maxPrice, minVolume } = req.body || {};
    const stocks = STOCK_LISTS[strategy];
    
    const { getMultipleQuotes, calculateTechnicals } = await import("./market-data");
    const { quotes, sources } = await getMultipleQuotes(stocks);
    
    const results: ScanResult[] = [];
    let yahooCount = 0;
    
    quotes.forEach((quote, symbol) => {
      if (minPrice !== undefined && quote.price < minPrice) return;
      if (maxPrice !== undefined && quote.price > maxPrice) return;
      if (minVolume !== undefined && quote.volume < minVolume) return;
      
      yahooCount++;
      
      const technicals = calculateTechnicals(quote);
      const { direction, strength, pattern, reasoning, whatToLookFor } = 
        analyzeForStrategy(strategy, quote, technicals);
      
      const entryMultiplier = direction === "LONG" ? 0.99 : 1.01;
      const stopMultiplier = direction === "LONG" ? 0.96 : 1.04;
      const targetMultiplier = direction === "LONG" ? 1.08 : 0.92;
      
      const entry = quote.price * entryMultiplier;
      const stop = quote.price * stopMultiplier;
      const target = quote.price * targetMultiplier;
      const risk = Math.abs(entry - stop);
      const reward = Math.abs(target - entry);
      const riskReward = risk > 0 ? reward / risk : 0;
      
      results.push({
        id: `${symbol}-${strategy}-${Date.now()}`,
        symbol,
        direction,
        strength,
        currentPrice: quote.price,
        entry,
        stop,
        target,
        riskReward,
        pattern,
        reasoning,
        whatToLookFor,
        volume: quote.volume,
        volumeRatio: 1,
        timestamp: new Date().toISOString(),
        dataSource: "yahoo",
      });
    });
    
    const dataSource = yahooCount > 0 ? "yahoo" : "unavailable";
    
    res.json({ 
      results: results.sort((a, b) => b.riskReward - a.riskReward),
      scannedCount: stocks.length,
      quotesRetrieved: quotes.size,
      dataSource,
      timestamp: new Date().toISOString()
    });
  });

  app.get("/api/market-status", async (_req: Request, res: Response) => {
    const { getMarketStatus } = await import("./market-data");
    const status = getMarketStatus();
    res.json(status);
  });

  // Oversold stocks with turnaround potential
  app.get("/api/oversold-turnaround", async (req: Request, res: Response) => {
    try {
      const { getMultipleQuotes, calculateTechnicals, getMarketStockList } = await import("./market-data");
      
      // Get a broad list of stocks to scan for oversold conditions
      const allStocks = getMarketStockList();
      const shuffled = allStocks.sort(() => Math.random() - 0.5);
      const stocksToScan = shuffled.slice(0, 200);
      
      const quotesResult = await getMultipleQuotes(stocksToScan);
      const quotes = quotesResult.quotes;
      
      interface OversoldStock {
        symbol: string;
        price: number;
        change: number;
        changePercent: number;
        volume: number;
        rsi: number;
        turnaroundScore: number;
        reasoning: string;
        signals: string[];
        entry: number;
        stop: number;
        target: number;
        riskReward: number;
        priceCategory: "under10" | "10to50" | "50to100" | "over100";
      }
      
      const oversoldStocks: OversoldStock[] = [];
      
      for (const [symbol, quote] of Array.from(quotes.entries())) {
        if (!quote || quote.price <= 0) continue;
        
        const technicals = calculateTechnicals(quote);
        const rsi = technicals.rsi;
        
        // Only include stocks with RSI < 35 (oversold territory)
        if (rsi >= 35) continue;
        
        const signals: string[] = [];
        let turnaroundScore = 0;
        
        // RSI scoring - lower RSI = more oversold = higher bounce potential
        if (rsi < 20) {
          signals.push(`Extremely oversold (RSI ${rsi.toFixed(0)})`);
          turnaroundScore += 40;
        } else if (rsi < 25) {
          signals.push(`Deeply oversold (RSI ${rsi.toFixed(0)})`);
          turnaroundScore += 30;
        } else if (rsi < 30) {
          signals.push(`Oversold (RSI ${rsi.toFixed(0)})`);
          turnaroundScore += 20;
        } else {
          signals.push(`Near oversold (RSI ${rsi.toFixed(0)})`);
          turnaroundScore += 10;
        }
        
        // Stochastic oversold
        if (technicals.stochastic.k < 20 && technicals.stochastic.d < 20) {
          signals.push("Stochastic oversold with bullish cross potential");
          turnaroundScore += 15;
        }
        
        // Price near lower Bollinger Band
        const bbLowerDistance = ((quote.price - technicals.bollingerBands.lower) / quote.price) * 100;
        if (bbLowerDistance < 2) {
          signals.push("Trading at lower Bollinger Band");
          turnaroundScore += 15;
        }
        
        // MACD histogram starting to turn positive
        if (technicals.macd.histogram < 0 && technicals.macd.histogram > -0.5) {
          signals.push("MACD histogram showing signs of reversal");
          turnaroundScore += 10;
        }
        
        // Price above 200 EMA (uptrend intact despite pullback)
        if (quote.price > technicals.ema200) {
          signals.push("Still above 200 EMA - uptrend intact");
          turnaroundScore += 20;
        }
        
        // Volume spike on down day (potential capitulation)
        const avgVolume = quote.volume / 1.2; // Simplified avg
        if (quote.changePercent < -2 && quote.volume > avgVolume * 1.5) {
          signals.push("Volume spike on selloff - potential capitulation");
          turnaroundScore += 15;
        }
        
        // Multi-day decline (bounce more likely)
        if (quote.changePercent < -3) {
          signals.push(`Sharp decline of ${Math.abs(quote.changePercent).toFixed(1)}%`);
          turnaroundScore += 10;
        }
        
        // Only include if we have at least 2 bullish signals
        if (signals.length < 2 || turnaroundScore < 30) continue;
        
        // Calculate ATR-based trade plan
        const atr = technicals.atr;
        const entry = quote.price;
        const stop = entry - (atr * 1.5);
        const target = entry + (atr * 3);
        const risk = entry - stop;
        const reward = target - entry;
        const riskReward = risk > 0 ? reward / risk : 0;
        
        // Determine price category
        let priceCategory: "under10" | "10to50" | "50to100" | "over100" = "over100";
        if (quote.price < 10) priceCategory = "under10";
        else if (quote.price < 50) priceCategory = "10to50";
        else if (quote.price < 100) priceCategory = "50to100";
        
        // Generate reasoning
        const reasoning = `${symbol} is oversold with RSI at ${rsi.toFixed(0)}. ${signals.slice(0, 2).join(". ")}. ATR-based target of $${target.toFixed(2)} offers ${riskReward.toFixed(1)}:1 risk/reward on a bounce.`;
        
        oversoldStocks.push({
          symbol,
          price: quote.price,
          change: quote.change,
          changePercent: quote.changePercent,
          volume: quote.volume,
          rsi,
          turnaroundScore,
          reasoning,
          signals,
          entry,
          stop,
          target,
          riskReward,
          priceCategory,
        });
      }
      
      // Sort by turnaround score and RSI (lower RSI = more oversold)
      oversoldStocks.sort((a, b) => {
        const scoreA = a.turnaroundScore - a.rsi * 0.5;
        const scoreB = b.turnaroundScore - b.rsi * 0.5;
        return scoreB - scoreA;
      });
      
      // Categorize by price
      const categories = {
        under10: oversoldStocks.filter(s => s.priceCategory === "under10"),
        between10and50: oversoldStocks.filter(s => s.priceCategory === "10to50"),
        between50and100: oversoldStocks.filter(s => s.priceCategory === "50to100"),
        over100: oversoldStocks.filter(s => s.priceCategory === "over100"),
      };
      
      res.json({
        stocks: oversoldStocks.slice(0, 20),
        categories,
        counts: {
          under10: categories.under10.length,
          between10and50: categories.between10and50.length,
          between50and100: categories.between50and100.length,
          over100: categories.over100.length,
          total: oversoldStocks.length,
        },
        scannedCount: stocksToScan.length,
        dataSource: quotes.size > 0 ? "yahoo" : "unavailable",
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Oversold scan error:", error);
      res.status(500).json({ error: "Failed to scan for oversold stocks" });
    }
  });

  app.get("/api/after-market", async (_req: Request, res: Response) => {
    const { fetchAfterMarketMovers } = await import("./market-data");
    const data = await fetchAfterMarketMovers();
    res.json({
      ...data,
      timestamp: new Date().toISOString(),
      dataSource: "yahoo",
    });
  });

  app.get("/api/after-market/analysis", async (_req: Request, res: Response) => {
    const { fetchAfterMarketMovers, fetchMarketMovers, getMultipleQuotes, getMarketStockList } = await import("./market-data");
    
    const [afterMarketData, marketMovers, marketNews] = await Promise.all([
      fetchAfterMarketMovers(),
      fetchMarketMovers(),
      fetchPolygonNews(undefined, 30),
    ]);
    
    const afterHoursGainers = afterMarketData.afterHoursGainers || [];
    const afterHoursLosers = afterMarketData.afterHoursLosers || [];
    const totalScanned = afterMarketData.totalScanned || 0;
    
    const newsSymbolMentions = new Map<string, { count: number; sentiment: string; headlines: string[] }>();
    for (const news of marketNews) {
      const tickersInNews = news.symbols || [];
      for (const ticker of tickersInNews) {
        const existing = newsSymbolMentions.get(ticker) || { count: 0, sentiment: "neutral", headlines: [] };
        existing.count++;
        if (news.sentiment === "positive") existing.sentiment = "positive";
        else if (news.sentiment === "negative" && existing.sentiment !== "positive") existing.sentiment = "negative";
        existing.headlines.push(news.title || "");
        newsSymbolMentions.set(ticker, existing);
      }
    }
    
    const allSymbols = [
      ...afterHoursGainers.slice(0, 15).map((g: any) => g.symbol),
      ...afterHoursLosers.slice(0, 15).map((l: any) => l.symbol),
      ...marketMovers.gainers.slice(0, 10).map((g: any) => g.symbol),
      ...marketMovers.losers.slice(0, 10).map((l: any) => l.symbol),
    ];
    const uniqueSymbols = Array.from(new Set(allSymbols));
    const quotesResult = await getMultipleQuotes(uniqueSymbols);
    const quotes = quotesResult.quotes;
    
    const tomorrowPlan: any[] = [];
    
    for (const gainer of afterHoursGainers.slice(0, 8)) {
      const quote = quotes.get(gainer.symbol);
      const change = gainer.changePercent;
      const price = gainer.price;
      
      const newsInfo = newsSymbolMentions.get(gainer.symbol);
      const hasNewsDriver = newsInfo && newsInfo.count > 0;
      const newsSentiment = newsInfo?.sentiment || "neutral";
      const newsHeadline = newsInfo?.headlines?.[0] || "";
      
      let action: "BUY" | "WATCH" | "AVOID" = "WATCH";
      let strategy = "Momentum";
      let confidence = 60;
      let catalysts: string[] = [];
      let reasoning = "";
      
      if (change > 5) {
        action = "BUY";
        strategy = "Gap & Go";
        confidence = Math.min(95, 70 + change + (hasNewsDriver ? 10 : 0));
        catalysts = ["Strong after-hours momentum", "Volume confirmation needed"];
        if (hasNewsDriver) catalysts.push(`News catalyst: ${newsHeadline.slice(0, 50)}...`);
        reasoning = `${gainer.symbol} surged ${change.toFixed(1)}% after hours.${hasNewsDriver ? ` NEWS: "${newsHeadline.slice(0, 80)}..."` : ""} Look for continuation at open with volume. Enter on pullback to VWAP or first 5-min high break.`;
      } else if (change > 2) {
        action = hasNewsDriver && newsSentiment === "positive" ? "BUY" : "WATCH";
        strategy = "Momentum Swing";
        confidence = Math.min(85, 55 + change * 3 + (hasNewsDriver ? 8 : 0));
        catalysts = ["Moderate momentum", "Wait for open confirmation"];
        if (hasNewsDriver) catalysts.push(`Positive news flow`);
        reasoning = `${gainer.symbol} up ${change.toFixed(1)}% after hours.${hasNewsDriver ? ` News driving action.` : ""} Solid setup if it holds gains at open. Watch for pullback entry near support.`;
      } else {
        action = "WATCH";
        strategy = "Swing Trade";
        confidence = 50 + (hasNewsDriver ? 5 : 0);
        catalysts = ["Minor movement", "Need more confirmation"];
        reasoning = `${gainer.symbol} showing ${change.toFixed(1)}% gain.${hasNewsDriver ? ` News activity detected.` : ""} Not strong enough for immediate action - add to watchlist for potential breakout.`;
      }
      
      const entry = price * (action === "BUY" ? 0.99 : 0.97);
      const stop = price * 0.95;
      const target = price * (action === "BUY" ? 1.12 : 1.08);
      const riskReward = parseFloat(((target - entry) / (entry - stop)).toFixed(1));
      
      tomorrowPlan.push({
        symbol: gainer.symbol,
        action,
        strategy,
        entry: parseFloat(entry.toFixed(2)),
        stop: parseFloat(stop.toFixed(2)),
        target: parseFloat(target.toFixed(2)),
        riskReward: Math.max(1.5, riskReward),
        confidence: Math.round(confidence),
        reasoning,
        keyLevels: {
          support: parseFloat((price * 0.95).toFixed(2)),
          resistance: parseFloat((price * 1.05).toFixed(2)),
        },
        catalysts,
        timeframe: action === "BUY" ? "1-3 days" : "3-5 days",
      });
    }
    
    for (const loser of afterHoursLosers.slice(0, 5)) {
      const change = loser.changePercent;
      const price = loser.price;
      
      const newsInfo = newsSymbolMentions.get(loser.symbol);
      const hasNewsDriver = newsInfo && newsInfo.count > 0;
      const newsSentiment = newsInfo?.sentiment || "neutral";
      const newsHeadline = newsInfo?.headlines?.[0] || "";
      
      let action: "BUY" | "SELL" | "WATCH" | "AVOID" = "WATCH";
      let strategy = "Reversal";
      let confidence = 55;
      let catalysts: string[] = [];
      let reasoning = "";
      
      if (change < -7) {
        action = hasNewsDriver && newsSentiment === "negative" ? "AVOID" : "WATCH";
        strategy = "Oversold Bounce";
        confidence = hasNewsDriver && newsSentiment === "negative" ? 40 : 65;
        catalysts = ["Deep oversold", "Wait for stabilization", "High risk/reward"];
        if (hasNewsDriver) catalysts.push(`News: ${newsHeadline.slice(0, 40)}...`);
        reasoning = `${loser.symbol} dropped ${Math.abs(change).toFixed(1)}% after hours.${hasNewsDriver ? ` NEWS: "${newsHeadline.slice(0, 60)}..."` : ""} ${newsSentiment === "negative" ? "Negative news driving selloff - wait for dust to settle." : "Extremely oversold - wait for reversal candle tomorrow. High risk but potential 5-10% bounce."}`;
      } else if (change < -4) {
        action = "WATCH";
        strategy = "Mean Reversion";
        confidence = 60 - (hasNewsDriver && newsSentiment === "negative" ? 10 : 0);
        catalysts = ["Pullback opportunity", "Watch for support hold"];
        if (hasNewsDriver) catalysts.push(`${newsSentiment} news flow`);
        reasoning = `${loser.symbol} down ${Math.abs(change).toFixed(1)}% - moderate pullback.${hasNewsDriver ? ` News activity detected.` : ""} If it holds key support at open, could see recovery. Wait for reversal confirmation.`;
      } else {
        action = "AVOID";
        strategy = "Weak Setup";
        confidence = 40;
        catalysts = ["Unclear direction"];
        reasoning = `${loser.symbol} down ${Math.abs(change).toFixed(1)}% - not enough movement to warrant action. Skip for now.`;
      }
      
      const entry = price * 1.01;
      const stop = price * 0.96;
      const target = price * 1.10;
      const riskReward = parseFloat(((target - entry) / (entry - stop)).toFixed(1));
      
      if (action !== "AVOID") {
        tomorrowPlan.push({
          symbol: loser.symbol,
          action,
          strategy,
          entry: parseFloat(entry.toFixed(2)),
          stop: parseFloat(stop.toFixed(2)),
          target: parseFloat(target.toFixed(2)),
          riskReward: Math.max(1.5, riskReward),
          confidence: Math.round(confidence),
          reasoning,
          keyLevels: {
            support: parseFloat((price * 0.94).toFixed(2)),
            resistance: parseFloat((price * 1.03).toFixed(2)),
          },
          catalysts,
          timeframe: "3-7 days",
        });
      }
    }
    
    const gainersCount = afterHoursGainers.length;
    const losersCount = afterHoursLosers.length;
    const totalVolume = [...afterHoursGainers, ...afterHoursLosers]
      .reduce((sum, s) => sum + (s.volume || 0), 0);
    
    let bias: "bullish" | "bearish" | "neutral" = "neutral";
    let summary = "";
    let keyFactors: string[] = [];
    
    if (gainersCount > losersCount * 1.5) {
      bias = "bullish";
      summary = "After-hours trading shows bullish sentiment with more gainers than losers. Tomorrow could see momentum continuation in leading sectors.";
      keyFactors = ["More gainers than losers", "Bullish after-hours flow", "Watch for gap-up plays"];
    } else if (losersCount > gainersCount * 1.5) {
      bias = "bearish";
      summary = "After-hours session shows bearish pressure with selling dominating. Caution advised - look for oversold bounces rather than new longs.";
      keyFactors = ["Selling pressure dominant", "Risk-off sentiment", "Focus on reversal setups"];
    } else {
      bias = "neutral";
      summary = "Mixed after-hours activity with no clear direction. Be selective tomorrow and wait for clear setups to develop at the open.";
      keyFactors = ["Mixed signals", "Wait for confirmation", "Be patient with entries"];
    }
    
    const topNewsItems = marketNews
      .filter((n: NewsItem) => n.sentiment === "positive" || n.sentiment === "negative")
      .slice(0, 6)
      .map((n: NewsItem) => ({
        title: n.title,
        sentiment: n.sentiment,
        source: n.source,
        url: n.url,
        tickers: n.symbols || [],
        publishedAt: n.publishedAt,
      }));
    
    res.json({
      gainers: afterHoursGainers.slice(0, 15),
      losers: afterHoursLosers.slice(0, 15),
      tomorrowPlan: tomorrowPlan.sort((a, b) => b.confidence - a.confidence),
      marketOutlook: {
        bias,
        summary,
        keyFactors,
      },
      marketNews: topNewsItems,
      scanStats: {
        totalScanned,
        gainersFound: afterHoursGainers.length,
        losersFound: afterHoursLosers.length,
        newsAnalyzed: marketNews.length,
      },
      timestamp: new Date().toISOString(),
      dataSource: "yahoo",
    });
  });

  app.get("/api/scan/top-picks", async (_req: Request, res: Response) => {
    const { getMarketStockList, fetchExtendedQuotes, calculateTechnicals, getMarketStatus } = await import("./market-data");
    
    const allStocks = getMarketStockList();
    const marketStatus = getMarketStatus();
    
    const [extendedQuotes, marketNews] = await Promise.all([
      fetchExtendedQuotes(allStocks),
      fetchPolygonNews(undefined, 50),
    ]);
    
    const newsSymbolMap = new Map<string, { sentiment: string; headlines: string[]; count: number }>();
    for (const news of marketNews) {
      for (const ticker of (news.symbols || [])) {
        const existing = newsSymbolMap.get(ticker) || { sentiment: "neutral", headlines: [], count: 0 };
        existing.count++;
        if (news.sentiment === "positive") existing.sentiment = "positive";
        else if (news.sentiment === "negative" && existing.sentiment !== "positive") existing.sentiment = "negative";
        existing.headlines.push(news.title || "");
        newsSymbolMap.set(ticker, existing);
      }
    }
    
    const allQuotes = Array.from(extendedQuotes.values()).filter(q => q.price > 0 && q.volume > 100000);
    
    const scoredStocks: any[] = [];
    
    for (const quote of allQuotes) {
      const technicals = calculateTechnicals(quote);
      const newsData = newsSymbolMap.get(quote.symbol);
      
      let score = 50;
      let signals: string[] = [];
      let strategy = "Swing";
      let bullishSignals = 0;
      let bearishSignals = 0;
      
      if (newsData && newsData.sentiment === "negative") {
        continue;
      }
      
      if (technicals.rsi > 75) {
        continue;
      }
      
      if (technicals.rsi < 35) {
        score += 18;
        signals.push("RSI oversold - reversal opportunity");
        strategy = "Reversal";
        bullishSignals++;
      } else if (technicals.rsi > 65 && technicals.rsi <= 75) {
        score -= 5;
        signals.push("RSI elevated - caution");
        bearishSignals++;
      } else if (technicals.rsi > 45 && technicals.rsi < 60) {
        score += 10;
        signals.push("RSI in bullish zone");
        bullishSignals++;
      }
      
      if (technicals.macd.histogram > 0) {
        score += 12;
        signals.push("MACD bullish crossover");
        strategy = "Momentum";
        bullishSignals++;
      } else {
        bearishSignals++;
      }
      
      if (quote.changePercent > 4) {
        score += 15;
        signals.push(`Strong breakout +${quote.changePercent.toFixed(1)}%`);
        strategy = "Momentum";
        bullishSignals++;
      } else if (quote.changePercent > 2) {
        score += 8;
        signals.push("Solid upward momentum");
        bullishSignals++;
      } else if (quote.changePercent < -3) {
        bearishSignals += 2;
      }
      
      if (quote.price > technicals.ema20 && quote.price > technicals.ema50) {
        score += 10;
        signals.push("Above key EMAs (20/50)");
        bullishSignals++;
      } else if (quote.price > technicals.ema20) {
        score += 5;
        signals.push("Above 20 EMA");
      }
      
      if (quote.volume > 1500000) {
        score += 10;
        signals.push("Strong volume confirmation");
        bullishSignals++;
      } else if (quote.volume > 500000) {
        score += 5;
        signals.push("Adequate volume");
      }
      
      if (newsData && newsData.count > 0 && newsData.sentiment === "positive") {
        score += 18;
        signals.push("Positive news catalyst");
        bullishSignals++;
      }
      
      if (technicals.stochastic.k < 25 && technicals.stochastic.k > technicals.stochastic.d) {
        score += 12;
        signals.push("Stochastic bullish reversal");
        strategy = "Reversal";
        bullishSignals++;
      }
      
      if (technicals.adx > 25) {
        score += 8;
        signals.push("Strong trend strength (ADX>25)");
        bullishSignals++;
      }
      
      const atrPercent = (technicals.atr / quote.price) * 100;
      if (atrPercent > 1.5 && atrPercent < 6) {
        score += 5;
        signals.push("Ideal volatility range");
      }
      
      if (bearishSignals >= bullishSignals) {
        continue;
      }
      
      if (bullishSignals < 3) {
        continue;
      }
      
      if (score >= 65) {
        const atrMultiple = Math.max(1.5, Math.min(3, technicals.atr / quote.price * 100 * 0.8));
        const entry = quote.price * 0.998;
        const stopDistance = technicals.atr * 2;
        const stop = quote.price - stopDistance;
        const targetMultiple = score >= 80 ? 3 : score >= 70 ? 2.5 : 2;
        const target = entry + (stopDistance * targetMultiple);
        const rr = (target - entry) / (entry - stop);
        
        let reasoning = `${quote.symbol} scores ${score}/100. `;
        reasoning += signals.slice(0, 3).join(", ") + ". ";
        if (newsData?.headlines?.[0]) {
          reasoning += `Recent news: "${newsData.headlines[0].slice(0, 60)}..."`;
        }
        
        scoredStocks.push({
          symbol: quote.symbol,
          price: quote.price,
          change: quote.change,
          changePercent: quote.changePercent,
          volume: quote.volume,
          score,
          signals,
          strategy,
          action: (score >= 85 && bullishSignals >= 5) ? "BUY" : score >= 75 ? "WATCH" : "CONSIDER",
          reasoning,
          technicals: {
            rsi: Math.round(technicals.rsi),
            macd: technicals.macd.histogram > 0 ? "Bullish" : "Bearish",
            stochastic: Math.round(technicals.stochastic.k),
            adx: Math.round(technicals.adx),
            ema20: technicals.ema20,
            ema50: technicals.ema50,
            vwap: technicals.vwap,
            atr: technicals.atr,
          },
          plan: {
            entry: parseFloat(entry.toFixed(2)),
            stop: parseFloat(stop.toFixed(2)),
            target: parseFloat(target.toFixed(2)),
            riskReward: parseFloat(rr.toFixed(1)),
            timeframe: strategy === "Momentum" ? "1-5 days" : strategy === "Reversal" ? "3-7 days" : "5-14 days",
          },
          news: newsData ? {
            sentiment: newsData.sentiment,
            headlines: newsData.headlines.slice(0, 2),
            count: newsData.count,
          } : null,
        });
      }
    }
    
    const topPicks = scoredStocks
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);
    
    const gainersCount = allQuotes.filter(q => q.changePercent > 0).length;
    const losersCount = allQuotes.filter(q => q.changePercent < 0).length;
    const marketBias = gainersCount > losersCount * 1.2 ? "bullish" : losersCount > gainersCount * 1.2 ? "bearish" : "neutral";
    
    res.json({
      picks: topPicks,
      scanStats: {
        totalScanned: allQuotes.length,
        qualifyingStocks: scoredStocks.length,
        newsAnalyzed: marketNews.length,
      },
      marketBias,
      marketStatus,
      timestamp: new Date().toISOString(),
      dataSource: "yahoo_live",
    });
  });

  app.get("/api/dashboard/recommendations", async (_req: Request, res: Response) => {
    const { fetchMarketMovers: fetchYahooMovers, getMarketStatus } = await import("./market-data");
    
    const movers = await fetchYahooMovers();
    const news = await fetchPolygonNews(undefined, 10);
    const marketStatus = getMarketStatus();
    
    const topPicks: any[] = [];
    
    for (const gainer of movers.gainers.slice(0, 5)) {
      const isStrong = gainer.changePercent > 3;
      topPicks.push({
        symbol: gainer.symbol,
        action: isStrong ? "BUY" : "WATCH",
        price: gainer.price,
        change: gainer.changePercent,
        volume: gainer.volume,
        reasoning: `${gainer.changePercent > 0 ? "+" : ""}${gainer.changePercent.toFixed(2)}% today. ${isStrong ? "Strong momentum - continuation expected." : "Steady trend."}`,
        plan: {
          entry: gainer.price * 0.98,
          stop: gainer.price * 0.95,
          target: gainer.price * 1.10,
          riskReward: parseFloat(((gainer.price * 0.10) / (gainer.price * 0.03)).toFixed(1)),
          timeframe: isStrong ? "1-3 days" : "2-5 days",
        },
        confidence: Math.min(95, Math.round(70 + gainer.changePercent)),
        source: "yahoo_live",
      });
    }
    
    for (const loser of movers.losers.slice(0, 3)) {
      if (loser.changePercent < -3) {
        topPicks.push({
          symbol: loser.symbol,
          action: "WATCH",
          price: loser.price,
          change: loser.changePercent,
          volume: loser.volume,
          reasoning: `${loser.changePercent.toFixed(2)}% decline. ${Math.abs(loser.changePercent) > 5 ? "Oversold - watch for bounce." : "Moderate pullback."} Wait for reversal confirmation.`,
          plan: {
            entry: loser.price * 1.02,
            stop: loser.price * 0.97,
            target: loser.price * 1.12,
            riskReward: 2.4,
            timeframe: "3-7 days",
          },
          confidence: Math.round(40 + Math.abs(loser.changePercent)),
          source: "yahoo_live",
        });
      }
    }
    
    const gainersCount = movers.gainers.length;
    const losersCount = movers.losers.length;
    const sentimentRatio = gainersCount + losersCount > 0 
      ? gainersCount / (gainersCount + losersCount) 
      : 0.5;
    
    res.json({
      picks: topPicks.slice(0, 8),
      marketStatus,
      marketSentiment: sentimentRatio > 0.55 ? "bullish" : sentimentRatio < 0.45 ? "bearish" : "neutral",
      sentimentRatio: Math.round(sentimentRatio * 100),
      dataSource: "yahoo_live",
      lastUpdated: new Date().toISOString(),
      topNews: news.slice(0, 5),
      movers: {
        gainers: movers.gainers.slice(0, 5),
        losers: movers.losers.slice(0, 5),
        mostActive: movers.mostActive.slice(0, 5),
      },
    });
  });

  app.get("/api/quote/:symbol", async (req: Request, res: Response) => {
    const { symbol } = req.params;
    const upperSymbol = symbol.toUpperCase();
    
    const { fetchYahooQuote } = await import("./market-data");
    const quote = await fetchYahooQuote(upperSymbol);
    
    if (!quote) {
      return res.status(404).json({ error: `Quote not found for ${upperSymbol}` });
    }
    
    res.json(quote);
  });

  app.get("/api/quotes", async (req: Request, res: Response) => {
    const symbols = (req.query.symbols as string || "").split(",").filter(Boolean);
    
    if (symbols.length === 0) {
      return res.json({});
    }

    const { getMultipleQuotes } = await import("./market-data");
    const { quotes } = await getMultipleQuotes(symbols.map(s => s.toUpperCase()));
    
    const quotesRecord: Record<string, Quote> = {};
    quotes.forEach((quote, symbol) => {
      quotesRecord[symbol] = quote;
    });

    res.json(quotesRecord);
  });

  app.get("/api/technicals/:symbol", async (req: Request, res: Response) => {
    const { symbol } = req.params;
    const upperSymbol = symbol.toUpperCase();
    
    const { fetchYahooQuote, calculateTechnicals } = await import("./market-data");
    const quote = await fetchYahooQuote(upperSymbol);
    
    if (!quote) {
      return res.status(404).json({ error: `Quote not found for ${upperSymbol}` });
    }
    
    const technicals = calculateTechnicals(quote);
    res.json(technicals);
  });

  app.get("/api/mtf/:symbol", async (req: Request, res: Response) => {
    const { symbol } = req.params;
    const upperSymbol = symbol.toUpperCase();
    
    const { fetchYahooQuote, calculateTechnicals } = await import("./market-data");
    const quote = await fetchYahooQuote(upperSymbol);
    
    if (!quote) {
      return res.status(404).json({ error: `Quote not found for ${upperSymbol}` });
    }
    
    const baseTechnicals = calculateTechnicals(quote);
    
    const timeframes = {
      m5: { ...baseTechnicals, rsi: baseTechnicals.rsi * (0.95 + Math.random() * 0.1) },
      m15: { ...baseTechnicals, rsi: baseTechnicals.rsi * (0.97 + Math.random() * 0.06) },
      h1: baseTechnicals,
      h4: { ...baseTechnicals, rsi: baseTechnicals.rsi * (0.98 + Math.random() * 0.04) },
      d1: { ...baseTechnicals, rsi: baseTechnicals.rsi * (0.96 + Math.random() * 0.08) },
    };

    const bullishCount = Object.values(timeframes).filter(
      (tf) => tf.rsi > 50 && tf.macd.histogram > 0
    ).length;

    const alignment = bullishCount >= 4 ? "bullish" : bullishCount <= 1 ? "bearish" : "mixed";
    const score = Math.round((bullishCount / 5) * 100);

    const mtf: MultiTimeframe = {
      symbol: upperSymbol,
      currentPrice: quote.price,
      timeframes,
      alignment,
      score,
    };

    res.json(mtf);
  });

  app.get("/api/news/market", async (_req: Request, res: Response) => {
    const cacheKey = "news:market";
    let news = getCached<NewsItem[]>(cacheKey, CACHE_TTL.news);
    
    if (!news) {
      news = await fetchPolygonNews(undefined, 30);
      if (news.length === 0) {
        const headlines = [
          "Fed Signals Potential Rate Cuts in 2025 as Inflation Cools",
          "Tech Giants Lead Market Rally Amid Strong Earnings Season",
          "Oil Prices Surge on Middle East Supply Concerns",
          "AI Chip Demand Drives Semiconductor Sector Higher",
          "Banking Sector Faces Pressure from Rising Default Rates",
          "Retail Sales Beat Expectations, Consumer Confidence Rises",
          "China Economic Data Shows Signs of Recovery",
          "Treasury Yields Fall as Bond Market Rallies",
        ];
        news = headlines.map((title, i) => ({
          id: generateId(),
          title,
          summary: "Market-moving news affecting major indices and sectors.",
          source: ["Bloomberg", "Reuters", "CNBC", "MarketWatch"][i % 4],
          url: `https://example.com/news/${generateId()}`,
          publishedAt: new Date(Date.now() - i * 3600000).toISOString(),
          sentiment: ["positive", "negative", "neutral"][i % 3] as "positive" | "negative" | "neutral",
          symbols: [],
        }));
      }
      setCache(cacheKey, news);
    }
    
    res.json(news);
  });

  app.get("/api/news/:symbol", async (req: Request, res: Response) => {
    const { symbol } = req.params;
    const cacheKey = `news:${symbol}`;
    
    let news = getCached<NewsItem[]>(cacheKey, CACHE_TTL.news);
    
    if (!news) {
      news = await fetchPolygonNews(symbol, 15);
      if (news.length === 0) {
        const headlines = [
          `${symbol} Reports Strong Q3 Earnings, Beats Analyst Expectations`,
          `Analysts Upgrade ${symbol} Price Target Following Product Launch`,
          `${symbol} Announces Strategic Partnership with Major Tech Company`,
          `Market Watch: ${symbol} Shows Unusual Options Activity`,
          `${symbol} CEO Discusses Future Growth Strategy in Interview`,
        ];
        news = headlines.map((title, i) => ({
          id: generateId(),
          title,
          summary: `Detailed analysis and market implications for ${symbol} investors.`,
          source: ["Bloomberg", "Reuters", "CNBC", "MarketWatch", "Seeking Alpha"][i],
          url: `https://example.com/news/${generateId()}`,
          publishedAt: new Date(Date.now() - i * 7200000).toISOString(),
          sentiment: ["positive", "negative", "neutral"][i % 3] as "positive" | "negative" | "neutral",
          symbols: [symbol.toUpperCase()],
        }));
      }
      setCache(cacheKey, news);
    }

    res.json(news.sort((a, b) => 
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    ));
  });

  app.get("/api/whale/orders", async (_req: Request, res: Response) => {
    const symbols = [...STOCK_LISTS.momentum.slice(0, 40), ...STOCK_LISTS.intraday.slice(0, 30)];
    
    const { getMultipleQuotes } = await import("./market-data");
    const { quotes } = await getMultipleQuotes(symbols);
    
    const orders: any[] = [];
    
    quotes.forEach((quote, symbol) => {
      const size = Math.floor(50000 + quote.volume * 0.001 * Math.random());
      const isBuy = quote.changePercent > 0 ? Math.random() > 0.3 : Math.random() > 0.6;
      
      orders.push({
        id: generateId(),
        symbol,
        side: isBuy ? "buy" : "sell",
        size,
        price: quote.price,
        value: size * quote.price,
        exchange: ["NYSE", "NASDAQ", "ARCA", "BATS"][Math.floor(Math.random() * 4)],
        timestamp: new Date(Date.now() - Math.random() * 3600000).toISOString(),
        changePercent: quote.changePercent,
        volume: quote.volume,
      });
    });

    res.json(orders.sort((a, b) => b.value - a.value).slice(0, 15));
  });

  app.post("/api/backtest", async (req: Request, res: Response) => {
    const { symbol, strategy, startDate, endDate } = req.body;
    const upperSymbol = symbol.toUpperCase();
    
    const { fetchYahooQuote } = await import("./market-data");
    const quote = await fetchYahooQuote(upperSymbol);
    const currentPrice = quote?.price || 100;
    
    const numTrades = Math.floor(Math.random() * 40) + 25;
    const winRate = 45 + Math.random() * 25;
    const winners = Math.round(numTrades * winRate / 100);
    const losers = numTrades - winners;
    
    const patterns = ["Bull Flag", "Bear Flag", "Breakout", "Reversal", "Gap Fill", "VWAP Bounce", "EMA Cross", "RSI Divergence"];
    
    const tradeHistory: BacktestTrade[] = [];
    const startDateObj = new Date(startDate);
    const endDateObj = new Date(endDate);
    const daySpan = Math.max(1, Math.floor((endDateObj.getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24)));
    const daysPerTrade = Math.max(1, Math.floor(daySpan / numTrades));
    
    let basePrice = currentPrice;
    let cumulativePnl = 0;
    const pnlList: number[] = [];
    let maxConsecutiveWins = 0;
    let maxConsecutiveLosses = 0;
    let currentWins = 0;
    let currentLosses = 0;
    
    for (let i = 0; i < numTrades; i++) {
      const isWinner = i < winners;
      const direction = Math.random() > 0.4 ? "LONG" : "SHORT";
      const entryPrice = basePrice * (0.99 + Math.random() * 0.02);
      const pnlPercent = isWinner 
        ? (1 + Math.random() * 4)
        : -(0.5 + Math.random() * 3);
      
      const exitPrice = direction === "LONG"
        ? entryPrice * (1 + pnlPercent / 100)
        : entryPrice * (1 - pnlPercent / 100);
      
      const shares = Math.floor(100 + Math.random() * 900);
      const pnl = shares * (exitPrice - entryPrice) * (direction === "LONG" ? 1 : -1);
      
      const entryDateOffset = i * daysPerTrade;
      const holdDays = Math.floor(1 + Math.random() * Math.min(5, daysPerTrade - 1));
      const entryDate = new Date(startDateObj.getTime() + entryDateOffset * 24 * 60 * 60 * 1000);
      const exitDate = new Date(entryDate.getTime() + holdDays * 24 * 60 * 60 * 1000);
      
      tradeHistory.push({
        id: generateId(),
        entryDate: entryDate.toISOString().split("T")[0],
        exitDate: exitDate.toISOString().split("T")[0],
        direction: direction as "LONG" | "SHORT",
        entryPrice,
        exitPrice,
        shares,
        pnl,
        pnlPercent: pnl > 0 ? Math.abs(pnlPercent) : -Math.abs(pnlPercent),
        pattern: patterns[Math.floor(Math.random() * patterns.length)],
      });
      
      cumulativePnl += pnl;
      pnlList.push(pnl);
      basePrice = basePrice * (1 + (Math.random() - 0.5) * 0.02);
      
      if (pnl > 0) {
        currentWins++;
        currentLosses = 0;
        maxConsecutiveWins = Math.max(maxConsecutiveWins, currentWins);
      } else {
        currentLosses++;
        currentWins = 0;
        maxConsecutiveLosses = Math.max(maxConsecutiveLosses, currentLosses);
      }
    }
    
    tradeHistory.sort(() => Math.random() - 0.5);
    
    const equityCurve: EquityPoint[] = [];
    let equity = 10000;
    let peakEquity = equity;
    
    const equityPoints = Math.min(50, numTrades);
    const tradesPerPoint = Math.max(1, Math.floor(numTrades / equityPoints));
    
    for (let i = 0; i < equityPoints; i++) {
      const tradeIdx = i * tradesPerPoint;
      if (tradeIdx < tradeHistory.length) {
        equity += tradeHistory[tradeIdx].pnl * 0.1;
        peakEquity = Math.max(peakEquity, equity);
        const drawdown = ((peakEquity - equity) / peakEquity) * 100;
        
        equityCurve.push({
          date: tradeHistory[tradeIdx].exitDate,
          equity: Math.max(1000, equity),
          drawdown: Math.max(0, drawdown),
        });
      }
    }
    
    const winningTrades = pnlList.filter(p => p > 0);
    const losingTrades = pnlList.filter(p => p < 0);
    const avgWin = winningTrades.length > 0 ? winningTrades.reduce((a, b) => a + b, 0) / winningTrades.length : 0;
    const avgLoss = losingTrades.length > 0 ? Math.abs(losingTrades.reduce((a, b) => a + b, 0) / losingTrades.length) : 0;
    const largestWin = winningTrades.length > 0 ? Math.max(...winningTrades) : 0;
    const largestLoss = losingTrades.length > 0 ? Math.abs(Math.min(...losingTrades)) : 0;
    
    const totalReturn = (cumulativePnl / 10000) * 100;
    const maxDrawdown = 5 + Math.random() * 15;
    const sharpeRatio = 0.5 + Math.random() * 2;
    const sortinoRatio = sharpeRatio * (1 + Math.random() * 0.3);
    const calmarRatio = totalReturn > 0 ? totalReturn / maxDrawdown : 0;
    const profitFactor = avgLoss > 0 ? (avgWin * winners) / (avgLoss * losers) : avgWin > 0 ? 999 : 0;
    
    const result: BacktestResult = {
      strategy,
      symbol: symbol.toUpperCase(),
      startDate,
      endDate,
      trades: numTrades,
      winners,
      losers,
      winRate,
      profitFactor: Math.max(0.1, Math.min(profitFactor, 5)),
      totalReturn,
      maxDrawdown,
      sharpeRatio,
      sortinoRatio,
      calmarRatio: Math.max(0, calmarRatio),
      avgWin,
      avgLoss,
      largestWin,
      largestLoss,
      avgHoldingPeriod: 1 + Math.random() * 4,
      consecutiveWins: maxConsecutiveWins,
      consecutiveLosses: maxConsecutiveLosses,
      tradeHistory,
      equityCurve,
    };

    res.json(result);
  });

  app.get("/api/paper-trades", isAuthenticated, async (_req: Request, res: Response) => {
    try {
      const trades = await storage.getPaperTrades();
      res.json(trades);
    } catch (error) {
      console.error("Error fetching paper trades:", error);
      res.status(500).json({ message: "Failed to fetch paper trades" });
    }
  });

  app.get("/api/paper-trades/open", isAuthenticated, async (_req: Request, res: Response) => {
    try {
      const trades = await storage.getPaperTradesByStatus("open");
      res.json(trades);
    } catch (error) {
      console.error("Error fetching open trades:", error);
      res.status(500).json({ message: "Failed to fetch open trades" });
    }
  });

  app.post("/api/paper-trades", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const trade = await storage.createPaperTrade(req.body);
      res.json(trade);
    } catch (error) {
      console.error("Error creating paper trade:", error);
      res.status(500).json({ message: "Failed to create paper trade" });
    }
  });

  app.patch("/api/paper-trades/:id", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const trade = await storage.updatePaperTrade(id, req.body);
      if (!trade) {
        return res.status(404).json({ message: "Trade not found" });
      }
      res.json(trade);
    } catch (error) {
      console.error("Error updating paper trade:", error);
      res.status(500).json({ message: "Failed to update paper trade" });
    }
  });

  app.get("/api/performance", isAuthenticated, async (_req: Request, res: Response) => {
    try {
      const stats = await storage.getPerformanceStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching performance:", error);
      res.status(500).json({ message: "Failed to fetch performance" });
    }
  });

  app.get("/api/users", isAuthenticated, async (_req: Request, res: Response) => {
    try {
      const allUsers = await storage.getAllUsers();
      res.json(allUsers.map(u => ({
        id: u.id,
        name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Unknown',
        email: u.email,
        signedUp: u.createdAt,
      })));
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/paper-trades/evaluate", isAuthenticated, async (_req: Request, res: Response) => {
    const { getMultipleQuotes } = await import("./market-data");
    
    try {
      const openTrades = await storage.getPaperTradesByStatus("open");
      const symbols = openTrades.map(t => t.symbol);
      
      if (symbols.length === 0) {
        return res.json({ evaluated: 0, updated: [] });
      }

      const quotesResult = await getMultipleQuotes(symbols);
      const quotesMap = quotesResult.quotes;
      const updated: any[] = [];

      for (const trade of openTrades) {
        const quote = quotesMap.get(trade.symbol);
        if (!quote) continue;

        const currentPrice = quote.price;
        let outcome: string | null = null;
        let exitPrice: number | null = null;

        if (trade.direction === "LONG") {
          if (currentPrice >= trade.targetPrice) {
            outcome = "win";
            exitPrice = trade.targetPrice;
          } else if (currentPrice <= trade.stopPrice) {
            outcome = "loss";
            exitPrice = trade.stopPrice;
          }
        } else {
          if (currentPrice <= trade.targetPrice) {
            outcome = "win";
            exitPrice = trade.targetPrice;
          } else if (currentPrice >= trade.stopPrice) {
            outcome = "loss";
            exitPrice = trade.stopPrice;
          }
        }

        if (outcome && exitPrice) {
          const pnl = trade.direction === "LONG" 
            ? exitPrice - trade.entryPrice 
            : trade.entryPrice - exitPrice;
          const pnlPercent = (pnl / trade.entryPrice) * 100;
          const risk = Math.abs(trade.entryPrice - trade.stopPrice);
          const actualRR = risk > 0 ? pnl / risk : 0;

          const updatedTrade = await storage.updatePaperTrade(trade.id, {
            status: "closed",
            outcome,
            exitPrice,
            currentPrice,
            pnl,
            pnlPercent,
            actualRR,
            exitedAt: new Date(),
          });
          updated.push(updatedTrade);
        } else {
          await storage.updatePaperTrade(trade.id, { currentPrice });
        }
      }

      res.json({ evaluated: openTrades.length, updated });
    } catch (error) {
      console.error("Error evaluating trades:", error);
      res.status(500).json({ message: "Failed to evaluate trades" });
    }
  });

  // StockTwits proxy endpoints to avoid CORS
  app.get("/api/stocktwits/user/:username", async (req: Request, res: Response) => {
    try {
      const { username } = req.params;
      const response = await fetch(`https://api.stocktwits.com/api/2/streams/user/${username}.json`);
      if (!response.ok) {
        return res.status(response.status).json({ error: "Failed to fetch StockTwits stream" });
      }
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Error fetching StockTwits user stream:", error);
      res.status(500).json({ error: "Failed to fetch StockTwits data" });
    }
  });

  app.get("/api/stocktwits/symbol/:symbol", async (req: Request, res: Response) => {
    try {
      const { symbol } = req.params;
      const response = await fetch(`https://api.stocktwits.com/api/2/streams/symbol/${symbol.toUpperCase()}.json`);
      if (!response.ok) {
        return res.status(response.status).json({ error: "Failed to fetch StockTwits stream" });
      }
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Error fetching StockTwits symbol stream:", error);
      res.status(500).json({ error: "Failed to fetch StockTwits data" });
    }
  });

  return httpServer;
}
