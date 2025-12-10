import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type BacktestResult, type StrategyType, type BacktestTrade } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  History, Play, TrendingUp, TrendingDown, Target, AlertTriangle, 
  BarChart3, ListOrdered, DollarSign, Calendar, ArrowUpRight, ArrowDownRight
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Area, ComposedChart } from "recharts";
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
        description: `Analyzed ${data.trades} trades with ${data.winRate.toFixed(1)}% win rate`,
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

  const formatCurrency = (value: number) => {
    const absValue = Math.abs(value);
    if (absValue >= 1000) {
      return `$${(value / 1000).toFixed(1)}k`;
    }
    return `$${value.toFixed(0)}`;
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <History className="w-5 h-5" />
          Advanced Backtest Engine
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Test trading strategies with detailed performance metrics and trade-by-trade analysis
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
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

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">Results</CardTitle>
          </CardHeader>
          <CardContent>
            {result ? (
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="mb-4">
                  <TabsTrigger value="overview" data-testid="tab-backtest-overview">
                    <BarChart3 className="w-4 h-4 mr-1.5" />
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="equity" data-testid="tab-backtest-equity">
                    <TrendingUp className="w-4 h-4 mr-1.5" />
                    Equity Curve
                  </TabsTrigger>
                  <TabsTrigger value="trades" data-testid="tab-backtest-trades">
                    <ListOrdered className="w-4 h-4 mr-1.5" />
                    Trade History
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-6">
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

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-3 p-4 bg-card border border-border rounded-md">
                      <h4 className="text-sm font-medium flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Trade Statistics
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Avg Win</span>
                          <span className="font-mono text-long">{formatCurrency(result.avgWin || 0)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Avg Loss</span>
                          <span className="font-mono text-short">-{formatCurrency(result.avgLoss || 0)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Largest Win</span>
                          <span className="font-mono text-long">{formatCurrency(result.largestWin || 0)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Largest Loss</span>
                          <span className="font-mono text-short">-{formatCurrency(result.largestLoss || 0)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 p-4 bg-card border border-border rounded-md">
                      <h4 className="text-sm font-medium flex items-center gap-2">
                        <Target className="w-4 h-4" />
                        Risk Metrics
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Sharpe Ratio</span>
                          <span className="font-mono">{result.sharpeRatio.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Sortino Ratio</span>
                          <span className="font-mono">{(result.sortinoRatio || 0).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Calmar Ratio</span>
                          <span className="font-mono">{(result.calmarRatio || 0).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Max Drawdown</span>
                          <span className="font-mono text-short">-{result.maxDrawdown.toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 p-4 bg-card border border-border rounded-md">
                      <h4 className="text-sm font-medium flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Streaks & Timing
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Winners</span>
                          <span className="font-mono text-long">{result.winners}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Losers</span>
                          <span className="font-mono text-short">{result.losers}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Max Win Streak</span>
                          <span className="font-mono">{result.consecutiveWins || 0}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Max Loss Streak</span>
                          <span className="font-mono">{result.consecutiveLosses || 0}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm">Win Rate Distribution</span>
                      <span className="text-sm font-mono">{result.winRate.toFixed(1)}%</span>
                    </div>
                    <Progress value={result.winRate} className="h-3" />
                    <div className="flex justify-between mt-1 text-xs text-muted-foreground">
                      <span className="text-long">{result.winners} wins</span>
                      <span className="text-short">{result.losers} losses</span>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="equity">
                  {result.equityCurve && result.equityCurve.length > 0 ? (
                    <div className="space-y-4">
                      <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <ComposedChart data={result.equityCurve}>
                            <XAxis 
                              dataKey="date" 
                              tick={{ fontSize: 10 }}
                              tickFormatter={(v) => v.slice(5)}
                            />
                            <YAxis 
                              yAxisId="equity"
                              tick={{ fontSize: 10 }}
                              tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`}
                            />
                            <YAxis 
                              yAxisId="dd"
                              orientation="right"
                              tick={{ fontSize: 10 }}
                              tickFormatter={(v) => `${v.toFixed(0)}%`}
                            />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: 'hsl(var(--card))',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '6px',
                              }}
                              formatter={(value: number, name: string) => {
                                if (name === "equity") return [`$${value.toFixed(0)}`, "Equity"];
                                return [`${value.toFixed(2)}%`, "Drawdown"];
                              }}
                            />
                            <ReferenceLine y={10000} yAxisId="equity" stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
                            <Area
                              yAxisId="dd"
                              type="monotone"
                              dataKey="drawdown"
                              fill="hsl(var(--short) / 0.2)"
                              stroke="hsl(var(--short))"
                              strokeWidth={1}
                            />
                            <Line
                              yAxisId="equity"
                              type="monotone"
                              dataKey="equity"
                              stroke="hsl(var(--long))"
                              strokeWidth={2}
                              dot={false}
                            />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="flex justify-center gap-6 text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-0.5 bg-long" />
                          <span>Equity</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-short/20 border border-short" />
                          <span>Drawdown</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">
                      No equity curve data available
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="trades">
                  {result.tradeHistory && result.tradeHistory.length > 0 ? (
                    <ScrollArea className="h-96">
                      <div className="space-y-2">
                        {result.tradeHistory.map((trade: BacktestTrade) => (
                          <div
                            key={trade.id}
                            className={cn(
                              "flex items-center justify-between p-3 rounded-md border",
                              trade.pnl >= 0 ? "border-long/30 bg-long/5" : "border-short/30 bg-short/5"
                            )}
                            data-testid={`trade-row-${trade.id}`}
                          >
                            <div className="flex items-center gap-3">
                              <Badge
                                variant="secondary"
                                className={cn(
                                  "text-xs",
                                  trade.direction === "LONG" ? "bg-long/10 text-long" : "bg-short/10 text-short"
                                )}
                              >
                                {trade.direction}
                              </Badge>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">{trade.pattern}</span>
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {trade.entryDate} to {trade.exitDate}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="flex items-center gap-1">
                                {trade.pnl >= 0 ? (
                                  <ArrowUpRight className="w-3.5 h-3.5 text-long" />
                                ) : (
                                  <ArrowDownRight className="w-3.5 h-3.5 text-short" />
                                )}
                                <span className={cn(
                                  "font-mono font-medium",
                                  trade.pnl >= 0 ? "text-long" : "text-short"
                                )}>
                                  {trade.pnl >= 0 ? "+" : ""}{formatCurrency(trade.pnl)}
                                </span>
                              </div>
                              <div className="text-xs text-muted-foreground font-mono">
                                {trade.pnlPercent >= 0 ? "+" : ""}{trade.pnlPercent.toFixed(2)}%
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  ) : (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">
                      No trade history available
                    </div>
                  )}
                </TabsContent>
              </Tabs>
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
