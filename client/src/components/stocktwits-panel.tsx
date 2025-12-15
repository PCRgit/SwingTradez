import { useState, type KeyboardEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, RefreshCw, MessageCircle, TrendingUp, TrendingDown, ExternalLink, User, Search, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface StockTwitsMessage {
  id: number;
  body: string;
  created_at: string;
  user: {
    id: number;
    username: string;
    name: string;
    avatar_url: string;
    followers: number;
  };
  symbols?: Array<{
    id: number;
    symbol: string;
    title: string;
  }>;
  entities?: {
    sentiment?: {
      basic: "Bullish" | "Bearish" | null;
    };
  };
}

interface StockTwitsResponse {
  response: {
    status: number;
  };
  messages: StockTwitsMessage[];
  user?: {
    username: string;
    name: string;
    followers: number;
    ideas: number;
  };
}

const TRADERS = [
  { username: "ReversalFox", description: "Reversal & swing trade expert" },
  { username: "MoneyGroupLLC", description: "Professional trading signals" },
  { username: "invinc1ble", description: "Technical analysis focus" },
];

async function fetchStockTwitsUserStream(username: string): Promise<StockTwitsResponse> {
  const response = await fetch(`/api/stocktwits/user/${username}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${username} stream`);
  }
  return response.json();
}

async function fetchStockTwitsSymbolStream(symbol: string): Promise<StockTwitsResponse> {
  const response = await fetch(`/api/stocktwits/symbol/${symbol}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${symbol} stream`);
  }
  return response.json();
}

function SentimentBadge({ sentiment }: { sentiment: "Bullish" | "Bearish" | null }) {
  if (!sentiment) return null;
  
  return sentiment === "Bullish" ? (
    <Badge variant="outline" className="text-green-600 border-green-500 bg-green-500/10">
      <TrendingUp className="w-3 h-3 mr-1" />
      Bullish
    </Badge>
  ) : (
    <Badge variant="outline" className="text-red-600 border-red-500 bg-red-500/10">
      <TrendingDown className="w-3 h-3 mr-1" />
      Bearish
    </Badge>
  );
}

function MessageCard({ message }: { message: StockTwitsMessage }) {
  const sentiment = message.entities?.sentiment?.basic || null;
  const timeAgo = formatDistanceToNow(new Date(message.created_at), { addSuffix: true });
  
  return (
    <div className="border-b border-border py-3 last:border-b-0" data-testid={`message-${message.id}`}>
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          {message.user.avatar_url ? (
            <img 
              src={message.user.avatar_url} 
              alt={message.user.username}
              className="w-10 h-10 rounded-full"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
              <User className="w-5 h-5 text-muted-foreground" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-sm">{message.user.name || message.user.username}</span>
            <span className="text-muted-foreground text-xs">@{message.user.username}</span>
            <span className="text-muted-foreground text-xs">{timeAgo}</span>
            <SentimentBadge sentiment={sentiment} />
          </div>
          <p className="mt-1 text-sm whitespace-pre-wrap break-words">{message.body}</p>
          {message.symbols && message.symbols.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {message.symbols.map((sym) => (
                <Badge key={sym.id} variant="secondary" className="text-xs font-mono">
                  ${sym.symbol}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TraderFeed({ username, description }: { username: string; description: string }) {
  const { data, isLoading, error, refetch, isFetching } = useQuery<StockTwitsResponse>({
    queryKey: ["stocktwits", username],
    queryFn: () => fetchStockTwitsUserStream(username),
    staleTime: 60000,
    refetchInterval: 120000,
  });

  return (
    <Card className="h-full flex flex-col" data-testid={`card-trader-${username}`}>
      <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <MessageCircle className="w-4 h-4" />
            @{username}
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => refetch()}
            disabled={isFetching}
            data-testid={`button-refresh-${username}`}
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
          <a 
            href={`https://stocktwits.com/${username}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button size="icon" variant="ghost" data-testid={`link-stocktwits-${username}`}>
              <ExternalLink className="w-4 h-4" />
            </Button>
          </a>
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">Failed to load feed</p>
            <Button 
              variant="outline" 
              size="sm" 
              className="mt-2"
              onClick={() => refetch()}
              data-testid={`button-retry-${username}`}
            >
              Retry
            </Button>
          </div>
        ) : data?.messages && data.messages.length > 0 ? (
          <div className="space-y-0">
            {data.messages.slice(0, 15).map((message) => (
              <MessageCard key={message.id} message={message} />
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground text-sm">
            No messages found
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SymbolFeed({ symbol, onClear }: { symbol: string; onClear: () => void }) {
  const { data, isLoading, error, refetch, isFetching } = useQuery<StockTwitsResponse>({
    queryKey: ["stocktwits", "symbol", symbol],
    queryFn: () => fetchStockTwitsSymbolStream(symbol),
    staleTime: 60000,
    refetchInterval: 120000,
    enabled: !!symbol,
  });

  return (
    <Card className="h-full flex flex-col" data-testid={`card-symbol-${symbol}`}>
      <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            ${symbol.toUpperCase()}
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">Stock symbol stream</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => refetch()}
            disabled={isFetching}
            data-testid={`button-refresh-symbol-${symbol}`}
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
          <a 
            href={`https://stocktwits.com/symbol/${symbol.toUpperCase()}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button size="icon" variant="ghost" data-testid={`link-stocktwits-symbol-${symbol}`}>
              <ExternalLink className="w-4 h-4" />
            </Button>
          </a>
          <Button
            size="icon"
            variant="ghost"
            onClick={onClear}
            data-testid={`button-clear-symbol-${symbol}`}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">Failed to load feed for ${symbol}</p>
            <Button 
              variant="outline" 
              size="sm" 
              className="mt-2"
              onClick={() => refetch()}
              data-testid={`button-retry-symbol-${symbol}`}
            >
              Retry
            </Button>
          </div>
        ) : data?.messages && data.messages.length > 0 ? (
          <div className="space-y-0">
            {data.messages.slice(0, 20).map((message) => (
              <MessageCard key={message.id} message={message} />
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground text-sm">
            No messages found for ${symbol}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function StockTwitsPanel() {
  const [selectedTrader, setSelectedTrader] = useState<string | null>(null);
  const [searchSymbol, setSearchSymbol] = useState("");
  const [activeSymbol, setActiveSymbol] = useState<string | null>(null);

  const handleSearch = () => {
    const symbol = searchSymbol.trim().toUpperCase();
    if (symbol) {
      setActiveSymbol(symbol);
      setSelectedTrader(null);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const clearSymbol = () => {
    setActiveSymbol(null);
    setSearchSymbol("");
  };

  return (
    <div className="p-4 space-y-4" data-testid="stocktwits-panel">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2" data-testid="text-stocktwits-title">
            <MessageCircle className="w-5 h-5" />
            StockTwits Feeds
          </h2>
          <p className="text-sm text-muted-foreground">
            Live streams from top traders and stock symbols
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            <Input
              type="text"
              placeholder="Search symbol..."
              value={searchSymbol}
              onChange={(e) => setSearchSymbol(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-32 font-mono uppercase"
              data-testid="input-symbol-search"
            />
            <Button
              size="icon"
              variant="outline"
              onClick={handleSearch}
              disabled={!searchSymbol.trim()}
              data-testid="button-search-symbol"
            >
              <Search className="w-4 h-4" />
            </Button>
          </div>
          <Button
            variant={!selectedTrader && !activeSymbol ? "default" : "outline"}
            size="sm"
            onClick={() => { setSelectedTrader(null); clearSymbol(); }}
            data-testid="button-view-all"
          >
            View All
          </Button>
          {TRADERS.map((trader) => (
            <Button
              key={trader.username}
              variant={selectedTrader === trader.username ? "default" : "outline"}
              size="sm"
              onClick={() => { setSelectedTrader(trader.username); setActiveSymbol(null); }}
              data-testid={`button-trader-${trader.username}`}
            >
              @{trader.username}
            </Button>
          ))}
        </div>
      </div>

      {activeSymbol ? (
        <div className="max-w-3xl mx-auto">
          <SymbolFeed symbol={activeSymbol} onClear={clearSymbol} />
        </div>
      ) : selectedTrader ? (
        <div className="max-w-3xl mx-auto">
          <TraderFeed 
            username={selectedTrader} 
            description={TRADERS.find(t => t.username === selectedTrader)?.description || ""} 
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {TRADERS.map((trader) => (
            <TraderFeed 
              key={trader.username} 
              username={trader.username} 
              description={trader.description} 
            />
          ))}
        </div>
      )}
    </div>
  );
}
