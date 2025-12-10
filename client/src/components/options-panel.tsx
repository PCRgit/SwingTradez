import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type OptionsChain, type UnusualActivity } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, TrendingUp, TrendingDown, AlertCircle } from "lucide-react";

export function OptionsPanel() {
  const [symbol, setSymbol] = useState("AAPL");
  const [searchInput, setSearchInput] = useState("AAPL");

  const { data: chain, isLoading: chainLoading } = useQuery<OptionsChain>({
    queryKey: ["/api/options/chain", symbol],
  });

  const { data: unusual, isLoading: unusualLoading } = useQuery<UnusualActivity[]>({
    queryKey: ["/api/options/unusual", symbol],
  });

  const handleSearch = () => {
    setSymbol(searchInput.toUpperCase().trim());
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold">Options Analysis</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Options chains with Greeks and unusual activity detection
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            placeholder="Symbol..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-28"
            data-testid="input-options-symbol"
          />
          <Button onClick={handleSearch} data-testid="button-search-options">
            <Search className="w-4 h-4 mr-1.5" />
            Search
          </Button>
        </div>
      </div>

      <Tabs defaultValue="chain" className="space-y-4">
        <TabsList>
          <TabsTrigger value="chain" data-testid="tab-options-chain">
            Options Chain
          </TabsTrigger>
          <TabsTrigger value="unusual" data-testid="tab-options-unusual">
            Unusual Activity
          </TabsTrigger>
        </TabsList>

        <TabsContent value="chain">
          {chainLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : chain ? (
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between">
                    <span className="font-mono text-lg">{chain.underlying}</span>
                    <span className="text-2xl font-mono font-bold">
                      ${chain.underlyingPrice.toFixed(2)}
                    </span>
                  </CardTitle>
                </CardHeader>
              </Card>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-long" />
                      Calls
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px]">
                      <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-card">
                          <tr className="text-xs text-muted-foreground uppercase">
                            <th className="text-left p-2">Strike</th>
                            <th className="text-right p-2">Bid</th>
                            <th className="text-right p-2">Ask</th>
                            <th className="text-right p-2">IV</th>
                            <th className="text-right p-2">Delta</th>
                          </tr>
                        </thead>
                        <tbody>
                          {chain.calls.slice(0, 20).map((option) => (
                            <tr
                              key={option.symbol}
                              className="border-t border-border/50 hover:bg-muted/30"
                            >
                              <td className="p-2 font-mono font-medium">
                                ${option.strike.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-mono text-long">
                                ${option.bid.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-mono">
                                ${option.ask.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-mono text-muted-foreground">
                                {(option.impliedVolatility * 100).toFixed(1)}%
                              </td>
                              <td className="p-2 text-right font-mono">
                                {option.delta.toFixed(3)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </ScrollArea>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <TrendingDown className="w-4 h-4 text-short" />
                      Puts
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px]">
                      <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-card">
                          <tr className="text-xs text-muted-foreground uppercase">
                            <th className="text-left p-2">Strike</th>
                            <th className="text-right p-2">Bid</th>
                            <th className="text-right p-2">Ask</th>
                            <th className="text-right p-2">IV</th>
                            <th className="text-right p-2">Delta</th>
                          </tr>
                        </thead>
                        <tbody>
                          {chain.puts.slice(0, 20).map((option) => (
                            <tr
                              key={option.symbol}
                              className="border-t border-border/50 hover:bg-muted/30"
                            >
                              <td className="p-2 font-mono font-medium">
                                ${option.strike.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-mono text-short">
                                ${option.bid.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-mono">
                                ${option.ask.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-mono text-muted-foreground">
                                {(option.impliedVolatility * 100).toFixed(1)}%
                              </td>
                              <td className="p-2 text-right font-mono">
                                {option.delta.toFixed(3)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <p>Enter a symbol to view options chain</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="unusual">
          {unusualLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : unusual && unusual.length > 0 ? (
            <ScrollArea className="h-[500px]">
              <div className="space-y-3">
                {unusual.map((activity, idx) => (
                  <Card key={idx}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <Badge
                            variant="outline"
                            className={cn(
                              "font-mono",
                              activity.type === "call"
                                ? "border-long text-long"
                                : "border-short text-short"
                            )}
                          >
                            {activity.type.toUpperCase()}
                          </Badge>
                          <div>
                            <p className="font-mono font-semibold">
                              {activity.underlying} ${activity.strike} {activity.expiration}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Vol: {activity.volume.toLocaleString()} | OI:{" "}
                              {activity.openInterest.toLocaleString()} | V/OI:{" "}
                              {activity.volumeOIRatio.toFixed(2)}x
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge
                            variant="secondary"
                            className={cn(
                              activity.sentiment === "bullish" && "bg-long/10 text-long",
                              activity.sentiment === "bearish" && "bg-short/10 text-short",
                              activity.sentiment === "neutral" && "bg-muted"
                            )}
                          >
                            {activity.sentiment}
                          </Badge>
                          <p className="text-sm font-mono mt-1">
                            ${activity.premium.toLocaleString()}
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
              <AlertCircle className="w-8 h-8 mb-2" />
              <p>No unusual activity detected for {symbol}</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
