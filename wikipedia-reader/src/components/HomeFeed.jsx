import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CalendarDays, Dices, Flame, Search, Sparkles, TrendingUp } from "lucide-react";
import { fetchFeatured, fetchMostRead, fetchRandom, fetchSummary } from "../api/wikipedia";
import { useApp } from "../context/AppContext";

const TABS = [
  { id: "featured", label: "Featured", icon: Sparkles },
  { id: "mostread", label: "Most Read", icon: TrendingUp },
  { id: "onthisday", label: "On This Day", icon: CalendarDays },
];

function SkeletonCard() {
  return <div className="h-44 animate-pulse rounded-3xl bg-black/5 dark:bg-white/[0.06]" />;
}

export default function HomeFeed() {
  const navigate = useNavigate();
  const { lang, setSearchOpen } = useApp();
  const [tab, setTab] = useState("featured");
  const [featured, setFeatured] = useState(null);
  // null = still loading; [] = loaded but empty / failed. Skeletons only for null.
  const [mostRead, setMostRead] = useState(null);
  const [onThisDay, setOnThisDay] = useState(null);
  const [error, setError] = useState(null);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      fetchFeatured(lang).then((d) => !cancelled && (setFeatured(d), setOnThisDay(d.onThisDay || []))),
      fetchMostRead(lang).then((d) => !cancelled && setMostRead(d)),
    ]).then((results) => {
      if (cancelled) return;
      if (results.some((r) => r.status === "rejected")) {
        setError("Some feeds could not load. Check your connection and try again.");
        // Stop skeletons that would otherwise pulse forever.
        if (!results[0].value) setFeatured((f) => f ?? { tfa: null, pictureOfTheDay: null, onThisDay: [] });
        if (!results[1].value) setMostRead((m) => m ?? []);
        if (!results[0].value) setOnThisDay((o) => o ?? []);
      }
    });
    return () => { cancelled = true; };
  }, [lang]);

  const open = (title) => navigate(`/article/${encodeURIComponent(title)}`);

  const rollRandom = async () => {
    setSpinning(true);
    try { const r = await fetchRandom(lang); open(r.title); }
    catch { setSpinning(false); }
  };

  const today = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  return (
    <div className="mx-auto max-w-6xl px-4 pb-32 pt-24 sm:px-6 sm:pt-28 lg:pb-16">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="text-center">
        <p className="mb-3 text-sm font-medium text-zinc-500">{today}</p>
        <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">What would you like<br className="hidden sm:block" /> to read today?</h1>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-zinc-500">Real, human-governed Wikipedia — reimagined for distraction-free reading.</p>
        <button onClick={() => setSearchOpen(true)} className="mx-auto mt-7 flex w-full max-w-xl items-center gap-3 rounded-full border border-black/10 bg-white px-5 py-3.5 text-left shadow-sm transition hover:shadow-md dark:border-white/10 dark:bg-zinc-900">
          <Search size={18} className="shrink-0 text-zinc-400" />
          <span className="flex-1 text-[15px] text-zinc-400">Search 6 million articles…</span>
          <kbd className="hidden rounded-md border border-black/10 bg-black/[0.03] px-1.5 py-0.5 text-[11px] text-zinc-500 dark:border-white/15 sm:block">⌘K</kbd>
        </button>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {["Albert Einstein", "Photosynthesis", "The Moon", "Internet", "Quantum mechanics"].map((t) => (
            <button key={t} onClick={() => open(t)} className="rounded-full border border-black/10 px-3.5 py-1.5 text-sm transition hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10">{t}</button>
          ))}
          <button onClick={rollRandom} disabled={spinning} className="flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-sm font-medium text-paper transition hover:opacity-85 disabled:opacity-50 dark:bg-paper dark:text-ink">
            <Dices size={15} className={spinning ? "animate-spin" : ""} /> Surprise me
          </button>
        </div>
      </motion.div>

      <div className="mt-12 flex gap-1 rounded-full border border-black/5 bg-white p-1 dark:border-white/10 dark:bg-zinc-900" role="tablist" aria-label="Discovery feeds">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition ${tab === id ? "bg-ink text-paper shadow dark:bg-paper dark:text-ink" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"}`}>
            <Icon size={15} /> <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {error && <p className="mt-4 rounded-2xl bg-amber-500/10 px-4 py-3 text-center text-sm text-amber-700 dark:text-amber-400">{error}</p>}

      {tab === "featured" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {featured === null ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : (
            <>
              {featured.tfa && <FeedCard key="tfa" article={featured.tfa} badge="Article of the day" onOpen={open} large />}
              {featured.pictureOfTheDay && <FeedCard key="potd" article={featured.pictureOfTheDay} badge="Picture of the day" onOpen={open} />}
              {!featured.tfa && !featured.pictureOfTheDay && (
                <p className="rounded-3xl border border-black/5 bg-white p-5 text-sm text-zinc-500 dark:border-white/10 dark:bg-zinc-900 sm:col-span-2">
                  No featured article for today. Try the other tabs or search above.
                </p>
              )}
            </>
          )}
        </div>
      )}

      {tab === "mostread" && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {mostRead === null
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : mostRead.length === 0
              ? <p className="rounded-3xl border border-black/5 bg-white p-5 text-sm text-zinc-500 dark:border-white/10 dark:bg-zinc-900 sm:col-span-2 lg:col-span-3">No pageview data right now. Try again in a bit.</p>
              : mostRead.map((item, i) => (
              <button key={item.title} onClick={() => open(item.title)} className="group flex items-center gap-3 rounded-2xl border border-black/5 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-zinc-900">
                <span className="font-serif text-2xl font-bold text-zinc-300 dark:text-zinc-600">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{item.title}</span>
                  <span className="flex items-center gap-1 text-xs text-zinc-500"><Flame size={12} /> {item.views.toLocaleString()} views</span>
                </span>
              </button>
            ))}
        </div>
      )}

      {tab === "onthisday" && (
        <div className="mt-6 space-y-3">
          {onThisDay === null
            ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            : onThisDay.length === 0
              ? <p className="rounded-3xl border border-black/5 bg-white p-5 text-sm text-zinc-500 dark:border-white/10 dark:bg-zinc-900">No events for today. Try again in a bit.</p>
              : onThisDay.map((event, i) => (
              <article key={i} className="rounded-3xl border border-black/5 bg-white p-5 dark:border-white/10 dark:bg-zinc-900">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">{event.year}</p>
                <p className="mt-1.5 leading-relaxed">{event.text}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {event.pages.slice(0, 3).map((p) => (
                    <button key={p.title} onClick={() => open(p.title)} className="rounded-full bg-black/[0.04] px-3 py-1.5 text-sm font-medium transition hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15">{p.title}</button>
                  ))}
                </div>
              </article>
            ))}
        </div>
      )}
    </div>
  );
}

function FeedCard({ article, badge, onOpen, large }) {
  const [summary, setSummary] = useState(null);
  const { lang } = useApp();
  useEffect(() => {
    let cancelled = false;
    fetchSummary(article.title, lang).then((s) => !cancelled && setSummary(s)).catch(() => {});
    return () => { cancelled = true; };
  }, [article.title, lang]);

  const image = summary?.thumbnail || article.thumbnail;
  const extract = summary?.extract || article.extract;

  return (
    <motion.button initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
      onClick={() => onOpen(article.title)}
      className={`group overflow-hidden rounded-3xl border border-black/5 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg dark:border-white/10 dark:bg-zinc-900 ${large ? "sm:row-span-1" : ""}`}>
      {image && <img src={image} alt="" className="h-52 w-full object-cover transition duration-500 group-hover:scale-[1.03]" />}
      <div className="p-5">
        <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">{badge}</span>
        <h3 className="mt-2.5 font-serif text-xl font-semibold leading-snug">{article.title}</h3>
        {extract && <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{extract}</p>}
      </div>
    </motion.button>
  );
}
