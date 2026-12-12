import { z } from "zod";

export const questionsSchema = z.object({
  title: z.string(),
  description: z.string(),
  questions: z.array(z.object({ id: z.string(), label: z.string(), options: z.array(z.string()) })),
});

export const workspaceSchema = z.object({
  kind: z.enum(["task", "timer", "clock", "document", "work"]),
  title: z.string(),
  description: z.string(),
  content: z.string(),
  steps: z.array(z.string()),
  durationSeconds: z.number().nullable(),
  timezone: z.string().nullable(),
});

export type QuestionsInput = z.infer<typeof questionsSchema>;
export type WorkspaceInput = z.infer<typeof workspaceSchema>;

export function missingAnswers(input: QuestionsInput, answers: Record<string, string>) {
  return input.questions.filter((q) => !answers[q.id]?.trim()).map((q) => q.id);
}

export function workspaceIssue(input: WorkspaceInput): string | null {
  if (!input.title.trim()) return "İşin adı çatışmır.";
  if (input.kind === "timer" && (input.durationSeconds === null || !Number.isFinite(input.durationSeconds) || input.durationSeconds <= 0)) {
    return "Taymer üçün müddət lazımdır.";
  }
  if (input.kind === "task" && input.steps.length === 0) return "Tapşırığın addımları çatışmır.";
  if (input.kind === "clock") {
    if (!input.timezone) return "Saat qurşağı lazımdır.";
    try { new Intl.DateTimeFormat("az", { timeZone: input.timezone }).format(); }
    catch { return "Saat qurşağı düzgün deyil."; }
  }
  return null;
}

export function secondsRemaining(endAt: number, now: number) {
  return Math.max(0, Math.ceil((endAt - now) / 1000));
}

export function formatDuration(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  return `${hours ? `${String(hours).padStart(2, "0")}:` : ""}${String(minutes).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}