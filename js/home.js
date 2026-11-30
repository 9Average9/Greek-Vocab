// Home: the instant-open chapter snapshot, the verse language flip, and fitting Home to every phone size.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Instant-open chapter snapshot ──────────────────────────────────────────
// The heavy scripture data takes a moment to parse on a cold start. To make the
// reader open (near-)instantly, we keep a snapshot of the last full-chapter view
// (the already-rendered English + original panes) and repaint it immediately on
// the next open, before any data loads. The live, interactive render then quietly
// replaces it — same markup, so the swap is seamless.
function _rhemaCaptureChapterSnapshot() {
  try {
    if (_studySandboxId || _rhemaSyntaxMode || _rhemaIntroMode) return;
    if (!_rhemaFullChapter || !_rhemaShowEnglish) return;
    const eng = document.getElementById('rhemaEnglishDisplay');
    const grk = document.getElementById('rhemaVerseDisplay');
    if (!eng || !eng.innerHTML) return;
    const snap = {
      v: APP_VERSION,
      book: _rhemaBook, chapter: String(_rhemaChapter),
      eCls: eng.className, eHtml: eng.innerHTML,
      gCls: grk ? grk.className : '', gHtml: grk ? grk.innerHTML : '',
    };
    localStorage.setItem('rhemaChapterSnap', JSON.stringify(snap));
  } catch {}
}
function _rhemaPaintChapterSnapshot(book, chapter) {
  try {
    const raw = localStorage.getItem('rhemaChapterSnap');
    if (!raw) return false;
    const snap = JSON.parse(raw);
    if (snap.v !== APP_VERSION || snap.book !== book || String(snap.chapter) !== String(chapter)) return false;
    const eng = document.getElementById('rhemaEnglishDisplay');
    const grk = document.getElementById('rhemaVerseDisplay');
    const loading = document.getElementById('rhemaLoadingMsg');
    if (!eng || !snap.eHtml) return false;
    eng.className = snap.eCls || 'rhema-english-display';
    eng.classList.remove('hidden');
    eng.innerHTML = snap.eHtml;
    if (grk) { grk.className = snap.gCls || 'rhema-verse-display'; grk.innerHTML = snap.gHtml || ''; }
    if (loading) loading.style.display = 'none';
    return true;
  } catch { return false; }
}

function _updateHomeContinueCard() {
  const savedRaw = localStorage.getItem('rhemaLastPos');
  const card = document.getElementById('homeContinueCard');
  const empty = document.getElementById('homeContinueEmpty');
  if (!card || !empty) return;
  if (!savedRaw) {
    card.style.display = 'none';
    empty.style.display = 'flex';
    return;
  }
  try {
    const pos = JSON.parse(savedRaw);
    const bookName = RHEMA_BOOK_ABBR?.[pos.book] || pos.book || 'NT';
    const passageText = `${bookName} ${pos.chapter}:${pos.verse}`;
    const passageEl = document.getElementById('hccPassage');
    if (passageEl) passageEl.textContent = passageText;
    const snippetEl = document.getElementById('hccSnippet');
    if (snippetEl) {
      const hasCurrentEnglish = pos.translation === 'MSB' || pos.translation === 'BSB';
      snippetEl.textContent = hasCurrentEnglish ? (pos.snippet || '') : (pos.greek || '');
    }
    const desktopPassage = document.getElementById('desktopRhemaPassage');
    const desktopSnippet = document.getElementById('desktopRhemaSnippet');
    if (desktopPassage) desktopPassage.textContent = passageText;
    if (desktopSnippet) {
      const hasCurrentEnglish = pos.translation === 'MSB' || pos.translation === 'BSB';
      desktopSnippet.textContent = hasCurrentEnglish ? (pos.snippet || pos.greek || '') : (pos.greek || pos.snippet || '');
    }
    card.style.display = '';
    empty.style.display = 'none';
  } catch {
    card.style.display = 'none';
    empty.style.display = 'flex';
  }
}

function resumeRhema() {
  _rhemaReadMode = false; // Study is the only mode now.
  // First-time / no history → Genesis 1:1.
  _rhemaBook = 'GEN'; _rhemaChapter = '1'; _rhemaVerse = '1';
  const savedRaw = localStorage.getItem('rhemaLastPos');
  if (savedRaw) {
    try {
      const pos = JSON.parse(savedRaw);
      _rhemaBook = pos.book || 'GEN';
      _rhemaChapter = pos.chapter || '1';
      _rhemaVerse = pos.verse || '1';
      _rhemaTextMode = pos.textMode === 'critical' ? 'critical' : 'majority';
      if (pos.englishVersion) {
        _rhemaEnglishMode = pos.englishVersion === 'BSB' ? 'BSB' : 'MSB';
        localStorage.setItem('rhemaEnglishVersion', _rhemaEnglishMode);
      }
    } catch {}
  }
  showRhema();
}

// ── Home verse / snippet language-flip ────────────────────────────────────────

let _homeFlipTimer = null;
let _homeFlipIsGreek = false;
let _homeFlipEnVerse = '';
let _homeFlipEnSnippet = '';
let _homeFlipPausedForCoach = false;

function _startHomeFlip() {
  clearInterval(_homeFlipTimer);
  _homeFlipIsGreek = false;
  if (_homeFlipPausedForCoach) return;
  const doy = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  _homeFlipEnVerse = HOME_VERSES[doy % HOME_VERSES.length].text;
  try { _homeFlipEnSnippet = JSON.parse(localStorage.getItem('rhemaLastPos') || '{}').snippet || ''; } catch { _homeFlipEnSnippet = ''; }
  _homeFlipTimer = setInterval(_doHomeFlip, 15000);
}

function _stopHomeFlip() {
  clearInterval(_homeFlipTimer);
  _homeFlipTimer = null;
  if (_homeFlipIsGreek) {
    const vt = document.getElementById('homeVerseText');
    if (vt && _homeFlipEnVerse) vt.textContent = _homeFlipEnVerse;
    const sn = document.getElementById('hccSnippet');
    if (sn && _homeFlipEnSnippet) sn.textContent = _homeFlipEnSnippet;
    _homeFlipIsGreek = false;
  }
}

function _pauseHomeFlipForCoach() {
  _homeFlipPausedForCoach = true;
  _stopHomeFlip();
}

function _resumeHomeFlipAfterCoach() {
  if (!_homeFlipPausedForCoach) return;
  _homeFlipPausedForCoach = false;
  if (document.getElementById('homeScreen')?.classList.contains('active')) {
    _startHomeFlip();
  }
}

function _doHomeFlip() {
  if (!document.getElementById('homeScreen')?.classList.contains('active')) {
    _stopHomeFlip();
    return;
  }
  _homeFlipIsGreek = !_homeFlipIsGreek;

  const doy = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const verse = HOME_VERSES[doy % HOME_VERSES.length];

  const vt = document.getElementById('homeVerseText');
  if (vt) {
    const text = _homeFlipIsGreek ? verse.greek : _homeFlipEnVerse;
    if (text) _morphTextEl(vt, text, 30);
  }

  const sn = document.getElementById('hccSnippet');
  if (sn) {
    let snText = _homeFlipEnSnippet;
    if (_homeFlipIsGreek) {
      try { snText = JSON.parse(localStorage.getItem('rhemaLastPos') || '{}').greek || ''; } catch { snText = ''; }
    }
    if (snText) _morphTextEl(sn, snText, 55);
  }
}

function _morphTextEl(el, toText, staggerMs) {
  const existingSpans = [...el.querySelectorAll('.hv-ch')];
  const fromChars = existingSpans.length
    ? existingSpans.map(s => s.dataset.c || s.textContent.replace(' ', ' '))
    : [...(el.textContent || '')];

  if (!existingSpans.length) {
    el.innerHTML = fromChars.map(c => {
      const safe = c === '"' ? '&quot;' : c === "'" ? '&#39;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : c;
      return `<span class="hv-ch" data-c="${safe}">${c === ' ' ? ' ' : safe}</span>`;
    }).join('');
  }

  const spans = [...el.querySelectorAll('.hv-ch')];
  const toChars = [...toText];
  const maxLen = Math.max(spans.length, toChars.length);

  for (let i = 0; i < maxLen; i++) {
    const delay = i * staggerMs;
    if (i < spans.length && i < toChars.length) {
      const span = spans[i], nc = toChars[i];
      span.dataset.c = nc;
      if (span.textContent.replace(' ', ' ') !== nc) _animChar(span, nc, delay);
    } else if (i >= spans.length) {
      const nc = toChars[i];
      const span = document.createElement('span');
      span.className = 'hv-ch';
      span.dataset.c = nc;
      span.style.cssText = 'transform:scale(0);opacity:0';
      span.textContent = nc === ' ' ? ' ' : nc;
      el.appendChild(span);
      setTimeout(() => {
        span.style.cssText = '';
        span.classList.add('hv-ch--enter');
        span.addEventListener('animationend', () => span.classList.remove('hv-ch--enter'), { once: true });
      }, delay);
    } else {
      const span = spans[i];
      setTimeout(() => {
        span.classList.add('hv-ch--exit');
        span.addEventListener('animationend', () => { if (span.parentNode) span.remove(); }, { once: true });
      }, delay);
    }
  }
}

function _animChar(span, newCh, delay) {
  setTimeout(() => {
    span.classList.add('hv-ch--out');
    span.addEventListener('animationend', () => {
      span.textContent = newCh === ' ' ? ' ' : newCh;
      span.classList.remove('hv-ch--out');
      span.classList.add('hv-ch--in');
      span.addEventListener('animationend', () => span.classList.remove('hv-ch--in'), { once: true });
    }, { once: true });
  }, delay);
}

function openHomeSettings() {
  hideBottomNav();
  showSettings();
}

// Settings live on the You screen now (sections that open sheets); the old
// entry points open You and scroll to them.
function showSettings() {
  showNavPage('profile');
  requestAnimationFrame(() => document.getElementById('youSettingsTop')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  updateLessonModeSettingsUI();
  updateHighContrastSettingsUI();
  updateMatchHomeThemeSettingsUI();
  updateToolsMatchThemeSettingsUI();
}

function resetTestData() {
  const confirmed = confirm(
    "Are you sure?\n\nThis will permanently reset all test scores, progress stats, weak-word tracking, and known words. This cannot be undone."
  );

  if (!confirmed) return;

  localStorage.removeItem("greekVocabStats");
  localStorage.removeItem("greekParadigmStats");
  localStorage.removeItem("knownWords");

  knownWords = [];

  alert("Test data and known words have been reset.");
  showHome();
}
function toggleDarkMode() {
  const isDark = document.getElementById("darkModeToggle").checked;
  localStorage.setItem("darkMode", isDark ? "true" : "false");

  // Legacy migration: older builds forced appTheme to "midnight" for dark mode.
  // If the user turns dark off while still on that forced theme, fall back to a
  // light default so "Dark Mode off" actually looks light.
  if (!isDark && localStorage.getItem("appTheme") === "midnight") {
    localStorage.setItem("appTheme", "royal");
  }

  // Keep the user's chosen color theme; darkening is handled by applyAppTheme.
  applyAppTheme(localStorage.getItem("appTheme") || "royal");
  syncUserData();
}

// ── Home: same layout on every phone size ────────────────────────────────────
// The greeting and cards above the Tools row are fixed sizes, so on a tall
// phone (Plus / Pro Max) the row ended far above the nav bar, and on a short one
// it ran under it. After layout, measure the room between the Tools row and the
// nav bar and size things so the gap matches a 16 Pro's: the Habit Builder and
// Journey Maps cards grow taller first (up to 40px each), the Tools tiles take
// the rest (mostly taller, a little wider, so the next tile still peeks in).
const HOME_FIT_GAP = 28;       // px between the Tools row and the nav bar
const HOME_FIT_CARD_MAX = 56;  // most each card grows
let _homeFitBusy = false;
// Where an element sits with no animation transforms applied (Home's entrance
// animations slide and scale things; measuring mid-animation gave fake gaps).
function _homeLayoutTop(el) {
  let y = 0;
  for (let e = el; e; e = e.offsetParent) y += e.offsetTop - (e !== el && e.scrollTop ? e.scrollTop : 0);
  return y;
}
function navTop0(nav) { return nav.offsetTop || (window.innerHeight - nav.offsetHeight - (parseFloat(getComputedStyle(nav).bottom) || 0)); }
function _homeFitMeasure(home, grid, nav, cards) {
  // Grid layout: the gap is under the last visible row, not the first tile.
  const shown = [...grid.querySelectorAll('.home-action-tile')].filter(t => t.offsetParent !== null);
  const tile = grid.classList.contains('tools-grid') ? shown[shown.length - 1] : grid.querySelector('.home-action-tile');
  const navTop = nav.offsetTop || (window.innerHeight - nav.offsetHeight - (parseFloat(getComputedStyle(nav).bottom) || 0));
  return { tile, tileH: tile.offsetHeight, tileW: tile.offsetWidth, gap: navTop - (_homeLayoutTop(tile) + tile.offsetHeight) };
}
function fitHomeLayout() {
  if (_homeFitBusy) return;
  // Typing in Home's search: the keyboard shrinks the view; don't refit to it.
  if (document.documentElement.classList.contains('kb-open')) return;
  const home = document.getElementById('homeScreen');
  const grid = home?.querySelector('.home-actions-grid');
  const nav = document.getElementById('bottomNav');
  if (!home || !grid || !home.classList.contains('active') || !nav) return;
  if (!nav.offsetHeight || getComputedStyle(nav).display === 'none') return;
  // Coming back to Home with nothing changed (same screen size, same cards):
  // keep the sizes it already has rather than re-measuring and nudging them.
  if (_homeFitSig && _homeFitSignature(home) === _homeFitSig) return;
  _homeFitBusy = true;
  try {
    const swipe = home.querySelector('.home-swipe-track');
    const slides = swipe ? [...swipe.querySelectorAll('.home-swipe-slide')] : [];
    const cards = [home.querySelector('.home-habit-widget'), swipe || home.querySelector('.home-journey-widget')].filter(Boolean);
    slides.forEach(c => { c.style.removeProperty('min-height'); c.classList.remove('hw-fit'); });
    // Back to the natural layout to measure it. (The sizes live on #homeScreen,
    // not the row: an older rule zeroes the height of Home's last child when it
    // has an inline style.)
    grid.classList.remove('ht-fit', 'tg-one-row');
    ['--ht-col', '--ht-h', '--ht-icon', '--ht-art', '--ht-title', '--ht-sub', '--tg-img', '--hh-space'].forEach(k => home.style.removeProperty(k));
    cards.forEach(c => { c.style.removeProperty('min-height'); c.classList.remove('hw-fit'); });
    const m = _homeFitMeasure(home, grid, nav, cards);
    if (!m.tile || !m.tileH) return;
    const extra = m.gap - HOME_FIT_GAP;
    if (Math.abs(extra) < 4) return;
    let toolsGrow = extra;
    // Header picture on: the room under the greeting (where the picture shows,
    // 92px by default) gives way first when space is short; on short phones the
    // tools drop to one row. Cards keep their set heights.
    if (grid.classList.contains('tools-grid') && home.classList.contains('home-hero-on')) {
      const BASE = 92, MIN = 10;
      if (extra >= 0) {
        if (extra > 6) {
          const img = m.tile.querySelector('.qa-img');
          const cur = img ? img.offsetHeight : 50;
          home.style.setProperty('--tg-img', `${Math.min(60, Math.round(cur + extra / 2))}px`);
        }
        return;
      }
      let space = Math.max(MIN, BASE + extra);
      home.style.setProperty('--hh-space', `${space}px`);
      if (BASE + extra < MIN || window.innerHeight <= 720) {
        grid.classList.add('tg-one-row');
        const again = _homeFitMeasure(home, grid, nav, cards);
        space = Math.max(MIN, Math.min(BASE, space + (again.gap - HOME_FIT_GAP)));
        home.style.setProperty('--hh-space', `${space}px`);
      }
      return;
    }
    if (extra > 0 && cards.length) {
      const perCard = Math.min(HOME_FIT_CARD_MAX, Math.round(extra * (grid.classList.contains('tools-grid') ? 0.8 : 0.65) / cards.length));
      cards.forEach(c => {
        if (c === swipe) {
          const h = Math.max(...slides.filter(x => !x.classList.contains('hidden')).map(x => x.offsetHeight), 0);
          slides.forEach(x => { x.style.minHeight = `${h + perCard}px`; x.classList.add('hw-fit'); });
        } else { c.style.minHeight = `${c.offsetHeight + perCard}px`; c.classList.add('hw-fit'); }
      });
      toolsGrow = extra - perCard * cards.length;
    }
    // The tools grid keeps its natural tile size (only the cards above grow);
    // when space is short, its pictures shrink a little (never below 42px) so
    // both rows can sit above the bar.
    if (grid.classList.contains('tools-grid')) {
      if (extra < 0) {
        const img = m.tile.querySelector('.qa-img');
        const cur = img ? img.offsetHeight : 56;
        const rows = Math.max(1, Math.ceil([...grid.children].filter(t => t.offsetParent !== null).length / 3));
        const want = Math.round(cur + extra / rows);
        // Smaller phones: rather than squeezing the pictures, show one row of
        // three (the rest are a tap away in View All).
        if (want < 46) {
          grid.classList.add('tg-one-row');
          // Still short with one row: shrink its pictures a little (min 40px).
          const one = [...grid.querySelectorAll('.home-action-tile')].filter(t => t.offsetParent !== null).pop();
          const over = navTop0(nav) - (_homeLayoutTop(one) + one.offsetHeight) - HOME_FIT_GAP;
          if (over < 0) home.style.setProperty('--tg-img', `${Math.max(40, Math.round(cur + over))}px`);
        }
        else home.style.setProperty('--tg-img', `${want}px`);
      } else if (toolsGrow > 6) {
        // Room to spare: let the pictures grow a little (up to 72px).
        const img = m.tile.querySelector('.qa-img');
        const cur = img ? img.offsetHeight : 56;
        home.style.setProperty('--tg-img', `${Math.min(72, Math.round(cur + toolsGrow / 2))}px`);
      }
      return;
    }
    const sH = Math.max(0.82, Math.min(1.5, (m.tileH + toolsGrow) / m.tileH));
    const sW = sH >= 1 ? 1 + (sH - 1) * 0.55 : sH;
    const tile = m.tile;
    const icon = tile.querySelector('.hat-icon');
    const iconH = icon ? icon.offsetHeight : m.tileH * 0.55;
    const cs = getComputedStyle(tile);
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const col = m.tileW * sW;
    const iconNew = iconH * (1 + (sH - 1) * 0.8);
    const title = tile.querySelector('.hat-text strong'), sub = tile.querySelector('.hat-text small');
    home.style.setProperty('--ht-col', `${col.toFixed(1)}px`);
    home.style.setProperty('--ht-h', `${(m.tileH * sH).toFixed(1)}px`);
    home.style.setProperty('--ht-icon', `${iconNew.toFixed(1)}px`);
    home.style.setProperty('--ht-art', `${(Math.min(iconNew, col - padX) * 0.94).toFixed(1)}px`);
    if (title) home.style.setProperty('--ht-title', `${(parseFloat(getComputedStyle(title).fontSize) * sW).toFixed(2)}px`);
    if (sub) home.style.setProperty('--ht-sub', `${(parseFloat(getComputedStyle(sub).fontSize) * sW).toFixed(2)}px`);
    grid.classList.add('ht-fit');
    // Land exactly on the gap: the tiles' height moves the row's bottom 1:1.
    const after = _homeFitMeasure(home, grid, nav, cards);
    const fix = after.gap - HOME_FIT_GAP;
    if (fix < -2) {
      // Short screens: the artwork gives up the height (text stays readable).
      const iconFit = Math.max(64, iconNew + fix);
      home.style.setProperty('--ht-icon', `${iconFit.toFixed(1)}px`);
      home.style.setProperty('--ht-art', `${(Math.min(iconFit, col - padX) * 0.94).toFixed(1)}px`);
      home.style.setProperty('--ht-h', `${Math.max(120, after.tileH + fix).toFixed(1)}px`);
    } else if (fix > 2) {
      home.style.setProperty('--ht-h', `${(after.tileH + fix).toFixed(1)}px`);
    }
  } finally {
    _homeFitBusy = false;
    _saveHomeFitSnapshot();
    _homeFitSig = _homeFitSignature(home);
  }
}
let _homeFitSig = '';
function _homeFitSignature(home) {
  const h = el => (el ? `${el.offsetHeight}:${(el.textContent || '').length}` : '-');
  const swipe = home.querySelector('.home-swipe-track');
  const slide = swipe ? [...swipe.querySelectorAll('.home-swipe-slide')].filter(x => !x.classList.contains('hidden')).map(x => x.className).join(',') : '';
  return [window.innerWidth, window.innerHeight, home.classList.contains('home-hero-on') ? 1 : 0,
    h(home.querySelector('.hhw-main')), h(home.querySelector('.hjw-main')), h(home.querySelector('.home-greeting-wrap')),
    slide, home.querySelectorAll('.home-actions-grid .home-action-tile').length].join('|');
}

// Remember Home's fitted sizes so the next visit (or the next launch) starts at
// them, instead of showing the tools at full size and then shrinking them.
const HOME_FIT_VARS = ['--ht-col', '--ht-h', '--ht-icon', '--ht-art', '--ht-title', '--ht-sub', '--tg-img', '--hh-space'];
function _homeFitKey() {
  const home = document.getElementById('homeScreen');
  return `${window.innerWidth}x${window.innerHeight}|${home?.classList.contains('home-hero-on') ? 1 : 0}`;
}
function _saveHomeFitSnapshot() {
  try {
    const home = document.getElementById('homeScreen');
    const grid = home?.querySelector('.home-actions-grid');
    if (!home || !grid || !home.classList.contains('active')) return;
    _homeFitSnapshotUsed = true; // a real fit has run; it owns the sizes now
    const vars = {};
    HOME_FIT_VARS.forEach(k => { const v = home.style.getPropertyValue(k); if (v) vars[k] = v; });
    const cls = ['ht-fit', 'tg-one-row'].filter(c => grid.classList.contains(c));
    localStorage.setItem('homeFitSnapshotV1', JSON.stringify({ key: _homeFitKey(), vars, cls }));
  } catch {}
}
let _homeFitSnapshotUsed = false;
function _applyHomeFitSnapshot() {
  if (_homeFitSnapshotUsed) return;
  try {
    const snap = JSON.parse(localStorage.getItem('homeFitSnapshotV1') || 'null');
    const home = document.getElementById('homeScreen');
    const grid = home?.querySelector('.home-actions-grid');
    if (!snap || !home || !grid || snap.key !== _homeFitKey()) return;
    Object.entries(snap.vars || {}).forEach(([k, v]) => home.style.setProperty(k, v));
    (snap.cls || []).forEach(c => grid.classList.add(c));
    _homeFitSnapshotUsed = true;
  } catch {}
}
let _homeFitTimer = 0;
function scheduleHomeFit() {
  _applyHomeFitSnapshot();
  clearTimeout(_homeFitTimer);
  _homeFitTimer = setTimeout(() => {
    // Let entrance animations (Home, nav bar) finish first.
    const els = [document.getElementById('homeScreen'), document.getElementById('bottomNav')].filter(Boolean);
    const anims = els.flatMap(el => (el.getAnimations ? el.getAnimations({ subtree: true }) : []))
      .filter(a => a.playState === 'running' && a.effect?.getTiming?.().iterations !== Infinity);
    const done = Promise.race([Promise.all(anims.map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 1500))]);
    done.then(() => requestAnimationFrame(fitHomeLayout));
  }, 60);
}

function initHomeQuickActionCarousel() {
  const row = document.querySelector('#homeScreen .home-actions-grid');
  if (!row || row.dataset.carouselReady === '1') return;
  row.dataset.carouselReady = '1';
  row.classList.remove('home-actions-bounce-left', 'home-actions-bounce-right');
}
