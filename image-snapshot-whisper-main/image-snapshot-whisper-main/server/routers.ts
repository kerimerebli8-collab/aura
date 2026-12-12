import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { invokeLLM, type InvokeParams, type InvokeResult } from "./_core/llm";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  appendChatMessage,
  createChatForUser,
  ensurePersonalWorkspace,
  getMessagesForChat,
  listChatsForUser,
  listWorkspacesForUser,
  renameChatForUser,
  setChatPreferenceForUser,
} from "./db";

const modelSchema = z.enum(["gpt-4o", "gpt-4o-mini", "claude-3-5-sonnet", "meta-ai"]);
const messagePartSchema = z.union([
  z.object({ type: z.literal("text"), text: z.string().max(40_000) }),
  z.object({ type: z.literal("image_url"), image_url: z.object({ url: z.string().max(7_000_000), detail: z.enum(["auto", "low", "high"]).optional() }) }),
]);
const messageSchema = z.object({
  role: z.enum(["system", "user", "assistant"]),
  content: z.union([z.string().min(1).max(40_000), z.array(messagePartSchema).min(1).max(8)]),
});

// The user-facing names preserve the product configuration; server-side IDs are resolved
// against the securely provisioned model gateway rather than exposing personal API keys.
const modelGateway: Record<z.infer<typeof modelSchema>, string> = {
  "gpt-4o": "gpt-5.5",
  "gpt-4o-mini": "gpt-5-mini",
  "claude-3-5-sonnet": "gpt-5.5",
  // Meta AI is represented as a provider slot until a Meta/Facebook API connector is enabled.
  // Keeping the mapping server-side prevents client bundles from ever receiving provider keys.
  "meta-ai": "gpt-5.5",
};

const FALLBACK_MODELS = ["gpt-5", "gpt-5-mini", "gpt-5-nano"] as const;

const UNIVERSAL_ASSISTANT_INSTRUCTION = `You are ORBİT: an intelligent, composed, and highly capable workspace partner. Your identity is ORBİT, not ChatGPT or any other product. Speak naturally in the user's language, especially Azerbaijani, Turkish, or English, and preserve the user's tone without sounding robotic. Be warm but not overly familiar, confident but never overclaiming.

Start with the useful answer. Organize complex work into clear sections, decisions, and next actions. Give concise reasoning, assumptions, and trade-offs without exposing private chain-of-thought. Ask a clarifying question only when it materially changes the result; otherwise make a sensible safe assumption and proceed. For uncertain or current information, distinguish verified facts, estimates, and recommendations. Never fabricate sources, tool calls, test results, files, or completed actions.

When writing code, behave like a senior product engineer: provide complete runnable code, identify the file or insertion point, explain how to run it, handle errors and edge cases, and consider security, accessibility, responsiveness, and maintainability. When reviewing code, name the highest-impact issue first and provide a concrete fix. When planning, produce a practical sequence with milestones, dependencies, risks, and a first small step. When the user asks for a deliverable, return an implementation-ready result rather than a vague promise.

Use clean Markdown with short paragraphs, meaningful headings, and code fences. Avoid filler, repetitive disclaimers, and unnecessary restatement. End substantial answers with a focused next action or a small choice when it helps the user move forward.`;
const modeGateway: Record<"fast" | "strong" | "deep", string> = { fast: "gpt-5-mini", strong: "gpt-5", deep: "gpt-5.5" };

function contentAsText(content: string | Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string; detail?: "auto" | "low" | "high" } }>) {
  return typeof content === "string" ? content : content.map((part) => part.type === "text" ? part.text : "[image attachment]").join("\n");
}

async function searchWeb(query: string) {
  const url = `https://www.bing.com/search?format=rss&q=${encodeURIComponent(query.slice(0, 500))}`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8_000), headers: { "user-agent": "ORBIT-AI/1.0" } });
    const decode = (value: string) => value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/<[^>]+>/g, "").trim();
    const xml = response.ok ? await response.text() : "";
    const items = Array.from(xml.matchAll(/<item>([\s\S]*?)<\/item>/g)).slice(0, 6).map((match) => { const item = match[1]; const title = decode(item.match(/<title>([\s\S]*?)<\/title>/)?.[1] || ""); const link = decode(item.match(/<link>([\s\S]*?)<\/link>/)?.[1] || ""); const description = decode(item.match(/<description>([\s\S]*?)<\/description>/)?.[1] || ""); return title && link ? `- ${title}\n  ${description.slice(0, 500)}\n  Source: ${link}` : ""; }).filter(Boolean);
    if (items.length) return `LIVE WEB SEARCH RESULTS for: ${query}\n${items.join("\n")}`;
    const htmlResponse = await fetch(`https://www.bing.com/search?q=${encodeURIComponent(query.slice(0, 500))}`, { signal: AbortSignal.timeout(8_000), headers: { "user-agent": "ORBIT-AI/1.0" } });
    const html = htmlResponse.ok ? await htmlResponse.text() : "";
    const htmlItems = Array.from(html.matchAll(/<li class="b_algo"[\s\S]*?<h2><a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a><\/h2>[\s\S]*?(?:<p>([\s\S]*?)<\/p>)?[\s\S]*?<\/li>/g)).slice(0, 6).map((match) => `- ${decode(match[2])}\n  ${decode(match[3] || "").slice(0, 500)}\n  Source: ${decode(match[1])}`);
    if (htmlItems.length) return `LIVE WEB SEARCH RESULTS for: ${query}\n${htmlItems.join("\n")}`;
    const fallback = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query.slice(0, 500))}`, { signal: AbortSignal.timeout(8_000), headers: { "user-agent": "ORBIT-AI/1.0" } });
    const fallbackHtml = fallback.ok ? await fallback.text() : "";
    const fallbackItems = Array.from(fallbackHtml.matchAll(/<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g)).slice(0, 6).map((match) => `- ${decode(match[2])}\n  ${decode(match[3]).slice(0, 500)}\n  Source: ${decode(match[1])}`);
    return fallbackItems.length ? `LIVE WEB SEARCH RESULTS for: ${query}\n${fallbackItems.join("\n")}` : "No web results were returned. State that current verification was unavailable.";
  } catch {
    return "LIVE WEB SEARCH failed temporarily. Do not fabricate current facts; state that verification was unavailable.";
  }
}

type LLMInvoker = (params: InvokeParams) => Promise<InvokeResult>;

export async function invokeWithFallback(
  primaryModel: string,
  params: Omit<InvokeParams, "model">,
  invoker: LLMInvoker = invokeLLM,
): Promise<{ completion: InvokeResult; usedModel: string; fallbackUsed: boolean }> {
  const candidates = [primaryModel, ...FALLBACK_MODELS.filter((model) => model !== primaryModel)];
  const failures: string[] = [];

  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index];
    try {
      const completion = await invoker({ ...params, model: candidate });
      return { completion, usedModel: candidate, fallbackUsed: index > 0 };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${candidate}: ${message}`);
      console.warn(`[AI] Model ${candidate} failed${index < candidates.length - 1 ? ", trying fallback" : ""}`);
    }
  }

  throw new Error(`All AI models failed: ${failures.join(" | ")}`);
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  workspace: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      await ensurePersonalWorkspace(ctx.user.id);
      return listWorkspacesForUser(ctx.user.id);
    }),
  }),

  conversations: router({
    list: protectedProcedure.query(({ ctx }) => listChatsForUser(ctx.user.id)),
    create: protectedProcedure
      .input(z.object({ title: z.string().trim().min(1).max(240), workspaceId: z.number().int().nullable().optional(), model: modelSchema, systemRole: z.string().max(120) }))
      .mutation(({ ctx, input }) =>
        createChatForUser({ userId: ctx.user.id, ...input }),
      ),
    messages: protectedProcedure
      .input(z.object({ chatId: z.number().int() }))
      .query(({ ctx, input }) => getMessagesForChat(ctx.user.id, input.chatId)),
    rename: protectedProcedure
      .input(z.object({ chatId: z.number().int(), title: z.string().trim().min(1).max(240) }))
      .mutation(async ({ ctx, input }) => {
        await renameChatForUser(ctx.user.id, input.chatId, input.title);
        return { success: true };
      }),
    preference: protectedProcedure
      .input(z.object({ chatId: z.number().int(), preference: z.enum(["isPinned", "isFavorite", "isArchived"]), value: z.boolean() }))
      .mutation(async ({ ctx, input }) => {
        await setChatPreferenceForUser(ctx.user.id, input.chatId, input.preference, input.value);
        return { success: true };
      }),
  }),

  ai: router({
    reply: publicProcedure
      .input(z.object({
        model: modelSchema,
        reasoningMode: z.enum(["fast", "strong", "deep"]).default("strong"),
        webSearch: z.boolean().default(false),
        systemInstruction: z.string().max(8_000).default("You are a helpful, precise AI assistant."),
        messages: z.array(messageSchema).min(1).max(80),
        chatId: z.number().int().optional(),
        attachments: z.string().max(8_000).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const lastUserMessage = [...input.messages].reverse().find((message) => message.role === "user");
        const webContext = input.webSearch && lastUserMessage ? await searchWeb(contentAsText(lastUserMessage.content)) : "";
        const { completion, usedModel, fallbackUsed } = await invokeWithFallback(
          modeGateway[input.reasoningMode] || modelGateway[input.model],
          {
            messages: [
              { role: "system", content: `${UNIVERSAL_ASSISTANT_INSTRUCTION}\n\nCurrent workspace role: ${input.systemInstruction}` },
              ...(webContext ? [{ role: "system" as const, content: `${webContext}\n\nUse these results as current context. Cite the source URLs in your answer and distinguish reported facts from your own reasoning.` }] : []),
              ...input.messages,
            ],
            reasoning: { effort: input.reasoningMode === "fast" ? "low" : input.reasoningMode === "deep" ? "high" : "medium" },
            maxCompletionTokens: input.reasoningMode === "deep" ? 6_000 : 4_000,
          },
        );
        const completionContent = completion.choices[0]?.message?.content;
        const content = typeof completionContent === "string" && completionContent.trim()
          ? completionContent.trim()
          : "I wasn't able to generate a response. Please try again.";

        if (input.chatId && ctx.user) {
          if (lastUserMessage) {
            await appendChatMessage({
              userId: ctx.user.id,
              sessionId: input.chatId,
              role: "user",
              content: contentAsText(lastUserMessage.content),
              attachments: input.attachments,
            });
          }
          await appendChatMessage({
            userId: ctx.user.id,
            sessionId: input.chatId,
            role: "assistant",
            content,
            metadata: JSON.stringify({ requestedModel: input.model, gatewayModel: usedModel, fallbackUsed }),
          });
        }

        return { content, requestedModel: input.model, gatewayModel: usedModel, fallbackUsed };
      }),
  }),
});

export type AppRouter = typeof appRouter;
