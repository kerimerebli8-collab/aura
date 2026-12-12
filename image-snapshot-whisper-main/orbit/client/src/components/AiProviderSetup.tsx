import {
  aiProviders,
  readAiProviderConfig,
  saveAiProviderConfig,
  testAiProvider,
  type AiProviderId,
} from "@/lib/aiProviders";
import { Check, ExternalLink, KeyRound, Loader2, ShieldCheck, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";

type AiProviderSetupProps = {
  open: boolean;
  onClose: () => void;
  onSaved: (provider: AiProviderId) => void;
};

export default function AiProviderSetup({ open, onClose, onSaved }: AiProviderSetupProps) {
  const [step, setStep] = useState<"provider" | "key" | "success">("provider");
  const [provider, setProvider] = useState<AiProviderId>("openrouter");
  const [apiKey, setApiKey] = useState("");
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const [connectionVerified, setConnectionVerified] = useState(false);

  useEffect(() => {
    if (!open) return;
    const saved = readAiProviderConfig();
    setStep("provider");
    setProvider(saved?.provider ?? "openrouter");
    setApiKey("");
    setError("");
    setConnectionVerified(false);
  }, [open]);

  if (!open) return null;

  const selected = aiProviders[provider];

  async function connect() {
    const key = apiKey.trim();
    if (!key) {
      setError("API açarını daxil edin.");
      return;
    }
    setTesting(true);
    setError("");
    const verified = await testAiProvider({ provider, apiKey: key });
    setConnectionVerified(verified);
    saveAiProviderConfig({ provider, apiKey: key });
    setStep("success");
    onSaved(provider);
    setTesting(false);
  }

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-3 backdrop-blur-xl" role="dialog" aria-modal="true" aria-labelledby="ai-provider-title">
      <section className="relative w-full max-w-3xl overflow-hidden rounded-[28px] border border-white/[0.14] bg-[#111217] shadow-[0_32px_120px_rgba(0,0,0,.75)]">
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-violet-500/15 via-cyan-400/[0.06] to-transparent" />
        <button type="button" onClick={onClose} aria-label="Bağla" className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-black/30 text-zinc-400 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>

        <div className="relative p-5 sm:p-8">
          <div className="mb-6 flex items-center gap-2">
            {[0, 1, 2].map((index) => <span key={index} className={`h-1.5 rounded-full transition-all duration-500 ${step === "provider" ? index === 0 ? "w-10 bg-violet-300" : "w-5 bg-white/15" : step === "key" ? index <= 1 ? "w-10 bg-violet-300" : "w-5 bg-white/15" : "w-10 bg-emerald-300"}`} />)}
          </div>

          {step === "provider" && (
            <div className="animate-[fade-in_.35s_ease-out]">
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1 text-[11px] font-medium text-violet-200"><Sparkles className="h-3.5 w-3.5" />ORBİT / AI BEYNİ</span>
              <h2 id="ai-provider-title" className="mt-5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Hansı süni intellekt beyini işləsin?</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-400">Pulsuz tier və ya pulsuz modelləri dəstəkləyən bir provayder seçin. API açarınız yalnız bu brauzerdə saxlanacaq.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {(Object.keys(aiProviders) as AiProviderId[]).map((id) => {
                  const item = aiProviders[id];
                  const active = provider === id;
                  return (
                    <button key={id} type="button" onClick={() => setProvider(id)} className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all ${active ? "border-violet-300/60 bg-violet-400/[0.12] shadow-[0_0_35px_rgba(139,92,246,.12)]" : "border-white/[0.1] bg-white/[0.035] hover:border-white/25 hover:bg-white/[0.06]"}`}>
                      <span className={`grid h-10 w-10 place-items-center rounded-xl ${active ? "bg-violet-300 text-black" : "bg-white/[0.08] text-zinc-300"}`}><Sparkles className="h-5 w-5" /></span>
                      <span className="mt-4 block text-sm font-semibold text-zinc-100">{item.name}</span>
                      <span className="mt-1 block text-xs leading-5 text-zinc-500">{item.description}</span>
                      <span className="mt-3 inline-flex rounded-full border border-emerald-300/15 bg-emerald-400/[0.08] px-2 py-1 text-[10px] text-emerald-200">{item.freeLabel}</span>
                      {active && <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-violet-300 text-black"><Check className="h-3 w-3" /></span>}
                    </button>
                  );
                })}
              </div>
              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-xs text-zinc-500 hover:text-zinc-200">Daha sonra</button>
                <button type="button" onClick={() => { setError(""); setStep("key"); }} className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-violet-100">API açarına keç <span aria-hidden="true">→</span></button>
              </div>
            </div>
          )}

          {step === "key" && (
            <div className="animate-[fade-in_.35s_ease-out]">
              <button type="button" onClick={() => setStep("provider")} className="text-xs text-zinc-500 hover:text-zinc-200">← Beyin seçiminə qayıt</button>
              <h2 id="ai-provider-title" className="mt-5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{selected.name} API açarı</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-400">Açarı provayderin səhifəsindən alın, sonra aşağıya yapışdırın. ORBİT açarı yalnız localStorage-də saxlayır və birbaşa provayderə göndərir.</p>
              <a href={selected.keyUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-400/[0.07] px-3 py-2 text-xs text-cyan-200 hover:bg-cyan-400/[0.12]">API açarını al <ExternalLink className="h-3.5 w-3.5" /></a>
              <label className="mt-6 block">
                <span className="mb-2 block text-xs font-medium text-zinc-300">API açarı</span>
                <span className="flex items-center gap-3 rounded-2xl border border-white/[0.12] bg-black/25 px-4 focus-within:border-violet-300/50 focus-within:ring-2 focus-within:ring-violet-400/10">
                  <KeyRound className="h-4 w-4 shrink-0 text-zinc-500" />
                  <input type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder={selected.keyHint} autoComplete="off" className="h-12 min-w-0 flex-1 bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-700" />
                </span>
              </label>
              {error && <p className="mt-3 rounded-xl border border-rose-300/15 bg-rose-400/[0.08] px-3 py-2.5 text-xs leading-5 text-rose-200">{error}</p>}
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                <div><p className="text-xs font-medium text-zinc-200">Brauzer-də birbaşa bağlantı</p><p className="mt-1 text-[11px] leading-5 text-zinc-500">API açarı GitHub koduna və serverə göndərilmir. Bu brauzerdə saxlanır və seçilmiş provayderlə birbaşa işləyir.</p></div>
              </div>
              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-xs text-zinc-500 hover:text-zinc-200">Daha sonra</button>
                <button type="button" disabled={testing} onClick={() => void connect()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-violet-100 disabled:cursor-wait disabled:opacity-60">{testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{testing ? "Beyin yoxlanır..." : "Yoxla və aktiv et"}</button>
              </div>
            </div>
          )}

          {step === "success" && (
            <div className="py-10 text-center animate-[fade-in_.35s_ease-out]">
              <div className="mx-auto grid h-20 w-20 place-items-center rounded-[26px] bg-gradient-to-br from-emerald-300 to-cyan-400 text-black shadow-[0_0_55px_rgba(52,211,153,.25)]"><Check className="h-10 w-10" /></div>
              <h2 id="ai-provider-title" className="mt-6 text-2xl font-semibold text-white">AI beyni saxlandı</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-400">{selected.name} API açarı bu brauzerdə saxlandı. {connectionVerified ? "Bağlantı təsdiqləndi." : "Bağlantı hazırda yoxlanmadı; ilk mesajda avtomatik yoxlanacaq."}</p>
              <button type="button" onClick={onClose} className="mt-7 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-black hover:bg-violet-100">İşə başla</button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
