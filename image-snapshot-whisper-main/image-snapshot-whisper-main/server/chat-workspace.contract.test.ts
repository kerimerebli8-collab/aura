import { describe, expect, it } from "vitest";
import { chatMessages, chatSessions, workspaces } from "../drizzle/schema";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthenticatedContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 42,
    openId: "orbit-test-user",
    email: "orbit@example.com",
    name: "Orbit Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as TrpcContext["res"],
  };
}

describe("chat workspace contracts", () => {
  it("defines isolated ownership columns for workspaces, chats, and messages", () => {
    expect(workspaces.userId.name).toBe("userId");
    expect(chatSessions.userId.name).toBe("userId");
    expect(chatMessages.userId.name).toBe("userId");
    expect(chatMessages.sessionId.name).toBe("sessionId");
  });

  it("exposes the authenticated user through the shared router", async () => {
    const caller = appRouter.createCaller(createAuthenticatedContext());
    await expect(caller.auth.me()).resolves.toMatchObject({ id: 42, openId: "orbit-test-user" });
  });

  it("rejects unrecognized client model identifiers before a provider call", async () => {
    const caller = appRouter.createCaller(createAuthenticatedContext());
    await expect(caller.conversations.create({
      title: "Invalid provider test",
      model: "not-a-provider" as never,
      systemRole: "Default",
    })).rejects.toThrow();
  });
});
