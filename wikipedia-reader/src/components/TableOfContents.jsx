import { useEffect, useRef, useState } from "react";
import { motion, useDragControls } from "framer-motion";
import { X } from "lucide-react";

export function scrollToHeading(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", `#${id}`);
}

export default function TableOfContents({ toc, containerRef }) {
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!toc.length || !containerRef?.current) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); }),
      { rootMargin: "-20% 0px -70% 0px", threshold: 0 }
    );
    toc.forEach(({ id }) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, [toc, containerRef]);

  if (!toc.length) return null;

  const list = (
    <nav aria-label="Table of contents">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">On this page</p>
      <ul className="space-y-0.5">
        {toc.map(({ id, text, level }) => (
          <li key={id}>
            <button onClick={() => scrollToHeading(id)}
              className={`block w-full truncate rounded-lg px-3 py-1.5 text-left text-[13px] leading-snug transition hover:bg-black/5 dark:hover:bg-white/10 ${level === 3 ? "pl-6 text-zinc-500" : "font-medium"} ${active === id ? "bg-amber-500/10 text-amber-700 dark:text-amber-400" : ""}`}>
              {text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <aside className="sticky top-20 hidden w-56 shrink-0 self-start lg:block" aria-label="Contents">
    <div className="max-h-[calc(100vh-6.5rem)] overflow-y-auto rounded-3xl border border-black/5 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">{list}</div>
    </aside>
  );
}

export function TocBottomSheet({ toc, open, onClose }) {
  const dragControls = useDragControls();
  if (!toc.length) return null;
  return (
    <motion.div className={`fixed inset-0 z-[60] lg:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <motion.div className="absolute inset-0 bg-black/40 backdrop-blur-sm" initial={false} animate={{ opacity: open ? 1 : 0 }} onClick={onClose} />
      {/* Outer handles open/close; inner handles drag — keeping them separate
          stops the slide animation and the drag from fighting over `y`. */}
      <motion.div initial={false} animate={{ y: open ? 0 : "100%" }} transition={{ type: "spring", stiffness: 380, damping: 36 }}
        className="absolute inset-x-0 bottom-0 max-h-[70vh] overflow-hidden rounded-t-3xl bg-white dark:bg-zinc-900">
        <motion.div drag="y" dragControls={dragControls} dragListener={false} dragMomentum={false}
          dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.55 }}
          onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 450) onClose(); }}
          className="max-h-[70vh] overflow-y-auto overscroll-contain p-5 pb-24">
          {/* Grab handle: drag down to dismiss (44px touch target). */}
          <div onPointerDown={(e) => dragControls.start(e)} aria-label="Drag down to close"
            className="mx-auto -mt-1 mb-2 flex h-11 cursor-grab touch-none items-start justify-center active:cursor-grabbing">
            <span className="mt-2 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-600" />
          </div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold">Contents</h2>
            <button onClick={onClose} aria-label="Close contents" className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><X size={18} /></button>
          </div>
          <nav aria-label="Table of contents">
            <ul className="space-y-1">
              {toc.map(({ id, text, level }) => (
                <li key={id}>
                  <button onClick={() => { scrollToHeading(id); onClose(); }}
                    className={`block w-full rounded-xl px-3 py-2.5 text-left text-[15px] hover:bg-black/5 dark:hover:bg-white/10 ${level === 3 ? "pl-7 text-zinc-500" : "font-medium"}`}>{text}</button>
                </li>
              ))}
            </ul>
          </nav>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
