import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, Globe, Moon, Search, Sun, Bookmark, Type } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, setTheme, setSearchOpen, setDrawerOpen, progress, lang, setLang, languages, fontFamily, setFontFamily, fontSize, setFontSize } = useApp();
  const [canBack, setCanBack] = useState(true);
  const [canForward, setCanForward] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onPop = () => { setCanBack(window.history.length > 1); setCanForward(false); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [location.pathname]);

  const go = (fn) => { fn(); setTimeout(() => setCanForward(true), 0); };

  return (
    <header className="fixed inset-x-0 top-0 z-40 glass border-b border-black/5 dark:border-white/10 sepia:border-black/10">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-2 px-3 sm:px-5">
        <button onClick={() => navigate("/")} className="flex shrink-0 items-center gap-2 rounded-full px-2 py-1.5 transition hover:bg-black/5 dark:hover:bg-white/10" aria-label="WikiLens home">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-paper dark:bg-paper dark:text-ink font-serif text-lg font-bold">W</span>
          <span className="hidden font-serif text-lg font-semibold tracking-tight sm:block">WikiLens</span>
        </button>

        <div className="hidden items-center gap-1 md:flex">
          <button disabled={!canBack} onClick={() => go(() => window.history.back())} aria-label="Back" className="grid h-9 w-9 place-items-center rounded-full transition enabled:hover:bg-black/5 enabled:dark:hover:bg-white/10 disabled:opacity-30">
            <ArrowLeft size={18} />
          </button>
          <button disabled={!canForward} onClick={() => go(() => window.history.forward())} aria-label="Forward" className="grid h-9 w-9 place-items-center rounded-full transition enabled:hover:bg-black/5 enabled:dark:hover:bg-white/10 disabled:opacity-30">
            <ArrowRight size={18} />
          </button>
        </div>

        <button onClick={() => setSearchOpen(true)} className="mx-auto flex h-10 w-full max-w-xl items-center gap-2.5 rounded-full border border-black/10 bg-black/[0.04] px-4 text-sm text-zinc-500 transition hover:bg-black/[0.06] dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-400 dark:hover:bg-white/10">
          <Search size={16} className="shrink-0" />
          <span className="flex-1 text-left">Search Wikipedia…</span>
          <kbd className="hidden rounded-md border border-black/10 bg-white px-1.5 py-0.5 text-[11px] font-medium text-zinc-500 dark:border-white/15 dark:bg-white/10 dark:text-zinc-400 sm:block">⌘K</kbd>
        </button>

        <div className="hidden items-center gap-1 lg:flex">
          <label className="flex items-center gap-1.5 rounded-full px-2 py-1.5 text-sm hover:bg-black/5 dark:hover:bg-white/10">
            <Globe size={16} className="text-zinc-500" />
            <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language edition" className="cursor-pointer bg-transparent text-sm outline-none">
              {languages.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
          </label>
          <div className="relative">
            <button onClick={() => setMenuOpen((v) => !v)} aria-label="Reading settings" className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-black/5 dark:hover:bg-white/10">
              <Type size={18} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-11 w-64 rounded-2xl glass border border-black/10 p-4 shadow-xl dark:border-white/10">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Theme</p>
                <div className="mb-4 flex gap-1 rounded-full bg-black/5 p-1 dark:bg-white/10">
                  {["light", "dark", "sepia"].map((t) => (
                    <button key={t} onClick={() => setTheme(t)} className={`flex-1 rounded-full px-2 py-1.5 text-xs font-medium capitalize ${theme === t ? "bg-white shadow dark:bg-zinc-800" : ""}`}>{t}</button>
                  ))}
                </div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Typeface</p>
                <div className="mb-4 flex gap-1 rounded-full bg-black/5 p-1 dark:bg-white/10">
                  {["serif", "sans"].map((f) => (
                    <button key={f} onClick={() => setFontFamily(f)} className={`flex-1 rounded-full px-2 py-1.5 text-xs font-medium capitalize ${fontFamily === f ? "bg-white shadow dark:bg-zinc-800" : ""}`}>{f}</button>
                  ))}
                </div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Text size</p>
                <div className="flex items-center gap-2">
                  <button onClick={() => setFontSize((s) => Math.max(15, s - 1))} className="h-8 w-8 rounded-full border border-black/10 text-sm dark:border-white/15">A−</button>
                  <span className="flex-1 text-center text-sm">{fontSize}px</span>
                  <button onClick={() => setFontSize((s) => Math.min(22, s + 1))} className="h-8 w-8 rounded-full border border-black/10 text-base dark:border-white/15">A+</button>
                </div>
              </div>
            )}
          </div>
          <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle dark mode" className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-black/5 dark:hover:bg-white/10">
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button onClick={() => setDrawerOpen(true)} aria-label="Bookmarks and history" className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-black/5 dark:hover:bg-white/10">
            <Bookmark size={18} />
          </button>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-black/5 dark:bg-white/10">
        <div className="h-full bg-amber-500 transition-[width] duration-150 ease-out" style={{ width: `${progress}%` }} />
      </div>
    </header>
  );
}
