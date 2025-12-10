import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "http";
import { log } from "./index";
import { type Quote } from "@shared/schema";

interface ClientState {
  subscribedSymbols: Set<string>;
  isAlive: boolean;
}

const STOCK_PRICES: Record<string, number> = {
  AAPL: 195, MSFT: 420, GOOGL: 175, AMZN: 185, NVDA: 495,
  META: 510, TSLA: 240, AMD: 145, NFLX: 475, CRM: 285,
  JPM: 195, V: 275, MA: 465, UNH: 525, JNJ: 155,
  XOM: 105, CVX: 150, PG: 155, HD: 365, KO: 62,
  INTC: 45, QCOM: 175, AVGO: 180, ADBE: 550, PYPL: 65,
  SQ: 85, SHOP: 95, ZM: 70, SNAP: 12, UBER: 75,
  COIN: 280, PLTR: 25, SNOW: 195, DDOG: 130, NET: 95,
};

const liveQuotes = new Map<string, Quote>();

function generateLiveQuote(symbol: string): Quote {
  const basePrice = STOCK_PRICES[symbol] || 50 + Math.random() * 450;
  
  const existing = liveQuotes.get(symbol);
  const previousPrice = existing?.price || basePrice;
  
  const change = (Math.random() - 0.5) * basePrice * 0.002;
  const price = Math.max(previousPrice + change, 1);
  const dayChange = price - (STOCK_PRICES[symbol] || basePrice);
  
  const quote: Quote = {
    symbol,
    price,
    change: dayChange,
    changePercent: (dayChange / (STOCK_PRICES[symbol] || basePrice)) * 100,
    volume: Math.floor(Math.random() * 50000000) + 1000000,
    high: Math.max(price, existing?.high || price),
    low: Math.min(price, existing?.low || price),
    open: existing?.open || price - dayChange * 0.5,
    previousClose: STOCK_PRICES[symbol] || basePrice,
    timestamp: new Date().toISOString(),
  };
  
  liveQuotes.set(symbol, quote);
  return quote;
}

export function setupWebSocket(httpServer: Server): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer, path: "/ws/prices" });
  const clients = new Map<WebSocket, ClientState>();
  
  wss.on("connection", (ws: WebSocket) => {
    log("WebSocket client connected", "ws");
    
    clients.set(ws, {
      subscribedSymbols: new Set(),
      isAlive: true,
    });
    
    ws.on("pong", () => {
      const state = clients.get(ws);
      if (state) state.isAlive = true;
    });
    
    ws.on("message", (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        const state = clients.get(ws);
        
        if (!state) return;
        
        if (message.action === "subscribe" && Array.isArray(message.symbols)) {
          message.symbols.forEach((symbol: string) => {
            state.subscribedSymbols.add(symbol.toUpperCase());
          });
          log(`Client subscribed to: ${message.symbols.join(", ")}`, "ws");
          
          const initialQuotes = message.symbols.map((s: string) => generateLiveQuote(s.toUpperCase()));
          ws.send(JSON.stringify({ type: "initial", quotes: initialQuotes }));
        }
        
        if (message.action === "unsubscribe" && Array.isArray(message.symbols)) {
          message.symbols.forEach((symbol: string) => {
            state.subscribedSymbols.delete(symbol.toUpperCase());
          });
          log(`Client unsubscribed from: ${message.symbols.join(", ")}`, "ws");
        }
      } catch (err) {
        log(`WebSocket message parse error: ${err}`, "ws");
      }
    });
    
    ws.on("close", () => {
      clients.delete(ws);
      log("WebSocket client disconnected", "ws");
    });
    
    ws.on("error", (err) => {
      log(`WebSocket error: ${err.message}`, "ws");
      clients.delete(ws);
    });
  });
  
  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      const state = clients.get(ws as WebSocket);
      if (state && !state.isAlive) {
        clients.delete(ws as WebSocket);
        return ws.terminate();
      }
      if (state) {
        state.isAlive = false;
        ws.ping();
      }
    });
  }, 30000);
  
  const priceUpdateInterval = setInterval(() => {
    const allSymbols = new Set<string>();
    clients.forEach((state) => {
      state.subscribedSymbols.forEach((s) => allSymbols.add(s));
    });
    
    if (allSymbols.size === 0) return;
    
    const updates: Quote[] = [];
    allSymbols.forEach((symbol) => {
      updates.push(generateLiveQuote(symbol));
    });
    
    clients.forEach((state, ws) => {
      if (ws.readyState !== WebSocket.OPEN) return;
      
      const clientUpdates = updates.filter((q) => 
        state.subscribedSymbols.has(q.symbol)
      );
      
      if (clientUpdates.length > 0) {
        ws.send(JSON.stringify({ type: "price", quotes: clientUpdates }));
      }
    });
  }, 1500);
  
  wss.on("close", () => {
    clearInterval(heartbeatInterval);
    clearInterval(priceUpdateInterval);
  });
  
  log("WebSocket server started on /ws/prices", "ws");
  return wss;
}
