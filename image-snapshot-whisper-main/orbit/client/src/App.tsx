import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import PwaInstallButton from "@/components/PwaInstallButton";
import NotFound from "@/pages/NotFound";
import { Route, Router as WouterRouter, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider, useTheme } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import { useEffect, useMemo, useState, type CSSProperties } from "react";

const ORBIT_LOGO = "/manus-storage/ChatGPTImage7Eki202617_00_51_70a5f82b.png";
const ORBIT_GLYPHS = ["▲", "✦", "●", "•", "#", "/", "→", "◈"];
type LaunchSpeed = "slow" | "normal" | "fast";

function readLaunchPreferences() {
  try {
    const value = JSON.parse(window.localStorage.getItem("orbit-appearance") || "{}") as { launchAnimationSpeed?: LaunchSpeed; launchSound?: boolean };
    return { speed: value.launchAnimationSpeed || "normal", sound: value.launchSound !== false };
  } catch { return { speed: "normal" as LaunchSpeed, sound: true }; }
}

function playLaunchTerminalSound(enabled: boolean) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const start = context.currentTime;
    [220, 330, 262, 392, 294, 440, 330, 494].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "square";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start + index * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.018, start + index * 0.075 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + index * 0.075 + 0.045);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start + index * 0.075);
      oscillator.stop(start + index * 0.075 + 0.05);
    });
    window.setTimeout(() => void context.close(), 1_100);
  } catch { /* Browsers may block autoplay until the first user gesture. */ }
}

function createOrbitParticles() {
  const particles: Array<{ glyph: string; startX: number; startY: number; targetX: number; targetY: number; delay: number; rotation: number }> = [];
  let seed = 17;
  const random = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let y = -58; y <= 58; y += 9) {
    for (let x = -82; x <= 82; x += 9) {
      const sphere = ((x + 10) ** 2) / (82 ** 2) + ((y + 2) ** 2) / (58 ** 2);
      const inner = ((x + 10) ** 2) / (68 ** 2) + ((y + 2) ** 2) / (48 ** 2);
      if (sphere <= 1 && (inner <= 1 || random() > .34)) {
        particles.push({ glyph: ORBIT_GLYPHS[particles.length % ORBIT_GLYPHS.length], startX: (random() - .5) * 760, startY: (random() - .5) * 560, targetX: x - 10, targetY: y, delay: random() * .58, rotation: (random() - .5) * 180 });
      }
    }
  }
  for (let angle = -0.15; angle < Math.PI * 2 - .15; angle += .14) {
    const x = Math.cos(angle) * 128;
    const y = Math.sin(angle) * 39;
    particles.push({ glyph: ORBIT_GLYPHS[particles.length % ORBIT_GLYPHS.length], startX: (random() - .5) * 900, startY: (random() - .5) * 620, targetX: x, targetY: y, delay: .12 + random() * .62, rotation: (random() - .5) * 220 });
  }
  return particles;
}

function OrbitLaunchScreen() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const particles = useMemo(createOrbitParticles, []);
  const preferences = useMemo(readLaunchPreferences, []);
  const speedFactor = preferences.speed === "slow" ? 1.35 : preferences.speed === "fast" ? .7 : 1;

  useEffect(() => {
    playLaunchTerminalSound(preferences.sound);
    const exitTimer = window.setTimeout(() => setLeaving(true), 1_850 * speedFactor);
    const removeTimer = window.setTimeout(() => setVisible(false), 2_220 * speedFactor);
    return () => { window.clearTimeout(exitTimer); window.clearTimeout(removeTimer); };
  }, [preferences.sound, speedFactor]);

  if (!visible) return null;
  return <div className={`orbit-launch-screen ${leaving ? "is-leaving" : ""}`} style={{ "--orbit-speed": speedFactor } as CSSProperties} role="status" aria-live="polite" aria-label="ORBİT hazırlanır">
    <div className="orbit-launch-particles" aria-hidden="true">{particles.map((particle, index) => <span key={`${particle.glyph}-${index}`} className="orbit-launch-particle" style={{ "--start-x": `${particle.startX}px`, "--start-y": `${particle.startY}px`, "--target-x": `${particle.targetX}px`, "--target-y": `${particle.targetY}px`, "--particle-delay": `${particle.delay}s`, "--particle-rotation": `${particle.rotation}deg` } as CSSProperties}>{particle.glyph}</span>)}</div>
    <span className="orbit-launch-light-track" aria-hidden="true" />
    <div className="orbit-launch-core"><div className="orbit-launch-logo-wrap"><img src={ORBIT_LOGO} alt="ORBİT loqosu" className="orbit-launch-logo" onError={(event) => { event.currentTarget.style.display = "none"; event.currentTarget.parentElement?.classList.add("orbit-logo-fallback"); }} /></div></div>
    <div className="orbit-launch-copy"><p className="orbit-launch-kicker">WHITE SIGNAL / 01</p><h1>ORBİT</h1><p>Elementlər birləşir<span className="orbit-launch-dots" aria-hidden="true">...</span></p></div>
    <div className="orbit-launch-progress" aria-hidden="true"><span /></div>
  </div>;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/voice" component={Home} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppChrome() {
  const { resolvedTheme } = useTheme();
  const routerBase =
    import.meta.env.BASE_URL === "/"
      ? ""
      : import.meta.env.BASE_URL.replace(/\/$/, "");

  return <>
    <OrbitLaunchScreen />
    <PwaInstallButton />
    <Toaster richColors closeButton theme={resolvedTheme} />
    <TooltipProvider>
      <WouterRouter base={routerBase}>
        <Router />
      </WouterRouter>
    </TooltipProvider>
  </>;
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark" switchable>
        <AppChrome />
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
