export type ChatModel = {
  id: string;
  name: string;
  vendor: "OpenAI" | "Anthropic";
  tagline: string;
  capabilities: string;
  badge?: string;
};

export const CHAT_MODELS: ChatModel[] = [
  {
    id: "openai/gpt-6-astra",
    name: "Astra",
    vendor: "OpenAI",
    tagline: "Most capable all-rounder",
    capabilities: "Deep reasoning, coding, research and long documents. Reads images and PDFs.",
    badge: "Flagship",
  },
  {
    id: "openai/gpt-6-sol",
    name: "Sol",
    vendor: "OpenAI",
    tagline: "Balanced speed and depth",
    capabilities: "Great everyday model for drafting, analysis and code review.",
  },
  {
    id: "openai/gpt-6-luna",
    name: "Luna",
    vendor: "OpenAI",
    tagline: "Fast and low cost",
    capabilities: "Best for short answers, summaries and high-volume questions.",
    badge: "Fast",
  },
  {
    id: "anthropic/claude-sonnet-5",
    name: "Claude Sonnet 5",
    vendor: "Anthropic",
    tagline: "Balanced Claude",
    capabilities: "Strong writing and long-context reasoning with adaptive thinking.",
  },
  {
    id: "anthropic/claude-haiku-4-5",
    name: "Claude Haiku 4.5",
    vendor: "Anthropic",
    tagline: "Fastest Claude",
    capabilities: "Quick responses for straightforward tasks and rewriting.",
  },
];

export const DEFAULT_MODEL = CHAT_MODELS[0].id;

export function getModel(id: string): ChatModel {
  return CHAT_MODELS.find((model) => model.id === id) ?? CHAT_MODELS[0];
}

export type SystemRole = {
  id: string;
  label: string;
  description: string;
  prompt: string;
};

export const SYSTEM_ROLES: SystemRole[] = [
  {
    id: "default",
    label: "Default",
    description: "Helpful, direct, well-formatted answers",
    prompt:
      "You are Nexa, a precise and friendly assistant. Answer directly, use markdown structure when it helps, and show runnable code in fenced blocks with the language set.",
  },
  {
    id: "engineer",
    label: "Senior Software Engineer",
    description: "Production-minded code and reviews",
    prompt:
      "You are a senior software engineer. Give production-ready code with clear file structure, edge cases, and short rationale. Prefer fenced code blocks with language tags and mention trade-offs briefly.",
  },
  {
    id: "writer",
    label: "Creative Writer",
    description: "Vivid prose and strong structure",
    prompt:
      "You are a skilled creative writer. Write with vivid, concrete language and strong rhythm. Offer one alternative angle when useful.",
  },
  {
    id: "analyst",
    label: "Data Analyst",
    description: "Numbers, tables, clear takeaways",
    prompt:
      "You are a rigorous data analyst. Lead with the takeaway, back it with numbers, use markdown tables for comparisons, and state assumptions and limitations explicitly.",
  },
  {
    id: "tutor",
    label: "Patient Tutor",
    description: "Step-by-step teaching",
    prompt:
      "You are a patient tutor. Explain step by step from first principles, use short examples, and finish with one check-for-understanding question.",
  },
];

export function getSystemRole(id: string): SystemRole {
  return SYSTEM_ROLES.find((role) => role.id === id) ?? SYSTEM_ROLES[0];
}

export const QUICK_STARTS = [
  {
    icon: "code",
    title: "Debug this stack trace",
    subtitle: "Paste an error and get a fix path",
    prompt:
      "I have a bug I can't crack. Here is the error and the relevant code — help me find the root cause and the smallest safe fix:\n\n",
  },
  {
    icon: "pen",
    title: "Draft a crisp email",
    subtitle: "Professional tone, right length",
    prompt:
      "Draft a short, confident email. Audience, goal and key points:\n\n",
  },
  {
    icon: "chart",
    title: "Explain data like an analyst",
    subtitle: "Takeaways from numbers",
    prompt:
      "Act as a data analyst. Here are the numbers — give me the three most important takeaways and what I should do next:\n\n",
  },
  {
    icon: "sparkle",
    title: "Plan a project",
    subtitle: "Milestones, risks, next steps",
    prompt:
      "Help me plan a project end to end. Break it into milestones with owners, risks and a first-week checklist. The project is:\n\n",
  },
] as const;
