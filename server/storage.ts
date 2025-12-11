import {
  users,
  paperTrades,
  type User,
  type UpsertUser,
  type PaperTrade,
  type InsertPaperTrade,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  getPaperTrades(): Promise<PaperTrade[]>;
  getPaperTradesByStatus(status: string): Promise<PaperTrade[]>;
  createPaperTrade(trade: InsertPaperTrade): Promise<PaperTrade>;
  updatePaperTrade(id: string, updates: Partial<InsertPaperTrade>): Promise<PaperTrade | undefined>;
  getPerformanceStats(): Promise<{
    totalTrades: number;
    winners: number;
    losers: number;
    winRate: number;
    avgWin: number;
    avgLoss: number;
    profitFactor: number;
    totalPnl: number;
    avgRR: number;
    sharpeRatio: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getPaperTrades(): Promise<PaperTrade[]> {
    return await db.select().from(paperTrades).orderBy(desc(paperTrades.createdAt));
  }

  async getPaperTradesByStatus(status: string): Promise<PaperTrade[]> {
    return await db
      .select()
      .from(paperTrades)
      .where(eq(paperTrades.status, status))
      .orderBy(desc(paperTrades.createdAt));
  }

  async createPaperTrade(trade: InsertPaperTrade): Promise<PaperTrade> {
    const [newTrade] = await db.insert(paperTrades).values(trade).returning();
    return newTrade;
  }

  async updatePaperTrade(id: string, updates: Partial<InsertPaperTrade>): Promise<PaperTrade | undefined> {
    const [updated] = await db
      .update(paperTrades)
      .set(updates)
      .where(eq(paperTrades.id, id))
      .returning();
    return updated;
  }

  async getPerformanceStats(): Promise<{
    totalTrades: number;
    winners: number;
    losers: number;
    winRate: number;
    avgWin: number;
    avgLoss: number;
    profitFactor: number;
    totalPnl: number;
    avgRR: number;
    sharpeRatio: number;
  }> {
    const closedTrades = await db
      .select()
      .from(paperTrades)
      .where(eq(paperTrades.status, "closed"));

    const winners = closedTrades.filter(t => t.outcome === "win");
    const losers = closedTrades.filter(t => t.outcome === "loss");

    const totalWins = winners.reduce((sum, t) => sum + (t.pnl || 0), 0);
    const totalLosses = Math.abs(losers.reduce((sum, t) => sum + (t.pnl || 0), 0));

    const avgWin = winners.length > 0 ? totalWins / winners.length : 0;
    const avgLoss = losers.length > 0 ? totalLosses / losers.length : 0;

    const avgRR = closedTrades.length > 0
      ? closedTrades.reduce((sum, t) => sum + (t.actualRR || 0), 0) / closedTrades.length
      : 0;

    const returns = closedTrades.map(t => t.pnlPercent || 0);
    const avgReturn = returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
    const variance = returns.length > 0
      ? returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length
      : 0;
    const stdDev = Math.sqrt(variance);
    const sharpeRatio = stdDev > 0 ? (avgReturn / stdDev) * Math.sqrt(252) : 0;

    return {
      totalTrades: closedTrades.length,
      winners: winners.length,
      losers: losers.length,
      winRate: closedTrades.length > 0 ? (winners.length / closedTrades.length) * 100 : 0,
      avgWin,
      avgLoss,
      profitFactor: totalLosses > 0 ? totalWins / totalLosses : totalWins > 0 ? Infinity : 0,
      totalPnl: totalWins - totalLosses,
      avgRR,
      sharpeRatio: Number.isFinite(sharpeRatio) ? parseFloat(sharpeRatio.toFixed(2)) : 0,
    };
  }
}

export const storage = new DatabaseStorage();
