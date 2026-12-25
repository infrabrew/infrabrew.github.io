import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, X, ZoomIn, ZoomOut } from "lucide-react";

export default function ImageLightbox({ images, index, onClose, onNavigate }) {
  const [zoom, setZoom] = useState(1);
  const [open, setOpen] = useState(index !== null);

  useEffect(() => { setOpen(index !== null); setZoom(1); }, [index]);
  useEffect(() => {
    const onKey = (e) => {
      if (!open) return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onNavigate((index + 1) % images.length);
      if (e.key === "ArrowLeft") onNavigate((index - 1 + images.length) % images.length);
      if (e.key === "+") setZoom((z) => Math.min(3, z + 0.25));
      if (e.key === "-") setZoom((z) => Math.max(0.5, z - 0.25));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, index, images.length, onClose, onNavigate]);

  if (!open || index === null || !images[index]) return null;
  const img = images[index];

  return (
    <AnimatePresence>
      <motion.div className="fixed inset-0 z-[80] flex flex-col bg-black/95 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Image viewer">
        <div className="flex items-center justify-between px-4 py-3 text-white">
          <span className="text-sm text-zinc-300">{index + 1} / {images.length}</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} aria-label="Zoom out" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10"><ZoomOut size={19} /></button>
            <button onClick={() => setZoom((z) => Math.min(3, z + 0.25))} aria-label="Zoom in" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10"><ZoomIn size={19} /></button>
            <button onClick={onClose} aria-label="Close image viewer" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10"><X size={20} /></button>
          </div>
        </div>
        <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4" onClick={onClose}>
          <motion.img key={img.src} src={img.src} alt={img.alt} initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: zoom, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="max-h-full max-w-full cursor-zoom-in rounded-xl object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} draggable={false} />
          {images.length > 1 && (
            <>
              <button onClick={(e) => { e.stopPropagation(); onNavigate((index - 1 + images.length) % images.length); }} aria-label="Previous image" className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20"><ChevronLeft size={22} /></button>
              <button onClick={(e) => { e.stopPropagation(); onNavigate((index + 1) % images.length); }} aria-label="Next image" className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20"><ChevronRight size={22} /></button>
            </>
          )}
        </div>
        {(img.caption || img.alt) && (
          <p className="max-w-3xl px-6 pb-6 pt-1 text-center text-sm leading-relaxed text-zinc-300">{img.caption || img.alt}</p>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
