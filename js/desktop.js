// Desktop layout: navigation and the Study Desk.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Desktop nav init ─────────────────────────────────────────────────────────
function _initDesktopNav() {
  if (!window.matchMedia('(min-width: 960px) and (pointer: fine)').matches) return;
  const nav = document.getElementById('desktopShellNav');
  if (!nav) return;
  nav.classList.add('nav-intro');
  setTimeout(() => { nav.classList.remove('nav-intro'); }, 5000);
  setNavActive('home');
}

function _desktopCollapseNav() {
  const nav = document.getElementById('desktopShellNav');
  if (nav) nav.classList.remove('nav-intro');
}

// ── Desktop home navigation ───────────────────────────────────────────────────
function _desktopGoHome() {
  if (_guestMode) { _guestEnsureRhema(); return; }
  const modal = document.getElementById('rhemaModal');
  if (modal?.classList.contains('open')) {
    modal.classList.remove('open');
    showBottomNav();
  }
  closeSermonWorkshop(true);
  showNavPage('home');
}
// ── Desktop Study Desk ────────────────────────────────────────────────────────
// Separate studies are retired: the desk now opens the reader with its study
// tools (Phrasing, Word Log, Trails, Workspace) showing.
async function openDesktopStudyDesk() {
  _desktopCollapseNav();
  await resumeRhema();
  setTimeout(() => { if (typeof openRhemaReaderPanel === 'function') openRhemaReaderPanel(); }, 260);
}

function closeDesktopStudyDesk() {
  const overlay = document.getElementById('desktopStudyDeskOverlay');
  if (!overlay) return;
  overlay.classList.remove('open');
  setTimeout(() => overlay.classList.add('hidden'), 320);
}

function _renderDsdStudies() {
  const grid = document.getElementById('dsdStudiesGrid');
  if (!grid) return;
  const studies = _myStudies || [];
  if (!studies.length) {
    grid.innerHTML = '<div class="dsd-empty"><span class="material-symbols-outlined">inbox</span>No studies yet. Create one above to get started.</div>';
    return;
  }
  grid.innerHTML = studies.map(study => {
    const icon = study.icon || 'menu_book';
    const color = study.color || 'var(--secondary-color)';
    const name = _escHtml(study.name || 'Untitled Study');
    const ts = study.updatedAt ? new Date(study.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
    return `<button class="dsd-study-card" onclick="openStudySandbox('${study.id}');closeDesktopStudyDesk()">
      <div class="dsd-study-icon" style="background:color-mix(in srgb,${color} 14%,transparent);color:${color}"><span class="material-symbols-outlined">${icon}</span></div>
      <span class="dsd-study-name">${name}</span>
      ${ts ? `<span class="dsd-study-meta">Updated ${ts}</span>` : ''}
    </button>`;
  }).join('');
}

// ═══════════════════════════════════════════════════════════════════════════════
// THEOLOGICAL THREADS — curated thematic verse chains through the whole Bible.
// Data lives in bible-threads.js (lazy-loaded). Each thread is an ordered chain
// of verses with link notes; reading a stop "stitches" it, completing a thread
// turns it gold and awards XP. Progress persists locally and syncs to the cloud.
// ═══════════════════════════════════════════════════════════════════════════════
const BIBLE_THREADS_VERSION = '3.0.402';
let _gtActiveTopic = null;      // topic id currently open in detail view
let _gtProgress = {};           // { topicId: { read: { idx: true }, done: ts } }
let _gtLastCelebrated = null;

function _gtLoadProgress() {
  try { _gtProgress = JSON.parse(localStorage.getItem('threadsProgress') || '{}') || {}; }
  catch { _gtProgress = {}; }
}
function _gtPersistProgress(sync = false) {
  try { localStorage.setItem('threadsProgress', JSON.stringify(_gtProgress)); } catch {}
  if (sync) syncUserData();
}
// Cloud restore: per-topic, keep whichever side has more stitches.
function _gtMergeCloudProgress(cloud) {
  if (!cloud || typeof cloud !== 'object') return;
  _gtLoadProgress();
  Object.entries(cloud).forEach(([id, remote]) => {
    const local = _gtProgress[id];
    const localCount = Object.keys(local?.read || {}).length;
    const remoteCount = Object.keys(remote?.read || {}).length;
    if (!local || remoteCount > localCount || (!local.done && remote?.done)) _gtProgress[id] = remote;
  });
  _gtPersistProgress();
}

function _gtData() { return window.BibleThreads || null; }
function _loadBibleThreads() {
  if (window.BibleThreads) return Promise.resolve(window.BibleThreads);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'bible-threads.js?v=' + BIBLE_THREADS_VERSION;
    s.async = true;
    s.onload = () => resolve(window.BibleThreads);
    s.onerror = () => reject(new Error('Unable to load threads data.'));
    document.head.appendChild(s);
  });
}
// Verse text needs the MSB bundle; load just that file if Rhema hasn't yet.
function _gtEnsureMsb() {
  if (window.RhemaMSB) return Promise.resolve();
  return _rhemaLoadDataFile('rhema-msb.js').catch(() => { throw new Error('Unable to load Bible text.'); });
}

function _gtParseRef(ref) {
  const m = String(ref || '').match(/^([A-Z0-9]{3})\s+(\d+):(\d+)$/);
  return m ? { b: m[1], c: m[2], v: m[3] } : null;
}
function _gtDisplayRef(ref) {
  const p = _gtParseRef(ref);
  if (!p) return ref;
  const name = typeof _rhemaBookName === 'function' ? _rhemaBookName(p.b) : p.b;
  return `${name} ${p.c}:${p.v}`;
}
function _gtVerseText(ref) {
  const p = _gtParseRef(ref);
  return p ? (window.RhemaMSB?.[p.b]?.[p.c]?.[p.v] || '') : '';
}
function _gtTopicProgress(topic) {
  const read = _gtProgress[topic.id]?.read || {};
  const count = topic.verses.reduce((n, _, i) => n + (read[i] ? 1 : 0), 0);
  return { count, total: topic.verses.length, done: count >= topic.verses.length };
}

function openThreadsPage() {
  hideBottomNav();
  showScreen('threadsPage');
  _gtLoadProgress();
  _gtActiveTopic = null;
  const lib = document.getElementById('gtLibrary');
  if (lib && !_gtData()) lib.innerHTML = '<div class="gt-loading">Unspooling the threads…</div>';
  Promise.all([_loadBibleThreads(), _gtEnsureMsb()])
    .then(() => gtRenderLibrary())
    .catch(() => { if (lib) lib.innerHTML = '<div class="gt-loading">Couldn’t load threads. Check your connection and reopen.</div>'; });
  gtShowLibrary();
  setTimeout(_applyPendingAppUpdateReload, 50);
}
function closeThreadsPage() {
  if (_gtActiveTopic) { gtShowLibrary(); return; }
  showNavPage('home');
}
function openGtInfo() {
  document.getElementById('gtInfoModal')?.classList.add('open');
}
function closeGtInfo(e) {
  if (e && e.target !== document.getElementById('gtInfoModal')) return;
  document.getElementById('gtInfoModal')?.classList.remove('open');
}
function gtShowLibrary() {
  _gtActiveTopic = null;
  document.getElementById('gtLibraryView')?.classList.remove('hidden');
  document.getElementById('gtDetailView')?.classList.add('hidden');
  const scroll = document.querySelector('#threadsPage .gt-scroll');
  if (scroll) scroll.scrollTop = 0;
  if (_gtData()) gtRenderLibrary();
}

function gtRenderLibrary() {
  const data = _gtData();
  const lib = document.getElementById('gtLibrary');
  if (!data || !lib) return;
  const q = (document.getElementById('gtSearch')?.value || '').trim().toLowerCase();
  const doneCount = data.topics.filter((t) => _gtTopicProgress(t).done).length;
  const summary = document.getElementById('gtSummary');
  if (summary) {
    summary.innerHTML = doneCount
      ? `You’ve woven <strong>${doneCount}</strong> of <strong>${data.topics.length}</strong> threads`
      : `<strong>${data.topics.length}</strong> threads to follow — pick one and pull`;
  }
  lib.innerHTML = data.categories.map((cat) => {
    const topics = data.topics.filter((t) => t.cat === cat.id &&
      (!q || t.title.toLowerCase().includes(q) || t.tagline.toLowerCase().includes(q) || t.id.includes(q)));
    if (!topics.length) return '';
    return `<section class="gt-cat">
      <div class="gt-cat-head"><span class="gt-cat-icon material-symbols-outlined">${cat.icon}</span>
        <div><strong>${cat.title}</strong><small>${cat.blurb}</small></div></div>
      <div class="gt-cat-list">${topics.map((t) => {
        const p = _gtTopicProgress(t);
        const pct = Math.round((p.count / p.total) * 100);
        return `<button class="gt-card${p.done ? ' gt-done' : ''}" onclick="gtOpenThread('${t.id}')">
          <span class="gt-card-icon material-symbols-outlined">${t.icon}</span>
          <span class="gt-card-main">
            <strong>${t.title}${p.done ? ' <span class="gt-woven-badge">Woven</span>' : ''}</strong>
            <small>${t.tagline}</small>
            <span class="gt-stitchbar"><span class="gt-stitchbar-fill" style="width:${pct}%"></span></span>
          </span>
          <span class="gt-card-count">${p.count}/${p.total}</span>
        </button>`;
      }).join('')}</div>
    </section>`;
  }).join('') || '<div class="gt-loading">No threads match that search.</div>';
}

function gtOpenThread(id) {
  const data = _gtData();
  const topic = data?.topics.find((t) => t.id === id);
  if (!topic) return;
  _gtActiveTopic = id;
  document.getElementById('gtLibraryView')?.classList.add('hidden');
  document.getElementById('gtDetailView')?.classList.remove('hidden');
  gtRenderDetail();
  const scroll = document.querySelector('#threadsPage .gt-scroll');
  if (scroll) scroll.scrollTop = 0;
}

function gtRenderDetail() {
  const data = _gtData();
  const topic = data?.topics.find((t) => t.id === _gtActiveTopic);
  const wrap = document.getElementById('gtDetail');
  if (!topic || !wrap) return;
  const cat = data.categories.find((c) => c.id === topic.cat);
  const p = _gtTopicProgress(topic);
  const read = _gtProgress[topic.id]?.read || {};
  wrap.innerHTML = `
    <div class="gt-detail-head${p.done ? ' gt-done' : ''}">
      <div class="gt-detail-title"><span class="gt-card-icon material-symbols-outlined">${topic.icon}</span>
        <div><strong>${topic.title}</strong><small>${cat ? `${cat.icon} ${cat.title}` : ''} · ${p.count}/${p.total} stitched${p.done ? ' · Woven' : ''}</small></div>
      </div>
      <p class="gt-detail-intro">${topic.intro}</p>
      <span class="gt-stitchbar gt-stitchbar-lg"><span class="gt-stitchbar-fill" style="width:${Math.round((p.count / p.total) * 100)}%"></span></span>
    </div>
    <div class="gt-chain">
      ${topic.verses.map((stop, i) => {
        const isRead = !!read[i];
        const text = _gtVerseText(stop.r);
        return `<div class="gt-stop${isRead ? ' gt-read' : ''}">
          <button class="gt-knot" onclick="gtToggleRead(${i})" aria-label="${isRead ? 'Unmark' : 'Mark'} as read">
            <span class="material-symbols-outlined">${isRead ? 'check' : 'fiber_manual_record'}</span>
          </button>
          <div class="gt-stop-card" onclick="gtOpenVerse(${i})">
            <div class="gt-stop-ref">${_gtDisplayRef(stop.r)}<span class="material-symbols-outlined gt-stop-go">chevron_right</span></div>
            ${text ? `<p class="gt-stop-text">“${text}”</p>` : ''}
            <p class="gt-stop-note">${stop.n}</p>
          </div>
        </div>`;
      }).join('')}
      <div class="gt-chain-end${p.done ? ' gt-done' : ''}">${p.done
        ? 'Thread woven — beautifully done.'
        : 'Tap a verse to read it in Rhema — it stitches itself as you go.'}</div>
    </div>`;
}

function gtToggleRead(idx) {
  const topic = _gtData()?.topics.find((t) => t.id === _gtActiveTopic);
  if (!topic) return;
  const entry = _gtProgress[topic.id] || (_gtProgress[topic.id] = { read: {} });
  if (entry.read[idx]) delete entry.read[idx];
  else entry.read[idx] = true;
  _gtCheckCompletion(topic, entry);
  _gtPersistProgress(false);
  gtRenderDetail();
}

// Opening a verse in Rhema counts as stitching that stop.
async function gtOpenVerse(idx) {
  const topic = _gtData()?.topics.find((t) => t.id === _gtActiveTopic);
  const stop = topic?.verses[idx];
  const p = stop ? _gtParseRef(stop.r) : null;
  if (!p) return;
  const entry = _gtProgress[topic.id] || (_gtProgress[topic.id] = { read: {} });
  if (!entry.read[idx]) {
    entry.read[idx] = true;
    _gtCheckCompletion(topic, entry);
    _gtPersistProgress(false);
  }
  _rhemaMarkJumpOrigin();
  _rhemaBook = p.b;
  _rhemaChapter = String(p.c);
  _rhemaVerse = String(p.v);
  // Rhema opens as an overlay; closing it lands back on this thread.
  await showRhema();
  requestAnimationFrame(() => requestAnimationFrame(() =>
    _rhemaScrollVerseToTop?.(String(p.v), { smooth: false })));
  gtRenderDetail();
}

function _gtCheckCompletion(topic, entry) {
  const count = topic.verses.reduce((n, _, i) => n + (entry.read[i] ? 1 : 0), 0);
  if (count >= topic.verses.length && !entry.done) {
    entry.done = Date.now();
    _gtPersistProgress(true);
    if (_gtLastCelebrated !== topic.id) {
      _gtLastCelebrated = topic.id;
      try { addXP(40, `Thread woven: ${topic.title}`); } catch {}
      if (typeof _showStudyToast === 'function') _showStudyToast(`Thread woven: ${topic.title}!`);
    }
  } else if (count < topic.verses.length && entry.done) {
    delete entry.done;
  }
}
