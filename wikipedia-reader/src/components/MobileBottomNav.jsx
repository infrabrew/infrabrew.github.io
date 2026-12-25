import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, List, Menu, Search } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function MobileBottomNav({ onToc }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { setSearchOpen, setDrawerOpen } = useApp();
  const isArticle = location.pathname.startsWith("/article/");

  return (
    <nav className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 will-change-transform transform-gpu lg:hidden" aria-label="Primary">
    <div className="glass mx-auto flex max-w-md items-center justify-between rounded-full border border-black/10 px-2 py-1.5 shadow-2xl dark:border-white/15">
        <button onClick={() => window.history.back()} aria-label="Back" className="grid h-11 w-11 place-items-center rounded-full transition active:scale-90 hover:bg-black/5 dark:hover:bg-white/10">
          <ArrowLeft size={20} />
        </button>
        <button onClick={() => window.history.forward()} aria-label="Forward" className="grid h-11 w-11 place-items-center rounded-full transition active:scale-90 hover:bg-black/5 dark:hover:bg-white/10">
          <ArrowRight size={20} />
        </button>
        <button onClick={() => setSearchOpen(true)} aria-label="Search" className="grid h-11 w-11 place-items-center rounded-full bg-ink text-paper transition active:scale-90 dark:bg-paper dark:text-ink">
          <Search size={20} />
        </button>
        {isArticle ? (
          <button onClick={() => (onToc ? onToc() : window.dispatchEvent(new Event("wikilens:open-toc")))} aria-label="Table of contents" className="grid h-11 w-11 place-items-center rounded-full transition active:scale-90 hover:bg-black/5 dark:hover:bg-white/10">
            <List size={20} />
          </button>
        ) : (
          <button onClick={() => navigate("/")} aria-label="Home" className="grid h-11 w-11 place-items-center rounded-full transition active:scale-90 hover:bg-black/5 dark:hover:bg-white/10">
            <span className="font-serif text-lg font-bold">W</span>
          </button>
        )}
        <button onClick={() => setDrawerOpen(true)} aria-label="Saved and history" className="grid h-11 w-11 place-items-center rounded-full transition active:scale-90 hover:bg-black/5 dark:hover:bg-white/10">
          <Menu size={20} />
        </button>
      </div>
    </nav>
  );
}
