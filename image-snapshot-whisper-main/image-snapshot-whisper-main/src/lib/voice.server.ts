import { createClient } from "@supabase/supabase-js";

const GATEWAY = "https://ai.gateway.lovable.dev/v1";
const STT_MODEL = "google/gemini-3.5-transcribe";
const TTS_MODEL = "google/gemini-3.1-flash-tts-preview";
const VOICE = "Kore";
const MAX_AUDIO = 14 * 1024 * 1024;

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

async function authorize(request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!token || !url || !key) return false;
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.auth.getClaims(token);
  return !error && !!data?.claims?.sub;
}

function gatewayError(status: number, text: string) {
  if (status === 402) return json({ error: "AI kreditləri bitib. Davam etmək üçün kredit əlavə edin." }, 402);
  if (status === 429) return json({ error: "Çox sorğu var, bir az sonra yenidən cəhd edin." }, 429);
  console.error("[voice] gateway error", status, text);
  return json({ error: "Səs emal olunmadı. Yenidən cəhd edin." }, status >= 400 && status < 600 ? status : 500);
}

export async function handleTranscribe(request: Request) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return json({ error: "AI is not configured." }, 500);
  if (!(await authorize(request))) return json({ error: "Please sign in again." }, 401);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size < 2048) return json({ error: "Səs eşidilmədi, yenidən danışın." }, 400);
  if (file.size > MAX_AUDIO) return json({ error: "Səs çox uzundur." }, 413);

  const upstream = new FormData();
  upstream.append("model", STT_MODEL);
  upstream.append("file", new File([file], "speech.wav", { type: "audio/wav" }));
  upstream.append("stream", "true");
  // Without a hint Azerbaijani speech is often misheard as another language.
  upstream.append("language", "az");

  let res: Response;
  try {
   res = await fetch(`${GATEWAY}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: upstream,
    signal: request.signal,
  });
  } catch (e) {
    if ((e as Error).name === "AbortError") return new Response(null, { status: 499 });
    throw e;
  }
  if (!res.ok || !res.body) return gatewayError(res.status, await res.text());

  // Collect the streamed transcript into a single string.
  const raw = await res.text().catch(() => "");
  let text = "";
  let done = "";
  for (const line of raw.split("\n")) {
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") continue;
    try {
      const evt = JSON.parse(payload);
      if (evt.type === "transcript.text.delta" && evt.delta) text += evt.delta;
      if (evt.type === "transcript.text.done" && evt.text) done = evt.text;
    } catch { /* ignore */ }
  }
  return json({ text: (done || text).trim() }, 200);
}

function toSpeakable(text: string) {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_>~|]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4000);
}

export async function handleSpeak(request: Request) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return json({ error: "AI is not configured." }, 500);
  if (!(await authorize(request))) return json({ error: "Please sign in again." }, 401);

  const body = (await request.json().catch(() => ({}))) as { text?: string };
  const text = toSpeakable(body.text ?? "");
  if (!text) return json({ error: "Nothing to say." }, 400);

  let res: Response;
  try {
   res = await fetch(`${GATEWAY}/audio/speech`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: TTS_MODEL,
      contents: [{ role: "user", parts: [{ text: `Say clearly, warmly and naturally: ${text}` }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
      },
      stream_format: "audio",
    }),
    signal: request.signal,
  });
  } catch (e) {
    if ((e as Error).name === "AbortError") return new Response(null, { status: 499 });
    throw e;
  }
  if (!res.ok || !res.body) return gatewayError(res.status, await res.text());
  return new Response(res.body, {
    status: 200,
    headers: { "content-type": res.headers.get("content-type") ?? "audio/wav" },
  });
}
