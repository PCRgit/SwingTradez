import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type NewsItem } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, ExternalLink, TrendingUp, TrendingDown, Minus, Calendar } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export function NewsPanel() {
  const [symbol, setSymbol] = useState("");
  const [searchInput, setSearchInput] = useState("");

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

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold">News & Earnings</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time news with sentiment analysis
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
        <ScrollArea className="h-[calc(100vh-220px)]">
          <div className="space-y-3">
            {news.map((item) => (
              <Card key={item.id} className="hover:bg-muted/30 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <Badge
                          variant="outline"
                          className={cn("text-xs", sentimentColor(item.sentiment))}
                        >
                          {sentimentIcon(item.sentiment)}
                          <span className="ml-1 capitalize">{item.sentiment}</span>
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {item.source}
                        </span>
                        <span className="text-xs text-muted-foreground">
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
                        <div className="flex items-center gap-1.5 mt-2">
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
      ) : (
        <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
          <p>No news found for {symbol}</p>
        </div>
      )}
    </div>
  );
}
