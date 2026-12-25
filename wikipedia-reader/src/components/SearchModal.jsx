import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, CornerDownLeft, Search, Sparkles, X } from "lucide-react";
import { searchSuggestions } from "../api/wikipedia";
import { useApp } from "../context/AppContext";

export default function SearchModal() {
  const { searchOpen, setSearchOpen, lang, recentSearches, clearRecent, recordSearch } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    if (searchOpen) { setQuery(""); setResults([]); setActive(-1); setTimeout(() => inputRef.current?.focus(), 60); }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen || query.trim().length < 1) { setResults([]); return; }
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      try {
        const hits = await searchSuggestions(query, lang, { signal: controller.signal });
        if (!controller.signal.aborted) { setResults(hits); setActive(hits.length ? 0 : -1); }
      } catch { /* aborted or offline — keep previous list */ }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }, 200);
    return () => clearTimeout(timer);
  }, [query, lang, searchOpen]);

  const open = useCallback((title) => {
    recordSearch(title);
    setSearchOpen(false);
    navigate(`/article/${encodeURIComponent(title)}`);
  }, [navigate, recordSearch, setSearchOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(true); }
      if (e.key === "Escape") setSearchOpen(false);
      if (!searchOpen) return;
      if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
      if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
      if (e.key === "Enter" && active >= 0 && results[active]) open(results[active].title);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen, results, active, open, setSearchOpen]);

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/40 px-3 pt-[8vh] backdrop-blur-sm sm:pt-[12vh]"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSearchOpen(false)}>
          <motion.div role="dialog" aria-modal="true" aria-label="Search Wikipedia"
            initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-black/5 px-5 py-4 dark:border-white/10">
              <Search size={20} className="text-zinc-400" />
              <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Wikipedia…" aria-label="Search query"
                className="flex-1 bg-transparent text-lg outline-none placeholder:text-zinc-400" />
              {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-600" />}
              <button onClick={() => setSearchOpen(false)} aria-label="Close search" className="grid h-8 w-8 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><X size={18} /></button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2">
              {query.trim() === "" && recentSearches.length > 0 && (
                <div className="px-3 pb-2 pt-2">
                  <div className="mb-1 flex items-center justify-between">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-400"><Clock size={12} /> Recent</p>
                    <button onClick={clearRecent} className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200">Clear</button>
                  </div>
                  {recentSearches.map((r) => (
                    <button key={r} onClick={() => open(r)} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10">
                      <Clock size={14} className="text-zinc-400" />{r}
                    </button>
                  ))}
                </div>
              )}

              {query.trim() !== "" && results.length === 0 && !loading && (
                <p className="px-4 py-8 text-center text-sm text-zinc-500">No matches for “{query}”. Try a different spelling.</p>
              )}

              {results.map((r, i) => (
                <button key={r.title} onClick={() => open(r.title)} onMouseEnter={() => setActive(i)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${i === active ? "bg-black/[0.05] dark:bg-white/10" : ""}`}>
                  {r.thumbnail
                    ? <img src={r.thumbnail} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                    : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-black/5 font-serif font-bold dark:bg-white/10">{r.title[0]}</span>}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{r.title}</span>
                    {r.description && <span className="block truncate text-xs text-zinc-500">{r.description}</span>}
                  </span>
                  {i === active && <CornerDownLeft size={14} className="shrink-0 text-zinc-400" />}
                </button>
              ))}

              {query.trim() !== "" && results.length > 0 && (
                <button onClick={() => open(query.trim())} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-zinc-600 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/10">
                  <Sparkles size={15} className="text-amber-500" /> Open “{query.trim()}” directly
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
