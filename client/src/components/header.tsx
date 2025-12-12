import { Moon, Sun, Settings, Wifi, WifiOff, LogOut, User, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";
import { useQuery } from "@tanstack/react-query";
import { type User as UserType } from "@shared/schema";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface HeaderProps {
  isConnected: boolean;
  onSettingsClick: () => void;
}

export function Header({ isConnected, onSettingsClick }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();

  const { data: user } = useQuery<UserType | null>({
    queryKey: ["/api/auth/user"],
    staleTime: Infinity,
  });

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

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

        {user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" data-testid="button-user-menu">
                <Avatar className="w-7 h-7">
                  <AvatarImage src={user.profileImageUrl || undefined} alt={user.firstName || "User"} />
                  <AvatarFallback>
                    {user.firstName?.[0] || user.email?.[0]?.toUpperCase() || <User className="w-4 h-4" />}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <div className="px-2 py-1.5">
                <p className="text-sm font-medium">
                  {user.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : "User"}
                </p>
                {user.email && (
                  <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                )}
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} data-testid="button-logout">
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.href = "/api/login"}
            data-testid="button-signin"
          >
            <LogIn className="w-4 h-4 mr-1.5" />
            <span className="hidden sm:inline">Sign In</span>
          </Button>
        )}
      </div>
    </header>
  );
}
