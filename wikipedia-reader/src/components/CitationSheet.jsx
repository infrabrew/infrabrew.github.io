import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { ExternalLink, Quote, X } from "lucide-react";

export default function CitationSheet({ open, citation, onClose }) {
  const ref = useRef(null);
  const dragControls = useDragControls();

  useEffect(() => {
    if (open) ref.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const bodyRef = useRef(null);
  useEffect(() => { if (bodyRef.current && citation?.html) bodyRef.current.innerHTML = citation.html; }, [citation]);

  return (
    <AnimatePresence>
      {open && citation && (
        <>
          <motion.div className="fixed inset-0 z-[65] bg-black/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          {/* Desktop floating popover anchored bottom-center */}
          <motion.div ref={ref} role="dialog" aria-modal="true" aria-label="Citation"
            initial={{ opacity: 0, y: 20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="fixed inset-x-3 bottom-24 z-[66] mx-auto max-w-xl rounded-3xl bg-white p-5 shadow-2xl dark:bg-zinc-900 sm:inset-x-auto sm:bottom-8 sm:left-1/2 sm:w-[560px] sm:-translate-x-1/2">
            {/* Outer handles entrance; inner handles drag (mobile handle only). */}
            <motion.div drag="y" dragControls={dragControls} dragListener={false} dragMomentum={false}
              dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.55 }}
              onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 450) onClose(); }}>
            {/* Drag handle (mobile only): drag down to dismiss. */}
            <div onPointerDown={(e) => dragControls.start(e)} aria-label="Drag down to close"
              className="mx-auto -mt-1 mb-2 flex h-8 cursor-grab touch-none items-start justify-center active:cursor-grabbing sm:hidden">
              <span className="mt-1 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-600" />
            </div>
            <div className="mb-3 flex items-center justify-between">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500"><Quote size={13} /> Reference {citation.number}</p>
              <button onClick={onClose} aria-label="Close citation" className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><X size={17} /></button>
            </div>
            <div ref={bodyRef} className="max-h-[40vh] overflow-y-auto text-[15px] leading-relaxed [&_a]:text-amber-700 [&_a]:underline dark:[&_a]:text-amber-400" />
            {citation.externalUrl && (
              <a href={citation.externalUrl} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center gap-2 rounded-full border border-black/10 px-4 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10">
                Open source <ExternalLink size={14} />
              </a>
            )}
            </motion.div>
            </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
