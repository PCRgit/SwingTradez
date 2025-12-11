import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type WatchlistItem, type Quote, type StrategyType } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  Star, Plus, Trash2, Edit, Bell, BellOff, TrendingUp, TrendingDown, 
  Target, StopCircle, RefreshCw, AlertTriangle, CheckCircle
} from "lucide-react";

const WATCHLIST_KEY = "swingtrader_watchlist";

export function WatchlistPanel() {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [newSymbol, setNewSymbol] = useState("");
  const [editItem, setEditItem] = useState<WatchlistItem | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const { toast } = useToast();

  const symbols = watchlist.map(w => w.symbol).join(",");
  
  const { data: quotes, refetch: refetchQuotes } = useQuery<Record<string, Quote>>({
    queryKey: ["/api/quotes", { symbols }],
    queryFn: async () => {
      if (!symbols) return {};
      const response = await fetch(`/api/quotes?symbols=${encodeURIComponent(symbols)}`);
      if (!response.ok) throw new Error("Failed to fetch quotes");
      return response.json();
    },
    enabled: symbols.length > 0,
    refetchInterval: 15000,
    staleTime: 0,
  });

  useEffect(() => {
    const saved = localStorage.getItem(WATCHLIST_KEY);
    if (saved) {
      try {
        setWatchlist(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load watchlist");
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
  }, [watchlist]);

  useEffect(() => {
    if (!quotes) return;
    
    watchlist.forEach(item => {
      if (!item.alertEnabled) return;
      
      const quote = quotes[item.symbol];
      if (!quote) return;
      
      if (item.targetPrice && quote.price >= item.targetPrice) {
        toast({
          title: `Target Hit: ${item.symbol}`,
          description: `Price $${quote.price.toFixed(2)} reached target $${item.targetPrice.toFixed(2)}`,
        });
      }
      
      if (item.stopPrice && quote.price <= item.stopPrice) {
        toast({
          title: `Stop Hit: ${item.symbol}`,
          description: `Price $${quote.price.toFixed(2)} hit stop at $${item.stopPrice.toFixed(2)}`,
          variant: "destructive",
        });
      }
    });
  }, [quotes, watchlist, toast]);

  const addSymbol = () => {
    const symbol = newSymbol.toUpperCase().trim();
    if (!symbol) return;
    
    if (watchlist.some(w => w.symbol === symbol)) {
      toast({ title: "Already in watchlist", description: `${symbol} is already being tracked` });
      return;
    }
    
    const newItem: WatchlistItem = {
      id: `${symbol}-${Date.now()}`,
      symbol,
      addedAt: new Date().toISOString(),
      alertEnabled: false,
    };
    
    setWatchlist([...watchlist, newItem]);
    setNewSymbol("");
    toast({ title: "Added to watchlist", description: `${symbol} is now being tracked` });
  };

  const removeSymbol = (id: string) => {
    const item = watchlist.find(w => w.id === id);
    setWatchlist(watchlist.filter(w => w.id !== id));
    if (item) {
      toast({ title: "Removed", description: `${item.symbol} removed from watchlist` });
    }
  };

  const toggleAlert = (id: string) => {
    setWatchlist(watchlist.map(w => 
      w.id === id ? { ...w, alertEnabled: !w.alertEnabled } : w
    ));
  };

  const updateItem = (updated: WatchlistItem) => {
    setWatchlist(watchlist.map(w => w.id === updated.id ? updated : w));
    setEditDialogOpen(false);
    setEditItem(null);
    toast({ title: "Updated", description: `${updated.symbol} settings saved` });
  };

  const getChangePercent = (symbol: string) => {
    const quote = quotes?.[symbol];
    if (!quote) return null;
    return ((quote.price - quote.previousClose) / quote.previousClose) * 100;
  };

  const getAlertStatus = (item: WatchlistItem): "target" | "stop" | "normal" => {
    const quote = quotes?.[item.symbol];
    if (!quote) return "normal";
    
    if (item.targetPrice && quote.price >= item.targetPrice) return "target";
    if (item.stopPrice && quote.price <= item.stopPrice) return "stop";
    return "normal";
  };

  const strategyColors: Record<StrategyType, string> = {
    intraday: "bg-strategy-intraday/20 text-strategy-intraday border-strategy-intraday",
    swing: "bg-strategy-swing/20 text-strategy-swing border-strategy-swing",
    momentum: "bg-strategy-momentum/20 text-strategy-momentum border-strategy-momentum",
    reversal: "bg-strategy-reversal/20 text-strategy-reversal border-strategy-reversal",
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Star className="w-5 h-5" />
            Watchlist
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Track stocks with price alerts and trade setups
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            placeholder="Add symbol..."
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && addSymbol()}
            className="w-28"
            data-testid="input-watchlist-symbol"
          />
          <Button onClick={addSymbol} data-testid="button-add-watchlist">
            <Plus className="w-4 h-4 mr-1.5" />
            Add
          </Button>
          <Button variant="outline" size="icon" onClick={() => refetchQuotes()}>
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {watchlist.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
          <Star className="w-12 h-12 mb-4 opacity-50" />
          <p className="text-lg">Your watchlist is empty</p>
          <p className="text-sm mt-1">Add stocks to track with price alerts</p>
        </div>
      ) : (
        <ScrollArea className="h-[calc(100vh-220px)]">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {watchlist.map((item) => {
              const quote = quotes?.[item.symbol];
              const changePercent = getChangePercent(item.symbol);
              const alertStatus = getAlertStatus(item);
              
              return (
                <Card 
                  key={item.id} 
                  className={cn(
                    "transition-all",
                    alertStatus === "target" && "ring-2 ring-long",
                    alertStatus === "stop" && "ring-2 ring-short"
                  )}
                  data-testid={`watchlist-card-${item.symbol}`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-lg font-mono">{item.symbol}</CardTitle>
                        {item.strategy && (
                          <Badge variant="outline" className={cn("text-xs", strategyColors[item.strategy])}>
                            {item.strategy}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => toggleAlert(item.id)}
                          data-testid={`toggle-alert-${item.symbol}`}
                        >
                          {item.alertEnabled ? (
                            <Bell className="w-4 h-4 text-primary" />
                          ) : (
                            <BellOff className="w-4 h-4 text-muted-foreground" />
                          )}
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => { setEditItem(item); setEditDialogOpen(true); }}
                          data-testid={`edit-watchlist-${item.symbol}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => removeSymbol(item.id)}
                          data-testid={`remove-watchlist-${item.symbol}`}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4 mb-3">
                      <div>
                        <p className="text-xs text-muted-foreground">Price</p>
                        <p className="text-xl font-mono font-semibold">
                          {quote ? `$${quote.price.toFixed(2)}` : "--"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Change</p>
                        <p className={cn(
                          "text-xl font-mono font-semibold",
                          changePercent && changePercent > 0 ? "text-long" : 
                          changePercent && changePercent < 0 ? "text-short" : ""
                        )}>
                          {changePercent !== null ? (
                            <span className="flex items-center gap-1">
                              {changePercent > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                              {changePercent > 0 ? "+" : ""}{changePercent.toFixed(2)}%
                            </span>
                          ) : "--"}
                        </p>
                      </div>
                    </div>
                    
                    {(item.entryPrice || item.targetPrice || item.stopPrice) && (
                      <div className="grid grid-cols-3 gap-2 text-sm border-t pt-3">
                        {item.entryPrice && (
                          <div>
                            <p className="text-xs text-muted-foreground">Entry</p>
                            <p className="font-mono">${item.entryPrice.toFixed(2)}</p>
                          </div>
                        )}
                        {item.targetPrice && (
                          <div>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Target className="w-3 h-3" /> Target
                            </p>
                            <p className={cn(
                              "font-mono",
                              alertStatus === "target" && "text-long font-bold"
                            )}>
                              ${item.targetPrice.toFixed(2)}
                            </p>
                          </div>
                        )}
                        {item.stopPrice && (
                          <div>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <StopCircle className="w-3 h-3" /> Stop
                            </p>
                            <p className={cn(
                              "font-mono",
                              alertStatus === "stop" && "text-short font-bold"
                            )}>
                              ${item.stopPrice.toFixed(2)}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {alertStatus !== "normal" && (
                      <div className={cn(
                        "mt-3 p-2 rounded text-sm flex items-center gap-2",
                        alertStatus === "target" ? "bg-long/10 text-long" : "bg-short/10 text-short"
                      )}>
                        {alertStatus === "target" ? (
                          <><CheckCircle className="w-4 h-4" /> Target price reached!</>
                        ) : (
                          <><AlertTriangle className="w-4 h-4" /> Stop price hit!</>
                        )}
                      </div>
                    )}
                    
                    {item.notes && (
                      <p className="text-xs text-muted-foreground mt-3 line-clamp-2 italic">
                        {item.notes}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      )}

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit {editItem?.symbol}</DialogTitle>
          </DialogHeader>
          {editItem && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Entry Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={editItem.entryPrice || ""}
                    onChange={(e) => setEditItem({ 
                      ...editItem, 
                      entryPrice: e.target.value ? parseFloat(e.target.value) : undefined 
                    })}
                    data-testid="input-edit-entry"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1"><Target className="w-3 h-3" /> Target</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={editItem.targetPrice || ""}
                    onChange={(e) => setEditItem({ 
                      ...editItem, 
                      targetPrice: e.target.value ? parseFloat(e.target.value) : undefined 
                    })}
                    data-testid="input-edit-target"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1"><StopCircle className="w-3 h-3" /> Stop</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={editItem.stopPrice || ""}
                    onChange={(e) => setEditItem({ 
                      ...editItem, 
                      stopPrice: e.target.value ? parseFloat(e.target.value) : undefined 
                    })}
                    data-testid="input-edit-stop"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Strategy</Label>
                <Select
                  value={editItem.strategy || ""}
                  onValueChange={(v) => setEditItem({ 
                    ...editItem, 
                    strategy: v as StrategyType || undefined 
                  })}
                >
                  <SelectTrigger data-testid="select-edit-strategy">
                    <SelectValue placeholder="Select strategy" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="intraday">Intraday</SelectItem>
                    <SelectItem value="swing">Swing</SelectItem>
                    <SelectItem value="momentum">Momentum</SelectItem>
                    <SelectItem value="reversal">Reversal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  placeholder="Trade notes..."
                  value={editItem.notes || ""}
                  onChange={(e) => setEditItem({ ...editItem, notes: e.target.value })}
                  data-testid="input-edit-notes"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Label>Enable Alerts</Label>
                <Switch
                  checked={editItem.alertEnabled}
                  onCheckedChange={(checked) => setEditItem({ ...editItem, alertEnabled: checked })}
                  data-testid="switch-edit-alerts"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setEditDialogOpen(false); setEditItem(null); }}>
              Cancel
            </Button>
            <Button onClick={() => editItem && updateItem(editItem)} data-testid="button-save-watchlist-edit">
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
