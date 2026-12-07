import { useEffect, useState } from "react";
import { setGlassTempo } from "@/components/liquid-glass/engine";

if (typeof window !== "undefined") {
  setGlassTempo("quick");
}

export function getIsDark(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

export function setDarkMode(dark: boolean): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {
    /* storage may be blocked; the toggle still works for this visit */
  }
}

export function useDarkMode(): [boolean, (dark: boolean) => void] {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setGlassTempo("quick");
    const sync = () => setDark(document.documentElement.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  const update = (next: boolean) => {
    setDark(next);
    setDarkMode(next);
  };

  return [dark, update];
}

/** Explicit hex accent for Switch / RangeSlider / Checkbox (which cannot read CSS variables). */
export function useAccentHex(): string {
  const [dark] = useDarkMode();
  return dark ? "#6aa7e8" : "#095cac";
}
