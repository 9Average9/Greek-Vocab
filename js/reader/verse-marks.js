// Reader: highlights and notes on verses, the end-of-chapter pull wave, multi-verse selection and batch notes.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Rhema verse marks: user highlights + notes ────────────────────────────────
// Stored per verse reference ("John 3:16"). Each mark can carry a highlight
// color and/or a note (with its own icon color + timestamps). Persisted to
// localStorage for everyone and synced to Firestore for signed-in users.
const RHEMA_MARK_COLORS = ['#ffe08a', '#ffb0b8', '#a9d8ff', '#bdeab2', '#e6c6ff', '#ffc69a', '#b9efe6'];
let _rhemaScopedMarks = {};     // { scope: { ref: mark } } — home vs per-study
let _rhemaMarksUnsub = null;
let _rhemaMenuRef = null;       // verse ref currently open in the sheet/editor
let _rhemaNoteColor = RHEMA_MARK_COLORS[0];

// Marks are scoped: a study sandbox keeps its own highlights/notes that never
// leak to other studies or to the main (home) Rhema.
function _rhemaMarkScope() {
  return _studySandboxId ? ('study:' + _studySandboxId) : 'home';
}
function _rhemaCurMarks() {
  const s = _rhemaMarkScope();
  return (_rhemaScopedMarks[s] = _rhemaScopedMarks[s] || {});
}
function _rhemaBookSortIndex(book) {
  const order = (typeof RHEMA_BOOKS !== 'undefined' ? RHEMA_BOOKS : [])
    .map(b => b.code || b);
  const idx = order.indexOf(book);
  return idx >= 0 ? idx : 999;
}
function _rhemaRefSortValue(ref) {
  const p = _rhemaParseRef(ref);
  if (!p) return 999999999;
  return (_rhemaBookSortIndex(p.book) * 1000000) + (Number(p.chapter) * 1000) + Number(p.verse);
}
function _rhemaLoadLocalMarks() {
  try {
    const raw = JSON.parse(localStorage.getItem('rhemaMarks') || '{}') || {};
    // Migrate the old flat {ref:mark} format into the 'home' scope.
    const looksFlat = Object.values(raw).some(v => v && (v.color || v.note));
    _rhemaScopedMarks = looksFlat ? { home: raw } : raw;
  } catch { _rhemaScopedMarks = {}; }
}
function _rhemaPersistLocalMarks() {
  try { localStorage.setItem('rhemaMarks', JSON.stringify(_rhemaScopedMarks)); } catch {}
}
function _rhemaStartMarksSync() {
  _rhemaLoadLocalMarks();
  // A Multi-view tab gets highlights from the app around it (the storage event
  // below reloads them); only the app itself keeps a live cloud listener.
  if (window.RHEMA_MV_SLOT) return;
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  _rhemaMarksUnsub?.(); _rhemaMarksUnsub = null;
  if (!uid || !window.Auth?.listenRhemaMarks) return;
  let first = true;
  _rhemaMarksUnsub = window.Auth.listenRhemaMarks(uid, (cloud) => {
    if (first) { first = false; _rhemaCatchUpMarks(uid, cloud); }
    // cloud is a flat map keyed by ref, each carrying its own scope.
    Object.values(cloud).forEach(m => {
      const s = m.scope || 'home';
      (_rhemaScopedMarks[s] = _rhemaScopedMarks[s] || {})[m.ref] = m;
    });
    _rhemaPersistLocalMarks();
    if (document.getElementById('rhemaModal')?.classList.contains('open')) renderRhemaVerse();
  });
}
// Once per account on each device: highlights and notes that only this phone
// has (made before marks synced, or saved while offline and never sent) go up
// to the account, so they follow the user to a new install. Only the missing
// ones are written, so it costs a handful of writes at most, once.
function _rhemaCatchUpMarks(uid, cloud) {
  const flag = 'rhemaMarksCaughtUp:' + uid;
  try { if (localStorage.getItem(flag)) return; } catch { return; }
  if (!window.Auth?.saveRhemaMark) return;
  const have = new Set(Object.values(cloud || {}).map(m => (m.scope || 'home') + '|' + m.ref));
  const sends = [];
  for (const [scope, bucket] of Object.entries(_rhemaScopedMarks || {})) {
    for (const [ref, mark] of Object.entries(bucket || {})) {
      if (!mark || !(mark.color || mark.note) || have.has(scope + '|' + ref)) continue;
      sends.push(window.Auth.saveRhemaMark(uid, ref, scope, mark));
    }
  }
  Promise.allSettled(sends).then(r => {
    if (r.every(x => x.status === 'fulfilled')) { try { localStorage.setItem(flag, '1'); } catch {} }
    if (sends.length) console.log(`Highlights/notes caught up: ${r.filter(x => x.status === 'fulfilled').length}/${sends.length}`);
  });
}
// Push this device's reader marks to the signed-in account (used when a guest
// creates an account, so marks made before signing up aren't stranded locally).
function _rhemaUploadLocalMarks() {
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (!uid || !window.Auth?.saveRhemaMark) return;
  _rhemaLoadLocalMarks();
  Object.entries(_rhemaScopedMarks.home || {}).forEach(([ref, mark]) => {
    if (mark && (mark.color || mark.note)) window.Auth.saveRhemaMark(uid, ref, 'home', mark).catch(() => {});
  });
}
function _rhemaSetMark(ref, patch) {
  const scope = _rhemaMarkScope();
  const bucket = _rhemaCurMarks();
  const next = { ...(bucket[ref] || {}), ...patch, scope };
  if (!next.color && !next.note) delete bucket[ref];
  else bucket[ref] = next;
  _rhemaPersistLocalMarks();
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (uid) {
    if (bucket[ref]) window.Auth.saveRhemaMark?.(uid, ref, scope, bucket[ref]).catch(() => {});
    else window.Auth.deleteRhemaMark?.(uid, ref, scope).catch(() => {});
  }
}
function _rhemaFmtNoteDate(ts) {
  if (!ts) return '';
  try { return new Date(ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); }
  catch { return ''; }
}

// Underline the verse being acted on, in the theme color, as a visual cue.
function _rhemaMarkActiveVerse(verse) {
  document.querySelectorAll('.rhema-english-verse.rhema-verse-acting')
    .forEach(el => el.classList.remove('rhema-verse-acting'));
  if (verse == null) return;
  document.querySelectorAll(`#rhemaEnglishDisplay .rhema-english-verse[data-verse="${verse}"]`)
    .forEach(el => el.classList.add('rhema-verse-acting'));
}

function _rhemaScrollVerseToTop(verse, { smooth = true } = {}) {
  const body = document.querySelector('#rhemaModal .rhema-body');
  if (!body) return;
  const englishDisplay = document.getElementById('rhemaEnglishDisplay');
  const originalDisplay = document.getElementById('rhemaVerseDisplay');
  const display = (_rhemaShowEnglish && !_rhemaSyntaxMode && englishDisplay) ? englishDisplay : originalDisplay;
  const target = display?.querySelector(`.rhema-chapter-block[data-verse="${String(verse)}"]`);
  if (!target) return;
  const top = Math.max(0, _rhemaBlockScrollTop(body, target) - 8);
  try { body.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' }); }
  catch { body.scrollTop = top; }
}

// Tap on an English verse → action sheet (highlight / note / compare / focus).
let _rhemaBottomWaveBound = false;
let _rhemaBottomWaveTimer = null;

function _rhemaBodyAtBottom(body) {
  if (!body) return false;
  return body.scrollTop + body.clientHeight >= body.scrollHeight - 4;
}

// ── End-of-chapter pull wave ────────────────────────────────────────────────
// A live water swell that follows the finger: its crest sits in the finger's
// column and rises with how far you pull past the bottom. It stays up while you
// hold the position and recedes smoothly when you let go — driven by a rAF loop
// so it animates rather than flashing a static shape.
const _RHEMA_WAVE_PULL_MAX = 96;   // finger px to reach a full crest
const _RHEMA_WAVE_LIFT_MAX = 46;   // max crest rise in px
let _rhemaWaveActive = false;
let _rhemaWaveTargetX = 50, _rhemaWaveTargetLift = 0;
let _rhemaWaveX = 50, _rhemaWaveLift = 0;
let _rhemaWaveRAF = 0;
let _rhemaWaveReleaseTimer = null;

function _rhemaWaveLoop() {
  const el = document.getElementById('rhemaBottomWave');
  if (!el) { _rhemaWaveRAF = 0; return; }
  // Ease the displayed values toward their targets so it glides with the finger.
  _rhemaWaveX += (_rhemaWaveTargetX - _rhemaWaveX) * 0.4;
  _rhemaWaveLift += (_rhemaWaveTargetLift - _rhemaWaveLift) * (_rhemaWaveActive ? 0.28 : 0.16);
  el.style.setProperty('--wave-x', `${_rhemaWaveX.toFixed(1)}%`);
  el.style.setProperty('--wave-lift', `${Math.max(0, _rhemaWaveLift).toFixed(1)}px`);
  el.classList.toggle('show', _rhemaWaveLift > 0.6);
  if (_rhemaWaveActive || _rhemaWaveLift > 0.6) {
    _rhemaWaveRAF = requestAnimationFrame(_rhemaWaveLoop);
  } else {
    _rhemaWaveLift = 0;
    el.style.setProperty('--wave-lift', '0px');
    el.classList.remove('show');
    _rhemaWaveRAF = 0;
  }
}
function _rhemaWaveKick() { if (!_rhemaWaveRAF) _rhemaWaveRAF = requestAnimationFrame(_rhemaWaveLoop); }

function _rhemaWaveSet(clientX, pullPx) {
  const body = document.querySelector('#rhemaModal .rhema-body');
  if (!body) return;
  const rect = body.getBoundingClientRect();
  _rhemaWaveTargetX = rect.width ? Math.max(3, Math.min(97, ((clientX - rect.left) / rect.width) * 100)) : 50;
  _rhemaWaveTargetLift = Math.max(0, Math.min(1, pullPx / _RHEMA_WAVE_PULL_MAX)) * _RHEMA_WAVE_LIFT_MAX;
  _rhemaWaveActive = true;
  _rhemaWaveKick();
}
function _rhemaWaveRelease() {
  _rhemaWaveActive = false;
  _rhemaWaveTargetLift = 0;
  _rhemaWaveKick();
}

function _bindRhemaBottomWave() {
  if (_rhemaBottomWaveBound) return;
  const body = document.querySelector('#rhemaModal .rhema-body');
  if (!body) return;
  _rhemaBottomWaveBound = true;
  let lastY = null, pullAnchorY = null;

  // Touch: track the pull past the bottom live, sustained until release.
  body.addEventListener('touchstart', (e) => {
    lastY = e.touches?.[0]?.clientY ?? null;
    pullAnchorY = null;
  }, { passive: true });
  body.addEventListener('touchmove', (e) => {
    const t = e.touches?.[0];
    if (!t) return;
    if (lastY == null) { lastY = t.clientY; return; }
    const movingUp = t.clientY < lastY;
    lastY = t.clientY;
    if (_rhemaBodyAtBottom(body) && (movingUp || pullAnchorY != null)) {
      // Anchor the moment overscroll begins, then measure the pull distance.
      if (pullAnchorY == null) pullAnchorY = t.clientY;
      const pull = pullAnchorY - t.clientY;     // how far the finger has dragged up
      if (pull > 0) _rhemaWaveSet(t.clientX || window.innerWidth / 2, pull);
      else { pullAnchorY = t.clientY; _rhemaWaveRelease(); }
    } else if (pullAnchorY != null) {
      pullAnchorY = null;
      _rhemaWaveRelease();
    }
  }, { passive: true });
  const endTouch = () => { lastY = null; pullAnchorY = null; _rhemaWaveRelease(); };
  body.addEventListener('touchend', endTouch, { passive: true });
  body.addEventListener('touchcancel', endTouch, { passive: true });

  // Wheel (desktop): a momentary swell that recedes shortly after scrolling stops.
  body.addEventListener('wheel', (e) => {
    if (e.deltaY > 4 && _rhemaBodyAtBottom(body)) {
      _rhemaWaveSet(e.clientX || window.innerWidth / 2, Math.min(_RHEMA_WAVE_PULL_MAX, e.deltaY * 1.4));
      clearTimeout(_rhemaWaveReleaseTimer);
      _rhemaWaveReleaseTimer = setTimeout(_rhemaWaveRelease, 160);
    }
  }, { passive: true });
}

// ── Multi-verse selection ───────────────────────────────────────────────────
// Tapping a verse selects it (theme underline) instead of opening the sheet
// immediately. A floating arrow appears once anything is selected; pressing it
// opens the action sheet for the whole selection. Selection is scoped to the
// current book+chapter and clears when you navigate away.
let _rhemaSel = new Set();
let _rhemaSelScope = '';

function _rhemaSelScopeKey() { return `${_rhemaBook}|${_rhemaChapter}`; }

function _rhemaSelectedVersesSorted() {
  return [..._rhemaSel].map(Number).filter(n => !isNaN(n)).sort((a, b) => a - b).map(String);
}
function _rhemaSelectedRefs() {
  return _rhemaSelectedVersesSorted().map(v => _rhemaXrefKeyForVerse(_rhemaBook, _rhemaChapter, v));
}
function _rhemaFormatVerseSelectionRef() {
  const nums = _rhemaSelectedVersesSorted().map(Number).filter(n => Number.isFinite(n));
  if (!nums.length) return '';
  const parts = [];
  let start = nums[0];
  let prev = nums[0];
  for (let i = 1; i < nums.length; i += 1) {
    const n = nums[i];
    if (n === prev + 1) {
      prev = n;
      continue;
    }
    parts.push(start === prev ? String(start) : `${start}-${prev}`);
    start = prev = n;
  }
  parts.push(start === prev ? String(start) : `${start}-${prev}`);
  return `${_rhemaBookName(_rhemaBook)} ${_rhemaChapter}:${parts.join(', ')}`;
}

function rhemaToggleVerseSelect(verse) {
  const v = String(verse);
  // Reset selection if the chapter changed under us.
  if (_rhemaSelScope !== _rhemaSelScopeKey()) { _rhemaSel.clear(); _rhemaSelScope = _rhemaSelScopeKey(); }
  if (_rhemaSel.has(v)) _rhemaSel.delete(v); else _rhemaSel.add(v);
  _rhemaVerse = v;
  _rhemaSyncVerseSelectionUI();
}

function rhemaClearSelection() {
  _rhemaSel.clear();
  _rhemaSyncVerseSelectionUI();
}

// Reflect the selection in the DOM. The old floating arrow stays dormant; verse
// taps open the action sheet immediately.
function _rhemaSyncVerseSelectionUI() {
  const blocks = document.querySelectorAll('#rhemaEnglishDisplay .rhema-english-verse[data-verse], #rhemaEnglishDisplay .rhema-chapter-block[data-verse]');
  const present = new Set();
  blocks.forEach(el => present.add(el.getAttribute('data-verse')));
  [..._rhemaSel].forEach(v => { if (!present.has(v)) _rhemaSel.delete(v); });
  blocks.forEach(el => {
    const v = el.getAttribute('data-verse');
    el.classList.toggle('rhema-verse-selected', !!v && _rhemaSel.has(v));
  });
  const bar = document.getElementById('rhemaSelectionBar');
  if (bar) {
    const n = _rhemaSel.size;
    bar.classList.remove('visible');
    bar.setAttribute('aria-hidden', 'true');
    const c = document.getElementById('rhemaSelectionCount');
    if (c) c.textContent = n === 1 ? '1 verse' : `${n} verses`;
  }
}

function rhemaOpenVerseMenu(v, ev) {
  ev?.stopPropagation?.();
  if (_rhemaSuppressVerseTap) { _rhemaSuppressVerseTap = false; return; }
  if (_rhemaCopyMode) { rhemaToggleCopyVerse(v); return; }
  const verse = String(v);
  _rhemaVerseFocus = false;
  _rhemaHighlightStrongs = null;
  // If the action sheet isn't open, this tap starts a fresh selection: drop any
  // leftover selection (e.g. the verse a tool was opened from) so its outline
  // doesn't linger or compound onto the new verse. Multi-select — tapping more
  // verses while the sheet is open — is unaffected.
  if (typeof _rhemaVerseSheetOpen === 'function' && !_rhemaVerseSheetOpen()) _rhemaSel.clear();
  // Default: toggle selection and open the action sheet immediately.
  rhemaToggleVerseSelect(verse);
  _rhemaLastTappedVerse = _rhemaSel.has(verse) ? verse : null;
  if (_rhemaSel.size) rhemaOpenSelectionSheet();
  else closeRhemaVerseSheet();
}

// Opens the action sheet for the current selection (1 or many).
function rhemaOpenSelectionSheet() {
  const verses = _rhemaSelectedVersesSorted();
  if (!verses.length) return;
  _rhemaVerse = verses[0];
  _rhemaVerseFocus = false;
  _rhemaHighlightStrongs = null;
  syncRhemaPicker?.();
  _rhemaMenuRef = _rhemaXrefKeyForVerse(_rhemaBook, _rhemaChapter, verses[0]);
  _rhemaMarkActiveVerse(verses[0]);
  _rhemaSetChromeHidden?.(false);
  _rhemaRenderVerseSheet();
  document.getElementById('rhemaVerseSheet')?.classList.add('open');
  document.querySelector('.rhema-sandbox-arrows')?.classList.remove('visible');
  const keep = _rhemaLastTappedVerse && verses.includes(_rhemaLastTappedVerse) ? _rhemaLastTappedVerse : verses[verses.length - 1];
  requestAnimationFrame(() => _rhemaKeepVerseAboveSheet(keep));
}
// The verse you just tapped slides into view above the action sheet instead of
// hiding behind it. The reader gets extra bottom room while the sheet is open
// so even the last verses of a chapter can scroll clear of it.
let _rhemaLastTappedVerse = null;
function _rhemaKeepVerseAboveSheet(verse) {
  const overlay = document.getElementById('rhemaVerseSheet');
  const sheet = overlay?.querySelector('.rhema-vsheet');
  const body = document.querySelector('#rhemaModal .rhema-body');
  if (!sheet || !body || !overlay.classList.contains('open')) return;
  const englishOn = !document.getElementById('rhemaEnglishDisplay')?.classList.contains('hidden');
  const display = document.getElementById(englishOn ? 'rhemaEnglishDisplay' : 'rhemaVerseDisplay');
  const block = display?.querySelector(`.rhema-chapter-block[data-verse="${verse}"]`);
  if (!block) return;
  // Where the sheet will sit once its slide-in finishes.
  const oRect = overlay.getBoundingClientRect();
  const sheetBottom = oRect.bottom - (parseFloat(getComputedStyle(sheet).marginBottom) || 0);
  const sheetTop = sheetBottom - sheet.offsetHeight;
  // Give the reader room at the bottom first, then measure and scroll on the
  // next frame (changing the padding mid-scroll throws the position off).
  const roomPx = Math.max(0, oRect.bottom - sheetTop) + 'px';
  if (body.style.getPropertyValue('--rhema-sheet-room') !== roomPx) {
    body.style.setProperty('--rhema-sheet-room', roomPx);
    requestAnimationFrame(() => _rhemaKeepVerseAboveSheet(verse));
    return;
  }
  // Where the top bars end when shown (they may be mid-slide right now): the
  // reader keeps exactly that much padding at its top.
  const topLimit = body.getBoundingClientRect().top + (parseFloat(getComputedStyle(body).paddingTop) || 0) + 10;
  const r = block.getBoundingClientRect();
  const room = sheetTop - 14 - topLimit;
  let delta = 0;
  if (r.height > room) delta = r.top - topLimit;                 // tall verse: show its start
  else if (r.bottom > sheetTop - 14) delta = r.bottom - (sheetTop - 14);
  else if (r.top < topLimit) delta = r.top - topLimit;
  if (Math.abs(delta) > 2) {
    try { body.scrollBy({ top: delta, behavior: 'smooth' }); } catch { body.scrollTop += delta; }
  }
}
function _rhemaRenderVerseSheet() {
  const ref = _rhemaMenuRef; if (!ref) return;
  const mark = _rhemaCurMarks()[ref] || {};
  const selCount = _rhemaSel.size || 1;
  const multi = selCount > 1;
  const refEl = document.getElementById('rhemaVerseSheetRef');
  if (refEl) {
    if (multi) {
      refEl.textContent = _rhemaFormatVerseSelectionRef();
    } else {
      refEl.textContent = _rhemaDisplayRefFromKey(ref) || ref;
    }
  }
  // "Focus this verse" only makes sense for a single verse.
  document.querySelectorAll('.rhema-vsheet-single-only').forEach(el => {
    el.style.display = multi ? 'none' : '';
  });
  const sw = document.getElementById('rhemaVerseSheetColors');
  if (sw) {
    sw.innerHTML = RHEMA_MARK_COLORS.map(c =>
      `<button class="rhema-vs-swatch${mark.color === c ? ' active' : ''}" style="background:${c}" onclick="rhemaSetVerseHighlight('${c}')" aria-label="Highlight"></button>`
    ).join('') +
      `<button class="rhema-vs-swatch rhema-vs-none${!mark.color ? ' active' : ''}" onclick="rhemaSetVerseHighlight('')" title="No highlight"><span class="material-symbols-outlined">format_color_reset</span></button>`;
  }
  const noteLabel = document.getElementById('rhemaVerseSheetNoteLabel');
  if (noteLabel) noteLabel.textContent = multi ? 'Add notes' : (mark.note ? 'Edit note' : 'Add note');
  // Study-only actions (reuse the existing save-verse / OIAQ / word-log logic).
  const study = document.getElementById('rhemaVerseSheetStudy');
  if (study) study.style.display = multi ? 'none' : '';
  const wordBtn = document.getElementById('rhemaVerseSheetWordBtn');
  // Word by word: always offered (several selected verses start at the first;
  // its arrows step through the chapter).
  if (wordBtn) {
    wordBtn.style.display = '';
    const lang = (() => { const p = _rhemaParseRef(ref); return p && isRhemaOTBook(p.book) ? 'Hebrew' : 'Greek'; })();
    const lbl = document.getElementById('rhemaVerseSheetWordLabel');
    const sub = document.getElementById('rhemaVerseSheetWordSub');
    if (lbl) lbl.textContent = `See the ${lang}`;
    if (sub) sub.textContent = multi ? `The ${lang} under every word, verse by verse` : `The ${lang} under every word of this verse`;
  }
  // Cross references for the (first) selected verse: a count, muted when none.
  if (typeof rxSheetSync === 'function') rxSheetSync(ref);
  const journeyBtn = document.getElementById('rhemaVerseSheetJourneyBtn');
  if (journeyBtn) {
    if (multi) { journeyBtn.style.display = 'none'; }
    else {
      const p = _rhemaParseRef(ref);
      const match = p ? _journeyMatchVerse(p.book, p.chapter, p.verse) : null;
      const journey = match?.journey || null;
      journeyBtn.style.display = journey ? '' : 'none';
      journeyBtn.querySelector('span:last-child').textContent = journey ? `Follow ${journey.title}` : 'Follow this journey';
    }
  }
}
function closeRhemaVerseSheet(e) {
  if (e && e.target !== document.getElementById('rhemaVerseSheet')) return;
  document.getElementById('rhemaVerseSheet')?.classList.remove('open');
  document.querySelector('#rhemaModal .rhema-body')?.style.removeProperty('--rhema-sheet-room');
  _rhemaMarkActiveVerse(null);
  updateRhemaVerseNav?.();
}
// User-initiated close (X / backdrop): also clears the selection so any highlight
// just applied is immediately visible (the selection underline no longer covers it).
function closeRhemaVerseSheetAndDeselect(e) {
  if (e && e.target !== document.getElementById('rhemaVerseSheet')) return;
  closeRhemaVerseSheet();
  rhemaClearSelection();
}
function _rhemaClearVerseActionSelection() {
  closeRhemaVerseSheet();
  rhemaClearSelection();
  _rhemaMarkActiveVerse(null);
}
function _rhemaVerseSheetOpen() {
  return !!document.getElementById('rhemaVerseSheet')?.classList.contains('open');
}
function rhemaSetVerseHighlight(color) {
  const refs = _rhemaSel.size ? _rhemaSelectedRefs() : (_rhemaMenuRef ? [_rhemaMenuRef] : []);
  if (!refs.length) return;
  refs.forEach(ref => _rhemaSetMark(ref, { color: color || null }));
  _rhemaRenderVerseSheet();
  renderRhemaVerse();
}
function rhemaFocusVerseFromMenu() {
  _rhemaClearVerseActionSelection();
  if (_rhemaMenuRef) {
    const verse = _rhemaMenuRef.split(':').pop();
    _rhemaFullChapter = false;
    _rhemaVerse = String(verse);
    _rhemaVerseFocus = false;
    syncRhemaPicker?.();
    renderRhemaVerse();
  }
}
function rhemaBackToFullChapter() {
  _rhemaFullChapter = true;
  _rhemaVerseFocus = false;
  _rhemaHighlightStrongs = null;
  _rhemaMarkActiveVerse(null);
  renderRhemaVerse();
}

// Note editor (also serves as viewer — shows when the note was made).
function rhemaOpenNoteFor(book, chapter, verse, ev) {
  ev?.stopPropagation?.();
  _rhemaVerse = String(verse);
  _rhemaMenuRef = _rhemaXrefKeyForVerse(book, chapter, verse);
  syncRhemaPicker?.();
  _rhemaOpenNoteEditor();
}
function rhemaAddNoteFromMenu() {
  closeRhemaVerseSheet();
  if (_rhemaSel.size > 1) { _rhemaOpenBatchNote(); return; }
  _rhemaOpenNoteEditor();
}
function _rhemaOpenNoteEditor() {
  const ref = _rhemaMenuRef; if (!ref) return;
  const mark = _rhemaCurMarks()[ref] || {};
  document.getElementById('rhemaNoteModalRef').textContent = _rhemaDisplayRefFromKey(ref) || ref;
  const ta = document.getElementById('rhemaNoteText');
  if (ta) ta.value = mark.note || '';
  const dateEl = document.getElementById('rhemaNoteDate');
  if (dateEl) {
    dateEl.textContent = mark.noteTs ? `Noted ${_rhemaFmtNoteDate(mark.noteTs)}` : '';
    dateEl.style.display = mark.noteTs ? '' : 'none';
  }
  _rhemaNoteColor = mark.noteColor || RHEMA_MARK_COLORS[0];
  _rhemaRenderNoteColors();
  const del = document.getElementById('rhemaNoteDeleteBtn');
  if (del) del.style.display = mark.note ? '' : 'none';
  document.getElementById('rhemaNoteModal')?.classList.add('open');
  setTimeout(() => document.getElementById('rhemaNoteText')?.focus(), 60);
}
function _rhemaRenderNoteColors() {
  const cr = document.getElementById('rhemaNoteColors');
  if (!cr) return;
  cr.innerHTML = RHEMA_MARK_COLORS.map(c =>
    `<button class="rhema-vs-swatch${c === _rhemaNoteColor ? ' active' : ''}" style="background:${c}" onclick="rhemaPickNoteColor('${c}')" aria-label="Note color"></button>`
  ).join('');
}
function rhemaPickNoteColor(c) { _rhemaNoteColor = c; _rhemaRenderNoteColors(); }
function closeRhemaNoteModal(e) {
  if (e && e.target !== document.getElementById('rhemaNoteModal')) return;
  document.getElementById('rhemaNoteModal')?.classList.remove('open');
  _rhemaClearVerseActionSelection();
}
function rhemaSaveNote() {
  const ref = _rhemaMenuRef; if (!ref) return;
  const text = (document.getElementById('rhemaNoteText')?.value || '').trim();
  const existing = _rhemaCurMarks()[ref] || {};
  if (!text) {
    _rhemaSetMark(ref, { note: null, noteColor: null, noteTs: null, noteUpdatedAt: null });
  } else {
    _rhemaSetMark(ref, {
      note: text,
      noteColor: _rhemaNoteColor,
      noteTs: existing.noteTs || Date.now(),
      noteUpdatedAt: Date.now()
    });
  }
  document.getElementById('rhemaNoteModal')?.classList.remove('open');
  _rhemaClearVerseActionSelection();
  renderRhemaVerse();
}
function rhemaDeleteNote() {
  const ref = _rhemaMenuRef; if (!ref) return;
  _rhemaSetMark(ref, { note: null, noteColor: null, noteTs: null, noteUpdatedAt: null });
  document.getElementById('rhemaNoteModal')?.classList.remove('open');
  _rhemaClearVerseActionSelection();
  renderRhemaVerse();
}

// ── Batch note editor (multi-select) ────────────────────────────────────────
// One sheet to note several selected verses at once: pick which verses get a
// note, give each its own text, or flip "Same note for all" to write one note
// applied to every checked verse.
let _rhemaBatchNoteColor = RHEMA_MARK_COLORS[0];
function _rhemaOpenBatchNote() {
  const verses = _rhemaSelectedVersesSorted();
  if (!verses.length) return;
  _rhemaBatchNoteColor = RHEMA_MARK_COLORS[0];
  const titleEl = document.getElementById('rhemaBatchNoteTitle');
  if (titleEl) titleEl.textContent = `Add notes to ${verses.length} verses`;
  const sameAll = document.getElementById('rhemaBatchNoteSameAll');
  if (sameAll) sameAll.checked = false;
  const shared = document.getElementById('rhemaBatchNoteShared');
  if (shared) { shared.value = ''; shared.classList.add('hidden'); }
  _rhemaRenderBatchNoteColors();
  _rhemaRenderBatchNoteList();
  document.getElementById('rhemaBatchNoteModal')?.classList.add('open');
}
function _rhemaRenderBatchNoteColors() {
  const cr = document.getElementById('rhemaBatchNoteColors');
  if (!cr) return;
  cr.innerHTML = RHEMA_MARK_COLORS.map(c =>
    `<button class="rhema-vs-swatch${c === _rhemaBatchNoteColor ? ' active' : ''}" style="background:${c}" onclick="_rhemaPickBatchNoteColor('${c}')" aria-label="Note color"></button>`
  ).join('');
}
function _rhemaPickBatchNoteColor(c) { _rhemaBatchNoteColor = c; _rhemaRenderBatchNoteColors(); }
function _rhemaRenderBatchNoteList() {
  const wrap = document.getElementById('rhemaBatchNoteList');
  if (!wrap) return;
  const sameAll = !!document.getElementById('rhemaBatchNoteSameAll')?.checked;
  const verses = _rhemaSelectedVersesSorted();
  const marks = _rhemaCurMarks();
  wrap.innerHTML = verses.map(v => {
    const ref = _rhemaXrefKeyForVerse(_rhemaBook, _rhemaChapter, v);
    const existing = marks[ref]?.note || '';
    const label = `${_rhemaBookName(_rhemaBook)} ${_rhemaChapter}:${v}`;
    return `<div class="rhema-bn-row" data-verse="${v}">
      <label class="rhema-bn-check">
        <input type="checkbox" class="rhema-bn-include" checked onchange="_rhemaBatchNoteRowToggle(this)"/>
        <span class="rhema-bn-ref">${_escapeRhemaAttr(label)}</span>
        ${existing ? '<span class="rhema-bn-haspill">has note</span>' : ''}
      </label>
      <textarea class="rhema-bn-text${sameAll ? ' hidden' : ''}" placeholder="Note for ${_escapeRhemaAttr(label)}…">${_escapeRhemaAttr(existing)}</textarea>
    </div>`;
  }).join('');
}
function rhemaBatchNoteToggleSameAll() {
  const sameAll = !!document.getElementById('rhemaBatchNoteSameAll')?.checked;
  document.getElementById('rhemaBatchNoteShared')?.classList.toggle('hidden', !sameAll);
  _rhemaRenderBatchNoteList();
}
function _rhemaBatchNoteRowToggle(cb) {
  cb.closest('.rhema-bn-row')?.classList.toggle('rhema-bn-off', !cb.checked);
}
function rhemaSaveBatchNote() {
  const sameAll = !!document.getElementById('rhemaBatchNoteSameAll')?.checked;
  const sharedText = (document.getElementById('rhemaBatchNoteShared')?.value || '').trim();
  const rows = document.querySelectorAll('#rhemaBatchNoteList .rhema-bn-row');
  let applied = 0;
  rows.forEach(row => {
    const v = row.getAttribute('data-verse');
    if (!row.querySelector('.rhema-bn-include')?.checked) return;
    const ref = _rhemaXrefKeyForVerse(_rhemaBook, _rhemaChapter, v);
    const text = sameAll ? sharedText : (row.querySelector('.rhema-bn-text')?.value || '').trim();
    const existing = _rhemaCurMarks()[ref] || {};
    if (!text) {
      _rhemaSetMark(ref, { note: null, noteColor: null, noteTs: null, noteUpdatedAt: null });
    } else {
      _rhemaSetMark(ref, { note: text, noteColor: _rhemaBatchNoteColor, noteTs: existing.noteTs || Date.now(), noteUpdatedAt: Date.now() });
      applied++;
    }
  });
  document.getElementById('rhemaBatchNoteModal')?.classList.remove('open');
  _rhemaClearVerseActionSelection();
  renderRhemaVerse();
  if (typeof _showStudyToast === 'function' && applied) _showStudyToast(`Saved ${applied} note${applied === 1 ? '' : 's'}`);
}
function closeRhemaBatchNote(e) {
  if (e && e.target !== document.getElementById('rhemaBatchNoteModal')) return;
  document.getElementById('rhemaBatchNoteModal')?.classList.remove('open');
  _rhemaClearVerseActionSelection();
}
