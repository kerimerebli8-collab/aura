import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { ChevronLeft, CodeXml, Copy, Mic, Send, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type RecognitionFactory = new () => SpeechRecognition;
type SpeechRecognition = { continuous: boolean; interimResults: boolean; lang: string; start: () => void; stop: () => void; onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

type VoiceModeProps = { onExit: () => void };
const ORBIT_LOGO = "/manus-storage/ChatGPTImage7Eki202617_00_51_70a5f82b.png";

export default function VoiceMode({ onExit }: VoiceModeProps) {
  const { isAuthenticated } = useAuth();
  const replyMutation = trpc.ai.reply.useMutation();
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [heard, setHeard] = useState("");
  const [answer, setAnswer] = useState("Sizi dinləyirəm. Nə haqqında danışaq?");
  const [previewCode, setPreviewCode] = useState("");
  const [rate, setRate] = useState(() => Number(localStorage.getItem("orbit-voice-rate") || "1.05"));
  const [voice, setVoice] = useState(() => localStorage.getItem("orbit-voice-name") || "default");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    const loadVoices = () => setVoices(window.speechSynthesis?.getVoices?.() || []);
    loadVoices();
    window.speechSynthesis?.addEventListener("voiceschanged", loadVoices);
    return () => { recognitionRef.current?.stop(); window.speechSynthesis?.cancel(); window.speechSynthesis?.removeEventListener("voiceschanged", loadVoices); };
  }, []);

  function speak(text: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const spoken = text.replace(/```[\s\S]*?```/g, "Kod sağdakı preview panelində açıldı.").replace(/[*#`]/g, "");
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.rate = rate;
    const selected = voices.find((item) => item.name === voice);
    if (selected) utterance.voice = selected;
    window.speechSynthesis.speak(utterance);
  }

  function showAnswer(text: string) {
    const code = text.match(/```(?:\w+)?\n?([\s\S]*?)```/)?.[1]?.trim();
    setAnswer(text.replace(/```[\s\S]*?```/g, "Kod sağdakı preview panelində göstərilir."));
    if (code) setPreviewCode(code);
    speak(text);
    setThinking(false);
  }

  function askVoice() {
    const value = (prompt || heard).trim();
    if (!value || thinking) return;
    setThinking(true);
    const wantsCode = /kod|code|yaz|komponent|function|react|html|css/i.test(value);
    const fallback = wantsCode ? "Hazırdır. Kodu səslə oxumuram — sağdakı preview panelində göstərdim.\n\n```tsx\nexport function VoicePreview() {\n  return <main>Hazırdır</main>;\n}\n```" : `Sualınızı aldım: ${value}. Qısa və aydın cavab hazırladım.`;
    if (!isAuthenticated) { window.setTimeout(() => showAnswer(fallback), 650); return; }
    replyMutation.mutate({ model: "gpt-4o", systemInstruction: "You are ORBİT Voice: calm, quick, warm, and precise. Answer in the user's language, keep spoken replies natural and concise, never read code aloud, and place requested code in a fenced block for the visual preview.", messages: [{ role: "user", content: value }] }, { onSuccess: (data) => showAnswer(data.content), onError: () => showAnswer(fallback) });
  }

  function toggleListening() {
    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }
    const speechWindow = window as Window & { SpeechRecognition?: RecognitionFactory; webkitSpeechRecognition?: RecognitionFactory };
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) { toast.error("Bu brauzerdə səsli giriş dəstəklənmir"); return; }
    const recognition = new Recognition();
    recognition.continuous = false; recognition.interimResults = true; recognition.lang = "az-AZ";
    recognition.onresult = (event) => { const text = Array.from(event.results).map((result) => result[0].transcript).join(" "); setHeard(text); if (event.results[event.results.length - 1]?.isFinal) { setPrompt(text); window.setTimeout(askVoice, 80); } };
    recognition.onend = () => { setListening(false); recognitionRef.current = null; };
    recognition.onerror = () => { setListening(false); toast.error("Mikrofon girişində problem yarandı"); };
    recognitionRef.current = recognition; recognition.start(); setListening(true);
  }

  return <div className="voice-mode-shell min-h-dvh overflow-hidden bg-[#090b10] text-zinc-100"><header className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4 sm:px-8"><button onClick={onExit} className="orbit-button flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-300 hover:bg-white/[0.08]"><ChevronLeft className="h-4 w-4" />Chatə qayıt</button><div className="flex items-center gap-2 text-sm font-semibold"><span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 p-0.5"><img src={ORBIT_LOGO} alt="ORBİT loqosu" className="orbit-logo-interactive h-full w-full object-contain" onError={(event) => { event.currentTarget.style.display = "none"; event.currentTarget.parentElement?.classList.add("orbit-logo-fallback"); }} /></span>ORBİT Voice</div><button onClick={onExit} aria-label="Close voice mode" className="grid h-9 w-9 place-items-center rounded-xl text-zinc-500 hover:bg-white/[0.08] hover:text-white"><X className="h-4 w-4" /></button></header><main className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-7xl gap-5 p-4 sm:p-8 lg:grid-cols-[minmax(0,1fr)_360px]"><section className="flex min-h-0 flex-col items-center justify-center rounded-[28px] border border-white/[0.08] bg-[radial-gradient(circle_at_50%_35%,rgba(103,82,255,.23),transparent_35%),rgba(255,255,255,.025)] p-6 text-center shadow-2xl shadow-black/30"><div className={`voice-orb ${listening || thinking ? "is-active" : ""}`}><div className="voice-orb-core"><img src={ORBIT_LOGO} alt="ORBİT loqosu" className={`orbit-logo-interactive h-20 w-20 object-contain ${thinking ? "orbit-logo-loading" : ""}`} onError={(event) => { event.currentTarget.style.display = "none"; event.currentTarget.parentElement?.classList.add("orbit-logo-fallback"); }} /></div></div><p className="mt-8 text-xs font-semibold uppercase tracking-[0.22em] text-violet-300">{thinking ? "Düşünürəm" : listening ? "Sizi dinləyirəm" : "Hazırdır"}</p><h1 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight sm:text-5xl">Sürətli, aydın danışıq</h1><p className="mt-4 max-w-lg text-sm leading-6 text-zinc-400">Danışın, mən qısa cavab verim. Kod istəyəndə onu səslə deməyəcəyəm — sağdakı preview panelində göstərəcəyəm.</p><div className="mt-8 flex items-center gap-3"><button onClick={toggleListening} className={`orbit-button grid h-14 w-14 place-items-center rounded-full shadow-lg ${listening ? "bg-rose-500 text-white shadow-rose-500/30" : "bg-blue-500 text-white shadow-blue-500/30"}`} aria-label={listening ? "Stop listening" : "Start listening"}>{listening ? <span className="flex h-6 items-center gap-1">{[1,2,3,4,5].map((bar) => <i key={bar} className="voice-bar h-full w-1 rounded-full bg-white" />)}</span> : <Mic className="h-6 w-6" />}</button><button onClick={() => speak(answer)} className="orbit-button grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-300 hover:bg-white/[0.1]" aria-label="Repeat answer"><Volume2 className="h-5 w-5" /></button></div><div className="mt-8 w-full max-w-xl rounded-2xl border border-white/[0.08] bg-black/20 p-4 text-left"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Eşidilən</p><p className="mt-2 min-h-6 text-sm text-zinc-200">{heard || "Mikrofon düyməsinə basıb danışın"}</p><div className="mt-3 flex gap-2"><input value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => event.key === "Enter" && askVoice()} placeholder="İstəsəniz mətn yazın..." className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-sm outline-none placeholder:text-zinc-600" /><button onClick={askVoice} className="grid h-9 w-9 place-items-center rounded-xl bg-violet-500 text-white hover:bg-violet-400" aria-label="Ask"><Send className="h-4 w-4" /></button></div></div></section><aside className="flex min-h-0 flex-col gap-4"><div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5"><div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Voice settings</p><h2 className="mt-1 text-lg font-semibold">Səs və sürət</h2></div><Volume2 className="h-5 w-5 text-violet-300" /></div><label className="mt-5 block text-xs text-zinc-400">Səs<select value={voice} onChange={(event) => { setVoice(event.target.value); localStorage.setItem("orbit-voice-name", event.target.value); }} className="mt-2 w-full rounded-xl border border-white/10 bg-[#151820] px-3 py-2 text-sm text-zinc-200 outline-none"><option value="default">Standart səs</option>{voices.slice(0, 12).map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select></label><label className="mt-4 block text-xs text-zinc-400">Danışıq sürəti <span className="float-right text-zinc-200">{rate.toFixed(2)}x</span><input type="range" min="0.75" max="1.5" step="0.05" value={rate} onChange={(event) => { const next = Number(event.target.value); setRate(next); localStorage.setItem("orbit-voice-rate", String(next)); }} className="mt-3 w-full accent-violet-400" /></label></div><div className="flex min-h-[260px] flex-1 flex-col rounded-2xl border border-violet-300/20 bg-violet-500/[0.06] p-5"><div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm font-semibold"><CodeXml className="h-4 w-4 text-violet-200" />Səssiz kod preview</span>{previewCode && <button onClick={() => { navigator.clipboard?.writeText(previewCode); toast.success("Kod kopyalandı"); }} className="text-xs text-violet-200 hover:text-white"><Copy className="mr-1 inline h-3.5 w-3.5" />Kopyala</button>}</div>{previewCode ? <pre className="quiet-scrollbar mt-4 flex-1 overflow-auto rounded-xl border border-white/[0.08] bg-[#0b0d12] p-4 text-xs leading-5 text-sky-100"><code>{previewCode}</code></pre> : <div className="m-auto text-center text-sm text-zinc-500"><CodeXml className="mx-auto mb-3 h-8 w-8 text-zinc-600" /><p>Kod istəyəndə burada preview açılacaq.</p><p className="mt-1 text-xs text-zinc-600">Kod səsləndirilməyəcək.</p></div>}</div><div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Cavab</p><p className="mt-3 text-sm leading-6 text-zinc-300">{answer}</p></div></aside></main></div>;
}
