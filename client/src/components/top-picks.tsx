import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { 
  Target, TrendingUp, TrendingDown, Clock, DollarSign, 
  Activity, AlertTriangle, BarChart2, ArrowUpRight, ArrowDownRight,
  Newspaper, Plus, X, LogIn
} from "lucide-react";
import { cn } from "@/lib/utils";
import { type User } from "@shared/schema";

interface TopPick {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  score: number;
  signals: string[];
  strategy: string;
  action: "BUY" | "WATCH" | "CONSIDER";
  reasoning: string;
  technicals: {
    rsi: number;
    macd: string;
    stochastic: number;
    adx: number;
    ema20: number;
    ema50: number;
    vwap: number;
    atr: number;
  };
  plan: {
    entry: number;
    stop: number;
    target: number;
    riskReward: number;
    timeframe: string;
  };
  news: {
    sentiment: string;
    headlines: string[];
    count: number;
  } | null;
}

interface TopPicksData {
  picks: TopPick[];
  scanStats: {
    totalScanned: number;
    qualifyingStocks: number;
    newsAnalyzed: number;
  };
  marketBias: "bullish" | "bearish" | "neutral";
  marketStatus: { status: string; message: string };
  timestamp: string;
}

export function TopPicks() {
  const { toast } = useToast();
  const [selectedPick, setSelectedPick] = useState<TopPick | null>(null);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  
  const { data: user } = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    retry: false,
    staleTime: Infinity,
  });
  
  const { data, isLoading, refetch, isFetching } = useQuery<TopPicksData>({
    queryKey: ["/api/scan/top-picks"],
    staleTime: 0,
    refetchInterval: 120000,
  });

  const trackMutation = useMutation({
    mutationFn: async (pick: TopPick) => {
      const response = await fetch("/api/paper-trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: pick.symbol,
          direction: "long",
          entryPrice: pick.plan.entry,
          stopPrice: pick.plan.stop,
          targetPrice: pick.plan.target,
          strategy: pick.strategy.toLowerCase().replace(/\s+/g, "-"),
          reasoning: pick.reasoning,
        }),
      });
      if (!response.ok) throw new Error("Failed to track");
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Trade tracked", description: "Added to your track record" });
      queryClient.invalidateQueries({ queryKey: ["/api/paper-trades"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to track trade", variant: "destructive" });
    },
  });

  const getActionColor = (action: string) => {
    switch (action) {
      case "BUY": return "bg-long/20 text-long border-long/30";
      case "WATCH": return "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 border-yellow-500/30";
      case "CONSIDER": return "bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/30";
      default: return "";
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-long";
    if (score >= 70) return "text-yellow-500";
    return "text-muted-foreground";
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-9 w-24" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20" />)}
        </div>
        <div className="grid gap-3">
          {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-semibold">Top 20 Best Setups</h2>
          <Badge 
            variant="secondary"
            className={cn(
              data?.marketBias === "bullish" ? "bg-long/20 text-long" :
              data?.marketBias === "bearish" ? "bg-short/20 text-short" : ""
            )}
          >
            {data?.marketBias?.toUpperCase() || "NEUTRAL"}
          </Badge>
          <Badge variant="outline" className="ml-2">
            <Clock className="w-3 h-3 mr-1" />
            {data?.timestamp ? new Date(data.timestamp).toLocaleTimeString() : "Live"}
          </Badge>
        </div>
        <Button 
          onClick={() => refetch()} 
          variant="outline" 
          size="sm"
          disabled={isFetching}
          data-testid="button-refresh-toppicks"
        >
          {isFetching ? "Scanning..." : "Scan Market"}
        </Button>
      </div>

      {data?.scanStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">Stocks Scanned</div>
            <div className="text-2xl font-bold font-mono">{data.scanStats.totalScanned}</div>
          </Card>
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">Qualified Setups</div>
            <div className="text-2xl font-bold font-mono text-long">{data.scanStats.qualifyingStocks}</div>
          </Card>
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">News Analyzed</div>
            <div className="text-2xl font-bold font-mono">{data.scanStats.newsAnalyzed}</div>
          </Card>
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">Market Status</div>
            <div className="text-lg font-medium">{data.marketStatus?.message || "Live"}</div>
          </Card>
        </div>
      )}

      <div className="grid gap-3">
        {data?.picks?.map((pick, index) => (
          <Card 
            key={pick.symbol}
            className="hover-elevate cursor-pointer"
            onClick={() => setSelectedPick(pick)}
            data-testid={`pick-card-${pick.symbol}`}
          >
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-md bg-muted font-bold text-sm">
                    #{index + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-lg">{pick.symbol}</span>
                      <Badge className={getActionColor(pick.action)}>
                        {pick.action}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {pick.strategy}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-sm">
                      <span className="font-mono">${pick.price.toFixed(2)}</span>
                      <span className={cn(
                        "flex items-center",
                        pick.changePercent >= 0 ? "text-long" : "text-short"
                      )}>
                        {pick.changePercent >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {pick.changePercent >= 0 ? "+" : ""}{pick.changePercent.toFixed(2)}%
                      </span>
                      <span className="text-muted-foreground">
                        Score: <span className={getScoreColor(pick.score)}>{pick.score}</span>
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <div className="text-right text-sm hidden md:block">
                    <div className="text-muted-foreground">R:R</div>
                    <div className="font-mono font-medium">{pick.plan.riskReward}:1</div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!user) {
                        setShowLoginPrompt(true);
                        return;
                      }
                      trackMutation.mutate(pick);
                    }}
                    disabled={trackMutation.isPending}
                    data-testid={`button-track-${pick.symbol}`}
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Track
                  </Button>
                </div>
              </div>
              
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                {pick.reasoning}
              </p>
              
              <div className="flex flex-wrap gap-1 mt-2">
                {pick.signals.slice(0, 4).map((signal, i) => (
                  <Badge key={i} variant="secondary" className="text-xs">
                    {signal}
                  </Badge>
                ))}
                {pick.news && pick.news.count > 0 && (
                  <Badge variant="secondary" className={cn(
                    "text-xs",
                    pick.news.sentiment === "positive" ? "bg-long/20 text-long" :
                    pick.news.sentiment === "negative" ? "bg-short/20 text-short" : ""
                  )}>
                    <Newspaper className="w-3 h-3 mr-1" />
                    {pick.news.count} news
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!selectedPick} onOpenChange={() => setSelectedPick(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedPick && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <span className="font-mono text-2xl">{selectedPick.symbol}</span>
                  <Badge className={getActionColor(selectedPick.action)}>
                    {selectedPick.action}
                  </Badge>
                  <Badge variant="outline">{selectedPick.strategy}</Badge>
                </DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-3xl font-bold font-mono">${selectedPick.price.toFixed(2)}</div>
                    <div className={cn(
                      "text-lg flex items-center",
                      selectedPick.changePercent >= 0 ? "text-long" : "text-short"
                    )}>
                      {selectedPick.changePercent >= 0 ? "+" : ""}{selectedPick.changePercent.toFixed(2)}%
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground">Setup Score</div>
                    <div className={cn("text-4xl font-bold", getScoreColor(selectedPick.score))}>
                      {selectedPick.score}
                    </div>
                  </div>
                </div>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <DollarSign className="w-4 h-4" />
                      Trade Plan
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <div className="text-xs text-muted-foreground">Entry</div>
                        <div className="font-mono font-medium text-lg">${selectedPick.plan.entry.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Stop Loss</div>
                        <div className="font-mono font-medium text-lg text-short">${selectedPick.plan.stop.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Target</div>
                        <div className="font-mono font-medium text-lg text-long">${selectedPick.plan.target.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">R:R Ratio</div>
                        <div className="font-mono font-medium text-lg">{selectedPick.plan.riskReward}:1</div>
                      </div>
                    </div>
                    <div className="mt-3 text-sm text-muted-foreground">
                      Timeframe: {selectedPick.plan.timeframe}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <BarChart2 className="w-4 h-4" />
                      Technical Indicators
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <div className="text-xs text-muted-foreground">RSI (14)</div>
                        <div className={cn(
                          "font-mono font-medium",
                          selectedPick.technicals.rsi < 30 ? "text-long" :
                          selectedPick.technicals.rsi > 70 ? "text-short" : ""
                        )}>
                          {selectedPick.technicals.rsi}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">MACD</div>
                        <div className={cn(
                          "font-medium",
                          selectedPick.technicals.macd === "Bullish" ? "text-long" : "text-short"
                        )}>
                          {selectedPick.technicals.macd}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Stochastic</div>
                        <div className="font-mono">{selectedPick.technicals.stochastic}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">ADX</div>
                        <div className="font-mono">{selectedPick.technicals.adx}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">VWAP</div>
                        <div className="font-mono">${selectedPick.technicals.vwap.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">ATR</div>
                        <div className="font-mono">${selectedPick.technicals.atr.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">EMA 20</div>
                        <div className="font-mono">${selectedPick.technicals.ema20.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">EMA 50</div>
                        <div className="font-mono">${selectedPick.technicals.ema50.toFixed(2)}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      Why This Setup
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm mb-3">{selectedPick.reasoning}</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedPick.signals.map((signal, i) => (
                        <Badge key={i} variant="secondary">{signal}</Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {selectedPick.news && selectedPick.news.headlines.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Newspaper className="w-4 h-4" />
                        Related News
                        <Badge variant="secondary" className={cn(
                          selectedPick.news.sentiment === "positive" ? "bg-long/20 text-long" :
                          selectedPick.news.sentiment === "negative" ? "bg-short/20 text-short" : ""
                        )}>
                          {selectedPick.news.sentiment}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2 text-sm">
                        {selectedPick.news.headlines.map((headline, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <TrendingUp className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
                            <span>{headline}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                <div className="flex gap-2 pt-2">
                  <Button 
                    className="flex-1"
                    onClick={() => {
                      if (!user) {
                        setSelectedPick(null);
                        setShowLoginPrompt(true);
                        return;
                      }
                      trackMutation.mutate(selectedPick);
                      setSelectedPick(null);
                    }}
                    disabled={trackMutation.isPending}
                    data-testid="button-track-modal"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Track This Trade
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => setSelectedPick(null)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showLoginPrompt} onOpenChange={setShowLoginPrompt}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LogIn className="w-5 h-5" />
              Login Required
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Sign in to track paper trades and monitor your performance. It's free and takes just a few seconds.
            </p>
            <div className="flex gap-2">
              <Button 
                className="flex-1"
                onClick={() => window.location.href = "/api/login"}
                data-testid="button-login-prompt"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Sign In
              </Button>
              <Button 
                variant="outline"
                onClick={() => setShowLoginPrompt(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
