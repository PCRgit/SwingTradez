import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type ScanResult } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BarChart2, Search, TrendingUp, TrendingDown, Play } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export function ResultsPanel() {
  const [symbol, setSymbol] = useState("");
  const [results, setResults] = useState<ScanResult[]>([]);
  const { toast } = useToast();

  const scanMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/scan/general", {
        symbol: symbol.toUpperCase().trim() || undefined,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setResults(data.results || []);
      toast({
        title: "Scan Complete",
        description: `Found ${data.results?.length || 0} results`,
      });
    },
    onError: (error) => {
      toast({
        title: "Scan Failed",
        description: error.message || "Failed to scan",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <BarChart2 className="w-5 h-5" />
            General Scanner
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Scan all strategies or search for a specific symbol
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            placeholder="Symbol (optional)"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && scanMutation.mutate()}
            className="w-36"
            data-testid="input-general-symbol"
          />
          <Button
            onClick={() => scanMutation.mutate()}
            disabled={scanMutation.isPending}
            data-testid="button-general-scan"
          >
            {scanMutation.isPending ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Scanning...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Scan All
              </>
            )}
          </Button>
        </div>
      </div>

      {scanMutation.isPending ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">Scanning all strategies...</p>
          </div>
        </div>
      ) : results.length > 0 ? (
        <ScrollArea className="h-[calc(100vh-220px)]">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {results.map((result) => (
              <Card key={result.id} className="hover:bg-muted/30 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-lg">{result.symbol}</span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-xs font-mono",
                          result.direction === "LONG"
                            ? "border-long text-long"
                            : "border-short text-short"
                        )}
                      >
                        {result.direction === "LONG" ? (
                          <TrendingUp className="w-3 h-3 mr-1" />
                        ) : (
                          <TrendingDown className="w-3 h-3 mr-1" />
                        )}
                        {result.direction}
                      </Badge>
                    </div>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "text-xs",
                        result.strength === "STRONG" && "bg-long/10 text-long",
                        result.strength === "MODERATE" && "bg-primary/10 text-primary",
                        result.strength === "WEAK" && "bg-muted"
                      )}
                    >
                      {result.strength}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-sm mb-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Price</p>
                      <p className="font-mono font-medium">${result.currentPrice.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Entry</p>
                      <p className="font-mono font-medium">${result.entry.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Target</p>
                      <p className="font-mono font-medium text-long">${result.target.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">R:R</p>
                      <p className="font-mono font-bold">{result.riskReward.toFixed(2)}</p>
                    </div>
                  </div>

                  <div className="border-t border-border/50 pt-3">
                    <p className="text-xs text-muted-foreground mb-1">Pattern</p>
                    <p className="text-sm">{result.pattern}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      ) : (
        <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
          <Search className="w-12 h-12 mb-4 opacity-50" />
          <p className="text-lg">No results yet</p>
          <p className="text-sm mt-1">Run a scan to find trading opportunities across all strategies</p>
        </div>
      )}
    </div>
  );
}
