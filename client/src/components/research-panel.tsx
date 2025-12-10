import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type TechnicalIndicators, type Quote } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Search, TrendingUp, TrendingDown, Activity, BarChart3 } from "lucide-react";

export function ResearchPanel() {
  const [symbol, setSymbol] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const { data: quote, isLoading: quoteLoading } = useQuery<Quote>({
    queryKey: ["/api/quote", symbol],
    enabled: symbol.length > 0,
  });

  const { data: technicals, isLoading: techLoading } = useQuery<TechnicalIndicators>({
    queryKey: ["/api/technicals", symbol],
    enabled: symbol.length > 0,
  });

  const handleSearch = () => {
    setSymbol(searchInput.toUpperCase().trim());
  };

  const isLoading = quoteLoading || techLoading;

  const getRSIColor = (rsi: number) => {
    if (rsi >= 70) return "text-short";
    if (rsi <= 30) return "text-long";
    return "text-foreground";
  };

  const getRSILabel = (rsi: number) => {
    if (rsi >= 70) return "Overbought";
    if (rsi <= 30) return "Oversold";
    return "Neutral";
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold">Research</h2>
          <p className="text-sm text-muted-foreground mt-1">
            In-depth technical analysis for any stock
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            placeholder="Symbol..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-28"
            data-testid="input-research-symbol"
          />
          <Button onClick={handleSearch} data-testid="button-search-research">
            <Search className="w-4 h-4 mr-1.5" />
            Research
          </Button>
        </div>
      </div>

      {!symbol ? (
        <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
          <Activity className="w-12 h-12 mb-4 opacity-50" />
          <p className="text-lg">Enter a symbol to research</p>
          <p className="text-sm mt-1">Get comprehensive technical analysis</p>
        </div>
      ) : isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : quote && technicals ? (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-3xl font-mono font-bold">{symbol}</h3>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-4xl font-mono font-bold">
                      ${quote.price.toFixed(2)}
                    </span>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "text-sm font-mono",
                        quote.changePercent >= 0
                          ? "bg-long/10 text-long"
                          : "bg-short/10 text-short"
                      )}
                    >
                      {quote.changePercent >= 0 ? (
                        <TrendingUp className="w-4 h-4 mr-1" />
                      ) : (
                        <TrendingDown className="w-4 h-4 mr-1" />
                      )}
                      {quote.changePercent >= 0 ? "+" : ""}
                      {quote.changePercent.toFixed(2)}%
                    </Badge>
                  </div>
                </div>
                <div className="text-right text-sm text-muted-foreground">
                  <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                    <span>Open</span>
                    <span className="font-mono">${quote.open.toFixed(2)}</span>
                    <span>High</span>
                    <span className="font-mono text-long">${quote.high.toFixed(2)}</span>
                    <span>Low</span>
                    <span className="font-mono text-short">${quote.low.toFixed(2)}</span>
                    <span>Volume</span>
                    <span className="font-mono">{(quote.volume / 1000000).toFixed(2)}M</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Momentum Indicators
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm">RSI (14)</span>
                    <span className={cn("font-mono text-sm", getRSIColor(technicals.rsi))}>
                      {technicals.rsi.toFixed(1)} - {getRSILabel(technicals.rsi)}
                    </span>
                  </div>
                  <div className="relative">
                    <Progress value={technicals.rsi} className="h-2" />
                    <div className="absolute top-0 left-[30%] w-px h-2 bg-long/50" />
                    <div className="absolute top-0 left-[70%] w-px h-2 bg-short/50" />
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">MACD</span>
                    <span className={cn(
                      "font-mono",
                      technicals.macd.value > technicals.macd.signal ? "text-long" : "text-short"
                    )}>
                      {technicals.macd.value.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Signal</span>
                    <span className="font-mono">{technicals.macd.signal.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Histogram</span>
                    <span className={cn(
                      "font-mono",
                      technicals.macd.histogram > 0 ? "text-long" : "text-short"
                    )}>
                      {technicals.macd.histogram > 0 ? "+" : ""}{technicals.macd.histogram.toFixed(2)}
                    </span>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Stochastic %K</span>
                    <span className="font-mono">{technicals.stochastic.k.toFixed(1)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Stochastic %D</span>
                    <span className="font-mono">{technicals.stochastic.d.toFixed(1)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Moving Averages
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { label: "EMA 9", value: technicals.ema9 },
                  { label: "EMA 20", value: technicals.ema20 },
                  { label: "EMA 50", value: technicals.ema50 },
                  { label: "EMA 200", value: technicals.ema200 },
                  { label: "VWAP", value: technicals.vwap },
                ].map((ma) => (
                  <div key={ma.label} className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{ma.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono">${ma.value.toFixed(2)}</span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-xs",
                          quote.price > ma.value
                            ? "border-long text-long"
                            : "border-short text-short"
                        )}
                      >
                        {quote.price > ma.value ? "Above" : "Below"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Volatility & Trend
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm">ADX (Trend Strength)</span>
                    <span className={cn(
                      "font-mono text-sm",
                      technicals.adx > 25 ? "text-long" : "text-muted-foreground"
                    )}>
                      {technicals.adx.toFixed(1)}
                    </span>
                  </div>
                  <Progress value={technicals.adx} className="h-2" />
                  <p className="text-xs text-muted-foreground mt-1">
                    {technicals.adx > 50 ? "Very Strong Trend" :
                     technicals.adx > 25 ? "Strong Trend" :
                     technicals.adx > 20 ? "Weak Trend" : "No Trend"}
                  </p>
                </div>

                <Separator />

                <div className="space-y-2">
                  <p className="text-sm font-medium">Bollinger Bands</p>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Upper</span>
                    <span className="font-mono">${technicals.bollingerBands.upper.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Middle</span>
                    <span className="font-mono">${technicals.bollingerBands.middle.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Lower</span>
                    <span className="font-mono">${technicals.bollingerBands.lower.toFixed(2)}</span>
                  </div>
                </div>

                <Separator />

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">ATR (14)</span>
                  <span className="font-mono">${technicals.atr.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          <p>No data available for {symbol}</p>
        </div>
      )}
    </div>
  );
}
