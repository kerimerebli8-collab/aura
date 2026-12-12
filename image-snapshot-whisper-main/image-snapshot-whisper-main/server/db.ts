import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  chatMessages,
  chatSessions,
  InsertUser,
  users,
  workspaces,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the Drizzle instance so static checks remain useful without a live DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId, lastSignedIn: user.lastSignedIn ?? new Date() };
  const updateSet: Record<string, unknown> = { lastSignedIn: values.lastSignedIn };
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  values.role = user.role ?? (user.openId === ENV.ownerOpenId ? "admin" : "user");
  updateSet.role = values.role;
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function ensurePersonalWorkspace(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const existing = await db.select().from(workspaces).where(eq(workspaces.userId, userId)).limit(1);
  if (existing[0]) return existing[0];
  await db.insert(workspaces).values({ userId, name: "Personal", color: "#8B7CFF" });
  const created = await db.select().from(workspaces).where(eq(workspaces.userId, userId)).limit(1);
  return created[0];
}

export async function listWorkspacesForUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(workspaces).where(eq(workspaces.userId, userId)).orderBy(desc(workspaces.updatedAt));
}

export async function listChatsForUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(chatSessions)
    .where(and(eq(chatSessions.userId, userId), eq(chatSessions.isArchived, false)))
    .orderBy(desc(chatSessions.isPinned), desc(chatSessions.lastMessageAt));
}

export async function createChatForUser(input: {
  userId: number;
  title: string;
  workspaceId?: number | null;
  model: string;
  systemRole: string;
}) {
  const db = await getDb();
  if (!db) return undefined;
  await db.insert(chatSessions).values({ ...input, workspaceId: input.workspaceId ?? null });
  const created = await db
    .select()
    .from(chatSessions)
    .where(and(eq(chatSessions.userId, input.userId), eq(chatSessions.title, input.title)))
    .orderBy(desc(chatSessions.createdAt))
    .limit(1);
  return created[0];
}

export async function renameChatForUser(userId: number, chatId: number, title: string) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(chatSessions)
    .set({ title, updatedAt: new Date() })
    .where(and(eq(chatSessions.id, chatId), eq(chatSessions.userId, userId)));
}

export async function setChatPreferenceForUser(
  userId: number,
  chatId: number,
  preference: "isPinned" | "isFavorite" | "isArchived",
  value: boolean,
) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(chatSessions)
    .set({ [preference]: value, updatedAt: new Date() })
    .where(and(eq(chatSessions.id, chatId), eq(chatSessions.userId, userId)));
}

export async function getMessagesForChat(userId: number, chatId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(chatMessages)
    .where(and(eq(chatMessages.userId, userId), eq(chatMessages.sessionId, chatId)))
    .orderBy(chatMessages.createdAt);
}

export async function appendChatMessage(input: {
  userId: number;
  sessionId: number;
  role: "system" | "user" | "assistant";
  content: string;
  attachments?: string;
  metadata?: string;
}) {
  const db = await getDb();
  if (!db) return;
  await db.insert(chatMessages).values(input);
  await db
    .update(chatSessions)
    .set({ lastMessageAt: new Date(), updatedAt: new Date() })
    .where(and(eq(chatSessions.id, input.sessionId), eq(chatSessions.userId, input.userId)));
}
