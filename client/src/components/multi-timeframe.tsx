import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type MultiTimeframe, type TechnicalIndicators } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Search, TrendingUp, TrendingDown, Minus } from "lucide-react";

const TIMEFRAMES = [
  { key: "m5", label: "5 Min" },
  { key: "m15", label: "15 Min" },
  { key: "h1", label: "1 Hour" },
  { key: "h4", label: "4 Hour" },
  { key: "d1", label: "Daily" },
] as const;

function IndicatorRow({ label, value, min, max, bullish }: { 
  label: string; 
  value: number; 
  min: number; 
  max: number;
  bullish?: boolean;
}) {
  const percent = ((value - min) / (max - min)) * 100;
  
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-muted-foreground w-12">{label}</span>
      <div className="flex-1">
        <Progress value={percent} className="h-1.5" />
      </div>
      <span className={cn(
        "font-mono text-xs w-12 text-right",
        bullish === true && "text-long",
        bullish === false && "text-short"
      )}>
        {value.toFixed(1)}
      </span>
    </div>
  );
}

function TimeframeCard({ 
  timeframe, 
  label, 
  indicators 
}: { 
  timeframe: string; 
  label: string; 
  indicators?: TechnicalIndicators;
}) {
  if (!indicators) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">{label}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-32 flex items-center justify-center text-muted-foreground text-sm">
            No data
          </div>
        </CardContent>
      </Card>
    );
  }

  const rsiBullish = indicators.rsi > 50;
  const macdBullish = indicators.macd.histogram > 0;
  const adxStrong = indicators.adx > 25;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center justify-between">
          {label}
          <Badge
            variant="outline"
            className={cn(
              "text-xs",
              rsiBullish && macdBullish ? "border-long text-long" : 
              !rsiBullish && !macdBullish ? "border-short text-short" :
              "border-muted-foreground"
            )}
          >
            {rsiBullish && macdBullish ? (
              <TrendingUp className="w-3 h-3 mr-1" />
            ) : !rsiBullish && !macdBullish ? (
              <TrendingDown className="w-3 h-3 mr-1" />
            ) : (
              <Minus className="w-3 h-3 mr-1" />
            )}
            {rsiBullish && macdBullish ? "Bullish" : 
             !rsiBullish && !macdBullish ? "Bearish" : "Mixed"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <IndicatorRow 
          label="RSI" 
          value={indicators.rsi} 
          min={0} 
          max={100} 
          bullish={indicators.rsi > 50}
        />
        <IndicatorRow 
          label="ADX" 
          value={indicators.adx} 
          min={0} 
          max={100}
          bullish={indicators.adx > 25}
        />
        <div className="pt-2 border-t border-border/50 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">MACD</span>
            <span className={cn(
              "font-mono",
              indicators.macd.histogram > 0 ? "text-long" : "text-short"
            )}>
              {indicators.macd.histogram > 0 ? "+" : ""}{indicators.macd.histogram.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">EMA 9/20</span>
            <span className={cn(
              "font-mono",
              indicators.ema9 > indicators.ema20 ? "text-long" : "text-short"
            )}>
              {indicators.ema9 > indicators.ema20 ? "Above" : "Below"}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function MultiTimeframePanel() {
  const [symbol, setSymbol] = useState("NVDA");
  const [searchInput, setSearchInput] = useState("NVDA");

  const { data, isLoading } = useQuery<MultiTimeframe>({
    queryKey: ["/api/mtf", symbol],
  });

  const handleSearch = () => {
    setSymbol(searchInput.toUpperCase().trim());
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold">Multi-Timeframe Analysis</h2>
          <p className="text-sm text-muted-foreground mt-1">
            View technical indicators across 5 timeframes
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            placeholder="Symbol..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-28"
            data-testid="input-mtf-symbol"
          />
          <Button onClick={handleSearch} data-testid="button-search-mtf">
            <Search className="w-4 h-4 mr-1.5" />
            Analyze
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data ? (
        <div className="space-y-6">
          <Card className="bg-muted/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-mono font-bold">{data.symbol}</h3>
                  {data.currentPrice && (
                    <p className="text-lg font-mono text-foreground">${data.currentPrice.toFixed(2)}</p>
                  )}
                  <p className="text-sm text-muted-foreground">Timeframe Alignment Analysis</p>
                </div>
                <div className="text-right">
                  <Badge
                    variant="secondary"
                    className={cn(
                      "text-base px-4 py-1",
                      data.alignment === "bullish" && "bg-long/10 text-long",
                      data.alignment === "bearish" && "bg-short/10 text-short",
                      data.alignment === "mixed" && "bg-muted"
                    )}
                  >
                    {data.alignment === "bullish" ? (
                      <TrendingUp className="w-4 h-4 mr-2" />
                    ) : data.alignment === "bearish" ? (
                      <TrendingDown className="w-4 h-4 mr-2" />
                    ) : (
                      <Minus className="w-4 h-4 mr-2" />
                    )}
                    {data.alignment.charAt(0).toUpperCase() + data.alignment.slice(1)}
                  </Badge>
                  <p className="text-sm text-muted-foreground mt-1">
                    Alignment Score: <span className="font-mono font-semibold">{data.score}/100</span>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {TIMEFRAMES.map((tf) => (
              <TimeframeCard
                key={tf.key}
                timeframe={tf.key}
                label={tf.label}
                indicators={data.timeframes[tf.key as keyof typeof data.timeframes]}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          <p>Enter a symbol to view multi-timeframe analysis</p>
        </div>
      )}
    </div>
  );
}
