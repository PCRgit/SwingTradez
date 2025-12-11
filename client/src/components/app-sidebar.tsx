import { type TabType } from "@shared/schema";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { 
  Home, Zap, TrendingUp, Rocket, RefreshCw, Settings, BarChart2, 
  Search, Calendar, Eye, Layers, Newspaper, LineChart, 
  LayoutGrid, Fish, Bell, History, Sliders, Star, Trophy 
} from "lucide-react";
import { cn } from "@/lib/utils";

const iconMap = {
  Home,
  Zap,
  TrendingUp,
  Rocket,
  RefreshCw,
  Settings,
  BarChart2,
  Search,
  Calendar,
  Eye,
  Layers,
  Newspaper,
  LineChart,
  LayoutGrid,
  Fish,
  Bell,
  History,
  Sliders,
  Star,
  Trophy,
};

interface NavItem {
  id: TabType;
  label: string;
  icon: keyof typeof iconMap;
  color?: string;
}

const homeSection: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: "Home" },
];

const strategiesSection: NavItem[] = [
  { id: "intraday", label: "Intraday", icon: "Zap", color: "text-red-500" },
  { id: "swing", label: "Swing", icon: "TrendingUp", color: "text-green-500" },
  { id: "momentum", label: "Momentum", icon: "Rocket", color: "text-blue-500" },
  { id: "reversal", label: "Reversal", icon: "RefreshCw", color: "text-purple-500" },
];

const marketIntelSection: NavItem[] = [
  { id: "results", label: "Results", icon: "BarChart2" },
  { id: "eod", label: "EOD Analysis", icon: "Calendar" },
  { id: "monitor", label: "Price Monitor", icon: "Eye" },
  { id: "news", label: "News", icon: "Newspaper" },
  { id: "tradingview", label: "Charts", icon: "LineChart" },
  { id: "mtf", label: "Multi-TF", icon: "LayoutGrid" },
  { id: "whale", label: "Whale Detector", icon: "Fish" },
];

const toolsSection: NavItem[] = [
  { id: "custom", label: "Custom Scanner", icon: "Sliders" },
  { id: "backtest", label: "Backtest", icon: "History" },
  { id: "alerts", label: "Smart Alerts", icon: "Bell" },
  { id: "options", label: "Options", icon: "Layers" },
  { id: "research", label: "Research", icon: "Search" },
];

const trackingSection: NavItem[] = [
  { id: "trackrecord", label: "Track Record", icon: "Trophy" },
  { id: "watchlist", label: "Watchlist", icon: "Star" },
  { id: "settings", label: "Settings", icon: "Settings" },
];

interface AppSidebarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

function NavGroup({ 
  label, 
  items, 
  activeTab, 
  onTabChange 
}: { 
  label: string; 
  items: NavItem[]; 
  activeTab: TabType; 
  onTabChange: (tab: TabType) => void;
}) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const Icon = iconMap[item.icon];
            const isActive = activeTab === item.id;
            return (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  onClick={() => onTabChange(item.id)}
                  isActive={isActive}
                  data-testid={`nav-${item.id}`}
                  className={cn(
                    isActive && item.color && "border-l-2",
                    isActive && item.id === "intraday" && "border-l-red-500",
                    isActive && item.id === "swing" && "border-l-green-500",
                    isActive && item.id === "momentum" && "border-l-blue-500",
                    isActive && item.id === "reversal" && "border-l-purple-500"
                  )}
                >
                  <Icon className={cn("w-4 h-4", item.color)} />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export function AppSidebar({ activeTab, onTabChange }: AppSidebarProps) {
  return (
    <Sidebar>
      <SidebarHeader className="border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-primary" />
          <span className="font-bold text-lg">SwingTrader</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavGroup label="Home" items={homeSection} activeTab={activeTab} onTabChange={onTabChange} />
        <NavGroup label="Strategy Scanners" items={strategiesSection} activeTab={activeTab} onTabChange={onTabChange} />
        <NavGroup label="Market Intel" items={marketIntelSection} activeTab={activeTab} onTabChange={onTabChange} />
        <NavGroup label="Tools" items={toolsSection} activeTab={activeTab} onTabChange={onTabChange} />
        <NavGroup label="Performance" items={trackingSection} activeTab={activeTab} onTabChange={onTabChange} />
      </SidebarContent>
      <SidebarFooter className="border-t border-border p-2">
        <div className="text-xs text-muted-foreground text-center">
          Live Market Data
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
