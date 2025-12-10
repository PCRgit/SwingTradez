import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Fish, TrendingUp, TrendingDown, AlertCircle, DollarSign } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface WhaleOrder {
  id: string;
  symbol: string;
  side: "buy" | "sell";
  size: number;
  price: number;
  value: number;
  exchange: string;
  timestamp: string;
}

export function WhaleDetector() {
  const { data: orders, isLoading } = useQuery<WhaleOrder[]>({
    queryKey: ["/api/whale/orders"],
    refetchInterval: 10000,
  });

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Fish className="w-5 h-5" />
          Whale Detector
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Track large institutional orders in real-time
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : orders && orders.length > 0 ? (
        <ScrollArea className="h-[calc(100vh-220px)]">
          <div className="space-y-3">
            {orders.map((order) => (
              <Card 
                key={order.id} 
                className={cn(
                  "border-l-2",
                  order.side === "buy" ? "border-l-long" : "border-l-short"
                )}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "p-2 rounded-md",
                        order.side === "buy" ? "bg-long/10" : "bg-short/10"
                      )}>
                        {order.side === "buy" ? (
                          <TrendingUp className="w-5 h-5 text-long" />
                        ) : (
                          <TrendingDown className="w-5 h-5 text-short" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-lg">{order.symbol}</span>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs font-mono uppercase",
                              order.side === "buy"
                                ? "border-long text-long"
                                : "border-short text-short"
                            )}
                          >
                            {order.side}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {order.size.toLocaleString()} shares @ ${order.price.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-1 justify-end">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        <span className="font-mono font-bold text-lg">
                          {order.value >= 1000000 
                            ? `$${(order.value / 1000000).toFixed(2)}M`
                            : `$${(order.value / 1000).toFixed(0)}K`
                          }
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {order.exchange} - {formatDistanceToNow(new Date(order.timestamp), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      ) : (
        <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
          <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
          <p className="text-lg">No whale orders detected</p>
          <p className="text-sm mt-1">Large orders will appear here in real-time</p>
        </div>
      )}
    </div>
  );
}
