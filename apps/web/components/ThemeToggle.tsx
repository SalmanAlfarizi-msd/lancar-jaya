"use client";
import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const preference = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setDark(document.documentElement.dataset.theme === "dark");
    const system = () => {
      let saved = null;
      try { saved = localStorage.getItem("lancar-jaya-theme"); } catch {}
      if (saved !== "light" && saved !== "dark") document.documentElement.dataset.theme = preference.matches ? "dark" : "light";
      sync();
    };
    const storage = (event: StorageEvent) => {
      if (event.key !== "lancar-jaya-theme" && event.key !== null) return;
      document.documentElement.dataset.theme = event.newValue === "dark" || (event.newValue !== "light" && preference.matches) ? "dark" : "light";
      sync();
    };
    sync(); preference.addEventListener("change", system); window.addEventListener("storage", storage);
    return () => { preference.removeEventListener("change", system); window.removeEventListener("storage", storage); };
  }, []);
  return <button className="icon theme-toggle" aria-label={dark ? "Aktifkan mode terang" : "Aktifkan mode gelap"} title={dark ? "Mode terang" : "Mode gelap"} onClick={() => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next; setDark(next === "dark");
    try { localStorage.setItem("lancar-jaya-theme", next); } catch {}
  }}>
    <svg className="theme-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M20.5 13.3A8.8 8.8 0 0 1 10.7 3.5 8.8 8.8 0 1 0 20.5 13.3Z" /></svg>
    <svg className="theme-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></svg>
  </button>;
}
