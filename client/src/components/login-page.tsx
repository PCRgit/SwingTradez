import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Shield, BarChart2, Zap, Trophy, LineChart } from "lucide-react";
import { SiGoogle, SiGithub, SiApple } from "react-icons/si";

export function LoginPage() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-lg">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-4">
              <TrendingUp className="w-10 h-10 text-primary" />
              <h1 className="text-3xl font-bold">SwingTrader Pro</h1>
            </div>
            <p className="text-muted-foreground text-lg">
              Professional Real-Time Swing Trading Analysis Platform
            </p>
          </div>

          <Card className="mb-6">
            <CardHeader className="text-center">
              <CardTitle className="text-xl">Sign In to Continue</CardTitle>
              <CardDescription>
                Access live market data, trade recommendations, and track your performance
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                onClick={handleLogin}
                size="lg"
                className="w-full gap-2"
                data-testid="button-login"
              >
                <SiGoogle className="w-5 h-5" />
                Continue with Google
              </Button>
              <Button 
                onClick={handleLogin}
                size="lg"
                variant="outline"
                className="w-full gap-2"
                data-testid="button-login-github"
              >
                <SiGithub className="w-5 h-5" />
                Continue with GitHub
              </Button>
              <Button 
                onClick={handleLogin}
                size="lg"
                variant="outline"
                className="w-full gap-2"
                data-testid="button-login-apple"
              >
                <SiApple className="w-5 h-5" />
                Continue with Apple
              </Button>
              <p className="text-xs text-muted-foreground text-center pt-2">
                By signing in, you agree to our Terms of Service and Privacy Policy
              </p>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-3 mb-6">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-5 h-5 text-yellow-500" />
                <span className="font-medium text-sm">4 Strategy Scanners</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Intraday, Swing, Momentum, Reversal
              </p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <BarChart2 className="w-5 h-5 text-blue-500" />
                <span className="font-medium text-sm">Live Market Data</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Real-time Yahoo Finance integration
              </p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <span className="font-medium text-sm">Track Record</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Paper trading with verified results
              </p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <LineChart className="w-5 h-5 text-green-500" />
                <span className="font-medium text-sm">Technical Analysis</span>
              </div>
              <p className="text-xs text-muted-foreground">
                RSI, MACD, EMA, Bollinger Bands
              </p>
            </Card>
          </div>

          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Shield className="w-4 h-4" />
            <span>Secure authentication powered by Replit</span>
          </div>
        </div>
      </div>
    </div>
  );
}
