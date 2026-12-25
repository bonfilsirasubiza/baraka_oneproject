import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const ThemeContext = createContext(null);
const KEY = "baraka.theme";

const readSaved = () => {
  try { return localStorage.getItem(KEY) || "system"; } catch { return "system"; }
};
const systemDark = () => Boolean(window.matchMedia?.("(prefers-color-scheme: dark)").matches);

function apply(preference) {
  const dark = preference === "dark" || (preference === "system" && systemDark());
  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  root.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0F1512" : "#FAFAF7");
}

/** Light / dark / system theme. Saved in localStorage, applied on <html data-theme>. */
export function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState(readSaved);

  useEffect(() => {
    apply(preference);
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onChange = () => { if (preference === "system") apply("system"); };
    mq?.addEventListener("change", onChange);
    return () => mq?.removeEventListener("change", onChange);
  }, [preference]);

  const setPreference = useCallback((next) => {
    setPreferenceState(next);
    try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
  }, []);

  const resolved = preference === "dark" || (preference === "system" && systemDark()) ? "dark" : "light";
  const value = useMemo(() => ({ preference, resolved, setPreference, toggle: () => setPreference(resolved === "dark" ? "light" : "dark") }), [preference, resolved, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext) ?? { preference: "light", resolved: "light", setPreference: () => {}, toggle: () => {} };
}

/** True when motion should stay calm (reduced motion, touch, small screens, weak devices). */
export function useCalmMotion() {
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia?.("(pointer: fine)");
    const mem = navigator.deviceMemory ?? 8;
    const cores = navigator.hardwareConcurrency ?? 8;
    const weak = mem <= 2 || cores <= 2;
    const update = () => setCalm(Boolean(mq?.matches || !fine?.matches || window.innerWidth < 1024 || weak));
    update();
    mq?.addEventListener("change", update);
    window.addEventListener("resize", update);
    return () => { mq?.removeEventListener("change", update); window.removeEventListener("resize", update); };
  }, []);
  return calm;
}
