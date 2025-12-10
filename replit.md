# SwingTrader Pro - Professional Swing Trading Analysis Platform

## Overview
A professional web-based swing trading analysis platform that scans stocks in real-time, provides trade setups with entry/exit points, and offers multi-timeframe technical analysis.

## Current State
- **Status**: MVP Complete
- **Last Updated**: December 10, 2025

## Project Architecture

### Tech Stack
- **Frontend**: React 18+ with TypeScript, Tailwind CSS, shadcn/ui components
- **Backend**: Node.js with Express.js
- **Data Visualization**: TradingView Lightweight Charts (embedded)
- **State Management**: TanStack React Query
- **Routing**: Wouter

### Directory Structure
```
├── client/src/
│   ├── components/       # All React components
│   │   ├── header.tsx           # App header with connection status
│   │   ├── tab-navigation.tsx   # 17-tab navigation system
│   │   ├── strategy-scanner.tsx # Strategy-specific scanner UI
│   │   ├── results-grid.tsx     # 10-column sortable results table
│   │   ├── trade-detail-modal.tsx
│   │   ├── settings-panel.tsx
│   │   ├── price-monitor.tsx
│   │   ├── options-panel.tsx
│   │   ├── multi-timeframe.tsx
│   │   ├── news-panel.tsx
│   │   ├── tradingview-chart.tsx
│   │   ├── whale-detector.tsx
│   │   ├── smart-alerts.tsx
│   │   ├── backtest-panel.tsx
│   │   ├── custom-scanner.tsx
│   │   ├── eod-analysis.tsx
│   │   └── results-panel.tsx
│   ├── lib/
│   │   ├── theme.tsx     # Dark/light mode provider
│   │   ├── utils.ts
│   │   └── queryClient.ts
│   └── App.tsx           # Main app with all routing
├── server/
│   ├── routes.ts         # All API endpoints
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

2. **17-Tab Navigation**:
   - 4 Strategy tabs + 13 Analysis tabs
   - Settings, Results, Research, EOD Analysis, Price Monitor
   - Options, News, TradingView Charts, Multi-Timeframe
   - Whale Detector, Smart Alerts, Backtest, Custom Scanner

3. **Results Grid**: 10 sortable columns with Symbol, Direction, Strength, Price, Entry, Stop, Target, R:R, Pattern, Reasoning

4. **Technical Indicators**: RSI, MACD, Stochastic, ADX, EMA (9/20/50/200), Bollinger Bands, ATR, VWAP, OBV

5. **Dark Mode**: Full dark/light theme support

### API Endpoints
- `POST /api/scan/:strategy` - Run strategy scanner
- `POST /api/scan/eod` - End of day analysis
- `POST /api/scan/general` - General multi-strategy scan
- `GET /api/quote/:symbol` - Get stock quote
- `GET /api/quotes?symbols=` - Get multiple quotes
- `GET /api/technicals/:symbol` - Technical indicators
- `GET /api/options/chain/:symbol` - Options chain with Greeks
- `GET /api/options/unusual/:symbol` - Unusual options activity
- `GET /api/mtf/:symbol` - Multi-timeframe analysis
- `GET /api/news/:symbol` - News with sentiment
- `GET /api/whale/orders` - Large institutional orders
- `POST /api/backtest` - Historical backtesting

## User Preferences
- Professional, data-dense trading UI
- Monospace fonts for numerical data
- Minimal animations for performance
- Dark mode preferred for trading

## Recent Changes
- December 10, 2025: Initial MVP build
  - Complete 17-tab navigation system
  - All 4 strategy scanners implemented
  - Full backend API with simulated market data
  - Dark/light mode toggle
  - TradingView chart integration
  - Options chain with Greeks
  - Multi-timeframe analysis
  - Backtesting engine
  - Custom scanner builder

## Development Notes
- No database required (per spec) - all data is real-time/in-memory
- API keys stored in localStorage (encrypted in production)
- Ready for Polygon.io integration when API key provided
- Rate limiting: 100 req/min per IP, 10 scans/hour per user
