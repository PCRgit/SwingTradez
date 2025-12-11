import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type Quote } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Search, Calculator, TrendingUp, TrendingDown, AlertTriangle, Info
} from "lucide-react";

export function OptionsPanel() {
  const [symbol, setSymbol] = useState("AAPL");
  const [searchInput, setSearchInput] = useState("AAPL");

  const { data: quote, isLoading } = useQuery<Quote>({
    queryKey: ["/api/quote", symbol],
    staleTime: 0,
  });

  const handleSearch = () => {
    const newSymbol = searchInput.toUpperCase().trim();
    if (newSymbol) {
      setSymbol(newSymbol);
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            Options Analysis
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            View underlying stock data for options trading decisions
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            placeholder="Symbol..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-28"
            data-testid="input-options-symbol"
          />
          <Button onClick={handleSearch} data-testid="button-search-options">
            <Search className="w-4 h-4 mr-1.5" />
            Search
          </Button>
        </div>
      </div>

      <Card className="mb-6 border-amber-500/30 bg-amber-500/5">
        <CardContent className="p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-amber-600 dark:text-amber-400">Options Chain Data Unavailable</p>
            <p className="text-sm text-muted-foreground mt-1">
              Live options chain data with Greeks, strike prices, and premiums requires a paid data provider. 
              This feature has been removed to ensure all displayed data is accurate and live.
              Use the underlying stock data below to inform your options trading decisions.
            </p>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : quote ? (
        <div className="space-y-6">
          <Card className="bg-muted/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <Info className="w-4 h-4" />
                Underlying Stock: {quote.symbol}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 rounded-md bg-background/50">
                  <p className="text-xs text-muted-foreground">Current Price</p>
                  <p className="text-2xl font-mono font-bold">${quote.price.toFixed(2)}</p>
                </div>
                <div className="p-3 rounded-md bg-background/50">
                  <p className="text-xs text-muted-foreground">Change</p>
                  <p className={cn(
                    "text-2xl font-mono font-bold flex items-center gap-1",
                    quote.changePercent >= 0 ? "text-long" : "text-short"
                  )}>
                    {quote.changePercent >= 0 ? (
                      <TrendingUp className="w-5 h-5" />
                    ) : (
                      <TrendingDown className="w-5 h-5" />
                    )}
                    {quote.changePercent >= 0 ? "+" : ""}{quote.changePercent.toFixed(2)}%
                  </p>
                </div>
                <div className="p-3 rounded-md bg-background/50">
                  <p className="text-xs text-muted-foreground">Day Range</p>
                  <p className="text-lg font-mono font-semibold">
                    ${quote.low.toFixed(2)} - ${quote.high.toFixed(2)}
                  </p>
                </div>
                <div className="p-3 rounded-md bg-background/50">
                  <p className="text-xs text-muted-foreground">Volume</p>
                  <p className="text-lg font-mono font-semibold">
                    {(quote.volume / 1000000).toFixed(2)}M
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick Options Trading Insights</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-md bg-long/5 border border-long/20">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary" className="bg-long/10 text-long">BULLISH</Badge>
                    <span className="font-semibold">Call Options</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Consider buying calls if you expect {quote.symbol} to rise above ${(quote.price * 1.05).toFixed(2)} 
                    in the near term. Look for ATM or slightly OTM strikes.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Badge variant="outline">ATM Strike: ${Math.round(quote.price)}</Badge>
                    <Badge variant="outline">5% OTM: ${Math.round(quote.price * 1.05)}</Badge>
                  </div>
                </div>
                <div className="p-4 rounded-md bg-short/5 border border-short/20">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary" className="bg-short/10 text-short">BEARISH</Badge>
                    <span className="font-semibold">Put Options</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Consider buying puts if you expect {quote.symbol} to fall below ${(quote.price * 0.95).toFixed(2)} 
                    in the near term. Look for ATM or slightly OTM strikes.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Badge variant="outline">ATM Strike: ${Math.round(quote.price)}</Badge>
                    <Badge variant="outline">5% OTM: ${Math.round(quote.price * 0.95)}</Badge>
                  </div>
                </div>
              </div>
              
              <div className="p-4 rounded-md bg-muted/30 mt-4">
                <p className="text-sm text-muted-foreground">
                  <strong>Note:</strong> For live options chains with real-time Greeks, bid/ask spreads, and implied volatility, 
                  consider using a brokerage platform or subscribing to a premium options data service.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
          <Search className="w-8 h-8 mb-2" />
          <p>Enter a symbol to view underlying stock data</p>
        </div>
      )}
    </div>
  );
}
