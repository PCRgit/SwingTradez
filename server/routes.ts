import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { 
  type ScanResult, 
  type TechnicalIndicators, 
  type Quote, 
  type OptionsChain, 
  type UnusualActivity,
  type MultiTimeframe,
  type NewsItem,
  type BacktestResult,
  type BacktestTrade,
  type EquityPoint,
  type StrategyType
} from "@shared/schema";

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
  intraday: ["AAPL", "MSFT", "GOOGL", "NVDA", "TSLA", "META", "AMZN", "AMD", "NFLX", "CRM", 
    "ORCL", "INTC", "QCOM", "AVGO", "ADBE", "PYPL", "SQ", "SHOP", "ZM", "SNAP",
    "UBER", "LYFT", "DOCU", "ROKU", "TWLO", "NET", "DDOG", "MDB", "SNOW", "PLTR",
    "COIN", "HOOD", "SOFI", "AFRM", "UPST", "PATH", "U", "RBLX", "TTWO", "EA",
    "ATVI", "WBD", "DIS", "CMCSA", "NFLX", "PARA", "FOX", "VIAC", "DISH", "T",
    "VZ", "TMUS", "LMT", "BA", "RTX", "NOC", "GD", "HII", "TXT", "LHX",
    "CAT", "DE", "CNH", "AGCO", "PCAR", "CMI", "PACW", "WAL", "FRC", "SIVB",
    "SCHW", "MS", "GS", "JPM", "BAC"],
  swing: ["AAPL", "MSFT", "GOOGL", "AMZN", "NVDA", "META", "TSLA", "BRK.B", "UNH", "JNJ",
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
    "PAYX", "IQV", "MCHP", "FTNT", "JCI", "KDP", "AFL", "EL", "A", "CTSH"],
  momentum: ["NVDA", "AMD", "SMCI", "ARM", "AVGO", "MRVL", "QCOM", "MU", "AMAT", "LRCX",
    "KLAC", "TSM", "ASML", "INTC", "TXN", "ADI", "ON", "SWKS", "MPWR", "NXPI",
    "TSLA", "RIVN", "LCID", "NIO", "XPEV", "LI", "F", "GM", "STLA", "RACE",
    "META", "GOOGL", "SNAP", "PINS", "TWTR", "MTCH", "BMBL", "RBLX", "U", "TTWO",
    "COIN", "MARA", "RIOT", "HUT", "BTBT", "CLSK", "BITF", "IREN", "WULF", "CIFR",
    "AI", "PLTR", "SNOW", "DDOG", "NET", "MDB", "CRWD", "ZS", "OKTA", "PANW",
    "SHOP", "SE", "MELI", "BABA", "JD", "PDD", "BIDU", "BILI", "TME", "WB",
    "SQ", "PYPL", "AFRM", "SOFI", "UPST", "LC", "TREE", "OPEN", "RDFN", "Z",
    "ABNB", "BKNG", "MAR", "HLT", "H", "EXPE", "TRIP", "UBER", "LYFT", "DASH",
    "TTD", "MGNI", "PUBM", "DSP", "APPS", "IAS", "RAMP", "SMWB", "VTEX", "FROG",
    "CRSP", "EDIT", "NTLA", "BEAM", "VERV", "VRTX", "REGN", "MRNA", "BNTX", "NVAX"],
  reversal: ["BA", "PFE", "PYPL", "DIS", "NFLX", "PARA", "WBD", "FOX", "DISH", "LUMN",
    "VZ", "T", "TMUS", "S", "USM", "TDS", "SHEN", "GOGO", "LSCC", "SLAB",
    "INTC", "MU", "WDC", "STX", "NXPI", "SWKS", "QRVO", "CREE", "WOLF", "ALGM",
    "GM", "F", "STLA", "HMC", "TM", "RACE", "LCID", "RIVN", "NIO", "XPEV",
    "CVS", "WBA", "RAD", "CI", "HUM", "UNH", "ANTM", "CNC", "MOH", "WCG",
    "LVS", "WYNN", "MGM", "CZR", "PENN", "DKNG", "RSI", "GDEN", "BYD", "RRR",
    "CCL", "RCL", "NCLH", "MAR", "HLT", "H", "IHG", "CHH", "WH", "STAY",
    "AAL", "UAL", "DAL", "LUV", "ALK", "JBLU", "HA", "MESA", "SAVE", "ULCC",
    "XOM", "CVX", "COP", "EOG", "PXD", "DVN", "OXY", "MRO", "APA", "FANG",
    "GOLD", "NEM", "FNV", "WPM", "AEM", "KGC", "BTG", "AGI", "PAAS", "HL",
    "FCX", "SCCO", "TECK", "BHP", "RIO", "VALE", "CLF", "NUE", "STLD", "X",
    "MOS", "NTR", "CF", "ADM", "BG", "CTVA", "FMC", "SMG", "AGCO", "DE",
    "KO", "PEP", "MDLZ", "KHC", "GIS", "K", "CPB", "CAG", "SJM", "MKC",
    "TGT", "WMT", "COST", "DG", "DLTR"]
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
  
  app.post("/api/scan/eod", (_req: Request, res: Response) => {
    const allStocks = Array.from(new Set([
      ...STOCK_LISTS.intraday,
      ...STOCK_LISTS.swing,
      ...STOCK_LISTS.momentum,
      ...STOCK_LISTS.reversal
    ]));
    
    const numResults = Math.floor(Math.random() * 20) + 10;
    const selectedStocks = allStocks
      .sort(() => Math.random() - 0.5)
      .slice(0, numResults);

    const strategies: StrategyType[] = ["swing", "momentum", "reversal"];
    const results = selectedStocks.map((symbol) => {
      const strategy = strategies[Math.floor(Math.random() * strategies.length)];
      return generateScanResult(symbol, strategy);
    });

    res.json({ 
      results: results.sort((a, b) => b.riskReward - a.riskReward),
      timestamp: new Date().toISOString()
    });
  });

  app.post("/api/scan/general", (req: Request, res: Response) => {
    const { symbol, filters, matchAll } = req.body;
    
    if (symbol) {
      const strategies: StrategyType[] = ["intraday", "swing", "momentum", "reversal"];
      const results = strategies.map((s) => generateScanResult(symbol, s));
      return res.json({ results });
    }

    const allStocks = Array.from(new Set([
      ...STOCK_LISTS.swing.slice(0, 30),
      ...STOCK_LISTS.momentum.slice(0, 30),
      ...STOCK_LISTS.reversal.slice(0, 20)
    ]));
    
    const numResults = filters && filters.length > 0 
      ? Math.min(10 + Math.floor(Math.random() * 15), allStocks.length)
      : 15;
    
    const shuffled = allStocks.sort(() => Math.random() - 0.5).slice(0, numResults);
    
    const results = shuffled.map((s) => {
      const strategy: StrategyType = ["swing", "momentum", "reversal"][Math.floor(Math.random() * 3)] as StrategyType;
      return generateScanResult(s, strategy);
    });

    res.json({ results });
  });

  app.post("/api/scan/:strategy", async (req: Request, res: Response) => {
    const strategy = req.params.strategy as StrategyType;
    
    if (!STOCK_LISTS[strategy]) {
      return res.status(400).json({ error: "Invalid strategy" });
    }

    const { minPrice, maxPrice, minVolume } = req.body || {};
    const stocks = STOCK_LISTS[strategy];
    
    const { getMultipleQuotes, calculateTechnicals } = await import("./market-data");
    const { quotes, sources } = await getMultipleQuotes(stocks.slice(0, 30));
    
    const results: ScanResult[] = [];
    let polygonCount = 0;
    let yahooCount = 0;
    
    for (const [symbol, quote] of quotes.entries()) {
      if (minPrice !== undefined && quote.price < minPrice) continue;
      if (maxPrice !== undefined && quote.price > maxPrice) continue;
      if (minVolume !== undefined && quote.volume < minVolume) continue;
      
      const source = sources.get(symbol) || "unknown";
      if (source === "polygon") polygonCount++;
      if (source === "yahoo") yahooCount++;
      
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
        dataSource: source,
      });
    }
    
    const dataSource = polygonCount > 0 && yahooCount > 0 
      ? "polygon+yahoo" 
      : polygonCount > 0 
        ? "polygon" 
        : yahooCount > 0 
          ? "yahoo" 
          : "unavailable";
    
    res.json({ 
      results: results.sort((a, b) => b.riskReward - a.riskReward),
      scannedCount: stocks.length,
      quotesRetrieved: quotes.size,
      dataSource,
      timestamp: new Date().toISOString()
    });
  });

  app.get("/api/dashboard/recommendations", async (_req: Request, res: Response) => {
    const cacheKey = "dashboard:recommendations";
    let recommendations = getCached<any>(cacheKey, 60000);
    
    if (!recommendations) {
      const movers = await fetchMarketMovers();
      const news = await fetchPolygonNews(undefined, 10);
      
      const topPicks: any[] = [];
      let dataSource = "polygon";
      
      if (movers.gainers.length > 0) {
        for (const gainer of movers.gainers.slice(0, 5)) {
          const ticker = gainer.ticker;
          const day = gainer.day || {};
          const prevDay = gainer.prevDay || {};
          const changePercent = prevDay.c ? ((day.c - prevDay.c) / prevDay.c) * 100 : 0;
          const volumeRatio = day.v && prevDay.v ? day.v / prevDay.v : 1;
          const confidence = Math.min(95, Math.round(70 + changePercent + (volumeRatio > 1.5 ? 5 : 0)));
          
          topPicks.push({
            symbol: ticker,
            action: changePercent > 3 ? "BUY" : "WATCH",
            price: day.c || 0,
            change: changePercent,
            volume: day.v || 0,
            reasoning: `${changePercent.toFixed(1)}% gain with ${volumeRatio > 1.5 ? "above-average" : "normal"} volume. ${changePercent > 5 ? "Strong momentum signal." : "Moderate momentum."} Entry on pullback to ${(day.c * 0.98).toFixed(2)}.`,
            plan: {
              entry: day.c * 0.98,
              stop: day.c * 0.95,
              target: day.c * 1.10,
              riskReward: parseFloat(((day.c * 0.10) / (day.c * 0.03)).toFixed(1)),
              timeframe: changePercent > 5 ? "1-3 days" : "2-5 days",
            },
            confidence,
            source: "polygon_movers",
          });
        }
      }
      
      if (movers.losers.length > 0) {
        for (const loser of movers.losers.slice(0, 3)) {
          const ticker = loser.ticker;
          const day = loser.day || {};
          const prevDay = loser.prevDay || {};
          const changePercent = prevDay.c ? ((day.c - prevDay.c) / prevDay.c) * 100 : 0;
          
          if (changePercent < -5) {
            const oversoldStrength = Math.abs(changePercent);
            topPicks.push({
              symbol: ticker,
              action: "WATCH",
              price: day.c || 0,
              change: changePercent,
              volume: day.v || 0,
              reasoning: `${Math.abs(changePercent).toFixed(1)}% decline. ${oversoldStrength > 10 ? "Heavily oversold - potential bounce." : "Moderately oversold."} Wait for reversal confirmation before entry.`,
              plan: {
                entry: day.c * 1.02,
                stop: day.c * 0.97,
                target: day.c * 1.15,
                riskReward: parseFloat(((day.c * 0.13) / (day.c * 0.05)).toFixed(1)),
                timeframe: "3-7 days",
              },
              confidence: Math.round(40 + oversoldStrength),
              source: "polygon_movers",
            });
          }
        }
      }
      
      if (topPicks.length === 0) {
        dataSource = "polygon_quotes";
        const fallbackSymbols = ["NVDA", "AAPL", "MSFT", "TSLA", "AMD"];
        const quotePromises = fallbackSymbols.map(async (symbol) => {
          const quote = await fetchPolygonQuote(symbol);
          if (!quote) {
            const snapshot = await fetchPolygonSnapshot(symbol);
            return snapshot;
          }
          return quote;
        });
        
        const quotes = await Promise.all(quotePromises);
        for (const quote of quotes) {
          if (quote && quote.price > 0) {
            const absChange = Math.abs(quote.changePercent);
            topPicks.push({
              symbol: quote.symbol,
              action: quote.changePercent > 1 ? "BUY" : quote.changePercent < -1 ? "WATCH" : "HOLD",
              price: quote.price,
              change: quote.changePercent,
              volume: quote.volume,
              reasoning: quote.changePercent > 0 
                ? `+${quote.changePercent.toFixed(2)}% today. ${absChange > 2 ? "Strong momentum." : "Steady trend."}`
                : `${quote.changePercent.toFixed(2)}% today. ${absChange > 2 ? "Watch for support." : "Consolidating."}`,
              plan: {
                entry: quote.price * (quote.changePercent > 0 ? 0.99 : 1.01),
                stop: quote.price * 0.96,
                target: quote.price * 1.08,
                riskReward: 2.7,
                timeframe: "2-5 days",
              },
              confidence: Math.round(60 + absChange * 2),
              source: "polygon_quote",
            });
          }
        }
        
        if (topPicks.length === 0) {
          dataSource = "unavailable";
        }
      }
      
      const gainersCount = movers.gainers.length;
      const losersCount = movers.losers.length;
      const sentimentRatio = gainersCount + losersCount > 0 
        ? gainersCount / (gainersCount + losersCount) 
        : 0.5;
      
      recommendations = {
        picks: topPicks.slice(0, 8),
        marketSentiment: sentimentRatio > 0.55 ? "bullish" : sentimentRatio < 0.45 ? "bearish" : "neutral",
        sentimentRatio: Math.round(sentimentRatio * 100),
        dataSource,
        lastUpdated: new Date().toISOString(),
        topNews: news.slice(0, 5),
      };
      
      setCache(cacheKey, recommendations);
    }
    
    res.json(recommendations);
  });

  app.get("/api/quote/:symbol", async (req: Request, res: Response) => {
    const { symbol } = req.params;
    const upperSymbol = symbol.toUpperCase();
    const cacheKey = `quote:${upperSymbol}`;
    
    let quote = getCached<Quote>(cacheKey, CACHE_TTL.quote);
    if (!quote) {
      if (POLYGON_API_KEY) {
        quote = await fetchPolygonQuote(upperSymbol);
        if (!quote) {
          quote = await fetchPolygonSnapshot(upperSymbol);
        }
      }
      if (!quote) {
        quote = generateQuote(upperSymbol);
      }
      setCache(cacheKey, quote);
    }
    
    res.json(quote);
  });

  app.get("/api/quotes", async (req: Request, res: Response) => {
    const symbols = (req.query.symbols as string || "").split(",").filter(Boolean);
    
    if (symbols.length === 0) {
      return res.json({});
    }

    const quotesRecord: Record<string, Quote> = {};
    
    await Promise.all(symbols.map(async (symbol) => {
      const upperSymbol = symbol.toUpperCase();
      const cacheKey = `quote:${upperSymbol}`;
      let quote = getCached<Quote>(cacheKey, CACHE_TTL.quote);
      if (!quote) {
        if (POLYGON_API_KEY) {
          quote = await fetchPolygonQuote(upperSymbol);
          if (!quote) {
            quote = await fetchPolygonSnapshot(upperSymbol);
          }
        }
        if (!quote) {
          quote = generateQuote(upperSymbol);
        }
        setCache(cacheKey, quote);
      }
      quotesRecord[upperSymbol] = quote;
    }));

    res.json(quotesRecord);
  });

  app.get("/api/technicals/:symbol", (req: Request, res: Response) => {
    const { symbol } = req.params;
    const cacheKey = `technicals:${symbol}`;
    
    let technicals = getCached<TechnicalIndicators>(cacheKey, CACHE_TTL.technicals);
    if (!technicals) {
      const quote = generateQuote(symbol.toUpperCase());
      technicals = generateTechnicalIndicators(symbol.toUpperCase(), quote.price);
      setCache(cacheKey, technicals);
    }
    
    res.json(technicals);
  });

  app.get("/api/options/chain/:symbol", (req: Request, res: Response) => {
    const { symbol } = req.params;
    const quote = generateQuote(symbol.toUpperCase());
    
    const expirations = [
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    ];

    const strikes = Array.from({ length: 20 }, (_, i) => 
      Math.round(quote.price * (0.9 + i * 0.01))
    );

    const generateContract = (strike: number, type: "call" | "put") => {
      const itm = type === "call" ? quote.price > strike : quote.price < strike;
      const distance = Math.abs(quote.price - strike) / quote.price;
      const iv = 0.2 + Math.random() * 0.3;
      const delta = type === "call" 
        ? Math.max(0.05, Math.min(0.95, 0.5 + (quote.price - strike) / quote.price * 2))
        : -Math.max(0.05, Math.min(0.95, 0.5 - (quote.price - strike) / quote.price * 2));
      
      return {
        symbol: `${symbol}${expirations[0].replace(/-/g, "")}${type === "call" ? "C" : "P"}${strike}`,
        underlying: symbol.toUpperCase(),
        strike,
        expiration: expirations[0],
        type,
        bid: Math.max(0.01, (itm ? Math.abs(quote.price - strike) : 0) + Math.random() * 5),
        ask: Math.max(0.02, (itm ? Math.abs(quote.price - strike) : 0) + Math.random() * 5 + 0.05),
        last: Math.max(0.01, (itm ? Math.abs(quote.price - strike) : 0) + Math.random() * 5),
        volume: Math.floor(Math.random() * 5000),
        openInterest: Math.floor(Math.random() * 20000),
        impliedVolatility: iv,
        delta,
        gamma: 0.01 + Math.random() * 0.05,
        theta: -(0.01 + Math.random() * 0.1),
        vega: 0.05 + Math.random() * 0.2,
      };
    };

    const chain: OptionsChain = {
      underlying: symbol.toUpperCase(),
      underlyingPrice: quote.price,
      expirations,
      calls: strikes.map((s) => generateContract(s, "call")),
      puts: strikes.map((s) => generateContract(s, "put")),
    };

    res.json(chain);
  });

  app.get("/api/options/unusual/:symbol", (req: Request, res: Response) => {
    const { symbol } = req.params;
    const quote = generateQuote(symbol.toUpperCase());
    
    const numActivities = Math.floor(Math.random() * 8) + 2;
    const activities: UnusualActivity[] = Array.from({ length: numActivities }, () => {
      const type = Math.random() > 0.5 ? "call" : "put";
      const strike = Math.round(quote.price * (0.9 + Math.random() * 0.2));
      const volume = Math.floor(Math.random() * 10000) + 500;
      const oi = Math.floor(Math.random() * 5000) + 100;
      
      return {
        symbol: `${symbol}${type === "call" ? "C" : "P"}${strike}`,
        underlying: symbol.toUpperCase(),
        type,
        strike,
        expiration: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        volume,
        openInterest: oi,
        volumeOIRatio: volume / oi,
        premium: volume * (2 + Math.random() * 10) * 100,
        sentiment: type === "call" 
          ? (Math.random() > 0.3 ? "bullish" : "neutral")
          : (Math.random() > 0.3 ? "bearish" : "neutral"),
        timestamp: new Date(Date.now() - Math.random() * 3600000).toISOString(),
      };
    });

    res.json(activities.sort((a, b) => b.volumeOIRatio - a.volumeOIRatio));
  });

  app.get("/api/mtf/:symbol", (req: Request, res: Response) => {
    const { symbol } = req.params;
    const quote = generateQuote(symbol.toUpperCase());
    
    const timeframes = {
      m5: generateTechnicalIndicators(symbol, quote.price * (0.999 + Math.random() * 0.002)),
      m15: generateTechnicalIndicators(symbol, quote.price * (0.998 + Math.random() * 0.004)),
      h1: generateTechnicalIndicators(symbol, quote.price * (0.995 + Math.random() * 0.01)),
      h4: generateTechnicalIndicators(symbol, quote.price * (0.99 + Math.random() * 0.02)),
      d1: generateTechnicalIndicators(symbol, quote.price * (0.98 + Math.random() * 0.04)),
    };

    const bullishCount = Object.values(timeframes).filter(
      (tf) => tf.rsi > 50 && tf.macd.histogram > 0
    ).length;

    const alignment = bullishCount >= 4 ? "bullish" : bullishCount <= 1 ? "bearish" : "mixed";
    const score = Math.round((bullishCount / 5) * 100);

    const mtf: MultiTimeframe = {
      symbol: symbol.toUpperCase(),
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

  app.get("/api/whale/orders", (_req: Request, res: Response) => {
    const symbols = STOCK_LISTS.momentum.slice(0, 30);
    const numOrders = Math.floor(Math.random() * 10) + 5;
    
    const orders = Array.from({ length: numOrders }, () => {
      const symbol = symbols[Math.floor(Math.random() * symbols.length)];
      const quote = generateQuote(symbol);
      const size = Math.floor(Math.random() * 500000) + 50000;
      
      return {
        id: generateId(),
        symbol,
        side: Math.random() > 0.5 ? "buy" : "sell",
        size,
        price: quote.price,
        value: size * quote.price,
        exchange: ["NYSE", "NASDAQ", "ARCA", "BATS"][Math.floor(Math.random() * 4)],
        timestamp: new Date(Date.now() - Math.random() * 3600000).toISOString(),
      };
    });

    res.json(orders.sort((a, b) => b.value - a.value));
  });

  app.post("/api/backtest", (req: Request, res: Response) => {
    const { symbol, strategy, startDate, endDate } = req.body;
    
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
    
    let basePrice = 100 + Math.random() * 300;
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

  return httpServer;
}
