# WikiLens — Wikipedia, beautifully read

A modern, distraction-free, client-side Wikipedia web app. Real, live articles
fetched directly from Wikipedia's public APIs — no backend, no API key.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build
```

## What it does

- **Home discovery feed** — hero search, Article of the Day, Picture of the Day,
  Most Read (Wikimedia pageviews), On This Day, and a Random article button.
- **Search** — `Cmd/Ctrl + K` command sheet, 200ms-debounced prefix search with
  thumbnails/descriptions, keyboard navigation, recent searches.
- **Article reader** — raw MediaWiki HTML is sanitized with DOMPurify and
  transformed: editorial 68ch measure, sticky infobox card (desktop) /
  collapsible accordion (mobile), scroll-spy Table of Contents, citation
  popovers/bottom sheets, image lightbox with zoom + gallery, scrollable
  striped tables, math preserved.
- **In-app navigation** — internal `/wiki/` links route through React Router;
  hover link peeks (300ms) via the REST summary API; Back/Forward buttons
  synced with browser history; per-route scroll restoration.
- **Reading tools** — bookmarks + history in `localStorage`, Light/Dark/Sepia
  themes, serif/sans + text-size controls, language editions (en/es/fr/de/zh/ja),
  Copy Citation and Share.
- **Caching** — in-memory LRU + `sessionStorage` for articles and summaries,
  with `AbortController` cancellation on stale requests.

## Structure

```
src/
  api/wikipedia.js          API client, LRU + session cache
  utils/wikiParser.js       DOMPurify sanitization + HTML transformation
  context/AppContext.jsx    theme, typography, language, bookmarks, history
  components/
    Header, MobileBottomNav, SearchModal, Drawer
    ArticleView, InfoboxCard, TableOfContents
    LinkPreviewPopover, CitationSheet, ImageLightbox, HomeFeed
```

## Notes

- REST calls are plain `GET`s — no custom `User-Agent` header (avoids CORS
  preflights on `api/rest_v1/`).
- The standalone `/feed/onthisday/{MM}/{DD}/all` endpoint returns 404 as of
  Dec 2026, so On This Day is read from the featured feed's `on_this_day`.
- `formatversion=2` returns `parse.text` as a string and category entries
  with a `category` field — handled in `fetchArticle`.
