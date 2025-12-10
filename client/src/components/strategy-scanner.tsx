import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type ScanResult, type StrategyType, STRATEGY_INFO } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResultsGrid } from "./results-grid";
import { TradeDetailModal } from "./trade-detail-modal";
import { Play, Clock, Target, BarChart3 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface StrategyScannerProps {
  strategy: StrategyType;
}

export function StrategyScanner({ strategy }: StrategyScannerProps) {
  const [results, setResults] = useState<ScanResult[]>([]);
  const [selectedResult, setSelectedResult] = useState<ScanResult | null>(null);
  const { toast } = useToast();

  const info = STRATEGY_INFO[strategy];

  const scanMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/scan/${strategy}`);
      return response.json();
    },
    onSuccess: (data) => {
      setResults(data.results || []);
      toast({
        title: "Scan Complete",
        description: `Found ${data.results?.length || 0} trading opportunities`,
      });
    },
    onError: (error) => {
      toast({
        title: "Scan Failed",
        description: error.message || "Failed to scan for setups",
        variant: "destructive",
      });
    },
  });

  const handleExportCSV = () => {
    if (results.length === 0) return;

    const headers = ["Symbol", "Direction", "Strength", "Price", "Entry", "Stop", "Target", "R:R", "Pattern", "Reasoning"];
    const rows = results.map((r) => [
      r.symbol,
      r.direction,
      r.strength,
      r.currentPrice.toFixed(2),
      r.entry.toFixed(2),
      r.stop.toFixed(2),
      r.target.toFixed(2),
      r.riskReward.toFixed(2),
      r.pattern,
      r.reasoning,
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${c}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${strategy}-scan-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPDF = () => {
    toast({
      title: "PDF Export",
      description: "PDF export will be available in production",
    });
  };

  const strategyButtonColors: Record<StrategyType, string> = {
    intraday: "bg-strategy-intraday hover:bg-strategy-intraday/90 text-strategy-intraday-foreground",
    swing: "bg-strategy-swing hover:bg-strategy-swing/90 text-strategy-swing-foreground",
    momentum: "bg-strategy-momentum hover:bg-strategy-momentum/90 text-strategy-momentum-foreground",
    reversal: "bg-strategy-reversal hover:bg-strategy-reversal/90 text-strategy-reversal-foreground",
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 md:px-6 lg:px-8 py-4 border-b border-border bg-background">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold flex items-center gap-2">
              {info.name} Scanner
              <span className="text-sm font-normal text-muted-foreground">
                ({info.stocks} stocks)
              </span>
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">{info.description}</p>
          </div>

          <Button
            size="lg"
            className={cn("px-6", strategyButtonColors[strategy], "no-default-hover-elevate no-default-active-elevate")}
            onClick={() => scanMutation.mutate()}
            disabled={scanMutation.isPending}
            data-testid={`button-scan-${strategy}`}
          >
            {scanMutation.isPending ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Scanning...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Scan Setups
              </>
            )}
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
          <Card className="bg-muted/30 border-border/50">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Target className="w-4 h-4" />
                <span className="text-xs uppercase tracking-wide">Stocks</span>
              </div>
              <p className="text-lg font-semibold font-mono mt-1">{info.stocks}</p>
            </CardContent>
          </Card>
          <Card className="bg-muted/30 border-border/50">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span className="text-xs uppercase tracking-wide">Hold Period</span>
              </div>
              <p className="text-lg font-semibold mt-1">{info.holdPeriod}</p>
            </CardContent>
          </Card>
          <Card className="bg-muted/30 border-border/50">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <BarChart3 className="w-4 h-4" />
                <span className="text-xs uppercase tracking-wide">Signals</span>
              </div>
              <p className="text-lg font-semibold font-mono mt-1">{results.length}</p>
            </CardContent>
          </Card>
          <Card className="bg-muted/30 border-border/50">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Play className="w-4 h-4" />
                <span className="text-xs uppercase tracking-wide">Strong</span>
              </div>
              <p className="text-lg font-semibold font-mono mt-1 text-long">
                {results.filter((r) => r.strength === "STRONG").length}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <ResultsGrid
          results={results}
          strategy={strategy}
          isLoading={scanMutation.isPending}
          onRowClick={setSelectedResult}
          onExportCSV={handleExportCSV}
          onExportPDF={handleExportPDF}
        />
      </div>

      <TradeDetailModal
        result={selectedResult}
        strategy={strategy}
        onClose={() => setSelectedResult(null)}
      />
    </div>
  );
}
