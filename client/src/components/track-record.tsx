import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Trophy, 
  TrendingUp, 
  TrendingDown, 
  Target, 
  AlertCircle,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  DollarSign,
  Percent,
  Activity,
  BarChart2
} from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { PaperTrade } from "@shared/schema";

interface PerformanceStats {
  totalTrades: number;
  winners: number;
  losers: number;
  winRate: number;
  avgWin: number;
  avgLoss: number;
  profitFactor: number;
  totalPnl: number;
  avgRR: number;
  sharpeRatio: number;
}

export function TrackRecord() {
  const { data: performance, isLoading: perfLoading } = useQuery<PerformanceStats>({
    queryKey: ["/api/performance"],
    staleTime: 0,
    refetchInterval: 60000,
  });

  const { data: trades, isLoading: tradesLoading } = useQuery<PaperTrade[]>({
    queryKey: ["/api/paper-trades"],
    staleTime: 0,
    refetchInterval: 60000,
  });

  const evaluateMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/paper-trades/evaluate");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/paper-trades"] });
      queryClient.invalidateQueries({ queryKey: ["/api/performance"] });
    },
  });

  const openTrades = trades?.filter(t => t.status === "open") || [];
  const closedTrades = trades?.filter(t => t.status === "closed") || [];

  if (perfLoading || tradesLoading) {
    return (
      <div className="p-4 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6" data-testid="track-record-panel">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-6 h-6 text-yellow-500" />
          <h2 className="text-xl font-bold">Proven Track Record</h2>
        </div>
        <Button
          onClick={() => evaluateMutation.mutate()}
          disabled={evaluateMutation.isPending}
          data-testid="button-evaluate-trades"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${evaluateMutation.isPending ? "animate-spin" : ""}`} />
          Evaluate Open Trades
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Total Trades
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono" data-testid="text-total-trades">
              {performance?.totalTrades || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Target className="w-4 h-4" />
              Win Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold font-mono ${(performance?.winRate || 0) >= 50 ? "text-green-500" : "text-red-500"}`} data-testid="text-win-rate">
              {(performance?.winRate || 0).toFixed(1)}%
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              Winners
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-green-500" data-testid="text-winners">
              {performance?.winners || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <XCircle className="w-4 h-4 text-red-500" />
              Losers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-red-500" data-testid="text-losers">
              {performance?.losers || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              Total P&L
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold font-mono ${(performance?.totalPnl || 0) >= 0 ? "text-green-500" : "text-red-500"}`} data-testid="text-total-pnl">
              ${(performance?.totalPnl || 0).toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-500" />
              Avg Win
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-green-500" data-testid="text-avg-win">
              ${(performance?.avgWin || 0).toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-red-500" />
              Avg Loss
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-red-500" data-testid="text-avg-loss">
              ${(performance?.avgLoss || 0).toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Percent className="w-4 h-4" />
              Profit Factor
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold font-mono ${(performance?.profitFactor || 0) >= 1 ? "text-green-500" : "text-red-500"}`} data-testid="text-profit-factor">
              {(performance?.profitFactor || 0).toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <BarChart2 className="w-4 h-4" />
              Sharpe Ratio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold font-mono ${(performance?.sharpeRatio || 0) >= 1 ? "text-green-500" : (performance?.sharpeRatio || 0) >= 0 ? "text-yellow-500" : "text-red-500"}`} data-testid="text-sharpe-ratio">
              {(performance?.sharpeRatio || 0).toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-500" />
              Open Positions ({openTrades.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              {openTrades.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                  <AlertCircle className="w-8 h-8 mb-2" />
                  <p>No open positions</p>
                  <p className="text-sm">Paper trades from alerts will appear here</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {openTrades.map((trade) => (
                    <div
                      key={trade.id}
                      className="p-3 rounded-md bg-muted/50 flex items-center justify-between gap-4"
                      data-testid={`trade-open-${trade.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <Badge variant={trade.direction === "LONG" ? "default" : "destructive"}>
                          {trade.direction}
                        </Badge>
                        <span className="font-bold font-mono">{trade.symbol}</span>
                        <Badge variant="outline">{trade.strategy}</Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm font-mono">
                        <span>Entry: ${trade.entryPrice?.toFixed(2)}</span>
                        <span className="text-red-500">Stop: ${trade.stopPrice?.toFixed(2)}</span>
                        <span className="text-green-500">Target: ${trade.targetPrice?.toFixed(2)}</span>
                        {trade.currentPrice && (
                          <span className={trade.currentPrice >= trade.entryPrice ? "text-green-500" : "text-red-500"}>
                            Current: ${trade.currentPrice.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              Closed Trades ({closedTrades.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              {closedTrades.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                  <AlertCircle className="w-8 h-8 mb-2" />
                  <p>No closed trades yet</p>
                  <p className="text-sm">Completed trades will show performance here</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {closedTrades.slice(0, 50).map((trade) => (
                    <div
                      key={trade.id}
                      className="p-3 rounded-md bg-muted/50 flex items-center justify-between gap-4"
                      data-testid={`trade-closed-${trade.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <Badge variant={trade.outcome === "win" ? "default" : "destructive"}>
                          {trade.outcome === "win" ? <CheckCircle className="w-3 h-3 mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                          {trade.outcome?.toUpperCase()}
                        </Badge>
                        <span className="font-bold font-mono">{trade.symbol}</span>
                        <Badge variant="outline">{trade.strategy}</Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm font-mono">
                        <span className={trade.pnl && trade.pnl >= 0 ? "text-green-500" : "text-red-500"}>
                          {trade.pnl && trade.pnl >= 0 ? "+" : ""}${trade.pnl?.toFixed(2)}
                        </span>
                        <span className="text-muted-foreground">
                          R:R {trade.actualRR?.toFixed(2)}
                        </span>
                        {trade.exitedAt && (
                          <span className="text-muted-foreground text-xs">
                            {new Date(trade.exitedAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-blue-500" />
            How Paper Trading Works
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
            <div className="space-y-2">
              <h4 className="font-semibold text-foreground">1. Alert Generation</h4>
              <p>When our scanners identify a trade setup, an alert is created with entry, stop, and target prices.</p>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold text-foreground">2. Paper Trade Entry</h4>
              <p>Click "Paper Trade" on any alert to simulate entering the position at the recommended entry price.</p>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold text-foreground">3. Outcome Tracking</h4>
              <p>Trades are evaluated against live prices. Winners hit target, losers hit stop. Real-time tracking shows actual performance.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
