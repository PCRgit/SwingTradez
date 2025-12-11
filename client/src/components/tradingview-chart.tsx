import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search } from "lucide-react";

const TIMEFRAMES = [
  { key: "5", label: "5m" },
  { key: "15", label: "15m" },
  { key: "60", label: "1H" },
  { key: "240", label: "4H" },
  { key: "D", label: "1D" },
  { key: "W", label: "1W" },
] as const;

export function TradingViewChart() {
  const [symbol, setSymbol] = useState("NASDAQ:AAPL");
  const [searchInput, setSearchInput] = useState("AAPL");
  const [timeframe, setTimeframe] = useState("D");

  const handleSearch = () => {
    const sym = searchInput.toUpperCase().trim();
    if (sym) {
      setSymbol(`NASDAQ:${sym}`);
    }
  };

  const widgetUrl = `https://s.tradingview.com/widgetembed/?frameElementId=tradingview_chart&symbol=${encodeURIComponent(symbol)}&interval=${timeframe}&symboledit=0&saveimage=0&toolbarbg=f1f3f6&studies=%5B%5D&theme=dark&style=1&timezone=exchange&studies_overrides=%7B%7D&overrides=%7B%7D&enabled_features=%5B%5D&disabled_features=%5B%5D&locale=en&utm_source=localhost&utm_medium=widget&utm_campaign=chart&utm_term=${symbol}`;

  return (
    <div className="p-4 md:p-6 lg:p-8 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-xl font-semibold">TradingView Charts</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Professional charting with technical analysis tools
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            placeholder="Symbol..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-28"
            data-testid="input-chart-symbol"
          />
          <Button onClick={handleSearch} data-testid="button-search-chart">
            <Search className="w-4 h-4 mr-1.5" />
            Load
          </Button>
        </div>
      </div>

      <div className="mb-4">
        <Tabs value={timeframe} onValueChange={setTimeframe}>
          <TabsList>
            {TIMEFRAMES.map((tf) => (
              <TabsTrigger 
                key={tf.key} 
                value={tf.key}
                data-testid={`timeframe-${tf.key}`}
              >
                {tf.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className="flex-1 bg-card rounded-md border border-border overflow-hidden" style={{ minHeight: "calc(100vh - 200px)" }}>
        <iframe
          id="tradingview_chart"
          src={widgetUrl}
          style={{ width: "100%", height: "100%", minHeight: "600px" }}
          frameBorder="0"
          allowTransparency
          scrolling="no"
          title="TradingView Chart"
        />
      </div>
    </div>
  );
}
