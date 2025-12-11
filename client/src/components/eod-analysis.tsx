import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type ScanResult } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Calendar, Play, TrendingUp, TrendingDown, BarChart3, Target, ChevronRight, Zap } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface NextDaySummary {
  bullishSetups: number;
  bearishSetups: number;
  strongSetups: number;
  topPicks: Array<{
    symbol: string;
    direction: string;
    pattern: string;
    riskReward: number;
    reasoning?: string;
    whatToLookFor?: string;
  }>;
  marketBias: string;
  marketOutlook?: string;
  totalScanned?: number;
}

export function EODAnalysis() {
  const [results, setResults] = useState<ScanResult[]>([]);
  const [nextDaySummary, setNextDaySummary] = useState<NextDaySummary | null>(null);
  const [selectedResult, setSelectedResult] = useState<ScanResult | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const { toast } = useToast();

  const scanMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/scan/eod");
      return response.json();
    },
    onSuccess: (data) => {
      setResults(data.results || []);
      setNextDaySummary(data.nextDaySummary || null);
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
          {nextDaySummary && (
            <div className="space-y-4">
              <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Zap className="w-4 h-4 text-primary" />
                    Tomorrow's Trading Summary
                    {nextDaySummary.totalScanned && (
                      <Badge variant="outline" className="ml-2 text-xs">
                        {nextDaySummary.totalScanned} stocks scanned
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Badge
                        variant="secondary"
                        className={cn(
                          "text-sm px-3 py-1",
                          nextDaySummary.marketBias === "bullish" && "bg-long/10 text-long",
                          nextDaySummary.marketBias === "bearish" && "bg-short/10 text-short"
                        )}
                      >
                        {nextDaySummary.marketBias === "bullish" ? (
                          <TrendingUp className="w-4 h-4 mr-1.5" />
                        ) : (
                          <TrendingDown className="w-4 h-4 mr-1.5" />
                        )}
                        {nextDaySummary.marketBias.charAt(0).toUpperCase() + nextDaySummary.marketBias.slice(1)} Bias
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {nextDaySummary.strongSetups} strong setups detected
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {nextDaySummary.topPicks.slice(0, 5).map((pick) => (
                        <Badge
                          key={pick.symbol}
                          variant="outline"
                          className={cn(
                            "cursor-pointer hover-elevate",
                            pick.direction === "LONG" ? "border-long" : "border-short"
                          )}
                          onClick={() => {
                            const result = results.find(r => r.symbol === pick.symbol);
                            if (result) {
                              setSelectedResult(result);
                              setDetailDialogOpen(true);
                            }
                          }}
                          data-testid={`badge-top-pick-${pick.symbol}`}
                        >
                          {pick.symbol}
                          <ChevronRight className="w-3 h-3 ml-1" />
                        </Badge>
                      ))}
                    </div>
                  </div>
                  
                  {nextDaySummary.marketOutlook && (
                    <div className="p-3 rounded-md bg-background/50 border">
                      <p className="text-sm font-medium mb-1">Market Outlook</p>
                      <p className="text-sm text-muted-foreground">{nextDaySummary.marketOutlook}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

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
                        className="flex items-center justify-between p-3 rounded-md bg-long/5 border border-long/10 cursor-pointer hover-elevate"
                        onClick={() => {
                          setSelectedResult(result);
                          setDetailDialogOpen(true);
                        }}
                        data-testid={`eod-long-${result.symbol}`}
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
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <p className="font-mono font-semibold">${result.currentPrice.toFixed(2)}</p>
                            <p className="text-xs text-muted-foreground">R:R {result.riskReward.toFixed(2)}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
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
                        className="flex items-center justify-between p-3 rounded-md bg-short/5 border border-short/10 cursor-pointer hover-elevate"
                        onClick={() => {
                          setSelectedResult(result);
                          setDetailDialogOpen(true);
                        }}
                        data-testid={`eod-short-${result.symbol}`}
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
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <p className="font-mono font-semibold">${result.currentPrice.toFixed(2)}</p>
                            <p className="text-xs text-muted-foreground">R:R {result.riskReward.toFixed(2)}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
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

      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <span className="font-mono text-xl">{selectedResult?.symbol}</span>
              <Badge
                variant="secondary"
                className={cn(
                  selectedResult?.direction === "LONG" ? "bg-long/10 text-long" : "bg-short/10 text-short"
                )}
              >
                {selectedResult?.direction}
              </Badge>
              <Badge variant="outline">{selectedResult?.strength}</Badge>
            </DialogTitle>
          </DialogHeader>
          {selectedResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-md bg-muted/30">
                  <p className="text-xs text-muted-foreground">Current Price</p>
                  <p className="text-lg font-mono font-semibold">${selectedResult.currentPrice.toFixed(2)}</p>
                </div>
                <div className="p-3 rounded-md bg-muted/30">
                  <p className="text-xs text-muted-foreground">Risk:Reward</p>
                  <p className="text-lg font-mono font-semibold">{selectedResult.riskReward.toFixed(2)}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-md bg-long/5 border border-long/20">
                  <p className="text-xs text-muted-foreground">Entry</p>
                  <p className="font-mono font-semibold text-long">${selectedResult.entry.toFixed(2)}</p>
                </div>
                <div className="p-3 rounded-md bg-short/5 border border-short/20">
                  <p className="text-xs text-muted-foreground">Stop</p>
                  <p className="font-mono font-semibold text-short">${selectedResult.stop.toFixed(2)}</p>
                </div>
                <div className="p-3 rounded-md bg-primary/5 border border-primary/20">
                  <p className="text-xs text-muted-foreground">Target</p>
                  <p className="font-mono font-semibold text-primary">${selectedResult.target.toFixed(2)}</p>
                </div>
              </div>

              <div className="p-3 rounded-md bg-muted/30">
                <p className="text-xs text-muted-foreground mb-1">Pattern</p>
                <p className="font-semibold">{selectedResult.pattern}</p>
              </div>

              <div className="p-3 rounded-md bg-muted/30">
                <p className="text-xs text-muted-foreground mb-1">Analysis</p>
                <p className="text-sm">{selectedResult.reasoning}</p>
              </div>

              {selectedResult.whatToLookFor && (
                <div className="p-3 rounded-md bg-primary/5 border border-primary/20">
                  <p className="text-xs text-muted-foreground mb-1">What to Look For</p>
                  <p className="text-sm">{selectedResult.whatToLookFor}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
