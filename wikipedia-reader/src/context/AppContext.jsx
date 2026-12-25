import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const AppContext = createContext(null);

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "zh", label: "中文" },
  { code: "ja", label: "日本語" },
];

function readJson(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full */ }
}

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem("wikilens:theme") || "light");
  const [fontFamily, setFontFamily] = useState(() => localStorage.getItem("wikilens:font") || "serif");
  const [fontSize, setFontSize] = useState(() => Number(localStorage.getItem("wikilens:fontSize")) || 18);
  const [lang, setLang] = useState(() => localStorage.getItem("wikilens:lang") || "en");
  const [bookmarks, setBookmarks] = useState(() => readJson("wikilens:bookmarks", []));
  const [history, setHistory] = useState(() => readJson("wikilens:history", []));
  const [recentSearches, setRecentSearches] = useState(() => readJson("wikilens:recent", []));
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("sepia", theme === "sepia");
    root.style.setProperty("--reading-font-size", `${fontSize}px`);
    root.style.setProperty("--reading-font-family", fontFamily === "serif"
      ? "'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif"
      : "-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Roboto,sans-serif");
    localStorage.setItem("wikilens:theme", theme);
    localStorage.setItem("wikilens:font", fontFamily);
    localStorage.setItem("wikilens:fontSize", String(fontSize));
    localStorage.setItem("wikilens:lang", lang);
  }, [theme, fontFamily, fontSize, lang]);

  const toggleBookmark = useCallback((entry) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.title === entry.title && b.lang === entry.lang);
      const next = exists ? prev.filter((b) => !(b.title === entry.title && b.lang === entry.lang)) : [entry, ...prev].slice(0, 100);
      writeJson("wikilens:bookmarks", next);
      return next;
    });
  }, []);

  const isBookmarked = useCallback((title) => bookmarks.some((b) => b.title === title && b.lang === lang), [bookmarks, lang]);

  const recordHistory = useCallback((entry) => {
    setHistory((prev) => {
      const next = [entry, ...prev.filter((h) => h.title !== entry.title || h.lang !== entry.lang)].slice(0, 50);
      writeJson("wikilens:history", next);
      return next;
    });
  }, []);

  const recordSearch = useCallback((query) => {
    const q = String(query || "").trim();
    if (!q) return;
    setRecentSearches((prev) => {
      const next = [q, ...prev.filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, 8);
      writeJson("wikilens:recent", next);
      return next;
    });
  }, []);

  const setReadingProgress = useCallback((value) => {
    if (Math.abs(value - progressRef.current) < 0.5) return;
    progressRef.current = value;
    setProgress(value);
  }, []);

  const value = useMemo(() => ({
    theme, setTheme, fontFamily, setFontFamily, fontSize, setFontSize,
    lang, setLang, languages: LANGUAGES,
    bookmarks, toggleBookmark, isBookmarked,
    history, recordHistory, clearHistory: () => { setHistory([]); writeJson("wikilens:history", []); },
    recentSearches, recordSearch, clearRecent: () => { setRecentSearches([]); writeJson("wikilens:recent", []); },
    searchOpen, setSearchOpen, drawerOpen, setDrawerOpen,
    progress, setReadingProgress,
  }), [theme, fontFamily, fontSize, lang, bookmarks, history, recentSearches, searchOpen, drawerOpen, progress, toggleBookmark, isBookmarked, recordHistory, recordSearch, setReadingProgress]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
