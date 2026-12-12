import { z } from "zod";

export const windowDraftSchema = z.object({
  version: z.literal(1),
  input: z.string(),
  answers: z.record(z.string()),
  checked: z.array(z.number().int().nonnegative()),
  remaining: z.number().finite().nonnegative(),
  started: z.boolean(),
  scrollTop: z.number().finite().nonnegative(),
});
export type WindowDraft = z.infer<typeof windowDraftSchema>;

export function windowDraftKey(userId: string, chatId: string, toolCallId: string) {
  return `nexa:window:v1:${userId}:${chatId}:${toolCallId}`;
}

export function restoreWindowDraft(raw: string | null, input: string): WindowDraft | null {
  if (!raw) return null;
  try {
    const parsed = windowDraftSchema.safeParse(JSON.parse(raw));
    return parsed.success && parsed.data.input === input ? parsed.data : null;
  } catch { return null; }
}