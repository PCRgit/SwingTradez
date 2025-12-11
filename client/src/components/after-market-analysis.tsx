import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { 
  Moon, TrendingUp, TrendingDown, Target, AlertTriangle, 
  Clock, DollarSign, ArrowUpRight, ArrowDownRight, Activity,
  Lightbulb, CheckCircle, XCircle, Plus
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AfterMarketMover {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  afterHoursPrice?: number;
  afterHoursChange?: number;
  afterHoursChangePercent?: number;
}

interface TomorrowPlan {
  symbol: string;
  action: "BUY" | "SELL" | "WATCH" | "AVOID";
  strategy: string;
  entry: number;
  stop: number;
  target: number;
  riskReward: number;
  confidence: number;
  reasoning: string;
  keyLevels: {
    support: number;
    resistance: number;
  };
  catalysts: string[];
  timeframe: string;
}

interface MarketNewsItem {
  title: string;
  sentiment: "positive" | "negative" | "neutral";
  source: string;
  url: string;
  tickers: string[];
  publishedAt: string;
}

interface ScanStats {
  totalScanned: number;
  gainersFound: number;
  losersFound: number;
  newsAnalyzed: number;
}

interface AfterMarketData {
  gainers: AfterMarketMover[];
  losers: AfterMarketMover[];
  tomorrowPlan: TomorrowPlan[];
  marketOutlook: {
    bias: "bullish" | "bearish" | "neutral";
    summary: string;
    keyFactors: string[];
  };
  marketNews?: MarketNewsItem[];
  scanStats?: ScanStats;
  timestamp: string;
}

export function AfterMarketAnalysis() {
  const { toast } = useToast();
  
  const { data, isLoading, refetch, isFetching } = useQuery<AfterMarketData>({
    queryKey: ["/api/after-market/analysis"],
    staleTime: 0,
    refetchInterval: 60000,
  });

  const trackMutation = useMutation({
    mutationFn: async (plan: TomorrowPlan) => {
      const response = await fetch("/api/paper-trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: plan.symbol,
          direction: plan.action === "SELL" ? "short" : "long",
          entryPrice: plan.entry,
          stopPrice: plan.stop,
          targetPrice: plan.target,
          strategy: plan.strategy.toLowerCase().replace(/\s+/g, "-"),
          reasoning: plan.reasoning,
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
      case "SELL": return "bg-short/20 text-short border-short/30";
      case "WATCH": return "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 border-yellow-500/30";
      case "AVOID": return "bg-muted text-muted-foreground";
      default: return "";
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return "text-long";
    if (confidence >= 60) return "text-yellow-500";
    return "text-muted-foreground";
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-9 w-24" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Moon className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-semibold">After-Market Analysis</h2>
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
          data-testid="button-refresh-aftermarket"
        >
          {isFetching ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {data?.scanStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">Stocks Scanned</div>
            <div className="text-2xl font-bold font-mono">{data.scanStats.totalScanned}</div>
          </Card>
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">Gainers Found</div>
            <div className="text-2xl font-bold font-mono text-long">{data.scanStats.gainersFound}</div>
          </Card>
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">Losers Found</div>
            <div className="text-2xl font-bold font-mono text-short">{data.scanStats.losersFound}</div>
          </Card>
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">News Analyzed</div>
            <div className="text-2xl font-bold font-mono">{data.scanStats.newsAnalyzed}</div>
          </Card>
        </div>
      )}

      {data?.marketOutlook && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Market Outlook for Tomorrow
              <Badge 
                variant="secondary"
                className={cn(
                  data.marketOutlook.bias === "bullish" ? "bg-long/20 text-long" :
                  data.marketOutlook.bias === "bearish" ? "bg-short/20 text-short" :
                  ""
                )}
              >
                {data.marketOutlook.bias.toUpperCase()}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">{data.marketOutlook.summary}</p>
            <div className="flex flex-wrap gap-2">
              {data.marketOutlook.keyFactors.map((factor, i) => (
                <Badge key={i} variant="outline" className="text-xs">
                  <Lightbulb className="w-3 h-3 mr-1" />
                  {factor}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {data?.marketNews && data.marketNews.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Market-Moving News
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.marketNews.slice(0, 5).map((news, i) => (
                <a
                  key={i}
                  href={news.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2 p-2 rounded-md bg-muted/30 hover-elevate"
                  data-testid={`news-item-${i}`}
                >
                  <Badge 
                    variant="secondary" 
                    className={cn(
                      "text-xs shrink-0",
                      news.sentiment === "positive" ? "bg-long/20 text-long" :
                      news.sentiment === "negative" ? "bg-short/20 text-short" :
                      ""
                    )}
                  >
                    {news.sentiment === "positive" ? <TrendingUp className="w-3 h-3" /> : 
                     news.sentiment === "negative" ? <TrendingDown className="w-3 h-3" /> :
                     <Activity className="w-3 h-3" />}
                  </Badge>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium line-clamp-2">{news.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">{news.source}</span>
                      {news.tickers.length > 0 && (
                        <div className="flex gap-1">
                          {news.tickers.slice(0, 3).map(t => (
                            <Badge key={t} variant="outline" className="text-xs py-0 px-1 font-mono">
                              {t}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-long" />
              After-Hours Gainers
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data?.gainers && data.gainers.length > 0 ? (
              <div className="space-y-2">
                {data.gainers.slice(0, 8).map((stock) => (
                  <div 
                    key={stock.symbol}
                    className="flex items-center justify-between p-2 rounded-md bg-muted/30"
                    data-testid={`aftermarket-gainer-${stock.symbol}`}
                  >
                    <div>
                      <span className="font-mono font-medium">{stock.symbol}</span>
                      <span className="text-xs text-muted-foreground ml-2">
                        ${stock.price.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="bg-long/20 text-long">
                        <ArrowUpRight className="w-3 h-3 mr-1" />
                        +{stock.changePercent.toFixed(2)}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No after-hours data available
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-short" />
              After-Hours Losers
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data?.losers && data.losers.length > 0 ? (
              <div className="space-y-2">
                {data.losers.slice(0, 8).map((stock) => (
                  <div 
                    key={stock.symbol}
                    className="flex items-center justify-between p-2 rounded-md bg-muted/30"
                    data-testid={`aftermarket-loser-${stock.symbol}`}
                  >
                    <div>
                      <span className="font-mono font-medium">{stock.symbol}</span>
                      <span className="text-xs text-muted-foreground ml-2">
                        ${stock.price.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="bg-short/20 text-short">
                        <ArrowDownRight className="w-3 h-3 mr-1" />
                        {stock.changePercent.toFixed(2)}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No after-hours data available
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            Tomorrow's Investment Plan
            <Badge variant="outline">{data?.tomorrowPlan?.length || 0} Opportunities</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data?.tomorrowPlan && data.tomorrowPlan.length > 0 ? (
            <div className="space-y-4">
              {data.tomorrowPlan.map((plan, i) => (
                <div 
                  key={`${plan.symbol}-${i}`}
                  className="p-4 rounded-lg border bg-card"
                  data-testid={`tomorrow-plan-${plan.symbol}`}
                >
                  <div className="flex items-start justify-between gap-4 flex-wrap mb-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-lg font-bold">{plan.symbol}</span>
                      <Badge className={cn("border", getActionColor(plan.action))}>
                        {plan.action === "BUY" && <CheckCircle className="w-3 h-3 mr-1" />}
                        {plan.action === "SELL" && <XCircle className="w-3 h-3 mr-1" />}
                        {plan.action === "WATCH" && <Clock className="w-3 h-3 mr-1" />}
                        {plan.action === "AVOID" && <AlertTriangle className="w-3 h-3 mr-1" />}
                        {plan.action}
                      </Badge>
                      <Badge variant="secondary">{plan.strategy}</Badge>
                      <span className={cn("text-sm font-medium", getConfidenceColor(plan.confidence))}>
                        {plan.confidence}% confidence
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => trackMutation.mutate(plan)}
                      disabled={trackMutation.isPending || plan.action === "AVOID"}
                      data-testid={`button-track-${plan.symbol}`}
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      Track
                    </Button>
                  </div>

                  <p className="text-sm mb-3">{plan.reasoning}</p>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                    <div className="text-center p-2 bg-muted/30 rounded">
                      <div className="text-xs text-muted-foreground">Entry</div>
                      <div className="font-mono font-medium text-long">${plan.entry.toFixed(2)}</div>
                    </div>
                    <div className="text-center p-2 bg-muted/30 rounded">
                      <div className="text-xs text-muted-foreground">Stop Loss</div>
                      <div className="font-mono font-medium text-short">${plan.stop.toFixed(2)}</div>
                    </div>
                    <div className="text-center p-2 bg-muted/30 rounded">
                      <div className="text-xs text-muted-foreground">Target</div>
                      <div className="font-mono font-medium text-long">${plan.target.toFixed(2)}</div>
                    </div>
                    <div className="text-center p-2 bg-muted/30 rounded">
                      <div className="text-xs text-muted-foreground">R:R</div>
                      <div className="font-mono font-medium">{plan.riskReward.toFixed(1)}:1</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <DollarSign className="w-3 h-3" />
                      Support: ${plan.keyLevels.support.toFixed(2)}
                    </div>
                    <div className="flex items-center gap-1">
                      <DollarSign className="w-3 h-3" />
                      Resistance: ${plan.keyLevels.resistance.toFixed(2)}
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Timeframe: {plan.timeframe}
                    </div>
                  </div>

                  {plan.catalysts.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {plan.catalysts.map((catalyst, j) => (
                        <Badge key={j} variant="outline" className="text-xs">
                          {catalyst}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertTriangle className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
              <p className="text-muted-foreground">No investment opportunities identified</p>
              <p className="text-xs text-muted-foreground mt-1">
                Check back after market close for tomorrow's plan
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
