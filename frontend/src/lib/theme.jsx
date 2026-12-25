import { createContext, useContext, useEffect, useMemo, useState } from "react";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  useEffect(() => {
    document.documentElement.dataset.theme = "light";
    document.documentElement.classList.remove("dark");
  }, []);

  const value = useMemo(() => ({ preference: "light", setPreference: () => {} }), []);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext) ?? { preference: "light", setPreference: () => {} };
}

export function useCalmMotion() {
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia?.("(pointer: fine)");
    const update = () => setCalm(Boolean(mq?.matches || !fine?.matches || window.innerWidth < 1024));
    update();
    mq?.addEventListener("change", update);
    window.addEventListener("resize", update);
    return () => { mq?.removeEventListener("change", update); window.removeEventListener("resize", update); };
  }, []);
  return calm;
}
