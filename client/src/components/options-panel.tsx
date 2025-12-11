import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type OptionsChain, type UnusualActivity, type OptionContract } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Search, TrendingUp, TrendingDown, AlertCircle, Calculator, 
  BarChart3, Plus, Minus, X, DollarSign 
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  ComposedChart,
} from "recharts";

interface StrategyLeg {
  id: string;
  type: "call" | "put";
  action: "buy" | "sell";
  strike: number;
  quantity: number;
  premium: number;
}

type StrategyPreset = "custom" | "long-call" | "long-put" | "covered-call" | "protective-put" | 
  "bull-call-spread" | "bear-put-spread" | "straddle" | "strangle" | "iron-condor" | "butterfly";

const STRATEGY_PRESETS: { id: StrategyPreset; name: string; description: string }[] = [
  { id: "custom", name: "Custom Strategy", description: "Build your own combination" },
  { id: "long-call", name: "Long Call", description: "Bullish, limited risk, unlimited reward" },
  { id: "long-put", name: "Long Put", description: "Bearish, limited risk, limited reward" },
  { id: "bull-call-spread", name: "Bull Call Spread", description: "Moderately bullish, limited risk/reward" },
  { id: "bear-put-spread", name: "Bear Put Spread", description: "Moderately bearish, limited risk/reward" },
  { id: "straddle", name: "Long Straddle", description: "Volatility play, profit from large moves" },
  { id: "strangle", name: "Long Strangle", description: "Cheaper straddle, needs bigger move" },
  { id: "iron-condor", name: "Iron Condor", description: "Sell volatility, profit from range-bound" },
  { id: "butterfly", name: "Butterfly Spread", description: "Max profit at middle strike at expiry" },
];

export function OptionsPanel() {
  const [symbol, setSymbol] = useState("AAPL");
  const [searchInput, setSearchInput] = useState("AAPL");
  const [selectedPreset, setSelectedPreset] = useState<StrategyPreset>("custom");
  const [legs, setLegs] = useState<StrategyLeg[]>([]);

  const { data: chain, isLoading: chainLoading } = useQuery<OptionsChain>({
    queryKey: ["/api/options/chain", symbol],
  });

  const { data: unusual, isLoading: unusualLoading } = useQuery<UnusualActivity[]>({
    queryKey: ["/api/options/unusual", symbol],
  });

  interface MarketScanResult {
    id: string;
    symbol: string;
    currentPrice: number;
    changePercent: number;
    volume: number;
    optionType: "call" | "put";
    strike: number;
    expiration: string;
    premium: number;
    impliedVolatility: number;
    score: number;
    riskReward: number;
    strategy: string;
    reasoning: string;
  }

  const { data: marketScan, isLoading: marketScanLoading, refetch: refetchMarketScan } = useQuery<{ results: MarketScanResult[] }>({
    queryKey: ["/api/options/market-scan"],
    staleTime: 0,
  });

  const handleSearch = () => {
    const newSymbol = searchInput.toUpperCase().trim();
    setSymbol(newSymbol);
    setLegs([]);
    setSelectedPreset("custom");
  };

  const addLeg = (type: "call" | "put", action: "buy" | "sell", strike: number, premium: number) => {
    const newLeg: StrategyLeg = {
      id: `leg-${Date.now()}`,
      type,
      action,
      strike,
      quantity: 1,
      premium,
    };
    setLegs([...legs, newLeg]);
    setSelectedPreset("custom");
  };

  const removeLeg = (id: string) => {
    setLegs(legs.filter(l => l.id !== id));
  };

  const updateLegQuantity = (id: string, quantity: number) => {
    setLegs(legs.map(l => l.id === id ? { ...l, quantity } : l));
  };

  const applyPreset = (preset: StrategyPreset) => {
    if (!chain) return;
    
    const atmIndex = Math.floor(chain.calls.length / 2);
    const atm = chain.calls[atmIndex];
    const atmPut = chain.puts[atmIndex];
    const otmCall = chain.calls[Math.min(atmIndex + 2, chain.calls.length - 1)];
    const otmPut = chain.puts[Math.max(atmIndex - 2, 0)];
    const otmCall2 = chain.calls[Math.min(atmIndex + 4, chain.calls.length - 1)];
    const otmPut2 = chain.puts[Math.max(atmIndex - 4, 0)];
    
    setSelectedPreset(preset);
    
    const newLegs: StrategyLeg[] = [];
    const createLeg = (type: "call" | "put", action: "buy" | "sell", contract: OptionContract): StrategyLeg => ({
      id: `leg-${Date.now()}-${Math.random()}`,
      type,
      action,
      strike: contract.strike,
      quantity: 1,
      premium: (contract.bid + contract.ask) / 2,
    });
    
    switch (preset) {
      case "long-call":
        newLegs.push(createLeg("call", "buy", atm));
        break;
      case "long-put":
        newLegs.push(createLeg("put", "buy", atmPut));
        break;
      case "bull-call-spread":
        newLegs.push(createLeg("call", "buy", atm));
        newLegs.push(createLeg("call", "sell", otmCall));
        break;
      case "bear-put-spread":
        newLegs.push(createLeg("put", "buy", atmPut));
        newLegs.push(createLeg("put", "sell", otmPut));
        break;
      case "straddle":
        newLegs.push(createLeg("call", "buy", atm));
        newLegs.push(createLeg("put", "buy", atmPut));
        break;
      case "strangle":
        newLegs.push(createLeg("call", "buy", otmCall));
        newLegs.push(createLeg("put", "buy", otmPut));
        break;
      case "iron-condor":
        newLegs.push(createLeg("put", "buy", otmPut2));
        newLegs.push(createLeg("put", "sell", otmPut));
        newLegs.push(createLeg("call", "sell", otmCall));
        newLegs.push(createLeg("call", "buy", otmCall2));
        break;
      case "butterfly":
        const lowerCall = chain.calls[Math.max(atmIndex - 2, 0)];
        newLegs.push(createLeg("call", "buy", lowerCall));
        newLegs.push({ ...createLeg("call", "sell", atm), quantity: 2 });
        newLegs.push(createLeg("call", "buy", otmCall));
        break;
      default:
        break;
    }
    
    setLegs(newLegs);
  };

  const aggregateGreeks = useMemo(() => {
    if (!chain || legs.length === 0) return null;
    
    let totalDelta = 0;
    let totalGamma = 0;
    let totalTheta = 0;
    let totalVega = 0;
    let netPremium = 0;
    
    legs.forEach(leg => {
      const contracts = leg.type === "call" ? chain.calls : chain.puts;
      const contract = contracts.find(c => c.strike === leg.strike);
      if (!contract) return;
      
      const multiplier = leg.action === "buy" ? 1 : -1;
      const qty = leg.quantity * 100;
      
      totalDelta += contract.delta * multiplier * leg.quantity;
      totalGamma += contract.gamma * multiplier * leg.quantity;
      totalTheta += contract.theta * multiplier * leg.quantity;
      totalVega += contract.vega * multiplier * leg.quantity;
      netPremium += leg.premium * multiplier * qty;
    });
    
    return { delta: totalDelta, gamma: totalGamma, theta: totalTheta, vega: totalVega, netPremium };
  }, [chain, legs]);

  const plChartData = useMemo(() => {
    if (!chain || legs.length === 0) return [];
    
    const underlyingPrice = chain.underlyingPrice;
    const priceRange = Array.from({ length: 41 }, (_, i) => 
      underlyingPrice * (0.8 + i * 0.01)
    );
    
    return priceRange.map(price => {
      let totalPL = 0;
      
      legs.forEach(leg => {
        const multiplier = leg.action === "buy" ? 1 : -1;
        const qty = leg.quantity * 100;
        const premiumPaid = leg.premium * qty * multiplier;
        
        let intrinsicValue = 0;
        if (leg.type === "call") {
          intrinsicValue = Math.max(0, price - leg.strike);
        } else {
          intrinsicValue = Math.max(0, leg.strike - price);
        }
        
        const legPL = (intrinsicValue * qty * multiplier) - premiumPaid;
        totalPL += legPL;
      });
      
      return {
        price: price.toFixed(2),
        pl: Math.round(totalPL),
      };
    });
  }, [chain, legs]);

  const maxProfit = useMemo(() => {
    if (plChartData.length === 0) return 0;
    return Math.max(...plChartData.map(d => d.pl));
  }, [plChartData]);

  const maxLoss = useMemo(() => {
    if (plChartData.length === 0) return 0;
    return Math.min(...plChartData.map(d => d.pl));
  }, [plChartData]);

  const breakevens = useMemo(() => {
    if (plChartData.length < 2) return [];
    
    const points: number[] = [];
    for (let i = 1; i < plChartData.length; i++) {
      const prev = plChartData[i - 1];
      const curr = plChartData[i];
      if ((prev.pl < 0 && curr.pl >= 0) || (prev.pl >= 0 && curr.pl < 0)) {
        points.push(parseFloat(curr.price));
      }
    }
    return points;
  }, [plChartData]);

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            Options Strategy Analyzer
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Build strategies, visualize P&L, and analyze Greeks
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            placeholder="Symbol..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-28"
            data-testid="input-options-symbol"
          />
          <Button onClick={handleSearch} data-testid="button-search-options">
            <Search className="w-4 h-4 mr-1.5" />
            Search
          </Button>
        </div>
      </div>

      <Tabs defaultValue="strategy" className="space-y-4">
        <TabsList>
          <TabsTrigger value="strategy" data-testid="tab-options-strategy">
            <BarChart3 className="w-4 h-4 mr-1.5" />
            Strategy Builder
          </TabsTrigger>
          <TabsTrigger value="chain" data-testid="tab-options-chain">
            Options Chain
          </TabsTrigger>
          <TabsTrigger value="unusual" data-testid="tab-options-unusual">
            Unusual Activity
          </TabsTrigger>
          <TabsTrigger value="market-scan" data-testid="tab-options-market-scan">
            <Search className="w-4 h-4 mr-1.5" />
            Market Scan
          </TabsTrigger>
        </TabsList>

        <TabsContent value="strategy">
          {chainLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : chain ? (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="xl:col-span-1 space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Strategy Presets</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Select
                      value={selectedPreset}
                      onValueChange={(v) => applyPreset(v as StrategyPreset)}
                    >
                      <SelectTrigger data-testid="select-strategy-preset">
                        <SelectValue placeholder="Select a strategy" />
                      </SelectTrigger>
                      <SelectContent>
                        {STRATEGY_PRESETS.map((preset) => (
                          <SelectItem key={preset.id} value={preset.id}>
                            <div>
                              <p className="font-medium">{preset.name}</p>
                              <p className="text-xs text-muted-foreground">{preset.description}</p>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Strategy Legs ({legs.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {legs.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        Select a preset or click options from the chain to build your strategy
                      </p>
                    ) : (
                      <ScrollArea className="max-h-60">
                        <div className="space-y-2">
                          {legs.map((leg) => (
                            <div
                              key={leg.id}
                              className="flex items-center justify-between p-2 border rounded-md text-sm"
                            >
                              <div className="flex items-center gap-2">
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    leg.action === "buy" ? "bg-long/10 text-long" : "bg-short/10 text-short"
                                  )}
                                >
                                  {leg.action === "buy" ? <Plus className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                                </Badge>
                                <span className="font-mono">{leg.quantity}x</span>
                                <span className={cn(
                                  "font-mono font-medium",
                                  leg.type === "call" ? "text-long" : "text-short"
                                )}>
                                  ${leg.strike} {leg.type.toUpperCase()}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-muted-foreground">
                                  ${leg.premium.toFixed(2)}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => removeLeg(leg.id)}
                                  data-testid={`remove-leg-${leg.id}`}
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </CardContent>
                </Card>

                {aggregateGreeks && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Aggregate Greeks</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-2 bg-muted/30 rounded">
                          <p className="text-xs text-muted-foreground">Delta</p>
                          <p className={cn(
                            "font-mono font-semibold",
                            aggregateGreeks.delta > 0 ? "text-long" : "text-short"
                          )}>
                            {aggregateGreeks.delta > 0 ? "+" : ""}{aggregateGreeks.delta.toFixed(2)}
                          </p>
                        </div>
                        <div className="p-2 bg-muted/30 rounded">
                          <p className="text-xs text-muted-foreground">Gamma</p>
                          <p className="font-mono font-semibold">
                            {aggregateGreeks.gamma.toFixed(4)}
                          </p>
                        </div>
                        <div className="p-2 bg-muted/30 rounded">
                          <p className="text-xs text-muted-foreground">Theta</p>
                          <p className={cn(
                            "font-mono font-semibold",
                            aggregateGreeks.theta > 0 ? "text-long" : "text-short"
                          )}>
                            ${aggregateGreeks.theta.toFixed(2)}/day
                          </p>
                        </div>
                        <div className="p-2 bg-muted/30 rounded">
                          <p className="text-xs text-muted-foreground">Vega</p>
                          <p className="font-mono font-semibold">
                            ${aggregateGreeks.vega.toFixed(2)}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 p-2 border rounded">
                        <p className="text-xs text-muted-foreground">Net Premium</p>
                        <p className={cn(
                          "text-lg font-mono font-bold",
                          aggregateGreeks.netPremium > 0 ? "text-short" : "text-long"
                        )}>
                          {aggregateGreeks.netPremium > 0 ? "-" : "+"}$
                          {Math.abs(aggregateGreeks.netPremium).toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {aggregateGreeks.netPremium > 0 ? "Debit" : "Credit"} strategy
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              <div className="xl:col-span-2 space-y-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        P&L at Expiration
                      </span>
                      <span className="font-mono">{chain.underlying} @ ${chain.underlyingPrice.toFixed(2)}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {legs.length === 0 ? (
                      <div className="flex items-center justify-center h-64 text-muted-foreground">
                        <p>Add strategy legs to see P&L visualization</p>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center justify-center gap-6 mb-4 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">Max Profit:</span>
                            <span className="font-mono font-bold text-long">
                              {maxProfit === Infinity ? "Unlimited" : `$${maxProfit.toLocaleString()}`}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">Max Loss:</span>
                            <span className="font-mono font-bold text-short">
                              ${Math.abs(maxLoss).toLocaleString()}
                            </span>
                          </div>
                          {breakevens.length > 0 && (
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">Breakeven:</span>
                              <span className="font-mono font-bold">
                                ${breakevens.map(b => b.toFixed(2)).join(", $")}
                              </span>
                            </div>
                          )}
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                          <ComposedChart data={plChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                            <XAxis
                              dataKey="price"
                              tick={{ fontSize: 10 }}
                              tickFormatter={(v) => `$${v}`}
                              className="text-muted-foreground"
                            />
                            <YAxis
                              tick={{ fontSize: 10 }}
                              tickFormatter={(v) => `$${v}`}
                              className="text-muted-foreground"
                            />
                            <Tooltip
                              formatter={(value: number) => [`$${value.toLocaleString()}`, "P&L"]}
                              labelFormatter={(label) => `Price: $${label}`}
                              contentStyle={{
                                backgroundColor: "hsl(var(--card))",
                                border: "1px solid hsl(var(--border))",
                                borderRadius: "var(--radius)",
                              }}
                            />
                            <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
                            <ReferenceLine
                              x={chain.underlyingPrice.toFixed(2)}
                              stroke="hsl(var(--primary))"
                              strokeDasharray="5 5"
                              label={{ value: "Current", position: "top", fontSize: 10 }}
                            />
                            <defs>
                              <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="hsl(var(--long))" stopOpacity={0.4} />
                                <stop offset="100%" stopColor="hsl(var(--long))" stopOpacity={0} />
                              </linearGradient>
                              <linearGradient id="lossGradient" x1="0" y1="1" x2="0" y2="0">
                                <stop offset="0%" stopColor="hsl(var(--short))" stopOpacity={0.4} />
                                <stop offset="100%" stopColor="hsl(var(--short))" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <Area
                              type="monotone"
                              dataKey="pl"
                              stroke="none"
                              fill="url(#profitGradient)"
                              fillOpacity={1}
                              baseLine={0}
                            />
                            <Line
                              type="monotone"
                              dataKey="pl"
                              stroke="hsl(var(--primary))"
                              strokeWidth={2}
                              dot={false}
                            />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Quick Add Options</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium mb-2 flex items-center gap-1">
                          <TrendingUp className="w-4 h-4 text-long" /> Calls
                        </p>
                        <ScrollArea className="h-40">
                          <div className="space-y-1">
                            {chain.calls.slice(0, 10).map((option) => (
                              <div
                                key={option.symbol}
                                className="flex items-center justify-between text-sm p-1.5 hover:bg-muted/30 rounded"
                              >
                                <span className="font-mono">${option.strike.toFixed(2)}</span>
                                <div className="flex items-center gap-1">
                                  <span className="font-mono text-muted-foreground text-xs">
                                    ${((option.bid + option.ask) / 2).toFixed(2)}
                                  </span>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => addLeg("call", "buy", option.strike, (option.bid + option.ask) / 2)}
                                    data-testid={`buy-call-${option.strike}`}
                                  >
                                    <Plus className="w-3 h-3 text-long" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => addLeg("call", "sell", option.strike, (option.bid + option.ask) / 2)}
                                    data-testid={`sell-call-${option.strike}`}
                                  >
                                    <Minus className="w-3 h-3 text-short" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-2 flex items-center gap-1">
                          <TrendingDown className="w-4 h-4 text-short" /> Puts
                        </p>
                        <ScrollArea className="h-40">
                          <div className="space-y-1">
                            {chain.puts.slice(0, 10).map((option) => (
                              <div
                                key={option.symbol}
                                className="flex items-center justify-between text-sm p-1.5 hover:bg-muted/30 rounded"
                              >
                                <span className="font-mono">${option.strike.toFixed(2)}</span>
                                <div className="flex items-center gap-1">
                                  <span className="font-mono text-muted-foreground text-xs">
                                    ${((option.bid + option.ask) / 2).toFixed(2)}
                                  </span>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => addLeg("put", "buy", option.strike, (option.bid + option.ask) / 2)}
                                    data-testid={`buy-put-${option.strike}`}
                                  >
                                    <Plus className="w-3 h-3 text-long" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => addLeg("put", "sell", option.strike, (option.bid + option.ask) / 2)}
                                    data-testid={`sell-put-${option.strike}`}
                                  >
                                    <Minus className="w-3 h-3 text-short" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <p>Enter a symbol to start building strategies</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="chain">
          {chainLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : chain ? (
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between gap-2">
                    <span className="font-mono text-lg">{chain.underlying}</span>
                    <span className="text-2xl font-mono font-bold">
                      ${chain.underlyingPrice.toFixed(2)}
                    </span>
                  </CardTitle>
                </CardHeader>
              </Card>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-long" />
                      Calls
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px]">
                      <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-card">
                          <tr className="text-xs text-muted-foreground uppercase">
                            <th className="text-left p-2">Strike</th>
                            <th className="text-right p-2">Bid</th>
                            <th className="text-right p-2">Ask</th>
                            <th className="text-right p-2">IV</th>
                            <th className="text-right p-2">Delta</th>
                          </tr>
                        </thead>
                        <tbody>
                          {chain.calls.slice(0, 20).map((option) => (
                            <tr
                              key={option.symbol}
                              className="border-t border-border/50 hover:bg-muted/30"
                            >
                              <td className="p-2 font-mono font-medium">
                                ${option.strike.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-mono text-long">
                                ${option.bid.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-mono">
                                ${option.ask.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-mono text-muted-foreground">
                                {(option.impliedVolatility * 100).toFixed(1)}%
                              </td>
                              <td className="p-2 text-right font-mono">
                                {option.delta.toFixed(3)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </ScrollArea>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <TrendingDown className="w-4 h-4 text-short" />
                      Puts
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px]">
                      <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-card">
                          <tr className="text-xs text-muted-foreground uppercase">
                            <th className="text-left p-2">Strike</th>
                            <th className="text-right p-2">Bid</th>
                            <th className="text-right p-2">Ask</th>
                            <th className="text-right p-2">IV</th>
                            <th className="text-right p-2">Delta</th>
                          </tr>
                        </thead>
                        <tbody>
                          {chain.puts.slice(0, 20).map((option) => (
                            <tr
                              key={option.symbol}
                              className="border-t border-border/50 hover:bg-muted/30"
                            >
                              <td className="p-2 font-mono font-medium">
                                ${option.strike.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-mono text-short">
                                ${option.bid.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-mono">
                                ${option.ask.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-mono text-muted-foreground">
                                {(option.impliedVolatility * 100).toFixed(1)}%
                              </td>
                              <td className="p-2 text-right font-mono">
                                {option.delta.toFixed(3)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <p>Enter a symbol to view options chain</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="unusual">
          {unusualLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : unusual && unusual.length > 0 ? (
            <ScrollArea className="h-[500px]">
              <div className="space-y-3">
                {unusual.map((activity, idx) => (
                  <Card key={idx}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <Badge
                            variant="outline"
                            className={cn(
                              "font-mono",
                              activity.type === "call"
                                ? "border-long text-long"
                                : "border-short text-short"
                            )}
                          >
                            {activity.type.toUpperCase()}
                          </Badge>
                          <div>
                            <p className="font-mono font-semibold">
                              {activity.underlying} ${activity.strike} {activity.expiration}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Vol: {activity.volume.toLocaleString()} | OI:{" "}
                              {activity.openInterest.toLocaleString()} | V/OI:{" "}
                              {activity.volumeOIRatio.toFixed(2)}x
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge
                            variant="secondary"
                            className={cn(
                              activity.sentiment === "bullish" && "bg-long/10 text-long",
                              activity.sentiment === "bearish" && "bg-short/10 text-short",
                              activity.sentiment === "neutral" && "bg-muted"
                            )}
                          >
                            {activity.sentiment}
                          </Badge>
                          <p className="text-sm font-mono mt-1">
                            ${activity.premium.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <AlertCircle className="w-8 h-8 mb-2" />
              <p>No unusual activity detected for {symbol}</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="market-scan">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">
              Live scan across top stocks for best options opportunities
            </p>
            <Button
              variant="outline"
              onClick={() => refetchMarketScan()}
              disabled={marketScanLoading}
              data-testid="button-refresh-market-scan"
            >
              {marketScanLoading ? (
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2" />
              ) : (
                <Search className="w-4 h-4 mr-2" />
              )}
              Refresh Scan
            </Button>
          </div>
          {marketScanLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : marketScan?.results && marketScan.results.length > 0 ? (
            <ScrollArea className="h-[500px]">
              <div className="space-y-3">
                {marketScan.results.map((result) => (
                  <Card key={result.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between flex-wrap gap-4">
                        <div className="flex items-center gap-4">
                          <div>
                            <p className="font-mono font-bold text-lg">{result.symbol}</p>
                            <p className="text-sm text-muted-foreground">
                              ${result.currentPrice.toFixed(2)}
                              <span className={cn(
                                "ml-2",
                                result.changePercent > 0 ? "text-long" : "text-short"
                              )}>
                                {result.changePercent > 0 ? "+" : ""}{result.changePercent.toFixed(1)}%
                              </span>
                            </p>
                          </div>
                          <Badge
                            variant="outline"
                            className={cn(
                              "font-mono",
                              result.optionType === "call" ? "border-long text-long" : "border-short text-short"
                            )}
                          >
                            {result.optionType.toUpperCase()} ${result.strike}
                          </Badge>
                          <Badge variant="secondary">{result.strategy}</Badge>
                        </div>
                        <div className="flex items-center gap-4 text-right">
                          <div>
                            <p className="text-xs text-muted-foreground">IV</p>
                            <p className="font-mono font-semibold">{result.impliedVolatility.toFixed(0)}%</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Premium</p>
                            <p className="font-mono font-semibold">${result.premium.toFixed(2)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Score</p>
                            <p className={cn(
                              "font-mono font-bold",
                              result.score >= 70 ? "text-long" : result.score >= 50 ? "text-foreground" : "text-short"
                            )}>
                              {result.score.toFixed(0)}
                            </p>
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mt-3 border-t border-border/50 pt-3">
                        {result.reasoning}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <Search className="w-8 h-8 mb-2" />
              <p>No market scan results available</p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => refetchMarketScan()}
                data-testid="button-run-market-scan"
              >
                Run Market Scan
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
