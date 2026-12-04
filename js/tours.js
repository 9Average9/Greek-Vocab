// Tours: the tool wheel, the guide mascot, tour placement and the coach-mark tours.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Tool Wheel ────────────────────────────────────────────────────────────────

function openRhemaWheel() {
  const overlay = document.getElementById('rhemaWheelOverlay');
  if (!overlay) return;
  document.querySelector('.rhema-sandbox-arrows')?.classList.remove('visible');
  _syncWheelState();
  _updateCopyVerseLabel();
  overlay.style.display = 'flex';
  requestAnimationFrame(() => overlay.classList.add('open'));
}

function closeRhemaWheel() {
  const overlay = document.getElementById('rhemaWheelOverlay');
  if (!overlay) return;
  overlay.classList.remove('open');
  setTimeout(() => { if (!overlay.classList.contains('open')) overlay.style.display = 'none'; }, 300);
  if (_studySandboxId) document.querySelector('.rhema-sandbox-arrows')?.classList.add('visible');
}

function toggleRhemaWheel() {
  const overlay = document.getElementById('rhemaWheelOverlay');
  if (!overlay) return;
  overlay.classList.contains('open') ? closeRhemaWheel() : openRhemaWheel();
}

function toggleWheelTool(tool) {
  if (tool === 'syntax') {
    if (_rhemaFullChapter) {
      const btn = document.getElementById('wheelItemSyntax');
      if (btn) { btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 500); }
      showRhemaVariant('Syntax', 'Switch to verse-only mode before opening a syntax tree.');
      return;
    }
    _rhemaSyntaxMode = !_rhemaSyntaxMode;
    _syncWheelBtn('syntax', _rhemaSyntaxMode);
    _syncToolWandIndicator();
    renderRhemaVerse();
    if (_rhemaSyntaxMode) {
      closeRhemaWheel();
      setTimeout(() => startRhemaSyntaxCoach(), 360); // wait for wheel close animation
    }
  } else if (tool === 'highlight') {
    toggleRhemaHighlightBar();
    _syncToolWandIndicator();
  } else if (tool === 'flow') {
    toggleRhemaFlowCompass();
    closeRhemaWheel();
  } else if (tool === 'greek-only') {
    toggleRhemaMode();
  } else if (tool === 'wordlibrary') {
    closeRhemaWheel();
    setTimeout(() => openWordLibrary(), 200);
  } else if (tool === 'critical') {
    toggleRhemaTextMode();
  } else if (tool === 'lxx') {
    if (!isRhemaOTBook(_rhemaBook)) {
      toggleRhemaChapterMode();
      closeRhemaWheel();
      return;
    }
    setRhemaOTLayer(_rhemaOTLayer === 'lxx' ? 'hebrew' : 'lxx');
    closeRhemaWheel();
  }
}

function _syncWheelBtn(tool, active) {
  const ids = { syntax: 'wheelItemSyntax', 'greek-only': 'wheelItemGreek', highlight: 'wheelItemHighlight', flow: 'wheelItemFlow', critical: 'wheelItemCritical', lxx: 'wheelItemLxx' };
  document.getElementById(ids[tool])?.classList.toggle('active', active);
}

function _syncRhemaTextModeBtn() {
  const btn = document.getElementById('wheelItemCritical');
  if (!btn) return;
  const label = btn.querySelector('.rwi-label');
  if (label) label.textContent = _rhemaTextMode === 'critical' ? 'Majority Text' : 'Critical Text';
  btn.classList.toggle('active', _rhemaTextMode === 'critical');
  btn.classList.toggle('disabled', !isRhemaNTBook(_rhemaBook));
}

function _syncRhemaLxxBtn() {
  const btn = document.getElementById('wheelItemLxx');
  if (!btn) return;
  const isOT = isRhemaOTBook(_rhemaBook);
  const icon = btn.querySelector('.material-symbols-outlined');
  const label = btn.querySelector('.rwi-label');
  if (icon) icon.textContent = isOT ? 'language' : (_rhemaFullChapter ? 'article' : 'short_text');
  if (label) label.textContent = isOT ? 'LXX' : (_rhemaFullChapter ? 'Chapter' : 'Verse');
  btn.classList.remove('hidden');
  btn.classList.remove('disabled');
  btn.classList.toggle('active', isOT ? _rhemaOTLayer === 'lxx' : _rhemaFullChapter);
  btn.title = isOT
    ? 'Swap Old Testament original-language layer between Hebrew and Septuagint Greek'
    : (_rhemaFullChapter ? 'Full chapter is on. Tap for verse-only mode.' : 'Verse-only mode is on. Tap for full chapter.');
}

function _syncRhemaGreekOnlyBtn() {
  const btn = document.getElementById('wheelItemGreek');
  if (!btn) return;
  const isHebrew = isRhemaOTBook(_rhemaBook) && getCurrentOriginalLanguageLayer() === 'hebrew';
  const label = btn.querySelector('.rwi-label');
  if (label) label.textContent = isHebrew ? 'Hebrew Only' : 'Greek Only';
  btn.classList.toggle('active', _rhemaGreekOnly);
}

function _syncRhemaSyntaxBtn() {
  const btn = document.getElementById('wheelItemSyntax');
  if (!btn) return;
  const disabled = _rhemaFullChapter;
  btn.classList.toggle('disabled', disabled);
  btn.title = _rhemaFullChapter ? 'Switch to verse-only mode before opening syntax' : '';
}

function _syncWheelState() {
  _syncWheelBtn('syntax', _rhemaSyntaxMode);
  _syncWheelBtn('greek-only', _rhemaGreekOnly);
  _syncWheelBtn('highlight', _rhemaHighlightBarOn);
  _syncWheelBtn('flow', _rhemaFlowOn);
  _syncWheelBtn('critical', _rhemaTextMode === 'critical');
  _syncWheelBtn('lxx', isRhemaOTBook(_rhemaBook) && _rhemaOTLayer === 'lxx');
  _syncRhemaTextModeBtn();
  _syncRhemaLxxBtn();
  _syncRhemaGreekOnlyBtn();
  _syncRhemaSyntaxBtn();
  document.getElementById('wheelItemXref')?.classList.toggle('active', _rhemaCrossRefMode);
}

function _syncToolWandIndicator() {
  const hasActive = _rhemaSyntaxMode || _rhemaGreekOnly || _rhemaHighlightBarOn || _rhemaFlowOn || _rhemaTextMode === 'critical' || (isRhemaOTBook(_rhemaBook) && _rhemaOTLayer === 'lxx');
  document.getElementById('rhemaToolBtn')?.classList.toggle('has-active', hasActive);
}

// ── Tour guide mascot ─────────────────────────────────────────────────────────
// Every guided tour is narrated by the Rhēma guide: he perches above the tour
// card (which becomes his speech bubble), pops in at the start, hops on each
// step, floats while you read, and cheers on the last step. The cards scroll
// internally (and would clip him), so he lives beside the card in the tour's
// overlay and follows the card's position as it moves.
const COACH_GUIDE_W = 96;
const COACH_GUIDE_H = Math.round(COACH_GUIDE_W * 371 / 480);
const COACH_GUIDE_ROOM = COACH_GUIDE_H + 8;   // headroom a card needs above it
// On short or narrow phones he shrinks (CSS matches this media query) so the
// card + guide still fit next to what they point at.
const COACH_GUIDE_SMALL_MQ = '(max-height: 640px), (max-width: 340px)';
function coachGuideSmall() { return !!window.matchMedia?.(COACH_GUIDE_SMALL_MQ).matches; }
function coachGuideRoom() { return coachGuideSmall() ? Math.round(70 * 371 / 480) + 6 : COACH_GUIDE_ROOM; }
function coachGuideWidth() { return coachGuideSmall() ? 70 : COACH_GUIDE_W; }
// His poses (assets/mascot/guide-<pose>.webp). 'point' is the original
// two-layer figure (body + twinkling sparkle); the rest are single images.
// Height ÷ width of each pose image, for sizing him to fit a spot.
const GUIDE_POSES = { point: 371 / 480, wow: 0.92, cheer: 0.87, thumbs: 1.057, inspect: 1.087, think: 1.12, ouch: 1.133, peek: 1.503, lean: 1.43 };
function guidePoseSrc(pose) { return pose === 'point' ? 'assets/mascot/guide-body.webp' : `assets/mascot/guide-${pose}.webp`; }
let _guidePosesPreloaded = false;
function _guidePreloadPoses() {
  if (_guidePosesPreloaded) return;
  _guidePosesPreloaded = true;
  Object.keys(GUIDE_POSES).forEach(p => { if (p !== 'point') { const i = new Image(); i.decoding = 'async'; i.src = guidePoseSrc(p); } });
}
// Which pose fits a tour step: an explicit step.pose, else excited on the
// first step, celebrating on the last, and his classic pose in between.
function coachPoseFor(step, idx, total) {
  if (step && step.pose) return step.pose;
  if (idx === 0) return 'wow';
  if (idx === total - 1) return 'cheer';
  return 'point';
}
function _coachGuideEl(host) {
  let g = host.querySelector(':scope > .coach-guide');
  if (!g) {
    g = document.createElement('div');
    g.className = 'coach-guide';
    g.setAttribute('aria-hidden', 'true');
    if (host === document.body) g.classList.add('coach-guide-fixed');
    g.innerHTML = `<div class="coach-guide-fig"><div class="coach-guide-bob">
        <img class="coach-guide-body" src="assets/mascot/guide-body.webp" alt="" draggable="false" decoding="async">
        <img class="coach-guide-spark" src="assets/mascot/guide-spark.webp" alt="" draggable="false" decoding="async">
        <span class="coach-guide-glint"></span>
        <img class="coach-guide-pose" alt="" draggable="false" decoding="async">
      </div></div><span class="coach-guide-tail"></span>`;
    g.querySelector('.coach-guide-pose').addEventListener('error', () => g.setAttribute('data-pose', 'point'));
    host.appendChild(g);
  }
  return g;
}
function coachGuideShow(host, card, opts = {}) {
  if (!host || !card) return;
  const g = _coachGuideEl(host);
  _guidePreloadPoses();
  const entering = !g.classList.contains('on');
  g.classList.add('on');
  const pose = GUIDE_POSES[opts.pose] ? opts.pose : (opts.last ? 'cheer' : 'point');
  g.setAttribute('data-pose', pose);
  if (pose !== 'point') {
    const img = g.querySelector('.coach-guide-pose');
    const src = guidePoseSrc(pose);
    if (img && img.getAttribute('src') !== src) img.setAttribute('src', src);
  }
  g.classList.toggle('is-cheer', !!opts.last);
  const fig = g.firstElementChild;
  fig.classList.remove('is-pop', 'is-hop');
  void fig.offsetWidth;
  fig.classList.add(entering ? 'is-pop' : 'is-hop');
  // The card is his speech bubble: its words "arrive" as he speaks.
  card.classList.add('coach-bubble');
  // The speech-bubble tail takes the card's own colors.
  const cs = getComputedStyle(card);
  g.style.setProperty('--guide-tail-bg', cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cs.backgroundColor : 'var(--card-color, #fff)');
  g.style.setProperty('--guide-tail-border', parseFloat(cs.borderTopWidth) > 0 ? cs.borderTopColor : 'transparent');
  card.classList.remove('coach-says');
  void card.offsetWidth;
  card.classList.add('coach-says');
  _coachGuideFollow(g, card);
}
function _coachGuideFollow(g, card) {
  cancelAnimationFrame(g._raf);
  const until = performance.now() + 460;   // covers the card's 0.28s move
  const fixed = g.classList.contains('coach-guide-fixed');
  const tick = () => {
    const cr = card.getBoundingClientRect();
    const pr = fixed || !g.offsetParent ? { left: 0, top: 0 } : g.offsetParent.getBoundingClientRect();
    const hiddenCard = card.style.visibility === 'hidden' || cr.width < 4 || cr.top < -2000;
    g.classList.toggle('is-waiting', hiddenCard);
    if (!hiddenCard) {
      g.style.left = Math.round(cr.left - pr.left + 12) + 'px';
      g.style.top = Math.round(cr.top - pr.top - coachGuideRoom()) + 'px';
    }
    if (performance.now() < until) g._raf = requestAnimationFrame(tick);
  };
  tick();
}
function coachGuideHide(host) {
  const g = host?.querySelector(':scope > .coach-guide');
  if (!g) return;
  cancelAnimationFrame(g._raf);
  g.classList.remove('on', 'is-cheer');
}

// ── Tour placement (shared by every tour) ─────────────────────────────────────
// 1) coachBringIntoView: scroll the target into view inside its own scroll
//    container(s), so a step never points at something off screen.
// 2) coachVisibleRect: the part of the target actually on screen; the
//    spotlight is drawn around exactly that (plus padding).
// 3) coachPlaceCard: put the card (and the guide perched on top of it) where
//    both are fully on screen and cover none of the target: below, above, or
//    beside it on wide screens. If nothing fits cleanly (a tiny phone and a
//    big target), the spot that covers the least of the target wins.
function coachBringIntoView(el, { topPad = 96, bottomPad = 60 } = {}) {
  if (!el) return false;
  let moved = false;
  for (let node = el.parentElement; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    const cs = getComputedStyle(node);
    if (!/(auto|scroll)/.test(cs.overflowY) || node.scrollHeight <= node.clientHeight + 2) continue;
    const nr = node.getBoundingClientRect(), er = el.getBoundingClientRect();
    const viewTop = Math.max(nr.top, 0), viewBottom = Math.min(nr.bottom, innerHeight);
    const avail = viewBottom - viewTop;
    if (avail <= 0) continue;
    const pt = Math.min(topPad, avail * 0.25), pb = Math.min(bottomPad, avail * 0.2);
    if (er.top >= viewTop + pt * 0.5 && er.bottom <= viewBottom - pb * 0.5) continue;
    let delta;
    if (er.height > avail - pt - pb) delta = er.top - (viewTop + pt);            // tall: show its top
    else delta = (er.top + er.height / 2) - (viewTop + avail / 2);               // else center it
    const before = node.scrollTop;
    node.scrollTop = Math.max(0, Math.min(node.scrollHeight - node.clientHeight, before + delta));
    if (node.scrollTop !== before) moved = true;
  }
  return moved;
}
function coachVisibleRect(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return null;
  let l = r.left, t = r.top, rt = r.right, b = r.bottom;
  // Clip by every clipping ancestor and the screen.
  for (let node = el.parentElement; node && node !== document.documentElement; node = node.parentElement) {
    const cs = getComputedStyle(node);
    if (/(auto|scroll|hidden|clip)/.test(cs.overflowY + cs.overflowX)) {
      const nr = node.getBoundingClientRect();
      if (/(auto|scroll|hidden|clip)/.test(cs.overflowY)) { t = Math.max(t, nr.top); b = Math.min(b, nr.bottom); }
      if (/(auto|scroll|hidden|clip)/.test(cs.overflowX)) { l = Math.max(l, nr.left); rt = Math.min(rt, nr.right); }
    }
  }
  l = Math.max(l, 0); t = Math.max(t, 0); rt = Math.min(rt, innerWidth); b = Math.min(b, innerHeight);
  if (rt - l < 2 || b - t < 2) return null;
  return { left: l, top: t, right: rt, bottom: b, width: rt - l, height: b - t };
}
function coachPlaceCard({ rect, cardW, cardH, room = 0, guideW = 96, preferred = 'below', margin = 14, gap = 14, bounds = null, sides = null }) {
  // bounds: the area the card must stay inside (defaults to the screen).
  const B = bounds || { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const vw = B.right, vh = B.bottom;
  const clampL = l => Math.max(B.left + margin, Math.min(l, vw - cardW - margin));
  const clampT = t => Math.max(B.top + margin + room, Math.min(t, vh - cardH - margin));
  if (!rect) return { top: clampT(B.top + (vh - B.top - cardH) / 2 + room / 2), left: clampL(B.left + (vw - B.left - cardW) / 2), side: 'center' };
  const cx = clampL(rect.left + rect.width / 2 - cardW / 2);
  const midT = rect.top + rect.height / 2 - cardH / 2 + room / 2;
  const cands = [
    { side: 'below', top: rect.bottom + gap + room, left: cx },
    { side: 'above', top: rect.top - gap - cardH, left: cx },
    { side: 'right', top: midT, left: rect.right + gap },
    { side: 'left', top: midT, left: rect.left - gap - cardW },
  ];
  if (preferred === 'above') cands.unshift(cands.splice(1, 1)[0]);
  if (preferred === 'right') cands.unshift(cands.splice(2, 1)[0]);
  if (sides) for (let i = cands.length - 1; i >= 0; i--) if (!sides.includes(cands[i].side)) cands.splice(i, 1);
  const fits = c => c.top - room >= B.top + margin - 0.5 && c.top + cardH <= vh - margin + 0.5 && c.left >= B.left + margin - 0.5 && c.left + cardW <= vw - margin + 0.5;
  // How much of the target a spot covers. On a tall target the top is what
  // matters (a word study's word, a section's heading), so covering the top
  // band counts triple: if something must give, the card covers the bottom.
  const tall = rect.height > (vh - B.top) * 0.45;
  const band = tall ? rect.top + rect.height * 0.4 : rect.top;
  const covered = c => {
    const ov = (l, t, w, h, top, bottom) => Math.max(0, Math.min(l + w, rect.right) - Math.max(l, rect.left)) * Math.max(0, Math.min(t + h, bottom) - Math.max(t, top));
    const box = (l, t, w, h) => ov(l, t, w, h, rect.top, rect.bottom) + 2 * ov(l, t, w, h, rect.top, band);
    return box(c.left, c.top, cardW, cardH) + (room ? box(c.left + 12, c.top - room, guideW, room) : 0);
  };
  const clean = cands.find(c => fits(c) && covered(c) === 0);
  if (clean) return clean;
  const clamped = cands.map((c, i) => { const k = { ...c, top: clampT(c.top), left: clampL(c.left), i }; k.cover = covered(k); return k; });
  clamped.sort((a, b) => (a.cover - b.cover) || (a.i - b.i));
  return clamped[0];
}
// If the card still had to cover part of the target, scroll the target's own
// scroll area the extra distance to make room (then placement runs again).
function coachNudgeFor(target, rect, pos, cardH, room, gap = 14) {
  if (!target || !rect || !pos || !pos.cover) return false;
  let dy;
  if (pos.side === 'above') dy = -((pos.top + cardH + gap) - rect.top);
  else if (pos.side === 'below') dy = rect.bottom - (pos.top - room - gap);
  else return false;
  if (!dy) return false;
  for (let node = target.parentElement; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    const cs = getComputedStyle(node);
    if (/(auto|scroll)/.test(cs.overflowY) && node.scrollHeight > node.clientHeight + 2) {
      const before = node.scrollTop;
      const wasH = rect.height;
      node.scrollTop = before + dy;
      if (Math.abs(node.scrollTop - before) <= 1) return false;
      // Never trade a covered target for one scrolled out of sight.
      const vr = coachVisibleRect(target);
      if (!vr || vr.height < Math.min(wasH, target.getBoundingClientRect().height) - 2) { node.scrollTop = before; return false; }
      return true;
    }
  }
  return false;
}
const _coachPadRect = (r, pad) => r && { left: r.left - pad, top: r.top - pad, right: r.right + pad, bottom: r.bottom + pad, width: r.width + pad * 2, height: r.height + pad * 2 };
function coachSpotlightPad(spotlight, rect, pad, origin = { left: 0, top: 0 }) {
  spotlight.style.left = (rect.left - pad - origin.left) + 'px';
  spotlight.style.top = (rect.top - pad - origin.top) + 'px';
  spotlight.style.width = (rect.width + pad * 2) + 'px';
  spotlight.style.height = (rect.height + pad * 2) + 'px';
}

// ── Coach mark onboarding ─────────────────────────────────────────────────────

const COACH_TEST_MODE = false;
let _suppressRhemaCoachOnce = false;

function _coachHasSeen(key, force = false) {
  // No coach tours for guests — marked seen, so they don't pop up after sign-up.
  if (_guestMode && !force && !_hasSignedInUser()) { _coachMarkSeen(key); return true; }
  return !force && !COACH_TEST_MODE && _localFlagSet(key);
}

function _coachMarkSeen(key) {
  if (!COACH_TEST_MODE) localStorage.setItem(key, '1');
}

function _coachVisible(el) {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) return null;
  return el;
}

// A verse that's actually on screen right now (not the chapter's first verse,
// which may be thousands of pixels up).
function _coachVisibleVerse() {
  const display = !document.getElementById('rhemaEnglishDisplay')?.classList.contains('hidden') ? '#rhemaEnglishDisplay' : '#rhemaVerseDisplay';
  const blocks = [...document.querySelectorAll(`${display} .rhema-chapter-block[data-verse]`)];
  const body = document.querySelector('#rhemaModal .rhema-body');
  const br = body ? body.getBoundingClientRect() : { top: 0, bottom: innerHeight };
  const top = br.top + 130, bottom = Math.min(br.bottom, innerHeight) - 60;
  return blocks.find(b => { const r = b.getBoundingClientRect(); return r.top >= top && r.bottom <= bottom; })
    || blocks.find(b => { const r = b.getBoundingClientRect(); return r.bottom > top && r.top < bottom; })
    || blocks[0] || null;
}
function _coachFirst(selectors) {
  const list = Array.isArray(selectors) ? selectors : [selectors];
  for (const selector of list) {
    const el = typeof selector === 'function' ? selector() : document.querySelector(selector);
    if (_coachVisible(el)) return el;
  }
  return null;
}

let _appCoachSteps = [];
// Rhēma's guide narrates Rhēma's own tours only.
const _RHEMA_GUIDE_TOURS = new Set(['studyToolsCoachSeenV3537', 'crossRefCoachSeenV3591', 'wordLibraryCoachSeenV275', 'verseCoachSeenV3539', 'readingToolsCoachSeenV3539', 'xlLooksCoachSeenV1']);
let _appCoachOnEnd = null;   // cleanup for a tour (e.g. close the verse menu)
function _appCoachHasGuide() { return _RHEMA_GUIDE_TOURS.has(_appCoachSeenKey); }
let _appCoachIdx = 0;
let _appCoachSeenKey = 'appWelcomeCoachSeenV275';
let _appCoachFinishing = false;
let _appCoachReplayMode = false;

const APP_WELCOME_COACH_STEPS = [
  { title: 'Welcome to Rhēma', body: 'Rhēma (ῥῆμα, “a word spoken”) helps you study Scripture closely in the words it was written in, Hebrew and Greek, word by word, and grow together in the knowledge of God with friends. Lessons, vocab, Praises, studies, notes, habits and community features all serve that goal.' },
  { before: () => showNavPage('lessons'), target: () => _coachFirst(['#greekClassesPage .gc-class-list', '.lesson-progress-badge', '.learn-path-grid']), title: 'Lessons are the foundation', body: 'Start here when you want guided structure. Greek is taught in four classes, from the alphabet up to reading real NT verbs, one page at a time, with checks along the way.' },
  { before: () => { showNavPage('community'); showLbTab('posts'); }, target: () => _coachFirst(['.community-post-add', '#lbPanePosts', '.comm-tabs']), title: 'Community posts', body: 'Posts are the main community feed: share verses, questions, links, prayer notes, and encouragements with friends. Attach MSB or BSB verses, react to one another, optionally alert your friends, and keep the board fresh as posts clear after 7 days.' },
  { before: () => { showNavPage('community'); showLbTab('xp'); }, target: () => _coachFirst(['button[data-tab="xp"]', '#lbPaneXP']), title: 'XP leaderboard', body: 'XP rewards steady work: lessons, tests, vocab, translation, and study habits. It is not the goal, but it helps your progress feel visible.' },
  { before: () => { showNavPage('community'); showLbTab('scholar'); }, target: () => _coachFirst(['button[data-tab="scholar"]', '#lbPaneScholar']), title: 'Scholar board', body: 'The Scholar board highlights careful practice quality, not just activity. It gives deeper testing and review work its own place.' },
  { before: () => showNavPage('home'), target: () => _coachFirst(['.home-actions-grid', '#notifBtn']), title: 'Home tools', body: 'Home is the launch point. Tools open vocabulary, translation, and tests. The bell opens Notifications — app updates and activity — and also holds a Reminders tab for your study reminders.' },
  { target: () => _coachFirst(['#studyLibraryHomeBtn', '.home-actions-grid']), title: 'Your study lives in Rhēma', body: 'There are no separate studies to manage. Open Rhēma’s menu for Phrasing, Word Log, Trails and Workspace; everything you save there stays with your account.' },
  { target: () => _coachFirst(['.bn-item[data-page="rhema"]', '#rhemaSearchToggle']), title: 'Rhema lives close by', body: 'Rhema is the Greek word-study reader. Open it from the nav bar to read a passage, tap words, compare English, use syntax, and explore cross references.' },
  { before: () => { showNavPage('profile'); document.getElementById('profileJourneySection')?.classList.remove('collapsed'); }, target: () => _coachFirst(['#profileJourneySection', '.profile-action-row', '.profile-header']), title: 'Profile tracks your journey', body: 'Your profile keeps your XP, rank, streak, lesson progress, known words, translation attempts, and achievements — tap "Your Greek Journey" to expand it anytime. The settings gear in the top-left holds appearance, account, and calendar options.' }
];

const _coachPause = (ms = 420) => new Promise(r => setTimeout(r, ms));
// Opens the verse menu on the first verse of the chapter (English, chapter view).
async function _coachOpenVerseMenu() {
  // Only wait when something actually had to change (fast steps otherwise).
  let changed = false;
  if (!_rhemaShowEnglish) { rhemaLanguagePick('english'); changed = true; }
  if (!_rhemaFullChapter) { toggleRhemaChapterMode(); changed = true; }
  if (changed) await _coachPause(260);
  if (!_rhemaVerseSheetOpen?.()) {
    const v = _coachVisibleVerse();
    if (v?.dataset?.verse) rhemaOpenVerseMenu(v.dataset.verse);
    return _coachPause(330);   // the sheet's slide-in
  }
}
const _coachVsheetBtn = fn => () => _coachFirst([() => [...document.querySelectorAll('#rhemaVerseSheet .rhema-vsheet-action')].find(b => b.offsetParent && fn([...b.querySelectorAll('span')].filter(x => !x.classList.contains('material-symbols-outlined')).map(x => x.textContent).join(' ').trim())), '#rhemaVerseSheet .rhema-vsheet']);
// The menu's reading helpers. Scrolls the menu so each spotlighted part is on screen.
function _coachMenuShow(pick) {
  return () => {
    const panel = document.getElementById('rhemaReaderPanel');
    const wasOpen = document.getElementById('rhemaReaderPanelOverlay')?.classList.contains('open');
    const wasSub = panel?.classList.contains('sub-open');
    if (!wasOpen) openRhemaReaderPanel();
    if (wasSub) showReaderPanelSection('main');
    // Placement scrolls the target into view itself; just let a slide-in finish.
    return (!wasOpen || wasSub) ? _coachPause(360) : null;
  };
}
const _menuSectionAfter = label => () => {
  // A group of rows inside a card (Display, Text, Study, Marks), else the
  // content under a card title (Language).
  let el = document.querySelector(`#rrpMainBody [data-group="${label}"]`);
  if (!el) {
    const lab = [...document.querySelectorAll('#rrpMainBody .rrp-section-label')].find(l => l.textContent.trim().toLowerCase().startsWith(label));
    el = lab?.nextElementSibling;
  }
  return el && el.offsetParent ? el : null;
};
function startVerseCoach() { _startAppCoach(VERSE_COACH_STEPS, 'verseCoachSeenV3539', true); _appCoachOnEnd = () => { try { closeRhemaVerseSheetAndDeselect(); } catch (e) {} }; }
function startReadingToolsCoach() { _startAppCoach(READING_COACH_STEPS, 'readingToolsCoachSeenV3539', true); }

// The reader's built-in study: its tools live in Rhēma's side menu.
const STUDY_RHEMA_COACH_STEPS = [
  { before: () => { if (document.getElementById('studySandbox')?.classList.contains('tool-host')) closeStudyToolHost(); openRhemaReaderPanel(); return _coachPause(460); }, target: () => _coachFirst(['#rrpMainBody .rrp-study-grid', '#rrpMainBody']), title: 'Your study', body: 'Phrasing, Word Log, Trails and Workspace live right here. Anything you add saves to your account by itself.' },
  { before: () => { closeRhemaReaderPanel(); return _coachPause(400); }, target: () => _coachVisibleVerse(), demo: 'longpress', pose: 'think', title: 'Jot a thought', body: 'Press and hold any verse to save a thought about it to your Workspace: observe, interpret, apply or ask.' },
  { before: () => Promise.resolve(openStudyTool('phrasing')).then(() => _coachPause(100)), target: () => _coachFirst(['#ssPaneVerses .ss-structured-add', '#ssPaneVerses']), title: 'Phrasing', body: 'Tap + and pick a passage. Its words land on a canvas: hold a word to split it off, then drag the pieces around to see how the thought flows.' },
  { before: () => Promise.resolve(openStudyTool('wordlog')).then(() => _coachPause(100)), target: () => _coachFirst(['#ssWordlogList .ss-word-item', '#ssPaneWordlog > .ss-hint', '#ssWordlogList']), pose: 'inspect', title: 'Word Log', body: 'Words you want to remember. Tap a Greek word and press “Add to Word Log”, then tap it here anytime for its meaning, parsing and where it shows up.' },
  { before: () => Promise.resolve(openStudyTool('trails')).then(() => _coachPause(100)), target: () => _coachFirst(['#ssTrailsList .ss-trail-item', '#ssTrailsList .ss-hint', '#ssPaneTrails > .ss-hint', '#ssTrailsList']), title: 'Trails', body: 'Cross-reference paths you saved. Tap one to pick up right where you left off.' },
  { before: () => Promise.resolve(openStudyTool('workspace')).then(() => _coachPause(100)), target: () => _coachFirst(['#ssPaneNotes .ws-tab-bar', '#ssPaneNotes']), pose: 'think', title: 'Workspace', body: 'Your thoughts, sorted into Observe, Interpret, Apply and Question. Tap a note’s verse to jump back to it.' },
  { target: () => _coachFirst(['#wsKbdToggleBtn', '.ss-compose']), title: 'Type Greek too', body: 'The α button opens a Greek keyboard for your notes. That’s the tour. Happy studying!' }
];

const XREF_COACH_STEPS = [
  { target: () => _coachFirst(['.rx-top-card', '#rxMainView']), title: 'Your starting verse', body: 'This card is the verse you’re exploring. Tap it to pick a different one.' },
  { target: () => _coachFirst(['.rx-filters', '#rxMainView']), pose: 'inspect', title: 'The best links first', body: 'Links are ranked by how many readers confirmed them. Narrow them down: Quotes, Parallels (the same account elsewhere), or Echoes.' },
  { target: () => _coachFirst(['.rx-link .rx-link-why', '.rx-link', '#rxMainView']), title: 'Why it’s linked', body: 'Each link says why it’s there: a quote, a fulfillment the New Testament names, the same account in another book, or simply that readers linked them. Shared words are highlighted.' },
  { target: () => _coachFirst(['.rx-link-actions', '.rx-link']), title: 'Compare, read, or keep going', body: 'Compare puts the two verses side by side. Read opens it in the Bible. Its links (or tapping the card) follows the trail to that verse’s own links.' },
  { target: () => _coachFirst(['.rx-breadcrumb', '.rx-page-header']), title: 'Your trail', body: 'Every stop is remembered at the top, so you can hop back.' },
  { target: () => _coachFirst(['.rx-save-trail-btn', '.rx-page-header']), title: 'Save your trail', body: 'Found a great path? Save Trail keeps it in Trails (in the menu) so you can pick it up later. You’ll need to be signed in.' }
];


const WORD_LIBRARY_COACH_STEPS = [
  { before: async () => { await loadRhemaScripts(); openWordLibrary(); }, target: () => null, position: 'center', title: 'Word Library', body: 'A Greek dictionary you can search. Handy when the word on the page looks nothing like its dictionary form.' },
  { target: () => _coachFirst(['#wlSearchInput', '.wl-search-row']), pose: 'inspect', title: 'Search any way', body: 'Type a Greek word in any form, spell it with English letters (like “agape”), or type an English meaning.' },
  { target: () => _coachFirst(['#wlKbdToggleBtn', '.wl-search-row']), title: 'Greek keyboard', body: 'Tap α for a Greek keyboard, no phone settings needed.' },
  { before: () => { const i = document.getElementById('wlSearchInput'); if (i && !i.value.trim()) { i.value = 'agap'; wlOnSearch('agap'); } return _coachPause(300); }, target: () => _coachFirst(['#wlResults .wl-result-item', '#wlResults > *', '#wlResults']), title: 'Open a word', body: 'Tap a result to see what it means, how it’s parsed, and everywhere it shows up.' }
];

const PRAISES_COACH_STEPS = [
  { target: () => _coachFirst(['#merciesPage .mercies-hero', '#merciesPage']), title: 'Daily Praises', body: 'Praises is a photo-first feed for sharing ordinary blessings, Scripture reminders, prayerful gratitude, and encouragement with friends. The aim is simple: notice the Lord’s kindness and praise Him for it.' },
  { target: () => _coachFirst(['.mercies-primary']), title: 'Post a Praise', body: 'Use Post a Praise to add a photo or text-only praise, choose a prompt, write your own prompt, or use no prompt at all. You can also attach a Scripture card.' },
  { target: () => _coachFirst(['#mercyPendingFriendAction', '.mercies-actions']), title: 'Friend encouragement', body: 'Weekly friend encouragement can give you a one-day prompt locked to one friend, so encouragement does not get lost when life gets busy.' },
  { target: () => _coachFirst(['.mercies-secondary']), title: 'Praises Journal', body: 'Praises Journal saves your own praises privately to your account and caches them on this device, so your reflections can come back with you when you sign in again.' },
  { target: () => _coachFirst(['.mercies-icon-btn']), title: 'Praises settings', body: 'Settings control daily praise reminders, weekly friend encouragement reminders, and auto-saving to your Praises Journal. The info button explains the purpose and Scripture vision behind the feature.' }
];

// The full app tour is retired: guided tours belong to Rhēma's guide (tap him
// in Rhēma's menu). New accounts still get the first-run follow-ups the tour
// used to lead into (notification prompt, then the home intro).
function startAppWelcomeCoach(force = false) {
  if (force) return;
  if (!_authReady || !_hasSignedInUser() || document.getElementById("authModal")?.classList.contains("open")) return;
  if (_coachHasSeen('appWelcomeCoachSeenV275')) return;
  _appCoachSeenKey = 'appWelcomeCoachSeenV275';
  _appCoachReplayMode = false;
  _endAppCoach();
}

// True while any guided tour is on screen or between its steps, so a
// first-time tour never cuts into one the reader already started.
function _anyCoachRunning() {
  if (_appCoachSteps.length && !_appCoachFinishing) return true;
  const r = document.getElementById('rhemaCoachOverlay');
  return !!(r && !r.classList.contains('hidden'));
}
function startStudyRhemaCoach(force = false) {
  if (_coachHasSeen('studyToolsCoachSeenV3537', force)) return;
  if (!force && _anyCoachRunning()) return;
  if (!document.getElementById('rhemaModal')?.classList.contains('open')) return;
  _startAppCoach(STUDY_RHEMA_COACH_STEPS, 'studyToolsCoachSeenV3537', force);
}

function startCrossRefCoach(force = false) {
  if (_coachHasSeen('crossRefCoachSeenV3591', force)) return;
  _startAppCoach(XREF_COACH_STEPS, 'crossRefCoachSeenV3591');
}

function startWordLibraryCoach(force = false) {
  if (_coachHasSeen('wordLibraryCoachSeenV275', force)) return;
  _startAppCoach(WORD_LIBRARY_COACH_STEPS, 'wordLibraryCoachSeenV275');
}

function startPraisesCoach(force = false) {
  const busyModalOpen = ['mercyComposerModal', 'merciesSettingsModal', 'praisesInfoModal'].some(id => document.getElementById(id)?.classList.contains('open'));
  if (busyModalOpen) return;
  if (!document.getElementById('merciesPage')?.classList.contains('active')) return;
  if (!force && document.getElementById('appCoachOverlay')?.classList.contains('open')) return;
  if (_coachHasSeen('praisesCoachSeenV3056', force)) return;
  setMerciesNavCollapsed(false);
  _startAppCoach(PRAISES_COACH_STEPS, 'praisesCoachSeenV3056', force);
}

function openCoachReplayModal() {
  const modal = document.getElementById('coachReplayModal');
  _appOpenModalWithAnim(modal, 'app-modal-slide-in-right', 420);
}

function closeCoachReplayModal(event) {
  if (!event || event.target.id === 'coachReplayModal') {
    document.getElementById('coachReplayModal')?.classList.remove('open');
  }
}

function openRhemaNerdModal() {
  const modal = document.getElementById('rhemaNerdModal');
  _appOpenModalWithAnim(modal, 'app-modal-slide-in-right', 420);
}

function closeRhemaNerdModal(event) {
  if (!event || event.target.id === 'rhemaNerdModal') {
    document.getElementById('rhemaNerdModal')?.classList.remove('open');
  }
}

function startCoachReplay(type) {
  closeCoachReplayModal();
  if (_isDesktopStudyShell() && type === 'praises') return;
  if (type === 'praises') {
    showNavPage('mercies');
    setTimeout(() => {
      closeMercyComposer?.();
      closeMerciesSettings?.();
      closePraisesInfoModal?.();
      startPraisesCoach(true);
    }, 260);
  }
  if (type === 'rhema') showRhema().then(() => setTimeout(() => startRhemaCoach(true), 260));
  if (type === 'rhematours') {
    _suppressRhemaCoachOnce = true;
    showRhema().then(() => setTimeout(() => { openRhemaReaderPanel(); setTimeout(() => showReaderPanelSection('tours'), 320); }, 260));
  }
  if (type === 'study') {
    _suppressRhemaCoachOnce = true;
    showRhema().then(async () => {
      if (!(await _rhemaRequireStudy())) return;
      setTimeout(() => startStudyRhemaCoach(true), 260);
    });
  }
  if (type === 'xref') {
    _suppressRhemaCoachOnce = true;
    showRhema().then(() => setTimeout(() => openRhemaCrossReferences(true), 260));
  }
  if (type === 'syntax') {
    _suppressRhemaCoachOnce = true;
    showRhema().then(() => setTimeout(() => {
    if (!_rhemaSyntaxMode) toggleWheelTool('syntax');
    setTimeout(() => startRhemaSyntaxCoach(true), 260);
    }, 260));
  }
  if (type === 'wordlib') {
    _suppressRhemaCoachOnce = true;
    showRhema().then(() => setTimeout(() => startWordLibraryCoach(true), 260));
  }
}

// Across translations: the first time the chart is on screen, the guide shows
// the cycle button, then plays a look change and explains it.
const XL_LOOKS_COACH_KEY = 'xlLooksCoachSeenV1';
function _xlOtherTourUp() {
  return document.getElementById('appCoachOverlay')?.classList.contains('hidden') === false
    || !!document.querySelector('#wsTourTip.on');
}
function startXlLooksCoach(key, force = false, tries = 0) {
  if (_coachHasSeen(XL_LOOKS_COACH_KEY, force)) return;
  // Another tour (the word study's own first-run tips) is up: wait for it to
  // finish, as long as the chart is still on screen.
  if (_xlOtherTourUp()) {
    if (tries < 90) setTimeout(() => {
      if (document.querySelector('.xlv-host .xlv')?.offsetParent) startXlLooksCoach(key, force, tries + 1);
    }, 1000);
    return;
  }
  if (tries) document.querySelector('.xlv-host')?.scrollIntoView({ block: 'center' });
  const card = () => document.querySelector(`.xlv-host .xlv`)?.closest('.xlv-host');
  _startAppCoach([
    { target: () => _coachFirst(['.xlv-cycle']), pose: 'point', title: 'Try pushing this!',
      body: 'This little button changes how the chart looks. Press Next and I’ll push it for you.' },
    { before: async () => { window.RhemaXlViews?.cycle(key, { fromCoach: true }); await _coachPause(900); },
      target: () => _coachFirst([card]), pose: 'cheer', title: 'Same data, new look',
      body: 'This shows how your selected version translates this word across the Bible. Tap the cycle button to change the way the app shows it. <b>Note:</b> the data is the same — just pick the look you like best.' },
  ], XL_LOOKS_COACH_KEY);
}
function _startAppCoach(steps, seenKey, replayMode = false) {
  if (!document.getElementById('appCoachOverlay') || !steps?.length) return;
  _pauseHomeFlipForCoach();
  _appCoachSteps = steps;
  _appCoachIdx = 0;
  _appCoachSeenKey = seenKey;
  _appCoachFinishing = false;
  _appCoachReplayMode = !!replayMode;
  setTimeout(() => _showAppCoachStep(), 40);
}

function _showAppCoachStep() {
  const overlay = document.getElementById('appCoachOverlay');
  const spotlight = document.getElementById('appCoachSpotlight');
  const card = document.getElementById('appCoachCard');
  if (!overlay || !spotlight || !card) return;
  const step = _appCoachSteps[_appCoachIdx];
  if (!step) { _endAppCoach(); return; }
  // While the next step gets ready, the card and spotlight fade back a little
  // instead of sitting on the old spot.
  const entering = overlay.classList.contains('hidden');
  if (!entering) overlay.classList.add('coach-moving');
  const token = (_showAppCoachStep._token = (_showAppCoachStep._token || 0) + 1);
  const stale = () => token !== _showAppCoachStep._token || _appCoachFinishing || _appCoachSteps[_appCoachIdx] !== step;
  // A step that changes the screen (opens a tool, closes the menu) swaps the
  // card: it fades out, then fades in at its new spot, instead of sliding
  // across a screen that is changing underneath it.
  let swap = false;
  const afterBefore = () => setTimeout(() => {
    if (stale()) return;
    // Place the card once, after the target has stopped moving (a tool still
    // sliding in), instead of placing it and then jumping after it.
    _coachWhenStill(() => (typeof step.target === 'function' ? step.target() : null), swap ? 650 : 400).then(reveal);
  }, swap ? 0 : 40);
  const reveal = () => {
    // Superseded (another Next/Back/Done since) or the tour ended: do nothing.
    if (stale()) return;
    overlay.classList.remove('hidden');
    if (entering || swap) { card.classList.add('coach-no-anim'); }
    if (entering) spotlight.classList.add('coach-no-anim');
    document.getElementById('appCoachStep').textContent = `${_appCoachIdx + 1} of ${_appCoachSteps.length}`;
    document.getElementById('appCoachTitle').textContent = step.title;
    document.getElementById('appCoachBody').innerHTML = _coachBodyHtml(step);
    document.getElementById('appCoachNextLabel').textContent = _appCoachIdx === _appCoachSteps.length - 1 ? 'Done' : 'Next';
    document.getElementById('appCoachBackBtn').style.visibility = _appCoachIdx === 0 ? 'hidden' : 'visible';
    _placeAppCoachCard(typeof step.target === 'function' ? step.target() : null, card, spotlight, step.position || 'below');
    if (_appCoachHasGuide()) coachGuideShow(overlay, card, { last: _appCoachIdx === _appCoachSteps.length - 1, pose: coachPoseFor(step, _appCoachIdx, _appCoachSteps.length) });
    else { coachGuideHide(overlay); card.classList.remove('coach-bubble'); }
    void card.offsetWidth;   // the new spot applies with no slide
    card.classList.remove('coach-no-anim');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      overlay.classList.remove('coach-moving', 'coach-swap');
      spotlight.classList.remove('coach-no-anim');
    }));
    // Rarely a target still shifts after it held still (a late image): look
    // again shortly and follow it if it moved.
    const idx = _appCoachIdx, tgt = typeof step.target === 'function' ? step.target() : null;
    const r0 = tgt && tgt.getBoundingClientRect();
    if (tgt) setTimeout(() => {
      if (_appCoachIdx !== idx || overlay.classList.contains('hidden') || !tgt.isConnected) return;
      const r1 = tgt.getBoundingClientRect();
      if (Math.abs(r1.left - r0.left) > 1.5 || Math.abs(r1.top - r0.top) > 1.5 || Math.abs(r1.width - r0.width) > 1.5 || Math.abs(r1.height - r0.height) > 1.5) {
        _placeAppCoachCard(tgt, card, spotlight, step.position || 'below');
        if (_appCoachHasGuide()) coachGuideShow(overlay, card, { last: _appCoachIdx === _appCoachSteps.length - 1, pose: coachPoseFor(step, _appCoachIdx, _appCoachSteps.length) });
      }
    }, 480);
  };
  if (typeof step.before === 'function') {
    const result = step.before();
    if (result && typeof result.then === 'function') {
      if (!entering) { swap = true; overlay.classList.add('coach-swap'); }
      result.then(afterBefore).catch(afterBefore);
    }
    else afterBefore();
  } else {
    afterBefore();
  }
}

// Resolves once the element holds the same spot for a few frames (or after
// maxMs, for something that never stops, like a pulsing button).
function _coachWhenStill(getEl, maxMs = 400) {
  return new Promise(res => {
    const t0 = performance.now();
    let last = null, still = 0;
    const tick = () => {
      let k = 'none';
      try { const el = getEl(); const r = el?.getBoundingClientRect?.(); if (r) k = `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`; } catch (e) {}
      still = k === last ? still + 1 : 0;
      last = k;
      if (still >= 2 || performance.now() - t0 > maxMs) res();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

function _coachBodyHtml(step) {
  const body = `<p>${step.body}</p>`;
  if (step.demo === 'longpress') {
    return body + `
      <div class="coach-longpress-demo" aria-hidden="true">
        <div class="coach-phone-line">John 1:1 ... <strong>λόγος</strong> ...</div>
        <div class="coach-finger"></div>
        <div class="coach-mini-wheel-demo">
          <span>Observe</span><span>Interpret</span><span>Apply</span><span>Question</span>
        </div>
      </div>`;
  }
  return body;
}

function _placeAppCoachCard(target, card, spotlight, preferred = 'below') {
  const PAD = 9;
  const vw = window.innerWidth;
  const overlay = document.getElementById('appCoachOverlay');
  const ROOM = _appCoachHasGuide() ? coachGuideRoom() : 0;   // the guide perches above the card
  const cardW = Math.min(360, vw - 28);
  card.style.width = `${cardW}px`;
  card.style.transform = '';
  if (target) coachBringIntoView(target);
  let rect = target ? coachVisibleRect(target) : null;
  if (!rect) {
    overlay?.classList.add('coach-full-blur');
    spotlight.classList.add('no-target');
    spotlight.style.left = `${vw / 2 - 60}px`;
    spotlight.style.top = `${window.innerHeight / 2 - 60}px`;
    spotlight.style.width = '120px';
    spotlight.style.height = '120px';
  } else {
    overlay?.classList.remove('coach-full-blur');
    spotlight.classList.remove('no-target');
    coachSpotlightPad(spotlight, rect, PAD);
  }
  // Measure in place (moving the card off to measure made it fly in from a corner).
  const cardH = Math.min(card.offsetHeight, window.innerHeight - 28 - ROOM);
  const place = () => coachPlaceCard({ rect: _coachPadRect(rect, PAD), cardW, cardH, room: ROOM, guideW: coachGuideWidth(), preferred: preferred === 'center' && !rect ? 'below' : preferred });
  let pos = place();
  if (coachNudgeFor(target, _coachPadRect(rect, PAD), pos, cardH, ROOM)) {
    const r2 = coachVisibleRect(target);
    if (r2) { rect = r2; coachSpotlightPad(spotlight, rect, PAD); pos = place(); }
  }
  card.style.top = `${Math.round(pos.top)}px`;
  card.style.left = `${Math.round(pos.left)}px`;
  card.style.visibility = '';
}

function appCoachNext() {
  if (_appCoachFinishing) return;
  _appCoachIdx++;
  if (_appCoachIdx >= _appCoachSteps.length) _endAppCoach();
  else _showAppCoachStep();
}

function appCoachBack() {
  if (_appCoachIdx <= 0) return;
  _appCoachIdx--;
  _showAppCoachStep();
}

function _endAppCoach() {
  _appCoachFinishing = true;
  _showAppCoachStep._token = (_showAppCoachStep._token || 0) + 1;
  document.getElementById('appCoachOverlay')?.classList.remove('coach-moving');
  const onEnd = _appCoachOnEnd; _appCoachOnEnd = null;
  if (typeof onEnd === 'function') setTimeout(onEnd, 0);
  document.getElementById('appCoachOverlay')?.classList.add('hidden');
  coachGuideHide(document.getElementById('appCoachOverlay'));
  _coachMarkSeen(_appCoachSeenKey);
  if (_appCoachSeenKey === 'appWelcomeCoachSeenV275') {
    if (!document.getElementById('rhemaModal')?.classList.contains('open')) showNavPage('home');
    const shouldShowNotificationPrompt =
      !_appCoachReplayMode &&
      _pendingFirstRunNotificationPrompt &&
      typeof Notification !== "undefined" &&
      Notification.permission === "default";
    _pendingFirstRunNotificationPrompt = false;
    if (shouldShowNotificationPrompt) {
      _deferWelcomeUntilNotificationPromptCloses = true;
      setTimeout(() => document.getElementById("notifPromptModal")?.classList.add("open"), 250);
    } else {
      setTimeout(maybeShowHomeIntroModal, 250);
    }
  }
  _appCoachReplayMode = false;
  _resumeHomeFlipAfterCoach();
}

const _RHEMA_COACH_STEPS = [
  {
    targetFn: () => null,
    position: 'center',
    title: 'Hi, I’m your guide!',
    body: 'Welcome to Rhēma, a Bible you can dig into. Read it like any Bible, and swipe left or right to turn to the next or last chapter.',
  },
  {
    targetFn: () => _coachVisibleVerse(),
    position: 'below',
    title: 'Tap a verse',
    body: 'Tap any verse to highlight it, write a note, compare Bibles, and more. The “Tapping a verse” tour shows you everything in there.',
  },
  {
    targetFn: () => _coachFirst(['#rhemaReaderMenuBtn']),
    position: 'below',
    title: 'The menu',
    body: 'Switch to the Greek, turn on reading helpers, open cross references, and find your study tools. I live in there too. Tap me anytime for more tours!',
  },
  {
    targetFn: () => _coachFirst(['#rhemaSearchToggle']),
    position: 'below',
    pose: 'think', title: 'Search',
    body: 'Can’t remember where a verse is? Type the bits you remember, a story, or a question, and you’ll get the passages that fit best.',
  },
  {
    targetFn: () => _coachFirst(['#rhemaTitleRef']),
    position: 'below',
    title: 'Go anywhere',
    body: 'Tap the book and chapter at the top to jump anywhere (the ⓘ square opens a quick intro to the book). The small chip beside it changes your Bible version. Scroll down and the top bar slides away so you can just read.',
  },
];

const _RHEMA_SYNTAX_COACH_STEPS = [
  {
    targetFn: () => document.querySelector('.rsx-dg-node'),
    position: 'below',
    title: 'Each box is a clause',
    body: 'The syntax tree breaks the verse into clauses: little chunks, each with its own action. The main clause sits on the left.',
  },
  {
    targetFn: () => document.querySelector('.rsx-dg-chip'),
    position: 'below',
    pose: 'inspect', title: 'Rows are the parts',
    body: 'Each row names a part of the clause, like “the action” or “who does it”. Tap a row to see what that part does. Tap a Greek word to open it.',
  },
  {
    targetFn: () => document.querySelector('.rsx-dg-arm'),
    position: 'below',
    title: 'Follow the arrows',
    body: 'Arrows connect the other clauses to the one they lean on. Swipe sideways to see the whole verse.',
  },
];

let _coachSteps = [];
let _coachIdx = 0;
let _coachSyntaxDone = false;
let _rhemaCoachSeenKey = 'rhemaCoachSeenV3537';

function startRhemaCoach(force = false) {
  if (_studySandboxId) return;
  if (_suppressRhemaCoachOnce && !force) {
    _suppressRhemaCoachOnce = false;
    return;
  }
  if (_coachHasSeen('rhemaCoachSeenV3537', force)) return;
  _coachSteps = _RHEMA_COACH_STEPS;
  _coachIdx = 0;
  _coachSyntaxDone = false;
  _rhemaCoachSeenKey = 'rhemaCoachSeenV3537';
  _pauseHomeFlipForCoach();
  setTimeout(() => _showCoachStep(), 120);
}

function startRhemaSyntaxCoach(force = false) {
  if (_coachSyntaxDone || _studySandboxId) return;
  if (_coachHasSeen('rhemaSyntaxCoachSeenV275', force)) return;
  const firstNode = document.querySelector('.rsx-dg-node');
  if (!firstNode) return;
  _coachSyntaxDone = true;
  _coachSteps = _RHEMA_SYNTAX_COACH_STEPS;
  _coachIdx = 0;
  _rhemaCoachSeenKey = 'rhemaSyntaxCoachSeenV275';
  _pauseHomeFlipForCoach();
  _showCoachStep();
}

function _showCoachStep() {
  const overlay   = document.getElementById('rhemaCoachOverlay');
  const spotlight = document.getElementById('rhemaCoachSpotlight');
  const card      = document.getElementById('rhemaCoachCard');
  if (!overlay || !spotlight || !card) return;

  const step = _coachSteps[_coachIdx];
  if (!step) { _endRhemaCoach(); return; }

  overlay.classList.remove('hidden');
  card.style.transform = '';

  // Set content first so card has its real height when we measure
  document.getElementById('rhemaCoachStep').textContent =
    `${_coachIdx + 1} of ${_coachSteps.length}`;
  document.getElementById('rhemaCoachTitle').textContent = step.title;
  document.getElementById('rhemaCoachBody').textContent  = step.body;
  document.getElementById('rhemaCoachNextLabel').textContent =
    _coachIdx === _coachSteps.length - 1 ? 'Done' : 'Next';
  const backBtn = document.getElementById('rhemaCoachBackBtn');
  if (backBtn) backBtn.style.display = _coachIdx === 0 ? 'none' : '';

  const target = step.targetFn ? step.targetFn() : null;
  const ROOM = coachGuideRoom();   // the guide perches above the card
  const isLast = _coachIdx === _coachSteps.length - 1;
  const PAD = 8;
  const entering = !overlay.dataset.shown;
  overlay.dataset.shown = '1';
  if (entering) { card.classList.add('coach-no-anim'); spotlight.classList.add('coach-no-anim'); }
  card.style.marginTop = '';
  card.style.transform = '';
  if (target) coachBringIntoView(target);
  let rect = target ? coachVisibleRect(target) : null;
  const oRect = overlay.getBoundingClientRect();   // card + spotlight are positioned inside the overlay
  const cardW = Math.min(320, Math.max(220, oRect.width - 32));
  card.style.width = cardW + 'px';
  if (rect) { spotlight.style.display = ''; coachSpotlightPad(spotlight, rect, PAD, oRect); }
  else spotlight.style.display = 'none';
  const cardH = card.offsetHeight;
  const place = () => coachPlaceCard({
    rect: _coachPadRect(rect, PAD),
    cardW, cardH, room: ROOM, guideW: coachGuideWidth(), preferred: step.position === 'above' ? 'above' : 'below',
    bounds: { left: oRect.left, top: oRect.top, right: oRect.right, bottom: oRect.bottom }
  });
  let pos = place();
  if (coachNudgeFor(target, _coachPadRect(rect, PAD), pos, cardH, ROOM)) {
    const r2 = coachVisibleRect(target);
    if (r2) { rect = r2; coachSpotlightPad(spotlight, rect, PAD, oRect); pos = place(); }
  }
  card.style.top = Math.round(pos.top - oRect.top) + 'px';
  card.style.left = Math.round(pos.left - oRect.left) + 'px';
  card.style.visibility = '';
  coachGuideShow(overlay, card, { last: isLast, pose: coachPoseFor(step, _coachIdx, _coachSteps.length) });
  requestAnimationFrame(() => requestAnimationFrame(() => { card.classList.remove('coach-no-anim'); spotlight.classList.remove('coach-no-anim'); }));
}

function rhemaCoachNext() {
  _coachIdx++;
  if (_coachIdx >= _coachSteps.length) {
    _endRhemaCoach();
  } else {
    _showCoachStep();
  }
}

function rhemaCoachBack() {
  if (_coachIdx <= 0) return;
  _coachIdx--;
  _showCoachStep();
}

function _endRhemaCoach() {
  const overlay = document.getElementById('rhemaCoachOverlay');
  if (overlay) { overlay.classList.add('hidden'); delete overlay.dataset.shown; }
  coachGuideHide(overlay);
  _coachMarkSeen(_rhemaCoachSeenKey);
  _resumeHomeFlipAfterCoach();
}
