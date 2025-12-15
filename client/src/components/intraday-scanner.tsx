import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { 
  Clock, TrendingUp, TrendingDown, Zap, 
  Filter, RefreshCw, Activity
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DEFAULT_INTRADAY_STOCKS = [
  "SPY", "QQQ", "TSLA", "NVDA", "AAPL", "AMD", "META", "GOOGL", 
  "AMZN", "MSFT", "NFLX", "BA", "JPM", "GS", "V", "MA",
  "XOM", "CVX", "CRM", "PYPL", "SQ", "COIN", "PLTR", "SOFI",
  "NIO", "RIVN", "LCID", "F", "GM", "DIS", "SNAP", "UBER"
];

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

interface IntradayData {
  setups: IntradaySetup[];
  timestamp: string;
  scannedCount: number;
  dataSource: string;
}

function SetupCard({ setup, onClick }: { setup: IntradaySetup; onClick: () => void }) {
  return (
    <Card 
      className="cursor-pointer transition-all hover:shadow-md"
      onClick={onClick}
      data-testid={`card-setup-${setup.symbol}`}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold font-mono">{setup.symbol}</span>
            <Badge className={setup.direction === "LONG" ? "bg-long text-white" : "bg-short text-white"}>
              {setup.direction}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {setup.strength}%
            </Badge>
          </div>
          <div className="text-right">
            <p className="font-mono font-bold text-lg">${setup.price.toFixed(2)}</p>
            <p className={cn(
              "text-sm font-mono",
              setup.changePercent >= 0 ? "text-long" : "text-short"
            )}>
              {setup.changePercent >= 0 ? "+" : ""}{setup.changePercent.toFixed(2)}%
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <Badge variant="secondary" className="text-xs">
            {setup.pattern}
          </Badge>
          <Badge variant="outline" className="text-xs">
            Vol: {setup.volumeRatio.toFixed(1)}x
          </Badge>
          <Badge variant="outline" className="text-xs">
            R:R {setup.riskReward.toFixed(1)}:1
          </Badge>
        </div>

        <p className="text-sm text-muted-foreground mb-3">
          {setup.reasoning}
        </p>

        <div className="grid grid-cols-3 gap-2 text-xs border-t pt-3">
          <div>
            <span className="text-muted-foreground block">Entry</span>
            <span className="font-mono font-medium">${setup.entry.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-muted-foreground block">Stop</span>
            <span className="font-mono font-medium text-short">${setup.stop.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-muted-foreground block">Target</span>
            <span className="font-mono font-medium text-long">${setup.target.toFixed(2)}</span>
          </div>
        </div>

        {setup.signals && setup.signals.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t">
            {setup.signals.slice(0, 4).map((signal, i) => (
              <Badge key={i} variant="secondary" className="text-xs">
                {signal}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function IntradayScanner() {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(10000);
  const [priceFilter, setPriceFilter] = useState<"all" | "under50" | "50to150" | "over150">("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [selectedSetup, setSelectedSetup] = useState<IntradaySetup | null>(null);
  const { toast } = useToast();

  const { data, isLoading, refetch, isFetching } = useQuery<IntradayData>({
    queryKey: ["/api/intraday-momentum", minPrice, maxPrice],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (minPrice) params.append("minPrice", minPrice);
      if (maxPrice) params.append("maxPrice", maxPrice);
      const response = await fetch(`/api/intraday-momentum?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch intraday setups");
      return response.json();
    },
    refetchInterval: autoRefresh ? refreshInterval : false,
    staleTime: 0,
  });

  const getFilteredSetups = useCallback(() => {
    if (!data?.setups) return [];
    let filtered = data.setups;
    
    if (priceFilter === "under50") {
      filtered = filtered.filter(s => s.price < 50);
    } else if (priceFilter === "50to150") {
      filtered = filtered.filter(s => s.price >= 50 && s.price < 150);
    } else if (priceFilter === "over150") {
      filtered = filtered.filter(s => s.price >= 150);
    }
    
    return filtered;
  }, [data?.setups, priceFilter]);

  const longSetups = getFilteredSetups().filter(s => s.direction === "LONG");
  const shortSetups = getFilteredSetups().filter(s => s.direction === "SHORT");

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const handleManualRefresh = () => {
    refetch();
    toast({
      title: "Refreshing",
      description: "Fetching latest intraday setups...",
    });
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 md:px-6 lg:px-8 py-4 border-b border-border bg-background sticky top-0 z-10">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <Zap className="w-5 h-5 text-strategy-intraday" />
              Intraday Momentum Scanner
              <Badge variant="secondary" className="text-xs">
                {data?.setups?.length || 0} setups
              </Badge>
              {isFetching && (
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              )}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              High momentum stocks for day trading - Auto-refresh every {refreshInterval / 1000}s
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Switch
                checked={autoRefresh}
                onCheckedChange={setAutoRefresh}
                data-testid="switch-auto-refresh"
              />
              <Label className="text-sm">Auto-refresh</Label>
            </div>

            <div className="flex items-center gap-1">
              {[10, 30, 60].map((sec) => (
                <Button
                  key={sec}
                  variant={refreshInterval === sec * 1000 ? "default" : "outline"}
                  size="sm"
                  onClick={() => setRefreshInterval(sec * 1000)}
                  data-testid={`button-interval-${sec}`}
                >
                  {sec}s
                </Button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleManualRefresh}
              disabled={isFetching}
              data-testid="button-refresh-intraday"
            >
              <RefreshCw className={cn("w-4 h-4 mr-1", isFetching && "animate-spin")} />
              Refresh
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-4 flex-wrap">
          <div className="flex items-center gap-2 bg-muted/50 rounded-md px-3 py-1.5">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Label className="text-xs text-muted-foreground">Price Range:</Label>
            <Input
              type="number"
              placeholder="Min"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-20 h-7 text-sm font-mono"
              data-testid="input-min-price"
            />
            <span className="text-muted-foreground">-</span>
            <Input
              type="number"
              placeholder="Max"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-20 h-7 text-sm font-mono"
              data-testid="input-max-price"
            />
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant={priceFilter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setPriceFilter("all")}
              data-testid="filter-all"
            >
              All
            </Button>
            <Button
              variant={priceFilter === "under50" ? "default" : "outline"}
              size="sm"
              onClick={() => setPriceFilter("under50")}
              data-testid="filter-under50"
            >
              Under $50
            </Button>
            <Button
              variant={priceFilter === "50to150" ? "default" : "outline"}
              size="sm"
              onClick={() => setPriceFilter("50to150")}
              data-testid="filter-50to150"
            >
              $50-$150
            </Button>
            <Button
              variant={priceFilter === "over150" ? "default" : "outline"}
              size="sm"
              onClick={() => setPriceFilter("over150")}
              data-testid="filter-over150"
            >
              $150+
            </Button>
          </div>

          {data?.timestamp && (
            <Badge variant="outline" className="text-xs ml-auto">
              <Clock className="w-3 h-3 mr-1" />
              Last update: {formatTime(data.timestamp)}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-hidden p-4 md:p-6 lg:p-8">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Scanning {DEFAULT_INTRADAY_STOCKS.length} high-momentum stocks...</p>
            </div>
          </div>
        ) : getFilteredSetups().length > 0 ? (
          <ScrollArea className="h-[calc(100vh-280px)]">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-long" />
                  <h3 className="text-lg font-semibold">LONG / Bullish Setups</h3>
                  <Badge className="bg-long text-white">{longSetups.length}</Badge>
                </div>
                {longSetups.length > 0 ? (
                  <div className="space-y-4">
                    {longSetups.map((setup) => (
                      <SetupCard 
                        key={setup.symbol} 
                        setup={setup} 
                        onClick={() => setSelectedSetup(setup)} 
                      />
                    ))}
                  </div>
                ) : (
                  <Card className="border-dashed">
                    <CardContent className="p-6 text-center text-muted-foreground">
                      <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No bullish setups found</p>
                    </CardContent>
                  </Card>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 mb-4">
                  <TrendingDown className="w-5 h-5 text-short" />
                  <h3 className="text-lg font-semibold">SHORT / Bearish Setups</h3>
                  <Badge className="bg-short text-white">{shortSetups.length}</Badge>
                </div>
                {shortSetups.length > 0 ? (
                  <div className="space-y-4">
                    {shortSetups.map((setup) => (
                      <SetupCard 
                        key={setup.symbol} 
                        setup={setup} 
                        onClick={() => setSelectedSetup(setup)} 
                      />
                    ))}
                  </div>
                ) : (
                  <Card className="border-dashed">
                    <CardContent className="p-6 text-center text-muted-foreground">
                      <TrendingDown className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No bearish setups found</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </ScrollArea>
        ) : (
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <Activity className="w-16 h-16 mb-4 opacity-50" />
            <p className="text-lg font-medium">No intraday setups found</p>
            <p className="text-sm">Adjust filters or wait for momentum signals</p>
          </div>
        )}
      </div>

      {selectedSetup && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedSetup(null)}
        >
          <Card 
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <span className="text-2xl font-mono">{selectedSetup.symbol}</span>
                <Badge className={selectedSetup.direction === "LONG" ? "bg-long text-white" : "bg-short text-white"}>
                  {selectedSetup.direction}
                </Badge>
                <Badge variant="secondary">
                  {selectedSetup.pattern}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-3xl font-mono font-bold">${selectedSetup.price.toFixed(2)}</p>
                  <p className={cn(
                    "text-lg font-mono",
                    selectedSetup.changePercent >= 0 ? "text-long" : "text-short"
                  )}>
                    {selectedSetup.changePercent >= 0 ? "+" : ""}{selectedSetup.changePercent.toFixed(2)}%
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground mb-1">Momentum Strength</p>
                  <Badge variant="outline" className="text-lg">
                    {selectedSetup.strength}%
                  </Badge>
                </div>
              </div>

              <div className="p-4 rounded-md bg-muted/30">
                <h4 className="font-medium mb-2">Trade Reasoning</h4>
                <p className="text-muted-foreground leading-relaxed">{selectedSetup.reasoning}</p>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 rounded-md bg-muted/50 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Entry</p>
                  <p className="font-mono font-bold">${selectedSetup.entry.toFixed(2)}</p>
                </div>
                <div className="p-3 rounded-md bg-short/10 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Stop Loss</p>
                  <p className="font-mono font-bold text-short">${selectedSetup.stop.toFixed(2)}</p>
                </div>
                <div className="p-3 rounded-md bg-long/10 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Target</p>
                  <p className="font-mono font-bold text-long">${selectedSetup.target.toFixed(2)}</p>
                </div>
                <div className="p-3 rounded-md bg-muted/50 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Risk:Reward</p>
                  <p className="font-mono font-bold">{selectedSetup.riskReward.toFixed(1)}:1</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-md bg-muted/30">
                  <p className="text-xs text-muted-foreground mb-1">Volume Ratio</p>
                  <p className="font-mono font-bold">{selectedSetup.volumeRatio.toFixed(1)}x average</p>
                </div>
                <div className="p-3 rounded-md bg-muted/30">
                  <p className="text-xs text-muted-foreground mb-1">ATR</p>
                  <p className="font-mono font-bold">${selectedSetup.atr.toFixed(2)}</p>
                </div>
              </div>

              {selectedSetup.signals && selectedSetup.signals.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2">Technical Signals</p>
                  <div className="flex flex-wrap gap-1">
                    {selectedSetup.signals.map((signal, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {signal}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <Button 
                className="w-full" 
                variant="outline"
                onClick={() => setSelectedSetup(null)}
                data-testid="button-close-modal"
              >
                Close
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
