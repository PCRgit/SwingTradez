import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type TechnicalIndicators, type Quote, type NewsItem } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Search, TrendingUp, TrendingDown, Activity, BarChart3, 
  Newspaper, Target, AlertTriangle, Lightbulb, ExternalLink, Clock
} from "lucide-react";

interface NewsResponse {
  articles: NewsItem[];
  sentiment: {
    overall: string;
    bullish: number;
    bearish: number;
    neutral: number;
  };
}

export function ResearchPanel() {
  const [symbol, setSymbol] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const { data: quote, isLoading: quoteLoading } = useQuery<Quote>({
    queryKey: ["/api/quote", symbol],
    enabled: symbol.length > 0,
    staleTime: 0,
  });

  const { data: technicals, isLoading: techLoading } = useQuery<TechnicalIndicators>({
    queryKey: ["/api/technicals", symbol],
    enabled: symbol.length > 0,
    staleTime: 0,
  });

  const { data: news, isLoading: newsLoading } = useQuery<NewsResponse>({
    queryKey: ["/api/news", symbol],
    queryFn: async () => {
      const response = await fetch(`/api/news/${encodeURIComponent(symbol)}`);
      if (!response.ok) return { articles: [], sentiment: { overall: "neutral", bullish: 0, bearish: 0, neutral: 100 } };
      return response.json();
    },
    enabled: symbol.length > 0,
    staleTime: 0,
  });

  const handleSearch = () => {
    setSymbol(searchInput.toUpperCase().trim());
  };

  const isLoading = quoteLoading || techLoading;

  const generateStrategyRecommendation = (quote: Quote, technicals: TechnicalIndicators): { strategy: string; action: string; reasoning: string; whatToLookFor: string[] } => {
    const isBullish = technicals.rsi < 50 && quote.price > technicals.ema20;
    const isBearish = technicals.rsi > 50 && quote.price < technicals.ema20;
    const isStrong = technicals.adx > 25;
    
    let strategy = "";
    let action = "";
    let reasoning = "";
    const whatToLookFor: string[] = [];
    
    if (isStrong) {
      if (isBullish) {
        strategy = "Momentum Long";
        action = "BUY on pullback to EMA 20";
        reasoning = `${symbol} is showing bullish momentum with RSI at ${technicals.rsi.toFixed(0)} and strong ADX of ${technicals.adx.toFixed(0)}. Price is trading above key moving averages suggesting uptrend continuation.`;
        whatToLookFor.push("Wait for price to test 20 EMA before entry");
        whatToLookFor.push("Look for volume spike on breakout above today's high");
        whatToLookFor.push("Set stop below recent swing low");
      } else if (isBearish) {
        strategy = "Momentum Short";
        action = "SHORT on bounce to EMA 20";
        reasoning = `${symbol} is in a downtrend with RSI at ${technicals.rsi.toFixed(0)} and strong trend (ADX ${technicals.adx.toFixed(0)}). Price below moving averages confirms bearish bias.`;
        whatToLookFor.push("Wait for price to rally to 20 EMA for short entry");
        whatToLookFor.push("Confirm rejection with bearish candle pattern");
        whatToLookFor.push("Set stop above recent swing high");
      }
    } else {
      if (technicals.rsi < 30) {
        strategy = "Reversal Long";
        action = "BUY near support";
        reasoning = `${symbol} is oversold with RSI at ${technicals.rsi.toFixed(0)}. Trading near lower Bollinger Band at $${technicals.bollingerBands.lower.toFixed(2)}. Mean reversion likely.`;
        whatToLookFor.push("Wait for bullish divergence on RSI");
        whatToLookFor.push("Look for hammer/engulfing candle pattern");
        whatToLookFor.push("Entry near lower Bollinger Band");
      } else if (technicals.rsi > 70) {
        strategy = "Reversal Short";
        action = "SHORT near resistance";
        reasoning = `${symbol} is overbought with RSI at ${technicals.rsi.toFixed(0)}. Trading near upper Bollinger Band at $${technicals.bollingerBands.upper.toFixed(2)}. Pullback expected.`;
        whatToLookFor.push("Wait for bearish divergence on RSI");
        whatToLookFor.push("Look for shooting star/engulfing pattern");
        whatToLookFor.push("Entry near upper Bollinger Band");
      } else {
        strategy = "Swing Trade";
        action = "WAIT for setup";
        reasoning = `${symbol} is in a consolidation phase with RSI at ${technicals.rsi.toFixed(0)} and weak trend (ADX ${technicals.adx.toFixed(0)}). Wait for breakout or clear entry signal.`;
        whatToLookFor.push("Monitor for breakout above/below range");
        whatToLookFor.push("Wait for ADX to rise above 25");
        whatToLookFor.push("Use tighter stops in choppy conditions");
      }
    }
    
    return { strategy, action, reasoning, whatToLookFor };
  };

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

          {quote && technicals && (
            <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Target className="w-4 h-4 text-primary" />
                  Strategy Recommendation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {(() => {
                  const rec = generateStrategyRecommendation(quote, technicals);
                  return (
                    <>
                      <div className="flex items-center gap-3 flex-wrap">
                        <Badge variant="secondary" className="text-sm">
                          {rec.strategy}
                        </Badge>
                        <Badge 
                          variant="outline" 
                          className={cn(
                            rec.action.includes("BUY") ? "border-long text-long" :
                            rec.action.includes("SHORT") ? "border-short text-short" :
                            "border-muted-foreground"
                          )}
                        >
                          {rec.action}
                        </Badge>
                      </div>
                      <div className="p-3 rounded-md bg-background/50">
                        <p className="text-sm font-medium mb-1 flex items-center gap-2">
                          <Lightbulb className="w-4 h-4" />
                          Analysis
                        </p>
                        <p className="text-sm text-muted-foreground">{rec.reasoning}</p>
                      </div>
                      <div className="p-3 rounded-md bg-background/50">
                        <p className="text-sm font-medium mb-2 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4" />
                          What to Look For
                        </p>
                        <ul className="space-y-1">
                          {rec.whatToLookFor.map((item, i) => (
                            <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                              <span className="text-primary mt-0.5">-</span>
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  );
                })()}
              </CardContent>
            </Card>
          )}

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

          <Card className="mt-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Newspaper className="w-4 h-4" />
                Related News
                {news?.sentiment && (
                  <Badge 
                    variant="outline" 
                    className={cn(
                      "ml-2",
                      news.sentiment.overall === "bullish" ? "border-long text-long" :
                      news.sentiment.overall === "bearish" ? "border-short text-short" :
                      ""
                    )}
                  >
                    {news.sentiment.overall.charAt(0).toUpperCase() + news.sentiment.overall.slice(1)} Sentiment
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {newsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : news?.articles && news.articles.length > 0 ? (
                <ScrollArea className="h-[300px]">
                  <div className="space-y-3">
                    {news.articles.slice(0, 10).map((article, idx) => (
                      <a
                        key={idx}
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block p-3 rounded-md bg-muted/30 hover-elevate transition-all"
                        data-testid={`news-article-${idx}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium line-clamp-2">{article.title}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-muted-foreground">{article.source}</span>
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(article.publishedAt).toLocaleDateString()}
                              </span>
                              {article.sentiment && (
                                <Badge 
                                  variant="secondary" 
                                  className={cn(
                                    "text-xs",
                                    article.sentiment === "positive" ? "bg-long/10 text-long" :
                                    article.sentiment === "negative" ? "bg-short/10 text-short" :
                                    ""
                                  )}
                                >
                                  {article.sentiment}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <ExternalLink className="w-4 h-4 text-muted-foreground shrink-0" />
                        </div>
                      </a>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <p className="text-center text-muted-foreground py-8">No recent news available for {symbol}</p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          <p>No data available for {symbol}</p>
        </div>
      )}
    </div>
  );
}
