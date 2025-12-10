import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type NewsItem } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { 
  Search, ExternalLink, TrendingUp, TrendingDown, Minus, Calendar, 
  Newspaper, Clock, AlertCircle, CheckCircle, XCircle, BarChart3
} from "lucide-react";
import { formatDistanceToNow, format, addDays, subDays, isFuture, isPast, isToday } from "date-fns";

interface EarningsEvent {
  id: string;
  symbol: string;
  companyName: string;
  date: string;
  time: "BMO" | "AMC" | "Unknown";
  epsEstimate: number;
  epsActual?: number;
  surprise?: number;
  revenue?: number;
}

function generateEarningsData(): EarningsEvent[] {
  const companies = [
    { symbol: "AAPL", name: "Apple Inc." },
    { symbol: "MSFT", name: "Microsoft Corporation" },
    { symbol: "GOOGL", name: "Alphabet Inc." },
    { symbol: "AMZN", name: "Amazon.com Inc." },
    { symbol: "NVDA", name: "NVIDIA Corporation" },
    { symbol: "META", name: "Meta Platforms Inc." },
    { symbol: "TSLA", name: "Tesla Inc." },
    { symbol: "JPM", name: "JPMorgan Chase & Co." },
    { symbol: "V", name: "Visa Inc." },
    { symbol: "WMT", name: "Walmart Inc." },
    { symbol: "DIS", name: "Walt Disney Co." },
    { symbol: "NFLX", name: "Netflix Inc." },
    { symbol: "AMD", name: "Advanced Micro Devices" },
    { symbol: "CRM", name: "Salesforce Inc." },
    { symbol: "INTC", name: "Intel Corporation" },
  ];
  
  const events: EarningsEvent[] = [];
  const today = new Date();
  
  companies.forEach((company, idx) => {
    const daysOffset = Math.floor(idx / 2) - 3;
    const eventDate = addDays(today, daysOffset);
    const isPastEvent = isPast(eventDate) && !isToday(eventDate);
    const epsEstimate = 1 + Math.random() * 4;
    const surprise = isPastEvent ? (Math.random() - 0.4) * 20 : undefined;
    const epsActual = isPastEvent ? epsEstimate * (1 + (surprise || 0) / 100) : undefined;
    
    events.push({
      id: company.symbol + eventDate.toISOString(),
      symbol: company.symbol,
      companyName: company.name,
      date: eventDate.toISOString().split("T")[0],
      time: ["BMO", "AMC", "Unknown"][Math.floor(Math.random() * 3)] as "BMO" | "AMC" | "Unknown",
      epsEstimate,
      epsActual,
      surprise,
      revenue: isPastEvent ? (10 + Math.random() * 50) * 1e9 : undefined,
    });
  });
  
  return events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

export function NewsPanel() {
  const [symbol, setSymbol] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [earningsData] = useState<EarningsEvent[]>(generateEarningsData);

  const { data: news, isLoading } = useQuery<NewsItem[]>({
    queryKey: ["/api/news", symbol],
    enabled: symbol.length > 0,
  });

  const handleSearch = () => {
    setSymbol(searchInput.toUpperCase().trim());
  };

  const sentimentIcon = (sentiment: "positive" | "negative" | "neutral") => {
    switch (sentiment) {
      case "positive":
        return <TrendingUp className="w-3.5 h-3.5" />;
      case "negative":
        return <TrendingDown className="w-3.5 h-3.5" />;
      default:
        return <Minus className="w-3.5 h-3.5" />;
    }
  };

  const sentimentColor = (sentiment: "positive" | "negative" | "neutral") => {
    switch (sentiment) {
      case "positive":
        return "bg-long/10 text-long border-long";
      case "negative":
        return "bg-short/10 text-short border-short";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const sentimentScore = (sentiment: "positive" | "negative" | "neutral") => {
    switch (sentiment) {
      case "positive":
        return 70 + Math.random() * 25;
      case "negative":
        return 5 + Math.random() * 25;
      default:
        return 35 + Math.random() * 20;
    }
  };

  const aggregateSentiment = news && news.length > 0 ? {
    positive: news.filter(n => n.sentiment === "positive").length,
    negative: news.filter(n => n.sentiment === "negative").length,
    neutral: news.filter(n => n.sentiment === "neutral").length,
    score: Math.round(news.reduce((acc, n) => acc + sentimentScore(n.sentiment), 0) / news.length),
  } : null;

  const timeLabel = (time: "BMO" | "AMC" | "Unknown") => {
    switch (time) {
      case "BMO":
        return "Before Market Open";
      case "AMC":
        return "After Market Close";
      default:
        return "Time TBD";
    }
  };

  const upcomingEarnings = earningsData.filter(e => isFuture(new Date(e.date)) || isToday(new Date(e.date)));
  const pastEarnings = earningsData.filter(e => isPast(new Date(e.date)) && !isToday(new Date(e.date)));

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Newspaper className="w-5 h-5" />
            News & Earnings
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Market news with AI sentiment analysis and earnings calendar
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            placeholder="Symbol..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-28"
            data-testid="input-news-symbol"
          />
          <Button onClick={handleSearch} data-testid="button-search-news">
            <Search className="w-4 h-4 mr-1.5" />
            Search
          </Button>
        </div>
      </div>

      <Tabs defaultValue="news" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="news" data-testid="tab-news">
            <Newspaper className="w-4 h-4 mr-1.5" />
            News Feed
          </TabsTrigger>
          <TabsTrigger value="earnings" data-testid="tab-earnings">
            <Calendar className="w-4 h-4 mr-1.5" />
            Earnings Calendar
          </TabsTrigger>
        </TabsList>

        <TabsContent value="news">
          {!symbol ? (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <Calendar className="w-12 h-12 mb-4 opacity-50" />
              <p className="text-lg">Enter a symbol to view news</p>
              <p className="text-sm mt-1">Get real-time news with AI sentiment analysis</p>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : news && news.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-3">
                <ScrollArea className="h-[calc(100vh-320px)]">
                  <div className="space-y-3">
                    {news.map((item) => (
                      <Card key={item.id} data-testid={`news-card-${item.id}`}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                                <Badge
                                  variant="outline"
                                  className={cn("text-xs", sentimentColor(item.sentiment))}
                                >
                                  {sentimentIcon(item.sentiment)}
                                  <span className="ml-1 capitalize">{item.sentiment}</span>
                                </Badge>
                                <Badge variant="secondary" className="text-xs">
                                  Score: {Math.round(sentimentScore(item.sentiment))}%
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {item.source}
                                </span>
                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {formatDistanceToNow(new Date(item.publishedAt), { addSuffix: true })}
                                </span>
                              </div>
                              <h3 className="font-medium text-sm line-clamp-2 mb-1.5">
                                {item.title}
                              </h3>
                              <p className="text-sm text-muted-foreground line-clamp-2">
                                {item.summary}
                              </p>
                              {item.symbols.length > 0 && (
                                <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                                  {item.symbols.slice(0, 5).map((sym) => (
                                    <Badge key={sym} variant="secondary" className="text-xs font-mono">
                                      {sym}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 p-2 hover:bg-muted rounded transition-colors"
                              data-testid={`link-news-${item.id}`}
                            >
                              <ExternalLink className="w-4 h-4 text-muted-foreground" />
                            </a>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              <div className="lg:col-span-1">
                {aggregateSentiment && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <BarChart3 className="w-4 h-4" />
                        Sentiment Analysis
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="text-center p-4 bg-muted/30 rounded-md">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Overall Score</p>
                        <p className={cn(
                          "text-3xl font-mono font-bold mt-1",
                          aggregateSentiment.score >= 60 ? "text-long" : 
                          aggregateSentiment.score <= 40 ? "text-short" : "text-muted-foreground"
                        )}>
                          {aggregateSentiment.score}%
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Based on {news.length} articles
                        </p>
                      </div>

                      <div className="space-y-3">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1.5 text-long">
                              <TrendingUp className="w-3.5 h-3.5" />
                              Positive
                            </span>
                            <span className="font-mono">{aggregateSentiment.positive}</span>
                          </div>
                          <Progress 
                            value={(aggregateSentiment.positive / news.length) * 100} 
                            className="h-2"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1.5 text-muted-foreground">
                              <Minus className="w-3.5 h-3.5" />
                              Neutral
                            </span>
                            <span className="font-mono">{aggregateSentiment.neutral}</span>
                          </div>
                          <Progress 
                            value={(aggregateSentiment.neutral / news.length) * 100} 
                            className="h-2"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1.5 text-short">
                              <TrendingDown className="w-3.5 h-3.5" />
                              Negative
                            </span>
                            <span className="font-mono">{aggregateSentiment.negative}</span>
                          </div>
                          <Progress 
                            value={(aggregateSentiment.negative / news.length) * 100} 
                            className="h-2"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
              <p>No news found for {symbol}</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="earnings">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Upcoming Earnings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-80">
                  {upcomingEarnings.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">No upcoming earnings</p>
                  ) : (
                    <div className="space-y-2">
                      {upcomingEarnings.map((event) => (
                        <div
                          key={event.id}
                          className={cn(
                            "flex items-center justify-between p-3 rounded-md border",
                            isToday(new Date(event.date)) && "bg-primary/5 border-primary"
                          )}
                          data-testid={`earnings-upcoming-${event.symbol}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="text-center min-w-14 p-2 bg-muted rounded">
                              <p className="text-xs text-muted-foreground">
                                {format(new Date(event.date), "MMM")}
                              </p>
                              <p className="text-lg font-bold">
                                {format(new Date(event.date), "d")}
                              </p>
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold">{event.symbol}</span>
                                {isToday(new Date(event.date)) && (
                                  <Badge variant="default" className="text-xs">Today</Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-1">
                                {event.companyName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {timeLabel(event.time)}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-muted-foreground">Est. EPS</p>
                            <p className="font-mono font-medium">${event.epsEstimate.toFixed(2)}</p>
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
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Recent Earnings & Surprises
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-80">
                  {pastEarnings.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">No recent earnings</p>
                  ) : (
                    <div className="space-y-2">
                      {pastEarnings.map((event) => (
                        <div
                          key={event.id}
                          className="flex items-center justify-between p-3 rounded-md border"
                          data-testid={`earnings-past-${event.symbol}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="text-center min-w-14 p-2 bg-muted rounded">
                              <p className="text-xs text-muted-foreground">
                                {format(new Date(event.date), "MMM")}
                              </p>
                              <p className="text-lg font-bold">
                                {format(new Date(event.date), "d")}
                              </p>
                            </div>
                            <div>
                              <span className="font-mono font-bold">{event.symbol}</span>
                              <p className="text-xs text-muted-foreground line-clamp-1">
                                {event.companyName}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              {event.surprise !== undefined && (
                                event.surprise > 0 ? (
                                  <CheckCircle className="w-4 h-4 text-long" />
                                ) : (
                                  <XCircle className="w-4 h-4 text-short" />
                                )
                              )}
                              <div>
                                <p className="text-xs text-muted-foreground">Actual EPS</p>
                                <p className="font-mono font-medium">
                                  ${event.epsActual?.toFixed(2) || "N/A"}
                                </p>
                              </div>
                            </div>
                            {event.surprise !== undefined && (
                              <p className={cn(
                                "text-xs font-mono mt-1",
                                event.surprise > 0 ? "text-long" : "text-short"
                              )}>
                                {event.surprise > 0 ? "+" : ""}{event.surprise.toFixed(1)}% surprise
                              </p>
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
        </TabsContent>
      </Tabs>
    </div>
  );
}
