import { useEffect, useRef, useState } from "react";
import type { UIMessage } from "ai";
import { Loader2, Mic, Square, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { listenUntilSilence, type ListenHandle } from "@/lib/voice-recorder";
import { SpeakingLoader } from "@/components/nexa/speaking-loader";
import { cn } from "@/lib/utils";

type Phase = "idle" | "listening" | "transcribing" | "thinking" | "speaking";

const LABELS: Record<Phase, string> = {
  idle: "Danışmaq üçün toxunun",
  listening: "Dinləyirəm…",
  transcribing: "Eşitdim, yazıram…",
  thinking: "Düşünürəm…",
  speaking: "Danışıram… (dayandırmaq üçün toxunun)",
};

async function authHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  return data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {};
}

async function errorText(res: Response) {
  try { return (await res.json()).error as string; } catch { return "Xəta baş verdi."; }
}

/** Voice-only conversation loop: listen → auto-send on silence → stream reply → speak → listen again. */
export type Speaking = { messageId: string; text: string } | null;

export function VoiceOrb({ status, messages, onSend, paused, onSpeak }: {
  status: string;
  /** Reports the exact passage being read aloud so the page can show it. */
  onSpeak?: (s: Speaking) => void;
  messages: UIMessage[];
  onSend: (text: string) => void;
  /** True while a work window waits for the user; the loop resumes after. */
  paused: boolean;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [level, setLevel] = useState(0);
  const active = useRef(false);
  const listen = useRef<ListenHandle | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const abort = useRef<AbortController | null>(null);
  const awaitingReply = useRef<string | null>(null);

  const stopAll = () => {
    active.current = false;
    awaitingReply.current = null;
    listen.current?.cancel(); listen.current = null;
    abort.current?.abort(); abort.current = null;
    audio.current?.pause(); audio.current = null;
    onSpeak?.(null);
    spoken.current = 0; queue.current = []; replyDone.current = false; replyId.current = null;
    setLevel(0); setPhase("idle");
  };

  const startListening = async () => {
    if (!active.current) return;
    setPhase("listening");
    try {
      const handle = await listenUntilSilence((l) => setLevel(l));
      listen.current = handle;
      const file = await handle.result;
      listen.current = null; setLevel(0);
      if (!active.current) return;
      if (!file) { stopAll(); toast("Səs eşidilmədi. Yenidən toxunun."); return; }
      setPhase("transcribing");
      abort.current = new AbortController();
      const form = new FormData(); form.append("file", file);
      const res = await fetch("/api/transcribe", { method: "POST", body: form, headers: await authHeader(), signal: abort.current.signal });
      if (!res.ok) { toast.error(await errorText(res)); stopAll(); return; }
      const { text } = (await res.json()) as { text: string };
      if (!active.current) return;
      if (!text?.trim()) { void startListening(); return; }
      awaitingReply.current = messages.at(-1)?.id ?? "";
      setPhase("thinking");
      onSend(text.trim());
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      toast.error("Mikrofona icazə verin və yenidən cəhd edin.");
      stopAll();
    }
  };

  // Streamed speech: completed sentences are voiced while the reply is still streaming.
  const spoken = useRef(0);
  const queue = useRef<{ text: string; url: Promise<string | null> }[]>([]);
  const pumping = useRef(false);
  const replyDone = useRef(false);
  const replyId = useRef<string | null>(null);

  const resetSpeech = () => { spoken.current = 0; queue.current = []; replyDone.current = false; replyId.current = null; };

  const enqueue = async (chunk: string) => {
    const signal = abort.current?.signal;
    queue.current.push({ text: chunk, url: (async () => {
      const res = await fetch("/api/speak", { method: "POST", body: JSON.stringify({ text: chunk }), headers: { "Content-Type": "application/json", ...(await authHeader()) }, signal });
      if (!res.ok) { toast.error(await errorText(res)); return null; }
      return URL.createObjectURL(await res.blob());
    })().catch(() => null) });
    void pump();
  };

  const pump = async () => {
    if (pumping.current) return;
    pumping.current = true;
    while (active.current && queue.current.length) {
      setPhase("speaking");
      const item = queue.current.shift()!;
      const url = await item.url;
      if (!url || !active.current) continue;
      onSpeak?.({ messageId: replyId.current ?? "", text: item.text });
      await new Promise<void>((done) => {
        const el = new Audio(url);
        audio.current = el;
        el.onended = el.onerror = el.onpause = () => { URL.revokeObjectURL(url); done(); };
        el.play().catch(() => done());
      });
      audio.current = null;
    }
    pumping.current = false;
    onSpeak?.(null);
    if (!active.current || !replyDone.current || queue.current.length) return;
    resetSpeech();
    if (paused) setPhase("idle"); else void startListening();
  };

  const feed = (text: string, final: boolean) => {
    const rest = text.slice(spoken.current);
    let cut = -1;
    if (final) cut = rest.length;
    else {
      const re = /[.!?…:;](\s|$)|\n/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(rest))) if (m.index + 1 >= 40 && m.index + 1 <= 400) { cut = m.index + 1; }
      if (cut < 0 && rest.length > 400) { const sp = rest.lastIndexOf(" ", 400); cut = sp > 40 ? sp : -1; }
    }
    if (cut <= 0) return;
    const chunk = rest.slice(0, cut).trim();
    spoken.current += cut;
    if (/[\p{L}\p{N}]/u.test(chunk)) void enqueue(chunk);
  };

  const prevStatus = useRef(status);
  useEffect(() => {
    const wasBusy = prevStatus.current === "submitted" || prevStatus.current === "streaming";
    prevStatus.current = status;
    if (!active.current || awaitingReply.current === null) return;
    if (status === "error") { stopAll(); return; }
    const last = messages.at(-1);
    if (!last || last.role !== "assistant" || last.id === awaitingReply.current) return;
    if (replyId.current !== last.id) { resetSpeech(); replyId.current = last.id; abort.current = new AbortController(); }
    const text = last.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ");
    const finished = status === "ready" && wasBusy;
    feed(text, finished);
    if (!finished) return;
    awaitingReply.current = null;
    replyDone.current = true;
    if (!pumping.current) void pump();
  }, [status, messages, paused]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => stopAll(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => {
    if (phase === "listening") { listen.current?.finish(); return; }
    if (active.current) { stopAll(); return; }
    active.current = true;
    void startListening();
  };

  const busy = phase !== "idle";
  const scale = phase === "listening" ? 1 + Math.min(level * 6, 0.35) : 1;

  return (
    <div className="flex flex-col items-center gap-3 py-2">
      <div className="relative flex size-28 items-center justify-center">
        {busy && <span className="absolute inset-0 animate-ping rounded-full bg-primary/20" />}
        {phase === "speaking" && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <SpeakingLoader />
          </span>
        )}
        <span className="absolute inset-2 rounded-full bg-primary/10 blur-md transition-transform duration-100" style={{ transform: `scale(${scale * 1.15})` }} />
        <button
          type="button"
          onClick={toggle}
          aria-label={busy ? "Dayandır" : "Danışmağa başla"}
          className={cn(
            "relative flex size-20 items-center justify-center rounded-full transition-transform duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            phase === "speaking" ? "bg-transparent" : "bg-primary text-primary-foreground shadow-lg",
            (phase === "thinking" || phase === "transcribing") && "animate-pulse",
          )}
          style={{ transform: `scale(${scale})` }}
        >
          {phase === "speaking" ? null : busy && phase !== "listening" ? <Square className="size-7" /> : <Mic className="size-8" />}
        </button>
      </div>
      <p role="status" className="text-sm text-muted-foreground">{paused && !busy ? "Pəncərədəki işi tamamlayın, sonra yenidən toxunun" : LABELS[phase]}</p>
    </div>
  );
}

let stopReplay: (() => void) | null = null;

function splitSpeech(text: string) {
  const out: string[] = [];
  let rest = text.trim();
  while (rest.length > 400) {
    const win = rest.slice(0, 400);
    const m = Math.max(win.lastIndexOf(". "), win.lastIndexOf("! "), win.lastIndexOf("? "), win.lastIndexOf("\n"));
    const cut = m > 80 ? m + 1 : (win.lastIndexOf(" ") > 80 ? win.lastIndexOf(" ") : 400);
    out.push(rest.slice(0, cut).trim()); rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

/** Replays one assistant reply aloud in the same voice, chunk by chunk so long answers start quickly. */
export function ReplayButton({ text, messageId, onSpeak }: { text: string; messageId: string; onSpeak?: (s: Speaking) => void }) {
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const play = async () => {
    if (state !== "idle") { stopReplay?.(); return; }
    stopReplay?.();
    const ctrl = new AbortController();
    let el: HTMLAudioElement | null = null;
    stopReplay = () => { ctrl.abort(); el?.pause(); stopReplay = null; setState("idle"); onSpeak?.(null); };
    setState("loading");
    const headers = { "Content-Type": "application/json", ...(await authHeader()) };
    const fetchChunk = (t: string) => fetch("/api/speak", { method: "POST", body: JSON.stringify({ text: t }), headers, signal: ctrl.signal })
      .then(async (r) => (r.ok ? URL.createObjectURL(await r.blob()) : (toast.error(await errorText(r)), null)))
      .catch(() => null);
    const chunks = splitSpeech(text);
    let next = fetchChunk(chunks[0]!);
    for (let i = 0; i < chunks.length && !ctrl.signal.aborted; i++) {
      const url = await next;
      if (i + 1 < chunks.length) next = fetchChunk(chunks[i + 1]!);
      if (!url || ctrl.signal.aborted) break;
      setState("playing");
      onSpeak?.({ messageId, text: chunks[i]! });
      await new Promise<void>((done) => {
        el = new Audio(url);
        el.onended = el.onerror = el.onpause = () => { URL.revokeObjectURL(url); done(); };
        el.play().catch(() => done());
      });
    }
    if (!ctrl.signal.aborted) { stopReplay = null; setState("idle"); onSpeak?.(null); }
  };
  return (
    <button type="button" onClick={play} aria-label={state === "idle" ? "Yenidən dinlə" : "Dayandır"}
      className="mt-1 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground">
      {state === "idle" ? <Volume2 className="size-3.5" /> : state === "loading" ? <Loader2 className="size-3.5 animate-spin" /> : <Square className="size-3.5" />}
      {state === "idle" ? "Yenidən dinlə" : state === "loading" ? "Hazırlanır…" : "Dayandır"}
    </button>
  );
}
