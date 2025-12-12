import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { type ScanResult, type StrategyType, type User } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowUpDown, ArrowUp, ArrowDown, Download, FileText, Target, LogIn } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ResultsGridProps {
  results: ScanResult[];
  strategy: StrategyType;
  isLoading?: boolean;
  onRowClick?: (result: ScanResult) => void;
  onExportCSV?: () => void;
  onExportPDF?: () => void;
}

type SortField = keyof ScanResult;
type SortDirection = "asc" | "desc";

const columns = [
  { key: "symbol", label: "Symbol", width: "w-20" },
  { key: "direction", label: "Dir", width: "w-14" },
  { key: "strength", label: "Str", width: "w-20" },
  { key: "currentPrice", label: "Price", width: "w-18", numeric: true },
  { key: "entry", label: "Entry", width: "w-18", numeric: true },
  { key: "stop", label: "Stop", width: "w-18", numeric: true },
  { key: "target", label: "Target", width: "w-18", numeric: true },
  { key: "riskReward", label: "R:R", width: "w-14", numeric: true },
  { key: "pattern", label: "Pattern", width: "w-24" },
  { key: "reasoning", label: "Reasoning", width: "w-48" },
  { key: "action", label: "Track", width: "w-20" },
] as const;

export function ResultsGrid({
  results,
  strategy,
  isLoading,
  onRowClick,
  onExportCSV,
  onExportPDF,
}: ResultsGridProps) {
  const [sortField, setSortField] = useState<SortField>("riskReward");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [trackedSymbols, setTrackedSymbols] = useState<Set<string>>(new Set());
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const { toast } = useToast();

  const { data: user } = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    retry: false,
    staleTime: Infinity,
  });

  const trackTradeMutation = useMutation({
    mutationFn: async (result: ScanResult) => {
      return await apiRequest("POST", "/api/paper-trades", {
        symbol: result.symbol,
        direction: result.direction,
        strategy: strategy,
        entryPrice: result.entry,
        stopPrice: result.stop,
        targetPrice: result.target,
        expectedRR: result.riskReward,
        pattern: result.pattern,
        reasoning: result.reasoning,
        status: "open",
      });
    },
    onSuccess: (_, result) => {
      setTrackedSymbols(prev => new Set(prev).add(result.symbol));
      queryClient.invalidateQueries({ queryKey: ["/api/paper-trades"] });
      queryClient.invalidateQueries({ queryKey: ["/api/performance"] });
      toast({
        title: "Trade Tracked",
        description: `${result.symbol} added to your Track Record`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to track trade. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleTrackTrade = (e: React.MouseEvent, result: ScanResult) => {
    e.stopPropagation();
    if (!user) {
      setShowLoginPrompt(true);
      return;
    }
    trackTradeMutation.mutate(result);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const sortedResults = useMemo(() => {
    return [...results].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      
      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
      }
      
      const aStr = String(aVal || "");
      const bStr = String(bVal || "");
      return sortDirection === "asc" 
        ? aStr.localeCompare(bStr) 
        : bStr.localeCompare(aStr);
    });
  }, [results, sortField, sortDirection]);

  const strategyBorderColor: Record<StrategyType, string> = {
    intraday: "border-l-strategy-intraday",
    swing: "border-l-strategy-swing",
    momentum: "border-l-strategy-momentum",
    reversal: "border-l-strategy-reversal",
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Scanning stocks...</p>
        </div>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-medium text-muted-foreground">No results yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            Click "Scan Setups" to find trading opportunities
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <ScrollArea className="flex-1">
        <div className="min-w-[1200px]">
          <table className="w-full">
            <thead className="sticky top-0 z-10 bg-card border-b border-border">
              <tr>
                <th className="w-1" />
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={cn(
                      "px-3 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground",
                      col.width
                    )}
                  >
                    {col.key === "action" || col.key === "reasoning" ? (
                      <span>{col.label}</span>
                    ) : (
                      <button
                        className="flex items-center gap-1 hover:text-foreground transition-colors"
                        onClick={() => handleSort(col.key as SortField)}
                        data-testid={`sort-${col.key}`}
                      >
                        {col.label}
                        {sortField === col.key ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="w-3 h-3" />
                          ) : (
                            <ArrowDown className="w-3 h-3" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-40" />
                        )}
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedResults.map((result, idx) => (
                <tr
                  key={result.id}
                  className={cn(
                    "border-b border-border/50 hover:bg-muted/30 transition-colors cursor-pointer",
                    idx % 2 === 0 ? "bg-transparent" : "bg-muted/10"
                  )}
                  onClick={() => onRowClick?.(result)}
                  data-testid={`row-result-${result.id}`}
                >
                  <td className={cn("w-1 border-l-2", strategyBorderColor[strategy])} />
                  <td className="px-3 py-2.5">
                    <span className="font-mono font-semibold text-sm">{result.symbol}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-xs font-mono",
                        result.direction === "LONG"
                          ? "border-long text-long"
                          : "border-short text-short"
                      )}
                    >
                      {result.direction}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge
                      variant="secondary"
                      className={cn(
                        "text-xs",
                        result.strength === "STRONG" && "bg-long/10 text-long",
                        result.strength === "MODERATE" && "bg-primary/10 text-primary",
                        result.strength === "WEAK" && "bg-muted text-muted-foreground"
                      )}
                    >
                      {result.strength}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-sm text-right">
                    ${result.currentPrice.toFixed(2)}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-sm text-right">
                    ${result.entry.toFixed(2)}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-sm text-right text-short">
                    ${result.stop.toFixed(2)}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-sm text-right text-long">
                    ${result.target.toFixed(2)}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-sm text-right font-medium">
                    {result.riskReward.toFixed(2)}
                  </td>
                  <td className="px-3 py-2.5 text-sm truncate max-w-[100px]" title={result.pattern}>
                    {result.pattern}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground truncate max-w-[200px]" title={result.reasoning}>
                    {result.reasoning}
                  </td>
                  <td className="px-3 py-2.5">
                    <Button
                      size="sm"
                      variant={trackedSymbols.has(result.symbol) ? "secondary" : "default"}
                      onClick={(e) => handleTrackTrade(e, result)}
                      disabled={trackedSymbols.has(result.symbol) || trackTradeMutation.isPending}
                      data-testid={`button-track-${result.symbol}`}
                    >
                      <Target className="w-3 h-3 mr-1" />
                      {trackedSymbols.has(result.symbol) ? "Tracked" : "Track"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ScrollArea>

      <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-card/50">
        <span className="text-sm text-muted-foreground">
          {results.length} result{results.length !== 1 ? "s" : ""} found
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onExportCSV}
            data-testid="button-export-csv"
          >
            <Download className="w-4 h-4 mr-1.5" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onExportPDF}
            data-testid="button-export-pdf"
          >
            <FileText className="w-4 h-4 mr-1.5" />
            Export PDF
          </Button>
        </div>
      </div>

      <Dialog open={showLoginPrompt} onOpenChange={setShowLoginPrompt}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LogIn className="w-5 h-5" />
              Login Required
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Sign in to track paper trades and monitor your performance. It's free and takes just a few seconds.
            </p>
            <div className="flex gap-2">
              <Button 
                className="flex-1"
                onClick={() => window.location.href = "/api/login"}
                data-testid="button-login-prompt"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Sign In
              </Button>
              <Button 
                variant="outline"
                onClick={() => setShowLoginPrompt(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
