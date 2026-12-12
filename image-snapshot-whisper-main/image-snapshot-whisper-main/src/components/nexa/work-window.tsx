import { useEffect, useRef, useState } from "react";
import type { ToolUIPart } from "ai";
import { ArrowRight, Check, ClipboardList, Clock3, FileText, Pause, Play, RotateCcw, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MessageResponse } from "@/components/ai-elements/message";
import { SendButton } from "@/components/nexa/send-button";
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "@/components/ai-elements/tool";
import { formatDuration, missingAnswers, questionsSchema, secondsRemaining, workspaceIssue, workspaceSchema } from "@/lib/workspace";
import { useAuth } from "@/hooks/use-auth";
import { useWindowDraft } from "@/hooks/use-window-draft";
import { windowDraftKey } from "@/lib/window-draft";

export function WorkWindow({ part, chatId, autoOpen, disabled, onResult }: {
  part: ToolUIPart;
  chatId: string;
  autoOpen: boolean;
  disabled: boolean;
  onResult: (output: unknown) => void;
}) {
  const [open, setOpen] = useState(false);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const sendTimer = useRef<number | null>(null);
  const questions = part.type === "tool-askQuestions" ? questionsSchema.safeParse(part.input) : null;
  const workspace = part.type === "tool-openWorkspace" ? workspaceSchema.safeParse(part.input) : null;
  const q = questions?.success ? questions.data : null;
  const w = workspace?.success ? workspace.data : null;
  const { user } = useAuth();
  const { answers, setAnswers, checked, setChecked, remaining, setRemaining, started, setStarted, ready, scrollTop, saveScroll, saveError } = useWindowDraft(
    windowDraftKey(user?.id ?? "signed-out", chatId, part.toolCallId), JSON.stringify(part.input), w?.durationSeconds ?? 0,
  );
  const pending = part.state === "input-available";
  const issue = w ? workspaceIssue(w) : null;
  const finished = part.state === "output-available";
  const title = q?.title ?? w?.title ?? "AURA";
  const Icon = q ? ClipboardList : w?.kind === "timer" ? Timer : w?.kind === "clock" ? Clock3 : w?.kind === "document" ? FileText : ClipboardList;

  useEffect(() => { if (autoOpen && pending) setOpen(true); }, [autoOpen, pending]);
  useEffect(() => { if (!open) setSent(false); }, [open]);
  useEffect(() => () => { if (sendTimer.current) window.clearTimeout(sendTimer.current); }, []);
  // Show saved answers / checked steps when an answered window is reopened.
  useEffect(() => {
    if (!ready || !finished || !part.output || typeof part.output !== "object") return;
    const out = part.output as { answers?: { question: string; answer?: string }[]; completedSteps?: string[] };
    if (q && out.answers) setAnswers(Object.fromEntries(q.questions.map((item) => [item.id, out.answers?.find((a) => a.question === item.label)?.answer ?? ""])));
    if (w && out.completedSteps) setChecked(w.steps.flatMap((s, i) => out.completedSteps?.includes(s) ? [i] : []));
    if (w?.kind === "timer") { setRemaining(0); setStarted(true); setEndAt(null); }
  }, [ready, finished, part.output]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!endAt && w?.kind !== "clock") return;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (endAt) {
        const next = secondsRemaining(endAt, time);
        setRemaining(next);
        if (next === 0) setEndAt(null);
      }
    };
    tick();
    const interval = setInterval(tick, 200);
    return () => clearInterval(interval);
  }, [endAt, w?.kind]);

  const complete = (output: unknown) => {
    onResult(output);
    setOpen(false);
  };

  return <>
    <Tool defaultOpen={false}>
      <ToolHeader title={title} type={part.type} state={part.state} />
      <ToolContent>
        <ToolInput input={part.input} />
        <ToolOutput output={part.output} errorText={part.errorText} />
      </ToolContent>
    </Tool>
    {(q || w) && <Button variant="outline" className="mb-4 gap-2" onClick={() => setOpen(true)}><Icon className="size-4" />{finished ? "Pəncərəni aç" : q ? "Sualları cavabla" : "İş pəncərəsini aç"}<ArrowRight className="size-4" /></Button>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); requestAnimationFrame(() => { const element = event.target; if (element instanceof HTMLElement) { element.scrollTop = scrollTop.current; element.focus({ preventScroll: true }); } }); }} onScroll={(event) => saveScroll(event.currentTarget.scrollTop)} className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-lg border-border bg-card p-0 shadow-panel">
        <DialogHeader className="border-b border-border px-6 pb-5 pt-7 text-left">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase text-primary"><Icon className="size-4" />AURA <span className="text-muted-foreground">/ {q ? "Dəqiqləşdirmə" : w?.kind === "timer" ? "Taymer" : w?.kind === "clock" ? "Saat" : "İş sahəsi"}</span></div>
          <DialogTitle className="pr-6 font-display text-2xl leading-snug tracking-normal">{title}</DialogTitle>
          <DialogDescription className="pt-2 leading-relaxed">{q?.description ?? w?.description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-5 px-6 pb-6">
          {saveError && <p role="alert" className="text-sm text-destructive">Dəyişikliklər bu brauzerdə saxlanmadı. Pəncərəni bağlamadan işi tamamlayın.</p>}
          {q && <form className="space-y-5" onSubmit={(event) => {
            event.preventDefault();
            if (sent) return;
            if (missingAnswers(q, answers).length) { setError("Bütün sualları cavablandırın."); return; }
            setError("");
            setSent(true);
            const output = { status: "answered", answers: q.questions.map((item) => ({ question: item.label, answer: answers[item.id]?.trim() })) };
            onResult(output);
            sendTimer.current = window.setTimeout(() => setOpen(false), 1500);
          }}>
            {q.questions.map((item, index) => <div key={item.id} className="space-y-3">
              <label htmlFor={`${part.toolCallId}-${item.id}`} className="block text-sm font-medium"><span className="mr-2 text-primary">{String(index + 1).padStart(2, "0")}</span>{item.label}</label>
              {item.options.length > 0 && <div className="flex flex-wrap gap-2">{item.options.map((option) => <Button key={option} type="button" variant={answers[item.id] === option ? "secondary" : "outline"} size="sm" disabled={!pending} onClick={() => setAnswers((prev) => ({ ...prev, [item.id]: option }))}>{option}</Button>)}</div>}
              <Input id={`${part.toolCallId}-${item.id}`} required disabled={!pending} value={answers[item.id] ?? ""} onChange={(event) => setAnswers((prev) => ({ ...prev, [item.id]: event.target.value }))} />
            </div>)}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {(pending || sent) && <SendButton sent={sent} disabled={disabled || sent} />}
          </form>}
          {w && <>
            {issue && <p role="alert" className="text-destructive">{issue}</p>}
            {w.kind === "timer" && !issue && <div className="space-y-5 py-4 text-center">
              <p className="font-mono text-6xl tabular-nums" aria-live="off">{formatDuration(remaining)}</p>
              <p role="status" className="text-sm text-muted-foreground">{finished ? "Tamamlandı" : started && remaining === 0 ? "Vaxt bitdi" : endAt ? "Taymer işləyir" : started ? "Fasilə" : "Başlamağa hazır"}</p>
              {pending && <div className="flex justify-center gap-3">
                <Button disabled={disabled || remaining === 0} onClick={() => { setStarted(true); setEndAt(endAt ? null : Date.now() + remaining * 1000); }}>{endAt ? <Pause className="mr-2 size-4" /> : <Play className="mr-2 size-4" />}{endAt ? "Fasilə" : "Başlat"}</Button>
                <Button variant="outline" size="icon" aria-label="Taymeri sıfırla" onClick={() => { setEndAt(null); setStarted(false); setRemaining(w.durationSeconds ?? 0); }}><RotateCcw className="size-4" /></Button>
              </div>}
              <p className="text-xs text-muted-foreground">Səhifə açıq olduğu müddətdə işləyir.</p>
            </div>}
            {w.kind === "clock" && !issue && <div className="py-5 text-center"><p className="font-mono text-5xl tabular-nums">{now ? new Intl.DateTimeFormat("az", { timeZone: w.timezone ?? "UTC", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(now) : "—"}</p><p className="mt-3 text-sm text-muted-foreground">{w.timezone}</p></div>}
            {w.content && <div className="max-w-none"><MessageResponse>{w.content}</MessageResponse></div>}
            {w.steps.length > 0 && <div className="divide-y divide-border">{w.steps.map((step, index) => <label key={index} className="flex cursor-pointer items-start gap-3 py-4 text-sm leading-relaxed"><Checkbox className="mt-1" disabled={finished} checked={checked.includes(index)} onCheckedChange={(value) => setChecked((prev) => value ? [...prev, index] : prev.filter((n) => n !== index))} /><span className={checked.includes(index) ? "text-muted-foreground line-through" : ""}>{step}</span></label>)}</div>}
            {pending && <Button className="w-full gap-2" disabled={disabled || Boolean(issue) || (w.kind === "timer" && (!started || remaining > 0)) || (w.kind === "task" && checked.length !== w.steps.length)} onClick={() => complete({ status: "completed", kind: w.kind, title: w.title, content: w.content, completedSteps: w.steps.filter((_, index) => checked.includes(index)), durationSeconds: w.durationSeconds, timezone: w.timezone })}><Check className="size-4" />{w.kind === "document" || w.kind === "work" ? "Nəticəni qəbul et" : w.kind === "clock" ? "Təsdiqlə" : "Tamamla"}</Button>}
            {issue && pending && <Button variant="outline" className="w-full" disabled={disabled} onClick={() => complete({ status: "missing-information", error: issue })}>Məlumatı dəqiqləşdir</Button>}
          </>}
        </div>
      </DialogContent>
    </Dialog>
  </>;
}