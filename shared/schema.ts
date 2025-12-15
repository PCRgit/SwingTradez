import { z } from "zod";
import { sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  real,
  integer,
  boolean,
  text,
} from "drizzle-orm/pg-core";

export type StrategyType = "intraday" | "swing" | "momentum" | "reversal";
export type Direction = "LONG" | "SHORT";
export type Strength = "STRONG" | "MODERATE" | "WEAK";
export type TabType = "dashboard" | StrategyType | "watchlist" | "settings" | "results" | "research" | "eod" | "monitor" | "options" | "news" | "tradingview" | "mtf" | "whale" | "alerts" | "backtest" | "custom" | "trackrecord" | "aftermarket" | "toppicks" | "stocktwits";

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export const paperTrades = pgTable("paper_trades", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbol: varchar("symbol").notNull(),
  direction: varchar("direction").notNull(),
  strategy: varchar("strategy").notNull(),
  pattern: varchar("pattern"),
  entryPrice: real("entry_price").notNull(),
  stopPrice: real("stop_price").notNull(),
  targetPrice: real("target_price").notNull(),
  currentPrice: real("current_price"),
  exitPrice: real("exit_price"),
  status: varchar("status").notNull().default("open"),
  outcome: varchar("outcome"),
  pnl: real("pnl"),
  pnlPercent: real("pnl_percent"),
  riskReward: real("risk_reward"),
  actualRR: real("actual_rr"),
  reasoning: text("reasoning"),
  createdAt: timestamp("created_at").defaultNow(),
  exitedAt: timestamp("exited_at"),
  alertId: varchar("alert_id"),
});

export type PaperTrade = typeof paperTrades.$inferSelect;
export type InsertPaperTrade = typeof paperTrades.$inferInsert;

export const performanceMetrics = pgTable("performance_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  period: varchar("period").notNull(),
  strategy: varchar("strategy"),
  totalTrades: integer("total_trades").notNull().default(0),
  winners: integer("winners").notNull().default(0),
  losers: integer("losers").notNull().default(0),
  winRate: real("win_rate"),
  avgWin: real("avg_win"),
  avgLoss: real("avg_loss"),
  profitFactor: real("profit_factor"),
  totalPnl: real("total_pnl"),
  maxDrawdown: real("max_drawdown"),
  sharpeRatio: real("sharpe_ratio"),
  avgHoldingDays: real("avg_holding_days"),
  consecutiveWins: integer("consecutive_wins"),
  consecutiveLosses: integer("consecutive_losses"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type PerformanceMetric = typeof performanceMetrics.$inferSelect;
export type InsertPerformanceMetric = typeof performanceMetrics.$inferInsert;

export const scanResultSchema = z.object({
  id: z.string(),
  symbol: z.string(),
  direction: z.enum(["LONG", "SHORT"]),
  strength: z.enum(["STRONG", "MODERATE", "WEAK"]),
  currentPrice: z.number(),
  entry: z.number(),
  stop: z.number(),
  target: z.number(),
  riskReward: z.number(),
  pattern: z.string(),
  reasoning: z.string(),
  whatToLookFor: z.string().optional(),
  volume: z.number().optional(),
  volumeRatio: z.number().optional(),
  timestamp: z.string(),
  dataSource: z.string().optional(),
  strategy: z.enum(["intraday", "swing", "momentum", "reversal"]).optional(),
});

export type ScanResult = z.infer<typeof scanResultSchema>;

export const scanFiltersSchema = z.object({
  minPrice: z.number().min(0).optional(),
  maxPrice: z.number().min(0).optional(),
  minVolume: z.number().min(0).optional(),
});

export type ScanFilters = z.infer<typeof scanFiltersSchema>;

export const technicalIndicatorsSchema = z.object({
  symbol: z.string(),
  rsi: z.number(),
  macd: z.object({
    value: z.number(),
    signal: z.number(),
    histogram: z.number(),
  }),
  stochastic: z.object({
    k: z.number(),
    d: z.number(),
  }),
  adx: z.number(),
  ema9: z.number(),
  ema20: z.number(),
  ema50: z.number(),
  ema200: z.number(),
  vwap: z.number(),
  bollingerBands: z.object({
    upper: z.number(),
    middle: z.number(),
    lower: z.number(),
  }),
  atr: z.number(),
  obv: z.number(),
});

export type TechnicalIndicators = z.infer<typeof technicalIndicatorsSchema>;

export const quoteSchema = z.object({
  symbol: z.string(),
  price: z.number(),
  change: z.number(),
  changePercent: z.number(),
  volume: z.number(),
  high: z.number(),
  low: z.number(),
  open: z.number(),
  previousClose: z.number(),
  timestamp: z.string(),
});

export type Quote = z.infer<typeof quoteSchema>;

export const optionContractSchema = z.object({
  symbol: z.string(),
  underlying: z.string(),
  strike: z.number(),
  expiration: z.string(),
  type: z.enum(["call", "put"]),
  bid: z.number(),
  ask: z.number(),
  last: z.number(),
  volume: z.number(),
  openInterest: z.number(),
  impliedVolatility: z.number(),
  delta: z.number(),
  gamma: z.number(),
  theta: z.number(),
  vega: z.number(),
});

export type OptionContract = z.infer<typeof optionContractSchema>;

export const optionsChainSchema = z.object({
  underlying: z.string(),
  underlyingPrice: z.number(),
  expirations: z.array(z.string()),
  calls: z.array(optionContractSchema),
  puts: z.array(optionContractSchema),
});

export type OptionsChain = z.infer<typeof optionsChainSchema>;

export const unusualActivitySchema = z.object({
  symbol: z.string(),
  underlying: z.string(),
  type: z.enum(["call", "put"]),
  strike: z.number(),
  expiration: z.string(),
  volume: z.number(),
  openInterest: z.number(),
  volumeOIRatio: z.number(),
  premium: z.number(),
  sentiment: z.enum(["bullish", "bearish", "neutral"]),
  timestamp: z.string(),
});

export type UnusualActivity = z.infer<typeof unusualActivitySchema>;

export const multiTimeframeSchema = z.object({
  symbol: z.string(),
  currentPrice: z.number().optional(),
  timeframes: z.object({
    m5: technicalIndicatorsSchema.optional(),
    m15: technicalIndicatorsSchema.optional(),
    h1: technicalIndicatorsSchema.optional(),
    h4: technicalIndicatorsSchema.optional(),
    d1: technicalIndicatorsSchema.optional(),
  }),
  alignment: z.enum(["bullish", "bearish", "mixed"]),
  score: z.number(),
});

export type MultiTimeframe = z.infer<typeof multiTimeframeSchema>;

export const newsItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  source: z.string(),
  url: z.string(),
  publishedAt: z.string(),
  sentiment: z.enum(["positive", "negative", "neutral"]),
  symbols: z.array(z.string()),
});

export type NewsItem = z.infer<typeof newsItemSchema>;

export const backtestTradeSchema = z.object({
  id: z.string(),
  entryDate: z.string(),
  exitDate: z.string(),
  direction: z.enum(["LONG", "SHORT"]),
  entryPrice: z.number(),
  exitPrice: z.number(),
  shares: z.number(),
  pnl: z.number(),
  pnlPercent: z.number(),
  pattern: z.string(),
});

export type BacktestTrade = z.infer<typeof backtestTradeSchema>;

export const equityPointSchema = z.object({
  date: z.string(),
  equity: z.number(),
  drawdown: z.number(),
});

export type EquityPoint = z.infer<typeof equityPointSchema>;

export const backtestResultSchema = z.object({
  strategy: z.string(),
  symbol: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  trades: z.number(),
  winners: z.number(),
  losers: z.number(),
  winRate: z.number(),
  profitFactor: z.number(),
  totalReturn: z.number(),
  maxDrawdown: z.number(),
  sharpeRatio: z.number(),
  sortinoRatio: z.number().optional(),
  calmarRatio: z.number().optional(),
  avgWin: z.number().optional(),
  avgLoss: z.number().optional(),
  largestWin: z.number().optional(),
  largestLoss: z.number().optional(),
  avgHoldingPeriod: z.number().optional(),
  consecutiveWins: z.number().optional(),
  consecutiveLosses: z.number().optional(),
  tradeHistory: z.array(backtestTradeSchema).optional(),
  equityCurve: z.array(equityPointSchema).optional(),
});

export type BacktestResult = z.infer<typeof backtestResultSchema>;

export const scanRequestSchema = z.object({
  strategy: z.enum(["intraday", "swing", "momentum", "reversal"]),
  symbols: z.array(z.string()).optional(),
});

export type ScanRequest = z.infer<typeof scanRequestSchema>;

export const apiSettingsSchema = z.object({
  polygonApiKey: z.string().optional(),
  useYahooFallback: z.boolean().default(true),
});

export type ApiSettings = z.infer<typeof apiSettingsSchema>;

export const STRATEGY_STOCKS = {
  intraday: 75,
  swing: 150,
  momentum: 120,
  reversal: 135,
} as const;

export const STRATEGY_INFO = {
  intraday: {
    name: "Intraday",
    color: "intraday",
    stocks: 75,
    holdPeriod: "0-1 days",
    description: "Gaps, VWAP, Volume spikes",
  },
  swing: {
    name: "Swing",
    color: "swing",
    stocks: 150,
    holdPeriod: "2-10 days",
    description: "Clean technicals, trend following",
  },
  momentum: {
    name: "Momentum",
    color: "momentum",
    stocks: 120,
    holdPeriod: "1-4 weeks",
    description: "ADX, EMA alignment, strong trends",
  },
  reversal: {
    name: "Reversal",
    color: "reversal",
    stocks: 135,
    holdPeriod: "2-7 days",
    description: "Mean reversion, oversold bounces",
  },
} as const;

export const TAB_CONFIG = [
  { id: "dashboard", label: "Dashboard", icon: "Home", isStrategy: false },
  { id: "toppicks", label: "Top Picks", icon: "Target", isStrategy: false },
  { id: "intraday", label: "Intraday", icon: "Zap", isStrategy: true },
  { id: "swing", label: "Swing", icon: "TrendingUp", isStrategy: true },
  { id: "momentum", label: "Momentum", icon: "Rocket", isStrategy: true },
  { id: "reversal", label: "Reversal", icon: "RefreshCw", isStrategy: true },
  { id: "trackrecord", label: "Track Record", icon: "Trophy", isStrategy: false },
  { id: "watchlist", label: "Watchlist", icon: "Star", isStrategy: false },
  { id: "aftermarket", label: "After-Market", icon: "Moon", isStrategy: false },
  { id: "settings", label: "Settings", icon: "Settings", isStrategy: false },
  { id: "results", label: "Results", icon: "BarChart2", isStrategy: false },
  { id: "research", label: "Research", icon: "Search", isStrategy: false },
  { id: "eod", label: "EOD Analysis", icon: "Calendar", isStrategy: false },
  { id: "monitor", label: "Price Monitor", icon: "Eye", isStrategy: false },
  { id: "options", label: "Options", icon: "Layers", isStrategy: false },
  { id: "news", label: "News", icon: "Newspaper", isStrategy: false },
  { id: "tradingview", label: "Charts", icon: "LineChart", isStrategy: false },
  { id: "mtf", label: "Multi-TF", icon: "LayoutGrid", isStrategy: false },
  { id: "whale", label: "Whale Detector", icon: "Fish", isStrategy: false },
  { id: "alerts", label: "Smart Alerts", icon: "Bell", isStrategy: false },
  { id: "backtest", label: "Backtest", icon: "History", isStrategy: false },
  { id: "custom", label: "Custom Scanner", icon: "Sliders", isStrategy: false },
  { id: "stocktwits", label: "StockTwits", icon: "MessageCircle", isStrategy: false },
] as const;

export interface WatchlistItem {
  id: string;
  symbol: string;
  addedAt: string;
  entryPrice?: number;
  targetPrice?: number;
  stopPrice?: number;
  notes?: string;
  strategy?: StrategyType;
  alertEnabled: boolean;
}

export const insertUserSchema = z.object({ 
  id: z.string().optional(),
  email: z.string().email().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  profileImageUrl: z.string().optional(),
});
export type InsertUser = z.infer<typeof insertUserSchema>;
