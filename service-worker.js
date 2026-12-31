// ── Notifications ────────────────────────────────────────────────────────────
// These listeners are added before Firebase's script loads so they run first.

// The app's query for a tapped notification: from the push link (?open=…), or
// from the data of a notification the app showed itself.
function rhemaOpenQuery(data, link) {
  if (link) {
    try { const q = new URL(link, self.location.href).search; if (q) return q.slice(1); } catch (e) {}
  }
  data = data || {};
  if (data.open === "interp" && data.book) {
    const p = new URLSearchParams({ open: "interp", b: data.book, c: data.chapter || "", s: data.startVerse || "", e: data.endVerse || data.startVerse || "" });
    return p.toString();
  }
  if (data.open) return "open=" + encodeURIComponent(data.open);
  if (data.msgId) return "open=inbox";
  return "";
}

// Every tap: an open app is brought forward and told where to go (no reload);
// otherwise the app opens at that place.
self.addEventListener("notificationclick", (event) => {
  event.stopImmediatePropagation(); // Firebase's own handler would reload the page
  event.notification.close();
  const nd = event.notification.data || {};
  const fcm = nd.FCM_MSG || null;
  const data = (fcm && fcm.data) || nd;
  const link = (fcm && ((fcm.fcmOptions && fcm.fcmOptions.link) || (fcm.notification && fcm.notification.click_action))) || "";
  const query = rhemaOpenQuery(data, link);
  const scope = self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      const mine = list.filter(c => c.url.startsWith(scope));
      const client = mine.find(c => c.visibilityState === "visible") || mine[0];
      if (client) {
        client.postMessage({ type: "rhema-open", query });
        return client.focus ? client.focus().catch(() => {}) : undefined;
      }
      return self.clients.openWindow(scope + (query ? "?" + query : ""));
    })
  );
});

// The app-icon badge: pushes from friends carry the unread count.
function rhemaSetBadge(payload) {
  const n = Number(payload && payload.data && payload.data.badge);
  if (!(n >= 0)) return Promise.resolve();
  try {
    if (n > 0 && self.navigator.setAppBadge) return self.navigator.setAppBadge(n).catch(() => {});
    if (n === 0 && self.navigator.clearAppBadge) return self.navigator.clearAppBadge().catch(() => {});
  } catch (e) {}
  return Promise.resolve();
}

self.addEventListener("push", (event) => {
  let payload = null;
  try { payload = event.data && event.data.json(); } catch (e) {}
  if (payload) event.waitUntil(rhemaSetBadge(payload));
});

importScripts("https://www.gstatic.com/firebasejs/13.3.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/13.3.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyDVWKRCtjg7ppR-D8ZNs-TfSwPlWdXXQ5Q",
  authDomain: "greek-vocab-leaderboard.firebaseapp.com",
  projectId: "greek-vocab-leaderboard",
  storageBucket: "greek-vocab-leaderboard.firebasestorage.app",
  messagingSenderId: "473409624300",
  appId: "1:473409624300:web:8288c792af4f3c32586dc9"
});

const messaging = firebase.messaging();

// No manual showNotification — Firebase auto-displays from the notification
// field in the payload. Calling showNotification here caused iOS to show
// two notifications (APNs auto-display + our manual call).
messaging.onBackgroundMessage(function (payload) {
  return rhemaSetBadge(payload);
});

// Two caches, so an app update never throws away the big offline datasets:
//
//  • SHELL_CACHE (renamed every release) holds only the HTML entry points.
//  • DATA_CACHE (stable name) holds every versioned (?v=…) or static asset:
//    code, styles, fonts, images and the ~80 MB of Rhema Bible data. A URL that
//    carries ?v= is immutable, so it is served straight from cache with no
//    background re-download; a real change ships under a new ?v= and replaces
//    the old copy (same path, different version) when it lands.
//
// Before this split, every release renamed the one cache and `activate`
// deleted the old one, so each update re-downloaded all of the Bible data, and
// stale-while-revalidate re-fetched multi-megabyte files on every open.
const APP_SW_VERSION = "3.0.747";
const SHELL_CACHE = "disciple-builder-v" + APP_SW_VERSION;
const DATA_CACHE = "disciple-builder-data-v1";
const KEEP_CACHES = new Set([SHELL_CACHE, DATA_CACHE]);
// Canonical app-shell entry we always fall back to when a navigation can't be
// served from the network (e.g. airplane mode) — keeps deep links / query
// strings working offline.
const SHELL_URL = "./index.html";

// Rhema data files use pinned data versions (RHEMA_DATA_VERSIONS in app.js).
// Only update these when the underlying dataset actually changes — not on every
// app version bump — so users don't re-download 50 MB of Bible data unnecessarily.
const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./style.css?v=3.0.747",
  "./css/leaderboard.css?v=3.0.747",
  "./css/lesson-mode.css?v=3.0.747",
  "./css/friends.css?v=3.0.747",
  "./css/syntax-tree.css?v=3.0.747",
  "./css/atlas.css?v=3.0.747",
  "./css/reader-panel.css?v=3.0.747",
  "./css/home-studies.css?v=3.0.747",
  "./css/study-tools.css?v=3.0.747",
  "./css/study-workspace.css?v=3.0.747",
  "./css/sermon-workshop.css?v=3.0.747",
  "./css/word-log.css?v=3.0.747",
  "./css/praises.css?v=3.0.747",
  "./css/verse-structure.css?v=3.0.747",
  "./css/memorization.css?v=3.0.747",
  "./css/reading-plan.css?v=3.0.747",
  "./css/reading-trail.css?v=3.0.747",
  "./css/trail-invite.css?v=3.0.747",
  "./css/trail-friends.css?v=3.0.747",
  "./css/threads.css?v=3.0.747",
  "./css/multi-view.css?v=3.0.747",
  "./css/reader-fonts.css?v=3.0.747",
  "./css/reader-top.css?v=3.0.747",
  "./css/reader-book-picker.css?v=3.0.747",
  "./css/reader-version-picker.css?v=3.0.747",
  "./css/word-quick.css?v=3.0.747",
  "./css/translation-views.css?v=3.0.747",
  "./css/challenge.css?v=3.0.747",
  "./css/guide-news.css?v=3.0.747",
  "./css/journey-story.css?v=3.0.747",
  "./css/habits.css?v=3.0.747",
  "./vocab.js?v=3.0.747",
  "./rhema-align.js?v=3.0.747",
  "./app.js?v=3.0.747",
  "./js/data/practice-sentences.js?v=3.0.747",
  "./js/data/bible-journeys.js?v=3.0.747",
  "./js/data/greek-advanced-checks.js?v=3.0.747",
  "./js/data/reading-verses.js?v=3.0.747",
  "./js/data/trail-roads.js?v=3.0.747",
  "./js/studies.js?v=3.0.747",
  "./js/word-library-search.js?v=3.0.747",
  "./js/study-community.js?v=3.0.747",
  "./js/maps.js?v=3.0.747",
  "./js/reading-plan.js?v=3.0.747",
  "./js/guide-robe.js?v=3.0.747",
  "./js/reading-trail.js?v=3.0.747",
  "./js/trail-friends.js?v=3.0.747",
  "./js/trail-tour.js?v=3.0.747",
  "./js/trail-invite.js?v=3.0.747",
  "./js/device-backup.js?v=3.0.747",
  "./js/memorization.js?v=3.0.747",
  "./js/habits.js?v=3.0.747",
  "./js/notifications.js?v=3.0.747",
  "./js/greek-practice-tools.js?v=3.0.747",
  "./js/themes.js?v=3.0.747",
  "./js/greek-lessons.js?v=3.0.747",
  "./js/profile.js?v=3.0.747",
  "./js/leaderboard.js?v=3.0.747",
  "./js/praises-community.js?v=3.0.747",
  "./js/friends.js?v=3.0.747",
  "./js/reader/state-and-versions.js?v=3.0.747",
  "./js/reader/ot-numbering.js?v=3.0.747",
  "./js/reader/genealogy-layout.js?v=3.0.747",
  "./js/reader/pos-highlights.js?v=3.0.747",
  "./js/reader/verse-marks.js?v=3.0.747",
  "./js/reader/compare-trails.js?v=3.0.747",
  "./js/reader/word-by-word.js?v=3.0.747",
  "./js/reader/interpretations.js?v=3.0.747",
  "./js/reader/english-dictionary.js?v=3.0.747",
  "./js/reader/morphology.js?v=3.0.747",
  "./js/reader/data-loading.js?v=3.0.747",
  "./js/reader/shell.js?v=3.0.747",
  "./js/reader/side-menu.js?v=3.0.747",
  "./js/reader/copy-and-pickers.js?v=3.0.747",
  "./js/reader/chrome.js?v=3.0.747",
  "./js/reader/verse-rendering.js?v=3.0.747",
  "./js/reader/syntax.js?v=3.0.747",
  "./js/reader/word-sheet.js?v=3.0.747",
  "./js/reader/hebrew.js?v=3.0.747",
  "./js/reader/lexicon.js?v=3.0.747",
  "./js/navigation.js?v=3.0.747",
  "./js/home.js?v=3.0.747",
  "./js/launch.js?v=3.0.747",
  "./js/account.js?v=3.0.747",
  "./js/startup.js?v=3.0.747",
  "./js/tours.js?v=3.0.747",
  "./js/sermons.js?v=3.0.747",
  "./js/desktop.js?v=3.0.747",
  "./js/multi-view.js?v=3.0.747",
  "./js/reader/hebrew-senses.js?v=3.0.747",
  "./rhema-word-study.js?v=3.0.747",
  "./rhema-grammar-search.js?v=3.0.747",
  "./rhema-xl-views.js?v=3.0.747",
  "./rhema-glance.js?v=3.0.747",
  "./challenge.js?v=3.0.747",
  "./guide-news.js?v=3.0.747",
  "./assets/mascot/guide-skeptic.webp",
  "./assets/icons/challenge-books.webp",
  "./assets/word-library/greek-book.webp",
  "./assets/word-library/greek-hero.webp",
  "./assets/reader/book-picker-hero.webp",
  "./assets/reader/version-picker-hero.webp",
  "./assets/reader/shelf/shelf-wall.webp",
  "./assets/reader/shelf/shelf-plank.webp",
  "./assets/reader/shelf/spine-1.webp",
  "./assets/reader/shelf/spine-1-tint.webp",
  "./assets/reader/shelf/spine-2.webp",
  "./assets/reader/shelf/spine-2-tint.webp",
  "./assets/reader/shelf/spine-3.webp",
  "./assets/reader/shelf/spine-3-tint.webp",
  "./assets/reader/shelf/spine-4.webp",
  "./assets/reader/shelf/spine-4-tint.webp",
  "./assets/reader/shelf/spine-5.webp",
  "./assets/reader/shelf/spine-5-tint.webp",
  "./assets/reader/shelf/spine-6.webp",
  "./assets/reader/shelf/spine-6-tint.webp",
  "./assets/fonts/barlow-condensed-600.woff2",
  "./assets/word-library/hebrew-book.webp",
  "./assets/word-library/hebrew-hero.webp",
  "./assets/word-library/icon-browse.webp",
  "./assets/word-library/icon-g-browse.webp",
  "./assets/word-library/icon-g-lists.webp",
  "./assets/word-library/icon-g-recent.webp",
  "./assets/word-library/icon-g-saved.webp",
  "./assets/word-library/icon-lists.webp",
  "./assets/word-library/icon-recent.webp",
  "./assets/word-library/icon-saved.webp",
  "./assets/word-library/olive.webp",
  "./bible-threads.js?v=3.0.402",
  "./bible-intros.js?v=3.0.584",
  "./rhema-english-dictionary.js?v=3.0.417",
  "./assets/vendor/wink-nlp-en.js?v=3.0.104",
  "./bible-atlas.js?v=3.0.747",
  "./bible-genealogy.js?v=3.0.747",
  "./bible-regions.js?v=3.0.472",
  "./rhema-api-versemap.js?v=3.0.747",
  "./verse-structure.js?v=3.0.747",
  "./vs-structure.js?v=3.0.747",
  "./sermon-notes.js?v=3.0.747",
  "./sermon-notes.css?v=3.0.747",
  // Self-hosted fonts (icons + skin fonts) — pinned, they effectively never change
  "./assets/fonts/fonts.css?v=3.0.415",
  "./assets/fonts/ms-outlined-0.woff2",
  "./assets/mascot/guide-body.webp",
  "./assets/mascot/guide-nap-sleep.webp?v=1",
  "./assets/mascot/guide-nap-wake.webp?v=1",
  "./assets/mascot/guide-nap-drowse.webp?v=1",
  "./assets/mascot/guide-summon.webp",
  "./assets/mascot/guide-spark.webp",
  "./assets/mascot/guide-wow.webp",
  "./assets/mascot/guide-cheer.webp",
  "./assets/mascot/guide-thumbs.webp",
  "./assets/mascot/guide-inspect.webp",
  "./assets/mascot/guide-think.webp",
  "./assets/mascot/guide-ouch.webp",
  "./assets/mascot/guide-peek.webp",
  "./assets/mascot/guide-lean.webp",
  "./assets/mascot/robe/body.webp?v=1",
  "./assets/mascot/robe/cheer.webp?v=1",
  "./assets/mascot/robe/habit.webp?v=1",
  "./assets/mascot/robe/inspect.webp?v=1",
  "./assets/mascot/robe/lean.webp?v=1",
  "./assets/mascot/robe/nap-drowse.webp?v=1",
  "./assets/mascot/robe/nap-sleep.webp?v=1",
  "./assets/mascot/robe/nap-wake.webp?v=1",
  "./assets/mascot/robe/ouch.webp?v=1",
  "./assets/mascot/robe/peek.webp?v=1",
  "./assets/mascot/robe/picker.webp?v=1",
  "./assets/mascot/robe/skeptic.webp?v=1",
  "./assets/mascot/robe/summon.webp?v=1",
  "./assets/mascot/robe/think.webp?v=1",
  "./assets/mascot/robe/thumbs.webp?v=1",
  "./assets/mascot/robe/trail-cheer.webp?v=1",
  "./assets/mascot/robe/trail-crouch.webp?v=1",
  "./assets/mascot/robe/trail-jump.webp?v=1",
  "./assets/mascot/robe/trail-land.webp?v=1",
  "./assets/mascot/robe/wow.webp?v=1",
  "./assets/fonts/ms-rounded-0.woff2",
  "./assets/fonts/ms-sharp-0.woff2",
  "./assets/fonts/playfair-0.woff2",
  "./assets/fonts/playfair-1.woff2",
  "./assets/fonts/playfair-2.woff2",
  "./assets/fonts/playfair-3.woff2",
  "./assets/fonts/patrick-hand-0.woff2",
  "./assets/fonts/patrick-hand-1.woff2",
  "./assets/fonts/patrick-hand-2.woff2",
  // Rhema Greek text (pinned data versions)
  "./rhema-nt.js?v=3.0.679",
  "./rhema-critical.js?v=3.0.690",
  "./rhema-critical-fallbacks.js?v=3.0.177",
  "./rhema-critical-extra.js?v=3.0.573",
  "./rhema-ot-hebrew.js?v=3.0.690",
  "./rhema-hebrew-lexicon.js?v=3.0.690",
  "./rhema-hebrew-bdb.js?v=3.0.379",
  "./rhema-lxx.js?v=3.0.690",
  // Rhema English translations (pinned)
  "./rhema-msb.js?v=3.0.65",
  "./rhema-bsb.js?v=3.0.65",
  // Rhema support data (pinned)
  "./rhema-lexicon.js?v=3.0.690",
  "./rhema-mm.js?v=3.0.65",
  "./rhema-syntax.js?v=3.0.65",
  "./rhema-scripture-notes.js?v=3.0.160",
  "./rhema-bsb-align.js?v=3.0.2",
  "./rhema-bible-dictionary.js?v=3.0.385",
  "./rhema-genealogy-layout.js?v=3.0.729",
  "./rhema-crossrefs-ui.js?v=3.0.747",
  "./greek-verbs.js?v=3.0.747",
  "./greek-classes.js?v=3.0.747",
  "./greek-classes.css?v=3.0.747",
  "./css/tool-top.css?v=3.0.747",
  "./css/genealogy-layout.css?v=3.0.747",
  "./greek-practice-ui.js?v=3.0.747",
  "./greek-practice.js?v=3.0.747",
  "./lessons/basic.html?v=3.0.747",
  "./lessons/advanced.html?v=3.0.747",
  "./lessons/verb-basic.html?v=3.0.747",
  "./lessons/verb-adv.html?v=3.0.747",
  "./bible-quiz.js?v=3.0.747",
  "./bible-quiz.css?v=3.0.747",
  "./firebase-lb.js?v=3.0.747",
  "./assets/home-backgrounds/abstract.webp",
  "./assets/home-backgrounds/ancient-scroll.webp",
  "./assets/home-backgrounds/city.webp",
  "./assets/home-backgrounds/clouds.webp",
  "./assets/home-backgrounds/desert.webp",
  "./assets/home-backgrounds/forest.webp",
  "./assets/home-backgrounds/garden.webp",
  "./assets/home-backgrounds/greek-columns.webp",
  "./assets/home-backgrounds/leaves.webp",
  "./assets/home-backgrounds/mountains.webp",
  "./assets/icons/quick-memorize.webp?v=3.0.747",
  "./assets/icons/quick-sermon-podium.webp?v=3.0.661",
  "./assets/icons/quick-quiz-blue.webp?v=3.0.661",
  "./assets/icons/quick-journeys-globe.webp?v=3.0.661",
  "./assets/home-backgrounds/home-header.webp",
  "./assets/icons/quick-genealogy.webp?v=3.0.576",
  "./assets/icons/quick-vocab.webp?v=3.0.439",
  "./assets/icons/quick-translate.webp?v=3.0.439",
  "./assets/icons/quick-test.webp?v=3.0.439",
  "./assets/icons/quick-reading-plan.webp?v=3.0.439",
  "./assets/icons/quick-threads.webp?v=3.0.439",
  "./assets/icons/home-journey-art.webp",
  "./assets/icons/habit-builder-cut.webp?v=3.0.747",
  "./assets/icons/habit-header.webp?v=3.0.747",
  "./assets/icons/reading-plan-art.webp",
  "./assets/trail/clouds.webp?v=1",
  "./assets/trail/done.webp?v=1",
  "./assets/trail/flag.webp?v=1",
  "./assets/trail/gold.webp?v=1",
  "./assets/trail/guide-cheer.webp?v=1",
  "./assets/trail/guide-crouch.webp?v=1",
  "./assets/trail/guide-jump.webp?v=1",
  "./assets/trail/guide-land.webp?v=1",
  "./assets/trail/stone.webp?v=1",
  "./assets/trail/summit.webp?v=1",
  "./assets/icons/studies-bookshelf.webp?v=3.0.238",
  "./assets/icons/study-book-cover.webp?v=3.0.241",
  "./assets/home-backgrounds/night-sky.webp",
  "./assets/home-backgrounds/ocean.webp",
  "./assets/home-backgrounds/sunrise.webp",
  "./assets/home-backgrounds/waves.webp",
  "./assets/home-backgrounds/abstract-thumb.webp",
  "./assets/home-backgrounds/ancient-scroll-thumb.webp",
  "./assets/home-backgrounds/city-thumb.webp",
  "./assets/home-backgrounds/clouds-thumb.webp",
  "./assets/home-backgrounds/desert-thumb.webp",
  "./assets/home-backgrounds/forest-thumb.webp",
  "./assets/home-backgrounds/garden-thumb.webp",
  "./assets/home-backgrounds/greek-columns-thumb.webp",
  "./assets/home-backgrounds/leaves-thumb.webp",
  "./assets/home-backgrounds/mountains-thumb.webp",
  "./assets/home-backgrounds/night-sky-thumb.webp",
  "./assets/home-backgrounds/ocean-thumb.webp",
  "./assets/home-backgrounds/sunrise-thumb.webp",
  "./assets/home-backgrounds/waves-thumb.webp",
  "./manifest.json",
  "./assets/icons/rhema-icon-180.png?v=3.0.747",
  "./assets/icons/rhema-icon-192.png?v=3.0.747",
  "./assets/icons/rhema-icon-512.png?v=3.0.747",
  "./assets/icons/rhema-splash.png?v=3.0.747"
];

// Multi-megabyte datasets. On a brand-new install these are NOT fetched during
// `install` (the page is already downloading the ones it needs, and fetching
// them twice at once is what made first launches crawl). The page asks for the
// rest once the reader has settled ("warm-offline" message below).
function _swIsBigData(path) {
  return /\/(rhema-(?!crossrefs-ui|align|word-study)[^/]+|bible-threads|bible-intros)\.js$/.test(path);
}

// HTML entry points + the manifest live in the per-release shell cache.
function _swIsShellPath(path) {
  return path === "/" || path.endsWith("/") || path.endsWith("index.html") || path.endsWith("manifest.json");
}

function _swCacheFor(url) {
  return _swIsShellPath(url.pathname) ? SHELL_CACHE : DATA_CACHE;
}

// Immutable = safe to serve from cache with no revalidation.
function _swIsImmutable(url) {
  return url.searchParams.has("v") ||
    url.pathname.includes("/assets/") ||
    /\.(woff2?|png|jpe?g|webp|svg)$/i.test(url.pathname);
}

// Store a response, evicting older versions of the same path (?v=old).
async function _swPut(cacheName, request, response) {
  if (!response || response.status !== 200 || (response.type !== "basic" && response.type !== "cors")) return;
  const cache = await caches.open(cacheName);
  const url = new URL(typeof request === "string" ? request : request.url, self.location.href);
  if (url.searchParams.has("v")) {
    try {
      const siblings = await cache.keys(url.href, { ignoreSearch: true });
      await Promise.all(siblings.filter(r => r.url !== url.href).map(r => cache.delete(r)));
    } catch {}
  }
  await cache.put(request, response);
}

// Run async jobs with a small concurrency cap.
async function _swPool(items, limit, fn) {
  const queue = items.slice();
  const workers = Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length) {
      const item = queue.shift();
      try { await fn(item); } catch (error) { console.warn("SW cache step skipped:", item, error); }
    }
  });
  await Promise.all(workers);
}

// Make sure one precache URL is in its cache. Versioned files unchanged since
// the previous release are copied from the old caches instead of downloaded.
async function _swEnsureCached(file, { allowNetwork }) {
  const url = new URL(file, self.location.href);
  const cacheName = _swCacheFor(url);
  const cache = await caches.open(cacheName);
  if (_swIsShellPath(url.pathname)) {
    // Always take the shell fresh from the network at install time.
    const response = await fetch(url.href, { cache: "no-cache" });
    if (response.ok) await cache.put(file, response);
    return;
  }
  if (await cache.match(url.href)) return;
  const existing = await caches.match(url.href);
  if (existing) { await _swPut(cacheName, url.href, existing); return; }
  if (!allowNetwork) return;
  const response = await fetch(url.href);
  await _swPut(cacheName, url.href, response);
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil((async () => {
    // Is there an earlier copy of the big data anywhere (an update, not a
    // first install)? Then copying/refreshing it now is cheap and correct.
    const priorCaches = (await caches.keys()).filter(name => name !== SHELL_CACHE);
    const firstInstall = priorCaches.length === 0;
    await _swPool(FILES_TO_CACHE, 6, (file) => {
      const path = new URL(file, self.location.href).pathname;
      return _swEnsureCached(file, { allowNetwork: !(firstInstall && _swIsBigData(path)) });
    });
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => !KEEP_CACHES.has(name)).map(name => caches.delete(name)));
    // Drop data-cache entries for listed files whose pinned version moved on.
    try {
      const wanted = new Map(FILES_TO_CACHE.map(f => {
        const u = new URL(f, self.location.href);
        return [u.pathname, u.href];
      }));
      const cache = await caches.open(DATA_CACHE);
      const keys = await cache.keys();
      await Promise.all(keys.map(req => {
        const u = new URL(req.url);
        const want = wanted.get(u.pathname);
        return want && want !== u.href ? cache.delete(req) : null;
      }));
    } catch {}
    await self.clients.claim();
  })());
});

// The page posts {type:"warm-offline"} once the reader is idle, so everything
// for full offline use is pulled down in the background — after, not during,
// the launch.
self.addEventListener("message", (event) => {
  if (event.data?.type !== "warm-offline") return;
  event.waitUntil(_swPool(FILES_TO_CACHE, 2, (file) => _swEnsureCached(file, { allowNetwork: true })));
});

// The app opens from the copy saved on the phone, with no wait on the network.
// A new release reaches the phone as a new service worker (this file changes
// every release): it saves the new shell and files in the background, takes
// over, and the page applies it the next time it is out of sight. Only when
// nothing is saved yet (first launch) does the shell come from the network.
function _swShellResponse(req) {
  const cached = () => caches.open(SHELL_CACHE)
    .then((cache) => cache.match(req, { ignoreSearch: true })
      .then((r) => r || cache.match(SHELL_URL))
      .then((r) => r || cache.match("./")));
  const network = () => fetch(req).then((response) => {
    if (response && response.status === 200 && response.type === "basic") {
      const clone = response.clone();
      caches.open(SHELL_CACHE).then((cache) => cache.put(SHELL_URL, clone)).catch(() => {});
    }
    return response;
  });
  return cached().then((r) => r || network().catch(() => caches.match(SHELL_URL).then((c) => c || Promise.reject(new Error("offline")))));
}

// Firebase SDK modules: pinned version in the path, so they are immutable and
// can be cached — sign-in (which gates the launch screen) no longer waits on a
// CDN round-trip for ~400 KB of SDK on every open.
const FIREBASE_SDK_PREFIX = "https://www.gstatic.com/firebasejs/13.3.0/";

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try { url = new URL(req.url); } catch { return; }

  if (url.href.startsWith(FIREBASE_SDK_PREFIX)) {
    event.respondWith(
      caches.open(DATA_CACHE).then((cache) => cache.match(req).then((cached) =>
        cached || fetch(req).then((response) => {
          if (response && response.ok) cache.put(req, response.clone()).catch(() => {});
          return response;
        })
      ))
    );
    return;
  }

  // Reader fonts from Google Fonts (only fetched once someone picks or browses
  // them): keep a copy so a chosen font still works offline. Font files are
  // immutable; the small CSS is fine to reuse.
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.open(DATA_CACHE).then((cache) => cache.match(req).then((cached) =>
        cached || fetch(req).then((response) => {
          if (response && (response.ok || response.type === "opaque")) cache.put(req, response.clone()).catch(() => {});
          return response;
        })
      ))
    );
    return;
  }

  // Other cross-origin requests (Firebase APIs, Google sign-in, map tiles, other
  // CDNs) are never intercepted — let the network handle them so nothing here
  // breaks when an external service changes.
  if (url.origin !== self.location.origin) return;

  // Large streamed media we deliberately keep off the cache: the install video
  // and the ~56 MB offline map data. These stay network-only (map features are
  // inherently online, as noted to the user).
  if (url.pathname.endsWith(".mp4") || url.pathname.endsWith(".pmtiles")) return;

  // ── App shell (the HTML document): network-first, with a timeout ──────────
  // So a freshly deployed index.html — which points at the new ?v= asset URLs —
  // is picked up the moment the app is opened online. When the network is gone
  // or crawling, we fall back to the cached shell, keeping deep links working.
  const isShell =
    req.mode === "navigate" ||
    url.pathname === "/" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith("index.html");

  if (isShell) {
    event.respondWith(_swShellResponse(req));
    return;
  }

  // ── Versioned / static assets: cache-first, no revalidation ───────────────
  // The URL changes whenever the content does, so a cached copy is always right.
  if (_swIsImmutable(url)) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          _swPut(_swCacheFor(url), req, clone).catch(() => {});
        }
        return response;
      }))
    );
    return;
  }

  // ── Anything else same-origin: stale-while-revalidate ─────────────────────
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const clone = response.clone();
            _swPut(_swCacheFor(url), req, clone).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
