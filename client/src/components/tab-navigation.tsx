import { cn } from "@/lib/utils";
import { TAB_CONFIG, type TabType } from "@shared/schema";
import { 
  Home, Zap, TrendingUp, Rocket, RefreshCw, Settings, BarChart2, 
  Search, Calendar, Eye, Layers, Newspaper, LineChart, 
  LayoutGrid, Fish, Bell, History, Sliders, Star, Trophy, Moon, Target, MessageCircle 
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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
  Moon,
  Target,
  MessageCircle,
};

interface TabNavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export function TabNavigation({ activeTab, onTabChange }: TabNavigationProps) {
  const strategyColors: Record<string, string> = {
    intraday: "border-b-red-500 text-red-500",
    swing: "border-b-green-500 text-green-500",
    momentum: "border-b-blue-500 text-blue-500",
    reversal: "border-b-purple-500 text-purple-500",
  };

  const strategyBgColors: Record<string, string> = {
    intraday: "bg-red-500/10",
    swing: "bg-green-500/10",
    momentum: "bg-blue-500/10",
    reversal: "bg-purple-500/10",
  };

  return (
    <div className="border-b border-border bg-card/50 px-2 py-1">
      <div className="flex flex-wrap items-center gap-1">
        {TAB_CONFIG.map((tab) => {
          const Icon = iconMap[tab.icon as keyof typeof iconMap];
          const isActive = activeTab === tab.id;
          const isStrategy = tab.isStrategy;

          return (
            <Tooltip key={tab.id}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => onTabChange(tab.id as TabType)}
                  className={cn(
                    "flex items-center gap-1 px-2 py-1.5 text-xs font-medium transition-colors rounded-md",
                    "border-b-2",
                    isActive
                      ? cn(
                          isStrategy 
                            ? cn(strategyColors[tab.id], strategyBgColors[tab.id])
                            : "border-b-primary bg-primary/10 text-foreground"
                        )
                      : "border-b-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  )}
                  data-testid={`tab-${tab.id}`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  <span className="hidden lg:inline">{tab.label}</span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="lg:hidden">
                {tab.label}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
