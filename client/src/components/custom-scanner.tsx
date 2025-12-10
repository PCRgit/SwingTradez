import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useMutation } from "@tanstack/react-query";
import { type ScanResult } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Sliders, Plus, X, Play, Save, FolderOpen, Trash2, FileText, 
  TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface Filter {
  id: string;
  indicator: string;
  condition: string;
  value: number;
}

interface SavedScanner {
  name: string;
  filters: Filter[];
  useAnd: boolean;
  createdAt: string;
}

const INDICATORS = [
  { value: "rsi", label: "RSI", min: 0, max: 100, default: 30, description: "Relative Strength Index" },
  { value: "rsi_high", label: "RSI Overbought", min: 50, max: 100, default: 70, description: "RSI high threshold" },
  { value: "macd", label: "MACD Histogram", min: -5, max: 5, default: 0, description: "MACD divergence" },
  { value: "adx", label: "ADX Trend", min: 0, max: 100, default: 25, description: "Trend strength" },
  { value: "volume", label: "Volume Ratio", min: 0, max: 10, default: 2, description: "Relative volume" },
  { value: "price_change", label: "Price Change %", min: -20, max: 20, default: 5, description: "Daily move" },
  { value: "atr", label: "ATR %", min: 0, max: 10, default: 2, description: "Volatility" },
  { value: "stochastic_k", label: "Stochastic %K", min: 0, max: 100, default: 20, description: "Momentum oscillator" },
  { value: "stochastic_d", label: "Stochastic %D", min: 0, max: 100, default: 20, description: "Signal line" },
  { value: "ema_cross", label: "EMA 9/20 Cross", min: -5, max: 5, default: 0, description: "EMA crossover %" },
  { value: "bollinger_pct", label: "Bollinger %B", min: -50, max: 150, default: 20, description: "Price position" },
  { value: "obv_change", label: "OBV Change %", min: -50, max: 50, default: 5, description: "Volume flow" },
];

const CONDITIONS = [
  { value: "gt", label: "Greater than", symbol: ">" },
  { value: "lt", label: "Less than", symbol: "<" },
  { value: "eq", label: "Equal to", symbol: "=" },
  { value: "gte", label: "Greater or equal", symbol: ">=" },
  { value: "lte", label: "Less or equal", symbol: "<=" },
];

const PRESET_SCANNERS: SavedScanner[] = [
  {
    name: "Oversold Bounce",
    filters: [
      { id: "p1", indicator: "rsi", condition: "lt", value: 30 },
      { id: "p2", indicator: "stochastic_k", condition: "lt", value: 20 },
      { id: "p3", indicator: "volume", condition: "gt", value: 1.5 },
    ],
    useAnd: true,
    createdAt: "preset",
  },
  {
    name: "Momentum Breakout",
    filters: [
      { id: "p1", indicator: "adx", condition: "gt", value: 30 },
      { id: "p2", indicator: "macd", condition: "gt", value: 0 },
      { id: "p3", indicator: "price_change", condition: "gt", value: 3 },
    ],
    useAnd: true,
    createdAt: "preset",
  },
  {
    name: "High Volume Gap",
    filters: [
      { id: "p1", indicator: "volume", condition: "gt", value: 3 },
      { id: "p2", indicator: "price_change", condition: "gt", value: 2 },
    ],
    useAnd: true,
    createdAt: "preset",
  },
  {
    name: "Overbought Short Setup",
    filters: [
      { id: "p1", indicator: "rsi_high", condition: "gt", value: 75 },
      { id: "p2", indicator: "stochastic_k", condition: "gt", value: 80 },
      { id: "p3", indicator: "bollinger_pct", condition: "gt", value: 100 },
    ],
    useAnd: true,
    createdAt: "preset",
  },
];

const STORAGE_KEY = "swingtrader_custom_scanners";

export function CustomScanner() {
  const [filters, setFilters] = useState<Filter[]>([
    { id: "1", indicator: "rsi", condition: "lt", value: 30 },
    { id: "2", indicator: "volume", condition: "gt", value: 2 },
  ]);
  const [useAnd, setUseAnd] = useState(true);
  const [savedScanners, setSavedScanners] = useState<SavedScanner[]>([]);
  const [scannerName, setScannerName] = useState("");
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [loadDialogOpen, setLoadDialogOpen] = useState(false);
  const [scanResults, setScanResults] = useState<ScanResult[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setSavedScanners(JSON.parse(stored));
      } catch {
        setSavedScanners([]);
      }
    }
  }, []);

  const saveScanners = (scanners: SavedScanner[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scanners));
    setSavedScanners(scanners);
  };

  const scanMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/scan/general", {
        filters,
        matchAll: useAnd,
      });
      return response.json();
    },
    onSuccess: (data) => {
      const results = data.results || data;
      setScanResults(Array.isArray(results) ? results : []);
      toast({
        title: "Scan Complete",
        description: `Found ${Array.isArray(results) ? results.length : 0} matching stocks`,
      });
    },
    onError: (error) => {
      toast({
        title: "Scan Failed",
        description: error.message || "Failed to run scan",
        variant: "destructive",
      });
    },
  });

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

  const handleSave = () => {
    if (!scannerName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter a name for your scanner",
        variant: "destructive",
      });
      return;
    }

    const newScanner: SavedScanner = {
      name: scannerName.trim(),
      filters: [...filters],
      useAnd,
      createdAt: new Date().toISOString(),
    };

    const existingIndex = savedScanners.findIndex((s) => s.name === newScanner.name);
    let updated: SavedScanner[];
    if (existingIndex >= 0) {
      updated = [...savedScanners];
      updated[existingIndex] = newScanner;
    } else {
      updated = [...savedScanners, newScanner];
    }
    
    saveScanners(updated);
    setSaveDialogOpen(false);
    setScannerName("");
    
    toast({
      title: "Scanner Saved",
      description: `"${newScanner.name}" has been saved`,
    });
  };

  const handleLoad = (scanner: SavedScanner) => {
    setFilters([...scanner.filters.map((f) => ({ ...f, id: Date.now().toString() + f.id }))]);
    setUseAnd(scanner.useAnd);
    setLoadDialogOpen(false);
    
    toast({
      title: "Scanner Loaded",
      description: `Loaded "${scanner.name}"`,
    });
  };

  const handleDelete = (name: string) => {
    const updated = savedScanners.filter((s) => s.name !== name);
    saveScanners(updated);
    
    toast({
      title: "Scanner Deleted",
      description: `"${name}" has been removed`,
    });
  };

  const allScanners = [...PRESET_SCANNERS, ...savedScanners];

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Sliders className="w-5 h-5" />
            Custom Scanner Builder
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Create and save custom scanners with technical indicator conditions
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Dialog open={loadDialogOpen} onOpenChange={setLoadDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" data-testid="button-load-scanner">
                <FolderOpen className="w-4 h-4 mr-2" />
                Load
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Load Scanner</DialogTitle>
                <DialogDescription>
                  Select a preset or saved scanner template
                </DialogDescription>
              </DialogHeader>
              <ScrollArea className="max-h-80">
                <div className="space-y-2">
                  {allScanners.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No saved scanners</p>
                    </div>
                  ) : (
                    allScanners.map((scanner) => (
                      <div
                        key={scanner.name + scanner.createdAt}
                        className="flex items-center justify-between p-3 rounded-md border hover-elevate"
                      >
                        <div className="flex-1 cursor-pointer" onClick={() => handleLoad(scanner)}>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{scanner.name}</span>
                            {scanner.createdAt === "preset" && (
                              <Badge variant="secondary" className="text-xs">Preset</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {scanner.filters.length} condition{scanner.filters.length !== 1 ? "s" : ""} ({scanner.useAnd ? "ALL" : "ANY"})
                          </p>
                        </div>
                        {scanner.createdAt !== "preset" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(scanner.name);
                            }}
                            data-testid={`button-delete-scanner-${scanner.name}`}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </DialogContent>
          </Dialog>

          <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" data-testid="button-save-scanner">
                <Save className="w-4 h-4 mr-2" />
                Save
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Save Scanner</DialogTitle>
                <DialogDescription>
                  Enter a name to save your custom scanner
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="scanner-name">Scanner Name</Label>
                  <Input
                    id="scanner-name"
                    placeholder="My Custom Scanner"
                    value={scannerName}
                    onChange={(e) => setScannerName(e.target.value)}
                    data-testid="input-scanner-name"
                  />
                </div>
                <div className="text-sm text-muted-foreground">
                  <p>This scanner has {filters.length} condition{filters.length !== 1 ? "s" : ""}</p>
                  <p>Match mode: {useAnd ? "ALL" : "ANY"} conditions</p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSaveDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSave} data-testid="button-confirm-save">
                  Save Scanner
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button 
            onClick={() => scanMutation.mutate()} 
            disabled={scanMutation.isPending || filters.length === 0}
            data-testid="button-run-custom-scan"
          >
            {scanMutation.isPending ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Scanning...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Run Scan
              </>
            )}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="builder" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="builder" data-testid="tab-scanner-builder">
            <Sliders className="w-4 h-4 mr-1.5" />
            Builder
          </TabsTrigger>
          <TabsTrigger value="results" data-testid="tab-scanner-results">
            <TrendingUp className="w-4 h-4 mr-1.5" />
            Results ({scanResults.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="builder">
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
                                        <div className="flex flex-col">
                                          <span>{ind.label}</span>
                                        </div>
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                {indicatorInfo && (
                                  <p className="text-xs text-muted-foreground">{indicatorInfo.description}</p>
                                )}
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
                                        <span className="flex items-center gap-2">
                                          <span className="font-mono text-muted-foreground">{cond.symbol}</span>
                                          {cond.label}
                                        </span>
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <Label className="text-xs text-muted-foreground">Value</Label>
                                  <span className="text-sm font-mono font-medium">{filter.value}</span>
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
                                <div className="flex justify-between text-xs text-muted-foreground">
                                  <span>{indicatorInfo?.min || 0}</span>
                                  <span>{indicatorInfo?.max || 100}</span>
                                </div>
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
                    {filters.length === 0 ? (
                      <p className="text-xs text-muted-foreground italic">No conditions</p>
                    ) : (
                      <div className="space-y-1">
                        {filters.map((filter) => {
                          const ind = INDICATORS.find((i) => i.value === filter.indicator);
                          const cond = CONDITIONS.find((c) => c.value === filter.condition);
                          return (
                            <p key={filter.id} className="text-xs font-mono">
                              {ind?.label} {cond?.symbol} {filter.value}
                            </p>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="results">
          {scanResults.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
                <p className="text-lg">No scan results yet</p>
                <p className="text-sm mt-1">Build your scanner and click "Run Scan"</p>
              </CardContent>
            </Card>
          ) : (
            <ScrollArea className="h-[500px]">
              <div className="space-y-2">
                {scanResults.map((result) => (
                  <Card key={result.id} data-testid={`result-card-${result.symbol}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-lg font-bold">{result.symbol}</span>
                              <Badge 
                                variant="secondary"
                                className={cn(
                                  result.direction === "LONG" 
                                    ? "bg-long/10 text-long" 
                                    : "bg-short/10 text-short"
                                )}
                              >
                                {result.direction === "LONG" ? (
                                  <TrendingUp className="w-3 h-3 mr-1" />
                                ) : (
                                  <TrendingDown className="w-3 h-3 mr-1" />
                                )}
                                {result.direction}
                              </Badge>
                              <Badge variant="outline">{result.strength}</Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">{result.pattern}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-6 text-sm">
                          <div className="text-center">
                            <p className="text-xs text-muted-foreground">Price</p>
                            <p className="font-mono font-medium">${result.currentPrice.toFixed(2)}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-muted-foreground">Entry</p>
                            <p className="font-mono">${result.entry.toFixed(2)}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-muted-foreground">Stop</p>
                            <p className="font-mono text-short">${result.stop.toFixed(2)}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-muted-foreground">Target</p>
                            <p className="font-mono text-long">${result.target.toFixed(2)}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-muted-foreground">R:R</p>
                            <p className={cn(
                              "font-mono font-bold",
                              result.riskReward >= 2 ? "text-long" : "text-muted-foreground"
                            )}>
                              {result.riskReward.toFixed(1)}:1
                            </p>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-3 border-t border-border pt-3">
                        {result.reasoning}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
