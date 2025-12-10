import { Moon, Sun, Settings, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";

interface HeaderProps {
  isConnected: boolean;
  onSettingsClick: () => void;
}

export function Header({ isConnected, onSettingsClick }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="h-16 border-b border-border bg-card flex items-center justify-between px-4 md:px-6 lg:px-8 sticky top-0 z-50">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm font-mono">ST</span>
          </div>
          <div className="hidden sm:block">
            <h1 className="text-lg font-semibold tracking-tight">SwingTrader Pro</h1>
            <p className="text-xs text-muted-foreground -mt-0.5">Real-time Analysis</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div 
          className="flex items-center gap-1.5 px-2 py-1 rounded text-xs"
          data-testid="status-connection"
        >
          {isConnected ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-status-online" />
              <span className="hidden sm:inline text-muted-foreground">Connected</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-status-offline" />
              <span className="hidden sm:inline text-muted-foreground">Disconnected</span>
            </>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          data-testid="button-theme-toggle"
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={onSettingsClick}
          data-testid="button-settings"
        >
          <Settings className="w-4 h-4" />
        </Button>
      </div>
    </header>
  );
}
