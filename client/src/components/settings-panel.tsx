import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Save, Key, RefreshCw, Shield } from "lucide-react";

export function SettingsPanel() {
  const [polygonApiKey, setPolygonApiKey] = useState("");
  const [useYahooFallback, setUseYahooFallback] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const saved = localStorage.getItem("apiSettings");
    if (saved) {
      try {
        const settings = JSON.parse(saved);
        setPolygonApiKey(settings.polygonApiKey || "");
        setUseYahooFallback(settings.useYahooFallback ?? true);
      } catch (e) {
        console.error("Failed to load settings");
      }
    }
  }, []);

  const handleSave = () => {
    const settings = {
      polygonApiKey,
      useYahooFallback,
    };
    localStorage.setItem("apiSettings", JSON.stringify(settings));
    toast({
      title: "Settings Saved",
      description: "Your API configuration has been saved locally",
    });
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto">
      <div className="mb-6">
        <h2 className="text-xl font-semibold">Settings</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Configure your API keys and preferences
        </p>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Key className="w-4 h-4" />
              API Configuration
            </CardTitle>
            <CardDescription>
              Enter your Polygon.io API key for real-time market data
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="polygon-key">Polygon.io API Key</Label>
              <Input
                id="polygon-key"
                type="password"
                placeholder="Enter your Polygon.io API key"
                value={polygonApiKey}
                onChange={(e) => setPolygonApiKey(e.target.value)}
                data-testid="input-polygon-key"
              />
              <p className="text-xs text-muted-foreground">
                Get your API key at{" "}
                <a 
                  href="https://polygon.io/pricing" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  polygon.io/pricing
                </a>
                {" "}- Developer plan recommended ($99/month)
              </p>
            </div>

            <div className="flex items-center justify-between py-2">
              <div className="space-y-0.5">
                <Label htmlFor="yahoo-fallback">Yahoo Finance Fallback</Label>
                <p className="text-xs text-muted-foreground">
                  Use Yahoo Finance when Polygon.io is unavailable
                </p>
              </div>
              <Switch
                id="yahoo-fallback"
                checked={useYahooFallback}
                onCheckedChange={setUseYahooFallback}
                data-testid="switch-yahoo-fallback"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="w-4 h-4" />
              Rate Limiting
            </CardTitle>
            <CardDescription>
              Current rate limit configuration
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-3 bg-muted/30 rounded-md">
                <p className="text-muted-foreground">Requests per minute</p>
                <p className="text-lg font-mono font-semibold">100</p>
              </div>
              <div className="p-3 bg-muted/30 rounded-md">
                <p className="text-muted-foreground">Scans per hour</p>
                <p className="text-lg font-mono font-semibold">10</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <RefreshCw className="w-4 h-4" />
              Cache Settings
            </CardTitle>
            <CardDescription>
              Data caching configuration for optimal performance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div className="p-3 bg-muted/30 rounded-md text-center">
                <p className="text-muted-foreground">Quotes</p>
                <p className="text-lg font-mono font-semibold">5s</p>
              </div>
              <div className="p-3 bg-muted/30 rounded-md text-center">
                <p className="text-muted-foreground">Bars</p>
                <p className="text-lg font-mono font-semibold">1h</p>
              </div>
              <div className="p-3 bg-muted/30 rounded-md text-center">
                <p className="text-muted-foreground">Company Info</p>
                <p className="text-lg font-mono font-semibold">24h</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button onClick={handleSave} data-testid="button-save-settings">
            <Save className="w-4 h-4 mr-2" />
            Save Settings
          </Button>
        </div>
      </div>
    </div>
  );
}
