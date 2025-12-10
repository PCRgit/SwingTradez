import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Sliders, Plus, X, Play, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Filter {
  id: string;
  indicator: string;
  condition: string;
  value: number;
}

const INDICATORS = [
  { value: "rsi", label: "RSI", min: 0, max: 100, default: 30 },
  { value: "macd", label: "MACD Histogram", min: -5, max: 5, default: 0 },
  { value: "adx", label: "ADX", min: 0, max: 100, default: 25 },
  { value: "volume", label: "Volume Ratio", min: 0, max: 10, default: 2 },
  { value: "price_change", label: "Price Change %", min: -20, max: 20, default: 5 },
  { value: "atr", label: "ATR %", min: 0, max: 10, default: 2 },
];

const CONDITIONS = [
  { value: "gt", label: "Greater than" },
  { value: "lt", label: "Less than" },
  { value: "eq", label: "Equal to" },
  { value: "gte", label: "Greater or equal" },
  { value: "lte", label: "Less or equal" },
];

export function CustomScanner() {
  const [filters, setFilters] = useState<Filter[]>([
    { id: "1", indicator: "rsi", condition: "lt", value: 30 },
    { id: "2", indicator: "volume", condition: "gt", value: 2 },
  ]);
  const [useAnd, setUseAnd] = useState(true);
  const { toast } = useToast();

  const addFilter = () => {
    const newFilter: Filter = {
      id: Date.now().toString(),
      indicator: "rsi",
      condition: "gt",
      value: 50,
    };
    setFilters([...filters, newFilter]);
  };

  const removeFilter = (id: string) => {
    setFilters(filters.filter((f) => f.id !== id));
  };

  const updateFilter = (id: string, updates: Partial<Filter>) => {
    setFilters(filters.map((f) => (f.id === id ? { ...f, ...updates } : f)));
  };

  const handleScan = () => {
    toast({
      title: "Custom Scan Started",
      description: `Scanning with ${filters.length} filter${filters.length !== 1 ? "s" : ""}`,
    });
  };

  const handleSave = () => {
    localStorage.setItem("customScanFilters", JSON.stringify(filters));
    toast({
      title: "Scanner Saved",
      description: "Your custom scanner has been saved",
    });
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Sliders className="w-5 h-5" />
            Custom Scanner
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Build your own scanner with custom technical indicators
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleSave} data-testid="button-save-scanner">
            <Save className="w-4 h-4 mr-2" />
            Save
          </Button>
          <Button onClick={handleScan} data-testid="button-run-custom-scan">
            <Play className="w-4 h-4 mr-2" />
            Run Scan
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">Match</span>
              <Badge variant={useAnd ? "default" : "secondary"}>
                {useAnd ? "ALL" : "ANY"} conditions
              </Badge>
              <Switch
                checked={useAnd}
                onCheckedChange={setUseAnd}
                data-testid="switch-match-condition"
              />
            </div>
            <Button variant="outline" size="sm" onClick={addFilter} data-testid="button-add-filter">
              <Plus className="w-4 h-4 mr-1" />
              Add Filter
            </Button>
          </div>

          {filters.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                <Sliders className="w-8 h-8 mb-2 opacity-50" />
                <p>No filters added</p>
                <p className="text-sm">Click "Add Filter" to get started</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filters.map((filter, index) => {
                const indicatorInfo = INDICATORS.find((i) => i.value === filter.indicator);
                
                return (
                  <Card key={filter.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Indicator</Label>
                            <Select
                              value={filter.indicator}
                              onValueChange={(v) => {
                                const info = INDICATORS.find((i) => i.value === v);
                                updateFilter(filter.id, { 
                                  indicator: v, 
                                  value: info?.default || 0 
                                });
                              }}
                            >
                              <SelectTrigger data-testid={`select-indicator-${filter.id}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {INDICATORS.map((ind) => (
                                  <SelectItem key={ind.value} value={ind.value}>
                                    {ind.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Condition</Label>
                            <Select
                              value={filter.condition}
                              onValueChange={(v) => updateFilter(filter.id, { condition: v })}
                            >
                              <SelectTrigger data-testid={`select-condition-${filter.id}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {CONDITIONS.map((cond) => (
                                  <SelectItem key={cond.value} value={cond.value}>
                                    {cond.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <Label className="text-xs text-muted-foreground">Value</Label>
                              <span className="text-xs font-mono">{filter.value}</span>
                            </div>
                            <Slider
                              value={[filter.value]}
                              onValueChange={([v]) => updateFilter(filter.id, { value: v })}
                              min={indicatorInfo?.min || 0}
                              max={indicatorInfo?.max || 100}
                              step={1}
                              className="py-2"
                              data-testid={`slider-value-${filter.id}`}
                            />
                          </div>
                        </div>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeFilter(filter.id)}
                          className="shrink-0"
                          data-testid={`button-remove-filter-${filter.id}`}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>

                      {index < filters.length - 1 && (
                        <div className="flex items-center justify-center mt-4">
                          <Badge variant="outline" className="text-xs">
                            {useAnd ? "AND" : "OR"}
                          </Badge>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Filters</span>
                <span className="font-mono font-semibold">{filters.length}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Match Type</span>
                <Badge variant="outline">{useAnd ? "ALL" : "ANY"}</Badge>
              </div>
              <div className="border-t border-border pt-4">
                <p className="text-xs text-muted-foreground mb-2">Active Conditions:</p>
                {filters.map((filter) => {
                  const ind = INDICATORS.find((i) => i.value === filter.indicator);
                  const cond = CONDITIONS.find((c) => c.value === filter.condition);
                  return (
                    <p key={filter.id} className="text-xs mb-1">
                      {ind?.label} {cond?.label.toLowerCase()} {filter.value}
                    </p>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
