export type AiProviderId = "openrouter" | "groq" | "gemini";

export type AiProviderConfig = {
  provider: AiProviderId;
  apiKey: string;
};

export type AiChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export const AI_PROVIDER_STORAGE_KEY = "orbit-ai-provider";

export const aiProviders = {
  openrouter: {
    id: "openrouter" as const,
    name: "OpenRouter",
    description: "Pulsuz modelləri bir API açarı ilə seçin",
    freeLabel: "Pulsuz modellər",
    keyUrl: "https://openrouter.ai/settings/keys",
    keyHint: "sk-or-v1-...",
  },
  groq: {
    id: "groq" as const,
    name: "Groq",
    description: "Sürətli pulsuz Llama modelləri",
    freeLabel: "Pulsuz tier",
    keyUrl: "https://console.groq.com/keys",
    keyHint: "gsk_...",
  },
  gemini: {
    id: "gemini" as const,
    name: "Google Gemini",
    description: "Google-un pulsuz Gemini modeli",
    freeLabel: "Pulsuz tier",
    keyUrl: "https://aistudio.google.com/apikey",
    keyHint: "AIza...",
  },
} satisfies Record<AiProviderId, {
  id: AiProviderId;
  name: string;
  description: string;
  freeLabel: string;
  keyUrl: string;
  keyHint: string;
}>;

export function readAiProviderConfig(): AiProviderConfig | null {
  try {
    const value = JSON.parse(window.localStorage.getItem(AI_PROVIDER_STORAGE_KEY) || "null") as Partial<AiProviderConfig> | null;
    if (!value || !Object.hasOwn(aiProviders, value.provider ?? "") || typeof value.apiKey !== "string") return null;
    const apiKey = value.apiKey.trim();
    return apiKey ? { provider: value.provider as AiProviderId, apiKey } : null;
  } catch {
    return null;
  }
}

export function saveAiProviderConfig(config: AiProviderConfig) {
  window.localStorage.setItem(AI_PROVIDER_STORAGE_KEY, JSON.stringify({
    provider: config.provider,
    apiKey: config.apiKey.trim(),
  }));
}

export function clearAiProviderConfig() {
  window.localStorage.removeItem(AI_PROVIDER_STORAGE_KEY);
}

function providerError(provider: AiProviderId, response: Response, payload: unknown) {
  const details =
    typeof payload === "object" && payload !== null
      ? JSON.stringify(payload)
      : String(payload);
  return new Error(`${aiProviders[provider].name} API xətası (${response.status}): ${details.slice(0, 500)}`);
}

async function requestOpenAiCompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  messages: AiChatMessage[],
  provider: AiProviderId,
) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...(provider === "openrouter"
        ? {
            "HTTP-Referer": window.location.origin,
            "X-Title": "ORBİT AI",
          }
        : {}),
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.4,
      max_tokens: 4_000,
    }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw providerError(provider, response, payload);
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error(`${aiProviders[provider].name} cavab mesajı boşdur.`);
  }
  return content.trim();
}

async function requestGemini(apiKey: string, messages: AiChatMessage[]) {
  const systemInstruction = messages.find((message) => message.role === "system")?.content;
  const contents = messages
    .filter((message) => message.role !== "system")
    .map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    }));
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined,
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 4_000 },
      }),
    },
  );
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw providerError("gemini", response, payload);
  const content = payload?.candidates?.[0]?.content?.parts
    ?.map((part: { text?: string }) => part.text || "")
    .join("");
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Google Gemini cavab mesajı boşdur.");
  }
  return content.trim();
}

export async function requestAiReply(
  config: AiProviderConfig,
  messages: AiChatMessage[],
) {
  const apiKey = config.apiKey.trim();
  if (!apiKey) throw new Error("API açarı boşdur.");

  if (config.provider === "openrouter") {
    return requestOpenAiCompatible(
      "https://openrouter.ai/api/v1/chat/completions",
      apiKey,
      "openrouter/free",
      messages,
      "openrouter",
    );
  }
  if (config.provider === "groq") {
    return requestOpenAiCompatible(
      "https://api.groq.com/openai/v1/chat/completions",
      apiKey,
      "llama-3.3-70b-versatile",
      messages,
      "groq",
    );
  }
  return requestGemini(apiKey, messages);
}

export async function testAiProvider(config: AiProviderConfig) {
  await requestAiReply(config, [
    { role: "system", content: "Cavabı çox qısa ver." },
    { role: "user", content: "Salam. API bağlantını təsdiqlə." },
  ]);
}
