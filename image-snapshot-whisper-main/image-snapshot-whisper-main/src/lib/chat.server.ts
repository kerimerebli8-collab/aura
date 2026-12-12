import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { createClient } from "@supabase/supabase-js";
import { convertToModelMessages, streamText, type UIMessage } from "ai";

import {
  createLovableAiGatewayRunIdFetch,
  getLovableAiGatewayRunId,
  withLovableAiGatewayRunIdHeader,
} from "./ai-run-id.server";
import { DEFAULT_MODEL, CHAT_MODELS, getSystemRole } from "./models";
import type { Database } from "@/integrations/supabase/types";
import { workspaceInstructions, workspaceTools } from "./workspace-tools.server";

const GATEWAY_BASE_URL = "https://ai.gateway.lovable.dev/v1";

type ChatRequestBody = {
  messages?: UIMessage[];
  chatId?: string;
  model?: string;
  systemRole?: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  customInstructions?: string;
};

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function createUserClient(token: string) {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Backend is not configured");

  return createClient<Database>(url, key, {
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.set("apikey", key);
        headers.set("Authorization", `Bearer ${token}`);
        return fetch(input, { ...init, headers });
      },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

function textOf(message: UIMessage | undefined) {
  if (!message) return "";
  return (message.parts ?? [])
    .filter((part): part is { type: "text"; text: string } => part.type === "text")
    .map((part) => part.text)
    .join("\n")
    .trim();
}

export async function handleChat(request: Request) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return json({ error: "AI is not configured for this app." }, 500);

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token || token.split(".").length !== 3) {
    return json({ error: "Please sign in again." }, 401);
  }

  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (messages.length === 0) return json({ error: "No messages provided." }, 400);
  if (!body.chatId) return json({ error: "Missing conversation." }, 400);

  const supabase = createUserClient(token);
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) return json({ error: "Please sign in again." }, 401);

  const { data: chat, error: chatError } = await supabase
    .from("chats")
    .select("id, title, model, system_role")
    .eq("id", body.chatId)
    .eq("user_id", userId)
    .maybeSingle();

  if (chatError) return json({ error: "Could not load this conversation." }, 500);
  if (!chat) return json({ error: "Conversation not found." }, 404);

  const modelId = CHAT_MODELS.some((model) => model.id === body.model)
    ? (body.model ?? DEFAULT_MODEL)
    : DEFAULT_MODEL;
  const role = getSystemRole(body.systemRole ?? chat.system_role);
  const extra = (body.customInstructions ?? "").trim();
  const system = `${role.prompt}\n${workspaceInstructions}${extra ? `\nUser preferences:\n${extra}` : ""}`;

  // Client tool results arrive on the next turn. Save them into the original
  // assistant row so question answers and completed work survive reloads.
  // Every write goes out together so the model call waits for a single round trip.
  const lastMessage = messages[messages.length - 1];
  const persistedUser =
    lastMessage?.role === "user"
      ? supabase.from("messages").insert({
          chat_id: chat.id,
          user_id: userId,
          client_id: lastMessage.id,
          role: "user",
          parts: lastMessage.parts as never,
        })
      : null;

  const writes = await Promise.all([
    ...messages
      .filter((m) => m.role === "assistant" && m.parts.some((p) => p.type.startsWith("tool-")))
      .map((message) => supabase.from("messages")
        .update({ parts: message.parts as never })
        .eq("chat_id", chat.id).eq("user_id", userId).eq("client_id", message.id)),
    ...(persistedUser ? [persistedUser] : []),
  ]);
  for (const { error } of writes) if (error) console.error("[chat] failed to store message", error.message);

  const modelMessages = await convertToModelMessages(messages);
  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const temperature =
    typeof body.temperature === "number" && modelId.startsWith("anthropic/")
      ? body.temperature
      : undefined;

  let result: ReturnType<typeof streamText<typeof workspaceTools>>;

  if (modelId.startsWith("anthropic/")) {
    const anthropic = createAnthropic({
      baseURL: GATEWAY_BASE_URL,
      apiKey,
      headers: { "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
      fetch: runIdFetch.fetch,
    });
    result = streamText({
      model: anthropic(modelId),
      system,
      messages: modelMessages,
      tools: workspaceTools,
      maxRetries: 0,
      temperature,
      abortSignal: request.signal,
      providerOptions: {
        anthropic: {
          thinking: { type: "adaptive", display: "summarized" },
        },
      },
    });
  } else {
    const openai = createOpenAI({
      baseURL: GATEWAY_BASE_URL,
      apiKey,
      headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
      fetch: runIdFetch.fetch,
    });
    result = streamText({
      model: openai.responses(modelId),
      system,
      messages: modelMessages,
      tools: workspaceTools,
      maxRetries: 0,
      abortSignal: request.signal,
      providerOptions: {
        openai: {
          store: false,
          // Small thinking budget: answers must arrive as fast as possible.
          reasoningEffort: "low",
          reasoningSummary: "auto",
          include: ["reasoning.encrypted_content"],
        },
      },
    });
  }

  const response = result.toUIMessageStreamResponse({
    originalMessages: messages,
    // Stable ids so tool results and continuations update the same saved row.
    generateMessageId: () => crypto.randomUUID(),
    sendReasoning: true,
    onFinish: async ({ responseMessage }) => {
      try {
        if (responseMessage) {
          // A continuation after a tool result reuses the same assistant message id:
          // update that row instead of inserting a duplicate.
          const { data: updated, error: updError } = await supabase.from("messages")
            .update({ parts: responseMessage.parts as never, model: modelId })
            .eq("chat_id", chat.id).eq("user_id", userId).eq("client_id", responseMessage.id)
            .select("id");
          if (updError) console.error("[chat] failed to update reply", updError.message);
          const { error } = updated?.length ? { error: null } : await supabase.from("messages").insert({
            chat_id: chat.id,
            user_id: userId,
            client_id: responseMessage.id,
            role: "assistant",
            model: modelId,
            parts: responseMessage.parts as never,
          });
          if (error) console.error("[chat] failed to store reply", error.message);
        }

        const firstUserText = textOf(messages.find((message) => message.role === "user"));
        const title =
          chat.title === "New chat" && firstUserText
            ? firstUserText.replace(/\s+/g, " ").slice(0, 70)
            : undefined;

        const { error: updateError } = await supabase
          .from("chats")
          .update({
            updated_at: new Date().toISOString(),
            model: modelId,
            system_role: role.id,
            ...(title ? { title } : {}),
          })
          .eq("id", chat.id);
        if (updateError) console.error("[chat] failed to update chat", updateError.message);
      } catch (error) {
        console.error("[chat] persistence error", error);
      }
    },
    onError: (error) => {
      console.error("[chat] stream error", error);
      const message = error instanceof Error ? error.message : String(error);
      const status = typeof error === "object" && error !== null && "statusCode" in error ? error.statusCode : undefined;
      if (status === 402 || message.includes("402") || message.includes("Payment Required")) return "AI krediti bitib. Davam etmək üçün AI balansını artırın.";
      if (status === 429 || message.includes("429")) return "Too many requests right now — try again in a moment.";
      if (message.includes("AI krediti bitib")) return message;
      return "The model could not finish this response. Please try again.";
    },
  });

  return withLovableAiGatewayRunIdHeader(response, runIdFetch);
}
