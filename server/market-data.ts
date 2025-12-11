import type { Quote, TechnicalIndicators } from "@shared/schema";

export type MarketStatus = "pre-market" | "open" | "after-hours" | "closed";

export const US_MARKET_STOCKS = [
  // Technology - Large Cap
  "AAPL", "MSFT", "GOOGL", "GOOG", "AMZN", "NVDA", "META", "TSLA", "AMD", "NFLX",
  "CRM", "ORCL", "INTC", "QCOM", "AVGO", "ADBE", "CSCO", "IBM", "TXN", "MU",
  "AMAT", "LRCX", "KLAC", "MRVL", "SNPS", "CDNS", "ADI", "NXPI", "MCHP", "ON",
  // Technology - Growth & Cloud
  "PLTR", "SNOW", "NET", "DDOG", "ZS", "CRWD", "OKTA", "MDB", "PANW", "FTNT",
  "NOW", "WDAY", "TEAM", "SPLK", "DOCU", "TWLO", "ZM", "ROKU", "SNAP", "PINS",
  // Fintech & Payments
  "PYPL", "SQ", "COIN", "SHOP", "AFRM", "BILL", "SOFI", "HOOD", "V", "MA", "AXP",
  // Transportation & EV
  "UBER", "LYFT", "RIVN", "LCID", "NIO", "XPEV", "LI", "FSR", "F", "GM", "TM",
  // Consumer & Retail
  "DIS", "CMCSA", "NFLX", "WMT", "TGT", "COST", "HD", "LOW", "AMZN", "BABA",
  "JD", "PDD", "ETSY", "EBAY", "W", "CHWY", "CHEWY", "DLTR", "DG", "ROST",
  // Airlines & Travel
  "DAL", "UAL", "AAL", "LUV", "ALK", "JBLU", "BA", "RTX", "LMT", "NOC", "GD",
  // Banks & Financial
  "JPM", "GS", "MS", "BAC", "WFC", "C", "USB", "PNC", "TFC", "SCHW", "BLK", "BX",
  // Energy
  "XOM", "CVX", "COP", "EOG", "SLB", "OXY", "HAL", "DVN", "MPC", "VLO", "PSX",
  // Healthcare & Pharma
  "PFE", "JNJ", "UNH", "MRK", "ABBV", "LLY", "BMY", "AMGN", "GILD", "REGN",
  "VRTX", "MRNA", "BNTX", "ZTS", "ISRG", "DXCM", "IDXX", "EW", "SYK", "BDX",
  // Biotech
  "BIIB", "SGEN", "ALNY", "EXEL", "BMRN", "INCY", "RARE", "ARWR", "CRSP", "EDIT",
  // REITs & Real Estate
  "AMT", "PLD", "CCI", "EQIX", "SPG", "O", "DLR", "PSA", "AVB", "EQR",
  // Industrials
  "CAT", "DE", "HON", "UPS", "FDX", "MMM", "GE", "RTX", "EMR", "ETN",
  // Materials
  "LIN", "APD", "SHW", "ECL", "DD", "FCX", "NEM", "CLF", "X", "AA",
  // Consumer Staples
  "PG", "KO", "PEP", "WMT", "COST", "MDLZ", "CL", "KHC", "GIS", "K",
  // Semiconductors
  "TSM", "ASML", "ARM", "SMCI", "DELL", "HPQ", "HPE",
  // Cannabis & Alternative
  "TLRY", "CGC", "ACB", "CRON", "SNDL",
  // SPACs & Recent IPOs
  "IONQ", "RKLB", "JOBY", "LILM", "EVTL",
  // Crypto-related
  "MARA", "RIOT", "MSTR", "HUT", "CLSK",
  // Small Cap Growth
  "SOFI", "OPEN", "UPST", "LMND", "ROOT", "CLOV", "WISH", "SPCE", "BABA",
  // Additional High Volume
  "SOXL", "TQQQ", "SQQQ", "SPY", "QQQ", "IWM", "XLF", "XLE", "XLK", "XLV",
  // Gaming & Entertainment
  "EA", "ATVI", "TTWO", "RBLX", "U", "DKNG", "PENN", "MGM", "LVS", "WYNN",
  // Telecom
  "T", "VZ", "TMUS", "LUMN", "FYBR",
  // Food & Beverage
  "MCD", "SBUX", "CMG", "DPZ", "YUM", "QSR", "WING", "CAVA",
  // Insurance
  "BRK.B", "AIG", "MET", "PRU", "ALL", "TRV", "CB", "PGR",
  // Utilities
  "NEE", "DUK", "SO", "D", "AEP", "XEL", "ED", "EXC",
  // Automotive
  "TSLA", "F", "GM", "TM", "HMC", "STLA", "RACE", "RIVN", "LCID",
  // Aerospace
  "BA", "LMT", "RTX", "NOC", "GD", "TXT", "HII", "LHX",
  // Media & Streaming
  "DIS", "NFLX", "WBD", "PARA", "FOX", "FOXA", "NYT", "SPOT",
  // E-commerce
  "AMZN", "BABA", "JD", "PDD", "SE", "MELI", "CPNG",
];

export function getMarketStockList(): string[] {
  return Array.from(new Set(US_MARKET_STOCKS));
}

export function getMarketStatus(): { status: MarketStatus; message: string; nextOpen?: string } {
  const now = new Date();
  const nyTime = new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));
  const day = nyTime.getDay();
  const hours = nyTime.getHours();
  const minutes = nyTime.getMinutes();
  const timeInMinutes = hours * 60 + minutes;
  
  const preMarketStart = 4 * 60;
  const marketOpen = 9 * 60 + 30;
  const marketClose = 16 * 60;
  const afterHoursEnd = 20 * 60;
  
  if (day === 0 || day === 6) {
    return { 
      status: "closed", 
      message: "Weekend - Markets closed",
      nextOpen: "Monday 9:30 AM ET"
    };
  }
  
  if (timeInMinutes < preMarketStart) {
    return { status: "closed", message: "Markets closed", nextOpen: "4:00 AM ET (Pre-market)" };
  } else if (timeInMinutes < marketOpen) {
    return { status: "pre-market", message: "Pre-market trading" };
  } else if (timeInMinutes < marketClose) {
    return { status: "open", message: "Market open" };
  } else if (timeInMinutes < afterHoursEnd) {
    return { status: "after-hours", message: "After-hours trading" };
  } else {
    return { status: "closed", message: "Markets closed", nextOpen: "Tomorrow 4:00 AM ET" };
  }
}

export interface ExtendedQuote extends Quote {
  postMarketPrice?: number;
  postMarketChange?: number;
  postMarketChangePercent?: number;
  preMarketPrice?: number;
  preMarketChange?: number;
  preMarketChangePercent?: number;
}

export async function fetchYahooQuote(symbol: string): Promise<Quote | null> {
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
      console.error(`Yahoo API error for ${symbol}: ${response.status}`);
      return null;
    }
    
    const data = await response.json();
    const result = data.chart?.result?.[0];
    if (!result) return null;
    
    const meta = result.meta;
    const price = meta.regularMarketPrice || 0;
    const previousClose = meta.previousClose || meta.chartPreviousClose || price;
    const change = price - previousClose;
    
    return {
      symbol: symbol.toUpperCase(),
      price,
      change,
      changePercent: previousClose ? (change / previousClose) * 100 : 0,
      volume: meta.regularMarketVolume || 0,
      high: meta.regularMarketDayHigh || price,
      low: meta.regularMarketDayLow || price,
      open: meta.regularMarketOpen || previousClose,
      previousClose,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error(`Yahoo quote error for ${symbol}:`, error);
    return null;
  }
}

export async function fetchYahooExtendedQuote(symbol: string): Promise<ExtendedQuote | null> {
  try {
    const response = await fetch(
      `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symbol}`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      }
    );
    
    if (!response.ok) {
      console.error(`Yahoo extended quote error for ${symbol}: ${response.status}`);
      return null;
    }
    
    const data = await response.json();
    const quote = data.quoteResponse?.result?.[0];
    if (!quote) return null;
    
    const price = quote.regularMarketPrice || 0;
    const previousClose = quote.regularMarketPreviousClose || price;
    const change = quote.regularMarketChange || 0;
    
    return {
      symbol: symbol.toUpperCase(),
      price,
      change,
      changePercent: quote.regularMarketChangePercent || 0,
      volume: quote.regularMarketVolume || 0,
      high: quote.regularMarketDayHigh || price,
      low: quote.regularMarketDayLow || price,
      open: quote.regularMarketOpen || previousClose,
      previousClose,
      timestamp: new Date().toISOString(),
      postMarketPrice: quote.postMarketPrice,
      postMarketChange: quote.postMarketChange,
      postMarketChangePercent: quote.postMarketChangePercent,
      preMarketPrice: quote.preMarketPrice,
      preMarketChange: quote.preMarketChange,
      preMarketChangePercent: quote.preMarketChangePercent,
    };
  } catch (error) {
    console.error(`Yahoo extended quote error for ${symbol}:`, error);
    return null;
  }
}

export async function fetchExtendedQuotes(symbols: string[]): Promise<Map<string, ExtendedQuote>> {
  const quotes = new Map<string, ExtendedQuote>();
  
  const batchSize = 10;
  for (let i = 0; i < symbols.length; i += batchSize) {
    const batch = symbols.slice(i, i + batchSize);
    const promises = batch.map(async (symbol) => {
      try {
        const response = await fetch(
          `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1m&range=1d&includePrePost=true`,
          {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          }
        );
        
        if (!response.ok) return null;
        
        const data = await response.json();
        const result = data.chart?.result?.[0];
        if (!result) return null;
        
        const meta = result.meta;
        const price = meta.regularMarketPrice || 0;
        const previousClose = meta.previousClose || meta.chartPreviousClose || price;
        const change = price - previousClose;
        
        const postMarketPrice = meta.postMarketPrice;
        const postMarketChange = postMarketPrice ? postMarketPrice - price : undefined;
        const postMarketChangePercent = postMarketPrice && price ? ((postMarketPrice - price) / price) * 100 : undefined;
        
        const preMarketPrice = meta.preMarketPrice;
        const preMarketChange = preMarketPrice ? preMarketPrice - previousClose : undefined;
        const preMarketChangePercent = preMarketPrice && previousClose ? ((preMarketPrice - previousClose) / previousClose) * 100 : undefined;
        
        return {
          symbol: symbol.toUpperCase(),
          price,
          change,
          changePercent: previousClose ? (change / previousClose) * 100 : 0,
          volume: meta.regularMarketVolume || 0,
          high: meta.regularMarketDayHigh || price,
          low: meta.regularMarketDayLow || price,
          open: meta.regularMarketOpen || previousClose,
          previousClose,
          timestamp: new Date().toISOString(),
          postMarketPrice,
          postMarketChange,
          postMarketChangePercent,
          preMarketPrice,
          preMarketChange,
          preMarketChangePercent,
        } as ExtendedQuote;
      } catch (error) {
        console.error(`Extended quote error for ${symbol}:`, error);
        return null;
      }
    });
    
    const results = await Promise.all(promises);
    results.forEach(quote => {
      if (quote && quote.price > 0) {
        quotes.set(quote.symbol, quote);
      }
    });
  }
  
  return quotes;
}

export async function fetchYahooMultipleQuotes(symbols: string[]): Promise<Map<string, Quote>> {
  const quotes = new Map<string, Quote>();
  
  const batchSize = 10;
  for (let i = 0; i < symbols.length; i += batchSize) {
    const batch = symbols.slice(i, i + batchSize);
    const promises = batch.map(async (symbol) => {
      const quote = await fetchYahooQuote(symbol);
      if (quote && quote.price > 0) {
        quotes.set(symbol, quote);
      }
    });
    await Promise.all(promises);
  }
  
  return quotes;
}

export async function fetchMarketMovers(): Promise<{
  gainers: Quote[];
  losers: Quote[];
  mostActive: Quote[];
}> {
  const majorStocks = [
    "AAPL", "MSFT", "GOOGL", "AMZN", "NVDA", "META", "TSLA", "AMD", "NFLX", "CRM",
    "ORCL", "INTC", "QCOM", "AVGO", "ADBE", "PYPL", "SQ", "SHOP", "COIN", "PLTR",
    "UBER", "LYFT", "DIS", "BA", "JPM", "GS", "BAC", "WFC", "V", "MA",
    "XOM", "CVX", "COP", "PFE", "JNJ", "UNH", "MRK", "ABBV", "LLY", "BMY"
  ];
  
  const quotes = await fetchYahooMultipleQuotes(majorStocks);
  const allQuotes = Array.from(quotes.values()).filter(q => q.price > 0);
  
  const gainers = [...allQuotes]
    .filter(q => q.changePercent > 0)
    .sort((a, b) => b.changePercent - a.changePercent)
    .slice(0, 10);
    
  const losers = [...allQuotes]
    .filter(q => q.changePercent < 0)
    .sort((a, b) => a.changePercent - b.changePercent)
    .slice(0, 10);
    
  const mostActive = [...allQuotes]
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 10);
  
  return { gainers, losers, mostActive };
}

export async function fetchAfterMarketMovers(): Promise<{
  afterHoursGainers: Array<ExtendedQuote & { afterHoursChange?: number; hasExtendedData: boolean }>;
  afterHoursLosers: Array<ExtendedQuote & { afterHoursChange?: number; hasExtendedData: boolean }>;
  tomorrowWatchlist: Array<{
    symbol: string;
    price: number;
    change: number;
    regularChange: number;
    afterHoursChange?: number;
    hasExtendedData: boolean;
    action: string;
    reasoning: string;
    plan: {
      entry: number;
      stop: number;
      target: number;
      riskReward: number;
      strategy: string;
    };
  }>;
  isAfterHours: boolean;
  hasExtendedData: boolean;
  extendedDataCount: number;
  totalScanned: number;
}> {
  const allStocks = getMarketStockList();
  
  const extendedQuotes = await fetchExtendedQuotes(allStocks);
  const allQuotes = Array.from(extendedQuotes.values()).filter(q => q.price > 0);
  
  const marketStatus = getMarketStatus();
  const isAfterHours = marketStatus.status === "after-hours" || marketStatus.status === "closed";
  const isPreMarket = marketStatus.status === "pre-market";
  
  let afterHoursGainers: Array<ExtendedQuote & { afterHoursChange?: number; hasExtendedData: boolean }> = [];
  let afterHoursLosers: Array<ExtendedQuote & { afterHoursChange?: number; hasExtendedData: boolean }> = [];
  let hasAnyExtendedData = false;
  let extendedDataCount = 0;
  
  if (isAfterHours) {
    const quotesWithPostMarket = allQuotes.filter(q => 
      q.postMarketPrice !== undefined && 
      q.postMarketChangePercent !== undefined &&
      !isNaN(q.postMarketChangePercent)
    );
    extendedDataCount = quotesWithPostMarket.length;
    hasAnyExtendedData = quotesWithPostMarket.length > 0;
    
    if (quotesWithPostMarket.length >= 3) {
      afterHoursGainers = quotesWithPostMarket
        .filter(q => (q.postMarketChangePercent || 0) > 0)
        .sort((a, b) => (b.postMarketChangePercent || 0) - (a.postMarketChangePercent || 0))
        .slice(0, 5)
        .map(q => ({ ...q, afterHoursChange: q.postMarketChangePercent, hasExtendedData: true }));
        
      afterHoursLosers = quotesWithPostMarket
        .filter(q => (q.postMarketChangePercent || 0) < 0)
        .sort((a, b) => (a.postMarketChangePercent || 0) - (b.postMarketChangePercent || 0))
        .slice(0, 5)
        .map(q => ({ ...q, afterHoursChange: q.postMarketChangePercent, hasExtendedData: true }));
    }
  } else if (isPreMarket) {
    const quotesWithPreMarket = allQuotes.filter(q => 
      q.preMarketPrice !== undefined && 
      q.preMarketChangePercent !== undefined &&
      !isNaN(q.preMarketChangePercent)
    );
    extendedDataCount = quotesWithPreMarket.length;
    hasAnyExtendedData = quotesWithPreMarket.length > 0;
    
    if (quotesWithPreMarket.length >= 3) {
      afterHoursGainers = quotesWithPreMarket
        .filter(q => (q.preMarketChangePercent || 0) > 0)
        .sort((a, b) => (b.preMarketChangePercent || 0) - (a.preMarketChangePercent || 0))
        .slice(0, 5)
        .map(q => ({ ...q, afterHoursChange: q.preMarketChangePercent, hasExtendedData: true }));
        
      afterHoursLosers = quotesWithPreMarket
        .filter(q => (q.preMarketChangePercent || 0) < 0)
        .sort((a, b) => (a.preMarketChangePercent || 0) - (b.preMarketChangePercent || 0))
        .slice(0, 5)
        .map(q => ({ ...q, afterHoursChange: q.preMarketChangePercent, hasExtendedData: true }));
    }
  }
  
  if (afterHoursGainers.length === 0) {
    afterHoursGainers = allQuotes
      .filter(q => q.changePercent > 0)
      .sort((a, b) => b.changePercent - a.changePercent)
      .slice(0, 5)
      .map(q => ({ ...q, afterHoursChange: undefined, hasExtendedData: false }));
  }
  
  if (afterHoursLosers.length === 0) {
    afterHoursLosers = allQuotes
      .filter(q => q.changePercent < 0)
      .sort((a, b) => a.changePercent - b.changePercent)
      .slice(0, 5)
      .map(q => ({ ...q, afterHoursChange: undefined, hasExtendedData: false }));
  }
  
  const tomorrowWatchlist = afterHoursGainers.slice(0, 5).map(quote => {
    const hasRealExtendedData = quote.hasExtendedData;
    
    const effectivePrice = hasRealExtendedData 
      ? (isAfterHours && quote.postMarketPrice ? quote.postMarketPrice : quote.preMarketPrice || quote.price)
      : quote.price;
        
    const effectiveChange = hasRealExtendedData && quote.afterHoursChange !== undefined 
      ? quote.afterHoursChange 
      : quote.changePercent;
      
    const isStrong = Math.abs(effectiveChange) > 3;
    const isBullish = effectiveChange > 0;
    
    const entry = effectivePrice * (isBullish ? 0.98 : 1.02);
    const stop = effectivePrice * (isBullish ? 0.95 : 1.05);
    const target = effectivePrice * (isBullish ? 1.10 : 0.90);
    const risk = Math.abs(entry - stop);
    const reward = Math.abs(target - entry);
    
    let sessionLabel: string;
    let strategy: string;
    if (hasRealExtendedData) {
      sessionLabel = isAfterHours ? "after-hours" : isPreMarket ? "pre-market" : "extended";
      strategy = isStrong ? "Gap & Go" : "Gap Fade";
    } else {
      sessionLabel = "today's close";
      strategy = isStrong ? "Momentum Continuation" : "Swing Trade";
    }
    
    const reasoningPrefix = hasRealExtendedData 
      ? `${effectiveChange > 0 ? "+" : ""}${effectiveChange.toFixed(2)}% ${sessionLabel}.`
      : `${effectiveChange > 0 ? "+" : ""}${effectiveChange.toFixed(2)}% ${sessionLabel} (no extended data available).`;
    
    return {
      symbol: quote.symbol,
      price: effectivePrice,
      change: effectiveChange,
      regularChange: quote.changePercent,
      afterHoursChange: quote.afterHoursChange,
      hasExtendedData: hasRealExtendedData,
      action: isBullish ? "BUY" : "SHORT",
      reasoning: `${reasoningPrefix} ${isStrong ? "Strong momentum expected." : "Watch for follow-through."}`,
      plan: {
        entry,
        stop,
        target,
        riskReward: risk > 0 ? reward / risk : 0,
        strategy,
      },
    };
  });
  
  return {
    afterHoursGainers,
    afterHoursLosers,
    tomorrowWatchlist,
    isAfterHours,
    hasExtendedData: hasAnyExtendedData,
    extendedDataCount,
    totalScanned: allQuotes.length,
  };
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

export async function getQuote(symbol: string): Promise<{ quote: Quote | null; source: string }> {
  const quote = await fetchYahooQuote(symbol);
  if (quote && quote.price > 0) {
    return { quote, source: "yahoo" };
  }
  return { quote: null, source: "unavailable" };
}

export async function getMultipleQuotes(symbols: string[]): Promise<{ 
  quotes: Map<string, Quote>; 
  sources: Map<string, string> 
}> {
  const quotes = await fetchYahooMultipleQuotes(symbols);
  const sources = new Map<string, string>();
  
  quotes.forEach((_, symbol) => {
    sources.set(symbol, "yahoo");
  });
  
  return { quotes, sources };
}
