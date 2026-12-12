import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type ThemeChoice = "dark" | "light" | "system";

const STORAGE_KEY = "nexa-theme";

type ThemeState = {
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
  compact: boolean;
  setCompact: (compact: boolean) => void;
};

const ThemeContext = createContext<ThemeState | undefined>(undefined);

function resolve(theme: ThemeChoice) {
  if (theme !== "system") return theme;
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function applyTheme(theme: ThemeChoice) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("light", resolve(theme) === "light");
  root.classList.toggle("dark", resolve(theme) === "dark");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeChoice>("dark");
  const [compact, setCompactState] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) as ThemeChoice | null;
    const initial = stored ?? "dark";
    setThemeState(initial);
    applyTheme(initial);
    setCompactState(window.localStorage.getItem("nexa-compact") === "1");
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("compact-ui", compact);
  }, [compact]);

  const setTheme = useCallback((next: ThemeChoice) => {
    setThemeState(next);
    applyTheme(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const setCompact = useCallback((next: boolean) => {
    setCompactState(next);
    window.localStorage.setItem("nexa-compact", next ? "1" : "0");
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, compact, setCompact }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
