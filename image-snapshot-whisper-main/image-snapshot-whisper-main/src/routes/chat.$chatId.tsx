import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/hooks/use-auth";
import { useChatMessages, useChats } from "@/lib/chat-data";
import { CHAT_MODELS, DEFAULT_MODEL, SYSTEM_ROLES } from "@/lib/models";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { BrandMark } from "@/components/nexa/brand";
import { WorkWindow } from "@/components/nexa/work-window";
import { ReplayButton, VoiceOrb, type Speaking } from "@/components/nexa/voice-orb";
import { Volume2 } from "lucide-react";
import { TypewriterLoader } from "@/components/nexa/typewriter";

const stamp = (iso: string) => new Date(iso).toLocaleString("az-AZ", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/ai-elements/reasoning";
import { Shimmer } from "@/components/ai-elements/shimmer";

export const Route = createFileRoute("/chat/$chatId")({
  head: () => ({
    meta: [
      { title: "Conversation — Nexa" },
      { name: "description", content: "Your conversation in Nexa." },
      { property: "og:title", content: "Conversation — Nexa" },
      { property: "og:description", content: "Your conversation in Nexa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatPage,
});

function ChatPage() {
  const { chatId } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const history = useChatMessages(user ? chatId : undefined);
  const chats = useChats(user?.id);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  if (loading || !user || history.isLoading || chats.isLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-background"><Shimmer>Loading…</Shimmer></div>;
  }
  const row = chats.data?.find((c) => c.id === chatId);
  return (
    <ChatWindow
      key={chatId}
      chatId={chatId}
      initial={history.data ?? []}
      initialModel={row && CHAT_MODELS.some((m) => m.id === row.model) ? row.model : DEFAULT_MODEL}
      initialRole={row?.system_role ?? "default"}
    />
  );
}

function ChatWindow({
  chatId, initial, initialModel, initialRole,
}: { chatId: string; initial: UIMessage[]; initialModel: string; initialRole: string }) {
  const [model, setModel] = useState(initialModel);
  const [role, setRole] = useState(initialRole);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState<Speaking>(null);
  // Every question and answer carries its time: saved rows use their DB time, new ones the moment they appear.
  const times = useRef(new Map<string, string>());
  const timeOf = (m: UIMessage) => {
    const saved = (m.metadata as { createdAt?: string } | undefined)?.createdAt;
    if (saved) return saved;
    if (!times.current.has(m.id)) times.current.set(m.id, new Date().toISOString());
    return times.current.get(m.id)!;
  };
  const seenTools = useRef(new Set(initial.flatMap((m) => m.parts.flatMap((p) => "toolCallId" in p ? [p.toolCallId] : []))));
  const save = (patch: { model?: string; system_role?: string }) => {
    supabase.from("chats").update(patch).eq("id", chatId).then(({ error }) => {
      if (error) toast.error("Couldn't save your choice.");
    });
  };
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: () => ({ chatId, model, systemRole: role }),
        headers: async (): Promise<Record<string, string>> => {
          const { data } = await supabase.auth.getSession();
          const token = data.session?.access_token;
          return token ? { Authorization: `Bearer ${token}` } : {};
        },
      }),
    [chatId, model, role],
  );
  const { messages, sendMessage, status, stop, addToolOutput } = useChat({
    id: chatId,
    messages: initial,
    transport,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    onError: (e) => {
      let msg = e.message;
      try { msg = JSON.parse(e.message).error ?? msg; } catch { /* plain text */ }
      toast.error(msg || "Something went wrong.");
    },
  });
  const busy = status === "submitted" || status === "streaming";
  const waitingWindow = messages.some((m) => m.parts.some((p) => (p.type === "tool-askQuestions" || p.type === "tool-openWorkspace") && p.state === "input-available"));

  useEffect(() => {
    if (busy) return;
    for (const message of messages) {
      for (const part of message.parts) {
        if ((part.type === "tool-askQuestions" || part.type === "tool-openWorkspace") && part.state === "input-available" && !seenTools.current.has(part.toolCallId)) {
          seenTools.current.add(part.toolCallId);
          setActiveTool(part.toolCallId);
          return;
        }
      }
    }
  }, [messages, busy]);


  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-display font-semibold">
          <BrandMark size={24} /> <span className="hidden sm:inline">Nexa</span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <Select value={model} onValueChange={(v) => { setModel(v); save({ model: v }); }}>
            <SelectTrigger aria-label="Model" className="h-9 w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {CHAT_MODELS.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={role} onValueChange={(v) => { setRole(v); save({ system_role: v }); }}>
            <SelectTrigger aria-label="Style" className="h-9 w-[170px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SYSTEM_ROLES.map((r) => <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </header>
      <Conversation>
        <ConversationContent className="mx-auto w-full max-w-3xl">
          {messages.length === 0 && (
            <ConversationEmptyState title="Salam! Nə ilə kömək edim?" description="Aşağıdakı düyməyə toxunun və danışın — susanda avtomatik göndərilir." />
          )}
          {messages.map((m) => (
            <Message key={m.id} from={m.role}>
              <MessageContent className={speaking?.messageId === m.id ? "ring-2 ring-primary/60 rounded-lg" : undefined}>
                <time dateTime={timeOf(m)} className="block text-[11px] text-muted-foreground">
                  {m.role === "user" ? "Sual" : "Cavab"} · {stamp(timeOf(m))}
                </time>
                {m.parts.map((part, i) => {
                  if (part.type === "text")
                    return m.role === "assistant" ? (
                      <MessageResponse key={i}>{part.text}</MessageResponse>
                    ) : (
                      <p key={i} className="whitespace-pre-wrap">{part.text}</p>
                    );
                  if (part.type === "reasoning" && part.text)
                    return (
                      <Reasoning key={i} isStreaming={status === "streaming" && m.id === messages.at(-1)?.id}>
                        <ReasoningTrigger />
                        <ReasoningContent>{part.text}</ReasoningContent>
                      </Reasoning>
                    );
                  if (part.type === "tool-askQuestions" || part.type === "tool-openWorkspace") {
                    return <WorkWindow key={part.toolCallId} chatId={chatId} part={part} autoOpen={activeTool === part.toolCallId} disabled={busy} onResult={(output) => {
                      addToolOutput({ tool: part.type === "tool-askQuestions" ? "askQuestions" : "openWorkspace", toolCallId: part.toolCallId, output });
                    }} />;
                  }
                  return null;
                })}
                {m.role === "assistant" && !(busy && m.id === messages.at(-1)?.id) && (() => {
                  const t = m.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ").trim();
                  return t ? <ReplayButton text={t} messageId={m.id} onSpeak={setSpeaking} /> : null;
                })()}
              </MessageContent>
            </Message>
          ))}
          {status === "submitted" && <TypewriterLoader />}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="mx-auto w-full max-w-3xl px-4 pb-4">
        {speaking && (() => {
          const msg = messages.find((x) => x.id === speaking.messageId);
          return (
            <div role="status" aria-live="polite" className="mb-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm">
              <div className="mb-1 flex items-center gap-1.5 text-xs text-primary">
                <Volume2 className="size-3.5" /> Oxunur{msg ? ` · cavab tarixi ${stamp(timeOf(msg))}` : ""}
              </div>
              <p className="line-clamp-3 text-foreground">{speaking.text}</p>
            </div>
          );
        })()}
        <VoiceOrb
          onSpeak={setSpeaking}
          status={status}
          messages={messages}
          paused={waitingWindow}
          onSend={(text) => { if (!busy) sendMessage({ text }, { body: { model, systemRole: role } }); }}
        />
        <p className="mt-2 text-center text-xs text-muted-foreground">AI can make mistakes. Verify important info.</p>
      </div>
    </div>
  );
}
