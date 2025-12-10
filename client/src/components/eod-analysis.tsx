import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type ScanResult } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Calendar, Play, TrendingUp, TrendingDown, BarChart3, Target } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export function EODAnalysis() {
  const [results, setResults] = useState<ScanResult[]>([]);
  const { toast } = useToast();

  const scanMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/scan/eod");
      return response.json();
    },
    onSuccess: (data) => {
      setResults(data.results || []);
      toast({
        title: "EOD Scan Complete",
        description: `Found ${data.results?.length || 0} setups for tomorrow`,
      });
    },
    onError: (error) => {
      toast({
        title: "Scan Failed",
        description: error.message || "Failed to run EOD scan",
        variant: "destructive",
      });
    },
  });

  const topLongs = results.filter((r) => r.direction === "LONG").slice(0, 5);
  const topShorts = results.filter((r) => r.direction === "SHORT").slice(0, 5);

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            End of Day Analysis
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Scan for overnight and next-day trading opportunities
          </p>
        </div>

        <Button
          onClick={() => scanMutation.mutate()}
          disabled={scanMutation.isPending}
          data-testid="button-scan-eod"
        >
          {scanMutation.isPending ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              Scanning...
            </>
          ) : (
            <>
              <Play className="w-4 h-4 mr-2" />
              Run EOD Scan
            </>
          )}
        </Button>
      </div>

      {scanMutation.isPending ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">Analyzing market close data...</p>
          </div>
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Signals</p>
                <p className="text-3xl font-mono font-bold mt-1">{results.length}</p>
              </CardContent>
            </Card>
            <Card className="bg-long/5 border-long/20">
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Long Setups</p>
                <p className="text-3xl font-mono font-bold text-long mt-1">
                  {results.filter((r) => r.direction === "LONG").length}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-short/5 border-short/20">
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Short Setups</p>
                <p className="text-3xl font-mono font-bold text-short mt-1">
                  {results.filter((r) => r.direction === "SHORT").length}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Strong Signals</p>
                <p className="text-3xl font-mono font-bold text-primary mt-1">
                  {results.filter((r) => r.strength === "STRONG").length}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-long" />
                  Top Long Setups
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-3">
                    {topLongs.map((result) => (
                      <div
                        key={result.id}
                        className="flex items-center justify-between p-3 rounded-md bg-long/5 border border-long/10"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-lg">{result.symbol}</span>
                          <Badge
                            variant="secondary"
                            className={cn(
                              "text-xs",
                              result.strength === "STRONG" && "bg-long/20 text-long"
                            )}
                          >
                            {result.strength}
                          </Badge>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-semibold">${result.currentPrice.toFixed(2)}</p>
                          <p className="text-xs text-muted-foreground">R:R {result.riskReward.toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                    {topLongs.length === 0 && (
                      <p className="text-center text-muted-foreground py-8">No long setups found</p>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-short" />
                  Top Short Setups
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-3">
                    {topShorts.map((result) => (
                      <div
                        key={result.id}
                        className="flex items-center justify-between p-3 rounded-md bg-short/5 border border-short/10"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-lg">{result.symbol}</span>
                          <Badge
                            variant="secondary"
                            className={cn(
                              "text-xs",
                              result.strength === "STRONG" && "bg-short/20 text-short"
                            )}
                          >
                            {result.strength}
                          </Badge>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-semibold">${result.currentPrice.toFixed(2)}</p>
                          <p className="text-xs text-muted-foreground">R:R {result.riskReward.toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                    {topShorts.length === 0 && (
                      <p className="text-center text-muted-foreground py-8">No short setups found</p>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
          <BarChart3 className="w-12 h-12 mb-4 opacity-50" />
          <p className="text-lg">No EOD analysis yet</p>
          <p className="text-sm mt-1">Run the scan after market close for tomorrow's setups</p>
        </div>
      )}
    </div>
  );
}
