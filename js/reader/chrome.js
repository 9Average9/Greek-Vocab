// Reader: verse swipe navigation, the napping guide, the top bar and scrolling, and cross-reference jumping.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Verse swipe navigation ────────────────────────────────────────────────────

// ── The napping guide ────────────────────────────────────────────────────────
// He sleeps against the reader title. A fast pull that brings the hidden top
// bars back shakes the header and wakes him; he blinks, then dozes off again.
// If the bars slide away before he's back asleep, he's simply asleep again.
const RHEMA_NAP = { wakeMs: 1080, holdMs: 700, drowseMs: 2600, flickPxPerMs: 2.2 };
let _rhemaNapState = 'sleep';
let _rhemaNapTimers = [];
function _rhemaNapEl() { return document.getElementById('rhemaNapGuide'); }
function _rhemaNapReducedMotion() {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}
// Show one clip: the new layer restarts and fades in over the old one, which
// keeps its last frame while it fades out (no snap back to frame one).
function _rhemaNapTo(layer) {
  const g = _rhemaNapEl();
  if (!g) return;
  g.querySelectorAll('.rng-l').forEach(l => {
    if (l.classList.contains('rng-' + layer)) {
      l.classList.remove('play'); void l.offsetWidth; l.classList.add('play', 'vis');
    } else if (l.classList.contains('vis')) {
      l.classList.remove('vis');
      setTimeout(() => { if (!l.classList.contains('vis')) l.classList.remove('play'); }, 300);
    }
  });
}
function rhemaNapSleep() {
  _rhemaNapTimers.forEach(clearTimeout);
  _rhemaNapTimers = [];
  if (_rhemaNapState === 'sleep') return;
  _rhemaNapState = 'sleep';
  _rhemaNapTo('sleep');
}
function rhemaNapWake() {
  const g = _rhemaNapEl();
  if (!g || window.RHEMA_MV_SLOT || _rhemaNapState === 'wake' || g._poking || g.classList.contains('rng-away') || _rhemaNapReducedMotion()) return;
  g.classList.add('rng-ready');
  _rhemaNapTimers.forEach(clearTimeout);
  _rhemaNapTimers = [];
  _rhemaNapState = 'wake';
  const header = g.closest('.rhema-header');
  if (header) { header.classList.remove('rng-shake'); void header.offsetWidth; header.classList.add('rng-shake'); setTimeout(() => header.classList.remove('rng-shake'), 500); }
  _rhemaNapTo('wake');
  _rhemaNapTimers.push(setTimeout(() => {
    _rhemaNapState = 'drowse';
    _rhemaNapTo('drowse');
    _rhemaNapTimers.push(setTimeout(() => { _rhemaNapState = 'drowse-done'; rhemaNapSleep(); }, RHEMA_NAP.drowseMs));
  }, RHEMA_NAP.wakeMs + RHEMA_NAP.holdMs));
}
// Then drift back off to sleep (the drowse clip ends in the sleep loop).
function _rhemaNapDrowse() {
  const g = _rhemaNapEl();
  if (!g) return;
  g.classList.add('rng-ready');
  _rhemaNapTimers.forEach(clearTimeout);
  _rhemaNapTimers = [];
  if (_rhemaNapReducedMotion()) { _rhemaNapState = 'drowse-done'; rhemaNapSleep(); return; }
  _rhemaNapState = 'drowse';
  _rhemaNapTo('drowse');
  _rhemaNapTimers.push(setTimeout(() => { _rhemaNapState = 'drowse-done'; rhemaNapSleep(); }, RHEMA_NAP.drowseMs));
}
// Tapped: the side menu's "ouch!" jolt, then the tours.
// Tapping the guide: "What would you like to do?" (Challenge My Theology or
// App Tours) — or straight back to the challenge you're working on.
function _rhemaGuideTapped() {
  if (window.RhemaChallenge) RhemaChallenge.guideTap();
  else { openRhemaReaderPanel(); showReaderPanelSection('tours'); }
}
function rhemaNapPoke(btn) {
  const g = btn instanceof Element ? btn : _rhemaNapEl();
  if (!g || g._poking || g.classList.contains('rng-away')) return;
  g._poking = true;
  // On a study tool page: "ouch!", then back to the reader with the tours open
  // (the reader's menu sits underneath the tool pages).
  if (g.id === 'ssNapGuide') {
    const img = g.querySelector('.rng-ouch');
    if (img && !img.getAttribute('src')) img.setAttribute('src', guidePoseSrc('ouch'));
    g.classList.remove('rng-poked'); void g.offsetWidth; g.classList.add('rng-poked');
    setTimeout(() => {
      g._poking = false;
      closeStudyToolHost();
      setTimeout(() => { g.classList.remove('rng-poked'); _rhemaGuideTapped(); }, 300);
    }, 460);
    return;
  }
  _rhemaNapTimers.forEach(clearTimeout);
  _rhemaNapTimers = [];
  const img = g.querySelector('.rng-ouch');
  if (img && !img.getAttribute('src')) img.setAttribute('src', guidePoseSrc('ouch'));
  g.classList.remove('rng-poked'); void g.offsetWidth; g.classList.add('rng-poked');
  setTimeout(() => {
    g._poking = false;
    _rhemaGuideTapped();
    setTimeout(() => g.classList.remove('rng-poked'), 320);
  }, 460);
}
// The study panel is opening: he's off to hang around in there.
function _rhemaNapAway() {
  const g = _rhemaNapEl();
  if (!g) return;
  _rhemaNapTimers.forEach(clearTimeout);
  _rhemaNapTimers = [];
  _rhemaNapState = 'away';
  g.classList.remove('rng-land');
  g.classList.add('rng-away');
}
// The panel is closing: he flies from his spot in the panel back to the
// title, lands, and dozes off. `from` is his on-screen box in the panel.
function _rhemaNapReturn(from, src) {
  const g = _rhemaNapEl();
  if (!g || !g.classList.contains('rng-away')) return;
  const header = g.closest('.rhema-header');
  const land = () => {
    g.classList.add('rng-snap');
    g.classList.remove('rng-away');
    void g.offsetWidth;
    g.classList.remove('rng-snap');
    g.classList.remove('rng-land'); void g.offsetWidth; g.classList.add('rng-land');
    setTimeout(() => g.classList.remove('rng-land'), 460);
    _rhemaNapDrowse();
  };
  const visible = g.classList.contains('placed') && !g.classList.contains('no-room') && header && header.offsetParent;
  if (!visible || _rhemaNapReducedMotion()) { land(); return; }
  _rhemaNapPlace();
  const hr = header.getBoundingClientRect();
  const to = { left: hr.left + parseFloat(g.style.left || 0), top: hr.top + parseFloat(g.style.top || 0), width: g.offsetWidth, height: g.offsetHeight };
  // Not in the panel (a sub-page was open)? He comes in from the panel's edge.
  if (!from || !from.width) from = { left: window.innerWidth - 70, top: to.top + 40, width: 52, height: 64 };
  if (!src) src = guidePoseSrc('point');
  const fly = document.createElement('img');
  fly.className = 'rhema-nap-flyer';
  fly.alt = '';
  fly.src = src;
  Object.assign(fly.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' });
  document.body.appendChild(fly);
  const s = to.height / from.height;
  const dx = to.left + (to.width - from.width * s) / 2 - from.left;
  const dy = to.top - from.top;
  const anim = fly.animate([
    { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${Math.min(dy * 0.5, 0) - 46}px) scale(${(1 + s) / 2}) rotate(-12deg)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(0deg)`, opacity: 1 }
  ], { duration: 640, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
  let done = false;
  const finish = () => { if (done) return; done = true; land(); fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); setTimeout(() => fly.remove(), 180); };
  anim.onfinish = finish;
  setTimeout(finish, 900);
}

// On a study tool page: asleep against the page title (no wake-ups there).
function _ssNapPlace() {
  const g = document.getElementById('ssNapGuide');
  const title = document.getElementById('ssTitle');
  const wrap = g?.parentElement;
  if (!g || !title || !wrap || !title.offsetParent) { g?.classList.remove('placed'); return; }
  if (!g._ro && typeof ResizeObserver !== 'undefined') { g._ro = new ResizeObserver(() => _ssNapPlace()); g._ro.observe(wrap, { box: 'border-box' }); }
  const wr = wrap.getBoundingClientRect();
  const tr = title.getBoundingClientRect();
  const h = g.offsetHeight || 40;
  const w = g.offsetWidth || Math.round(h * 157 / 168);
  const left = tr.right - wr.left - 4;
  const top = tr.bottom - wr.top + 7 - h;
  g.style.left = Math.round(left) + 'px';
  g.style.top = Math.round(top) + 'px';
  g.classList.toggle('no-room', left + w > wr.width + 2);
  g.classList.add('placed');
}

// Sit just right of the title text, leaning on it; hide if the header
// buttons leave no room.
// Long references ("1 Thessalonians 5") step the title down in size until the
// whole book name and chapter fit; they are never cut off with "…".
function _rhemaFitTitle() {
  const t = document.getElementById('rhemaTitleMain');
  if (!t || !t.closest('.rhema-title-ref') || !t.offsetParent) return;
  t.style.fontSize = '';
  let size = parseFloat(getComputedStyle(t).fontSize) || 20;
  while (t.scrollWidth > t.clientWidth + 1 && size > 9) {
    size -= 0.5;
    t.style.fontSize = size + 'px';
  }
}

function _rhemaNapPlace() {
  _rhemaFitTitle();
  const g = _rhemaNapEl();
  if (!g) return;
  const header = g.closest('.rhema-header');
  // Lean on the whole reference button (text and its arrow).
  const title = document.getElementById('rhemaTitleRef') || document.getElementById('rhemaTitleMain');
  const sub = document.getElementById('rhemaTitleSub');
  const actions = header?.querySelector('.rhema-header-actions');
  if (window.RHEMA_MV_SLOT || !header || !title || !title.offsetParent) { g.classList.remove('placed'); return; }
  // Layout positions inside the header, not screen boxes: the reader opens with
  // a shrink-and-slide animation, and screen boxes taken mid-animation put him
  // too far left, on top of the title.
  const box = el => {
    let x = 0, y = 0, n = el;
    while (n && n !== header) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return n === header ? { left: x, top: y, right: x + el.offsetWidth, bottom: y + el.offsetHeight } : null;
  };
  const tr = box(title);
  if (!tr) { g.classList.remove('placed'); return; }
  const sr = (sub?.offsetParent && box(sub)) || tr;
  const h = g.offsetHeight || 44;
  const w = g.offsetWidth || Math.round(h * 157 / 168);
  // Leaning on the last letter: a few pixels over it, the rest of the word clear.
  const left = Math.max(tr.right, sr.right) - 5;
  const top = Math.max(tr.bottom, sr.bottom) + 5 - h;
  const ar = actions?.offsetParent ? box(actions) : null;
  const limit = ar ? ar.left - 2 : header.offsetWidth - 4;
  g.style.left = Math.round(left) + 'px';
  g.style.top = Math.round(top) + 'px';
  g.classList.toggle('no-room', left + w > limit);
  g.classList.add('placed');
}
function _rhemaNapInit() {
  const g = _rhemaNapEl();
  // Left in the panel when the reader closed: he's back on the title.
  if (g && g.classList.contains('rng-away') && !document.getElementById('rhemaReaderPanelOverlay')?.classList.contains('open')) {
    g.classList.add('rng-snap'); g.classList.remove('rng-away'); void g.offsetWidth; g.classList.remove('rng-snap');
    _rhemaNapState = 'away-done'; rhemaNapSleep();
  }
  if (!g || g._rhemaNapInit) { _rhemaNapPlace(); return; }
  g._rhemaNapInit = true;
  if (window.RHEMA_MV_SLOT) { g.remove(); return; }
  const header = g.closest('.rhema-header');
  if (typeof ResizeObserver !== 'undefined' && header) {
    const ro = new ResizeObserver(() => _rhemaNapPlace());
    // Border box: on a cold start the iPhone reports the notch height late, which
    // only changes the header's padding. Watching the content alone missed that,
    // and he stayed up by the clock until the app was reopened.
    ro.observe(header, { box: 'border-box' });
    header.querySelectorAll('.rhema-title-block, .rhema-header-actions, #rhemaTitleRef').forEach(el => ro.observe(el));
  }
  const block = header?.querySelector('.rhema-title-block');
  if (block && typeof MutationObserver !== 'undefined') new MutationObserver(() => _rhemaNapPlace()).observe(block, { childList: true, subtree: true, characterData: true });
  // The wake-up clips load once the reader is open, before anyone pulls.
  setTimeout(() => g.classList.add('rng-ready'), 1500);
  requestAnimationFrame(_rhemaNapPlace);
}

let _rhemaChromeHidden = false;
function _rhemaSetChromeHidden(hidden) {
  const shouldHide = !!hidden && !_rhemaVerseSheetOpen?.();
  const modal = document.getElementById('rhemaModal');
  const body = document.body;
  if (
    _rhemaChromeHidden === shouldHide &&
    modal?.classList.contains('rhema-chrome-hidden') === shouldHide &&
    body?.classList.contains('rhema-chrome-hidden') === shouldHide
  ) return;
  _rhemaChromeHidden = shouldHide;
  if (shouldHide) rhemaNapSleep();
  modal?.classList.toggle('rhema-chrome-hidden', shouldHide);
  body?.classList.toggle('rhema-chrome-hidden', shouldHide);
  updateRhemaVerseNav?.();
}

function updateRhemaVerseNav() {
  const nav    = document.getElementById('rhemaVerseNav');
  const ref    = document.getElementById('rhemaVerseRef');
  const arrows = document.querySelector('.rhema-sandbox-arrows');
  if (!nav) return;
  if (_studySandboxId) {
    // In study sandbox: hide the full bar and show floating arrow pair instead
    nav.classList.add('hidden');
    arrows?.classList.toggle('visible', !_rhemaVerseSheetOpen() && !_rhemaChromeHidden);
  } else {
    nav.classList.remove('hidden');
    arrows?.classList.remove('visible');
    if (ref && _rhemaData()) {
      const bookName = _rhemaBookName(_rhemaBook);
      ref.textContent = _rhemaIntroMode
        ? `${bookName} · Intro`
        : _rhemaFullChapter
          ? `${bookName} ${_rhemaChapter}`
          : `${bookName} ${_rhemaChapter}:${_rhemaVerse}`;
    }
  }
}

// The top chrome and verse nav overlay the scroll body, so the body needs
// constant top/bottom padding matching their heights. Measure them once and
// keep the CSS vars in sync via ResizeObserver — offsetHeight ignores the
// hide/show transform, so the padding (and the scroll geometry) stays fixed
// while the bars animate away. That constancy is the whole fix for the old
// jumpy scrolling: nothing resizes the scroll container mid-gesture anymore.
function _initRhemaChromeMetrics() {
  const slide = document.getElementById('rhemaSlide');
  if (!slide || slide._rhemaChromeMetricsInit) return;
  const chrome = document.getElementById('rhemaTopChrome');
  const nav = document.getElementById('rhemaVerseNav');
  const header = slide.querySelector('.rhema-header');
  if (!chrome && !nav) return;
  slide._rhemaChromeMetricsInit = true;
  const apply = () => {
    if (header) slide.style.setProperty('--rhema-header-h', (header.offsetHeight || 0) + 'px');
    slide.style.setProperty('--rhema-chrome-top', (chrome?.offsetHeight || 0) + 'px');
    slide.style.setProperty('--rhema-chrome-bottom', (nav?.offsetHeight || 0) + 'px');
  };
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(apply);
    if (header) ro.observe(header);
    if (chrome) ro.observe(chrome);
    if (nav) ro.observe(nav);
  }
  apply();
}

// Hide the bars on a deliberate scroll down, bring them back on a scroll up.
// The two never flip within 350ms of each other (so jitter can't flicker
// them), but a scroll that lands inside that pause is not dropped: it is
// applied as soon as the pause ends. Before, a quick up-then-down left the bars
// showing because the down scroll had already finished when the pause ran out.
function _rhemaChromeApplyScroll(area, { userDriven = false, pullSpeed = 0, fromTimer = false } = {}) {
  const dir = area._rhemaChromeDir || 0;
  const y = Math.max(0, area.scrollTop || 0);
  const max = Math.max(0, area.scrollHeight - area.clientHeight);
  if ((area._rhemaChromeTravel || 0) < 28 || !dir) return;
  if (_rhemaVerseSheetOpen?.() || y <= 18 || max < 140 || y >= max - 80) return;
  const wantHide = dir === 1 && y > 80 && !_rhemaChromeHidden && userDriven;
  const wantShow = dir === -1 && _rhemaChromeHidden;
  if (!wantHide && !wantShow) return;
  const now = Date.now();
  const wait = 350 - (now - (area._rhemaChromeToggleAt || 0));
  if (wait > 0) {
    clearTimeout(area._rhemaChromeRetry);
    area._rhemaChromeRetry = setTimeout(() => {
      const recent = performance.now() - (area._rhemaInputAt || -1e9) < 1500 || performance.now() - (area._rhemaUserScrollAt || -1e9) < 400;
      _rhemaChromeApplyScroll(area, { userDriven: recent, fromTimer: true });
    }, wait + 10);
    return;
  }
  clearTimeout(area._rhemaChromeRetry);
  area._rhemaChromeToggleAt = now;
  if (wantHide) {
    _rhemaSetChromeHidden(true);
  } else {
    _rhemaSetChromeHidden(false);
    if (!fromTimer && pullSpeed >= RHEMA_NAP.flickPxPerMs) rhemaNapWake();
    else area._rhemaNapCheckUntil = performance.now() + 180;
  }
}

function initRhemaVerseSwipe() {
  _initRhemaChromeMetrics();
  _rhemaNapInit();
  // Only attach to the verse scroll area — not the header, picker, breadcrumb,
  // highlight bar, or word-detail sheet which each have their own scroll behavior
  const area = document.querySelector('#rhemaModal .rhema-body');
  if (!area) return;
  if (!area._rhemaChromeScrollInit) {
    area._rhemaChromeScrollInit = true;
    area._rhemaLastChromeScrollTop = area.scrollTop || 0;
    // Only the reader's own finger, wheel or keys may hide the bars. Scrolls the
    // app makes itself (restoring your place on launch, jumping to a verse) must
    // never slide the reference bar away.
    const markInput = () => { area._rhemaInputAt = performance.now(); };
    ['touchstart', 'touchmove', 'wheel', 'keydown', 'pointerdown'].forEach(ev => area.addEventListener(ev, markInput, { passive: true }));
    area.addEventListener('scroll', () => {
      // Clamp against rubber-band overscroll: iOS reports scrollTop < 0 at the
      // top and > max at the bottom, and those phantom deltas used to toggle
      // the chrome bars mid-bounce.
      const max = Math.max(0, area.scrollHeight - area.clientHeight);
      const raw = area.scrollTop || 0;
      const y = Math.min(Math.max(raw, 0), max);
      const last = area._rhemaLastChromeScrollTop || 0;
      const delta = y - last;
      area._rhemaLastChromeScrollTop = y;
      // Recent positions, to tell a fast pull from a slow scroll (napping guide).
      const now0 = performance.now();
      const samples = area._rhemaNapSamples || (area._rhemaNapSamples = []);
      samples.push([now0, y]);
      while (samples.length > 1 && now0 - samples[0][0] > 120) samples.shift();
      const pullSpeed = () => { const [t0, y0] = samples[0]; return now0 - t0 > 8 ? (y0 - y) / (now0 - t0) : 0; };
      // The bars come back on the first event of a pull, before its speed is
      // known: judge it over the next few events.
      if (area._rhemaNapCheckUntil) {
        if (now0 > area._rhemaNapCheckUntil || _rhemaChromeHidden) area._rhemaNapCheckUntil = 0;
        else if (pullSpeed() >= RHEMA_NAP.flickPxPerMs) { area._rhemaNapCheckUntil = 0; rhemaNapWake(); }
      }
      if (raw < 0 || raw > max) return; // mid-bounce: never toggle chrome
      // A tour scrolling a step into view must not slide the bars away.
      if (document.querySelector('#rhemaCoachOverlay:not(.hidden), #appCoachOverlay:not(.hidden), #wsTourTip.on')) return;
      if (_rhemaVerseSheetOpen?.()) {
        _rhemaSetChromeHidden(false);
        return;
      }
      if (y <= 18) {
        if (_rhemaChromeHidden) area._rhemaNapCheckUntil = now0 + 180;
        _rhemaSetChromeHidden(false);
        return;
      }
      if (max < 140 || y >= max - 80) {
        // Almost nothing to scroll, or the end of the chapter: hiding the bars
        // there gains nothing and they're about to be needed for navigation.
        // (This used to need 3/4 of a screen of extra text, so chapters a bit
        // longer than the screen never hid the bars: it felt random.)
        return;
      }
      // Deliberate-motion gate: the bars only toggle after ~28px of travel in
      // one direction, and never twice within 350ms — single jittery events
      // (momentum tails, rubber-band edges) can't flip them.
      const dir = delta > 0 ? 1 : delta < 0 ? -1 : 0;
      if (dir === 0) return;
      if (dir !== area._rhemaChromeDir) { area._rhemaChromeDir = dir; area._rhemaChromeTravel = 0; }
      area._rhemaChromeTravel = (area._rhemaChromeTravel || 0) + Math.abs(delta);
      if (area._rhemaChromeTravel < 28) return;
      // User-driven: a recent touch/wheel, or the momentum that follows it.
      const userDriven = now0 - (area._rhemaInputAt || -1e9) < 1200 || now0 - (area._rhemaUserScrollAt || -1e9) < 250;
      if (userDriven) area._rhemaUserScrollAt = now0;
      _rhemaChromeApplyScroll(area, { userDriven, pullSpeed: pullSpeed() });
    }, { passive: true });
  }
  if (area._hSwipeInit) return;
  area._hSwipeInit = true;
  let sx = 0, sy = 0, _swipeInDiagram = false;
  area.addEventListener('touchstart', e => {
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
    _swipeInDiagram = !!e.target.closest('.rsx-diagram');
  }, { passive: true });
  area.addEventListener('touchend', e => {
    // Disable swipe navigation entirely when the syntax tree is visible
    if (_rhemaSyntaxMode || _swipeInDiagram) return;
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    // Require clearly horizontal swipe (≥45px, more horizontal than vertical)
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) rhemaNextVerse();
    else rhemaPrevVerse();
  }, { passive: true });
}

function rhemaPrevVerse() {
  if (!_rhemaData()) return;
  // On the intro page: back-swipe crosses into the previous book's end.
  if (_rhemaIntroMode) {
    const prevBook = _rhemaAdjacentBook(-1);
    if (!prevBook) return; // Genesis: nothing before its intro
    _rhemaIntroMode = false;
    _rhemaHandleBookBoundaryLayer(prevBook, _rhemaBook);
    _rhemaBook = prevBook;
    _rhemaChapter = _rhemaLastChapterOfBook(prevBook);
    _rhemaVerse = _rhemaFullChapter
      ? _rhemaFirstVerseOfChapter(prevBook, _rhemaChapter)
      : _rhemaLastVerseOfChapter(prevBook, _rhemaChapter);
    _rhemaVerseFocus = false;
    _rhemaHighlightStrongs = null;
    _rhemaAnimateChapterSwipe(-1);
    syncRhemaPicker();
    renderRhemaVerse();
    return;
  }
  const chapters = _rhemaChapterList(_rhemaBook);
  const chIdx = chapters.indexOf(String(_rhemaChapter));
  let changed = false;
  if (_rhemaFullChapter) {
    if (chIdx > 0) {
      _rhemaChapter = chapters[chIdx - 1];
      _rhemaVerse = _rhemaFirstVerseOfChapter(_rhemaBook, _rhemaChapter);
      _rhemaVerseFocus = false;
      changed = true;
    } else {
      // Chapter 1: the page behind it is this book's intro.
      _rhemaAnimateChapterSwipe(-1);
      _rhemaEnterIntroInline();
      return;
    }
  } else {
    const verses = _rhemaVerseList(_rhemaBook, _rhemaChapter);
    const idx = verses.indexOf(_rhemaVerse);
    if (idx > 0) {
      _rhemaVerse = verses[idx - 1];
      changed = true;
    } else {
      if (chIdx > 0) {
        _rhemaChapter = chapters[chIdx - 1];
        _rhemaVerse = _rhemaLastVerseOfChapter(_rhemaBook, _rhemaChapter);
        changed = true;
      } else {
        _rhemaAnimateChapterSwipe(-1);
        _rhemaEnterIntroInline();
        return;
      }
    }
  }
  if (!changed) return;
  _rhemaHighlightStrongs = null;
  _rhemaAnimateChapterSwipe(-1);
  syncRhemaPicker();
  renderRhemaVerse();
}

function rhemaNextVerse() {
  if (!_rhemaData()) return;
  // On the intro page: forward-swipe turns the page into chapter 1.
  if (_rhemaIntroMode) {
    _rhemaIntroMode = false;
    _rhemaAnimateChapterSwipe(1);
    syncRhemaPicker();
    renderRhemaVerse();
    return;
  }
  const bookBefore = _rhemaBook;
  const chapters = _rhemaChapterList(_rhemaBook);
  const chIdx = chapters.indexOf(String(_rhemaChapter));
  let changed = false;
  if (_rhemaFullChapter) {
    if (chIdx < chapters.length - 1) {
      _rhemaChapter = chapters[chIdx + 1];
      _rhemaVerse = _rhemaFirstVerseOfChapter(_rhemaBook, _rhemaChapter);
      _rhemaVerseFocus = false;
      changed = true;
    } else {
      const nextBook = _rhemaAdjacentBook(1);
      if (!nextBook) return;
      _rhemaHandleBookBoundaryLayer(nextBook, _rhemaBook);
      _rhemaBook = nextBook;
      _rhemaChapter = '1';
      _rhemaVerse = _rhemaFirstVerseOfChapter(nextBook, _rhemaChapter);
      _rhemaVerseFocus = false;
      changed = true;
    }
  } else {
    const verses = _rhemaVerseList(_rhemaBook, _rhemaChapter);
    const idx = verses.indexOf(_rhemaVerse);
    if (idx < verses.length - 1) {
      _rhemaVerse = verses[idx + 1];
      changed = true;
    } else {
      if (chIdx < chapters.length - 1) {
        _rhemaChapter = chapters[chIdx + 1];
        _rhemaVerse = _rhemaFirstVerseOfChapter(_rhemaBook, _rhemaChapter);
        changed = true;
      } else {
        const nextBook = _rhemaAdjacentBook(1);
        if (!nextBook) return;
        _rhemaHandleBookBoundaryLayer(nextBook, _rhemaBook);
        _rhemaBook = nextBook;
        _rhemaChapter = '1';
        _rhemaVerse = _rhemaFirstVerseOfChapter(nextBook, _rhemaChapter);
        changed = true;
      }
    }
  }
  if (!changed) return;
  _rhemaHighlightStrongs = null;
  _rhemaAnimateChapterSwipe(1);
  if (_rhemaBook !== bookBefore) {
    // Crossed into a new book: its intro is the first page. Position is
    // already chapter 1, so leaving the intro forward lands right there.
    syncRhemaPicker();
    renderRhemaVerse();
    _rhemaEnterIntroInline();
    return;
  }
  syncRhemaPicker();
  renderRhemaVerse();
}

// ── Cross-reference jumping ───────────────────────────────────────────────────

function jumpToRhemaVerse(book, chapter, verse, highlightStrongs) {
  _rhemaMarkJumpOrigin();
  const fromBook = _rhemaBook;
  // First jump: also record the origin verse so the trail starts from the beginning
  if (_rhemaTrail.length === 0) {
    _rhemaTrail.push({ book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse, strongs: null });
  }
  _rhemaTrail.push({ book, chapter: String(chapter), verse: String(verse), strongs: highlightStrongs || null });
  _rhemaTrailPos = _rhemaTrail.length - 1;
  _rhemaIntroMode = false;
  _rhemaBook = book;
  _rhemaChapter = String(chapter);
  _rhemaVerse = String(verse);
  if (isRhemaOTBook(book) && !isRhemaOTBook(fromBook)) _rhemaOTLayer = 'hebrew';
  _rhemaHighlightStrongs = highlightStrongs || null;
  _rhemaVerseFocus = true;
  closeRhemaSheet();
  syncRhemaPicker();
  renderRhemaVerse();
  updateRhemaBreadcrumb();
}

// Open a reference as the plain main verse in view WITHOUT adding to the
// breadcrumb history trail — used by Sermon Notes when jumping to a verse.
function snSetRhemaVerse(book, chapter, verse) {
  const fromBook = _rhemaBook;
  _rhemaTrail = [];
  _rhemaTrailPos = -1;
  _rhemaIntroMode = false;
  _rhemaBook = book;
  _rhemaChapter = String(chapter);
  _rhemaVerse = String(verse);
  if (typeof isRhemaOTBook === 'function' && isRhemaOTBook(book) && !isRhemaOTBook(fromBook)) _rhemaOTLayer = 'hebrew';
  _rhemaFullChapter = false;
  _rhemaVerseFocus = true;
  _rhemaHighlightStrongs = null;
  if (typeof closeRhemaSheet === 'function') closeRhemaSheet();
  syncRhemaPicker();
  renderRhemaVerse();
  updateRhemaBreadcrumb();
}

function updateRhemaBreadcrumb() {
  const el = document.getElementById('rhemaBreadcrumb');
  if (!el) return;
  // Replaced by the "Back to …" pill (_rhemaSyncReturnPill).
  el.classList.add('hidden');
  return;
  if (_rhemaTrail.length === 0) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');

  const items = _rhemaTrail.map((h, i) => {
    const abbr = RHEMA_BOOK_ABBR[h.book] || h.book;
    const isActive = i === _rhemaTrailPos;
    const cls = isActive
      ? 'rhema-breadcrumb-current rhema-breadcrumb-active'
      : 'rhema-breadcrumb-item';
    return isActive
      ? `<span class="${cls}">${abbr} ${h.chapter}:${h.verse}</span>`
      : `<span class="${cls}" onclick="rhemaJumpHistory(${i})">${abbr} ${h.chapter}:${h.verse}</span>`;
  });
  if (_rhemaTrailPos === -1) {
    const curAbbr = RHEMA_BOOK_ABBR[_rhemaBook] || _rhemaBook;
    items.push(`<span class="rhema-breadcrumb-current rhema-breadcrumb-active">${curAbbr} ${_rhemaChapter}:${_rhemaVerse}</span>`);
  }

  el.innerHTML =
    `<div class="rhema-breadcrumb-scroll">${items.join('<span class="rhema-breadcrumb-arrow"> › </span>')}</div>` +
    `<button class="rhema-breadcrumb-clear" onclick="rhemaClearHistory()">✕ Clear</button>`;

  // Scroll to show the active/current item
  requestAnimationFrame(() => {
    const scroll = el.querySelector('.rhema-breadcrumb-scroll');
    if (scroll) scroll.scrollLeft = scroll.scrollWidth;
  });
}

function rhemaJumpHistory(idx) {
  const target = _rhemaTrail[idx];
  if (!target) return;
  _rhemaTrailPos = idx;
  _rhemaIntroMode = false;
  _rhemaBook = target.book;
  _rhemaChapter = target.chapter;
  _rhemaVerse = target.verse;
  _rhemaHighlightStrongs = target.strongs || null;
  closeRhemaSheet();
  syncRhemaPicker();
  renderRhemaVerse();
  updateRhemaBreadcrumb();
}

function rhemaClearHistory() {
  _rhemaTrail = [];
  _rhemaTrailPos = -1;
  _rhemaHighlightStrongs = null;
  updateRhemaBreadcrumb();
}
