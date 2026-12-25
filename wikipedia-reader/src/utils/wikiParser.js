import DOMPurify from "dompurify";

/**
 * Transforms raw MediaWiki HTML into clean, editorial, app-safe markup.
 * - Sanitizes with DOMPurify
 * - Extracts the infobox for the right rail (removed from body)
 * - Builds a TOC from h2/h3 headings with stable ids
 * - Rewrites internal /wiki/ links to data-wiki-title for React Router
 * - Wraps tables, figures, strips [edit] markers, banners, hidden metadata
 * - Marks citation links for popover handling
 */

const DROP_SELECTORS = [
  ".mw-editsection",
  ".noprint",
  ".noexcerpt",
  ".mw-hidden",
  ".mw-parser-output .printfooter",
  ".mw-footer",
  "span.mw-editsection",
  ".ambox.Notice",
  ".mbox-small",
  ".navbox",
  ".sistersitebox",
  ".reference .mw-cite-backlink",
  ".mw-cite-backlink",
  ".mw-jump-link",
  ".hatnote .mw-editsection",
];

const INTERNAL_LINK_OK = /^\/(wiki|w)\//;

/** Protocol-relative Wikimedia URLs (//thumb.wikimedia.org/...) break
 *  lazy-loading and mixed-content handling — normalize to absolute https. */
export function absolutizeUrl(url) {
  return String(url || "").startsWith("//") ? "https:" + url : url;
}

function absolutizeSrcset(srcset) {
  return String(srcset || "")
    .split(",")
    .map((part) => {
      const [url, ...desc] = part.trim().split(/\s+/);
      return [absolutizeUrl(url), ...desc].join(" ");
    })
    .join(", ");
}

export function extractInfobox(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const infobox = doc.querySelector(".infobox, table.infobox");
  if (!infobox) return { infoboxHtml: null, bodyHtml: html };
  infobox.querySelectorAll("img").forEach((img) => {
    img.removeAttribute("loading");
    if (img.getAttribute("src")) img.setAttribute("src", absolutizeUrl(img.getAttribute("src")));
    if (img.getAttribute("srcset")) img.setAttribute("srcset", absolutizeSrcset(img.getAttribute("srcset")));
  });
  const clean = sanitize(infobox.outerHTML, {
    allowedTags: ["table", "th", "td", "tr", "caption", "span", "div", "ul", "li", "img", "a", "p", "br", "b", "i", "strong", "em", "small", "sup", "sub", "tbody", "thead", "tfoot", "colgroup", "col"],
  });
  infobox.remove();
  return { infoboxHtml: clean, bodyHtml: doc.body.innerHTML };
}

export function buildToc(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const toc = [];
  doc.querySelectorAll("h2, h3").forEach((h) => {
    const text = h.textContent.replace(/\[edit\]|\s*\[\d+\]\s*/g, "").trim();
    if (!text || text.toLowerCase() === "references" || text.toLowerCase() === "see also") return;
    const id = h.id || slugify(text);
    h.id = id;
    toc.push({ id, text, level: h.tagName === "H3" ? 3 : 2 });
  });
  return { toc, html: doc.body.innerHTML };
}

export function slugify(text) {
  return String(text).trim().toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "_") || "section";
}

export function transformArticleHtml(rawHtml) {
  const { infoboxHtml, bodyHtml } = extractInfobox(rawHtml);
  const doc = new DOMParser().parseFromString(bodyHtml, "text/html");

  DROP_SELECTORS.forEach((sel) => doc.querySelectorAll(sel).forEach((el) => el.remove()));

  // Strip [edit] text nodes left behind in headings.
  doc.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
    h.childNodes.forEach((node) => {
      if (node.nodeType === 3) node.textContent = node.textContent.replace(/\[edit\]\s*/g, "");
    });
  });

  // Hatnotes / disambiguation notes become subtle callouts.
  doc.querySelectorAll(".hatnote").forEach((el) => {
    el.classList.add("wiki-hatnote");
    el.removeAttribute("style");
  });

  // Internal links: rewrite to data attributes; React intercepts clicks.
  doc.querySelectorAll("a[href]").forEach((a) => {
    const href = a.getAttribute("href") || "";
    if (INTERNAL_LINK_OK.test(href)) {
      const title = href.replace(/^\/(wiki|w)\//, "").split("#")[0].split("?")[0];
      const fragment = href.includes("#") ? href.split("#")[1] : "";
      const decoded = decodeURIComponent(title).replace(/_/g, " ");
      if (!decoded || decoded.startsWith("Special:") || decoded.startsWith("File:") || decoded.startsWith("Category:")) {
        a.classList.add("wiki-external-ish");
        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener noreferrer");
        return;
      }
      a.setAttribute("data-wiki-title", decoded);
      if (fragment) a.setAttribute("data-wiki-anchor", decodeURIComponent(fragment));
      a.setAttribute("href", `#wiki:${encodeURIComponent(decoded)}`);
      a.classList.add("wiki-internal");
      a.removeAttribute("target");
    } else if (/^https?:\/\//.test(href)) {
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
      a.classList.add("wiki-external");
    } else if (href.startsWith("#cite_note")) {
      a.setAttribute("data-citation", href.slice(1));
      a.classList.add("wiki-citation");
    } else if (href.startsWith("#")) {
      a.classList.add("wiki-anchor");
    }
  });

  // Citations: sup.reference wrappers get a data marker for the sheet.
  doc.querySelectorAll("sup.reference").forEach((sup) => {
    const link = sup.querySelector("a[data-citation]");
    if (link) sup.setAttribute("data-citation-wrap", link.getAttribute("data-citation"));
  });

  // Figures: clean captions, lightbox marker.
  doc.querySelectorAll("figure, .thumb").forEach((fig) => {
    fig.classList.add("wiki-figure");
    const img = fig.querySelector("img");
    if (img) {
      img.setAttribute("decoding", "async");
      img.setAttribute("data-lightbox", "1");
    }
  });
  doc.querySelectorAll("img").forEach((img) => {
    // Eager loading: loading="lazy" on innerHTML-injected images stalls
    // (they stay as gray boxes) in headless/background contexts. Wikimedia
    // thumbnails are small and CDN-cached, so eager is safe and reliable.
    img.removeAttribute("loading");
    img.setAttribute("decoding", "async");
    if (img.getAttribute("src")) img.setAttribute("src", absolutizeUrl(img.getAttribute("src")));
    if (img.getAttribute("srcset")) img.setAttribute("srcset", absolutizeSrcset(img.getAttribute("srcset")));
    if (!img.closest("figure") && !img.closest(".thumb")) img.setAttribute("data-lightbox", "1");
    // Wikimedia thumbnails: drop utm noise, keep the usable URL.
    const src = img.getAttribute("src") || "";
    if (src.includes("thumb.wikimedia.org")) img.setAttribute("src", src.split("?")[0]);
  });

  // Tables: scrollable, striped containers. Wrap EVERY table (wikitable,
  // navbox, plain, center, etc.) — unwrapped wide tables force page-level
  // horizontal scroll on phones.
  doc.querySelectorAll("table").forEach((table) => {
    if (table.classList.contains("wikitable") || table.classList.contains("plainrowheaders") || table.classList.contains("sortable")) {
      table.classList.add("wiki-table");
    }
    if (!table.parentElement?.classList.contains("wiki-table-wrap")) {
      const wrap = doc.createElement("div");
      wrap.className = "wiki-table-wrap";
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    }
  });

  // Math: keep MathML / tex img rendering clean.
  doc.querySelectorAll(".mwe-math-element, math").forEach((el) => el.classList.add("wiki-math"));

  // References list: keep but style; citation sheet reads from the live DOM.
  doc.querySelectorAll("ol.references li").forEach((li) => li.classList.add("wiki-ref"));

  const transformed = doc.body.innerHTML;
  return { html: sanitize(transformed), infoboxHtml, toc: buildToc(transformed).toc };
}

export function sanitize(html, options = {}) {
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ["data-wiki-title", "data-wiki-anchor", "data-citation", "data-citation-wrap", "data-lightbox", "target"],
    ADD_TAGS: ["math", "semantics", "mrow", "mi", "mo", "mn", "msup", "msub", "mfrac", "mtext", "annotation", "mspace", "munder", "mover", "msqrt"],
    FORBID_TAGS: ["style", "form", "input", "button", "iframe", "script", "object", "embed"],
    FORBID_ATTR: ["style", "onerror", "onclick", "onload"],
    ...options,
  });
}

/** Collect displayable gallery images from a transformed article. */
export function collectGalleryImages(container) {
  if (!container) return [];
  const seen = new Set();
  const images = [];
  container.querySelectorAll("img[data-lightbox]").forEach((img) => {
    const src = img.getAttribute("src");
    if (!src || seen.has(src)) return;
    seen.add(src);
    const figcaption = img.closest("figure")?.querySelector("figcaption")?.textContent?.trim();
    images.push({ src, alt: img.getAttribute("alt") || figcaption || "", caption: figcaption || "" });
  });
  return images;
}

/** Resolve a citation id (e.g. "cite_note-1") to its reference text from the live DOM. */
export function resolveCitation(container, citationId) {
  if (!container || !citationId) return null;
  const li = container.querySelector(`#${CSS.escape(citationId)}`) || container.querySelector(`li[id="${citationId}"]`);
  if (!li) return null;
  const clone = li.cloneNode(true);
  clone.querySelectorAll(".mw-cite-backlink, .reference-accessdate").forEach((el) => el.remove());
  return sanitize(clone.innerHTML);
}
