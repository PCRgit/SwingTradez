import { cn } from "@/lib/utils";
import { TAB_CONFIG, type TabType } from "@shared/schema";
import { 
  Zap, TrendingUp, Rocket, RefreshCw, Settings, BarChart2, 
  Search, Calendar, Eye, Layers, Newspaper, LineChart, 
  LayoutGrid, Fish, Bell, History, Sliders, Star 
} from "lucide-react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

const iconMap = {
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
};

interface TabNavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export function TabNavigation({ activeTab, onTabChange }: TabNavigationProps) {
  return (
    <div className="border-b border-border bg-card/50">
      <ScrollArea className="w-full">
        <div className="flex items-center px-4 md:px-6 lg:px-8 gap-1">
          {TAB_CONFIG.map((tab, index) => {
            const Icon = iconMap[tab.icon as keyof typeof iconMap];
            const isActive = activeTab === tab.id;
            const isStrategy = tab.isStrategy;
            
            const strategyColors: Record<string, string> = {
              intraday: "border-b-strategy-intraday",
              swing: "border-b-strategy-swing",
              momentum: "border-b-strategy-momentum",
              reversal: "border-b-strategy-reversal",
            };

            return (
              <div key={tab.id} className="flex items-center">
                {isStrategy && index === 4 && (
                  <div className="w-px h-6 bg-border mx-2" />
                )}
                {!isStrategy && index === 4 && (
                  <div className="w-px h-6 bg-border mx-2" />
                )}
                <button
                  onClick={() => onTabChange(tab.id as TabType)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-3 text-sm font-medium transition-colors whitespace-nowrap",
                    "border-b-[3px] -mb-px",
                    isActive
                      ? cn(
                          "text-foreground",
                          isStrategy ? strategyColors[tab.id] : "border-b-primary"
                        )
                      : "text-muted-foreground border-b-transparent hover:text-foreground"
                  )}
                  data-testid={`tab-${tab.id}`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden md:inline">{tab.label}</span>
                </button>
              </div>
            );
          })}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
}
