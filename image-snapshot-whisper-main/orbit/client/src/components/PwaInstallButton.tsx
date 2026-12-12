import { Download, Smartphone, X } from "lucide-react";
import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function PwaInstallButton() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const capturePrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const installed = () => setIsStandalone(true);
    window.addEventListener("beforeinstallprompt", capturePrompt);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", capturePrompt);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  async function install() {
    if (!promptEvent) {
      setInstructionsOpen(true);
      return;
    }
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") setIsStandalone(true);
    setPromptEvent(null);
  }

  if (isStandalone) return null;

  return (
    <>
      <button type="button" onClick={() => void install()} className="fixed right-3 top-3 z-[60] inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-black/70 px-3 py-2 text-xs font-medium text-zinc-100 shadow-xl shadow-black/40 backdrop-blur-xl transition hover:border-violet-300/40 hover:bg-violet-500/15 sm:right-5 sm:top-5">
        <Download className="h-4 w-4 text-violet-300" />
        <span>Tətbiqi yüklə</span>
      </button>
      {instructionsOpen && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/75 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="pwa-install-title">
          <section className="w-full max-w-md rounded-[24px] border border-white/[0.14] bg-[#17181d] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-400/15 text-violet-200"><Smartphone className="h-5 w-5" /></span>
              <button type="button" onClick={() => setInstructionsOpen(false)} aria-label="Bağla" className="grid h-9 w-9 place-items-center rounded-full text-zinc-500 hover:bg-white/[0.08] hover:text-white"><X className="h-4 w-4" /></button>
            </div>
            <h2 id="pwa-install-title" className="mt-5 text-xl font-semibold text-white">ORBİT tətbiqini yüklə</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400">Bu seçim məcburi deyil. İstəyirsinizsə, brauzer menyusundan tətbiqi cihazınıza əlavə edin.</p>
            <div className="mt-5 space-y-3 text-xs leading-5 text-zinc-300">
              <p><strong className="text-white">Chrome / Edge:</strong> menyudan “Tətbiqi yüklə” və ya “Ana ekrana əlavə et” seçin.</p>
              <p><strong className="text-white">iPhone / iPad:</strong> Safari-də Paylaş düyməsinə basın, sonra “Ana Ekrana Əlavə Et” seçin.</p>
            </div>
            <button type="button" onClick={() => setInstructionsOpen(false)} className="mt-6 w-full rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black hover:bg-violet-100">Anladım</button>
          </section>
        </div>
      )}
    </>
  );
}
