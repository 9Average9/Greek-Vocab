// Reader: loading the Bible data.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Data loading ──────────────────────────────────────────────────────────────

// One shared loader per data file, so the reader, Memorize, Threads etc. never
// inject the same multi-MB script twice.
const _rhemaFilePromises = {};
// Multi-view windows share the main page's Bible data (the same objects, not
// copies): six windows cost little more memory than one.
function _rhemaAdoptParentData() {
  if (!window.RHEMA_MV_SLOT) return 0;
  let P = null;
  try { P = window.parent; if (!P || P === window) return 0; void P.document; } catch { return 0; }
  let n = 0;
  try {
    for (const k of Object.keys(P)) {
      if (!/^Rhema[A-Z]/.test(k) || k === 'RhemaAlign' || window[k]) continue;
      const v = P[k];
      if (v && typeof v === 'object') { window[k] = v; n++; }
    }
  } catch {}
  return n;
}
function _rhemaDataGlobalReady(file) {
  const g = {
    'rhema-nt.js': 'RhemaNT', 'rhema-critical.js': 'RhemaCriticalNT',
    'rhema-ot-hebrew.js': 'RhemaHebrewOT', 'rhema-lxx.js': 'RhemaLXX',
    'rhema-msb.js': 'RhemaMSB', 'rhema-bsb.js': 'RhemaBSB',
    'rhema-lexicon.js': 'RhemaLexicon', 'rhema-mm.js': 'RhemaMoultonMilligan',
    'rhema-hebrew-lexicon.js': 'RhemaHebrewLexicon', 'rhema-hebrew-bdb.js': 'RhemaHebrewBDB',
    'rhema-scripture-notes.js': 'RhemaScriptureNotes',
    'rhema-critical-fallbacks.js': 'RhemaCriticalFallbacks', 'rhema-critical-extra.js': 'RhemaCriticalExtra',
    'rhema-genealogy-layout.js': 'RhemaGenLayout',
  }[file];
  return !!(g && window[g]);
}
function _rhemaLoadDataFile(file) {
  if (_rhemaFilePromises[file]) return _rhemaFilePromises[file];
  if (window.RHEMA_MV_SLOT) _rhemaAdoptParentData();
  if (_rhemaDataGlobalReady(file)) return (_rhemaFilePromises[file] = Promise.resolve());
  // A Multi-view window: have the main page load it (once), then share it.
  if (window.RHEMA_MV_SLOT) {
    let P = null;
    try { P = window.parent; if (P === window || typeof P._rhemaLoadDataFile !== 'function') P = null; } catch { P = null; }
    if (P) {
      return (_rhemaFilePromises[file] = Promise.resolve(P._rhemaLoadDataFile(file)).then(() => {
        _rhemaAdoptParentData();
        if (!_rhemaDataGlobalReady(file)) throw new Error('not shared');
      }).catch(() => { delete _rhemaFilePromises[file]; return _rhemaLoadOwnDataFile(file); }));
    }
  }
  return _rhemaLoadOwnDataFile(file);
}
function _rhemaLoadOwnDataFile(file) {
  if (_rhemaFilePromises[file] && !window.RHEMA_MV_SLOT) return _rhemaFilePromises[file];
  const p = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = file + '?v=' + (RHEMA_DATA_VERSIONS[file] || APP_VERSION);
    s.async = true;
    s.onload = () => { if (file === 'rhema-lexicon.js' || file === 'rhema-critical-extra.js') _rhemaMergeCriticalExtra(); res(); };
    s.onerror = () => { delete _rhemaFilePromises[file]; rej(new Error('Failed to load ' + file)); };
    document.head.appendChild(s);
  });
  _rhemaFilePromises[file] = p;
  return p;
}
function _rhemaDataFileLoaded(file) {
  return _rhemaDataGlobalReady(file);
}

// The reader's position before showRhema() has run (the background preload can
// start first): the saved spot, or Genesis 1 for a first-timer — what
// resumeRhema() will open.
let _rhemaViewKnown = false;
function _rhemaPendingView() {
  if (_rhemaViewKnown) {
    return { book: _rhemaBook, textMode: _rhemaTextMode, otLayer: _rhemaOTLayer, english: _rhemaEnglishVersion() };
  }
  let pos = null;
  try { pos = JSON.parse(localStorage.getItem('rhemaLastPos') || 'null'); } catch {}
  return {
    book: pos?.book || 'GEN',
    textMode: pos?.textMode === 'critical' ? 'critical' : 'majority',
    otLayer: _rhemaOTLayer,
    english: (pos?.englishVersion || _rhemaEnglishMode) === 'BSB' ? 'BSB' : 'MSB',
  };
}

// Exactly the datasets needed to paint a chapter of `book`. MSB + the Byzantine
// NT are structural (book list, picker), the lexicon powers word taps.
function _rhemaFilesForView(view = _rhemaPendingView()) {
  const files = ['rhema-nt.js', 'rhema-msb.js', 'rhema-lexicon.js', 'rhema-critical-fallbacks.js', 'rhema-critical-extra.js', 'rhema-scripture-notes.js'];
  if (view.english === 'BSB') files.push('rhema-bsb.js');
  if (isRhemaOTBook(view.book)) {
    // Hebrew word taps read the Hebrew dictionary straight away.
    if (view.otLayer === 'lxx') files.push('rhema-lxx.js');
    else files.push('rhema-ot-hebrew.js', 'rhema-hebrew-lexicon.js');
  } else {
    // NT chapters mark critical/majority differences, so both texts are needed.
    files.push('rhema-critical.js');
  }
  return files;
}

function _rhemaMissingViewFiles() {
  if (!_rhemaViewKnown) return [];
  return _rhemaFilesForView().filter(f => !_rhemaDataFileLoaded(f));
}

// Small helpers loaded once the reader is idle. The big datasets are NOT
// loaded into memory up front any more (that was ~70 MB of parsed script on a
// phone): each loads the first time something needs it — the other Testament
// or text when you go there (renderRhemaVerse), the Septuagint / BSB when you
// switch to them, cross references when that screen opens, Moulton–Milligan
// with the first Greek word study, the Hebrew dictionary with Hebrew text.
// The service worker still saves every file to disk for offline use.
const RHEMA_DATA_IDLE = ['rhema-syntax.js', 'rhema-hebrew-bdb.js', 'rhema-bible-dictionary.js'];

function loadRhemaScripts() {
  return new Promise((resolve, reject) => {
    if (_rhemaLoaded) { resolve(); return; }
    if (_rhemaLoading) {
      const check = setInterval(() => {
        if (_rhemaLoaded) { clearInterval(check); resolve(); }
      }, 100);
      return;
    }
    _rhemaLoading = true;
    loadDeepLexiconSpine();
    // Two-tier load. The reader paints on just the datasets the open chapter
    // needs (an NT chapter never waits on the 14 MB Hebrew OT, an OT chapter
    // never waits on the critical text or Moulton–Milligan). The rest parse one
    // file at a time during idle moments afterwards, so the freshly opened
    // reader stays responsive instead of freezing while ~30 MB of script parses
    // at once. All data access is null-guarded, and renderRhemaVerse() fetches
    // anything a navigation needs before the background pass reaches it.
    const core = _rhemaFilesForView();
    Promise.all(core.map(_rhemaLoadDataFile)).then(() => {
      _rhemaLoading = false;
      _syncRhemaEnglishAlias();
      _ensureRhemaBibleData();
      _rhemaLoaded = true;
      resolve();
      _rhemaLoadRestInBackground();
    }).catch((e) => { _rhemaLoading = false; reject(e); });
  });
}
let _rhemaRestLoaded = false;
let _rhemaRestStarted = false;

function _rhemaLoadRestInBackground() {
  if (_rhemaRestStarted) return;
  _rhemaRestStarted = true;
  const queue = RHEMA_DATA_IDLE.filter(f => !_rhemaDataFileLoaded(f));
  const idle = (fn) => (typeof requestIdleCallback === 'function'
    ? requestIdleCallback(fn, { timeout: 1500 })
    : setTimeout(fn, 60));
  const next = () => {
    const file = queue.shift();
    if (!file) {
      _rhemaRestLoaded = true;
      try { _rhemaMergeDictionaryPhrases(); } catch {}
      _ensureRhemaBibleData();
      _syncRhemaEnglishAlias();
      // Let the service worker save whatever else full offline use needs to
      // disk (not memory), in its own time.
      setTimeout(() => {
        try { navigator.serviceWorker?.controller?.postMessage({ type: 'warm-offline' }); } catch {}
      }, 8000);
      return;
    }
    _rhemaLoadDataFile(file).catch(() => {}).then(() => idle(next));
  };
  idle(next);
}

// Warm the Rhēma scripture data in the background a little after launch, so the
// reader opens straight into the target passage instead of flashing the default
// John 3:16 placeholder while the on-demand fetch runs. loadRhemaScripts() is
// idempotent (guarded by _rhemaLoaded/_rhemaLoading), so a later showRhema()
// simply reuses this in-flight/finished load. Deferred to idle time and skipped
// on Save-Data / 2g connections, where the large scripture bundle is better
// fetched only when the reader is actually opened.
let _rhemaPreloadStarted = false;
function _rhemaBackgroundPreload() {
  if (_rhemaPreloadStarted || _rhemaLoaded || _rhemaLoading) return;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (conn && (conn.saveData || /(^|\b)(slow-2g|2g)$/.test(conn.effectiveType || ''))) return;
  _rhemaPreloadStarted = true;
  loadRhemaScripts().catch(() => { _rhemaPreloadStarted = false; });
}

function scheduleRhemaBackgroundPreload() {
  const kick = () => {
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(_rhemaBackgroundPreload, { timeout: 4000 });
    } else {
      _rhemaBackgroundPreload();
    }
  };
  // Let first paint + auth/home boot settle before pulling scripture data.
  setTimeout(kick, 2500);
}
