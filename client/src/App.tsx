import { useState, useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { type TabType, type User } from "@shared/schema";

import { Header } from "@/components/header";
import { MarketStatusBar } from "@/components/market-status-bar";
import { AppSidebar } from "@/components/app-sidebar";
import { Dashboard } from "@/components/dashboard";
import { StrategyScanner } from "@/components/strategy-scanner";
import { SettingsPanel } from "@/components/settings-panel";
import { ResultsPanel } from "@/components/results-panel";
import { ResearchPanel } from "@/components/research-panel";
import { EODAnalysis } from "@/components/eod-analysis";
import { PriceMonitor } from "@/components/price-monitor";
import { OptionsPanel } from "@/components/options-panel";
import { NewsPanel } from "@/components/news-panel";
import { TradingViewChart } from "@/components/tradingview-chart";
import { MultiTimeframePanel } from "@/components/multi-timeframe";
import { WhaleDetector } from "@/components/whale-detector";
import { SmartAlerts } from "@/components/smart-alerts";
import { BacktestPanel } from "@/components/backtest-panel";
import { CustomScanner } from "@/components/custom-scanner";
import { WatchlistPanel } from "@/components/watchlist-panel";
import { TrackRecord } from "@/components/track-record";
import { LoginPage } from "@/components/login-page";

function useAuth() {
  const { data: user, isLoading, error } = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    retry: false,
    staleTime: Infinity,
  });
  return { user: user ?? null, isLoading, isAuthenticated: !!user };
}

function TradingPlatform() {
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [isConnected, setIsConnected] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const checkConnection = () => {
      setIsConnected(navigator.onLine);
    };
    
    window.addEventListener("online", checkConnection);
    window.addEventListener("offline", checkConnection);
    checkConnection();
    
    return () => {
      window.removeEventListener("online", checkConnection);
      window.removeEventListener("offline", checkConnection);
    };
  }, []);

  const handleSettingsClick = () => {
    setActiveTab("settings");
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <Dashboard />;
      case "intraday":
        return <StrategyScanner strategy="intraday" />;
      case "swing":
        return <StrategyScanner strategy="swing" />;
      case "momentum":
        return <StrategyScanner strategy="momentum" />;
      case "reversal":
        return <StrategyScanner strategy="reversal" />;
      case "settings":
        return <SettingsPanel />;
      case "watchlist":
        return <WatchlistPanel />;
      case "results":
        return <ResultsPanel />;
      case "research":
        return <ResearchPanel />;
      case "eod":
        return <EODAnalysis />;
      case "monitor":
        return <PriceMonitor />;
      case "options":
        return <OptionsPanel />;
      case "news":
        return <NewsPanel />;
      case "tradingview":
        return <TradingViewChart />;
      case "mtf":
        return <MultiTimeframePanel />;
      case "whale":
        return <WhaleDetector />;
      case "alerts":
        return <SmartAlerts />;
      case "backtest":
        return <BacktestPanel />;
      case "custom":
        return <CustomScanner />;
      case "trackrecord":
        return <TrackRecord />;
      default:
        return <Dashboard />;
    }
  };

  const sidebarStyle = {
    "--sidebar-width": "14rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-2">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex-1">
              <Header isConnected={isConnected} onSettingsClick={handleSettingsClick} />
            </div>
          </div>
          <MarketStatusBar />
          <main className="flex-1 overflow-auto">
            {renderTabContent()}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AppContent() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return <TradingPlatform />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <AppContent />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
