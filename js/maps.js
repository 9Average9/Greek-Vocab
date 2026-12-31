// Maps: Bible journeys and the atlas, story view, route animation and the reader's map links.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

let _journeyMode = 'ancient';
let _journeyPeekMode = 'ancient';
let _journeyPeekCurrentId = '';
let _journeyPeekCurrentStepIndex = -1;
// Follow-along route animation state (a single traveler dot walks the polyline).
const _journeyAnim = { raf: 0, playing: false };

const JOURNEY_MODERN_CONTEXT_PLACES = [
  { name: 'Israel', capital: 'Jerusalem', lat: 31.78, lon: 35.23 },
  { name: 'West Bank', capital: 'Ramallah', lat: 31.90, lon: 35.20 },
  { name: 'Jordan', capital: 'Amman', lat: 31.95, lon: 35.93 },
  { name: 'Egypt', capital: 'Cairo', lat: 30.04, lon: 31.24 },
  { name: 'Lebanon', capital: 'Beirut', lat: 33.89, lon: 35.50 },
  { name: 'Syria', capital: 'Damascus', lat: 33.51, lon: 36.29 },
  { name: 'Turkey', capital: 'Ankara', lat: 39.93, lon: 32.86 },
  { name: 'Iraq', capital: 'Baghdad', lat: 33.31, lon: 44.36 },
  { name: 'Cyprus', capital: 'Nicosia', lat: 35.19, lon: 33.38 },
  { name: 'Greece', capital: 'Athens', lat: 37.98, lon: 23.73 },
  { name: 'Italy', capital: 'Rome', lat: 41.90, lon: 12.50 },
  { name: 'Malta', capital: 'Valletta', lat: 35.90, lon: 14.51 },
  { name: 'Saudi Arabia', capital: 'Riyadh', lat: 24.71, lon: 46.67 }
];

// Modern reference points. Coordinates are the visual CENTROID of each feature
// (not an edge) so the label reads correctly at every zoom level on the real
// map. Seas/regions sit over the middle of the feature; cities are point sites.
const JOURNEY_MODERN_LANDMARKS = [
  // ── Seas, lakes & rivers (centroids) ──
  { name: 'Mediterranean Sea', kind: 'sea', lat: 34.00, lon: 24.50 },
  { name: 'Eastern Mediterranean', kind: 'sea', lat: 34.10, lon: 31.40 },
  { name: 'Aegean Sea', kind: 'sea', lat: 38.40, lon: 25.00 },
  { name: 'Red Sea', kind: 'sea', lat: 27.20, lon: 35.30 },
  { name: 'Gulf of Aqaba', kind: 'sea', lat: 28.80, lon: 34.65 },
  { name: 'Gulf of Suez', kind: 'sea', lat: 29.40, lon: 32.75 },
  { name: 'Great Bitter Lake', kind: 'lake', lat: 30.35, lon: 32.38 },
  { name: 'Dead Sea', kind: 'sea', lat: 31.55, lon: 35.50 },
  { name: 'Sea of Galilee', kind: 'lake', lat: 32.82, lon: 35.59 },
  { name: 'Jordan River', kind: 'river', lat: 32.20, lon: 35.57 },
  { name: 'Nile River', kind: 'river', lat: 28.20, lon: 30.80 },
  { name: 'Nile Delta', kind: 'region', lat: 30.90, lon: 31.20 },
  { name: 'Euphrates River', kind: 'river', lat: 35.10, lon: 40.10 },
  { name: 'Tigris River', kind: 'river', lat: 34.40, lon: 43.30 },
  { name: 'Orontes River', kind: 'river', lat: 35.50, lon: 36.30 },
  { name: 'Litani River', kind: 'river', lat: 33.40, lon: 35.40 },
  { name: 'Sea of Marmara', kind: 'sea', lat: 40.70, lon: 28.20 },
  { name: 'Black Sea', kind: 'sea', lat: 42.80, lon: 34.50 },
  { name: 'Persian Gulf', kind: 'sea', lat: 29.30, lon: 49.40 },
  { name: 'Lake Van', kind: 'lake', lat: 38.60, lon: 42.90 },
  // ── Islands ──
  { name: 'Cyprus', kind: 'island', lat: 35.05, lon: 33.20 },
  { name: 'Crete', kind: 'island', lat: 35.20, lon: 24.90 },
  { name: 'Malta', kind: 'island', lat: 35.90, lon: 14.40 },
  { name: 'Rhodes', kind: 'island', lat: 36.20, lon: 28.00 },
  { name: 'Lesbos', kind: 'island', lat: 39.20, lon: 26.30 },
  { name: 'Sicily', kind: 'island', lat: 37.50, lon: 14.20 },
  { name: 'Ionian Sea', kind: 'sea', lat: 38.50, lon: 19.00 },
  { name: 'Tyrrhenian Sea', kind: 'sea', lat: 39.50, lon: 12.50 },
  // ── Regions, deserts & mountains ──
  { name: 'Sinai Peninsula', kind: 'region', lat: 29.50, lon: 33.80 },
  { name: 'Negev Desert', kind: 'region', lat: 30.60, lon: 34.90 },
  { name: 'Arabian Desert', kind: 'region', lat: 28.50, lon: 40.00 },
  { name: 'Syrian Desert', kind: 'region', lat: 33.20, lon: 38.50 },
  { name: 'Mesopotamia', kind: 'region', lat: 34.40, lon: 42.20 },
  { name: 'Anatolia', kind: 'region', lat: 38.60, lon: 32.50 },
  { name: 'Taurus Mountains', kind: 'mountain', lat: 37.30, lon: 33.80 },
  { name: 'Mount Hermon', kind: 'mountain', lat: 33.42, lon: 35.86 },
  { name: 'Mount Sinai', kind: 'mountain', lat: 28.54, lon: 33.97 },
  { name: 'Galilee', kind: 'region', lat: 32.90, lon: 35.42 },
  { name: 'Samaria', kind: 'region', lat: 32.30, lon: 35.25 },
  { name: 'Judea', kind: 'region', lat: 31.55, lon: 35.10 },
  { name: 'Gilead', kind: 'region', lat: 32.15, lon: 35.80 },
  { name: 'Lebanon Mtns', kind: 'mountain', lat: 33.80, lon: 35.85 },
  { name: 'Moab', kind: 'region', lat: 31.40, lon: 35.75 },
  { name: 'Edom', kind: 'region', lat: 30.50, lon: 35.40 },
  { name: 'Bashan', kind: 'region', lat: 32.80, lon: 36.25 },
  { name: 'Decapolis', kind: 'region', lat: 32.55, lon: 36.00 },
  { name: 'Philistia', kind: 'region', lat: 31.60, lon: 34.60 },
  { name: 'Phoenicia', kind: 'region', lat: 33.95, lon: 35.55 },
  { name: 'Cappadocia', kind: 'region', lat: 38.60, lon: 34.80 },
  { name: 'Cilicia', kind: 'region', lat: 37.05, lon: 35.10 },
  { name: 'Pamphylia', kind: 'region', lat: 36.95, lon: 30.90 },
  { name: 'Galatia', kind: 'region', lat: 39.50, lon: 33.00 },
  { name: 'Jezreel Valley', kind: 'region', lat: 32.60, lon: 35.30 },
  { name: 'Plain of Sharon', kind: 'region', lat: 32.30, lon: 34.85 },
  { name: 'Goshen', kind: 'region', lat: 30.80, lon: 31.80 },
  { name: 'Mount Carmel', kind: 'mountain', lat: 32.73, lon: 35.05 },
  { name: 'Mount Tabor', kind: 'mountain', lat: 32.69, lon: 35.39 },
  { name: 'Mount Nebo', kind: 'mountain', lat: 31.77, lon: 35.73 },
  { name: 'Mount Ararat', kind: 'mountain', lat: 39.70, lon: 44.30 },
  // ── Modern cities (orientation points) ──
  { name: 'Jerusalem', kind: 'city', lat: 31.78, lon: 35.23 },
  { name: 'Tel Aviv', kind: 'city', lat: 32.07, lon: 34.78 },
  { name: 'Gaza', kind: 'city', lat: 31.50, lon: 34.47 },
  { name: 'Beersheba', kind: 'city', lat: 31.25, lon: 34.79 },
  { name: 'Amman', kind: 'city', lat: 31.95, lon: 35.93 },
  { name: 'Damascus', kind: 'city', lat: 33.51, lon: 36.29 },
  { name: 'Beirut', kind: 'city', lat: 33.89, lon: 35.50 },
  { name: 'Cairo', kind: 'city', lat: 30.04, lon: 31.24 },
  { name: 'Alexandria', kind: 'city', lat: 31.20, lon: 29.92 },
  { name: 'Antakya (Antioch)', kind: 'city', lat: 36.20, lon: 36.16 },
  { name: 'Aleppo', kind: 'city', lat: 36.20, lon: 37.16 },
  { name: 'Mosul (Nineveh)', kind: 'city', lat: 36.34, lon: 43.13 },
  { name: 'Baghdad', kind: 'city', lat: 33.31, lon: 44.36 },
  { name: 'Athens', kind: 'city', lat: 37.98, lon: 23.73 },
  { name: 'Rome', kind: 'city', lat: 41.90, lon: 12.50 },
  { name: 'Istanbul', kind: 'city', lat: 41.01, lon: 28.98 },
  { name: 'Izmir (Smyrna)', kind: 'city', lat: 38.42, lon: 27.14 },
  { name: 'Nicosia', kind: 'city', lat: 35.17, lon: 33.36 },
  // Israel / West Bank
  { name: 'Haifa', kind: 'city', lat: 32.82, lon: 34.99 },
  { name: 'Nazareth', kind: 'city', lat: 32.70, lon: 35.30 },
  { name: 'Tiberias', kind: 'city', lat: 32.79, lon: 35.53 },
  { name: 'Bethlehem', kind: 'city', lat: 31.70, lon: 35.20 },
  { name: 'Hebron', kind: 'city', lat: 31.53, lon: 35.10 },
  { name: 'Jericho', kind: 'city', lat: 31.87, lon: 35.44 },
  { name: 'Nablus (Shechem)', kind: 'city', lat: 32.22, lon: 35.26 },
  { name: 'Ashdod', kind: 'city', lat: 31.80, lon: 34.65 },
  { name: 'Ashkelon', kind: 'city', lat: 31.67, lon: 34.57 },
  { name: 'Eilat', kind: 'city', lat: 29.56, lon: 34.95 },
  // Jordan
  { name: 'Irbid', kind: 'city', lat: 32.55, lon: 35.85 },
  { name: 'Madaba', kind: 'city', lat: 31.72, lon: 35.79 },
  { name: 'Aqaba', kind: 'city', lat: 29.53, lon: 35.01 },
  { name: 'Petra', kind: 'city', lat: 30.33, lon: 35.44 },
  // Lebanon / Syria
  { name: 'Tyre', kind: 'city', lat: 33.27, lon: 35.20 },
  { name: 'Sidon', kind: 'city', lat: 33.56, lon: 35.37 },
  { name: 'Byblos', kind: 'city', lat: 34.12, lon: 35.65 },
  { name: 'Tripoli', kind: 'city', lat: 34.44, lon: 35.84 },
  { name: 'Homs', kind: 'city', lat: 34.73, lon: 36.72 },
  { name: 'Hama', kind: 'city', lat: 35.13, lon: 36.75 },
  { name: 'Latakia', kind: 'city', lat: 35.52, lon: 35.79 },
  { name: 'Palmyra (Tadmor)', kind: 'city', lat: 34.55, lon: 38.27 },
  // Turkey (Asia Minor)
  { name: 'Tarsus', kind: 'city', lat: 36.92, lon: 34.89 },
  { name: 'Adana', kind: 'city', lat: 37.00, lon: 35.32 },
  { name: 'Mersin', kind: 'city', lat: 36.80, lon: 34.63 },
  { name: 'Gaziantep', kind: 'city', lat: 37.07, lon: 37.38 },
  { name: 'Sanliurfa (Edessa)', kind: 'city', lat: 37.17, lon: 38.79 },
  { name: 'Konya (Iconium)', kind: 'city', lat: 37.87, lon: 32.49 },
  { name: 'Kayseri', kind: 'city', lat: 38.73, lon: 35.49 },
  { name: 'Antalya', kind: 'city', lat: 36.90, lon: 30.71 },
  { name: 'Selcuk (Ephesus)', kind: 'city', lat: 37.95, lon: 27.37 },
  { name: 'Ankara', kind: 'city', lat: 39.93, lon: 32.86 },
  // Egypt
  { name: 'Giza', kind: 'city', lat: 30.01, lon: 31.21 },
  { name: 'Suez', kind: 'city', lat: 29.97, lon: 32.55 },
  { name: 'Port Said', kind: 'city', lat: 31.26, lon: 32.30 },
  { name: 'Ismailia', kind: 'city', lat: 30.60, lon: 32.27 },
  { name: 'Luxor (Thebes)', kind: 'city', lat: 25.69, lon: 32.64 },
  // Iraq / Arabia
  { name: 'Babylon (Hillah)', kind: 'city', lat: 32.47, lon: 44.42 },
  { name: 'Kirkuk', kind: 'city', lat: 35.47, lon: 44.39 },
  { name: 'Basra', kind: 'city', lat: 30.51, lon: 47.78 },
  { name: 'Tabuk', kind: 'city', lat: 28.38, lon: 36.57 },
  // Greece / Cyprus
  { name: 'Thessaloniki', kind: 'city', lat: 40.64, lon: 22.94 },
  { name: 'Corinth', kind: 'city', lat: 37.94, lon: 22.93 },
  { name: 'Patras', kind: 'city', lat: 38.25, lon: 21.73 },
  { name: 'Limassol', kind: 'city', lat: 34.71, lon: 33.02 },
  { name: 'Paphos', kind: 'city', lat: 34.77, lon: 32.42 }
];

/* Real map (MapLibre + self-hosted Protomaps tiles) — optional accurate renderer.
   Set BIBLE_WORLD_PMTILES_URL to the hosted .pmtiles file (see
   scripts/build-bibleworld-pmtiles.md). While it is empty, the offline-safe
   schematic SVG map stays in charge and nothing below this point runs. */
// Same-origin path to the hosted Bible-world tiles (must live next to the app so
// the browser allows the fetch — cross-origin hosts like GitHub Releases are
// blocked by CORS). Empty string keeps the offline-safe schematic map.
const BIBLE_WORLD_PMTILES_URL = 'bibleworld.pmtiles';
const BIBLE_TERRAIN_OPTIONS = {
  enabled: true,
  tilejsonUrl: 'https://tiles.mapterhorn.com/tilejson.json',
  tiles: null,
  encoding: 'terrarium',
  tileSize: 512,
  minzoom: 0,
  maxzoom: 14,
  exaggeration: 1.42,
  pitch: 54,
  bearing: -18,
  maxPitch: 65,
  hillshade: true,
  attribution: "<a href='https://mapterhorn.com/attribution'>Terrain: &copy; Mapterhorn</a>"
};
let _journeyGLActive = false;          // true once a real map is mounted + loaded
let _bibleMapLibsPromise = null;

function _bibleMapConfigured() {
  return typeof BIBLE_WORLD_PMTILES_URL === 'string' && BIBLE_WORLD_PMTILES_URL.trim().length > 0;
}
function _bibleMapEnabled() {
  // Real tiles need the network; offline always falls back to the schematic.
  return _bibleMapConfigured() && navigator.onLine !== false;
}
function _journeyLabelFor(point, mode) {
  return mode === 'modern' ? (point.modern || point.ancient || '') : (point.ancient || point.modern || '');
}

// Lazy-load the vendored maplibre + pmtiles + bible-map module (only when needed).
function _ensureBibleMapLibs() {
  if (_bibleMapLibsPromise) return _bibleMapLibsPromise;
  _bibleMapLibsPromise = new Promise((resolve, reject) => {
    try {
      if (!document.getElementById('maplibreCss')) {
        const link = document.createElement('link');
        link.id = 'maplibreCss';
        link.rel = 'stylesheet';
        link.href = 'assets/maplibre/maplibre-gl.css?v=' + APP_VERSION;
        document.head.appendChild(link);
      }
      const need = [
        { id: 'maplibreJs', src: 'assets/maplibre/maplibre-gl.js?v=' + APP_VERSION, ready: () => typeof maplibregl !== 'undefined' },
        { id: 'pmtilesJs', src: 'assets/maplibre/pmtiles.js?v=' + APP_VERSION, ready: () => typeof pmtiles !== 'undefined' },
        { id: 'bibleMapJs', src: 'bible-map.js?v=' + APP_VERSION, ready: () => !!window.BibleMap },
        { id: 'journeyStoryJs', src: 'journey-story.js?v=' + APP_VERSION, ready: () => !!window.JourneyStory }
      ];
      // The river courses load alongside (the map does not wait for them).
      if (!window.BIBLE_RIVERS && !document.getElementById('bibleRiversJs')) {
        const r = document.createElement('script');
        r.id = 'bibleRiversJs'; r.src = 'bible-rivers.js?v=' + APP_VERSION; r.async = true;
        r.onload = () => { try { window.JourneyStory?.refresh?.(); } catch (e) {} };
        document.head.appendChild(r);
      }
      let i = 0;
      const next = () => {
        if (i >= need.length) { resolve(); return; }
        const spec = need[i++];
        if (spec.ready() || document.getElementById(spec.id)) { next(); return; }
        const s = document.createElement('script');
        s.id = spec.id;
        s.src = spec.src;
        s.onload = next;
        s.onerror = () => reject(new Error('failed to load ' + spec.src));
        document.head.appendChild(s);
      };
      next();
    } catch (e) { reject(e); }
  });
  return _bibleMapLibsPromise;
}

function _journeyGLFallback() {
  _journeyGLActive = false;
  document.getElementById('journeyMapShell')?.classList.remove('gl-ready', 'gl-mounting');
}

// Tiny on-screen status line (version + why the real map did/didn't load) so the
// feature can be diagnosed on a device without a developer console.
function _journeySetDiag(status) {
  const el = document.getElementById('journeyDiag');
  if (el) el.textContent = 'v' + APP_VERSION + ' · ' + status;
}

function _journeyErrText(err) {
  if (!err) return 'unknown';
  if (typeof err === 'string') return err;
  const status = err.status || err.statusCode || (err.error && err.error.status);
  return (err.message || (err.error && err.error.message) || 'error') + (status ? ' [' + status + ']' : '');
}

// Step highlighting shared by both the schematic and the real-map traveler.
function _journeyHighlightStep(seg, done) {
  const stepEls = [...document.querySelectorAll('#journeySteps .journey-step')];
  if (!stepEls.length) return;
  const active = done ? stepEls.length - 1 : Math.min(Math.max(0, seg), stepEls.length - 1);
  stepEls.forEach((el, i) => {
    el.classList.toggle('passed', i < active);
    el.classList.toggle('current', i === active);
  });
}

function _journeyEsc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function _journeyById(id) {
  return BIBLE_JOURNEYS.find(j => j.id === id) || BIBLE_JOURNEYS[0];
}

// ── Journey/Atlas screen transitions ────────────────────────────────────────
function _journeyReduceMotion() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
// Play a one-shot CSS animation class, restarting it cleanly each time.
function _journeyPlayAnim(el, cls) {
  if (!el || _journeyReduceMotion()) return;
  el.classList.remove(cls);
  void el.offsetWidth;                 // force reflow so the animation re-fires
  el.classList.add(cls);
  el.addEventListener('animationend', function h() {
    el.classList.remove(cls);
    el.removeEventListener('animationend', h);
  }, { once: true });
}
// Slide an element out, then run done() (with a timeout safety net).
function _journeySlideOutThen(el, cls, done) {
  if (!el || _journeyReduceMotion()) { done(); return; }
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    el.classList.remove(cls);
    el.removeEventListener('animationend', finish);
    done();
  };
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  el.addEventListener('animationend', finish, { once: true });
  setTimeout(finish, 420);
}

let _appHomeSlideBypass = false;
let _appSuppressNextSlideIn = false;
let _appMotionTimer = null;

function _appReduceMotion() {
  return !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

function _appPlayAnim(el, className, duration = 520, opts = {}) {
  if (!el || !className || _appReduceMotion()) return;
  el.classList.remove(className);
  void el.offsetWidth;
  if (opts.bodyClass) document.body?.classList.add(opts.bodyClass);
  el.classList.add(className);
  let done = false;
  const seq = el._appAnimSeq = (el._appAnimSeq || 0) + 1;
  const finish = () => {
    if (done) return;
    done = true;
    el.removeEventListener('animationend', onEnd);
    if (seq !== el._appAnimSeq) return; // opened again since: that run cleans up
    el.classList.remove(className);
    if (opts.bodyClass) document.body?.classList.remove(opts.bodyClass);
  };
  // Its own animation only: the animations of things inside it bubble up too.
  const onEnd = (e) => { if (e.target === el) finish(); };
  el.addEventListener('animationend', onEnd);
  setTimeout(finish, duration);
}

function _appOpenModalWithAnim(modal, className = 'app-modal-slide-in-right', duration = 420) {
  if (!modal) return;
  if (_appReduceMotion()) {
    modal.classList.add('open');
    return;
  }
  modal.classList.remove(className);
  modal.classList.add(className);
  void modal.offsetWidth;
  modal.classList.add('open');
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    if (!modal.classList.contains('open')) modal.classList.remove(className);
  };
  modal.addEventListener('animationend', finish, { once: true });
  setTimeout(finish, duration);
}

function _appAnimateActiveWithPrevious(previous, enterClass, duration = 420) {
  const target = document.querySelector('.screen.active');
  if (!target || !enterClass || _appReduceMotion()) return;

  clearTimeout(_appMotionTimer);
  document.body?.classList.add('app-screen-motion');
  // The slide is this screen's entrance. showScreen() also starts the fade-in
  // (.screen-enter); the slide hides it while it runs, but it would replay from
  // invisible the moment the slide ends: a blink just as the page lands.
  target.classList.remove('screen-enter', 'app-screen-animating', 'app-slide-in-right', 'app-slide-in-left');
  previous?.classList.remove('app-screen-underlay', 'app-screen-animating', 'app-slide-in-right', 'app-slide-in-left');

  // The previous screen stays in view underneath while the new one slides over
  // it (a clean push). Without it the previous screen vanished at once and the
  // themed backdrop flashed empty before the new screen arrived. The sliding
  // screen is opaque while it moves, so nothing shows through it.
  if (previous && previous !== target) previous.classList.add('app-screen-underlay');
  void target.offsetWidth;
  target.classList.add('app-screen-animating', enterClass);

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    previous?.classList.remove('app-screen-underlay');
    target.classList.remove('app-screen-animating', enterClass);
    document.body?.classList.remove('app-screen-motion');
  };
  target.addEventListener('animationend', finish, { once: true });
  _appMotionTimer = setTimeout(finish, duration);
}

function _appSetExpandOrigin(el, rect) {
  if (!el || !rect) return;
  const vw = window.innerWidth || document.documentElement.clientWidth || rect.right;
  const vh = (el.id === 'readingPlanPage' && window._fullScreenHeight?.()) || window.innerHeight || document.documentElement.clientHeight || rect.bottom;
  el.style.setProperty('--exp-t', Math.max(0, Math.round(rect.top)) + 'px');
  el.style.setProperty('--exp-r', Math.max(0, Math.round(vw - rect.right)) + 'px');
  el.style.setProperty('--exp-b', Math.max(0, Math.round(vh - rect.bottom)) + 'px');
  el.style.setProperty('--exp-l', Math.max(0, Math.round(rect.left)) + 'px');
}

function _appLauncherRect(launcher) {
  if (!launcher) return null;
  const rect = launcher.getBoundingClientRect();
  return rect && rect.width > 0 && rect.height > 0 ? rect : null;
}

// Track the launcher rect of the screen most recently opened by an expand, so
// closing it can collapse back into that same button (the reverse of opening).
let _appActiveExpandId = null;
let _appActiveExpandRect = null;
function _appExpandTargetFromElement(target, launcher, savedRect = null) {
  if (!target || _appReduceMotion()) return;
  const rect = savedRect || _appLauncherRect(launcher);
  if (!rect) return;
  if (target.id) { _appActiveExpandId = target.id; _appActiveExpandRect = rect; }
  _appSetExpandOrigin(target, rect);
  // Growing is this screen's entrance: drop the fade-in showScreen() started, or
  // it would replay from invisible when the growing ends.
  target.classList.remove('screen-enter');
  _appUnderlayLauncherScreen(launcher, target);
  _appPlayAnim(target, 'app-screen-expanding', 1100, { bodyClass: 'app-launch-motion' });
}

// While a tool grows out of a tile, keep the screen that tile sits on (Home or
// All Tools) showing behind it, instead of a blank backdrop.
// It is put away in the same moment the growing ends. (It used to be on its own
// timer, a little longer than the animation: for those few frames it sat on top
// of the tool that had just opened, which showed as a flash of Home.)
function _appUnderlayLauncherScreen(launcher, target) {
  const under = launcher?.closest?.('.screen');
  if (!under || !target || under === target) return;
  under._appUnderlayOff?.();
  under.classList.add('app-screen-underlay');
  let timer = 0;
  const off = () => {
    clearTimeout(timer);
    target.removeEventListener('animationend', onEnd);
    if (under._appUnderlayOff !== off) return;
    under._appUnderlayOff = null;
    under.classList.remove('app-screen-underlay');
  };
  const onEnd = (e) => { if (e.target === target) off(); };
  under._appUnderlayOff = off;
  target.addEventListener('animationend', onEnd);
  timer = setTimeout(off, 1100); // backstop: a busy phone can start the animation late
}

// Switch to Home at once, with no slide of the screen being left. Used when a
// full-screen tool folds into its Home tile, so only that fold is seen.
function _appShowHomeInstant() {
  _appHomeSlideBypass = true;
  try { showNavPage('home'); } finally { _appHomeSlideBypass = false; }
}

// Collapse a screen back into the button it expanded from (reverse of the open),
// revealing home + nav underneath.
function _appCollapseToLauncher(leaving, rect, duration = 460) {
  if (!leaving || _appReduceMotion() || !rect) {
    _appAnimateLeaving(leaving, 'app-slide-out-right');
    return;
  }
  clearTimeout(_appMotionTimer);
  document.body?.classList.add('app-screen-motion');
  _clearScreenTransitionClasses(leaving);
  _appSetExpandOrigin(leaving, rect);
  leaving.classList.add('active', 'app-screen-collapsing');
  void leaving.offsetWidth;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    leaving.classList.remove('app-screen-collapsing');
    if (leaving.id !== _activeScreenId) leaving.classList.remove('active');
    document.body?.classList.remove('app-screen-motion');
  };
  leaving.addEventListener('animationend', finish, { once: true });
  _appMotionTimer = setTimeout(finish, duration);
}

// ── One open/close motion for every tool ──
// Each tool grows out of the tile it was opened from and, when it closes, folds
// back into a tile you can see: the same tile if you return to where it was
// opened, or the tool's own tile on Home when its Home button takes you there.
const _APP_HOME_TILE = {
  memorizationPage: 'memorizationHomeBtn',
  readingPlanPage: 'readingPlanHomeBtn',
  threadsPage: 'threadsHomeBtn',
  learnMenu: 'vocabHomeBtn',
  translateMenu: 'translateHomeBtn',
  testMenu: 'testHomeBtn',
  bibleQuizPage: 'bibleQuizHomeBtn',
  sermonNotesPage: 'sermonNotesHomeBtn',
  bibleGenealogyOverlay: 'genealogyHomeBtn',
  atlasPage: 'homeJourneyWidget'
};
// The on-screen rect of a tile, or null if it is not showing right now.
function _appVisibleTileRect(el) {
  if (!el || !el.isConnected) return null;
  const screen = el.closest('.screen');
  if (screen && !screen.classList.contains('active')) return null;
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight;
  if (!r.width || !r.height || r.bottom <= 0 || r.top >= vh) return null;
  return r;
}
// Where a closing tool should fold into: its launcher if that is showing again,
// otherwise its tile on Home (when Home is the screen underneath).
function _appToolCloseRect(toolId, launcher) {
  const own = _appVisibleTileRect(launcher);
  if (own) return own;
  if (document.getElementById('homeScreen')?.classList.contains('active')) {
    return _appVisibleTileRect(document.getElementById(_APP_HOME_TILE[toolId]));
  }
  return null;
}
// Full-screen overlays (Bible Quiz, Sermon Notes, Family Tree) use the same
// grow/fold as the screen tools. Returns false when it can't run (no tile, or
// reduced motion) so the caller keeps its plain fade.
function _appOverlayExpand(el, launcher) {
  const rect = _appLauncherRect(launcher);
  if (!el || !rect || _appReduceMotion()) return false;
  _appSetExpandOrigin(el, rect);
  _appPlayAnim(el, 'app-ov-expanding', 1100, { bodyClass: 'app-launch-motion' });
  return true;
}
function _appOverlayCollapse(el, rect, done) {
  if (!el || !rect || _appReduceMotion()) return false;
  _appSetExpandOrigin(el, rect);
  el.classList.remove('app-ov-expanding', 'app-ov-collapsing');
  void el.offsetWidth;
  el.classList.add('app-ov-collapsing');
  let fin = false;
  const finish = () => {
    if (fin) return;
    fin = true;
    el.classList.remove('app-ov-collapsing');
    if (done) done();
  };
  el.addEventListener('animationend', finish, { once: true });
  setTimeout(finish, 480);
  return true;
}

function _appSlideHomeFromCurrent() {
  if (_appHomeSlideBypass) return false;
  const active = document.querySelector('.screen.active');
  const slideHomeScreens = new Set([
    'allToolsPage',
    'profilePage',
    'habitsPage',
    'merciesPage',
    'communityPage',
    'newLearnMenu',
    'advancedLearnMenu',
    'basicVerbsLearnMenu',
    'advVerbsLearnMenu',
    'memorizationPage',
    'readingPlanPage',
    'threadsPage',
    'learnMenu',
    'translateMenu',
    'translateScreen',
    'testMenu',
    'testScreen'
  ]);
  if (!active || !slideHomeScreens.has(active.id)) return false;
  // If this screen was opened by expanding from a button, capture that rect now
  // (the inner showNavPage will clear the tracker) so we can collapse back into it.
  const expandRect = (_appActiveExpandId === active.id) ? _appActiveExpandRect : null;
  // Enter motion BEFORE showing home so the bottom nav appears instantly underneath
  // (its transition is suppressed during motion) rather than sliding in mid-anim.
  if (!_appReduceMotion()) document.body?.classList.add('app-screen-motion');
  _appHomeSlideBypass = true;
  try { showNavPage('home'); } finally { _appHomeSlideBypass = false; }
  // Fold into the tool's own tile on Home when it's on screen (it may have been
  // opened from All Tools, whose card isn't there any more).
  const homeTileRect = _appVisibleTileRect(document.getElementById(_APP_HOME_TILE[active.id]));
  if (homeTileRect || expandRect) {
    _appCollapseToLauncher(active, homeTileRect || expandRect);
  } else {
    // Back gesture: slide the leaving screen off the way it came in (right).
    const leaveClass = 'app-slide-out-right';
    _appAnimateLeaving(active, leaveClass);
  }
  return true;
}

// Slide a leaving screen off the top, revealing the destination (already the
// active screen, with its bottom nav) cleanly underneath — Apple-style pop.
function _appAnimateLeaving(leaving, leaveClass, duration = 400) {
  if (!leaving || _appReduceMotion()) return;
  clearTimeout(_appMotionTimer);
  document.body?.classList.add('app-screen-motion');
  _clearScreenTransitionClasses(leaving);
  // Re-show the leaving screen on top (above the nav) and slide it off.
  leaving.classList.add('active', 'app-screen-animating', leaveClass);
  void leaving.offsetWidth;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    leaving.classList.remove('app-screen-animating', leaveClass);
    // Only drop .active if this screen isn't the one we navigated to (guards
    // against a stale finish stealing .active after a fast follow-up nav).
    if (leaving.id !== _activeScreenId) leaving.classList.remove('active');
    document.body?.classList.remove('app-screen-motion');
  };
  leaving.addEventListener('animationend', finish, { once: true });
  _appMotionTimer = setTimeout(finish, duration);
}

function openHabitBuilderFromWidget(launcher) {
  const launchRect = _appLauncherRect(launcher);
  _appSuppressNextSlideIn = true;
  try { showNavPage('habits'); } finally { _appSuppressNextSlideIn = false; }
  _appExpandTargetFromElement(document.getElementById('habitsPage'), launcher, launchRect);
}

function openHomeToolFromElement(launcher, tool) {
  const launchRect = _appLauncherRect(launcher);
  const targetByTool = {
    study: 'studyLibraryModal',
    memorization: 'memorizationPage',
    reading: 'readingPlanPage',
    threads: 'threadsPage',
    vocab: 'learnMenu',
    translate: 'translateMenu',
    test: 'testMenu'
  };
  if (tool === 'study') {
    openStudyLibrary();
    _appExpandTargetFromElement(document.getElementById('studyLibraryModal'), launcher, launchRect);
    return;
  }
  if (tool === 'memorization') openMemorizationPage();
  else if (tool === 'reading') openReadingPlanPage();
  else if (tool === 'threads') openThreadsPage();
  else if (tool === 'vocab') tryOpenLockedFeature('vocab');
  else if (tool === 'translate') tryOpenLockedFeature('translate');
  else if (tool === 'test') tryOpenLockedFeature('test');
  const target = document.getElementById(targetByTool[tool]);
  if (target?.classList.contains('active')) _appExpandTargetFromElement(target, launcher, launchRect);
}
// Home widget → Atlas, expanding the page out of the widget's footprint.
// Remember the widget's screen rect so the page can collapse back into it on close.
let _lastWidgetRect = null;
function _setExpandVars(page, r) {
  const vw = window.innerWidth, vh = window.innerHeight;
  page.style.setProperty('--exp-t', Math.max(0, Math.round(r.top)) + 'px');
  page.style.setProperty('--exp-r', Math.max(0, Math.round(vw - r.right)) + 'px');
  page.style.setProperty('--exp-b', Math.max(0, Math.round(vh - r.bottom)) + 'px');
  page.style.setProperty('--exp-l', Math.max(0, Math.round(r.left)) + 'px');
}
// All Tools card → Atlas, with the same grow-out-of-the-tile open.
function openAtlasFromTile(launcher) {
  const page = document.getElementById('atlasPage');
  const r = !_journeyReduceMotion() ? _appLauncherRect(launcher) : null;
  openBibleAtlasPage();
  if (r && page) {
    _lastWidgetRect = r;
    _setExpandVars(page, r);
    _appUnderlayLauncherScreen(launcher, page);
    _journeyPlayAnim(page, 'screen-expanding');
  }
}
function openJourneysFromWidget() {
  const w = document.getElementById('homeJourneyWidget');
  const page = document.getElementById('atlasPage');
  // Capture the widget's footprint BEFORE navigating (it gets hidden on open).
  if (w && !_journeyReduceMotion()) _lastWidgetRect = w.getBoundingClientRect();
  openBibleAtlasPage();
  if (_lastWidgetRect && page && !_journeyReduceMotion()) {
    _setExpandVars(page, _lastWidgetRect);
    _appUnderlayLauncherScreen(w, page);
    _journeyPlayAnim(page, 'screen-expanding');
  }
}
// Collapse a full-screen journey/atlas page back into the widget, revealing the
// home screen underneath the whole time (no blank backdrop, no end-of-anim jump).
function _collapseToHome(pageId) {
  const page = document.getElementById(pageId);
  if (!page || _journeyReduceMotion() || !_lastWidgetRect) { showNavPage('home'); return; }
  let foldRect = _lastWidgetRect;
  // Reveal home AND its bottom nav underneath, settled, before folding the page
  // away. The page keeps .active (its own rule keeps it full-bleed) and rides on
  // top via z-index, so home + nav show through the shrinking clip with no blank
  // gap and no nav popping in at the end. Drop journeys-active so the nav (hidden
  // while journeys is up) can appear underneath; suppress its slide so it's instant.
  document.body?.classList.add('app-screen-motion');
  document.body?.classList.remove('journeys-active');
  document.documentElement?.classList.remove('journeys-active');
  const home = document.getElementById('homeScreen');
  if (home) home.classList.add('active');
  showBottomNav();
  setNavActive('home');
  // Opened from an All Tools card: fold into the Home widget instead of where
  // that card was.
  foldRect = _appVisibleTileRect(document.getElementById(_APP_HOME_TILE[pageId])) || foldRect;
  _setExpandVars(page, foldRect);
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    page.removeEventListener('animationend', finish);
    page.classList.remove('screen-collapsing');
    document.body?.classList.remove('app-screen-motion');
    showNavPage('home');
  };
  page.classList.remove('screen-collapsing');
  void page.offsetWidth;
  page.classList.add('screen-collapsing');
  page.addEventListener('animationend', finish, { once: true });
  setTimeout(finish, 460);
}

function openBibleJourneysPage(id = _journeySelectedId) {
  if (id) _journeySelectedId = id;
  _journeyMode = 'ancient';
  closeBibleJourneyInfo();
  setNavActive('journeys');
  hideBottomNav();
  showScreen('journeysPage');
  hideBottomNav();
  renderBibleJourneysPage();
  _journeyPlayAnim(document.getElementById('journeysPage'), 'screen-slide-in-right');
  setTimeout(_applyPendingAppUpdateReload, 50);
}

function setBibleJourneyMode(mode) {
  _journeyMode = mode === 'modern' ? 'modern' : 'ancient';
  if (_jstGL && window.JourneyStory) window.JourneyStory.setNames(_journeyMode);
  _jstRenderCard();
  if (!document.getElementById('jstSheet')?.hidden) openJourneyLookSheet();
}

// ── Bible Atlas (single-place pin lookup) ───────────────────────────────────
let _atlasSelected = null;
let _atlasGLToken = 0;
let _atlasDetailMode = 'ancient';
let _atlasTab = 'journeys';        // 'journeys' | 'places'
let _atlasView = 'list';           // 'list' | 'place'
let _atlasScrollMemory = 0;
let _journeyFromAtlas = false;      // did we enter the journey detail from the Atlas?

function _atlasPlaces() { return Array.isArray(window.BIBLE_ATLAS) ? window.BIBLE_ATLAS : []; }
function _atlasInTiles(p) { return p && p.lon >= 9 && p.lon <= 48 && p.lat >= 24 && p.lat <= 43; }
function _atlasKindLabel(k) { return String(k || 'place').replace(/(^|\s)\w/g, c => c.toUpperCase()); }

function openBibleAtlasPage(opts = {}) {
  setNavActive('journeys');
  hideBottomNav();
  showScreen('atlasPage');
  hideBottomNav();
  if (opts && opts.restore) {
    // Returning from a detail: keep the tab, search, and scroll exactly as left.
    _atlasShowList();
    return;
  }
  _atlasView = 'list';
  _atlasShowList();
  const input = document.getElementById('atlasSearchInput');
  if (input) input.value = '';
  renderAtlasTab('');
  document.getElementById('atlasScroll')?.scrollTo({ top: 0 });
}

function _atlasShowList() {
  _atlasView = 'list';
  document.getElementById('atlasBrowser')?.classList.remove('hidden');
  document.getElementById('atlasDetailPage')?.classList.add('hidden');
  const t = document.getElementById('atlasHeaderTitle');
  if (t) t.textContent = 'Journeys & places';
  _atlasSetHeaderButtons('list');
}

// On the list the top-left is a Home button (nothing to go back to);
// once a place detail is open it becomes a Back arrow with an Info button.
function _atlasSetHeaderButtons(view) {
  const left = document.getElementById('atlasBackBtn');
  const icon = document.getElementById('atlasBackIcon');
  const info = document.getElementById('atlasInfoBtn');
  const isPlace = view === 'place';
  if (icon) icon.innerHTML = isPlace ? 'arrow_back' : window.HOME_ICON_SVG;
  if (left) left.setAttribute('aria-label', isPlace ? 'Back' : 'Home');
  if (info) info.classList.toggle('hidden', !isPlace);
}

function showAtlasPlaceInfo() {
  const modal = document.getElementById('atlasPlaceInfoModal');
  if (!modal) return;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}
function closeAtlasPlaceInfo(e) {
  if (e && e.target !== document.getElementById('atlasPlaceInfoModal')) return;
  const modal = document.getElementById('atlasPlaceInfoModal');
  if (!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
}

// Top-left back: from a place detail go back to the list (same tab + scroll);
// from the list itself, leave the Atlas for home.
function atlasBack() {
  // Opened from inside Rhema: Back returns straight to the reader.
  if (_rhemaMapsReturn) { _rhemaReturnFromMaps(); return; }
  if (_atlasView === 'place') {
    const detail = document.getElementById('atlasDetailPage');
    // Reveal the list underneath first so the detail slides off over it cleanly.
    document.getElementById('atlasBrowser')?.classList.remove('hidden');
    const finish = () => {
      _atlasGLToken++;
      try { window.BibleMap?.destroy?.(); } catch (e) {}
      _atlasSelected = null;
      detail?.classList.remove('detail-out');
      _atlasShowList();
      const s = document.getElementById('atlasScroll');
      if (s) s.scrollTop = _atlasScrollMemory;
    };
    _journeySlideOutThen(detail, 'detail-out', finish);
  } else {
    _collapseToHome('atlasPage');
  }
}

function setAtlasTab(tab) {
  _atlasTab = tab === 'places' ? 'places' : 'journeys';
  document.getElementById('atlasTabJourneys')?.classList.toggle('active', _atlasTab === 'journeys');
  document.getElementById('atlasTabPlaces')?.classList.toggle('active', _atlasTab === 'places');
  const input = document.getElementById('atlasSearchInput');
  if (input) {
    input.value = '';
    input.placeholder = _atlasTab === 'journeys'
      ? 'Search journeys — name, place, or idea…'
      : 'Search places — name, modern, or region…';
  }
  renderAtlasTab('');
  document.getElementById('atlasScroll')?.scrollTo({ top: 0 });
  // Slide the list in from the side of the tab that was tapped (Journeys is left,
  // Places is right) so switching tabs reads as a quick swap.
  _journeyPlayAnim(document.getElementById('atlasList'), _atlasTab === 'places' ? 'swap-right' : 'swap-left');
}

// Smart search: lowercase, split into words, require EVERY word to appear in the
// item's combined text (so partial names, places, keywords, and ideas all hit).
function _atlasQueryTokens(q) { return String(q || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); }
function _atlasBlobHas(blob, tokens) { return tokens.every(t => blob.includes(t)); }

function renderAtlasTab(query) {
  if (_atlasTab === 'places') renderAtlasPlaceList(query);
  else renderAtlasJourneyList(query);
}

function renderAtlasPlaceList(query) {
  const list = document.getElementById('atlasList');
  if (!list) return;
  const tokens = _atlasQueryTokens(query);
  const places = _atlasPlaces().filter(p => {
    if (!tokens.length) return true;
    const blob = `${p.name} ${p.modern} ${p.kind} ${p.note || ''} ${(p.alts || []).join(' ')} ${(p.refs || []).join(' ')}`.toLowerCase();
    return _atlasBlobHas(blob, tokens);
  }).sort((a, b) => a.name.localeCompare(b.name));
  const count = document.getElementById('atlasCount');
  if (count) count.textContent = `${places.length} place${places.length === 1 ? '' : 's'}`;
  if (!places.length) {
    list.innerHTML = `<p class="atlas-empty">No places match "${_journeyEsc(query)}". Try a city, region, river, or modern name.</p>`;
    return;
  }
  list.innerHTML = places.map(p => {
    const conf = _atlasConfidence(p);
    return `<button class="atlas-row" onclick="selectAtlasPlace('${p.name.replace(/'/g, "\\'")}')">
      <span class="atlas-row-icon"><span class="material-symbols-outlined">${_atlasKindIcon(p.kind)}</span></span>
      <span class="atlas-row-copy"><strong>${_journeyEsc(p.name)}</strong><small><span class="atlas-row-dot ${conf.cls}" title="${conf.label}"></span>${_journeyEsc(_atlasKindLabel(p.kind))} &middot; ${_journeyEsc(p.modern)}</small></span>
      <span class="material-symbols-outlined atlas-row-arrow">chevron_right</span>
    </button>`;
  }).join('');
}

// Build (once) a searchable blob per journey: title, subtitle, modern geography,
// every stop name (ancient + modern), step labels/copy/refs, and the route note.
function _journeySearchBlob(j) {
  if (j.__blob) return j.__blob;
  const parts = [j.title, j.subtitle, j.modern, j.certainty, j.note];
  (j.points || []).forEach(p => { parts.push(p.ancient, p.modern); });
  (j.steps || []).forEach(s => { parts.push(s.label, s.copy, s.ref); });
  (j.refs || []).forEach(r => parts.push(r.book));
  return (j.__blob = parts.filter(Boolean).join(' ').toLowerCase());
}

function renderAtlasJourneyList(query) {
  const list = document.getElementById('atlasList');
  if (!list) return;
  const tokens = _atlasQueryTokens(query);
  const journeys = BIBLE_JOURNEYS.filter(j => {
    if (!tokens.length) return true;
    return _atlasBlobHas(_journeySearchBlob(j), tokens);
  }).slice().sort((a, b) => a.title.localeCompare(b.title));
  const count = document.getElementById('atlasCount');
  if (count) count.textContent = `${journeys.length} journey${journeys.length === 1 ? '' : 's'}`;
  if (!journeys.length) {
    list.innerHTML = `<p class="atlas-empty">No journeys match "${_journeyEsc(query)}". Try a name, a place on the route, or an idea.</p>`;
    return;
  }
  list.innerHTML = journeys.map(j => {
    const miles = _journeyTotalMiles(j);
    const stops = (j.steps || []).length;
    return `<button class="atlas-row" onclick="selectAtlasJourney('${_journeyEsc(j.id)}')">
      <span class="atlas-row-icon atlas-row-icon-journey"><span class="material-symbols-outlined">hiking</span></span>
      <span class="atlas-row-copy"><strong>${_journeyEsc(j.title)}</strong><small>${_journeyEsc(j.subtitle)} &middot; ${miles.toLocaleString()} mi &middot; ${stops} stops</small></span>
      <span class="material-symbols-outlined atlas-row-arrow">chevron_right</span>
    </button>`;
  }).join('');
}

function selectAtlasJourney(id) {
  _journeyFromAtlas = true;
  _atlasGLToken++;
  try { window.BibleMap?.destroy?.(); } catch (e) {}
  openBibleJourneysPage(id);
}

// Smart back for the journey detail page: return to the Atlas (Journeys tab,
// same scroll) when we came from there, otherwise go home.
function _jstReleaseSoon() {
  setTimeout(() => {
    if (!document.getElementById('journeysPage')?.classList.contains('active')) { try { window.JourneyStory?.destroy(); } catch {} _jstGL = false; }
  }, 700);
}
function bibleJourneyBack() {
  _jstReleaseSoon();
  closeJourneySheet();
  if (typeof _journeyStopPlay === 'function') _journeyStopPlay();
  if (typeof closeBibleJourneyInfo === 'function') closeBibleJourneyInfo();
  // Opened from inside Rhema: Back returns straight to the reader.
  if (_rhemaMapsReturn) { _rhemaReturnFromMaps(); return; }
  const jp = document.getElementById('journeysPage');
  if (_journeyFromAtlas) {
    _journeyFromAtlas = false;
    if (!jp || _journeyReduceMotion()) { openBibleAtlasPage({ restore: true }); return; }
    // Reveal the Atlas underneath, then slide the journey page off to the right
    // (it rides above via z-index) so there's no blank flash on the way back.
    openBibleAtlasPage({ restore: true });
    jp.classList.add('active');
    _journeySlideOutThen(jp, 'screen-slide-out-right', () => { jp.classList.remove('active'); });
  } else {
    _collapseToHome('journeysPage');
  }
}

function _atlasKindIcon(kind) {
  switch (kind) {
    case 'mountain': return 'landscape';
    case 'river': return 'water';
    case 'lake': case 'sea': return 'waves';
    case 'region': case 'nation': return 'public';
    case 'island': return 'tsunami';
    case 'valley': return 'terrain';
    case 'port': return 'anchor';
    case 'fortress': return 'fort';
    case 'site': return 'place';
    default: return 'location_city';
  }
}

function selectAtlasPlace(name) {
  const place = _atlasPlaces().find(p => p.name === name);
  if (!place) return;
  _atlasSelected = place;
  _atlasScrollMemory = document.getElementById('atlasScroll')?.scrollTop || 0;
  _atlasView = 'place';
  const browser = document.getElementById('atlasBrowser');
  const detail = document.getElementById('atlasDetailPage');
  detail?.classList.remove('hidden');
  const t = document.getElementById('atlasHeaderTitle');
  if (t) t.textContent = place.name;
  _atlasSetHeaderButtons('place');
  _atlasRenderDetail(place);
  detail?.scrollTo({ top: 0 });
  const hideBrowser = () => browser?.classList.add('hidden');
  // Slide the detail in as an overlay; keep the list underneath until it lands.
  if (!detail || _journeyReduceMotion()) { hideBrowser(); return; }
  detail.classList.remove('detail-in');
  void detail.offsetWidth;
  detail.classList.add('detail-in');
  let done = false;
  const fin = () => {
    if (done) return;
    done = true;
    detail.classList.remove('detail-in');
    detail.removeEventListener('animationend', fin);
    hideBrowser();
  };
  detail.addEventListener('animationend', fin, { once: true });
  setTimeout(fin, 420);
}

function _atlasRenderDetail(place) {
  const detail = document.getElementById('atlasDetailPage');
  if (!detail) return;
  _atlasDetailMode = 'ancient';
  const refs = (place.refs || []).map(r => `<span>${_journeyEsc(r)}</span>`).join('');
  const conf = _atlasConfidence(place);
  const inTiles = _atlasInTiles(place);
  detail.innerHTML = `<div class="atlas-card">
    <div class="atlas-card-head">
      <div><span class="journey-kicker">${_journeyEsc(_atlasKindLabel(place.kind))}</span><h2>${_journeyEsc(place.name)}</h2></div>
    </div>
    <div class="atlas-peek-sub"><span class="atlas-conf-tag ${conf.cls}"><span class="material-symbols-outlined">${conf.icon}</span>${conf.label}</span></div>
    ${inTiles ? `<div class="journey-peek-toggle atlas-detail-toggle" role="tablist" aria-label="Map view">
      <button class="active" onclick="setAtlasDetailMode('ancient')">Bible Map</button>
      <button onclick="setAtlasDetailMode('modern')">Modern</button>
    </div>` : ''}
    <div class="atlas-map" id="atlasMapShell"></div>
    ${inTiles && _atlasRegionOutline(place) ? `<p class="atlas-extent-note"><span class="material-symbols-outlined">crop_free</span>Shaded area shows the <strong>approximate extent</strong> of ${_journeyEsc(_atlasRegionOutline(place).name)} — ancient borders are debated and shifted over time. Faint dotted areas are neighboring lands; small dots are nearby places.</p>` : ''}
    <div class="atlas-modern"><span class="material-symbols-outlined">place</span><div><strong>${conf.tier === 'debated' ? 'Most-accepted location' : 'Where it is today'}</strong><span>${_journeyEsc(place.modern)}</span></div></div>
    ${_atlasAltsHtml(place)}
    ${place.note ? `<p class="atlas-note">${_journeyEsc(place.note)}</p>` : ''}
    ${refs ? `<div class="atlas-refs"><strong>Where it appears in Scripture</strong><div class="atlas-ref-chips">${refs}</div></div>` : ''}
  </div>`;
  _rhemaSyncMapsContinue();
  _atlasMountGL(place);
}

function setAtlasDetailMode(mode) {
  _atlasDetailMode = mode === 'ancient' ? 'ancient' : 'modern';
  document.querySelectorAll('.atlas-detail-toggle button').forEach(b => {
    b.classList.toggle('active', b.textContent.trim().toLowerCase().startsWith(_atlasDetailMode === 'ancient' ? 'bible' : 'modern'));
  });
  const shell = document.getElementById('atlasMapShell');
  if (shell && shell.classList.contains('gl-ready') && window.BibleMap) {
    try { window.BibleMap.setMode(_atlasDetailMode); return; } catch (e) {}
  }
  if (_atlasSelected) _atlasMountGL(_atlasSelected);
}

function _atlasMountGL(place) {
  const shell = document.getElementById('atlasMapShell');
  if (!shell) return;
  const token = ++_atlasGLToken;
  const inTiles = _atlasInTiles(place);
  if (!inTiles || !_bibleMapConfigured() || navigator.onLine === false) {
    shell.classList.add('atlas-map-flat');
    shell.innerHTML = `<div class="atlas-map-note"><span class="material-symbols-outlined">${inTiles ? 'wifi_off' : 'travel_explore'}</span><p>${inTiles ? 'The live map needs an internet connection.' : 'This place lies beyond the detailed map area — see the modern location above.'}</p></div>`;
    return;
  }
  shell.classList.remove('atlas-map-flat');
  shell.innerHTML = '';
  const host = document.createElement('div');
  host.className = 'atlas-gl-map';
  shell.appendChild(host);
  shell.classList.add('gl-mounting');
  const pseudo = { id: 'atlas', title: place.name, points: [{ ancient: place.name, modern: place.modern, lat: place.lat, lon: place.lon, kind: place.kind }] };
  const _atlasRO = _atlasRegionOutline(place);
  _ensureBibleMapLibs().then(() => {
    if (token !== _atlasGLToken) return null;
    if (!window.BibleMap || !window.BibleMap.supported()) throw new Error('map unavailable');
    return window.BibleMap.render(host, pseudo, {
      mode: _atlasDetailMode,
      pmtilesUrl: _journeyResolvePmtiles(),
      terrain: BIBLE_TERRAIN_OPTIONS,
      followTraveler: false,
      labelFor: _journeyLabelFor,
      landmarks: _journeyModernLandmarks(pseudo, 10),
      pinZoom: 7,
      regionOutline: _atlasRO,
      focusIsRegion: !!(_atlasRO && _atlasRO.focusIsRegion),
      regionContext: _atlasRegionContext(place),
      contextPlaces: _atlasContextPlaces(place, 10),
      onError: () => { shell.classList.remove('gl-mounting'); }
    });
  }).then(() => {
    if (token !== _atlasGLToken) return;
    shell.classList.remove('gl-mounting');
    shell.classList.add('gl-ready');
  }).catch(() => {
    if (token !== _atlasGLToken) return;
    shell.classList.remove('gl-mounting');
    shell.classList.add('atlas-map-flat');
    shell.innerHTML = `<div class="atlas-map-note"><span class="material-symbols-outlined">map</span><p>Map could not load right now. ${_journeyEsc(place.modern)}</p></div>`;
  });
}

// ── Atlas: per-verse place pins ─────────────────────────────────────────────
// Verses get a pin when the gazetteer lists them under a place. Matching is
// exact (curated refs), not fuzzy text, so no false hits on ambiguous names.
let _atlasRefIndex = null;
let _atlasPeekPlaces = [];
let _atlasPeekIndex = 0;
let _atlasPeekMode = 'ancient';

// Confidence tier for how sure the identification is. Set per-place in the
// gazetteer (certain | likely | debated); falls back to a text heuristic for
// any older cached entry without the field.
// Per-kind colors for map outlines/pins — kept in sync with the .bmkind-*
// values in style.css so a GL region fill matches its label and dot.
const _ATLAS_KIND_COLORS = {
  city: '#b91c1c', town: '#ea580c', village: '#d97706', site: '#7c3aed',
  region: '#4b5563', nation: '#1e3a8a', mountain: '#78350f', valley: '#4d7c0f',
  river: '#0891b2', lake: '#0284c7', sea: '#0369a1', port: '#0d9488',
  island: '#059669', fortress: '#9333ea'
};
function _atlasKindColor(kind) {
  return _ATLAS_KIND_COLORS[String(kind || '').toLowerCase()] || '#4b5563';
}
function _ringArea(ring) {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    s += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  }
  return Math.abs(s) / 2;
}
// The smallest bundled territory that a place sits in — or, when the place IS a
// region/nation, its own polygon. This lets ANY place (a city like Athens, a
// site, a mountain) show the land it belongs to, not only region-type places.
function _atlasContainingRegion(place) {
  const regions = window.BIBLE_REGIONS || {};
  if (place && Array.isArray(regions[place.name]) && regions[place.name].length >= 3) {
    return { name: place.name, ring: regions[place.name], isSelf: true };
  }
  if (!place || typeof place.lon !== 'number' || typeof place.lat !== 'number') return null;
  let best = null, bestArea = Infinity;
  for (const name in regions) {
    const ring = regions[name];
    if (!Array.isArray(ring) || ring.length < 3) continue;
    if (!_pointInRing(place.lon, place.lat, ring)) continue;
    const a = _ringArea(ring);
    if (a < bestArea) { bestArea = a; best = { name, ring, isSelf: false }; }
  }
  return best;
}
// The focus-territory outline for a place: the land it sits in (or is), tinted to
// MATCH the place's own color so the spot and its territory read as one unit.
// Null if the place isn't inside any bundled territory.
function _atlasRegionOutline(place) {
  if (!place) return null;
  const cr = _atlasContainingRegion(place);
  if (!cr) return null;
  const c = _ringCentroid(cr.ring);
  return {
    geometry: { type: 'Polygon', coordinates: [cr.ring] },
    color: _atlasKindColor(place.kind),   // spot + territory share one color
    name: cr.name,
    cx: c.x, cy: c.y,
    focusIsRegion: cr.isSelf
  };
}

let _atlasByNameCache = null;
function _atlasByName(name) {
  if (!_atlasByNameCache) {
    _atlasByNameCache = {};
    _atlasPlaces().forEach(p => { _atlasByNameCache[p.name] = p; });
  }
  return _atlasByNameCache[name];
}
function _ringBBox(ring) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [lo, la] of ring) {
    if (lo < minX) minX = lo; if (lo > maxX) maxX = lo;
    if (la < minY) minY = la; if (la > maxY) maxY = la;
  }
  return { minX, minY, maxX, maxY };
}
function _ringCentroid(ring) {
  let x = 0, y = 0, n = 0;
  for (const [lo, la] of ring) { x += lo; y += la; n++; }
  return { x: x / n, y: y / n };
}
function _pointInRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
// For a journey (many stops shown at once) there is no single focus territory,
// so every land the route touches is drawn outline-only. We pick the regions
// that actually contain a stop — the lands the journey passed through — and draw
// them as faint dashed outlines, leaving the route + stops as the clear subject.
function _journeyRegionContext(journey) {
  const regions = window.BIBLE_REGIONS || {};
  const pts = ((journey && journey.points) || []).filter(p => typeof p.lon === 'number' && typeof p.lat === 'number');
  if (!pts.length) return [];
  const out = [];
  for (const name in regions) {
    const ring = regions[name];
    if (!Array.isArray(ring) || ring.length < 3) continue;
    if (!pts.some(p => _pointInRing(p.lon, p.lat, ring))) continue;
    const c = _ringCentroid(ring);
    const kind = (_atlasByName(name) || {}).kind || 'region';
    out.push({ geometry: { type: 'Polygon', coordinates: [ring] }, color: _atlasKindColor(kind), name, cx: c.x, cy: c.y });
  }
  return out.slice(0, 10);
}

// Neighboring territories around the focused place — drawn as faint outline-only
// context so the wider geography reads without cluttering the view. Keyed off the
// land the place sits in (or a small box around the point when it's in none), and
// excludes that home territory (which is already the highlighted focus).
function _atlasRegionContext(place) {
  const regions = window.BIBLE_REGIONS || {};
  const cr = _atlasContainingRegion(place);
  let baseBB, excludeName = cr ? cr.name : null;
  if (cr) {
    baseBB = _ringBBox(cr.ring);
  } else if (place && typeof place.lon === 'number' && typeof place.lat === 'number') {
    baseBB = { minX: place.lon - 1.4, maxX: place.lon + 1.4, minY: place.lat - 1.4, maxY: place.lat + 1.4 };
  } else {
    return [];
  }
  const cx0 = (baseBB.minX + baseBB.maxX) / 2, cy0 = (baseBB.minY + baseBB.maxY) / 2;
  const out = [];
  for (const name in regions) {
    if (name === excludeName || name === (place && place.name)) continue;
    const ring = regions[name];
    if (!Array.isArray(ring) || ring.length < 3) continue;
    const b = _ringBBox(ring);
    if (b.minX > baseBB.maxX || b.maxX < baseBB.minX || b.minY > baseBB.maxY || b.maxY < baseBB.minY) continue;
    const c = _ringCentroid(ring);
    const kind = (_atlasByName(name) || {}).kind || 'region';
    const dx = c.x - cx0, dy = c.y - cy0;
    out.push({ geometry: { type: 'Polygon', coordinates: [ring] }, color: _atlasKindColor(kind), name, cx: c.x, cy: c.y, _d: dx * dx + dy * dy });
  }
  out.sort((a, b) => a._d - b._d);
  return out.slice(0, 6).map(r => ({ geometry: r.geometry, color: r.color, name: r.name, cx: r.cx, cy: r.cy }));
}

// The nearest gazetteer places around a focused place, for surrounding context so
// the reader sees a spot in relation to what's near it. Capped by count and a
// sensible radius, colored by kind, and carrying both names so the label follows
// the Bible/Modern map mode.
function _atlasContextPlaces(place, n) {
  if (!place || typeof place.lon !== 'number' || typeof place.lat !== 'number') return [];
  n = n || 10;
  const maxD = 2.6 * 2.6;   // ~ up to a few hundred km, so far-off places don't drag the frame
  const cosLat = Math.cos(place.lat * Math.PI / 180) || 1;
  const scored = [];
  _atlasPlaces().forEach(p => {
    if (!p || p.name === place.name) return;
    if (typeof p.lat !== 'number' || typeof p.lon !== 'number') return;
    if (!_atlasInTiles(p)) return;
    // Skip region/nation entries — those are already shown as territory outlines,
    // so a dot for them would just duplicate the shaded land.
    const k = String(p.kind || '').toLowerCase();
    if (k === 'region' || k === 'nation') return;
    const dx = (p.lon - place.lon) * cosLat, dy = (p.lat - place.lat);
    const d = dx * dx + dy * dy;
    if (d > maxD) return;
    scored.push({ p, d });
  });
  scored.sort((a, b) => a.d - b.d);
  return scored.slice(0, n).map(({ p }) => ({ ancient: p.name, modern: p.modern, lat: p.lat, lon: p.lon, kind: p.kind }));
}

function _atlasConfidence(place) {
  let conf = place.conf;
  if (!conf) {
    const t = `${place.modern || ''} ${place.note || ''}`.toLowerCase();
    conf = /debated|approximate|uncertain|unidentified|unlocated/.test(t) ? 'debated' : 'likely';
  }
  if (conf === 'certain') return { tier: 'certain', label: 'Confirmed location', icon: 'verified', cls: 'atlas-conf-firm' };
  if (conf === 'debated') return { tier: 'debated', label: 'Debated location', icon: 'help', cls: 'atlas-conf-soft' };
  return { tier: 'likely', label: 'Likely location', icon: 'check_circle', cls: 'atlas-conf-mid' };
}

// Block listing the competing identifications for a debated place.
function _atlasAltsHtml(place) {
  if (!Array.isArray(place.alts) || !place.alts.length) return '';
  return `<div class="atlas-alts"><strong><span class="material-symbols-outlined">alt_route</span>Possible locations</strong><ul>${place.alts.map(a => `<li>${_journeyEsc(a)}</li>`).join('')}</ul></div>`;
}

function _atlasBuildRefIndex() {
  _atlasRefIndex = {};
  (window.BIBLE_ATLAS || []).forEach(place => {
    (place.refs || []).forEach(r => {
      const m = String(r).match(/^([1-3]?\s?[A-Za-z][A-Za-z ]*?)\s+(\d+):(\d+)/);
      if (!m) return;
      let code = _journeyBookCode(m[1].trim()) || _journeyBookCode(m[1].trim() + 's');
      if (!code) return;
      const key = `${code} ${Number(m[2])}:${Number(m[3])}`;
      (_atlasRefIndex[key] = _atlasRefIndex[key] || []).push(place.name);
    });
  });
}

// Matcher that finds gazetteer place names mentioned in a verse's English text.
// Built once from BIBLE_ATLAS. This is what lets a pin appear on EVERY verse that
// names a place (e.g. Paul's greetings — Ephesus, Corinth, Rome…), not just the
// handful of verses listed in each place's curated refs.
let _atlasNameMatcher = null;
// Person/tribe names that collide with place names and would create false pins.
const _ATLAS_NAME_BLOCK = new Set(['Lydia', 'Asher']);
// Gentilics / demonyms → the place they name. These forms are unambiguous proper
// nouns (you never say "Thessalonians" about anything but the people of
// Thessalonica), so mapping them adds the epistle greetings with no false-
// positive risk. Only those whose place exists in the gazetteer are used.
const RHEMA_PLACE_DEMONYMS = {
  Romans: 'Rome', Roman: 'Rome',
  Corinthians: 'Corinth', Corinthian: 'Corinth',
  Ephesians: 'Ephesus', Ephesian: 'Ephesus',
  Galatians: 'Galatia', Galatian: 'Galatia',
  Philippians: 'Philippi', Philippian: 'Philippi',
  Colossians: 'Colossae', Colossian: 'Colossae',
  Thessalonians: 'Thessalonica', Thessalonian: 'Thessalonica',
  Laodiceans: 'Laodicea', Laodicean: 'Laodicea',
  Cretans: 'Crete', Cretan: 'Crete',
  Macedonians: 'Macedonia', Macedonian: 'Macedonia',
  Athenians: 'Athens', Athenian: 'Athens',
  Bereans: 'Berea',
  Cypriots: 'Cyprus', Cypriot: 'Cyprus',
  Galileans: 'Galilee', Galilean: 'Galilee',
  Samaritans: 'Samaria', Samaritan: 'Samaria',
  Nazarenes: 'Nazareth', Nazarene: 'Nazareth',
  Egyptians: 'Egypt', Egyptian: 'Egypt',
  Babylonians: 'Babylon', Babylonian: 'Babylon',
  Assyrians: 'Assyria', Assyrian: 'Assyria',
  Philistines: 'Philistia', Philistine: 'Philistia',
  Edomites: 'Edom', Edomite: 'Edom',
  Moabites: 'Moab', Moabite: 'Moab',
  Ammonites: 'Ammon', Ammonite: 'Ammon',
  Cyrenians: 'Cyrene', Cyrenian: 'Cyrene',
  Tyrians: 'Tyre', Sidonians: 'Sidon',
  Antiochians: 'Antioch (Syria)'
};
function _atlasBuildNameMatcher() {
  const termToNames = new Map();
  const placeExists = (name) => (window.BIBLE_ATLAS || []).some(p => p.name === name);
  (window.BIBLE_ATLAS || []).forEach(place => {
    const base = String(place.name || '').trim();
    const terms = new Set();
    if (base) terms.add(base);
    const noParen = base.replace(/\s*\(.*?\)\s*$/, '').trim();
    if (noParen && noParen !== base) terms.add(noParen);
    // Other spellings the Bible text uses for the same place (Peniel, Chinnereth…).
    (place.aka || []).forEach(a => { if (a) terms.add(String(a).trim()); });
    terms.forEach(t => {
      // Skip short/ambiguous terms ("No", "On", "Ai", "Dan", …) — too noisy.
      if (t.length <= 3 || _ATLAS_NAME_BLOCK.has(t)) return;
      const arr = termToNames.get(t) || [];
      if (!arr.includes(place.name)) arr.push(place.name);
      termToNames.set(t, arr);
    });
  });
  // Layer in demonyms (only when the target place is actually in the gazetteer).
  Object.entries(RHEMA_PLACE_DEMONYMS).forEach(([term, name]) => {
    if (!placeExists(name)) return;
    const arr = termToNames.get(term) || [];
    if (!arr.includes(name)) arr.push(name);
    termToNames.set(term, arr);
  });
  const terms = [...termToNames.keys()].sort((a, b) => b.length - a.length);
  const esc = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  // Case-sensitive + word-boundaried: place names are always capitalized in the
  // text, so this avoids matching ordinary lowercase words.
  _atlasNameMatcher = { regex: terms.length ? new RegExp(`\\b(${esc.join('|')})\\b`, 'g') : null, termToNames };
}
function _atlasPlaceNamesFromText(book, chapter, verse) {
  if (typeof _rhemaEnglishText !== 'function') return [];
  const text = _rhemaEnglishText(book, chapter, verse) || '';
  if (!text) return [];
  if (!_atlasNameMatcher || (!_atlasNameMatcher.regex && (window.BIBLE_ATLAS || []).length)) _atlasBuildNameMatcher();
  const { regex, termToNames } = _atlasNameMatcher;
  if (!regex) return [];
  regex.lastIndex = 0;
  const names = new Set();
  let m;
  while ((m = regex.exec(text)) !== null) {
    (termToNames.get(m[1]) || []).forEach(n => names.add(n));
  }
  return [...names];
}

let _atlasVersePlaceCache = {};
function _atlasPlacesForVerse(book, chapter, verse) {
  if (!Array.isArray(window.BIBLE_ATLAS)) return [];
  const ver = (typeof _rhemaEnglishVersion === 'function') ? _rhemaEnglishVersion() : 'x';
  const cacheKey = `${ver}|${book}|${Number(chapter)}|${Number(verse)}`;
  if (_atlasVersePlaceCache[cacheKey]) return _atlasVersePlaceCache[cacheKey];
  if (!_atlasRefIndex) _atlasBuildRefIndex();
  // Curated ref matches first (kept for accuracy), then anything named in the text.
  const names = new Set(_atlasRefIndex[`${book} ${Number(chapter)}:${Number(verse)}`] || []);
  _atlasPlaceNamesFromText(book, chapter, verse).forEach(n => names.add(n));
  const seen = new Set();
  const places = [...names].map(n => window.BIBLE_ATLAS.find(p => p.name === n))
    .filter(p => p && !seen.has(p.name) && seen.add(p.name));
  // Only cache once the gazetteer is actually loaded, so an early empty call
  // doesn't get frozen in.
  if ((window.BIBLE_ATLAS || []).length) _atlasVersePlaceCache[cacheKey] = places;
  return places;
}

function openAtlasPeek(book, chapter, verse) {
  const places = _atlasPlacesForVerse(book, chapter, verse);
  if (!places.length) return;
  _atlasPeekPlaces = places;
  _atlasPeekMode = 'ancient';
  document.getElementById('atlasPeekOverlay')?.remove();
  const refLabel = `${typeof _rhemaBookName === 'function' ? _rhemaBookName(book) : book} ${chapter}:${verse}`;
  const ov = document.createElement('div');
  ov.className = 'journey-peek-overlay jst-peek-overlay';
  ov.id = 'atlasPeekOverlay';
  ov.onclick = (e) => { if (e.target === ov) closeAtlasPeek(); };
  _jstLoadFonts();
  ov.innerHTML = `<div class="jst jst-peek journey-peek-card" data-look="${_jstLook()}" role="dialog" aria-label="Place map">
    <div class="jst-peek-top">
      <span class="jst-peek-ref"><span class="material-symbols-outlined">location_on</span>Place${places.length > 1 ? 's' : ''} in ${_journeyEsc(refLabel)}</span>
      <button type="button" class="jst-x" onclick="closeAtlasPeek()" aria-label="Close"><span class="material-symbols-outlined">close</span></button>
    </div>
    ${places.length > 1 ? `<div class="jst-peek-tabs" id="atlasPeekChips">${places.map((p, i) => `<button type="button" class="${i === 0 ? 'active' : ''}" onclick="_atlasPeekSelect(${i})">${_journeyEsc(p.name)}</button>`).join('')}</div>` : ''}
    <div id="atlasPeekBody"></div>
  </div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add('open'));
  _atlasPeekSelect(0);
}

function _atlasPeekSelect(i) {
  const place = _atlasPeekPlaces[i];
  if (!place) return;
  _atlasPeekIndex = i;
  document.querySelectorAll('#atlasPeekChips button').forEach((b, idx) => b.classList.toggle('active', idx === i));
  const body = document.getElementById('atlasPeekBody');
  if (!body) return;
  const esc = _journeyEsc;
  const conf = _atlasConfidence(place);
  const kind = _atlasKindLabel(place.kind);
  const refs = (place.refs || []).map(r => `<span class="jst-chip">${esc(r)}</span>`).join('');
  const inTiles = _atlasInTiles(place) && typeof place.lat === 'number';
  body.innerHTML = `${inTiles ? `<div class="jst-peek-map"><div class="jst-peek-host" id="atlasPeekMapHost"></div><div class="jst-sky" aria-hidden="true"></div><div class="jst-stars" aria-hidden="true"></div></div>` : ''}
    <div class="jst-peek-body">
      <span class="jst-kick">${esc(kind)} · ${esc(conf.label)}</span>
      <h2 class="jst-place">${esc(place.name)}</h2>
      <p class="jst-sub"><span class="material-symbols-outlined">location_on</span>${conf.tier === 'debated' ? 'Most-accepted site: ' : 'Today: '}${esc(place.modern)}</p>
      ${place.note ? `<p class="jst-what">${esc(place.note)}</p>` : ''}
      ${_atlasAltsHtml(place)}
      ${refs ? `<div class="jst-sheet-sub">In Scripture</div><div class="jst-chips">${refs}</div>` : ''}
      <div class="jst-row"><button type="button" class="jst-btn jst-btn-p" onclick="_atlasJumpToFull('${place.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}')"><span class="material-symbols-outlined">travel_explore</span>Open in the Atlas</button></div>
    </div>`;
  if (inTiles) {
    const pseudo = { id: 'place:' + place.name, title: place.name, points: [{ ancient: place.name, modern: place.modern, lat: place.lat, lon: place.lon }], steps: [] };
    const land = (window.BIBLE_REGIONS || {})[place.name] ? place.name.replace(/\s*\(.*\)$/, '') : '';
    setTimeout(() => _jstPeekMount('atlasPeekMapHost', pseudo, [{ kind: 'step', point: 0, bubble: `${place.name.split(/\s*[\/(,]\s*/)[0].slice(0, 20)}!` }], 0, land), 340);
  }
}

function _journeyGLActiveForPeek() {
  const shell = document.getElementById('atlasPeekMap');
  return !!(shell && shell.classList.contains('gl-ready'));
}

// Actually leave the reader and land on the full Atlas page (closing the peek
// and the Rhema modal first, so the Atlas isn't hidden behind them).
function _atlasJumpToFull(name) {
  closeAtlasPeek();
  if (typeof closeRhemaVerseSheet === 'function') { try { closeRhemaVerseSheet(); } catch (e) {} }
  _rhemaStashForMaps();
  openBibleAtlasPage();
  selectAtlasPlace(name);
  _rhemaSyncMapsContinue();
}

function _atlasPeekMountGL(place) {
  const shell = document.getElementById('atlasPeekMap');
  if (!shell) return;
  const token = ++_atlasGLToken;
  const inTiles = _atlasInTiles(place);
  if (!inTiles || !_bibleMapConfigured() || navigator.onLine === false) {
    shell.classList.add('atlas-map-flat');
    shell.innerHTML = `<div class="atlas-map-note"><span class="material-symbols-outlined">${inTiles ? 'wifi_off' : 'travel_explore'}</span><p>${inTiles ? 'The live map needs internet.' : 'Beyond the detailed map area — see the modern location below.'}</p></div>`;
    return;
  }
  shell.innerHTML = '';
  const host = document.createElement('div');
  host.className = 'atlas-peek-gl';
  shell.appendChild(host);
  shell.classList.add('gl-mounting');
  const pseudo = { id: 'atlaspeek', title: place.name, points: [{ ancient: place.name, modern: place.modern, lat: place.lat, lon: place.lon, kind: place.kind }] };
  const _peekRO = _atlasRegionOutline(place);
  _ensureBibleMapLibs().then(() => {
    if (token !== _atlasGLToken || !document.getElementById('atlasPeekMap')) return null;
    if (!window.BibleMap || !window.BibleMap.supported()) throw new Error('map unavailable');
    return window.BibleMap.render(host, pseudo, {
      mode: _atlasPeekMode, pmtilesUrl: _journeyResolvePmtiles(), labelFor: _journeyLabelFor,
      terrain: BIBLE_TERRAIN_OPTIONS, followTraveler: false,
      landmarks: _journeyModernLandmarks(pseudo, 9), pinZoom: 7,
      regionOutline: _peekRO,
      focusIsRegion: !!(_peekRO && _peekRO.focusIsRegion),
      regionContext: _atlasRegionContext(place),
      contextPlaces: _atlasContextPlaces(place, 10),
      onError: () => { shell.classList.remove('gl-mounting'); }
    });
  }).then(() => {
    if (token !== _atlasGLToken) return;
    shell.classList.remove('gl-mounting'); shell.classList.add('gl-ready');
  }).catch(() => {
    if (token !== _atlasGLToken) return;
    shell.classList.remove('gl-mounting'); shell.classList.add('atlas-map-flat');
    shell.innerHTML = `<div class="atlas-map-note"><span class="material-symbols-outlined">map</span><p>Map could not load. ${_journeyEsc(place.modern)}</p></div>`;
  });
}

function closeAtlasPeek() {
  _atlasGLToken++;
  try { window.BibleMap?.destroy?.(); } catch (e) {}
  const ov = document.getElementById('atlasPeekOverlay');
  if (!ov) return;
  _jstPeekRestorePage();
  ov.classList.remove('open');
  setTimeout(() => ov.remove(), 180);
}

function _journeyTotalMiles(journey) {
  return Number(journey.distance || (journey.steps || []).reduce((sum, step) => sum + Number(step.miles || 0), 0));
}

function _journeyMilesText(value) {
  const miles = Number(value || 0);
  return miles ? `${miles.toLocaleString()} mi` : 'route moment';
}

function _journeyPointLabel(point) {
  return _journeyMode === 'modern' ? point.modern : point.ancient;
}

function _journeyRenderMapForMode(journey, mode) {
  const prev = _journeyMode;
  _journeyMode = mode === 'modern' ? 'modern' : 'ancient';
  const html = _journeyRenderMap(journey);
  _journeyMode = prev;
  return html;
}

function _journeyModernContext(journey) {
  const pts = (journey?.points || []).filter(p => typeof p.lat === 'number' && typeof p.lon === 'number');
  if (!pts.length) return '';
  const lats = pts.map(p => p.lat), lons = pts.map(p => p.lon);
  const minLat = Math.min(...lats) - 2.6, maxLat = Math.max(...lats) + 2.6;
  const minLon = Math.min(...lons) - 3.2, maxLon = Math.max(...lons) + 3.2;
  const hits = JOURNEY_MODERN_CONTEXT_PLACES
    .filter(p => p.lat >= minLat && p.lat <= maxLat && p.lon >= minLon && p.lon <= maxLon)
    .slice(0, 6);
  if (!hits.length) return '';
  return hits.map(p => `${p.name} (${p.capital})`).join(' · ');
}

function _journeyGeoBounds(journey, padLat = 2.2, padLon = 2.8) {
  const pts = (journey?.points || []).filter(p => typeof p.lat === 'number' && typeof p.lon === 'number');
  if (!pts.length) return null;
  const lats = pts.map(p => p.lat), lons = pts.map(p => p.lon);
  return {
    minLat: Math.min(...lats) - padLat,
    maxLat: Math.max(...lats) + padLat,
    minLon: Math.min(...lons) - padLon,
    maxLon: Math.max(...lons) + padLon
  };
}

function _journeyModernLandmarks(journey, limit = 5) {
  const b = _journeyGeoBounds(journey);
  if (!b) return [];
  const centerLat = (b.minLat + b.maxLat) / 2;
  const centerLon = (b.minLon + b.maxLon) / 2;
  const spanLat = b.maxLat - b.minLat, spanLon = b.maxLon - b.minLon;
  // Minimum gap between two shown labels, scaled to the map's span so a tight
  // local journey and a continent-wide one both stay readable. Lets the dataset
  // be dense without labels piling on top of each other.
  const minSep = Math.max(0.22, (spanLat + spanLon) * 0.5 * 0.085);
  const routePts = (journey?.points || []).filter(p => typeof p.lat === 'number' && typeof p.lon === 'number');
  const ranked = JOURNEY_MODERN_LANDMARKS
    .filter(p => p.lat >= b.minLat && p.lat <= b.maxLat && p.lon >= b.minLon && p.lon <= b.maxLon)
    .map(p => {
      const routeDistance = routePts.length
        ? Math.min(...routePts.map(r => Math.abs(p.lat - r.lat) + Math.abs(p.lon - r.lon)))
        : 0;
      const centerDistance = Math.abs(p.lat - centerLat) + Math.abs(p.lon - centerLon);
      // Cities are the most useful orientation anchors, so give them a small edge.
      const kindBias = p.kind === 'city' ? -0.12 : 0;
      return { ...p, routeDistance, score: routeDistance * 1.8 + centerDistance * 0.35 + kindBias };
    })
    // Drop a landmark that sits essentially on top of a route stop — the route
    // already labels that place, so a second label would just collide.
    .filter(p => p.kind === 'city' ? p.routeDistance > 0.18 : p.routeDistance > 0.04)
    .sort((a, b) => a.score - b.score);
  // Greedily keep the best-scoring labels while skipping any that crowd one we
  // already picked, so denser coverage never turns into an unreadable cluster.
  const out = [];
  for (const p of ranked) {
    if (out.length >= limit) break;
    if (out.some(q => Math.abs(q.lat - p.lat) + Math.abs(q.lon - p.lon) < minSep)) continue;
    out.push(p);
  }
  return out;
}

// Project a landmark onto the schematic SVG using the SAME transform the route
// points were baked with (aspect-preserving, equal scale on both axes). We
// recover that transform from the journey's own points — which carry both
// lat/lon and x/y — so landmarks line up with the route at every zoom instead
// of drifting (the old independent stretch put e.g. the Dead Sea off-mark).
function _journeyFitProjection(journey) {
  const pts = (journey?.points || []).filter(p =>
    typeof p.lat === 'number' && typeof p.lon === 'number' &&
    typeof p.x === 'number' && typeof p.y === 'number');
  if (pts.length < 2) return null;
  const n = pts.length;
  const mean = (sel) => pts.reduce((s, p) => s + sel(p), 0) / n;
  const meanLat = mean(p => p.lat), meanLon = mean(p => p.lon);
  const meanX = mean(p => p.x), meanY = mean(p => p.y);
  // slope of a least-squares line out -> in for one axis
  const slope = (inSel, outSel, meanIn, meanOut) => {
    let num = 0, den = 0;
    for (const p of pts) { const di = inSel(p) - meanIn; num += di * (outSel(p) - meanOut); den += di * di; }
    return den > 1e-9 ? num / den : null;
  };
  let ay = slope(p => p.lat, p => p.y, meanLat, meanY); // y per degree lat (negative: north is up)
  let ax = slope(p => p.lon, p => p.x, meanLon, meanX); // x per degree lon
  const cos = Math.cos(meanLat * Math.PI / 180) || 1;
  // The generator uses one shared scale with cos-correction on longitude. If one
  // axis is degenerate (a near-straight N–S or E–W route), derive it from the other.
  if (ay == null && ax == null) return null;
  if (ay == null) ay = -Math.abs(ax) / (cos || 1);
  if (ax == null) ax = Math.abs(ay) * cos;
  const bx = meanX - ax * meanLon;
  const by = meanY - ay * meanLat;
  return { ax, bx, ay, by };
}

function _journeyProjectLandmark(journey, landmark) {
  const proj = _journeyFitProjection(journey);
  if (!proj) return null;
  const x = proj.ax * landmark.lon + proj.bx;
  const y = proj.ay * landmark.lat + proj.by;
  if (!isFinite(x) || !isFinite(y)) return null;
  return {
    ...landmark,
    x: Math.min(95, Math.max(5, x)),
    y: Math.min(95, Math.max(5, y))
  };
}

function _journeyGeographyHtml(journey, mode = _journeyMode) {
  const nearby = mode === 'modern' ? _journeyModernContext(journey) : '';
  const modern = journey?.modern || '';
  if (!modern && !nearby) return '';
  return `<div class="journey-modern-context journey-geography-note">
    <strong>${mode === 'modern' && nearby ? 'Nearby today' : 'Modern geography'}</strong>
    <span>${_journeyEsc(nearby || modern)}</span>
  </div>`;
}

function _journeyPeekFactsHtml(journey, step) {
  const totalMiles = _journeyMilesText(_journeyTotalMiles(journey));
  const stepMiles = step?.miles ? ` · about ${Number(step.miles).toLocaleString()} mi` : '';
  const sources = (journey.sources || []).slice(0, 2);
  const points = journey.points || [];
  const first = points[0], last = points[points.length - 1];
  const anchors = first && last ? `${_journeyLabelFor(first, _journeyPeekMode)} → ${_journeyLabelFor(last, _journeyPeekMode)}` : '';
  const landmarks = _journeyModernLandmarks(journey, 6);
  const routeSeq = points.slice(0, 5).map(p => _journeyLabelFor(p, _journeyPeekMode)).filter(Boolean);
  if (points.length > 5) routeSeq.push('...');
  return `<div class="journey-peek-facts" aria-label="Journey context">
    <div class="journey-peek-statgrid">
      <div><span class="material-symbols-outlined">straighten</span><strong>${_journeyEsc(totalMiles)}</strong><small>whole route</small></div>
      <div><span class="material-symbols-outlined">schedule</span><strong>${_journeyEsc(journey.days || 'timing varies')}</strong><small>${_journeyEsc(journey.mode || 'travel pace')}</small></div>
      <div><span class="material-symbols-outlined">route</span><strong>${Number(points.length || 0).toLocaleString()} stops</strong><small>${_journeyEsc(anchors || 'route anchors')}</small></div>
      <div><span class="material-symbols-outlined">explore</span><strong>${landmarks.length ? `${landmarks.length} landmarks` : 'landmarks'}</strong><small>${_journeyEsc(landmarks.map(l => l.name).join(' · ') || 'modern reference points')}</small></div>
    </div>
    ${step ? `<div class="journey-peek-step-card">
      <span class="material-symbols-outlined">menu_book</span>
      <div><strong>${_journeyEsc(step.label)}</strong><small>${_journeyEsc(step.ref)}${_journeyEsc(stepMiles)}</small><p>${_journeyEsc(step.copy)}</p></div>
    </div>` : ''}
    ${routeSeq.length ? `<div class="journey-peek-route-seq"><strong>Route flow</strong><span>${_journeyEsc(routeSeq.join(' → '))}</span></div>` : ''}
    <div class="journey-peek-note"><strong>${_journeyEsc(journey.certainty || 'Route note')}</strong><span>${_journeyEsc(journey.note || journey.subtitle || '')}</span></div>
    ${_journeyGeographyHtml(journey, _journeyPeekMode)}
    ${sources.length ? `<div class="journey-peek-receipts"><strong>Scripture + geography</strong>${sources.map(s => `<p>${_journeyEsc(s)}</p>`).join('')}</div>` : ''}
  </div>`;
}

// The places in the order the story visits them (steps carry "at"), so
// return trips and revisits draw; otherwise the places in listed order.
function _journeyRouteOrder(journey) {
  const pts = journey.points || [];
  const steps = journey.steps || [];
  if (steps.length && steps.every(st => Number.isInteger(st.at) && pts[st.at])) {
    return [0, ...steps.map(st => st.at)].filter((v, i, a) => i === 0 || v !== a[i - 1]).map(i => pts[i]);
  }
  return pts;
}
function _journeyPolyline(points) {
  return points.map(p => `${p.x},${p.y}`).join(' ');
}

function _journeyRenderMap(journey) {
  const points = journey.points || [];
  const landmarkLabels = _journeyMode === 'modern'
    ? _journeyModernLandmarks(journey, 8)
        .map(l => _journeyProjectLandmark(journey, l))
        .filter(Boolean)
        .map(l => `<g class="journey-map-landmark journey-map-landmark-${_journeyEsc(l.kind)}">
          <circle cx="${l.x}" cy="${l.y}" r="1.8" />
          <text x="${Math.min(91, Math.max(9, l.x + (l.x > 68 ? -21 : 3)))}" y="${Math.max(8, l.y - 2.7)}">${_journeyEsc(l.name)}</text>
        </g>`).join('')
    : '';
  const labels = points.map((p, i) => `
    <g class="journey-map-point ${i === 0 ? 'first' : ''} ${i === points.length - 1 ? 'last' : ''}">
      <circle cx="${p.x}" cy="${p.y}" r="${i === 0 || i === points.length - 1 ? 3.8 : 3}" />
      <text x="${Math.min(92, Math.max(8, p.x + (p.x > 68 ? -18 : 4)))}" y="${Math.max(8, p.y - 3)}">${_journeyEsc(_journeyPointLabel(p))}</text>
    </g>`).join('');
  const terrain = _journeyMode === 'modern'
    ? '<path class="journey-modern-shape" d="M8 18 C25 4 46 10 62 18 C82 28 90 50 84 72 C76 92 54 96 35 88 C14 78 2 50 8 18Z"/><path class="journey-modern-border" d="M46 12 C42 28 45 41 39 56 C34 68 36 82 28 92"/><path class="journey-modern-border" d="M61 19 C54 35 58 53 51 69 C47 79 48 87 44 94"/>'
    : '<path class="journey-ancient-land" d="M11 22 C28 10 47 12 63 22 C78 31 88 48 85 69 C81 87 62 94 43 90 C24 86 9 72 7 51 C6 39 4 30 11 22Z"/><path class="journey-river" d="M66 12 C58 25 62 42 55 55 C49 66 52 79 45 90"/><path class="journey-river soft" d="M29 18 C35 31 33 45 37 57 C42 70 35 80 38 91"/>';
  const alts = (journey.alternates || []).map(alt => {
    const pts = alt.points || [];
    if (pts.length < 2) return '';
    const dots = pts.map(p => `<circle class="journey-alt-dot" cx="${p.x}" cy="${p.y}" r="2.1" />`).join('');
    return `<polyline class="journey-route-alt" points="${_journeyPolyline(pts)}" />${dots}`;
  }).join('');
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${_journeyEsc(journey.title)} route map">
    <defs>
      <filter id="journeyGlow"><feGaussianBlur stdDeviation="1.7" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <rect class="journey-map-bg" x="0" y="0" width="100" height="100" rx="8"></rect>
    ${terrain}
    ${alts}
    ${landmarkLabels}
    <polyline class="journey-route-shadow" points="${_journeyPolyline(_journeyRouteOrder(journey))}" />
    <polyline class="journey-route-line" points="${_journeyPolyline(_journeyRouteOrder(journey))}" />
    ${labels}
    <circle class="journey-traveler" id="journeyTraveler" cx="${points[0]?.x ?? 50}" cy="${points[0]?.y ?? 50}" r="2.7" />
  </svg>`;
}

function renderBibleJourneysPage() {
  const journey = _journeyById(_journeySelectedId);
  if (!journey) return;
  closeBibleJourneyInfo();
  closeJourneySheet();
  _journeyStopPlay();
  const root = document.getElementById('jst');
  if (root) root.dataset.look = _jstLook();
  _jstLoadFonts();
  const t = document.getElementById('jstTitle');
  const r = document.getElementById('jstRefs');
  if (t) t.textContent = journey.title;
  if (r) r.textContent = _jstRefsLabel(journey);
  _jstStops = _jstStopsFor(journey);
  _jstStep = Math.max(0, Math.min(_jstStops.length - 1, _jstStartAt || 0));
  _jstStartAt = 0;
  _jstRenderCard();
  _jstMount(journey);
}
let _jstStartAt = 0;
// No connection or no 3D support: a friendly note instead of a map.
function _jstOfflineHtml(compact) {
  return `<div class="jst-offline"><img src="assets/mascot/guide-think.webp" alt="" decoding="async">
    <b>The map needs a connection</b>
    <small>${compact ? 'Connect to the internet to see this on the 3D map.' : 'Connect to the internet to see the 3D map. The story still works: tap Next stop.'}</small></div>`;
}
// Mount the story map into a pop-up (journey or place peek). Only one story
// map lives at a time, so the journey page's map comes back when it closes.
// Reference detail for the story map: the names a reader finds their way by.
// Seas, rivers and mountains come from the landmark list; the ancient lands
// from the bundled region outlines; towns from the Atlas, the best known first
// (they show from far out), the rest only once the map is close in.
const JST_MAJOR_TOWNS = new Set(['Jerusalem', 'Babylon', 'Nineveh', 'Damascus', 'Ur of the Chaldeans', 'Haran',
  'Memphis (Noph)', 'Tyre', 'Sidon', 'Antioch (Syria)', 'Rome', 'Athens', 'Corinth', 'Ephesus', 'Alexandria',
  'Susa (Shushan)', 'Jericho', 'Bethlehem', 'Hebron', 'Beersheba', 'Shechem', 'Bethel', 'Nazareth', 'Capernaum',
  'Samaria', 'Joppa', 'Caesarea', 'Gaza', 'Dan', 'Megiddo', 'Tarsus', 'Philippi', 'Thessalonica']);
// Extra spots along a long coast or river, so its name still shows when the
// map is close in and the middle of the sea is off screen. [lat, lon]
const JST_LABEL_ALTS = {
  'Eastern Mediterranean': [[34.00, 24.50], [35.60, 18.00], [36.30, 15.60], [36.80, 13.50], [32.55, 34.72], [32.05, 34.60], [31.85, 34.58], [31.55, 34.38], [31.35, 34.20], [32.95, 34.86], [33.55, 35.22], [32.45, 34.55], [31.75, 34.25], [33.30, 34.95], [31.30, 33.60], [34.40, 35.40], [36.30, 35.60], [36.50, 34.20], [31.60, 32.20]],
  'Red Sea': [[28.10, 33.40], [27.20, 34.60]],
  'Gulf of Aqaba': [[29.20, 34.85], [29.40, 34.90], [28.30, 34.60]],
  'Gulf of Suez': [[29.70, 32.60], [29.00, 32.95], [28.60, 33.15], [28.25, 33.40]],
  'Dead Sea': [[31.75, 35.52], [31.65, 35.50], [31.40, 35.48], [31.15, 35.45]],
  'Sinai Peninsula': [[30.20, 33.60], [29.00, 33.90]],
  'Aegean Sea': [[37.40, 26.10], [39.40, 25.30], [36.40, 25.60], [39.00, 25.70], [38.70, 25.50], [39.60, 25.60], [38.00, 25.80]],
  'Persian Gulf': [[29.80, 48.90]]
};
// Rough outlines of two big areas with no bundled border, so their names can
// show anywhere inside them when the map is close in. [lon, lat]
const JST_AREA_RINGS = {
  'Sinai Peninsula': [[32.56, 29.95], [32.35, 31.12], [34.22, 31.28], [34.88, 29.52], [34.27, 27.75], [33.55, 28.25]],
  'Negev Desert': [[34.27, 31.25], [34.88, 29.52], [35.08, 29.9], [35.42, 31.0], [34.95, 31.38]]
};
let _jstRefCache = null;
function _jstReference() {
  if (_jstRefCache) return _jstRefCache;
  const regions = window.BIBLE_REGIONS || {};
  const landNames = new Set(Object.keys(regions).map(n => n.replace(/\s*\(.*\)$/, '')));
  const bare = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const features = [];
  // Seas, lakes, islands and the big deserts, from the landmark list (each
  // spot checked to sit on water, or on land for an island)…
  JOURNEY_MODERN_LANDMARKS.forEach(l => {
    let kind = l.kind, rank;
    // (Priority: the best-known towns, then seas, lands, rivers, mountains,
    // and the smaller towns last.)
    if (kind === 'sea') rank = 2.2;
    else if (kind === 'lake') { kind = 'sea'; rank = 2.4; }
    else if (kind === 'island') rank = 2.4;
    else if (kind === 'region' && !landNames.has(l.name) && l.name !== 'Jezreel Valley') { kind = 'desert'; rank = 3; }
    else return;
    if (l.name === 'Mediterranean Sea') return;     // one name for the one sea, below
    const name = l.name === 'Eastern Mediterranean' ? 'Mediterranean Sea' : l.name;
    features.push({ name, kind, lat: l.lat, lon: l.lon, rank, alts: JST_LABEL_ALTS[l.name], ring: JST_AREA_RINGS[l.name] });
  });
  // …rivers, named on their own course (spots every few miles along it)…
  const rivers = window.BIBLE_RIVERS || {};
  Object.keys(rivers).forEach(name => {
    const spots = [];
    rivers[name].forEach(line => {
      let last = null;
      line.forEach(([lon, lat]) => {
        if (!last || Math.hypot(lon - last[0], lat - last[1]) > 0.06) { spots.push([lat, lon]); last = [lon, lat]; }
      });
    });
    features.push({ name, kind: 'river', lat: spots[0][0], lon: spots[0][1], rank: 3.5, alts: spots.slice(1) });
  });
  // …lands the Atlas places by a point (the Wilderness of Shur, Paddan-aram…)…
  _atlasPlaces().forEach(p => {
    if ((p.kind !== 'region' && p.kind !== 'nation') || regions[p.name] || p.conf === 'debated' || typeof p.lat !== 'number') return;
    features.push({ name: bare(p.name).replace(/ \/ .*/, ''), kind: 'land', lat: p.lat, lon: p.lon, rank: 3.2 });
  });
  // …and from the Atlas, mountains and a river with no drawn course, only
  // where the site is known (not debated).
  _atlasPlaces().forEach(p => {
    if (typeof p.lat !== 'number' || p.conf === 'debated') return;
    if (p.kind === 'mountain') features.push({ name: bare(p.name), kind: 'mountain', lat: p.lat, lon: p.lon, rank: 4 });
    else if (p.kind === 'island') features.push({ name: bare(p.name), kind: 'island', lat: p.lat, lon: p.lon, rank: 2.4 });
    else if (p.kind === 'valley') features.push({ name: bare(p.name), kind: 'desert', lat: p.lat, lon: p.lon, rank: 4.5, minZoom: 8 });
    else if (p.kind === 'river' && p.conf === 'certain' && !rivers[bare(p.name)]) features.push({ name: bare(p.name), kind: 'river', lat: p.lat, lon: p.lon, rank: 3.5 });
  });
  // Towns (Bible names): the best known show from far out, the rest only
  // close in; a town whose site is debated is not used to find your way by.
  const places = [];
  _atlasPlaces().forEach(p => {
    if (typeof p.lat !== 'number' || !/^(city|town|village|port|fortress)$/.test(p.kind || '')) return;
    if (p.conf === 'debated') return;
    const major = JST_MAJOR_TOWNS.has(p.name);
    places.push({ name: bare(p.name), kind: 'town', lat: p.lat, lon: p.lon,
      rank: p.name === 'Jerusalem' ? 1 : major ? 2 : p.kind === 'city' ? 5 : 6, minZoom: major ? 0 : p.kind === 'city' ? 8 : 9.2 });
  });
  // Towns (modern names), for the modern map.
  const modernPlaces = JOURNEY_MODERN_LANDMARKS.filter(l => l.kind === 'city').map(l => ({
    name: l.name, kind: 'town', lat: l.lat, lon: l.lon, rank: l.name === 'Jerusalem' ? 1 : 2 }));
  const lands = Object.keys(regions).filter(n => Array.isArray(regions[n]) && regions[n].length >= 3).map(n => {
    const c = _ringCentroid(regions[n]);
    return { name: bare(n), ring: regions[n], cx: c.x, cy: c.y };
  });
  const ref = { features, places, modernPlaces, regions: lands, rivers };
  // Rivers arrive in their own small file: keep asking until they have.
  if (Object.keys(rivers).length) _jstRefCache = ref;
  return ref;
}

function _jstPeekMount(hostId, journey, stops, at, focusLand) {
  const host = document.getElementById(hostId);
  if (!host) return;
  _jstGL = false;
  const offline = () => { const h = document.getElementById(hostId); if (h) { h.classList.add('is-offline'); h.innerHTML = _jstOfflineHtml(true); } };
  if (!_bibleMapEnabled() || !(journey.points || []).some(p => typeof p.lat === 'number')) { offline(); return; }
  _ensureBibleMapLibs().then(() => {
    if (!document.getElementById(hostId) || !window.JourneyStory) return null;
    return window.JourneyStory.mount(host, journey, {
      pmtilesUrl: _journeyResolvePmtiles(), terrain: BIBLE_TERRAIN_OPTIONS, look: _jstLook(),
      names: _journeyMode, stops, side: 52, padding: () => ({ top: 34, bottom: 18 }),
      reference: _jstReference, refTop: 44, singleZoom: 7.9, locator: { left: 8, bottom: 8 }, focusLand: focusLand || ''
    }).then(() => { if (at) window.JourneyStory.go(at, { animate: false }); });
  }).catch(e => { console.warn('peek map:', e); offline(); });
}
function _jstPeekRestorePage() {
  try { window.JourneyStory?.destroy(); } catch {}
  if (document.getElementById('journeysPage')?.classList.contains('active')) {
    const j = _journeyById(_journeySelectedId);
    if (j) _jstMount(j);
  }
}

// ── Journey story view ─────────────────────────────────────────────────────
// One map, the guide at the current stop, one card. The card walks through
// the journey's story steps; each step stands at the stop it reaches (step.at
// when the journey says so, otherwise the stop its words name).
const JST_LOOKS = {
  storybook: { name: 'Storybook', blurb: 'Warm parchment and a red dotted trail' },
  lantern: { name: 'Lantern night', blurb: 'A dark map with a glowing gold trail' },
  toy: { name: 'Toy world', blurb: 'Bright, chunky and extra-tall mountains' }
};
let _jstStops = [];
let _jstStep = 0;
let _jstGL = false;
function _jstLook() {
  try { const v = localStorage.getItem('journeyLook'); return JST_LOOKS[v] ? v : 'storybook'; } catch { return 'storybook'; }
}
function _jstPointName(p, mode = _journeyMode) {
  if (!p) return '';
  return String(mode === 'modern' ? (p.modern || p.ancient || '') : (p.ancient || p.modern || ''));
}
function _jstParseRef(ref) {
  const m = String(ref || '').match(/^([1-3]?\s?[A-Za-z][A-Za-z ]*?)\s+(\d+)(?::(\d+))?/);
  return m ? { book: m[1].trim(), code: _journeyBookCode(m[1].trim()), ch: Number(m[2]), v: m[3] ? Number(m[3]) : 1 } : null;
}
function _jstRefsLabel(journey) {
  const refs = (journey.steps || []).map(st => _jstParseRef(st.ref)).filter(Boolean);
  if (!refs.length) return '';
  const book = refs[0].book;
  const chs = refs.filter(r => r.book === book).map(r => r.ch);
  const lo = Math.min(...chs), hi = Math.max(...chs);
  return `${book} ${lo}${hi > lo ? '–' + hi : ''}`;
}
function _jstStopsFor(journey) {
  const pts = journey.points || [];
  const steps = journey.steps || [];
  const last = Math.max(0, pts.length - 1);
  const tokens = pts.map(p => String(p.ancient || '').split(/[\/,()]| or /).map(x => x.trim().toLowerCase()).filter(x => x.length >= 3));
  const names = (text, i) => tokens[i].some(tk => text.includes(tk));
  const stops = [{ kind: 'start', point: 0, overview: true, bubble: 'Let’s go!' }];
  let prev = 0;
  steps.forEach((step, i) => {
    // step.at: the place (index into points) where this step happens, in
    // story order — revisits and trips back are fine. step.by: 'sea' when
    // the move to it was by ship.
    let at = Number.isInteger(step.at) ? step.at : -1;
    if (at < 0) {
      const label = String(step.label || '').toLowerCase();
      const all = `${label} ${String(step.copy || '').toLowerCase()}`;
      const after = (text) => { let best = -1; for (let k = prev + 1; k <= last; k++) if (names(text, k)) best = best < 0 ? k : best; return best; };
      at = after(label);
      if (at < 0) at = after(all);
      if (at < 0) at = Math.min(last, prev + Math.max(1, Math.round((last - prev) / Math.max(1, steps.length - i))));
    }
    if (i === steps.length - 1 && !Number.isInteger(step.at)) at = last;
    at = Number.isInteger(step.at) ? Math.max(0, Math.min(last, at)) : Math.max(prev, Math.min(last, at));
    stops.push({ kind: 'step', point: at, by: step.by || '', step, n: i + 1, bubble: `${_jstPointName(pts[at], 'ancient').split(/\s*[\/(,]\s*/)[0].slice(0, 20)}!` });
    prev = at;
  });
  stops.push({ kind: 'end', point: stops[stops.length - 1].point, overview: true, bubble: 'We made it!' });
  return stops;
}
function _jstPadding() {
  const card = document.getElementById('jstCard');
  const top = document.querySelector('#jst .jst-top');
  const h = window.innerHeight || 800;
  return {
    top: top ? Math.round(top.getBoundingClientRect().bottom + 70) : 150,
    bottom: card ? Math.round(h - card.getBoundingClientRect().top + 24) : 320
  };
}
function _jstMount(journey) {
  const host = document.getElementById('jstMap');
  if (!host) return;
  try { window.JourneyStory?.destroy(); } catch {}
  _jstGL = false;
  host.innerHTML = '';
  host.classList.remove('is-fallback');
  const fallback = () => {
    if (_journeySelectedId !== journey.id) return;
    host.classList.add('is-fallback');
    host.innerHTML = _jstOfflineHtml(false);
  };
  if (!_bibleMapEnabled() || !(journey.points || []).some(p => typeof p.lat === 'number')) { fallback(); return; }
  _ensureBibleMapLibs().then(() => {
    if (_journeySelectedId !== journey.id) return null;
    if (!window.JourneyStory) throw new Error('story module missing');
    return window.JourneyStory.mount(host, journey, {
      pmtilesUrl: _journeyResolvePmtiles(), terrain: BIBLE_TERRAIN_OPTIONS, look: _jstLook(),
      names: _journeyMode, stops: _jstStops, padding: _jstPadding,
      reference: _jstReference,
      locator: { right: 12, top: Math.round((document.querySelector('#jst .jst-top')?.getBoundingClientRect().bottom || 96) + 6) }
    }).then(() => {
      if (_journeySelectedId !== journey.id) return;
      _jstGL = true;
      if (_jstStep) window.JourneyStory.go(_jstStep, { animate: false });
    });
  }).catch(e => { console.warn('journey map:', e); fallback(); });
}
function _jstRenderCard() {
  const card = document.getElementById('jstCard');
  const journey = _journeyById(_journeySelectedId);
  const s = _jstStops[_jstStep];
  if (!card || !journey || !s) return;
  const esc = _journeyEsc;
  const total = (journey.steps || []).length;
  const done = s.kind === 'start' ? 0 : s.kind === 'end' ? total : s.n;
  const icon = _jstLook() === 'toy' ? 'circle' : 'footprint';
  const feet = total > 1 ? `<div class="jst-feet" aria-label="Stop ${done} of ${total}">${Array.from({ length: total }, (_, i) => `<span class="material-symbols-outlined${i < done ? '' : ' off'}">${icon}</span>`).join('')}</div>` : '';
  const pts = journey.points || [];
  const place = _jstPointName(pts[s.point]);
  let html;
  if (s.kind === 'start') {
    const sub = String(journey.subtitle || '').trim();
    html = `${feet}<span class="jst-kick">${esc(_jstRefsLabel(journey))} · ${total} stop${total === 1 ? '' : 's'}</span>
      <h2 class="jst-place">${esc(journey.title)}</h2>
      <p class="jst-what">${esc(sub)}${sub && !/[.!?]$/.test(sub) ? '.' : ''}${place ? ` It starts in ${esc(place)}.` : ''}</p>
      <div class="jst-row"><button type="button" class="jst-btn jst-btn-p" onclick="journeyStoryGo(1)">Let’s go<span class="material-symbols-outlined">arrow_forward</span></button></div>`;
  } else if (s.kind === 'end') {
    const miles = _journeyTotalMiles(journey);
    html = `${feet}<span class="jst-kick">Journey complete</span>
      <h2 class="jst-place">You made it!</h2>
      <p class="jst-what">${miles ? `About ${miles.toLocaleString()} miles in all.` : 'That’s the whole route.'}${place ? ` It ends in ${esc(place)}.` : ''}</p>
      ${journey.days || journey.mode ? `<div class="jst-chips">${[journey.days, journey.mode].filter(Boolean).map(c => `<span class="jst-chip">${esc(c)}</span>`).join('')}</div>` : ''}
      <div class="jst-row"><button type="button" class="jst-btn" onclick="journeyStoryJump(0)"><span class="material-symbols-outlined">replay</span>Start over</button><button type="button" class="jst-btn jst-btn-p" onclick="journeyStoryAllJourneys()"><span class="material-symbols-outlined">map</span>All journeys</button></div>`;
  } else {
    const st = s.step;
    const lastStep = s.n === total;
    html = `${feet}<span class="jst-kick">Stop ${s.n} of ${total} · ${esc(st.ref || '')}</span>
      <h2 class="jst-place">${esc(st.label || place)}</h2>
      ${place ? `<p class="jst-sub"><span class="material-symbols-outlined">location_on</span>${esc(place)}${st.miles ? ` · about ${Number(st.miles).toLocaleString()} mi` : ''}</p>` : ''}
      <p class="jst-what">${esc(st.copy || '')}</p>
      <div class="jst-row"><button type="button" class="jst-btn jst-btn-s" onclick="journeyStoryGo(-1)" aria-label="Back a stop"><span class="material-symbols-outlined">arrow_back</span></button>
        <button type="button" class="jst-btn" onclick="journeyStoryRead()"><span class="material-symbols-outlined">menu_book</span>Read it</button>
        <button type="button" class="jst-btn jst-btn-p" onclick="journeyStoryGo(1)">${lastStep ? 'Finish' : 'Next stop'}<span class="material-symbols-outlined">${lastStep ? 'flag' : 'arrow_forward'}</span></button></div>`;
  }
  card.innerHTML = html;
  card.classList.remove('jst-pop');
  void card.offsetWidth;
  card.classList.add('jst-pop');
}
function journeyStoryGo(d) { journeyStoryJump(_jstStep + d); }
function journeyStoryJump(i) {
  i = Math.max(0, Math.min(_jstStops.length - 1, i));
  _jstStep = i;
  closeJourneySheet();
  _jstRenderCard();
  if (_jstGL && window.JourneyStory) window.JourneyStory.go(i);
}
function journeyStoryRead() {
  const s = _jstStops[_jstStep];
  const journey = _journeyById(_journeySelectedId);
  const step = s?.step || (journey?.steps || [])[0];
  const r = _jstParseRef(step?.ref);
  if (!r || !r.code) return;
  if (_rhemaMapsReturn) {
    _rhemaReturnFromMaps();
    jumpToRhemaVerse(r.code, r.ch, r.v);
    return;
  }
  _rhemaJumpToVerse(r.code, r.ch, r.v, { noReturn: true });
}
function journeyStoryAllJourneys() {
  closeJourneySheet();
  if (_rhemaMapsReturn) { rhemaContinueToAtlasFromMaps(); return; }
  _journeyFromAtlas = false;
  openBibleAtlasPage();
}
function _jstSheet(html) {
  const sh = document.getElementById('jstSheet');
  const bg = document.getElementById('jstSheetBg');
  if (!sh || !bg) return;
  sh.innerHTML = `<div class="jst-grab"></div>` + html;
  sh.hidden = false; bg.hidden = false;
  requestAnimationFrame(() => { sh.classList.add('open'); bg.classList.add('open'); });
}
function closeJourneySheet() {
  const sh = document.getElementById('jstSheet');
  const bg = document.getElementById('jstSheetBg');
  if (!sh || sh.hidden) return;
  sh.classList.remove('open'); bg?.classList.remove('open');
  setTimeout(() => { if (!sh.classList.contains('open')) { sh.hidden = true; if (bg) bg.hidden = true; } }, 260);
}
function openJourneyLookSheet() {
  const look = _jstLook();
  _jstSheet(`<div class="jst-sheet-h"><b>Map look</b><button type="button" class="jst-x" onclick="closeJourneySheet()" aria-label="Close"><span class="material-symbols-outlined">close</span></button></div>
    <div class="jst-looks">${Object.entries(JST_LOOKS).map(([k, v]) => `<button type="button" class="jst-look${k === look ? ' on' : ''}" onclick="setJourneyLook('${k}')"><span class="jst-swatch jst-sw-${k}"></span><span><b>${v.name}</b><small>${v.blurb}</small></span><span class="material-symbols-outlined jst-check">${k === look ? 'check_circle' : 'radio_button_unchecked'}</span></button>`).join('')}</div>
    <div class="jst-sheet-sub">Place names</div>
    <div class="jst-seg"><button type="button" class="${_journeyMode !== 'modern' ? 'on' : ''}" onclick="setBibleJourneyMode('ancient')">Bible names</button><button type="button" class="${_journeyMode === 'modern' ? 'on' : ''}" onclick="setBibleJourneyMode('modern')">Today’s names</button></div>`);
}
function setJourneyLook(look) {
  if (!JST_LOOKS[look]) return;
  try { localStorage.setItem('journeyLook', look); } catch {}
  const root = document.getElementById('jst');
  if (root) root.dataset.look = look;
  if (_jstGL && window.JourneyStory) window.JourneyStory.setLook(look);
  _jstRenderCard();
  openJourneyLookSheet();
}
function openJourneyInfoSheet() {
  const j = _journeyById(_journeySelectedId);
  if (!j) return;
  const esc = _journeyEsc;
  const miles = _journeyTotalMiles(j);
  const chips = [miles ? `${miles.toLocaleString()} mi` : '', j.mode || '', j.days || ''].filter(Boolean)
    .map(c => `<span class="jst-chip">${esc(c)}</span>`).join('');
  const stops = _jstStops.map((s, i) => s.kind === 'step'
    ? `<button type="button" class="jst-stopbtn${i === _jstStep ? ' on' : ''}" onclick="journeyStoryJump(${i})"><span class="jst-stopn">${s.n}</span><span><b>${esc(s.step.label)}</b><small>${esc(s.step.ref || '')} · ${esc(_jstPointName((j.points || [])[s.point]))}</small></span></button>` : '').join('');
  const alts = (j.alternates || []).map(a => `<li><b>${esc(a.label)}</b> ${esc(a.reason || '')}</li>`).join('');
  const srcs = (j.sources || []).map(x => `<li>${esc(x)}</li>`).join('');
  _jstSheet(`<div class="jst-sheet-h"><b>${esc(j.title)}</b><button type="button" class="jst-x" onclick="closeJourneySheet()" aria-label="Close"><span class="material-symbols-outlined">close</span></button></div>
    <p class="jst-info-sub">${esc(j.subtitle || '')}</p>
    ${chips ? `<div class="jst-chips">${chips}</div>` : ''}
    <div class="jst-sheet-sub">All stops</div><div class="jst-stops">${stops}</div>
    ${j.certainty || j.note ? `<div class="jst-sheet-sub">How sure is the route?</div><p class="jst-info-p">${j.certainty ? `<b>${esc(j.certainty)}.</b> ` : ''}${esc(j.note || '')}</p>` : ''}
    ${j.modern ? `<div class="jst-sheet-sub">Where it is today</div><p class="jst-info-p">${esc(j.modern)}</p>` : ''}
    ${alts ? `<div class="jst-sheet-sub">Other possible routes</div><ul class="jst-info-list">${alts}</ul>` : ''}
    ${srcs ? `<div class="jst-sheet-sub">Sources &amp; notes</div><ul class="jst-info-list">${srcs}</ul>` : ''}
    <div class="jst-row jst-row-sheet"><button type="button" class="jst-btn" onclick="closeJourneySheet();showBibleJourneyVisionNote()"><span class="material-symbols-outlined">help</span>How the maps work</button><button type="button" class="jst-btn jst-btn-p" onclick="journeyStoryAllJourneys()"><span class="material-symbols-outlined">map</span>All journeys</button></div>
    <p class="jst-credits">Map: OpenStreetMap · Protomaps · Mapterhorn terrain · MapLibre</p>`);
}

// ── Follow-along route animation ──────────────────────────────────────────────
// A single glowing dot walks the polyline at a steady pace, lighting up each
// stop and its matching story step. Pure rAF + SVG so it stays offline-safe.
function _journeySetPlayBtn(state) {
  const btn = document.getElementById('journeyPlayBtn');
  if (!btn) return;
  const icon = btn.querySelector('.material-symbols-outlined');
  const label = btn.querySelector('span:last-child');
  const text = state === 'playing' ? 'Stop' : (state === 'done' ? 'Replay route' : 'Play route');
  if (icon) icon.textContent = state === 'playing' ? 'stop' : (state === 'done' ? 'replay' : 'play_arrow');
  if (label) label.textContent = text;
  btn.classList.toggle('playing', state === 'playing');
}

function _journeyStopPlay() {
  if (_journeyAnim.raf) cancelAnimationFrame(_journeyAnim.raf);
  _journeyAnim.raf = 0;
  _journeyAnim.playing = false;
  if (_journeyGLActive && window.BibleMap) { try { window.BibleMap.stop(); } catch (e) {} }
}

function _journeyPosAt(pts, segLens, total, frac) {
  let d = Math.max(0, Math.min(1, frac)) * total;
  for (let i = 0; i < segLens.length; i++) {
    if (d <= segLens[i] || i === segLens.length - 1) {
      const t = segLens[i] ? d / segLens[i] : 0;
      const a = pts[i], b = pts[i + 1];
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, seg: i };
    }
    d -= segLens[i];
  }
  const last = pts[pts.length - 1];
  return { x: last.x, y: last.y, seg: Math.max(0, segLens.length - 1) };
}

function _journeyStartPlay() {
  const shell = document.getElementById('journeyMapShell');
  const traveler = shell?.querySelector('#journeyTraveler');
  const journey = _journeyById(_journeySelectedId);
  const pts = (journey?.points || []);
  if (!traveler || pts.length < 2) return;
  const segLens = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const L = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segLens.push(L);
    total += L;
  }
  if (total <= 0) return;
  const pointEls = [...shell.querySelectorAll('.journey-map-point')];
  const stepEls = [...document.querySelectorAll('#journeySteps .journey-step')];
  const stepCount = stepEls.length;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const duration = reduce ? 900 : Math.min(16000, Math.max(5200, total / 11 * 1000));
  traveler.classList.add('on');
  _journeyStopPlay();
  _journeyAnim.playing = true;
  _journeySetPlayBtn('playing');
  const start = performance.now();
  const apply = (frac) => {
    const ease = frac < 0.5 ? 2 * frac * frac : 1 - Math.pow(-2 * frac + 2, 2) / 2;
    const pos = _journeyPosAt(pts, segLens, total, ease);
    traveler.setAttribute('cx', pos.x.toFixed(2));
    traveler.setAttribute('cy', pos.y.toFixed(2));
    const done = frac >= 1;
    const target = done ? pts.length - 1 : pos.seg + 1;
    pointEls.forEach((el, i) => {
      el.classList.toggle('passed', i <= pos.seg || (done && i <= target));
      el.classList.toggle('current', i === target);
    });
    if (stepCount) {
      const active = done ? stepCount - 1 : Math.min(pos.seg, stepCount - 1);
      stepEls.forEach((el, i) => {
        el.classList.toggle('passed', i < active);
        el.classList.toggle('current', i === active);
      });
    }
  };
  const frame = (now) => {
    if (!_journeyAnim.playing) return;
    const frac = Math.min(1, (now - start) / duration);
    apply(frac);
    if (frac >= 1) {
      _journeyAnim.playing = false;
      _journeyAnim.raf = 0;
      _journeySetPlayBtn('done');
      return;
    }
    _journeyAnim.raf = requestAnimationFrame(frame);
  };
  _journeyAnim.raf = requestAnimationFrame(frame);
}

function _journeyRefMatches(ref, book, chapter, verse) {
  if (!ref || ref.book !== book) return false;
  const ch = Number(chapter);
  const v = Number(verse || 1);
  if (ch < Number(ref.chFrom || 1) || ch > Number(ref.chTo || ref.chFrom || 1)) return false;
  if (ref.vFrom && ch === Number(ref.chFrom) && v < Number(ref.vFrom)) return false;
  if (ref.vTo && ch === Number(ref.chTo || ref.chFrom) && v > Number(ref.vTo)) return false;
  return true;
}

function openBibleJourneyFromRhemaMenu() {
  const p = _rhemaMenuRef ? _rhemaParseRef(_rhemaMenuRef) : null;
  const match = p ? _journeyMatchVerse(p.book, p.chapter, p.verse) : null;
  const journey = match?.journey || null;
  closeRhemaVerseSheet?.();
  _rhemaStashForMaps();
  _journeyFromAtlas = false;
  if (journey) openBibleJourneysPage(journey.id);
  else openBibleJourneysPage();
}

// ── Rhema → Maps handoff ────────────────────────────────────────────────────
// Opening a full map page from inside the reader hides the Rhema modal WITHOUT
// tearing it down, so the map page's Back lands right back in the reader —
// main or sandbox alike, with position, modes, and sandbox context intact.
// "Continue to Bible Atlas" commits the exit: the reader closes for real and
// normal Atlas navigation takes over.
let _rhemaMapsReturn = null;
function _rhemaStashForMaps() {
  const modal = document.getElementById('rhemaModal');
  if (!modal?.classList.contains('open')) { _rhemaMapsReturn = null; _rhemaSyncMapsContinue(); return; }
  _rhemaMapsReturn = { screen: (typeof _activeScreenId !== 'undefined' && _activeScreenId) || 'homeScreen' };
  closeRhemaPickerSheet?.();
  modal.classList.remove('open');
  _rhemaSyncMapsContinue();
}
function _rhemaReturnFromMaps() {
  const r = _rhemaMapsReturn;
  _rhemaMapsReturn = null;
  _rhemaSyncMapsContinue();
  if (typeof _atlasGLToken !== 'undefined') _atlasGLToken++;
  try { window.BibleMap?.destroy?.(); } catch {}
  _jstReleaseSoon();
  if (r?.screen) showScreen(r.screen);
  document.getElementById('rhemaModal')?.classList.add('open');
}
function rhemaContinueToAtlasFromMaps() {
  // Guests may follow maps out of the reader, but only ever back into it.
  if (_guestMode) { _guestEnsureRhema(); return; }
  _rhemaMapsReturn = null;
  _rhemaSyncMapsContinue();
  try { closeRhema(); } catch {}
  if ((typeof _activeScreenId !== 'undefined' ? _activeScreenId : '') !== 'atlasPage') {
    _journeyFromAtlas = false;
    openBibleAtlasPage();
  }
}
// Shows/hides the "Continue to Bible Atlas" footer on map pages. The atlas
// place detail re-renders its markup, so its footer is (re)appended here.
function _rhemaSyncMapsContinue() {
  const on = !!_rhemaMapsReturn;
  const journeyEl = document.getElementById('journeyContinueAtlas');
  if (journeyEl) journeyEl.style.display = on ? '' : 'none';
  const detail = document.getElementById('atlasDetailPage');
  if (detail) {
    let el = detail.querySelector('.rhema-maps-continue');
    if (on && !el) {
      el = document.createElement('div');
      el.className = 'rhema-maps-continue';
      el.innerHTML = '<button class="rhema-maps-continue-btn" onclick="rhemaContinueToAtlasFromMaps()"><span class="material-symbols-outlined">travel_explore</span><span>Continue to Bible Atlas</span></button>';
      detail.appendChild(el);
    } else if (!on && el) {
      el.remove();
    }
  }
}

// Map a book NAME (as used in journey step refs) to its code, e.g. "1 Samuel" -> "1SA".
// Computed lazily: RP_BOOKS is declared later in this file, so building this at
// load time would hit the temporal dead zone and crash the whole app.
let _rpNameToCodeCache = null;
function _journeyBookCode(name) {
  if (!_rpNameToCodeCache) {
    _rpNameToCodeCache = {};
    if (typeof RP_BOOKS !== 'undefined') {
      RP_BOOKS.forEach(b => { _rpNameToCodeCache[b.name] = b.code; });
    }
  }
  return _rpNameToCodeCache[name];
}

// Parse a "chapter:verse" or bare "chapter" point.
function _journeyParsePoint(s) {
  const parts = String(s).split(':');
  return parts.length > 1 ? { ch: Number(parts[0]), v: Number(parts[1]) } : { ch: Number(parts[0]), v: null };
}
// Does a single ref segment (e.g. "12:1-6", "29-31", "46:28-47:6", "11:31") cover (ch,v)?
// Rhema markers are intentionally stricter than the full Journey page: broad
// chapter ranges can describe context, but only verse-specific refs should put
// a map button beside an individual verse.
function _journeySegMatch(seg, ch, v, opts = {}) {
  const parts = String(seg).trim().split('-');
  const L = _journeyParsePoint(parts[0]);
  let R;
  if (parts.length > 1) {
    if (parts[1].includes(':')) R = _journeyParsePoint(parts[1]);
    else if (L.v != null) R = { ch: L.ch, v: Number(parts[1]) };   // "12:1-6"
    else R = { ch: Number(parts[1]), v: null };                    // "29-31"
  } else R = { ch: L.ch, v: L.v };
  if (opts.requireVerseSpecific && L.v == null && R.v == null) return false;
  const startCh = L.ch, startV = (L.v == null ? 1 : L.v);
  const endCh = R.ch, endV = (R.v == null ? Infinity : R.v);
  const after = ch > startCh || (ch === startCh && v >= startV);
  const before = ch < endCh || (ch === endCh && v <= endV);
  return after && before;
}
// Does a journey step's ref string cover (code,ch,v)? Handles multi-book-safe ';' lists.
function _journeyStepRefMatches(refStr, code, ch, v, opts = {}) {
  const m = String(refStr).match(/^([1-3]?\s?[A-Za-z][A-Za-z ]*?)\s+(\d.*)$/);
  if (!m) return false;
  if (_journeyBookCode(m[1].trim()) !== code) return false;
  return m[2].split(';').some(seg => _journeySegMatch(seg, Number(ch), Number(v || 1), opts));
}
function _journeyStepIndexForVerse(journey, code, ch, v, opts = {}) {
  const steps = journey.steps || [];
  for (let i = 0; i < steps.length; i++) {
    if (_journeyStepRefMatches(steps[i].ref, code, ch, v, opts)) return i;
  }
  return -1;
}
// A verse "belongs" to a journey only if it falls on one of the curated story
// steps — not just anywhere in the chapter range (so e.g. Babel in Genesis 11
// does not get a journey marker).
function _journeyMatchVerse(code, chapter, verse) {
  const ch = Number(chapter);
  const v = Number(verse || 1);
  for (const journey of BIBLE_JOURNEYS) {
    const stepIdx = _journeyStepIndexForVerse(journey, code, ch, v, { requireVerseSpecific: true });
    if (stepIdx >= 0) return { journey, stepIdx };
  }
  return null;
}

function _journeyResolvePmtiles() {
  return /^https?:/i.test(BIBLE_WORLD_PMTILES_URL)
    ? BIBLE_WORLD_PMTILES_URL
    : new URL(BIBLE_WORLD_PMTILES_URL, document.baseURI).href;
}

// Pop up a quick map of the verse's journey, right from the reader. Uses the real
// tile map (fast) and only shows the schematic underneath until tiles load / when
// there is no connection.
function openJourneyPeek(book, chapter, verse) {
  const match = _journeyMatchVerse(book, chapter, verse);
  if (!match) return;
  const journey = match.journey;
  _journeyPeekCurrentId = journey.id;
  _journeyPeekCurrentStepIndex = match.stepIdx;
  document.getElementById('journeyPeekOverlay')?.remove();
  if (window.BibleMap) { try { window.BibleMap.destroy(); } catch (e) {} }
  const esc = _journeyEsc;
  const stops = _jstStopsFor(journey);
  const si = Math.max(0, Math.min(stops.length - 1, (match.stepIdx >= 0 ? match.stepIdx : 0) + 1));
  const s = stops[si] || stops[0];
  const step = s.step || (journey.steps || [])[0] || {};
  const total = (journey.steps || []).length;
  const place = _jstPointName((journey.points || [])[s.point]);
  _jstLoadFonts();
  const ov = document.createElement('div');
  ov.id = 'journeyPeekOverlay';
  ov.className = 'journey-peek-overlay jst-peek-overlay';
  ov.onclick = (e) => { if (e.target === ov) closeJourneyPeek(); };
  ov.innerHTML = `<div class="jst jst-peek journey-peek-card" data-look="${_jstLook()}" role="dialog" aria-label="Journey map">
    <div class="jst-peek-map"><div class="jst-peek-host" id="jstPeekMap"></div><div class="jst-sky" aria-hidden="true"></div><div class="jst-stars" aria-hidden="true"></div>
      <button type="button" class="jst-ibtn jst-peek-x" onclick="closeJourneyPeek()" aria-label="Close"><span class="material-symbols-outlined">close</span></button></div>
    <div class="jst-peek-body">
      <span class="jst-kick">${esc(journey.title)}</span>
      <h2 class="jst-place">${esc(step.label || journey.title)}</h2>
      <p class="jst-sub"><span class="material-symbols-outlined">location_on</span>${esc(place)}${step.ref ? ` · ${esc(step.ref)}` : ''}${total ? ` · stop ${s.n || 1} of ${total}` : ''}</p>
      ${step.copy ? `<p class="jst-what">${esc(step.copy)}</p>` : ''}
      <div class="jst-row"><button type="button" class="jst-btn jst-btn-p" onclick="openJourneyFromPeek('${esc(journey.id)}', ${si})"><span class="material-symbols-outlined">map</span>Open the journey</button></div>
    </div>
  </div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => {
    ov.classList.add('open');
    // Mount after the open transition (MapLibre renders blank inside a
    // still-scaling ancestor).
    const card = ov.querySelector('.jst-peek');
    let mounted = false;
    const doMount = () => { if (mounted) return; mounted = true; _jstPeekMount('jstPeekMap', journey, stops, si); };
    if (card) card.addEventListener('transitionend', doMount, { once: true });
    setTimeout(doMount, 340);
  });
}
function _jstLoadFonts() {
  if (document.getElementById('jstFonts')) return;
  const l = document.createElement('link');
  l.id = 'jstFonts'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700;9..144,900&family=Caveat:wght@700&display=swap';
  document.head.appendChild(l);
}

function _journeyPeekSetDiag(status) {
  const el = document.getElementById('journeyPeekDiag');
  if (el) el.textContent = 'v' + APP_VERSION + ' · ' + status;
}

function _journeyPeekMountGL(journey, mode = _journeyPeekMode) {
  const wrap = document.getElementById('journeyPeekMap');
  const host = document.getElementById('journeyPeekMapGL');
  if (!wrap || !host) return;
  wrap.classList.remove('gl-ready', 'gl-mounting');
  if (!_bibleMapConfigured()) { _journeyPeekSetDiag('real map off (no tiles)'); return; }
  if (navigator.onLine === false) { _journeyPeekSetDiag('needs internet (offline)'); return; }
  if (!(journey.points || []).some(p => typeof p.lat === 'number')) { _journeyPeekSetDiag('no coordinates'); return; }

  wrap.classList.add('gl-mounting');
  _journeyPeekSetDiag('loading real map...');
  _ensureBibleMapLibs().then(() => {
    if (!document.getElementById('journeyPeekMap')) return null;
    if (!window.BibleMap) throw new Error('module not loaded');
    if (!window.BibleMap.supported()) throw new Error('WebGL not supported');
    return window.BibleMap.render(host, journey, {
      mode,
      pmtilesUrl: _journeyResolvePmtiles(),
      terrain: BIBLE_TERRAIN_OPTIONS,
      followTraveler: false,
      labelFor: _journeyLabelFor,
      landmarks: _journeyModernLandmarks(journey, 9),
      regionContext: _journeyRegionContext(journey),
      onError: (err) => {
        wrap.classList.remove('gl-mounting', 'gl-ready');
        _journeyPeekSetDiag('tile/style error: ' + _journeyErrText(err));
      }
    });
  }).then((map) => {
    if (!map || !document.getElementById('journeyPeekMap')) {
      wrap.classList.remove('gl-mounting');
      return;
    }
    const revealIfSized = () => {
      try { map.resize(); map.triggerRepaint(); } catch (e) {}
      const hostRect = host.getBoundingClientRect();
      const c = host.querySelector('canvas');
      const dim = c ? (c.clientWidth + 'x' + c.clientHeight) : 'no canvas';
      const hostReady = hostRect.width > 0 && hostRect.height > 0;
      const canvasReady = !!(c && c.clientWidth > 0 && c.clientHeight > 0);
      if (hostReady && canvasReady) {
        wrap.classList.remove('gl-mounting');
        wrap.classList.add('gl-ready');
        _journeyPeekSetDiag('real map ON · ' + dim);
      } else {
        wrap.classList.remove('gl-ready');
        _journeyPeekSetDiag('map fallback · host ' + Math.round(hostRect.width) + 'x' + Math.round(hostRect.height) + ' · canvas ' + dim);
      }
    };
    requestAnimationFrame(revealIfSized);
    setTimeout(revealIfSized, 220);
  }).catch((e) => {
    wrap.classList.remove('gl-mounting', 'gl-ready');
    _journeyPeekSetDiag('could not start: ' + _journeyErrText(e));
  });
}

function closeJourneyPeek() {
  _journeyPeekCurrentId = '';
  _journeyPeekCurrentStepIndex = -1;
  if (window.BibleMap) { try { window.BibleMap.destroy(); } catch (e) {} }
  if (document.getElementById('journeyPeekOverlay')) _jstPeekRestorePage();
  const o = document.getElementById('journeyPeekOverlay');
  if (!o) return;
  o.classList.remove('open');
  setTimeout(() => o.remove(), 200);
}

function openJourneyFromPeek(id, at = 0) {
  _jstStartAt = at || 0;
  closeJourneyPeek();
  closeRhemaVerseSheet?.();
  _rhemaStashForMaps();
  _journeyFromAtlas = false;
  openBibleJourneysPage(id);
}

function showBibleJourneyVisionNote() {
  const modal = document.getElementById('journeyInfoModal');
  if (!modal) return;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}

function closeBibleJourneyInfo(e) {
  if (e && e.target !== document.getElementById('journeyInfoModal')) return;
  const modal = document.getElementById('journeyInfoModal');
  if (!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
}
