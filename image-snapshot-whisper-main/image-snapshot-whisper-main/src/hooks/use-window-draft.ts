import { useEffect, useRef, useState } from "react";
import { restoreWindowDraft, type WindowDraft } from "@/lib/window-draft";

export function useWindowDraft(key: string, input: string, duration: number) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<number[]>([]);
  const [remaining, setRemaining] = useState(duration);
  const [started, setStarted] = useState(false);
  const [loaded, setLoaded] = useState<string | null>(null);
  const signature = `${key}:${input}`;
  const ready = loaded === signature;
  const scrollTop = useRef(0);
  const current = useRef<WindowDraft | null>(null);
  const [saveError, setSaveError] = useState(false);

  const save = (draft: WindowDraft) => {
    try {
      localStorage.setItem(key, JSON.stringify(draft));
      setSaveError(false);
    } catch { setSaveError(true); }
  };

  useEffect(() => {
    setAnswers({});
    setChecked([]);
    setRemaining(duration);
    setStarted(false);
    scrollTop.current = 0;
    try {
      const draft = restoreWindowDraft(localStorage.getItem(key), input);
      if (draft) {
        setAnswers(draft.answers);
        setChecked(draft.checked);
        setRemaining(draft.remaining);
        setStarted(draft.started);
        scrollTop.current = draft.scrollTop;
      }
    } catch { setSaveError(true); }
    setLoaded(signature);
  }, [key, input, duration, signature]);

  useEffect(() => {
    if (!ready) return;
    const draft: WindowDraft = { version: 1, input, answers, checked, remaining, started, scrollTop: scrollTop.current };
    current.current = draft;
    save(draft);
  }, [ready, input, answers, checked, remaining, started, key]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveScroll = (value: number) => {
    scrollTop.current = value;
    if (current.current) {
      current.current = { ...current.current, scrollTop: value };
      save(current.current);
    }
  };
  return { answers, setAnswers, checked, setChecked, remaining, setRemaining, started, setStarted, ready, scrollTop, saveScroll, saveError };
}