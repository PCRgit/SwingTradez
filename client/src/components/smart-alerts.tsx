import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bell, Plus, Trash2, TrendingUp, TrendingDown, Activity, Volume2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Alert {
  id: string;
  symbol: string;
  condition: "above" | "below" | "crosses";
  indicator: "price" | "rsi" | "volume" | "macd";
  value: number;
  active: boolean;
  triggered?: boolean;
}

export function SmartAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([
    { id: "1", symbol: "AAPL", condition: "above", indicator: "price", value: 200, active: true },
    { id: "2", symbol: "NVDA", condition: "below", indicator: "rsi", value: 30, active: true },
    { id: "3", symbol: "TSLA", condition: "above", indicator: "volume", value: 50000000, active: false },
  ]);

  const [newAlert, setNewAlert] = useState({
    symbol: "",
    condition: "above" as const,
    indicator: "price" as const,
    value: "",
  });

  const { toast } = useToast();

  const handleAddAlert = () => {
    if (!newAlert.symbol || !newAlert.value) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    const alert: Alert = {
      id: Date.now().toString(),
      symbol: newAlert.symbol.toUpperCase(),
      condition: newAlert.condition,
      indicator: newAlert.indicator,
      value: parseFloat(newAlert.value),
      active: true,
    };

    setAlerts([...alerts, alert]);
    setNewAlert({ symbol: "", condition: "above", indicator: "price", value: "" });

    toast({
      title: "Alert Created",
      description: `Alert for ${alert.symbol} has been created`,
    });
  };

  const handleDeleteAlert = (id: string) => {
    setAlerts(alerts.filter((a) => a.id !== id));
  };

  const handleToggleAlert = (id: string) => {
    setAlerts(alerts.map((a) => (a.id === id ? { ...a, active: !a.active } : a)));
  };

  const getIndicatorIcon = (indicator: string) => {
    switch (indicator) {
      case "price":
        return <TrendingUp className="w-4 h-4" />;
      case "rsi":
        return <Activity className="w-4 h-4" />;
      case "volume":
        return <Volume2 className="w-4 h-4" />;
      case "macd":
        return <TrendingDown className="w-4 h-4" />;
      default:
        return <Bell className="w-4 h-4" />;
    }
  };

  const formatValue = (indicator: string, value: number) => {
    switch (indicator) {
      case "price":
        return `$${value.toFixed(2)}`;
      case "volume":
        return value >= 1000000 ? `${(value / 1000000).toFixed(1)}M` : `${(value / 1000).toFixed(0)}K`;
      default:
        return value.toFixed(1);
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Bell className="w-5 h-5" />
          Smart Alerts
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Set custom conditions and get notified when they trigger
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Create Alert
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="alert-symbol">Symbol</Label>
              <Input
                id="alert-symbol"
                placeholder="AAPL"
                value={newAlert.symbol}
                onChange={(e) => setNewAlert({ ...newAlert, symbol: e.target.value.toUpperCase() })}
                data-testid="input-alert-symbol"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="alert-indicator">Indicator</Label>
              <Select
                value={newAlert.indicator}
                onValueChange={(v: "price" | "rsi" | "volume" | "macd") => setNewAlert({ ...newAlert, indicator: v })}
              >
                <SelectTrigger id="alert-indicator" data-testid="select-alert-indicator">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="price">Price</SelectItem>
                  <SelectItem value="rsi">RSI</SelectItem>
                  <SelectItem value="volume">Volume</SelectItem>
                  <SelectItem value="macd">MACD</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="alert-condition">Condition</Label>
              <Select
                value={newAlert.condition}
                onValueChange={(v: "above" | "below" | "crosses") => setNewAlert({ ...newAlert, condition: v })}
              >
                <SelectTrigger id="alert-condition" data-testid="select-alert-condition">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="above">Above</SelectItem>
                  <SelectItem value="below">Below</SelectItem>
                  <SelectItem value="crosses">Crosses</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="alert-value">Value</Label>
              <Input
                id="alert-value"
                type="number"
                placeholder="100"
                value={newAlert.value}
                onChange={(e) => setNewAlert({ ...newAlert, value: e.target.value })}
                data-testid="input-alert-value"
              />
            </div>

            <Button onClick={handleAddAlert} className="w-full" data-testid="button-create-alert">
              <Plus className="w-4 h-4 mr-2" />
              Create Alert
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span>Active Alerts</span>
              <Badge variant="secondary">{alerts.filter((a) => a.active).length} active</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px]">
              {alerts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                  <Bell className="w-8 h-8 mb-2 opacity-50" />
                  <p>No alerts configured</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-md border",
                        alert.active ? "bg-card border-border" : "bg-muted/30 border-border/50"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "p-2 rounded-md",
                          alert.active ? "bg-primary/10" : "bg-muted"
                        )}>
                          {getIndicatorIcon(alert.indicator)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold">{alert.symbol}</span>
                            <Badge variant="outline" className="text-xs">
                              {alert.indicator}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {alert.condition} {formatValue(alert.indicator, alert.value)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={alert.active}
                          onCheckedChange={() => handleToggleAlert(alert.id)}
                          data-testid={`switch-alert-${alert.id}`}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteAlert(alert.id)}
                          data-testid={`button-delete-alert-${alert.id}`}
                        >
                          <Trash2 className="w-4 h-4 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
