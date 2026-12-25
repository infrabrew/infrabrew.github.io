import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, Clock, Globe, Moon, Sun, Trash2, Type, X } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function Drawer() {
  const { drawerOpen, setDrawerOpen, bookmarks, history, clearHistory, lang, setLang, languages, theme, setTheme, fontFamily, setFontFamily, fontSize, setFontSize, toggleBookmark } = useApp();
  const navigate = useNavigate();
  const open = (title) => { setDrawerOpen(false); navigate(`/article/${encodeURIComponent(title)}`); };

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          <motion.div className="fixed inset-0 z-[68] bg-black/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawerOpen(false)} />
          <motion.aside role="dialog" aria-modal="true" aria-label="Saved and history"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed inset-y-0 right-0 z-[69] flex w-full max-w-sm flex-col bg-white shadow-2xl dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-black/5 px-5 py-4 dark:border-white/10">
              <h2 className="font-serif text-lg font-semibold">Library</h2>
              <button onClick={() => setDrawerOpen(false)} aria-label="Close library" className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><X size={18} /></button>
            </div>
            <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
              <section>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500"><Bookmark size={13} /> Bookmarks</h3>
                {bookmarks.length === 0
                  ? <p className="text-sm text-zinc-500">Nothing saved yet. Tap the bookmark on any article.</p>
                  : <ul className="space-y-1">{bookmarks.map((b) => (
                    <li key={`${b.lang}:${b.title}`} className="flex items-center gap-2">
                      <button onClick={() => open(b.title)} className="flex-1 truncate rounded-xl px-3 py-2.5 text-left text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10">{b.title}</button>
                      <button onClick={() => toggleBookmark(b)} aria-label={`Remove ${b.title}`} className="grid h-8 w-8 place-items-center rounded-full text-zinc-400 hover:bg-black/5 dark:hover:bg-white/10"><Trash2 size={14} /></button>
                    </li>
                  ))}</ul>}
              </section>

              <section>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500"><Clock size={13} /> Reading history</h3>
                {history.length === 0
                  ? <p className="text-sm text-zinc-500">Articles you open will appear here.</p>
                  : <>
                    <ul className="space-y-1">{history.slice(0, 15).map((h) => (
                      <li key={`${h.lang}:${h.title}`}> <button onClick={() => open(h.title)} className="w-full truncate rounded-xl px-3 py-2.5 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10">{h.title}</button></li>
                    ))}</ul>
                    <button onClick={clearHistory} className="mt-2 text-xs font-medium text-red-500">Clear history</button>
                  </>}
              </section>

              <section>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500"><Globe size={13} /> Language edition</h3>
                <div className="flex flex-wrap gap-2">
                  {languages.map((l) => (
                    <button key={l.code} onClick={() => setLang(l.code)} className={`rounded-full px-3.5 py-2 text-sm font-medium transition ${lang === l.code ? "bg-ink text-paper dark:bg-paper dark:text-ink" : "border border-black/10 dark:border-white/15"}`}>{l.label}</button>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500"><Type size={13} /> Appearance</h3>
                <div className="flex gap-1 rounded-full bg-black/5 p-1 dark:bg-white/10">
                  {["light", "dark", "sepia"].map((t) => (
                    <button key={t} onClick={() => setTheme(t)} className={`flex flex-1 items-center justify-center gap-1 rounded-full px-2 py-2 text-xs font-medium capitalize ${theme === t ? "bg-white shadow dark:bg-zinc-800" : ""}`}>
                      {t === "dark" ? <Moon size={13} /> : <Sun size={13} />}{t}
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button onClick={() => setFontFamily(fontFamily === "serif" ? "sans" : "serif")} className="flex-1 rounded-full border border-black/10 px-3 py-2 text-sm dark:border-white/15">{fontFamily === "serif" ? "Serif" : "Sans"} typeface</button>
                  <button onClick={() => setFontSize((s) => Math.max(15, s - 1))} className="h-9 w-9 rounded-full border border-black/10 dark:border-white/15">A−</button>
                  <span className="w-10 text-center text-sm">{fontSize}px</span>
                  <button onClick={() => setFontSize((s) => Math.min(22, s + 1))} className="h-9 w-9 rounded-full border border-black/10 dark:border-white/15">A+</button>
                </div>
              </section>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
