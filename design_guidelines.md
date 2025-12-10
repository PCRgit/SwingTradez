# Swing Trading Platform - Design Guidelines

## Design Approach

**Selected Approach**: Design System + Professional Trading Platform References

**Rationale**: This is a data-intensive, utility-focused application where efficiency, readability, and information density are paramount. Drawing inspiration from professional trading platforms (Bloomberg Terminal, TradingView, Interactive Brokers) combined with Material Design principles for data-heavy applications.

**Core Principles**:
- Information density over whitespace - traders need maximum data visibility
- Immediate actionability - every element serves a functional purpose
- Visual hierarchy through typography and spacing, not decoration
- Real-time data must be instantly scannable

---

## Typography

**Font Family**:
- Primary: Inter or IBM Plex Sans (excellent for data tables and numbers)
- Monospace: JetBrains Mono or Roboto Mono (for prices, numerical data)

**Hierarchy**:
- Headers (Tab titles): 20px, font-weight: 600
- Section titles: 16px, font-weight: 600
- Table headers: 14px, font-weight: 500, uppercase, letter-spacing: 0.5px
- Table data: 14px, font-weight: 400
- Prices/numbers: 14px, monospace, font-weight: 500
- Small metadata: 12px, font-weight: 400

---

## Layout System

**Spacing Units**: Tailwind utilities of **2, 3, 4, 6, 8** (p-2, m-4, gap-6, py-8, etc.)

**Core Layout**:
```
┌─────────────────────────────────────────────────────┐
│ Fixed Header: 64px height (h-16)                   │
│ Logo + 17-tab horizontal nav + Settings/Dark Mode  │
├────────────────────────────────────────────────────┤
│ Main Content Area: Remaining viewport height       │
│ - Tab content fills width                          │
│ - Results grid takes full width                    │
│ - No sidebars (maximize data display)              │
└────────────────────────────────────────────────────┘
```

**Container Structure**:
- Header: Full width, fixed position, border-bottom
- Tab Container: Full width with horizontal scroll on mobile
- Content Area: max-w-full with px-4 md:px-6 lg:px-8
- Results Grid: Full width within container, highly optimized for data density

---

## Component Library

### A. Navigation & Header

**Top Navigation Bar**:
- Height: 64px, sticky/fixed to top
- Logo (left): 40px height
- Tab Navigation (center-left): Horizontal scrollable pills
- Utilities (right): Dark mode toggle + Settings icon
- Strategy tabs use designated accent backgrounds (subtle, not bright)

**17-Tab Navigation**:
- Horizontal scrollable container with smooth scroll
- Active tab: Underline indicator (3px height) in strategy accent
- Inactive tabs: Reduced opacity
- Tab labels: 14px, font-weight: 500
- Padding: px-4 py-3 per tab
- Strategy tabs (1-4) grouped with visual separator from analysis tabs (5-17)

### B. Results Grid (Primary Component)

**10-Column Data Table**:
- Full-width, dense layout optimized for scanning
- Fixed header row with sort indicators
- Row height: 44px (compact but readable)
- Alternating row backgrounds for scanability
- Hover state: Subtle background change
- Column widths (desktop):
  - Symbol: 80px
  - Direction: 70px  
  - Strength: 90px
  - Price: 80px
  - Entry: 80px
  - Stop: 80px
  - Target: 80px
  - R:R: 60px
  - Pattern: 140px
  - Reasoning: Flexible (remaining width, min 250px)

**Cell Formatting**:
- Numerical values: Right-aligned, monospace font
- Text values: Left-aligned
- Direction badges: Small pill-shaped indicators (LONG/SHORT)
- Strength indicators: Badge with subtle background (STRONG/MODERATE/WEAK)

### C. Action Controls

**Primary Scan Button**:
- Prominent placement: Top-right of tab content, mb-6
- Size: Large (px-8 py-3)
- Label: "SCAN SETUPS" or strategy-specific (e.g., "SCAN INTRADAY SETUPS")
- Loading state: Spinner + disabled state + progress indicator

**Export Actions**:
- Positioned below results grid
- Two buttons side-by-side: "EXPORT CSV" | "EXPORT PDF"
- Size: Medium (px-4 py-2)
- Style: Outlined/secondary variant

**Settings/Config**:
- Icon button in header (gear icon)
- Opens modal/drawer for API configuration

### D. Cards & Panels

**Strategy Overview Cards** (for dashboard view if needed):
- Grid: 2x2 on desktop (grid-cols-1 md:grid-cols-2)
- Card padding: p-6
- Contains: Strategy name, stock count, last scan time, quick scan button
- Border with subtle strategy accent

**Detail Modal/Drawer** (when clicking table row):
- Full stock analysis view
- Sections: Price chart, Technical indicators, Entry/Exit details, Full reasoning
- Width: max-w-4xl for modal or full-width drawer from right

### E. Data Visualization

**Embedded Charts** (TradingView):
- Aspect ratio: 16:9 or 2:1
- Full-width within container
- Minimal padding: p-4
- Integrated controls: Timeframe selector (5m, 15m, 1H, 4H, D)

**Indicator Badges**:
- Small circular or pill indicators for technical signals
- Used inline with data to show RSI level, MACD status, etc.
- Size: 24px x 24px or compact pill

### F. Forms

**API Settings Form**:
- Vertical layout with clear labels
- Input height: h-10
- Label: 14px, font-weight: 500, mb-2
- Helper text: 12px, mt-1
- Spacing between fields: mb-4

**Custom Scanner Builder**:
- Multi-step form or vertical builder
- Dropdown selectors for indicators
- Range inputs for thresholds
- Real-time validation feedback

---

## Strategy Color System (Accent Usage)

**Four Strategy Accents** (used sparingly for identification):
1. **Intraday**: Red accent (#DC2626 equivalent)
2. **Swing**: Green accent (#22C55E equivalent)  
3. **Momentum**: Blue accent (#3B82F6 equivalent)
4. **Reversal**: Purple accent (#9333EA equivalent)

**Application**:
- Tab active indicator: 3px underline in strategy accent
- Table row left border: 2px accent when applicable
- Badge backgrounds: Very subtle (10% opacity) accent for strength indicators
- Button accents: Primary scan button can use strategy accent

---

## Responsive Behavior

**Desktop (lg: 1024px+)**:
- Full 10-column grid visible
- Horizontal tab navigation
- Side-by-side layouts for detailed views

**Tablet (md: 768px)**:
- Reduce to 6-7 key columns (hide Pattern initially, make expandable)
- Tab navigation scrollable
- Stack some controls vertically

**Mobile (base: <768px)**:
- Card-based layout for results (each row becomes a card)
- All 10 data points visible within card
- Bottom sheet for detail views
- Hamburger menu for tab navigation

---

## Animations & Interactions

**Minimal, Purposeful Only**:
- Real-time price updates: Subtle flash (200ms) when value changes
- Loading states: Spinner for scan operations
- Row hover: Smooth background transition (150ms)
- Tab switching: Instant, no animation
- **NO** decorative animations, parallax, or scroll effects

---

## Critical UX Patterns

**Real-Time Updates**:
- Live price changes flash briefly in highlight
- WebSocket connection status indicator in header
- Auto-refresh toggle for scan results

**Error Handling**:
- Toast notifications for API errors (top-right)
- Inline validation for forms
- Graceful degradation when data unavailable

**Data Density**:
- Maximize information per screen
- Scrollable containers, not pagination for large datasets
- Collapsible sections for optional details

**Professional Trading Aesthetics**:
- Clean, high-contrast interface
- Monospace for all numerical data
- Consistent alignment in tables
- No rounded corners on data tables (sharp, professional)
- Subtle borders, not heavy shadows

---

## Images

**No Hero Image**: This is a data-focused application, not a marketing site. Launch directly into functionality.

**Icon Usage**:
- Font Awesome Pro or Heroicons for UI icons
- Strategy icons: Simple geometric shapes (circle, triangle, square) if needed for quick visual identification