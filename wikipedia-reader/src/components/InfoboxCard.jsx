import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

/** variant="desktop" renders the sticky right-rail card; variant="mobile" the collapsible accordion. */
export default function InfoboxCard({ html, title, variant = "desktop" }) {
  const [open, setOpen] = useState(false);
  const desktopRef = useRef(null);
  const mobileRef = useRef(null);

  useEffect(() => {
    if (desktopRef.current && html) desktopRef.current.innerHTML = html;
    if (mobileRef.current && html) mobileRef.current.innerHTML = html;
  }, [html]);

  if (!html) return null;

  if (variant === "desktop") {
    return (
      <aside className="sticky top-20 hidden w-full max-w-[320px] shrink-0 self-start xl:block" aria-label="Article summary">
        <div className="overflow-hidden rounded-3xl border border-black/5 bg-white shadow-sm dark:border-white/10 dark:bg-zinc-900">
          <p className="border-b border-black/5 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:border-white/10">{title}</p>
          <div className="max-h-[calc(100vh-140px)] overflow-y-auto p-3 [&_.infobox]:!m-0 [&_.infobox]:!w-full [&_.infobox]:!border-0 [&_.infobox]:!bg-transparent [&_.infobox]:!text-[13px]" ref={desktopRef} />
        </div>
      </aside>
    );
  }

  return (
    <div className="mb-5 overflow-hidden rounded-2xl border border-black/5 bg-white dark:border-white/10 dark:bg-zinc-900 xl:hidden">
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center justify-between px-4 py-3.5 text-left">
        <span className="text-sm font-semibold">Summary</span>
        <ChevronDown size={18} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
            <div className="max-h-[55vh] overflow-y-auto border-t border-black/5 px-3 py-3 dark:border-white/10 [&_.infobox]:!m-0 [&_.infobox]:!w-full [&_.infobox]:!border-0 [&_.infobox]:!bg-transparent [&_.infobox]:!text-[13px]" ref={mobileRef} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
