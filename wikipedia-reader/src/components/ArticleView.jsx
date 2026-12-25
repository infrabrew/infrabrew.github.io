import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Bookmark, Check, Clock, ExternalLink, Link2, Share2 } from "lucide-react";
import { estimateReadingTime, fetchArticle, fetchSummary, stripHtml, wikipediaUrl } from "../api/wikipedia";
import { collectGalleryImages, resolveCitation, transformArticleHtml } from "../utils/wikiParser";
import { useApp } from "../context/AppContext";
import InfoboxCard from "./InfoboxCard";
import TableOfContents, { TocBottomSheet, scrollToHeading } from "./TableOfContents";
import LinkPreviewPopover from "./LinkPreviewPopover";
import CitationSheet from "./CitationSheet";
import ImageLightbox from "./ImageLightbox";

export default function ArticleView() {
  const { title: rawTitle } = useParams();
  const title = decodeURIComponent(rawTitle || "");
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, recordHistory, toggleBookmark, isBookmarked, setReadingProgress, setSearchOpen } = useApp();

  const [article, setArticle] = useState(null);
  const [transformed, setTransformed] = useState(null);
  const [summary, setSummary] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error | missing
  const [error, setError] = useState(null);
  const [citation, setCitation] = useState(null);
  const [citationOpen, setCitationOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [tocOpen, setTocOpen] = useState(false);
  const [related, setRelated] = useState([]);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  const articleRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("loading");
    setArticle(null);
    setTransformed(null);
    setSummary(null);
    setCitation(null);
    setLightboxIndex(null);
    setRelated([]);

    (async () => {
      try {
        const [data, sum] = await Promise.all([
          fetchArticle(title, lang, { signal: controller.signal }),
          fetchSummary(title, lang, { signal: controller.signal }).catch(() => null),
        ]);
        if (controller.signal.aborted) return;
        setArticle(data);
        setSummary(sum);
        setTransformed(transformArticleHtml(data.html));
        setStatus("ready");
        recordHistory({ title: data.title, lang, at: Date.now() });
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err);
        setStatus(err.code === "missingtitle" || err.code === "notitle" ? "missing" : "error");
      }
    })();
    return () => controller.abort();
  }, [title, lang, recordHistory]);

  // Scroll restoration: save position per route; restore on POP, top on PUSH.
  const scrollKey = `wikilens:scroll:${location.pathname}`;
  useEffect(() => {
    const save = () => { try { sessionStorage.setItem(scrollKey, String(window.scrollY)); } catch { /* ignore */ } };
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [scrollKey]);

  useEffect(() => {
    if (status !== "ready") return;
    const saved = sessionStorage.getItem(scrollKey);
    const hash = window.location.hash.replace("#", "");
    if (hash) {
      const t = setTimeout(() => scrollToHeading(decodeURIComponent(hash)), 250);
      return () => clearTimeout(t);
    }
    if (saved && Number(saved) > 0) {
      const t = setTimeout(() => window.scrollTo(0, Number(saved)), 120);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [status, scrollKey]);

  // Mobile bottom nav opens the TOC sheet via a window event.
  useEffect(() => {
    const open = () => setTocOpen(true);
    window.addEventListener("wikilens:open-toc", open);
    return () => window.removeEventListener("wikilens:open-toc", open);
  }, []);

  // Reading progress.
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setReadingProgress(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [setReadingProgress]);

  // Related articles: first few distinct internal links in the lead.
  useEffect(() => {
    if (!transformed?.html) return;
    const doc = new DOMParser().parseFromString(transformed.html, "text/html");
    const seen = new Set([title]);
    const picks = [];
    doc.querySelectorAll("p a[data-wiki-title]").forEach((a) => {
      const t = a.getAttribute("data-wiki-title");
      if (!seen.has(t) && picks.length < 4) { seen.add(t); picks.push(t); }
    });
    setRelated(picks);
  }, [transformed, title]);

  const goTo = useCallback((nextTitle, anchor) => {
    if (nextTitle === title && anchor) { scrollToHeading(anchor); return; }
    navigate(`/article/${encodeURIComponent(nextTitle)}${anchor ? `#${encodeURIComponent(anchor)}` : ""}`);
  }, [navigate, title]);

  // Delegate clicks: internal links, citations, lightbox images.
  useEffect(() => {
    const root = articleRef.current;
    if (!root || status !== "ready") return;
    const onClick = (e) => {
      const img = e.target.closest?.("img[data-lightbox]");
      if (img) {
        e.preventDefault();
        const gallery = collectGalleryImages(root);
        const idx = gallery.findIndex((g) => g.src === img.getAttribute("src"));
        if (idx >= 0) { setGallery(gallery); setLightboxIndex(idx); }
        return;
      }
      const citeEl = e.target.closest?.("a[data-citation], sup[data-citation-wrap]");
      if (citeEl) {
        e.preventDefault();
        const id = citeEl.getAttribute("data-citation") || citeEl.getAttribute("data-citation-wrap");
        const html = resolveCitation(root, id);
        if (html) {
          const num = id.replace(/[^0-9]/g, "") || "?";
          const external = root.querySelector(`#${CSS.escape(id)} a[href^="http"]`)?.getAttribute("href");
          setCitation({ id, number: num, html, externalUrl: external || null });
          setCitationOpen(true);
        }
        return;
      }
      const link = e.target.closest?.("a[data-wiki-title]");
      if (link) {
        e.preventDefault();
        goTo(link.getAttribute("data-wiki-title"), link.getAttribute("data-wiki-anchor"));
      }
    };
    root.addEventListener("click", onClick);
    // Image error fallback (capture phase: error events don't bubble).
    // A failed thumb retries once against the full-size upload.wikimedia.org file.
    const onImgError = (e) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement) || img.dataset.fallback) return;
      const src = img.getAttribute("src") || "";
      const full = src.match(/^https:\/\/thumb\.wikimedia\.org\/(wikipedia\/[^/]+\/[^/]+\/.+?)\/\d+px-/)?.[1];
      if (!full) return;
      img.dataset.fallback = "1";
      img.removeAttribute("srcset");
      img.src = `https://upload.wikimedia.org/${full}`;
    };
    root.addEventListener("error", onImgError, true);
    return () => {
      root.removeEventListener("click", onClick);
      root.removeEventListener("error", onImgError, true);
    };
  }, [status, transformed, goTo]);

  const readingTime = useMemo(() => article ? estimateReadingTime(stripHtml(article.html)) : 0, [article]);
  const bookmarked = isBookmarked(article?.title || title);

  const copyCitation = async () => {
    if (!article) return;
    const text = `${article.title}. Wikipedia. ${wikipediaUrl(article.title, lang)} (accessed ${new Date().toLocaleDateString()}).`;
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    catch { /* clipboard unavailable */ }
  };

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title: article?.title, url }); } catch { /* dismissed */ } }
    else { try { await navigator.clipboard.writeText(url); setShared(true); setTimeout(() => setShared(false), 1800); } catch { /* ignore */ } }
  };

  if (status === "loading") return <ArticleSkeleton />;
  if (status === "missing") {
    return (
      <div className="mx-auto max-w-lg px-4 pb-32 pt-32 text-center sm:pt-40">
        <p className="font-serif text-3xl font-semibold">No article titled “{title}”</p>
        <p className="mt-3 text-zinc-500">Check the spelling, or search for something similar.</p>
        <button onClick={() => setSearchOpen(true)} className="mt-6 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper dark:bg-paper dark:text-ink">Search Wikipedia</button>
      </div>
    );
  }
  if (status === "error") {
    return (
      <div className="mx-auto max-w-lg px-4 pb-32 pt-32 text-center sm:pt-40">
        <p className="font-serif text-3xl font-semibold">Couldn’t load this article</p>
        <p className="mt-3 text-zinc-500">{error?.message || "Network error."}</p>
        <button onClick={() => window.location.reload()} className="mt-6 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper dark:bg-paper dark:text-ink">Try again</button>
      </div>
    );
  }

  const leadImage = summary?.thumbnail;
  const heroImage = leadImage || transformed?.html.match(/<img[^>]+src="([^"]+)"/)?.[1];

  return (
    <div className="mx-auto flex max-w-[1600px] gap-6 px-4 pb-32 pt-20 sm:px-6 lg:pb-16 lg:pt-24">
      <TableOfContents toc={transformed?.toc || []} containerRef={articleRef} />

      <main className="min-w-0 flex-1">
        <motion.article initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
          <header className="mx-auto max-w-[68ch]">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-500">
              <span className="rounded-full bg-black/[0.04] px-2.5 py-1 dark:bg-white/10">{article.lang.toUpperCase()}</span>
              <span className="flex items-center gap-1"><Clock size={12} /> {readingTime} min read</span>
              {article.categories.length > 0 && <span className="truncate">{article.categories.slice(0, 2).join(" · ")}</span>}
            </div>
            <h1 className="mt-4 font-serif text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl" dangerouslySetInnerHTML={{ __html: article.displayTitle }} />
            {summary?.description && <p className="mt-3 text-lg leading-relaxed text-zinc-500">{summary.description}</p>}

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button onClick={() => toggleBookmark({ title: article.title, lang, thumbnail: summary?.thumbnail || null, at: Date.now() })}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition ${bookmarked ? "bg-ink text-paper dark:bg-paper dark:text-ink" : "border border-black/10 dark:border-white/15"}`}>
                <Bookmark size={15} fill={bookmarked ? "currentColor" : "none"} /> {bookmarked ? "Saved" : "Bookmark"}
              </button>
              <button onClick={copyCitation} className="flex items-center gap-1.5 rounded-full border border-black/10 px-3.5 py-2 text-sm font-medium transition hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10">
                {copied ? <Check size={15} className="text-emerald-500" /> : <Link2 size={15} />} {copied ? "Copied" : "Copy citation"}
              </button>
              <button onClick={share} className="flex items-center gap-1.5 rounded-full border border-black/10 px-3.5 py-2 text-sm font-medium transition hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10">
                {shared ? <Check size={15} className="text-emerald-500" /> : <Share2 size={15} />} {shared ? "Link copied" : "Share"}
              </button>
              <a href={wikipediaUrl(article.title, lang)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-full border border-black/10 px-3.5 py-2 text-sm font-medium transition hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10">
                <ExternalLink size={15} /> Original
              </a>
            </div>

            {heroImage && (
              <figure className="mt-7 overflow-hidden rounded-3xl">
                <img src={heroImage} alt={article.title} className="max-h-[420px] w-full object-cover" />
              </figure>
            )}
          </header>

          <div className="mx-auto mt-8 max-w-[68ch]">
            <InfoboxCard html={transformed?.infoboxHtml} title={article.title} variant="mobile" />
            <div ref={articleRef} className="wiki-article" dangerouslySetInnerHTML={{ __html: transformed?.html || "" }} />
            <LinkPreviewPopover containerRef={articleRef} onNavigate={goTo} />
          </div>

          {article.langlinks.length > 0 && (
            <div className="mx-auto mt-10 max-w-[68ch] rounded-3xl border border-black/5 bg-white p-5 dark:border-white/10 dark:bg-zinc-900">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">Also available in</p>
              <div className="flex flex-wrap gap-2">
                {article.langlinks.slice(0, 12).map((l) => (
                  <button key={l.lang} onClick={() => navigate(`/article/${encodeURIComponent(l.title)}`)} className="rounded-full border border-black/10 px-3 py-1.5 text-sm transition hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10">
                    {l.lang.toUpperCase()} · {l.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {related.length > 0 && (
            <div className="mx-auto mt-10 max-w-[68ch]">
              <h2 className="font-serif text-2xl font-semibold">Keep reading</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {related.map((t) => (
                  <button key={t} onClick={() => goTo(t)} className="rounded-2xl border border-black/5 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-zinc-900">
                    <p className="font-medium leading-snug">{t}</p>
                    <p className="mt-1 text-xs text-zinc-500">Read on WikiLens →</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.article>
      </main>

      <InfoboxCard html={transformed?.infoboxHtml} title={article.title} variant="desktop" />

      <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top"
        className="fixed bottom-24 right-4 z-30 grid h-11 w-11 place-items-center rounded-full glass border border-black/10 shadow-lg transition hover:scale-105 dark:border-white/15 lg:bottom-6">
        <ArrowUp size={18} />
      </button>

      <TocBottomSheet toc={transformed?.toc || []} open={tocOpen} onClose={() => setTocOpen(false)} />
      <CitationSheet open={citationOpen} citation={citation} onClose={() => setCitationOpen(false)} />
      <ImageLightbox images={gallery} index={lightboxIndex} onClose={() => setLightboxIndex(null)} onNavigate={setLightboxIndex} />
    </div>
  );
}

function ArticleSkeleton() {
  return (
    <div className="mx-auto max-w-[68ch] px-4 pb-32 pt-28" aria-busy="true" aria-label="Loading article">
      <div className="h-4 w-32 animate-pulse rounded-full bg-black/10 dark:bg-white/10" />
      <div className="mt-5 h-12 w-4/5 animate-pulse rounded-2xl bg-black/10 dark:bg-white/10" />
      <div className="mt-3 h-12 w-3/5 animate-pulse rounded-2xl bg-black/10 dark:bg-white/10" />
      <div className="mt-8 h-64 w-full animate-pulse rounded-3xl bg-black/10 dark:bg-white/10" />
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="mt-5 h-4 animate-pulse rounded-full bg-black/[0.07] dark:bg-white/[0.07]" style={{ width: `${92 - (i % 3) * 14}%` }} />
      ))}
    </div>
  );
}
