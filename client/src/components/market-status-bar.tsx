import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown } from "lucide-react";

interface MarketIndex {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
}

interface MarketStatusData {
  indices: MarketIndex[];
  session: "pre-market" | "open" | "after-hours" | "closed";
  timestamp: string;
}

export function MarketStatusBar() {
  const { data, isLoading } = useQuery<MarketStatusData>({
    queryKey: ["/api/market/indices"],
    staleTime: 0,
    refetchInterval: 30000,
  });

  const getSessionLabel = (session: string) => {
    switch (session) {
      case "pre-market": return "Pre-market";
      case "open": return "Market open";
      case "after-hours": return "After-hours";
      case "closed": return "Market closed";
      default: return "Market closed";
    }
  };

  const getSessionStyle = (session: string) => {
    switch (session) {
      case "open": return "border-b-2 border-red-500";
      case "pre-market": return "text-muted-foreground";
      case "after-hours": return "text-muted-foreground";
      default: return "text-muted-foreground";
    }
  };

  if (isLoading) {
    return (
      <div className="bg-card border-b flex items-center justify-center py-3 px-4">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-muted-foreground">Loading market data...</span>
        </div>
      </div>
    );
  }

  const session = data?.session || "closed";
  const indices = data?.indices || [];

  return (
    <div className="bg-card border-b" data-testid="market-status-bar">
      <div className="flex items-stretch justify-between px-4">
        <div className={cn(
          "flex-1 flex items-center justify-center py-2",
          session === "pre-market" ? getSessionStyle("open") : ""
        )}>
          <span className={cn(
            "text-sm font-medium",
            session === "pre-market" ? "text-foreground" : "text-muted-foreground"
          )}>
            Pre-market
          </span>
        </div>

        <div className={cn(
          "flex-1 flex flex-col items-center py-2",
          session === "open" ? getSessionStyle("open") : ""
        )}>
          <span className={cn(
            "text-sm font-medium",
            session === "open" ? "text-foreground" : "text-muted-foreground"
          )}>
            {getSessionLabel(session)}
          </span>
        </div>

        <div className={cn(
          "flex-1 flex items-center justify-center py-2",
          session === "after-hours" ? getSessionStyle("open") : ""
        )}>
          <span className={cn(
            "text-sm font-medium",
            session === "after-hours" ? "text-foreground" : "text-muted-foreground"
          )}>
            After-hours
          </span>
        </div>
      </div>

      <div className="flex items-center justify-around py-3 px-4 border-t">
        {indices.map((index) => (
          <div key={index.symbol} className="flex items-center gap-4" data-testid={`index-${index.symbol}`}>
            <div className="text-left">
              <p className="text-xs text-muted-foreground">{index.name}</p>
              <p className="text-lg font-mono font-semibold">
                {index.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Change</p>
              <p className={cn(
                "text-base font-mono font-semibold flex items-center gap-1",
                index.changePercent >= 0 ? "text-long" : "text-short"
              )}>
                {index.changePercent >= 0 ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {index.change >= 0 ? "+" : ""}{index.change.toFixed(2)}
                <span className="ml-1">
                  {index.changePercent >= 0 ? "" : ""}{index.changePercent.toFixed(2)}%
                  {index.changePercent >= 0 ? (
                    <TrendingUp className="w-3 h-3 inline ml-0.5" />
                  ) : (
                    <TrendingDown className="w-3 h-3 inline ml-0.5" />
                  )}
                </span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
