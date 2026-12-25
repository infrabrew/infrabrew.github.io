import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ExternalLink } from "lucide-react";
import { fetchSummary, wikipediaUrl } from "../api/wikipedia";
import { useApp } from "../context/AppContext";

/**
 * Hover-peek card for internal links. Attach to the article container:
 *   <LinkPreviewPopover containerRef={ref} onNavigate={go} />
 * 300ms delay, abortable, positioned near the hovered anchor.
 */
export default function LinkPreviewPopover({ containerRef, onNavigate }) {
  const { lang } = useApp();
  const [state, setState] = useState(null); // { title, x, y, summary, loading }
  const timerRef = useRef(null);
  const abortRef = useRef(null);
  const currentTitle = useRef(null);

  useEffect(() => {
    const root = containerRef?.current;
    if (!root) return;

    const show = async (anchor, title) => {
      if (currentTitle.current === title) return;
      currentTitle.current = title;
      const rect = anchor.getBoundingClientRect();
      setState({ title, x: rect.left, y: rect.bottom + 8, summary: null, loading: true });
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const summary = await fetchSummary(title, lang, { signal: controller.signal });
        if (!controller.signal.aborted && currentTitle.current === title) setState((s) => s && s.title === title ? { ...s, summary, loading: false } : s);
      } catch { if (currentTitle.current === title) setState(null); }
    };

    const onOver = (e) => {
      const anchor = e.target.closest?.("a[data-wiki-title]");
      if (!anchor || !root.contains(anchor)) return;
      const title = anchor.getAttribute("data-wiki-title");
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => show(anchor, title), 300);
    };
    const onOut = (e) => {
      if (!e.relatedTarget?.closest?.("a[data-wiki-title]")) {
        clearTimeout(timerRef.current);
        abortRef.current?.abort();
        currentTitle.current = null;
        setState(null);
      }
    };
    root.addEventListener("mouseover", onOver);
    root.addEventListener("mouseout", onOut);
    return () => {
      root.removeEventListener("mouseover", onOver);
      root.removeEventListener("mouseout", onOut);
      clearTimeout(timerRef.current);
      abortRef.current?.abort();
    };
  }, [containerRef, lang]);

  if (!state) return null;
  const left = Math.max(12, Math.min(state.x, window.innerWidth - 340));

  return (
    <motion.div role="tooltip" aria-label={`Preview: ${state.title}`}
      initial={{ opacity: 0, y: 6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-auto fixed z-[55] hidden w-[320px] overflow-hidden rounded-2xl glass border border-black/10 shadow-2xl dark:border-white/15 md:block"
      style={{ left, top: state.y }}>
      <button onClick={() => onNavigate(state.title)} className="block w-full p-4 text-left">
        {state.summary?.thumbnail && <img src={state.summary.thumbnail} alt="" className="mb-3 h-28 w-full rounded-xl object-cover" />}
        <p className="font-serif text-base font-semibold leading-snug">{state.title}</p>
        {state.loading
          ? <span className="mt-2 block h-3 w-3 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-600" />
          : state.summary?.extract
            ? <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{state.summary.extract}</p>
            : <p className="mt-1 text-sm text-zinc-500">No summary available.</p>}
        <span className="mt-3 flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
          Read article <ExternalLink size={12} />
        </span>
      </button>
      <a href={wikipediaUrl(state.title, lang)} target="_blank" rel="noopener noreferrer" className="block border-t border-black/5 px-4 py-2 text-center text-xs text-zinc-500 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/10">
        View on Wikipedia
      </a>
    </motion.div>
  );
}
