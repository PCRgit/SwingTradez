import { type ScanResult, type StrategyType } from "@shared/schema";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { TrendingUp, TrendingDown, Target, AlertTriangle, Eye, DollarSign } from "lucide-react";

interface TradeDetailModalProps {
  result: ScanResult | null;
  strategy: StrategyType;
  onClose: () => void;
}

export function TradeDetailModal({ result, strategy, onClose }: TradeDetailModalProps) {
  if (!result) return null;

  const riskAmount = Math.abs(result.entry - result.stop);
  const rewardAmount = Math.abs(result.target - result.entry);
  const riskPercent = (riskAmount / result.entry) * 100;
  const rewardPercent = (rewardAmount / result.entry) * 100;

  const strategyColors: Record<StrategyType, string> = {
    intraday: "bg-strategy-intraday/10 text-strategy-intraday border-strategy-intraday",
    swing: "bg-strategy-swing/10 text-strategy-swing border-strategy-swing",
    momentum: "bg-strategy-momentum/10 text-strategy-momentum border-strategy-momentum",
    reversal: "bg-strategy-reversal/10 text-strategy-reversal border-strategy-reversal",
  };

  return (
    <Dialog open={!!result} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span className="text-2xl font-mono font-bold">{result.symbol}</span>
            <Badge
              variant="outline"
              className={cn(
                "text-sm font-mono",
                result.direction === "LONG"
                  ? "border-long text-long"
                  : "border-short text-short"
              )}
            >
              {result.direction === "LONG" ? (
                <TrendingUp className="w-3.5 h-3.5 mr-1" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 mr-1" />
              )}
              {result.direction}
            </Badge>
            <Badge
              variant="secondary"
              className={cn(
                result.strength === "STRONG" && "bg-long/10 text-long",
                result.strength === "MODERATE" && "bg-primary/10 text-primary",
                result.strength === "WEAK" && "bg-muted text-muted-foreground"
              )}
            >
              {result.strength}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 rounded-md bg-muted/30">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Current</p>
              <p className="text-xl font-mono font-semibold mt-1">
                ${result.currentPrice.toFixed(2)}
              </p>
            </div>
            <div className="text-center p-3 rounded-md bg-primary/5 border border-primary/20">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Entry</p>
              <p className="text-xl font-mono font-semibold mt-1 text-primary">
                ${result.entry.toFixed(2)}
              </p>
            </div>
            <div className="text-center p-3 rounded-md bg-short/5 border border-short/20">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Stop Loss</p>
              <p className="text-xl font-mono font-semibold mt-1 text-short">
                ${result.stop.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground font-mono">-{riskPercent.toFixed(1)}%</p>
            </div>
            <div className="text-center p-3 rounded-md bg-long/5 border border-long/20">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Target</p>
              <p className="text-xl font-mono font-semibold mt-1 text-long">
                ${result.target.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground font-mono">+{rewardPercent.toFixed(1)}%</p>
            </div>
          </div>

          <div className="flex items-center justify-center">
            <div className={cn("px-6 py-3 rounded-md border", strategyColors[strategy])}>
              <div className="flex items-center gap-6">
                <div className="text-center">
                  <p className="text-xs uppercase tracking-wide opacity-70">Risk</p>
                  <p className="text-lg font-mono font-semibold">${riskAmount.toFixed(2)}</p>
                </div>
                <div className="text-2xl font-bold">:</div>
                <div className="text-center">
                  <p className="text-xs uppercase tracking-wide opacity-70">Reward</p>
                  <p className="text-lg font-mono font-semibold">${rewardAmount.toFixed(2)}</p>
                </div>
                <Separator orientation="vertical" className="h-10" />
                <div className="text-center">
                  <p className="text-xs uppercase tracking-wide opacity-70">R:R Ratio</p>
                  <p className="text-2xl font-mono font-bold">{result.riskReward.toFixed(2)}</p>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Target className="w-4 h-4 text-primary" />
                <h4 className="font-semibold">Pattern Identified</h4>
              </div>
              <p className="text-sm text-foreground bg-muted/30 p-3 rounded-md">
                {result.pattern}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-4 h-4 text-long" />
                <h4 className="font-semibold">Trade Reasoning</h4>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed bg-muted/30 p-3 rounded-md">
                {result.reasoning}
              </p>
            </div>

            {result.whatToLookFor && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Eye className="w-4 h-4 text-primary" />
                  <h4 className="font-semibold">What to Look For</h4>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed bg-muted/30 p-3 rounded-md">
                  {result.whatToLookFor}
                </p>
              </div>
            )}

            <div className="flex items-start gap-2 p-3 rounded-md bg-destructive/5 border border-destructive/20">
              <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-destructive">Risk Disclaimer</p>
                <p className="text-muted-foreground mt-1">
                  This is not financial advice. Always do your own research and manage your risk appropriately.
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
