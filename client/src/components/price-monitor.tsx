import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type Quote } from "@shared/schema";
import { usePriceStream } from "@/hooks/use-price-stream";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, X, TrendingUp, TrendingDown, Wifi, WifiOff, RefreshCw } from "lucide-react";

const STORAGE_KEY = "swing-trader-watchlist";
const DEFAULT_WATCHLIST = ["AAPL", "MSFT", "GOOGL", "NVDA", "TSLA", "META", "AMZN", "AMD"];

function loadWatchlist(): string[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return DEFAULT_WATCHLIST;
}

function saveWatchlist(watchlist: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(watchlist));
  } catch {}
}

export function PriceMonitor() {
  const [watchlist, setWatchlist] = useState<string[]>(loadWatchlist);
  const [newSymbol, setNewSymbol] = useState("");

  const { quotes: streamQuotes, isConnected, getQuote } = usePriceStream({
    symbols: watchlist,
    enabled: true,
  });

  const { data: httpQuotes, isLoading, refetch } = useQuery<Quote[]>({
    queryKey: ["/api/quotes", watchlist.join(",")],
    refetchInterval: isConnected ? 30000 : 5000,
  });

  useEffect(() => {
    saveWatchlist(watchlist);
  }, [watchlist]);

  const addSymbol = () => {
    const symbol = newSymbol.toUpperCase().trim();
    if (symbol && !watchlist.includes(symbol)) {
      setWatchlist([...watchlist, symbol]);
      setNewSymbol("");
    }
  };

  const removeSymbol = (symbol: string) => {
    setWatchlist(watchlist.filter((s) => s !== symbol));
  };

  const getDisplayQuote = (symbol: string): Quote | undefined => {
    const streamQuote = getQuote(symbol);
    if (streamQuote) return streamQuote;
    return httpQuotes?.find((q) => q.symbol === symbol);
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold">Price Monitor</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time watchlist with live price updates
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant="secondary"
            className={cn(
              "text-xs gap-1",
              isConnected ? "bg-long/10 text-long" : "bg-muted text-muted-foreground"
            )}
          >
            {isConnected ? (
              <>
                <Wifi className="w-3 h-3" />
                Live
              </>
            ) : (
              <>
                <WifiOff className="w-3 h-3" />
                Polling
              </>
            )}
          </Badge>
          <Input
            placeholder="Add symbol..."
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && addSymbol()}
            className="w-32"
            data-testid="input-add-symbol"
          />
          <Button size="icon" onClick={addSymbol} data-testid="button-add-symbol">
            <Plus className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            data-testid="button-refresh-quotes"
          >
            <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
          </Button>
        </div>
      </div>

      <ScrollArea className="h-[calc(100vh-220px)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {watchlist.map((symbol) => {
            const quote = getDisplayQuote(symbol);
            const isPositive = (quote?.changePercent ?? 0) >= 0;

            return (
              <Card key={symbol} className="relative group">
                <button
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-muted"
                  onClick={() => removeSymbol(symbol)}
                  data-testid={`button-remove-${symbol}`}
                >
                  <X className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-mono">{symbol}</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading && !quote ? (
                    <div className="space-y-2">
                      <div className="h-8 bg-muted/50 rounded animate-pulse" />
                      <div className="h-4 bg-muted/50 rounded w-2/3 animate-pulse" />
                    </div>
                  ) : quote ? (
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-mono font-bold">
                          ${quote.price.toFixed(2)}
                        </span>
                        <Badge
                          variant="secondary"
                          className={cn(
                            "font-mono text-xs",
                            isPositive
                              ? "bg-long/10 text-long"
                              : "bg-short/10 text-short"
                          )}
                        >
                          {isPositive ? (
                            <TrendingUp className="w-3 h-3 mr-1" />
                          ) : (
                            <TrendingDown className="w-3 h-3 mr-1" />
                          )}
                          {isPositive ? "+" : ""}
                          {quote.changePercent.toFixed(2)}%
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 mt-3 text-xs text-muted-foreground">
                        <div>
                          <span className="block">High</span>
                          <span className="font-mono text-foreground">
                            ${quote.high.toFixed(2)}
                          </span>
                        </div>
                        <div>
                          <span className="block">Low</span>
                          <span className="font-mono text-foreground">
                            ${quote.low.toFixed(2)}
                          </span>
                        </div>
                        <div>
                          <span className="block">Volume</span>
                          <span className="font-mono text-foreground">
                            {(quote.volume / 1000000).toFixed(2)}M
                          </span>
                        </div>
                        <div>
                          <span className="block">Prev Close</span>
                          <span className="font-mono text-foreground">
                            ${quote.previousClose.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground">Loading...</div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
