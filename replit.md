# SwingTrader Pro - Professional Swing Trading Analysis Platform

## Overview
A professional web-based swing trading analysis platform that scans stocks in real-time, provides trade setups with entry/exit points, and offers multi-timeframe technical analysis.

## Current State
- **Status**: Full Feature Build Complete with Authentication
- **Last Updated**: December 11, 2025

## Project Architecture

### Tech Stack
- **Frontend**: React 18+ with TypeScript, Tailwind CSS, shadcn/ui components
- **Backend**: Node.js with Express.js, WebSocket server
- **Data Visualization**: TradingView Lightweight Charts, Recharts (charts/equity curves)
- **State Management**: TanStack React Query
- **Routing**: Wouter
- **Real-time**: WebSocket streaming for live prices

### Directory Structure
```
├── client/src/
│   ├── components/       # All React components
│   │   ├── header.tsx           # App header with connection status
│   │   ├── tab-navigation.tsx   # 19-tab navigation system
│   │   ├── dashboard.tsx        # Home dashboard with recommendations
│   │   ├── strategy-scanner.tsx # Strategy-specific scanner UI
│   │   ├── results-grid.tsx     # 10-column sortable results table
│   │   ├── trade-detail-modal.tsx
│   │   ├── settings-panel.tsx
│   │   ├── price-monitor.tsx    # Real-time WebSocket price streaming
│   │   ├── options-panel.tsx    # Strategy builder with Greeks & P&L
│   │   ├── multi-timeframe.tsx
│   │   ├── news-panel.tsx       # Sentiment analysis + Earnings calendar
│   │   ├── tradingview-chart.tsx
│   │   ├── whale-detector.tsx
│   │   ├── smart-alerts.tsx
│   │   ├── backtest-panel.tsx   # Equity curves + performance metrics
│   │   ├── custom-scanner.tsx   # Save/load templates
│   │   ├── watchlist-panel.tsx  # Persistent watchlist with alerts
│   │   ├── eod-analysis.tsx
│   │   ├── after-market-analysis.tsx  # After-hours movers + tomorrow's plan
│   │   └── results-panel.tsx
│   ├── hooks/
│   │   └── use-price-stream.ts  # WebSocket price streaming hook
│   ├── lib/
│   │   ├── theme.tsx     # Dark/light mode provider
│   │   ├── utils.ts
│   │   └── queryClient.ts
│   └── App.tsx           # Main app with all routing
├── server/
│   ├── routes.ts         # All API endpoints
│   ├── websocket.ts      # WebSocket server for streaming
│   └── storage.ts        # In-memory storage (minimal)
└── shared/
    └── schema.ts         # All TypeScript types and Zod schemas
```

### Key Features
1. **4 Strategy Scanners** (Color-coded):
   - Intraday (Red) - 75 stocks, 0-1 day holds
   - Swing (Green) - 150 stocks, 2-10 day holds
   - Momentum (Blue) - 120 stocks, 1-4 week holds
   - Reversal (Purple) - 135 stocks, mean reversion

2. **21-Tab Navigation**:
   - Dashboard (Home) + 4 Strategy tabs + 16 Analysis tabs
   - Dashboard: Trade recommendations, market sentiment, market news
   - Top Picks: Top 20 best BUY setups from entire US market (300+ stocks)
   - Settings, Results, Research, EOD Analysis, Price Monitor
   - Options, News, TradingView Charts, Multi-Timeframe
   - Whale Detector, Smart Alerts, Backtest, Custom Scanner, Watchlist
   - After-Market Analysis: Tomorrow's investment plan with detailed reasoning

3. **Results Grid**: 10 sortable columns with Symbol, Direction, Strength, Price, Entry, Stop, Target, R:R, Pattern, Reasoning

4. **Technical Indicators**: RSI, MACD, Stochastic, ADX, EMA (9/20/50/200), Bollinger Bands, ATR, VWAP, OBV

5. **Dark Mode**: Full dark/light theme support

6. **WebSocket Streaming**: Real-time price updates via /ws/prices endpoint

7. **Advanced Backtesting**: Equity curve charts, trade-by-trade history, Sharpe/Sortino/Calmar ratios, max drawdown, win rate

8. **Custom Scanner**: Save/load filter templates to localStorage, AND/OR logic, user-defined indicator conditions

9. **News & Earnings**: Sentiment scoring with percentage breakdown, earnings calendar with surprise history

10. **Watchlist Management**: localStorage persistence, editable target/stop prices, price alert notifications

11. **Options Analysis**: Shows underlying stock data for options decisions (live options chain data unavailable from free sources)

12. **Authentication**: Replit Auth integration with Google, GitHub, and Apple OAuth login

13. **Proven Track Record**: Paper trading performance tracking with win rate, profit factor, and Sharpe ratio metrics

### API Endpoints (ALL use live Yahoo Finance data)
- `GET /api/dashboard/recommendations` - Dashboard trade recommendations with real-time data
- `GET /api/scan/top-picks` - Top 20 best BUY setups with technical + news scoring (live data)
- `POST /api/scan/:strategy` - Run strategy scanner (live data)
- `POST /api/scan/eod` - End of day analysis with next-day summary (live data)
- `POST /api/scan/general` - General multi-strategy scan with filters (live data)
- `GET /api/quote/:symbol` - Get stock quote (Yahoo Finance live)
- `GET /api/quotes?symbols=` - Get multiple quotes (Yahoo Finance live)
- `GET /api/technicals/:symbol` - Technical indicators (Yahoo Finance live)
- `GET /api/mtf/:symbol` - Multi-timeframe analysis with current price (live)
- `GET /api/news/:symbol` - News with sentiment (Polygon.io)
- `GET /api/news/market` - Market-wide news (Polygon.io)
- `GET /api/whale/orders` - Large institutional orders (live market data)
- `POST /api/backtest` - Historical backtesting (uses live current price)

### Authentication Endpoints
- `GET /api/login` - Initiates Replit Auth login flow
- `GET /api/logout` - Logs out user and redirects to home
- `GET /api/auth/user` - Returns current authenticated user
- `GET /api/callback` - OAuth callback handler

### Paper Trade Tracking Endpoints
- `GET /api/paper-trades` - List all paper trades for current user
- `GET /api/paper-trades/:id` - Get single paper trade
- `POST /api/paper-trades` - Create new paper trade from signal
- `PATCH /api/paper-trades/:id` - Update paper trade
- `DELETE /api/paper-trades/:id` - Delete paper trade
- `POST /api/paper-trades/evaluate` - Evaluate open trades against current prices
- `GET /api/performance` - Get aggregated performance metrics

## User Preferences
- Professional, data-dense trading UI
- Monospace fonts for numerical data
- Minimal animations for performance
- Dark mode preferred for trading

## Recent Changes
- December 11, 2025: Enhanced Watchlist, Research Tab & EOD Analysis
  - Watchlist tab now fetches live stock quotes immediately after adding symbols
  - Research tab enhanced with:
    - Strategy Recommendation section based on technical analysis
    - "What to Look For" actionable tips
    - Related News section with sentiment badges from Polygon.io
  - EOD Analysis enhanced to scan 200+ stocks across all strategies
  - Results grid shows both Reasoning column and Track button
  - Fixed news query to properly call /api/news/:symbol endpoint

- December 11, 2025: Compact Horizontal Tabs & Track Trade Button
  - Redesigned tab navigation with compact flex-wrap layout (icons + labels)
  - All 19+ tabs visible without scrolling, wraps to 2 rows on smaller screens
  - Added "Track" button to every scan result row in results-grid.tsx
  - Clicking Track creates a paper trade from the scan result
  - Tracked trades automatically appear in Track Record tab
  - Toast notifications confirm successful trade tracking

- December 11, 2025: Authentication & Proven Track Record
  - Implemented Replit Auth with Google, GitHub, and Apple OAuth login
  - Added login page with feature highlights and secure OAuth authentication
  - Created PostgreSQL database with users, sessions, and paper_trades tables
  - Built Track Record tab showing:
    - Total trades, win rate, profit factor, Sharpe ratio
    - Winning/losing trades breakdown
    - Paper trade evaluation against live prices
    - Trade history with entry/exit prices and P&L
  - Header now shows user avatar with dropdown menu for logout
  - Protected routes - users must login to access trading platform

- December 11, 2025: Market Status Bar & Expanded Scanner Coverage
  - Added MarketStatusBar component showing Dow, S&P 500, NASDAQ live indices
  - Added `/api/market/indices` endpoint fetching ^DJI, ^GSPC, ^IXIC from Yahoo Finance
  - Expanded STOCK_LISTS to 180 stocks per strategy (up from 75-150)
  - Scanners now process full stock lists instead of limited subsets
  - EOD scan now covers 140 stocks (50 swing + 50 momentum + 40 intraday)
  - Whale detector now covers 70 stocks (40 momentum + 30 intraday)

- December 11, 2025: All Endpoints Migrated to Yahoo Finance Live Data
  - Migrated ALL endpoints from mock/simulated data to live Yahoo Finance:
    - `/api/quote/:symbol` - Live Yahoo Finance quote
    - `/api/quotes` - Multiple live quotes via getMultipleQuotes()
    - `/api/technicals/:symbol` - Live technicals calculated from real prices
    - `/api/mtf/:symbol` - Multi-timeframe with live price display
    - `/api/whale/orders` - Whale orders based on live market data
    - `/api/options/chain/:symbol` - Options chain with live underlying price
    - `/api/options/unusual/:symbol` - Unusual activity with live prices
    - `/api/options/market-scan` - NEW: Market-wide options scan
    - `/api/scan/general` - Custom scanner with live Yahoo data
    - `/api/scan/eod` - EOD analysis with next-day summary
    - `/api/backtest` - Backtest using current stock price as base
  - Added schema support for `strategy` field on ScanResult
  - Added schema support for `currentPrice` field on MultiTimeframe
  - Enhanced EOD Analysis:
    - Next-day trading summary card with market bias
    - Clickable top picks badges with drill-down modal
    - Detailed trade view showing entry/stop/target/pattern/reasoning
  - Options features removed:
    - Options chain, unusual activity, market scan endpoints removed
    - Live options data unavailable from free API sources
    - Replaced with info panel showing underlying stock data
  - Fixed TradingView chart sizing (proper height calculation)
  - Added current price display to Multi-Timeframe header
  - All data is live with NO caching (staleTime: 0)

- December 10, 2025: Yahoo Finance Live Data Integration (No Caching)
  - Switched to Yahoo Finance as primary data source (v8/chart endpoint)
  - All data is live with no caching (staleTime: 0)
  - Market status detection: open/closed/pre-market/after-hours based on ET timezone
  - After-market movers section with data transparency:
    - `hasExtendedData: boolean` flag indicates if real post-market data is available
    - `extendedDataCount: number` shows how many stocks have extended data
    - Falls back to regular session data when extended data unavailable with clear labeling
  - Tomorrow's Watchlist with strategy labels:
    - "Gap & Go" / "Gap Fade" for real extended-hours data
    - "Momentum Continuation" / "Swing Trade" for regular session fallbacks
  - Auto-refresh every 10-60 seconds (configurable in dashboard header)
  - Accurate labeling: "(no extended data available)" when using closing prices

- December 10, 2025: Dashboard & Polygon.io Integration
  - Added Dashboard as home page (19 tabs total)
  - Dashboard shows trade recommendations with entry/stop/target/R:R
  - Real-time market sentiment indicator (bullish/bearish)
  - Market-moving news with clickable article links
  - Polygon.io API integration for quotes and news
  - News panel now shows market news by default
  - API key stored securely as POLYGON_API_KEY secret

- December 10, 2025: Initial MVP build
  - Complete 18-tab navigation system
  - All 4 strategy scanners implemented
  - Full backend API with simulated market data
  - Dark/light mode toggle
  - TradingView chart integration
  - Options chain with Greeks
  - Multi-timeframe analysis
  - Backtesting engine
  - Custom scanner builder

## Development Notes
- PostgreSQL database used for authentication and paper trade tracking
- Database tables: users, sessions, paper_trades
- SESSION_SECRET stored as Replit secret for secure sessions
- POLYGON_API_KEY stored as Replit secret (used for news only)
- Yahoo Finance v8/chart endpoint used for all quote/price data (no rate limits)
- Polygon.io used only for news (has 5 req/min limit on free tier)
- All data is LIVE with NO caching (staleTime: 0 on all queries)
- Technical indicators calculated from live prices in calculateTechnicals()
- Market status detection via getMarketStatus() in ET timezone
