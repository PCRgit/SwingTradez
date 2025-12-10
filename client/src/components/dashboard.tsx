import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  TrendingUp, TrendingDown, Target, AlertTriangle, 
  Clock, ExternalLink, Newspaper, BarChart3,
  DollarSign, Activity
} from "lucide-react";

interface TradePlan {
  entry: number;
  stop: number;
  target: number;
  riskReward: number;
  timeframe: string;
}

interface Recommendation {
  symbol: string;
  action: "BUY" | "SELL" | "WATCH" | "HOLD";
  price: number;
  change: number;
  volume: number;
  reasoning: string;
  plan: TradePlan;
  confidence: number;
  source?: string;
}

interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
  sentiment: "positive" | "negative" | "neutral";
  symbols: string[];
}

interface DashboardData {
  picks: Recommendation[];
  marketSentiment: "bullish" | "bearish" | "neutral";
  sentimentRatio?: number;
  dataSource: string;
  lastUpdated: string;
  topNews: NewsItem[];
}

export function Dashboard() {
  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["/api/dashboard/recommendations"],
    refetchInterval: 60000,
  });

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center h-[calc(100vh-120px)]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading market data...</p>
        </div>
      </div>
    );
  }

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="w-6 h-6" />
            Trading Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time recommendations based on market analysis
          </p>
        </div>
        {data && (
          <Badge 
            variant="outline" 
            className={cn(
              "text-sm px-3 py-1",
              data.marketSentiment === "bullish" && "border-long text-long",
              data.marketSentiment === "bearish" && "border-short text-short"
            )}
          >
            <Activity className="w-3 h-3 mr-1.5" />
            Market: {data.marketSentiment.toUpperCase()}
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Target className="w-5 h-5" />
                Top Trading Opportunities
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data?.picks && data.picks.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data.picks.map((pick, idx) => (
                    <Card key={idx} className="bg-muted/20">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xl font-bold font-mono" data-testid={`symbol-${pick.symbol}`}>
                              {pick.symbol}
                            </span>
                            <Badge
                              className={cn(
                                pick.action === "BUY" && "bg-long text-white",
                                pick.action === "SELL" && "bg-short text-white",
                                pick.action === "WATCH" && "bg-muted-foreground text-white",
                                pick.action === "HOLD" && "bg-amber-500 text-white"
                              )}
                            >
                              {pick.action}
                            </Badge>
                          </div>
                          <div className="text-right">
                            <p className="font-mono font-bold">${pick.price.toFixed(2)}</p>
                            <p className={cn(
                              "text-sm font-mono",
                              pick.change > 0 ? "text-long" : "text-short"
                            )}>
                              {pick.change > 0 ? "+" : ""}{pick.change.toFixed(2)}%
                            </p>
                          </div>
                        </div>

                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {pick.reasoning}
                        </p>

                        <div className="border-t pt-3 mt-3">
                          <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                            <DollarSign className="w-3 h-3" /> Trade Plan
                          </p>
                          <div className="grid grid-cols-4 gap-2 text-xs">
                            <div>
                              <p className="text-muted-foreground">Entry</p>
                              <p className="font-mono font-medium">${pick.plan.entry.toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Stop</p>
                              <p className="font-mono font-medium text-short">${pick.plan.stop.toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Target</p>
                              <p className="font-mono font-medium text-long">${pick.plan.target.toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">R:R</p>
                              <p className="font-mono font-medium">{pick.plan.riskReward.toFixed(1)}:1</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {pick.plan.timeframe}
                            </span>
                            <div className="flex items-center gap-1">
                              <span className="text-xs text-muted-foreground">Confidence:</span>
                              <Badge variant="secondary" className="text-xs">
                                {pick.confidence.toFixed(0)}%
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No recommendations available at this time</p>
                  <p className="text-sm mt-1">Check back during market hours</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Newspaper className="w-5 h-5" />
                Market Moving News
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data?.topNews && data.topNews.length > 0 ? (
                <ScrollArea className="h-64">
                  <div className="space-y-3">
                    {data.topNews.map((news) => (
                      <a
                        key={news.id}
                        href={news.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block p-3 rounded-md border hover:bg-muted/30 transition-colors"
                        data-testid={`news-item-${news.id}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm line-clamp-2 mb-1">
                              {news.title}
                            </h4>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>{news.source}</span>
                              <span>{formatTime(news.publishedAt)}</span>
                              {news.symbols.length > 0 && (
                                <span className="font-mono">{news.symbols.slice(0, 3).join(", ")}</span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs",
                                news.sentiment === "positive" && "border-long text-long",
                                news.sentiment === "negative" && "border-short text-short"
                              )}
                            >
                              {news.sentiment === "positive" ? (
                                <TrendingUp className="w-3 h-3" />
                              ) : news.sentiment === "negative" ? (
                                <TrendingDown className="w-3 h-3" />
                              ) : null}
                            </Badge>
                            <ExternalLink className="w-4 h-4 text-muted-foreground" />
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Newspaper className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No news available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                <span className="text-sm text-muted-foreground">Buy Signals</span>
                <Badge className="bg-long text-white">
                  {data?.picks.filter(p => p.action === "BUY").length || 0}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                <span className="text-sm text-muted-foreground">Watch List</span>
                <Badge variant="secondary">
                  {data?.picks.filter(p => p.action === "WATCH").length || 0}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                <span className="text-sm text-muted-foreground">Avg. R:R Ratio</span>
                <span className="font-mono font-medium">
                  {data?.picks.length 
                    ? (data.picks.reduce((sum, p) => sum + p.plan.riskReward, 0) / data.picks.length).toFixed(1)
                    : "0"}:1
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                <span className="text-sm text-muted-foreground">Avg. Confidence</span>
                <span className="font-mono font-medium">
                  {data?.picks.length 
                    ? (data.picks.reduce((sum, p) => sum + p.confidence, 0) / data.picks.length).toFixed(0)
                    : "0"}%
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Trading Tips</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">1.</span>
                  <span>Always use stop losses to manage risk</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">2.</span>
                  <span>Never risk more than 2% of portfolio per trade</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">3.</span>
                  <span>Wait for confirmation before entry</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">4.</span>
                  <span>Check news before trading any symbol</span>
                </li>
              </ul>
            </CardContent>
          </Card>

          {data && (
            <p className="text-xs text-center text-muted-foreground">
              Last updated: {new Date(data.lastUpdated).toLocaleTimeString()}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
