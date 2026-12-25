/**
 * Wikipedia data layer — CORS-safe browser fetching, no API key.
 * REST calls are plain GETs (no custom User-Agent, which triggers
 * preflight failures on api/rest_v1/). Action API calls use origin=*.
 */

const MAX_MEMORY_ENTRIES = 60;
const SESSION_PREFIX = "wikilens:cache:";

class LRUCache {
  constructor(max = MAX_MEMORY_ENTRIES) {
    this.max = max;
    this.map = new Map();
  }
  get(key) {
    if (!this.map.has(key)) return undefined;
    const value = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }
  set(key, value) {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, value);
    while (this.map.size > this.max) this.map.delete(this.map.keys().next().value);
  }
  delete(key) { this.map.delete(key); }
}

export const memoryCache = new LRUCache();

function readSession(key) {
  try {
    const raw = sessionStorage.getItem(SESSION_PREFIX + key);
    if (!raw) return undefined;
    const { value, expiresAt } = JSON.parse(raw);
    if (Date.now() > expiresAt) { sessionStorage.removeItem(SESSION_PREFIX + key); return undefined; }
    return value;
  } catch { return undefined; }
}

function writeSession(key, value, ttlMs = 1000 * 60 * 30) {
  try { sessionStorage.setItem(SESSION_PREFIX + key, JSON.stringify({ value, expiresAt: Date.now() + ttlMs })); }
  catch { /* quota — memory cache still covers this session */ }
}

async function cachedFetch(key, url, { signal, ttlMs, parse } = {}) {
  const memoryHit = memoryCache.get(key);
  if (memoryHit !== undefined) return memoryHit;
  const sessionHit = readSession(key);
  if (sessionHit !== undefined) { memoryCache.set(key, sessionHit); return sessionHit; }
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Wikipedia request failed (${res.status})`);
  const data = parse ? parse(await res.text()) : await res.json();
  memoryCache.set(key, data);
  writeSession(key, data, ttlMs);
  return data;
}

const host = (lang) => `${lang}.wikipedia.org`;
const encode = (title) => encodeURIComponent(String(title).replace(/_/g, " ").trim());

export function isSpecialTitle(title) {
  return /^(File|Special|Category|Template|Help|Portal|Wikipedia|Talk|User|Module|Draft|TimedText):/i.test(String(title).trim());
}

/** Autocomplete / prefix search with thumbnails + descriptions. */
export async function searchSuggestions(query, lang = "en", { signal } = {}) {
  const q = String(query || "").trim();
  if (q.length < 1) return [];
  const params = new URLSearchParams({
    action: "query", generator: "prefixsearch", gpssearch: q, gpslimit: "8",
    prop: "pageimages|description", piprop: "thumbnail", pithumbsize: "120",
    format: "json", origin: "*",
  });
  const url = `https://${host(lang)}/w/api.php?${params}`;
  const data = await cachedFetch(`search:${lang}:${q.toLowerCase()}`, url, { signal, ttlMs: 1000 * 60 * 5 });
  const pages = Object.values(data?.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  return pages.map((p) => ({
    title: p.title,
    description: p.description || "",
    thumbnail: p.thumbnail?.source || null,
  }));
}

/** Full article: parsed HTML, sections, images, categories, langlinks. */
export async function fetchArticle(title, lang = "en", { signal } = {}) {
  const params = new URLSearchParams({
    action: "parse", page: title, prop: "text|sections|displaytitle|images|categories|langlinks|revid",
    redirects: "1", formatversion: "2", format: "json", origin: "*",
  });
  const url = `https://${host(lang)}/w/api.php?${params}`;
  const data = await cachedFetch(`article:${lang}:${title}`, url, { signal, ttlMs: 1000 * 60 * 60 });
  if (data?.error) {
    const err = new Error(data.error.info || "Article not found");
    err.code = data.error.code;
    throw err;
  }
  const page = data.parse;
  return {
    title: page.title,
    displayTitle: page.displaytitle || page.title,
    // formatversion=2 returns text as a plain string (not { "*": ... }).
    html: typeof page.text === "string" ? page.text : page.text?.["*"] || "",
    sections: page.sections || [],
    images: (page.images || []).filter((src) => /\.(jpe?g|png|svg|webp)$/i.test(src)),
    // formatversion=2 category entries use `category` (bare name), not `title`.
    categories: (page.categories || [])
      .map((c) => (typeof c === "string" ? c : c.category || c.title || ""))
      .filter(Boolean)
      .map((name) => name.replace(/^Category:/, "")),
    langlinks: (page.langlinks || []).map((l) => ({ lang: l.lang, title: l.title })),
    revid: page.revid,
    lang,
  };
}

/** Lead summary + thumbnail for hover peeks and cards. Plain GET — no custom headers. */
export async function fetchSummary(title, lang = "en", { signal } = {}) {
  const url = `https://${host(lang)}/api/rest_v1/page/summary/${encode(title)}`;
  const data = await cachedFetch(`summary:${lang}:${title}`, url, { signal, ttlMs: 1000 * 60 * 15 });
  return {
    title: data.title,
    displayTitle: data.displaytitle || data.title,
    extract: data.extract || "",
    thumbnail: data.thumbnail?.source || data.originalimage?.source || null,
    description: data.description || "",
    canonicalUrl: data.content_urls?.desktop?.page || `https://${host(lang)}/wiki/${encode(title)}`,
    type: data.type || "standard",
  };
}

/** Featured article, most-read, on-this-day picture for today. */
export async function fetchFeatured(lang = "en", date = new Date(), { signal } = {}) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const url = `https://${host(lang)}/api/rest_v1/feed/featured/${y}/${m}/${d}`;
  const data = await cachedFetch(`featured:v2:${lang}:${y}-${m}-${d}`, url, { signal, ttlMs: 1000 * 60 * 60 });
  return {
    tfa: data.tfa ? normalizeFeedArticle(data.tfa) : null,
    pictureOfTheDay: data.picture_of_the_day ? normalizeFeedArticle(data.picture_of_the_day) : null,
    // Live API key is `onthisday` (no underscores) — `on_this_day` is always undefined.
    onThisDay: (data.onthisday || data.on_this_day || []).map((e) => ({ year: e.year, text: e.text, pages: (e.pages || []).map(normalizeFeedArticle) })),
  };
}

/** On This Day events — served inside the featured feed (the standalone
 *  /feed/onthisday endpoint returns 404 as of Dec 2026). */
export async function fetchOnThisDay(lang = "en", date = new Date(), { signal } = {}) {
  const feed = await fetchFeatured(lang, date, { signal });
  return feed.onThisDay.slice(0, 8);
}

/** Wikimedia pageviews top articles for yesterday (most reliable daily endpoint). */
export async function fetchMostRead(lang = "en", { signal } = {}) {
  const yesterday = new Date(Date.now() - 86400000);
  const y = yesterday.getFullYear();
  const m = String(yesterday.getMonth() + 1).padStart(2, "0");
  const d = String(yesterday.getDate()).padStart(2, "0");
  const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/${lang}.wikipedia/all-access/${y}/${m}/${d}`;
  const data = await cachedFetch(`mostread:${lang}:${y}-${m}-${d}`, url, { signal, ttlMs: 1000 * 60 * 60 });
  const items = (data?.items?.[0]?.articles || [])
    .filter((a) => !a.article.startsWith("Special:") && !a.article.startsWith("Main_Page"))
    .slice(0, 12)
    .map((a) => ({ title: a.article.replace(/_/g, " "), views: a.views }));
  return items;
}

/** Random article summary (follow redirects manually — REST returns 302). */
export async function fetchRandom(lang = "en", { signal } = {}) {
  const res = await fetch(`https://${host(lang)}/api/rest_v1/page/random/summary`, { signal, redirect: "follow" });
  if (!res.ok) throw new Error(`Random article failed (${res.status})`);
  const data = await res.json();
  return {
    title: data.title,
    displayTitle: data.displaytitle || data.title,
    extract: data.extract || "",
    thumbnail: data.thumbnail?.source || data.originalimage?.source || null,
    description: data.description || "",
    canonicalUrl: data.content_urls?.desktop?.page || `https://${host(lang)}/wiki/${encode(data.title)}`,
    type: data.type || "standard",
  };
}

function normalizeFeedArticle(a) {
  if (!a) return null;
  return {
    title: a.titles?.normalized || a.title || "",
    displayTitle: a.titles?.display || a.title || "",
    extract: a.extract || "",
    thumbnail: a.thumbnail?.source || a.originalimage?.source || null,
    description: a.description || "",
    canonicalUrl: a.content_urls?.desktop?.page || "",
  };
}

export function wikipediaUrl(title, lang = "en") {
  return `https://${host(lang)}/wiki/${encode(title)}`;
}

export function stripHtml(html) {
  const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
  return doc.body.textContent.replace(/\s+/g, " ").trim();
}

export function estimateReadingTime(text) {
  const words = String(text || "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
