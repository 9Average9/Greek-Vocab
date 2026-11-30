// Multi-view: the multi-window reader, linked tabs, and this page running as one of the windows.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Multi-view ────────────────────────────────────────────────────────────────
// Up to six full-size Rhēmas as tabs. A tab strip sits at the very top, above
// the Rhēma (so it stays put whatever the Rhēma shows: Word by word, a word
// sheet, the scroll-hiding top bar); tap a tab to switch, + to summon another.
// Each tab is the whole Rhēma (the app itself in window mode, index.html?mv=N)
// with its own book, chapter, translation and language, every tool, nothing
// that leaves Rhēma. A tab's place is kept in its own storage slot, so the main
// reader keeps its place; highlights, notes and saves are shared (every copy
// reloads them when another saves). Tabs are remembered for next time.
const MV_MAX = 6;
const MV_STORE = 'rhemaMultiView';
let _mv = null;             // { tabs: [{ slot, label }], active }

function _mvStored() { try { return JSON.parse(localStorage.getItem(MV_STORE) || 'null'); } catch { return null; } }
function _mvPersist() {
  if (!_mv) return;
  try { localStorage.setItem(MV_STORE, JSON.stringify({ tabs: _mv.tabs.map(t => ({ slot: t.slot, label: t.label || '', short: t.short || '' })), active: _mv.active, linked: !!_mv.linked })); } catch {}
}
// A new tab starts at `ref` (or the main reader's place) in the main reader's
// translation and language; after that it's on its own.
// `from` (a tab's slot): copy that tab's translation and language instead.
function _mvSeed(slot, ref, from) {
  const p = (ref && _rhemaParseRef(ref)) || { book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse };
  const sfx = '::mv' + slot;
  const src = from ? '::mv' + from : '';
  try {
    const srcPos = from ? JSON.parse(localStorage.getItem('rhemaLastPos' + src) || 'null') : null;
    localStorage.setItem('rhemaLastPos' + sfx, JSON.stringify({ book: p.book, chapter: String(p.chapter), verse: String(p.verse), textMode: srcPos?.textMode || _rhemaTextMode, englishVersion: srcPos?.englishVersion || _rhemaEnglishVersion() }));
    ['rhemaReaderVersion', 'rhemaOTLayer', 'rhemaEnglishVersion', 'rhemaTextMode'].forEach(k => {
      const v = localStorage.getItem(k + src);
      if (v != null) localStorage.setItem(k + sfx, v); else localStorage.removeItem(k + sfx);
    });
    localStorage.removeItem('rhemaChapterSnap' + sfx);
    localStorage.removeItem('rhemaRefHistory' + sfx);
  } catch {}
}
function _mvFreeSlot() {
  const used = new Set((_mv?.tabs || []).map(t => String(t.slot)));
  for (let i = 1; i <= MV_MAX; i++) if (!used.has(String(i))) return String(i);
  return null;
}
function _mvStage() { return document.getElementById('mvStage'); }
function _mvTab(slot) { return _mv?.tabs.find(t => String(t.slot) === String(slot)) || null; }
function _mvEl(slot) { return _mvStage()?.querySelector(`.mv-win[data-slot="${slot}"]`) || null; }
function _mvShortLabel(label) {
  // "Psalms 23:1 · NIV" → "Ps 23:1 · NIV" when tabs are crowded.
  return String(label || '').replace(/^(\d?\s?[A-Za-z]{2,3})[A-Za-z]* /, '$1 ');
}
function _mvShell() {
  let ov = document.getElementById('mvOverlay');
  if (ov) return ov;
  ov = document.createElement('div');
  ov.id = 'mvOverlay';
  ov.className = 'mv-overlay';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-label', 'Multi-view');
  ov.innerHTML = `
    <div class="mv-tabbar">
      <div class="mv-tabs" id="mvTabs" role="tablist"></div>
      <button type="button" class="mv-link" id="mvLink" onclick="rhemaMvToggleLink()" aria-pressed="false" aria-label="Link tabs: every tab follows the same passage"><span class="material-symbols-outlined">link</span></button>
      <button type="button" class="mv-add-tab" id="mvPlus" onclick="rhemaMvAdd()" aria-label="Summon another Rhēma"><img src="assets/mascot/guide-summon.webp" alt="" width="30" height="30"/><span class="material-symbols-outlined">add</span></button>
      <button type="button" class="mv-exit" onclick="rhemaCloseMultiView()" aria-label="Close Multi-view and go back to your Rhēma"><span class="material-symbols-outlined">close</span></button>
    </div>
    <div class="mv-stage" id="mvStage"></div>`;
  document.body.appendChild(ov);
  window.addEventListener('message', _mvOnMessage);
  return ov;
}
function _mvOnMessage(e) {
  if (e.origin !== location.origin || !e.data || !_mv) return;
  if (e.data.rhemaMVPos) return _mvOnPos(String(e.data.rhemaMVPos), e.data.pos);
  if (!e.data.rhemaMV) return;
  const t = _mvTab(e.data.rhemaMV);
  if (!t || !e.data.label || (t.label === e.data.label && t.short === e.data.short)) return;
  t.label = e.data.label;
  t.short = e.data.short || '';
  _mvRenderTabs();
  _mvPersist();
}
function _mvWinEl(t) {
  const el = document.createElement('div');
  el.className = 'mv-win';
  el.dataset.slot = t.slot;
  el.innerHTML = `<iframe class="mv-frame" title="Rhēma tab" src="index.html?mv=${t.slot}"></iframe>`;
  el.querySelector('.mv-frame').addEventListener('load', () => _mvFit(t.slot));
  return el;
}
// Tabs never scroll out of sight: they share the strip, and wrap onto a second
// row when one row would make them too small to press (≥ 84px each).
const MV_TAB_MIN = 72;
function _mvRenderTabs() {
  const wrap = document.getElementById('mvTabs');
  if (!wrap || !_mv) return;
  const esc = _escapeRhemaAttr;
  wrap.innerHTML = _mv.tabs.map(t => {
    const on = String(t.slot) === String(_mv.active);
    const [ref, ver] = String(t.label || '').split(' · ');
    const full = t.label ? ref : 'Opening…';
    return `<div class="mv-tab${on ? ' on' : ''}" role="tab" aria-selected="${on}" data-slot="${t.slot}" onclick="rhemaMvShow('${t.slot}')" title="${esc(t.label || '')}">` +
      `<span class="mv-tab-label"><b data-full="${esc(full)}" data-short="${esc(t.short || _mvShortLabel(full))}">${esc(full)}</b>${ver ? `<small>${esc(ver)}</small>` : ''}</span>` +
      `<button type="button" class="mv-tab-x" onclick="event.stopPropagation();rhemaMvRemove('${t.slot}')" aria-label="Close this tab"><span class="material-symbols-outlined">close</span></button></div>`;
  }).join('');
  const plus = document.getElementById('mvPlus');
  if (plus) plus.disabled = _mv.tabs.length >= MV_MAX;
  _mvLayoutTabs();
}
function _mvLayoutTabs() {
  const wrap = document.getElementById('mvTabs');
  if (!wrap || !_mv) return;
  const n = _mv.tabs.length;
  const bar = wrap.closest('.mv-tabbar');
  const perRowAt = () => { const w = wrap.clientWidth; return w ? Math.max(1, Math.min(n, Math.floor((w + 4) / (MV_TAB_MIN + 4)))) : 0; };
  bar?.classList.remove('mv-stacked');
  let perRow = perRowAt();
  if (!perRow) return;
  // Needs a second row: stack + and close so the tabs get that width back
  // (unless that would fit them all on one row; then one slightly snug row).
  if (perRow < n && bar) {
    bar.classList.add('mv-stacked');
    const stacked = perRowAt();
    if (stacked >= n) { bar.classList.remove('mv-stacked'); perRow = n; } else perRow = stacked;
  }
  const rows = Math.ceil(n / perRow);
  // Even rows: 5 tabs on a 3-wide strip become 3 + 2, not 4 + 1.
  const cols = Math.ceil(n / rows);
  wrap.style.setProperty('--mv-cols', cols);
  // The open tab's column is a little wider: it also holds the ✕.
  const activeCol = Math.max(0, _mv.tabs.findIndex(t => String(t.slot) === String(_mv.active))) % cols;
  const wide = rows === 1 && window.innerWidth >= 700; // big screens: tabs keep a browser-like width
  wrap.style.gridTemplateColumns = cols > 1 || wide ? Array.from({ length: cols }, (_, c) => c === activeCol
    ? (wide ? 'minmax(0, 280px)' : 'minmax(0, 1.35fr)') : (wide ? 'minmax(0, 240px)' : 'minmax(0, 1fr)')).join(' ') : '';
  wrap.classList.toggle('mv-two-rows', rows > 1);
  wrap.querySelectorAll('.mv-tab-label').forEach(_mvFitLabel);
}
// Shrink a label's text until it fits its tab (never cut off with "…"). The
// full book name is tried first, then the short one ("1Co 13:4").
function _mvFitLabel(lab) {
  const b = lab.querySelector('b'), sm = lab.querySelector('small');
  const room = lab.clientWidth;
  if (!room) return;
  const fit = (el, max, min) => {
    let px = max;
    el.style.fontSize = px + 'px';
    while (px > min && el.scrollWidth > room) { px -= 0.5; el.style.fontSize = px + 'px'; }
    return el.scrollWidth <= room;
  };
  if (b) {
    b.textContent = b.dataset.full;
    if (!fit(b, 13, 10.5) && b.dataset.short && b.dataset.short !== b.dataset.full) {
      b.textContent = b.dataset.short;
      fit(b, 13, 8);
    } else if (b.scrollWidth > room) fit(b, 10.5, 8);
  }
  if (sm) fit(sm, 10.5, 7.5);
}
// The Rhēma in a tab fills it; on a narrow screen it shrinks a little to keep
// a phone-width layout (never below 55%).
function _mvFit(slot) {
  const el = _mvEl(slot);
  const fr = el?.querySelector('.mv-frame');
  if (!el || !fr || el.hidden) return;
  const b = el.getBoundingClientRect();
  if (!b.width) return;
  const s = Math.max(0.55, Math.min(1, b.width / 360));
  try {
    const de = fr.contentDocument?.documentElement;
    if (de && de.style.zoom !== String(+s.toFixed(3))) de.style.zoom = String(+s.toFixed(3));
  } catch {}
}
function rhemaMvShow(slot) {
  if (!_mv || !_mvTab(slot)) return;
  _mv.active = String(slot);
  _mvStage()?.querySelectorAll('.mv-win').forEach(el => { el.hidden = el.dataset.slot !== String(slot); });
  _mvRenderTabs();
  _mvFit(slot);
  if (_mv.linked && _mv.linkPos) _mvFrameCall(slot, w => w._mvApplyPos(_mv.linkPos, true));
  _mvPersist();
}
function rhemaOpenMultiView(ref) {
  try { closeRhemaWheel(); } catch {}
  const ov = _mvShell();
  if (!_mv) {
    const st = _mvStored();
    const saved = (st?.tabs || st?.wins || []).filter(t => t && /^[1-6]$/.test(String(t.slot))).slice(0, MV_MAX);
    _mv = { tabs: saved.map(t => ({ slot: String(t.slot), label: t.label || '', short: t.short || '' })), active: st?.active ? String(st.active) : null, linked: !!st?.linked, linkPos: null };
    if (!_mv.tabs.length) {
      // First summon: two tabs at the main reader's place.
      ['1', '2'].forEach(slot => { _mvSeed(slot, null); _mv.tabs.push({ slot, label: '' }); });
    }
    // A remembered tab with no place of its own starts at the main reader's.
    _mv.tabs.forEach(t => { try { if (!localStorage.getItem('rhemaLastPos::mv' + t.slot)) _mvSeed(t.slot, null); } catch {} });
    if (!_mvTab(_mv.active)) _mv.active = _mv.tabs[0].slot;
    const stage = _mvStage();
    stage.innerHTML = '';
    _mv.tabs.forEach(t => stage.appendChild(_mvWinEl(t)));
  }
  ov.classList.add('open');
  ov.classList.remove('mv-summon'); void ov.offsetWidth; ov.classList.add('mv-summon');
  _mvRenderLink();
  rhemaMvShow(_mv.active);
  if (ref) rhemaMvAdd(ref);
  _mvPersist();
}
// ── Linked tabs ──────────────────────────────────────────────────────────────
// With the chain on, every tab follows the open one: same book, chapter and
// verse, scrolled to the same point (matched verse by verse, so translations
// of different lengths still line up). Each tab keeps its own translation and
// language, so swapping tabs compares versions at the same spot.
function _mvFrameCall(slot, fn) {
  try {
    const w = _mvEl(slot)?.querySelector('.mv-frame')?.contentWindow;
    if (w && typeof w._mvApplyPos === 'function') fn(w);
  } catch {}
}
function _mvSetLinkPos(pos, except) {
  _mv.linkPos = pos;
  // Tabs out of view move to the passage now (so their labels match); they
  // scroll to the exact spot when shown.
  _mv.tabs.forEach(t => { if (String(t.slot) !== String(except)) _mvFrameCall(t.slot, w => w._mvApplyPos(pos, false)); });
}
function _mvOnPos(slot, pos) {
  if (!_mv?.linked || !pos?.book || String(slot) !== String(_mv.active)) return;
  _mvSetLinkPos(pos, slot);
}
// A tab that finishes opening while linked asks where to be.
function rhemaMvLinkedPos() { return _mv?.linked ? _mv.linkPos : null; }
function _mvRenderLink() {
  const b = document.getElementById('mvLink');
  if (!b || !_mv) return;
  b.classList.toggle('on', !!_mv.linked);
  b.setAttribute('aria-pressed', String(!!_mv.linked));
  b.querySelector('.material-symbols-outlined').textContent = _mv.linked ? 'link' : 'link_off';
  b.setAttribute('aria-label', _mv.linked ? 'Tabs linked: tap to let each tab move on its own' : 'Link tabs: every tab follows the same passage');
  document.getElementById('mvOverlay')?.classList.toggle('mv-linked', !!_mv.linked);
}
function rhemaMvToggleLink() {
  if (!_mv) return;
  _mv.linked = !_mv.linked;
  if (_mv.linked) {
    let pos = null;
    _mvFrameCall(_mv.active, w => { pos = w._mvCurrentPos(); });
    if (pos) _mvSetLinkPos(pos, _mv.active);
  } else _mv.linkPos = null;
  _mvRenderLink();
  _mvPersist();
  if (typeof _showStudyToast === 'function') _showStudyToast(_mv.linked ? 'Tabs linked: they all follow the same verse. Each keeps its own translation.' : 'Tabs unlinked: each moves on its own.');
}
function rhemaMvAdd(ref, from) {
  if (!_mv) return rhemaOpenMultiView(ref);
  if (_mv.tabs.length >= MV_MAX) { if (typeof _showStudyToast === 'function') _showStudyToast(`Multi-view holds up to ${MV_MAX} Rhēmas. Close a tab (✕) to add another.`); return; }
  const slot = _mvFreeSlot();
  if (!slot) return;
  _mvSeed(slot, ref || null, from && _mvTab(from) ? from : null);
  if (ref && _mv.linked) { const p = _rhemaParseRef(ref); if (p) _mvSetLinkPos({ book: p.book, chapter: String(p.chapter), verse: String(p.verse), frac: 0, top: false }, slot); }
  const t = { slot, label: '' };
  _mv.tabs.push(t);
  _mvStage().appendChild(_mvWinEl(t));
  const ov = document.getElementById('mvOverlay');
  ov.classList.remove('mv-summon'); void ov.offsetWidth; ov.classList.add('mv-summon');
  rhemaMvShow(slot);
}
function rhemaMvRemove(slot) {
  if (!_mv) return;
  const i = _mv.tabs.findIndex(t => String(t.slot) === String(slot));
  if (i < 0) return;
  _mv.tabs.splice(i, 1);
  _mvEl(slot)?.remove();
  if (!_mv.tabs.length) { _mvPersist(); return rhemaCloseMultiView(); }
  if (String(_mv.active) === String(slot)) _mv.active = _mv.tabs[Math.max(0, i - 1)].slot;
  rhemaMvShow(_mv.active);
}
// Close: back to the main Rhēma (tabs are remembered for next time), showing
// anything highlighted or saved in them.
function rhemaCloseMultiView() {
  const ov = document.getElementById('mvOverlay');
  if (ov) ov.classList.remove('open');
  _mvPersist();
  const stage = _mvStage();
  if (stage) stage.innerHTML = '';
  _mv = null;
  try { _rhemaLoadLocalMarks(); renderRhemaVerse(); } catch {}
}
// From the verse menu: Multi-view with this verse in a new tab.
function rhemaMultiViewFromMenu() {
  const ref = _rhemaMenuRef || (_rhemaSel.size ? _rhemaSelectedRefs()[0] : null);
  rhemaClearSelection();
  closeRhemaVerseSheet();
  rhemaOpenMultiView(ref);
}

// ── Multi-view window mode (this page is one of the windows) ─────────────────
// Linked tabs (window side): where this Rhēma is, as book, chapter, the verse
// at the top of the reader and how far into it, and how to go there.
let _mvApplying = 0, _mvUserAt = 0;
function _mvDisplay() {
  const eng = document.getElementById('rhemaEnglishDisplay');
  return (_rhemaShowEnglish && !_rhemaSyntaxMode && eng && !eng.classList.contains('hidden')) ? eng : document.getElementById('rhemaVerseDisplay');
}
function _mvCurrentPos() {
  if (!_rhemaBook) return null;
  const pos = { book: _rhemaBook, chapter: String(_rhemaChapter), verse: String(_rhemaVerse || '1'), frac: 0, top: false };
  const body = document.querySelector('#rhemaModal .rhema-body');
  const blocks = [..._mvDisplay()?.querySelectorAll('.rhema-chapter-block[data-verse]') || []];
  if (!body || !blocks.length || !body.clientHeight) return pos;
  const y = body.scrollTop;
  const first = _rhemaBlockScrollTop(body, blocks[0]);
  if (y < first - 24) { pos.verse = blocks[0].dataset.verse; pos.top = true; return pos; }
  let cur = blocks[0], curTop = first;
  // A verse sitting just below the top edge counts as the top verse (jumps
  // to a verse leave a small gap above it).
  for (const b of blocks) { const t = _rhemaBlockScrollTop(body, b); if (t <= y + 24) { cur = b; curTop = t; } else break; }
  pos.verse = cur.dataset.verse;
  pos.frac = Math.max(0, Math.min(1, (y - curTop) / Math.max(1, cur.offsetHeight)));
  return pos;
}
function _mvApplyPos(pos, scroll) {
  if (!pos?.book) return;
  _mvApplying = Date.now();
  const startedAt = _mvApplying;
  if (pos.book !== _rhemaBook || String(pos.chapter) !== String(_rhemaChapter)) {
    const from = _rhemaBook;
    _rhemaBook = pos.book;
    _rhemaChapter = String(pos.chapter);
    _rhemaVerse = String(pos.verse || '1');
    _rhemaVerseFocus = false;
    if (isRhemaOTBook(pos.book) && !isRhemaOTBook(from)) _rhemaOTLayer = 'hebrew';
    try { closeRhemaSheet(); } catch {}
    _rhemaOpenSelectedReference(true);
  } else if (String(_rhemaVerse) !== String(pos.verse)) {
    _rhemaVerse = String(pos.verse);
    if (scroll) try { syncRhemaPicker(); } catch {}
  }
  if (!scroll) return;
  let tries = 0, done = false;
  const go = () => {
    if (startedAt !== _mvApplying || _mvUserAt > startedAt) return; // superseded, or the reader took over
    const body = document.querySelector('#rhemaModal .rhema-body');
    const block = _mvDisplay()?.querySelector(`.rhema-chapter-block[data-verse="${String(pos.verse)}"]`);
    if (body && block && body.clientHeight) {
      const top = pos.top ? 0 : Math.max(0, _rhemaBlockScrollTop(body, block) + (pos.frac || 0) * block.offsetHeight);
      body.scrollTop = top;
      _mvApplying = startedAt;
      if (!done) { done = true; setTimeout(go, 250); } // once more after late layout (fonts, notes)
      return;
    }
    if (++tries < 25) setTimeout(go, 120);
  };
  requestAnimationFrame(go);
}
