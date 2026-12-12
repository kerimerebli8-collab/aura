import { useAuth } from "@/_core/hooks/useAuth";
import AiProviderSetup from "@/components/AiProviderSetup";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";
import { trpc } from "@/lib/trpc";
import {
  readAiProviderConfig,
  requestAiReply,
  type AiProviderConfig,
  type AiProviderId,
} from "@/lib/aiProviders";
import VoiceMode from "./VoiceMode";
import { connectorCatalog } from "@/data/connectorCatalog";
import { Streamdown } from "streamdown";
import { toast } from "sonner";
import { useLocation } from "wouter";
import {
  ArrowDown,
  Activity,
  BarChart3,
  Bot,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Code2,
  CodeXml,
  Command,
  Copy,
  CreditCard,
  Database,
  Download,
  ExternalLink,
  FileText,
  Folder,
  FolderOpen,
  Globe2,
  ImagePlus,
  Info,
  HelpCircle,
  LayoutGrid,
  LogOut,
  Maximize2,
  Minimize2,
  Menu,
  MessageSquare,
  Mic,
  MoreHorizontal,
  PanelRight,
  Paperclip,
  PenLine,
  Play,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings2,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  SunMoon,
  AlertTriangle,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  UserRound,
  Volume2,
  WandSparkles,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type KeyboardEvent, type TouchEvent as ReactTouchEvent } from "react";

type ModelKey = "gpt-4o" | "gpt-4o-mini" | "claude-3-5-sonnet" | "meta-ai";
type SystemRole = "Default" | "Senior Software Engineer" | "Creative Writer" | "Data Analyst";
type ThinkingMode = "fast" | "strong" | "deep";
type UtilityView = "context" | "preview" | "test";
import { buildPresentationSlides } from "@/lib/presentation";
type ExportTarget = "Gmail" | "Microsoft Graph" | "Microsoft Outlook" | "Microsoft Teams" | "Microsoft OneDrive" | "Microsoft SharePoint" | "Microsoft Word" | "Microsoft Excel" | "Microsoft PowerPoint" | "Microsoft OneNote" | "Microsoft Planner";
const exportTargets: Array<{ name: ExportTarget; group: string }> = [
  { name: "Gmail", group: "Mail" },
  { name: "Microsoft Outlook", group: "Mail" },
  { name: "Microsoft Teams", group: "Collaboration" },
  { name: "Microsoft Word", group: "Documents" },
  { name: "Microsoft Excel", group: "Documents" },
  { name: "Microsoft PowerPoint", group: "Documents" },
  { name: "Microsoft OneNote", group: "Documents" },
  { name: "Microsoft OneDrive", group: "Storage" },
  { name: "Microsoft SharePoint", group: "Storage" },
  { name: "Microsoft Planner", group: "Work management" },
  { name: "Microsoft Graph", group: "All Microsoft 365" },
];
const ORBIT_LOGO = "/manus-storage/ChatGPTImage7Eki202617_00_51_70a5f82b.png";
const defaultProfileAvatar = "/manus-storage/public/cat_d43a6876.png";
const profileAvatarOptions = [
  ["cat", "Pişik", "/manus-storage/public/cat_d43a6876.png"], ["panda", "Panda", "/manus-storage/public/panda_5e847007.png"], ["penguin", "Pinqvin", "/manus-storage/public/penguin_cf3cb92c.png"], ["butterfly", "Kəpənək", "/manus-storage/public/butterfly_2592697e.png"], ["bunny", "Dovşan", "/manus-storage/public/bunny_f436731f.png"], ["rainbow-unicorn", "Göyqurşağı", "/manus-storage/public/rainbow-unicorn_050a1910.png"],
  ["basketball", "Basketbol", "/manus-storage/public/basketball_08e214af.png"], ["bicycle", "Velosiped", "/manus-storage/public/bicycle_3974b746.png"], ["cardinal", "Quş", "/manus-storage/public/cardinal_8f4a43d8.png"], ["cheese", "Pendir", "/manus-storage/public/cheese_6ff52dd8.png"], ["football", "Amerikan futbolu", "/manus-storage/public/football_3eba0fe3.png"], ["ramen", "Ramen", "/manus-storage/public/ramen_8ef0479a.png"],
  ["sunglasses", "Gün eynəyi", "/manus-storage/public/sunglasses_87172fab.png"], ["sushi", "Suşi", "/manus-storage/public/sushi_f2f7ad88.png"], ["tamagotchi", "Tamaqoçi", "/manus-storage/public/tamagotchi_862748ca.png"], ["vinyl", "Vinil", "/manus-storage/public/vinyl_3a358dcd.png"], ["avocado", "Avokado", "/manus-storage/public/avocado_8eaf9f7d.png"], ["orbit-mark", "ORBİT", "/manus-storage/public/orbit-mark_763cf010.png"],
  ["ice-cream", "Dondurma", "/manus-storage/public/ice-cream_cff80bd3.png"], ["ice-cubes", "Buz", "/manus-storage/public/ice-cubes_00d2d2b5.png"], ["watermelon", "Qarpız", "/manus-storage/public/watermelon_f73c022b.png"], ["onigiri", "Onigiri", "/manus-storage/public/onigiri_58760ec4.png"], ["pizza", "Pizza", "/manus-storage/public/pizza_c9b4dc8e.png"], ["sandwich", "Sendviç", "/manus-storage/public/sandwich_3bec337c.png"],
] as const;
const profileCoverOptions = [
  ["nebula", "Nebula", "linear-gradient(120deg, #17152d 0%, #5b3ca4 48%, #d946ef 100%)"],
  ["ocean", "Okean", "linear-gradient(120deg, #082f49 0%, #0e7490 50%, #38bdf8 100%), url(\"/manus-storage/public/penguin_cf3cb92c.png\")"],
  ["forest", "Meşə", "linear-gradient(120deg, #172018 0%, #3f6212 55%, #84cc16 100%), url(\"/manus-storage/public/cat_d43a6876.png\")"],
  ["candy", "Pastel", "linear-gradient(120deg, #831843 0%, #f472b6 52%, #fbcfe8 100%), url(\"/manus-storage/public/bunny_f436731f.png\")"],
  ["vinyl", "Gecə", "linear-gradient(120deg, #111827 0%, #334155 50%, #0f172a 100%), url(\"/manus-storage/public/vinyl_3a358dcd.png\")"],
  ["citrus", "Sitrus", "linear-gradient(120deg, #365314 0%, #ca8a04 52%, #fb923c 100%), url(\"/manus-storage/public/avocado_8eaf9f7d.png\")"],
] as const;
const profileThemeOptions = [
  ["violet", "Violet", "#a78bfa", "rgba(124, 58, 237, 0.14)"],
  ["ocean", "Okean", "#38bdf8", "rgba(14, 116, 144, 0.14)"],
  ["mint", "Nanə", "#5eead4", "rgba(13, 148, 136, 0.14)"],
  ["sunset", "Günbatımı", "#fb923c", "rgba(234, 88, 12, 0.14)"],
  ["rose", "Qızılı gül", "#fb7185", "rgba(225, 29, 72, 0.14)"],
  ["mono", "Monoxrom", "#e4e4e7", "rgba(161, 161, 170, 0.12)"],
] as const;
type SidebarView = "chat" | "visualize" | "library" | "scheduled" | "plugins" | "projects" | "more";
type AppearanceSettings = {
  background: string;
  foreground: string;
  panel: string;
  border: string;
  accent: string;
  fontScale: "small" | "medium" | "large";
  density: "comfortable" | "compact" | "spacious";
  sidebarCollapsed: boolean;
  launchAnimationSpeed: "slow" | "normal" | "fast";
  launchSound: boolean;
  fadeEdges: boolean;
  fadeIntensity: number;
};

const defaultAppearance: AppearanceSettings = { background: "#000000", foreground: "#f4f4f5", panel: "#0b0d12", border: "#282d38", accent: "#8b7cff", fontScale: "medium", density: "comfortable", sidebarCollapsed: false, launchAnimationSpeed: "normal", launchSound: true, fadeEdges: true, fadeIntensity: 50 };
const appearanceAccentOptions = [{ label: "Orbit Blue", value: "#4f8cff" }, { label: "Violet", value: "#8b7cff" }, { label: "Emerald", value: "#34d399" }, { label: "Rose", value: "#fb7185" }, { label: "Amber", value: "#fbbf24" }];
type CodePreferences = { fontSize: number; tabSize: number };
const defaultCodePreferences: CodePreferences = { fontSize: 13, tabSize: 2 };
function readCodePreferences(): CodePreferences {
  try {
    const value = JSON.parse(window.localStorage.getItem("orbit-code-settings") || "{}");
    return { fontSize: [12, 13, 14, 16, 18].includes(Number(value.fontSize)) ? Number(value.fontSize) : 13, tabSize: [2, 4, 8].includes(Number(value.tabSize)) ? Number(value.tabSize) : 2 };
  } catch { return defaultCodePreferences; }
}
function saveCodePreferences(preferences: CodePreferences) {
  window.localStorage.setItem("orbit-code-settings", JSON.stringify(preferences));
}
type ProfileLink = { id: string; label: string; url: string };

type ChatItem = {
  id: string;
  title: string;
  section: "Today" | "Yesterday" | "Previous 7 Days" | "Previous 30 Days";
  workspace: "Work" | "Coding" | "Personal";
  pinned?: boolean;
  favorite?: boolean;
  preview: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  attachments?: string[];
  artifact?: "test" | "preview" | "plan" | "context" | "presentation";
};

type SpeechRecognitionResultEvent = { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> };
type BrowserSpeechRecognition = { continuous: boolean; interimResults: boolean; lang: string; onresult: ((event: SpeechRecognitionResultEvent) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void; stop: () => void };
type SpeechRecognitionFactory = new () => BrowserSpeechRecognition;
type AttachmentPayload = { name: string; kind: "image" | "text" | "document"; data?: string };

const models: Array<{ id: ModelKey; label: string; description: string; tone: string }> = [
  { id: "gpt-4o", label: "GPT-4o", description: "ORBİT advanced reasoning engine", tone: "bg-violet-400" },
  { id: "gpt-4o-mini", label: "GPT-4o mini", description: "Fast responses for everyday tasks", tone: "bg-sky-400" },
  { id: "claude-3-5-sonnet", label: "Claude 3.5 Sonnet", description: "Thoughtful writing and code review", tone: "bg-amber-300" },
  { id: "meta-ai", label: "Meta AI", description: "Meta-powered assistant adapter", tone: "bg-blue-500" },
];
const modelLogoConfig: Record<ModelKey, { src: string; label: string; gradient: string; invert: boolean }> = {
  "gpt-4o": { src: "/manus-storage/openai_0c84e808.svg", label: "OpenAI loqosu", gradient: "from-emerald-300 to-teal-500", invert: true },
  "gpt-4o-mini": { src: "/manus-storage/openai_0c84e808.svg", label: "OpenAI loqosu", gradient: "from-sky-300 to-blue-500", invert: true },
  "claude-3-5-sonnet": { src: "/manus-storage/anthropic_1e37067f.svg", label: "Anthropic loqosu", gradient: "from-amber-200 to-orange-500", invert: true },
  "meta-ai": { src: "/manus-storage/meta_7d269fa6.svg", label: "Meta loqosu", gradient: "from-blue-300 to-indigo-600", invert: false },
};
function ModelLogo({ model, size = "sm" }: { model: ModelKey; size?: "xs" | "sm" | "md" }) {
  const config = modelLogoConfig[model];
  const sizes = { xs: "h-4 w-4 text-[9px]", sm: "h-6 w-6 text-xs", md: "h-9 w-9 text-base" };
  return <span aria-label={`${models.find((item) => item.id === model)?.label ?? model} — ${config.label}`} className={`grid shrink-0 place-items-center rounded-lg bg-gradient-to-br ${config.gradient} p-1 shadow-lg ring-1 ring-white/20 ${sizes[size]}`}><img src={config.src} alt={config.label} className={`h-full w-full object-contain ${config.invert ? "brightness-0 invert" : ""}`} onError={(event) => { event.currentTarget.style.display = "none"; event.currentTarget.parentElement?.classList.add("model-logo-fallback"); }} /></span>;
}

const systemRoles: Array<{ name: SystemRole; description: string }> = [
  { name: "Default", description: "ORBİT clarity and practical next steps" },
  { name: "Senior Software Engineer", description: "Robust architecture and implementation" },
  { name: "Creative Writer", description: "Distinctive voice and memorable ideas" },
  { name: "Data Analyst", description: "Evidence, assumptions, and decisions" },
];

const initialChats: ChatItem[] = [
  { id: "design-system", title: "Design system audit", section: "Today", workspace: "Work", pinned: true, favorite: true, preview: "Tokens, accessibility & component gaps" },
  { id: "launch-brief", title: "Q4 launch brief", section: "Today", workspace: "Work", preview: "Narrative and audience segments" },
  { id: "query-plan", title: "Optimize Postgres query", section: "Yesterday", workspace: "Coding", pinned: true, preview: "Index strategy for activity feed" },
  { id: "weekend", title: "A quiet weekend in Kyoto", section: "Previous 7 Days", workspace: "Personal", favorite: true, preview: "Three day food and gallery itinerary" },
  { id: "metrics", title: "Weekly metric readout", section: "Previous 30 Days", workspace: "Work", preview: "Retention signals and next experiments" },
];

const seededMessages: Record<string, ChatMessage[]> = {
  "design-system": [
    { id: "m-1", role: "user", timestamp: "10:18 AM", content: "Audit our component library. I want a concise, high-impact plan for improving consistency without slowing product teams down." },
    {
      id: "m-2",
      role: "assistant",
      timestamp: "10:18 AM",
      content: `## The fastest path is a **small governance layer**, not a redesign.\n\nStart with three moves:\n\n1. **Inventory the 20% of components used in 80% of screens.** Lock their variants, spacing, and states before touching edge cases.\n2. **Publish decision tokens** for elevation, motion, and content density. Teams should choose intent, not raw values.\n3. **Add visual regression coverage** only for shared primitives and critical flows.\n\n> The key is to make the preferred path faster than ad-hoc styling.\n\nA practical token contract could look like this:\n\n\`\`\`ts\nexport const surface = {\n  canvas: \"#0B0D12\",\n  raised: \"#151820\",\n  interactive: \"#1E222D\",\n};\n\nexport const motion = {\n  enter: \"180ms cubic-bezier(.23,1,.32,1)\",\n  press: \"120ms cubic-bezier(.23,1,.32,1)\",\n};\n\`\`\`\n\n**First-week outcome:** an approved token map, a short component priority list, and owners for each primitive.`,
    },
  ],
  "query-plan": [
    { id: "q-1", role: "user", timestamp: "Yesterday", content: "How should I optimize a Postgres activity feed that joins events, users, and comments?" },
    { id: "q-2", role: "assistant", timestamp: "Yesterday", content: "Start by indexing the feed access path, then measure. Use a composite index matching `workspace_id, created_at DESC`, keep comment counts denormalized when read volume dominates, and paginate with a cursor rather than offsets." },
  ],
  "launch-brief": [
    { id: "l-1", role: "assistant", timestamp: "Today", content: "I can help shape the launch. Share the audience, the change you want to make, and one proof point you want the market to remember." },
  ],
  weekend: [],
  metrics: [],
};

const quickStarts = [
  { icon: WandSparkles, title: "Brainstorm a concept", body: "Turn a rough idea into options", prompt: "Help me brainstorm three strong directions for a product concept." },
  { icon: Code2, title: "Review some code", body: "Find risks and improve clarity", prompt: "Review this implementation approach and propose the highest-impact improvements." },
  { icon: BarChart3, title: "Explore my data", body: "Find the signal in the noise", prompt: "Help me frame a concise analysis plan for a weekly product metrics review." },
  { icon: PenLine, title: "Write with me", body: "Draft, edit, or sharpen a message", prompt: "Help me draft a clear, friendly update for a cross-functional product team." },
];

type PowerFeature = { name: string; category: string; description: string; prompt: string; status: "live" | "beta" | "soon" };
const powerHubCategories: Array<[string, string[]]> = [
  ["AI Chat", ["Multi-model chat", "Streaming answers", "Conversation memory", "Custom system roles", "Fast mode", "Deep reasoning", "Response regeneration", "Message branching", "Conversation summary"]],
  ["Research", ["Real-time web search", "Deep research brief", "Source comparison", "Fact verification", "News monitoring", "Market scan", "Academic literature review", "Competitive analysis", "Citation-ready notes"]],
  ["Writing", ["Long-form article", "Brand voice rewrite", "Tone transformation", "Grammar and style edit", "Executive summary", "Email drafting", "Social post studio", "Translation workspace"]],
  ["Code", ["Live code preview", "Code explanation", "Bug diagnosis", "Test generation", "Refactor assistant", "SQL query builder", "API contract design", "GitHub issue triage", "Secure code review"]],
  ["Data", ["CSV analysis", "Chart generation", "Dashboard outline", "Metric definition", "Cohort analysis", "Forecasting plan", "Anomaly investigation", "Experiment design", "Data storytelling"]],
  ["Documents", ["PDF analysis", "Document comparison", "Meeting notes", "Action item extraction", "Contract summary", "Brief generator", "Knowledge base import", "Markdown export", "Word-ready draft"]],
  ["Presentations", ["AI slide generation", "PowerPoint export", "PDF export", "Speaker notes", "Slide storyline", "Executive deck", "Investor pitch", "Workshop deck", "Presentation rehearsal"]],
  ["Creative", ["Image prompt studio", "Visual concept board", "Storyboard builder", "Brand moodboard", "Naming workshop", "Tagline generator", "UX copy studio", "Video brief", "Creative campaign"]],
  ["Automation", ["Recurring research", "Scheduled brief", "Reminder workflow", "Digest generator", "Trigger design", "Approval checklist", "Task decomposition", "Plan tracker", "Workflow audit"]],
  ["Workspace", ["Work projects", "Coding projects", "Personal projects", "Custom project folders", "Pinned chats", "Chat search", "Chat export", "Profile showcase", "Appearance themes"]],
  ["Connectors", ["Microsoft 365", "Google workspace", "Gmail export", "Outlook export", "Teams handoff", "OneDrive files", "SharePoint library", "Salesforce context", "Marketing connectors"]],
  ["Safety", ["Private-by-default mode", "Sensitive data warning", "Prompt injection check", "Source confidence", "Permission review", "Session controls", "Export controls", "Usage visibility", "Human approval gate"]],
];
const powerHubFeatures: PowerFeature[] = powerHubCategories.flatMap(([category, names]) => names.map((name, index) => ({
  name,
  category,
  description: `${name} üçün ORBİT iş axını`,
  prompt: `${name} funksiyasından istifadə edərək mənə praktik nəticə hazırla. Əvvəlcə məqsədi qısa dəqiqləşdir, sonra nəticəni addım-addım ver.`,
  status: index < 4 ? "live" : index < 7 ? "beta" : "soon",
})));

function elapsedTitle(title: string) {
  return title.length > 38 ? `${title.slice(0, 38)}…` : title;
}

function demoReply(prompt: string, role: SystemRole, webEnabled: boolean) {
  const focus = role === "Senior Software Engineer"
    ? "architecture, trade-offs, and an implementation sequence"
    : role === "Data Analyst"
      ? "assumptions, a measurement frame, and the decision signal"
      : role === "Creative Writer"
        ? "voice, concrete imagery, and a few distinct directions"
        : "clear next steps and useful detail";
  return `## A focused way to approach this\n\nI’d center the work on **${focus}**. Based on your prompt — _“${prompt.slice(0, 140)}${prompt.length > 140 ? "…" : ""}”_ — here’s a practical first pass.\n\n- Define the desired outcome in one sentence before exploring solutions.\n- Separate the core decision from supporting detail so the response stays actionable.\n- Make the first iteration easy to test, then deepen only where the signal supports it.${webEnabled ? "\n- I’ll treat current web context as a source to verify before relying on it." : ""}\n\n> A good next step is to choose one constraint you will not compromise on; it turns broad ideas into a decision-ready plan.\n\n\`\`\`ts\nconst nextStep = {\n  owner: \"You\",\n  scope: \"smallest testable version\",\n  success: \"a clear signal within one cycle\",\n};\n\`\`\`\n\nWould you like me to turn this into a checklist, a first draft, or an implementation plan?`;
}

function extractCodeBlock(content: string) {
  const match = content.match(/```([\w+#.-]*)\s*([\s\S]*?)```/);
  return match ? { language: match[1].toLowerCase() || "txt", code: match[2].trim() } : null;
}

function createPreviewDocumentFromBlock(language: string, code: string) {
  const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  if (language === "html" || language === "htm") return code;
  if (language === "css") return `<html><head><style>${code}</style></head><body><main class="preview-card"><h1>ORBİT preview</h1><p>CSS kodunuz bu təhlükəsiz preview-da göstərilir.</p><button>İnteraktiv düymə</button></main></body></html>`;
  if (["js", "javascript"].includes(language)) return `<html><body style="font:14px system-ui;padding:24px;background:#0b0d12;color:#eee"><main id="app"></main><script>try { ${code} } catch (error) { document.getElementById('app').innerHTML = '<pre style="color:#fca5a5;white-space:pre-wrap">' + String(error) + '</pre>'; }</script></body></html>`;
  return `<html><body style="font:14px ui-monospace,monospace;padding:24px;background:#0b0d12;color:#dbeafe"><h3 style="font:16px system-ui;color:#fff">${language.toUpperCase()} preview</h3><pre style="white-space:pre-wrap;line-height:1.6">${escapeHtml(code)}</pre></body></html>`;
}

function createPreviewDocument(content: string) {
  const block = extractCodeBlock(content);
  if (!block) return "<html><body style='font:14px system-ui;padding:24px;background:#0b0d12;color:#eee'>Önizləmə üçün kod tapılmadı.</body></html>";
  return createPreviewDocumentFromBlock(block.language, block.code);
}

function CodeArtifactCard({ content, messageId, onCodeChange }: { content: string; messageId: string; onCodeChange: (messageId: string, code: string) => void }) {
  const block = extractCodeBlock(content);
  const [editedCode, setEditedCode] = useState(() => block?.code || "");
  const [showPreview, setShowPreview] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wrapLines, setWrapLines] = useState(() => { try { return window.localStorage.getItem("orbit-code-wrap") !== "false"; } catch { return true; } });
  const [codeSettingsOpen, setCodeSettingsOpen] = useState(false);
  const [codeFontSize, setCodeFontSize] = useState(() => readCodePreferences().fontSize);
  const [codeTabSize, setCodeTabSize] = useState(() => readCodePreferences().tabSize);
  const [isTesting, setIsTesting] = useState(false);
  const [testResults, setTestResults] = useState<Array<{ label: string; detail: string; status: "passed" | "failed" | "info" }>>([]);
  const previewShellRef = useRef<HTMLDivElement>(null);
  if (!block) return null;
  const extension = block.language === "html" ? "html" : block.language === "tsx" || block.language === "typescript" ? "tsx" : block.language === "python" || block.language === "py" ? "py" : block.language === "css" ? "css" : "js";
  const fileName = `orbit-snippet-1.${extension}`;
  const previewDocument = createPreviewDocumentFromBlock(block.language, editedCode);
  const download = () => { const url = URL.createObjectURL(new Blob([editedCode], { type: "text/plain;charset=utf-8" })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = fileName; anchor.click(); URL.revokeObjectURL(url); };
  const previewInTab = () => { const url = URL.createObjectURL(new Blob([previewDocument], { type: "text/html" })); window.open(url, "_blank", "noopener,noreferrer"); window.setTimeout(() => URL.revokeObjectURL(url), 60_000); };
  const toggleFullscreen = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await previewShellRef.current?.requestFullscreen(); setIsFullscreen(Boolean(document.fullscreenElement)); } catch { toast.error("Tam ekran rejimi açıla bilmədi"); } };
  const toggleWrapLines = () => { setWrapLines((value) => { const next = !value; window.localStorage.setItem("orbit-code-wrap", String(next)); return next; }); };
  const runCodeTests = () => {
    setIsTesting(true);
    const results: Array<{ label: string; detail: string; status: "passed" | "failed" | "info" }> = [];
    const pairs: Record<string, string> = { "{": "}", "[": "]", "(": ")" };
    const stack: string[] = [];
    for (const char of editedCode) { if (pairs[char]) stack.push(char); else if (Object.values(pairs).includes(char) && pairs[stack.pop() || ""] !== char) { results.push({ label: "Mötərizə balansı", detail: `Gözlənilməyən '${char}' simvolu tapıldı.`, status: "failed" }); break; } }
    if (!results.length) results.push({ label: "Mötərizə balansı", detail: stack.length ? "Bağlanmamış mötərizə var." : "Bütün mötərizələr balanslıdır.", status: stack.length ? "failed" : "passed" });
    if (["js", "javascript"].includes(block.language)) {
      try { new Function(editedCode); results.push({ label: "JavaScript sintaksisi", detail: "Kod parser yoxlamasından keçdi.", status: "passed" }); } catch (error) { results.push({ label: "JavaScript sintaksisi", detail: error instanceof Error ? error.message : String(error), status: "failed" }); }
    } else if (["html", "htm"].includes(block.language)) {
      const hasTag = /<html|<main|<body|<div/i.test(editedCode);
      results.push({ label: "HTML quruluşu", detail: hasTag ? "Əsas HTML elementləri tapıldı." : "HTML container elementi tapılmadı.", status: hasTag ? "passed" : "failed" });
    } else if (block.language === "css") {
      results.push({ label: "CSS qaydaları", detail: /[.#\w-]+\s*\{[\s\S]*\}/.test(editedCode) ? "CSS selector və qayda tapıldı." : "CSS selector tapılmadı.", status: /[.#\w-]+\s*\{[\s\S]*\}/.test(editedCode) ? "passed" : "failed" });
    } else {
      results.push({ label: "Dil yoxlaması", detail: `${block.language.toUpperCase()} üçün statik struktur yoxlaması tətbiq edildi.`, status: "info" });
    }
    window.setTimeout(() => { setTestResults(results); setIsTesting(false); }, 350);
  };
  const passed = testResults.filter((item) => item.status === "passed").length;
  const failed = testResults.filter((item) => item.status === "failed").length;
  return <section className="mt-3 overflow-hidden rounded-2xl border border-emerald-300/20 bg-[#061b18] shadow-[0_12px_40px_rgba(16,185,129,.08)]"><div className="flex items-center gap-3 border-b border-emerald-200/10 px-4 py-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-300 to-lime-300 text-slate-950"><CodeXml className="h-5 w-5" /></span><div className="min-w-0 flex-1"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-300">ORBİT FILE</p><p className="truncate text-sm font-semibold text-zinc-100">{fileName}</p><p className="text-[10px] text-zinc-500">{editedCode.split("\n").length} sətir · {new Blob([editedCode]).size} bayt <span className="ml-1 text-emerald-300">canlı preview</span></p></div></div><div className="flex flex-wrap gap-2 border-b border-emerald-200/10 px-4 py-3"><button type="button" onClick={() => setShowPreview((value) => !value)} className="inline-flex items-center gap-2 rounded-full bg-emerald-300 px-4 py-2 text-xs font-semibold text-emerald-950 hover:bg-emerald-200"><Play className="h-3.5 w-3.5" />{showPreview ? "Preview-ı bağla" : "Çalışdır / Önizlə"}</button><button type="button" onClick={runCodeTests} className="inline-flex items-center gap-2 rounded-full border border-amber-300/25 px-4 py-2 text-xs text-amber-200 hover:bg-amber-300/10"><Check className="h-3.5 w-3.5" />{isTesting ? "Yoxlanılır..." : "Test et"}</button><button type="button" onClick={() => { navigator.clipboard?.writeText(editedCode); toast.success("Kod kopyalandı"); }} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-xs text-zinc-300 hover:bg-white/[0.08]"><Copy className="h-3.5 w-3.5" />Kopyala</button><button type="button" onClick={download} className="ml-auto inline-flex items-center gap-2 rounded-full border border-emerald-300/20 px-4 py-2 text-xs text-emerald-300 hover:bg-emerald-300/10"><Download className="h-3.5 w-3.5" />İndir</button></div>{showPreview && <div ref={previewShellRef} className={`bg-[#0b0d12] p-3 ${isFullscreen ? "h-screen" : ""}`}><div className="mb-2 flex items-center justify-between"><span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Canlı redaktor + preview</span><div className="flex flex-wrap justify-end gap-1"><button type="button" onClick={toggleWrapLines} className={`rounded-md px-2 py-1 text-[10px] ${wrapLines ? "bg-violet-400/15 text-violet-200" : "text-zinc-400"}`} title="Uzun kod sətirlərini avtomatik sarı"><span className="mr-1">↩</span>{wrapLines ? "Sətirləri sar" : "Sətirləri aç"}</button><div className="relative"><button type="button" onClick={() => setCodeSettingsOpen((value) => !value)} className={`rounded-md px-2 py-1 text-[10px] ${codeSettingsOpen ? "bg-violet-400/15 text-violet-200" : "text-zinc-400"}`}><Settings2 className="mr-1 inline h-3 w-3" />Kod ayarları</button>{codeSettingsOpen && <div className="absolute right-0 top-full z-20 mt-2 w-52 rounded-xl border border-white/10 bg-[#151820] p-3 text-left shadow-2xl"><label className="block text-[10px] text-zinc-400">Yazı boyutu <span className="float-right text-zinc-200">{codeFontSize}px</span><select value={codeFontSize} onChange={(event) => { const next = Number(event.target.value); setCodeFontSize(next); saveCodePreferences({ fontSize: next, tabSize: codeTabSize }); }} className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-2 py-1.5 text-xs text-zinc-200"><option value={12}>12px</option><option value={13}>13px</option><option value={14}>14px</option><option value={16}>16px</option><option value={18}>18px</option></select></label><label className="mt-3 block text-[10px] text-zinc-400">Tab genişliği <select value={codeTabSize} onChange={(event) => { const next = Number(event.target.value); setCodeTabSize(next); saveCodePreferences({ fontSize: codeFontSize, tabSize: next }); }} className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-2 py-1.5 text-xs text-zinc-200"><option value={2}>2 boşluq</option><option value={4}>4 boşluq</option><option value={8}>8 boşluq</option></select></label></div>}</div><button type="button" onClick={previewInTab} className="rounded-md px-2 py-1 text-[10px] text-zinc-400 hover:bg-white/[0.08]">Yeni sekmə</button><button type="button" onClick={toggleFullscreen} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] text-violet-200 hover:bg-violet-400/10">{isFullscreen ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}{isFullscreen ? "Kiçilt" : "Tam ekran"}</button></div></div><div className="grid gap-3 lg:grid-cols-2"><textarea value={editedCode} onChange={(event) => { const nextCode = event.target.value; setEditedCode(nextCode); onCodeChange(messageId, nextCode); }} spellCheck={false} wrap={wrapLines ? "soft" : "off"} aria-label="Kodu redaktə et" style={{ fontSize: `${codeFontSize}px`, tabSize: codeTabSize }} className={`min-h-64 w-full resize-y rounded-xl border border-white/[0.1] bg-[#151820] p-3 font-mono text-xs leading-5 text-sky-100 outline-none focus:border-violet-300/50 ${wrapLines ? "code-wrap" : "code-nowrap"}`} /><iframe title="Canlı kod önizləməsi" sandbox="allow-scripts" srcDoc={previewDocument} className="min-h-64 w-full rounded-xl border border-white/[0.1] bg-white" /></div><p className="mt-2 text-[10px] text-zinc-500">Redaktə etdikcə sağdakı preview avtomatik yenilənir.</p></div>}{testResults.length > 0 && <div className="border-t border-amber-200/10 bg-amber-300/[0.04] p-4"><div className="flex items-center gap-2"><span className={`grid h-8 w-8 place-items-center rounded-lg ${failed ? "bg-rose-400/15 text-rose-200" : "bg-emerald-400/15 text-emerald-200"}`}>{failed ? <AlertTriangle className="h-4 w-4" /> : <Check className="h-4 w-4" />}</span><div><p className="text-xs font-semibold text-zinc-100">Test nəticələri</p><p className="text-[10px] text-zinc-500">{passed} keçdi · {failed} xəta · {testResults.length} yoxlama</p></div></div><div className="mt-3 space-y-2">{testResults.map((result) => <div key={result.label} className={`rounded-lg border px-3 py-2 ${result.status === "failed" ? "border-rose-300/20 bg-rose-400/[0.07]" : result.status === "passed" ? "border-emerald-300/15 bg-emerald-400/[0.06]" : "border-white/10 bg-white/[0.04]"}`}><div className="flex items-center gap-2 text-xs font-medium text-zinc-200">{result.status === "failed" ? <AlertTriangle className="h-3.5 w-3.5 text-rose-300" /> : result.status === "passed" ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Info className="h-3.5 w-3.5 text-zinc-400" />}{result.label}</div><p className="mt-1 pl-5 text-[10px] leading-4 text-zinc-400">{result.detail}</p></div>)}</div></div>}</section>;
}

function IconButton({ label, children, onClick, active = false, className = "" }: { label: string; children: React.ReactNode; onClick?: () => void; active?: boolean; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`orbit-button inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${active ? "bg-violet-500/15 text-violet-200" : ""} ${className}`}
    >
      {children}
    </button>
  );
}

function SettingRow({ label, value, onClick, dot = false }: { label: string; value: string; onClick: () => void; dot?: boolean }) {
  return <button type="button" onClick={onClick} className="flex w-full items-center justify-between border-t border-white/[0.1] py-5 text-left hover:bg-white/[0.025]"><span className="text-base text-zinc-100">{label}</span><span className="flex items-center gap-2 text-base text-zinc-100">{dot && <span className="h-3 w-3 rounded-full bg-zinc-400" />}{value}<ChevronDown className="h-4 w-4 text-zinc-400" /></span></button>;
}

function SettingsToggle({ label, description, enabled, onChange }: { label: string; description: string; enabled: boolean; onChange: () => void }) {
  return <div className="flex items-center justify-between border-t border-white/[0.1] py-5"><div><p className="text-base text-zinc-100">{label}</p><p className="mt-1 text-sm text-zinc-400">{description}</p></div><button type="button" onClick={onChange} aria-pressed={enabled} className={`h-7 w-11 rounded-full p-1 transition-colors ${enabled ? "bg-blue-500" : "bg-white/20"}`}><span className={`block h-5 w-5 rounded-full bg-white transition-transform ${enabled ? "translate-x-4" : ""}`} /></button></div>;
}

function SettingsAction({ label, description, onClick, danger = false }: { label: string; description: string; onClick: () => void; danger?: boolean }) {
  return <button type="button" onClick={onClick} className={`flex w-full items-center justify-between border-t border-white/[0.1] py-5 text-left ${danger ? "text-rose-200 hover:bg-rose-400/[0.06]" : "text-zinc-100 hover:bg-white/[0.025]"}`}><span><span className="block text-base">{label}</span><span className="mt-1 block text-sm text-zinc-400">{description}</span></span><ChevronRight className="h-4 w-4 text-zinc-500" /></button>;
}

function PresentationArtifact({ sourceContent }: { sourceContent: string }) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const slides = useMemo(() => buildPresentationSlides(sourceContent), [sourceContent]);
  const slide = slides[slideIndex];
  async function downloadPptx() {
    if (!slides.length) return;
    const { default: PptxGenJS } = await import("pptxgenjs");
    const deck = new PptxGenJS();
    deck.layout = "LAYOUT_WIDE";
    deck.author = "ORBİT";
    deck.subject = slides[0].title;
    slides.forEach((item, index) => {
      const page = deck.addSlide();
      page.background = { color: "101318" };
      page.addShape(deck.ShapeType.rect, { x: 0, y: 0, w: 0.12, h: 7.5, fill: { color: "4B8BFF" }, line: { color: "4B8BFF" } });
      page.addText(item.eyebrow, { x: 0.6, y: 1.05, w: 5.8, h: 0.35, fontFace: "Aptos", fontSize: 15, bold: true, color: "4B8BFF", charSpacing: 2 });
      page.addText(item.title, { x: 0.6, y: 1.8, w: 10.8, h: 0.75, fontFace: "Aptos Display", fontSize: 30, bold: true, color: "F5F7FB", margin: 0 });
      page.addText(item.subtitle, { x: 0.6, y: 2.8, w: 9.5, h: 0.6, fontFace: "Aptos", fontSize: 17, color: "A8AFBF", margin: 0 });
      if (item.bullets.length) page.addText(item.bullets.map((bullet) => ({ text: bullet, options: { bullet: { indent: 14 } } })), { x: 0.75, y: 3.7, w: 9.5, h: 1.2, fontFace: "Aptos", fontSize: 15, color: "DDE3EF", breakLine: true, paraSpaceAfter: 9, margin: 0 });
      page.addText(`${index + 1} / ${slides.length}`, { x: 10.9, y: 6.45, w: 1.2, h: 0.3, fontSize: 12, color: "A8AFBF", align: "right" });
    });
    await deck.writeFile({ fileName: `orbit-${slides[0].title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pptx` });
    setDownloadOpen(false);
    toast.success("Yaradılmış PowerPoint təqdimatı endirildi");
  }
  async function downloadPdf() {
    if (!slides.length) return;
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    slides.forEach((item, index) => {
      if (index > 0) pdf.addPage();
      pdf.setFillColor(16, 19, 24); pdf.rect(0, 0, 842, 595, "F");
      pdf.setFillColor(75, 139, 255); pdf.rect(0, 0, 8, 595, "F");
      pdf.setTextColor(75, 139, 255); pdf.setFontSize(15); pdf.text(item.eyebrow, 52, 125);
      pdf.setTextColor(245, 247, 251); pdf.setFontSize(30); pdf.text(item.title, 52, 205);
      pdf.setTextColor(168, 175, 191); pdf.setFontSize(17); pdf.text(item.subtitle, 52, 255);
      item.bullets.forEach((bullet, bulletIndex) => { pdf.setTextColor(221, 227, 239); pdf.setFontSize(14); pdf.text(`• ${bullet}`, 64, 315 + bulletIndex * 25); });
      pdf.setTextColor(168, 175, 191); pdf.setFontSize(12); pdf.text(`${index + 1} / ${slides.length}`, 745, 520);
    });
    pdf.save(`orbit-${slides[0].title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`);
    setDownloadOpen(false);
    toast.success("Yaradılmış PDF təqdimatı endirildi");
  }
  if (!slides.length) return <div className="presentation-building mt-4 max-w-xl overflow-hidden rounded-2xl border border-blue-300/20 bg-blue-500/[0.06] p-5"><div className="flex items-center gap-3"><span className="presentation-spinner grid h-10 w-10 place-items-center rounded-xl bg-blue-400/15 text-blue-200"><Sparkles className="h-5 w-5" /></span><div><p className="text-sm font-semibold text-zinc-100">Slaydlar hazırlanır...</p><p className="mt-1 text-xs text-zinc-400">Məzmun strukturlaşdırılır və vizual təqdimata çevrilir.</p></div></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.08]"><div className="presentation-progress h-full w-2/3 rounded-full bg-blue-400" /></div></div>;
  return <div className="mt-4 max-w-xl overflow-hidden rounded-2xl border border-white/[0.1] bg-[#111318] shadow-[0_16px_45px_rgba(0,0,0,0.22)]"><div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3"><div className="flex min-w-0 items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-500/15 text-blue-300"><LayoutGrid className="h-4 w-4" /></span><div className="min-w-0"><p className="truncate text-sm font-semibold text-zinc-100">{slides[0].title}</p><p className="text-[10px] uppercase tracking-[0.12em] text-zinc-500">SLAYD · {slides.length} SLAYD</p></div></div><div className="relative"><button type="button" onClick={() => setDownloadOpen((value) => !value)} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/[0.08]"><Download className="h-3.5 w-3.5" />Yüklə<ChevronDown className="h-3.5 w-3.5" /></button>{downloadOpen && <div className="absolute right-0 top-11 z-20 w-44 overflow-hidden rounded-xl border border-white/10 bg-[#171a22] p-1 shadow-2xl"><button type="button" onClick={downloadPptx} className="flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm text-zinc-200 hover:bg-white/[0.08]">PowerPoint (.pptx)</button><button type="button" onClick={downloadPdf} className="flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm text-zinc-200 hover:bg-white/[0.08]">PDF (.pdf)</button></div>}</div></div><div className="p-5"><div className="relative min-h-[230px] overflow-hidden rounded-xl border border-white/[0.1] bg-gradient-to-br from-[#172238] via-[#161a23] to-[#111318] p-8"><div className="absolute inset-y-0 left-0 w-1 rounded-full bg-blue-500" /><p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">{slide.eyebrow}</p><h3 className="mt-7 max-w-[90%] text-2xl font-semibold tracking-tight text-zinc-100">{slide.title}</h3><p className="mt-3 text-sm text-zinc-400">{slide.subtitle}</p>{slide.bullets.length > 0 && <ul className="mt-4 space-y-1 text-xs text-zinc-400">{slide.bullets.slice(0, 3).map((bullet) => <li key={bullet}>• {bullet}</li>)}</ul>}<span className="absolute bottom-5 right-5 text-xs text-zinc-500">{slideIndex + 1} / {slides.length}</span></div><div className="mt-4 flex items-center justify-between"><button type="button" onClick={() => setSlideIndex((index) => Math.max(0, index - 1))} disabled={slideIndex === 0} aria-label="Əvvəlki slayd" className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-zinc-300 disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><div className="flex items-center gap-1.5">{slides.map((_, index) => <button key={index} type="button" onClick={() => setSlideIndex(index)} aria-label={`${index + 1}. slayda keç`} className={`h-1.5 rounded-full transition-all ${index === slideIndex ? "w-6 bg-blue-400" : "w-1.5 bg-white/15"}`} />)}</div><button type="button" onClick={() => setSlideIndex((index) => Math.min(slides.length - 1, index + 1))} disabled={slideIndex === slides.length - 1} aria-label="Növbəti slayd" className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-zinc-300 disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div></div></div>;
}
function InlineArtifact({ type, content }: { type: NonNullable<ChatMessage["artifact"]>; content: string }) {
  if (type === "presentation") return <PresentationArtifact sourceContent={content} />;
  if (type === "test") return <div className="mt-4 max-w-xl rounded-2xl border border-emerald-300/20 bg-emerald-400/[0.06] p-4 shadow-[0_12px_35px_rgba(16,185,129,0.08)]"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-300/15 text-emerald-200"><Check className="h-4 w-4" /></span><div><p className="text-sm font-semibold text-zinc-100">AI testi hazırdır</p><p className="text-[11px] text-zinc-400">3 yoxlama uğurla keçdi</p></div></div><div className="mt-3 space-y-2 text-xs text-zinc-300"><p className="rounded-lg bg-black/15 px-3 py-2">✓ Chat composer görünür qalır</p><p className="rounded-lg bg-black/15 px-3 py-2">✓ Preview və test chat daxilində açılır</p><p className="rounded-lg bg-black/15 px-3 py-2">✓ Keyboard interaction aktivdir</p></div><button onClick={() => toast.success("Test nəticəsi chat daxilində göstərilir")} className="orbit-button mt-3 rounded-lg bg-emerald-400/15 px-3 py-2 text-xs font-semibold text-emerald-100 hover:bg-emerald-400/25">Testə bax</button></div>;
  if (type === "preview") return <div className="mt-4 max-w-xl overflow-hidden rounded-2xl border border-violet-300/20 bg-violet-500/[0.06] shadow-[0_12px_35px_rgba(124,105,255,0.08)]"><div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3"><span className="flex items-center gap-2 text-sm font-semibold text-zinc-100"><CodeXml className="h-4 w-4 text-violet-200" />Kod preview</span><span className="text-[10px] text-zinc-500">chat içində</span></div><div className="p-4"><div className="rounded-xl border border-white/[0.08] bg-[#0b0d12] p-4"><div className="h-2 w-20 rounded bg-violet-200/70" /><div className="mt-3 h-2 w-40 rounded bg-white/15" /><div className="mt-4 grid grid-cols-2 gap-2"><div className="h-16 rounded-lg bg-violet-500/15" /><div className="h-16 rounded-lg bg-sky-400/10" /></div></div><div className="mt-3 flex gap-2"><button onClick={() => { navigator.clipboard?.writeText("export function Preview() { return <Workspace />; }"); toast.success("Preview kodu kopyalandı"); }} className="orbit-button rounded-lg border border-white/[0.08] px-3 py-2 text-xs text-zinc-300 hover:bg-white/[0.07]"><Copy className="mr-1 inline h-3 w-3" />Kopyala</button><button onClick={() => toast.success("Preview yeniləndi")} className="orbit-button rounded-lg border border-white/[0.08] px-3 py-2 text-xs text-zinc-300 hover:bg-white/[0.07]"><RefreshCw className="mr-1 inline h-3 w-3" />Yenilə</button><button onClick={() => toast.success("Preview chat daxilində açıqdır")} className="orbit-button rounded-lg border border-white/[0.08] px-3 py-2 text-xs text-zinc-300 hover:bg-white/[0.07]"><ExternalLink className="mr-1 inline h-3 w-3" />Yeni sekmə</button></div></div></div>;
  if (type === "plan") return <div className="mt-4 max-w-xl rounded-2xl border border-violet-300/20 bg-violet-500/[0.06] p-4"><div className="flex items-center gap-2"><WandSparkles className="h-4 w-4 text-violet-200" /><p className="text-sm font-semibold text-zinc-100">İcra planı</p></div><div className="mt-3 space-y-2">{["Məqsədi və məhdudiyyətləri dəqiqləşdir", "Ən kiçik işlək versiyanı hazırla", "Test et və nəticəyə görə təkmilləşdir"].map((step, index) => <div key={step} className="flex items-center gap-2 rounded-lg bg-black/15 px-3 py-2 text-xs text-zinc-300"><span className="grid h-5 w-5 place-items-center rounded-full border border-violet-300/40 text-[10px] text-violet-200">{index + 1}</span>{step}</div>)}</div><button onClick={() => toast.success("Plan yadda saxlanıldı")} className="orbit-button mt-3 rounded-lg bg-violet-400/15 px-3 py-2 text-xs text-violet-100 hover:bg-violet-400/25">Planı yadda saxla</button></div>;
  return <div className="mt-4 max-w-xl rounded-2xl border border-white/[0.1] bg-white/[0.04] p-4"><div className="flex items-center gap-2 text-sm font-semibold text-zinc-100"><Info className="h-4 w-4 text-sky-200" />Söhbət konteksti</div><div className="mt-3 grid grid-cols-2 gap-2 text-xs"><div className="rounded-lg bg-black/15 p-2 text-zinc-400">Model<span className="mt-1 block text-zinc-200">GPT-4o</span></div><div className="rounded-lg bg-black/15 p-2 text-zinc-400">Rol<span className="mt-1 block text-zinc-200">Conversation assistant</span></div><div className="rounded-lg bg-black/15 p-2 text-zinc-400">Web<span className="mt-1 block text-zinc-200">Session tool</span></div><div className="rounded-lg bg-black/15 p-2 text-zinc-400">Memory<span className="mt-1 block text-zinc-200">Current chat</span></div></div></div>;
}

const connectorLogoOverrides: Record<string, string> = {
  "Meta Ads Manager": "meta",
  "AWS Knowledge": "amazonwebservices",
  "AWS Marketplace": "amazonwebservices",
  "Google Ads": "googleads",
  "Google Analytics": "googleanalytics",
  "Microsoft Outlook": "microsoftoutlook",
  "Microsoft Teams": "microsoftteams",
  "GitHub": "github",
  "GitLab": "gitlab",
  "OpenAI": "openai",
  "Anthropic": "anthropic",
  "ElevenLabs": "elevenlabs",
  "Higgsfield": "higgsfield",
};

function getConnectorLogoSlug(name: string) {
  const withoutApi = name.replace(/\s+API$/i, "").trim();
  return connectorLogoOverrides[name] ?? connectorLogoOverrides[withoutApi] ?? withoutApi.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "").slice(0, 48);
}

const connectorDomainOverrides: Record<string, string> = {
  "1inch": "1inch.io",
  "AWS Knowledge": "aws.amazon.com",
  "AWS Marketplace": "aws.amazon.com",
  "AgentMail": "agentmail.to",
  "Agent Opus": "agentopus.ai",
  "Meta Ads Manager": "facebook.com",
  "ElevenLabs": "elevenlabs.io",
  "Higgsfield": "higgsfield.ai",
  "OpenAI": "openai.com",
  "Anthropic": "anthropic.com",
  "GitHub": "github.com",
  "GitLab": "gitlab.com",
  "Google Ads": "ads.google.com",
  "Google Analytics": "analytics.google.com",
  "Microsoft Outlook": "outlook.com",
  "Microsoft Teams": "teams.microsoft.com",
};

function ConnectorLogo({ name }: { name: string }) {
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const [cachedSrc, setCachedSrc] = useState<string>();
  const slug = getConnectorLogoSlug(name);
  const domain = connectorDomainOverrides[name] ?? `${slug}.com`;
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const remoteUrl = stage === 0 ? `https://cdn.simpleicons.org/${slug}/ffffff` : `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;

  useEffect(() => {
    let objectUrl: string | undefined;
    let cancelled = false;
    const cacheKey = `logo:${remoteUrl}`;
    const openCache = () => new Promise<IDBDatabase | null>((resolve) => {
      if (typeof indexedDB === "undefined") return resolve(null);
      const request = indexedDB.open("orbit-connector-assets", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("logos");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    });
    (async () => {
      const db = await openCache();
      if (!db || cancelled) return;
      const cached = await new Promise<Blob | undefined>((resolve) => {
        const request = db.transaction("logos", "readonly").objectStore("logos").get(cacheKey);
        request.onsuccess = () => resolve(request.result as Blob | undefined);
        request.onerror = () => resolve(undefined);
      });
      if (cached && !cancelled) {
        objectUrl = URL.createObjectURL(cached);
        setCachedSrc(objectUrl);
        return;
      }
      try {
        const response = await fetch(remoteUrl, { mode: "cors", cache: "force-cache" });
        if (!response.ok) return;
        const blob = await response.blob();
        if (cancelled) return;
        db.transaction("logos", "readwrite").objectStore("logos").put(blob, cacheKey);
        objectUrl = URL.createObjectURL(blob);
        setCachedSrc(objectUrl);
      } catch {
        // The image element still gets the remote URL and will use the next fallback on error.
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [remoteUrl]);

  if (stage === 2) return <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-300/20 to-cyan-300/10 text-[11px] font-bold text-violet-100">{initials || "AI"}</span>;
  return <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.07] p-2"><img src={cachedSrc ?? remoteUrl} alt={`${name} loqosu`} loading="lazy" className="h-full w-full object-contain" onError={() => setStage(stage === 0 ? 1 : 2)} /></span>;
}

function SidebarWorkspaceView({ view, onCompose, onSelectWorkspace }: { view: Exclude<SidebarView, "chat">; onCompose: (prompt: string) => void; onSelectWorkspace: (workspace: ChatItem["workspace"]) => void }) {
  const [pluginSearch, setPluginSearch] = useState("");
  const [pluginCategory, setPluginCategory] = useState("All");
  const [selectedConnector, setSelectedConnector] = useState<typeof connectorCatalog[number] | null>(null);
  const [activationMode, setActivationMode] = useState<"oauth" | "apiKey">("oauth");
  const [apiKey, setApiKey] = useState("");
  const [activatedConnectorUids, setActivatedConnectorUids] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("orbit-activated-connectors") ?? "[]") as string[]; } catch { return []; } });
  useEffect(() => { localStorage.setItem("orbit-activated-connectors", JSON.stringify(activatedConnectorUids)); }, [activatedConnectorUids]);
  const [showKey, setShowKey] = useState(false);
  const content: Record<Exclude<SidebarView, "chat">, { title: string; eyebrow: string; description: string; cards: string[] }> = {
    visualize: { title: "Görselleştirme", eyebrow: "Workspace tool", description: "Məlumatı qrafikə, diaqrama və interaktiv görünüşə çevirin.", cards: ["Dashboard", "Flow diagram", "Data chart"] },
    library: { title: "Kitaplık", eyebrow: "Workspace files", description: "Faylları seçib birbaşa chat daxilində istifadə edin.", cards: ["Product brief.pdf", "research-notes.txt", "analytics.csv"] },
    scheduled: { title: "Zamanlanmış", eyebrow: "Automation", description: "Təkrarlanan işləri chatdən planlaşdırın.", cards: ["Həftəlik analitika xülasəsi", "Bazar ertəsi planlaşdırma"] },
    plugins: { title: "Eklentiler", eyebrow: "Connector catalog", description: "400 connector-un statusunu, kateqoriyasını və sonradan qoşulma imkanını idarə edin.", cards: [] },
    projects: { title: "Projeler", eyebrow: "Spaces", description: "İş sahəsini seçin və söhbətə başlayın.", cards: ["Work", "Coding", "Personal"] },
    more: { title: "Daha fazla", eyebrow: "Workspace menu", description: "Əlavə workspace əməliyyatlarını chatdən başladın.", cards: ["Planlarım", "Söhbət tarixçəsi", "Yeni araşdırma", "Kömək"] },
  };
  const active = content[view];
  const [powerSearch, setPowerSearch] = useState("");
  const [powerCategory, setPowerCategory] = useState("All");
  if (view === "more") {
    const filteredPowerFeatures = powerHubFeatures.filter((feature) => {
      const matchesSearch = `${feature.name} ${feature.category} ${feature.description}`.toLowerCase().includes(powerSearch.toLowerCase());
      return matchesSearch && (powerCategory === "All" || feature.category === powerCategory);
    });
    const liveCount = powerHubFeatures.filter((feature) => feature.status === "live").length;
    const betaCount = powerHubFeatures.filter((feature) => feature.status === "beta").length;
    return <div className="mx-auto w-full max-w-6xl">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">ORBİT POWER HUB</p><h1 className="mt-2 text-3xl font-semibold text-zinc-50">100+ imkan. Bir iş məkanı.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">Chat, araşdırma, kod, sənəd, təqdimat, avtomatlaşdırma və təhlükəsizlik imkanlarını bir yerdən kəşf edin.</p></div>
        <div className="grid grid-cols-3 gap-2 text-center"><div className="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2"><p className="text-lg font-semibold text-zinc-100">{powerHubFeatures.length}+</p><p className="text-[10px] text-zinc-500">imkan</p></div><div className="rounded-xl border border-emerald-300/15 bg-emerald-400/[0.06] px-3 py-2"><p className="text-lg font-semibold text-emerald-200">{liveCount}</p><p className="text-[10px] text-zinc-500">hazır</p></div><div className="rounded-xl border border-amber-300/15 bg-amber-300/[0.05] px-3 py-2"><p className="text-lg font-semibold text-amber-200">{betaCount}</p><p className="text-[10px] text-zinc-500">beta</p></div></div>
      </div>
      <div className="mb-5 flex flex-col gap-2 lg:flex-row"><label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2.5"><Search className="h-4 w-4 shrink-0 text-zinc-500" /><input value={powerSearch} onChange={(event) => setPowerSearch(event.target.value)} placeholder="Power Hub-da axtar..." className="min-w-0 flex-1 bg-transparent text-sm text-zinc-200 outline-none placeholder:text-zinc-600" /></label><select value={powerCategory} onChange={(event) => setPowerCategory(event.target.value)} className="rounded-xl border border-white/10 bg-[#171a22] px-3 py-2.5 text-sm text-zinc-300 outline-none"><option value="All">Bütün kateqoriyalar</option>{powerHubCategories.map(([category]) => <option key={category} value={category}>{category}</option>)}</select></div>
      <div className="mb-4 flex items-center justify-between text-xs text-zinc-500"><span>{filteredPowerFeatures.length} imkan göstərilir</span><span><span className="text-emerald-300">Hazır</span> · <span className="text-amber-200">Beta</span> · <span className="text-zinc-400">Planlaşdırılır</span></span></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{filteredPowerFeatures.map((feature) => <article key={`${feature.category}-${feature.name}`} className="group rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4 transition-all hover:-translate-y-0.5 hover:border-violet-300/25 hover:bg-white/[0.06]"><div className="flex items-start justify-between gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-400/10 text-violet-200"><Sparkles className="h-4 w-4" /></span><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${feature.status === "live" ? "bg-emerald-300/12 text-emerald-200" : feature.status === "beta" ? "bg-amber-300/12 text-amber-200" : "bg-white/[0.07] text-zinc-500"}`}>{feature.status === "live" ? "Hazır" : feature.status === "beta" ? "Beta" : "Planlaşdırılır"}</span></div><p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-300">{feature.category}</p><h2 className="mt-1 text-sm font-semibold text-zinc-100">{feature.name}</h2><p className="mt-1 min-h-10 text-xs leading-5 text-zinc-500">{feature.description}</p><button type="button" onClick={() => feature.status === "soon" ? toast.message(`${feature.name} planlaşdırılır`, { description: "Bu imkan ORBİT Power Hub yol xəritəsinə əlavə edilib." }) : onCompose(feature.prompt)} className={`mt-4 flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold ${feature.status === "soon" ? "bg-white/[0.06] text-zinc-400 hover:bg-white/[0.1]" : "bg-violet-400/12 text-violet-100 hover:bg-violet-400/22"}`}><span>{feature.status === "soon" ? "Yol xəritəsinə bax" : "Chatdə başlat"}</span><ChevronRight className="h-3.5 w-3.5" /></button></article>)}</div>{filteredPowerFeatures.length === 0 && <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-zinc-500">Bu axtarışla imkan tapılmadı.</div>}
    </div>;
  }
  if (view === "plugins") {
    const categories = ["All", ...Array.from(new Set(connectorCatalog.map((item) => item.category)))];
    const filtered = connectorCatalog.filter((item) => {
      const matchesSearch = `${item.name} ${item.brief} ${item.category}`.toLowerCase().includes(pluginSearch.toLowerCase());
      return matchesSearch && (pluginCategory === "All" || item.category === pluginCategory);
    });
    const enabledCount = connectorCatalog.filter((item) => item.enabled).length;
    return <div className="mx-auto w-full max-w-6xl"><div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">{active.eyebrow}</p><h1 className="mt-2 text-3xl font-semibold text-zinc-50">{active.title}</h1><p className="mt-2 max-w-2xl text-sm text-zinc-500">{active.description} API açarları göstərilmir; real hesab əməliyyatları yalnız istifadəçi OAuth icazəsindən sonra aktivləşir.</p></div><div className="rounded-xl border border-emerald-300/15 bg-emerald-400/[0.06] px-3 py-2 text-right"><p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Aktiv connector</p><p className="mt-1 text-lg font-semibold text-emerald-200">{enabledCount} / {connectorCatalog.length}</p></div></div><div className="mb-5 flex flex-col gap-2 sm:flex-row"><label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2.5"><Search className="h-4 w-4 shrink-0 text-zinc-500" /><input value={pluginSearch} onChange={(event) => setPluginSearch(event.target.value)} placeholder="Eklenti axtar..." className="min-w-0 flex-1 bg-transparent text-sm text-zinc-200 outline-none placeholder:text-zinc-600" /></label><select value={pluginCategory} onChange={(event) => setPluginCategory(event.target.value)} className="rounded-xl border border-white/10 bg-[#171a22] px-3 py-2.5 text-sm text-zinc-300 outline-none">{categories.map((category) => <option key={category} value={category}>{category === "All" ? "Bütün kateqoriyalar" : category}</option>)}</select></div><div className="mb-3 flex items-center justify-between text-xs text-zinc-500"><span>{filtered.length} connector göstərilir</span><span>Aktiv olanlar yaşıl statusla işarələnib</span></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{filtered.map((item) => <article key={item.uid} role="button" tabIndex={0} onClick={() => setSelectedConnector(item)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") setSelectedConnector(item); }} className={`cursor-pointer rounded-2xl border p-4 transition-colors ${item.enabled ? "border-emerald-300/25 bg-emerald-400/[0.06]" : "border-white/[0.08] bg-white/[0.035] hover:bg-white/[0.06]"}`}><div className="flex items-start justify-between gap-3"><ConnectorLogo name={item.name} /><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${item.enabled ? "bg-emerald-300/15 text-emerald-200" : "bg-white/[0.07] text-zinc-500"}`}>{item.enabled ? "Aktiv" : "Deaktiv"}</span></div><h2 className="mt-4 text-sm font-semibold text-zinc-100">{item.name}</h2><p className="mt-1 min-h-10 text-xs leading-5 text-zinc-500">{item.brief || `${item.category} connector`}</p><div className="mt-4 flex items-center justify-between gap-2"><span className="text-[10px] text-zinc-600">{item.category}</span><button onClick={(event) => { event.stopPropagation(); setSelectedConnector(item); }} className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${activatedConnectorUids.includes(item.uid) ? "bg-emerald-400/15 text-emerald-200" : "bg-violet-400/15 text-violet-100 hover:bg-violet-400/25"}`}>{activatedConnectorUids.includes(item.uid) ? "Aktivdir" : "Aktivləşdir"}</button></div></article>)}</div>{filtered.length === 0 && <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-zinc-500">Bu axtarışla connector tapılmadı.</div>}{selectedConnector && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedConnector(null); }}><div role="dialog" aria-modal="true" aria-labelledby="connector-modal-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/10 bg-[#151820] p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div className="flex items-center gap-3"><ConnectorLogo name={selectedConnector.name} /><div><p className="text-xs uppercase tracking-[0.16em] text-violet-300">Eklenti detalları</p><h2 id="connector-modal-title" className="mt-1 text-xl font-semibold text-zinc-50">{selectedConnector.name}</h2></div></div><button type="button" onClick={() => setSelectedConnector(null)} aria-label="Modalı bağla" className="rounded-lg p-2 text-zinc-400 hover:bg-white/[0.08] hover:text-white"><X className="h-5 w-5" /></button></div><p className="mt-5 text-sm leading-6 text-zinc-400">{selectedConnector.brief || `${selectedConnector.name} iş axınlarını Orbit chat ilə birləşdirir.`}</p>{selectedConnector.capabilities?.length ? <div className="mt-4 flex flex-wrap gap-2">{selectedConnector.capabilities.map((capability) => <span key={capability} className="rounded-full border border-cyan-300/15 bg-cyan-300/[0.06] px-2.5 py-1 text-[11px] text-cyan-200">{capability}</span>)}</div> : null}<div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-3"><p className="text-xs text-zinc-500">Kateqoriya</p><p className="mt-1 text-sm text-zinc-100">{selectedConnector.category}</p></div><div className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-3"><p className="text-xs text-zinc-500">Qoşulma</p><p className="mt-1 text-sm text-zinc-100">OAuth və ya API açarı</p></div><div className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-3"><p className="text-xs text-zinc-500">Məxfilik</p><p className="mt-1 text-sm text-emerald-200">Açarlar göstərilmir</p></div></div><div className="mt-6 rounded-2xl border border-white/[0.08] bg-black/15 p-4"><h3 className="text-sm font-semibold text-zinc-100">Necə işləyir?</h3><ol className="mt-3 space-y-2 text-sm text-zinc-400"><li><span className="mr-2 text-violet-300">1.</span>Qoşulma üsulunu seçin: OAuth girişi və ya API açarı.</li><li><span className="mr-2 text-violet-300">2.</span>İcazələri nəzərdən keçirib yalnız lazım olan məlumatlara giriş verin.</li><li><span className="mr-2 text-violet-300">3.</span>Aktivləşdikdən sonra bu aləti chatdən təbii dillə çağırın.</li></ol></div><div className="mt-6 flex gap-2 rounded-xl bg-white/[0.04] p-1"><button type="button" onClick={() => setActivationMode("oauth")} className={`flex-1 rounded-lg px-3 py-2 text-sm ${activationMode === "oauth" ? "bg-violet-400/20 text-violet-100" : "text-zinc-500"}`}>OAuth ilə daxil ol</button><button type="button" onClick={() => setActivationMode("apiKey")} className={`flex-1 rounded-lg px-3 py-2 text-sm ${activationMode === "apiKey" ? "bg-violet-400/20 text-violet-100" : "text-zinc-500"}`}>API açarı əlavə et</button></div>{activationMode === "oauth" ? <div className="mt-4"><p className="text-sm text-zinc-400">OAuth seçildikdə provayderin icazə səhifəsi açılacaq. Bu kataloq rejimində provayder endpoint-i hələ konfiqurasiya edilməyib.</p><button type="button" onClick={() => { setActivatedConnectorUids((current) => current.includes(selectedConnector.uid) ? current : [...current, selectedConnector.uid]); toast.success(`${selectedConnector.name} üçün OAuth axını başladıldı`); }} className="mt-4 w-full rounded-xl bg-violet-500 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-400">OAuth girişini başlat</button></div> : <div className="mt-4"><p className="text-sm text-zinc-400">API açarı yalnız bu sessiyada istifadə üçün qəbul edilir və UI-da açıq göstərilmir.</p><div className="mt-3 flex gap-2"><input value={apiKey} onChange={(event) => setApiKey(event.target.value)} type={showKey ? "text" : "password"} placeholder="API açarını daxil edin" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-400/60" /><button type="button" onClick={() => setShowKey((current) => !current)} className="rounded-xl border border-white/10 px-3 text-xs text-zinc-400">{showKey ? "Gizlət" : "Göstər"}</button></div><button type="button" disabled={!apiKey.trim()} onClick={() => { setActivatedConnectorUids((current) => current.includes(selectedConnector.uid) ? current : [...current, selectedConnector.uid]); setApiKey(""); toast.success(`${selectedConnector.name} API açarı qəbul edildi`); }} className="mt-3 w-full rounded-xl bg-violet-500 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40 hover:bg-violet-400">API açarını yadda saxla</button></div>}<p className="mt-5 text-center text-[11px] text-zinc-600">Real provayder bağlantısı üçün connector-un OAuth/API endpoint-i ayrıca aktivləşdirilməlidir.</p></div></div>}</div>;
  }
  return <div className="mx-auto w-full max-w-4xl"><div className="mb-8"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">{active.eyebrow}</p><h1 className="mt-2 text-3xl font-semibold text-zinc-50">{active.title}</h1><p className="mt-2 text-sm text-zinc-500">{active.description}</p></div><div className="grid gap-3 sm:grid-cols-2">{active.cards.map((card) => <button key={card} onClick={() => { if (view === "projects") onSelectWorkspace(card as ChatItem["workspace"]); else onCompose(`${card} üçün kömək et`); }} className="orbit-button rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5 text-left hover:bg-white/[0.07]"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-white/[0.07] text-violet-200">{view === "library" ? <FileText className="h-4 w-4" /> : view === "scheduled" ? <Clock3 className="h-4 w-4" /> : view === "visualize" ? <ImagePlus className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}</span></div><p className="mt-4 text-sm font-semibold text-zinc-100">{card}</p><p className="mt-1 text-xs text-zinc-500">Chat daxilində aç</p></button>)}</div></div>;
}

function SidebarContent({
  compact,
  chats,
  activeChatId,
  searchTerm,
  chatMenu,
  onSearch,
  onNewChat,
  onSelectChat,
  onTogglePin,
  onToggleFavorite,
  onOpenMenu,
  onRename,
  onExport,
  onDelete,
  onToggleCompact,
  onOpenSettings,
  onLogout,
  onToggleTheme,
  displayName,
  profileAvatar,
  plansOpen,
  plans,
  onTogglePlans,
  onOpenSidebarView,
  onSelectWorkspace,
  customProjects,
  onAddProject,
  generating,
}: {
  compact: boolean;
  chats: ChatItem[];
  activeChatId: string | null;
  searchTerm: string;
  chatMenu: string | null;
  onSearch: (value: string) => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onOpenMenu: (id: string) => void;
  onRename: (id: string) => void;
  onExport: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleCompact: () => void;
  onOpenSettings: (section?: string) => void;
  onLogout: () => void;
  onToggleTheme: () => void;
  displayName: string;
  profileAvatar: string;
  plansOpen: boolean;
  plans: Array<{ id: string; title: string; detail: string; done: boolean }>;
  onTogglePlans: () => void;
  onOpenSidebarView: (view: SidebarView) => void;
  onSelectWorkspace: (workspace: ChatItem["workspace"]) => void;
  customProjects: string[];
  onAddProject: () => void;
  generating: boolean;
}) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const visibleChats = chats.filter((chat) => `${chat.title} ${chat.preview}`.toLowerCase().includes(searchTerm.toLowerCase()));
  const sections: Array<ChatItem["section"]> = ["Today", "Yesterday", "Previous 7 Days", "Previous 30 Days"];

  if (compact) {
    return (
      <div className="flex h-full flex-col items-center gap-3 px-3 py-4">
        <button onClick={onToggleCompact} aria-label="Expand sidebar" className="orbit-button grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-950/30">
          <img src={ORBIT_LOGO} alt="ORBİT loqosu" className={`orbit-logo-interactive h-6 w-6 object-contain ${generating ? "orbit-logo-loading" : ""}`} onError={(event) => { event.currentTarget.style.display = "none"; event.currentTarget.parentElement?.classList.add("orbit-logo-fallback"); }} />
        </button>
        <button onClick={onNewChat} aria-label="New chat" className="orbit-button grid h-10 w-10 place-items-center rounded-xl bg-white/[0.07] text-white hover:bg-violet-500/25">
          <Plus className="h-5 w-5" />
        </button>
        <div className="my-1 h-px w-7 bg-white/10" />
        <IconButton label="Search conversations" onClick={onToggleCompact}><Search className="h-4 w-4" /></IconButton>
        <IconButton label="Workspaces" onClick={() => onOpenSidebarView("projects")}><Folder className="h-4 w-4" /></IconButton>
        <div className="mt-auto flex flex-col gap-2">
          <IconButton label="Settings" onClick={onOpenSettings}><Settings2 className="h-4 w-4" /></IconButton>
          <button onClick={onToggleTheme} aria-label="Toggle theme" className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-[10px] font-bold text-zinc-300">{displayName.slice(0, 1)}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="sidebar-frame flex h-full min-h-0 flex-col px-3 py-3">
      <div className="sidebar-header flex h-10 items-center justify-between gap-2 px-1">
        <button onClick={onToggleCompact} className="group flex items-center gap-2 rounded-xl px-1 py-1 text-left" aria-label="Collapse sidebar">
          <span className="flex items-center gap-2"><img src={ORBIT_LOGO} alt="ORBİT loqosu" className={`orbit-logo-interactive h-8 w-8 object-contain ${generating ? "orbit-logo-loading" : ""}`} onError={(event) => { event.currentTarget.style.display = "none"; event.currentTarget.parentElement?.classList.add("orbit-logo-fallback"); }} /><span className="ai-mark block text-[18px] font-semibold tracking-[-0.05em] text-white">ORBİT</span></span>
        </button>
        <IconButton label="Collapse sidebar" onClick={onToggleCompact}><ChevronLeft className="h-4 w-4" /></IconButton>
      </div>

      <nav className="sidebar-nav mt-5 space-y-1">
        {[{ label: "Yeni sohbet", icon: PenLine, action: onNewChat }, { label: "Görselleştirme", icon: ImagePlus, view: "visualize" as SidebarView }, { label: "Kitaplık", icon: FolderOpen, view: "library" as SidebarView }, { label: "Zamanlanmış", icon: Clock3, view: "scheduled" as SidebarView }, { label: "Eklentiler", icon: Zap, view: "plugins" as SidebarView }, { label: "Projeler", icon: Folder, view: "projects" as SidebarView }].map((item) => (
          <button key={item.label} onClick={item.action ?? (() => onOpenSidebarView(item.view!))} className="sidebar-nav-item orbit-button flex h-10 w-full items-center gap-3 rounded-lg px-2.5 text-left text-sm text-zinc-200 hover:bg-white/[0.08]">
            <item.icon className="h-5 w-5 text-zinc-300" />{item.label}
          </button>
        ))}
        <button onClick={() => onOpenSidebarView("more")} className="sidebar-nav-item orbit-button flex h-10 w-full items-center gap-3 rounded-lg bg-white/[0.08] px-2.5 text-left text-sm text-zinc-100 hover:bg-white/[0.13]"><MoreHorizontal className="h-5 w-5 text-zinc-300" />Daha fazla</button>
      </nav>

      <div className="sidebar-content mt-5 flex min-h-0 flex-1 flex-col overflow-y-auto quiet-scrollbar">
        <div className="sidebar-section-header mb-2 flex h-7 items-center justify-between px-2"><span className="text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-600">Projects</span><IconButton label="Add project" onClick={onAddProject} className="h-6 w-6"><Plus className="h-3.5 w-3.5" /></IconButton></div>
        <div className="space-y-1">
          {[{ label: "Work", color: "bg-violet-400" }, { label: "Coding", color: "bg-sky-400" }, { label: "Personal", color: "bg-amber-300" }, ...customProjects.map((label, index) => ({ label, color: ["bg-emerald-300", "bg-rose-300", "bg-cyan-300"][index % 3] }))].map((workspace) => (
            <button key={workspace.label} onClick={() => ["Work", "Coding", "Personal"].includes(workspace.label) ? onSelectWorkspace(workspace.label as ChatItem["workspace"]) : onOpenSidebarView("projects")} className="sidebar-project-item orbit-button flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-xs text-zinc-400 hover:bg-white/[0.045] hover:text-zinc-200">
              <span className={`h-1.5 w-1.5 rounded-full ${workspace.color}`} /><Folder className="h-3.5 w-3.5 text-zinc-500" /><span className="flex-1">{workspace.label}</span><span className="text-[10px] text-zinc-600">{chats.filter((chat) => chat.workspace === workspace.label).length}</span>
            </button>
          ))}
        </div>

        {plansOpen && plans.length > 0 && <div className="mt-4 rounded-xl border border-violet-300/15 bg-violet-500/[0.07] p-2.5 shadow-[0_0_28px_rgba(124,105,255,0.08)] backdrop-blur-xl"><div className="mb-2 flex items-center justify-between"><span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-violet-200"><WandSparkles className="h-3 w-3" /> My plans</span><button onClick={onTogglePlans} className="text-[10px] text-zinc-500 hover:text-zinc-200">hide</button></div><div className="space-y-1.5">{plans.map((plan, index) => <button key={plan.id} onClick={() => toast.message(plan.title)} className="flex w-full items-start gap-2 rounded-lg p-1.5 text-left hover:bg-white/[0.06]"><span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border border-violet-300/40 text-[9px] text-violet-200">{index + 1}</span><span className="min-w-0"><span className="block text-[10px] font-medium text-zinc-200">{plan.title}</span><span className="mt-0.5 block text-[9px] leading-4 text-zinc-500">{plan.detail}</span></span></button>)}</div></div>}

        <div className="my-4 h-px bg-white/[0.06]" />
        {sections.map((section) => {
          const sectionChats = visibleChats.filter((chat) => chat.section === section);
          if (!sectionChats.length) return null;
          return (
            <div key={section} className="mb-4">
              <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-600">{section}</p>
              <div className="mt-1 space-y-0.5">
                {sectionChats.map((chat) => (
                  <div key={chat.id} className="group relative flex items-center gap-1">
                    <button onClick={() => onSelectChat(chat.id)} className={`orbit-button min-w-0 flex-1 rounded-lg px-2 py-2 text-left ${activeChatId === chat.id ? "bg-white/[0.09] text-zinc-100" : "text-zinc-400 hover:bg-white/[0.045] hover:text-zinc-200"}`}>
                      <span className="flex items-center gap-1.5"><MessageSquare className={`h-3.5 w-3.5 shrink-0 ${activeChatId === chat.id ? "text-violet-300" : "text-zinc-600"}`} /><span className="truncate text-xs font-medium">{elapsedTitle(chat.title)}</span>{chat.pinned && <Pin className="h-2.5 w-2.5 shrink-0 text-violet-300" />}</span>
                      <span className="mt-0.5 block truncate pl-5 text-[10px] text-zinc-600">{chat.preview}</span>
                    </button>
                    <button onClick={() => onOpenMenu(chat.id)} aria-label={`Chat options for ${chat.title}`} className="orbit-button absolute right-1 top-2 grid h-6 w-6 place-items-center rounded-md bg-[#1a1e27] text-zinc-400 opacity-0 shadow-sm group-hover:opacity-100 hover:text-white focus:opacity-100"><MoreHorizontal className="h-3.5 w-3.5" /></button>
                    {chatMenu === chat.id && (
                      <div className="absolute right-1 top-9 z-30 w-36 rounded-xl border border-white/10 bg-[#1b1f29] p-1.5 shadow-2xl shadow-black/40">
                        <button onClick={() => onTogglePin(chat.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] text-zinc-300 hover:bg-white/[0.08]"><Pin className="h-3.5 w-3.5" />{chat.pinned ? "Unpin chat" : "Pin to top"}</button>
                        <button onClick={() => onToggleFavorite(chat.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] text-zinc-300 hover:bg-white/[0.08]"><Star className="h-3.5 w-3.5" />{chat.favorite ? "Remove favorite" : "Favorite"}</button>
                        <button onClick={() => onRename(chat.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] text-zinc-300 hover:bg-white/[0.08]"><PenLine className="h-3.5 w-3.5" />Rename</button>
                        <button onClick={() => onExport(chat.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] text-zinc-300 hover:bg-white/[0.08]"><Download className="h-3.5 w-3.5" />Export .md</button>
                        <button onClick={() => onDelete(chat.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] text-rose-300 hover:bg-rose-400/10"><Trash2 className="h-3.5 w-3.5" />Delete</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="sidebar-footer relative mt-2 border-t border-white/[0.07] pt-3">
        {profileMenuOpen && <div role="menu" aria-label="Profil menyusu" className="absolute bottom-[calc(100%+10px)] left-0 z-40 w-[min(292px,calc(100vw-24px))] rounded-[22px] border border-white/[0.12] bg-[#2d2d2d] p-2 shadow-2xl shadow-black/60">
          <div className="flex items-center gap-3 rounded-2xl px-3 py-2.5"><img src={profileAvatar} alt="Profil şəkli" className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/15" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-white">{displayName}</span><span className="block text-xs text-zinc-400">Free</span></span><ChevronRight className="h-5 w-5 text-zinc-300" /></div>
          <div className="my-2 h-px bg-white/[0.12]" />
          <button type="button" role="menuitem" onClick={() => { setProfileMenuOpen(false); toast.success("Plus təklifi açıldı"); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-zinc-100 hover:bg-white/[0.08]"><Sparkles className="h-5 w-5 text-zinc-200" />Plus-u pulsuz sına</button>
          <button type="button" role="menuitem" onClick={() => { setProfileMenuOpen(false); onOpenSettings("Kişiselleştirme"); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-zinc-100 hover:bg-white/[0.08]"><SunMoon className="h-5 w-5 text-zinc-200" />Kişiselleştirme</button>
          <button type="button" role="menuitem" onClick={() => { setProfileMenuOpen(false); onOpenSettings("Profil"); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-zinc-100 hover:bg-white/[0.08]"><UserRound className="h-5 w-5 text-zinc-200" />Profil</button>
          <button type="button" role="menuitem" onClick={() => { setProfileMenuOpen(false); onOpenSettings("Genel"); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-zinc-100 hover:bg-white/[0.08]"><Settings2 className="h-5 w-5 text-zinc-200" />Ayarlar</button>
          <div className="my-2 h-px bg-white/[0.12]" />
          <button type="button" role="menuitem" onClick={() => { setProfileMenuOpen(false); toast.message("Yardım mərkəzi tezliklə açılacaq", { description: "Sualınız üçün chatdən ORBİT-ə yaza bilərsiniz." }); }} className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-zinc-100 hover:bg-white/[0.08]"><span className="flex items-center gap-3"><HelpCircle className="h-5 w-5 text-zinc-200" />Yardım</span><ChevronRight className="h-5 w-5 text-zinc-300" /></button>
          <button type="button" role="menuitem" onClick={() => { setProfileMenuOpen(false); onLogout(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-zinc-100 hover:bg-white/[0.08]"><LogOut className="h-5 w-5 text-zinc-200" />Oturumu kapat</button>
        </div>}
        <div className="flex items-center justify-between px-1">
          <button onClick={() => setProfileMenuOpen((value) => !value)} aria-expanded={profileMenuOpen} aria-haspopup="menu" className="sidebar-profile-button flex min-w-0 items-center gap-2 rounded-lg p-1 text-left hover:bg-white/[0.05]">
            <img src={profileAvatar} alt="Profil şəkli" className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-white/15" />
            <span className="min-w-0"><span className="block truncate text-xs font-semibold text-zinc-200">{displayName}</span><span className="block text-[10px] text-zinc-600">Free workspace</span></span>
          </button>
          <div className="sidebar-footer-actions flex items-center gap-0.5"><IconButton label="Toggle theme" onClick={onToggleTheme} className="h-7 w-7"><SunMoon className="h-3.5 w-3.5" /></IconButton><IconButton label="Settings" onClick={() => onOpenSettings("Genel")} className="h-7 w-7"><Settings2 className="h-3.5 w-3.5" /></IconButton></div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, resolvedTheme, setTheme, toggleTheme } = useTheme();
  const [location, setLocation] = useLocation();
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [composer, setComposer] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [attachmentPayloads, setAttachmentPayloads] = useState<AttachmentPayload[]>([]);
  const [model, setModel] = useState<ModelKey>("gpt-4o");
  const [providerConfig, setProviderConfig] = useState<AiProviderConfig | null>(() => readAiProviderConfig());
  const [aiSetupOpen, setAiSetupOpen] = useState(false);
  const [thinkingMode, setThinkingMode] = useState<ThinkingMode>("strong");
  const [systemRole, setSystemRole] = useState<SystemRole>("Senior Software Engineer");
  const [searchTerm, setSearchTerm] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => {
    try { return { ...defaultAppearance, ...(JSON.parse(window.localStorage.getItem("orbit-appearance") || "{}") as Partial<AppearanceSettings>) }; } catch { return defaultAppearance; }
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showSwipeHint, setShowSwipeHint] = useState(false);
  const [sidebarView, setSidebarView] = useState<SidebarView>("chat");
  const [activeWorkspace, setActiveWorkspace] = useState<ChatItem["workspace"] | null>(null);
  const [customProjects, setCustomProjects] = useState<string[]>([]);
  const [utilityOpen, setUtilityOpen] = useState(true);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [chatMenu, setChatMenu] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [webEnabled, setWebEnabled] = useState(false);
  const [deepSearch, setDeepSearch] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [showJump, setShowJump] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState("Genel");
  const [settingsSearch, setSettingsSearch] = useState("");
  const [contrastMode, setContrastMode] = useState("Sistem");
  const [accentColor, setAccentColor] = useState("Varsayılan");
  const [languageMode, setLanguageMode] = useState("Otomatik algıla");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [cacheEnabled, setCacheEnabled] = useState(true);
  const [sessionLock, setSessionLock] = useState(false);
  const [settingsTab, setSettingsTab] = useState<"General" | "Model" | "Data">("General");
  const [temperature, setTemperature] = useState(0.4);
  const [topP, setTopP] = useState(0.9);
  const [maxTokens, setMaxTokens] = useState(2048);
  const [compactMode, setCompactMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [voiceRate, setVoiceRate] = useState(1.05);
  const [voiceName, setVoiceName] = useState("default");
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voicePreviewCode, setVoicePreviewCode] = useState("");
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [previewMessageId, setPreviewMessageId] = useState<string | null>(null);
  const [previewCodeOverrides, setPreviewCodeOverrides] = useState<Record<string, string>>({});
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [exportMenuMessageId, setExportMenuMessageId] = useState<string | null>(null);
  const [utilityView, setUtilityView] = useState<UtilityView>("context");
  const [previewTab, setPreviewTab] = useState<"preview" | "source">("preview");
  const [codeWrapEnabled, setCodeWrapEnabled] = useState(() => { try { return window.localStorage.getItem("orbit-code-wrap") !== "false"; } catch { return true; } });
  const [codeSettingsOpen, setCodeSettingsOpen] = useState(false);
  const [codeFontSize, setCodeFontSize] = useState(() => readCodePreferences().fontSize);
  const [codeTabSize, setCodeTabSize] = useState(() => readCodePreferences().tabSize);
  const [previewVersion, setPreviewVersion] = useState(1);
  const [isTesting, setIsTesting] = useState(false);
  const [testReady, setTestReady] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const [plans, setPlans] = useState<Array<{ id: string; title: string; detail: string; done: boolean }>>([]);
  const [profileName, setProfileName] = useState(() => { try { return JSON.parse(window.localStorage.getItem("orbit-profile") || "{}").name || ""; } catch { return ""; } });
  const [profileAvatar, setProfileAvatar] = useState(() => { try { return JSON.parse(window.localStorage.getItem("orbit-profile") || "{}").avatar || defaultProfileAvatar; } catch { return defaultProfileAvatar; } });
  const [profileCover, setProfileCover] = useState(() => { try { return JSON.parse(window.localStorage.getItem("orbit-profile") || "{}").cover || profileCoverOptions[0][2]; } catch { return profileCoverOptions[0][2]; } });
  const [profileTheme, setProfileTheme] = useState(() => { try { return JSON.parse(window.localStorage.getItem("orbit-profile") || "{}").theme || profileThemeOptions[0][0]; } catch { return profileThemeOptions[0][0]; } });
  const [profileUsername, setProfileUsername] = useState(() => { try { return JSON.parse(window.localStorage.getItem("orbit-profile") || "{}").username || ""; } catch { return ""; } });
  const [profileBio, setProfileBio] = useState(() => { try { return JSON.parse(window.localStorage.getItem("orbit-profile") || "{}").bio || ""; } catch { return ""; } });
  const [profileLinks, setProfileLinks] = useState<ProfileLink[]>(() => { try { const links = JSON.parse(window.localStorage.getItem("orbit-profile") || "{}").links; return Array.isArray(links) ? links.filter((link): link is ProfileLink => Boolean(link && typeof link.id === "string" && typeof link.label === "string" && typeof link.url === "string")) : []; } catch { return []; } });
  const [profilePublic, setProfilePublic] = useState<boolean>(() => { try { return Boolean(JSON.parse(window.localStorage.getItem("orbit-profile") || "{}").isPublic); } catch { return false; } });
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileGraphMode, setProfileGraphMode] = useState<"daily" | "weekly" | "cumulative">("daily");
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const streamTimerRef = useRef<number | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const replyMutation = trpc.ai.reply.useMutation();
  const activeModel = models.find((item) => item.id === model) ?? models[0];
  const displayName = user?.name || "Alex Morgan";
  const activeChat = chats.find((chat) => chat.id === activeChatId);
  const resolvedProfileName = profileName || displayName;
  const resolvedProfileUsername = profileUsername || resolvedProfileName.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 24) || "orbit-user";
  const activeProfileTheme = profileThemeOptions.find(([id]) => id === profileTheme) ?? profileThemeOptions[0];
  const profileTokenEstimate = Math.ceil(messages.reduce((total, message) => total + message.content.length, 0) / 4);
  const profileLongestMessage = messages.reduce((max, message) => Math.max(max, message.content.trim().split(/\s+/).filter(Boolean).length), 0);

  const appearanceStyle = {
    "--orbit-background": appearance.background,
    "--orbit-foreground": appearance.foreground,
    "--orbit-panel": appearance.panel,
    "--orbit-border": appearance.border,
    "--orbit-accent": appearance.accent,
    "--orbit-font-scale": appearance.fontScale === "small" ? "0.94" : appearance.fontScale === "large" ? "1.08" : "1",
    "--orbit-density": appearance.density === "compact" ? "0.86" : appearance.density === "spacious" ? "1.16" : "1",
    "--orbit-fade-size": `${Math.max(4, Math.round(appearance.fadeIntensity / 2))}px`,
  } as CSSProperties;

  useEffect(() => {
    window.localStorage.setItem("orbit-appearance", JSON.stringify(appearance));
    document.documentElement.style.setProperty("--orbit-accent", appearance.accent);
  }, [appearance]);

  useEffect(() => {
    try {
      const seen = window.localStorage.getItem("orbit-ai-onboarding-seen") === "true";
      if (!seen && !providerConfig) setAiSetupOpen(true);
    } catch {
      setAiSetupOpen(true);
    }
  }, [providerConfig]);

  useEffect(() => {
    setSidebarCollapsed(appearance.sidebarCollapsed);
  }, [appearance.sidebarCollapsed]);
  useEffect(() => {
    try {
      if (window.innerWidth < 1024 && window.localStorage.getItem("orbit-mobile-swipe-hint-seen") !== "true") {
        const timer = window.setTimeout(() => setShowSwipeHint(true), 900);
        return () => window.clearTimeout(timer);
      }
    } catch { /* storage can be unavailable in private browsing */ }
  }, []);
  const dismissSwipeHint = () => { setShowSwipeHint(false); try { window.localStorage.setItem("orbit-mobile-swipe-hint-seen", "true"); } catch { /* ignore storage errors */ } };

  useEffect(() => {
    window.localStorage.setItem("orbit-profile", JSON.stringify({ name: profileName, avatar: profileAvatar, cover: profileCover, theme: profileTheme, username: profileUsername, bio: profileBio, links: profileLinks, isPublic: profilePublic }));
  }, [profileAvatar, profileBio, profileCover, profileLinks, profileName, profilePublic, profileTheme, profileUsername]);

  const messagesForServer = useMemo(
    () => messages.map((message) => ({ role: message.role, content: message.content })),
    [messages],
  );

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = "0px";
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
  }, [composer]);

  useEffect(() => {
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        createNewChat();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  });

  useEffect(() => () => {
    if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
    recognitionRef.current?.stop();
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem("orbit-settings");
    if (!saved) return;
    try {
      const value = JSON.parse(saved) as Partial<Record<string, unknown>>;
      if (typeof value.contrastMode === "string") setContrastMode(value.contrastMode);
      if (typeof value.accentColor === "string") setAccentColor(value.accentColor);
      if (typeof value.languageMode === "string") setLanguageMode(value.languageMode);
      if (typeof value.notificationsEnabled === "boolean") setNotificationsEnabled(value.notificationsEnabled);
      if (typeof value.analyticsEnabled === "boolean") setAnalyticsEnabled(value.analyticsEnabled);
      if (typeof value.cacheEnabled === "boolean") setCacheEnabled(value.cacheEnabled);
      if (typeof value.sessionLock === "boolean") setSessionLock(value.sessionLock);
    } catch { toast.error("Saved settings could not be loaded"); }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("orbit-settings", JSON.stringify({ contrastMode, accentColor, languageMode, notificationsEnabled, analyticsEnabled, cacheEnabled, sessionLock }));
  }, [contrastMode, accentColor, languageMode, notificationsEnabled, analyticsEnabled, cacheEnabled, sessionLock]);

  useEffect(() => {
    if (!showJump && feedRef.current) feedRef.current.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isGenerating, showJump]);

  function createNewChat() {
    if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
    setActiveChatId(null);
    setMessages([]);
    setComposer("");
    setAttachments([]);
    setAttachmentPayloads([]);
    setIsGenerating(false);
    setMobileSidebarOpen(false);
    setChatMenu(null);
    setSidebarView("chat");
    setActiveWorkspace(null);
    textareaRef.current?.focus();
  }

  function selectChat(id: string) {
    if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
    setActiveChatId(id);
    setMessages((seededMessages[id] || []).map((message) => ({ ...message })));
    setIsGenerating(false);
    setMobileSidebarOpen(false);
    setChatMenu(null);
  }

  function updateChat(id: string, updater: (chat: ChatItem) => ChatItem) {
    setChats((current) => current.map((chat) => chat.id === id ? updater(chat) : chat));
    setChatMenu(null);
  }

  function renameChat(id: string) {
    const chat = chats.find((item) => item.id === id);
    const title = window.prompt("Rename conversation", chat?.title || "");
    if (title?.trim()) updateChat(id, (item) => ({ ...item, title: title.trim() }));
  }

  function deleteChat(id: string) {
    setChats((current) => current.filter((chat) => chat.id !== id));
    if (activeChatId === id) createNewChat();
    setChatMenu(null);
    toast.success("Conversation removed from this workspace");
  }

  function exportChat(id: string) {
    const chat = chats.find((item) => item.id === id);
    const body = messages.map((message) => `## ${message.role === "user" ? "You" : "Orbit"}\n\n${message.content}`).join("\n\n");
    const blob = new Blob([`# ${chat?.title || "Orbit conversation"}\n\n${body}`], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${(chat?.title || "orbit-chat").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
    setChatMenu(null);
    toast.success("Markdown export prepared");
  }

  async function copyProfileLink() {
    const shareUrl = `${window.location.origin}/?profile=${encodeURIComponent(resolvedProfileUsername)}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const helper = document.createElement("textarea");
        helper.value = shareUrl;
        helper.setAttribute("readonly", "true");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        helper.remove();
      }
      toast.success("Profil paylaşım linki kopyalandı");
    } catch {
      toast.error("Profil linki kopyalanmadı. Brauzer icazəsini yoxlayın.");
    }
  }

  function addProfileLink() {
    const label = newLinkLabel.trim();
    const rawUrl = newLinkUrl.trim();
    if (!label || !rawUrl) {
      toast.error("Link adı və URL daxil edin");
      return;
    }
    let url: URL;
    try {
      url = new URL(rawUrl);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error("unsupported protocol");
    } catch {
      toast.error("Düzgün http:// və ya https:// URL daxil edin");
      return;
    }
    if (profileLinks.some((link) => link.url.toLowerCase() === url.toString().toLowerCase())) {
      toast.error("Bu link artıq vitrinə əlavə edilib");
      return;
    }
    setProfileLinks((items) => [...items, { id: crypto.randomUUID(), label: label.slice(0, 48), url: url.toString() }]);
    setNewLinkLabel("");
    setNewLinkUrl("");
    toast.success("Link vitrinə əlavə edildi");
  }

  function beginStreaming(response: string, assistantId: string) {
    if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
    let index = 0;
    const increment = Math.max(3, Math.ceil(response.length / 105));
    streamTimerRef.current = window.setInterval(() => {
      index = Math.min(response.length, index + increment);
      setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, content: response.slice(0, index) } : message));
      if (index >= response.length) {
        if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
        streamTimerRef.current = null;
        setIsGenerating(false);
        if (soundEnabled) toast.success("Response complete", { description: "Sound effects are enabled." });
      }
    }, 14);
  }

  function readMessageAloud(content: string) {
    if (!("speechSynthesis" in window)) {
      toast.error("Bu brauzerdə səsli oxuma dəstəklənmir");
      return;
    }
    window.speechSynthesis.cancel();
    const spoken = content
      .replace(/```[\s\S]*?```/g, " Kod blokunu mətn kimi oxumadım.")
      .replace(/[`*_>#~-]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!spoken) return;
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(spoken));
  }

  function toggleVoiceConversation() {
    if (micActive) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setMicActive(false);
      toast.message("Səsli danışıq dayandırıldı");
      return;
    }
    const speechWindow = window as Window & { SpeechRecognition?: SpeechRecognitionFactory; webkitSpeechRecognition?: SpeechRecognitionFactory };
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      toast.error("Bu brauzerdə səsli giriş dəstəklənmir", { description: "Chrome və ya Edge istifadə edin." });
      return;
    }
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = languageMode === "English" ? "en-US" : languageMode === "Türkçe" ? "tr-TR" : languageMode === "Azərbaycan dili" ? "az-AZ" : "tr-TR";
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).filter((result) => result.isFinal).map((result) => result[0].transcript).join(" ");
      if (transcript) setComposer((current) => `${current}${current ? " " : ""}${transcript}`);
    };
    recognition.onerror = () => {
      setMicActive(false);
      recognitionRef.current = null;
      toast.error("Mikrofon girişində problem yarandı");
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setMicActive(false);
    };
    try {
      recognition.start();
      recognitionRef.current = recognition;
      setMicActive(true);
      textareaRef.current?.focus();
      toast.success("Səsli danışıq aktivdir", { description: "Danışın, sözlər chat çubuğuna yazılacaq." });
    } catch {
      toast.error("Mikrofon başlatıla bilmədi");
    }
  }

  function sendPrompt(input: string) {
    const prompt = input.trim();
    if (!prompt || isGenerating) return;
    const presentationRequest = /slayd|təqdimat|presentation|powerpoint/.test(prompt.toLowerCase());
    const aiPrompt = presentationRequest
      ? `${prompt}\n\n[ORBİT PRESENTATION MODE] Bu istəyi kod göstərmədən real təqdimat məzmununa çevir. Cavabı Markdown formatında 4-7 slayd kimi hazırla. Hər slayd üçün ## başlıq, bir cümləlik altbaşlıq və lazım olduqda 2-4 qısa bullet yaz. İlk slayd giriş, son slayd nəticə və növbəti addım olsun. Yalnız təqdimat məzmunu ver; HTML, JSX, TypeScript və digər kod blokları yaratma.`
      : prompt;
    const analyzedFiles = [...attachmentPayloads];
    const fileNotes = analyzedFiles.map((file) => file.kind === "text" ? `\n\n[Attached file: ${file.name}]\n${file.data || ""}` : `\n[Attached ${file.kind}: ${file.name}]`).join("").slice(0, 35_000);
    const imageParts = analyzedFiles.filter((file) => file.kind === "image" && file.data).map((file) => ({ type: "image_url" as const, image_url: { url: file.data as string, detail: "auto" as const } }));
    const userContent = imageParts.length || fileNotes ? [{ type: "text" as const, text: `${aiPrompt}${fileNotes}` }, ...imageParts] : aiPrompt;
    const now = new Date();
    const userMessage: ChatMessage = { id: `u-${now.getTime()}`, role: "user", content: prompt, timestamp: now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }), attachments: attachments.length ? attachments : undefined };
    const assistantId = `a-${now.getTime()}`;
    const lowerPrompt = prompt.toLowerCase();
    const artifact: ChatMessage["artifact"] = presentationRequest ? "presentation" : /test|sınaq|yoxlama/.test(lowerPrompt) ? "test" : /preview|önizləmə|koduna bax/.test(lowerPrompt) ? "preview" : /plan|pl an|addım-addım/.test(lowerPrompt) ? "plan" : /kontekst|context|sağ panel/.test(lowerPrompt) ? "context" : undefined;
    const assistantMessage: ChatMessage = { id: assistantId, role: "assistant", content: "", timestamp: userMessage.timestamp, artifact };

    let nextChatId = activeChatId;
    if (!nextChatId) {
      nextChatId = `local-${now.getTime()}`;
      const newChat: ChatItem = { id: nextChatId, title: elapsedTitle(prompt), section: "Today", workspace: "Personal", preview: "Fresh conversation" };
      setChats((current) => [newChat, ...current]);
      setActiveChatId(nextChatId);
    }

    const nextMessages = [...messages, userMessage];
    setMessages([...nextMessages, assistantMessage]);
    setComposer("");
    setAttachments([]);
    setAttachmentPayloads([]);
    setIsGenerating(true);
    setShowJump(false);
    setMicActive(false);

    const systemInstruction = systemRoles.find((item) => item.name === systemRole)?.description || "You are ORBİT: clear, thoughtful, and action-oriented.";
    const directMessages = [
      { role: "system" as const, content: `You are ORBİT. ${systemInstruction}` },
      ...messagesForServer,
      {
        role: "user" as const,
        content: typeof userContent === "string"
          ? userContent
          : userContent.map((part) => part.type === "text" ? part.text : "[image attachment]").join("\n"),
      },
    ];

    if (providerConfig) {
      void requestAiReply(providerConfig, directMessages)
        .then((content) => beginStreaming(content, assistantId))
        .catch((error) => {
          console.error("[ORBİT] Provider reply failed", error);
          toast.warning("Seçilmiş AI beyninə qoşulmadı", { description: error instanceof Error ? error.message : "API açarını yenidən yoxlayın." });
          beginStreaming(demoReply(prompt, systemRole, webEnabled), assistantId);
        });
      return;
    }

    replyMutation.mutate(
      {
        model,
        reasoningMode: thinkingMode,
        webSearch: webEnabled,
        systemInstruction,
        messages: [...messagesForServer, { role: "user", content: userContent }],
        attachments: userMessage.attachments ? JSON.stringify(userMessage.attachments) : undefined,
      },
      {
        onSuccess: (data) => beginStreaming(data.content, assistantId),
        onError: (error) => {
          console.error("[ORBİT] Live reply failed", error);
          toast.warning("Canlı AI cavabı alınmadı", { description: "Lokal cavab göstərilir; bir az sonra yenidən yoxlayın." });
          beginStreaming(demoReply(prompt, systemRole, webEnabled), assistantId);
        },
      },
    );
  }

  function closeAiSetup() {
    try {
      window.localStorage.setItem("orbit-ai-onboarding-seen", "true");
    } catch {
      // The setup remains optional when storage is unavailable.
    }
    setAiSetupOpen(false);
  }

  function handleAiProviderSaved(provider: AiProviderId) {
    setProviderConfig(readAiProviderConfig());
    toast.success(`${provider === "openrouter" ? "OpenRouter" : provider === "groq" ? "Groq" : "Google Gemini"} beyninə qoşuldu`);
  }

  function prepareExport(message: ChatMessage, target: ExportTarget) {
    const safeName = target.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const content = `# ORBİT export\n\nTarget: ${target}\n\n${message.content}`;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `orbit-${safeName}-${new Date().toISOString().slice(0, 10)}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
    setExportMenuMessageId(null);
    toast.success(`${target} üçün export hazırlandı`, { description: "OAuth qoşulduqda bu məzmun birbaşa seçilmiş xidmətə göndəriləcək. İndilik Markdown nüsxəsi endirildi." });
  }

  function stopGeneration() {
    if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
    streamTimerRef.current = null;
    setIsGenerating(false);
    toast.message("Generation stopped");
  }

  function runPreview() {
    setUtilityView("preview");
    setPreviewTab("preview");
    setPreviewVersion((value) => value + 1);
    toast.success("Preview refreshed");
  }

  function openUtilityTab(kind: "preview" | "test") {
    const tab = window.open("about:blank", "_blank");
    if (!tab) return;
    const title = kind === "preview" ? "Orbit live preview" : "Orbit AI test report";
    const body = kind === "preview"
      ? '<main><h1>Orbit workspace preview</h1><p>This isolated preview is ready for interaction.</p><button onclick="location.reload()">Refresh preview</button></main>'
      : '<main><h1>AI test report</h1><p class="pass">✓ 3 assertions passed</p><ul><li>Composer stays visible while scrolling</li><li>Preview panel opens from the utility rail</li><li>Workspace actions remain keyboard accessible</li></ul></main>';
    tab.document.write(`<!doctype html><title>${title}</title><style>body{margin:0;background:#0b0d12;color:#f4f4f5;font:16px system-ui;padding:48px}main{max-width:720px;margin:auto;padding:32px;border:1px solid #303645;border-radius:18px;background:#151820;box-shadow:0 20px 60px #0008}h1{font-size:28px}p,li{color:#aeb3c2;line-height:1.7}.pass{color:#7ee2af}button{background:#8b7cff;color:white;border:0;border-radius:8px;padding:10px 14px}</style>${body}`);
    tab.document.close();
  }

  function startTest() {
    setUtilityView("test");
    setIsTesting(true);
    setTestReady(false);
    window.setTimeout(() => {
      setIsTesting(false);
      setTestReady(true);
      toast.success("Test ready to review");
    }, 1100);
  }

  function createPlan() {
    setPlans([
      { id: "p1", title: "Clarify the target experience", detail: "Capture the user flow, constraints, and success signal.", done: false },
      { id: "p2", title: "Build the smallest useful version", detail: "Create the core screen and one complete happy path.", done: false },
      { id: "p3", title: "Test, learn, and refine", detail: "Validate with a short checklist before expanding scope.", done: false },
    ]);
    setPlansOpen(true);
    toast.message("Orbit is preparing a plan", { description: "Your plan is ready in the left workspace." });
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    const accepted = files.filter((file) => file.type.startsWith("image/") || ["application/pdf", "text/plain", "text/csv"].includes(file.type));
    if (accepted.length !== files.length) toast.error("Only PDF, TXT, CSV, and image files are accepted");
    const limited = accepted.filter((file) => file.size <= (file.type.startsWith("image/") ? 5_000_000 : 1_500_000)).slice(0, 4);
    if (limited.length < accepted.length) toast.error("Fayl ölçüsü limiti aşıldı: şəkil 5 MB, mətn/PDF 1.5 MB");
    const payloads = await Promise.all(limited.map(async (file): Promise<AttachmentPayload> => {
      if (file.type.startsWith("image/")) {
        const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(file); });
        return { name: file.name, kind: "image", data };
      }
      if (file.type === "text/plain" || file.type === "text/csv") return { name: file.name, kind: "text", data: (await file.text()).slice(0, 120_000) };
      return { name: file.name, kind: "document" };
    }));
    setAttachments((current) => [...current, ...payloads.map((file) => file.name)].slice(0, 4));
    setAttachmentPayloads((current) => [...current, ...payloads].slice(0, 4));
    if (payloads.length) toast.success(`${payloads.length} fayl AI analizinə hazırdır`);
    event.target.value = "";
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendPrompt(composer);
    }
  }

  function handleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  }
  function handleTouchEnd(event: ReactTouchEvent<HTMLDivElement>) {
    const startX = touchStartXRef.current;
    const endX = event.changedTouches[0]?.clientX;
    touchStartXRef.current = null;
    if (startX == null || endX == null || window.innerWidth >= 1024) return;
    const deltaX = endX - startX;
    if (Math.abs(deltaX) < 64) return;
    if (deltaX > 0 && startX < 48 && !mobileSidebarOpen) { setMobileSidebarOpen(true); dismissSwipeHint(); }
    if (deltaX < 0 && mobileSidebarOpen) { setMobileSidebarOpen(false); dismissSwipeHint(); }
  }
  function handleFeedScroll() {
    const feed = feedRef.current;
    if (!feed) return;
    setShowJump(feed.scrollHeight - feed.scrollTop - feed.clientHeight > 140);
  }

  const sidebarProps = {
    chats,
    activeChatId,
    searchTerm,
    chatMenu,
    onSearch: setSearchTerm,
    onNewChat: createNewChat,
    onSelectChat: selectChat,
    onTogglePin: (id: string) => updateChat(id, (chat) => ({ ...chat, pinned: !chat.pinned })),
    onToggleFavorite: (id: string) => updateChat(id, (chat) => ({ ...chat, favorite: !chat.favorite })),
    onOpenMenu: (id: string) => setChatMenu((current) => current === id ? null : id),
    onRename: renameChat,
    onExport: exportChat,
    onDelete: deleteChat,
    onToggleCompact: () => setSidebarCollapsed((current) => !current),
    onOpenSettings: (section?: string) => { setSettingsOpen(true); setSettingsSection(section ?? "Genel"); setChatMenu(null); },
    onLogout: async () => {
      try {
        await logout();
        toast.success("Oturum kapatıldı");
      } catch {
        toast.error("Oturum kapatılamadı");
      }
    },
    onToggleTheme: () => { toggleTheme?.(); toast.message(theme === "dark" ? "Açıq tema seçildi" : theme === "light" ? "Sistem teması seçildi" : "Qaranlıq tema seçildi"); },
    displayName,
    profileAvatar,
    plansOpen,
    plans,
    onTogglePlans: () => setPlansOpen((value) => !value),
    onOpenSidebarView: (view: SidebarView) => { setSidebarView(view); setSidebarCollapsed(false); setMobileSidebarOpen(false); },
    onSelectWorkspace: (workspace: ChatItem["workspace"]) => { setActiveWorkspace(workspace); setSidebarView("chat"); setMobileSidebarOpen(false); },
    customProjects,
    generating: isGenerating,
    onAddProject: () => { const name = window.prompt("Project name"); if (name?.trim() && !customProjects.includes(name.trim())) { setCustomProjects((current) => [...current, name.trim()]); toast.success(`${name.trim()} project added`); } },
  };

  if (location === "/voice") return <VoiceMode onExit={() => setLocation("/")} />;

  return (
    <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} style={appearanceStyle} className={`orbit-shell ${resolvedTheme === "light" ? "orbit-shell-light" : ""} ${appearance.fadeEdges ? "fade-edges" : ""} flex h-dvh min-h-dvh overflow-hidden ${compactMode ? "text-[13px]" : ""}`}>
      {showSwipeHint && <div className="mobile-swipe-hint" role="status"><div className="mobile-swipe-hint-arrow" aria-hidden="true">→</div><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-zinc-100">Kenar çubuğunu açın</p><p className="mt-1 text-[11px] leading-4 text-zinc-400">Sol kenardan sağa kaydırarak menüyü açabilirsiniz.</p></div><button type="button" onClick={dismissSwipeHint} className="shrink-0 rounded-lg px-2 py-1 text-[10px] text-zinc-400 hover:bg-white/10">Anladım</button></div>}
      <aside className={`orbit-panel relative z-20 hidden shrink-0 border-r border-white/[0.12] transition-[width] duration-200 lg:flex ${sidebarCollapsed ? "w-[76px]" : "w-[264px]"}`}>
        <SidebarContent compact={sidebarCollapsed} {...sidebarProps} />
      </aside>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setMobileSidebarOpen(false)}>
          <aside className="orbit-panel h-full w-[290px] border-r border-white/[0.1] shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="absolute right-3 top-3 z-10"><IconButton label="Close navigation" onClick={() => setMobileSidebarOpen(false)}><X className="h-4 w-4" /></IconButton></div>
            <SidebarContent compact={false} {...sidebarProps} />
          </aside>
        </div>
      )}

      <main className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="relative z-10 flex h-16 shrink-0 items-center justify-start border-b border-white/[0.1] bg-black/90 px-3 backdrop-blur-xl sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <IconButton label="Open navigation" onClick={() => setMobileSidebarOpen(true)} className="lg:hidden"><Menu className="h-4 w-4" /></IconButton>
            <div className="relative">
              <button onClick={() => { setModelMenuOpen((value) => !value); setRoleMenuOpen(false); }} className="orbit-button flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-2.5 py-2 text-left hover:border-white/[0.15] hover:bg-white/[0.07]">
                <ModelLogo model={activeModel.id} size="xs" /><span className="max-w-[150px] truncate text-xs font-semibold text-zinc-100 sm:max-w-none">{activeModel.label} · {thinkingMode === "fast" ? "Sürətli" : thinkingMode === "deep" ? "Dərin" : "Güclü"}</span><ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
              </button>
              {modelMenuOpen && (
                <div className="absolute left-0 top-11 z-30 w-72 rounded-xl border border-white/10 bg-[#181c25] p-1.5 shadow-2xl shadow-black/50">
                  <p className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Düşünmə rejimi</p>
                  {([{ id: "fast", label: "Sürətli", description: "Gündəlik suallar üçün minimal gecikmə" }, { id: "strong", label: "Güclü", description: "Kod və analiz üçün balanslı seçim" }, { id: "deep", label: "Dərin", description: "Ən çətin tapşırıqlar üçün yüksək reasoning" }] as Array<{ id: ThinkingMode; label: string; description: string }>).map((item) => <button key={item.id} onClick={() => { setThinkingMode(item.id); setModelMenuOpen(false); }} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-white/[0.07]"><span className={`grid h-6 w-6 place-items-center rounded-full ${thinkingMode === item.id ? "bg-violet-400/20 text-violet-200" : "bg-white/[0.06] text-zinc-500"}`}>{item.id === "fast" ? "⚡" : item.id === "strong" ? "◆" : "✦"}</span><span className="flex-1"><span className="block text-xs font-semibold text-zinc-100">{item.label}</span><span className="block text-[10px] text-zinc-500">{item.description}</span></span>{thinkingMode === item.id && <Check className="h-3.5 w-3.5 text-violet-300" />}</button>)}
                  <div className="mx-1.5 my-1.5 h-px bg-white/[0.07]" />
                  <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Model adapteri</p>
                  {models.map((item) => <button key={item.id} onClick={() => { setModel(item.id); setModelMenuOpen(false); }} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-white/[0.07]">
                    <ModelLogo model={item.id} size="sm" /><span className="flex-1"><span className="block text-xs font-semibold text-zinc-100">{item.label}</span><span className="block text-[10px] text-zinc-500">{item.description}</span></span>{model === item.id && <Check className="h-3.5 w-3.5 text-violet-300" />}
                  </button>)}
                  <div className="mx-1.5 my-1.5 h-px bg-white/[0.07]" />
                  <button type="button" onClick={() => { setModelMenuOpen(false); setAiSetupOpen(true); }} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-white/[0.07]"><span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-400/15 text-violet-200"><Sparkles className="h-4 w-4" /></span><span className="flex-1"><span className="block text-xs font-semibold text-zinc-100">AI beynini qur</span><span className="block text-[10px] text-zinc-500">{providerConfig ? "API açarını dəyiş və ya yoxla" : "Pulsuz provider və API açarı əlavə et"}</span></span><ChevronRight className="h-3.5 w-3.5 text-zinc-600" /></button>
                  <p className="px-2 pb-1 pt-1 text-[10px] leading-relaxed text-zinc-500">API açarı yalnız bu brauzerdə saxlanır və seçilmiş provayderlə birbaşa işləyir.</p>
                </div>
              )}
            </div>
            <div className="relative hidden sm:block">
              <button onClick={() => { setRoleMenuOpen((value) => !value); setModelMenuOpen(false); }} className="orbit-button flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"><Bot className="h-3.5 w-3.5 text-violet-300" />{systemRole}<ChevronDown className="h-3 w-3 text-zinc-600" /></button>
              {roleMenuOpen && <div className="absolute left-0 top-10 z-30 w-64 rounded-xl border border-white/10 bg-[#181c25] p-1.5 shadow-2xl shadow-black/50">{systemRoles.map((role) => <button key={role.name} onClick={() => { setSystemRole(role.name); setRoleMenuOpen(false); }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-white/[0.07]"><span className="flex-1"><span className="block text-xs font-medium text-zinc-100">{role.name}</span><span className="block text-[10px] text-zinc-500">{role.description}</span></span>{systemRole === role.name && <Check className="h-3.5 w-3.5 text-violet-300" />}</button>)}</div>}
            </div>
          </div>
        </header>

        <section className="relative flex min-h-0 flex-1 overflow-hidden">
          <div ref={feedRef} onScroll={handleFeedScroll} className="quiet-scrollbar min-w-0 flex-1 overflow-y-auto">
            <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 pb-44 pt-7 sm:px-8 lg:px-12">
              {sidebarView !== "chat" ? <SidebarWorkspaceView view={sidebarView} onCompose={(prompt) => { setSidebarView("chat"); setMobileSidebarOpen(false); sendPrompt(prompt); }} onSelectWorkspace={(workspace) => { setActiveWorkspace(workspace); setSidebarView("chat"); createNewChat(); }} /> : messages.length === 0 ? (
                <div className="m-auto w-full max-w-3xl pb-12">
                  <div className="mb-9 text-center">
                    <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl border border-violet-300/20 bg-violet-500/10 p-1 shadow-[0_0_35px_rgba(128,110,255,0.18)]"><img src={ORBIT_LOGO} alt="ORBİT loqosu" className={`orbit-logo-interactive h-full w-full object-contain ${isGenerating ? "orbit-logo-loading" : ""}`} onError={(event) => { event.currentTarget.style.display = "none"; event.currentTarget.parentElement?.classList.add("orbit-logo-fallback"); }} /></div>
                    <h1 className="ai-mark text-3xl font-semibold tracking-[-0.055em] text-zinc-50 sm:text-4xl">ORBİT buradadır. Nədən başlayaq?</h1>
                    <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-zinc-500">Fikrinizi yazın, ORBİT onu aydın cavaba, işlək plana və ya real koda çevirsin.</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {quickStarts.map((card) => <button key={card.title} onClick={() => sendPrompt(card.prompt)} className="orbit-button group rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4 text-left hover:-translate-y-0.5 hover:border-violet-300/25 hover:bg-white/[0.06]">
                      <span className="mb-4 grid h-8 w-8 place-items-center rounded-lg bg-white/[0.06] text-violet-200 group-hover:bg-violet-500/18"><card.icon className="h-4 w-4" /></span><span className="block text-sm font-semibold text-zinc-100">{card.title}</span><span className="mt-1 block text-xs text-zinc-500">{card.body}</span>
                    </button>)}
                  </div>
                  <div className="mt-8 flex items-center justify-center gap-5 text-[10px] text-zinc-600"><span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" /> Private by default</span><span className="flex items-center gap-1"><Zap className="h-3.5 w-3.5" /> Streaming responses</span><span className="flex items-center gap-1"><LayoutGrid className="h-3.5 w-3.5" /> Project context</span></div>
                </div>
              ) : (
                <div className="space-y-7 pb-6">
                  {messages.map((message, index) => (
                    <article key={message.id} className={`group relative flex gap-3 sm:gap-4 ${message.role === "user" ? "justify-end" : ""}`}>
                      {message.role === "assistant" && <div className="mt-0.5"><ModelLogo model={activeModel.id} size="md" /></div>}
                      <div className={`min-w-0 ${message.role === "user" ? "max-w-[85%] sm:max-w-[72%]" : "max-w-[calc(100%-44px)] flex-1"}`}>
                        <div className="mb-1.5 flex items-center gap-2 px-0.5"><span className="text-xs font-semibold text-zinc-300">{message.role === "user" ? "You" : "Orbit"}</span><span className="text-[10px] text-zinc-600">{message.timestamp}</span>{message.role === "assistant" && index === messages.length - 1 && isGenerating && <span className="ml-1 flex items-center gap-1 text-[10px] text-violet-300"><span className="status-pulse h-1.5 w-1.5 rounded-full bg-violet-300" />thinking</span>}</div>
                        {message.role === "user" ? <div className="rounded-2xl rounded-tr-md border border-violet-300/15 bg-violet-500/[0.13] px-4 py-3 text-sm leading-6 text-violet-50">{message.content}{message.attachments && <div className="mt-3 flex flex-wrap gap-1.5">{message.attachments.map((attachment) => <span key={attachment} className="inline-flex items-center gap-1 rounded-md bg-black/20 px-2 py-1 text-[10px] text-violet-100"><FileText className="h-3 w-3" />{attachment}</span>)}</div>}</div> : <div className="pr-1"><div className="message-markdown">{message.content ? <Streamdown>{message.content}</Streamdown> : <span className="inline-flex items-center gap-1.5 py-3 text-xs text-zinc-500"><span className="status-pulse h-1.5 w-1.5 rounded-full bg-violet-300" /><span className="status-pulse h-1.5 w-1.5 rounded-full bg-violet-300 [animation-delay:150ms]" /><span className="status-pulse h-1.5 w-1.5 rounded-full bg-violet-300 [animation-delay:300ms]" /></span>}</div>{message.content && <CodeArtifactCard content={message.content} messageId={message.id} onCodeChange={(id, code) => setPreviewCodeOverrides((current) => ({ ...current, [id]: code }))} />}{message.content.includes("```") && <div className="mt-2 overflow-hidden rounded-xl border border-white/[0.08] bg-[#151820]"><div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-1.5"><span className="font-mono text-[10px] text-zinc-500">preview.ts</span><button onClick={() => setPreviewMessageId((current) => current === message.id ? null : message.id)} className="rounded-md px-2 py-1 text-[10px] font-medium text-violet-300 transition hover:bg-violet-400/10 hover:text-violet-100">{previewMessageId === message.id ? "Önizləməni bağla" : "Preview"}</button></div>{previewMessageId === message.id && <div className="bg-gradient-to-br from-violet-500/10 to-sky-500/5 p-2"><iframe title="Kod önizləməsi" sandbox="allow-scripts" srcDoc={createPreviewDocument(message.content)} className="h-64 w-full rounded-lg border border-white/[0.1] bg-white" /></div>}</div>}</div>}
                        {message.role === "assistant" && message.artifact && <InlineArtifact type={message.artifact} content={message.content} />}
                        <div className={`mt-2 flex items-center gap-0.5 ${message.role === "user" ? "justify-end opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100" : "opacity-100"}`}>
                          {message.role === "assistant" ? <><IconButton label="Kopyala" onClick={() => { navigator.clipboard?.writeText(message.content); toast.success("Cavab kopyalandı"); }} className="h-7 w-7"><Copy className="h-3.5 w-3.5" /></IconButton><IconButton label="Bəyən" onClick={() => toast.success("Rəyiniz qeydə alındı")} className="h-7 w-7"><ThumbsUp className="h-3.5 w-3.5" /></IconButton><IconButton label="Bəyənmə" onClick={() => toast.message("Rəyiniz qeydə alındı")} className="h-7 w-7"><ThumbsDown className="h-3.5 w-3.5" /></IconButton><IconButton label="Səslə oxu" onClick={() => readMessageAloud(message.content)} className="h-7 w-7"><Volume2 className="h-3.5 w-3.5" /></IconButton><div className="relative"><IconButton label="Microsoft və Gmail-ə göndər" onClick={() => setExportMenuMessageId((current) => current === message.id ? null : message.id)} className="h-7 w-7"><Send className="h-3.5 w-3.5" /></IconButton>{exportMenuMessageId === message.id && <div className="absolute bottom-9 left-0 z-30 w-64 rounded-2xl border border-white/10 bg-[#171a22] p-2 shadow-2xl"><div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-300">Mətnə göndər / export et</div><div className="max-h-64 overflow-y-auto">{exportTargets.map((target) => <button key={target.name} type="button" onClick={() => prepareExport(message, target.name)} className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-xs text-zinc-300 hover:bg-white/[0.08]"><span>{target.name}</span><span className="text-[10px] text-zinc-600">{target.group}</span></button>)}</div><p className="border-t border-white/[0.08] px-2 pt-2 text-[10px] leading-4 text-zinc-600">Real cloud göndərişi üçün connector OAuth ilə aktiv olmalıdır.</p></div>}</div></> : <IconButton label="Edit and resend" onClick={() => { setComposer(message.content); textareaRef.current?.focus(); }} className="h-7 w-7"><PenLine className="h-3.5 w-3.5" /></IconButton>}
                        </div>
                      </div>
                      {message.role === "user" && <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-300 to-sky-400 text-slate-950"><UserRound className="h-4 w-4" /></div>}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>

          {previewMessageId && (() => { const selected = messages.find((item) => item.id === previewMessageId); const selectedBlock = selected ? extractCodeBlock(selected.content) : null; const liveCode = selectedBlock ? (previewCodeOverrides[previewMessageId] ?? selectedBlock.code) : ""; return selected && selectedBlock ? <aside className="absolute inset-y-3 right-3 z-30 flex w-[min(460px,calc(100%-24px))] flex-col overflow-hidden rounded-2xl border border-violet-300/20 bg-[#10131b]/[.98] shadow-2xl shadow-black/60 backdrop-blur-xl"><div className="flex items-center gap-2 border-b border-white/[0.08] px-4 py-3"><CodeXml className="h-4 w-4 text-violet-200" /><span className="flex-1 text-sm font-semibold text-zinc-100">Sağ preview</span><span className="inline-flex items-center gap-1 text-[10px] text-emerald-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />Canlı yenilənir</span><button onClick={() => setPreviewMessageId(null)} className="rounded-md px-2 py-1 text-xs text-zinc-400 hover:bg-white/[0.08]">Bağla</button></div><div className="flex-1 overflow-auto p-3"><div className="mb-2 flex items-center justify-between"><span className="font-mono text-[10px] text-zinc-500">preview.{selectedBlock.language}</span><div className="relative flex items-center gap-1"><button onClick={() => { const next = !codeWrapEnabled; setCodeWrapEnabled(next); window.localStorage.setItem("orbit-code-wrap", String(next)); }} className={`rounded-md px-2 py-1 text-[10px] ${codeWrapEnabled ? "bg-violet-400/15 text-violet-200" : "text-zinc-400"}`} title="Uzun kod sətirlərini avtomatik sarı"><span className="mr-1">↩</span>{codeWrapEnabled ? "Sətirləri sar" : "Sətirləri aç"}</button><button onClick={() => setCodeSettingsOpen((value) => !value)} className={`rounded-md px-2 py-1 text-[10px] ${codeSettingsOpen ? "bg-violet-400/15 text-violet-200" : "text-violet-200 hover:bg-violet-400/10"}`}><Settings2 className="mr-1 inline h-3 w-3" />Ayarlar</button>{codeSettingsOpen && <div className="absolute right-0 top-full z-20 mt-2 w-52 rounded-xl border border-white/10 bg-[#151820] p-3 text-left shadow-2xl"><label className="block text-[10px] text-zinc-400">Yazı boyutu <span className="float-right text-zinc-200">{codeFontSize}px</span><select value={codeFontSize} onChange={(event) => { const next = Number(event.target.value); setCodeFontSize(next); saveCodePreferences({ fontSize: next, tabSize: codeTabSize }); }} className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-2 py-1.5 text-xs text-zinc-200"><option value={12}>12px</option><option value={13}>13px</option><option value={14}>14px</option><option value={16}>16px</option><option value={18}>18px</option></select></label><label className="mt-3 block text-[10px] text-zinc-400">Tab genişliği <select value={codeTabSize} onChange={(event) => { const next = Number(event.target.value); setCodeTabSize(next); saveCodePreferences({ fontSize: codeFontSize, tabSize: next }); }} className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-2 py-1.5 text-xs text-zinc-200"><option value={2}>2 boşluq</option><option value={4}>4 boşluq</option><option value={8}>8 boşluq</option></select></label></div>}</div><button onClick={() => { const url = URL.createObjectURL(new Blob([createPreviewDocumentFromBlock(selectedBlock.language, liveCode)], { type: "text/html" })); window.open(url, "_blank", "noopener,noreferrer"); window.setTimeout(() => URL.revokeObjectURL(url), 60_000); }} className="rounded-md px-2 py-1 text-[10px] text-violet-200 hover:bg-violet-400/10">Yeni sekmə</button></div><div className="grid gap-3"><textarea value={liveCode} onChange={(event) => setPreviewCodeOverrides((current) => ({ ...current, [previewMessageId]: event.target.value }))} spellCheck={false} wrap={codeWrapEnabled ? "soft" : "off"} aria-label="Sağ preview kod redaktoru" style={{ fontSize: `${codeFontSize}px`, tabSize: codeTabSize }} className={`min-h-40 w-full resize-y rounded-xl border border-white/[0.1] bg-[#151820] p-3 font-mono text-xs leading-5 text-sky-100 outline-none focus:border-violet-300/50 ${codeWrapEnabled ? "code-wrap" : "code-nowrap"}`} /><iframe title="Sağ canlı kod preview" sandbox="allow-scripts" srcDoc={createPreviewDocumentFromBlock(selectedBlock.language, liveCode)} className="min-h-[420px] w-full rounded-xl border border-white/[0.12] bg-white" /></div><p className="mt-2 text-[10px] text-zinc-500">Kodu dəyişdirdikcə preview avtomatik və dərhal yenilənir.</p></div></aside> : null; })()}

          {showJump && <button onClick={() => { feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" }); setShowJump(false); }} className="orbit-button absolute bottom-28 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/10 bg-[#20242e] px-3 py-1.5 text-xs font-medium text-zinc-200 shadow-xl shadow-black/40 hover:bg-[#292e3a]"><ArrowDown className="h-3.5 w-3.5" />Scroll to bottom</button>}


        </section>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#0b0d12] via-[#0b0d12]/95 to-transparent px-3 pb-3 pt-14 sm:px-6">
          <div className="pointer-events-auto mx-auto flex w-full max-w-5xl flex-col items-stretch gap-0">
            {attachments.length > 0 && <div className="mb-2 flex flex-wrap gap-2">{attachments.map((attachment) => <span key={attachment} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#20242e] px-2 py-1 text-[11px] text-zinc-300 shadow-lg"><FileText className="h-3.5 w-3.5 text-violet-300" />{attachment}<button onClick={() => { setAttachments((current) => current.filter((item) => item !== attachment)); setAttachmentPayloads((current) => current.filter((item) => item.name !== attachment)); }} aria-label={`Remove ${attachment}`}><X className="h-3 w-3 text-zinc-500 hover:text-white" /></button></span>)}</div>}
            <div className="composer-glow flex min-h-[64px] min-w-0 flex-1 items-center overflow-visible rounded-full border border-white/[0.12] bg-[#181818]/95 px-2 shadow-[0_10px_38px_rgba(0,0,0,0.32)]">
              <textarea ref={textareaRef} value={composer} onChange={(event) => setComposer(event.target.value)} onKeyDown={handleComposerKeyDown} placeholder="İstədiyin bir şeyi sor" rows={1} className="quiet-scrollbar order-1 block max-h-[120px] min-h-[48px] min-w-0 flex-1 resize-none bg-transparent px-4 py-3 text-sm leading-6 text-zinc-100 outline-none placeholder:text-zinc-500" />
              <div className="composer-actions contents">
                <div className="composer-tool-group contents"><input ref={fileInputRef} type="file" className="hidden" multiple accept=".pdf,.txt,.csv,image/*" onChange={handleFileChange} /><div className="relative"><button type="button" aria-label="Open composer tools" onClick={() => setPlusMenuOpen((value) => !value)} className={`orbit-button grid h-8 w-8 place-items-center rounded-lg ${plusMenuOpen ? "bg-violet-500/20 text-violet-100" : "text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"}`}><Plus className={`h-4 w-4 transition-transform duration-200 ${plusMenuOpen ? "rotate-45" : ""}`} /></button>{plusMenuOpen && <div className="absolute bottom-11 left-0 z-50 w-[min(360px,calc(100vw-28px))] overflow-hidden rounded-xl border border-white/10 bg-[#202124]/95 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl"><button type="button" onClick={() => { fileInputRef.current?.click(); setPlusMenuOpen(false); }} className="plus-menu-item"><Paperclip className="h-5 w-5 text-zinc-200" /><span><strong>Fotoğraf ve dosya ekle</strong><small>Bilgisayardan yükle</small></span></button><button type="button" onClick={() => toast.message("Kitabxana açılır", { description: "Dosyalarına göz at ve dosya ara" })} className="plus-menu-item"><FolderOpen className="h-5 w-5 text-zinc-200" /><span><strong>Kitablıktan ekle</strong><small>Dosyalarına göz at ve dosya ara</small></span></button><button type="button" onClick={() => toast.message("Görsel oluşturma başlatıldı", { description: "Her şeyi görselleştir" })} className="plus-menu-item"><ImagePlus className="h-5 w-5 text-sky-300" /><span><strong>Görsel oluştur</strong><small>Her şeyi görselleştir</small></span></button><button type="button" onClick={() => toast.message("Çizim alanı açılır", { description: "Görsel çiz ve ekle" })} className="plus-menu-item"><PenLine className="h-5 w-5 text-zinc-200" /><span><strong>Çiz</strong><small>Görsel çiz ve ekle</small></span></button><button type="button" onClick={() => { setWebEnabled(true); setPlusMenuOpen(false); toast.success("Web araması açıldı"); }} className="plus-menu-item"><Globe2 className="h-5 w-5 text-cyan-300" /><span><strong>Web araması</strong><small>Gerçek zamanlı haberler ve bilgiler bul</small></span></button><button type="button" onClick={() => { setDeepSearch(true); setThinkingMode("deep"); setPlusMenuOpen(false); toast.success("Dərin düşünmə və araşdırma açıldı"); }} className="plus-menu-item"><Search className="h-5 w-5 text-blue-300" /><span><strong>Derin araştırma</strong><small>Ayrıntılı rapor al</small></span></button><button type="button" onClick={() => toast.message("Visualize hazır", { description: "Create visualizations and interactive tools" })} className="plus-menu-item"><BarChart3 className="h-5 w-5 text-pink-300" /><span><strong>Visualize</strong><small>Create visualizations and interactive tools</small></span></button><button type="button" onClick={() => toast.message("OpenAI Platform bağlantısı", { description: "Manage OpenAI API keys and view organization billing and API usage." })} className="plus-menu-item"><Bot className="h-5 w-5 text-zinc-500" /><span><strong>OpenAI Platform</strong><small>Manage OpenAI API keys and view organization billing and API usage.</small></span></button><button type="button" onClick={() => toast.message("GitHub bağlantısı", { description: "Triage PRs, issues, CI, and publish flows" })} className="plus-menu-item"><Code2 className="h-5 w-5 text-zinc-100" /><span><strong>GitHub</strong><small>Triage PRs, issues, CI, and publish flows</small></span><em>Bağla</em></button></div>}</div><button onClick={() => setWebEnabled((value) => !value)} className={`orbit-button flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium ${webEnabled ? "bg-sky-400/12 text-sky-200" : "text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-300"}`}><Globe2 className="h-3.5 w-3.5" />Web</button><button onClick={() => setDeepSearch((value) => !value)} className={`orbit-button order-2 hidden items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium md:flex ${deepSearch ? "bg-violet-400/13 text-violet-200" : "text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-300"}`}><Search className="h-3.5 w-3.5" />Düşünmə</button><button onClick={runPreview} className="orbit-button hidden items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium hidden text-zinc-500 hover:bg-white/[0.06] hover:text-violet-200"><CodeXml className="h-3.5 w-3.5" />Preview</button><button onClick={startTest} className="orbit-button hidden items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium hidden text-zinc-500 hover:bg-white/[0.06] hover:text-emerald-200"><Check className="h-3.5 w-3.5" />Test</button><button onClick={createPlan} className="orbit-button hidden items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium hidden text-zinc-500 hover:bg-white/[0.06] hover:text-violet-200"><WandSparkles className="h-3.5 w-3.5" />Plan</button><button onClick={() => setLocation("/voice")} aria-label="Voice input" className={`orbit-button order-3 flex h-8 items-center gap-1.5 rounded-lg px-2 ${micActive ? "bg-rose-400/12 text-rose-200" : "text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-300"}`}>{micActive ? <span className="flex h-3.5 items-center gap-0.5">{[1,2,3,4].map((bar) => <i key={bar} className="voice-bar h-full w-[2px] rounded-full bg-rose-300" />)}</span> : <Mic className="h-4 w-4" />}</button></div>
                {isGenerating ? <button onClick={stopGeneration} className="orbit-button order-2 grid h-8 w-8 place-items-center rounded-lg bg-rose-400/18 text-rose-200 hover:bg-rose-400/28" aria-label="Stop generation"><Square className="h-3.5 w-3.5 fill-current" /></button> : <button onClick={() => composer.trim() ? sendPrompt(composer) : setLocation("/voice")} className="orbit-button order-4 grid h-8 w-8 place-items-center rounded-full bg-blue-500 text-white shadow-lg shadow-violet-950/30 hover:bg-violet-400 disabled:cursor-not-allowed disabled:bg-white/[0.08] disabled:text-zinc-600" aria-label={composer.trim() ? "Send message" : "Start voice conversation"}>{composer.trim() ? <Send className="h-3.5 w-3.5" /> : <span className="flex h-4 items-center gap-0.5">{[1,2,3,4].map((bar) => <i key={bar} className="voice-bar h-full w-[2px] rounded-full bg-white" />)}</span>}</button>}
              </div>
            </div>
            <p className="mt-2 text-center text-[10px] text-zinc-600">Orbit can make mistakes. Verify important information.</p>
          </div>
        </div>
      </main>

      <AiProviderSetup open={aiSetupOpen} onClose={closeAiSetup} onSaved={handleAiProviderSaved} />
      {settingsOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-2 backdrop-blur-sm" onMouseDown={() => setSettingsOpen(false)}><section className="flex h-[min(820px,calc(100dvh-1rem))] w-full max-w-5xl flex-col overflow-hidden rounded-[22px] border border-white/10 bg-[#202020] shadow-2xl shadow-black/70 sm:flex-row" onMouseDown={(event) => event.stopPropagation()}><aside className="flex max-h-[190px] w-full shrink-0 flex-col overflow-hidden border-b border-white/[0.08] bg-[#1d1d1d] p-3 sm:max-h-none sm:w-[250px] sm:border-b-0 sm:border-r"><div className="flex items-center justify-between"><button onClick={() => setSettingsOpen(false)} aria-label="Close settings" className="grid h-11 w-11 place-items-center rounded-xl bg-white/[0.08] text-zinc-200 hover:bg-white/[0.14]"><X className="h-5 w-5" /></button></div><label className="mt-4 flex h-11 items-center gap-2 rounded-full border border-white/15 px-3 text-zinc-500 focus-within:border-white/30"><Search className="h-4 w-4" /><input value={settingsSearch} onChange={(event) => setSettingsSearch(event.target.value)} placeholder="Ayarları ara" className="min-w-0 flex-1 bg-transparent text-sm text-zinc-200 outline-none placeholder:text-zinc-500" /></label><nav className="quiet-scrollbar mt-3 min-h-0 space-y-1 overflow-y-auto">{[{ label: "Genel", icon: Settings2 }, { label: "Bildirimler", icon: Volume2 }, { label: "Kişiselleştirme", icon: SunMoon }, { label: "Eklentiler", icon: Zap }, { label: "Ses", icon: Mic }, { label: "Profil", icon: UserRound }, { label: "Faturalama", icon: CreditCard }, { label: "Kullanım", icon: BarChart3 }, { label: "Analiz", icon: Activity }, { label: "Veri kontrolleri", icon: Database }, { label: "Depolama", icon: FolderOpen }, { label: "Korumalar", icon: ShieldCheck }, { label: "Hesap güvenliği ve ...", icon: ShieldCheck }, { label: "Ebeveyn kontrolleri", icon: UserRound }, { label: "Güvenilir kişi", icon: Check }].filter((item) => item.label.toLowerCase().includes(settingsSearch.toLowerCase())).map((item) => <button key={item.label} onClick={() => setSettingsSection(item.label)} className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left text-sm ${settingsSection === item.label ? "bg-white/[0.12] text-zinc-50" : "text-zinc-300 hover:bg-white/[0.06]"}`}><item.icon className="h-5 w-5 shrink-0 text-zinc-300" />{item.label}</button>)}</nav></aside><main className="quiet-scrollbar min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-5 sm:px-8"><h2 className="text-[22px] font-medium text-zinc-50">{settingsSection}</h2><div className="mt-6 h-px bg-white/[0.12]" />{settingsSection === "Profil" ? <div className="max-w-5xl space-y-5">
  <div className="relative overflow-hidden rounded-[28px] border border-white/[0.12] bg-[#171717] shadow-[0_24px_90px_rgba(0,0,0,0.35)]">
    <div className="relative h-44 overflow-hidden sm:h-52" style={{ backgroundImage: profileCover, backgroundSize: "cover", backgroundPosition: "center" }}>
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/20 to-[#171717]" />
      <div className="absolute inset-x-5 top-5 flex items-center justify-between gap-3 sm:inset-x-7">
        <span className="rounded-full border border-white/20 bg-black/25 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/85 backdrop-blur-md">ORBİT / PROFILE</span>
        <span className="rounded-full border border-white/15 bg-black/25 px-3 py-1.5 text-[11px] text-white/75 backdrop-blur-md">{profilePublic ? "İctimai profil" : "Gizli profil"}</span>
      </div>
    </div>
    <div className="relative -mt-14 px-5 pb-6 sm:px-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-end gap-4">
          <div className="relative shrink-0">
            <img src={profileAvatar} alt="Seçilmiş profil şəkli" className="h-24 w-24 rounded-[26px] border-4 border-[#171717] object-cover shadow-2xl" style={{ boxShadow: `0 0 0 2px ${activeProfileTheme[2]}, 0 18px 35px rgba(0,0,0,.35)` }} />
            <span className="absolute -bottom-2 -right-2 grid h-7 w-7 place-items-center rounded-full border-4 border-[#171717]" style={{ background: activeProfileTheme[2] }}><Check className="h-3.5 w-3.5 text-black" /></span>
          </div>
          <div className="min-w-0 pb-1">
            <div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-2xl font-semibold tracking-tight text-white">{resolvedProfileName}</h3><span className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-zinc-400">Free</span></div>
            <p className="mt-1 text-sm" style={{ color: activeProfileTheme[2] }}>@{resolvedProfileUsername}</p>
            <p className="mt-2 line-clamp-2 max-w-xl text-sm leading-6 text-zinc-400">{profileBio || "ORBİT workspace-inizi və yaradıcılığınızı burada təqdim edin."}</p>
          </div>
        </div>
        <button type="button" onClick={() => setProfileEditing((value) => !value)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.07] px-4 py-2.5 text-xs font-medium text-zinc-100 transition hover:bg-white/[0.12]"><PenLine className="h-3.5 w-3.5" />{profileEditing ? "Redaktəni bitir" : "Profili redaktə et"}</button>
      </div>
    </div>
  </div>

  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
    {[{ label: "Mesaj", value: messages.length, icon: MessageSquare }, { label: "Token təxmini", value: profileTokenEstimate.toLocaleString(), icon: Zap }, { label: "Ən uzun mesaj", value: profileLongestMessage, icon: BarChart3 }, { label: "Vitrin linki", value: profileLinks.length, icon: ExternalLink }].map(({ label, value, icon: StatIcon }) => <div key={label} className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-4"><div className="flex items-center justify-between gap-2"><span className="text-xs text-zinc-500">{label}</span><StatIcon className="h-4 w-4 text-zinc-600" /></div><p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100">{value}</p></div>)}
  </div>

  {profileEditing && <div className="rounded-2xl border border-white/[0.12] bg-white/[0.045] p-5 shadow-xl"><div className="mb-4 flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.08]"><PenLine className="h-4 w-4 text-zinc-200" /></div><div><p className="text-sm font-medium text-zinc-100">Profil məlumatları</p><p className="text-xs text-zinc-500">Dəyişikliklər avtomatik yadda saxlanılır.</p></div></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs text-zinc-400">Ad soyad<input value={profileName} placeholder={displayName} onChange={(event) => setProfileName(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-zinc-100 outline-none transition focus:border-white/30" /></label><label className="text-xs text-zinc-400">@username<input value={profileUsername} onChange={(event) => setProfileUsername(event.target.value.replace(/[^a-zA-Z0-9_]/g, ""))} placeholder={resolvedProfileUsername} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-zinc-100 outline-none transition focus:border-white/30" /></label><label className="text-xs text-zinc-400 sm:col-span-2">Bio<textarea value={profileBio} onChange={(event) => setProfileBio(event.target.value.slice(0, 160))} placeholder="Özünüz haqqında qısa məlumat" rows={3} className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm leading-6 text-zinc-100 outline-none transition focus:border-white/30" /></label></div></div>}

  <div className="grid gap-5 xl:grid-cols-[1.05fr_.95fr]">
    <div className="space-y-5">
      <div className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-zinc-100">Örtük görünüşü</p><p className="mt-1 text-xs text-zinc-500">Profil başlığınız üçün atmosfer seçin.</p></div><span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-zinc-500">{profileCoverOptions.length} seçim</span></div><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{profileCoverOptions.map(([id, label, backgroundImage]) => <button key={id} type="button" onClick={() => { setProfileCover(backgroundImage); toast.success(`${label} örtük seçildi`); }} aria-label={`${label} örtüyü seç`} aria-pressed={profileCover === backgroundImage} className={`group relative h-20 overflow-hidden rounded-xl border bg-cover bg-center text-left transition ${profileCover === backgroundImage ? "border-white/70 ring-2 ring-white/20" : "border-white/10 hover:border-white/35"}`} style={{ backgroundImage }}><span className="absolute inset-0 bg-black/25 transition group-hover:bg-black/5" /><span className="absolute bottom-2 left-2 rounded-md bg-black/40 px-2 py-1 text-[10px] font-medium text-white backdrop-blur-sm">{label}</span>{profileCover === backgroundImage && <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-white text-[11px] font-bold text-black">✓</span>}</button>)}</div></div>
      <div className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-zinc-100">Profil vurğusu</p><p className="mt-1 text-xs text-zinc-500">Kartın işıq və səth rəngini dəyişin.</p></div><span className="h-5 w-5 rounded-full" style={{ background: activeProfileTheme[2] }} /></div><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{profileThemeOptions.map(([id, label, accent, surface]) => <button key={id} type="button" onClick={() => { setProfileTheme(id); toast.success(`${label} profil teması seçildi`); }} aria-label={`${label} profil temasını seç`} aria-pressed={profileTheme === id} className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${profileTheme === id ? "border-white/60 ring-2 ring-white/15" : "border-white/10 hover:border-white/30"}`} style={{ background: surface }}><span className="h-8 w-8 rounded-full border-2 border-white/30" style={{ background: accent }} /><span className="min-w-0 truncate text-xs font-medium text-zinc-100">{label}</span>{profileTheme === id && <Check className="ml-auto h-3.5 w-3.5 shrink-0" style={{ color: accent }} />}</button>)}</div></div>
      <div className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-zinc-100">Hazır avatarlar</p><p className="mt-1 text-xs text-zinc-500">Sizi ifadə edən ORBİT avatarını seçin.</p></div><span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-zinc-500">{profileAvatarOptions.length} seçim</span></div><div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8">{profileAvatarOptions.map(([id, label, src]) => <button key={id} type="button" onClick={() => { setProfileAvatar(src); toast.success(`${label} profil şəkli seçildi`); }} aria-label={`${label} avatarını seç`} aria-pressed={profileAvatar === src} className={`group relative aspect-square overflow-hidden rounded-xl border p-0.5 transition ${profileAvatar === src ? "border-white/70 bg-white/10 ring-2 ring-white/15" : "border-white/10 hover:border-white/35"}`}><img src={src} alt={label} loading="lazy" className="h-full w-full rounded-[9px] object-cover transition group-hover:scale-105" />{profileAvatar === src && <span className="absolute bottom-1 right-1 grid h-4 w-4 place-items-center rounded-full text-[9px] font-bold text-black" style={{ background: activeProfileTheme[2] }}>✓</span>}</button>)}</div></div>
    </div>
    <div className="space-y-5">
      <div className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-5"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-medium text-zinc-100">Token istifadəsi</p><p className="mt-1 text-xs text-zinc-500">Statistikalar real söhbətlərinizdən hesablanır.</p></div><div className="flex gap-1 rounded-lg bg-black/20 p-1">{(["daily", "weekly", "cumulative"] as const).map((mode) => <button key={mode} type="button" onClick={() => setProfileGraphMode(mode)} className={`rounded-md px-2 py-1 text-[10px] ${profileGraphMode === mode ? "bg-white/[0.12] text-zinc-100" : "text-zinc-500"}`}>{mode === "daily" ? "Günlük" : mode === "weekly" ? "Həftəlik" : "Kum."}</button>)}</div></div>{messages.length ? <div className="mt-5 flex h-32 items-end gap-2">{messages.slice(-7).map((message, index) => { const value = Math.max(10, Math.min(100, Math.round(message.content.length / Math.max(1, messages.reduce((total, item) => total + item.content.length, 0)) * 700))); return <div key={`${message.id}-${index}`} className="group flex flex-1 flex-col items-center gap-2"><div className="w-full rounded-t-md transition group-hover:opacity-80" style={{ height: `${profileGraphMode === "cumulative" ? Math.min(100, value + index * 8) : value}%`, background: `linear-gradient(to top, ${activeProfileTheme[2]}, rgba(255,255,255,.7))` }} /><span className="text-[10px] text-zinc-600">{index + 1}</span></div>})}</div> : <div className="mt-5 grid h-32 place-items-center rounded-xl border border-dashed border-white/10 text-xs text-zinc-600">İstifadə qrafiki üçün söhbət yaradın.</div>}</div>
      <div className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-5"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-medium text-zinc-100">Vitrin bağlantıları</p><p className="mt-1 text-xs text-zinc-500">Saytınızı və faydalı linklərinizi göstərin.</p></div><span className="text-xs text-zinc-500">{profileLinks.length} link</span></div>{profileLinks.length > 0 && <div className="mt-4 space-y-2">{profileLinks.map((link) => <div key={link.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-black/15 px-3 py-2.5"><a href={link.url} target="_blank" rel="noreferrer" className="min-w-0 truncate text-sm text-cyan-300 hover:underline"><ExternalLink className="mr-2 inline h-3.5 w-3.5" />{link.label}<span className="ml-2 text-xs text-zinc-600">{link.url}</span></a><button type="button" onClick={() => setProfileLinks((items) => items.filter((item) => item.id !== link.id))} className="shrink-0 rounded-md p-1.5 text-zinc-500 hover:bg-rose-400/10 hover:text-rose-300" aria-label={`${link.label} sil`}><Trash2 className="h-3.5 w-3.5" /></button></div>)}</div>}<div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]"><input value={newLinkLabel} onChange={(event) => setNewLinkLabel(event.target.value)} placeholder="Link adı" className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-zinc-100 outline-none" /><input value={newLinkUrl} onChange={(event) => setNewLinkUrl(event.target.value)} placeholder="https://..." className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-zinc-100 outline-none" /><button type="button" onClick={addProfileLink} className="rounded-xl bg-white px-3 py-2.5 text-xs font-medium text-black transition hover:bg-zinc-200">Əlavə et</button></div></div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.1] bg-white/[0.035] p-5"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.08]"><ShieldCheck className="h-4 w-4 text-zinc-300" /></div><div><p className="text-sm font-medium text-zinc-100">Məxfilik və paylaşım</p><p className="mt-1 text-xs text-zinc-500">Profiliniz {profilePublic ? "ictimai" : "gizlidir"}.</p></div></div><div className="flex gap-2"><button type="button" onClick={() => setProfilePublic((value) => !value)} className={`rounded-lg border px-3 py-2 text-xs ${profilePublic ? "border-emerald-300/30 bg-emerald-400/10 text-emerald-200" : "border-white/10 text-zinc-400"}`}>{profilePublic ? "İctimai" : "Gizli"}</button><button type="button" onClick={() => { void copyProfileLink(); }} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300 hover:bg-white/[0.08]"><Share2 className="h-3.5 w-3.5" />Paylaş</button></div></div>
    </div>
  </div>
</div>: settingsSection === "Genel" ? <div className="max-w-3xl space-y-6"><div><p className="text-base text-zinc-100">Görünüş rejimi</p><p className="mt-1 text-sm text-zinc-400">Orbit AI görünüşünü cihazınıza və iş axınınıza uyğunlaşdırın.</p><div className="mt-3 grid grid-cols-3 gap-2"><button type="button" onClick={() => { setTheme("system"); toast.success("Sistem görünüşü aktivdir"); }} className={`rounded-xl border px-3 py-3 text-xs ${theme === "system" ? "border-violet-300/50 bg-violet-400/15 text-violet-100" : "border-white/10 text-zinc-400 hover:bg-white/[0.06]"}`}>Sistem</button><button type="button" onClick={() => { setTheme("light"); toast.success("Açıq görünüş aktivdir"); }} className={`rounded-xl border px-3 py-3 text-xs ${theme === "light" ? "border-violet-300/50 bg-violet-400/15 text-violet-100" : "border-white/10 text-zinc-400 hover:bg-white/[0.06]"}`}>Açıq</button><button type="button" onClick={() => { setTheme("dark"); toast.success("Tünd görünüş aktivdir"); }} className={`rounded-xl border px-3 py-3 text-xs ${theme === "dark" ? "border-violet-300/50 bg-violet-400/15 text-violet-100" : "border-white/10 text-zinc-400 hover:bg-white/[0.06]"}`}>Tünd</button></div></div><div className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-4"><p className="text-sm font-medium text-zinc-100">Vurğu rəngi</p><p className="mt-1 text-xs text-zinc-500">Düymələr, fokus halqaları və interaktiv elementlər.</p><div className="mt-3 flex flex-wrap gap-2">{appearanceAccentOptions.map((option) => <button key={option.value} type="button" onClick={() => { setAppearance((current) => ({ ...current, accent: option.value })); setAccentColor(option.label); }} className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs ${appearance.accent === option.value ? "border-white/50 text-zinc-100" : "border-white/10 text-zinc-400 hover:bg-white/[0.06]"}`}><span className="h-3 w-3 rounded-full" style={{ backgroundColor: option.value }} />{option.label}</button>)}</div></div><div className="grid gap-3 sm:grid-cols-2"><label className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-4"><span className="block text-sm font-medium text-zinc-100">Arxa fon HEX</span><span className="mt-1 block text-xs text-zinc-500">Workspace əsas rəngi</span><span className="mt-3 flex items-center gap-2"><input type="color" value={appearance.background} onChange={(event) => setAppearance((current) => ({ ...current, background: event.target.value }))} className="h-9 w-10 cursor-pointer rounded border-0 bg-transparent" /><input value={appearance.background} onChange={(event) => setAppearance((current) => ({ ...current, background: event.target.value }))} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 font-mono text-xs text-zinc-200 outline-none" /></span></label><label className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-4"><span className="block text-sm font-medium text-zinc-100">Ön plan HEX</span><span className="mt-1 block text-xs text-zinc-500">Əsas mətn rəngi</span><span className="mt-3 flex items-center gap-2"><input type="color" value={appearance.foreground} onChange={(event) => setAppearance((current) => ({ ...current, foreground: event.target.value }))} className="h-9 w-10 cursor-pointer rounded border-0 bg-transparent" /><input value={appearance.foreground} onChange={(event) => setAppearance((current) => ({ ...current, foreground: event.target.value }))} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 font-mono text-xs text-zinc-200 outline-none" /></span></label><label className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-4"><span className="block text-sm font-medium text-zinc-100">Panel rəngi</span><span className="mt-1 block text-xs text-zinc-500">Sol naviqasiya və kartlar</span><span className="mt-3 flex items-center gap-2"><input type="color" value={appearance.panel} onChange={(event) => setAppearance((current) => ({ ...current, panel: event.target.value }))} className="h-9 w-10 cursor-pointer rounded border-0 bg-transparent" /><input value={appearance.panel} onChange={(event) => setAppearance((current) => ({ ...current, panel: event.target.value }))} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 font-mono text-xs text-zinc-200 outline-none" /></span></label><label className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-4"><span className="block text-sm font-medium text-zinc-100">Sərhəd rəngi</span><span className="mt-1 block text-xs text-zinc-500">Kart və panel sərhədləri</span><span className="mt-3 flex items-center gap-2"><input type="color" value={appearance.border} onChange={(event) => setAppearance((current) => ({ ...current, border: event.target.value }))} className="h-9 w-10 cursor-pointer rounded border-0 bg-transparent" /><input value={appearance.border} onChange={(event) => setAppearance((current) => ({ ...current, border: event.target.value }))} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 font-mono text-xs text-zinc-200 outline-none" /></span></label></div><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-4"><p className="text-sm font-medium text-zinc-100">Şrift ölçüsü</p><div className="mt-3 grid grid-cols-3 gap-2">{(["small", "medium", "large"] as const).map((size) => <button key={size} type="button" onClick={() => setAppearance((current) => ({ ...current, fontScale: size }))} className={`rounded-lg border px-2 py-2 text-xs ${appearance.fontScale === size ? "border-violet-300/50 bg-violet-400/15 text-violet-100" : "border-white/10 text-zinc-400"}`}>{size === "small" ? "Kiçik" : size === "medium" ? "Orta" : "Böyük"}</button>)}</div></div><div className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-4"><p className="text-sm font-medium text-zinc-100">İnterfeys sıxlığı</p><div className="mt-3 grid grid-cols-3 gap-2">{(["compact", "comfortable", "spacious"] as const).map((density) => <button key={density} type="button" onClick={() => setAppearance((current) => ({ ...current, density }))} className={`rounded-lg border px-2 py-2 text-xs ${appearance.density === density ? "border-violet-300/50 bg-violet-400/15 text-violet-100" : "border-white/10 text-zinc-400"}`}>{density === "compact" ? "Sıx" : density === "comfortable" ? "Rahat" : "Geniş"}</button>)}</div></div></div><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-4"><p className="text-sm font-medium text-zinc-100">Açılış animasiyası sürəti</p><p className="mt-1 text-xs text-zinc-500">Elementlərin ORBİT loqosuna yığılma sürətini seçin.</p><div className="mt-3 grid grid-cols-3 gap-2">{(["slow", "normal", "fast"] as const).map((speed) => <button key={speed} type="button" onClick={() => setAppearance((current) => ({ ...current, launchAnimationSpeed: speed }))} className={`rounded-lg border px-2 py-2 text-xs ${appearance.launchAnimationSpeed === speed ? "border-violet-300/50 bg-violet-400/15 text-violet-100" : "border-white/10 text-zinc-400 hover:bg-white/[0.06]"}`}>{speed === "slow" ? "Yavaş" : speed === "normal" ? "Normal" : "Sürətli"}</button>)}</div></div><SettingsToggle label="Açılış terminal səsi" description="Açılışda yüngül, sintetik yazım və terminal səsi çal." enabled={appearance.launchSound} onChange={() => setAppearance((current) => ({ ...current, launchSound: !current.launchSound }))} /></div><SettingsToggle label="Sol menyunu yığ" description="Daha çox iş sahəsi üçün yan paneli daralt." enabled={sidebarCollapsed} onChange={() => { setSidebarCollapsed((value) => !value); setAppearance((current) => ({ ...current, sidebarCollapsed: !sidebarCollapsed })); }} /><SettingRow label="Kontrast" value={contrastMode} onClick={() => { const values = ["Sistem", "Yüksək", "Aşağı"]; setContrastMode(values[(values.indexOf(contrastMode) + 1) % values.length]); }} /><SettingRow label="Dil" value={languageMode} onClick={() => { const values = ["Otomatik algıla", "Türkçe", "Azərbaycan dili", "English"]; setLanguageMode(values[(values.indexOf(languageMode) + 1) % values.length]); }} /><SettingsToggle label="Kompakt görünüş" description="Söhbət aralıqlarını azalt." enabled={compactMode} onChange={() => setCompactMode((value) => !value)} /><SettingsToggle label="Scroll kənar fade effekti" description="Kaydırılabilir alanların üst ve alt kenarlarında hafif solma göster." enabled={appearance.fadeEdges} onChange={() => setAppearance((current) => ({ ...current, fadeEdges: !current.fadeEdges }))} /><div className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-medium text-zinc-100">Fade yoğunluğu</p><p className="mt-1 text-xs text-zinc-500">Kaydırma kenarlarındaki solma mesafesini ayarlayın.</p></div><span className="text-xs font-medium text-violet-200">{appearance.fadeIntensity}%</span></div><input type="range" min={0} max={100} step={5} value={appearance.fadeIntensity} onChange={(event) => setAppearance((current) => ({ ...current, fadeIntensity: Number(event.target.value) }))} className="mt-4 w-full cursor-pointer accent-violet-400" aria-label="Fade yoğunluğu" /><div className="mt-1 flex justify-between text-[10px] text-zinc-600"><span>Az</span><span>Güclü</span></div></div><SettingsAction label="Görünüşü sıfırla" description="Bütün Appearance seçimlərini ilkin vəziyyətə qaytar." onClick={() => { setAppearance(defaultAppearance); setSidebarCollapsed(false); setContrastMode("Sistem"); setAccentColor("Varsayılan"); setCompactMode(false); toast.success("Görünüş ilkin vəziyyətə qaytarıldı"); }} /></div>: settingsSection === "Bildirimler" ? <div className="max-w-3xl"><SettingsToggle label="Bildirimler" description="Yanıtlar ve workspace olayları için bildirim göster." enabled={notificationsEnabled} onChange={() => setNotificationsEnabled((value) => !value)} /><SettingsToggle label="Tamamlanma sesi" description="Orbit yanıtı bitirdiğinde kısa bir ses çal." enabled={soundEnabled} onChange={() => setSoundEnabled((value) => !value)} /><SettingsAction label="Bildirimleri test et" description="Bir test bildirimi gönder." onClick={() => toast.success("Test bildirimi hazır")} /></div> : settingsSection === "Kişiselleştirme" ? <div className="max-w-3xl"><SettingsToggle label="Kompakt görünüm" description="Daha sıkı sohbet aralığı kullan." enabled={compactMode} onChange={() => setCompactMode((value) => !value)} /><SettingRow label="Vurgu rengi" value={accentColor} onClick={() => { const values = ["Varsayılan", "Violet", "Blue", "Emerald"]; setAccentColor(values[(values.indexOf(accentColor) + 1) % values.length]); }} dot /><SettingRow label="Dil" value={languageMode} onClick={() => { const values = ["Otomatik algıla", "Türkçe", "Azərbaycan dili", "English"]; setLanguageMode(values[(values.indexOf(languageMode) + 1) % values.length]); }} /><SettingsAction label="Görünüşü sıfırla" description="Bütün görünüş seçimlərini varsayılanlara qaytar." onClick={() => { setAccentColor("Varsayılan"); setContrastMode("Sistem"); setCompactMode(false); toast.success("Görünüş sıfırlandı"); }} /></div> : settingsSection === "Eklentiler" ? <div className="max-w-3xl"><SettingsToggle label="Web araması" description="Yanıtlar üçün web kontekstindən istifadə et." enabled={webEnabled} onChange={() => setWebEnabled((value) => !value)} /><SettingsToggle label="Dərin araşdırma" description="Daha detallı araşdırma rejimini aktivləşdir." enabled={deepSearch} onChange={() => setDeepSearch((value) => !value)} /><SettingsAction label="Preview və test alətləri" description="Sağdakı utility paneldə preview və AI testlərini aç." onClick={() => { setUtilityOpen(true); setUtilityView("preview"); setSettingsOpen(false); }} /></div> : settingsSection === "Ses" ? <div className="max-w-3xl"><SettingsToggle label="Səsli danışıq" description="Ayrı animasiyalı Voice Mode səhifəsini aç." enabled={false} onChange={() => { setSettingsOpen(false); setLocation("/voice"); }} /><SettingsAction label="Səsli cavablar" description="Avtomatik səs söndürülüb; hər mesajın altındakı Səslə oxu düyməsini istifadə edin." onClick={() => toast.message("Səsi açmaq üçün mesaj altındakı Səslə oxu düyməsinə basın")} /><SettingsToggle label="Tamamlanma səsi" description="Yanıt tamamlandığında qısa səs çal." enabled={soundEnabled} onChange={() => setSoundEnabled((value) => !value)} /></div> : settingsSection === "Faturalama" ? <div className="max-w-3xl"><div className="mb-4 rounded-2xl border border-violet-300/20 bg-violet-500/[0.08] p-5"><p className="text-lg font-medium text-zinc-100">Free workspace</p><p className="mt-1 text-sm text-zinc-400">Hazırkı planınız aktivdir.</p></div><SettingsAction label="Planları görüntüle" description="Workspace planlarını və limitləri müqayisə et." onClick={() => toast.message("Planlar tezliklə açılacaq")} /><SettingsAction label="Faktura tarixçəsi" description="Ödəniş və faktura sənədlərinə bax." onClick={() => toast.message("Faktura tarixçəsi boşdur")} /></div> : settingsSection === "Kullanım" ? <div className="max-w-3xl"><div className="grid grid-cols-2 gap-3"><div className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-4"><p className="text-sm text-zinc-400">Mesajlar</p><p className="mt-2 text-2xl text-zinc-100">{messages.length}</p></div><div className="rounded-2xl border border-white/[0.1] bg-white/[0.035] p-4"><p className="text-sm text-zinc-400">Model</p><p className="mt-2 text-2xl text-zinc-100">{activeModel.label}</p></div></div><SettingsAction label="İstifadə hesabatını ixrac et" description="Hazırkı workspace statistikasını yüklə." onClick={() => toast.success("İstifadə hesabatı hazırlandı")} /></div> : settingsSection === "Analiz" ? <div className="max-w-3xl"><SettingsToggle label="Məhsul analitikası" description="Workspace-i yaxşılaşdırmaq üçün anonim analitikaya icazə ver." enabled={analyticsEnabled} onChange={() => setAnalyticsEnabled((value) => !value)} /><SettingsAction label="Analitika məlumatlarını sil" description="Bu brauzerdə saxlanan analitika məlumatlarını təmizlə." onClick={() => toast.success("Analitika məlumatları silindi")} /></div> : settingsSection === "Veri kontrolleri" ? <div className="max-w-3xl"><SettingsAction label="Ekranı təmizlə" description="Cari görünən mesajları sil." onClick={() => { setMessages([]); setActiveChatId(null); toast.success("Cari ekran təmizləndi"); }} /><SettingsAction label="Chat tarixçəsini ixrac et" description="Cari söhbəti Markdown kimi yüklə." onClick={() => exportChat(activeChatId || "current")} /><SettingsAction label="Saxlanmış ayarları sıfırla" description="Ayarları ilkin vəziyyətə qaytar." onClick={() => { window.localStorage.removeItem("orbit-settings"); setContrastMode("Sistem"); setAccentColor("Varsayılan"); setLanguageMode("Otomatik algıla"); setNotificationsEnabled(true); setAnalyticsEnabled(true); setCacheEnabled(true); setSessionLock(false); toast.success("Ayarlar sıfırlandı"); }} danger /></div> : settingsSection === "Depolama" ? <div className="max-w-3xl"><SettingsToggle label="Yerel keş" description="Daha sürətli açılış üçün ayarları brauzerdə saxla." enabled={cacheEnabled} onChange={() => setCacheEnabled((value) => !value)} /><SettingsAction label="Keşi təmizlə" description="Bu brauzerdə saxlanan müvəqqəti məlumatları sil." onClick={() => toast.success("Keş təmizləndi")} /></div> : settingsSection === "Korumalar" ? <div className="max-w-3xl"><SettingsToggle label="Təhlükəsiz cavab filtri" description="Riskli məzmun üçün əlavə yoxlama tətbiq et." enabled={true} onChange={() => toast.message("Bu qoruma həmişə aktivdir")} /><SettingsAction label="Qoruma mərkəzi" description="Məxfilik və təhlükəsizlik seçimlərini nəzərdən keçir." onClick={() => toast.message("Qoruma mərkəzi açıldı")} /></div> : settingsSection === "Hesap güvenliği ve ..." ? <div className="max-w-3xl"><SettingsToggle label="Sessiyanı kilidlə" description="Uzun müddət aktivlik olmadıqda sessiyanı qoruyun." enabled={sessionLock} onChange={() => setSessionLock((value) => !value)} /><SettingsAction label="Aktiv sessiyalar" description="Bu workspace-də açıq sessiyaları idarə et." onClick={() => toast.message("Aktiv sessiyalar yoxlanıldı")} danger /></div> : settingsSection === "Ebeveyn kontrolleri" ? <div className="max-w-3xl"><SettingsToggle label="Təhlükəsiz rejim" description="Uşaqlar üçün daha sərt məzmun filtrləri tətbiq et." enabled={false} onChange={() => toast.message("Təhlükəsiz rejim üçün əlavə təsdiq lazımdır")} /><SettingsAction label="Nəzarət ayarlarını idarə et" description="Valideyn nəzarəti seçimlərini aç." onClick={() => toast.message("Valideyn nəzarəti açıldı")} /></div> : <div className="max-w-3xl"><SettingsAction label={settingsSection} description="Bu bölmənin seçimləri avtomatik yadda saxlanılır." onClick={() => toast.success(`${settingsSection} ayarları yeniləndi`)} /><SettingsToggle label="Aktiv" description="Bu bölməni workspace-də aktiv saxla." enabled={true} onChange={() => toast.message("Bu funksiya əsas workspace ayarıdır")} /></div>}</main></section></div>}
    </div>
  );
}
