import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type BacktestResult, type StrategyType } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { History, Play, TrendingUp, TrendingDown, Target, AlertTriangle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export function BacktestPanel() {
  const [symbol, setSymbol] = useState("AAPL");
  const [strategy, setStrategy] = useState<StrategyType>("swing");
  const [startDate, setStartDate] = useState("2024-01-01");
  const [endDate, setEndDate] = useState("2024-12-01");
  const [result, setResult] = useState<BacktestResult | null>(null);
  const { toast } = useToast();

  const backtestMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/backtest", {
        symbol: symbol.toUpperCase(),
        strategy,
        startDate,
        endDate,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setResult(data);
      toast({
        title: "Backtest Complete",
        description: `Analyzed ${data.trades} trades`,
      });
    },
    onError: (error) => {
      toast({
        title: "Backtest Failed",
        description: error.message || "Failed to run backtest",
        variant: "destructive",
      });
    },
  });

  const strategyColors: Record<StrategyType, string> = {
    intraday: "text-strategy-intraday",
    swing: "text-strategy-swing",
    momentum: "text-strategy-momentum",
    reversal: "text-strategy-reversal",
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <History className="w-5 h-5" />
          Backtest Engine
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Test trading strategies against historical data
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="backtest-symbol">Symbol</Label>
              <Input
                id="backtest-symbol"
                placeholder="AAPL"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                data-testid="input-backtest-symbol"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="backtest-strategy">Strategy</Label>
              <Select value={strategy} onValueChange={(v: StrategyType) => setStrategy(v)}>
                <SelectTrigger id="backtest-strategy" data-testid="select-backtest-strategy">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="intraday">Intraday</SelectItem>
                  <SelectItem value="swing">Swing</SelectItem>
                  <SelectItem value="momentum">Momentum</SelectItem>
                  <SelectItem value="reversal">Reversal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="backtest-start">Start Date</Label>
              <Input
                id="backtest-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                data-testid="input-backtest-start"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="backtest-end">End Date</Label>
              <Input
                id="backtest-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                data-testid="input-backtest-end"
              />
            </div>

            <Button
              onClick={() => backtestMutation.mutate()}
              disabled={backtestMutation.isPending}
              className="w-full"
              data-testid="button-run-backtest"
            >
              {backtestMutation.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Run Backtest
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Results</CardTitle>
          </CardHeader>
          <CardContent>
            {result ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-muted/30 rounded-md">
                  <div>
                    <span className="font-mono text-2xl font-bold">{result.symbol}</span>
                    <p className={cn("text-sm capitalize", strategyColors[strategy])}>
                      {result.strategy} Strategy
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Period</p>
                    <p className="text-sm font-mono">{result.startDate} to {result.endDate}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-card border border-border rounded-md">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Trades</p>
                    <p className="text-2xl font-mono font-bold mt-1">{result.trades}</p>
                  </div>
                  <div className="text-center p-4 bg-card border border-border rounded-md">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Win Rate</p>
                    <p className={cn(
                      "text-2xl font-mono font-bold mt-1",
                      result.winRate >= 50 ? "text-long" : "text-short"
                    )}>
                      {result.winRate.toFixed(1)}%
                    </p>
                  </div>
                  <div className="text-center p-4 bg-card border border-border rounded-md">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Return</p>
                    <p className={cn(
                      "text-2xl font-mono font-bold mt-1",
                      result.totalReturn >= 0 ? "text-long" : "text-short"
                    )}>
                      {result.totalReturn >= 0 ? "+" : ""}{result.totalReturn.toFixed(1)}%
                    </p>
                  </div>
                  <div className="text-center p-4 bg-card border border-border rounded-md">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Profit Factor</p>
                    <p className={cn(
                      "text-2xl font-mono font-bold mt-1",
                      result.profitFactor >= 1 ? "text-long" : "text-short"
                    )}>
                      {result.profitFactor.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-long" />
                        <span className="text-sm">Winners</span>
                      </div>
                      <span className="font-mono font-semibold text-long">{result.winners}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <TrendingDown className="w-4 h-4 text-short" />
                        <span className="text-sm">Losers</span>
                      </div>
                      <span className="font-mono font-semibold text-short">{result.losers}</span>
                    </div>
                    <div className="pt-2">
                      <Progress value={result.winRate} className="h-2" />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-short" />
                        <span className="text-sm">Max Drawdown</span>
                      </div>
                      <span className="font-mono font-semibold text-short">
                        -{result.maxDrawdown.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Target className="w-4 h-4 text-primary" />
                        <span className="text-sm">Sharpe Ratio</span>
                      </div>
                      <span className="font-mono font-semibold">{result.sharpeRatio.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                <History className="w-12 h-12 mb-4 opacity-50" />
                <p className="text-lg">No backtest results yet</p>
                <p className="text-sm mt-1">Configure parameters and run a backtest</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
