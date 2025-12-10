import { useState, useEffect, useRef, useCallback } from "react";
import { type Quote } from "@shared/schema";

interface UsePriceStreamOptions {
  symbols: string[];
  enabled?: boolean;
}

interface PriceStreamState {
  quotes: Map<string, Quote>;
  isConnected: boolean;
  error: string | null;
}

export function usePriceStream({ symbols, enabled = true }: UsePriceStreamOptions) {
  const [state, setState] = useState<PriceStreamState>({
    quotes: new Map(),
    isConnected: false,
    error: null,
  });
  
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttempts = useRef(0);
  const previousSymbolsRef = useRef<string[]>([]);
  
  const connect = useCallback(() => {
    if (!enabled || symbols.length === 0) return;
    
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/prices`;
    
    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      
      ws.onopen = () => {
        setState((prev) => ({ ...prev, isConnected: true, error: null }));
        reconnectAttempts.current = 0;
        
        if (symbols.length > 0) {
          ws.send(JSON.stringify({ action: "subscribe", symbols }));
          previousSymbolsRef.current = [...symbols];
        }
      };
      
      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          if (message.type === "initial" || message.type === "price") {
            setState((prev) => {
              const newQuotes = new Map(prev.quotes);
              (message.quotes as Quote[]).forEach((quote) => {
                newQuotes.set(quote.symbol, quote);
              });
              return { ...prev, quotes: newQuotes };
            });
          }
        } catch (err) {
          console.error("WebSocket message parse error:", err);
        }
      };
      
      ws.onclose = () => {
        setState((prev) => ({ ...prev, isConnected: false }));
        wsRef.current = null;
        
        if (enabled && symbols.length > 0) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
          reconnectAttempts.current++;
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        }
      };
      
      ws.onerror = () => {
        setState((prev) => ({ ...prev, error: "Connection error" }));
      };
    } catch (err) {
      setState((prev) => ({ ...prev, error: "Failed to connect" }));
    }
  }, [enabled, symbols]);
  
  useEffect(() => {
    if (!enabled) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }
    
    if (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED) {
      connect();
    } else if (wsRef.current.readyState === WebSocket.OPEN) {
      const prevSet = new Set(previousSymbolsRef.current);
      const currSet = new Set(symbols);
      
      const toSubscribe = symbols.filter((s) => !prevSet.has(s));
      const toUnsubscribe = previousSymbolsRef.current.filter((s) => !currSet.has(s));
      
      if (toUnsubscribe.length > 0) {
        wsRef.current.send(JSON.stringify({ action: "unsubscribe", symbols: toUnsubscribe }));
      }
      if (toSubscribe.length > 0) {
        wsRef.current.send(JSON.stringify({ action: "subscribe", symbols: toSubscribe }));
      }
      
      previousSymbolsRef.current = [...symbols];
    }
    
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [symbols, enabled, connect]);
  
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);
  
  const getQuote = useCallback((symbol: string): Quote | undefined => {
    return state.quotes.get(symbol);
  }, [state.quotes]);
  
  return {
    quotes: state.quotes,
    getQuote,
    isConnected: state.isConnected,
    error: state.error,
  };
}
