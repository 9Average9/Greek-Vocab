// Page state as classes on <html> (scr-<screen id>, rhema-open, app-launching…),
// set by watching just the screens and a few panels. The stylesheet reads
// these instead of :has() rules on <html>/<body>, which made the browser
// re-check every style on the page whenever any element toggled .active,
// .hidden or .open (each guide-tour step cost up to a second on a phone).
(function syncPageStateClasses() {
  const root = document.documentElement;
  const LESSONS = { newLearnMenu: '.learn-lesson.active', advancedLearnMenu: '.adv-learn-lesson.active', basicVerbsLearnMenu: '.basic-verb-lesson.active', advVerbsLearnMenu: '.adv-verb-lesson.active' };
  const OURS = /^(scr-|les-)|^(app-launching|rhema-open|rcoach-on)$/;
  const sync = () => {
    const want = new Set();
    document.querySelectorAll('.screen.active').forEach(s => { if (s.id) want.add('scr-' + s.id); });
    if (document.querySelector('.screen.active .nav-bar')) want.add('scr-navbar');
    const home = document.getElementById('homeScreen');
    if (home && /(^|\s)home-backdrop-(?!none(\s|$))/.test(home.className)) want.add('scr-home-bd');
    for (const [id, sel] of Object.entries(LESSONS)) {
      const m = document.getElementById(id);
      if (m && m.classList.contains('active') && m.querySelector(sel)) want.add('les-' + id);
    }
    const launch = document.getElementById('appLaunchScreen');
    if (launch && !launch.classList.contains('hidden')) want.add('app-launching');
    if (document.getElementById('rhemaModal')?.classList.contains('open')) want.add('rhema-open');
    const rc = document.getElementById('rhemaCoachOverlay');
    if (rc && !rc.classList.contains('hidden')) want.add('rcoach-on');
    [...root.classList].forEach(c => { if (OURS.test(c) && !want.has(c)) root.classList.remove(c); });
    want.forEach(c => { if (!root.classList.contains(c)) root.classList.add(c); });
  };
  const watched = new WeakSet();
  const mo = new MutationObserver(sync);
  const watch = () => {
    const els = [...document.querySelectorAll('.screen'), ...['appLaunchScreen', 'rhemaModal', 'rhemaCoachOverlay'].map(id => document.getElementById(id))];
    els.forEach(el => { if (el && !watched.has(el)) { watched.add(el); mo.observe(el, { attributes: true, attributeFilter: ['class'] }); } });
    // Lesson menus: their lessons switch inside them.
    Object.keys(LESSONS).forEach(id => { const m = document.getElementById(id); if (m && !watched.has(m.firstElementChild || m)) { watched.add(m.firstElementChild || m); mo.observe(m, { attributes: true, attributeFilter: ['class'], subtree: true }); } });
    sync();
  };
  watch();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch, { once: true });
  window.addEventListener('load', watch, { once: true });
  window.syncPageStateClasses = watch;
})();

let learnWords = [];
let learnIndex = 0;
let testWords = [];
let testIndex = 0;
let testCorrect = 0;
let missedWords = [];
let answered = false;
let currentTestSaved = false;
let currentTestMode = "vocab";
let currentParadigmAnswer = null;
let currentParadigmTargetTotal = 20;
let selectedVerbParadigmLesson = "vb_06";
let pendingUnfinishedLessonContinue = null;
let currentLessonModeSlide = 0;
let knownWords = JSON.parse(localStorage.getItem("knownWords")) || [];
let currentTranslateSentence = null;
let translationProgress =
  JSON.parse(localStorage.getItem("translationProgress")) || {};
let xpToastTimeout = null;
let translationGradedThisSentence = false;
let currentLearnLesson = null;
let currentAdvLearnLesson = null;
let completedLessons =
  JSON.parse(localStorage.getItem("completedLessons")) || {};

let completedAdvancedLessons =
  JSON.parse(localStorage.getItem("completedAdvancedLessons")) || {};

let answeredKCs = JSON.parse(localStorage.getItem("answeredKCs")) || {};

let openedLessonBlocks =
  JSON.parse(localStorage.getItem("openedLessonBlocks")) || {};

let openedLessonBlocksSyncTimer = null;

function mergeOpenedBlockMaps(localMap = {}, remoteMap = {}) {
  const merged = { ...(localMap || {}) };
  Object.entries(remoteMap || {}).forEach(([lessonId, blocks]) => {
    const localBlocks = Array.isArray(merged[lessonId]) ? merged[lessonId] : [];
    const remoteBlocks = Array.isArray(blocks) ? blocks : [];
    merged[lessonId] = [...new Set([...localBlocks, ...remoteBlocks])]
      .filter(item => Number.isInteger(item) || typeof item === "string")
      .sort((a, b) => String(a).localeCompare(String(b)));
  });
  return merged;
}

function getLessonBlockKey(block, index) {
  const heading = block.querySelector(".lesson-block-header")?.textContent || "";
  const normalized = heading
    .replace(/\s+/g, " ")
    .replace(/~\s*[\d.]+\s*min/gi, "")
    .trim()
    .toLowerCase();
  return `h:${index}:${normalized}`;
}

function persistOpenedLessonBlocks() {
  localStorage.setItem("openedLessonBlocks", JSON.stringify(openedLessonBlocks));
}

function scheduleOpenedLessonBlocksSync() {
  clearTimeout(openedLessonBlocksSyncTimer);
  openedLessonBlocksSyncTimer = setTimeout(() => {
    if (window.Auth?.getCurrentUser?.()) {
      syncUserData().catch(err => console.warn("Opened lesson block sync failed:", err));
    }
  }, 900);
}

let friendsList = [];
let friendRequestsIn = [];
let friendRequestsOut = [];
let _unsubUserDoc = null;
let _friendsTab = "friends";
let _lessonBreakdownNavigate = true;
let _browseSearch = "";
let _currentFriendSheetUid = null;
let _authReady = false;
let _appInitialDataReady = false;
let _welcomeCoachQueuedAfterAuth = false;
let _appLaunchStartedAt = Date.now();
let _appLaunchReleased = false;
let _didBootLanding = false; // true once the initial launch has landed in Study Rhema
let _guestMode = false; // signed-out "Continue as guest" session — Rhema only (see Guest mode)
let _appUpdateReloadPending = false;
let _appUpdateReloadTimer = null;
let _swUpdateFound = false;
// When the launch screen releases and the app becomes interactive. Used to tell
// a genuine mid-session service-worker deploy (worth applying) apart from the SW
// simply settling in during a fresh launch that already booted the newest code.
let _appFullyStartedAt = 0;
let _homeBackdropPreload = null;
let _pendingFirstRunNotificationPrompt = false;
let _deferWelcomeUntilNotificationPromptCloses = false;
let _pendingSignInNotificationPrompt = false;

document.addEventListener("DOMContentLoaded", () => {
  const hint = document.getElementById("alphabetViewHint");

  if (hint && localStorage.getItem("hasOpenedAlphabetReference") === "true") {
    hint.classList.add("hidden");
  }
});
document.addEventListener("DOMContentLoaded", () => {
  updatePracticeToolLocks();
  updateProfileAttention();
});

let practiceToolsUnlocked =
  localStorage.getItem("practiceToolsUnlocked") === "true";

document.addEventListener("DOMContentLoaded", () => {
  const hint = document.getElementById("soundViewHint");

  if (hint && localStorage.getItem("hasOpenedSoundReference") === "true") {
    hint.classList.add("hidden");
  }
});

// ── All Tools page ("View All" on Home) ────────────────────────────────────
// Every tool, grouped like the reference: Study, Build, Explore, Track. Each
// card opens the same thing its Home button (or Home card) opens.
const AT_V = '3.0.661';
const AT_CATS = [
  { id: 'study', name: 'Study', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.6C10.2 5.2 7.6 4.6 3.6 4.8v13c4-.2 6.6.4 8.4 1.8 1.8-1.4 4.4-2 8.4-1.8v-13c-4-.2-6.6.4-8.4 1.8zM12 6.6v13"/></svg>' },
  { id: 'build', name: 'Build', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6 21 8.2l-9 4.6-9-4.6zM3 12.2l9 4.6 9-4.6M3 16.2l9 4.6 9-4.6"/></svg>' },
  { id: 'explore', name: 'Explore', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="at-fill" d="M2.5 20.5 9.4 9.8l3.1 4.4 2.3-3 6.7 9.3z"/><path d="M14.2 9.6V3.4l4.6 1.6-4.6 1.7"/></svg>' },
  { id: 'track', name: 'Track', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="at-fill" x="3.5" y="13" width="4.2" height="7.5" rx="1.2"/><rect class="at-fill" x="9.9" y="8.5" width="4.2" height="12" rx="1.2"/><rect class="at-fill" x="16.3" y="3.5" width="4.2" height="17" rx="1.2"/></svg>' }
];
const AT_TOOLS = [
  { id: 'quiz', name: 'Bible Quiz', cat: 'study', img: `assets/icons/quick-quiz-blue.png?v=${AT_V}`, tone: '#1d4ed8', open: el => window.openBibleQuiz?.(el) },
  { id: 'sermon', name: 'Sermon Notes', cat: 'study', img: `assets/icons/quick-sermon-podium.png?v=${AT_V}`, tone: '#b45309', open: el => window.openSermonNotes?.(el) },
  { id: 'vocab', name: 'Vocab', cat: 'study', img: 'assets/icons/quick-vocab.png?v=3.0.439', tone: '#d97706', lock: 'vocab', open: el => openHomeToolFromElement(el, 'vocab') },
  { id: 'translate', name: 'Translate', cat: 'study', img: 'assets/icons/quick-translate.png?v=3.0.439', tone: '#0f8a4b', lock: 'translate', open: el => openHomeToolFromElement(el, 'translate') },
  { id: 'habits', name: 'Habit Builder', cat: 'build', img: `assets/icons/habit-builder-cut.webp?v=3.0.654`, tone: '#e11d48', tint: true, wide: true, open: el => openHabitBuilderFromWidget(el) },
  { id: 'reading', name: 'Reading Plan', cat: 'build', img: 'assets/icons/quick-reading-plan.png?v=3.0.439', tone: '#0d9488', open: el => openHomeToolFromElement(el, 'reading') },
  { id: 'memorize', name: 'Memorize', cat: 'build', img: 'assets/icons/quick-memorize.png?v=3.0.659', tone: '#5240c2', open: el => openHomeToolFromElement(el, 'memorization') },
  { id: 'journeys', name: 'Journey Maps', cat: 'explore', img: `assets/icons/quick-journeys-globe.png?v=${AT_V}`, tone: '#2563eb', open: () => openBibleAtlasPage() },
  { id: 'threads', name: 'Theological Threads', cat: 'explore', img: 'assets/icons/quick-threads.png?v=3.0.439', tone: '#a8821c', open: el => openHomeToolFromElement(el, 'threads') },
  { id: 'genealogy', name: 'Family Tree', cat: 'explore', img: 'assets/icons/quick-genealogy.png?v=3.0.576', tone: '#2f7d50', open: () => window.openGenealogyMap?.() },
  { id: 'test', name: 'Test', cat: 'track', img: 'assets/icons/quick-test.png?v=3.0.439', tone: '#be123c', lock: 'test', open: el => openHomeToolFromElement(el, 'test') }
];
let _atFilter = 'all';
function _atEsc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function renderAllTools() {
  const host = document.getElementById('atSections');
  if (!host) return;
  const q = (document.getElementById('atSearch')?.value || '').trim().toLowerCase();
  const order = ['study', 'build', 'explore', 'track'];
  let shown = 0;
  host.innerHTML = order.map(cid => {
    if (_atFilter !== 'all' && _atFilter !== cid) return '';
    const cat = AT_CATS.find(c => c.id === cid);
    const tools = AT_TOOLS.filter(t => t.cat === cid && (!q || t.name.toLowerCase().includes(q)));
    if (!tools.length) return '';
    shown += tools.length;
    const all = AT_TOOLS.filter(t => t.cat === cid).length;
    const cols = tools.length >= 4 ? 4 : 3;
    const cards = tools.map(t => {
      const locked = t.lock && typeof isFeatureUnlocked === 'function' && !isFeatureUnlocked(t.lock);
      return `<button type="button" class="at-tool${t.wide ? ' at-wide' : ''}${locked ? ' at-locked' : ''}" data-tool="${t.id}" style="--at-tone:${t.tone}" onclick="openAllToolsTool('${t.id}', this)">
        <span class="at-pic"><img src="${t.img}" alt="" loading="lazy" decoding="async">${t.tint ? `<span class="at-tint" style="-webkit-mask-image:url('${t.img}');mask-image:url('${t.img}')"></span>` : ''}</span>
        <strong>${_atEsc(t.name)}</strong>${locked ? '<span class="at-lock" aria-label="Locked"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.4"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg></span>' : ''}
      </button>`;
    }).join('');
    return `<section class="at-section" data-cat="${cid}">
      <div class="at-sec-head"><span class="at-sec-ic">${cat.icon}</span><h2>${cat.name}</h2>
        <button type="button" class="at-sec-count" onclick="setAllToolsFilter('${cid}')">${all} tool${all === 1 ? '' : 's'}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>
      <div class="at-grid" style="--at-cols:${cols}">${cards}</div>
    </section>`;
  }).join('');
  const empty = document.getElementById('atEmpty');
  if (empty) empty.hidden = shown > 0;
}
function setAllToolsFilter(cat) {
  _atFilter = cat || 'all';
  document.querySelectorAll('#atChips .at-chip').forEach(c => {
    const on = c.dataset.cat === _atFilter;
    c.classList.toggle('active', on);
    c.setAttribute('aria-selected', String(on));
  });
  renderAllTools();
  document.querySelector('#allToolsPage .at-page')?.scrollTo({ top: 0, behavior: 'smooth' });
}
function toggleAllToolsSearch(force) {
  const wrap = document.getElementById('atSearchWrap');
  const input = document.getElementById('atSearch');
  if (!wrap || !input) return;
  const open = typeof force === 'boolean' ? force : wrap.hidden;
  wrap.hidden = !open;
  document.getElementById('atSearchBtn')?.classList.toggle('on', open);
  if (open) setTimeout(() => input.focus(), 30);
  else { input.value = ''; renderAllTools(); }
}
function openAllToolsTool(id, el) {
  const t = AT_TOOLS.find(x => x.id === id);
  if (!t) return;
  if (t.lock && typeof isFeatureUnlocked === 'function' && !isFeatureUnlocked(t.lock)) {
    el?.classList.remove('lock-shake'); void el?.offsetWidth; el?.classList.add('lock-shake');
    if (typeof showLockedFeatureModal === 'function') showLockedFeatureModal();
    return;
  }
  t.open(el);
}
function openAllTools() {
  const prev = document.querySelector('.screen.active');
  if (typeof closeHomeSearch === 'function') closeHomeSearch();
  _atFilter = 'all';
  toggleAllToolsSearch(false);
  setAllToolsFilter('all');
  setNavActive('tools');
  hideBottomNav();
  showScreen('allToolsPage');
  hideBottomNav();
  if (prev?.id === 'homeScreen' && typeof _appAnimateActiveWithPrevious === 'function') _appAnimateActiveWithPrevious(prev, 'app-slide-in-right');
}
function closeAllTools() { showNavPage('home'); }

// ── Bottom bar bubble ───────────────────────────────────────────────────────
// A glassy bubble sits behind the open tab and slides to the one you tap. You
// can also press and drag across the bar: the bubble follows your finger and
// opening happens when you let go (Liquid Glass-style). Hidden while the bar is
// collapsed to the single Home button.
(function initNavBubble() {
  const nav = document.getElementById('bottomNav');
  const bubble = document.getElementById('bnBubble');
  if (!nav || !bubble) return;
  const items = () => [...nav.querySelectorAll('.bn-item')];
  const collapsed = () => /(?:^|\s)(?:mercies|habits|home)-collapsed(?:\s|$)/.test(nav.className);
  let pid = null, startX = 0, dragging = false, dragEndAt = 0;
  function place(x, w, scale, instant) {
    if (instant) bubble.style.transition = 'none';
    bubble.style.width = `${w}px`;
    bubble.style.transform = `translateX(${x}px) scale(${scale || 1})`;
    if (instant) { void bubble.offsetWidth; bubble.style.transition = ''; }
  }
  function rectOf(el) {
    const nr = nav.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - nr.left - nav.clientLeft, w: r.width };
  }
  let lastActive = null;
  function sync(instant) {
    if (dragging) return;
    const act = nav.querySelector('.bn-item.active');
    if (collapsed() || !act || !nav.getBoundingClientRect().width) { bubble.style.opacity = '0'; lastActive = null; return; }
    const { x, w } = rectOf(act);
    const first = lastActive === null || bubble.style.opacity !== '1';
    bubble.style.opacity = '1';
    place(x, w, 1, instant || first);
    lastActive = act;
  }
  window._bnBubbleSync = sync;
  function nearest(clientX) {
    let best = null, bd = Infinity;
    for (const it of items()) { const r = it.getBoundingClientRect(); const d = Math.abs(clientX - (r.left + r.width / 2)); if (d < bd) { bd = d; best = it; } }
    return best;
  }
  function endDrag() {
    dragging = false; pid = null;
    nav.classList.remove('bn-dragging');
    items().forEach(i => i.classList.remove('bn-hover'));
  }
  nav.addEventListener('pointerdown', e => {
    if (collapsed() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    pid = e.pointerId; startX = e.clientX; dragging = false;
  });
  nav.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return;
    if (!dragging) {
      if (Math.abs(e.clientX - startX) < 10) return;
      dragging = true;
      nav.classList.add('bn-dragging');
      try { nav.setPointerCapture(pid); } catch (err) {}
      bubble.style.opacity = '1';
    }
    const nr = nav.getBoundingClientRect();
    const w = items()[0].getBoundingClientRect().width;
    const x = Math.max(2, Math.min(nr.width - w - 2, e.clientX - nr.left - w / 2));
    place(x, w, 1.07, true);
    const hover = nearest(e.clientX);
    items().forEach(i => i.classList.toggle('bn-hover', i === hover));
  });
  const finish = e => {
    if (e.pointerId !== pid) return;
    if (!dragging) { pid = null; return; }
    const target = nearest(e.clientX);
    endDrag();
    dragEndAt = Date.now();
    if (target && !target.classList.contains('active')) target.click();
    else sync();
  };
  nav.addEventListener('pointerup', finish);
  nav.addEventListener('pointercancel', e => { if (e.pointerId === pid) { endDrag(); sync(); } });
  // The browser's own click after a drag would hit wherever the finger started.
  nav.addEventListener('click', e => {
    if (e.isTrusted && Date.now() - dragEndAt < 450) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  new MutationObserver(() => sync(true)).observe(nav, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', () => sync(true));
  requestAnimationFrame(() => sync(true));
  setTimeout(() => sync(true), 1200);
})();

function setMerciesNavCollapsed(collapsed) {
  const nav = document.getElementById('bottomNav');
  if (!nav) return;
  const isMercies = document.getElementById('merciesPage')?.classList.contains('active');
  nav.classList.toggle('mercies-collapsed', !!collapsed && isMercies);
}

function setHomeNavCollapsed(collapsed) {
  const nav = document.getElementById('bottomNav');
  if (!nav) return;
  // The Home nav should always stay open and never collapse.
  nav.classList.remove('home-collapsed');
}

function expandMerciesNavTemporarily() {
  setMerciesNavCollapsed(false);
  clearTimeout(_merciesNavCollapseTimer);
  _merciesNavCollapseTimer = setTimeout(() => setMerciesNavCollapsed(true), 3000);
}

function expandMerciesNavOnEntry() {
  // Open with the nav already collapsed (no expand-then-collapse flicker).
  clearTimeout(_merciesNavCollapseTimer);
  setMerciesNavCollapsed(true);
}

function bindMerciesNavCollapse() {
  const scroll = document.getElementById('merciesScroll');
  const nav = document.getElementById('bottomNav');
  if (!scroll || !nav || _merciesNavScrollBound) return;
  _merciesNavScrollBound = true;
  nav.addEventListener('click', e => {
    if (nav.classList.contains('mercies-collapsed')) {
      e.preventDefault();
      e.stopPropagation();
      expandMerciesNavTemporarily();
    }
  }, true);
  scroll.addEventListener('scroll', () => {
    if (!document.getElementById('merciesPage')?.classList.contains('active')) return;
    clearTimeout(_merciesNavCollapseTimer);
    setMerciesNavCollapsed(true);
  }, { passive: true });
}

function expandHomeNavTemporarily() {
  setHomeNavCollapsed(false);
  clearTimeout(_homeNavCollapseTimer);
}

function expandHomeNavOnEntry() {
  setHomeNavCollapsed(false);
  clearTimeout(_homeNavCollapseTimer);
}

function bindHomeNavCollapse() {
  const nav = document.getElementById('bottomNav');
  if (!nav || _homeNavScrollBound) return;
  _homeNavScrollBound = true;
  nav.classList.remove('home-collapsed');
}

function setHabitsNavCollapsed(collapsed) {
  const nav = document.getElementById('bottomNav');
  if (!nav) return;
  const isHabits = document.getElementById('habitsPage')?.classList.contains('active');
  nav.classList.toggle('habits-collapsed', !!collapsed && isHabits);
}

function expandHabitsNavTemporarily() {
  setHabitsNavCollapsed(false);
  clearTimeout(_habitsNavCollapseTimer);
  _habitsNavCollapseTimer = setTimeout(() => setHabitsNavCollapsed(true), 3000);
}

function expandHabitsNavOnEntry() {
  // Open with the nav already collapsed (no expand-then-collapse flicker).
  clearTimeout(_habitsNavCollapseTimer);
  setHabitsNavCollapsed(true);
}

function bindHabitsNavCollapse() {
  const nav = document.getElementById('bottomNav');
  if (!nav || _habitsNavScrollBound) return;
  _habitsNavScrollBound = true;
  nav.addEventListener('click', e => {
    if (nav.classList.contains('habits-collapsed')) {
      if (e.target?.closest?.('.bn-item[data-page="home"]')) return;
      e.preventDefault();
      e.stopPropagation();
      expandHabitsNavTemporarily();
    }
  }, true);
}

let _prevNavPage = 'home';
let _activeScreenId = 'homeScreen';
let _nextScreenTransition = null;
let _screenTransitionTimer = null;

function _setNextScreenTransition(type) {
  _nextScreenTransition = type || null;
}

function _inferScreenTransition(fromId, toId) {
  if (!fromId || !toId || fromId === toId) return null;

  if (fromId === 'homeScreen' && toId === 'profilePage') return 'profile-in';
  if (fromId === 'profilePage' && toId === 'homeScreen') return 'profile-out';

  if (fromId === 'profilePage' && toId === 'settingsScreen') return 'slide-forward';
  if (fromId === 'settingsScreen' && toId === 'profilePage') return 'slide-back';

  const swipePages = new Set(['merciesPage', 'newLearnMenu', 'advancedLearnMenu', 'basicVerbsLearnMenu', 'advVerbsLearnMenu']);
  if (fromId === 'homeScreen' && swipePages.has(toId)) return 'slide-forward';
  if (toId === 'homeScreen' && swipePages.has(fromId)) return 'slide-back';

  const toolPages = new Set(['habitsPage', 'memorizationPage', 'readingPlanPage', 'threadsPage', 'learnMenu', 'translateMenu', 'translateScreen', 'testMenu', 'testScreen']);
  if (fromId === 'homeScreen' && toolPages.has(toId)) return 'tool-open';
  if (toId === 'homeScreen' && toolPages.has(fromId)) return 'tool-close';

  return null;
}

function _clearScreenTransitionClasses(el) {
  if (!el) return;
  el.classList.remove(
    'screen-entering',
    'screen-leaving',
    'screen-profile-in-enter',
    'screen-profile-in-leave',
    'screen-profile-out-enter',
    'screen-profile-out-leave',
    'screen-slide-forward-enter',
    'screen-slide-forward-leave',
    'screen-slide-back-enter',
    'screen-slide-back-leave',
    'screen-tool-open-enter',
    'screen-tool-open-leave',
    'screen-tool-close-enter',
    'screen-tool-close-leave',
    'app-screen-underlay',
    'app-screen-animating',
    'app-screen-expanding',
    'app-screen-collapsing',
    'app-slide-in-right',
    'app-slide-in-left',
    'app-slide-out-right',
    'app-slide-out-left'
  );
}

function _animateScreenSwap(prev, target, transition) {
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (!prev || !target || prev === target || !transition || reduceMotion) {
    if (prev && prev !== target) prev.classList.remove('active');
    return;
  }

  clearTimeout(_screenTransitionTimer);
  document.body?.classList.add('screen-transitioning');
  _clearScreenTransitionClasses(prev);
  _clearScreenTransitionClasses(target);
  prev.classList.add('screen-leaving', `screen-${transition}-leave`);
  target.classList.add('screen-entering', `screen-${transition}-enter`);

  _screenTransitionTimer = setTimeout(() => {
    if (prev !== target && prev.id !== _activeScreenId) prev.classList.remove('active');
    _clearScreenTransitionClasses(prev);
    _clearScreenTransitionClasses(target);
    document.body?.classList.remove('screen-transitioning');
  }, 430);
}

// Move the live Community content back into its own page. The Disciple Group tab
// inside Praises borrows the real #commScroll element (so every community handler
// and element id keeps working with no duplicates); this returns it home.
function _restoreCommScrollHome() {
  const cs = document.getElementById('commScroll');
  const home = document.getElementById('communityPage');
  if (cs && home && cs.parentElement !== home) home.appendChild(cs);
  const title = document.querySelector('#commScroll .comm-hero-title');
  if (title) title.textContent = 'Community';
}

// Praises page tabs: "Praises" (the native feed) and "Disciple Group" (a live copy
// of the Community feed, just retitled). Disciple Group relocates the real
// #commScroll into the Praises page so it stays a single source of truth.
function showPraisesTab(tab) {
  const tabbar = document.getElementById('praisesTabbar');
  tabbar?.querySelectorAll('.praises-tab').forEach(b => {
    b.classList.toggle('active', b.dataset.ptab === tab);
  });
  const feed = document.getElementById('merciesScroll');
  const dgPane = document.getElementById('discipleGroupPane');
  const page = document.getElementById('merciesPage');

  if (tab === 'disciple') {
    const cs = document.getElementById('commScroll');
    if (cs && dgPane && cs.parentElement !== dgPane) dgPane.appendChild(cs);
    const title = document.querySelector('#commScroll .comm-hero-title');
    if (title) title.textContent = 'Disciple Group';
    if (feed) feed.hidden = true;
    if (dgPane) dgPane.hidden = false;
    page?.classList.add('dg-active');
    if (typeof showLbTab === 'function') showLbTab('posts');
  } else {
    _restoreCommScrollHome();
    if (dgPane) dgPane.hidden = true;
    if (feed) feed.hidden = false;
    page?.classList.remove('dg-active');
  }
  if (page) page.scrollTop = 0;
  document.getElementById('praisesTabbar')?.classList.remove('scrolled');
}

// Drop a subtle shadow under the sticky Praises tab bar once the feed scrolls.
let _praisesScrollBound = false;
function _bindPraisesScrollShadow() {
  if (_praisesScrollBound) return;
  const page = document.getElementById('merciesPage');
  const bar = document.getElementById('praisesTabbar');
  if (!page || !bar) return;
  _praisesScrollBound = true;
  page.addEventListener('scroll', () => {
    bar.classList.toggle('scrolled', page.scrollTop > 4);
  }, { passive: true });
}

function showNavPage(page) {
  // Guests are limited to the Rhema reader.
  if (_guestMode && page !== 'rhema') { _guestEnsureRhema(); return; }
  // Praises (mercies) and Community are retired from the main experience — send
  // any lingering navigation to those pages home instead. (Feature code is kept.)
  if (page === 'mercies' || page === 'community') page = 'home';
  if (_isDesktopStudyShell() && (page === 'community' || page === 'mercies')) page = 'home';
  const previousScreen = document.querySelector('.screen.active');
  const fromId = previousScreen?.id || _activeScreenId;
  if (page === 'home' && _appSlideHomeFromCurrent()) return;
  // Forget any expand-origin from a prior open; a fresh expand (if this open is
  // one) re-sets it right after. Keeps slide-opened screens closing as slides.
  _appActiveExpandId = null;
  _appActiveExpandRect = null;
  if (page !== 'home') closeHomeSearch();
  // The Disciple Group tab may have borrowed the community content — return it
  // before showing the real Community page so that page is never left empty.
  if (page === 'community') _restoreCommScrollHome();
  // Keep habits and mercies feed listeners alive across navigation so data renders
  // instantly on return. They are torn down on sign-out inside __onAuthStateReady.
  if (page !== 'mercies' && _merciesJournalUnsub) { _merciesJournalUnsub(); _merciesJournalUnsub = null; }
  if (page === 'lessons') {
    const cur = document.querySelector('.screen.active');
    if (cur?.id === 'communityPage') _prevNavPage = 'community';
    else if (cur?.id === 'profilePage') _prevNavPage = 'profile';
    else _prevNavPage = 'home';
  }
  setNavActive(page);
  showBottomNav();
  if (page === 'home') {
    showScreen('homeScreen');
    populateHomeScreen();
    _startHomeFlip();
    bindHomeNavCollapse();
    expandHomeNavOnEntry();
  } else if (page === 'profile') {
    showScreen('profilePage');
    hideBottomNav();
    updateProfileUI();
    // You sits at the right end of the bar, so it slides in from the right.
    if (fromId === 'homeScreen' && !_appSuppressNextSlideIn) _appAnimateActiveWithPrevious(previousScreen, 'app-slide-in-right');
  } else if (page === 'habits') {
    showScreen('habitsPage');
    startHabitsPage();
    bindHabitsNavCollapse();
    expandHabitsNavOnEntry();
    if (fromId === 'homeScreen' && !_appSuppressNextSlideIn) _appAnimateActiveWithPrevious(previousScreen, 'app-slide-in-right');
  } else if (page === 'memorization') {
    openMemorizationPage();
    if (fromId === 'homeScreen' && !_appSuppressNextSlideIn) _appAnimateActiveWithPrevious(previousScreen, 'app-slide-in-right');
  } else if (page === 'community') {
    showScreen('communityPage');
    localStorage.setItem('communityLastVisit', Date.now().toString());
    document.getElementById('commNavDot')?.classList.add('hidden');
    showLbTab('posts');
    if (fromId === 'homeScreen' && !_appSuppressNextSlideIn) _appAnimateActiveWithPrevious(previousScreen, 'app-slide-in-right');
  } else if (page === 'mercies') {
    showScreen('merciesPage');
    _bindPraisesScrollShadow();
    showPraisesTab('praises');
    updatePraiseStreakUI();
    startMerciesFeed();
    bindMerciesNavCollapse();
    expandMerciesNavOnEntry();
    if (fromId === 'homeScreen' && !_appSuppressNextSlideIn) _appAnimateActiveWithPrevious(previousScreen, 'app-slide-in-right');
    setTimeout(() => startPraisesCoach(false), 650);
  } else if (page === 'lessons') {
    hideBottomNav();
    showNewLearnMenu();
    if (fromId === 'homeScreen' && !_appSuppressNextSlideIn) {
      const activeId = document.querySelector('.screen.active')?.id;
      if (activeId && activeId !== fromId && activeId !== 'homeScreen') _appAnimateActiveWithPrevious(previousScreen, 'app-slide-in-right');
    }
  } else if (page === 'rhema') {
    showRhema();
  } else if (page === 'sermons') {
    showNavPage_sermons();
    return;
  }
  setTimeout(_applyPendingAppUpdateReload, 50);
}

// Tool screens that must always open scrolled to the top (full-bleed tools).
const _scrollTopOnOpenScreens = new Set([
  'learnMenu', 'learnScreen', 'translateMenu', 'translateScreen',
  'testMenu', 'testScreen', 'memorizationPage', 'readingPlanPage', 'threadsPage'
]);
// Screens that drive their own bespoke open/slide/collapse motion — skip the
// generic entrance reveal so the two don't fight.
const _noScreenEntrance = new Set([
  'newLearnMenu', 'learnScreen', 'memorizationPage', 'readingPlanPage',
  'journeysPage', 'atlasPage', 'atlasDetailPage'
]);
// One-shot, self-cleaning entrance reveal (see .screen-enter in style.css).
// Opacity-only, so it can't disturb position:fixed descendants like the nav.
function _playScreenEntrance(target, id) {
  if (_noScreenEntrance.has(id)) return;
  // A bespoke screen transition is mid-flight (e.g. journeys folding back to
  // home) — it manages its own reveal; don't fade over the top of it.
  if (document.body?.classList.contains('app-screen-motion')) return;
  target.classList.remove('screen-enter');
  void target.offsetWidth; // restart the animation on re-navigation
  target.classList.add('screen-enter');
  const done = () => {
    target.classList.remove('screen-enter');
    target.removeEventListener('animationend', done);
  };
  target.addEventListener('animationend', done);
  setTimeout(done, 520); // fallback if animationend doesn't fire
}

function showScreen(id) {
  if (id !== 'homeScreen') _stopHomeFlip();
  closeLearnSideMenu();

  _activeScreenId = id;

  // Was this screen already on-screen before this call? (e.g. a bespoke
  // close animation like journeys' collapse-to-home reveals the target
  // underneath first, then calls showNavPage.) If so, don't replay the
  // entrance — re-fading an already-visible screen reads as a flash.
  const targetPre = document.getElementById(id);
  const targetWasVisible = !!(targetPre && targetPre.classList.contains('active'));

  screens.forEach(screen => {
    const el = document.getElementById(screen);
    if (el) {
      el.classList.remove("active");
      _clearScreenTransitionClasses(el);
    }
  });

  const target = document.getElementById(id);
  if (target) {
    target.classList.add("active");
    if (targetWasVisible) target.classList.remove('screen-enter'); // no re-fade on an already-shown screen
    else _playScreenEntrance(target, id);
  }
  // These full-bleed tools should always open at the very top, never where the
  // user last left them scrolled.
  if (target && _scrollTopOnOpenScreens.has(id)) {
    const resetTop = () => {
      try {
        target.scrollTop = 0;
        target.querySelectorAll('[class*="-scroll"], .learn-content').forEach(el => { el.scrollTop = 0; });
      } catch {}
    };
    resetTop();
    requestAnimationFrame(resetTop);
  }
  if (id !== 'merciesPage') setMerciesNavCollapsed(false);
  if (id !== 'homeScreen') setHomeNavCollapsed(false);
  if (id !== 'habitsPage') setHabitsNavCollapsed(false);

  _syncHomeViewportState(id);
  document.body?.classList.toggle('memorization-active', id === 'memorizationPage');
  document.documentElement?.classList.toggle('memorization-active', id === 'memorizationPage');
  document.body?.classList.toggle('reading-plan-active', id === 'readingPlanPage');
  document.documentElement?.classList.toggle('reading-plan-active', id === 'readingPlanPage');
  document.body?.classList.toggle('all-tools-active', id === 'allToolsPage');
  document.documentElement?.classList.toggle('all-tools-active', id === 'allToolsPage');
  document.body?.classList.toggle('journeys-active', id === 'journeysPage' || id === 'atlasPage');
  document.documentElement?.classList.toggle('journeys-active', id === 'journeysPage' || id === 'atlasPage');
  _updateAppHeaderForScreen(id);
}

function _syncHomeViewportState(id) {
  const isHome = id === "homeScreen";
  if (isHome) {
    applyHomeBackdrop(localStorage.getItem("homeBackdrop") || "none");
    showBottomNav();
  } else {
    _clearPageHomeBackdrop();
  }
}

function _bindHomeLaunchFeedback() {
  if (window.__homeLaunchFeedbackBound) return;
  window.__homeLaunchFeedbackBound = true;
  document.addEventListener('click', event => {
    const launcher = event.target?.closest?.('#homeScreen .home-habit-widget, #homeScreen .home-action-tile');
    if (!launcher) return;
    launcher.classList.remove('launching');
    void launcher.offsetWidth;
    launcher.classList.add('launching');
    setTimeout(() => launcher.classList.remove('launching'), 520);
  }, true);
}

let _journeySelectedId = BIBLE_JOURNEYS[0]?.id || '';
const RP_NAME_LOOKUP = (() => {
  const map = {};
  RP_BOOKS.forEach(b => {
    map[_rpNormName(b.name)] = b.code;
    map[_rpNormName(b.name).replace(/\s/g, "")] = b.code;
  });
  // common abbreviations / alternates
  Object.assign(map, {
    "gen":"GEN","ex":"EXO","exod":"EXO","lev":"LEV","num":"NUM","deut":"DEU","dt":"DEU",
    "josh":"JOS","judg":"JDG","jdg":"JDG","1 sam":"1SA","2 sam":"2SA","1sam":"1SA","2sam":"2SA",
    "1 kgs":"1KI","2 kgs":"2KI","1kgs":"1KI","2kgs":"2KI","1 chr":"1CH","2 chr":"2CH","ps":"PSA","psalm":"PSA",
    "prov":"PRO","eccl":"ECC","song":"SNG","song of songs":"SNG","isa":"ISA","jer":"JER","lam":"LAM",
    "ezek":"EZK","dan":"DAN","hos":"HOS","joel":"JOL","amos":"AMO","obad":"OBA","jonah":"JON","mic":"MIC",
    "nah":"NAM","hab":"HAB","zeph":"ZEP","hag":"HAG","zech":"ZEC","mal":"MAL",
    "matt":"MAT","mt":"MAT","mk":"MRK","mark":"MRK","lk":"LUK","luke":"LUK","jn":"JHN","john":"JHN",
    "acts":"ACT","rom":"ROM","1 cor":"1CO","2 cor":"2CO","1cor":"1CO","2cor":"2CO","gal":"GAL","eph":"EPH",
    "phil":"PHP","php":"PHP","col":"COL","1 thess":"1TH","2 thess":"2TH","1thess":"1TH","2thess":"2TH",
    "1 tim":"1TI","2 tim":"2TI","1tim":"1TI","2tim":"2TI","tit":"TIT","phlm":"PHM","heb":"HEB","jas":"JAS",
    "1 pet":"1PE","2 pet":"2PE","1pet":"1PE","2pet":"2PE","1 jn":"1JN","2 jn":"2JN","3 jn":"3JN",
    "1jn":"1JN","2jn":"2JN","3jn":"3JN","jude":"JUD","rev":"REV"
  });
  return map;
})();
window.rhemaDeviceBackupNow = _deviceBackupFlush;
document.addEventListener('visibilitychange', () => { if (document.hidden && _devBackupUid) _deviceBackupFlush(); });
(function initHomePlanWidget() {
  const start = () => {
    try { _rpDedupePlansLocal(); } catch {}
    renderHomePlanWidget();
    const home = document.getElementById('homeScreen');
    if (home) new MutationObserver(() => { if (home.classList.contains('active')) renderHomePlanWidget(); })
      .observe(home, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) _rpRefreshSurfaces(); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);
})();
const MEM_SOUNDALIKE_WORDS = (() => {
  const map = new Map();
  const add = (a, b) => {
    if (a === b) return;
    if (!map.has(a)) map.set(a, new Set());
    map.get(a).add(b);
  };
  MEM_SOUNDALIKE_PAIRS.forEach(([a, b]) => { add(a, b); add(b, a); });
  return map;
})();

window.openMemorizationPage = openMemorizationPage;

window.setMemorizationHubTab = setMemorizationHubTab;
window.openMemorizationWorkshop = openMemorizationWorkshop;
window.closeMemorizationWorkshop = closeMemorizationWorkshop;

window.openMemorizationSaved = openMemorizationSaved;
window.deleteMemorizationSaved = deleteMemorizationSaved;
window.setMemorizationSavedFilter = setMemorizationSavedFilter;

function _memWords(text = '', { removeFillers = false } = {}) {
  const raw = String(text || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const out = [];
  raw.forEach(word => {
    if (removeFillers && MEM_FILLER_WORDS.has(word)) return;
    if (removeFillers && out[out.length - 1] === word) return;
    out.push(word);
  });
  return out;
}

function _memWords(text = '', { removeFillers = false } = {}) {
  const raw = _memNormalizeSpeechText(text)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const out = [];
  raw.forEach(word => {
    const expanded = MEM_CONTRACTIONS[word];
    if (expanded) {
      expanded.split(/\s+/).forEach(part => {
        if (removeFillers && MEM_FILLER_WORDS.has(part)) return;
        if (removeFillers && out[out.length - 1] === part) return;
        out.push(part);
      });
      return;
    }
    if (removeFillers && MEM_FILLER_WORDS.has(word)) return;
    if (removeFillers && out[out.length - 1] === word) return;
    out.push(word);
  });
  return out;
}

function _memDisplayTokens(text = '') {
  return String(text || '').match(/[A-Za-z0-9]+(?:['’][A-Za-z0-9]+)?|[^\sA-Za-z0-9]+/g) || [];
}

function _memDisplayTokens(text = '') {
  return String(text || '').split(/(\s+)/).filter(part => part.length);
}

window.openMemorizationProgress = openMemorizationProgress;
window.closeMemorizationProgress = closeMemorizationProgress;

window.dragMemorizationThirdWord = dragMemorizationThirdWord;
window.selectMemorizationThirdWord = selectMemorizationThirdWord;
window.dropMemorizationThirdWord = dropMemorizationThirdWord;
window.placeSelectedMemorizationThirdWord = placeSelectedMemorizationThirdWord;
window.resetMemorizationThirdDrop = resetMemorizationThirdDrop;
window.checkMemorizationThirdDrop = checkMemorizationThirdDrop;

window.shuffleMemorizationScramble = shuffleMemorizationScramble;
window.checkMemorizationScramble = checkMemorizationScramble;
window.memFixGroup = memFixGroup;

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
let _calViewYear = new Date().getFullYear();
let _calViewMonth = new Date().getMonth();
let _calGCalLinked = localStorage.getItem('calGCalConnected') === '1';

function openHomeSettings() {
  hideBottomNav();
  showSettings();
}

const learnCard = document.getElementById("learnCard");

learnCard.addEventListener("touchstart", e => {
  startX = e.touches[0].clientX;
});

learnCard.addEventListener("touchend", e => {
  endX = e.changedTouches[0].clientX;
  const diff = startX - endX;

  if (diff > 50) nextLearnCard();
  if (diff < -50) prevLearnCard();
});

document.getElementById("answerInput").addEventListener("keydown", e => {
  if (e.key === "Enter") {
    submitAnswer();
  }
});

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

// Apply immediately at script parse (script sits at the end of <body>, so the
// picker buttons already exist) — avoids a flash of the classic look on launch.
applyAppSkin(localStorage.getItem("appSkin") || "classic");

(function bindHomeHeroScroll() {
  const go = () => {
    const scroll = document.getElementById('homeScroll'), bg = document.getElementById('homeHeroBg');
    if (!scroll || !bg) return;
    scroll.addEventListener('scroll', () => { bg.style.transform = `translateY(${-Math.min(scroll.scrollTop, 400)}px)`; }, { passive: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();




// load saved preference
window.addEventListener("load", () => {
  const savedTheme = localStorage.getItem("appTheme") || "royal";
  // Dark mode is now independent of the chosen color theme. Treat the legacy
  // forced "midnight" theme as dark-on for backward compatibility.
  const isDark = localStorage.getItem("darkMode") === "true" || savedTheme === "midnight";

  const toggle = document.getElementById("darkModeToggle");
  if (toggle) toggle.checked = isDark;

  localStorage.setItem("darkMode", isDark ? "true" : "false");

  applyAppTheme(savedTheme);
  applyMatchHomeThemeMode();
  applyToolsMatchThemeColorMode();
  applyHomeBackdrop(localStorage.getItem("homeBackdrop") || "none");
  _syncHomeViewportState(document.querySelector(".screen.active")?.id || "homeScreen");
});

let translationXPCount =
  Number(localStorage.getItem("translationXPCount")) || 0;

function hideKnownWordsModal() {
  document.getElementById("knownWordsModal").classList.remove("open");
}

function closeKnownWordsModal(event) {
  if (event.target.id === "knownWordsModal") {
    hideKnownWordsModal();
  }
}

function hideKnownWordsModal() {
  document.getElementById("knownWordsModal").classList.remove("open");
}

function closeKnownWordsModal(event) {
  if (event.target.id === "knownWordsModal") {
    hideKnownWordsModal();
  }
}

  setTimeout(() => {
  const menuBtn = document.getElementById('learnMenuBtn');
  if (menuBtn) {
    menuBtn.classList.add('menu-hint');
  }
}, 500);

document.addEventListener("DOMContentLoaded", initLessonModeSwipe);

document.addEventListener("DOMContentLoaded", () => {
  setTimeout(maybeShowHomeIntroModal, 450);
});

let profileData = JSON.parse(localStorage.getItem("profileData")) || {
  firstName: "",
  lastName: "",
  color: "#d4a93a",
  xp: 0,
  isCreated: false,
  greekExperience: "new"
};

// Assign an escalating military-style medal icon to each rank tier so the badge
// visibly "levels up" as XP climbs (3 ranks per icon, capped at the top icon).
(function _assignRankIcons() {
  const tiers = ["shield", "military_tech", "workspace_premium", "stars", "verified", "emoji_events", "diamond"];
  PROFILE_RANKS.forEach((rank, i) => {
    rank.icon = tiers[Math.min(tiers.length - 1, Math.floor(i / 3))];
  });
})();

function getProfileTitle() {
  return getProfileTitleFromXP(profileData.xp || 0);
}

function getNextTitleXP(xp) {
  const nextRank = PROFILE_RANKS.find(rank => xp < rank.xp);
  return nextRank ? nextRank.xp : null;
}

function getPreviousTitleXP(xp) {
  let previousXP = 0;

  PROFILE_RANKS.forEach(rank => {
    if (xp >= rank.xp) {
      previousXP = rank.xp;
    }
  });

  return previousXP;
}

function getProfileTitle() {
  return getProfileTitleFromXP(profileData.xp || 0);
}
// Sheets sit at the top of the page so the bottom bar and screen animations
// never cover or clip them.
(function _youLiftSheets() {
  const lift = () => document.querySelectorAll('#profilePage > .you-sheet, #profilePage > #youScrim, #profilePage > #youStylePop').forEach(el => document.body.appendChild(el));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lift); else lift();
})();
Object.assign(window, { openYouSheet, closeYouSheet, youSetDark, youPickColor, youPickStyle, youStyleKeep, youStyleUndo, youTextSize, youOpenVersion, youOpenMarks, youOpenStudyTool, youRefresh });

function getNextTitleXP(xp) {
  const nextRank = PROFILE_RANKS.find(rank => xp < rank.xp);
  return nextRank ? nextRank.xp : null;
}

function getPreviousTitleXP(xp) {
  let previous = PROFILE_RANKS[0]?.xp || 0;

  PROFILE_RANKS.forEach(rank => {
    if (xp >= rank.xp) previous = rank.xp;
  });

  return previous;
}

let appStartTime = Date.now();
let totalStudySeconds =
  Number(localStorage.getItem("totalStudySeconds")) || 0;

setInterval(() => {
  totalStudySeconds += 10;
  localStorage.setItem("totalStudySeconds", totalStudySeconds);
}, 10000);

let achievements =
  JSON.parse(localStorage.getItem("achievements")) || [];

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
// ── Re-measure when the screen settles without a resize event ───────────────
// Sizes measured in JS (Home's cards and tools, the reader's word tiles,
// Multi-view, the iOS top strip) follow window "resize". An installed iPhone app
// can settle without one: iOS fills in the safe areas (notch, home indicator)
// a beat after a cold launch, and can hand back a different viewport when the
// app returns from the background. Then the first measurement stuck until the
// app was closed and reopened. A hidden probe sized by the viewport and the
// safe-area insets notices those changes; returning to the app and a few
// check-ins right after launch cover the rest. Each sends one (debounced)
// resize so every measurer runs again.
(function initViewportSettle() {
  if (window.RHEMA_MV_SLOT) return;
  let t = 0;
  const kick = () => { clearTimeout(t); t = setTimeout(() => window.dispatchEvent(new Event('resize')), 90); };
  const start = () => {
    const probe = document.createElement('div');
    probe.id = 'viewportProbe';
    probe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(probe);
    if (window.ResizeObserver) {
      let first = true;
      new ResizeObserver(() => { if (first) { first = false; return; } kick(); }).observe(probe);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      kick(); setTimeout(kick, 450);
    });
    window.addEventListener('pageshow', (e) => { if (e.persisted) kick(); });
    [450, 1300, 2800].forEach(ms => setTimeout(kick, ms));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

(function bindHomeFit() {
  const start = () => {
    const home = document.getElementById('homeScreen');
    if (!home) return;
    // Home shown again, its content changed size (greeting, habit progress),
    // fonts arrived, or the screen turned.
    new MutationObserver(() => { if (home.classList.contains('active')) scheduleHomeFit(); })
      .observe(home, { attributes: true, attributeFilter: ['class'] });
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(scheduleHomeFit);
      home.querySelectorAll('.hhw-main, .hjw-main, .home-greeting-wrap').forEach(el => ro.observe(el));
    }
    window.addEventListener('resize', scheduleHomeFit);
    window.addEventListener('orientationchange', scheduleHomeFit);
    document.fonts?.ready?.then(scheduleHomeFit);
    scheduleHomeFit();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

function initHomeQuickActionCarousel() {
  const row = document.querySelector('#homeScreen .home-actions-grid');
  if (!row || row.dataset.carouselReady === '1') return;
  row.dataset.carouselReady = '1';
  row.classList.remove('home-actions-bounce-left', 'home-actions-bounce-right');
}

/* =========================
   PWA INSTALL + UPDATE LOGIC
========================= */
const APP_VERSION = "3.0.676";

// Per-file versions for Rhema data bundles - only update a file's entry here
// when its data actually changes, so app version bumps don't invalidate 15 MB+ of caches.
const RHEMA_DATA_VERSIONS = {
  'rhema-nt.js':        '3.0.65',
  'rhema-critical.js':  '3.0.578',
  'rhema-critical-fallbacks.js': '3.0.177',
  'rhema-critical-extra.js': '3.0.573',
  'rhema-ot-hebrew.js': '3.0.81',
  'rhema-hebrew-lexicon.js': '3.0.592',
  'rhema-hebrew-bdb.js':    '3.0.379',
  'rhema-lxx.js':       '3.0.573',
  'rhema-lexicon.js':   '3.0.580',
  'rhema-mm.js':        '3.0.65',
  'rhema-msb.js':       '3.0.65',
  'rhema-bsb.js':       '3.0.65',
  'rhema-syntax.js':    '3.0.65',
  'rhema-scripture-notes.js': '3.0.160',
  'rhema-bible-dictionary.js': '3.0.385',
};

const UPDATE_NOTES_HTML = `
<div class="un-version-label">v3.0.676 — Tidier code, part 4</div>
<ul>
<li><strong>Behind the scenes</strong> &mdash; The Bible reader's code is now split into smaller files, one for each part (verses, word by word, Compare, the word sheet, Hebrew and more). Nothing works differently.</li>
</ul>
<div class="un-version-label">v3.0.675 — Tidier code, part 3</div>
<ul>
<li><strong>Behind the scenes</strong> &mdash; The Greek lessons, themes and styles, your profile, friends, the leaderboard, Praises and notifications each have their own code file now. Nothing works differently.</li>
</ul>
<div class="un-version-label">v3.0.674 — Tidier code, part 2</div>
<ul>
<li><strong>Behind the scenes</strong> &mdash; Studies, Maps, Reading Plans, Memorization, Habits and the Calendar each have their own code file now, which makes fixes to one tool safer for the rest. Nothing works differently.</li>
</ul>
<div class="un-version-label">v3.0.673 — Tidier code</div>
<ul>
<li><strong>Behind the scenes</strong> &mdash; The app's largest built-in data (practice sentences, Bible journey maps and the Advanced Greek answers) now lives in its own files instead of the main code file, which is a fifth smaller. Nothing works differently, and everything still works offline.</li>
</ul>
<div class="un-version-label">v3.0.672 — Tidier styles</div>
<ul>
<li><strong>Behind the scenes</strong> &mdash; The app's styles are now split into smaller files, one per feature, so fixes and changes are safer to make. Nothing looks different, and everything still works offline.</li>
</ul>
<div class="un-version-label">v3.0.671 — A lighter start</div>
<ul>
<li><strong>Opens faster</strong> &mdash; The Greek lessons now load quietly in the background right after the app opens, instead of all at once at launch, so the app is ready to use sooner. Lessons still open instantly and work offline.</li>
</ul>
<div class="un-version-label">v3.0.670 — On to the next lesson</div>
<ul>
<li><strong>Stays in your class</strong> &mdash; Finishing a lesson in Advanced, Basic Verbs or Advanced Verbs no longer drops you back in Basics. Next Lesson now opens the next lesson of the same class, and after a class's last lesson it takes you back to that class's list.</li>
</ul>
<div class="un-version-label">v3.0.669 — Reader bar stays put</div>
<ul>
<li><strong>Reference bar always there</strong> &mdash; Opening the app into the reader no longer hides the reference bar at the top. Only your own scrolling slides it away now, and coming back to the app always brings it back.</li>
<li><strong>Home holds still</strong> &mdash; Coming back to Home from Lessons (or anywhere) no longer re-measures the tools, so they stay exactly the size they were. They only adjust when something on Home actually changes, like turning the phone.</li>
</ul>
<div class="un-version-label">v3.0.668 — Steady Home tools</div>
<ul>
<li><strong>No more jumpy tools</strong> &mdash; Coming back to Home from Lessons (or anywhere), the tools and cards now rise softly into place instead of swelling past their size for a moment and getting clipped. This was most visible with the Candy and Notebook styles.</li>
</ul>
<div class="un-version-label">v3.0.667 — Back to Lessons</div>
<ul>
<li><strong>Close the reader, stay in Lessons</strong> &mdash; Open Read from Lessons and tap the home button to close it, and you land back in Lessons with Lessons lit up in the bottom bar, instead of jumping to Home.</li>
</ul>
<div class="un-version-label">v3.0.666 — Knowledge Check</div>
<ul>
<li><strong>2,400 practice questions</strong> &mdash; Every Greek lesson now has 30 fresh practice questions in the new Knowledge Check tab, next to Classes. A lesson's practice opens once you finish that lesson. Every question was written from the lesson itself and then checked by a separate fact-check pass.</li>
<li><strong>Rounds that keep you sharp</strong> &mdash; Practice ten at a time, from one lesson, a whole class, or the Daily Mix, which leans toward the ones you missed. Watch your streak, your mastered count and your stars grow.</li>
<li><strong>Livelier lesson checks</strong> &mdash; The checks inside lessons have a fresh look, a little celebration when you get one right, and the right answer is now always the one highlighted.</li>
<li><strong>Smoother Home buttons</strong> &mdash; Tapping a tool on Home gives a gentle press instead of a jump that got clipped.</li>
<li><strong>Lesson corrections</strong> &mdash; A few lesson details were corrected, including the count of prepositions in Romans 5:1–2 and an accent in John 11:27.</li>
</ul>
<div class="un-version-label">v3.0.665 — Greek Classes</div>
<ul>
<li><strong>Four classes</strong> &mdash; The Lessons tab is now Greek Classes: Basics, Advanced, Basic Verbs and Advanced Verbs, each with its progress. Tap a class to see its lessons, with a Continue marker on the next one.</li>
<li><strong>One page at a time</strong> &mdash; Lessons now open as pages you move through with Next, or by swiping. Knowledge checks sit right on the page they cover, and the last page completes the lesson or starts its quiz.</li>
<li><strong>Your colors</strong> &mdash; The new look follows the color, style and dark mode you picked. Your progress, checks and quiz scores carry over as they were.</li>
</ul>
<div class="un-version-label">v3.0.664 — Greek lessons, checked line by line</div>
<ul>
<li><strong>134 corrections</strong> &mdash; Every Greek lesson, knowledge check and quiz was fact-checked. Accents, breathing marks, verse citations, paradigm tables and explanations were corrected where they were wrong.</li>
<li><strong>Clearer rules</strong> &mdash; Liquid futures (κρινῶ) are now explained as εσ contracting, the imperfect table shows ἔλυον with its accent, and γράφω's perfect γέγραφα is shown as a second perfect with no κ.</li>
<li><strong>Answers that match</strong> &mdash; A few knowledge checks marked the wrong choice as correct or gave feedback for a different option. They now line up.</li>
</ul>
<div class="un-version-label">v3.0.663 — The full view</div>
<ul>
<li><strong>Bigger header picture</strong> &mdash; The sunrise picture now runs edge to edge across the top of Home with the open Bible on the rock in full view, fading softly into the page along the bottom.</li>
<li><strong>Even cards</strong> &mdash; Habit Builder and Reading Plan / Journey Maps are the same comfortable size, and the tools are a touch more compact so everything fits above the bottom bar.</li>
</ul>
<div class="un-version-label">v3.0.662 — A new top for Home</div>
<ul>
<li><strong>Morning on the mountain</strong> &mdash; The top of Home now has a sunrise-over-the-mountains picture with an open Bible, the Rhēma name, and your greeting. Pick a Home background picture of your own and it steps aside.</li>
<li><strong>Quick buttons</strong> &mdash; Notifications, Friends and Calendar sit together at the top right.</li>
<li><strong>Cleaner cards</strong> &mdash; Habit Builder, Reading Plan and Journey Maps each show their name like a small header with an arrow, and fewer extra words.</li>
<li><strong>Small phones</strong> &mdash; On smaller screens Home shows one row of tools so everything fits; the rest are in View All.</li>
</ul>
<div class="un-version-label">v3.0.661 — All Tools</div>
<ul>
<li><strong>All Tools</strong> &mdash; <strong>View All</strong> on Home now opens a page with every tool, grouped into Study, Build, Explore and Track. Tap a group at the top (or its &ldquo;tools&rdquo; count) to see just that group, or tap the search button to find a tool by name. Habit Builder and Journey Maps are there too.</li>
<li><strong>Cleaner Home tools</strong> &mdash; Each tool now shows just its picture and name.</li>
<li><strong>Bible Quiz in color</strong> &mdash; Bible Quiz has a blue card and picture instead of plain white.</li>
</ul>
<div class="un-version-label">v3.0.660 — A new Home and bottom bar</div>
<ul>
<li><strong>Tools at a glance</strong> &mdash; Home&rsquo;s tools are now a neat grid of cards: Bible Quiz, Sermon Notes, Memorize, Reading Plan, Theological Threads and Family Tree. Tap <strong>View All</strong> for Vocab, Translate and Test.</li>
<li><strong>Sermon Notes</strong> &mdash; A new wooden-podium picture on a warm card.</li>
<li><strong>New bottom bar</strong> &mdash; Home, Read, Lessons and You, each with its name under the icon, in your color and style. You is now on the right.</li>
<li><strong>Slide to switch</strong> &mdash; A glassy bubble marks where you are. Tap a tab, or press and slide your finger across the bar: the bubble follows, and the tab opens when you let go.</li>
<li><strong>Easier reading</strong> &mdash; A few small labels on Home and in Rhēma&rsquo;s menu are a little darker or brighter so they stand out in every color.</li>
</ul>
<div class="un-version-label">v3.0.659 — Same arrows for everyone</div>
<ul>
<li><strong>Home tool arrows</strong> &mdash; The little arrows on Home&rsquo;s tools were typed characters, so each phone drew them with whatever font it had, and on many phones (or while a font was still loading) they came out thin. They&rsquo;re now drawn the same bold way on every phone and in every style.</li>
<li><strong>Easier to see in dark mode</strong> &mdash; The arrow&rsquo;s circle is now dark in dark mode, so the arrow stands out instead of being light gray on white.</li>
</ul>
<div class="un-version-label">v3.0.658 — Cleaner Home tools</div>
<ul>
<li><strong>No more glowing boxes</strong> &mdash; The soft glows under each Home tool&rsquo;s picture could show up on iPhone as glowing boxes with sharp corners. The tools now have clean edges with no glow, and the pictures keep their colors.</li>
</ul>
<div class="un-version-label">v3.0.657 — Close buttons where you expect them</div>
<ul>
<li><strong>You page sheets</strong> &mdash; The X that closes Account, Look, Reading, Reminders and Lessons now sits in the top-right corner of each sheet, and the guide peeks in just beside it. You can still swipe a sheet down or tap outside it to close.</li>
</ul>
<div class="un-version-label">v3.0.656 — A cleaner bottom bar</div>
<ul>
<li><strong>No more dark band</strong> &mdash; The bottom bar&rsquo;s big shadow spread up behind it like a band of color and over the bottoms of Home&rsquo;s tools. It&rsquo;s now a small, soft shadow, and the tool cards&rsquo; own shadows fade out cleanly instead of stopping in a straight line.</li>
</ul>
<div class="un-version-label">v3.0.655 — Habit notes with no limit</div>
<ul>
<li><strong>Write as much as you want</strong> &mdash; Habit Builder&rsquo;s daily notes and each habit&rsquo;s description no longer stop at a set number of characters. The note box grows as you write and scrolls when it&rsquo;s long, and Save always stays in view.</li>
<li><strong>Reminders stay tidy</strong> &mdash; A Reading Plan reminder shows just the day&rsquo;s reading, even if that day&rsquo;s note is long.</li>
</ul>
<div class="un-version-label">v3.0.654 — A cleaner Habit Builder, and dark mode touch-ups</div>
<ul>
<li><strong>Habit Builder picture</strong> &mdash; The calendar picture on Home and at the top of Habits is now cut out cleanly, so it sits right on the card instead of in a box. It&rsquo;s no longer cut off at the top, it doesn&rsquo;t cover the title or description on Habits, and in dark mode it has a soft glow instead of a bright block. It also loads faster.</li>
<li><strong>Small text, easier to read in dark mode</strong> &mdash; The &ldquo;On&rdquo; labels in Rhēma&rsquo;s menu, the picked options in Reading Plan, and Sermon Notes&rsquo; New Sermon button are a little brighter or deeper so they stand out.</li>
<li><strong>Sermon Notes</strong> &mdash; The banner at the top was too light behind its white text in dark mode (and in Chalkboard and Terminal). It&rsquo;s deeper now, so the title, description and Templates button are easy to read.</li>
<li><strong>Reading Plan</strong> &mdash; The green &ldquo;At this pace you&rsquo;d finish&rdquo; line is brighter in dark mode.</li>
</ul>
<div class="un-version-label">v3.0.653 — Bolder styles, and a cleaner Memorize picture</div>
<ul>
<li><strong>Notebook is a real notebook</strong> &mdash; Cards are outlined in pen like they were drawn by hand, some are held on with tape, labels are highlighted with a marker, your name gets a scribbled underline and a doodled star, and little doodles fill the page margins.</li>
<li><strong>Every style goes further</strong> &mdash; Blueprint has drafting corner marks and measuring lines, Scroll has curled corner flourishes and torn paper edges, Chalkboard has chalk outlines, chalk doodles and a wooden chalk tray, Terminal has screen scanlines, typed-out labels and [ bracket ] buttons, Candy has glossy shine, sprinkles and bouncy buttons, Fire has rising embers and glowing heat lines, and Nature has swaying leaf sprigs and leaves drifting down Home.</li>
<li><strong>Memorize picture fixed</strong> &mdash; The Memorize tile&rsquo;s picture had jagged holes that showed dark patches, most of all in dark mode. It&rsquo;s clean now.</li>
<li><strong>Easier-to-read bottom bar</strong> &mdash; In Chalkboard and Terminal with light mode on, the bottom bar&rsquo;s icons were faint. The bar now matches the style so they stand out.</li>
</ul>
<div class="un-version-label">v3.0.652 — Every style its own, and easier reading in every color</div>
<ul>
<li><strong>Styles feel different now</strong> &mdash; Each one has its own shapes and motion: Notebook&rsquo;s square paper and tilted tiles, Blueprint&rsquo;s dashed drafting lines, Scroll&rsquo;s double borders that unroll, Chalkboard&rsquo;s hand-drawn corners, Terminal&rsquo;s blinking cursor and flicker, Candy&rsquo;s bubbly pop, Fire&rsquo;s cut corners and glow, and Nature&rsquo;s leaf shapes that grow in. Classic stays the same.</li>
<li><strong>Dark mode, checked color by color</strong> &mdash; Every color and style was measured for readable text in light and dark. Home&rsquo;s tool tiles are now dark in dark mode instead of bright, very dark colors like Midnight get a lighter accent so buttons and labels stay readable, and button text always picks the color that reads best.</li>
<li><strong>Clearer text in light mode too</strong> &mdash; Faint gray text in a few styles is darker, and bright colors like Sky, Orange and Rose are deepened slightly where they&rsquo;re used for text.</li>
</ul>
<div class="un-version-label">v3.0.651 — Meet “You”</div>
<ul>
<li><strong>Profile is now You</strong> &mdash; Your picture and name, your streak, your highlights, notes, saved words and trails, your reading plan, and your Greek lessons, all on one screen.</li>
<li><strong>Settings, simpler</strong> &mdash; Right below, in tidy sections: Account, Look, Reading, Reminders &amp; calendar, and Lessons. Each opens a sheet from the bottom, like Rhēma&rsquo;s verse menu, and each row tells you what&rsquo;s set right now.</li>
<li><strong>Look</strong> &mdash; Light or Dark, the app style, and your color in one place. Styles show real pictures of Rhēma, and choosing one pops up a preview with Keep it or Go back. Colors are now a short, easy set, and the color you already use stays, marked &ldquo;Your color&rdquo;.</li>
<li><strong>Rhēma Nerd Page</strong> &mdash; Updated with every text, lexicon and data source Rhēma uses today.</li>
</ul>
<div class="un-version-label">v3.0.650 — Connecting your email, fixed</div>
<ul>
<li><strong>Your username still works</strong> &mdash; After you connect an email, you can sign in with your email or your username. Before, the username stopped working once the email was confirmed.</li>
<li><strong>Clear next steps</strong> &mdash; Confirming the email signs you out once. Rhēma now tells you why and has your email ready on the sign-in card. The email&rsquo;s button also brings you back to Rhēma.</li>
<li><strong>Shows as connected</strong> &mdash; Once you&rsquo;ve confirmed, Settings shows your connected email and you get a quick &ldquo;connected&rdquo; note.</li>
</ul>
<div class="un-version-label">v3.0.649 — One-tap install on Android, steadier Challenge screens</div>
<ul>
<li><strong>Get the Rhēma app</strong> &mdash; A fresh look with the guide. On Android, one tap on <strong>Install Rhēma</strong> brings up the install box right away; if your browser can&rsquo;t do that, it shows the two menu steps instead. iPhone shows the three Share-menu steps, with the video if you want it.</li>
<li><strong>Challenge My Theology</strong> &mdash; Screens no longer slide sideways or bounce, and the first screen fits your phone without scrolling.</li>
</ul>
<div class="un-version-label">v3.0.648 — Cleaner labels</div>
<ul>
<li>At a glance, Hebrew word studies, Challenge My Theology and the Bible quiz now simply say where their information comes from, with the sources right there to check.</li>
</ul>
<div class="un-version-label">v3.0.647 — Moving to the new app, made easier</div>
<ul>
<li><strong>The &ldquo;add the app again&rdquo; note is back</strong> for anyone still on the old copy. You can now set a new password without your old one, so signing in on the new app is easy, and the safety check walks you through it.</li>
<li><strong>Highlights and notes</strong> that were only on this phone (made before they synced, or while offline) are now sent to your account once, so they show up on the new app too. Your font, text size, saved words and everything else already come along.</li>
</ul>
<div class="un-version-label">v3.0.646 — Set a new password, and the email prompt over Rhēma</div>
<ul>
<li><strong>Forgot your password?</strong> &mdash; While you&rsquo;re signed in, you can set a new one without the old one: Settings &rarr; Account &rarr; Change Password, or tap &ldquo;Don&rsquo;t remember it?&rdquo; when connecting your email or in the guide&rsquo;s safety check. Other devices you&rsquo;re signed in on will ask for the new password.</li>
<li><strong>&ldquo;Remind me next time&rdquo;</strong> on the add-the-app-again note now really waits: it won&rsquo;t pop back up during this visit or for the next 12 hours.</li>
<li><strong>Connect your email</strong> now opens on top of Rhēma (and over the guide&rsquo;s safety check) instead of behind it on Home.</li>
<li><strong>Notifications</strong> &mdash; &ldquo;Studying Now&rdquo; alerts are retired along with separate studies. Every other reminder and alert is unchanged, and each kind of reminder now goes out on its own, so a problem with one can&rsquo;t hold up the others.</li>
</ul>
<div class="un-version-label">v3.0.645 — A safety check before you move</div>
<ul>
<li><strong>1-minute safety check</strong> &mdash; Before adding the app again, the guide walks you through four quick checks: the exact name you&rsquo;ll sign in with (your email, if you connected one), a test that your password really works (with a reset link if you forgot it), saving this phone&rsquo;s things to your account, and keeping the old icon until you&rsquo;re signed in on the new one.</li>
</ul>
<div class="un-version-label">v3.0.644 — Smoother tours, and moving to the new app</div>
<ul>
<li><strong>Smoother tours</strong> &mdash; The guide&rsquo;s tours no longer stutter between steps. When a step opens a different screen, the card fades and lands once in its new spot instead of jumping twice, and a first-time tour no longer cuts into one you already started.</li>
<li><strong>Add the app again for the new look</strong> &mdash; Your phone keeps the old name and icon until you add Rhēma to your Home Screen again. The guide shows the link to copy and the steps. You&rsquo;ll sign in again, so remember your password.</li>
<li><strong>Everything comes with you</strong> &mdash; Your reading spot, reader settings, sermon notes, saved sermons, memorization passages, Bible quiz history, and the tours you&rsquo;ve seen now save to your account too, so a fresh install picks up right where you left off after you sign in.</li>
</ul>
<div class="un-version-label">v3.0.643 — Reading plans sync to your account</div>
<ul>
<li><strong>Your plans on every device</strong> &mdash; Reading plans now save to your account, along with your progress and which plan is current. Sign in on another phone, or after reinstalling the app, and they&rsquo;re there.</li>
<li><strong>Plans made before signing in</strong> are added to your account the next time you sign in.</li>
<li><strong>Deleting a plan</strong> deletes it everywhere, and if two devices disagree, the most recent change wins.</li>
</ul>
<div class="un-version-label">v3.0.642 — Loading bar around the icon</div>
<ul>
<li>The loading bar now traces the rounded square around the new Rhēma icon instead of a circle, and it shows in the icon&rsquo;s blue in dark mode.</li>
</ul>
<div class="un-version-label">v3.0.641 — Disciple Builder is now Rhēma</div>
<ul>
<li><strong>A new name and icon</strong> &mdash; The app is now called Rhēma (ῥῆμα, &ldquo;a word spoken&rdquo;), named for what it does best: reading Scripture closely, word by word, with the Hebrew and Greek behind every word. Everything you use is still here, just as it was.</li>
<li><strong>A fresh welcome</strong> &mdash; The welcome screen and the guided tour now start with Rhēma.</li>
<li><strong>Home Screen</strong> &mdash; If you added the app to your Home Screen, remove it and add it again to get the new name and icon.</li>
</ul>
<div class="un-version-label">v3.0.640 — Reading ahead counts for today</div>
<ul>
<li><strong>Read ahead, stay on today</strong> &mdash; Read ahead in your reading plan and it now counts for today: today keeps today&rsquo;s date and lists everything you read (like &ldquo;Matthew 7&ndash;18&rdquo;), and the rest of the plan moves up a day for each day you read ahead, so it finishes sooner. The plan no longer thinks you&rsquo;re on a future day.</li>
<li><strong>Already ahead?</strong> &mdash; If you read ahead before this update, your plan is fixed the next time you open it: those days fold into today, your Habit Builder calendar updates, and the new finish date shows.</li>
<li><strong>Your history stays</strong> &mdash; The full schedule keeps every day you&rsquo;ve read, even after the plan re-paces (Read ahead or Spread it out).</li>
</ul>
<div class="un-version-label">v3.0.639 — The Septuagint in See the Hebrew</div>
<ul>
<li><strong>Hebrew ⇄ Greek with one tap</strong> &mdash; In the Old Testament, the new button above the tabs switches See the Hebrew to the Septuagint, the Greek Old Testament the New Testament writers often quote. It works just like the New Testament: <em>Your English</em> with the Greek word under each part, and <em>Greek order</em> phrase cards. The old, confusing Septuagint tab is gone, and your reader setting stays as it was.</li>
<li><strong>Lined up through the Hebrew</strong> &mdash; Your English is translated from the Hebrew, so each Greek word is matched through the Hebrew word behind it (MACULA Hebrew&rsquo;s word-by-word alignment), never guessed from the English. Close matches show &asymp;, and Greek that says things its own way is dotted, like ἐν γαστρὶ ἕξει (&ldquo;will have in the womb&rdquo;) in Isaiah 7:14. Tap ⓘ for the details.</li>
<li><strong>Sharper links in the New Testament and Hebrew</strong> &mdash; An English &ldquo;the&rdquo; now sits over the right Greek article (&ldquo;the world&rdquo; = τὸν κόσμον in John 3:16), and Hebrew names written as two words (עִמָּנוּ אֵל, Immanuel) show both.</li>
</ul>
<div class="un-version-label">v3.0.638 — Atlas places, checked</div>
<ul>
<li>All 516 Atlas places were checked. Pins that were off now sit on their identified sites: Kir-hareseth at Kerak, Edrei at Daraa, Succoth at Tell Deir Alla, Penuel on the Jabbok, Hazeroth at its traditional oasis, and Cana at Khirbet Qana.</li>
<li>No more doubled pins: about 30 copies of the same place (like "Penuel," "Penuel ford" and "Penuel tower") are now one entry, with all their verses kept.</li>
<li>Pins also show up for other spellings the Bible uses, like Peniel and Chinnereth.</li>
<li>Places nobody can pin down are now marked debated, and the Jerusalem sites are spread out so you can tell them apart when you zoom in.</li>
</ul>
<div class="un-version-label">v3.0.637 — Every Old Testament journey, checked</div>
<ul>
<li>All 105 Old Testament journeys were checked against the text. Each one now follows the story in order, including trips back, so Jacob returns to Bethel, Saul goes home to Gibeah, and Joab's census loops from Aroer up to Dan, Sidon and Tyre and back down to Beersheba.</li>
<li>Places the Bible names are added (Bahurim, Succoth and Penuel, Gilgal, the Jordan fords and more), and guessed waypoints the text never mentions are gone.</li>
<li>Every quote now matches the MSB word for word, and distances sit on the right leg of the trip.</li>
<li>Uncertain places say so. Tap ⓘ for notes on sites like Perath in Jeremiah 13, Ophir, Mount Sinai and which Kedesh Barak came from.</li>
</ul>
<div class="un-version-label">v3.0.636 — Map pop-ups in your map look</div>
<ul>
<li>The little journey and place pop-ups you open from the reader now match your map look (Storybook, Lantern night or Toy world): a 3D map with the guide standing at the spot, then a short card. "Open the journey" starts right at that stop.</li>
<li>The old flat offline diagram is gone. Without a connection you'll see a friendly note instead, and the journey story still works.</li>
</ul>
<div class="un-version-label">v3.0.635 — Every New Testament journey, checked</div>
<ul>
<li>All 77 New Testament journeys (the Gospels, Acts and the seven churches of Revelation) were checked against the text: each step stands at its real place, sea and lake crossings show as boat trips, guessed waypoints were removed, and places the text names were added (like Perga, Cnidus, Ptolemais, the Forum of Appius and Patmos).</li>
<li>Quotes in the journey cards match the Bible text, and places with uncertain locations say so.</li>
</ul>
<div class="un-version-label">v3.0.634 — Close places get room</div>
<ul>
<li>Journey maps now zoom right in when stops are close together (like Bethany and Jerusalem, two miles apart), so you can see the space between them instead of dots on top of each other.</li>
<li>Up close the mountains are toned down so the hills look natural, and place labels always point toward the middle of the screen so they never get cut off.</li>
</ul>
<div class="un-version-label">v3.0.633 — More journeys, checked against the text</div>
<ul>
<li>Abraham, the Exodus, Ruth, Mary and Joseph, the Magi, the flight to Egypt, Jesus around Galilee, Jesus going up to Jerusalem, the Road to Emmaus and Jonah were checked against Scripture: every step now stands at its real place, guessed waypoints were removed, and missing moments were added (Cana's wedding, the Magi going home another way, the two disciples hurrying back from Emmaus).</li>
<li>Emmaus now sits about seven miles from Jerusalem, as Luke 24:13 says.</li>
</ul>
<div class="un-version-label">v3.0.632 — Paul's journeys, stop by stop</div>
<ul>
<li>All four of Paul's journeys were rebuilt from Acts: every city and port the text names now has its own stop (Iconium, Lystra and Derbe are no longer lumped together), sea legs show a little boat, and the trips home are drawn.</li>
<li>Journey trails now follow the story, so return trips and revisits show on the map.</li>
</ul>
<div class="un-version-label">v3.0.631 — Journeys, reimagined</div>
<ul>
<li>Every Bible journey is now a simple story on a real 3D map: the guide stands at each stop, the trail fills in behind him, and one card tells you what happened there, with <strong>Read it</strong> and <strong>Next stop</strong>.</li>
<li>Pick your look with the palette button: <strong>Storybook</strong>, <strong>Lantern night</strong> or <strong>Toy world</strong>. You can also switch between Bible names and today's names.</li>
<li>Tap the journey's title for all its stops, how sure the route is, other possible routes and sources.</li>
</ul>
<div class="un-version-label">v3.0.630 — See the Greek (and Hebrew)</div>
<ul>
<li>Word by word has a new name: <strong>See the Greek</strong> in the New Testament and <strong>See the Hebrew</strong> in the Old.</li>
<li>It now leads the verse menu as a big button in your theme color, right under the highlight colors, so it's always one tap away.</li>
</ul>
<div class="un-version-label">v3.0.629 — Tidier Word by word notes</div>
<ul>
<li>The notes about your version, matches and symbols now sit behind a small ⓘ next to the tap hint, so the verse gets the room. Tap ⓘ to read them.</li>
</ul>
<div class="un-version-label">v3.0.628 — A cleaner Word by word</div>
<ul>
<li><strong>Your English</strong> now reads like the verse: each word with its Greek or Hebrew right under it, no boxes. Tap a word for a small card (how it sounds, its dictionary form and meaning, its grammar), and tap again to study it.</li>
<li><strong>Greek order / Hebrew order</strong> is now phrase by phrase: the original in its own order on top, your version underneath. Tap a word and its partner lights up in the other line.</li>
<li>Every detail is still there: "Show each word's details" brings back how each word sounds, its English, literal meaning, Strong's number and parsing.</li>
</ul>
<div class="un-version-label">v3.0.627 — The guide has big news</div>
<ul>
<li>The guide puts on a quick show of what's new: rebuilt word sheets, At a glance, smarter cross references, searching the Greek and Hebrew, Multi-view and reading plans with friends.</li>
<li>Then a drum roll for the biggest one: Challenge My Theology. Get a real claim another group makes from the Bible, open the passage, and see why you believe what you do.</li>
</ul>
<div class="un-version-label">v3.0.626 — Clearer theology challenges</div>
<ul>
<li>Each challenge now explains what the group means by its claim, in plain words.</li>
<li>A new "The passage they use" card shows the verses in your version, highlights the words the claim rests on, and explains how the group reads them.</li>
<li>The books under the claim no longer cover its words.</li>
</ul>
<div class="un-version-label">v3.0.625 &mdash; More topics</div>
<ul>
  <li><strong>Salvation for everyone</strong> &mdash; Every group&rsquo;s topics now start with Salvation, with more added (baptism, assurance, losing salvation, Jesus as Michael, atonement without sacrifice and more). &ldquo;What&rsquo;s trending&rdquo; has topics too: salvation, the gospel, end times, the church &amp; culture, the Holy Spirit today and more.</li>
</ul>
<div class="un-version-label">v3.0.624 &mdash; Pick a topic</div>
<ul>
  <li><strong>Pick a topic</strong> &mdash; Tapping a group now lets you choose what to be challenged on: Calvinist offers TULIP, election, predestination, limited atonement and more; Catholic offers papal authority, the Eucharist, Mary, purgatory&hellip; Or tap &ldquo;Surprise me&rdquo;.</li>
  <li><strong>Just the claim</strong> &mdash; A challenge is now the claim, who got it, why, the passage and the sources, saved straight to the community. No notes or answers to fill in.</li>
  <li><strong>Richer drawings</strong> &mdash; The Challenge My Theology and App Tours pictures and the open book at the bottom have depth, shading and a soft glow, still in your theme&rsquo;s colors. The image credits list and the extra button on the community page are gone.</li>
</ul>
<div class="un-version-label">v3.0.623 &mdash; Challenges in your colors</div>
<ul>
  <li><strong>Your theme, everywhere</strong> &mdash; Challenge My Theology now follows your theme colors throughout: the background, cards, headings, icons, buttons and drawings, and even the stack of books takes your theme&rsquo;s color (gold trim kept). On dark themes it switches to your theme&rsquo;s brighter accent color so everything stays easy to read.</li>
</ul>
<div class="un-version-label">v3.0.622 &mdash; Challenge My Theology</div>
<ul>
  <li><strong>Tap the guide</strong> &mdash; Wherever he is, tapping the guide now asks &ldquo;What would you like to do?&rdquo;: <em>Challenge My Theology</em> or <em>App Tours</em>.</li>
  <li><strong>Challenge My Theology</strong> &mdash; Pick a tradition (Catholic, Orthodox, Calvinist, Arminian, Lutheran, Pentecostal), another faith or view (Mormon, Jehovah&rsquo;s Witness, Islam, Judaism, Skeptic), a claim made from the verse you&rsquo;re reading, what&rsquo;s trending, or type anything. The guide researches one major claim they really teach and presents it in their own words, with the passage they use and the sources it comes from. Every quote is checked word for word against the page it links to. He doesn&rsquo;t argue back: you study Scripture to answer it.</li>
  <li><strong>Your study</strong> &mdash; Work through it in your own notes (private unless you share your answer). While you&rsquo;re working on a challenge, tapping the guide takes you straight back to it.</li>
  <li><strong>Community</strong> &mdash; Every challenge is posted with who got it, so anyone can open it, take it on and see the answers others chose to share.</li>
</ul>
<div class="un-version-label">v3.0.621 &mdash; Long words fit</div>
<ul>
  <li><strong>Long Greek and Hebrew words fit</strong> &mdash; A long word at the top of a word&rsquo;s sheet now shrinks a little so it never runs into the Copy and Save buttons or the close button.</li>
</ul>
<div class="un-version-label">v3.0.620 &mdash; Lexicons fixed, sharper bold words</div>
<ul>
  <li><strong>Lexicon buttons work</strong> &mdash; Abbott-Smith, Moulton&ndash;Milligan, LSJ, Dodson and Strong&rsquo;s now switch when you tap them.</li>
  <li><strong>Sharper bold words in Occurrences</strong> &mdash; The English word for the Greek or Hebrew word is found in two passes (the second learns how your version usually words it), so more verses get their bold word, and fewer are wrong. Checked against a Strong&rsquo;s-tagged King James: Greek bolds 98% of verses and is right 98.6% of the time; Hebrew bolds 97% and is right 96.5% (most of the rest are spots the tagged text itself marks differently). When it isn&rsquo;t sure, it leaves the verse unbolded instead of guessing.</li>
  <li><strong>Tidier</strong> &mdash; No slide handle on At a glance, &ldquo;Find every form like this&rdquo; is off Occurrences too, and Definition, Parsing and Occurrences have room at the bottom.</li>
</ul>
<div class="un-version-label">v3.0.619 &mdash; A calmer Hebrew word page</div>
<ul>
  <li><strong>Hebrew definitions, cleaned up</strong> &mdash; A Hebrew word now opens like a Greek one: an answer card (the word, its sound, a quick definition, the word study summary and how often it&rsquo;s used), then cards you swipe: <em>Across translations</em>, <em>Meanings</em> (Brown-Driver-Briggs), <em>Forms</em> and <em>Where it&rsquo;s used</em> (books and the Greek Old Testament). The full Strong&rsquo;s entry is folded below. Everything that was there before is still there.</li>
  <li><strong>Hebrew Across translations in your Bible</strong> &mdash; It opens in your reader version and counts it right away (only missing chapters download), with the same version dropdown as Greek words, and the percentages match everywhere.</li>
  <li><strong>Card buttons stay put</strong> &mdash; The card buttons sit right under the cards instead of floating over the page as you scroll.</li>
</ul>
<div class="un-version-label">v3.0.618 &mdash; Wider word cards</div>
<ul>
  <li><strong>Wider cards</strong> &mdash; The cards in a word&rsquo;s sheet (Definition, Parsing, Occurrences) now use nearly the full width of your phone.</li>
</ul>
<div class="un-version-label">v3.0.617 &mdash; Search button back in Occurrences</div>
<ul>
  <li><strong>Find every form like this</strong> &mdash; Back on the Occurrences tab. It stays off the Parsing tab (the Parsing tab itself is unchanged).</li>
</ul>
<div class="un-version-label">v3.0.616 &mdash; A calmer word page</div>
<ul>
  <li><strong>A cleaner Definition page</strong> &mdash; The Quick/Study/Deep bar is gone, the &ldquo;?&rdquo; is a small button in the corner of the first card, and the first card is a little bigger. The cards now go <em>Across translations</em>, <em>Meanings</em>, <em>In this verse</em>, <em>Authors</em>; the dots at the bottom are the card buttons, and the one you&rsquo;re on grows into a labeled pill. History, the lexicons and &ldquo;how we know&rdquo; are folded up below.</li>
  <li><strong>Across translations opens in your Bible</strong> &mdash; It starts in the version you read in (NIV, NKJV&hellip;) and counts it right away, downloading only the chapters that word needs that aren&rsquo;t already on your phone. Pick another version from the dropdown; versions already counted have a check. Each way a word is translated opens to its verses, with the word in bold. The percentages now match everywhere (one count, the uses in the chart).</li>
  <li><strong>Meanings</strong> &mdash; A hint shows the meaning pills swipe, and &ldquo;Previous&rdquo; / &ldquo;Next meaning&rdquo; fit inside the card.</li>
  <li><strong>Occurrences show the Greek and Hebrew</strong> &mdash; Each verse in a book&rsquo;s list shows your version with the word in bold, then the original words around it, its parsing and its word-for-word English.</li>
  <li><strong>Back to exactly where you were</strong> &mdash; Jumping to a verse from Occurrences, Search or a verse&rsquo;s tools and tapping &ldquo;Back&rdquo; reopens the same word, tab and list, with your verse and word still highlighted. Closing Search brings back the word you had open.</li>
  <li><strong>Fixes</strong> &mdash; Tapping in Across translations no longer slides the reader up to show the home screen; search results wrap to fit your screen instead of scrolling sideways; &ldquo;Find every form like this&rdquo; is gone from Parsing (Occurrences now shows that data directly).</li>
</ul>
<div class="un-version-label">v3.0.615 &mdash; Back to your chapter</div>
<ul>
  <li><strong>Back to your chapter</strong> &mdash; Opening &ldquo;About the book&rdquo; from At a glance takes you to the book&rsquo;s start; a &ldquo;Back to John 3&rdquo; button at the bottom now brings you right back to the spot you were reading.</li>
  <li><strong>Clearer key words</strong> &mdash; Each key word now says plainly that its big number is how many times it&rsquo;s in this chapter, next to its count in the whole Testament, and the card explains the fixed rule that picks them.</li>
</ul>
<div class="un-version-label">v3.0.614 &mdash; One way to save a word</div>
<ul>
  <li><strong>One Save button</strong> &mdash; Each word now has a single <em>Save</em> bookmark at the top of its sheet, next to Copy. One tap keeps the word, the meaning it has in that verse, and the verse itself in your <em>Word Log</em>. Tap it again to take the word out. The Save pills on every meaning, the separate &ldquo;Add to Word Log&rdquo; button and the extra bookmarks icon are gone.</li>
  <li><strong>Saved meanings joined the Word Log</strong> &mdash; Meanings you saved before moved into the Word Log automatically, with their verse. Each saved word now shows the meaning you kept and a &ldquo;Saved from&rdquo; verse you can tap.</li>
  <li><strong>Hebrew words save correctly</strong> &mdash; Saved Hebrew words were being stored as Greek (a G number, and the wrong dictionary entry when opened), and could overwrite a Greek word with the same number. They now keep their H number and open in Hebrew.</li>
</ul>
<div class="un-version-label">v3.0.613 &mdash; Four looks and At a glance</div>
<ul>
  <li><strong>Four looks for Across translations</strong> &mdash; The chart of how your version translates a word (Greek and Hebrew) now comes in four looks: Ring, Bubbles, Stripes and Tree. Tap the little cycle button to switch; it&rsquo;s always the same data, just shown a different way, and the app remembers the one you like. The first time, the guide shows you the button.</li>
  <li><strong>Only exact matches are counted</strong> &mdash; The chart now counts only the places where your version&rsquo;s own words line up with the Greek or Hebrew word. Spots placed only by meaning or position are left out and listed in the fine print. Checked against Strong&rsquo;s-tagged KJV and WEB texts, the counted renderings are about 99% right for Greek and 98% for Hebrew.</li>
  <li><strong>At a glance</strong> &mdash; Tap the eye next to the chapter title for a quick view of the chapter: its key words (counted from the Greek or Hebrew), Old Testament quotes (or where the New Testament quotes it), parallel accounts, the most cross-referenced verses, and your own highlights and notes. Every card says where its data comes from.</li>
  <li><strong>Mark&rsquo;s footnotes are back</strong> &mdash; The official MSB/BSB Scripture footnotes in Mark were not showing; they now appear in the reader and in Cross references.</li>
</ul>
<div class="un-version-label">v3.0.612 &mdash; Search the Greek and Hebrew</div>
<ul>
  <li><strong>Every form like this</strong> &mdash; Rhēma&rsquo;s search now finds words and grammar in the original text, exactly: try &ldquo;aorist imperatives in James&rdquo;, &ldquo;ἀγάπη in 1 John&rdquo;, &ldquo;H2617 in Psalms&rdquo; or &ldquo;Qal imperative in Genesis&rdquo;. Results show the verse with the word marked in your English, the Greek or Hebrew form and its parsing. Tap a chip&rsquo;s &times; to widen (any tense, any book), or a book to narrow.</li>
  <li><strong>From any word</strong> &mdash; In a word&rsquo;s Parsing or Occurrences tab, <em>Find every form like this</em> lists every place that word appears in that exact form.</li>
  <li><strong>Smarter smart search</strong> &mdash; Ask about a word (&ldquo;every place Paul talks about grace&rdquo;) and the search works out the Greek or Hebrew word, then counts it exactly from the text instead of guessing. Topic searches now show up to 8 passages.</li>
</ul>
<div class="un-version-label">v3.0.611 &mdash; Hebrew across translations, and going deeper</div>
<ul>
  <li><strong>Old Testament words, every version</strong> &mdash; A Hebrew word&rsquo;s study now has <em>Across translations</em>, like Greek words: how the BSB/MSB, or the NIV, NKJV, NASB, KJV or your own version, translates it everywhere in the Old Testament, with a bar for each rendering and every verse behind it (tap one to read it). Forms like &ldquo;were created&rdquo; and &ldquo;hath created&rdquo; count as &ldquo;created&rdquo; so versions compare fairly, and the folded-in forms are listed under each bar.</li>
  <li><strong>Every verse, not just 60</strong> &mdash; Greek words&rsquo; renderings list every verse with <em>Show all</em>.</li>
  <li><strong>Go deeper on every book</strong> &mdash; Each book&rsquo;s intro page links free, book-length teaching that reads the text literally in its setting: Dr. Thomas Constable&rsquo;s Expository Notes (all 66 books) and, where he&rsquo;s written one, Dr. Andy Woods&rsquo; introduction (Free Grace).</li>
</ul>
<div class="un-version-label">v3.0.610 &mdash; Right size from the start</div>
<ul>
  <li><strong>Fix</strong> &mdash; On iPhone the installed app sometimes opened with Home slightly mis-sized (tools tucked under the bottom bar) until you closed and reopened it. iOS reports the screen&rsquo;s notch and home-bar space a beat after launch without telling the app; the app now notices that, and coming back from the background, and re-measures on its own.</li>
</ul>
<div class="un-version-label">v3.0.609 &mdash; No more double plans</div>
<ul>
  <li><strong>Fix</strong> &mdash; Tapping <em>Start plan</em> more than once while it was saving could make the plan (and its habit) twice. The button now shows <em>Starting&hellip;</em> and ignores extra taps, and a duplicate made this way is cleaned up automatically the next time you open the app (only if nothing on it was checked off).</li>
</ul>
<div class="un-version-label">v3.0.608 &mdash; One button to start a plan</div>
<ul>
  <li><strong>Start plan</strong> &mdash; <em>Save plan</em> and <em>Commit to Habit Builder</em> are now one <em>Start plan</em> button (<em>Save changes</em> when editing). Signed in, every plan goes into Habit Builder with each day&rsquo;s reading on its calendar, so your streak, friends, reminder and the quiz after each day all just work. No more &ldquo;add to your calendar?&rdquo; pop-up.</li>
</ul>
<div class="un-version-label">v3.0.607 &mdash; Read with friends</div>
<ul>
  <li><strong>Tag friends on a reading plan</strong> &mdash; A new <em>Read with friends</em> step lets you pick accountability partners when you make or edit a plan. They&rsquo;re added to the plan&rsquo;s habit in Habit Builder and get a notification each time you mark a day&rsquo;s reading done (catch-up days too). The Today page shows who you&rsquo;re reading with.</li>
  <li><strong>Home stays put</strong> &mdash; With a reading plan card or without, Home&rsquo;s cards, Tools, tile sizes and the bottom bar sit in exactly the same spots. The swipe dots now sit in the Tools heading row instead of pushing things down.</li>
</ul>
<div class="un-version-label">v3.0.606 &mdash; Reading Plan, revamped</div>
<ul>
  <li><strong>Read right in Rhēma</strong> &mdash; Tap <em>Start reading</em> and today&rsquo;s reading opens in the reader, one part at a time. Finish Genesis 3 and a <em>Continue to the next part &rarr; Joshua 5&ndash;6</em> button is waiting at the bottom. Wander off to look something up and a pill brings you back.</li>
  <li><strong>Mark today done</strong> &mdash; The last chapter ends with <em>Mark today done</em>. It checks off the plan&rsquo;s habit in Habit Builder (your streak, friends and partners all see it), then offers a knowledge check on exactly what you read.</li>
  <li><strong>On your Home screen</strong> &mdash; Your current plan gets its own card next to Habit Builder, showing today&rsquo;s reading with a Read button. Swipe it to get to Journey Maps.</li>
  <li><strong>A Today page</strong> &mdash; Your progress, today&rsquo;s parts with checkmarks, what&rsquo;s coming up, and the full schedule with every day you&rsquo;ve read checked off.</li>
  <li><strong>Fall behind? No stress</strong> &mdash; Catch up on the days you missed, or spread the rest of the plan out from today.</li>
  <li><strong>Balanced mix</strong> &mdash; A new reading order that mixes Old Testament, Psalms &amp; Proverbs, and New Testament through each week, so you&rsquo;re never stuck for weeks in one book.</li>
  <li><strong>Fixes</strong> &mdash; Editing a plan no longer erases your habit&rsquo;s accountability partners or un-checks days you&rsquo;ve already done, two plans with the same name no longer merge into one habit, and a plan&rsquo;s start date no longer resets every time you save it. Completing the plan&rsquo;s habit in Habit Builder now counts as reading that day, and the daily reminder opens today&rsquo;s reading.</li>
</ul>
<div class="un-version-label">v3.0.605 &mdash; Another go at the iPhone top blur</div>
<ul>
  <li><strong>Blur fix, take two</strong> &mdash; Uses the method other web apps report works on iOS 27: an invisible marker at the very top of the screen, present from the moment the app opens, plus a one-time invisible nudge at launch. Nothing you can see is added.</li>
</ul>
<div class="un-version-label">v3.0.604 &mdash; Blur fix, now invisible</div>
<ul>
  <li><strong>Nothing new to see</strong> &mdash; The fix for iOS 27&rsquo;s top blur is now a tiny sliver at the very top edge, beside the camera, colored to match the screen beneath it. The blur stays off without adding a visible bar.</li>
</ul>
<div class="un-version-label">v3.0.603 &mdash; No more blur at the top on iPhone</div>
<ul>
  <li><strong>Clear status bar</strong> &mdash; iOS 27 started drawing a frosted blur across the top of Home Screen apps. The app now places a solid band behind the clock and battery that matches the screen below it (headers, menus, sheets, light or dark), which tells iOS to skip the blur.</li>
</ul>
<div class="un-version-label">v3.0.602 &mdash; Who Does What removed</div>
<ul>
  <li><strong>Cleaner Display tools</strong> &mdash; The Who Does What button is gone from Rhēma&rsquo;s menu in the Hebrew Old Testament. Display now holds Parts of Speech, Font, and Greek or Hebrew Only.</li>
</ul>
<div class="un-version-label">v3.0.601 &mdash; A new Font sheet</div>
<ul>
  <li><strong>Font is a Display tool</strong> &mdash; In Rhēma&rsquo;s menu, tap <em>Font</em> next to Parts of Speech. A sheet slides up with a live preview, the text size slider, style categories (Serif, Sans Serif, Handwritten, Script, Display, Retro, Typewriter) and every font shown in its own lettering. Sort them A&ndash;Z, and drag the sheet down to close it.</li>
</ul>
<div class="un-version-label">v3.0.600 &mdash; Simpler Display tools</div>
<ul>
  <li><strong>Simpler Display tools</strong> &mdash; The Syntax Tree button is gone from Rhēma&rsquo;s menu (and its tour). Hebrew still has Who Does What.</li>
  <li><strong>Greek Only when it applies</strong> &mdash; The Greek Only (or Hebrew Only) tile now shows only while Greek or Hebrew is selected, instead of sitting grayed out in English.</li>
</ul>
<div class="un-version-label">v3.0.599 &mdash; Back button, only when a tool moved you</div>
<ul>
  <li><strong>Moving yourself stays clean</strong> &mdash; Turning chapters, the verse arrows, the book picker and typing a reference in search (&ldquo;Romans 8&rdquo;) never add a <em>Back to</em> button. It appears only when a tool takes you somewhere: occurrences, word-study verses, word or topic search results, cross references, saved notes and highlights.</li>
</ul>
<div class="un-version-label">v3.0.598 &mdash; Back to where you were</div>
<ul>
  <li><strong>One tap back</strong> &mdash; When something takes the reader to another verse (a word&rsquo;s occurrences, verses in a word study, search results, <em>Read</em> in cross references, a saved highlight or note), a <em>Back to John 3:16</em> button appears at the bottom. Tap it to return to the verse you were reading, right where you left off; tap &#10005; to stay where you are.</li>
  <li><strong>It remembers your first spot</strong> &mdash; Even after several jumps, it takes you back to where you started. The back arrow at the top does the same.</li>
</ul>
<div class="un-version-label">v3.0.597 &mdash; Cross references, tidier</div>
<ul>
  <li><strong>You stay where you were</strong> &mdash; Following a trail of cross references no longer moves your reader. Close it and you&rsquo;re back at the verse you started from. (<em>Read</em> still takes you to a verse when you want to go there.)</li>
  <li><strong>Less clutter</strong> &mdash; Links readers made don&rsquo;t repeat &ldquo;Linked by readers&rdquo; under every card any more; a reason line now appears only when there&rsquo;s a real one (a quote, fulfillment, echo or parallel).</li>
  <li><strong>A shorter menu</strong> &mdash; Cross references in the verse menu now shows the top three as one-line previews, so the menu rises less.</li>
</ul>
<div class="un-version-label">v3.0.596 &mdash; Cross references live on the verse</div>
<ul>
  <li><strong>One place</strong> &mdash; Cross references are no longer in the side menu; tap any verse and use <em>Cross references</em> in its menu, which shows how many links that verse has.</li>
</ul>
<div class="un-version-label">v3.0.595 &mdash; Simpler cross references</div>
<ul>
  <li><strong>No more &ldquo;Same word&rdquo;</strong> &mdash; Cross references no longer label links by a Greek or Hebrew word the two verses share; it was confusing and often wasn&rsquo;t why the verses belong together. Those links now simply say they were linked by readers. To trace a word, tap it and use <em>Occurrences</em>.</li>
</ul>
<div class="un-version-label">v3.0.594 &mdash; Cross references from the verse menu</div>
<ul>
  <li><strong>Right where you tap</strong> &mdash; Tap a verse and the menu now has <em>Cross references</em> with how many links that verse has (grayed out when it has none). Tap it to see the best ones right there, each with why it&rsquo;s linked.</li>
  <li><strong>Start a trail</strong> &mdash; Tap any of them to open it in Cross references and keep following the links from there; your trail starts at the verse you tapped.</li>
</ul>
<div class="un-version-label">v3.0.593 &mdash; Cross references in every version</div>
<ul>
  <li><strong>Your version</strong> &mdash; Cross references now open in whatever version you read in (NIV, ESV, NKJV, NASB, KJV, NLT, CSB and the rest), not just MSB or BSB. Tap the version bar to switch to any of them.</li>
  <li><strong>Quick and offline-friendly</strong> &mdash; Downloaded versions fetch a chapter at a time and stay on your phone; your MSB or BSB fills in for a moment while a chapter arrives, and for verses a version doesn&rsquo;t include.</li>
</ul>
<div class="un-version-label">v3.0.592 &mdash; American spelling throughout</div>
<ul>
  <li><strong>Color, not colour</strong> &mdash; The app&rsquo;s own text now uses American spelling everywhere: labels, notes, word studies, glosses and update notes (honor, favor, recognized, labeled, center, defense and so on, about 1,600 words). Bible text and quotations from older works, like the King James Version&rsquo;s &ldquo;our Saviour,&rdquo; keep their original spelling.</li>
</ul>
<div class="un-version-label">v3.0.591 &mdash; Cross references, rebuilt</div>
<ul>
  <li><strong>Better links, best first</strong> &mdash; Cross references now come from OpenBible.info&rsquo;s 340,000 reader-voted links, so the strongest connections lead (John 3:16 starts with Romans 5:8, 1 John 4:9 and John 3:36), and none get cut off any more.</li>
  <li><strong>Every link says why</strong> &mdash; Quote, Fulfillment (where the New Testament says so), Echo, Parallel passage, or the Greek or Hebrew word both verses share, found by comparing the original texts, never guessed. The old &ldquo;prophecy&rdquo; group that labeled any Psalm-to-Gospel link a prophecy is gone.</li>
  <li><strong>Compare</strong> &mdash; Put the two verses side by side with their shared words highlighted, then read it or follow its links.</li>
  <li><strong>Simpler screen</strong> &mdash; One list with quick filters (Quotes, Parallels, Echoes, Same word, All) instead of five buttons to dig through. Loads only the book you&rsquo;re in.</li>
</ul>
<div class="un-version-label">v3.0.590 &mdash; The guide naps in your study tools too</div>
<ul>
  <li><strong>Phrasing, Word Log, Trails, Workspace</strong> &mdash; The guide now sleeps against the page title in each study tool. Tap him for an &ldquo;ouch!&rdquo; and he takes you to the tours.</li>
</ul>
<div class="un-version-label">v3.0.589 &mdash; Reference bar back in place</div>
<ul>
  <li><strong>No more gap</strong> &mdash; The book/chapter bar sits right under the Rhēma title again. The napping guide&rsquo;s update had pushed it down.</li>
</ul>
<div class="un-version-label">v3.0.588 &mdash; The guide gets around</div>
<ul>
  <li><strong>Off to the study panel</strong> &mdash; When the side panel opens, the guide hops off the title to hang around in there. When it closes, he flies from his spot in the panel back to the title, lands, and drifts off to sleep again.</li>
  <li><strong>Tap him</strong> &mdash; Tapping the napping guide gives the same &ldquo;ouch!&rdquo; as in the study panel, then opens the tours.</li>
</ul>
<div class="un-version-label">v3.0.587 &mdash; Don&rsquo;t wake the guide</div>
<ul>
  <li><strong>A napping guide</strong> &mdash; The guide now dozes against the Rhēma title at the top of the reader. Pull the page down fast to bring the top bars back and the header jolts him awake; he looks around, then slowly drifts back to sleep. Scroll on and he&rsquo;s fast asleep again.</li>
</ul>
<div class="un-version-label">v3.0.586 &mdash; Simpler word study labels</div>
<ul>
  <li><strong>Fewer tags</strong> &mdash; The extra tag on every word study is gone. &ldquo;How we know&rdquo; still shows where each study&rsquo;s notes come from and how every verse and quote is checked, with the verses and lexicons right there to weigh for yourself.</li>
</ul>
<div class="un-version-label">v3.0.585 &mdash; Clearer notes, easier taps</div>
<ul>
  <li><strong>Not everything is &ldquo;debated&rdquo;</strong> &mdash; The note box in a word study used to say &ldquo;A debated point&rdquo; every time. Now it says what the note is: <em>A debated point</em> (real disagreements, like whether Mark ends at 16:8), <em>Manuscripts differ</em>, <em>A common misreading</em> (like &ldquo;power = dynamite&rdquo;), or <em>Worth knowing</em>.</li>
  <li><strong>Bigger tap targets</strong> &mdash; Highlight colors, the Word by word arrows and tabs, Quick / Study / Deep, and Save are easier to hit on a phone.</li>
</ul>
<div class="un-version-label">v3.0.584 &mdash; Labels: Free Grace reading</div>
<ul>
  <li><strong>Free Grace reading, labeled</strong> &mdash; The word studies still follow the Free Grace view where they take a theological direction, but every note written or reworded in that review now says so with a <em>Free Grace reading</em> tag (about 670 notes in 270 words). Tap a tag to see what the view holds and that other traditions read some passages differently.</li>
  <li><strong>How we know</strong> &mdash; Each word study&rsquo;s &ldquo;How we know&rdquo; section explains where its notes come from and how every verse and quote is checked.</li>
  <li><strong>Interpretations</strong> &mdash; The note at the bottom now says where the summaries come from and why Free Grace is listed first. The 1&nbsp;John book intro now names its reading as the Free Grace one.</li>
</ul>
<div class="un-version-label">v3.0.583 &mdash; A lighter app on your phone</div>
<ul>
  <li><strong>About a third of the memory</strong> &mdash; After launch the app used to load all of its Bible data (both Testaments, the Septuagint, the critical text, cross references, the papyri lexicon) into your phone&rsquo;s memory. Now it loads only what the open chapter needs; the rest loads the first time you use it. In testing, memory after launch went from about 195&nbsp;MB to 63&nbsp;MB.</li>
  <li><strong>Still works offline</strong> &mdash; Everything is still saved to your phone in the background for offline use; it just isn&rsquo;t held in memory until you need it.</li>
  <li><strong>Install video</strong> &mdash; The 3&nbsp;MB &ldquo;Add to Home Screen&rdquo; video now downloads only when you open those steps.</li>
</ul>
<div class="un-version-label">v3.0.582 &mdash; Whole words in the Greek reader</div>
<ul>
  <li><strong>No more split words</strong> &mdash; On phones, about 1 Greek word in 6 broke across two lines inside its box (μονογεν / ῆ). Words now stay whole; the few too long for their box are made just small enough to fit. Hebrew too.</li>
  <li><strong>&ldquo;offered&rdquo;, not &ldquo;offerred&rdquo;</strong> &mdash; Word glosses doubled the last letter of verbs like offer, suffer and limit (&ldquo;offerred&rdquo;). Now only verbs like prefer, occur and commit do.</li>
</ul>
<div class="un-version-label">v3.0.581 &mdash; Truer Greek grammar notes</div>
<ul>
  <li><strong>The aorist, explained right</strong> &mdash; It views an action as a whole; it doesn&rsquo;t mean &ldquo;once&rdquo;, and outside statements it doesn&rsquo;t mark past time. The parsing label no longer calls every aorist a &ldquo;completed past action&rdquo;.</li>
  <li><strong>Other tenses and moods</strong> &mdash; Present, pluperfect (ᾔδει simply means &ldquo;he knew&rdquo;), indicative and subjunctive notes updated &mdash; the subjunctive also stands on its own (&ldquo;let us love&rdquo;) and follows ὅταν, ἕως and οὐ μή, not only ἵνα, ἐάν and μή.</li>
  <li><strong>Voice labels fixed</strong> &mdash; Four voice codes were mislabeled (ἀπεκρίθη &ldquo;he answered&rdquo; showed as middle-passive). Verbs with no active form are now described the way current grammars do, rather than as &ldquo;deponent&rdquo;; the &ldquo;divine passive&rdquo; is noted as something context decides.</li>
</ul>
<div class="un-version-label">v3.0.580 &mdash; Cleaner &ldquo;how it&rsquo;s translated&rdquo;</div>
<ul>
  <li><strong>Junk renderings removed</strong> &mdash; The measured list of how the English renders each Greek word was built by machine-matching words, and about 3,750 of its 9,400 rows were stray fragments (&ldquo;consented began Jesus&rdquo;). Those are gone, and forms of the same English word are combined (preach / preached / preaching).</li>
  <li><strong>Labels match their verses</strong> &mdash; Short meaning labels were attached to those rows by position, so a label could sit over verses that don&rsquo;t mean that (συλλαμβάνω&rsquo;s &ldquo;arrested&rdquo; under &ldquo;helped&rdquo;). Each label is now attached only where its verses back it up; otherwise the row shows the plain English.</li>
  <li><strong>Dictionary fixes</strong> &mdash; Alpha, Jesus, Joseph, the forms of &ldquo;you&rdquo; (σοί, ὑμῖν&hellip;), ἀγράμματος, μόδιος and ἐκχωρέω were showing another word&rsquo;s Abbott-Smith entry. The BSB is now described as the MSB&rsquo;s sister edition rather than an independent check.</li>
</ul>
<div class="un-version-label">v3.0.579 &mdash; Hebrew accuracy pass</div>
<ul>
  <li><strong>Endings explained correctly</strong> &mdash; The &ldquo;toward&rdquo; ending (סְדֹמָה &ldquo;toward Sodom&rdquo;, 1,084 words) and the lengthened ending on commands (הָבָה &ldquo;come!&rdquo;) were shown as the pronoun &ldquo;her&rdquo;; they now say what they are. Infinitives with an ending say who does the action (&ldquo;when they were created&rdquo;), nouns with &ldquo;his/their&rdquo; no longer say &ldquo;linked to the next word&rdquo;, commands show &ldquo;you&rdquo;, the rarer &ldquo;extra n&rdquo; endings are recognized, and the Aramaic badge shows only on Aramaic.</li>
  <li><strong>Verses line up in 1 Samuel 21&ndash;24 and Psalm 13</strong> &mdash; These were paired one verse off with the Hebrew (English 1 Sam 21:1 is Hebrew 21:2; Psalm 13:1 is Hebrew 13:2).</li>
  <li><strong>Better short meanings</strong> &mdash; About 90 meanings had been cut down to just &ldquo;be&rdquo;, &ldquo;act&rdquo; or &ldquo;treat&rdquo; (צָדַק now &ldquo;be righteous&rdquo;, חָזַק &ldquo;be strong&rdquo;), and about 40 added &ldquo;divine&rdquo; or &ldquo;sacred&rdquo; the word doesn&rsquo;t carry (מַלְאָךְ &ldquo;messenger, angel&rdquo;, מִצְוָה &ldquo;commandment&rdquo;). עַלְמָה now reads &ldquo;young woman, maiden&rdquo;, as the standard dictionaries give it.</li>
  <li><strong>Dictionary forms repaired</strong> &mdash; 285 damaged headwords fixed from the original source (אֵת, אִישׁ, אִם, כֶּסֶף, מֵאָה&hellip;).</li>
  <li><strong>Word studies</strong> &mdash; Stem counts corrected (כָּפַר is Piel 92&times;, not 17), &ldquo;intensive&rdquo; descriptions of verb stems updated, cut-off articles tidied, and Septuagint word lists now say how many places they&rsquo;re based on (hidden when too few line up, and for names).</li>
</ul>
<div class="un-version-label">v3.0.578 &mdash; Critical text: the right word every time</div>
<ul>
  <li><strong>1,200 critical-text words now point to the right dictionary entry</strong> &mdash; In the critical Greek text (SBLGNT), words that differ from another word only by an accent were filed under the wrong one: τίς &ldquo;who?&rdquo; showed τὶς &ldquo;someone&rdquo; (554 places), δεῖ &ldquo;it is necessary&rdquo; showed δέω &ldquo;bind&rdquo; (98), plus ποῦ &ldquo;where?&rdquo;, ἄρα &ldquo;then&rdquo;, εἷς &ldquo;one&rdquo;, πότε &ldquo;when?&rdquo;, Στέφανος (Stephen, not &ldquo;crown&rdquo;) and more.</li>
  <li><strong>No more false &ldquo;not in the critical text&rdquo; notes</strong> &mdash; Those mix-ups made about 200 word studies claim a word was missing from the critical text when it isn&rsquo;t (ἄρα, ἐκπλήσσω, Boaz, Eliakim&hellip;). The counts were recounted and those statements corrected; notes about a specific verse that really differs are kept.</li>
</ul>
<div class="un-version-label">v3.0.577 &mdash; Steadier syncing</div>
<ul>
  <li><strong>Firebase updated</strong> &mdash; The sign-in and sync library moved from version 10 to 13, and its offline cache now works safely with the app open in more than one place (several tabs, or Multi-view). Before, a second copy could crash syncing until the app was reopened.</li>
  <li><strong>Multi-view tabs stay quiet</strong> &mdash; Each tab no longer starts its own copy of your account syncing (profile, habits, calendar, highlights); the app around it already does that, and the tabs still share your highlights.</li>
  <li><strong>No failed saves when signed out</strong> &mdash; Your reading place is only copied to the cloud when you&rsquo;re signed in (it&rsquo;s always kept on the device).</li>
</ul>
<div class="un-version-label">v3.0.576 &mdash; Home fits every phone</div>
<ul>
  <li><strong>Same Home on every iPhone</strong> &mdash; On bigger phones (Plus, Pro Max) the Tools row used to stop well above the nav bar, leaving an awkward empty gap, and on small ones it could run under it. Home now measures the room it has: on bigger phones the Habit Builder and Journey Maps cards get a little taller and the tool buttons get bigger, so the Tools row always ends the same short distance above the nav bar.</li>
  <li><strong>Family Tree has its own artwork</strong> &mdash; Its tool button now has a 3D illustration and green card like the other tools.</li>
</ul>
<div class="un-version-label">v3.0.575 &mdash; Top-of-screen blur, deeper fix</div>
<ul>
  <li><strong>The reader no longer stays a blur layer</strong> &mdash; Rhēma&rsquo;s open animation fades in from a soft blur, and it was leaving that blur effect switched on (at zero) for as long as the reader was open &mdash; the kind of layer the installed iPhone app turns into a hazy strip across the top. It now switches off as soon as the reader has opened. It looks exactly the same.</li>
  <li><strong>No frosted glass in the installed app</strong> &mdash; In the Home-Screen app on iPhone, every frosted-glass effect is now off (the fix from v3.0.479 is back); panels sit over a plain dimmed background instead. The website keeps its frosted look.</li>
</ul>
<div class="un-version-label">v3.0.574 &mdash; Top-of-screen blur, again</div>
<ul>
  <li><strong>No more hazy strip at the top of the installed app</strong> &mdash; On iPhone, the Home-Screen app could show a blurred band across the very top. iOS paints it when an invisible element with a frosted-glass effect stays in the page; the XP pop-up sat hidden right under the status bar with one, and a few hidden reader backgrounds had one too. They now keep their blur only while they&rsquo;re actually showing.</li>
</ul>
<div class="un-version-label">v3.0.573 &mdash; No more empty words</div>
<ul>
  <li><strong>Every Septuagint word now has information</strong> &mdash; About 1 Septuagint word in 15 (names like Γεδσων, and words the New Testament never uses) showed an empty card, because the Greek dictionaries are keyed to Strong&rsquo;s numbers, which only cover New Testament words. Each now shows its dictionary form, a short gloss, how often it appears, every place it appears in that book, and, for most, the Hebrew word it translates right there (tap it to study the Hebrew).</li>
  <li><strong>A mislabeled word fixed</strong> &mdash; In Numbers 4:27, ἀρτά (&ldquo;loads, what is carried&rdquo;; the Hebrew is מַשָּׂא) was labeled as ἄρτος &ldquo;bread&rdquo; in the source data.</li>
  <li><strong>Hebrew prepositions with endings</strong> &mdash; Words like בּוֹ &ldquo;in him&rdquo;, לָהֶם &ldquo;to them&rdquo; and כָּמוֹךָ &ldquo;like you&rdquo; now say which preposition they are and what it means; Strong&rsquo;s doesn&rsquo;t number these one-letter prepositions. מִמֶּנּוּ &ldquo;from him&rdquo; now opens מִן.</li>
  <li><strong>Critical-text words</strong> &mdash; The last 110 words in the critical Greek text without an entry (like βελόνη &ldquo;needle&rdquo; in Luke 18:25) now have one: from STEPBible&rsquo;s extended numbering with Abbott-Smith&rsquo;s definitions, or the matching entry where it&rsquo;s just a different spelling (Βόος = Boaz).</li>
</ul>
<div class="un-version-label">v3.0.572 &mdash; Linked tabs</div>
<ul>
  <li><strong>Link your tabs</strong> &mdash; Tap the chain in Multi-view&rsquo;s tab strip and every tab follows the one you&rsquo;re in: same book, chapter and verse, scrolled to the same spot. Each tab keeps its own translation and language, so you can flip between versions while staying on the same verse. Tap the chain again to let each tab move on its own.</li>
  <li><strong>Tab names follow your scrolling</strong> &mdash; a tab now shows the verse at the top of its screen.</li>
</ul>
<div class="un-version-label">v3.0.571 &mdash; Open a verse in a new tab</div>
<ul>
  <li><strong>Open in new tab</strong> &mdash; Inside Multi-view, a verse&rsquo;s menu now has <em>Open in new tab</em> where the empty gap used to be. It opens that verse in a new tab with the same translation and language as the tab you&rsquo;re in.</li>
</ul>
<div class="un-version-label">v3.0.570 &mdash; Tabs that always fit</div>
<ul>
  <li><strong>Every tab easy to tap</strong> &mdash; Multi-view tabs now share the strip evenly on any screen, phone to desktop. When there are too many for one row they wrap onto a second row (the + and close buttons stack to make room) instead of sliding off screen.</li>
  <li><strong>No more &ldquo;&hellip;&rdquo;</strong> &mdash; A tab&rsquo;s passage and translation shrink to fit, so you can always read exactly what each tab has open. Long book names switch to their short form (1 Corinthians &rarr; 1Co) only when the full name won&rsquo;t fit.</li>
</ul>
<div class="un-version-label">v3.0.569 &mdash; Multi-view tabs</div>
<ul>
  <li><strong>Full-size Rhēmas, as tabs</strong> &mdash; Multi-view now gives each Rhēma (almost) the whole screen. Tabs along the very top show each one&rsquo;s passage and translation; tap a tab to switch, tap the guide&rsquo;s + to summon another (up to six), or the open tab&rsquo;s &#10005; to close it.</li>
  <li><strong>Tabs always within reach</strong> &mdash; The tab strip stays on screen whatever a Rhēma is showing (Word by word, a word sheet, or when its own top bar slides away), so swapping is always one tap.</li>
  <li><strong>Each tab keeps its own place</strong> &mdash; its book, chapter, translation and language, remembered next time; your main reading stays where you left it, and highlights and saves are shared.</li>
  <li><strong>Word by word fix</strong> &mdash; Pronouns built into a Hebrew word now go to the right one: &ldquo;I&rdquo; in &ldquo;I shall not want&rdquo; is the verb אֶחְסָר, not &ldquo;my shepherd&rdquo;.</li>
</ul>
<div class="un-version-label">v3.0.568 &mdash; Cleaner Multi-view windows</div>
<ul>
  <li><strong>One full-view button</strong> &mdash; Each window&rsquo;s title bar now has just its &#10005;. Use the &#10530; button at the top for a full view of the selected window (or double-tap a window&rsquo;s title).</li>
</ul>
<div class="un-version-label">v3.0.567 &mdash; Roomier Multi-view</div>
<ul>
  <li><strong>More room for the windows</strong> &mdash; A slimmer top bar and a smaller guide at the bottom (tap him to tuck him away even smaller).</li>
  <li><strong>Full view of the selected window</strong> &mdash; The &#10530; button at the top fills the screen with the window you last touched; press it again to go back.</li>
  <li><strong>No more empty strips on iPhone</strong> &mdash; The reference bar slides fully away inside windows, and the study tools panel no longer has a blank space at the top.</li>
</ul>
<div class="un-version-label">v3.0.566 &mdash; Multi-view reference bar</div>
<ul>
  <li><strong>Slides away like the main Rhēma</strong> &mdash; In each Multi-view window, the top bar and reference bar slide out of the way as you scroll down, giving the text the whole window, and come back as soon as you scroll up.</li>
</ul>
<div class="un-version-label">v3.0.565 &mdash; Multi-view windows, your way</div>
<ul>
  <li><strong>Windows you can move anywhere</strong> &mdash; Drag a window by its title to place it anywhere; windows can overlap, and the one you touch comes to the front, like browser windows. Tidy (top) lays them all out neatly again.</li>
  <li><strong>Resize from the corner</strong> &mdash; Drag the gold corner at a window&rsquo;s bottom left diagonally to make it bigger or smaller.</li>
  <li><strong>Everything shrinks to fit</strong> &mdash; Inside a smaller window, the whole Rhēma scales down to fit, word sheets and menus included, so there&rsquo;s nothing to pan around.</li>
  <li><strong>Matches your theme</strong> &mdash; Multi-view and its windows use your app colors, light or dark. The reference bar now stays put while you scroll inside a window.</li>
</ul>
<div class="un-version-label">v3.0.564 &mdash; Multi-view</div>
<ul>
  <li><strong>Up to six Rhēmas at once</strong> &mdash; Open <em>Multi-view</em> (in the &#9776; menu&rsquo;s tools, or <em>Multi-view</em> on any verse) and the guide summons mini Rhēmas side by side. Each one is the full Rhēma, with its own passage, translation and language: Psalm 23 in Hebrew next to John 10 in Greek next to Ezekiel 34 in the NASB. Tap the gold + for more.</li>
  <li><strong>Make room your way</strong> &mdash; Drag the bar under a window to make it taller or shorter, tap &#10530; to fill the screen with one, drag &#10303; to move a window, switch between one and two columns, tap the guide to tuck him away, or shrink Multi-view to a pill and come back to it later.</li>
  <li><strong>Your place is kept</strong> &mdash; Nothing you do in a window moves your main reading. Highlights, notes and saves made in any window are shared everywhere, and your windows are remembered for next time.</li>
</ul>
<div class="un-version-label">v3.0.563 &mdash; Word by word</div>
<ul>
  <li><strong>One place for a verse&rsquo;s words</strong> &mdash; <em>Look up a word</em> and <em>Interlinear</em> are now one button, <em>Word by word</em>, with tabs: <em>Your English</em> (your version in reading order, the original word under each part) and the original&rsquo;s own order (<em>Hebrew</em> and <em>Septuagint</em> in the Old Testament, <em>Greek</em> in the New).</li>
  <li><strong>Step through the chapter</strong> &mdash; Arrows beside the reference move to the previous or next verse without closing.</li>
</ul>
<div class="un-version-label">v3.0.562 &mdash; Better links for every version</div>
<ul>
  <li><strong>Checked version by version</strong> &mdash; Word links were hand-reviewed in sample chapters of the NIV, NKJV, NASB, CSB and NLT: about 91&ndash;94% of linked words are right in each, and the less certain ones are marked &asymp;.</li>
  <li><strong>More of your version&rsquo;s wording recognized</strong> &mdash; Modern wording like &ldquo;lives&rdquo; or &ldquo;settled&rdquo; (for &ldquo;dwell&rdquo;), small words like &ldquo;for&rdquo; and &ldquo;if&rdquo;, and whole phrases like &ldquo;lie down&rdquo;, &ldquo;brought up&rdquo; and &ldquo;cast out&rdquo;.</li>
  <li><strong>Honest with paraphrases</strong> &mdash; For versions that say things in their own words (NLT, The Message&hellip;), the app no longer guesses by position, and Look up a word says why fewer words line up.</li>
</ul>
<div class="un-version-label">v3.0.561 &mdash; Look up a word</div>
<ul>
  <li><strong>The Hebrew or Greek behind your Bible&rsquo;s words</strong> &mdash; Tap a verse, then <em>Look up a word</em>: your version&rsquo;s English in reading order, with the original word under each part (&ldquo;is my shepherd&rdquo; &rarr; רֹעִי, &ldquo;nothing&rdquo; &rarr; לֹא). Tap one to open that word&rsquo;s sheet. &asymp; marks a best match; a faded word is part of the word beside it (&ldquo;his&rdquo; in &ldquo;his name&rdquo;); plain words have no original word behind them, and tap for their English meaning.</li>
  <li><strong>See the link in the interlinear</strong> &mdash; Press and hold a Hebrew or Greek word to light up its English in the verse above; tap a word in the verse to light up its original word.</li>
</ul>
<div class="un-version-label">v3.0.560 &mdash; A checked, more accurate Hebrew side</div>
<ul>
  <li><strong>Your version&rsquo;s words, more often</strong> &mdash; Finding your English version&rsquo;s word for each Hebrew word was graded against the KJV&rsquo;s word-by-word Strong&rsquo;s tagging across all 306,000 Old Testament words: right 93% of the time (98% for plain matches), with fewer wrong picks. Less certain matches are marked &asymp;.</li>
  <li><strong>Corrected word meanings</strong> &mdash; All 8,640 Hebrew short meanings were checked against how translators actually render each word; 289 were fixed (&ldquo;voice&rdquo;, not &ldquo;human&rdquo;; &ldquo;one&rdquo;, not &ldquo;cardinal number&rdquo;).</li>
  <li><strong>Septuagint from a real alignment</strong> &mdash; The Greek words for each Hebrew word now come from MACULA Hebrew&rsquo;s word-by-word alignment (בָּרָא &rarr; ποιέω, κτίζω), shown as evidence of how ancient translators understood it, not a definition. Word-study sentences built on the old estimates were removed.</li>
  <li><strong>Plainer, fairer grammar notes</strong> &mdash; Verb notes now say what a form <em>usually</em> signals (Hebrew forms are flexible), the Piel isn&rsquo;t called simply &ldquo;intensive&rdquo;, and Who Does What says which links are MACULA&rsquo;s tagging and shows &ldquo;Made to do / be it&rdquo; for causative verbs.</li>
  <li><strong>Small fixes</strong> &mdash; Stats for words filed under two Strong&rsquo;s numbers (like &ldquo;go&rdquo;), English on the word that&rsquo;s read where the text has a marginal reading (qere), and clearer verse-numbering notes.</li>
</ul>
<div class="un-version-label">v3.0.559 &mdash; Hebrew in your Bible&rsquo;s words</div>
<ul>
  <li><strong>Your version, under the Hebrew</strong> &mdash; The English under each Hebrew word now follows the version you read. On the NIV, Genesis 22:2&rsquo;s וְהַעֲלֵהוּ reads &ldquo;Sacrifice&rdquo;; on the KJV, &ldquo;offer him&rdquo;, &ldquo;thou lovest&rdquo;. The same goes for the interlinear, the word panel, and Who Does What.</li>
  <li><strong>See both</strong> &mdash; When your version words it differently, the word panel also shows the BSB&rsquo;s word for comparison. Words your version doesn&rsquo;t pin down show the BSB&rsquo;s word in gray.</li>
  <li><strong>Cleaner text</strong> &mdash; Fixed stray spaces in downloaded versions: &ldquo;The L ord&rdquo; is now &ldquo;The LORD&rdquo;, and &ldquo;Lord &rsquo;s&rdquo; and &ldquo;satisfied ;&rdquo; are closed up as printed.</li>
</ul>
<div class="un-version-label">v3.0.558 &mdash; Reader polish</div>
<ul>
  <li><strong>Old Testament interlinear</strong> &mdash; The Rhema guide lets you choose Hebrew or Greek Septuagint when you open it.</li>
  <li><strong>Clearer reading tools</strong> &mdash; Font samples now show each font correctly, and the word definition, Word Log and interpretations close buttons have more room.</li>
</ul>
<div class="un-version-label">v3.0.557 &mdash; Who does what in Hebrew</div>
<ul>
  <li><strong>Who Does What</strong> &mdash; In the Hebrew Old Testament, the Syntax tool is now <em>Who Does What</em>: every action in the verse with who does it, what it&rsquo;s done to, and who it&rsquo;s for (Genesis 1:11: <em>bring forth</em> &mdash; the earth makes it happen; vegetation, plants and trees are made to sprout). Tap any word to study it.</li>
  <li><strong>&ldquo;him&rdquo; = whom?</strong> &mdash; Hebrew words like &ldquo;him&rdquo;, &ldquo;it&rdquo; and &ldquo;he&rdquo; (even when built into the verb) show who they point back to, including people named in earlier verses.</li>
  <li><strong>Plain verb notes</strong> &mdash; Each action notes what its Hebrew form usually signals: &ldquo;and then&hellip; (the story moves on)&rdquo;, &ldquo;let it&hellip;&rdquo;, &ldquo;causes it&rdquo;.</li>
</ul>
<div class="un-version-label">v3.0.556 &mdash; Search Hebrew, exact forms</div>
<ul>
  <li><strong>Hebrew in the Word Library</strong> &mdash; Switch between Greek NT, Hebrew OT and the Septuagint at the top. Type or paste Hebrew with or without vowel marks (בָּרָא or ברא), how it sounds (bara, chesed, shalom), or what it means (create). Pasting Hebrew switches to Hebrew by itself, and there&rsquo;s a Paste button.</li>
  <li><strong>Exact form</strong> &mdash; On any word&rsquo;s Occurrences tab, Greek or Hebrew, switch between <em>All forms</em> (every form of the word) and <em>Exact form</em> (only this spelling, like וַיֹּאמֶר &ldquo;and he said&rdquo;: 1,948&times;).</li>
  <li><strong>Hebrew occurrences read right</strong> &mdash; Each verse shows its English reference (Hebrew Malachi 3:19 is Malachi 4:1), opens there, and bolds the exact English words for the Hebrew word.</li>
</ul>
<div class="un-version-label">v3.0.555 &mdash; Hebrew Word Study</div>
<ul>
  <li><strong>How it&rsquo;s translated</strong> &mdash; Every Hebrew word&rsquo;s Definition tab now shows how it&rsquo;s rendered across the whole Old Testament (land 1,434&times;, earth 572&times;, ground 119&times;), with example verses you can tap to open.</li>
  <li><strong>Forms it takes</strong> &mdash; For verbs: which forms the word appears in (Qal, Niphal, Hiphil&hellip;) and what each one does, in plain words.</li>
  <li><strong>From Hebrew to Greek</strong> &mdash; See the Greek words the Septuagint used for each Hebrew word (בָּרָא &rarr; κτίζω, &ldquo;create&rdquo;, among others) and tap one to open its Greek word study. Back takes you to the Hebrew.</li>
  <li><strong>Accurate counts</strong> &mdash; Replaced some miscounted statistics in the Hebrew word notes.</li>
</ul>
<div class="un-version-label">v3.0.554 &mdash; The Hebrew Old Testament, opened up</div>
<ul>
  <li><strong>Hebrew in context</strong> &mdash; Under every Hebrew word you now see how the BSB translates it in that exact verse: &ldquo;In the beginning&rdquo;, &ldquo;created&rdquo;, &ldquo;and there was&rdquo;, &ldquo;is my shepherd&rdquo;. Aramaic chapters in Daniel and Ezra too.</li>
  <li><strong>Tap a Hebrew word</strong> &mdash; See what it means in this verse, how it sounds (way&middot;y&omacr;&middot;mer), what it&rsquo;s built from (and + say), and its grammar explained in plain words: what Qal, Hiphil, the storytelling verb, construct &ldquo;of&rdquo; and the object marker usually do.</li>
  <li><strong>Hebrew interlinear</strong> &mdash; Word-by-word English and pronunciation straight from the Berean tables, not a best guess.</li>
  <li><strong>Better word colors</strong> &mdash; Parts-of-speech colors now follow the main word (&ldquo;his hand&rdquo; is a noun), and Aramaic words and &ldquo;not&rdquo; are colored correctly.</li>
</ul>
<div class="un-version-label">v3.0.553 &mdash; Real Hebrew meanings</div>
<ul>
  <li><strong>Hebrew words say what they mean</strong> &mdash; The small English under each Hebrew word now gives its real meaning (water, God, create, spirit / wind) instead of an odd word picked from an alphabetical list. Same fix in the word sheet and the word library.</li>
</ul>
<div class="un-version-label">v3.0.552 &mdash; Cleaner Hebrew layout</div>
<ul>
  <li><strong>Tidier Hebrew pane</strong> &mdash; Verse badges read normally and aren&rsquo;t cut off at the edge, the words have proper margins, and a short last row sits centered.</li>
  <li><strong>No stray dots</strong> &mdash; The Hebrew end-of-verse mark (&#x05C3;) no longer shows up as a random period after the last word.</li>
</ul>
<div class="un-version-label">v3.0.551 &mdash; Hebrew and Septuagint line up with your English</div>
<ul>
  <li><strong>Same passage, every language</strong> &mdash; In the Old Testament, chapters and verses always follow your English Bible. Switch to Hebrew or the Septuagint and you see the same passage, even where they number it differently (English Malachi 4 shows Hebrew Malachi 3:19&ndash;24; English Psalm 23 shows Septuagint Psalm 22).</li>
  <li><strong>A note says why</strong> &mdash; When the Hebrew or Greek numbers a passage differently, a short note explains where it is and why. Psalm titles show as &ldquo;Title&rdquo;.</li>
  <li><strong>Honest where they differ</strong> &mdash; In places where the Septuagint adds, drops or moves lines (parts of Jeremiah, Daniel, Exodus), you see the whole Greek passage with a note that it won&rsquo;t match verse for verse.</li>
  <li><strong>Psalm 151</strong> &mdash; Found only in the Septuagint, it&rsquo;s in the Psalms list when you read the Septuagint.</li>
</ul>
<div class="un-version-label">v3.0.550 &mdash; Every chapter, every time</div>
<ul>
  <li><strong>Steady chapter list</strong> &mdash; The book and chapter picker always lists all 66 books and every chapter right away, even while the Hebrew and Greek text is still loading. No more missing chapters like Proverbs 24.</li>
  <li><strong>No hidden English verses</strong> &mdash; Where the Hebrew or the Septuagint numbers a passage differently (Malachi 4, Joel 3, Proverbs 25&ndash;29 in the Septuagint), the English now shows every verse instead of skipping some.</li>
  <li><strong>Numbering notes</strong> &mdash; When the Septuagint or Hebrew puts a passage under a different number, a short note says where it is, with a button to jump there. Septuagint Psalms note their English number too.</li>
</ul>
<div class="un-version-label">v3.0.548 &mdash; Interpretations, smoother</div>
<ul>
  <li><strong>No need to wait</strong> &mdash; While a new passage loads, tap <em>Keep studying</em>. The guide lets you know the moment the interpretations are in.</li>
  <li><strong>One tap is enough</strong> &mdash; See interpretations keeps trying on its own until the result is in. No more tapping again and again.</li>
  <li><strong>It tells you when it&rsquo;s ready</strong> &mdash; &ldquo;Interpretations on Hebrews 6:4&ndash;6 are in!&rdquo; shows as a banner in the app, or a phone notification if you left. Tap it to open.</li>
  <li><strong>Back to where you were</strong> &mdash; Tap a related verse to read it, then &ldquo;Back to&nbsp;&hellip;&rdquo; takes you to the same spot in the interpretations.</li>
</ul>
<div class="un-version-label">v3.0.546 &mdash; Faster interpretations</div>
<ul>
  <li><strong>Much quicker</strong> &mdash; A new passage in <em>See interpretations</em> now takes about half a minute instead of several, and saved passages still open right away.</li>
  <li><strong>Who holds each view</strong> &mdash; Each view now names well-known teachers who hold it, and every quote shows the page it comes from.</li>
</ul>
<div class="un-version-label">v3.0.545 &mdash; See interpretations</div>
<ul>
  <li><strong>See interpretations</strong> &mdash; Tap a verse (or pick a few), then <em>See interpretations</em> to see how different traditions read the passage, with Free Grace first. Each view has a short summary, the reasons behind it, quotes from real teachers and links to read more.</li>
  <li><strong>Bigger picture</strong> &mdash; If your verse is part of a longer passage people read together, it tells you and shows the whole passage. If a verse is mostly used alongside others, it shows which verses each view pairs it with.</li>
  <li><strong>Saved for everyone</strong> &mdash; The first look at a passage takes a minute or two. After that it opens right away for everyone.</li>
</ul>
<div class="un-version-label">v3.0.544 &mdash; Fonts galore and a tidier verse menu</div>
<ul>
  <li><strong>47 new fonts</strong> &mdash; Handwritten, fancy script, bold display, and fun ones like Old English, 8-bit pixel, Terminal, Comic Book and Typewriter. Pick a style, then tap a tile; Default puts it back.</li>
  <li><strong>See the verse you tapped</strong> &mdash; It now slides into view right above the verse menu instead of hiding behind it.</li>
  <li><strong>Simpler verse menu</strong> &mdash; Highlight, note, compare, copy, define and interlinear. Search closes it so it never covers results.</li>
  <li><strong>Snappier tours</strong> &mdash; Faster steps, and Done always ends the tour.</li>
  <li><strong>Cleaner side menu</strong> &mdash; No close button; tap outside the menu to close it.</li>
</ul>
<div class="un-version-label">v3.0.543 &mdash; Smoother, sharper tours</div>
<ul>
  <li><strong>Spot on</strong> &mdash; Every tour step now scrolls what it&rsquo;s talking about into view, the spotlight outlines exactly that, and the card and guide sit where they don&rsquo;t cover it, on any screen size.</li>
  <li><strong>Smoother moves</strong> &mdash; Cards glide from step to step instead of flying in from the corner, and everything fades softly while the next step gets ready.</li>
  <li><strong>Right-sized guide</strong> &mdash; In Rhēma&rsquo;s menu the guide now sizes himself to whatever he&rsquo;s peeking behind or leaning on, and he&rsquo;s a bit smaller on small phones.</li>
  <li><strong>Fixes</strong> &mdash; Tour list icons are centered, and on short phones the verse menu scrolls instead of running off the top of the screen.</li>
  <li><strong>Works offline</strong> &mdash; All of the guide&rsquo;s poses are saved with the app, so tours look right even without a connection.</li>
</ul>
<div class="un-version-label">v3.0.540 &mdash; Your guide has moves</div>
<ul>
  <li><strong>New poses</strong> &mdash; The Rhēma guide now reacts as you go: excited to start a tour, thinking when you&rsquo;re stuck, peering closely at the details, a thumbs-up when you save something, and a happy jump at the end.</li>
  <li><strong>Hide and seek</strong> &mdash; In Rhēma&rsquo;s menu he peeks out from behind the close button, a tile, or the edge of the menu, leans on a tile, or just hangs out. He never covers a button. Give him a poke to open the tours.</li>
</ul>
<div class="un-version-label">v3.0.539 &mdash; A tour for everything</div>
<ul>
  <li><strong>New tours</strong> &mdash; &ldquo;Tapping a verse&rdquo; (highlights, notes, compare, copy, define, interlinear, focus) and &ldquo;The menu&rdquo; (Greek and Hebrew, reading helpers, your saved stuff, text size). The Greek words tour now covers Parsing, Occurrences and the Word Log too. Tap the guide in Rhēma&rsquo;s menu to pick one.</li>
  <li><strong>Friendlier tours</strong> &mdash; Every Rhēma tour was rewritten in short, simple words and checked against how each tool really works.</li>
  <li><strong>More search results</strong> &mdash; Search now shows up to five likely passages, best first.</li>
  <li><strong>Better syntax tree words</strong> &mdash; The English under each Greek word now follows your Bible (Ἐν ἀρχῇ reads &ldquo;In the beginning&rdquo;, not &ldquo;in ruler&rdquo;).</li>
  <li><strong>Phrasing</strong> &mdash; The save button saves straight to your study.</li>
</ul>
<div class="un-version-label">v3.0.538 &mdash; The guide moves into Rhēma</div>
<ul>
  <li><strong>Find him in the menu</strong> &mdash; Rhēma&rsquo;s guide now hangs out in Rhēma&rsquo;s side menu, popping up somewhere new each time you open it. Tap him for every Rhēma tour: basics, study tools, word studies, cross references, the syntax tree and the Word Library.</li>
  <li><strong>Simpler start</strong> &mdash; The long whole-app tour is gone; the guide sticks to Rhēma.</li>
  <li><strong>Fix</strong> &mdash; The syntax tree now asks you to switch to Greek first instead of showing a blank page in English.</li>
</ul>
<div class="un-version-label">v3.0.537 &mdash; Meet your Rhēma guide</div>
<ul>
  <li><strong>A friendly tour guide</strong> &mdash; Every guided tour is now narrated by Rhēma&rsquo;s guide. He pops in, hops along with each step, and cheers when you finish; the tour card is his speech bubble.</li>
  <li><strong>Fresh tours</strong> &mdash; The Rhēma tour and a new Study Tools tour (Phrasing, Word Log, Trails, Workspace) match the reader as it is now. Replay any tour from Profile &rarr; Coach Tours.</li>
</ul>
<div class="un-version-label">v3.0.536 &mdash; More room to read</div>
<ul>
  <li><strong>Full-screen reading</strong> &mdash; The top bar (Rhēma, search and menu) now glides away with the reference bar as you scroll down, and slides back the moment you scroll up.</li>
</ul>
<div class="un-version-label">v3.0.535 &mdash; Your study lives in the reader</div>
<ul>
  <li><strong>No more separate studies</strong> &mdash; Phrasing, Word Log, Trails and the Workspace are now always in Rhēma&rsquo;s side menu, and everything you add saves to your account automatically.</li>
  <li><strong>Nothing lost</strong> &mdash; Anything in your older studies (notes, observations, word logs, trails, phrasing, highlights) has been brought together into the reader.</li>
  <li><strong>Study from any verse</strong> &mdash; Tap a verse to observe, interpret, apply or ask a question, or add a word to your word log. Long-press still works too.</li>
</ul>
<div class="un-version-label">v3.0.534 &mdash; More word studies read with grace</div>
<ul>
  <li><strong>Free Grace review continues</strong> &mdash; 270 word studies now read the Free Grace way where they take a theological direction: faith alone for eternal life, rewards and discipleship kept distinct from it, and warnings to believers about discipline and reward. Meanings, verses and sources are unchanged and still verified.</li>
</ul>
<div class="un-version-label">v3.0.533 &mdash; Free Grace review complete</div>
<ul>
  <li><strong>Every word study reviewed</strong> &mdash; All 599 theologically weighted word studies were reviewed; 233 were revised so they now read the Free Grace way where they take a theological direction: faith alone for eternal life, rewards and discipleship kept distinct from it, and warnings to believers about discipline and reward. Meanings, verses and sources are unchanged and still verified.</li>
</ul>
<div class="un-version-label">v3.0.532 &mdash; More word studies read with grace</div>
<ul>
  <li><strong>Free Grace review continues</strong> &mdash; 220 word studies now read the Free Grace way where they take a theological direction: faith alone for eternal life, rewards and discipleship kept distinct from it, and warnings to believers about discipline and reward. Meanings, verses and sources are unchanged and still verified.</li>
</ul>
<div class="un-version-label">v3.0.531 &mdash; More word studies read with grace</div>
<ul>
  <li><strong>Free Grace review continues</strong> &mdash; 153 word studies now read the Free Grace way where they take a theological direction: faith alone for eternal life, rewards and discipleship kept distinct from it, and warnings to believers about discipline and reward. Meanings, verses and sources are unchanged and still verified.</li>
</ul>
<div class="un-version-label">v3.0.530 &mdash; Word studies, read with grace</div>
<ul>
  <li><strong>Free Grace reading</strong> &mdash; Where a word study takes a theological direction it now leans Free Grace: eternal life is a free gift received by faith alone; repentance is a change of mind, not an added condition; assurance rests on Christ&rsquo;s promise; rewards, inheritance and discipleship are distinguished from receiving eternal life; warnings to believers concern discipline and loss of reward. 97 studies revised so far, including &mu;&epsilon;&tau;&alpha;&nu;&omicron;&#941;&omega;, &pi;&iota;&sigma;&tau;&epsilon;&#973;&omega;, &sigma;&#974;&zeta;&omega;, &kappa;&lambda;&eta;&rho;&omicron;&nu;&omicron;&mu;&#941;&omega;, &mu;&#941;&nu;&omega;, &#7956;&rho;&gamma;&omicron;&nu; and &beta;&#8134;&mu;&alpha;; more follow.</li>
  <li><strong>Same receipts</strong> &mdash; Word meanings, verse citations and source quotations are unchanged and still verified; only the interpretation was revised. Where scholars disagree, the Free Grace reading comes first with a short note on other views.</li>
</ul>
<div class="un-version-label">v3.0.529 &mdash; Sharper word matching in every Bible</div>
<ul>
  <li><strong>Finds the word in your version</strong> &mdash; When you tap a Greek word, Rhema now learns how your Bible (NIV, NKJV, NASB, ESV, KJV&hellip;) words that same Greek word elsewhere in the chapter, and uses that to find it in this verse. It also understands older English (&ldquo;curseth&rdquo;, &ldquo;shewed&rdquo;) and every rendering in Strong&rsquo;s word list.</li>
  <li><strong>Tested, not guessed</strong> &mdash; Checked against Greek-tagged Bibles: main words are now found 93% of the time (up from 84&ndash;89%), and when found they are the right word about 97&ndash;98% of the time.</li>
  <li><strong>Honest about the rest</strong> &mdash; A weaker match shows &asymp;. &ldquo;Your NIV&rdquo; is always your NIV: if that verse isn&rsquo;t on the device yet, Rhema loads it instead of quietly showing another version.</li>
  <li><strong>Translation counts learn too</strong> &mdash; The whole-New-Testament count of how a version translates a word now learns that version&rsquo;s own wording and re-checks the uses it missed.</li>
</ul>
<div class="un-version-label">v3.0.528 &mdash; A friendlier Word Study</div>
<ul>
  <li><strong>The answer first</strong> &mdash; Tap a Greek word and the first card tells you what it means in this verse and how your Bible words it. If scholars debate this very verse, it says so.</li>
  <li><strong>Quick &middot; Study &middot; Deep</strong> &mdash; Pick how much you want: just the answer, every meaning and the translations, or the full history, lexicons and evidence. Rhema remembers your choice.</li>
  <li><strong>Swipe through cards</strong> &mdash; Meanings, this verse in other Bibles, translation counts, authors and more, one card at a time.</li>
  <li><strong>Explore every meaning</strong> &mdash; Each meaning gets its own colour-coded card with why it matters, a real verse that shows it, and every other verse.</li>
  <li><strong>Save a meaning</strong> &mdash; Tap Save on any meaning and find them all under Saved meanings in the Reader menu.</li>
</ul>
<div class="un-version-label">v3.0.527 &mdash; 3,203 Greek words studied</div>
<ul>
  <li><strong>20 more word studies</strong> &mdash; Including &#8021;&mu;&nu;&omicron;&sigmaf;, &#8021;&sigma;&sigma;&omega;&pi;&omicron;&sigmaf;, &#8017;&pi;&omicron;&tau;&#8059;&pi;&omega;&sigma;&iota;&sigmaf;, &#8016;&phi;&#8051;&lambda;&epsilon;&iota;&alpha; and 16 more &mdash; every New Testament word used more than once (apart from proper names) now has a verified study, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.526 &mdash; 3,183 Greek words studied</div>
<ul>
  <li><strong>112 more word studies</strong> &mdash; Including &#7952;&pi;&#8055;&gamma;&nu;&omega;&sigma;&iota;&sigmaf;, &#7952;&lambda;&epsilon;&upsilon;&theta;&epsilon;&rho;&#8055;&alpha;, &#8017;&pi;&alpha;&kappa;&omicron;&#8053;, &#7956;&lambda;&epsilon;&omicron;&sigmaf;, &#7952;&lambda;&epsilon;&eta;&mu;&omicron;&sigma;&#8059;&nu;&eta;, &#7984;&sigma;&chi;&#8059;&sigmaf; and 106 more, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.525 &mdash; 3,071 Greek words studied</div>
<ul>
  <li><strong>96 more word studies</strong> &mdash; Including &#7952;&lambda;&pi;&#8055;&sigmaf;, &#7952;&pi;&alpha;&gamma;&gamma;&epsilon;&lambda;&#8055;&alpha;, &#8017;&pi;&omicron;&mu;&omicron;&nu;&#8053;, &#8000;&rho;&gamma;&#8053;, &#7952;&nu;&tau;&omicron;&lambda;&#8053;, &#7952;&kappa;&lambda;&epsilon;&kappa;&tau;&#8057;&sigmaf; and 46 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.524 &mdash; 2,975 Greek words studied</div>
<ul>
  <li><strong>140 more word studies</strong> &mdash; Including &#7952;&xi;&omicron;&upsilon;&sigma;&#8055;&alpha;, &#8001;&delta;&#8057;&sigmaf;, &#8037;&rho;&alpha;, &#7952;&nu;&#8061;&pi;&iota;&omicron;&nu;, &#7952;&kappa;&beta;&#8049;&lambda;&lambda;&omega;, &#7956;&nu;&nu;&omicron;&iota;&alpha; and 120 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.523 &mdash; 2,835 Greek words studied</div>
<ul>
  <li><strong>140 more word studies</strong> &mdash; Including &#8001;, &#7952;&nu;, &#7952;&gamma;&#8061;, &#8005;&tau;&iota;, &#7952;&kappa;, &#7952;&pi;&#8055;, &#7956;&chi;&omega;, &#8001;&rho;&#8049;&omega;, &#7956;&rho;&chi;&omicron;&mu;&alpha;&iota;, &#7969;&mu;&#8051;&rho;&alpha;, &#8004;&nu;&omicron;&mu;&alpha; and 120 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.522 &mdash; 2,695 Greek words studied</div>
<ul>
  <li><strong>130 more word studies</strong> &mdash; Including &#7952;&kappa;&kappa;&lambda;&eta;&sigma;&#8055;&alpha;, &#7956;&theta;&nu;&omicron;&sigmaf;, &#7952;&gamma;&epsilon;&#8055;&rho;&omega;, &#7956;&rho;&gamma;&omicron;&nu;, &#8004;&chi;&lambda;&omicron;&sigmaf;, &#7989;&sigma;&tau;&eta;&mu;&iota; and 120 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.521 &mdash; 2,565 Greek words studied</div>
<ul>
  <li><strong>49 more word studies</strong> &mdash; Including &pi;&alpha;&nu;&tau;&omicron;&kappa;&rho;&#8049;&tau;&omega;&rho;, &chi;&rho;&eta;&sigma;&tau;&#8057;&tau;&eta;&sigmaf;, &pi;&lambda;&epsilon;&omicron;&nu;&epsilon;&xi;&#8055;&alpha;, &delta;&iota;&kappa;&alpha;&#8055;&omega;&mu;&alpha;, &mu;&alpha;&kappa;&rho;&omicron;&theta;&upsilon;&mu;&#8051;&omega;, &tau;&#8049;&xi;&iota;&sigmaf; and 43 more, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.520 &mdash; 2,516 Greek words studied</div>
<ul>
  <li><strong>100 more word studies</strong> &mdash; Including &gamma;&#8051;&epsilon;&nu;&nu;&alpha;, &delta;&iota;&#8049;&nu;&omicron;&iota;&alpha;, &kappa;&alpha;&#8059;&chi;&eta;&sigma;&iota;&sigmaf;, &kappa;&lambda;&#8134;&sigma;&iota;&sigmaf;, &#7936;&pi;&omicron;&lambda;&#8059;&tau;&rho;&omega;&sigma;&iota;&sigmaf;, &#7937;&gamma;&iota;&alpha;&sigma;&mu;&#8057;&sigmaf; and 94 more, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.519 &mdash; 2,416 Greek words studied</div>
<ul>
  <li><strong>116 more word studies</strong> &mdash; Including &pi;&rho;&alpha;&#8155;&tau;&eta;&sigmaf;, &sigma;&pi;&lambda;&alpha;&gamma;&chi;&nu;&#8055;&zeta;&omicron;&mu;&alpha;&iota;, &pi;&alpha;&rho;&#8049;&delta;&omicron;&sigma;&iota;&sigmaf;, &tau;&#8059;&chi;&eta;, &beta;&omicron;&upsilon;&lambda;&#8053;, &#7936;&pi;&iota;&sigma;&tau;&#8055;&alpha; and 86 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.518 &mdash; 2,300 Greek words studied</div>
<ul>
  <li><strong>140 more word studies</strong> &mdash; Including &#7937;&rho;&pi;&#8049;&zeta;&omega;, &delta;&rho;&#8049;&kappa;&omega;&nu;, &zeta;&#8059;&mu;&eta;, &kappa;&alpha;&tau;&alpha;&rho;&tau;&#8055;&zeta;&omega;, &kappa;&omicron;&iota;&nu;&#8057;&sigmaf;, &#7940;&nu;&omega;&theta;&epsilon;&nu; and 120 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.517 &mdash; 2,160 Greek words studied</div>
<ul>
  <li><strong>220 more word studies</strong> &mdash; Including &mu;&alpha;&kappa;&rho;&omicron;&theta;&upsilon;&mu;&#8055;&alpha;, &kappa;&lambda;&eta;&rho;&omicron;&nu;&omicron;&mu;&#8055;&alpha;, &pi;&alpha;&rho;&theta;&#8051;&nu;&omicron;&sigmaf;, &xi;&#8051;&nu;&omicron;&sigmaf;, &epsilon;&#8016;&phi;&rho;&alpha;&#8055;&nu;&omega;, &theta;&#8059;&omega; and 180 less common words, each with every verse it appears in.</li>
  <li><strong>More critical-text words tap through</strong> &mdash; About 600 words in the critical text that are spelled differently from their dictionary heading (&Mu;&omega;&#970;&sigma;&#8134;&sigmaf;, &Delta;&alpha;&upsilon;&#8055;&delta;, &nu;&omicron;&#8051;&omega;, &#7952;&lambda;&epsilon;&#8049;&omega;&hellip;) now open the right definition.</li>
</ul>
<div class="un-version-label">v3.0.516 &mdash; 1,940 Greek words studied</div>
<ul>
  <li><strong>160 more word studies</strong> &mdash; Including &sigma;&kappa;&#8049;&nu;&delta;&alpha;&lambda;&omicron;&nu;, &sigma;&phi;&rho;&alpha;&gamma;&#8055;&zeta;&omega;, &tau;&#8049;&lambda;&alpha;&nu;&tau;&omicron;&nu;, &tau;&rho;&#8049;&pi;&epsilon;&zeta;&alpha;, &#7936;&lambda;&lambda;&#8057;&tau;&rho;&iota;&omicron;&sigmaf; and 150 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.515 &mdash; 1,780 Greek words studied</div>
<ul>
  <li><strong>150 more word studies</strong> &mdash; Including &epsilon;&#8016;&sigma;&#8051;&beta;&epsilon;&iota;&alpha;, &epsilon;&#8016;&chi;&alpha;&rho;&iota;&sigma;&tau;&#8055;&alpha;, &tau;&#8059;&pi;&omicron;&sigmaf;, &#7936;&nu;&omicron;&mu;&#8055;&alpha;, &kappa;&lambda;&eta;&rho;&omicron;&nu;&#8057;&mu;&omicron;&sigmaf;, &gamma;&rho;&#8049;&mu;&mu;&alpha; and 120 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.514 &mdash; 1,630 Greek words studied</div>
<ul>
  <li><strong>120 more word studies</strong> &mdash; Including &delta;&eta;&nu;&#8049;&rho;&iota;&omicron;&nu;, &kappa;&lambda;&#8051;&pi;&tau;&eta;&sigmaf;, &pi;&#8051;&tau;&rho;&alpha;, &pi;&omicron;&tau;&alpha;&mu;&#8057;&sigmaf; and 120 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.513 &mdash; 1,510 Greek words studied</div>
<ul>
  <li><strong>140 more word studies</strong> &mdash; Including &zeta;&#8134;&lambda;&omicron;&sigmaf;, &pi;&lambda;&#8053;&rho;&omega;&mu;&alpha;, &kappa;&alpha;&tau;&alpha;&kappa;&rho;&#8055;&nu;&omega;, &chi;&#8049;&rho;&iota;&sigma;&mu;&alpha;, &gamma;&#8049;&mu;&omicron;&sigmaf;, &#8165;&#8055;&zeta;&alpha; and 120 less common words, each with every verse it appears in.</li>
<div class="un-version-label">v3.0.512 &mdash; Search on submit</div>
<ul>
  <li><strong>Find the passage you remember</strong> &mdash; Search from inside Rhema by reference, words, story, or a rough remembered phrase. Local results appear as you type; smart search ranks the most likely Bible reference when you submit.</li>
</ul>
<div class="un-version-label">v3.0.508 &mdash; 1370 Greek words studied</div>
<ul>
  <li><strong>150 more word studies</strong> &mdash; Including &pi;&rho;&omicron;&phi;&eta;&tau;&epsilon;&#8055;&alpha;, &#7936;&pi;&omicron;&kappa;&#8049;&lambda;&upsilon;&psi;&iota;&sigmaf;, &theta;&upsilon;&mu;&#8057;&sigmaf;, &sigma;&tau;&#8051;&phi;&alpha;&nu;&omicron;&sigmaf;, &#7940;&phi;&epsilon;&sigma;&iota;&sigmaf;, &pi;&omicron;&iota;&mu;&#8053;&nu; and 120 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.507 &mdash; 1,220 Greek words studied</div>
<ul>
  <li><strong>180 more word studies</strong> &mdash; Including &pi;&epsilon;&iota;&rho;&alpha;&sigma;&mu;&#8057;&sigmaf;, &kappa;&omicron;&iota;&nu;&omega;&nu;&#8055;&alpha;, &kappa;&tau;&#8055;&sigma;&iota;&sigmaf;, &sigma;&kappa;&eta;&nu;&#8053;, &mu;&alpha;&rho;&tau;&#8059;&rho;&iota;&omicron;&nu;, &delta;&#8182;&rho;&omicron;&nu; and 150 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.506 &mdash; 1,040 Greek words studied</div>
<ul>
  <li><strong>150 more word studies</strong> &mdash; Including &beta;&#8049;&pi;&tau;&iota;&sigma;&mu;&alpha;, &pi;&lambda;&omicron;&#8166;&tau;&omicron;&sigmaf;, &sigma;&omicron;&phi;&#8057;&sigmaf;, &lambda;&alpha;&tau;&rho;&epsilon;&#8059;&omega;, &nu;&eta;&sigma;&tau;&epsilon;&#8059;&omega;, &pi;&alpha;&rho;&#8049;&kappa;&lambda;&eta;&tau;&omicron;&sigmaf; and 120 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.505 &mdash; 890 Greek words studied</div>
<ul>
  <li><strong>270 more word studies</strong> &mdash; Including &mu;&epsilon;&tau;&#8049;&nu;&omicron;&iota;&alpha;, &nu;&omicron;&#8166;&sigmaf;, &pi;&alpha;&rho;&omicron;&upsilon;&sigma;&#8055;&alpha;, &sigma;&omega;&tau;&#8053;&rho;, &phi;&iota;&lambda;&#8051;&omega;, &epsilon;&#7984;&kappa;&#8061;&nu; and 210 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.504 &mdash; 620 Greek words studied</div>
<ul>
  <li><strong>150 more word studies</strong> &mdash; Including &mu;&upsilon;&sigma;&tau;&#8053;&rho;&iota;&omicron;&nu;, &sigma;&tau;&alpha;&upsilon;&rho;&#8057;&sigmaf;, &pi;&#8049;&sigma;&chi;&alpha;, &pi;&rho;&omicron;&phi;&eta;&tau;&epsilon;&#8059;&omega;, &kappa;&alpha;&tau;&alpha;&rho;&gamma;&#8051;&omega; and 120 less common words, each with every verse it appears in.</li>
</ul>
<div class="un-version-label">v3.0.503 &mdash; 470 Greek words studied</div>
<ul>
  <li><strong>170 more word studies</strong> &mdash; Including the New Testament&rsquo;s most common little words (&kappa;&alpha;&#8055;, &delta;&#8051;, &gamma;&#8049;&rho;, &omicron;&#8016;, &mu;&#8053;, &epsilon;&#7984;&sigmaf;, &delta;&iota;&#8049;, &omicron;&#8022;&nu;, &#7936;&lambda;&lambda;&#8049;&hellip;), described by what they do in a sentence, plus 120 less common words with short, exact studies that cite every verse they appear in.</li>
  <li><strong>Stricter checking</strong> &mdash; Each cited verse must now contain the exact word, not just a related form.</li>
</ul>
<div class="un-version-label">v3.0.502 &mdash; Words used only once</div>
<ul>
  <li><strong>The one verse, front and center</strong> &mdash; For the 1,299 Greek words that appear only once in the New Testament, the Word Study now shows that verse in Greek and English with the word in bold, right beside the lexicons &mdash; since with a single use, the context is the best guide to its meaning.</li>
  <li><strong>More studies on the way</strong> &mdash; Scholarly studies are being written for the remaining frequent and less-common words, a batch at a time.</li>
</ul>
<div class="un-version-label">v3.0.501 &mdash; The 300 most-used Greek words, fully studied</div>
<ul>
  <li><strong>300 words now have full studies</strong> &mdash; The final fifty include &mu;&epsilon;&tau;&alpha;&nu;&omicron;&#8051;&omega;, &delta;&iota;&alpha;&theta;&#8053;&kappa;&eta;, &sigma;&upsilon;&nu;&epsilon;&#8055;&delta;&eta;&sigma;&iota;&sigmaf;, &pi;&epsilon;&rho;&iota;&tau;&omicron;&mu;&#8053;, &pi;&alpha;&rho;&rho;&eta;&sigma;&#8055;&alpha;, &sigma;&kappa;&alpha;&nu;&delta;&alpha;&lambda;&#8055;&zeta;&omega;, &delta;&iota;&#8049;&kappa;&omicron;&nu;&omicron;&sigmaf;, &#7937;&gamma;&iota;&#8049;&zeta;&omega;, &gamma;&nu;&#8182;&sigma;&iota;&sigmaf;, &theta;&upsilon;&sigma;&#8055;&alpha; and &pi;&alpha;&rho;&#8049;&kappa;&lambda;&eta;&sigma;&iota;&sigmaf;. Together they cover most of the words you&rsquo;ll tap in the New Testament &mdash; and every one of their 12,091 cited verses is checked against the Greek text.</li>
</ul>
<div class="un-version-label">v3.0.500 &mdash; Word studies, wave 5</div>
<ul>
  <li><strong>250 Greek words now have full studies</strong> &mdash; Fifty more, including &sigma;&omega;&tau;&eta;&rho;&#8055;&alpha;, &theta;&lambda;&#8150;&psi;&iota;&sigmaf;, &kappa;&alpha;&iota;&nu;&#8057;&sigmaf;, &epsilon;&#8016;&lambda;&omicron;&gamma;&#8051;&omega;, &#7936;&nu;&#8049;&sigma;&tau;&alpha;&sigma;&iota;&sigmaf;, &gamma;&epsilon;&nu;&epsilon;&#8049;, &lambda;&omicron;&gamma;&#8055;&zeta;&omicron;&mu;&alpha;&iota;, &tau;&#8051;&lambda;&omicron;&sigmaf;, &pi;&epsilon;&iota;&rho;&#8049;&zeta;&omega;, &delta;&iota;&kappa;&alpha;&iota;&#8057;&omega;, &kappa;&alpha;&upsilon;&chi;&#8049;&omicron;&mu;&alpha;&iota; and &pi;&rho;&omicron;&sigma;&epsilon;&upsilon;&chi;&#8053; &mdash; every cited verse checked against the Greek text.</li>
</ul>
<div class="un-version-label">v3.0.499 &mdash; Word studies, wave 4</div>
<ul>
  <li><strong>200 Greek words now have full studies</strong> &mdash; Fifty more, including &delta;&omicron;&xi;&#8049;&zeta;&omega;, &kappa;&eta;&rho;&#8059;&sigma;&sigma;&omega;, &pi;&rho;&omicron;&sigma;&kappa;&upsilon;&nu;&#8051;&omega;, &chi;&alpha;&rho;&#8049;, &#7936;&rho;&chi;&#8053;, &pi;&epsilon;&#8055;&theta;&omega;, &sigma;&omicron;&phi;&#8055;&alpha;, &gamma;&rho;&alpha;&phi;&#8053;, &mu;&alpha;&kappa;&#8049;&rho;&iota;&omicron;&sigmaf;, &pi;&alpha;&rho;&alpha;&beta;&omicron;&lambda;&#8053;, &kappa;&rho;&#8055;&sigma;&iota;&sigmaf;, &nu;&alpha;&#8057;&sigmaf; and &sigma;&tau;&alpha;&upsilon;&rho;&#8057;&omega; &mdash; every cited verse checked against the Greek text.</li>
</ul>
<div class="un-version-label">v3.0.498 &mdash; Word Study, simpler still</div>
<ul>
  <li><strong>Roomier sections</strong> &mdash; More space between the Word Study&rsquo;s sections, and the Here / Range / Versions bar is gone &mdash; every section is already one tap away as you scroll. &ldquo;How we know&rdquo; now sits at the very end.</li>
</ul>
<div class="un-version-label">v3.0.497 &mdash; Word studies, wave 3</div>
<ul>
  <li><strong>150 Greek words now have full studies</strong> &mdash; Fifty more, including &epsilon;&#7984;&rho;&#8053;&nu;&eta;, &pi;&lambda;&eta;&rho;&#8057;&omega;, &delta;&#8055;&kappa;&alpha;&iota;&omicron;&sigmaf;, &beta;&alpha;&pi;&tau;&#8055;&zeta;&omega;, &epsilon;&#8016;&alpha;&gamma;&gamma;&#8051;&lambda;&iota;&omicron;&nu;, &kappa;&epsilon;&phi;&alpha;&lambda;&#8053;, &alpha;&#7984;&#8061;&nu;&iota;&omicron;&sigmaf;, &phi;&#8182;&sigmaf; and &pi;&iota;&sigma;&tau;&#8057;&sigmaf; &mdash; every cited verse (6,703 of 6,703) checked against the Greek text.</li>
  <li><strong>Classical Greek entries matched by accent</strong> &mdash; Some LSJ (classical) entries belonged to a different word spelled the same but accented differently &mdash; &nu;&#8057;&mu;&omicron;&sigmaf; &ldquo;law&rdquo; was showing &nu;&omicron;&mu;&#8057;&sigmaf; &ldquo;pasture&rdquo;, &phi;&#8182;&sigmaf; &ldquo;light&rdquo; was showing &phi;&#8061;&sigmaf; &ldquo;man&rdquo;, &kappa;&alpha;&lambda;&#8057;&sigmaf; &ldquo;good&rdquo; was showing &kappa;&#8049;&lambda;&omicron;&sigmaf; &ldquo;cable&rdquo;. Those are no longer shown.</li>
</ul>
<div class="un-version-label">v3.0.496 &mdash; A calmer Word Study</div>
<ul>
  <li><strong>Easier to take in</strong> &mdash; The study now leads with the answer: what the word means here, its definition and a reading tip. Every other part (translations, range, authors, history, lexicons) is a card you can open, and its header already tells you the headline &mdash; like &ldquo;6 senses&rdquo; or &ldquo;mostly Paul (92)&rdquo;. Debated points sit one tap away instead of crowding the top.</li>
  <li><strong>No more gap above the section bar</strong> &mdash; The Here / Range / Versions bar now sits flush at the top while you scroll, and tapping a section opens it and jumps straight there.</li>
  <li><strong>Lighter on your phone</strong> &mdash; Across-translation counts now run only when you open that section.</li>
</ul>
<div class="un-version-label">v3.0.495 &mdash; Word studies, wave 2</div>
<ul>
  <li><strong>100 Greek words now have full studies</strong> &mdash; Fifty more, including &sigma;&#8182;&mu;&alpha;, &zeta;&omega;&#8053;, &delta;&omicron;&#8166;&lambda;&omicron;&sigmaf;, &alpha;&#7984;&#974;&nu;, &mu;&#8051;&nu;&omega;, &#7936;&lambda;&#8053;&theta;&epsilon;&iota;&alpha;, &sigma;&#8061;&zeta;&omega;, &psi;&upsilon;&chi;&#8053;, &alpha;&#7991;&mu;&alpha; and &delta;&iota;&kappa;&alpha;&iota;&omicron;&sigma;&#8059;&nu;&eta; &mdash; every cited verse checked against the Greek text.</li>
  <li><strong>More trustworthy sources</strong> &mdash; Papyri (Moulton&ndash;Milligan) articles that were filed under the wrong word are no longer shown, and the Majority-vs-critical count is only compared where both texts catalog the word the same way.</li>
</ul>
<div class="un-version-label">v3.0.494 &mdash; Scholarly word studies, wave 1</div>
<ul>
  <li><strong>The 50 most-used Greek words now have full studies</strong> &mdash; Words like &lambda;&#972;&gamma;&omicron;&sigmaf;, &pi;&nu;&epsilon;&#8166;&mu;&alpha;, &pi;&#943;&sigma;&tau;&iota;&sigmaf;, &sigma;&#940;&rho;&xi;, &chi;&#940;&rho;&iota;&sigmaf; and &nu;&#972;&mu;&omicron;&sigmaf; show their real senses (by meaning, not just English wording), how each NT author uses them, why translations differ, a reading tip, and where scholars debate &mdash; every cited verse checked against the Greek text (2,197 of 2,197 verified). More words arrive in waves.</li>
</ul>
<div class="un-version-label">v3.0.493 &mdash; Faster loading, a deeper word study, a truer interlinear</div>
<ul>
  <li><strong>Updates no longer re-download the Bible</strong> &mdash; Your offline Bible data now stays on your device across app updates. Before, every update quietly downloaded about 80 MB again, which is why some launches were slow. Large files are also no longer re-checked in the background every time you open them.</li>
  <li><strong>The reader opens on what it needs</strong> &mdash; A New Testament chapter no longer waits for the Hebrew Old Testament, and the rest of the study data loads gently afterwards so the reader stays smooth. Updates no longer hold the launch screen.</li>
  <li><strong>A new Word Study</strong> &mdash; Tap any Greek word for one study that leads with what it means right here: how every translation renders this exact word (BSB, MSB, and NIV, NKJV, NASB, KJV at a tap), the measured range of meaning with every verse, which NT authors use it and how, its history from classical Greek through the Septuagint, the papyri and the Apostolic Fathers, and cleaned-up lexicons (Abbott-Smith, Moulton&ndash;Milligan, LSJ, Dodson, Strong&rsquo;s) with tappable references.</li>
  <li><strong>How every version translates a word, across the whole NT</strong> &mdash; The Word Study&rsquo;s new <em>Across translations</em> section counts every New Testament use of the word in MSB and BSB instantly, and in NIV, NKJV, NASB, KJV or any version you pick with one tap (its chapters download once to your device). See each version&rsquo;s renderings with counts and every verse, plus a side-by-side table once you&rsquo;ve measured two or more.</li>
  <li><strong>Occurrences in your version, with the word in bold</strong> &mdash; In a word&rsquo;s Occurrences list, switch to English and every verse shows in the version you&rsquo;re reading (NIV, NKJV, NASB, ESV&hellip; downloaded once and saved), with the exact English words that translate this Greek word in bold &mdash; or a note when that version gives it no separate word.</li>
  <li><strong>Critical-text words all have definitions</strong> &mdash; Over 500 SBLGNT words that used to show &ldquo;No definition found&rdquo; (like &omicron;&#8021;&tau;&omega;&sigmaf;) now resolve correctly.</li>
  <li><strong>A more accurate interlinear</strong> &mdash; Greek words now line up with the Berean tables in order, so repeated words no longer swap, and verses split differently between texts line up properly. Each English word says what it is: your version&rsquo;s word, a best match (&asymp;), no separate word (&mdash;), or the literal meaning, with a legend and an optional literal-and-parsing view.</li>
</ul>
<div class="un-version-label">v3.0.490 &mdash; Cleaner close, for real this time</div>
<ul>
  <li><strong>Fixed the closing flash</strong> &mdash; When heading Home, the reader now keeps its exact look while it fades out. The old header (the Greek/English toggle) and the bottom nav no longer flash into view mid-animation &mdash; everything settles only after the reader has fully dissolved.</li>
</ul>
<div class="un-version-label">v3.0.489 &mdash; A new way in and out, and an instant open</div>
<ul>
  <li><strong>New open &amp; close animation</strong> &mdash; Rhema now materialises into focus when you open it &mdash; a gentle scale, fade and de-blur &mdash; and plays the exact same motion in reverse when you head Home. No more sliding or collapsing.</li>
  <li><strong>Instant open</strong> &mdash; The last chapter you were reading now paints the moment you open Rhema, straight from your device, while the full study data finishes loading behind it. If you've downloaded your translation, it comes up almost instantly.</li>
  <li><strong>Cleaner close</strong> &mdash; Fixed the brief flash of the old header at the top when returning Home.</li>
</ul>
<div class="un-version-label">v3.0.488 &mdash; Opens straight into Rhema study</div>
<ul>
  <li><strong>Launches into study</strong> &mdash; The app now opens right into the Rhema study reader where you left off (Genesis 1 the first time). A premium Home button at the top-left takes you back to the main screen anytime.</li>
  <li><strong>One reading mode</strong> &mdash; The separate Read view and the Read/Study chooser are gone; Rhema always opens the full study reader.</li>
  <li><strong>Faster open</strong> &mdash; The reader now paints on its core text first and loads the heavier study datasets (cross-references, Septuagint, dictionaries) quietly in the background, so it comes up sooner.</li>
</ul>
<div class="un-version-label">v3.0.487 &mdash; A more focused app, centered on Rhema</div>
<ul>
  <li><strong>Praises &amp; Disciple Group stepped back</strong> &mdash; The Praises feed, its reminders, and the Disciple Group / Community pages are no longer part of the main app, and Praises has left the bottom bar &mdash; keeping the focus on Rhema and study.</li>
  <li><strong>Your saved pictures are safe</strong> &mdash; Any pictures you saved in Praises now live in your Profile under <em>Saved Pictures</em>, where you can view them and save any to your device.</li>
</ul>
<div class="un-version-label">v3.0.486 &mdash; Interlinear ignores translator-added words when matching</div>
<ul>
  <li><strong>Added words no longer mislead the match</strong> &mdash; Translations add small words the Greek doesn&rsquo;t have (like &ldquo;The people&rdquo; in &ldquo;the people were amazed&rdquo;). The interlinear now knows which words were added and skips them, so a Greek word maps to its real meaning &mdash; e.g. Mark 1:22 &#7952;&xi;&epsilon;&pi;&lambda;&#8158;&sigma;&sigma;&omicron;&nu;&tau;&omicron; now lands on &ldquo;amazed,&rdquo; not &ldquo;people.&rdquo;</li>
</ul>
<div class="un-version-label">v3.0.485 &mdash; Interlinear matches the right word more often</div>
<ul>
  <li><strong>Verbs line up correctly</strong> &mdash; The interlinear no longer maps a Greek verb to a little grammar word like &ldquo;when&rdquo; or &ldquo;they&rdquo; &mdash; it now finds the real word (e.g. Mark 1:37 &zeta;&eta;&tau;&omicron;&#8166;&sigma;&iota;&nu; now shows &ldquo;looking,&rdquo; &epsilon;&#7549;&rho;&#972;&nu;&tau;&epsilon;&sigmaf; shows &ldquo;found&rdquo;).</li>
  <li><strong>No dropped words</strong> &mdash; When a translation and the Greek differ in word order, the matcher no longer loses a word along the way, so more words get their English.</li>
</ul>
<div class="un-version-label">v3.0.484 &mdash; Verse selection clears after you use a tool</div>
<ul>
  <li><strong>No more stuck verse outline</strong> &mdash; After you tap a verse and open the Interlinear (or Compare), closing it now clears the verse&rsquo;s selection outline, so it doesn&rsquo;t linger or stack up when you go to tap another verse. Tapping a new verse also starts a fresh selection.</li>
</ul>
<div class="un-version-label">v3.0.483 &mdash; Interlinear word matching is now accurate across the New Testament</div>
<ul>
  <li><strong>Exact word-for-word for the whole NT</strong> &mdash; The Interlinear now uses the Berean translation&rsquo;s own word-by-word data, so under each Greek word you see the precise English the translation used &mdash; every word, every verse. (For example, Mark 1:22 now correctly shows &ldquo;teaching&rdquo; under &delta;&iota;&delta;&alpha;&chi;&#8135;.)</li>
  <li><strong>Works in your translation of choice</strong> &mdash; Whatever version you&rsquo;re reading, the matching lines up to that translation&rsquo;s wording. It&rsquo;s all offline once loaded, and tapping any word still opens the full parsing, meaning, and occurrence tools.</li>
</ul>
<div class="un-version-label">v3.0.482 &mdash; Interlinear now shows your version's word under each Greek word</div>
<ul>
  <li><strong>See how your translation renders each Greek word</strong> &mdash; In the Interlinear, under each Greek word you now see the word(s) your current version actually used to translate it (in color), alongside the literal meaning (in gray). No more guessing which English word in the verse goes with which Greek word.</li>
  <li><strong>Works with every version, fully offline</strong> &mdash; It matches each Greek word&rsquo;s known meanings to the words of the version on screen, allowing for the different word order between Greek and English. It&rsquo;s an approximation (clearly labeled), so when there&rsquo;s no confident match it simply shows the literal meaning instead of guessing.</li>
</ul>
<div class="un-version-label">v3.0.481 &mdash; Home screen fits the screen again (no vertical scroll)</div>
<ul>
  <li><strong>Home screen back to one screen</strong> &mdash; Reverted a change that had made the Home screen scroll vertically. The greeting, cards and Tools row again fit the screen with no vertical scrolling (the Tools row still scrolls sideways).</li>
</ul>
<div class="un-version-label">v3.0.478 &mdash; Works fully offline, opens faster, and a better font picker</div>
<ul>
  <li><strong>Use it in airplane mode</strong> &mdash; The whole app and all of Rhema (every translation, the original languages, lexicons and cross references) are now saved to your device the first time you open them, so you can read and study with no connection at all. A few features that truly need the internet &mdash; the Quiz, Habits sync and live maps &mdash; still require a signal.</li>
  <li><strong>Opens fast every time</strong> &mdash; The app now loads straight from your device instead of waiting on the network, so launching &mdash; and opening Rhema &mdash; is quick and reliable on every visit.</li>
  <li><strong>Better font picker</strong> &mdash; The reading-font preview now shows a true sample, the category tabs no longer overflow, and you get finer, wider control over text size &mdash; drag the slider or tap to set an exact size.</li>
</ul>
<div class="un-version-label">v3.0.477 &mdash; A richer, quicker way to pick your reading font</div>
<ul>
  <li><strong>Times New Roman &amp; 20 more fonts</strong> &mdash; The Rhema reader now offers 25 typefaces &mdash; classic serifs like Times New Roman, Garamond, Palatino and Baskerville, clean sans-serifs, and monospace &mdash; so you can read Scripture in the style that suits you.</li>
  <li><strong>A cleaner font picker</strong> &mdash; Instead of one long scroll, fonts are now grouped into <em>Serif</em>, <em>Sans</em>, <em>Mono</em> and <em>System</em> tabs, with a live verse preview up top that re-types itself in whatever face you tap &mdash; so you can see exactly how a chapter will read before you choose.</li>
</ul>
<div class="un-version-label">v3.0.471 &mdash; Every map now shows territory &amp; surroundings</div>
<ul>
  <li><strong>Open any place and see where it sits</strong> &mdash; Now every place (not just regions) shows the land it belongs to. Open Athens and you'll see it shaded inside Achaia, with the territory named and colored to match the place, plus the nearby towns and sites around it &mdash; so a location mentioned in your reading lands in real geographic context.</li>
  <li><strong>Surrounding places for context</strong> &mdash; Up to ten of the nearest biblical places are shown around whatever you open, as small colored dots with labels, and the map frames them together so you can see what's nearby.</li>
  <li><strong>Works on both the Bible map and the Modern map</strong> &mdash; The territory outline, neighboring lands and surrounding places all appear in both views, with labels switching between the biblical and modern names as you toggle.</li>
</ul>
<div class="un-version-label">v3.0.470 &mdash; Cleaner map pins, viewable saved plans &amp; tidy habit deletes</div>
<ul>
  <li><strong>Map places now show exactly where they are</strong> &mdash; On the Atlas and verse map pins, each place used to be a floating name with no clear point. Every place now gets a colored dot right on its precise spot, color-coded by type (cities, towns, mountains, rivers, regions and more), and its name-tag picks up the same color &mdash; so you can tell at a glance both what a place is and exactly where it sits.</li>
  <li><strong>Regions &amp; nations are now shaded on the map</strong> &mdash; Territories like Galilee, Judea, Samaria, the Decapolis, Moab, Egypt, Galatia, Macedonia and more are now drawn as a colored, outlined area showing roughly where the land lay &mdash; not just a single dot. The map zooms to frame the whole territory, and a note makes clear the shaded shape is an <em>approximate extent</em>, since ancient borders are debated and shifted over time.</li>
  <li><strong>See every date &amp; reference in a saved reading plan</strong> &mdash; Saved plans now have a <em>View</em> button that opens the full day-by-day schedule &mdash; every date paired with that day's reading &mdash; rebuilt right on your device, with today highlighted.</li>
  <li><strong>Deleting a habit clears its reminders too</strong> &mdash; Removing a habit now also deletes its scheduled reminders, so you'll never get a notification for a habit that no longer exists.</li>
</ul>
<div class="un-version-label">v3.0.469 &mdash; Study nav bar no longer sticks after closing a study</div>
<ul>
  <li><strong>The study tab bar closes with the study</strong> &mdash; After you made or opened a study, the bar of study tabs (Rhema, Verses, Word Log, Trails, Workspace) could stay stuck across the bottom of every screen even after you backed out. The Back button now closes the study cleanly &mdash; the study tab bar disappears and your normal bottom navigation comes right back &mdash; every time.</li>
</ul>
<div class="un-version-label">v3.0.466 &mdash; No surprise refreshes &amp; true full-screen</div>
<ul>
  <li><strong>No more random reloads mid-use</strong> &mdash; A freshly deployed update could quietly reload the app while you were looking at it (even sitting on the home screen), which felt like a random refresh. Updates now only ever apply at a moment you can't see &mdash; while the app is in the background, or on your next launch &mdash; never on a screen you're actively using.</li>
  <li><strong>Full screen, top to bottom, when the keyboard opens</strong> &mdash; In Reading Plan, Memorize and Theological Threads, opening a text box no longer leaves an extra bar peeking out along the very bottom. The page now sits flush above the keyboard, so it stays edge-to-edge with a native-app feel.</li>
  <li><strong>A more consistent premium feel across the tools</strong> &mdash; Reading Plan and Theological Threads now carry the same soft, layered backdrop as Memorize and the Bible Quiz, so the home-screen tools read as one polished family.</li>
</ul>
<div class="un-version-label">v3.0.465 &mdash; Top status-bar band cleared on every screen</div>
<ul>
  <li><strong>The strip across the very top is gone app-wide</strong> &mdash; The installed app runs under iOS's transparent status bar and was painting that top sliver a flat color, which showed as a band across the top of every screen (it never appeared on the website). That sliver is now clear, so each screen's own background flows right up to the top edge &mdash; matching how the website already looks. (Installed iOS app only.)</li>
</ul>
<div class="un-version-label">v3.0.463 &mdash; The top-of-screen blur is finally gone</div>
<ul>
  <li><strong>No more phantom blur strip at the very top</strong> &mdash; The app-wide toast (the little pop-up that says things like "Verse saved") was left sitting in the page permanently after its first appearance, and its blur effect made the installed iOS app paint a hazy strip across the very top of every screen — even though the toast itself was invisible. The blur has been removed from the toast, so the top of the screen stays crisp everywhere. (Only ever showed in the installed app, never in Safari.)</li>
</ul>
<div class="un-version-label">v3.0.462 &mdash; Scrollable notes &amp; no surprise reloads</div>
<ul>
  <li><strong>Your saved highlights &amp; notes scroll again</strong> &mdash; In the reader's Highlights/Notes panel, a long list used to get stuck so you only saw the top few and couldn't reach the rest. The list now scrolls all the way through, however many you've saved.</li>
  <li><strong>No more getting kicked out mid-use for an update</strong> &mdash; The app no longer nags you to "return home to apply the update" or force-reloads you ~30 seconds after opening. Updates simply apply the next time you launch, which already loads the newest version.</li>
</ul>
<div class="un-version-label">v3.0.461 &mdash; No more blurry strip at the top</div>
<ul>
  <li><strong>The hazy blur across the top of the screen is gone</strong> &mdash; In the installed app, the Bible reader's top bar and bottom verse bar were quietly making iOS paint a blurred ghost strip across the very top of the screen, which smeared the title and study name. Both bars are now solid, so the top of every reader screen stays crisp. (This only ever showed in the installed app, never in Safari.)</li>
</ul>
<div class="un-version-label">v3.0.439 &mdash; Matched tool icon sizing</div>
<ul>
  <li><strong>Home tool icons now share one footprint</strong> &mdash; The quick-action artwork has been rebuilt onto the same 512px canvas and Sermon Notes-sized art bounds, so the icons no longer look randomly scaled.</li>
</ul>
<div class="un-version-label">v3.0.438 &mdash; Tool icon polish</div>
<ul>
  <li><strong>Home tool buttons look sleeker</strong> &mdash; The quick-action icons now use the same clean transparent image treatment and sizing as Sermon Notes while keeping each tool's own icon and color.</li>
  <li><strong>Bible Quiz results are centered</strong> &mdash; The percentage score now sits directly in the middle of the circular result meter.</li>
</ul>
<div class="un-version-label">v3.0.434 &mdash; Bible Quiz polish</div>
<ul>
  <li><strong>Bible Quiz gets its own silver look</strong> &mdash; The home tile now uses the new white 3D quiz icon and a clean silver card style that matches the rest of the home tools.</li>
  <li><strong>Theme colors pop harder</strong> &mdash; Theme-matched home tools, Bible Quiz screens, and selected theme controls now use stronger accents, clearer borders, and more readable text.</li>
</ul>
<div class="un-version-label">v3.0.432 &mdash; Desktop Rhema surfaces</div>
<ul>
  <li><strong>Desktop Rhema sheets feel native</strong> &mdash; Verse actions, notes, definitions, compare, saved marks, and version pickers now open as roomy desktop panels with hover states and cleaner motion.</li>
  <li><strong>The tools menu is desktop-friendly</strong> &mdash; The mobile wheel becomes a compact command palette on wide screens, while the phone wheel is unchanged.</li>
  <li><strong>Cross references and parsing got wider</strong> &mdash; Desktop cross-reference pages, book pickers, grammar popups, and Greek parsing sheets now avoid the sidebar and use desktop spacing.</li>
</ul>
<div class="un-version-label">v3.0.431 &mdash; Desktop study workspace</div>
<ul>
  <li><strong>Desktop Rhema has room to breathe</strong> &mdash; Greek word details now open as a right-side study inspector so the sidebar never covers the sheet.</li>
  <li><strong>Study-first desktop shell</strong> &mdash; Desktop hides Praises, Community, Friends, and friend-invite surfaces so the wide layout stays focused on Rhema, studies, sermons, and progress.</li>
  <li><strong>Desktop polish pass</strong> &mdash; Rhema overlays, selection tools, note/compare panels, and hover states now use desktop-only spacing and motion.</li>
</ul>
<div class="un-version-label">v3.0.430 &mdash; Pink Sermon Notes tile</div>
<ul>
  <li><strong>Sermon Notes goes pink</strong> &mdash; The Sermon Notes tile on the home screen now reads pink throughout, artwork included.</li>
</ul>
<div class="un-version-label">v3.0.429 &mdash; Cleaner reading &amp; polish</div>
<ul>
  <li><strong>Omitted verses just disappear</strong> &mdash; When a translation doesn&rsquo;t include a verse (like Matthew 17:21 in the NIV), the reader now skips it entirely &mdash; the way the YouVersion app does &mdash; instead of leaving a numbered gap that says &ldquo;not included in this translation.&rdquo;</li>
  <li><strong>Copyright at the foot of every chapter</strong> &mdash; Each chapter now closes with the version&rsquo;s copyright / attribution notice, just like a standard Bible app.</li>
  <li><strong>Home screen &amp; version picker polish</strong> &mdash; The Sermon Notes tile now matches the other Tools tiles in deep purple, and the download icon in the version picker sits perfectly centerd whether or not the version is selected.</li>
</ul>
<div class="un-version-label">v3.0.428 &mdash; Smooth Rhema scrolling</div>
<ul>
  <li><strong>No more scroll jumps</strong> &mdash; The reader's top picker and bottom verse bar now float over the page and slide away without resizing it, so scrolling stays perfectly smooth as the bars hide and return &mdash; especially on long book intro pages.</li>
</ul>
<div class="un-version-label">v3.0.427 &mdash; ESV loads in big blocks</div>
<ul>
  <li><strong>Maximum text per query</strong> &mdash; The ESV now fetches whole blocks of chapters at once, sized to the biggest passage Crossway allows per query (500 verses or half a book, whichever is less), instead of one chapter at a time. Reading forward or backward through a book uses a fraction of the daily quota, and simultaneous requests for nearby chapters share a single query instead of firing their own.</li>
</ul>
<div class="un-version-label">v3.0.426 &mdash; ESV support</div>
<ul>
  <li><strong>English Standard Version</strong> &mdash; The ESV joins the version list, the Verse Structure tool, Compare, memorization, and community posts, streamed straight from Crossway&rsquo;s own ESV API.</li>
  <li><strong>Online only, by license</strong> &mdash; Crossway&rsquo;s terms don&rsquo;t allow the ESV to be saved on your device, so it carries an <em>Online</em> tag, has no download button, and needs a connection each session &mdash; every other version still saves for offline reading as usual.</li>
</ul>
<div class="un-version-label">v3.0.425 &mdash; Silky close animation</div>
<ul>
  <li><strong>No more stall on close</strong> &mdash; Closing a book&rsquo;s chapter grid could hitch partway and then snap shut. Three causes fixed: a leftover timer from the opening animation could freeze the close midway, the grid&rsquo;s padding couldn&rsquo;t shrink with it (causing an end snap), and closing mid-open jumped to full height first. The fold now runs in one clean motion every time.</li>
</ul>
<div class="un-version-label">v3.0.424 &mdash; Books never move when tapped</div>
<ul>
  <li><strong>The jump-to-top is gone</strong> &mdash; Tapping a book low on the screen was auto-scrolling it to the very top of the list, cutting off part of the view. That auto-scroll is removed entirely: the book you tap stays exactly where it is &mdash; always &mdash; and its chapters slide open cleanly beneath it.</li>
</ul>
<div class="un-version-label">v3.0.423 &mdash; Buttery book picker</div>
<ul>
  <li><strong>Chapters now slide open</strong> &mdash; Tapping a book no longer redraws and jolts the list: the chapter grid physically slides open right under the book (and slides shut), the books below glide with it, and the book you tapped never moves &mdash; opening, closing, or jumping between books. Measured pixel-perfect in all three cases.</li>
</ul>
<div class="un-version-label">v3.0.422 &mdash; Rock-steady book picker</div>
<ul>
  <li><strong>Nothing jumps anymore</strong> &mdash; Opening a book&rsquo;s chapters, closing them, or moving to a different book now keeps the book you tapped pinned exactly where it was on screen &mdash; the grid simply unfolds or folds beneath it. Verified pixel-perfect in all three cases.</li>
</ul>
<div class="un-version-label">v3.0.421 &mdash; Picker and scroll polish</div>
<ul>
  <li><strong>Chapters drop down cleanly</strong> &mdash; Tapping a book in the Select Book sheet no longer scrolls the list away; the chapter grid unfolds in place, with a gentle nudge only when the book sits too low to show its chapters.</li>
  <li><strong>Steadier reading bars</strong> &mdash; The top reference bar and bottom navigation now hide and show only on deliberate scrolling &mdash; a good flick down tucks them away, a flick up brings them back &mdash; and they can&rsquo;t flutter from tiny scroll wiggles anymore.</li>
</ul>
<div class="un-version-label">v3.0.420 &mdash; Intros read like a chapter; sleeker book picker</div>
<ul>
  <li><strong>The intro is a real page now</strong> &mdash; Book introductions open inside the reader itself instead of a pop-up, so they read like chapter zero: swipe forward to turn the page into chapter 1 (or tap Start Reading), swipe back to cross into the previous book. The reference pill shows &ldquo;Genesis &middot; Intro&rdquo; while you&rsquo;re on it.</li>
  <li><strong>Sleeker book picker</strong> &mdash; Tapping a book now expands its chapter grid right underneath the book name &mdash; no separate chapter sheet &mdash; with the info tile sitting ahead of chapter 1. The picker opens with your current book already expanded.</li>
</ul>
<div class="un-version-label">v3.0.419 &mdash; Book intros work like an extra chapter</div>
<ul>
  <li><strong>The intro is now &ldquo;chapter zero&rdquo;</strong> &mdash; Just like the big Bible apps: in any chapter grid, the first cell (the info tile before chapter 1) opens the book&rsquo;s introduction. Swiping forward past the end of a book opens the next book with its intro on top, and swiping back at chapter 1 shows the intro first &mdash; one more swipe crosses into the previous book.</li>
  <li><strong>Fixed</strong> &mdash; The intro sheet could open invisibly underneath the book picker; it now always appears on top.</li>
</ul>
<div class="un-version-label">v3.0.418 &mdash; Introductions for all 66 books</div>
<ul>
  <li><strong>Know the book before you read it</strong> &mdash; Every book of the Bible now has an introduction card: author, when it was written, setting, purpose, and a theme drawn from the book&rsquo;s own words &mdash; plus reading time (measured from the actual text), chapter count, a tappable key verse, and an outline that jumps you straight into any section.</li>
  <li><strong>Both sides, fairly</strong> &mdash; Where authorship, dating, or interpretation is genuinely debated (who wrote Hebrews, one Isaiah or two, James on faith and works, 1 John&rsquo;s purpose, Revelation&rsquo;s date&hellip;), the card presents both positions with a clean Read More explaining each case and where Free Grace interpreters land.</li>
  <li><strong>Easy to find</strong> &mdash; Tap the info icon beside any book in the Select Book sheet, or the About button at the top of any book&rsquo;s chapter grid.</li>
</ul>
<div class="un-version-label">v3.0.417 &mdash; Verse numbers in Compare &amp; biblical faith defined rightly</div>
<ul>
  <li><strong>Numbered comparisons</strong> &mdash; When Compare shows several verses (a range or a broken-up selection), each verse now carries its verse number in every version&rsquo;s row.</li>
  <li><strong>Faith means full persuasion</strong> &mdash; The definitions for faith, believe, belief, believer, unbelief, trust and all their forms have been rewritten. Biblical faith is not a blind leap or a vague hope &mdash; it is being fully persuaded that something is true (Rom 4:21; Heb 11:1; John 20:31). These entries are now authoritative: the online dictionary can never overwrite them.</li>
</ul>
<div class="un-version-label">v3.0.416 &mdash; Define works in every version</div>
<ul>
  <li><strong>Right words, right version</strong> &mdash; &ldquo;Define an English word&rdquo; now lists the words from the translation you&rsquo;re actually reading (and &ldquo;In This Verse&rdquo; shows that version&rsquo;s text) instead of always using MSB/BSB.</li>
  <li><strong>A dictionary for all 27 versions</strong> &mdash; The offline dictionary grew from 14,500 to 54,000 entries, built from the complete vocabulary of every version in the app. That includes KJV-era English (&ldquo;spake,&rdquo; &ldquo;loveth,&rdquo; &ldquo;thee&rdquo;), 1599 Geneva spellings (&ldquo;euery&rdquo; &rarr; every), The Message&rsquo;s compounds, the Orthodox Jewish Bible&rsquo;s Hebrew terms, and Psalm 119&rsquo;s Hebrew letter headings. Verified coverage: 99.9&ndash;100% of the words in every single version, fully offline.</li>
</ul>
<div class="un-version-label">v3.0.415 &mdash; Icons &amp; fonts now work fully offline</div>
<ul>
  <li><strong>No more missing icons offline</strong> &mdash; Every icon in the app (and the special fonts used by the Notebook and Scroll styles) now ships with the app itself instead of loading from the web, so an offline session looks exactly like an online one. An automated check confirms all 228 icons used across the app are covered.</li>
</ul>
<div class="un-version-label">v3.0.414 &mdash; Compare matches your exact selection</div>
<ul>
  <li><strong>Gaps respected</strong> &mdash; Selecting non-adjacent verses (say 16 and 18 without 17) and choosing Compare now reads across exactly those verses, labeled &ldquo;3:16, 18&rdquo; &mdash; the skipped verse stays out. Tap order never mattered and still doesn&rsquo;t.</li>
</ul>
<div class="un-version-label">v3.0.413 &mdash; Download a whole version in one tap</div>
<ul>
  <li><strong>One-tap full download</strong> &mdash; Every downloadable version in the picker now has a download button. Tap it and the entire version (a full Bible is around 170 requests) saves to your device with live progress &mdash; then it's yours offline, forever. Interrupted? Tapping again resumes where it left off, never re-downloading a thing.</li>
  <li><strong>Compare a passage, not just a verse</strong> &mdash; Select several verses and choose Compare: the whole span now reads across every version, not just the first verse.</li>
  <li><strong>Every panel is solid now</strong> &mdash; Notes, Define, the word picker, saved highlights and the word study sheet got the same opaque treatment as Compare, with the reader softly blurred behind them.</li>
  <li><strong>Smarter when reading backwards</strong> &mdash; Paging back into earlier chapters (say, from John 1 back into Luke) now grabs a full-size block of the previous chapters in one request instead of a couple at a time.</li>
</ul>
<div class="un-version-label">v3.0.412 &mdash; Smarter Compare &amp; a smoother reader</div>
<ul>
  <li><strong>Compare, focused</strong> &mdash; Compare now opens with the four most-read versions (NIV, NKJV, NASB and KJV &mdash; NLT steps in when you're already reading one of them). An <em>Add versions</em> button lets you pin any of the other versions to the read-across, and your picks are remembered.</li>
  <li><strong>Solid, readable sheets</strong> &mdash; The Compare panel and version pickers are now fully opaque with a softly blurred backdrop, so the reader text behind them never bleeds through. They also glide in with a subtle new animation.</li>
  <li><strong>Smoother scrolling</strong> &mdash; Fixed the jitter when bouncing at the top or bottom of a chapter: the toolbar no longer flickers in and out mid-bounce, and sheet scrolling stays inside the sheet instead of dragging the page behind it.</li>
</ul>
<div class="un-version-label">v3.0.411 &mdash; 27 Bible versions</div>
<ul>
  <li><strong>Eight new headline versions</strong> &mdash; KJV, NLT, CSB, Amplified, The Message, NASB 1995, plus two study translations: the Brenton Septuagint (the LXX in English) and the Family 35 New Testament (a majority-text translation). All available in the reader, Memorize, Verse Structure and community posts.</li>
  <li><strong>Additional versions tab</strong> &mdash; The version picker now has a second tab with 14 more translations &mdash; Good News, CEV, NIrV, ASV, Geneva 1599, Douay-Rheims, JPS TaNaKH, the Orthodox Jewish Bible and more. Study translations are tagged, and versions that cover only one testament say so.</li>
  <li><strong>Missing first verses fixed</strong> &mdash; Verses at the start of some chapters (like 2 Corinthians 1:1 in NIV) could show as &ldquo;not included in this translation.&rdquo; The way chapter text is read has been corrected and verified against every one of the 25 downloadable versions &mdash; previously downloaded chapters refresh automatically.</li>
  <li><strong>Grouped verses handled</strong> &mdash; The Message combines some verses (like John 3:1-2); those now point you to the combined verse instead of appearing missing.</li>
</ul>
<div class="un-version-label">v3.0.410 &mdash; All five versions, everywhere</div>
<ul>
  <li><strong>Memorization in any version</strong> &mdash; The Memorize tool&rsquo;s version picker now offers NIV, NKJV and NASB alongside MSB and BSB. Picking a passage downloads its whole ~250-verse chapter block once, saves it to your device forever, and previews instantly from then on.</li>
  <li><strong>Verse Structure gets them back</strong> &mdash; The NIV, NKJV and NASB chips return to the Verse Structure tool, now powered by the same shared chapter blocks &mdash; a full chapter view costs one request instead of one per verse.</li>
  <li><strong>Community posts too</strong> &mdash; Attach a verse to a post in any of the five versions; it defaults to whichever version you read in Rhema.</li>
  <li><strong>One shared offline Bible</strong> &mdash; Every feature reads and fills the same saved chapter blocks, so reading, comparing, memorizing or posting all help complete your on-device copy of each version &mdash; with as few downloads as possible.</li>
</ul>
<div class="un-version-label">v3.0.409 &mdash; Read the whole Bible in NIV, NKJV or NASB</div>
<ul>
  <li><strong>Pick your reading version</strong> &mdash; The version pill in the Rhema reader now opens a picker with five versions: MSB and BSB (built in) plus NIV, NKJV and NASB. Choose one and the whole reader &mdash; full chapters, single verses, even syntax view &mdash; displays that translation.</li>
  <li><strong>Downloads once, saved forever</strong> &mdash; NIV, NKJV and NASB download as you read: opening a chapter grabs a big ~250-verse block around it in a single request and stores it permanently on your device (in the browser&rsquo;s IndexedDB storage, which is built for holding whole books offline). Anything downloaded is never fetched again &mdash; keep reading and your device steadily builds up the complete Bible in your version.</li>
  <li><strong>Smarter Compare</strong> &mdash; Compare now shows the tapped verse in every version <em>other</em> than the one you&rsquo;re reading &mdash; MSB and BSB included &mdash; and it shares the same downloaded chapter blocks, so comparing verses near each other costs nothing extra.</li>
  <li><strong>Cross-references too</strong> &mdash; Verse lookups across the app now pull whole chapter blocks instead of one verse at a time, so every feature helps fill in your offline Bible faster.</li>
</ul>
<div class="un-version-label">v3.0.408 &mdash; Deleted accounts clean themselves up</div>
<ul>
  <li><strong>No more ghosts</strong> &mdash; When a friend&rsquo;s account is deleted, it now disappears everywhere: the app confirms the account is truly gone (never just offline), then quietly removes it from your friends list and from any habit&rsquo;s accountability partners &mdash; on your device and in your saved data.</li>
  <li><strong>Safe by design</strong> &mdash; A flaky connection can&rsquo;t trigger the cleanup: references are only removed once the server confirms the account no longer exists.</li>
</ul>
<div class="un-version-label">v3.0.407 &mdash; Habit Builder freeze fixed</div>
<ul>
  <li><strong>Frozen Habits screen fixed</strong> &mdash; If a habit was shared with a friend whose account could no longer be looked up (deleted or unavailable), the Habits page silently re-rendered itself in a loop, so it looked normal but nothing responded to taps &mdash; no matter how many times the app was reopened. That loop is fixed; the page settles immediately and every button works again.</li>
</ul>
<div class="un-version-label">v3.0.406 &mdash; Reading history, smoother map trips &amp; a cleaner map</div>
<ul>
  <li><strong>History in the book picker</strong> &mdash; The Select Book sheet swaps the search bar for a History button: every reference you open is remembered, and one tap jumps you back. The main Rhema keeps its own history, and each study&rsquo;s Rhema keeps its own too.</li>
  <li><strong>Maps give you back</strong> &mdash; Opening a full journey or Atlas place from inside Rhema no longer loses your spot: the Back button returns you straight to the reader, exactly where you were &mdash; in the main reader or a study sandbox. Want to stay in maps instead? A &ldquo;Continue to Bible Atlas&rdquo; button now sits at the bottom of the opened map.</li>
  <li><strong>Cleaner map view</strong> &mdash; The floating &ldquo;faint borders are modern countries&hellip;&rdquo; pill no longer covers the top of the map. That explanation now lives inside the info button at the top right, for both journeys and places.</li>
</ul>
<div class="un-version-label">v3.0.405 &mdash; Every English word now has a definition</div>
<ul>
  <li><strong>A complete offline dictionary</strong> &mdash; Rhema&rsquo;s &ldquo;Define an English word&rdquo; now ships with a definition for every single word used in the MSB and BSB texts &mdash; 14,000+ entries covering ordinary English, biblical measures and coins (omer, beka, denarius, pim), priestly objects (ephod, breastpiece, showbread), Aramaic sayings (talitha koum, lema sabachthani), names, and people groups.</li>
  <li><strong>Works offline, never empty</strong> &mdash; Definitions appear instantly from the built-in dictionary; when online, the richer web lookup still layers on top. The &ldquo;no definition available&rdquo; dead end is gone.</li>
  <li><strong>Audited</strong> &mdash; An automated check verifies all 14,570 word forms in both translations resolve to a definition, so future text updates can&rsquo;t quietly reopen gaps.</li>
</ul>
<div class="un-version-label">v3.0.404 &mdash; Theological Threads joins the tool carousel properly</div>
<ul>
  <li><strong>A full gold card</strong> &mdash; The Theological Threads tile now gets the same card design as the other Home tools: warm gold card, frosted icon plate behind the artwork, matching title and subtitle styling, and the arrow chip.</li>
</ul>
<div class="un-version-label">v3.0.403 &mdash; Theological Threads</div>
<ul>
  <li><strong>A truer name</strong> &mdash; Golden Threads is now <em>Theological Threads</em>: each thread traces one truth about God through the whole of Scripture. The info button explains what theology means and why doctrine is best learned verse-by-verse in context.</li>
  <li><strong>A proper icon</strong> &mdash; The Home tile now carries its own golden artwork &mdash; an open Bible with threads running to the cross, the crown, the cup, the scroll, and the heart &mdash; matching the look of the other tools.</li>
</ul>
<div class="un-version-label">v3.0.402 &mdash; Golden Threads, properly inked</div>
<ul>
  <li><strong>Icons, not emojis</strong> &mdash; Every thread and category now uses the app&rsquo;s own icon set, inked in your theme color (and gold once woven), so Golden Threads matches the rest of the app in every App Style.</li>
</ul>
<div class="un-version-label">v3.0.401 &mdash; Golden Threads: follow a theme through the whole Bible</div>
<ul>
  <li><strong>A new Home tool: Golden Threads</strong> &mdash; 52 hand-curated verse chains that trace one theme &mdash; the love of God, eternal security, the fear of the LORD, the covenants &mdash; from Genesis to Revelation. Every stop carries a one-line note explaining how it links to the next.</li>
  <li><strong>Stitch as you read</strong> &mdash; Tap any stop to read it in Rhema and it stitches itself into your thread. Finish every stop and the thread turns <em>gold</em> &mdash; woven &mdash; with XP to match. Progress syncs to your account.</li>
  <li><strong>Grace-first curation</strong> &mdash; The salvation threads keep the gift free and the verbs present-tense: believe and live, kept forever, assurance you can rest on. Discipleship and rewards get their own threads &mdash; costly, crowned, and clearly distinct from the free gift.</li>
  <li><strong>Read plainly</strong> &mdash; Promise threads honor context (yes, Jeremiah 29:11 gets its real setting), and the Big Story threads read the covenants, Israel, and the coming kingdom the way they were written &mdash; literally.</li>
</ul>
<div class="un-version-label">v3.0.400 &mdash; Clause Compass reads real English grammar</div>
<ul>
  <li><strong>Grammar engine in charge</strong> &mdash; The Compass now uses its built-in English language model as the authority: every verb&rsquo;s dictionary form is compared against how it appears in the verse, so past tense (came&rarr;come, heard&rarr;hear, was&rarr;be) is decided by English morphology rules instead of guesswork.</li>
  <li><strong>Commands found by grammar, not just a word list</strong> &mdash; A clause that opens with a base-form verb and no subject is an imperative in English. The Compass now applies that rule, catching commands like <em>Pursue peace&hellip;</em>, <em>Greet one another&hellip;</em>, and <em>Devote yourselves&hellip;</em> that the old curated verb list missed.</li>
  <li><strong>Sharper narrative detection</strong> &mdash; Temporal clauses judge tense on the true finite verb, so &ldquo;When those tending the pigs saw&hellip;&rdquo; reads as story, not condition &mdash; and &ldquo;Therefore, go&hellip;&rdquo; with a comma no longer hides the command.</li>
  <li><strong>Tested both ways</strong> &mdash; A 28-case accuracy suite now runs every check through the full grammar engine and the lightweight fallback used before it loads.</li>
</ul>
<div class="un-version-label">v3.0.399 &mdash; A more accurate Clause Compass</div>
<ul>
  <li><strong>Story-time &ldquo;when&rdquo; is no longer a condition</strong> &mdash; Narrative lines like &ldquo;When Jesus heard this&hellip;&rdquo; or &ldquo;When evening came&hellip;&rdquo; are no longer marked as Conditions. Real conditions like &ldquo;when you pray&rdquo; and &ldquo;when you fast&rdquo; still are.</li>
  <li><strong>Nouns stop posing as commands</strong> &mdash; &ldquo;Fear came upon them&rdquo; no longer flags <em>Fear</em> as a command, while &ldquo;Fear God and keep His commandments&rdquo; still does.</li>
  <li><strong>Temporal &ldquo;since&rdquo; isn&rsquo;t a reason</strong> &mdash; &ldquo;Since the beginning of creation&rdquo; no longer shows as a Reason marker.</li>
  <li><strong>Missed conditions found</strong> &mdash; Lines like &ldquo;If anyone comes to Me&rdquo; are now caught before the language model finishes loading (the quick first-pass detector recognizes many more verb forms).</li>
  <li><strong>New markers</strong> &mdash; &ldquo;Truly, truly&rdquo; and &ldquo;Amen, amen&rdquo; now read as one strong signal, and <em>even though</em>, <em>on the contrary</em>, <em>on the other hand</em>, <em>as a result</em>, <em>to this end</em>, and <em>above all</em> are recognized.</li>
</ul>
<div class="un-version-label">v3.0.398 &mdash; Candy, Fire &amp; Nature styles</div>
<ul>
  <li><strong>Candy</strong> &mdash; Bubblegum pinks and sky blues with soft polka dots, rounded type, and rounded icons. Dark mode turns it into a berry-plum candy shop at night.</li>
  <li><strong>Fire</strong> &mdash; Reds, oranges, and golds with warm ember glows rising from the bottom of every page. Dark mode is glowing coals on charcoal.</li>
  <li><strong>Nature</strong> &mdash; Sage greens and earthy browns with a subtle organic grain, like pressed leaves and kraft paper. Dark mode is a forest at dusk.</li>
  <li>That brings App Styles to nine: Classic, Notebook, Blueprint, Scroll, Chalkboard, Terminal, Candy, Fire, and Nature &mdash; all in Settings &rarr; App Style.</li>
</ul>
<div class="un-version-label">v3.0.397 &mdash; Three new App Styles + textures in every tool</div>
<ul>
  <li><strong>Scroll</strong> &mdash; Aged parchment with sepia ink, mottled shading, and classic serif type. Dark mode reads like a lamplit manuscript at night.</li>
  <li><strong>Chalkboard</strong> &mdash; A classroom slate with chalk handwriting, dusty smudges, chalk-yellow buttons, and dashed chalk borders. Dark mode dims the lights.</li>
  <li><strong>Terminal</strong> &mdash; A phosphor-green console: scanlines, monospace type, and glowing accents. Dark by nature; dark mode goes deeper.</li>
  <li><strong>Vocab, Translate, Test &amp; friends get the texture</strong> &mdash; The Learn, Translate, and Test menus and screens painted their own flat backgrounds over the style; every skin&rsquo;s paper, grid, parchment, slate, or scanlines now shows there too.</li>
</ul>
<div class="un-version-label">v3.0.396 &mdash; App Styles reach the tools</div>
<ul>
  <li><strong>Paper in every tool</strong> &mdash; Memorization, Reading Plan, and the Study Library now show the Notebook&rsquo;s ruled paper (or Blueprint&rsquo;s grid) as their page background, matching the rest of the app. Vocab, Translate, and Test picked it up automatically.</li>
</ul>
<div class="un-version-label">v3.0.395 &mdash; New Blueprint style + Notebook polish</div>
<ul>
  <li><strong>New style: Blueprint</strong> &mdash; Engineer&rsquo;s graph paper with a fine blue grid, drafting-pen inks, monospace type, and sharp technical icons. Dark mode turns it into a classic cyanotype: deep blueprint blue with pale grid lines and chalk text.</li>
  <li><strong>Notebook: no more stray tan bar</strong> &mdash; The Profile top bar (and other page-colored strips like the status-bar backer) now blend into the paper instead of standing out.</li>
  <li><strong>Lines everywhere they belong</strong> &mdash; Lesson menus and other pages that showed a flat color behind their content now show the ruled paper, and the Home tool tiles and lesson cards carry feint rules themselves, so whole regions no longer swallow the notebook texture.</li>
</ul>
<div class="un-version-label">v3.0.394 &mdash; Notebook skin: the ruled paper shows through</div>
<ul>
  <li><strong>Every page is now a lined sheet</strong> &mdash; Screens were painting their own solid backgrounds over the notebook paper, so the ruled lines and red margin never showed. Settings, Profile, Habits, Community, Mercies, and every other page now render as true ruled paper &mdash; in light and night notebook alike.</li>
</ul>
<div class="un-version-label">v3.0.393 &mdash; App Styles: the Notebook skin</div>
<ul>
  <li><strong>A whole new look, one tap</strong> &mdash; Settings now has an <em>App Style</em> picker. Choose <strong>Notebook</strong> and the entire app becomes a ruled-paper notebook: cream pages with feint lines and a red margin, ballpoint-ink blues, handwritten lettering, and softer, rounded icons.</li>
  <li><strong>Everything still works the same</strong> &mdash; It&rsquo;s purely a restyle. Dark mode becomes a &ldquo;night notebook,&rdquo; and switching back to <strong>Classic</strong> restores your color themes exactly as they were.</li>
  <li><strong>Follows you across devices</strong> &mdash; Your chosen style syncs with your account like your theme does.</li>
</ul>
<div class="un-version-label">v3.0.392 &mdash; Simpler verse comparison</div>
<ul>
  <li><strong>Compare, at a glance</strong> &mdash; Tapping <em>Compare</em> on a verse now pulls up NIV, NKJV and NASB in one clean read-across of that single verse &mdash; no setup, no juggling.</li>
  <li><strong>Trimmed to the essentials</strong> &mdash; Building multi-verse comparison lists, reordering, saving comparisons, and &ldquo;add another verse&rdquo; have been removed so the tool does one thing well: show you the three translations side by side.</li>
</ul>
<div class="un-version-label">v3.0.391 &mdash; Rhema selection cleanup</div>
<ul>
  <li><strong>Verse underlines clear cleanly</strong> &mdash; Canceling notes, closing word meanings, copying, saving, or leaving verse tools now deselects the verse so the reader never gets stuck with a stale selected underline.</li>
</ul>
<div class="un-version-label">v3.0.390 &mdash; Rhema selection sheet</div>
<ul>
  <li><strong>Verse taps open the sheet</strong> &mdash; Selecting a verse now brings up the bottom action sheet immediately, with the highlight colors and verse tools laid out in the new reference-style grid.</li>
  <li><strong>Skipped verses stay honest</strong> &mdash; Multi-verse selections now label split ranges correctly, like <code>1 Timothy 1:1, 3-4, 7</code>, instead of pretending everything is one continuous range.</li>
  <li><strong>More reading space while scrolling</strong> &mdash; Rhema and Study Rhema now animate the top reference bar, bottom reader controls, sandbox tab bar, and sandbox arrows out while scrolling down, then bring them back as you scroll upward.</li>
</ul>
<div class="un-version-label">v3.0.389 &mdash; A living Bible-lands map: seas, rivers, mountains &amp; terrain</div>
<ul>
  <li><strong>The land itself, named</strong> &mdash; The Journeys map now labels the great geography of Scripture &mdash; the Jordan, the Great Sea (Mediterranean), the Salt Sea (Dead Sea), the Sea of Galilee, the Nile, Euphrates &amp; Tigris, Mounts Sinai, Hermon, Carmel, Tabor &amp; Nebo, and the wildernesses of Sinai, Judea, Paran &amp; the Negev.</li>
  <li><strong>Then &amp; now</strong> &mdash; Each label shows its biblical name and its modern name, so you learn where a place is <em>and</em> what it&rsquo;s called today. The Bible map leads with the biblical name; the Modern map leads with today&rsquo;s.</li>
  <li><strong>You can feel the terrain</strong> &mdash; Deserts now read as warm sand, farmland and forest as green, so the wilderness looks like wilderness &mdash; without cluttering the view (labels fade in and out with zoom, so only a handful ever share the screen).</li>
</ul>
<div class="un-version-label">v3.0.388 &mdash; Country, province &amp; county outlines on the maps</div>
<ul>
  <li><strong>See location and size at a glance</strong> &mdash; The Bible Journeys map now draws administrative borders in three clear tiers: <strong>countries</strong>, <strong>provinces/regions</strong> (terracotta), and <strong>counties</strong> (teal), each with its own color and weight so you can gauge how far apart places are and how big a region is.</li>
  <li><strong>On both map views</strong> &mdash; The Modern map shows them in full; the Bible (ancient) map shows the same borders faintly, as a scale reference, with a small note that they&rsquo;re modern lines &mdash; not biblical-era boundaries.</li>
</ul>
<div class="un-version-label">v3.0.387 &mdash; The interlinear gloss leads with the measured sense</div>
<ul>
  <li><strong>See the real meaning at a glance</strong> &mdash; The small English gloss under each Greek word now leads with the word&rsquo;s dominant measured sense straight away, without tapping. <em>&#7936;&#961;&#967;&#942;</em> (archḗ) reads <strong>&ldquo;beginning&rdquo;</strong> in the grid instead of the lexicon&rsquo;s first-listed &ldquo;ruler,&rdquo; so you catch the sense while reading and only tap when you want the deeper, verse-specific breakdown.</li>
  <li><strong>Refines when you tap</strong> &mdash; Opening a word still loads its full range of meaning and the sense measured for that exact verse, so the quick grid gloss and the deeper study stay in step.</li>
</ul>
<div class="un-version-label">v3.0.386 &mdash; Quick definition matches the meaning in your verse</div>
<ul>
  <li><strong>The quick gloss now leads with the sense you&rsquo;re reading</strong> &mdash; Some lexicon entries list a rare sense first: <em>&#7936;&#961;&#967;&#942;</em> (archḗ) reads &ldquo;ruler, beginning,&rdquo; even though &ldquo;beginning&rdquo; is ~70% of its New Testament uses. Rhema now measures the sense for the actual verse and promotes it, so in <em>1 John 1:1</em> the Quick Definition and the &ldquo;Here:&rdquo; line both say <strong>&ldquo;beginning&rdquo;</strong> &mdash; matching the prose instead of contradicting it.</li>
  <li><strong>Still verse-aware</strong> &mdash; Where the same word genuinely means &ldquo;ruler&rdquo; in context, that sense still leads. The gloss follows the measured meaning of each occurrence, never a fixed override.</li>
</ul>
<div class="un-version-label">v3.0.385 &mdash; Bible Dictionary: names, places &amp; customs</div>
<ul>
  <li><strong>New Bible Dictionary in the reader</strong> &mdash; Tap a verse, choose &ldquo;word meanings,&rdquo; and names like <em>Pharisee</em>, <em>Herod</em>, <em>Passover</em>, or <em>denarius</em> now open a who/what/when card: what kind of thing it is, when it lived or happened, a plain-English explanation, and key passages you can tap to jump straight to.</li>
  <li><strong>250 curated entries</strong> &mdash; People, places, groups, festivals, money &amp; measures, objects, and customs across both Testaments, with plurals and phrases (&ldquo;Son of Man,&rdquo; &ldquo;Mount of Olives,&rdquo; &ldquo;Feast of Tabernacles&rdquo;) recognized as single terms.</li>
  <li><strong>Marked word chips</strong> &mdash; In the word picker, words with a dictionary entry are highlighted so you can spot the people and places worth tapping.</li>
</ul>
<div class="un-version-label">v3.0.384 &mdash; Clause Compass audit fixes</div>
<ul>
  <li><strong>Boundary bug fixed</strong> &mdash; Clause Compass now correctly catches markers at the very start of a verse or sentence, like Therefore, But, If, Ask, Seek, and Trust.</li>
  <li><strong>Coordinated commands improved</strong> &mdash; Phrases like "Repent and believe," "go and make," and "Have salt and be at peace" now mark the joined command verbs instead of only the first one.</li>
  <li><strong>Condition markers sharpened</strong> &mdash; If, when, and unless now check for a real following clause, including quoted/opening-clause cases such as "Now if..." and "but if...".</li>
</ul>
<div class="un-version-label">v3.0.383 &mdash; Smarter Clause Compass</div>
<ul>
  <li><strong>Clause Compass got sharper</strong> &mdash; English flow markers now check clause position and nearby verb evidence before highlighting context-sensitive words like for, since, when, but, yet, and though.</li>
  <li><strong>Commands read more like grammar</strong> &mdash; Imperative-style English clauses can now mark multiple commands in a verse, while Greek imperative data boosts confidence where the underlying text supports it.</li>
  <li><strong>Cleaner Compass banner</strong> &mdash; The bottom summary line was removed so the tool stays focused on the passage itself.</li>
</ul>
<div class="un-version-label">v3.0.382 &mdash; Clause Compass</div>
<ul>
  <li><strong>Clause Compass added</strong> &mdash; English Rhema now has a distinct flow tool for commands, reasons, conclusions, turns, purpose, conditions, and emphasis.</li>
  <li><strong>Grammar-backed confidence</strong> &mdash; Command markers can be strengthened when the active Greek text shows imperative mood in the underlying verse.</li>
</ul>
<div class="un-version-label">v3.0.381 &mdash; Rhema folds closed + readable dark-mode buttons</div>
<ul>
  <li><strong>Rhema closes like the tools</strong> &mdash; Closing the Rhema reader now folds it back into the Rhema button on the bottom nav, the same satisfying collapse the Reading Plan and other Home tools use, instead of abruptly returning home.</li>
  <li><strong>Dark mode buttons you can actually read</strong> &mdash; Dark mode no longer forces near-white text everywhere. Bright theme colors (Cyan, Sky Pop, Lime, Canary&hellip;) now get dark text on their buttons and chips, so the English/Greek swap, verse arrows, and selection bar stay legible.</li>
  <li><strong>Reader chrome goes properly dark</strong> &mdash; The chapter pill, version pill, swap control, wand tool, and bottom verse bar swap their white glass for dark glass in dark mode &mdash; no more white-on-white &ldquo;John 3&rdquo; in the top bar.</li>
</ul>
<div class="un-version-label">v3.0.380 &mdash; Richer Hebrew word studies: usage stats + LXX evidence</div>
<ul>
  <li><strong>Usage statistics now show for every Hebrew word</strong> &mdash; Tap any OT word and the word study now tells you how many times that word appears in the Hebrew Bible and across how many books &mdash; so you can immediately see whether you&rsquo;re looking at a common, well-attested word or a rare hapax legomenon where confidence is limited.</li>
  <li><strong>Septuagint (LXX) translation evidence</strong> &mdash; The ancient Greek translation of the Old Testament (200&ndash;100 BC) is now shown: e.g. &ldquo;Septuagint translates this as: <em>&pi;&alpha;&tau;&#x3AE;&rho;</em> (1,041&times;)&rdquo;. This is the oldest available evidence for how Jewish scholars understood a Hebrew word &mdash; a powerful check on modern definitions.</li>
  <li><strong>Honest confidence labels</strong> &mdash; Common words now show &ldquo;Common in OT&rdquo; (green); rare words show &ldquo;Rare in OT&rdquo; (gray) instead of showing the same label for every word regardless of attestation.</li>
</ul>
<div class="un-version-label">v3.0.379 &mdash; Brown-Driver-Briggs Hebrew lexicon added</div>
<ul>
  <li><strong>BDB now shows for every Hebrew word</strong> &mdash; The landmark Brown-Driver-Briggs Hebrew lexicon (1906, public domain) is now displayed in the &ldquo;Full Lexicon Entries&rdquo; panel for every Old Testament word. BDB gives part of speech, core definition, and numbered senses &mdash; the standard scholarly reference for classical Hebrew. Words with multiple distinct meanings show each homonym separately (e.g. I. and II.). Data from the Open Scriptures Hebrew Bible Project (CC BY 4.0).</li>
</ul>
<div class="un-version-label">v3.0.378 &mdash; Hebrew word studies now live in Rhema</div>
<ul>
  <li><strong>Hebrew definitions now show when you tap a word</strong> &mdash; Tap any Hebrew word in an Old Testament verse to see its definition, full range of meaning (sense labels), and an &ldquo;About this word&rdquo; article explaining how the word is used across the Old Testament. The interlinear gloss also upgrades to the richer definition once the shard loads.</li>
</ul>
<div class="un-version-label">v3.0.377 &mdash; Hebrew word studies complete</div>
<ul>
  <li><strong>Full Hebrew lexicon now live</strong> &mdash; All 8,500+ Hebrew Strong's entries now have definitions, sense labels, articles, and caution notes — grounded in Old Testament corpus data, LXX translation evidence, verb stem (binyan) significance, and book distribution. Hebrew word studies now match the depth of Greek.</li>
</ul>
<div class="un-version-label">v3.0.376 &mdash; Cleaner Rhema language button</div>
<ul>
  <li><strong>Sparkle removed</strong> &mdash; The ✨ that appeared next to "Greek" and "Hebrew" on the Rhema swap button is gone.</li>
</ul>
<div class="un-version-label">v3.0.375 &mdash; Sharper Greek &amp; Hebrew word studies</div>
<ul>
  <li><strong>Greek definitions audited &amp; corrected</strong> &mdash; All 5,434 Greek word entries were checked against their actual corpus evidence. 4,580 definitions have been rewritten for greater accuracy — clearer sense labels, corrected grammatical framing, and proper coverage of author-specific usage (John's Logos theology, Paul's distinctive terms, and more).</li>
  <li><strong>Hebrew word studies rebuilt from scratch</strong> &mdash; All 8,500+ Hebrew Strong's entries now have full definitions, sense labels, and articles grounded in Old Testament corpus data, LXX translation evidence, verb stem (binyan) significance, and book distribution — bringing Hebrew up to the same depth as Greek.</li>
  <li><strong>Verse receipts on every entry</strong> &mdash; Each audited Greek entry now carries 2–3 specific verse "receipts" that show exactly where and how the word is used in context.</li>
</ul>
<div class="un-version-label">v3.0.374 &mdash; Cleaner launch and Study Rhema selection</div>
<ul>
  <li><strong>No tan launch flash</strong> &mdash; The loading screen now uses your active theme and waits for the themed home/nav UI to paint before fading away.</li>
  <li><strong>Study Rhema selection moved</strong> &mdash; The selected-verse action pill now sits between the sandbox verse arrows without changing the main Rhema reader.</li>
</ul>
<div class="un-version-label">v3.0.373 &mdash; Rhema sandbox polish</div>
<ul>
  <li><strong>Cleaner Rhema tool wheels</strong> &mdash; English and Greek tools now show only the actions that belong there, with the remaining buttons balanced around the center.</li>
  <li><strong>Study Rhema steadied</strong> &mdash; Re-tapping the sandbox Rhema button while Rhema is already open no longer restarts the opening animation or traps the reader.</li>
  <li><strong>Better comparison flow</strong> &mdash; You can add the same verse more than once to compare it across multiple selected Bible versions on one screen.</li>
  <li><strong>Small-screen polish</strong> &mdash; Top bars, picker pills, launch theme loading, and settings sheet animations now line up more cleanly across phone sizes.</li>
</ul>
<div class="un-version-label">v3.0.372 &mdash; Smarter place pins</div>
<ul>
  <li><strong>People-of-a-place now pin too</strong> &mdash; Mentions like "Thessalonians," "Corinthians," or "Galileans" now drop a pin on their city/region, while ordinary names stay pin-free.</li>
</ul>
<div class="un-version-label">v3.0.371 &mdash; Place pins everywhere</div>
<ul>
  <li><strong>Location pins in the reader</strong> &mdash; A map pin now appears on any verse that names a place &mdash; including every greeting in Paul's letters (Ephesus, Corinth, Rome, and many more). Tap it to see the spot on the map.</li>
  <li><strong>Centered cross-reference arrows</strong> &mdash; Tidied the arrow alignment on cross-reference cards.</li>
</ul>
<div class="un-version-label">v3.0.370 &mdash; Multi-verse polish</div>
<ul>
  <li><strong>Cleaner selection</strong> &mdash; Selected verses just underline now, and closing the sheet clears the selection so your highlight shows right away.</li>
  <li><strong>Define words across verses</strong> &mdash; "Define an English word" now works across all selected verses, grouped by reference.</li>
  <li><strong>Tidier Compare</strong> &mdash; The corner Compare shortcut only appears while you're adding another verse.</li>
</ul>
<div class="un-version-label">v3.0.369 &mdash; Select multiple verses</div>
<ul>
  <li><strong>Multi-verse selection</strong> &mdash; In the reader, tap verses to select them (they underline in your theme color). A button appears at the bottom — tap it to act on the whole selection.</li>
  <li><strong>Highlight, compare &amp; note many at once</strong> &mdash; Highlight every selected verse, send them all to Compare, or open one note sheet to note several verses — pick which ones, and give each its own note or one note for all.</li>
</ul>
<div class="un-version-label">v3.0.368 &mdash; Friend encouragement shows who</div>
<ul>
  <li><strong>Weekly friend prompt</strong> &mdash; The weekly encouragement prompt now shows your friend's actual name and profile picture instead of just "a friend."</li>
</ul>
<div class="un-version-label">v3.0.367 &mdash; Edge-to-edge Memorize &amp; Reading Plan</div>
<ul>
  <li><strong>True full-width</strong> &mdash; Memorize and Reading Plan now run edge-to-edge like the Bible Journey maps, instead of sitting inside an inset card.</li>
</ul>
<div class="un-version-label">v3.0.366 &mdash; Livelier tools &amp; known-words fix</div>
<ul>
  <li><strong>Memorize &amp; Reading Plan feel alive</strong> &mdash; Buttons, tabs, and cards now spring on tap and views ease in, matching the premium feel of the Bible Journey maps.</li>
  <li><strong>Known words stay deleted</strong> &mdash; Fixed a bug where words removed from your Known list came back after closing and reopening the app.</li>
</ul>
<div class="un-version-label">v3.0.365 &mdash; Full-screen tools</div>
<ul>
  <li><strong>Premium full-screen tools</strong> &mdash; Memorize, Reading Plan, Vocab, Translate, and Test now open edge-to-edge with the same smooth feel as the Bible Journey maps.</li>
  <li><strong>Cleaner headers</strong> &mdash; Removed the extra app header from Vocab, Translate, and Test so each tool stands on its own.</li>
  <li><strong>Always start at the top</strong> &mdash; These tools now open scrolled to the top instead of wherever you last left off.</li>
</ul>
<div class="un-version-label">v3.0.363 &mdash; Compare across translations</div>
<ul>
  <li><strong>More translations in Compare</strong> &mdash; Each verse in the compare view can now be shown in NIV, NKJV, or NASB alongside MSB &amp; BSB. Tap a verse's translation chip to switch it.</li>
  <li><strong>Faster &amp; lighter</strong> &mdash; Compare loads each translation a verse at a time and remembers it, so it stays quick and works offline once a verse has been seen.</li>
</ul>
<div class="un-version-label">v3.0.362 &mdash; Library fold, Reading Plan edges, Rhema slide</div>
<ul>
  <li><strong>Study Library folds shut</strong> &mdash; Closing the Library now collapses back into its button (the same fold the other tools use) instead of sliding away.</li>
  <li><strong>Reading Plan edges</strong> &mdash; Removed the top and bottom safe-area strips so the plan fills the whole screen.</li>
  <li><strong>Rhema opening</strong> &mdash; A slower, cleaner slide in from the right when you open Rhema from the nav bar.</li>
</ul>
<div class="un-version-label">v3.0.361 &mdash; Cleaner closes &amp; smoother motion</div>
<ul>
  <li><strong>No closing freeze</strong> &mdash; Journey Maps, Habit Builder, and tools now fully fade out as they close (no frozen last frame), and the close animation is lighter so it doesn't lag.</li>
  <li><strong>Lessons slide cleanly</strong> &mdash; The Home screen no longer shows behind a page as it slides in; pages slide over a solid backdrop and slide cleanly back.</li>
  <li><strong>Rhema slides</strong> &mdash; Opening Rhema slides in from the right and going back slides it off to the right.</li>
  <li><strong>Study Library opens cleanly</strong> &mdash; No more flicker where the Home tools showed through during the open.</li>
  <li><strong>Collapsed nav on entry</strong> &mdash; Habit Builder and Praises now open with the bottom nav already tucked away.</li>
  <li><strong>Settings safe bar</strong> &mdash; Removed the Safari safe-area strip at the bottom of Settings (and Memorization).</li>
</ul>
<div class="un-version-label">v3.0.360 &mdash; Tools fold back to their button</div>
<ul>
  <li><strong>Reverse close</strong> &mdash; Tools and the Habit Builder opened from a Home button now fold back into that same button when you head home — the exact opposite of how they opened.</li>
</ul>
<div class="un-version-label">v3.0.359 &mdash; Polished app-wide motion</div>
<ul>
  <li><strong>No more nav-bar lag</strong> &mdash; The bottom nav no longer pops in mid-animation when closing Journey Maps, Habit Builder, or tools — it's revealed cleanly underneath as the page slides away.</li>
  <li><strong>Directional back</strong> &mdash; Pages slide back the way they came (Profile from the left, everything else from the right), with the home screen revealed underneath instead of a blank flash.</li>
  <li><strong>Settings clean-up</strong> &mdash; Removed the odd floating safe-area bar in Settings and the bottom clip when it opened.</li>
  <li><strong>Smoother transitions everywhere</strong> &mdash; Profile, Praises, Community, Memorization, lessons, and tools now share the same premium open/close motion.</li>
</ul>
<div class="un-version-label">v3.0.358 &mdash; Consistent app motion</div>
<ul>
  <li><strong>Premium transitions everywhere</strong> &mdash; Profile, Praises, Community, Memorization, tools, and more now open and close with the same smooth, themed motion as Journey Maps.</li>
  <li><strong>Real back gesture</strong> &mdash; Going home now slides the page off to reveal the home screen underneath, instead of flashing a blank backdrop.</li>
</ul>
<div class="un-version-label">v3.0.357 &mdash; Styles restored</div>
<ul>
  <li><strong>Fixed broken styling</strong> &mdash; A missing bracket in the previous update stopped a large chunk of the app's styles and animations from loading. Everything is back.</li>
</ul>
<div class="un-version-label">v3.0.356 &mdash; Satisfying, themed transitions</div>
<ul>
  <li><strong>Cleaner returns home</strong> &mdash; Closing Journey Maps now folds back into the tile while the home screen shows underneath — no blank backdrop or freeze.</li>
  <li><strong>Consistent everywhere</strong> &mdash; Tools and pages across the app now open and slide with the same smooth motion as Journey Maps, revealing the real screen underneath instead of flashing blank.</li>
  <li><strong>Themed open &amp; close</strong> &mdash; Opening and closing now carry a soft border and glow in your selected theme color for a more satisfying feel.</li>
</ul>
<div class="un-version-label">v3.0.355 &mdash; Smoother journey maps</div>
<ul>
  <li><strong>Cleaner open &amp; close</strong> &mdash; The Journey Maps page expands out of the home tile and folds back into it, with no clipping flicker.</li>
  <li><strong>Polished swipes</strong> &mdash; Opening a journey or place slides in from the right and the back button slides cleanly back, with a quick swap when switching Journeys/Places.</li>
  <li><strong>Reset view button</strong> &mdash; Pan or zoom a map and a Reset button appears top-right to fly the camera back to the opening view.</li>
  <li><strong>Whole journey in frame</strong> &mdash; The opening zoom now settles with the entire route in view instead of the middle.</li>
  <li><strong>Smoother route playback</strong> &mdash; The traveling marker and follow camera move more evenly.</li>
  <li><strong>Tidier home tile</strong> &mdash; Removed the extra arrow on the Journey Maps tile.</li>
</ul>
<div class="un-version-label">v3.0.354 &mdash; Tool launch origin fix</div>
<ul>
  <li><strong>Expands from the button</strong> &mdash; Home tools now capture the pressed button's position before navigation, so the launch no longer starts from the top-left corner.</li>
  <li><strong>Cleaner launch timing</strong> &mdash; Habit Builder uses the same saved launch position so it opens from its card too.</li>
</ul>
<div class="un-version-label">v3.0.353 &mdash; Cleaner swipe openings</div>
<ul>
  <li><strong>Rhema-style swipes</strong> &mdash; App pages now slide over a solid theme stage instead of letting the previous screen peek through.</li>
  <li><strong>Smoother tool launches</strong> &mdash; Home tools expand from the pressed button without briefly revealing the other tool buttons underneath.</li>
</ul>
<div class="un-version-label">v3.0.352 &mdash; Smoother app openings</div>
<ul>
  <li><strong>No more blank flash</strong> &mdash; App pages now keep the previous screen painted underneath while the next screen slides in.</li>
  <li><strong>Cleaner directions</strong> &mdash; Profile enters from the left, Home returns from the right, and Lessons opens from the right.</li>
  <li><strong>Tool launch polish</strong> &mdash; Home tools and Habit Builder use the same press-to-expand feel as Study Library.</li>
</ul>
<div class="un-version-label">v3.0.351 &mdash; Journey-style app openings</div>
<ul>
  <li><strong>Real Journey motion reused</strong> &mdash; Habit Builder and Home tools now expand from the pressed tile using the same animation system as the Journey Maps widget.</li>
  <li><strong>Cleaner screen slides</strong> &mdash; Profile, Settings, Praises, Lessons, Rhema, and returns Home now use the same right-slide timing as opening a Journey map.</li>
  <li><strong>No more clipped handoff</strong> &mdash; Removed the generic transition layer that was fighting the app shell and causing the motion to feel broken.</li>
</ul>
<div class="un-version-label">v3.0.350 &mdash; Smoother app motion</div>
<ul>
  <li><strong>Smoother openings</strong> &mdash; Habit Builder, Home tools, Profile, Settings, Praises, Lessons, and Rhema now use softer app-style entrance motion.</li>
  <li><strong>Habit Builder Home button</strong> &mdash; Habit Builder now uses a single floating Home button like Praises, without the extra profile icon peek.</li>
  <li><strong>Theme-aware taps</strong> &mdash; Button press feedback now follows your selected theme color, and Settings has a new toggle to make Home tool cards match your theme.</li>
  <li><strong>Friends sheet polish</strong> &mdash; The Friends modal opens as a full-width bottom sheet with more breathing room at the bottom.</li>
</ul>
<div class="un-version-label">v3.0.349 &mdash; Sleeker, full-width journey maps</div>
<ul>
  <li><strong>Edge-to-edge layout</strong> &mdash; The journeys and places pages now run full width; the top bar, lists, and map cards no longer sit in an inset box.</li>
  <li><strong>Smooth transitions</strong> &mdash; The Journey Maps home widget now expands open from the tile, and opening a journey or place slides in from the right (back slides it away).</li>
  <li><strong>Always start at the top</strong> &mdash; Opening a journey or place now begins at the top of the page instead of a remembered scroll spot.</li>
  <li><strong>Polished widget art</strong> &mdash; The Journey Maps tile artwork is repositioned so the whole flag shows.</li>
</ul>
<div class="un-version-label">v3.0.348 &mdash; Open on the Bible-times map</div>
<ul>
  <li><strong>Bible-times map by default</strong> &mdash; Journeys and places now all open on the Bible Map view; tap Modern any time to compare with today.</li>
</ul>
<div class="un-version-label">v3.0.347 &mdash; Bigger, clearer journey & place maps</div>
<ul>
  <li><strong>Working compass</strong> &mdash; A live compass now sits on every journey and place map and always points to true north, even when the 3D view is tilted.</li>
  <li><strong>Bigger maps, wider cards</strong> &mdash; Journey and place maps are larger and the whole layout uses more of the screen width.</li>
  <li><strong>Places carry the compass</strong> &mdash; Place maps also carry the new north-pointing compass.</li>
  <li><strong>Cinematic zoom-in</strong> &mdash; Maps now open pulled far back and glide slowly in toward the chosen route or place.</li>
  <li><strong>Cleaner chrome</strong> &mdash; Map credits moved into the info button at the top, the redundant close button is gone from place pages, and journeys use a new travel icon.</li>
</ul>
<div class="un-version-label">v3.0.346 &mdash; Easier to find your place on the map</div>
<ul>
  <li><strong>More orientation markers</strong> &mdash; The Modern map view now labels far more modern cities and landmarks (Haifa, Nazareth, Tyre, Tarsus, Konya, Petra, Babylon, Corinth, and many more) so it is much easier to see where a journey sits today.</li>
  <li><strong>Smarter label spacing</strong> &mdash; Labels are spread out based on how far the map is zoomed, so adding more of them keeps the map readable instead of cluttered.</li>
</ul>
<div class="un-version-label">v3.0.345 &mdash; Redesigned Bible Journey card</div>
<ul>
  <li><strong>One sleek journey card</strong> &mdash; The journey title, the Bible Map / Modern toggle, the map, the Play route button, and the route + geography facts now live together in a single clean card.</li>
  <li><strong>Map compass</strong> &mdash; A small themed compass now sits on the journey map so you always know which way is north.</li>
  <li><strong>Full-width Play route</strong> &mdash; The Play route button now sits right under the map as a clear primary action, with the route and modern-geography notes below it.</li>
</ul>
<div class="un-version-label">v3.0.344 &mdash; Cleaner map attribution</div>
<ul>
  <li><strong>Less map clutter</strong> &mdash; Bible Journeys now uses a tiny app-styled attribution strip instead of the default map info control, with fuller source notes in the Journey info panel.</li>
</ul>
<div class="un-version-label">v3.0.343 &mdash; Bigger Bible Journeys terrain</div>
<ul>
  <li><strong>More immersive maps</strong> &mdash; Journey maps now zoom in with a smoother 3D terrain entrance, stronger elevation, and richer roads/rivers over the atlas.</li>
  <li><strong>Better route playback</strong> &mdash; Route lines are geographically densified for smoother terrain-following, playback is slower, and the camera follows the traveler more gently.</li>
  <li><strong>Cleaner Bible Map default</strong> &mdash; Journey maps open in Bible Map mode with the info panel closed, while labels tuck away briefly as the traveler passes nearby.</li>
</ul>
<div class="un-version-label">v3.0.342 &mdash; 3D Bible Journeys terrain</div>
<ul>
  <li><strong>Terrain atlas maps</strong> &mdash; Bible Journeys now opens with a pitched 3D terrain camera, subtle hillshade, and route styling that stays readable over mountains and valleys.</li>
  <li><strong>Safer fallbacks</strong> &mdash; If elevation tiles fail, the real PMTiles map stays usable; if the real map fails, the schematic fallback still takes over.</li>
  <li><strong>Future-ready terrain config</strong> &mdash; The DEM source is configurable so the current testing source can be swapped for a self-hosted Bible-world terrain set later.</li>
</ul>
<div class="un-version-label">v3.0.341 &mdash; Journey widget matches your theme</div>
<ul>
  <li><strong>Themed Journey Maps widget</strong> &mdash; The Journey Maps widget on Home now takes on your selected theme color, the same way the Habit Builder widget does (in light and dark mode).</li>
</ul>
<div class="un-version-label">v3.0.340 &mdash; Home fits on one screen</div>
<ul>
  <li><strong>No more scrolling</strong> &mdash; Home is now a fixed dashboard that fits on one screen with no vertical scroll. Trimmed the greeting and the two widgets a little more so the tool buttons sit comfortably above the nav bar.</li>
</ul>
<div class="un-version-label">v3.0.338 &mdash; Slimmer Home widgets</div>
<ul>
  <li><strong>Shorter widgets</strong> &mdash; The Habit Builder and Journey Maps widgets on Home are now more compact, taking up less vertical space.</li>
</ul>
<div class="un-version-label">v3.0.337 &mdash; Journey Maps on Home</div>
<ul>
  <li><strong>Journey Maps widget</strong> &mdash; The Home screen now features a Journey Maps widget (in place of the old Rhema reading card) that opens the Bible Atlas. Rhema is still one tap away via the book icon in the nav bar.</li>
  <li><strong>Cleaner launch</strong> &mdash; No more themed strip at the very bottom of the screen while the app is loading.</li>
</ul>
<div class="un-version-label">v3.0.336 &mdash; Home back to normal</div>
<ul>
  <li><strong>No bottom safe bar</strong> &mdash; Reverted the recent fixed-height Home redesign that lifted the nav and left a strip of color in the bottom safe area. The Home screen is back to its normal layout, the nav sits low again, and content runs edge-to-edge at the bottom.</li>
</ul>
<div class="un-version-label">v3.0.332 &mdash; Tidier Praises dock</div>
<ul>
  <li><strong>Just Home</strong> &mdash; The collapsed nav dock on the Praises screen now shows only the Home button, with no extra icon peeking behind it.</li>
</ul>
<div class="un-version-label">v3.0.331 &mdash; Cleaner launch</div>
<ul>
  <li><strong>No nav flash</strong> &mdash; The bottom nav no longer flickers in and out while the app is loading. Now only the splash screen shows until everything is ready, then the nav fades in.</li>
</ul>
<div class="un-version-label">v3.0.330 &mdash; Rhema in the nav bar</div>
<ul>
  <li><strong>Rhema tab</strong> &mdash; The bottom nav's Community button is now a Rhema button (book icon). Tapping it opens Rhema exactly like the Home card — picking up your last passage — and the nav bar tucks away. (The community feed lives on as the Disciple Group tab in Praises.)</li>
</ul>
<div class="un-version-label">v3.0.329 &mdash; Praises tab polish</div>
<ul>
  <li><strong>Sleeker pinned tabs</strong> &mdash; The sticky Praises / Disciple Group tabs now drop a soft shadow only once you start scrolling, and the tabs are centered with a max width so they look right on larger screens.</li>
</ul>
<div class="un-version-label">v3.0.328 &mdash; Pinned Praises tabs</div>
<ul>
  <li><strong>Sticky tab bar</strong> &mdash; The Praises / Disciple Group tabs now pin to the top of the page under the Dynamic Island instead of scrolling away. The safe-area bar extends down to hold the tabs, all in the page's matching color.</li>
</ul>
<div class="un-version-label">v3.0.327 &mdash; Disciple Group in Praises</div>
<ul>
  <li><strong>Disciple Group tab</strong> &mdash; The Praises page now has a tab bar at the top: <em>Praises</em> and <em>Disciple Group</em>. The Disciple Group tab opens the full Community feed (posts, studies, XP, scholar) right inside Praises.</li>
  <li><strong>Seamless top</strong> &mdash; On Praises, the safe-area bar at the very top now matches the page's own light color instead of the app color.</li>
</ul>
<div class="un-version-label">v3.0.326 &mdash; Friends on Home</div>
<ul>
  <li><strong>Friends button</strong> &mdash; The Home screen top bar now has a Friends button alongside the calendar and notifications, each on a theme-matching pill. It opens your friends just like the Community tab, with a badge for pending requests.</li>
</ul>
<div class="un-version-label">v3.0.325 &mdash; Scrollbar band fixed</div>
<ul>
  <li><strong>No right-edge band</strong> &mdash; Hid the Profile/Settings page scrollbar and made scrollbar tracks transparent so no colored strip shows on the right edge.</li>
</ul>
<div class="un-version-label">v3.0.324 &mdash; Flat solid background</div>
<ul>
  <li><strong>Even background</strong> &mdash; The app background is now a single solid color instead of a gradient.</li>
</ul>
<div class="un-version-label">v3.0.323 &mdash; Hidden scrollbars</div>
<ul>
  <li><strong>Hidden scrollbars</strong> &mdash; The viewport scrollbar is fully hidden so no strip shows down the right edge.</li>
</ul>
<div class="un-version-label">v3.0.322 &mdash; Even background</div>
<ul>
  <li><strong>Even background</strong> &mdash; The app background now fades straight top-to-bottom instead of diagonally, so there's no lighter band down the right side.</li>
</ul>
<div class="un-version-label">v3.0.321 &mdash; Readable theme names &amp; cleaner profile edge</div>
<ul>
  <li><strong>Full theme names</strong> &mdash; Preset theme names now show in full on one line (no more mid-word breaks like "Bluep rint"), with a slightly smaller font and a corner check on the selected one.</li>
  <li><strong>No edge shading</strong> &mdash; Removed the reserved scrollbar strip that showed as a faint shadow down the right side of the Profile screen.</li>
</ul>
<div class="un-version-label">v3.0.320 &mdash; Profile, settings &amp; night mode polish</div>
<ul>
  <li><strong>Cleaner profile</strong> &mdash; A flat home button and a settings gear in the top-left, pulled in from the screen edges. "Your Greek Journey" now starts tidy and collapsed, and rank badges show your tier at a glance.</li>
  <li><strong>Reminders on Home</strong> &mdash; Reminders now live in a tab inside the Home notifications bell, so they're one tap away and closing them keeps you on Home.</li>
  <li><strong>Premium night mode</strong> &mdash; Dark Mode now darkens your chosen color theme instead of swapping to a fixed one, keeping your accent color while making every surface easy to read.</li>
  <li><strong>Little touches</strong> &mdash; Theme names show in full, the settings status bar matches its header to the very top, and buttons give a lively press when tapped.</li>
</ul>
<div class="un-version-label">v3.0.319 &mdash; Matching status bar</div>
<ul>
  <li><strong>Clean top edge</strong> &mdash; On the Atlas and Journeys pages the safe-area bar at the very top now matches the white header instead of the app color, while still leaving room for the notch on every phone.</li>
</ul>
<div class="un-version-label">v3.0.318 &mdash; Cleaner Atlas header</div>
<ul>
  <li><strong>One button on the list</strong> &mdash; The Journeys / Places finder now shows a single Home button at the top-left, instead of a redundant back-and-home pair.</li>
  <li><strong>Back + Info when open</strong> &mdash; Opening a place or journey now shows a Back arrow and an Info button, so the header matches what you're looking at.</li>
</ul>
<div class="un-version-label">v3.0.317 &mdash; Find any journey or place</div>
<ul>
  <li><strong>Two Atlas tabs</strong> &mdash; The Bible Atlas now opens to a clean finder with two tabs: <em>Journeys</em> and <em>Places</em>. Each is sorted alphabetically so nothing hides in an endless side-scroll.</li>
  <li><strong>Smart search</strong> &mdash; Type a name, a modern or ancient place, or just an idea or keyword — the search matches across titles, stops, regions, and notes to surface the right journey or pin.</li>
  <li><strong>Its own page</strong> &mdash; Tapping a result opens a dedicated page with everything laid out cleanly, and an easy Bible / Modern map toggle. A back arrow at the top-left returns you to whichever tab you were in, right where you left off.</li>
</ul>
<div class="un-version-label">v3.0.316 &mdash; Living pull wave</div>
<ul>
  <li><strong>Follows your finger</strong> &mdash; The end-of-chapter wave now rises live under your finger: its crest sits in your finger's column and grows the harder you pull past the bottom.</li>
  <li><strong>Holds while you hold</strong> &mdash; It stays up as long as you keep pulling and recedes smoothly when you let go, instead of flashing and vanishing.</li>
</ul>
<div class="un-version-label">v3.0.315 &mdash; Atlas: 516 places</div>
<ul>
  <li><strong>66 more places</strong> &mdash; The Bible Atlas now covers 516 places, with over 500 verses showing a place pin. Added more patriarchal sites, wilderness camps, Moabite oracle towns, judges-era and prophetic towns, exile cities, and New Testament regions and sites (Phoenicia, Idumea, Abilene, Ituraea, Trachonitis, the Upper Room, the Antonia Fortress, and Arimathea).</li>
</ul>
<div class="un-version-label">v3.0.314 &mdash; Bottom wave fix</div>
<ul>
  <li><strong>Nicer wave</strong> &mdash; The pull wave at the end of a chapter now looks like an actual cresting wave rising from the bottom.</li>
  <li><strong>Only when you overscroll</strong> &mdash; The wave now appears only when you pull past the very bottom — scrolling back up toward the top no longer triggers it.</li>
</ul>
<div class="un-version-label">v3.0.313 &mdash; How sure is each place?</div>
<ul>
  <li><strong>Confidence tags</strong> &mdash; Every Atlas place now says how certain its location is: <em>Confirmed</em>, <em>Likely</em>, or <em>Debated</em>. The search list shows a colored dot, and the pin popup shows the full tag.</li>
  <li><strong>Possible locations</strong> &mdash; For debated places (like Mount Sinai, Ai, Emmaus, Cana, Tarshish, Ophir, Sodom), the popup now lists the competing candidate sites so you can see the options scholars propose.</li>
</ul>
<div class="un-version-label">v3.0.312 &mdash; Clearer place pins</div>
<ul>
  <li><strong>Bible Map / Modern toggle</strong> &mdash; The place pin popup (and the full Atlas) now has a Bible Map / Modern switch, so you can flip between the ancient view and a present-day map.</li>
  <li><strong>Clearer labels</strong> &mdash; Each place shows what it is, a short "where it is today" line, how confident the location is (widely accepted vs. debated), and a one-line explanation of what the pin means.</li>
  <li><strong>"Open in the full Atlas" now jumps</strong> &mdash; It properly leaves the reader and lands on the Atlas page instead of opening behind it.</li>
</ul>
<div class="un-version-label">v3.0.311 &mdash; Atlas: 450 places</div>
<ul>
  <li><strong>105 more places</strong> &mdash; The Bible Atlas now covers 450 places, and over 440 verses show a place pin. Added more towns, valleys, wilderness camps, Decapolis cities, Jerusalem sites (the Field of Blood, the Pool of Bethesda, the Stone Pavement), and far lands named in the prophets.</li>
</ul>
<div class="un-version-label">v3.0.310 &mdash; Bigger Bible Atlas</div>
<ul>
  <li><strong>119 more places</strong> &mdash; The Atlas now covers 345 places — more towns, valleys, rivers, wilderness camps, and far cities — so many more verses now show a place pin (over 350 verses).</li>
</ul>
<div class="un-version-label">v3.0.309 &mdash; Place pins in the reader</div>
<ul>
  <li><strong>Tap a place, see the map</strong> &mdash; Verses that name a place now show a small pin icon in Rhema. Tap it to pop up that place on the map with its modern-day location and the verses where it appears.</li>
  <li><strong>Atlas map fix</strong> &mdash; Fixed the Atlas detail map showing blank; the map now loads correctly.</li>
</ul>
<div class="un-version-label">v3.0.308 &mdash; The Bible Atlas</div>
<ul>
  <li><strong>New: Bible Atlas</strong> &mdash; A searchable map of biblical places. Open it from the Bible Journeys page, search any city, region, river, or mountain, and see a pin on the real map with its modern-day location and the verses where it appears.</li>
  <li><strong>200+ places to start</strong> &mdash; From Jerusalem and Capernaum to Babylon, Ephesus, and Rome — covering cities, regions, mountains, rivers, seas, and nations, with more being added.</li>
  <li><strong>Beyond the map</strong> &mdash; Distant places like Tarshish and Sheba still show their modern reference even where the detailed map doesn’t reach.</li>
</ul>
<div class="un-version-label">v3.0.307 &mdash; 50 more journeys (182 total)</div>
<ul>
  <li><strong>50 new journeys</strong> &mdash; Another big expansion toward mapping nearly every place in the Bible — now 182 routes, each with the full map, Scripture steps, and source notes.</li>
  <li><strong>Old Testament</strong> &mdash; Babel, Abraham at Gerar, Esau in Seir, leaving Sinai, the war on Midian, Caleb's Hebron, the covenant at Shechem, Samson at Timnah, Saul's death on Gilboa, Solomon's fleet to Ophir, the calves of Bethel and Dan, the campaign against Moab, Israel's exile to Assyria, Joab's census circuit, and more.</li>
  <li><strong>New Testament</strong> &mdash; The return from Egypt, the shepherds, John the Baptist at Machaerus, Barnabas and Mark to Cyprus, famine relief to Judea, Timothy joining Paul, the call to Troas, Paul's stay in Corinth, the voyage and shipwreck on the way to Rome, and more.</li>
</ul>
<div class="un-version-label">v3.0.306 &mdash; 50 more journeys</div>
<ul>
  <li><strong>50 new journeys</strong> &mdash; A big expansion of Bible Journeys — now 132 in all — each with the full map, Scripture steps, and source notes.</li>
  <li><strong>Old Testament</strong> &mdash; Hagar in the wilderness, Jacob's burial procession, the Red Sea aftermath, Sihon and Og, the northern conquest, the Danite migration, Hannah at Shiloh, the ark's homecoming, David's outlaw years, Jehu's furious drive, Sennacherib at the walls, Zedekiah's flight, the exile to Babylon, and many more.</li>
  <li><strong>New Testament</strong> &mdash; Mary's visit to Elizabeth, the presentation at the temple, the widow of Nain, the ten lepers, blind Bartimaeus, the Great Commission, Peter at Lydda and Joppa, and Paul's journeys across Cyprus, Asia Minor, Greece, and on to Rome.</li>
</ul>
<div class="un-version-label">v3.0.305 &mdash; Sharper cross references</div>
<ul>
  <li><strong>Reliable categories</strong> &mdash; Cross-reference categories no longer repeat the same verses. Each reference now appears in just one place — Direct, OT/NT Links, Prophecy, or Thematic — based on how it actually connects, so every list is distinct and trustworthy.</li>
  <li><strong>Clearer buckets</strong> &mdash; The redundant "Parallel Ideas" tab was merged into "Thematic & Parallel Links," and category descriptions were rewritten to make the difference obvious.</li>
  <li><strong>No more scroll bleed</strong> &mdash; Scrolling inside a cross-reference list no longer scrolls the reader in the background.</li>
  <li><strong>Centered arrows</strong> &mdash; The follow arrow on each cross-reference verse is now properly centered.</li>
</ul>
<div class="un-version-label">v3.0.304 &mdash; The Passion route</div>
<ul>
  <li><strong>Gethsemane to Golgotha</strong> &mdash; A new short journey traces the night and morning of the Passion across Jerusalem: the garden, the high priest’s house, Pilate’s headquarters, and the place of the cross (John 18–19).</li>
  <li><strong>Close-up maps</strong> &mdash; Very short, city-scale routes now zoom in further on the real map so the stops are easy to tell apart.</li>
</ul>
<div class="un-version-label">v3.0.303 &mdash; 10 most-asked journeys</div>
<ul>
  <li><strong>10 new journeys</strong> &mdash; Added ten of the most commonly read, map-helpful passages &mdash; bringing the collection to 81 journeys, each with the full map, Scripture steps, and source notes.</li>
  <li><strong>Highlights</strong> &mdash; The road of the Good Samaritan (Jerusalem to Jericho), the crossing of the Red Sea, the circuit of the Seven Churches of Revelation, the Transfiguration, Moses on Mount Nebo, Deborah and Barak at Mount Tabor, Samson carrying the gates of Gaza, the chariots of fire at Dothan, David hiding in the wilderness, and Philip preaching up the coast to Caesarea.</li>
</ul>
<div class="un-version-label">v3.0.302 &mdash; 20 more Journeys + clearer maps</div>
<ul>
  <li><strong>20 new journeys</strong> &mdash; Added 11 more Old Testament and 9 New Testament routes &mdash; bringing the collection to 71 journeys, each with the full map, Scripture steps, and source notes.</li>
  <li><strong>More modern landmarks</strong> &mdash; Modern maps now show many more reference points, including modern cities (Jerusalem, Cairo, Damascus, Amman, Athens, Rome and more) alongside seas, rivers, deserts, and regions, so it is easier to see where everything is.</li>
  <li><strong>Accurate at any zoom</strong> &mdash; Landmark labels now sit on the true center of each feature, so places like the Dead Sea line up with the map even when zoomed far out.</li>
  <li><strong>Old Testament</strong> &mdash; Abram in Egypt, Isaac in Gerar, Jacob at Peniel, Moses returning to Egypt, Saul seeking the donkeys, David recovering at Ziklag, Solomon at Gibeon, Elijah outrunning the rain, the kingdom dividing at Shechem, Josiah at Megiddo, and Ezra's return.</li>
  <li><strong>New Testament</strong> &mdash; Rejected at Nazareth, the feeding of the five thousand, the feeding of the four thousand, the raising of Lazarus, the call to Macedonia, Paul at the Areopagus, Saul sent to Tarsus, the Jerusalem council, and the Ascension.</li>
</ul>
<div class="un-version-label">v3.0.301 &mdash; 15 more Bible Journeys</div>
<ul>
  <li><strong>15 new journeys</strong> &mdash; Added 8 more Old Testament and 7 New Testament routes, each with the full map: ancient and modern places, distance, travel time, route certainty, Scripture steps, and source notes &mdash; bringing the collection to 51 journeys.</li>
  <li><strong>Old Testament</strong> &mdash; Lot fleeing Sodom, Abraham rescuing Lot, Balaam coming to Moab, Israel skirting Edom, the spies at Jericho, Gideon pursuing Midian, David and Goliath, and David fleeing Absalom.</li>
  <li><strong>New Testament</strong> &mdash; The baptism and temptation, the first sign at Cana, the crossing to the Gerasenes, Peter's confession at Caesarea Philippi, the triumphal entry, Peter and John to Samaria, and Barnabas bringing Saul to Antioch.</li>
  <li><strong>iOS fit</strong> &mdash; Trimmed the verse Journey popup height slightly so it no longer overlaps the top floating island on newer iPhones.</li>
</ul>
<div class="un-version-label">v3.0.300 &mdash; 20 more Bible Journeys</div>
<ul>
  <li><strong>20 new journeys</strong> &mdash; Added 10 Old Testament and 10 New Testament routes, each with the full map: ancient and modern places, distance, travel time, route certainty, Scripture steps, and source notes.</li>
  <li><strong>Old Testament</strong> &mdash; Abraham to Moriah, Rebekah to Isaac, Joseph sold into Egypt, Moses fleeing to Midian, the twelve spies, the ark among the Philistines, the ark to Jerusalem, Elijah taken up, Naaman healed, and Jonah to Nineveh.</li>
  <li><strong>New Testament</strong> &mdash; The magi to Bethlehem, the flight to Egypt, the boy Jesus at the temple, the road to Damascus, Philip and the Ethiopian, Peter to Cornelius, the road to Emmaus, Jesus through Samaria, Jesus to Tyre and Sidon, and Paul's night march to Caesarea.</li>
</ul>
<div class="un-version-label">v3.0.299 &mdash; Journey landmarks and facts</div>
<ul>
  <li><strong>More Journey facts</strong> &mdash; Rhema journey popups now also show stop count, route anchors, route flow, and nearby landmark names for quick orientation.</li>
  <li><strong>Modern map landmarks</strong> &mdash; Modern Journey maps now include nearby seas, rivers, islands, deserts, and regions as reference points in both the simple map and real tile map.</li>
</ul>
<div class="un-version-label">v3.0.298 &mdash; Richer Journey context</div>
<ul>
  <li><strong>Rhema journey context</strong> &mdash; The verse mini-map now includes route distance, travel timing, pace, the active Scripture step, route certainty, modern geography, and short Scripture/geography receipts.</li>
  <li><strong>Full Journey geography</strong> &mdash; Bible Journey pages now keep modern geography visible alongside the route note, even before switching to the Modern map.</li>
</ul>
<div class="un-version-label">v3.0.297 &mdash; Rhema mini-map tile fix</div>
<ul>
  <li><strong>Real tiles in Rhema</strong> &mdash; Fixed the Journey mini-map host sizing inside the verse popup so MapLibre keeps a real height in PWA/modal rendering.</li>
  <li><strong>No blank popup</strong> &mdash; The schematic route now stays visible while tiles load, and the app only switches to the real map after the map host and canvas are both properly sized.</li>
  <li><strong>Cleaner popup</strong> &mdash; Removed the temporary mini-map diagnostic text from the normal Rhema view.</li>
</ul>
<div class="un-version-label">v3.0.296 &mdash; Mini-map paint fix</div>
<ul>
  <li><strong>Mini-map rendering</strong> &mdash; The popup map loaded but drew a blank canvas on iPhone; now it keeps its draw buffer and forces a repaint so the real map actually shows.</li>
</ul>
<div class="un-version-label">v3.0.295 &mdash; Verse mini-map blank fix</div>
<ul>
  <li><strong>Mini-map rendering</strong> &mdash; Removed the popup blur and zoom effects that left the map a blank white box on iPhone (a known issue with WebGL maps inside blurred/scaled containers).</li>
</ul>
<div class="un-version-label">v3.0.294 &mdash; Verse mini-map fix</div>
<ul>
  <li><strong>Mini-map now draws</strong> &mdash; The popup map from a Rhema verse was initializing while the card was still animating in, which left it blank on iPhone. It now waits for the popup to settle and builds the map in a fully visible container, like the main journey map.</li>
</ul>
<div class="un-version-label">v3.0.293 &mdash; Verse mini-map loads reliably</div>
<ul>
  <li><strong>Mini-map fix</strong> &mdash; The map that pops up from a Rhema verse now reliably loads the real tiles (it was being kept hidden by a size check). A small status line under it shows what is happening if anything goes wrong.</li>
  <li><strong>Verse markers</strong> &mdash; Audited every journey: the map icon only appears on the specific travel passages, never broad teaching chapters.</li>
</ul>
<div class="un-version-label">v3.0.292 &mdash; Verse mini-map loads the real map</div>
<ul>
  <li><strong>Real tiles in the popup</strong> &mdash; The map that pops up from a Rhema verse now loads the real Bible-world tiles (it was staying on the simple map), and the Bible Map / Modern toggle reloads it in the chosen view.</li>
</ul>
<div class="un-version-label">v3.0.291 &mdash; Journey markers tightened</div>
<ul>
  <li><strong>Precise Rhema journey markers</strong> &mdash; Journey map buttons now come only from verse-specific route steps, so broad chapter context no longer marks every verse.</li>
  <li><strong>Reliable mini maps</strong> &mdash; The Rhema journey popup now uses the instant in-app route map with a Bible Map / Modern toggle, avoiding blank tile-map panels.</li>
  <li><strong>Journey picker restored</strong> &mdash; The route chooser is back to a horizontal swipe strip, and the visible real-map/version diagnostic line has been removed.</li>
</ul>
<div class="un-version-label">v3.0.290 &mdash; Journey map popup polish</div>
<ul>
  <li><strong>Rhema journey popup</strong> &mdash; The mini journey map now waits for the sheet to open before loading the real map, and it includes its own Bible Map / Modern toggle.</li>
  <li><strong>Precise journey prompts</strong> &mdash; The verse sheet now uses the curated verse-step matcher, so journey prompts only appear on verses that actually belong to the mapped travel step.</li>
  <li><strong>Cleaner maps</strong> &mdash; Removed the floating map attribution button and moved attribution into the Journey info modal; Modern view now shows nearby present-day countries and capitals when available.</li>
</ul>
<div class="un-version-label">v3.0.289 &mdash; Critical load fix</div>
<ul>
  <li><strong>App now loads</strong> &mdash; Fixed a startup crash introduced with the journey verse markers that could stop the whole app from loading.</li>
</ul>
<div class="un-version-label">v3.0.288 &mdash; Possible routes</div>
<ul>
  <li><strong>Alternate routes</strong> &mdash; Where Scripture doesn&apos;t fix the exact path, journeys now show a faint dashed "possible route" alongside the main line, with the reason. Added for the Exodus (Arabian Sinai view), Mary &amp; Joseph (Jordan Valley), and Jesus to Jerusalem (through Samaria).</li>
  <li><strong>Faithful by default</strong> &mdash; The solid main line stays the straightforward reading of the text; alternates are clearly labeled as possibilities.</li>
</ul>
<div class="un-version-label">v3.0.287 &mdash; Sharper journey markers</div>
<ul>
  <li><strong>Verse-precise map icon</strong> &mdash; The Rhema journey map icon now appears only on the verses that actually sit on a route step, not the whole chapter (so Genesis 11&apos;s Babel verses no longer show it).</li>
  <li><strong>Real map in the popup</strong> &mdash; The mini-map that opens from a verse now uses the real Bible-world tiles, falling back to the simple map only when offline.</li>
</ul>
<div class="un-version-label">v3.0.286 &mdash; Journey maps in Rhema + tighter flow</div>
<ul>
  <li><strong>Map icon on verses</strong> &mdash; In Rhema, verses that belong to a curated journey now show a small map icon. Tap it to pop up that verse&apos;s route, with a button to open the full journey.</li>
  <li><strong>Tighter journey page</strong> &mdash; The journey picker is now a slim swipeable strip and the map leads the page, so each journey feels more focused with less scrolling.</li>
</ul>
<div class="un-version-label">v3.0.285 &mdash; Bible Journey route picker</div>
<ul>
  <li><strong>Journey selector</strong> &mdash; Reworked the route picker into a vertical, easy-to-scan list with readable subtitles, distance, stop count, and starting reference.</li>
  <li><strong>Journey layout</strong> &mdash; Widened the Bible Journey content, reduced the nested-card feel, and made the map/stats/steps feel more natural on mobile.</li>
  <li><strong>Profile polish</strong> &mdash; Nudged the Profile Home button inward so the header feels balanced.</li>
</ul>
<div class="un-version-label">v3.0.284 &mdash; Real map fix</div>
<ul>
  <li><strong>Bible Journeys map</strong> &mdash; Fixed a style error that stopped the real top-down map from drawing. Journeys now show the real Bible-world geography.</li>
</ul>
<div class="un-version-label">v3.0.283 &mdash; Map diagnostics</div>
<ul>
  <li><strong>Journey map status</strong> &mdash; Added a small status line under the journey map showing the app version and whether the real map loaded, to help pin down map issues.</li>
</ul>
<div class="un-version-label">v3.0.282 &mdash; Map refresh</div>
<ul>
  <li><strong>Real Bible-world map</strong> &mdash; Forcing a fresh update so the new top-down journey maps load. Open a journey and tap between Bible Map and Modern to see the real geography.</li>
</ul>
<div class="un-version-label">v3.0.281 &mdash; Real map fixes</div>
<ul>
  <li><strong>Map now loads</strong> &mdash; Fixed the Bible Journeys real map so it draws correctly instead of falling back to the simple map (it was being created in a hidden box, and the tile file is now read from the app&apos;s own site).</li>
</ul>
<div class="un-version-label">v3.0.280 &mdash; Journey UI polish</div>
<ul>
  <li><strong>Bible Journeys</strong> &mdash; The Journey page now fills mobile/PWA screens more cleanly, removes the bottom safe-area strip, adds a real info modal, and gives the journey selector a richer swipeable list.</li>
  <li><strong>Rhema polish</strong> &mdash; Verse sheets now include Copy Verse, the English tool wheel spaces its actions evenly, and chapter bottoms get a theme-colored pull wave.</li>
  <li><strong>Navigation fixes</strong> &mdash; Profile hides the bottom nav and adds a Home button, while the Home search button animates on the first tap.</li>
</ul>
<div class="un-version-label">v3.0.279 &mdash; Home tool image alignment</div>
<ul>
  <li><strong>Tool artwork</strong> &mdash; Restored the previous centered image sizing/stage so Home tools no longer overlap their labels, while keeping the new Bible Journeys globe image.</li>
</ul>
<div class="un-version-label">v3.0.278 &mdash; Real Bible-world maps</div>
<ul>
  <li><strong>Accurate coordinates</strong> &mdash; Every journey stop now has a real latitude and longitude, so routes can be drawn on a true map instead of only a stylized one.</li>
  <li><strong>Real map renderer</strong> &mdash; The journey maps can now draw each route over a true top-down map (a self-hosted, free, offline-friendly basemap with no map keys or tracking), with the fast schematic map as the offline fallback.</li>
  <li><strong>Ancient vs modern</strong> &mdash; The real map swaps between a parchment Bible-world look and a modern-geography look, keeping the same routes, distances, and story steps.</li>
</ul>
<div class="un-version-label">v3.0.277 &mdash; Home tools artwork polish</div>
<ul>
  <li><strong>Bible Journeys tile</strong> &mdash; The Home tool now uses the new globe journey artwork.</li>
  <li><strong>Tool images</strong> &mdash; Removed the extra white image stage behind Home tool artwork so icons blend into their themed cards more naturally.</li>
</ul>
<div class="un-version-label">v3.0.276 &mdash; More Bible Journeys</div>
<ul>
  <li><strong>Eight new journeys</strong> &mdash; Added Jacob to Haran and back, Jacob&apos;s family to Egypt, the entry into the Promised Land, David&apos;s flight from Saul, Elijah to Horeb, Jesus&apos; ministry around Galilee, and Paul&apos;s second and third missionary journeys.</li>
  <li><strong>Play the route</strong> &mdash; Each map now has a Play button that walks a marker along the path, lighting up every stop and its matching Scripture step.</li>
  <li><strong>Sources &amp; notes</strong> &mdash; Every journey lists why its route is drawn the way it is, with honest notes on debated or approximate locations.</li>
</ul>
<div class="un-version-label">v3.0.275 &mdash; Rhema highlight navigation cleanup</div>
<ul>
  <li><strong>Highlights/Notes wand</strong> &mdash; The tool-wheel button is centered better inside its circle.</li>
  <li><strong>Verse press behavior</strong> &mdash; Pressing an English verse now brings that verse to the top of the reader before opening actions.</li>
  <li><strong>Saved highlights</strong> &mdash; Opening a saved highlight or note now jumps straight to the verse without adding a second temporary highlight cue or leaving stale selection state behind.</li>
</ul>
<div class="un-version-label">v3.0.274 &mdash; Bible Journey maps</div>
<ul>
  <li><strong>Bible Journeys</strong> &mdash; Added a new Tools page with curated follow-along route maps for Abraham, the Exodus, Ruth and Naomi, Mary and Joseph, Jesus going to Jerusalem, Paul&apos;s journeys, and the return from exile.</li>
  <li><strong>Ancient and modern views</strong> &mdash; Each journey can switch between Bible-world labels and modern comparison notes, with approximate distance and travel-time context.</li>
  <li><strong>Rhema shortcut</strong> &mdash; When a selected Rhema verse belongs to a mapped journey, the verse sheet can jump straight to that route.</li>
</ul>
<div class="un-version-label">v3.0.273 &mdash; Rhema polish and cleaner saved context</div>
<ul>
  <li><strong>Rhema UI fixes</strong> &mdash; Compare drafts now stay isolated between main Rhema and each study, Focus this verse returns cleanly to full chapter, and the English verse sheet has more bottom room.</li>
  <li><strong>Highlights &amp; Notes</strong> &mdash; The Rhema wand now has a Highlights/Notes list sorted from Genesis to Revelation inside the current reader or study.</li>
  <li><strong>More Bible Context</strong> &mdash; Added more Bible-world words, names, places, objects, feasts, and phrase catchers for English word lookup.</li>
</ul>
<div class="un-version-label">v3.0.272 &mdash; Bible idiom and old-English catchers</div>
<ul>
  <li><strong>More Bible-world help</strong> &mdash; Added context notes for covenant/legal terms, social roles, family/inheritance language, older English words, symbolic body-part idioms, and ancient peoples.</li>
  <li><strong>More phrase catchers</strong> &mdash; The English picker now recognizes phrases like cities of refuge, avenger of blood, gird up your loins, only begotten, judgment seat of Christ, born again, and works of the law.</li>
</ul>
<div class="un-version-label">v3.0.271 &mdash; More Bible context catchers</div>
<ul>
  <li><strong>More confusing Bible terms covered</strong> &mdash; Added context notes for prophetic words, apocalyptic imagery, Roman/legal terms, geography, family/inheritance language, and worship idioms.</li>
  <li><strong>Smarter phrases</strong> &mdash; The English word picker now catches phrases like Holy of Holies, Day of the Lord, Book of Life, abomination of desolation, casting lots, and kinsman redeemer.</li>
  <li><strong>Cleaner matching</strong> &mdash; Phrase detection now checks word boundaries so the picker only surfaces real phrase matches.</li>
</ul>
<div class="un-version-label">v3.0.270 &mdash; Bible-world context glossary</div>
<ul>
  <li><strong>More Bible Context</strong> &mdash; English word lookup now covers many Bible-specific terms modern dictionaries may not explain well, including OT weights, measures, coins, feasts, tabernacle/temple vocabulary, and clean/unclean language.</li>
  <li><strong>Name meanings</strong> &mdash; Added concise notes for common biblical names and places, with debated meanings marked carefully.</li>
  <li><strong>Better matching</strong> &mdash; Plurals and variants like cubits, shekels, Levites, Pharisees, and tax collectors now resolve to their base context notes.</li>
</ul>
<div class="un-version-label">v3.0.269 &mdash; Neutral Bible context notes</div>
<ul>
  <li><strong>English word cards</strong> &mdash; The interpretive helper is now labeled <strong>Bible Context</strong> and reads as a usage note, not a theological definition.</li>
  <li><strong>Safer wording</strong> &mdash; Built-in notes now point users back to the modern definition, the verse, and the author&apos;s context, while keeping salvation/faith wording Free Grace-friendly.</li>
</ul>
<div class="un-version-label">v3.0.268 &mdash; Better English definitions</div>
<ul>
  <li><strong>Smarter dictionary cards</strong> &mdash; English word lookup now ranks common modern meanings first and pushes niche technical senses lower.</li>
  <li><strong>Cleaner meaning display</strong> &mdash; Rhema now shows multiple short definitions with part-of-speech labels instead of trusting the first dictionary result.</li>
</ul>
<div class="un-version-label">v3.0.267 &mdash; Rhema English tools cleanup</div>
<ul>
  <li><strong>Focused English reading</strong> &mdash; Focused English verses now have a clear <strong>Back to full chapter</strong> button.</li>
  <li><strong>Cleaner verse sheet</strong> &mdash; The verse action sheet now closes from a top-right X, and study writing moves to the long-press flow.</li>
  <li><strong>Study Rhema remembers mode</strong> &mdash; Studies open in English by default, then remember if you leave that study in Greek/original mode.</li>
  <li><strong>English word meanings</strong> &mdash; Tap an English verse and select a word to see modern English and Bible/theology meaning notes.</li>
  <li><strong>Comparisons separated</strong> &mdash; Saved comparisons now live in the Comparisons modal instead of mixing into cross-reference Trails.</li>
</ul>
<div class="un-version-label">v3.0.266 &mdash; Study Rhema in English</div>
<ul>
  <li><strong>English in your studies</strong> &mdash; In a study's Rhema you can save English verses, add English words to the word log, and capture Observation/Interpretation/Application/Question — all from tapping a verse.</li>
  <li><strong>Study highlights stay in the study</strong> &mdash; Highlights and notes made inside a study no longer appear in other studies or the main reader.</li>
  <li><strong>Pressing a verse</strong> underlines it in your theme color so it's clear which verse you're marking.</li>
  <li><strong>Trails</strong> &mdash; The English tool wand now has a Trails button, and Compare has an "Add another verse" step so building a comparison is clearer. Saving in a study goes to that study's Trails.</li>
</ul>
<div class="un-version-label">v3.0.265 &mdash; Rhema compare &amp; English focus</div>
<ul>
  <li><strong>Compare verses</strong> &mdash; Tap a verse and choose <strong>Compare</strong> to collect verses into a list you can reorder and save as a Trail.</li>
  <li><strong>Cleaner English reading</strong> &mdash; In English the Greek/Hebrew tools tuck away, with a "go deeper" swap to open the original language when you want it.</li>
</ul>
<div class="un-version-label">v3.0.264 &mdash; Rhema highlights &amp; notes</div>
<ul>
  <li><strong>Highlight verses</strong> &mdash; Tap any English verse to highlight it in a color of your choice.</li>
  <li><strong>Personal notes</strong> &mdash; Add a note to any verse; a colored note marker appears at the end of the verse. Tap it later to see when you wrote it, read it, and edit it.</li>
  <li>Your highlights and notes are saved on your device and synced to your account when you're signed in.</li>
</ul>
<div class="un-version-label">v3.0.263 &mdash; Rhema English study (phase 1)</div>
<ul>
  <li><strong>OT translation switch hidden</strong> &mdash; MSB and BSB share the same Old Testament text, so the version switch now only appears in the New Testament.</li>
</ul>
<div class="un-version-label">v3.0.262 &mdash; Lessons page fixes</div>
<ul>
  <li><strong>Back button</strong> &mdash; The lessons header no longer shows the home and back icons at the same time.</li>
  <li><strong>Bottom of the page</strong> &mdash; Removed the white strip at the bottom; lessons now fill all the way to the bottom edge when you scroll.</li>
</ul>
<div class="un-version-label">v3.0.261 &mdash; Lessons page bottom fix</div>
<ul>
  <li><strong>No more bottom bar</strong> &mdash; Removed the dark strip along the bottom of the lessons page; it now fills the screen with a clean, even background.</li>
</ul>
<div class="un-version-label">v3.0.260 &mdash; Consistent lesson navigation</div>
<ul>
  <li><strong>Home button on every track</strong> &mdash; All four lesson selectors (Basic, Advanced, and both Verb tracks) now show a home icon, switching to a back arrow once you're inside a lesson.</li>
</ul>
<div class="un-version-label">v3.0.259 &mdash; Full-screen lessons</div>
<ul>
  <li><strong>Lessons fill the screen</strong> &mdash; The lessons page now runs edge to edge: the header reaches the top and the lessons extend to the bottom, with no framing bars cutting them off.</li>
  <li><strong>Home button on the lessons menu</strong> &mdash; The lessons selector now shows a home icon (it takes you home); a back arrow appears once you're inside a lesson.</li>
  <li><strong>Centered XP banner</strong> &mdash; The XP popup content now sits centered in its card.</li>
</ul>
<div class="un-version-label">v3.0.258 &mdash; Home tools tidy-up</div>
<ul>
  <li><strong>Home tools back in place</strong> &mdash; The Tools row sits where it should again, and the tile shadows are now very subtle.</li>
</ul>
<div class="un-version-label">v3.0.257 &mdash; Fresh look</div>
<ul>
  <li><strong>New app icon</strong> &mdash; A cleaner, modern emblem with a subtle 3D look.</li>
  <li><strong>New loading screen</strong> &mdash; The emblem's circle now fills as the app loads, completing the moment you're ready.</li>
  <li><strong>Home screen name</strong> &mdash; Installing now shows the full name "Disciple Builder".</li>
</ul>
<div class="un-version-label">v3.0.256 &mdash; UI Theme Polish</div>
<ul>
  <li><strong>Themed XP banner</strong> &mdash; XP gains now use the selected app theme instead of the old fixed cream/gold styling.</li>
  <li><strong>Cleaner lesson chrome</strong> &mdash; Lesson headers now reach the top safe area cleanly and lesson pages no longer show the extra bottom safe-area strip.</li>
  <li><strong>Home Tools shadows</strong> &mdash; The Tools row has more breathing room so tile shadows and the floating nav effect are no longer clipped.</li>
</ul>
<div class="un-version-label">v3.0.253 &mdash; Connect an email for account recovery</div>
<ul>
  <li><strong>Connect your email</strong> &mdash; Accounts set up without an email can now link a real one from Settings &rarr; Account, or when prompted. This secures your account and lets you reset a forgotten password.</li>
  <li><strong>Forgot password?</strong> &mdash; The sign-in screen now has a password reset link for anyone who has connected an email.</li>
  <li><strong>Sign in with username or email</strong> &mdash; Once you connect an email, use it to sign in.</li>
</ul>
<div class="un-version-label">v3.0.252 &mdash; English highlighting fixed</div>
<ul>
  <li><strong>English part-of-speech highlighting works again</strong> &mdash; A bad reference was throwing an error whenever English text was highlighted, which stopped the colors from appearing. Highlighting now works across English, Greek, and Hebrew.</li>
</ul>
<div class="un-version-label">v3.0.251 &mdash; Restore study sandbox spacing</div>
<ul>
  <li><strong>Sandbox padding back to normal</strong> &mdash; Restored the original bottom spacing in the study sandbox (tabs, panes, compose bar, word sheet, writing modal, and word lookup) that was changed by the app-wide bottom-strip update.</li>
</ul>
<div class="un-version-label">v3.0.250 &mdash; Nav bar tweaks</div>
<ul>
  <li><strong>Nav sits a little higher</strong> &mdash; The floating nav bar is raised about 15px off the bottom edge.</li>
  <li><strong>Home nav stays open</strong> &mdash; On the Home screen the nav no longer collapses into a pill; it always stays fully open.</li>
</ul>
<div class="un-version-label">v3.0.249 &mdash; Cache refresh</div>
<ul>
  <li><strong>Latest assets</strong> &mdash; Bumped the cache version so every device pulls the newest styles and scripts, including the edge-to-edge bottom fix.</li>
</ul>
<div class="un-version-label">v3.0.248 &mdash; No more bottom safe-area strip</div>
<ul>
  <li><strong>Edge-to-edge bottom</strong> &mdash; Removed the reserved Safari home-indicator (safe-area) strip from the bottom of every page. Since this runs as an installed PWA, that space is no longer held back, so content reaches the bottom edge throughout the app.</li>
</ul>
<div class="un-version-label">v3.0.247 &mdash; Fixed the bottom gap on Home</div>
<ul>
  <li><strong>No more bar behind the nav</strong> &mdash; Home, Profile, Community, Mercies, and Habits now track the browser's real visible height, so the pale gap that flashed in behind the floating nav while scrolling (as Safari's toolbar collapsed) is gone.</li>
</ul>
<div class="un-version-label">v3.0.246 &mdash; Truly floating Home nav</div>
<ul>
  <li><strong>No more bottom panel</strong> &mdash; Removed the faded strip at the bottom of Home that sat behind the nav and dimmed the lower buttons as you scrolled. The nav pill now truly floats over the page.</li>
</ul>
<div class="un-version-label">v3.0.245 &mdash; Full-bleed Home</div>
<ul>
  <li><strong>Home fills the screen</strong> &mdash; The Home scroll no longer reserves extra space at the bottom for the floating nav, so the page scrolls edge-to-edge with the nav simply floating on top.</li>
</ul>
<div class="un-version-label">v3.0.244 &mdash; Home Tools Reach</div>
<ul>
  <li><strong>Buttons no longer hidden</strong> &mdash; The Home scroll now leaves room for the floating nav, so the bottom Tools buttons can scroll clear of it instead of slipping behind it. The page still fills the whole screen with the nav floating on top.</li>
</ul>
<div class="un-version-label">v3.0.243 &mdash; Books &amp; Fresh Mix</div>
<ul>
  <li><strong>Study books feel more real</strong> &mdash; Study Library books are slightly smaller, sit better on the shelves, show delete buttons cleanly, and keep a visible spine during the opening animation.</li>
  <li><strong>Fresh mix reads smoother</strong> &mdash; Reading Plan fresh mix now groups adjacent chapters from the same book before bouncing, so a day can show readings like Genesis 1-4 instead of only one chapter per book.</li>
</ul>
<div class="un-version-label">v3.0.242 &mdash; Study Shelf Fit</div>
<ul>
  <li><strong>Bigger bookshelf</strong> &mdash; The Study Library bookshelf now fills more of the phone screen by trimming the soft outer margin.</li>
  <li><strong>Cleaner book placement</strong> &mdash; Study books sit lower and more naturally on the shelf ledges, and the opening animation no longer shows a stray white edge.</li>
</ul>
<div class="un-version-label">v3.0.241 &mdash; Study Book Covers</div>
<ul>
  <li><strong>New study books</strong> &mdash; Study Library books now use the new 3D cover artwork and recolor to each study's selected color.</li>
  <li><strong>Bigger mobile shelf</strong> &mdash; The Study Library header is tighter and the shelf rows have more room for books without cropping the bookshelf art.</li>
</ul>
<div class="un-version-label">v3.0.240 &mdash; Full-bleed Studies bookshelf</div>
<ul>
  <li><strong>Even bigger shelf</strong> &mdash; The Study Library bookshelf now fills edge to edge below the header, with roomier shelves for your study books.</li>
</ul>
<div class="un-version-label">v3.0.239 &mdash; Bigger Studies bookshelf</div>
<ul>
  <li><strong>Full-height shelf</strong> &mdash; The Study Library bookshelf now fills the whole page below the header, so the shelves are large enough to hold your study books naturally on all phone sizes.</li>
</ul>
<div class="un-version-label">v3.0.238 &mdash; New Studies bookshelf</div>
<ul>
  <li><strong>New bookshelf</strong> &mdash; The Study Library now uses a clean 3D bookshelf, with your studies sitting as books on its shelves.</li>
  <li><strong>Matches your theme</strong> &mdash; The shelf recolors to your selected theme, like the Habit Builder art.</li>
</ul>
<div class="un-version-label">v3.0.237 &mdash; Themed Habit Builder art</div>
<ul>
  <li><strong>Art follows your theme</strong> &mdash; The Habit Builder artwork (home card &amp; screen banner) now recolors to match your selected theme, while keeping its 3D shading. The tool button icons stay as they are.</li>
</ul>
<div class="un-version-label">v3.0.236 &mdash; Habit art alignment</div>
<ul>
  <li><strong>Home card</strong> &mdash; The Habit Builder image now reaches the top of the card, with no leftover white gap.</li>
  <li><strong>Habit Builder screen</strong> &mdash; The banner image now meets the existing top edge instead of riding too high, so the full image fits without scrolling.</li>
</ul>
<div class="un-version-label">v3.0.235 &mdash; Habit Builder art polish</div>
<ul>
  <li><strong>Level artwork</strong> &mdash; The Habit Builder image on the home card now sits perfectly horizontal instead of tilting down on the left.</li>
  <li><strong>Banner header</strong> &mdash; On the Habit Builder screen the artwork now spans the whole top as a banner, with a soft fog fade so the title reads cleanly over it.</li>
</ul>
<div class="un-version-label">v3.0.234 &mdash; Habit Builder Art</div>
<ul>
  <li><strong>Habit art refreshed</strong> &mdash; The Home Habit Builder widget and the Habit Builder screen now use the new illustrated habit image.</li>
  <li><strong>Theme-blended image treatment</strong> &mdash; The habit artwork is tinted, masked, and framed so it feels integrated with the selected app theme.</li>
</ul>
<div class="un-version-label">v3.0.233 &mdash; Reading Plan reminder messages</div>
<ul>
  <li><strong>Personalized reminders</strong> &mdash; Reading Plan reminders now arrive titled “Reading Plan” and read <em>“It's [date], time to read [today's reference].”</em> Tap it to jump straight into the Reading Plan.</li>
</ul>
<div class="un-version-label">v3.0.232 &mdash; Reading Plan: reminders &amp; calendar sync</div>
<ul>
  <li><strong>Daily reminder</strong> &mdash; A new Reminder step lets you toggle on a daily reading nudge and pick the time of day.</li>
  <li><strong>References on your habit calendar</strong> &mdash; When you commit a plan to the Habit Builder, you can add each day's reading to the habit's note calendar, so every day shows exactly what to read.</li>
  <li><strong>Tidier date picker</strong> &mdash; The custom-date field no longer overflows the screen or causes a sideways scroll.</li>
</ul>
<div class="un-version-label">v3.0.231 &mdash; Reading Plan</div>
<ul>
  <li><strong>New Reading Plan tool</strong> &mdash; A new home-screen tool that turns a scripture goal into a daily pace. Pick the whole Bible, a testament, the Gospels, or a custom selection of books and chapter ranges.</li>
  <li><strong>Smart pace calculator</strong> &mdash; Choose a deadline (end of year, end of month, 3/6 months, a year, or a custom date) and it works out how many chapters a day you need, with a sample of your first days.</li>
  <li><strong>Reading order</strong> &mdash; Read straight through, roughly chronologically, or as a &ldquo;fresh mix&rdquo; that bounces between books so you&rsquo;re never stuck in one place.</li>
  <li><strong>Commit to habits</strong> &mdash; Save plans and optionally commit them to the Habit Builder as a daily habit; editing a saved plan updates its linked habit automatically.</li>
</ul>
<div class="un-version-label">v3.0.230 &mdash; Lesson Block Checkmarks</div>
<ul>
  <li><strong>Opened blocks stay checked</strong> &mdash; A lesson block shows a straight-down chevron until you open it, then turns into a green checkmark and keeps it &mdash; even after you collapse the block again.</li>
</ul>
<div class="un-version-label">v3.0.229 &mdash; Lesson Chart &amp; Chevron Fixes</div>
<ul>
  <li><strong>εἰμί chart fixed</strong> &mdash; The &ldquo;to be&rdquo; verb table in Lesson 6 (Prepositions) no longer sprouts a phantom fourth column; its three columns now line up cleanly.</li>
  <li><strong>Straight chevrons</strong> &mdash; The expand arrows on every lesson block now point straight down instead of at an angle.</li>
</ul>
<div class="un-version-label">v3.0.228 &mdash; Lighter Quick Action Icons</div>
<ul>
  <li><strong>Faster home screen</strong> &mdash; The Quick Action tile icons are now lightweight versions of the same artwork (about 6.7&nbsp;MB down to ~0.3&nbsp;MB total). The tiles look identical but load and cache far quicker, especially on a fresh install.</li>
</ul>
<div class="un-version-label">v3.0.227 &mdash; Home Tools Integration</div>
<ul>
  <li><strong>Shorter nav</strong> &mdash; The bottom nav is slimmer with less vertical whitespace.</li>
  <li><strong>Integrated tool art</strong> &mdash; Home tool artwork now sits inside a soft inset panel so the image feels built into the button while still showing the full icon.</li>
</ul>
<div class="un-version-label">v3.0.226 &mdash; Mobile Tools Cleanup</div>
<ul>
  <li><strong>Full tool artwork</strong> &mdash; Home tool images are centered and fully shown instead of being cropped.</li>
  <li><strong>Mobile bottom strip removed</strong> &mdash; Home no longer reserves a fake nav-height bar at the bottom of the mobile scroll area.</li>
</ul>
<div class="un-version-label">v3.0.225 &mdash; Memorization Bottom Space</div>
<ul>
  <li><strong>Tighter memorization bottom</strong> &mdash; The Memorization hub and workshop now use only the needed safe-area space at the bottom instead of an extra empty strip.</li>
</ul>
<div class="un-version-label">v3.0.224 &mdash; Tools Row Polish</div>
<ul>
  <li><strong>Whole artwork visible</strong> &mdash; Tool cards now show the full icon artwork while blending away the white image canvas.</li>
  <li><strong>Cleaner Home bottom</strong> &mdash; Removed the extra spacer under Tools and lowered the floating Home nav so it stays out of the row.</li>
  <li><strong>Tools label</strong> &mdash; The Home shortcut section is now called Tools.</li>
</ul>
<div class="un-version-label">v3.0.223 &mdash; Swipeable Tools</div>
<ul>
  <li><strong>Bigger action artwork</strong> &mdash; Home Tools now crop away the white image edges and let each icon fill more of the card.</li>
  <li><strong>Swipe row</strong> &mdash; The action cards now scroll horizontally with snap points and a soft edge bounce when you hit either side.</li>
  <li><strong>Press feedback</strong> &mdash; Tool cards and the Habit Builder widget now animate when pressed so the home screen feels more alive.</li>
</ul>
<div class="un-version-label">v3.0.222 &mdash; Tool Artwork</div>
<ul>
  <li><strong>New home action cards</strong> &mdash; Tools now use the new colorful 3D artwork cards for Study Library, Memorize, Vocab, Translate, and Test.</li>
</ul>
<div class="un-version-label">v3.0.221 &mdash; Portrait Only</div>
<ul>
  <li><strong>Portrait-locked</strong> &mdash; The app is built for portrait, so on phones a friendly &ldquo;rotate to portrait&rdquo; prompt now appears if you turn sideways, keeping every screen laid out the way it should be.</li>
</ul>
<div class="un-version-label">v3.0.220 &mdash; XP for Memorized Verses</div>
<ul>
  <li><strong>Earn XP for memorizing</strong> &mdash; The first time you nail a passage with a perfect spoken recitation, you earn XP toward your profile rank.</li>
  <li><strong>Longer passages, more XP</strong> &mdash; Reward scales with word count, so a long multi-verse reference is worth far more than a single short verse (awarded once per passage).</li>
</ul>
<div class="un-version-label">v3.0.219 &mdash; Recitation Keeps Listening</div>
<ul>
  <li><strong>No more cutting off mid-verse</strong> &mdash; A pause, a stumble, or a filler word used to make the recognizer quit and score a half-finished attempt. Now it keeps listening through pauses and stumbles and only scores the full thing when you tap <em>Stop</em>.</li>
  <li><strong>Quiet hiccups are ignored</strong> &mdash; Brief &ldquo;no speech&rdquo; gaps no longer end the session; the mic simply keeps going so the rest of the verse is still heard and matched.</li>
</ul>
<div class="un-version-label">v3.0.218 &mdash; Stop Re-asking to Link Calendar</div>
<ul>
  <li><strong>One-and-done Google Calendar link</strong> &mdash; The app no longer nags you to relink after a momentary hiccup. A brief network/cold-start blip when checking your link status used to look like &ldquo;you unlinked,&rdquo; popping the relink prompt; now it only ever asks once, and only when the server truly reports no link.</li>
</ul>
<div class="un-version-label">v3.0.217 &mdash; Redesigned Record Bar</div>
<ul>
  <li><strong>Fresh record bar</strong> &mdash; The recite control is now a sleek gradient pill with a round mic button, and turns red while recording.</li>
  <li><strong>Centered animation</strong> &mdash; The sonar rings now radiate perfectly from the center of the round mic button instead of floating off to the side.</li>
</ul>
<div class="un-version-label">v3.0.216 &mdash; Speech Decoder &amp; Live Mic Animation</div>
<ul>
  <li><strong>Hears what you meant</strong> &mdash; A new phonetic &ldquo;sounds-like&rdquo; decoder lines up words even when the mic mis-spells them (perish/parish, gave/gaev), so an imperfect mic stops costing you points.</li>
  <li><strong>Understands restarts and asides</strong> &mdash; Say &ldquo;scratch that&rdquo; or &ldquo;let me start over&rdquo; and only your real attempt counts; little &ldquo;no wait&rdquo; / &ldquo;my bad&rdquo; asides are quietly ignored.</li>
  <li><strong>Coaches on extra words</strong> &mdash; If you nail the whole verse but sprinkle in extras (even &ldquo;amen&rdquo;), it tells you that you got it all and just to drop the extras.</li>
  <li><strong>Live listening animation</strong> &mdash; While you recite, a glowing mic orb with expanding sonar rings and a pulsing equalizer shows the app is actively listening, and the record button now ripples too.</li>
</ul>
<div class="un-version-label">v3.0.215 &mdash; Recitation Coach &amp; True Full-Screen</div>
<ul>
  <li><strong>It talks to you like a person</strong> &mdash; After each recitation you get a warm, plain-language read on how it went (&ldquo;So close! Only &lsquo;eternal&rsquo; slipped&rdquo;), instead of a dry list.</li>
  <li><strong>Knows when you trailed off</strong> &mdash; If you nail the first chunk and stop, it says where you trailed off and offers to pick up from that exact word.</li>
  <li><strong>Remembers your progress</strong> &mdash; It compares this run to your last one (&ldquo;📈 up from 78%&rdquo;) and pins the words that keep tripping you up across attempts so you know what to drill.</li>
  <li><strong>One-tap retry</strong> &mdash; A <em>Try it again</em> button right under the feedback restarts recitation instantly.</li>
  <li><strong>Truly full screen</strong> &mdash; The page now fills the entire device height (dynamic viewport), so there is no leftover space at the bottom.</li>
</ul>
<div class="un-version-label">v3.0.214 &mdash; Seamless Full-Screen Memorization</div>
<ul>
  <li><strong>No more top bar</strong> &mdash; The status-bar strip and the workshop header now use the exact same page color, with the header band, divider line, and blur removed, so the memorization page is one continuous color from the very top edge all the way down — it truly fills the whole screen.</li>
</ul>
<div class="un-version-label">v3.0.213 &mdash; Full-Screen Memorization &amp; Retryable Mic</div>
<ul>
  <li><strong>Memorization is now its own full-screen page</strong> &mdash; It paints edge to edge (including the bottom safe-area strip), so the stray white bar at the bottom is gone for good and nothing from the app shell can peek through.</li>
  <li><strong>Microphone is retryable</strong> &mdash; If you tap &ldquo;don&rsquo;t allow&rdquo; by accident, pressing <em>Start reciting</em> again now asks for the mic once more instead of getting stuck, with clear steps if your browser is still blocking it.</li>
  <li><strong>Smarter about re-read words</strong> &mdash; Saying a word twice in a row while reading aloud no longer counts as a real duplicate or a mistake &mdash; the app collapses immediate repeats unless the verse itself actually repeats that word (like &ldquo;holy, holy, holy&rdquo;).</li>
</ul>
<div class="un-version-label">v3.0.212 &mdash; Bottom Bar Gone &amp; Kinder Recitation</div>
<ul>
  <li><strong>Stray bottom bar removed</strong> &mdash; The memorization screen now matches its own height exactly (no leftover strip below it), trims the empty space at the very bottom, and force-hides every floating bar, so there is no more random pale bar for content to disappear behind.</li>
  <li><strong>Stops second-guessing words you got right</strong> &mdash; If a word is a high-confidence match (a close ending, a homophone, a tiny mishear like &ldquo;love&rdquo; vs &ldquo;loved&rdquo;), it is simply counted correct &mdash; the app no longer asks &ldquo;did you mean&hellip;&rdquo; on words you clearly said.</li>
  <li><strong>Whole-phrase fixes</strong> &mdash; When several words in a row sound off, they are shown together (&ldquo;heard &lsquo;X Y&rsquo; &mdash; did you mean &lsquo;A B&rsquo;?&rdquo;) so you can fix a slurred phrase in one tap instead of word by word.</li>
</ul>
<div class="un-version-label">v3.0.211 &mdash; Recitation You Can Trust &amp; Fix</div>
<ul>
  <li><strong>&ldquo;What I heard&rdquo; verse view</strong> &mdash; After you recite, the whole passage is shown back to you word by word: green for what landed, amber for words that sounded a little off, and red for misses. It scales cleanly from a single verse to a long multi-verse range.</li>
  <li><strong>Fix anything the audio got wrong</strong> &mdash; A tidy fix list lets you confirm a slurred word as correct, reject it, or tell the app it actually heard you wrong on a missed word. The score, the verse colors, and your saved progress update instantly &mdash; without logging a new attempt.</li>
  <li><strong>Sharper matching</strong> &mdash; Spoken numbers now line up with printed numerals (&ldquo;twelve&rdquo; = &ldquo;12&rdquo;), the homophone list is broader (their/there, your/you&rsquo;re, son/sun, no/know, and more), and the target lines up one-to-one with the printed words so nothing drifts on long passages.</li>
  <li><strong>Cleaner result card</strong> &mdash; A color-coded score ring, a plain-language verdict, and clear extra-word and missed-word readouts replace the old lumped phrase lists.</li>
</ul>
<div class="un-version-label">v3.0.210 &mdash; Memorization Polish &amp; Smarter Recitation</div>
<ul>
  <li><strong>No more stray bottom bar</strong> &mdash; The memorization workshop drops the leftover divider line near the bottom and keeps any fixed app bars out of the full-screen view.</li>
  <li><strong>Roomier, centered workshop header</strong> &mdash; The Scripture workshop title sits a little lower with more breathing room so it is better centered at the top.</li>
  <li><strong>Cleaner copy flow</strong> &mdash; <em>Find verse</em> now opens a single clean copy page for the exact reference, and the paste tool takes an optional translation that is folded into a short web search for you, so you never type the version into Google.</li>
  <li><strong>Honest progress tracker</strong> &mdash; The headline percentage now blends every drill you have tried and only reaches &ldquo;memorized&rdquo; after a spoken recitation, so one perfect Scramble no longer jumps you to 99%.</li>
  <li><strong>Friendlier Every-3rd instructions</strong> &mdash; The prompt now reads &ldquo;tap a word, then press the blank space where you think it belongs,&rdquo; with the awkward press-and-hold wording removed.</li>
  <li><strong>Smarter, more forgiving recitation</strong> &mdash; When a word sounds slurred or comes back as a near-homophone, the app asks &ldquo;sounded like you said &lsquo;X&rsquo; &mdash; did you mean &lsquo;Y&rsquo;?&rdquo; and lets you confirm it as correct. Missed and extra words are now listed clearly word by word, while filler words are still ignored unless the verse actually needs them.</li>
</ul>
<div class="un-version-label">v3.0.209 &mdash; Memorization Mic Permission</div>
<ul>
  <li><strong>Mic permission remembered</strong> &mdash; After the microphone is successfully allowed once, memorization stores that grant locally and skips extra permission checks unless the device revokes access.</li>
</ul>
<div class="un-version-label">v3.0.208 &mdash; Theme-Aware Memorization Fix</div>
<ul>
  <li><strong>Theme-matched solid colors</strong> &mdash; Memorization keeps the no-white-bar/no-translucent-sheet fix while using the user's selected theme colors.</li>
</ul>
<div class="un-version-label">v3.0.207 &mdash; Memorization Visual Fix</div>
<ul>
  <li><strong>Bottom bar fixed</strong> &mdash; Memorization now paints the root, body, app, and scroll canvas with a solid background so the bottom safe-area cannot show a white strip.</li>
  <li><strong>Progress sheet made solid</strong> &mdash; The progress sheet now uses hard solid colors instead of translucent theme surfaces.</li>
</ul>
<div class="un-version-label">v3.0.206 &mdash; Memorization Polish</div>
<ul>
  <li><strong>Cleaner workshop header</strong> &mdash; Removed the top-right work-in-progress pill so the passage title has room to breathe.</li>
  <li><strong>Every 3rd rebuilt</strong> &mdash; Every third word is now a word-bank placement exercise with checking, scoring, and weak-word tracking.</li>
  <li><strong>Progress sheet visibility</strong> &mdash; The progress sheet now uses stronger overlay and solid surfaces, removes the center grab pill, and keeps the close button as the single close affordance.</li>
  <li><strong>Mic recovery</strong> &mdash; Permission errors now reset the recitation button cleanly and keep the permission message visible.</li>
</ul>
<div class="un-version-label">v3.0.205 &mdash; Memorization Progress Coach</div>
<ul>
  <li><strong>Progress button</strong> &mdash; Each active memorization passage now has a progress sheet with best/latest scores, attempt count, recent checks, and a simple readiness readout.</li>
  <li><strong>Weak spot tracking</strong> &mdash; Voice recitation, Fill blanks, and Scramble now save missed words and problem phrases locally so the app can show what needs more practice.</li>
  <li><strong>Full-screen polish</strong> &mdash; The memorization page now uses safer viewport sizing and bottom padding to avoid the white strip and slight right-shift on phones.</li>
</ul>
<div class="un-version-label">v3.0.204 &mdash; Memorization Workshop Rebuild</div>
<ul>
  <li><strong>Tabbed memorization hub</strong> &mdash; The tool now opens to a hub with two tabs: <em>New verse</em> for picking a reference (with a live preview) or pasting text, and <em>My verses</em> for reopening saved passages filtered by All, In progress, and Memorized.</li>
  <li><strong>Dedicated full-screen workshop</strong> &mdash; Starting or tapping a verse opens a focused workshop with every practice tool, so each view fits any phone screen instead of one long scroll.</li>
  <li><strong>Drag-to-order scramble</strong> &mdash; Scramble is now an interactive puzzle: press and hold a phrase to drag it, tiles snap into place, and a Check order button marks misplaced phrases red and tells you how many still need to move.</li>
</ul>
<div class="un-version-label">v3.0.203 &mdash; Memorization Full Screen</div>
<ul>
  <li><strong>Edge-to-edge memorization workspace</strong> &mdash; Memorization now escapes the normal app container, hides the bottom nav, and uses the full screen with a home button in the top bar.</li>
  <li><strong>No horizontal page scrolling</strong> &mdash; The practice selector now wraps into a responsive grid instead of a side-scrolling wheel, and the page clamps overflow on the x-axis.</li>
  <li><strong>Sleeker UI pass</strong> &mdash; The workshop surfaces, controls, recitation area, and saved verse library were flattened and modernized so the feature feels less like cards inside cards.</li>
</ul>
<div class="un-version-label">v3.0.202 &mdash; Smarter Recitation</div>
<ul>
  <li><strong>Recitation matching refined</strong> &mdash; Voice practice now uses ordered fuzzy alignment so fast speech, small speech-to-text slips, repeated stumbles, and close word endings are handled more graciously.</li>
  <li><strong>No live transcript</strong> &mdash; The app no longer echoes every word while you recite; it simply listens, hides the verse, and gives feedback after scoring.</li>
  <li><strong>Saved verse tabs</strong> &mdash; Memorization now separates All, In progress, and Memorized passages so users can reopen each one in the workshop.</li>
</ul>
<div class="un-version-label">v3.0.201 &mdash; Memorization Redesign</div>
<ul>
  <li><strong>Full-page mobile practice</strong> &mdash; Memorization now opens as its own page with a sticky top bar, scripture-first layout, and no Disciple Builder shell title crowding the tool.</li>
  <li><strong>Better practice flow</strong> &mdash; Practice modes moved into a scroll-snap wheel, recitation is now its own final round, and the verse hides while the microphone is listening.</li>
  <li><strong>Saved verse progress</strong> &mdash; Loaded and pasted passages save locally with work-in-progress or memorized status, and perfect recitations mark the passage as memorized.</li>
</ul>
<div class="un-version-label">v3.0.200 &mdash; Scripture Memorization</div>
<ul>
  <li><strong>New Memorize quick action</strong> &mdash; Home now opens a memorization workspace for MSB/BSB passages or any pasted text from another translation.</li>
  <li><strong>Practice modes added</strong> &mdash; Read, every-third-word, first-letter, fill-blank, scrambled phrase, progressive hiding, and voice recitation modes are available per passage.</li>
  <li><strong>Voice feedback with grace</strong> &mdash; Recitation mode uses the device microphone, ignores filler words and repeated stumbles, then reports accuracy, missed phrases, and meaningful additions.</li>
</ul>
<div class="un-version-label">v3.0.199 &mdash; Whole-NT Cleanup</div>
<ul>
  <li><strong>Final conjugation gaps closed</strong> &mdash; &#8220;little childs&#8221; &rarr; &#8220;little children,&#8221; &#8220;transfered&#8221; &rarr; &#8220;transferred,&#8221; and &#960;&#949;&#961;&#953;&#963;&#963;&#949;&#973;&#969; now &#8220;abound.&#8221; A full scan of all 139,952 words confirms the word-by-word glosses now read cleanly across the New Testament.</li>
</ul>
<div class="un-version-label">v3.0.198 &mdash; Wide Audit Sweep</div>
<ul>
  <li><strong>&#960;&#940;&#963;&#967;&#969; reads &#8220;suffer&#8221;</strong> &mdash; &#8220;if one member suffers&#8221; (1 Cor 12:26), not the literal &#8220;is acted upon.&#8221;</li>
  <li><strong>&#954;&#945;&#964;&#945;&#956;&#941;&#957;&#969; &#8220;remain&#8221;</strong> &mdash; where the disciples were staying (Acts 1:13).</li>
</ul>
<div class="un-version-label">v3.0.197 &mdash; Mark 15, Luke 24, Acts 17 Audit</div>
<ul>
  <li><strong>Crucifixion &amp; resurrection chapters polished</strong> &mdash; &#963;&#967;&#943;&#950;&#969; now reads &#8220;the veil was torn&#8221; (not &#8220;rended&#8221;), &#955;&#945;&#964;&#959;&#956;&#941;&#969; &#8220;hewn&#8221; (a tomb hewn from rock).</li>
  <li><strong>Cleaner senses</strong> &mdash; &#7985;&#960;&#949;&#943;&#967;&#969; &#8220;undergo,&#8221; &#7952;&#960;&#953;&#948;&#943;&#948;&#969;&#956;&#953; &#8220;give,&#8221; &#7936;&#957;&#945;&#946;&#959;&#940;&#969; &#8220;cry out.&#8221;</li>
</ul>
<div class="un-version-label">v3.0.196 &mdash; Philippians 2, John 11, Acts 9 Audit</div>
<ul>
  <li><strong>Cleaner English forms</strong> &mdash; Participles like &#8220;being shaked&#8221; and &#8220;was lieing&#8221; now read &#8220;being shaken&#8221; and &#8220;was lying.&#8221;</li>
  <li><strong>Truer senses</strong> &mdash; &#7936;&#966;&#959;&#961;&#943;&#950;&#969; &#8220;separate&#8221; (not &#8220;rail off&#8221;), &#7936;&#957;&#964;&#953;&#955;&#941;&#947;&#969; &#8220;speak against,&#8221; &#7936;&#966;&#943;&#963;&#964;&#951;&#956;&#953; &#8220;depart,&#8221; &#954;&#945;&#952;&#941;&#950;&#959;&#956;&#945;&#953; &#8220;sit.&#8221;</li>
</ul>
<div class="un-version-label">v3.0.195 &mdash; 1 Cor 15, Luke 1, Colossians 1 Audit</div>
<ul>
  <li><strong>Key words read right</strong> &mdash; &#947;&#961;&#945;&#966;&#942; now reads &#8220;Scripture&#8221; (1 Cor 15:3&#8211;4 &#8220;according to the Scriptures&#8221;), &#948;&#953;&#945;&#954;&#959;&#957;&#943;&#945; &#8220;ministry,&#8221; &#948;&#953;&#945;&#954;&#959;&#957;&#941;&#969; &#8220;serve,&#8221; &#956;&#949;&#952;&#943;&#963;&#964;&#951;&#956;&#953; &#8220;remove.&#8221;</li>
  <li><strong>Spelling fix</strong> &mdash; &#7952;&#960;&#949;&#8150;&#948;&#959;&#957; now reads &#8220;looked upon&#8221; instead of the broken &#8220;lookeded upon.&#8221;</li>
</ul>
<div class="un-version-label">v3.0.194 &mdash; More Audits (John 6, Luke 15, Acts 2, etc.)</div>
<ul>
  <li><strong>Impersonal verbs read right in every tense</strong> &mdash; &#948;&#949;&#8150; now reads &#8220;it is necessary&#8221; / &#8220;it was necessary&#8221; (was a broken &#8220;was iting is necessary&#8221;), and likewise &#967;&#961;&#942;, &#7956;&#958;&#949;&#963;&#964;&#953;.</li>
  <li><strong>Cleaner senses</strong> &mdash; &#960;&#945;&#8150;&#962; &#8220;servant&#8221; (not &#8220;boy or girl childs&#8221;), &#7936;&#960;&#941;&#961;&#967;&#959;&#956;&#945;&#953; &#8220;depart,&#8221; &#956;&#940;&#967;&#959;&#956;&#945;&#953; &#8220;quarrel,&#8221; &#963;&#964;&#940;&#948;&#953;&#959;&#957; &#8220;furlong.&#8221;</li>
</ul>
<div class="un-version-label">v3.0.193 &mdash; More Chapter Audits</div>
<ul>
  <li><strong>Cleaner verb &amp; noun senses</strong> &mdash; &#8133;&#7134;&#956;&#945; now reads &#8220;word&#8221; (not &#8220;thing spokens&#8221;), &#966;&#945;&#943;&#957;&#969; &#8220;appear,&#8221; &#945;&#8016;&#958;&#940;&#957;&#969; &#8220;grow,&#8221; &#948;&#953;&#945;&#955;&#955;&#940;&#963;&#963;&#969; &#8220;be reconciled,&#8221; and &#960;&#949;&#961;&#953;&#946;&#940;&#955;&#955;&#969; &#8220;wear.&#8221;</li>
  <li><strong>&#7989;&#963;&#964;&#951;&#956;&#953; reads right by tense</strong> &mdash; It now shows &#8220;stand&#8221; in the forms that mean stand and &#8220;set&#8221; where it means set/place, instead of always &#8220;cause to stand.&#8221;</li>
</ul>
<div class="un-version-label">v3.0.192 &mdash; Romans 8 &amp; John 1 Audit</div>
<ul>
  <li><strong>Truer common meanings</strong> &mdash; &#948;&#973;&#957;&#945;&#956;&#945;&#953; now reads &#8220;able&#8221; (not &#8220;powerful&#8221;), &#946;&#955;&#941;&#960;&#969; &#8220;see,&#8221; &#7936;&#957;&#942;&#961; &#8220;man,&#8221; &#954;&#945;&#953;&#961;&#972;&#962; &#8220;time,&#8221; and &#7936;&#960;&#959;&#952;&#957;&#8197;&#963;&#954;&#969; &#8220;die&#8221; (so participles read &#8220;having died,&#8221; not &#8220;having been dying&#8221;).</li>
  <li><strong>Impersonal verbs fixed</strong> &mdash; &#948;&#949;&#8150; and kin now read &#8220;it is necessary&#8221; instead of the broken &#8220;its is necessary&#8221;; the same fix corrects &#8220;it is permitted,&#8221; &#8220;there is,&#8221; and more.</li>
</ul>
<div class="un-version-label">v3.0.191 &mdash; Smarter, Consistent Glossary</div>
<ul>
  <li><strong>Glossary matches the word study</strong> &mdash; The interlinear gloss now uses the same smart-sense meaning as the Definition tab, so James 1:5 &#955;&#949;&#943;&#960;&#949;&#964;&#945;&#953; reads &#8220;lacks&#8221; in both places &mdash; even before the deeper data loads.</li>
  <li><strong>Dominant meanings, not rare ones</strong> &mdash; Words now show their common NT sense: &#960;&#957;&#949;&#8166;&#956;&#945; reads &#8220;spirit&#8221; (not &#8220;wind&#8221;), &#958;&#941;&#957;&#959;&#962; &#8220;stranger&#8221; (not &#8220;new&#8221;), &#952;&#949;&#956;&#941;&#955;&#953;&#959;&#962; &#8220;foundation.&#8221;</li>
  <li><strong>Deponent verbs read right</strong> &mdash; &#7936;&#957;&#945;&#963;&#964;&#961;&#941;&#966;&#969; in the middle/passive now reads &#8220;lived&#8221; (conducted oneself) while its active sense stays &#8220;overturned.&#8221;</li>
</ul>
<div class="un-version-label">v3.0.190 &mdash; Habit Streak Before Check-In</div>
<ul>
  <li><strong>Current streaks stay accurate while today is open</strong> &mdash; A habit now shows the latest active streak before the user checks in today, then adds one after completion.</li>
  <li><strong>Skips and missed days keep their meaning</strong> &mdash; Planned skips still bridge the streak, while a genuinely missed prior day still resets it.</li>
</ul>
<div class="un-version-label">v3.0.189 &mdash; Verbs Read Like Scripture</div>
<ul>
  <li><strong>No more &#8220;he / she&#8221; guess</strong> &mdash; Third-person verbs now drop the gendered subject placeholder, so love reads as Scripture does: &#8220;suffers long, is kind&#8230; does not boast&#8230; seeks not its own.&#8221; First-person (&#8220;I spoke&#8221;) and plural (&#8220;they will cease&#8221;) are unchanged.</li>
</ul>
<div class="un-version-label">v3.0.188 &mdash; Sharper Word Glosses (1 Cor 13 audit)</div>
<ul>
  <li><strong>Cleaner participles &amp; plurals</strong> &mdash; Fixed broken glosses like &#8220;make a sounding&#8221; &rarr; &#8220;making a sound,&#8221; &#8220;cry alouding&#8221; &rarr; &#8220;crying aloud,&#8221; and &#8220;anything hiddens&#8221; &rarr; &#8220;mysteries.&#8221;</li>
  <li><strong>Right gender on reflexives</strong> &mdash; &#7953;&#945;&#965;&#964;&#8134;&#962; now reads &#8220;herself,&#8221; not &#8220;himself&#8221;; plural reflexives read &#8220;themselves,&#8221; not &#8220;ourselves.&#8221;</li>
  <li><strong>Degrees &amp; demonstratives</strong> &mdash; Comparative/superlative adjectives now show the degree (&#956;&#949;&#943;&#950;&#969;&#957; &rarr; &#8220;greater&#8221;), and plural &#8220;this&#8221; now reads &#8220;these.&#8221;</li>
</ul>
<div class="un-version-label">v3.0.187 &mdash; Truer Verb Meanings</div>
<ul>
  <li><strong>&#8220;Lacks,&#8221; not &#8220;is wanting&#8221;</strong> &mdash; Deponent verbs that look passive but mean something active now read naturally: James 1:5 &#955;&#949;&#943;&#960;&#949;&#964;&#945;&#953; is &#8220;lacks&#8221; (wisdom), not the archaic &#8220;is wanting.&#8221;</li>
  <li><strong>Perfect-tense verbs fixed</strong> &mdash; About 1,600 perfect/pluperfect verbs were mis-rendered (&#8220;it be written&#8221;); they now read correctly &mdash; &#8220;it has been written,&#8221; &#8220;he has come,&#8221; &#8220;they had seen.&#8221;</li>
  <li><strong>&#8220;Begotten&#8221; restored</strong> &mdash; &#947;&#949;&#957;&#957;&#940;&#969; now reads &#8220;begot / begotten&#8221; instead of &#8220;begeted.&#8221;</li>
</ul>
<div class="un-version-label">v3.0.186 &mdash; Simpler Habit Widget</div>
<ul>
  <li><strong>Streak chip removed from Home</strong> &mdash; The Habit Builder widget now focuses on today's progress only; streaks live on the Habits page.</li>
</ul>
<div class="un-version-label">v3.0.185 &mdash; Honest Streaks &amp; Tidier Quick Actions</div>
<ul>
  <li><strong>Streaks no longer reset at midnight</strong> &mdash; A habit streak now holds while today is still open, only dropping to zero when a day is actually missed. Planned skips still bridge the run.</li>
  <li><strong>Quick Actions reshuffled</strong> &mdash; The Habits tile is gone (the Habit Builder widget above opens it now) and Study Library moved up to take its place in the row.</li>
</ul>
<div class="un-version-label">v3.0.184 &mdash; Habit Builder on Home</div>
<ul>
  <li><strong>Habit Builder widget</strong> &mdash; The home studies shelf has been replaced by a live Habit Builder card showing today's progress bar and your hottest streak; tap it to open Habit Builder.</li>
  <li><strong>Studies live in the Library</strong> &mdash; Your studies are all on the Study Library shelves, opened from Quick Actions.</li>
</ul>
<div class="un-version-label">v3.0.183 &mdash; Library Against the Wall</div>
<ul>
  <li><strong>A proper bookcase</strong> &mdash; The Study Library is now one tall wooden bookcase with crown molding, a floor plinth, and at least four shelves &mdash; empty shelves included &mdash; standing against a softly lit wall.</li>
  <li><strong>Clearer Home tile</strong> &mdash; The Quick Action tile now reads &#8220;Study Library.&#8221;</li>
</ul>
<div class="un-version-label">v3.0.182 &mdash; Study Library</div>
<ul>
  <li><strong>Study Library on Quick Actions</strong> &mdash; A new Library tile on Home opens a full-screen wooden bookcase holding every one of your studies.</li>
  <li><strong>Works just like the home shelf</strong> &mdash; Tap a book to open it with the same flying-book animation, tap &#9432; to peek at a study, long-press for delete mode, and grab the slim ghost book to start a new study.</li>
</ul>
<div class="un-version-label">v3.0.181 &mdash; Smarter Invites &amp; English Reader Notes</div>
<ul>
  <li><strong>No double-asking on event invites</strong> &mdash; If you already accepted an event (from the in-app notification or the calendar), tapping the push notification now confirms you're already attending and only offers a &#8220;Can't make it&#8221; option instead of asking again.</li>
  <li><strong>Study wheel works in English</strong> &mdash; Long-press a verse in the English reader (not just the Greek) while a study is open to capture an Observation, Interpretation, Application, or Question.</li>
  <li><strong>Single verse reads like the chapter</strong> &mdash; The English single-verse view now uses the same font and reading style as full chapter mode, complete with the verse number.</li>
</ul>
<div class="un-version-label">v3.0.180 &mdash; Crisp Quick Definitions</div>
<ul>
  <li><strong>Quick answers stay short</strong> &mdash; The headline meaning for small words like &#7984;&#948;&#959;&#973;, &#7989;&#957;&#945;, and &#955;&#943;&#945;&#957; now reads as a tight gloss (&#8220;See! Lo! Behold!&#8221;, &#8220;in order that, so that&#8221;, &#8220;very, exceedingly&#8221;) instead of a long sentence.</li>
  <li><strong>Full explanation still one glance away</strong> &mdash; The complete written definition remains directly beneath the quick gloss, so nothing is lost — the answer is just faster to read.</li>
</ul>
<div class="un-version-label">v3.0.179 &mdash; Sharper Measured Meanings</div>
<ul>
  <li><strong>&#8220;One&#8221; restored in the Critical Text</strong> &mdash; Fixed a tagging slip where &#7956;&#957; (&#8220;one&#8221;) was linked to the preposition &#949;&#7984;&#962; (&#8220;into&#8221;); these now read &#8220;one&#8221; with the right lexicon entry.</li>
  <li><strong>Correct meanings no longer second-guessed</strong> &mdash; Rhema now recognizes when a measured English rendering matches a word&#8217;s own meaning (&#960;&#8118;&#962; &#8594; &#8220;all,&#8221; &#955;&#945;&#972;&#962; &#8594; &#8220;people,&#8221; &#949;&#7984;&#956;&#943; &#8594; &#8220;is/are&#8221;), so it stops mislabeling those as stray alignment wording.</li>
  <li><strong>Cleaner interlinear glosses</strong> &mdash; The word-by-word grid now trusts these accurate measured renderings instead of falling back unnecessarily.</li>
</ul>
<div class="un-version-label">v3.0.178 &mdash; Rare Words Read with Confidence</div>
<ul>
  <li><strong>Honest, reassuring usage tags</strong> &mdash; A word that appears only a few times in the New Testament now reads &#8220;Rare in NT&#8221; (or &#8220;Lexicon entry&#8221; when it is defined but outside the NT) instead of a bare &#8220;Low confidence,&#8221; which wrongly implied the meaning itself was uncertain.</li>
  <li><strong>The meaning is still trustworthy</strong> &mdash; For these rare words Rhema now adds a short note explaining that the definition rests on the established lexicon; only the corpus usage statistics are limited, not the meaning.</li>
</ul>
<div class="un-version-label">v3.0.177 &mdash; Clearer, More Reliable Word Meanings</div>
<ul>
  <li><strong>Sacred and proper names read right</strong> &mdash; God, Jesus, Christ, Moses, Israel, the Lord and every proper name now display capitalized everywhere they appear, instead of slipping to lowercase from a measured rendering.</li>
  <li><strong>No more meanings that collapse to filler</strong> &mdash; Content words like &#8220;another&#8221; (&#7940;&#955;&#955;&#959;&#962; / &#7973;&#964;&#949;&#961;&#959;&#962;) no longer degrade to a bare &#8220;one&#8221; or &#8220;some&#8221;; the real lexicon sense is shown instead.</li>
  <li><strong>More Critical Text words resolve</strong> &mdash; Additional verified SBLGNT vocabulary now restores full lexicon, parsing, and range behavior, with rare unverified forms still left for review rather than guessed.</li>
</ul>
<div class="un-version-label">v3.0.176 &mdash; Rhema Accuracy Polish</div>
<ul>
  <li><strong>More Critical Text words resolve</strong> &mdash; Curated spelling aliases now restore Strong's numbers for additional SBLGNT/Critical variants such as forty, Capernaum, fear, Moses, Samaritan, and related forms while leaving ambiguous cases for review.</li>
  <li><strong>Cleaner quick definitions</strong> &mdash; Broad dictionary prose is compacted into a modern first-glance meaning, while the deeper explanation and lexicon receipts remain available underneath.</li>
  <li><strong>Receipts read more clearly</strong> &mdash; When translation alignment catches surrounding English wording, Rhema now says the alignment was checked and explains why the lexicon-backed meaning is being shown.</li>
</ul>
<div class="un-version-label">v3.0.175 &mdash; Critical Text Strong's Coverage</div>
<ul>
  <li><strong>Critical Text taps are more complete</strong> &mdash; Rhema now loads a generated fallback map for SBLGNT/Critical forms that were missing Strong's numbers when the same normalized Greek form has one clear Strong's match in the Majority text.</li>
  <li><strong>Safer data, not guesses</strong> &mdash; Ambiguous and unresolved forms stay unfilled for review, while hundreds of fallback forms restore lexicon, parsing, range, and interlinear behavior across many Critical Text occurrences.</li>
</ul>
<div class="un-version-label">v3.0.174 &mdash; Rhema Premium Audit Gate</div>
<ul>
  <li><strong>Context receipts tightened</strong> &mdash; When a Greek form and chapter context establish the meaning, the Definition tab now keeps that same sense in the supporting explanation instead of letting a broader measured sense contradict it.</li>
  <li><strong>Rhema quality audit added</strong> &mdash; A new developer audit scans the NT text, lexicon, and deep-lexicon data for missing Strong's numbers, weak receipts, low-confidence entries, broad definitions, and display-gloss risks so future polish can be systematic.</li>
</ul>
<div class="un-version-label">v3.0.173 &mdash; Rhema Lexicon Receipts Restored</div>
<ul>
  <li><strong>Thought-flow explanations restored</strong> &mdash; The Definition tab again shows the fuller Rhema Lexicon material: prose definition, About this word, usage counts, BSB agreement, and the evidence trail.</li>
  <li><strong>Resolver plus receipts</strong> &mdash; The top answer still comes from the shared occurrence-aware resolver, but it no longer replaces the deeper context and range evidence.</li>
</ul>
<div class="un-version-label">v3.0.172 &mdash; Rhema Meaning Resolver</div>
<ul>
  <li><strong>One meaning decision</strong> &mdash; The interlinear, Parsing quick definition, and Definition quick answer now share the same occurrence-aware resolver instead of choosing separate answers.</li>
  <li><strong>Better explanations</strong> &mdash; The Definition tab now shows why Rhema chose the displayed gloss, including form gloss, chapter context, and lexicon evidence when available.</li>
</ul>
<div class="un-version-label">v3.0.171 &mdash; Rhema English Gloss Polish</div>
<ul>
  <li><strong>Passive participles read naturally</strong> &mdash; Forms like γινωσκομένη now show "being known" instead of mechanical phrases like "having been come to know."</li>
  <li><strong>Interlinear nouns are cleaner</strong> &mdash; The verse grid now keeps nouns readable as letters, hearts, God, Spirit, glory, and tablets while the Parsing tab still carries the detailed case data.</li>
</ul>
<div class="un-version-label">v3.0.170 &mdash; 2 Corinthians 3 Rhema Audit</div>
<ul>
  <li><strong>2 Corinthians 3 glosses tightened</strong> &mdash; Critical Text forms like Ἀρχόμεθα now read from the middle-voice sense "we begin" instead of the active sense "we reign/rule."</li>
  <li><strong>Missing Critical Text tags patched</strong> &mdash; Variant-marked words such as commend, Moses, veil, and transform now resolve to the right lexicon entries when their Strong's number is absent.</li>
  <li><strong>Chapter vocabulary is clearer</strong> &mdash; Repeated words in 2 Corinthians 3 now surface as ministry, covenant, letter/written code, Spirit, glory, veil, Lord, Christ, and related context-aware glosses.</li>
</ul>
<div class="un-version-label">v3.0.169 &mdash; Rhema Interlinear Accuracy</div>
<ul>
  <li><strong>Interlinear glosses are safer</strong> &mdash; The word-by-word gloss now uses parsed lexical meaning first instead of raw sentence-alignment fragments, so 2 Corinthians 3:1 reads "we begin," "to commend," and "recommendation" instead of misleading nearby English words.</li>
  <li><strong>Pronouns are clearer</strong> &mdash; Common personal and reflexive forms now show "our," "your," "ourselves," and similar context-aware glosses instead of a generic dictionary form.</li>
</ul>
<div class="un-version-label">v3.0.168 &mdash; Rhema Lexicon Glosses</div>
<ul>
  <li><strong>The interlinear now speaks Rhema Lexicon</strong> &mdash; The English gloss under each Greek word comes from the measured lexicon: the actual rendering of that occurrence when known, otherwise the word's top measured sense. Glosses now wrap so the full text is always visible.</li>
  <li><strong>Calmer Definition tab</strong> &mdash; The source tags and "Why this definition?" walkthrough now sit behind one tap instead of crowding the panel. Nothing was removed.</li>
</ul>
<div class="un-version-label">v3.0.167 &mdash; Scripture vs Language Evidence</div>
<ul>
  <li><strong>Clear line between the Bible and language witnesses</strong> &mdash; Wherever classical authors (LSJ) or the Apostolic Fathers appear, the app now states plainly that they sit outside Scripture and only show how Greek speakers used a word. All measured senses come from the biblical text itself, and the Septuagint data covers only the 39 canonical Old Testament books.</li>
</ul>
<div class="un-version-label">v3.0.166 &mdash; Wider Greek &amp; Usage Patterns</div>
<ul>
  <li><strong>The lexicon now reads beyond the New Testament</strong> &mdash; 4,604 words carry their classical-Greek entry from Liddell-Scott-Jones, occurrence counts in the Apostolic Fathers show whether the next generation kept using a word, and a literature timeline (classical &middot; Septuagint &middot; NT &middot; Apostolic Fathers) appears in Range of Meaning.</li>
  <li><strong>Greek usage patterns</strong> &mdash; 354 well-attested words now show how their occurrences group by the Greek words around them, with no English in the loop &mdash; revealing range that a uniform translation can flatten (try &sigma;&alpha;&rho;&xi;).</li>
</ul>
<div class="un-version-label">v3.0.165 &mdash; Rhema Definition Accuracy</div>
<ul>
  <li><strong>Quick definitions are cleaner</strong> &mdash; Rhema now prefers lexicon-backed prose meanings over raw sentence fragments from translation alignment, so words like comfort no longer land on nearby English glue words like "any."</li>
  <li><strong>Parsing and Definition agree</strong> &mdash; The Parsing tab now shows the same modern Rhema quick definition, while still showing the exact parsed form underneath.</li>
</ul>
<div class="un-version-label">v3.0.164 &mdash; Note Sheet Fix</div>
<ul>
  <li><strong>Observation/interpretation sheet respects the notch</strong> &mdash; The title bar and close button no longer hide behind the status bar or Dynamic Island when adding a note in sandbox studies.</li>
</ul>
<div class="un-version-label">v3.0.163 &mdash; Deep Lexicon Prose</div>
<ul>
  <li><strong>Every Greek word now has a written entry</strong> &mdash; All 5,523 words carry a plain-English definition, an "About this word" article grounded in the measured evidence, an honesty note where the evidence is thin, and named sense labels in the Range of Meaning panel.</li>
</ul>
<div class="un-version-label">v3.0.162 &mdash; Answer-First Word Study</div>
<ul>
  <li><strong>The Definition tab now leads with the answer</strong> &mdash; Tap a word and the first thing you see is what it means in the verse you are reading, measured from how the Majority Standard Bible actually renders that occurrence: "Here: ‘miracles’ — a secondary sense (18%); most often ‘power’." The four classical lexicon entries are still there in full, now tucked behind a single "Full lexicon entries" expander so the screen stays calm.</li>
</ul>
<div class="un-version-label">v3.0.161 &mdash; Measured Range of Meaning</div>
<ul>
  <li><strong>Range of Meaning is now measured, not guessed</strong> &mdash; Tap Range of Meaning on any Greek word to see how the Majority Standard Bible actually renders it across every occurrence in the Byzantine text: each sense with counts, share, independent BSB agreement, lexicon corroboration, tappable citations, Septuagint usage with Hebrew counterparts, and a "Why this range?" walkthrough showing the full evidence trail. Data loads on demand in small pieces, so the app stays fast.</li>
</ul>
<div class="un-version-label">v3.0.160 &mdash; Official Scripture Notes</div>
<ul>
  <li><strong>BSB/MSB note data imported</strong> &mdash; Rhema reader notes now come from the official BSB/MSB USJ footnote data, filtered to Scripture citation and cross-reference notes instead of hand-built guesses.</li>
</ul>
<div class="un-version-label">v3.0.159 &mdash; Focused Scripture Notes</div>
<ul>
  <li><strong>Reader notes are now selective</strong> &mdash; Inline notes only appear on clear quotation, allusion, or prophecy-fulfillment verses, and the sheet now shows those Scripture-note links instead of every general cross-reference.</li>
</ul>
<div class="un-version-label">v3.0.158 &mdash; Scripture Note Trails</div>
<ul>
  <li><strong>Reader notes now behave like trails</strong> &mdash; English reader note links now open into the cross-reference breadcrumb trail instead of only jumping verses, and quoted/alluded Old Testament sources are surfaced ahead of general related references.</li>
</ul>
<div class="un-version-label">v3.0.157 &mdash; Rhema Reader Tool Polish</div>
<ul>
  <li><strong>Rhema tools tightened</strong> &mdash; Syntax now stays verse-only, full-chapter highlighting checks the whole chapter, English reader notes expose connected passages inline, and app updates no longer force a mid-session reload.</li>
</ul>
<div class="un-version-label">v3.0.156 &mdash; Rhema Reader Controls</div>
<ul>
  <li><strong>English translation selector added</strong> &mdash; The reader pill now switches directly between MSB and BSB, while full chapter/verse mode moved into the tool wheel for New Testament passages. Old Testament passages still show the LXX toggle so you can move between Hebrew and Septuagint Greek.</li>
</ul>
<div class="un-version-label">v3.0.155 &mdash; English-First Rhema &amp; Home Bookshelf</div>
<ul>
  <li><strong>Rhema opens as a plain-English reader</strong> &mdash; Rhema now starts on the full chapter in clean English, styled like a reading Bible, with a clear English / Greek switch in the header (Hebrew for Old Testament books). Tap any verse to select it before swapping into the original language.</li>
  <li><strong>References open the whole chapter</strong> &mdash; Picking a book or chapter always opens the full chapter, the verse pill jumps straight to a verse inside it, and verse jumps now land properly in view instead of hiding behind the top bar.</li>
  <li><strong>Your Studies is now a bookshelf</strong> &mdash; Studies appear as books in your chosen color and title, standing on a wooden shelf. Tap a book and it lifts off the shelf, opens, and the screen dives into the pages as your study session opens.</li>
  <li><strong>Shelf slides and books lean</strong> &mdash; All your studies fit on the shelf with horizontal scrolling, books lean playfully in the direction you slide, full study names always fit on the cover, and a small info tap shows each study&rsquo;s description.</li>
  <li><strong>Home header refreshed</strong> &mdash; Calendar and notifications moved up beside the greeting, and Rhema search is now a magnifier next to your name that spins open into a search bar with the keyboard ready.</li>
  <li><strong>Range of Meaning highlights upgraded</strong> &mdash; English highlights now recognize irregular forms like said, spoke, and went, avoid false matches, count distinct renderings, and load instantly even for the most common Greek words.</li>
  <li><strong>Quick Actions match your theme</strong> &mdash; The home shortcut tiles now follow your selected app color instead of fixed colors, and the Verse Structure button moved out of the home page (it remains available inside studies).</li>
</ul>
<div class="un-version-label">v3.0.152 &mdash; Clearer Range Highlights</div>
<ul>
  <li><strong>Range examples highlight English renderings more reliably</strong> &mdash; Rhema now matches likely translated words and phrases through punctuation and highlights the exact English text under each Greek example.</li>
  <li><strong>Rhema source tags cleaned up</strong> &mdash; Definition tags now use plain language and can be tapped for a quick explanation of what each source cue means.</li>
  <li><strong>Range of Meaning is smarter</strong> &mdash; Rhema now prioritizes varied usage examples and shows likely MSB/BSB English renderings for the selected Greek word inside each example.</li>
  <li><strong>Rhema definitions polished</strong> &mdash; Quick definitions now prefer clean modern English, show source confidence chips, explain why the meaning was chosen, and include English snippets in range examples.</li>
  <li><strong>Daily Praises now stay active for up to 21 days</strong> with a wider feed window so older active praises do not disappear early on busy feeds.</li>
  <li><strong>Attendees button added</strong> &mdash; Event creators and accepted attendees can now open a grouped RSVP list showing who is going, who declined, and who has not answered yet.</li>
</ul>
<div class="un-version-label">v3.0.143 &mdash; Event Invite Reliability</div>
<ul>
  <li><strong>Invite notifications stay actionable</strong> &mdash; Event invites now stay in the bell until the recipient answers through the commitment prompt.</li>
  <li><strong>Push taps open the commitment prompt</strong> &mdash; Event invite pushes now open the app directly into the Yep/No commitment check for that event.</li>
  <li><strong>Calendar day checks improved</strong> &mdash; Google Calendar day lookups now request less data and include events that overlap the day, including multi-day events.</li>
</ul>
<div class="un-version-label">v3.0.142 &mdash; Creator Commitment Check</div>
<ul>
  <li><strong>Create checks your calendar first</strong> &mdash; Event creators now get the same commitment prompt before the event is created, with that day&rsquo;s Google Calendar plans listed first.</li>
  <li><strong>Create wording cleaned up</strong> &mdash; New events now use Create/Creating wording, while edits use Update/Updating.</li>
</ul>
<div class="un-version-label">v3.0.141 &mdash; Invite Commitment Check</div>
<ul>
  <li><strong>Linked users are not re-prompted</strong> &mdash; Event details no longer ask Google-connected users, including hosts, to add events that already sync automatically.</li>
  <li><strong>Invite acceptance check</strong> &mdash; Accepting an invite now opens a quick commitment prompt that lists anything already on that user&rsquo;s Google Calendar for the event day, or confirms the day is open.</li>
</ul>
<div class="un-version-label">v3.0.140 &mdash; Calendar Duplicate Guard</div>
<ul>
  <li><strong>Duplicate Google events prevented</strong> &mdash; Event saves now run once at a time, and Google Calendar sync uses a stable event id so repeated syncs update the same calendar event.</li>
  <li><strong>Save button protected</strong> &mdash; The event Save button disables while saving so fast taps cannot create repeated app or Google Calendar events.</li>
</ul>
<div class="un-version-label">v3.0.139 &mdash; Event Time Picker &amp; Invite Layout</div>
<ul>
  <li><strong>Time wheels fixed</strong> &mdash; The first and last hour/minute values can now land in the highlighted picker row, and the AM/PM wheel scrolls correctly.</li>
  <li><strong>Event form reorganized</strong> &mdash; Reminders now sit above friend invites, invites have a select-all control, and the bottom of the friend list has more comfortable spacing.</li>
</ul>
<div class="un-version-label">v3.0.138 &mdash; Calendar Link &amp; Time Wheel Fixes</div>
<ul>
  <li><strong>Permanent Calendar link prompt</strong> &mdash; Users with the old local-only Google Calendar link are prompted once more so the new server-backed link can be saved permanently.</li>
  <li><strong>Apple-style time wheels</strong> &mdash; Event time now uses compact scroll wheels for hour, every minute, and AM/PM, with the centered value becoming the selected time.</li>
  <li><strong>Calendar sheet motion</strong> &mdash; Calendar sheets slide up and down, and the Home calendar button now sits directly beside the notification bell.</li>
</ul>
<div class="un-version-label">v3.0.137 &mdash; Server Google Calendar Sync</div>
<ul>
  <li><strong>One-time Calendar linking foundation</strong> &mdash; Google Calendar sync now links through Cloud Functions so accepted and created events can keep syncing after the app is closed and reopened.</li>
  <li><strong>Calendar token state secured</strong> &mdash; Long-term Calendar tokens are stored server-side only, and Profile checks the server before asking a linked user to reconnect.</li>
</ul>
<div class="un-version-label">v3.0.136 &mdash; Calendar Sync State &amp; Wheel Polish</div>
<ul>
  <li><strong>Google Calendar state stays visible</strong> &mdash; Profile now reads the saved linked state immediately, and accepted events only show the add-calendar prompt when the user is not linked.</li>
  <li><strong>Calendar controls tightened</strong> &mdash; The Home calendar icon sits closer to the bell, calendar sheets rise higher from the bottom, and the time picker looks and behaves more like a slide wheel.</li>
</ul>
<div class="un-version-label">v3.0.135 &mdash; Google Calendar Re-Link Prompt Fix</div>
<ul>
  <li><strong>Google Calendar stays linked</strong> &mdash; The calendar no longer re-prompts linked users on every reopen just because the short-lived Google access token needs a quiet refresh.</li>
  <li><strong>Sync refresh is quieter</strong> &mdash; Creating, accepting, and canceling events now try a silent Google token refresh first, then only ask for action when Google actually requires it.</li>
</ul>
<div class="un-version-label">v3.0.134 &mdash; Calendar Polish &amp; Event Notifications</div>
<ul>
  <li><strong>Calendar event sheets refined</strong> &mdash; Creating events now uses app-styled date and time pickers, friend invite chips, safer mobile sheet spacing, and a day-of reminder option.</li>
  <li><strong>Event notifications completed</strong> &mdash; Calendar invites, updates, reminders, accepts, declines, and cancellations now have push wording and can open the calendar directly.</li>
  <li><strong>Calendar rules tightened</strong> &mdash; Event creators keep control of event details while invitees are limited to RSVP and calendar-sync state updates.</li>
</ul>
<div class="un-version-label">v3.0.127 &mdash; Abbott-Smith Headword Guard</div>
<ul>
  <li><strong>Abbott-Smith headwords checked</strong> &mdash; Abbott-Smith entries now verify the Greek headword against the selected lemma before showing, preventing unrelated Greek words from appearing under the wrong word.</li>
  <li><strong>Be-state quick definitions cleaned up</strong> &mdash; Glosses that begin with "am/is/be" now read as normal English states, so "he / she is hidden" does not turn into broken wording.</li>
</ul>
<div class="un-version-label">v3.0.126 &mdash; Quick Definition Accuracy Fixes</div>
<ul>
  <li><strong>More irregular verbs</strong> &mdash; Added ~12 additional irregular verb forms including "hide → hidden / hid", so glosses like κρυβῆναι now read "to be hidden" instead of "to be hided".</li>
  <li><strong>Verb -ing / -ed doubling fixed</strong> &mdash; Consonant doubling now only applies to single-syllable words, so multi-syllable verb bases like "enter", "suffer", "render" no longer produce "enterring" or "sufferred".</li>
</ul>
<div class="un-version-label">v3.0.125 &mdash; Natural English Quick Definitions</div>
<ul>
  <li><strong>Tense-aware verb glosses</strong> &mdash; Quick definitions now reflect the actual tense of the Greek form: aorist shows simple past ("they remembered"), imperfect shows ongoing past ("they were remembering"), future shows "will", perfect shows "have/has remembered", pluperfect shows "had remembered".</li>
  <li><strong>Passive voice fixed</strong> &mdash; Passive forms now read naturally: "they are remembered" (present), "they were remembered" (aorist), "they will be remembered" (future), "they have been remembered" (perfect) — not the old broken "they be remember".</li>
  <li><strong>Irregular verbs</strong> &mdash; Common NT verbs now use correct English forms: "they knew", "he saw / he has seen", "they spoke / they have spoken", "they went", "they gave / having given", etc.</li>
  <li><strong>Better -ing forms</strong> &mdash; Consonant doubling now correct: "running", "sitting", "beginning".</li>
</ul>
<div class="un-version-label">v3.0.124 &mdash; Rhema Range Label Cleanup</div>
<ul>
  <li><strong>Range labels cleaned up</strong> &mdash; Legacy Strong's/KJV markers like "X" are now removed from Range of Meaning chips so labels read like normal meanings.</li>
</ul>
<div class="un-version-label">v3.0.120 &mdash; Structure Live Phrase Drag</div>
<ul>
  <li><strong>Non-first-word drags now lift immediately</strong> &mdash; Holding any word creates a live movable phrase for that word and everything after it, without re-rendering the touched word out from under your finger.</li>
  <li><strong>Free horizontal placement restored</strong> &mdash; Phrases can still be moved far left or right when you want that extra canvas space.</li>
</ul>
<div class="un-version-label">v3.0.117 &mdash; Structure Study Flow Fixes</div>
<ul>
  <li><strong>Structure drag is smoother</strong> &mdash; Long-pressing a word now lifts the following phrase and immediately keeps dragging from the same finger, with better tolerance for quick movement.</li>
  <li><strong>Study structured verses</strong> &mdash; Study Rhema now has a Structured Verses tab, plus study-local structure creation and a Structure save button for sending layouts into one or more studies.</li>
  <li><strong>Rhema selector repaired</strong> &mdash; The main Rhema book picker now owns its search sheet and no longer conflicts with the cross-reference book selector.</li>
</ul>
<div class="un-version-label">v3.0.116 &mdash; Structure Flow Tools</div>
<ul>
  <li><strong>Saved structures can now be deleted</strong> &mdash; The Saved Structures cabinet includes a delete control for removing old layouts from this device.</li>
  <li><strong>Structure dragging feels quicker</strong> &mdash; Holding a word now splits and lifts the whole following phrase faster, with less jump when the phrase starts moving.</li>
  <li><strong>Multi-verse structure layout fixed</strong> &mdash; Verse groups now populate top-to-bottom with their verse number before the first word instead of spreading horizontally or overlapping.</li>
</ul>
<div class="un-version-label">v3.0.115 &mdash; Graceful API Limit Handling</div>
<ul>
  <li><strong>No broken experience when API limit is reached</strong> &mdash; If the monthly api.bible quota is exhausted, the app automatically switches to MSB, grays out the NIV/NKJV/NASB chips, and shows a clear banner explaining the situation and when access resets.</li>
  <li><strong>Cached verses still work</strong> &mdash; Any NIV/NKJV/NASB verse already stored on the device loads instantly even when the limit is active.</li>
  <li><strong>Auto-resets next month</strong> &mdash; The limit flag clears on the 1st of the following month when the api.bible quota renews.</li>
</ul>
<div class="un-version-label">v3.0.114 &mdash; Chapter-Level Verse Prefetch</div>
<ul>
  <li><strong>Whole chapter cached on first read</strong> &mdash; The first time any verse from a chapter is opened in NIV, NKJV, or NASB, the entire chapter is silently fetched in the background (5 verses at a time). Every subsequent read from that chapter costs zero API calls and is instant.</li>
  <li><strong>Chapter cache persists across sessions</strong> &mdash; Once a chapter is fully cached it is marked in localStorage so it is never re-fetched, even after the app is restarted.</li>
</ul>
<div class="un-version-label">v3.0.113 &mdash; Smoother Drag &amp; Offline Verse Cache</div>
<ul>
  <li><strong>Smooth drag with lift animation</strong> &mdash; Dragging structure segments now uses <code>requestAnimationFrame</code> throttling and a cached DOM reference, eliminating slip and lag. A scale + shadow lift effect confirms you're dragging.</li>
  <li><strong>No more stuck drags</strong> &mdash; Added <code>touchcancel</code> handling so drags always release cleanly when iOS interrupts (notifications, app-switch, etc.).</li>
  <li><strong>Better long-press feel</strong> &mdash; Increased threshold to 350ms, improved scroll-vs-drag detection, and added a subtle pulse animation when a split is triggered.</li>
  <li><strong>Edit mode visual hint</strong> &mdash; Segments show a faint dashed border in edit mode so it&apos;s clear which elements can be moved.</li>
  <li><strong>Verse text cached to device</strong> &mdash; NIV / NKJV / NASB verses are now persisted in localStorage after the first fetch. Switching the same verse again is instant with zero API calls.</li>
  <li><strong>Bible IDs cached to device</strong> &mdash; The api.bible version lookup is also stored locally, so the app no longer makes that network call on every launch.</li>
</ul>
<div class="un-version-label">v3.0.112 &mdash; Structure Background Fix</div>
<ul>
  <li><strong>Solid theme background</strong> &mdash; Fixed the root cause of the see-through structure workspace: the CSS variable <code>--bg-color</code> was never defined in this app's theme system, making every structure surface transparent. All structure elements now use <code>--primary-color</code> (and <code>--card-color</code> for inputs), which correctly adapts to the user's selected theme.</li>
  <li><strong>No more home-screen flash</strong> &mdash; Removed the <code>visibility:hidden</code> approach that was briefly exposing the home screen during the slide-up animation. The workspace at z-index 9990 with a solid background covers everything correctly without hiding the VS modal.</li>
</ul>
<div class="un-version-label">v3.0.111 &mdash; Structure True Isolation</div>
<ul>
  <li><strong>VS screen hidden while structure is open</strong> &mdash; The Verse Structure modal is now fully hidden (not just covered) when the structure workspace opens, eliminating all overlap and bleed-through.</li>
  <li><strong>Z-index raised to 9990+</strong> &mdash; Structure workspace and its sheets now sit above every other layer in the app.</li>
  <li><strong>inset shorthand replaced</strong> &mdash; Explicit top/left/right/bottom for broader browser compatibility.</li>
</ul>
<div class="un-version-label">v3.0.110 &mdash; Structure Isolation Fix</div>
<ul>
  <li><strong>Fully isolated canvas</strong> &mdash; Structure workspace now starts as a hidden layer and only enters the rendering stack when opened, preventing any bleed-through from the Verse Structure screen beneath it.</li>
  <li><strong>Larger verse text</strong> &mdash; Words on the canvas are rendered at a larger, more readable size.</li>
  <li><strong>Scroll isolation</strong> &mdash; Scrolling the canvas no longer propagates to the screen behind it.</li>
</ul>
<div class="un-version-label">v3.0.109 &mdash; Structure Polish</div>
<ul>
  <li><strong>Safe area fixed</strong> &mdash; The structure workspace header now sits below the Dynamic Island / notch on every iPhone model; bottom canvas padding respects the home indicator.</li>
  <li><strong>Borderless phrases</strong> &mdash; Segment cards no longer have a border or box shadow — words float cleanly on the blank canvas.</li>
  <li><strong>Name your structures</strong> &mdash; Each time you press Open Structure a brand-new entry is created; a name field in the picker lets you label it so it&apos;s easy to find later.</li>
  <li><strong>Dedicated blank canvas</strong> &mdash; The workspace is a proper full-screen page above Verse Structure with no overlapping content.</li>
</ul>
<div class="un-version-label">v3.0.108 &mdash; Structure Fixes &amp; Saved Structures</div>
<ul>
  <li><strong>Structure overlay fixed</strong> &mdash; The workspace and passage picker now appear correctly above the Verse Structure screen instead of behind it or on the home screen.</li>
  <li><strong>Saved Structures browser</strong> &mdash; A folder button next to the tool wand lists all saved structure layouts; tap any entry to open and edit it directly.</li>
  <li><strong>Cabinet badge</strong> &mdash; The folder button shows a dot indicator when there are saved structures.</li>
</ul>
<div class="un-version-label">v3.0.107 &mdash; Structure Workspace</div>
<ul>
  <li><strong>Structure tool added</strong> &mdash; A new Structure item in the VS tool wheel opens a free-canvas workspace where you can spatially arrange verse words into custom segments.</li>
  <li><strong>Long-press to split</strong> &mdash; In Edit Mode, hold any word for 0.3 s to break it off as a new draggable segment; drag it anywhere on the canvas.</li>
  <li><strong>Undo, redo, reset, save</strong> &mdash; Full edit history with undo/redo; reset restores the default layout; save persists to localStorage and Firebase.</li>
  <li><strong>Cross-ref translation fix</strong> &mdash; Verse snippets in cross-reference lists now update to the selected translation (NIV/NKJV/NASB) instead of always showing MSB.</li>
  <li><strong>Translation toggle fit fix</strong> &mdash; All five version chips (MSB/BSB/NIV/NKJV/NASB) now fit inside the rounded toggle container without overflowing.</li>
</ul>
<div class="un-version-label">v3.0.106 &mdash; Verse Structure</div>
<ul>
  <li><strong>Verse Structure added</strong> &mdash; A new quick action on the Home screen lets you read any verse in NIV, NKJV, NASB, MSB, or BSB using api.bible for the licensed translations.</li>
  <li><strong>Tool wand wheel</strong> &mdash; Cross-Ref, Highlight, Full Chapter, and Structure live in an animated radial wheel in the header, matching Rhema's wand button.</li>
  <li><strong>Combined reference pill + range selector</strong> &mdash; Book, chapter, and verse are shown in one pill; a range button lets you select a verse span like 5–12.</li>
  <li><strong>Full Chapter mode</strong> &mdash; Tap the Chapter wheel item to load all verses at once; prev/next navigates chapter-by-chapter.</li>
  <li><strong>Cross-ref fix</strong> &mdash; Cross-references now open above the VS modal, and closing returns to VS instead of Rhema.</li>
  <li><strong>All 5 translations in cross-ref</strong> &mdash; NIV, NKJV, and NASB chips appear in the cross-reference toggle when opened from Verse Structure.</li>
  <li><strong>Matches Home theme</strong> &mdash; The Verse Structure tile adopts your accent color when Match Home Theme is on.</li>
</ul>
<div class="un-version-label">v3.0.105 &mdash; Friend Praise Prompt Fix</div>
<ul>
  <li><strong>Friend names fixed in Praises</strong> &mdash; Friend encouragement prompts now use the selected friend's actual name instead of the placeholder text.</li>
  <li><strong>Prompt logic tightened</strong> &mdash; Manual friend prompts and weekly friend reminders now use the same friend-specific wording path.</li>
</ul>
<div class="un-version-label">v3.0.104 &mdash; English Rhema Highlighting</div>
<ul>
  <li><strong>English highlighting added</strong> &mdash; The Rhema highlighter now works in MSB and BSB by tagging English parts of speech with winkNLP.</li>
  <li><strong>Greek highlighting preserved</strong> &mdash; Greek and Hebrew highlighting still use the existing morphology data path.</li>
  <li><strong>Lightweight loading</strong> &mdash; The English NLP model loads only when the English view and highlight tool need it.</li>
</ul>
<div class="un-version-label">v3.0.103 &mdash; Home Theme Match & Rhema Selector</div>
<ul>
  <li><strong>Theme names made readable</strong> &mdash; Color wheel tiles now wrap and resize labels so names fit inside the boxes.</li>
  <li><strong>Match Home Theme added</strong> &mdash; Appearance settings can now apply the current theme to Home quick actions and study cards.</li>
  <li><strong>Rhema chapter selection simplified</strong> &mdash; The book picker now flows into a chapter grid, and the main pill displays references like Psalm 118.</li>
  <li><strong>Rhema hint text removed</strong> &mdash; The bottom tap/swipe helper copy is gone for a cleaner reader.</li>
</ul>
<div class="un-version-label">v3.0.102 &mdash; Theme Wheel Refresh</div>
<ul>
  <li><strong>Theme selector cleaned up</strong> &mdash; Profile settings now groups themes into compact color-family wheels instead of one long stacked list.</li>
  <li><strong>15 vibrant presets added</strong> &mdash; New bright blue, green, red, violet, yellow, orange, and candy-color themes expand the app's style range.</li>
  <li><strong>Night and high contrast preserved</strong> &mdash; Dark Mode and High Contrast continue to work with the updated selector.</li>
</ul>
<div class="un-version-label">v3.0.101 &mdash; Habit Reminder Completion Check</div>
<ul>
  <li><strong>Completed habits stay quiet</strong> &mdash; Habit reminders now check today's habit entry and skip sending if that habit is already completed for the user's local day.</li>
  <li><strong>Habit reminder token cleanup</strong> &mdash; Habit reminders now use the same stale-token pruning path as the other push reminders.</li>
</ul>
<div class="un-version-label">v3.0.100 &mdash; Reminder Deploy Compatibility</div>
<ul>
  <li><strong>Reminder deployment fixed</strong> &mdash; Scheduled reminder functions stay on their existing generation so Firebase can deploy them safely while keeping the reliability and cost fixes.</li>
</ul>
<div class="un-version-label">v3.0.99 &mdash; Reminder Reliability & Firebase Efficiency</div>
<ul>
  <li><strong>Reminder sender hardened</strong> &mdash; Study and Praise reminders now clean up failed push tokens instead of retrying stale devices.</li>
  <li><strong>Push tokens cleaned up</strong> &mdash; Failed sends now prune stale FCM tokens so reminders do not keep retrying dead devices.</li>
  <li><strong>Habit reads reduced</strong> &mdash; Habit entry listeners now start when Habits is opened instead of on every sign-in.</li>
  <li><strong>FCM writes reduced</strong> &mdash; Existing push tokens are re-synced at most daily unless the browser receives a new token.</li>
</ul>
<div class="un-version-label">v3.0.98 &mdash; Rhema Search Polish</div>
<ul>
  <li><strong>Search result verse landing hardened</strong> &mdash; Opening a Home Rhema result now re-scrolls the visible chapter view to the selected verse after render.</li>
  <li><strong>Home header spacing improved</strong> &mdash; The greeting name is larger and the Rhema widget has more breathing room below it.</li>
  <li><strong>Search bar controls refined</strong> &mdash; Placeholder text fits better on mobile, and the clear button appears only after typing.</li>
  <li><strong>Rhema chapter pill fixed</strong> &mdash; The chapter selector now shows labels like Ch. 3 without collapsing into C...</li>
</ul>
<div class="un-version-label">v3.0.97 &mdash; Home Search Upgrade</div>
<ul>
  <li><strong>Verse of the day removed from Home</strong> &mdash; The Rhema and study tools now move up naturally into that space.</li>
  <li><strong>Rhema search redesigned</strong> &mdash; The Home search bar now uses a cleaner single-surface style with a stronger focus state.</li>
  <li><strong>Search intelligence expanded</strong> &mdash; More story, theme, synonym, typo, and reference patterns now boost the best in-app Rhema result.</li>
</ul>
<div class="un-version-label">v3.0.96 &mdash; Sleeker Home Layout</div>
<ul>
  <li><strong>Rhema search bar slimmed down</strong> &mdash; The Home search now uses a cleaner modern pill treatment with tighter result rows.</li>
  <li><strong>Study boxes made shorter</strong> &mdash; Home study cards, the current Rhema card, and the new-study tile now use less vertical space.</li>
</ul>
<div class="un-version-label">v3.0.95 &mdash; Smarter Rhema Search</div>
<ul>
  <li><strong>Rhema results scroll to the verse</strong> &mdash; Home search results now open the full chapter and scroll the visible MSB chapter view to the selected verse.</li>
  <li><strong>Old Testament story search improved</strong> &mdash; Rough searches for stories like Shadrach, Meshach, and Abednego in the fiery furnace are recognized, including common misspellings.</li>
  <li><strong>Typo tolerance added</strong> &mdash; Rhema search now gives close spelling matches a score boost instead of requiring every important word to be exact.</li>
</ul>
<div class="un-version-label">v3.0.94 &mdash; Home Rhema Search</div>
<ul>
  <li><strong>Home Rhema thought search added</strong> &mdash; Search natural phrases from Home and jump straight into Rhema full-chapter MSB view.</li>
  <li><strong>Home study cards tightened</strong> &mdash; Study boxes and Quick Actions are slightly smaller so the Home page is easier to scan.</li>
</ul>
<div class="un-version-label">v3.0.93 &mdash; Settings Controls Restore</div>
<ul>
  <li><strong>Settings controls restored</strong> &mdash; Appearance, Lesson Mode, Data &amp; Progress, and Account cards are prevented from collapsing inside the mobile settings scroller.</li>
  <li><strong>Lesson nav is tappable again</strong> &mdash; Lesson and settings top bars now respect the phone safe area, keeping back and info buttons below the status bar.</li>
</ul>
<div class="un-version-label">v3.0.92 &mdash; Mobile Scroll Shell Repair</div>
<ul>
  <li><strong>Profile settings fully scroll again</strong> &mdash; The settings page now hides the global app header while open, owns the full mobile viewport, starts at the top, and keeps the Home Background, Lesson Mode, Data &amp; Progress, and Account controls reachable.</li>
  <li><strong>Lesson screens scroll correctly</strong> &mdash; Basic lessons now use the active lesson itself as the scroll container, matching Advanced and Verb lessons, so long lesson pages move with one finger instead of locking up.</li>
  <li><strong>Verb lessons refreshed</strong> &mdash; Basic and Advanced Verb lessons reset to the top when opened and are cache-busted with this release.</li>
</ul>
<div class="un-version-label">v3.0.91 &mdash; Mobile Settings Scroll Fix</div>
<ul>
  <li><strong>Mobile PWA settings scroll fixed</strong> &mdash; Profile settings and theme rows now use a dedicated vertical scroll container with Android-friendly one-finger panning, so the settings screen no longer locks up or requires two fingers to move.</li>
  <li><strong>Settings taps restored</strong> &mdash; Theme rows, settings rows, and the profile settings entry now cooperate with scrolling while staying easy to press.</li>
</ul>
<div class="un-version-label">v3.0.89 &mdash; Scroll Stability Restored</div>
<ul>
  <li><strong>Lesson &amp; settings scroll restored</strong> — Reverted an earlier experimental Android scroll fix (v3.0.87) that caused lessons and certain screens to be completely unscrollable. Screens now scroll the same way they did in v3.0.86.</li>
</ul>
<div class="un-version-label">v3.0.86 &mdash; Habit Notes History, Sandbox Occurrences &amp; Android Scroll</div>
<ul>
  <li><strong>Habit note history button</strong> — Each of your habits now has an "All Notes" button in the pill row. Tap it to see every note you've ever saved for that habit, newest first, with the date alongside each one — no need to scroll through the calendar day by day.</li>
  <li><strong>Friend habit notes button</strong> — Friend habit cards now have a "Notes" button that shows the full entry history for that habit: status icon, date, and any note they left — all in one scrollable view.</li>
  <li><strong>Rhema sandbox word log occurrences fixed</strong> — Tapping a book in the Occurrences tab of the sandbox word sheet now correctly shows the verse list inside that sheet. The back button and verse navigation both work as expected.</li>
  <li><strong>Android one-finger scroll fixed</strong> — Settings and all lesson screens (Basic Greek, Advanced, Verbs) now scroll properly with a single finger on Android. Users no longer need to tap-hold then drag with a second finger.</li>
</ul>
<div class="un-version-label">v3.0.85 &mdash; Exact Form Search Restore</div>
<ul>
  <li><strong>Exact-form search restored</strong> with Unicode-safe Greek detection while keeping separate accent-form results and the iota-subscript dative fix.</li>
</ul>
<div class="un-version-label">v3.0.82 &mdash; Rhema Hebrew Polish</div>
<ul>
  <li><strong>Hebrew OT is clearer</strong> with English word glosses and simpler Hebrew parsing explanations.</li>
  <li><strong>Greek form search is sharper</strong> and now preserves iota subscript for exact-form matching.</li>
</ul>
<div class="un-version-label">v3.0.81 &mdash; Rhema Hebrew OT</div>
<ul>
  <li><strong>Hebrew OT layer added</strong> so Genesis through Malachi now default to OSHB/MorphHB Hebrew with tappable words.</li>
  <li><strong>LXX toolbar mode added</strong> as an Old Testament-only Septuagint Greek swap without changing New Testament Greek behavior.</li>
</ul>
<div class="un-version-label">v3.0.80 &mdash; Rhema Noun Endings &amp; PWA Badge</div>
<ul>
  <li><strong>PWA notification badge added</strong> so supported installed apps mirror the in-app unread bell count.</li>
  <li><strong>Rhema form-ending hints now stay noun-only</strong> so verbs and other words no longer show noun case-ending breakdowns.</li>
  <li><strong>Noun ending logic improved</strong> with 1st, 2nd, and common 3rd declension endings, including ambiguous endings resolved from the word's parsed case, number, and gender.</li>
</ul>
<div class="un-version-label">v3.0.79 &mdash; Rhema Full-Word Inflected Glosses</div>
<ul>
  <li><strong>Every Greek word now shows its inflected English form</strong> — nouns, adjectives, pronouns, and articles all receive case-based English glosses (e.g. "of God" for a genitive, "to/for God" for a dative) in addition to the verb forms added in 3.0.78.</li>
  <li><strong>Parsing tab shows the inflected English gloss for all words</strong> — tap any word and the Parsing tab opens with the context-appropriate English translation at the top, not just verbs.</li>
  <li><strong>Quick Definition reflects the inflected meaning for all words</strong> in the Definition tab.</li>
</ul>
<div class="un-version-label">v3.0.78 &mdash; Rhema Inflected Glosses</div>
<ul>
  <li><strong>Inline glosses now show the inflected English form</strong> — Greek verbs display the conjugated translation beneath them (e.g. "I love", "you all love", "to love", "loving") instead of the bare lexical word.</li>
  <li><strong>Parsing tab shows inflected English</strong> — The word sheet's Parsing tab now opens with the inflected English gloss at the top so you can immediately see what the parsed form means in context.</li>
  <li><strong>Quick Definition reflects the inflected form</strong> — The Definition tab's Quick Definition now shows the inflected translation for verbs rather than the lexical entry.</li>
</ul>
<div class="un-version-label">v3.0.77 &mdash; Habit Encouragement Lockout</div>
<ul>
  <li><strong>Friend habit encouragements now send</strong> a habit-specific notification when pressed.</li>
  <li><strong>Encourage buttons animate and lock for the day</strong> so each friend habit can only be encouraged once until midnight.</li>
  <li><strong>Habit Builder nav behavior refined</strong> so the bottom dock still auto-collapses after 3 seconds, but scrolling habits no longer forces it closed.</li>
</ul>
<div class="un-version-label">v3.0.76 &mdash; Friends Habits Layout Fix</div>
<ul>
  <li><strong>Friends habit cards fixed</strong> — Cards in the Friends tab now fit properly within the scrollable view with even margins on both sides instead of hanging off the right edge of the screen.</li>
</ul>
<div class="un-version-label">v3.0.75 &mdash; Encourage &amp; Rhema Nav</div>
<ul>
  <li><strong>Encourage button added</strong> — Tap the heart button on any friend's habit card to send them an encouraging push notification to keep their habit going.</li>
  <li><strong>Rhema added to mobile nav</strong> — Rhema (LXX) is now a direct bottom nav item on mobile for quicker access.</li>
</ul>
<div class="un-version-label">v3.0.74 &mdash; Rhema OT Restore &amp; Offline Fix</div>
<ul>
  <li><strong>Old Testament restored in Rhema</strong> — The full Septuagint (39 OT books, all chapters and verses) is now reliably available in the book picker alongside the New Testament.</li>
  <li><strong>Offline Rhema fixed</strong> — All Greek text bundles (LXX, NT, Majority, Critical, lexicons, cross references) are now pre-cached so Rhema works completely offline after one online session. Previously a service worker update could wipe the LXX and leave the OT inaccessible until the next online session.</li>
  <li><strong>Data caching decoupled from app version</strong> — Rhema data files now use pinned data version numbers, so routine app updates no longer force a 50 MB re-download of all Bible data.</li>
  <li><strong>Critical/Majority text variant toast improved</strong> — Tapping the text mode tool while reading an OT passage now shows a clear explanation of which text tradition applies and why (LXX is used for OT regardless of mode; Critical vs. Majority only affects NT).</li>
</ul>
<div class="un-version-label">v3.0.73 &mdash; Desktop Rhema Foundation</div>
<ul>
  <li><strong>Desktop study desk added</strong> for wide screens with a Rhema-first layout, side navigation, and study-tool cards.</li>
  <li><strong>Desktop Rhema workspace styled</strong> with a larger PC-friendly study surface while mobile stays unchanged.</li>
  <li><strong>Mobile companion tools clarified</strong> so Praises, Community, and Habit Builder remain available but secondary on desktop.</li>
</ul>
<div class="un-version-label">v3.0.70 &mdash; Habit Builder Momentum</div>
<ul>
  <li><strong>Habit weekly progress added</strong> with a last-7-days strip and progress bar on every habit.</li>
  <li><strong>Daily habit notes added</strong> so each habit can keep a short reflection for today.</li>
  <li><strong>Yesterday catch-up added</strong> for quickly marking a missed previous day complete.</li>
</ul>
<div class="un-version-label">v3.0.69 &mdash; Home Actions and Nav Fix</div>
<ul>
  <li><strong>Quick Action icons refined</strong> to match the softer rounded-square style on the Home screen.</li>
  <li><strong>Home nav collapse fixed</strong> so the dock collapses on first app load without needing to switch tabs.</li>
</ul>
<div class="un-version-label">v3.0.68 &mdash; Home Action Polish</div>
<ul>
  <li><strong>Home action buttons refreshed</strong> with distinct colors and matching icons for Habits, Vocab, Translate, and Test.</li>
</ul>
<div class="un-version-label">v3.0.67 &mdash; Habit Builder Calendar</div>
<ul>
  <li><strong>Full habit calendars added</strong> so every habit shows completed and missed days, including imported HabitShare history.</li>
  <li><strong>Accountability partners added</strong> with friend notifications when a habit is created or completed for the day.</li>
  <li><strong>Habit settings expanded</strong> with CSV import, edit, delete, friend updates, and streak XP milestones.</li>
</ul>
<div class="un-version-label">v3.0.66 &mdash; Habits Foundation</div>
<ul>
  <li><strong>Habits added</strong> with manual habit creation, daily check-ins, completion totals, and streak stats.</li>
  <li><strong>HabitShare CSV import added</strong> for exports with Habit, Date, Status, and Comment columns so existing habit history can move into Disciple Builder.</li>
</ul>
<div class="un-version-label">v3.0.65 &mdash; App Icon Polish</div>
<ul>
  <li><strong>Disciple Builder icon sizes added</strong> for iOS and PWA installs so the app icon fills the mask cleanly without exposed white edging.</li>
</ul>
<div class="un-version-label">v3.0.64 &mdash; Launch Screen Polish</div>
<ul>
  <li><strong>Loading bar moved up</strong> so it sits under the Disciple Builder mark instead of near the bottom edge.</li>
</ul>
<div class="un-version-label">v3.0.63 &mdash; Disciple Builder Rebrand</div>
<ul>
  <li><strong>Disciple Builder branding added</strong> across the app shell, install metadata, launch screen, auth screen, and onboarding language.</li>
  <li><strong>New PWA icon and launch artwork wired in</strong> using the supplied Disciple Builder assets.</li>
  <li><strong>App purpose refreshed</strong> around studying deeper, encouraging others, accountability, and growing together in the knowledge of God.</li>
</ul>
<div class="un-version-label">v3.0.62 &mdash; Styles Rollback</div>
<ul>
  <li><strong>Visual Styles rolled back</strong> for now while keeping the Home study cards and quick actions polish.</li>
  <li><strong>Home nav behavior kept</strong> so scrolling no longer forces the collapsed navbar closed.</li>
</ul>
<div class="un-version-label">v3.0.60 &mdash; Home Screen Polish</div>
<ul>
  <li><strong>Study cards improved</strong> with member avatar stacks above the member count.</li>
  <li><strong>Quick actions redesigned</strong> as four compact circular launch buttons.</li>
  <li><strong>Home nav collapse added</strong> with a centered compact dock that expands on tap.</li>
</ul>
<div class="un-version-label">v3.0.59 &mdash; Praise Prompt + Coach Polish</div>
<ul>
  <li><strong>Praise prompts refreshed</strong> with worship-focused and ordinary daily-life prompts.</li>
  <li><strong>Coach placement improved</strong> so the text card avoids covering the highlighted element.</li>
  <li><strong>Verse cards polished</strong> with fixed presentation sizing plus more fonts and backgrounds.</li>
</ul>
<div class="un-version-label">v3.0.58 &mdash; Praise Photo Upload Fix</div>
<ul>
  <li><strong>Praise photo uploads fixed</strong> by keeping optimized images under the Firebase Storage rule limit.</li>
  <li><strong>Praises settings info button moved</strong> so it no longer sits underneath the modal close button.</li>
</ul>
<div class="un-version-label">v3.0.57 &mdash; Praises Posting + Streak Fix</div>
<ul>
  <li><strong>Praises posting hardened</strong> so the composer waits for Firebase, resets cleanly after errors, and no longer gets tangled with the first-open coach.</li>
  <li><strong>Praise streak added</strong> on the Praises page and Profile, separate from the daily app-open streak.</li>
</ul>
<div class="un-version-label">v3.0.56 &mdash; Daily Praises Rename</div>
<ul>
  <li><strong>Daily Mercies is now Daily Praises</strong> across the bottom nav, feed, composer, journal, settings, and push notification wording.</li>
  <li><strong>Praises coach added</strong> with a first-open walkthrough and a replay option in Profile &rarr; Coach Tours.</li>
</ul>
<div class="un-version-label">v3.0.15 &mdash; Final Visual Polish</div>
<ul>
  <li><strong>Lesson card contrast, background thumbnails, and active nav icons polished</strong> for cleaner light-theme readability and selection feedback.</li>
</ul>
<div class="un-version-label">v3.0.14 &mdash; PWA Home Nav Anchor Fix</div>
<ul>
  <li><strong>Installed app Home nav fixed</strong> by removing the remaining Home-only fixed viewport rules that changed the nav anchor in iOS PWA mode.</li>
</ul>
<div class="un-version-label">v3.0.13 &mdash; Home Nav Position Fix</div>
<ul>
  <li><strong>Home tab nav placement fixed</strong> by removing the Home-only viewport state so the bottom nav uses the same position as Profile and Community.</li>
</ul>
<div class="un-version-label">v3.0.12 &mdash; PWA Cache Refresh</div>
<ul>
  <li><strong>Installed app refresh fixed</strong> so the PWA updates its cached Home and nav styling instead of keeping an older build.</li>
</ul>
<div class="un-version-label">v3.0.8 &mdash; Home + Nav Polish</div>
<ul>
  <li><strong>Home background images now fill the full Home screen</strong> without clipped scroll-layer bars when returning home.</li>
  <li><strong>Bottom navigation visually refined</strong> into a theme-aware floating glass pill with a sculpted active tab bump.</li>
  <li><strong>Basic lesson buttons improved</strong> with stronger text contrast on light themes.</li>
</ul>
<div class="un-version-label">v3.0.7 &mdash; Onboarding + Background Fix</div>
<ul>
  <li><strong>Welcome modal timing fixed</strong> so it cannot open until the first app coach onboarding is completed.</li>
  <li><strong>Home background selector wired directly to image assets</strong> so the selected artwork appears behind Home instead of only decorative CSS shapes.</li>
</ul>
<div class="un-version-label">v3.0.6 &mdash; Onboarding + Background Fix</div>
<ul class="un-list">
  <li><strong>Welcome modal timing fixed</strong> so it waits until the first coach tour is finished instead of covering coach spotlights.</li>
  <li><strong>Home background images strengthened</strong> so the generated artwork shows instead of the older fallback shapes.</li>
</ul>
<div class="un-version-label">v3.0.5 &mdash; Home Background Art</div>
<ul class="un-list">
  <li><strong>Generated Home background images added</strong> for the Change Home Background options while keeping your selected theme in control of the UI.</li>
  <li><strong>Background images optimized</strong> so the Home screen can feel more immersive without making the app heavy.</li>
</ul>
<div class="un-version-label">v3.0.4 &mdash; Home Background Mood</div>
<ul class="un-list">
  <li><strong>Home customization refined</strong> into a lightweight Change Home Background selector that keeps the app theme fully in control.</li>
  <li><strong>Background art softened</strong> so it feels like ambient scenery behind the Home UI instead of a full illustrated theme.</li>
</ul>
<div class="un-version-label">v3.0.3 &mdash; Home Backgrounds</div>
<ul class="un-list">
  <li><strong>Custom Home Backgrounds added</strong> so the Home screen can have a soft decorative scene without changing your theme colors.</li>
  <li><strong>Bottom navigation refined</strong> with a clearer active bubble/divot and filled selected icon.</li>
</ul>
<div class="un-version-label">v3.0.2 &mdash; Floating Navigation Polish</div>
<ul class="un-list">
  <li><strong>Bottom navigation refreshed</strong> with a softer floating glass style and clearer active icon state.</li>
</ul>
<div class="un-version-label">v3.0.1 &mdash; Auth-Safe Coach Launch</div>
<ul class="un-list">
  <li><strong>Welcome coach timing fixed</strong> so it cannot launch over the account creation or sign-in screen.</li>
  <li><strong>The first coach now waits for confirmed auth</strong> and only runs after a real account creation or sign-in flow.</li>
</ul>
<div class="un-version-label">v3.0.0 &mdash; First Official Ready-To-Use Release</div>
<ul class="un-list">
  <li><strong>Disciple Builder foundation is ready</strong> with lessons, drills, Rhema, Study Rhema, Cross References, Trails, syntax help, lexicons, achievements, coach tours, and profile tools all working together.</li>
  <li><strong>This is the big refinement release</strong>: cleaner onboarding, steadier coach tours, source transparency, stronger lesson navigation, and a more polished app feel.</li>
  <li><strong>Boat loads of features, but still calm</strong>: the goal is a study app that feels deep without feeling like a cockpit full of mystery switches.</li>
</ul>
<div class="un-version-label">v2.7.19 &mdash; Rhema Source Notes</div>
<ul class="un-list">
  <li><strong>Rhema Nerd Page added</strong> in Profile with source credits, dataset notes, and a plain-English explanation of how Rhema works.</li>
  <li><strong>Coach tours stay visually steady</strong> by pausing the Greek/English home animation during guided walkthroughs.</li>
</ul>
<div class="un-version-label">v2.7.18 — Coach Tour Launch Polish</div>
<ul class="un-list">
  <li><strong>Coach tours now run once by default</strong> and can be replayed from Profile without stacking multiple tours.</li>
  <li><strong>First-time onboarding appears faster</strong> so it feels like part of the launch experience instead of a delayed popup.</li>
</ul>
<div class="un-version-label">v2.7.17 — Coach Tour Polish</div>
<ul class="un-list">
  <li><strong>Coach tours refined</strong> with better placement, richer explanations, a long-press animation, Word Library tour, and replay options from Profile.</li>
</ul>
<div class="un-version-label">v2.7.16 — Coach Intro Blur</div>
<ul class="un-list">
  <li><strong>Coach welcome step polished</strong> with a softened blurred background before the tour begins spotlighting specific parts of the app.</li>
</ul>
<div class="un-version-label">v2.7.15 — Coach Onboarding Tours</div>
<ul class="un-list">
  <li><strong>New app walkthrough</strong> introduces Lessons, Community, Home, Studies, Rhema, and Profile with guided coach marks.</li>
  <li><strong>Study Rhema walkthrough</strong> explains study-only tools like long-press notes, saved trails, Workspace, and the Greek keyboard.</li>
  <li><strong>Cross References and Syntax coaches</strong> now use dedicated first-time flags and only advance when Next is tapped.</li>
</ul>
<div class="un-version-label">v2.7.12 — Lesson Menu Polish</div>
<ul class="un-list">
  <li><strong>Lesson menu cards refreshed</strong> across foundations and verbs.</li>
  <li><strong>Completed lesson sections now show a stable checkmark</strong> instead of rotating the open/close arrow.</li>
</ul>
<div class="un-version-label">v2.7.11 — Lesson Redesign</div>
<ul class="un-list">
  <li><strong>Refreshed lesson pages</strong> for foundations and verbs while preserving the same lesson flow.</li>
  <li><strong>Basic and advanced tracks now share cleaner matching styles</strong> with theme-aware cards, section headers, and lesson blocks.</li>
</ul>
<div class="un-version-label">v2.7.10 — Drill Flow Polish</div>
<ul class="un-list">
  <li><strong>Clearer verb drill selection</strong> so the active lesson is obvious before starting.</li>
  <li><strong>Custom lesson warning</strong> with a direct path into the unfinished lesson.</li>
  <li><strong>Cleaner lesson path picker</strong> with arrows between Foundations and Verbs.</li>
</ul>
<div class="un-version-label">v2.7.9 — Ending Drill Tests</div>
<ul class="un-list">
  <li><strong>New Test tabs</strong> for vocabulary, case endings, and verb endings.</li>
  <li><strong>Adaptive ending drills</strong> repeat missed case and verb patterns and track weak spots over time.</li>
</ul>
<div class="un-version-label">v2.7.8 — Rhema Testament Navigation</div>
<div class="un-section">
  <ul class="un-list">
    <li><strong>Old &amp; New Testament labels in the book picker</strong> — The Rhema book list now shows clear "Old Testament" and "New Testament" section headers so you can navigate between the two at a glance. The headers hide automatically when you search.</li>
  </ul>
</div>
<div class="un-version-label">v2.6.5 — Lesson Polish &amp; Navigation Fix</div>
<div class="un-section">
  <ul class="un-list">
    <li><strong>Lesson blocks now look like cards when open</strong> — Open lesson blocks in all 4 tracks now have a visible card boundary with a shadow, stronger border, and tinted background so content no longer appears as plain floating text.</li>
    <li><strong>Bottom nav hides in lessons</strong> — The bottom navigation bar now hides automatically whenever you enter any lesson track and only reappears when you press the back button from the main track menu to go home.</li>
    <li><strong>10 new high-contrast themes</strong> — Polar White, Volcanic, Lemon Drop, Blueprint, Jade Night, Deep Sunset, Arctic, Neon Night, Gold Noir, and Coral Deep — all with bold primary/secondary color contrast.</li>
    <li><strong>Profile lesson count corrected</strong> — Your lesson progress now reflects all 80 completable lessons across all four tracks.</li>
    <li><strong>Lesson 10 intro block styled</strong> — The opening paragraph in Basic Lesson 10 now appears in its own styled card with proper padding.</li>
    <li><strong>Home settings button removed</strong> — The gear icon on the home screen has been removed; settings are in your profile.</li>
  </ul>
</div>
<div class="un-version-label">v2.6.3 — Bug Fixes</div>
<div class="un-section">
  <ul class="un-list">
    <li><strong>Fixed knowledge checks and quiz buttons</strong> in new advanced verb lessons (va_29–va_32) — they now respond correctly and unlock the quiz as expected.</li>
    <li><strong>Fixed lesson padding</strong> — introductory text in verb lessons no longer appears flush against the container edge on mobile.</li>
    <li><strong>Fixed broken lesson blocks</strong> in Basic Lesson 3 (Pronunciation) and Basic Lesson 10 (How to Read Greek) — blocks now toggle and display correctly.</li>
  </ul>
</div>
<div class="un-version-label">v2.6.0 — Greek Verb Paradigm System</div>
<div class="un-section">
  <ul class="un-list">
    <li><strong>10 new verb lessons</strong> — A complete paradigm progression system across both verb tracks, teaching how Greek verbs are actually built: stem + connecting vowel + ending.</li>
    <li><strong>Basic Track: 6 new lessons</strong> — Lessons 8–11 introduce paradigms, the three-part verb template, the ο/ε connecting vowel rule, and pattern recognition. Lesson 17 covers the augment. Lesson 26 covers contract verbs.</li>
    <li><strong>Advanced Track: 4 new lessons</strong> — Lessons 3–4 cover morphological construction and contract behavior. Lessons 12–13 cover tense formatives (σ, κ, θη) and augment/reduplication.</li>
    <li><strong>Color-coded morpheme system</strong> — Stems, connecting vowels, tense formatives, augments, and reduplication each display in distinct colors throughout all new lessons.</li>
  </ul>
</div>
<div class="un-version-label">v2.5.3 — Custom Study Colors &amp; Keyboard</div>
<div class="un-section">
  <ul class="un-list">
    <li><strong>Custom study color</strong> — Pick any color for your study with the rainbow color wheel, not just the preset swatches.</li>
    <li><strong>Bigger workspace keyboard keys</strong> — Greek keyboard keys in the workspace are now larger and easier to tap.</li>
  </ul>
</div>
<div class="un-version-label">v2.5.1 — Polish &amp; Studies Update</div>
<div class="un-section">
  <ul class="un-list">
    <li><strong>More study icons</strong> — 12 new icons to choose from when creating a study.</li>
    <li><strong>Community study details</strong> — Tapping a friend's study now shows its description, creation date, and a "See Members" button listing all collaborators.</li>
    <li><strong>Studies info button</strong> — Tap ℹ️ next to "Your Studies" to learn how studies, the Observe/Interpret/Apply/Question method, and delete mode all work.</li>
    <li><strong>Scroll-safe long press</strong> — Scrolling through study cards no longer accidentally triggers delete mode.</li>
    <li><strong>Theme-colored send &amp; back buttons</strong> — The workspace send button and study back arrow now follow your chosen color theme.</li>
    <li><strong>Greek keyboard below text box</strong> — The workspace Greek keyboard now slides out below the note input instead of above it.</li>
    <li><strong>Home scroll fix</strong> — Swiping up from the bottom of the home screen no longer gets the page stuck.</li>
  </ul>
</div>
<div class="un-version-label">v2.5.0 — Workspace + Accessibility Update</div>
<div class="un-section">
  <ul class="un-list">
    <li><strong>Study Workspace</strong> — Your studies now have a full Workspace tab (Observe, Interpret, Apply, Question). Long-press any verse in Rhema while a study is open to capture a thought. Greek verse and English translation appear together for comparison as you navigate.</li>
    <li><strong>Greek keyboard in Workspace</strong> — Tap the α button in the workspace note compose area to toggle a Greek character keyboard for typing directly in Greek.</li>
    <li><strong>Writing modal improvement</strong> — English verse text now appears below the Greek verse in the writing modal. Use the left/right arrows to navigate verses and compare Greek and English side by side.</li>
    <li><strong>Rhema coach — one time only</strong> — The Rhema and Syntax onboarding coach now shows only once per device. It won't keep reappearing after you've completed it.</li>
    <li><strong>Coach back button</strong> — Added a Back button to the coach walkthrough so you can revisit previous steps.</li>
    <li><strong>Sheet close buttons</strong> — Every bottom sheet now has an ✕ close button for accessibility, in addition to swipe-to-dismiss.</li>
    <li><strong>Home screen scroll</strong> — The home screen now scrolls properly when studies push content below the navigation bar.</li>
    <li><strong>Various polish</strong> — Removed accidental text-selection popups on the home screen; tapping a verse in the workspace now correctly switches to the Rhema tab.</li>
  </ul>
</div>
`;

let deferredInstallPrompt = null;

// ── Launch progress ring ──────────────────────────────────────────────────
// The emblem's circle doubles as the loading indicator: it draws from the top
// clockwise as the app loads, then completes the full circle once ready.
let _launchRingC = 402.12;   // ring circumference (matches r=64 in the splash SVG)
let _launchProg = 0;         // eased displayed progress 0..1
let _launchTarget = 0;       // value the ring eases toward
let _launchRAF = null;
let _launchFinishing = false;

function _setLaunchRing(p) {
  const ring = document.getElementById('appLaunchRing');
  if (ring) ring.setAttribute('stroke-dashoffset',
    (_launchRingC * (1 - Math.max(0, Math.min(1, p)))).toFixed(2));
}

function _launchTick() {
  _launchProg += (_launchTarget - _launchProg) * 0.05;
  if (_launchTarget - _launchProg < 0.001) _launchProg = _launchTarget;
  _setLaunchRing(_launchProg);
  if (_launchFinishing && _launchProg >= _launchTarget) { _launchRAF = null; return; }
  _launchRAF = requestAnimationFrame(_launchTick);
}

function initLaunchRing() {
  const ring = document.getElementById('appLaunchRing');
  if (!ring) return;
  // The bar traces the rounded square around the icon, starting at the top middle.
  _launchRingC = typeof ring.getTotalLength === 'function' ? ring.getTotalLength() : 2 * Math.PI * (ring.r?.baseVal?.value || 64);
  ring.setAttribute('stroke-dasharray', _launchRingC.toFixed(2));
  _launchProg = 0; _launchFinishing = false;
  _setLaunchRing(0);
  // Creep toward ~90% while loading so it never looks stalled; jump to 100% on ready.
  _launchTarget = 0.9;
  if (!_launchRAF) _launchRAF = requestAnimationFrame(_launchTick);
}

function completeLaunchRing(done) {
  _launchFinishing = true;
  _launchTarget = 1;
  if (!_launchRAF) _launchRAF = requestAnimationFrame(_launchTick);
  let called = false;
  const finish = () => { if (called) return; called = true; _setLaunchRing(1); done && done(); };
  const start = Date.now();
  const check = () => {
    if (_launchProg >= 0.985 || Date.now() - start > 480) finish();
    else requestAnimationFrame(check);
  };
  requestAnimationFrame(check);
  setTimeout(finish, 650); // hard fallback if rAF is throttled (e.g. backgrounded tab)
}

function setAppLaunchText(text) {
  const el = document.getElementById('appLaunchText');
  if (el && text) el.textContent = text;
}

function showAppLaunchScreen(text = 'Opening the Word') {
  const splash = document.getElementById('appLaunchScreen');
  if (!splash) return;
  if (_appLaunchReleased) return;
  setAppLaunchText(text);
  splash.classList.remove('dismissed', 'hidden');
  initLaunchRing();
}

function hideAppLaunchScreen(reason = 'ready') {
  if (_appLaunchReleased) return;
  if (_swUpdateFound) return;
  if (reason === 'timeout' && (!_authReady || !_appInitialDataReady) && Date.now() - _appLaunchStartedAt < 12000) {
    setAppLaunchText('Finishing setup');
    setTimeout(() => hideAppLaunchScreen('timeout'), 500);
    return;
  }
  const splash = document.getElementById('appLaunchScreen');
  if (!splash) return;
  const minVisible = reason === 'timeout' ? 0 : 650;
  const wait = Math.max(0, minVisible - (Date.now() - _appLaunchStartedAt));
  setTimeout(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      _appLaunchReleased = true;
      if (!_appFullyStartedAt) _appFullyStartedAt = Date.now();
      // Finish the ring all the way around, then dismiss.
      completeLaunchRing(() => {
        splash.classList.add('dismissed');
        setTimeout(() => splash.classList.add('hidden'), 380);
      });
    }));
  }, wait);
}

function _isAppInInterruptibleStartupState() {
  // The only moments a reload is invisible to the user: before the launch
  // splash has been released, or while the app is backgrounded (document
  // hidden). We deliberately do NOT treat "sitting on the home screen" as
  // safe — reloading a screen the user is actively looking at is exactly the
  // "random refresh" this guards against.
  return !_appLaunchReleased || document.hidden;
}

function _applyPendingAppUpdateReload() {
  if (!_appUpdateReloadPending) return;
  // Never reload a visible, in-use session. Only apply when the user can't
  // see it happen (startup splash or backgrounded). A pending update that
  // never hits such a moment simply lands on the next cold launch, which
  // (network-first) already boots the newest HTML/CSS/JS.
  if (!_isAppInInterruptibleStartupState()) return;
  _appUpdateReloadPending = false;
  clearInterval(_appUpdateReloadTimer);
  clearTimeout(_appUpdateReloadTimer);
  document.removeEventListener("visibilitychange", _applyPendingAppUpdateReload);
  showAppLaunchScreen('Updating Rhēma');
  setTimeout(() => window.location.reload(), 260);
}

function queueAppUpdateReload() {
  if (_appUpdateReloadPending) return;
  _appUpdateReloadPending = true;
  // Apply immediately only if we're already at an invisible moment (startup or
  // backgrounded). Otherwise wait quietly — we never force a reload while the
  // user is looking at the app. The reload lands the next time the app goes to
  // the background; failing that, on the next cold launch.
  if (_isAppInInterruptibleStartupState()) {
    _applyPendingAppUpdateReload();
    return;
  }
  // The background transition is the moment we're waiting for.
  document.addEventListener("visibilitychange", _applyPendingAppUpdateReload);
}

// ── Visible-viewport tracking (soft-keyboard fit) ───────────────────────────
// When the soft keyboard opens on iOS (and in standalone PWAs generally), the
// keyboard overlays the bottom of a full-height (100dvh) fixed page, leaving a
// strip of page background + home-indicator safe area showing between the
// content and the keyboard — the "extra bar at the very bottom" users saw in
// Reading Plan / Memorize / Threads.
//
// We size those pages directly from VisualViewport.height rather than trying to
// compute a keyboard height from window.innerHeight — on several iOS versions
// innerHeight itself shrinks with the keyboard, so an innerHeight-based
// calculation reads ~0 and silently does nothing (the earlier attempt's bug).
// Comparing the visual viewport against the layout viewport
// (documentElement.clientHeight, which does NOT shrink for an overlaying
// keyboard) reliably tells us when the keyboard is up, and --app-vh then holds
// the exact visible height so the page sits flush on top of the keyboard.
// If a platform instead shrinks the layout viewport for the keyboard (Android
// with interactive-widget, or iOS versions that resize it), --app-vh is cleared
// and the page falls back to 100dvh, which already fits — so both behaviors are
// covered.
(function initVisibleViewportTracking() {
  const vv = window.visualViewport;
  const root = document.documentElement;
  if (!vv || !root) return;
  let raf = 0;
  function apply() {
    raf = 0;
    const layoutH = root.clientHeight || window.innerHeight;
    const visibleH = vv.height;
    // How much of the layout viewport is covered at the bottom (keyboard).
    const covered = layoutH - visibleH - vv.offsetTop;
    const kbOpen = covered > 90; // ignore URL-bar / rounding jitter
    if (kbOpen) {
      root.style.setProperty("--app-vh", Math.round(visibleH) + "px");
      // iOS also pans the whole page up to keep the focused field visible,
      // which reveals a strip of page background below a full-height fixed
      // page (the "bar" users saw). Now that the page is sized to the visible
      // area it fits above the keyboard, so undo any residual page pan. Guarded
      // by the != 0 checks so this can't fight itself into a scroll loop.
      if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
    } else {
      root.style.removeProperty("--app-vh");
    }
    root.classList.toggle("kb-open", kbOpen);
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(apply); };
  vv.addEventListener("resize", schedule);
  vv.addEventListener("scroll", schedule);
  // A blur usually means the keyboard is dismissing — recompute shortly after
  // so the page grows back cleanly with no lingering short height.
  document.addEventListener("focusout", () => setTimeout(schedule, 60), true);
  window.addEventListener("orientationchange", () => setTimeout(schedule, 100));
  apply();
})();

function isRunningAsInstalledApp() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (window.RHEMA_MV_SLOT) return; // Multi-view windows: the main page handles updates

  // True when the page is already controlled by a service worker at load time,
  // i.e. a returning session rather than the very first install. We only force
  // a reload for genuine *updates*, never on first install.
  const hadController = !!navigator.serviceWorker.controller;
  let reloadingForUpdate = false;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // A newly installed service worker has taken control. We only need to reload
    // for a *mid-session* deploy — one that lands while the app has already been
    // open and interactive for a while, so the running page is now stale. During
    // a normal launch the network-first fetch handler has already booted the
    // newest HTML/CSS/JS, so the SW taking control is just it settling in and a
    // reload would be redundant (and, if forced, would yank the user out mid-use).
    if (!hadController || reloadingForUpdate) return;
    const startedLongAgo = _appFullyStartedAt && (Date.now() - _appFullyStartedAt > 60000);
    if (!startedLongAgo) return; // fresh launch already runs the new code — nothing to apply
    reloadingForUpdate = true;
    queueAppUpdateReload();
  });

  // updateViaCache:"none" keeps the browser from serving service-worker.js from
  // the HTTP cache, so a new deployment is always detected on the next check.
  navigator.serviceWorker.register("./service-worker.js", { updateViaCache: "none" }).then((registration) => {
    registration.addEventListener('updatefound', () => {
      // Only surface the "updating" hint for a real update (a controller already
      // exists), not for the first-ever install.
      // The launch no longer waits on it: the network-first shell already runs
      // the newest code, and the new worker only re-downloads files whose
      // version changed (the Bible data is kept across releases), so holding
      // the splash for it just made every update launch feel slow.
      if (!navigator.serviceWorker.controller || _appLaunchReleased) return;
      setAppLaunchText('Applying the latest update');
    });
    registration.update().catch(() => {});

    // Installed PWAs (especially on iOS) rarely re-check on their own — poll for
    // a new version whenever the app returns to the foreground.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") registration.update().catch(() => {});
    });
  }).catch((error) => {
    console.warn("Service worker registration failed:", error);
  });
}

function isMobileDevice() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function shouldShowInstallModal() {
  const dismissed = localStorage.getItem("installPromptDismissed") === "true";

  return (
    isMobileDevice() &&
    !isRunningAsInstalledApp() &&
    !dismissed
  );
}

function closeInstallAppModal(event) {
  // Do nothing.
  // This prevents the modal from closing when someone accidentally taps outside it.
}

function _installPlatform() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone';
  return 'android';
}
let _installShown = 'android';
function _showInstallPane(which) {
  _installShown = which;
  document.getElementById('installPaneAndroid')?.classList.toggle('hidden', which !== 'android');
  document.getElementById('installPaneIphone')?.classList.toggle('hidden', which !== 'iphone');
  const sw = document.getElementById('installSwitchBtn');
  if (sw) sw.textContent = which === 'android' ? 'On an iPhone instead?' : 'On an Android phone instead?';
}
function switchInstallPlatform() { _showInstallPane(_installShown === 'android' ? 'iphone' : 'android'); }
function toggleInstallVideo() {
  const wrap = document.getElementById('installVideoWrap');
  if (!wrap) return;
  const show = wrap.classList.contains('hidden');
  wrap.classList.toggle('hidden', !show);
  // The 3 MB how-to video downloads only when it's asked for.
  const vid = wrap.querySelector('video');
  if (vid) { try { if (show) { vid.preload = 'auto'; const p = vid.play(); if (p && p.catch) p.catch(() => {}); } else vid.pause(); } catch (e) {} }
}

function showInstallAppModal() {
  const modal = document.getElementById("installAppModal");
  if (!modal) return;
  backToInstallChoices();
  _showInstallPane(_installPlatform());
  modal.classList.add("open");
}

function hideInstallAppModal() {
  const modal = document.getElementById("installAppModal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.querySelector('video')?.pause?.();
}

// Older entry points.
function showInstallSteps(device) { _showInstallPane(device === 'iphone' ? 'iphone' : 'android'); }
function backToInstallChoices() {
  document.getElementById('androidInstallSteps')?.classList.add('hidden');
  document.getElementById('androidInstallDone')?.classList.add('hidden');
  document.getElementById('installVideoWrap')?.classList.add('hidden');
  const btn = document.getElementById('androidInstallBtn');
  if (btn) { btn.classList.remove('hidden'); btn.disabled = false; }
  const label = document.getElementById('androidInstallLabel');
  if (label) label.textContent = 'Install Rhēma';
}

function dismissInstallModalForever() {
  localStorage.setItem("installPromptDismissed", "true");
  hideInstallAppModal();
}

// Chrome's one-tap install offer (caught first thing in index.html).
deferredInstallPrompt = window.__rhemaInstallEvent || null;
window.addEventListener('rhema:installable', () => { deferredInstallPrompt = window.__rhemaInstallEvent; });
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  try { localStorage.setItem('installPromptDismissed', 'true'); } catch (e) {}
  document.getElementById('androidInstallBtn')?.classList.add('hidden');
  document.getElementById('androidInstallSteps')?.classList.add('hidden');
  document.getElementById('androidInstallDone')?.classList.remove('hidden');
});

async function triggerAndroidInstall() {
  if (_installPlatform() === 'iphone') { _showInstallPane('iphone'); return; }
  const btn = document.getElementById('androidInstallBtn');
  const label = document.getElementById('androidInstallLabel');
  // The offer can arrive a moment after the page loads: wait briefly for it.
  if (!deferredInstallPrompt) {
    if (btn) btn.disabled = true;
    if (label) label.textContent = 'Getting it ready…';
    await new Promise(res => {
      const t = setTimeout(res, 1800);
      window.addEventListener('rhema:installable', () => { clearTimeout(t); res(); }, { once: true });
    });
    deferredInstallPrompt = deferredInstallPrompt || window.__rhemaInstallEvent;
    if (btn) btn.disabled = false;
    if (label) label.textContent = 'Install Rhēma';
  }
  if (!deferredInstallPrompt) {
    // No one-tap offer here (another browser, or Rhēma is already installed):
    // show the browser's own two steps instead.
    const lead = document.getElementById('androidInstallLead');
    if (lead) lead.textContent = /SamsungBrowser/.test(navigator.userAgent)
      ? 'Samsung Internet adds apps from its menu (☰ at the bottom):'
      : 'Your browser adds apps from its menu. Already installed? Open Rhēma from your Home Screen.';
    document.getElementById('androidInstallSteps')?.classList.remove('hidden');
    btn?.classList.add('hidden');
    return;
  }
  const offer = deferredInstallPrompt;
  deferredInstallPrompt = null;   // each offer can be used once
  window.__rhemaInstallEvent = null;
  try {
    offer.prompt();
    const choice = await offer.userChoice;
    if (choice && choice.outcome === 'accepted') {
      try { localStorage.setItem('installPromptDismissed', 'true'); } catch (e) {}
      btn?.classList.add('hidden');
      document.getElementById('androidInstallDone')?.classList.remove('hidden');
      setTimeout(hideInstallAppModal, 4500);
    }
  } catch (e) {
    document.getElementById('androidInstallSteps')?.classList.remove('hidden');
    btn?.classList.add('hidden');
  }
}
Object.assign(window, { switchInstallPlatform, toggleInstallVideo, triggerAndroidInstall, showInstallAppModal, hideInstallAppModal, dismissInstallModalForever });

function checkForAppUpdateModal() {
  const lastSeenVersion = localStorage.getItem("lastSeenAppVersion");

  if (lastSeenVersion !== APP_VERSION) {
    localStorage.setItem("hasUnreadUpdate", "true");
  }

  updateProfileAttention();
}

function hideUpdateModal() {
  const modal = document.getElementById("updateModal");
  if (!modal) return;

  modal.classList.remove("open");
  updateProfileAttention();
}

function closeUpdateModal(event) {
  if (event.target.id === "updateModal") {
    hideUpdateModal();
  }
}

// ── Auth state handler ───────────────────────────────────────────────────────

async function restoreUserFromFirestore(user) {
  const data = await window.Auth.loadUserData(user.uid);
  if (!data) return;

  localStorage.setItem("authUsername", data.username || "");
  localStorage.setItem("authDisplayName", data.displayName || "");
  localStorage.setItem("appJoinDate", data.joinDate || new Date().toISOString());

  profileData = {
    displayName: data.displayName || "",
    username: data.username || "",
    color: data.color || "#d4a93a",
    xp: data.xp || 0,
    greekExperience: data.greekExperience || "new",
    isCreated: true
  };
  localStorage.setItem("profileData", JSON.stringify(profileData));

  {
    const local = JSON.parse(localStorage.getItem("completedLessons") || "{}");
    completedLessons = { ...local, ...(data.completedLessons || {}) };
    localStorage.setItem("completedLessons", JSON.stringify(completedLessons));
  }
  {
    const local = JSON.parse(localStorage.getItem("completedAdvancedLessons") || "{}");
    completedAdvancedLessons = { ...local, ...(data.completedAdvancedLessons || {}) };
    localStorage.setItem("completedAdvancedLessons", JSON.stringify(completedAdvancedLessons));
  }
  if (data.knownWords) {
    knownWords = data.knownWords;
    localStorage.setItem("knownWords", JSON.stringify(knownWords));
  }
  if (data.translationProgress) {
    translationProgress = data.translationProgress;
    localStorage.setItem("translationProgress", JSON.stringify(translationProgress));
  }
  if (data.achievements) {
    achievements = data.achievements;
    localStorage.setItem("achievements", JSON.stringify(achievements));
  }
  if (data.totalStudySeconds) {
    totalStudySeconds = data.totalStudySeconds;
    localStorage.setItem("totalStudySeconds", String(data.totalStudySeconds));
  }
  if (typeof data.streak === "number") localStorage.setItem("studyStreakDays", String(data.streak));
  if (data.lastStudyDate) localStorage.setItem("lastStudyDate", data.lastStudyDate);
  if (data.lessonMode) localStorage.setItem("lessonMode", data.lessonMode);
  if (data.practiceToolsUnlocked) {
    practiceToolsUnlocked = true;
    localStorage.setItem("practiceToolsUnlocked", "true");
  }
  if (data.lbXpJoined) localStorage.setItem("lbXpJoined", "true");
  if (data.lbConsJoined) localStorage.setItem("lbConsJoined", "true");
  if (data.lbScholarJoined) localStorage.setItem("lbScholarJoined", "true");
  if (data.lbScholarBest) localStorage.setItem("lbScholarBest", String(data.lbScholarBest));
  if (data.avatar) {
    if (data.avatar.startsWith("https://")) {
      localStorage.setItem("profilePicType", "photo");
      localStorage.setItem("profilePicRemoteURL", data.avatar);
    } else {
      localStorage.setItem("profilePicType", "icon");
      localStorage.setItem("profilePicValue", data.avatar);
    }
  }
  if (data.vocabChapterXP) {
    Object.entries(data.vocabChapterXP).forEach(([k, v]) => {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
    });
  }
  if (data.darkMode != null) localStorage.setItem("darkMode", String(data.darkMode));
  if (data.highContrastMode != null) localStorage.setItem("highContrastMode", String(data.highContrastMode));
  if (data.matchHomeTheme != null) localStorage.setItem("matchHomeTheme", String(data.matchHomeTheme));
  if (data.toolsMatchThemeColor != null) localStorage.setItem("toolsMatchThemeColor", String(data.toolsMatchThemeColor));
  if (data.appTheme) {
    localStorage.setItem("appTheme", data.appTheme);
    applyAppTheme(data.appTheme);
    const toggle = document.getElementById("darkModeToggle");
    if (toggle) toggle.checked = localStorage.getItem("darkMode") === "true" || data.appTheme === "midnight";
  }
  if (data.appSkin) {
    localStorage.setItem("appSkin", data.appSkin);
    applyAppSkin(data.appSkin);
  }
  if (data.threadsProgress) _gtMergeCloudProgress(data.threadsProgress);
  if (data.homeBackdrop) {
    localStorage.setItem("homeBackdrop", data.homeBackdrop);
    applyHomeBackdrop(data.homeBackdrop);
  } else {
    applyHomeBackdrop(localStorage.getItem("homeBackdrop") || "none");
  }
  applyMatchHomeThemeMode();
  applyToolsMatchThemeColorMode();
  if (data.advQuizScores) localStorage.setItem("advQuizScores", JSON.stringify(data.advQuizScores));
  if (data.merciesSettings) {
    localStorage.setItem("mercyDailyEnabled", String(!!data.merciesSettings.dailyEnabled));
    if (data.merciesSettings.dailyTime) localStorage.setItem("mercyDailyTime", data.merciesSettings.dailyTime);
    localStorage.setItem("mercyFriendReminderEnabled", String(!!data.merciesSettings.friendEnabled));
    if (data.merciesSettings.friendTime) localStorage.setItem("mercyFriendReminderTime", data.merciesSettings.friendTime);
    localStorage.setItem("merciesAutoSave", String(!!data.merciesSettings.autoSave));
  }
  if (typeof data.mercyStreakDays === "number") localStorage.setItem("mercyStreakDays", String(data.mercyStreakDays));
  if (data.mercyLastPostDate) localStorage.setItem("mercyLastPostDate", data.mercyLastPostDate);
  updatePraiseStreakUI();
  if (data.answeredKCs) localStorage.setItem("answeredKCs", JSON.stringify(data.answeredKCs));
  if (data.greekPractice && typeof window.mergeGreekPracticeFromCloud === "function") window.mergeGreekPracticeFromCloud(data.greekPractice);
  if (data.openedLessonBlocks) {
    openedLessonBlocks = mergeOpenedBlockMaps(
      JSON.parse(localStorage.getItem("openedLessonBlocks") || "{}"),
      data.openedLessonBlocks
    );
    persistOpenedLessonBlocks();
  }
  if (data.translationXPCount) localStorage.setItem("translationXPCount", String(data.translationXPCount));
  if (data.lessonModePromptDismissed) localStorage.setItem("lessonModePromptDismissed", "true");
  if (data.hasSeenLearnWelcome) localStorage.setItem("hasSeenLearnWelcome", "true");
  if (data.appWelcomeCoachSeenV275) localStorage.setItem("appWelcomeCoachSeenV275", "1");
  if (data.hasSeenHomeIntro) localStorage.setItem("hasSeenHomeIntro", "true");
  if (data.greekVocabStats) {
    localStorage.setItem("greekVocabStats", JSON.stringify(data.greekVocabStats));
    const restoredCount = (data.testsCompleted != null)
      ? data.testsCompleted
      : (data.greekVocabStats.tests || []).length;
    localStorage.setItem("testsCompleted", String(restoredCount));
  }
  if (data.greekParadigmStats) {
    localStorage.setItem("greekParadigmStats", JSON.stringify(data.greekParadigmStats));
  }
  if (typeof loadVerbDataFromSync === "function") loadVerbDataFromSync(data);
  friendsList = data.friends || [];
  friendRequestsIn = data.friendRequestsIn || [];
  friendRequestsOut = data.friendRequestsOut || [];
  updateFriendsBadge();
}

async function syncUserData() {
  const user = window.Auth?.getCurrentUser();
  if (!user) return;
  const savedUsername = localStorage.getItem("authUsername") || "";
  const savedDisplayName = localStorage.getItem("authDisplayName") || "";
  const displayName = profileData.displayName || savedDisplayName;
  if (!savedUsername || !displayName || displayName === "User") return;

  const vocabChapterXP = {};
  Object.keys(localStorage).filter(k => k.startsWith("vocabChapterXP_")).forEach(k => {
    try { vocabChapterXP[k] = JSON.parse(localStorage.getItem(k)); } catch {}
  });

  const data = {
    username: savedUsername,
    displayName,
    joinDate: localStorage.getItem("appJoinDate") || null,
    xp: profileData.xp || 0,
    color: profileData.color || "#d4a93a",
    greekExperience: profileData.greekExperience || "new",
    avatar: localStorage.getItem("profilePicType") === "photo"
      ? (localStorage.getItem("profilePicRemoteURL") || "school")
      : (localStorage.getItem("profilePicValue") || "school"),
    streak: getStreakDays(),
    lastStudyDate: localStorage.getItem("lastStudyDate") || null,
    totalStudySeconds: totalStudySeconds || 0,
    completedLessons: completedLessons || {},
    completedAdvancedLessons: completedAdvancedLessons || {},
    knownWords: knownWords || [],
    translationProgress: translationProgress || {},
    achievements: achievements || [],
    practiceToolsUnlocked: practiceToolsUnlocked || false,
    lessonMode: getLessonMode(),
    vocabChapterXP,
    lbXpJoined: localStorage.getItem("lbXpJoined") === "true",
    lbConsJoined: localStorage.getItem("lbConsJoined") === "true",
    lbScholarJoined: localStorage.getItem("lbScholarJoined") === "true",
    lbScholarBest: parseInt(localStorage.getItem("lbScholarBest") || "0"),
    lastSeenAppVersion: APP_VERSION,
    darkMode: localStorage.getItem("darkMode") === "true",
    highContrastMode: getHighContrastMode(),
    matchHomeTheme: getMatchHomeThemeMode(),
    toolsMatchThemeColor: getToolsMatchThemeColorMode(),
    appTheme: localStorage.getItem("appTheme") || null,
    appSkin: localStorage.getItem("appSkin") || "classic",
    homeBackdrop: localStorage.getItem("homeBackdrop") || "none",
    threadsProgress: (() => { try { return JSON.parse(localStorage.getItem("threadsProgress") || "{}"); } catch { return {}; } })(),
    advQuizScores: (() => { try { return JSON.parse(localStorage.getItem("advQuizScores") || "{}"); } catch { return {}; } })(),
    answeredKCs: (() => { try { return JSON.parse(localStorage.getItem("answeredKCs") || "{}"); } catch { return {}; } })(),
    openedLessonBlocks: (() => { try { return JSON.parse(localStorage.getItem("openedLessonBlocks") || "{}"); } catch { return {}; } })(),
    translationXPCount: parseInt(localStorage.getItem("translationXPCount") || "0"),
    lessonModePromptDismissed: localStorage.getItem("lessonModePromptDismissed") === "true",
    hasSeenLearnWelcome: localStorage.getItem("hasSeenLearnWelcome") === "true",
    appWelcomeCoachSeenV275: _hasCompletedAppWelcomeCoach(),
    hasSeenHomeIntro: localStorage.getItem("hasSeenHomeIntro") === "true",
    greekVocabStats: (() => { try { return JSON.parse(localStorage.getItem("greekVocabStats") || "null"); } catch { return null; } })(),
    greekParadigmStats: (() => { try { return JSON.parse(localStorage.getItem("greekParadigmStats") || "null"); } catch { return null; } })(),
    testsCompleted: parseInt(localStorage.getItem("testsCompleted") || "0"),
    ...(typeof getVerbSyncData === "function" ? getVerbSyncData() : {}),
    ...(typeof window.getGreekPracticeSyncData === "function" ? window.getGreekPracticeSyncData() : {})
  };

  await window.Auth.syncUserData(user.uid, data);
}

function gatherMigrationData() {
  const profileRaw = JSON.parse(localStorage.getItem("profileData") || "{}");
  const vocabChapterXP = {};
  Object.keys(localStorage).filter(k => k.startsWith("vocabChapterXP_")).forEach(k => {
    try { vocabChapterXP[k] = JSON.parse(localStorage.getItem(k)); } catch {}
  });
  return {
    joinDate: localStorage.getItem("appJoinDate") || null,
    xp: profileRaw.xp || 0,
    color: profileRaw.color || "#d4a93a",
    greekExperience: profileRaw.greekExperience || "new",
    avatar: localStorage.getItem("profilePicType") === "photo"
      ? (localStorage.getItem("profilePicRemoteURL") || "school")
      : (localStorage.getItem("profilePicValue") || "school"),
    streak: parseInt(localStorage.getItem("studyStreakDays") || "0"),
    lastStudyDate: localStorage.getItem("lastStudyDate") || null,
    totalStudySeconds: Number(localStorage.getItem("totalStudySeconds")) || 0,
    completedLessons: JSON.parse(localStorage.getItem("completedLessons") || "{}"),
    completedAdvancedLessons: JSON.parse(localStorage.getItem("completedAdvancedLessons") || "{}"),
    knownWords: JSON.parse(localStorage.getItem("knownWords") || "[]"),
    translationProgress: JSON.parse(localStorage.getItem("translationProgress") || "{}"),
    achievements: JSON.parse(localStorage.getItem("achievements") || "[]"),
    practiceToolsUnlocked: localStorage.getItem("practiceToolsUnlocked") === "true",
    lessonMode: localStorage.getItem("lessonMode") || "basic",
    darkMode: localStorage.getItem("darkMode") === "true",
    highContrastMode: getHighContrastMode(),
    matchHomeTheme: getMatchHomeThemeMode(),
    toolsMatchThemeColor: getToolsMatchThemeColorMode(),
    appTheme: localStorage.getItem("appTheme") || null,
    appSkin: localStorage.getItem("appSkin") || "classic",
    homeBackdrop: localStorage.getItem("homeBackdrop") || "none",
    threadsProgress: (() => { try { return JSON.parse(localStorage.getItem("threadsProgress") || "{}"); } catch { return {}; } })(),
    appWelcomeCoachSeenV275: _hasCompletedAppWelcomeCoach(),
    vocabChapterXP,
    greekParadigmStats: (() => { try { return JSON.parse(localStorage.getItem("greekParadigmStats") || "null"); } catch { return null; } })(),
    lbXpJoined: localStorage.getItem("lbXpJoined") === "true",
    lbConsJoined: localStorage.getItem("lbConsJoined") === "true",
    lbScholarJoined: localStorage.getItem("lbScholarJoined") === "true",
    lbScholarBest: parseInt(localStorage.getItem("lbScholarBest") || "0")
  };
}

// ── Auth modal UI ────────────────────────────────────────────────────────────

function showAuthModal() {
  document.getElementById("authModal")?.classList.add("open");
}

function hideAuthModal() {
  document.getElementById("authModal")?.classList.remove("open");
}

function _hasSignedInUser() {
  return !!window.Auth?.getCurrentUser?.();
}

// ── Guest mode ───────────────────────────────────────────────────────────────
// The sign-up card offers "Continue as guest" to anyone who isn't signed in: it
// skips the account and opens Rhema — and only Rhema. Guests get the reader and
// all of its tools (highlights and notes stay on this device), with no Home,
// Profile, nav, studies or coach tours: the nav and every route out of the
// reader are hidden (body.guest-mode) and refused here. The choice is
// remembered, so reopening the app lands back in the reader; the reader's
// "Sign up" button reopens the account card, and signing in or creating an
// account ends guest mode.
const GUEST_MODE_KEY = "guestMode";

function _setGuestModeUi(on) {
  _guestMode = !!on;
  document.body?.classList.toggle("guest-mode", _guestMode);
  // Keep keyboard focus out of the (covered) home screen behind the reader.
  document.getElementById("homeScreen")?.toggleAttribute("inert", _guestMode);
  document.querySelector(".app-header")?.toggleAttribute("inert", _guestMode);
  if (_guestMode) hideBottomNav();
}

// Re-applies a remembered guest choice at startup. Returns true for a guest.
function _restoreGuestMode() {
  let on = false;
  try { on = localStorage.getItem(GUEST_MODE_KEY) === "1"; } catch {}
  if (on) _setGuestModeUi(true);
  return on;
}

function continueAsGuest() {
  try { localStorage.setItem(GUEST_MODE_KEY, "1"); } catch {}
  _setGuestModeUi(true);
  hideAuthModal();
  _guestEnsureRhema();
}

function _exitGuestMode() {
  try { localStorage.removeItem(GUEST_MODE_KEY); } catch {}
  if (!_guestMode) return;
  _setGuestModeUi(false);
  // The reader stays open through sign-in; keep the nav tucked behind it (a
  // startup pass can un-hide it while CSS was hiding it for the guest).
  if (document.getElementById("rhemaModal")?.classList.contains("open")) hideBottomNav();
}

// A guest never leaves the reader: anything that would navigate elsewhere lands
// back in it instead (returning from a Rhema map handoff if one is open).
function _guestEnsureRhema() {
  hideBottomNav();
  if (_rhemaMapsReturn) { _rhemaReturnFromMaps(); return; }
  if (document.getElementById("rhemaModal")?.classList.contains("open")) return;
  _didBootLanding = true;
  resumeRhema();
}

// The reader's "Sign up" button: the same account card, raised over the reader.
function openGuestAccountPrompt() {
  switchAuthTab("create");
  showAuthModal();
}

function queueAppWelcomeCoachAfterAuth() {
  _welcomeCoachQueuedAfterAuth = true;
  setTimeout(_maybeStartAppWelcomeCoachAfterAuth, 180);
}

function _maybeStartAppWelcomeCoachAfterAuth() {
  if (!_welcomeCoachQueuedAfterAuth) return;
  if (!_authReady || !_hasSignedInUser()) return;
  if (document.getElementById("authModal")?.classList.contains("open")) return;
  _welcomeCoachQueuedAfterAuth = false;
  if (_hasCompletedAppWelcomeCoach()) setTimeout(maybeShowHomeIntroModal, 500);
  else startAppWelcomeCoach();   // runs the first-run follow-ups (no tour)
}

function switchAuthTab(tab) {
  const isCreate = tab === "create";
  // "" falls back to .auth-form's flex column (keeps its field spacing).
  document.getElementById("authCreateForm").style.display = isCreate ? "" : "none";
  document.getElementById("authLoginForm").style.display = isCreate ? "none" : "";
  document.getElementById("authTabCreate").classList.toggle("active", isCreate);
  document.getElementById("authTabLogin").classList.toggle("active", !isCreate);
  document.getElementById("authCreateError").textContent = "";
  document.getElementById("authLoginError").textContent = "";
}

function showDisplayNameInfo(e) {
  e?.stopPropagation();
  document.getElementById("displayNameInfoModal")?.classList.add("open");
}

function closeDisplayNameInfo() {
  document.getElementById("displayNameInfoModal")?.classList.remove("open");
}

async function submitCreateAccount() {
  const username = document.getElementById("authUsername").value.trim();
  const displayName = document.getElementById("authDisplayName").value.trim();
  const password = document.getElementById("authPassword").value;
  const passwordConfirm = document.getElementById("authPasswordConfirm").value;
  const errEl = document.getElementById("authCreateError");
  const btn = document.querySelector("#authCreateForm .auth-submit-btn");

  errEl.textContent = "";

  if (!username || !displayName || !password) {
    errEl.textContent = "Please fill in all fields."; return;
  }
  if (username.length < 3) {
    errEl.textContent = "Username must be at least 3 characters."; return;
  }
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    errEl.textContent = "Username can only contain letters, numbers, and underscores — no email addresses."; return;
  }
  if (displayName.length < 2) {
    errEl.textContent = "Display name must be at least 2 characters."; return;
  }
  if (password.length < 6) {
    errEl.textContent = "Password must be at least 6 characters."; return;
  }
  if (password !== passwordConfirm) {
    errEl.textContent = "Passwords don't match."; return;
  }

  btn.disabled = true;
  btn.textContent = "Checking…";
  // Read before the auth-state handler ends guest mode mid-signup.
  const wasGuest = _guestMode;

  try {
    const usernameTaken = await window.Auth.checkUsernameTaken(username);
    if (usernameTaken) { errEl.textContent = "That username is already taken."; return; }

    const displayNameTaken = await window.Auth.checkDisplayNameTaken(displayName);
    if (displayNameTaken) { errEl.textContent = "That display name is already taken."; return; }

    btn.textContent = "Creating account…";
    const oldAnonymousUid = localStorage.getItem("lbUserId");
    const migration = gatherMigrationData();
    const previousProfileData = { ...(profileData || {}) };
    const previousUsername = localStorage.getItem("authUsername");
    const previousDisplayName = localStorage.getItem("authDisplayName");
    localStorage.setItem("authUsername", username);
    localStorage.setItem("authDisplayName", displayName);
    profileData = {
      ...(profileData || {}),
      displayName,
      username,
      isCreated: true
    };
    localStorage.setItem("profileData", JSON.stringify(profileData));

    try {
      await window.Auth.createAccount(username, password, displayName, migration);
    } catch (e) {
      if (previousUsername == null) localStorage.removeItem("authUsername");
      else localStorage.setItem("authUsername", previousUsername);
      if (previousDisplayName == null) localStorage.removeItem("authDisplayName");
      else localStorage.setItem("authDisplayName", previousDisplayName);
      profileData = previousProfileData;
      localStorage.setItem("profileData", JSON.stringify(profileData));
      throw e;
    }

    localStorage.setItem("authUsername", username);
    localStorage.setItem("authDisplayName", displayName);
    if (!localStorage.getItem("appJoinDate")) {
      localStorage.setItem("appJoinDate", new Date().toISOString());
    }
    // Highlights and notes made as a guest only lived on this device — save them
    // to the new account so they follow the user everywhere.
    if (wasGuest) _rhemaUploadLocalMarks();
    // Don't nag brand-new accounts to connect an email during onboarding — re-prompt later.
    _snoozeConnectEmailPrompt();

    profileData = {
      ...profileData,
      displayName,
      username,
      color: migration.color || "#d4a93a",
      xp: migration.xp || 0,
      greekExperience: migration.greekExperience || "new",
      isCreated: true
    };
    localStorage.setItem("profileData", JSON.stringify(profileData));

    // Delete old anonymous leaderboard entries (random UUID) before creating new ones under Auth UID
    if (oldAnonymousUid) {
      await window.LB.deleteEntriesForId(oldAnonymousUid).catch(() => {});
      localStorage.removeItem("lbUserId");
    }

    // Re-sync leaderboard entries under the new Auth UID if user was already joined
    if (migration.lbXpJoined) await window.LB.joinXPBoard(migration.xp || 0).catch(() => {});
    if (migration.lbConsJoined) await window.LB.joinConsistencyBoard(parseInt(localStorage.getItem("studyStreakDays") || "0")).catch(() => {});
    if (migration.lbScholarJoined) window.LB.joinScholarBoard();
    // Fix race condition: onAuthStateChanged fires before this point so the initial
    // joinXPBoard call may have stored "Anonymous". Re-stamp with the real display name.
    window.LB.refreshLeaderboardName(displayName).catch(() => {});

    hideAuthModal();
    updateProfileUI();
    updatePracticeToolLocks();
    updateLessonCompletionUI();
    queueAppWelcomeCoachAfterAuth();

    // Show the notification prompt only after the first automatic app coach finishes.
    _pendingFirstRunNotificationPrompt = typeof Notification !== "undefined" && Notification.permission === "default";
  } catch (e) {
    errEl.textContent = e.message || "Something went wrong. Please try again.";
  } finally {
    btn.disabled = false;
    btn.textContent = "Create Account";
  }
}

async function submitLogin() {
  // Identifier may be a username (legacy/auto-generated accounts) or a real email
  // address (accounts that have connected one — they sign in with their email now).
  const identifier = document.getElementById("authLoginUsername").value.trim();
  const password = document.getElementById("authLoginPassword").value;
  const errEl = document.getElementById("authLoginError");
  const btn = document.querySelector("#authLoginForm .auth-submit-btn");

  errEl.textContent = "";
  errEl.classList.remove("auth-note-ok");

  if (!identifier || !password) {
    errEl.textContent = "Please enter your username or email and password."; return;
  }

  btn.disabled = true;
  btn.textContent = "Signing in…";

  try {
    await window.Auth.login(identifier, password);
    // If notification permission is still default on this PWA install, prompt after sign-in
    _pendingSignInNotificationPrompt = typeof Notification !== "undefined" && Notification.permission === "default";
    queueAppWelcomeCoachAfterAuth();
    // Auth state change will trigger restoreUserFromFirestore
  } catch (e) {
    const msg = e.code === "auth/invalid-credential" || e.code === "auth/user-not-found" || e.code === "auth/wrong-password"
      ? "Incorrect username/email or password."
      : e.code === "auth/too-many-requests"
      ? "Too many tries. Wait a few minutes, then try again."
      : (e.message || "Sign in failed.");
    errEl.textContent = msg;
    btn.disabled = false;
    btn.textContent = "Sign In";
  }
}

// ── Connect Email / Account Recovery ──────────────────────────────────────────
// Accounts created before email linking use an auto-generated <username>@greek-vocab.app
// address. These users can't recover a forgotten password, so we prompt them to connect a
// real email (dismissible, re-prompted on a later session via the snooze timestamp below).

const CONNECT_EMAIL_SNOOZE_MS = 3 * 24 * 60 * 60 * 1000; // re-prompt after ~3 days

function _connectEmailSnoozed() {
  const until = parseInt(localStorage.getItem("connectEmailSnoozeUntil") || "0", 10);
  return Date.now() < until;
}

function _snoozeConnectEmailPrompt() {
  localStorage.setItem("connectEmailSnoozeUntil", String(Date.now() + CONNECT_EMAIL_SNOOZE_MS));
}

function updateConnectEmailSettingsRow() {
  const sub = document.getElementById("connectEmailSettingsSub");
  if (!sub) return;
  const info = window.Auth?.getAuthEmailInfo?.() || {};
  if (info.signedIn && !info.isAutoGenerated) {
    sub.textContent = `Connected: ${info.email}`;
  } else {
    sub.textContent = "Connect an email to recover your account";
  }
}

function openConnectEmailModal() {
  const info = window.Auth?.getAuthEmailInfo?.() || {};
  if (!info.signedIn) { showAuthModal(); return; }
  if (!info.isAutoGenerated) {
    _showStudyToast(`Your account is already secured with ${info.email}.`);
    return;
  }
  document.getElementById("connectEmailIntro").style.display = "block";
  document.getElementById("connectEmailSuccess").style.display = "none";
  document.getElementById("connectEmailError").textContent = "";
  document.getElementById("connectEmailInput").value = "";
  document.getElementById("connectEmailPassword").value = "";
  document.getElementById("connectEmailModal")?.classList.add("open");
}

function closeConnectEmailModal(e) {
  if (e && e.target !== document.getElementById("connectEmailModal")) return;
  document.getElementById("connectEmailModal")?.classList.remove("open", "over-guide");
}

// "Maybe later" — hide for now and re-prompt in a later session.
function dismissConnectEmailPrompt() {
  _snoozeConnectEmailPrompt();
  document.getElementById("connectEmailModal")?.classList.remove("open", "over-guide");
}

async function submitConnectEmail() {
  const email = document.getElementById("connectEmailInput").value.trim();
  const password = document.getElementById("connectEmailPassword").value;
  const errEl = document.getElementById("connectEmailError");
  const btn = document.querySelector("#connectEmailIntro .auth-submit-btn");

  errEl.textContent = "";
  if (!email || !password) {
    errEl.textContent = "Please enter your email and current password."; return;
  }

  btn.disabled = true;
  btn.textContent = "Sending…";
  try {
    await window.Auth.connectEmail(email, password);
    // Sent successfully — snooze the auto-prompt so we don't re-nag while the user
    // goes to confirm via the verification link, then show next steps.
    _snoozeConnectEmailPrompt();
    document.getElementById("connectEmailSentAddr").textContent = email.toLowerCase();
    document.getElementById("connectEmailIntro").style.display = "none";
    document.getElementById("connectEmailSuccess").style.display = "block";
  } catch (e) {
    const msg = e.code === "auth/invalid-credential" || e.code === "auth/wrong-password"
      ? "That password is incorrect."
      : e.code === "auth/email-already-in-use"
      ? "That email is already connected to another account."
      : e.code === "auth/requires-recent-login"
      ? "For security, please sign out and back in, then try again."
      : (e.message || "Could not connect your email. Please try again.");
    errEl.textContent = msg;
  } finally {
    btn.disabled = false;
    btn.textContent = "Connect Email";
  }
}

// After the confirmation link is opened (in the email app or a browser), this
// device still has the old email until it checks. Check on sign-in and when
// the app comes back to the front; once it matches, say so. If the change
// ended this sign-in, explain and help them sign in again.
let _pendingEmailChecking = false;
async function _checkPendingConnectEmail() {
  let pending = '';
  try { pending = localStorage.getItem('pendingConnectEmail') || ''; } catch {}
  // Arrived from the confirmation email's "Continue" button.
  if (/[?&]emailConnected=1\b/.test(location.search)) {
    try { history.replaceState(null, '', location.pathname); } catch {}
    const info = window.Auth?.getAuthEmailInfo?.() || {};
    if (!pending && info.signedIn) {
      try { await window.Auth.refreshAuthEmail?.(); } catch {}
      const now = window.Auth?.getAuthEmailInfo?.() || {};
      if (now.email && !now.isAutoGenerated) { updateConnectEmailSettingsRow(); _showStudyToast(`Your email is connected: ${now.email}.`); }
      return;
    }
  }
  if (!pending || _pendingEmailChecking || !window.Auth?.refreshAuthEmail || !window.Auth?.getCurrentUser?.()) return;
  _pendingEmailChecking = true;
  try {
    const { email } = await window.Auth.refreshAuthEmail();
    if (email && email.toLowerCase() === pending.toLowerCase()) {
      try { localStorage.removeItem('pendingConnectEmail'); } catch {}
      updateConnectEmailSettingsRow();
      _showStudyToast(`Your email is connected: ${email}. You can sign in with it or your username.`);
    }
  } catch (e) {
    if (/token-expired|user-token|requires-recent-login|user-disabled|invalid-user-token/.test(e?.code || '')) _promptSignInAfterEmailChange(pending);
  } finally { _pendingEmailChecking = false; }
}
function _promptSignInAfterEmailChange(email) {
  showAuthModal();
  try { switchAuthTab('login'); } catch {}
  const id = document.getElementById('authLoginUsername');
  if (id && email && !id.value) id.value = email;
  const note = document.getElementById('authLoginError');
  if (note) { note.classList.add('auth-note-ok'); note.textContent = `Your email ${email ? `(${email}) ` : ''}is connected! Sign in once more with your email or username and your password.`; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(_checkPendingConnectEmail, 600); });

// Auto-prompt eligible users (auto-generated email, not recently snoozed) shortly after sign-in.
function maybeShowConnectEmailPrompt() {
  const info = window.Auth?.getAuthEmailInfo?.() || {};
  if (!info.signedIn || !info.isAutoGenerated) return;
  if (_connectEmailSnoozed()) return;
  setTimeout(() => {
    if (document.getElementById("authModal")?.classList.contains("open")) return;
    if (document.getElementById("connectEmailModal")?.classList.contains("open")) return;
    openConnectEmailModal();
  }, 4500);
}

// ── Set a new password while signed in (no current password needed) ────────
let _setPasswordFrom = '';
function openSetPasswordModal(from = '') {
  if (!window.Auth?.getCurrentUser?.()) { showAuthModal(); return; }
  _setPasswordFrom = from;
  const ce = document.getElementById('connectEmailModal');
  if (from === 'connectEmail') ce?.classList.remove('open');
  // Opened over the guide's safety check: stay above it too.
  document.getElementById('setPasswordModal')?.classList.toggle('over-guide', from === 'safety' || (from === 'connectEmail' && !!ce?.classList.contains('over-guide')));
  document.getElementById('setPasswordForm').style.display = '';
  document.getElementById('setPasswordSuccess').style.display = 'none';
  ['setPasswordNew', 'setPasswordConfirm'].forEach(id => { const i = document.getElementById(id); if (i) { i.value = ''; i.type = 'password'; } });
  const show = document.querySelector('#setPasswordModal .set-pw-show input'); if (show) show.checked = false;
  document.getElementById('setPasswordError').textContent = '';
  document.getElementById('setPasswordModal')?.classList.add('open');
  setTimeout(() => document.getElementById('setPasswordNew')?.focus(), 120);
}
function closeSetPasswordModal(e) {
  if (e && e.target !== document.getElementById('setPasswordModal')) return;
  document.getElementById('setPasswordModal')?.classList.remove('open', 'over-guide');
  if (_setPasswordFrom === 'connectEmail') document.getElementById('connectEmailModal')?.classList.add('open');
  _setPasswordFrom = '';
}
let _setPasswordJust = '';
async function submitSetPassword() {
  const pw = document.getElementById('setPasswordNew').value;
  const again = document.getElementById('setPasswordConfirm').value;
  const err = document.getElementById('setPasswordError');
  const btn = document.getElementById('setPasswordBtn');
  err.textContent = '';
  if (pw.length < 6) { err.textContent = 'Use at least 6 characters.'; return; }
  if (pw !== again) { err.textContent = "Those don't match. Type the same password twice."; return; }
  btn.disabled = true; btn.textContent = 'Saving…';
  try {
    await window.Auth.setNewPassword(pw);
    const info = window.Auth?.getAuthEmailInfo?.() || {};
    const name = info.email && !info.isAutoGenerated ? info.email : (String(info.email || '').split('@')[0] || localStorage.getItem('authUsername') || 'your username');
    document.getElementById('setPasswordSignInName').textContent = name;
    document.getElementById('setPasswordForm').style.display = 'none';
    document.getElementById('setPasswordSuccess').style.display = '';
    _setPasswordJust = pw;
    document.getElementById('setPasswordDoneBtn').textContent = _setPasswordFrom === 'connectEmail' ? 'Back to connecting my email' : 'Done';
  } catch (e) {
    err.textContent = e?.message || "Couldn't change your password right now. Try again.";
  } finally {
    btn.disabled = false; btn.textContent = 'Save New Password';
  }
}
function finishSetPassword() {
  const from = _setPasswordFrom, pw = _setPasswordJust;
  _setPasswordJust = '';
  _setPasswordFrom = '';
  document.getElementById('setPasswordModal')?.classList.remove('open', 'over-guide');
  // Back where they came from, with the new password already filled in.
  if (from === 'connectEmail') {
    document.getElementById('connectEmailModal')?.classList.add('open');
    const f = document.getElementById('connectEmailPassword'); if (f && pw) f.value = pw;
  }
  window.dispatchEvent(new CustomEvent('rhema:password-set'));
}
Object.assign(window, { openSetPasswordModal, closeSetPasswordModal, submitSetPassword, finishSetPassword });

function openForgotPasswordModal() {
  document.getElementById("forgotPasswordError").textContent = "";
  document.getElementById("forgotPasswordSuccess").style.display = "none";
  const prefill = document.getElementById("authLoginUsername")?.value.trim() || "";
  document.getElementById("forgotPasswordEmail").value = prefill.includes("@") ? prefill : "";
  document.getElementById("forgotPasswordModal")?.classList.add("open");
}

function closeForgotPasswordModal(e) {
  if (e && e.target !== document.getElementById("forgotPasswordModal")) return;
  document.getElementById("forgotPasswordModal")?.classList.remove("open");
}

async function submitForgotPassword() {
  const email = document.getElementById("forgotPasswordEmail").value.trim();
  const errEl = document.getElementById("forgotPasswordError");
  const okEl = document.getElementById("forgotPasswordSuccess");
  const btn = document.querySelector("#forgotPasswordModal .auth-submit-btn");

  errEl.textContent = "";
  okEl.style.display = "none";
  if (!email) { errEl.textContent = "Please enter your email address."; return; }

  btn.disabled = true;
  btn.textContent = "Sending…";
  try {
    await window.Auth.sendPasswordReset(email);
    okEl.textContent = "If an account is connected to that email, a reset link is on its way. Check your inbox — and your spam/junk folder if you don't see it shortly.";
    okEl.style.display = "block";
  } catch (e) {
    errEl.textContent = e.message || "Could not send a reset link. Please try again.";
  } finally {
    btn.disabled = false;
    btn.textContent = "Send Reset Link";
  }
}

// Register auth state handler (called by firebase-lb.js when auth resolves)
window.__onAuthStateReady = async (user) => {
  _authReady = true;
  _appInitialDataReady = false;
  if (user) {
    setAppLaunchText('Syncing your study space');
    await restoreUserFromFirestore(user);
    // And the settings and notes that otherwise live only on this phone
    // (a fresh install gets them back here).
    _deviceBackupStart();
    syncUserData();
    hideAuthModal();
    _exitGuestMode(); // signed in — the full app (Home, nav, studies) unlocks
    updateProfileUI();
    updateProfileBadges?.();
    updatePracticeToolLocks();
    updateLessonCompletionUI();
    populateHomeScreen();
    await _loadMyStudies();
    _startHabitsListener();
    _startEncouragementListener(user.uid);
    _startCalendarListener(user.uid);
    setTimeout(() => _checkEventReminders(), 5000);
    setTimeout(() => _tryGCalSilentRefresh(), 2000);
    // If friends modal was opened while auth was still loading, populate it now
    if (document.getElementById("friendsModal")?.classList.contains("open")) {
      switchFriendsTab(_friendsTab);
    }

    // Auto opt-in to XP board for all logged-in users
    const _lbName = profileData?.displayName || localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername');
    if (window.LB && !window.LB.isXpJoined()) {
      window.LB.joinXPBoard(profileData?.xp || 0).catch(() => {});
      localStorage.setItem("lbXpJoined", "true");
      syncUserData();
    } else if (window.LB) {
      if (window.LB.isXpJoined()) window.LB.syncXP(profileData?.xp || 0).catch(() => {});
      if (window.LB.isConsJoined()) window.LB.syncStreak(parseInt(localStorage.getItem("studyStreakDays") || "0")).catch(() => {});
    }
    // Repair stale "Anonymous" entries — race condition: onAuthStateChanged fires before
    // createAccount finishes writing to Firestore/localStorage, so the join can store "Anonymous"
    if (_lbName && window.LB) window.LB.refreshLeaderboardName(_lbName).catch(() => {});

    // Silently refresh FCM token on login if permission already granted (handles expired tokens)
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      window.FCM?.registerToken(user.uid).catch(() => {});
    }

    // Praises is retired from the main experience — turn off any praise reminders
    // once so they stop firing (best-effort; the underlying settings code is kept).
    _disablePraiseRemindersOnce(user.uid);

    // Prompt users on an auto-generated email to connect a real one for account recovery.
    updateConnectEmailSettingsRow();
    _checkPendingConnectEmail().then(() => maybeShowConnectEmailPrompt());

    // Sync the user's Rhema highlights/notes from the cloud.
    _rhemaStartMarksSync();
    // And their reading plans, so they follow them to any device.
    try { _rpStartCloudSync(); } catch (e) { console.warn(e); }
    // Signing in with the reader open: switch its study tools on right away.
    if (document.getElementById('rhemaModal')?.classList.contains('open')) _rhemaAttachHomeStudy();

    // Re-prompt for notifications when a returning user signs in on a new PWA install
    // where permission hasn't been granted yet (e.g. after reinstalling the app)
    if (_pendingSignInNotificationPrompt) {
      _pendingSignInNotificationPrompt = false;
      setTimeout(() => {
        if (typeof Notification !== "undefined" && Notification.permission === "default") {
          document.getElementById("notifPromptModal")?.classList.add("open");
        }
      }, 800);
    }

    _unsubUserDoc?.();
    _unsubUserDoc = window.Auth.listenUserDoc(user.uid, (data) => {
      const prevOut  = [...friendRequestsOut];
      const prevList = [...friendsList];
      friendsList        = data.friends           || [];
      friendRequestsIn   = data.friendRequestsIn  || [];
      friendRequestsOut  = data.friendRequestsOut || [];
      syncPendingMercyFriendEncouragement(data.pendingMercyFriendEncouragement);
      const friendsChanged = prevList.length !== friendsList.length || prevList.some(uid => !friendsList.includes(uid));
      if (friendsChanged && _lbActiveTab === 'posts') {
        if (_communityPostsUnsub) { _communityPostsUnsub(); _communityPostsUnsub = null; }
        _startCommunityPosts();
      }

      // Detect accepted requests: uid left requestsOut AND is now in friends
      const newlyAccepted = prevOut.filter(uid =>
        !friendRequestsOut.includes(uid) && friendsList.includes(uid)
      );

      updateFriendsBadge();

      // Rebuild incoming-request notif items, preserving accepted notifications
      const incomingItems = (friendRequestsIn || []).map(uid => ({
        id: 'fr_' + uid, type: 'friend_request', requesterUid: uid,
        requesterName: _notifItems.find(n => n.id === 'fr_' + uid)?.requesterName || 'Someone',
        read: _notifItems.find(n => n.id === 'fr_' + uid)?.read || false
      }));
      const incomingIds = new Set(incomingItems.map(n => n.id));
      const preservedIncoming = _notifItems.filter(n =>
        n.type === 'friend_request' && !incomingIds.has(n.id)
      );
      // Keep existing accepted notifications that haven't been read/dismissed
      const existingAccepted = _notifItems.filter(n => n.type === 'friend_accepted');
      // Add newly detected accepted requests
      newlyAccepted.forEach(uid => {
        if (!existingAccepted.find(n => n.requesterUid === uid)) {
          const item = { id: 'fa_' + uid, type: 'friend_accepted', requesterUid: uid, requesterName: 'Someone', read: false };
          existingAccepted.push(item);
          // Look up their name async and update the item in place
          window.Friends?.getUser(uid).then(u => {
            item.requesterName = u?.displayName || u?.username || 'Someone';
          }).catch(() => {});
        }
      });
      const studyItems = _notifItems.filter(n =>
        n.type === 'collab_request' ||
        n.type === 'collab_approved' ||
        n.type === 'study_invite'
      );
      _notifItems = [...incomingItems, ...preservedIncoming, ...existingAccepted, ...studyItems];
      _updateNotifBadge();
      const modal = document.getElementById("friendsModal");
      if (modal?.classList.contains("open")) {
        if (_friendsTab === "friends") renderFriendsList();
        else renderFriendRequests();
      }

      // Sync server streak + lastStudyDate → localStorage, then advance for today's login
      if (typeof data.streak === "number") localStorage.setItem("studyStreakDays", String(data.streak));
      if (data.lastStudyDate) localStorage.setItem("lastStudyDate", data.lastStudyDate);
      updateStudyStreak(); // idempotent — advances to today if not yet recorded
      const streakStat = document.getElementById("profileStreakStat");
      if (streakStat) streakStat.textContent = getStreakDays();
    });
    _maybeStartAppWelcomeCoachAfterAuth();
    setTimeout(maybeShowHomeIntroModal, 500);
    _appInitialDataReady = true;
    // Land straight in Study Rhema on the initial launch — the app is centered on
    // Rhema now. Home stays behind it (the reader's top-left Home button returns
    // to it). Skip when arriving via a deep link or on the desktop study shell.
    if (!_didBootLanding) {
      _didBootLanding = true;
      const _deepLink = /[?&]open=/.test(location.search || '');
      if (!_deepLink && !(typeof _isDesktopStudyShell === 'function' && _isDesktopStudyShell())) {
        _rhemaReadMode = false;
        try { resumeRhema(); } catch (e) {}
      }
    }
    hideAppLaunchScreen('ready');

    // If a data-dependent page was already visible (e.g. shown before auth resolved),
    // refresh it now so users don't stay stuck on a "sign in" or "loading" message.
    const _authReadyActivePage = document.querySelector('.screen.active');
    if (_authReadyActivePage?.id === 'habitsPage') {
      startHabitsPage();
    } else if (_authReadyActivePage?.id === 'merciesPage') {
      startMerciesFeed();
    }
  } else {
    _unsubUserDoc?.();
    _unsubUserDoc = null;
    if (_communityPostsUnsub) { _communityPostsUnsub(); _communityPostsUnsub = null; }
    _communityPosts = [];
    if (_merciesUnsub) { _merciesUnsub(); _merciesUnsub = null; }
    _merciesPosts = [];
    if (_habitsUnsub) { _habitsUnsub(); _habitsUnsub = null; }
    _habitItems = [];
    _habitsLoaded = false;
    _welcomeCoachQueuedAfterAuth = false;
    document.getElementById('appCoachOverlay')?.classList.add('hidden');
    _resumeHomeFlipAfterCoach();
    let pendingEmail = '';
    try { pendingEmail = localStorage.getItem('pendingConnectEmail') || ''; } catch {}
    const cameFromEmailLink = /[?&]emailConnected=1\b/.test(location.search);
    if (_guestMode) {
      // A returning guest skips the sign-up card and stays in the reader.
      hideAuthModal();
      _guestEnsureRhema();
    } else if (pendingEmail || cameFromEmailLink) {
      // Connecting an email ends the old sign-in: say why, and help them back in.
      _promptSignInAfterEmailChange(pendingEmail);
    } else {
      showAuthModal();
    }
    _appInitialDataReady = true;
    hideAppLaunchScreen('ready');
  }
};

// Re-apply a remembered guest choice before auth resolves (see Guest mode).
_restoreGuestMode();

// Handle case where Firebase auth resolved before DOMContentLoaded
if (window.__pendingAuthResolved) {
  window.__onAuthStateReady(window.__pendingAuthUser ?? null);
}

// ── Startup ──────────────────────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", () => {
  _appLaunchStartedAt = Date.now();
  setAppLaunchText('Opening the Word');
  initLaunchRing();
  setTimeout(() => hideAppLaunchScreen('timeout'), 2800);
  registerServiceWorker();
  initFCMForeground();

  // Detect if Material Symbols font failed to load (e.g., offline on first launch)
  // and hide icon ligature text so the UI doesn't show raw icon names
  document.fonts.ready.then(() => {
    const loaded = [...document.fonts].some(
      f => f.family.includes("Material Symbols") && f.status === "loaded"
    );
    if (!loaded) document.body.classList.add("no-icon-font");
  });
  setTimeout(() => {
    if (shouldShowInstallModal()) {
      showInstallAppModal();
    }
  }, 700);

  setTimeout(() => {
    checkForAppUpdateModal();
  }, 1000);

  const tryAppBtn = document.getElementById("tryAppVersionBtn");

  if (tryAppBtn) {
    const shouldShow =
      isMobileDevice() &&
      !isRunningAsInstalledApp();

    tryAppBtn.classList.toggle("hidden", !shouldShow);
  }

  // Initialize home screen and bottom nav state
  populateHomeScreen();
  initHomeQuickActionCarousel();
  setNavActive('home');
  showBottomNav();
  bindHomeNavCollapse();
  expandHomeNavOnEntry();
  _startHomeFlip();
  // Guests only ever see the reader — open it now rather than waiting on
  // Firebase, and ignore deep links into the rest of the app.
  if (_guestMode) _guestEnsureRhema();
  const openParam = _guestMode ? null : new URLSearchParams(location.search).get('open');
  if (openParam === 'mercies') {
    setTimeout(async () => {
      showNavPage('mercies');
      const friendUid = new URLSearchParams(location.search).get('friend');
      if (friendUid) {
        const friend = await window.Friends?.getUser?.(friendUid).catch(() => null);
        const friendName = friend?.displayName || friend?.username || 'your friend';
        savePendingMercyFriendEncouragement(friendUid, friendName);
        openPendingMercyFriendEncouragement();
      }
    }, 900);
  }
  if (openParam === 'habits') {
    setTimeout(() => showNavPage('habits'), 900);
  }
  if (openParam === 'reading-plan') {
    // The daily reminder: open today's reading itself when there's one to read.
    setTimeout(() => {
      const plan = rpActivePlan();
      const st = plan ? _rpPlanStatus(plan) : null;
      if (st && st.next && st.next.date <= st.today) rpStartReading();
      else openReadingPlanPage(plan ? 'today' : undefined);
    }, 900);
  }
  if (openParam === 'calendar') {
    setTimeout(() => handleCalendarNotificationOpen(), 900);
  }
  if (openParam === 'interp') {
    const q = new URLSearchParams(location.search);
    const sel = { book: q.get('b'), chapter: q.get('c'), startVerse: q.get('s'), endVerse: q.get('e') || q.get('s') };
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    setTimeout(() => rhemaOpenInterpretationsAt(sel), 900);
  }
  if (window.__pendingAuthResolved) setAppLaunchText('Finishing setup');

  // Preload scripture data in the background so opening the reader skips the
  // "Loading Rhēma data…" gap (and its default John 3:16 flash).
  scheduleRhemaBackgroundPreload();
});


document.addEventListener("DOMContentLoaded", () => {
  updateLessonCompletionUI();
  _syncGCalProfileStatusFromStorage();
  _bindHomeLaunchFeedback();

  REQUIRED_LESSONS.forEach(lessonId => {
    updateCompleteLessonButton(lessonId);
  });

  updatePracticeToolLocks();
});


function closeSettingsMenu() { closeYouSheet(); showNavPage('profile'); }
function openNewsFromProfile() {
  const modal = document.getElementById("updateModal");
  const title = document.getElementById("updateModalTitle");
  const notes = document.getElementById("updateModalNotes");

  if (!modal || !title || !notes) return;

  title.textContent = "What’s New";
  notes.innerHTML = UPDATE_NOTES_HTML;

  localStorage.setItem("lastSeenAppVersion", APP_VERSION);
  localStorage.setItem("hasUnreadUpdate", "false");

  const badge = document.getElementById("profileNewsBadge");
  if (badge) badge.classList.add("hidden");

  updateProfileAttention();
  _appOpenModalWithAnim(modal, 'app-modal-slide-in-right', 420);
}




function isInstalledAppMode() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function formatSessionLength(milliseconds) {
  const minutes = Math.max(1, Math.round(milliseconds / 60000));

  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  }

  const hours = Math.floor(minutes / 60);
  const leftoverMinutes = minutes % 60;

  if (leftoverMinutes === 0) {
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }

  return `${hours} hour${hours === 1 ? "" : "s"} and ${leftoverMinutes} minute${leftoverMinutes === 1 ? "" : "s"}`;
}

window.addEventListener("load", () => {
  if (!sessionStorage.getItem("sessionStartedAt")) {
    sessionStorage.setItem("sessionStartedAt", Date.now().toString());
  }
});

window.addEventListener("pagehide", () => {
  const startedAt = Number(sessionStorage.getItem("sessionStartedAt") || Date.now());
  localStorage.setItem("lastSessionLength", String(Date.now() - startedAt));
  syncUserData();
});


function openInstallModalFromProfile() {
  showInstallAppModal();
}

function showProfileFocus() {
  const overlay = document.getElementById("profileFocusOverlay");
  const profileBtn = document.getElementById("profileButton");

  overlay?.classList.remove("hidden");
  profileBtn?.classList.add("profile-pulse");
}

function hideProfileFocus() {
  const overlay = document.getElementById("profileFocusOverlay");
  const profileBtn = document.getElementById("profileButton");

  overlay?.classList.add("hidden");
  profileBtn?.classList.remove("profile-pulse");
}

function completeProfileFocusIfProfileMade() {
  if (profileData?.isCreated === true) {
    hideProfileFocus();
    localStorage.setItem("hasSeenProfileFocus", "true");
  }
}





// ── Notification permission prompt (shown after sign-up) ─────────────────────

function closeNotifPrompt() {
  document.getElementById("notifPromptModal")?.classList.remove("open");
  if (_deferWelcomeUntilNotificationPromptCloses) {
    _deferWelcomeUntilNotificationPromptCloses = false;
    setTimeout(maybeShowHomeIntroModal, 250);
  }
}

function syncNotificationPermissionUI(permission = (typeof Notification !== "undefined" ? Notification.permission : "default")) {
  const granted = permission === "granted";
  if (granted) closeNotifPrompt();
  document.getElementById("reminderNotifWarning")?.classList.toggle("hidden", granted);
  updateReminderButtonUI();
}

async function enableNotificationsFromPrompt() {
  const btn = document.getElementById("notifPromptModal")?.querySelector(".notif-prompt-enable-btn");
  const inlineBtn = document.querySelector(".reminder-notif-enable-btn");
  if (inlineBtn) inlineBtn.disabled = true;
  if (btn) { btn.disabled = true; btn.textContent = "Enabling…"; }
  try {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      const user = window.Auth?.getCurrentUser();
      if (user) await window.FCM?.registerToken(user.uid).catch(() => {});
    }
    syncNotificationPermissionUI(permission);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "Enable Notifications"; }
    if (inlineBtn) inlineBtn.disabled = false;
  }
}

// ── FCM Reminders ────────────────────────────────────────────────────────────

function updateReminderButtonUI() {
  const btn  = document.getElementById("profileNotificationBtn");
  const text = document.getElementById("profileNotificationBtnText");
  const icon = btn?.querySelector(".material-symbols-outlined");
  if (!btn || !text) return;

  const enabled = localStorage.getItem("reminderEnabled") === "true";
  text.textContent = enabled ? "Reminders On" : "Set Reminders";
  if (icon) icon.textContent = enabled ? "alarm_on" : "alarm";
  btn.classList.toggle("notifications-enabled", enabled);
}

function openReminderModal() {
  const modal = document.getElementById("reminderModal");
  if (!modal) return;

  const savedTime = localStorage.getItem("reminderTime") || "08:00";
  const savedFreq = localStorage.getItem("reminderFrequency") || "daily";
  const input = document.getElementById("reminderTimeInput");
  if (input) input.value = savedTime;
  const radios = modal.querySelectorAll("input[name='reminderFreq']");
  radios.forEach(r => { r.checked = r.value === savedFreq; });

  const disableBtn = document.getElementById("disableReminderBtn");
  if (disableBtn) disableBtn.style.display = localStorage.getItem("reminderEnabled") === "true" ? "block" : "none";

  const notifWarning = document.getElementById("reminderNotifWarning");
  if (notifWarning) {
    const granted = typeof Notification !== "undefined" && Notification.permission === "granted";
    notifWarning.classList.toggle("hidden", granted);
  }

  modal.classList.add("open");
}

function closeReminderModal(event) {
  if (event && event.target?.id !== "reminderModal") return;
  document.getElementById("reminderModal")?.classList.remove("open");
}

function closeReminderModalDirect() {
  document.getElementById("reminderModal")?.classList.remove("open");
}

async function saveReminderSettings() {
  const user = window.Auth?.getCurrentUser();
  if (!user) {
    alert("Sign in to set reminders.");
    return;
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    alert("Please allow notifications in your browser or device settings to enable reminders.");
    return;
  }
  syncNotificationPermissionUI(permission);

  const timeInput = document.getElementById("reminderTimeInput");
  const freqRadio = document.querySelector("input[name='reminderFreq']:checked");
  const time = timeInput?.value || "08:00";
  const frequency = freqRadio?.value || "daily";
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  let token;
  try {
    token = await window.FCM?.registerToken(user.uid);
  } catch (e) {
    alert("Could not register for notifications:\n\n" + (e?.message || String(e)));
    return;
  }
  if (!token) {
    alert("No notification token returned. Try closing and reopening the app, then try again.");
    return;
  }

  const saved = await window.FCM?.saveReminder(user.uid, { time, frequency, timezone });
  if (!saved) {
    alert("Could not save reminder. Please try again.");
    return;
  }

  localStorage.setItem("reminderEnabled", "true");
  localStorage.setItem("reminderTime", time);
  localStorage.setItem("reminderFrequency", frequency);

  closeReminderModalDirect();
  updateReminderButtonUI();
  alert(`Reminder set for ${time} (${frequency})!`);
}

async function disableReminders() {
  const user = window.Auth?.getCurrentUser();
  if (!user) return;
  if (!confirm("Disable Greek study reminders?")) return;

  const token = localStorage.getItem("fcmToken");
  if (token) await window.FCM?.removeToken(user.uid, token);
  await window.FCM?.disableReminder(user.uid);

  localStorage.setItem("reminderEnabled", "false");
  localStorage.removeItem("reminderTime");
  localStorage.removeItem("reminderFrequency");

  closeReminderModalDirect();
  updateReminderButtonUI();
  alert("Reminders disabled.");
}

(function () {
  function initScrollFade(card) {
    if (!card || card._scrollFadeInit) return;
    card._scrollFadeInit = true;

    const fade = document.createElement('div');
    fade.className = 'modal-scroll-fade';
    card.appendChild(fade);

    function check() {
      const scrollable = card.scrollHeight > card.clientHeight + 4;
      const atBottom = card.scrollTop + card.clientHeight >= card.scrollHeight - 20;
      card.classList.toggle('has-scroll-fade', scrollable);
      fade.style.opacity = (scrollable && !atBottom) ? '1' : '0';
    }

    card.addEventListener('scroll', check, { passive: true });
    new ResizeObserver(check).observe(card);
    check();
  }

  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    new MutationObserver(() => {
      if (overlay.classList.contains('open')) {
        const card = overlay.querySelector('.modal-card');
        if (card) requestAnimationFrame(() => initScrollFade(card));
      }
    }).observe(overlay, { attributes: true, attributeFilter: ['class'] });
  });
})();

setInterval(() => {
  if (_pendingMercyFriendEncouragement) refreshPendingMercyFriendEncouragement();
}, 60000);

// ── Friends ───────────────────────────────────────────────────────────────────

const FRIEND_RANKS = PROFILE_RANKS.map(({ xp, title }) => ({ xp, title }));
let _rhemaTextMode = localStorage.getItem('rhemaTextMode') === 'critical' ? 'critical' : 'majority';
let _rhemaEnglishMode = localStorage.getItem('rhemaEnglishVersion') === 'BSB' ? 'BSB' : 'MSB';
let _rhemaOTLayer = localStorage.getItem('rhemaOTLayer') === 'lxx' ? 'lxx' : 'hebrew';

window.RhemaBookNames = RHEMA_BOOK_NAMES;
window.RhemaBookAbbr = RHEMA_BOOK_ABBR;
window.RhemaNTBookOrder = RHEMA_NT_BOOK_ORDER;
window.RhemaBookOrder = RHEMA_BOOK_ORDER;
Object.assign(RHEMA_ENGLISH_BIBLE_DICT, {
  // OT weights, measures, money, and time.
  cubit: 'A common ancient length based on the forearm, roughly 18 inches or 45 cm, though exact values varied. A long cubit could be larger.',
  span: 'A small length from thumb to little finger with the hand spread, roughly 9 inches or 23 cm.',
  handbreadth: 'A small length about the width of a hand, roughly 3 inches or 7.5 cm.',
  reed: 'A measuring rod. In Ezekiel it is usually about 6 long cubits, roughly 10 feet or 3 meters; exact value depends on the passage.',
  ephah: 'A dry measure for grain, roughly 22 liters or about 5.8 gallons. Treat conversions as approximate.',
  bath: 'A liquid measure roughly equal to an ephah, about 22 liters or 5.8 gallons.',
  homer: 'A large dry or liquid measure, about 10 ephahs or 10 baths, roughly 220 liters or 58 gallons.',
  kor: 'A large measure roughly equal to a homer, about 220 liters or 58 gallons.',
  omer: 'A dry measure equal to one-tenth of an ephah, roughly 2.2 liters or about 2 quarts.',
  seah: 'A dry measure about one-third of an ephah, roughly 7 liters or 7.5 quarts.',
  hin: 'A liquid measure of roughly 3.7 liters or about 1 gallon.',
  log: 'A small liquid measure, roughly one-third liter or about 0.3 liter.',
  shekel: 'A weight and later a money term. As a weight it was roughly 11 grams or 0.4 oz, but standards varied.',
  gerah: 'A small weight equal to one-twentieth of a shekel.',
  bekah: 'A half-shekel weight.',
  mina: 'A large weight or money unit. In OT settings it is often about 50 or 60 shekels depending on the standard; conversions vary.',
  talent: 'A very large weight or money unit, often about 3,000 shekels. Approximate weight around 75 lb or 34 kg, with variation by standard.',
  denarius: 'A Roman silver coin commonly treated as about a day wage for a laborer in NT settings.',
  drachma: 'A Greek silver coin, roughly comparable to a denarius in many NT-era settings.',
  stater: 'A coin worth several drachmas; in Matthew 17 it is enough for the temple tax for two people.',
  lepton: 'A tiny copper coin, the smallest Jewish coin mentioned in the NT; often translated mite.',
  mite: 'An older English word for a very small coin, usually referring to the lepton in the widow story.',
  quadrant: 'A small Roman coin, worth two lepta.',
  watch: 'A division of the night for keeping guard. Jewish and Roman systems divided the night differently, so check the setting.',
  passover: 'Israelite feast remembering deliverance from Egypt. In the NT it also forms the setting for Jesus\' death.',
  pentecost: 'A feast fifty days after Passover, also called Weeks. In Acts 2 it is the setting for the Spirit being given.',
  tabernacles: 'Feast of Booths/Shelters, remembering wilderness dwelling and celebrating harvest.',
  unleavened: 'Bread made without leaven. In Exodus and Passover contexts it is tied to haste, separation, and remembrance.',
  sabbath: 'The seventh day of rest. In Scripture it can mark creation rest, covenant rhythm, worship, and mercy.',
  jubilee: 'The fiftieth-year release described in Leviticus 25, involving rest, release, and return of inherited land.',

  // OT place, worship, priesthood, and object terms.
  tabernacle: 'The portable sanctuary used by Israel in the wilderness, centered on God dwelling among His people.',
  temple: 'The permanent sanctuary in Jerusalem. Depending on context it can also refer figuratively to God\'s dwelling among His people.',
  altar: 'A place of offering or sacrifice. Context decides whether it is for burnt offerings, incense, or another use.',
  ark: 'Can refer to Noah\'s boat or the ark of the covenant. In worship contexts, the ark represented God\'s covenant presence with Israel.',
  mercyseat: 'The cover of the ark of the covenant, associated with atonement imagery in the tabernacle/temple system.',
  ephod: 'A priestly garment. In some passages it is connected with seeking guidance; in others, misuse of an ephod becomes idolatrous.',
  breastpiece: 'A priestly item worn by the high priest, associated with the tribes of Israel and priestly representation.',
  urim: 'Part of the Urim and Thummim, priestly means of seeking judgment or guidance. Exact mechanics are not fully known.',
  thummim: 'Part of the Urim and Thummim, priestly means of seeking judgment or guidance. Exact mechanics are not fully known.',
  laver: 'A basin for washing in tabernacle/temple service.',
  menorah: 'A lampstand, especially the seven-branched lampstand in the tabernacle/temple.',
  lampstand: 'A stand holding lamps. In worship contexts it often refers to the tabernacle/temple lampstand.',
  incense: 'Fragrant material burned in worship. It can be associated with priestly service and prayer imagery.',
  offering: 'A gift or sacrifice brought to God. The kind of offering matters: burnt, grain, peace, sin, guilt, wave, or freewill.',
  burnt: 'In "burnt offering," the whole animal offering was burned on the altar, often expressing dedication to God.',
  grain: 'In "grain offering," a gift from produce, often flour, oil, and frankincense. Context tells whether ordinary food or offering is meant.',
  peaceoffering: 'A sacrifice associated with fellowship, thanksgiving, vow, or freewill worship. Often includes a shared meal.',
  sinoffering: 'An offering connected with purification and dealing with sin/uncleanness under the Mosaic system.',
  guiltoffering: 'An offering associated with guilt, restitution, and repair under the Mosaic system.',
  waveoffering: 'An offering presented before the Lord by a waving motion. It marked something as given or set apart.',
  firstfruits: 'The first part of produce given to God, recognizing Him as source and owner of the harvest.',
  tithe: 'A tenth. In OT law it is tied to support for Levites, worship, and care; details vary by passage.',
  levite: 'A member of the tribe of Levi, often associated with tabernacle/temple service.',
  priest: 'One who serves in worship and represents people before God. In Israel this role is tied especially to Aaron\'s line.',
  nazirite: 'A person under a special vow involving separation, usually avoiding wine, hair cutting, and contact with the dead.',
  unclean: 'A ritual status in OT law, not always the same as morally sinful. Context shows whether ritual, moral, or symbolic concerns are in view.',
  clean: 'In OT law, a status allowing participation in worship/community life. It can be ritual, dietary, or moral depending on context.',
  leprosy: 'Older Bible translation term for various skin diseases or surface conditions, not always modern Hansen\'s disease.',
  circumcision: 'The covenant sign given to Abraham and his male descendants. In the NT it can be discussed literally or as a symbol.',
  cherubim: 'Heavenly beings associated with God\'s presence, throne imagery, and guarding sacred space.',
  seraphim: 'Heavenly beings in Isaiah 6 associated with God\'s holiness and worship.',
  teraphim: 'Household idols or images. Biblical passages usually present them negatively or ambiguously.',
  asherah: 'A Canaanite goddess or cult object associated with idolatrous worship in Israel\'s surroundings.',
  baal: 'A Canaanite title/name meaning lord/master, often referring to a storm/fertility deity opposed in Israel\'s worship.',
  molech: 'A deity associated with forbidden child sacrifice in OT texts.',
  highplace: 'A worship site, often elevated. In OT narratives high places may be condemned when tied to idolatry or unauthorized worship.',
  gehenna: 'A term associated with final judgment in NT usage, drawn from the Valley of Hinnom imagery near Jerusalem.',
  hades: 'The realm of the dead in biblical usage; not always identical with final judgment.',
  sheol: 'The OT term for the realm of the dead or grave. It can describe death broadly, not necessarily final judgment.',

  // OT names and places. Meanings are traditional and sometimes debated.
  adam: 'Name related to humanity/man and the ground word in Hebrew. In context it may mean Adam personally or humanity.',
  eve: 'Traditionally connected with life/living, because she is called mother of all living.',
  noah: 'Traditionally connected with rest or comfort in Genesis 5:29.',
  abram: 'Traditionally understood as exalted father.',
  abraham: 'Genesis explains the name as father of a multitude.',
  sarai: 'Earlier name of Sarah; traditional meanings are debated, often connected with princess/noblewoman.',
  sarah: 'Means princess or noblewoman.',
  isaac: 'Connected with laughter in Genesis.',
  jacob: 'Connected with heel/grasping and later with his story of struggle and striving.',
  israel: 'Given to Jacob after wrestling; commonly explained as he struggles with God or God strives. Exact nuance is debated.',
  joseph: 'Connected with the idea may he add in Genesis 30:24.',
  moses: 'Explained in Exodus as drawn out, connected with being drawn from the water.',
  joshua: 'Means Yahweh saves or the LORD saves; same basic name behind Jesus in Greek form.',
  caleb: 'Name meaning is debated; sometimes connected with dog, but the biblical character is known for wholehearted faithfulness.',
  david: 'Traditionally understood as beloved.',
  solomon: 'Related to peace/shalom.',
  samuel: 'Traditionally connected with heard by God or asked of God.',
  saul: 'Means asked for or requested.',
  elijah: 'Means my God is Yahweh.',
  elisha: 'Means God is salvation.',
  isaiah: 'Means Yahweh saves.',
  jeremiah: 'Meaning is debated; often explained as Yahweh appoints/exalts/throws.',
  ezekiel: 'Means God strengthens.',
  daniel: 'Means God is my judge.',
  hosea: 'Related to salvation/rescue.',
  joel: 'Means Yahweh is God.',
  jonah: 'Means dove.',
  micah: 'Shortened form meaning who is like Yahweh?',
  nahum: 'Means comfort.',
  habakkuk: 'Meaning uncertain; often associated with embrace.',
  zephaniah: 'Means Yahweh has hidden/protected.',
  haggai: 'Related to festival/feast.',
  zechariah: 'Means Yahweh remembers.',
  malachi: 'Means my messenger.',
  bethlehem: 'Means house of bread.',
  bethel: 'Means house of God.',
  jerusalem: 'Name meaning is debated; often connected with foundation/city of peace.',
  zion: 'A hill/fortress name in Jerusalem, later used for Jerusalem, God\'s people, or future hope depending on context.',
  egypt: 'A major ancient nation; in biblical narrative it can be literal Egypt or a symbol of bondage/rescue depending on context.',
  babylon: 'Ancient empire/city. Later biblical usage can symbolize proud human power opposed to God.',

  // NT context terms and names.
  pharisee: 'A Jewish religious group known for attention to law, purity, and tradition. The NT portrays individuals differently, so do not flatten every Pharisee into one stereotype.',
  sadducee: 'A Jewish priestly/aristocratic group associated with the temple and denial of resurrection.',
  scribe: 'A trained expert in Scripture or legal interpretation.',
  synagogue: 'A local Jewish gathering place for Scripture reading, teaching, prayer, and community life.',
  sanhedrin: 'The Jewish ruling council in Jerusalem in NT settings.',
  gentile: 'A non-Jew. Context decides whether the emphasis is ethnic, covenantal, social, or mission-related.',
  samaritan: 'A person from Samaria. Jews and Samaritans had deep historical and religious tensions in the NT period.',
  publican: 'Older term for tax collector. Tax collectors were often socially despised because of association with Rome and abuses.',
  tax: 'In NT settings, taxes often relate to Roman rule, local collectors, social tension, and questions about loyalty or justice.',
  collector: 'In "tax collector," this refers to someone collecting taxes. NT tax collectors were often socially despised because of Roman association and possible exploitation.',
  taxcollector: 'A collector of taxes, often viewed negatively in NT settings because of Roman association and possible exploitation.',
  centurion: 'A Roman military officer, commonly over about one hundred soldiers.',
  praetorium: 'A governor\'s headquarters or official residence.',
  legion: 'A large Roman military unit. In ordinary Roman use it could be several thousand soldiers; in Mark 5 it signals a great number.',
  apostle: 'A sent messenger or authorized representative; in the NT often a commissioned witness of Christ.',
  deacon: 'A servant or minister. In church contexts it can refer to an appointed servant-leader.',
  elder: 'A recognized leader. In church contexts, elders shepherd and oversee; in Jewish contexts, elders can be civic/religious leaders.',
  overseer: 'A guardian or supervisor. In church context, a pastoral leadership term.',
  parable: 'A comparison or story used to make a point, often inviting the hearer to respond.',
  beatitude: 'A blessing statement, especially the "Blessed are..." sayings of Jesus.',
  hosanna: 'A Hebrew/Aramaic expression originally meaning save, please; in the Gospels it functions as praise/acclamation.',
  amen: 'Means truly or so be it. Jesus often uses it to introduce solemn, reliable statements.',
  rabbi: 'Teacher or master, used as a respectful address for a Jewish teacher.',
  messiah: 'Anointed one. In Greek this is Christ.',
  holyspirit: 'Refers to the Spirit of God. Context determines whether the verse emphasizes presence, empowerment, guidance, holiness, or God\'s personal action.',
  sonofman: 'A title Jesus uses often. It can echo ordinary humanity and Daniel 7\'s figure who receives authority, so context matters.',
  sonofgod: 'A title used in several ways, including royal/Messianic identity and unique relationship to God. Let the passage shape the emphasis.',
  kingdomofgod: 'A phrase for God\'s reign/rule and the life associated with it. Context decides whether the focus is present reality, future hope, or authority.',
  kingdomofheaven: 'Matthew\'s common phrase, usually parallel to kingdom of God, emphasizing God\'s reign/rule.',
  jesus: 'Greek form of Joshua, meaning Yahweh saves or the LORD saves.',
  peter: 'Means rock/stone, a name Jesus gives Simon.',
  cephas: 'Aramaic name meaning rock, equivalent to Peter.',
  paul: 'Roman name meaning small or little; Saul is his Hebrew/Jewish name.',
  barnabas: 'Acts explains the name as son of encouragement.',
  thomas: 'Means twin.',
  boanerges: 'Explained in Mark as sons of thunder.',
  immanuel: 'Means God with us.',
  golgotha: 'Means place of a skull.',
  calvary: 'Traditional English/Latin-derived name corresponding to Golgotha, place of a skull.',
  gethsemane: 'Traditionally understood as oil press, the garden area where Jesus prayed before arrest.',
  mammon: 'Wealth or possessions, often personified as a rival master in Jesus\' teaching.',
  gehenna: 'A term associated with judgment in NT usage, drawn from the Valley of Hinnom imagery near Jerusalem.'
});
Object.assign(RHEMA_ENGLISH_BIBLE_DICT, {
  adar: 'Twelfth month of the Hebrew calendar, roughly February/March.',
  nisan: 'First month of the Hebrew religious calendar, roughly March/April. Passover occurs in this month.',
  sivan: 'Third month of the Hebrew calendar, roughly May/June.',
  tammuz: 'Fourth month of the Hebrew calendar, roughly June/July.',
  av: 'Fifth month of the Hebrew calendar, roughly July/August.',
  elul: 'Sixth month of the Hebrew calendar, roughly August/September.',
  tishri: 'Seventh month of the Hebrew calendar, roughly September/October.',
  chislev: 'Ninth month of the Hebrew calendar, roughly November/December.',
  tevet: 'Tenth month of the Hebrew calendar, roughly December/January.',
  shebat: 'Eleventh month of the Hebrew calendar, roughly January/February.',
  lot: 'Can mean an object used for decision-making or an assigned portion/share. In names, Lot is also Abraham\'s nephew.',
  lots: 'Objects used for making a decision or assigning portions. The practice appears in both OT and NT settings.',
  oracle: 'A message or revelation from God. In some contexts it can refer to the inner sanctuary or sacred utterances.',
  burden: 'In prophetic books, "burden" can mean an oracle or weighty message, not just something carried.',
  woe: 'A serious warning, lament, or announcement of coming trouble; stronger than casual sadness.',
  remnant: 'A surviving or remaining group. In prophetic contexts it often refers to those preserved after judgment or exile.',
  exile: 'Forced removal from homeland. In the OT it especially refers to Israel/Judah being taken by foreign powers.',
  diaspora: 'The scattered Jewish communities living outside the land of Israel.',
  sojourner: 'A resident foreigner or temporary dweller. OT law often gives special concern for sojourners.',
  stranger: 'Often means foreigner or resident outsider rather than an unknown person. Context decides.',
  proselyte: 'A Gentile convert to Judaism.',
  eunuch: 'A castrated male or court official; in some contexts the term may refer broadly to a royal official.',
  concubine: 'A secondary wife or woman in a recognized but lower-status marriage arrangement in ancient settings.',
  betrothal: 'A binding marriage pledge stronger than modern engagement. Breaking betrothal could require formal divorce.',
  dowry: 'Marriage payment or gift, depending on culture and context.',
  kinsman: 'A relative, often with family responsibility. In Ruth, the kinsman-redeemer concept is important.',
  goel: 'Hebrew term often translated kinsman-redeemer or redeemer, referring to a relative who acts to restore family loss or rights.',
  birthright: 'The special inheritance/status of the firstborn son in ancient family structures.',
  firstborn: 'Can mean the first child born or a status of rank/inheritance. Context matters.',
  genealogy: 'A family line or ancestry list. Biblical genealogies often show identity, promise, legitimacy, and continuity.',
  tribe: 'A major kinship group in Israel descended from one of Jacob\'s sons, or a broad people-group division.',
  clan: 'A family subdivision within a tribe.',
  lotinheritance: 'Land or portion assigned by lot, especially in Joshua and tribal inheritance contexts.',
  inheritance: 'Can mean land, family possession, promised blessing, or future share from God depending on context.',
  threshingfloor: 'A flat place where grain was separated from chaff. It can become a significant setting for judgment, provision, or worship.',
  winepress: 'A place for pressing grapes. Prophets may use winepress imagery for harvest, abundance, or judgment.',
  cistern: 'A pit or reservoir for collecting water, sometimes dry and used as a holding place.',
  threshing: 'Separating grain from husks/chaff. Often used literally and as imagery for judgment or separation.',
  chaff: 'The husk/waste separated from grain; often imagery for what is worthless or blown away.',
  yoke: 'A wooden bar for animals pulling together. Figuratively it can mean burden, service, slavery, or discipleship.',
  horn: 'Can mean an animal horn, altar horn, musical horn, or a symbol of strength/power.',
  signet: 'A seal ring or stamp used to mark authority, ownership, or approval.',
  sackcloth: 'Coarse cloth worn as a sign of mourning, grief, repentance, or humiliation.',
  ashes: 'Often associated with mourning, grief, repentance, or human frailty.',
  fast: 'To abstain from food for a time, often connected with mourning, prayer, humility, or seeking God.',
  fasting: 'The practice of abstaining from food for a time, often with prayer, mourning, or humility.',
  lament: 'A cry of grief, protest, or sorrow directed to God or spoken over loss.',
  selah: 'A term in Psalms. Exact meaning is uncertain; likely a musical/liturgical marker or pause.',
  maskil: 'A heading in some Psalms. Meaning uncertain; often associated with instruction, contemplation, or a skillful psalm.',
  miktam: 'A Psalm heading term with uncertain meaning.',
  shigionoth: 'A musical/liturgical term in Habakkuk 3; exact meaning uncertain.',
  hessed: 'Often transliterated hesed. Refers to loyal love, covenant kindness, mercy, or steadfast love depending on context.',
  shalom: 'Peace, wholeness, well-being, completeness, and harmony.',
  amen: 'Means truly, surely, or so be it. It can affirm truth, agreement, or solemn certainty.',
  hallelujah: 'Means praise Yah or praise the LORD.',
  maranatha: 'Aramaic expression usually understood as Our Lord, come or Our Lord has come; context and spacing are debated.',
  abba: 'Aramaic address meaning father. In NT prayer language it expresses direct address to God as Father.',
  hosanna: 'Originally save, please; in the Gospels it functions as praise/acclamation.',
  corban: 'A gift dedicated to God. In Mark 7 it appears in a controversy about using religious dedication to avoid family responsibility.',
  raca: 'An insult in Matthew 5. Exact force is debated, but it is contemptuous speech.',
  gehenna: 'A term associated with judgment in NT usage, drawn from the Valley of Hinnom imagery near Jerusalem.',
  beatitudes: 'Blessing statements, especially Jesus\' "Blessed are..." sayings.',
  woes: 'Serious warnings or lament-like announcements of coming trouble.',
  antichrist: 'A term in John\'s letters for one opposed to Christ or denying Him; later Christian usage also connects it with end-time opposition.',
  beast: 'In apocalyptic passages, a symbolic figure or empire-like power opposed to God. Context and genre matter.',
  dragon: 'In Revelation, a symbolic figure identified with Satan.',
  lampstands: 'In Revelation, lampstands symbolize churches; in OT/temple settings the lampstand is a worship object.',
  seals: 'Can mean marks of ownership/authority or, in Revelation, sealed judgments/scroll seals.',
  trumpet: 'Can be a musical/signal instrument. In biblical imagery it can announce worship, war, warning, or divine action.',
  vial: 'Older translation term for bowl in Revelation judgments.',
  bowl: 'A vessel; in Revelation, bowls are symbolic containers of judgment.',
  scroll: 'A rolled writing material. In Scripture it can refer to written revelation, legal records, or symbolic heavenly records.',
  bookoflife: 'A symbolic record of those belonging to life/God. Context shapes the details.',
  lamb: 'Can mean a young sheep or sacrificial imagery. In John/Revelation, Lamb is a major title/image for Jesus.',
  lionofjudah: 'Messianic image from Judah imagery, especially Genesis 49 and Revelation 5.',
  rootofdavid: 'Messianic title/image connected with Davidic promise and Isaiah imagery.',
  branch: 'A messianic image in several prophets, using growth/shoot imagery for the promised ruler.',
  cornerstone: 'A key stone in a building. Biblically it can symbolize foundation, honor, rejection, or Christ depending on context.',
  stumblingstone: 'Stone imagery for offense or stumbling, used in prophetic/NT texts for rejection of God\'s chosen stone.',
  newcovenant: 'A covenant promise especially associated with Jeremiah 31 and picked up in the NT. Context determines the emphasis.',
  oldcovenant: 'Usually refers to the Mosaic covenant or prior covenant arrangement in contrast with the new covenant.',
  dayofthelord: 'Prophetic phrase for decisive divine intervention, often involving judgment, rescue, or both.',
  lastdays: 'A phrase for the climactic period of God\'s purposes. NT writers can speak of the last days as already underway.',
  age: 'Can mean a time period, world order, or era. Context decides whether it is this age, the age to come, or a general period.',
  ageofages: 'A phrase expressing eternity or ages upon ages, depending on translation.',
  lakeoffire: 'Apocalyptic image in Revelation associated with final judgment.',
  seconddeath: 'Phrase in Revelation associated with final judgment.',
  tribulation: 'Pressure, distress, trouble, or affliction. Context determines whether ordinary suffering or a specific end-time period is meant.',
  abomination: 'Something detestable, often connected to idolatry or severe covenant violation.',
  desolation: 'Devastation or abandonment. In prophetic phrases it can connect with judgment imagery.',
  abominationofdesolation: 'Prophetic phrase from Daniel used by Jesus. It points to a desecrating event connected with judgment; details are debated.',
  judgmentseat: 'A place of official judgment. In NT settings it can refer to Roman authority or God/Christ\'s evaluative judgment depending on context.',
  bema: 'Greek term for judgment seat or tribunal platform; often used of official evaluation or public judgment.',
  praetorium: 'Governor\'s headquarters or official residence in Roman administration.',
  scourge: 'To whip or flog. Roman scourging was severe and often part of punishment before crucifixion.',
  crucifixion: 'Roman execution by being fixed to a cross. It was public, shameful, and brutal.',
  cross: 'Roman instrument of execution. In NT teaching it also becomes a symbol of Jesus\' death and of discipleship cost.',
  veil: 'A curtain or covering. In temple contexts, the veil separated sacred space; in 2 Corinthians it can be used figuratively.',
  veiltemple: 'Temple curtain separating holy spaces; its tearing at Jesus\' death is narratively significant.',
  holies: 'In "Holy of Holies," the innermost sanctuary of tabernacle/temple.',
  holyofholies: 'The innermost sanctuary of the tabernacle/temple, associated with God\'s special presence and the ark.',
  dayofatonement: 'Annual day in Leviticus 16 centered on purification/atonement for Israel and the sanctuary.',
  scapegoat: 'The goat sent away on the Day of Atonement ritual in Leviticus 16. Exact translation and symbolism are discussed.',
  azazel: 'Term in Leviticus 16 connected with the sent-away goat. Meaning is debated.',
  manna: 'Food provided for Israel in the wilderness. Later Scripture can use it as provision imagery.',
  quail: 'Birds provided as food in wilderness narratives.',
  jordan: 'Major river in Israel\'s story. Crossings of the Jordan often mark transition into promise or new stages.',
  galilee: 'Northern region of Israel where much of Jesus\' ministry occurs.',
  samaria: 'Central region between Judea and Galilee; loaded with Jewish-Samaritan history and tension.',
  judea: 'Southern region around Jerusalem in NT geography.',
  decapolis: 'A group of largely Greco-Roman cities east/southeast of Galilee.',
  caesarea: 'Important Roman administrative city on the Mediterranean coast.',
  capernaum: 'Town on the Sea of Galilee that served as a major base in Jesus\' ministry.',
  nazareth: 'Town in Galilee where Jesus grew up.',
  bethany: 'Village near Jerusalem associated with Mary, Martha, Lazarus, and events near Jesus\' final week.',
  bethsaida: 'Fishing village/town near the Sea of Galilee; associated with several disciples and miracles.',
  jericho: 'Ancient city near the Jordan valley, important in both OT conquest narratives and NT stories.',
  cana: 'Village in Galilee associated with Jesus turning water into wine.',
  patmos: 'Island associated with John receiving Revelation.',
  ephesus: 'Major city in Asia Minor, important in Acts, Ephesians, and Revelation.',
  corinth: 'Major Greek city known for commerce; Paul ministered there and wrote to its church.',
  philippi: 'Roman colony in Macedonia where Paul founded a church.',
  thessalonica: 'Major Macedonian city where Paul founded a church.',
  antioch: 'Important early Christian center; there are multiple cities named Antioch, so context matters.',
  tarsus: 'City in Cilicia, known as Paul\'s hometown.',
  areopagus: 'Hill/council in Athens where Paul speaks in Acts 17.',
  stoic: 'Member of a Greek philosophical school emphasizing virtue, reason, and living according to nature.',
  epicurean: 'Member of a Greek philosophical school often associated with seeking tranquility and avoiding fear of gods/death.'
});
Object.assign(RHEMA_ENGLISH_BIBLE_ALIASES, {
  oracles: 'oracle', burdens: 'burden', remnants: 'remnant', exiles: 'exile',
  sojourners: 'sojourner', strangers: 'stranger', proselytes: 'proselyte',
  eunuchs: 'eunuch', concubines: 'concubine', betrothed: 'betrothal',
  kinsmen: 'kinsman', kinsmanredeemer: 'goel', redeemer: 'goel', redeemers: 'goel',
  birthrights: 'birthright', firstborns: 'firstborn', genealogies: 'genealogy',
  tribes: 'tribe', clans: 'clan', inheritances: 'inheritance',
  threshingfloors: 'threshingfloor', winepresses: 'winepress', cisterns: 'cistern',
  yokes: 'yoke', horns: 'horn', signets: 'signet', fasted: 'fast', fasting: 'fasting',
  laments: 'lament', halleluia: 'hallelujah', alleluia: 'hallelujah',
  antichrists: 'antichrist', beasts: 'beast', dragons: 'dragon', trumpets: 'trumpet',
  vials: 'vial', bowls: 'bowl', scrolls: 'scroll', lambs: 'lamb',
  cornerstones: 'cornerstone', branch: 'branch', branches: 'branch',
  ages: 'age', tribulations: 'tribulation', abominations: 'abomination',
  desolations: 'desolation', scourged: 'scourge', scourging: 'scourge',
  crucified: 'crucifixion', veils: 'veil', scapegoats: 'scapegoat',
  nazarene: 'nazareth', nazarenes: 'nazareth', galileans: 'galilee',
  stoics: 'stoic', epicureans: 'epicurean'
});
Object.assign(RHEMA_ENGLISH_BIBLE_PHRASES, {
  'holy of holies': 'holyofholies',
  'most holy place': 'holyofholies',
  'day of atonement': 'dayofatonement',
  'book of life': 'bookoflife',
  'lion of judah': 'lionofjudah',
  'root of david': 'rootofdavid',
  'stumbling stone': 'stumblingstone',
  'new covenant': 'newcovenant',
  'old covenant': 'oldcovenant',
  'day of the lord': 'dayofthelord',
  'last days': 'lastdays',
  'lake of fire': 'lakeoffire',
  'second death': 'seconddeath',
  'abomination of desolation': 'abominationofdesolation',
  'judgment seat': 'judgmentseat',
  'holy place': 'holies',
  'holy places': 'holies',
  'veil of the temple': 'veiltemple',
  'holy spirit': 'holyspirit',
  'son of david': 'rootofdavid',
  'tax collector': 'taxcollector',
  'tax collectors': 'taxcollector',
  'threshing floor': 'threshingfloor',
  'threshing floors': 'threshingfloor',
  'wine press': 'winepress',
  'kinsman redeemer': 'goel',
  'casting lots': 'lots',
  'cast lots': 'lots',
  'this age': 'age',
  'age to come': 'age'
});
Object.assign(RHEMA_ENGLISH_BIBLE_DICT, {
  covenantlawsuit: 'Prophetic pattern where God brings a legal-style charge against His people for covenant unfaithfulness.',
  witnessstone: 'A stone or monument serving as a witness/reminder of an agreement or event.',
  pillar: 'Can be a physical column, memorial stone, or symbolic support depending on context.',
  memorial: 'An object, act, or day meant to keep an event or truth remembered before people and/or God.',
  vow: 'A solemn promise made to God. Biblical vows should be read carefully because they carry obligation.',
  oath: 'A solemn sworn statement or promise, often invoking God as witness.',
  lots: 'Objects used for making a decision or assigning portions. The practice appears in both OT and NT settings.',
  covenantcut: 'Ancient covenant-making could involve cutting animals, symbolizing the seriousness of the agreement.',
  saltcovenant: 'Phrase for a lasting covenant; salt can symbolize permanence, preservation, or loyalty in ancient settings.',
  bloodcovenant: 'A covenant ratified with blood or sacrifice. Context determines the exact ritual and meaning.',
  suzerain: 'A great king or overlord in ancient treaty language. Helpful background for some covenant discussions.',
  vassal: 'A lesser king/people bound to a greater king by treaty obligations.',
  tribute: 'Payment given to a ruler or foreign power, often as taxation, submission, or political obligation.',
  census: 'A counting of people, often for military, tax, or administrative purposes. In some biblical contexts it raises trust/obedience issues.',
  ransom: 'A price paid for release. In biblical usage it can be literal, legal, or theological depending on context.',
  pledge: 'Something given as security or guarantee. OT law regulates pledges to protect vulnerable people.',
  surety: 'A guarantee for another person\'s debt or obligation. Proverbs often warns about the risk of becoming surety.',
  usury: 'Older English term for interest on a loan. OT law especially restricts exploiting the poor through interest.',
  glean: 'To gather leftover grain or produce after harvest. OT law protected the poor, widow, orphan, and sojourner through gleaning.',
  gleaning: 'Gathering leftover harvest. In Ruth, gleaning provides the setting for provision and kindness.',
  widow: 'A woman whose husband has died. Scripture often highlights widows as vulnerable people God commands His people to protect.',
  orphan: 'A child without parental protection. Often paired with widow and sojourner as people needing justice and care.',
  fatherless: 'Often means an orphan or child without a protecting father; a frequent concern in OT justice texts.',
  poor: 'Can refer to economic need, vulnerability, humility, or dependence. Context decides the focus.',
  needy: 'Those lacking resources or protection; often paired with poor in justice and mercy contexts.',
  oppressed: 'People burdened or mistreated by power, injustice, slavery, or violence.',
  hireling: 'A hired worker. In some contexts it contrasts with someone who has true care or ownership.',
  bondservant: 'A servant/slave under obligation. English translations vary; ancient slavery/servitude does not map neatly onto one modern category.',
  slave: 'A person owned or bound in service. Biblical contexts include ancient social realities and metaphorical uses; read carefully.',
  servant: 'Can mean household servant, official, slave, or devoted representative depending on context.',
  handmaid: 'Older English for female servant or maidservant.',
  maidservant: 'A female servant. Context decides social status and role.',
  concubines: 'Secondary wives or lower-status marriage partners in ancient settings.',
  barren: 'Unable to bear children. In biblical narrative it often appears in stories of promise, shame, waiting, and divine provision.',
  womb: 'Can refer literally to pregnancy/birth or figuratively to origin, compassion, or hidden formation.',
  seed: 'Can mean plant seed, offspring/descendants, or promised line. Context is crucial.',
  offspring: 'Descendants or children. In promise passages it may have covenant significance.',
  generation: 'Can mean people living at one time, descendants, family line, or kind/type of people depending on context.',
  house: 'Can mean a building, household, family line, dynasty, temple, or people-group depending on context.',
  household: 'A family unit including relatives, servants, and dependents in ancient settings.',
  name: 'In biblical usage, name can refer not only to a label but reputation, character, authority, or presence.',
  face: 'Can mean literal face, presence, favor, or opposition depending on phrase and context.',
  hand: 'Often means power, control, agency, possession, or action, not only the body part.',
  heart: 'Often refers to the inner person: thought, will, desire, intention, and moral center.',
  bowels: 'Older English idiom for inner feelings or compassion, not merely anatomy.',
  reins: 'Older English for kidneys/inner parts, often used figuratively for deep thoughts or emotions.',
  loins: 'Can refer to the waist/hips, reproductive power, readiness for action, or descendants depending on context.',
  gird: 'Older English meaning to wrap/tie up clothing for movement or work. "Gird up" often means prepare for action.',
  girdle: 'A belt or sash used to secure garments, not modern underclothing.',
  loinsgirded: 'Idiom for readiness or preparation, because long garments were tucked up for work/travel.',
  sandals: 'Footwear. Removing sandals can signal holy ground, mourning, humility, or legal custom depending on context.',
  staff: 'A walking stick, shepherd tool, symbol of support, or authority depending on context.',
  rod: 'Can mean staff, discipline tool, measuring rod, or symbol of authority/power.',
  scepter: 'A ruler\'s staff symbolizing royal authority.',
  gate: 'City gates were places of entry, judgment, commerce, and public decision, not merely doors.',
  eldersgate: 'Elders sitting at the gate often indicates civic/legal leadership in ancient towns.',
  citygate: 'The city gate functioned as a public square, court, marketplace, and meeting place.',
  wall: 'City walls meant protection and identity. Broken walls often symbolize vulnerability or shame.',
  tower: 'A defensive structure or lookout. Figuratively it can symbolize protection or pride depending on context.',
  watchman: 'A lookout responsible to warn of danger; prophets use watchman imagery for warning and accountability.',
  shepherd: 'One who cares for sheep. Figuratively used for kings, leaders, God, or Jesus as caretaker/ruler.',
  flock: 'Can mean literal sheep/goats or figuratively God\'s people/community.',
  pasture: 'Grazing land; figuratively can suggest provision, rest, or care.',
  hireling: 'A hired worker; in John 10, contrasted with a shepherd who truly cares for the sheep.',
  vine: 'A grapevine. Figuratively can refer to Israel, fruitfulness, or in John 15 Jesus as the true vine.',
  vineyard: 'A cultivated grape field. Often used as imagery for Israel, stewardship, fruitfulness, or judgment.',
  figtree: 'A fruit tree. In biblical imagery it can signal fruitfulness, peace, judgment, or Israel depending on context.',
  olive: 'Olive tree/fruit/oil. Associated with food, light, anointing oil, and blessing.',
  anoint: 'To apply oil. It can mark consecration, healing, hospitality, or appointment to office.',
  anointed: 'One set apart or appointed, often king/priest/prophet. Messiah/Christ means Anointed One.',
  oil: 'Used for cooking, lamps, healing, hospitality, and anointing. Context decides the meaning.',
  winebibber: 'Older English insult meaning someone given to drinking wine; appears in accusations against Jesus.',
  bridegroom: 'A man getting married. Jesus uses bridegroom imagery for His presence and later expectation.',
  bride: 'A woman getting married. In biblical imagery it can represent God\'s people or the church depending on context.',
  weddingfeast: 'Wedding banquet imagery often signals joy, covenant celebration, or kingdom invitation.',
  banqueting: 'Feasting or dining. In biblical settings meals can express fellowship, honor, celebration, or conflict.',
  reclining: 'In NT meal settings people often reclined at table; this signals dining posture, not laziness.',
  bosom: 'Can mean chest/lap/close place. "Abraham\'s bosom" is an image of comfort/honor after death.',
  abrahamsbosom: 'Phrase in Luke 16 for a place of comfort/honor with Abraham; details are debated.',
  paradise: 'A place/state of blessedness. In Luke 23 and Revelation it is associated with life with God.',
  firmament: 'Older English for the expanse/sky in Genesis 1. Modern translations often use expanse.',
  deep: 'Can mean ocean depths, primeval waters, or a place/depth imagery depending on context.',
  abyss: 'Deep or bottomless place; in NT/Revelation can refer to a place associated with demonic confinement.',
  tartarus: 'Term in 2 Peter 2:4 for a place of confinement/judgment for angels; rare NT term.',
  cherub: 'Singular of cherubim, a heavenly being associated with sacred space and God\'s presence.',
  seraph: 'Singular of seraphim, heavenly being in Isaiah 6.',
  nephilim: 'Mysterious figures in Genesis 6 and Numbers 13. Interpretations vary; avoid overconfidence.',
  rephaim: 'Term connected with ancient giants/dead/shadowy figures depending on context. Interpretations vary.',
  anakim: 'Ancient people associated with great size in OT narratives.',
  amorite: 'One of the peoples in/around Canaan; sometimes used broadly for inhabitants of the land.',
  hittite: 'Ancient people/group. In OT context often listed among peoples of Canaan or surrounding regions.',
  jebusite: 'People associated with Jerusalem before David captured the city.',
  perizzite: 'One of the people groups listed in Canaan; details are limited.',
  hivite: 'One of the people groups listed in Canaan.',
  girgashite: 'One of the people groups listed in Canaan.',
  amalekite: 'People group often hostile to Israel in OT narratives.',
  edomite: 'Descendants/people of Edom, connected with Esau in biblical tradition.',
  moabite: 'Person from Moab, a nation east of the Dead Sea connected with Lot in Genesis tradition.',
  ammonite: 'Person from Ammon, a nation east of the Jordan connected with Lot in Genesis tradition.',
  philistine: 'People group on the coastal plain, often in conflict with Israel in Samuel/Kings.',
  aramean: 'Person from Aram/Syria region. Aramaic language becomes important later.',
  assyrian: 'Person/empire of Assyria, major power that conquered the northern kingdom of Israel.',
  chaldean: 'Can refer to Babylonians or a learned/astrological class depending on context.',
  magi: 'Wise men/astrologer-priests from the East in Matthew 2; not called kings in the text.',
  herodian: 'Supporter/associate of the Herodian dynasty; in the Gospels they appear in political-religious conflict.',
  zealot: 'Can mean zealous person or member/associate of a Jewish resistance movement, depending on context.',
  nicolaitans: 'Group mentioned in Revelation; exact identity and teaching are debated.',
  judaizer: 'Later term often used for those insisting Gentiles must adopt Jewish law/circumcision; not a direct biblical label.',
  gnostic: 'Later label for movements claiming special spiritual knowledge; full Gnosticism developed after the NT, so use carefully.',
  antinomian: 'Later theological label for rejecting moral obligation; not a direct biblical word.',
  legalism: 'A later label often used for misusing law/works. Be careful: biblical law observance and legalism are not always the same thing.',
  liberty: 'Freedom. In NT contexts it may refer to freedom from sin, law as covenant system, condemnation, or human masters; context decides.',
  conscience: 'Inner moral awareness or judgment. NT passages discuss weak/strong conscience and sensitivity before God.',
  stumblingblock: 'Something that causes offense, sin, or falling. Context decides whether it is a moral trap, offense, or obstacle.',
  offense: 'Can mean sin, stumbling, scandal, or cause of rejection depending on context.',
  stumbling: 'Falling or being tripped up, often figurative for sin, offense, or rejection.',
  edify: 'Older English meaning to build up, strengthen, or help another person grow.',
  edification: 'Building up or strengthening others, especially spiritually.',
  exhortation: 'Encouragement, appeal, or urgent instruction. It can be comforting or challenging.',
  longanimity: 'Older English for patience or longsuffering.',
  longsuffering: 'Patient endurance with difficult people or circumstances.',
  meekness: 'Gentleness or controlled strength, not weakness.',
  temperance: 'Self-control, especially control over desires or appetites.',
  charity: 'In older English Bible translations, often means love, not merely giving money.',
  conversation: 'In older English Bible translations, often means conduct or way of life, not only speech.',
  quicken: 'Older English meaning to make alive.',
  quickened: 'Made alive; older English form used in some translations.',
  begotten: 'Fathered/generated. In theological or familial contexts, read carefully by passage.',
  onlybegotten: 'Traditional phrase often translating unique/only one. Interpretive details vary by translation and context.',
  propitiation: 'A sacrifice or means connected with dealing with wrath/atonement. Interpretive details vary, so read with the immediate passage.',
  expiation: 'Removal or cleansing of sin/guilt. Often discussed alongside atonement language.',
  impute: 'To count, credit, or reckon something to someone.',
  reckoned: 'Counted or credited. Important in passages about righteousness, accounting, or evaluation.',
  sanctify: 'To set apart or make holy. Context decides whether status, process, or dedication is in view.',
  sanctified: 'Set apart or made holy. Context decides whether the focus is position, practice, or dedication.',
  glorify: 'To honor, make known as glorious, or bring to glory. Context decides the nuance.',
  glorified: 'Honored or brought to glory; in NT hope, can refer to future transformed life.',
  elect: 'Chosen. Context decides whether the focus is Israel, Christ, believers, a servant, or selection for a role.',
  predestination: 'Being marked out beforehand. Context and theological systems discuss details differently.',
  foreknowledge: 'Prior knowledge or relational knowing beforehand. Interpretive details vary by passage.',
  dispensation: 'Can mean stewardship/administration/arrangement in older translations, not necessarily a full theological system.',
  mystery: 'A divine truth once hidden and now revealed; not a puzzle solved by cleverness.',
  regeneration: 'Renewal or new birth language. In Matthew 19 it can refer to the renewal of all things.',
  adoption: 'Receiving the status/privilege of a son/heir. In Paul, it is family/legal imagery for belonging to God.',
  intercession: 'Appeal or prayer on behalf of another.',
  mediator: 'One who stands between parties to bring agreement or represent one to another.',
  advocate: 'Helper or representative who speaks on behalf of another.',
  paraclete: 'Helper/Advocate/Comforter; title used in John for the Holy Spirit, and related language for Jesus as advocate.',
  comforter: 'Helper, advocate, or encourager. In John, Comforter often refers to the Holy Spirit.',
  testament: 'Can mean covenant or will depending on context and translation tradition.',
  epistle: 'A letter, especially NT letters written to churches or individuals.',
  apocalypse: 'Unveiling or revelation; not simply disaster. Revelation is apocalyptic prophecy with symbolic imagery.',
  psalm: 'A sacred song, poem, or prayer, often from Israel\'s worship collection.',
  proverb: 'A compact wisdom saying, usually general wisdom rather than a mechanical promise.',
  lamentation: 'Expression of grief or mourning; Lamentations is a book of poetic grief over Jerusalem.',
  oraclebreastpiece: 'Priestly breastpiece associated with judgment/decision-making before the Lord.',
  citiesofrefuge: 'Cities where someone accused of manslaughter could flee for legal protection until trial.',
  avengerofblood: 'Family representative responsible for pursuing justice in homicide cases within OT legal structures.'
});
Object.assign(RHEMA_ENGLISH_BIBLE_ALIASES, {
  vows: 'vow', oaths: 'oath', memorials: 'memorial', pillars: 'pillar',
  censuses: 'census', ransoms: 'ransom', pledges: 'pledge', sureties: 'surety',
  gleaned: 'glean', gleanings: 'gleaning', widows: 'widow', orphans: 'orphan',
  fatherless: 'fatherless', hirelings: 'hireling', bondservants: 'bondservant',
  slaves: 'slave', servants: 'servant', handmaids: 'handmaid', maidservants: 'maidservant',
  barren: 'barren', wombs: 'womb', seeds: 'seed', households: 'household',
  names: 'name', faces: 'face', hands: 'hand', hearts: 'heart', loins: 'loins',
  girded: 'gird', girdle: 'girdle', sandals: 'sandals', staves: 'staff',
  staffs: 'staff', rods: 'rod', scepters: 'scepter', gates: 'gate',
  walls: 'wall', towers: 'tower', watchmen: 'watchman', shepherds: 'shepherd',
  flocks: 'flock', pastures: 'pasture', vines: 'vine', vineyards: 'vineyard',
  figtrees: 'figtree', olives: 'olive', anointed: 'anointed', anointing: 'anoint',
  bridegrooms: 'bridegroom', brides: 'bride', banquets: 'banqueting',
  reclined: 'reclining', paradise: 'paradise', firmaments: 'firmament',
  deeps: 'deep', abysses: 'abyss', cherubs: 'cherub', seraphs: 'seraph',
  amorites: 'amorite', hittites: 'hittite', jebusites: 'jebusite',
  perizzites: 'perizzite', hivites: 'hivite', girgashites: 'girgashite',
  amalekites: 'amalekite', edomites: 'edomite', moabites: 'moabite',
  ammonites: 'ammonite', philistines: 'philistine', arameans: 'aramean',
  assyrians: 'assyrian', chaldeans: 'chaldean', herodians: 'herodian',
  zealots: 'zealot', offenses: 'offense', edified: 'edify', edifies: 'edify',
  quickened: 'quickened', quickens: 'quicken', begat: 'begotten',
  imputed: 'impute', imputes: 'impute', reckons: 'reckoned',
  sanctifies: 'sanctify', sanctified: 'sanctified', glorifies: 'glorify',
  glorified: 'glorified', elected: 'elect', mysteries: 'mystery',
  epistles: 'epistle', psalms: 'psalm', proverbs: 'proverb', lamentations: 'lamentation'
});
Object.assign(RHEMA_ENGLISH_BIBLE_PHRASES, {
  'covenant lawsuit': 'covenantlawsuit',
  'witness stone': 'witnessstone',
  'covenant of salt': 'saltcovenant',
  'blood covenant': 'bloodcovenant',
  'cut a covenant': 'covenantcut',
  'made a covenant': 'covenant',
  'cities of refuge': 'citiesofrefuge',
  'city of refuge': 'citiesofrefuge',
  'avenger of blood': 'avengerofblood',
  'kinsman redeemer': 'goel',
  'birth right': 'birthright',
  'threshing floor': 'threshingfloor',
  'city gate': 'citygate',
  'elders at the gate': 'eldersgate',
  'gird up': 'gird',
  'gird up your loins': 'loinsgirded',
  'abraham s bosom': 'abrahamsbosom',
  'abraham\u2019s bosom': 'abrahamsbosom',
  'wedding feast': 'weddingfeast',
  'wine bibber': 'winebibber',
  'true vine': 'vine',
  'fig tree': 'figtree',
  'olive tree': 'olive',
  'only begotten': 'onlybegotten',
  'only-begotten': 'onlybegotten',
  'holy ghost': 'holyspirit',
  'comforter': 'comforter',
  'judgment seat of christ': 'judgmentseat',
  'bema seat': 'bema',
  'new birth': 'regeneration',
  'born again': 'regeneration',
  'word of god': 'word',
  'word of the lord': 'oracle',
  'living water': 'water',
  'bread of life': 'bread',
  'lamb of god': 'lamb',
  'son of perdition': 'antichrist',
  'man of lawlessness': 'antichrist',
  'body of christ': 'body',
  'bride of christ': 'bride',
  'fruit of the spirit': 'fruit',
  'works of the law': 'works',
  'under the law': 'law',
  'law of moses': 'law',
  'fear of the lord': 'wisdom',
  'oracle breastpiece': 'oraclebreastpiece'
});
Object.assign(RHEMA_ENGLISH_BIBLE_DICT, {
  chiefpriest: 'A leading priestly official connected with temple leadership. In the Gospels/Acts, chief priests often appear in Jerusalem leadership scenes.',
  highpriest: 'The chief priestly office, especially associated with the Day of Atonement and temple leadership.',
  governor: 'A political ruler or administrator. In NT Roman settings, governors like Pilate or Felix represent imperial authority.',
  tetrarch: 'A regional ruler, literally ruler of a fourth. Herod Antipas is called tetrarch in the Gospels.',
  proconsul: 'A Roman provincial governor, especially in senatorial provinces.',
  asiarch: 'A civic/religious official in Roman Asia mentioned in Acts. Exact duties varied, but they were prominent regional figures.',
  townclerk: 'A city official or secretary; in Acts 19 the town clerk quiets the crowd in Ephesus.',
  jailer: 'Keeper of a prison. In Acts 16 the Philippian jailer is part of a major conversion narrative.',
  synagogueofficial: 'Leader or official connected with synagogue order and worship.',
  rulerofsynagogue: 'A synagogue leader responsible for aspects of synagogue order, reading, or administration.',
  cupbearer: 'Royal official who served wine to a king. The role could imply close trust and access to the king.',
  armorbearer: 'Attendant who carried a warrior or king\'s weapons/armor.',
  commander: 'Military leader. Context determines rank and army structure.',
  captain: 'Military or guard leader. In temple/NT contexts, captain can refer to leadership over guards.',
  centurion: 'A Roman military officer, commonly over about one hundred soldiers.',
  cohort: 'A Roman military unit. Size varied, but often around several hundred soldiers.',
  praetorian: 'Related to the Roman governor\'s guard or imperial guard depending on context.',
  synagogue: 'A local Jewish gathering place for Scripture reading, teaching, prayer, and community life.',
  portico: 'A covered porch or colonnade. Solomon\'s Portico was a known area in the temple complex.',
  colonnade: 'A row of columns supporting a roof; some translations use it for temple/public spaces.',
  pavement: 'A stone-paved place. In John 19, the Pavement/Gabbatha is associated with Pilate\'s judgment scene.',
  gabbatha: 'Aramaic/Hebrew name associated with the Pavement in John 19, where Pilate sits in judgment.',
  lithostrotos: 'Greek term meaning stone pavement, connected with John 19.',
  aceldama: 'Means field of blood, associated with Judas traditions in Acts 1.',
  pottersfield: 'Field associated with burial of strangers in Matthew 27; linked with Judas money traditions.',
  purim: 'Jewish feast connected with Esther, celebrating deliverance from Haman\'s plot.',
  dedication: 'In John 10, Feast of Dedication refers to Hanukkah, remembering temple rededication.',
  hanukkah: 'Feast of Dedication, remembering the rededication of the temple in the Maccabean period.',
  newmoon: 'Beginning of a lunar month; in OT worship calendars it could involve special observance or offerings.',
  roshchodesh: 'Hebrew phrase for new moon/month beginning.',
  shewbread: 'Older English for the bread of the Presence placed before the Lord in the tabernacle/temple.',
  showbread: 'Bread of the Presence; sacred bread set before the Lord in tabernacle/temple worship.',
  frankincense: 'Fragrant resin used in offerings and gifts. Appears in temple/offering contexts and in the gifts to Jesus.',
  myrrh: 'Fragrant resin used for perfume, burial, and gifts. Appears in Jesus\' birth and burial narratives.',
  aloes: 'Aromatic substance used in burial/perfume contexts, not the same as modern aloe vera usage in every case.',
  hyssop: 'Plant used in purification/sprinkling rituals; exact botanical identification is debated.',
  gall: 'Bitter substance. In passion narratives it can refer to a bitter drink offered to Jesus.',
  wormwood: 'Bitter plant/substance; often symbolic of bitterness or judgment.',
  bitterherbs: 'Herbs eaten with Passover meal, recalling the bitterness of slavery in Egypt.',
  lentils: 'Legumes; famously connected with Esau selling his birthright for stew.',
  parchedgrain: 'Roasted grain used as food in ancient settings.',
  cakes: 'Small baked items; context decides whether ordinary food, offering, or travel provision.',
  unleavenedcakes: 'Flat bread/cakes without leaven, often connected with offerings or Passover/haste contexts.',
  wineskin: 'Animal-skin container for wine. New/old wineskins become imagery in Jesus\' teaching.',
  millstone: 'Heavy stone used for grinding grain. Jesus uses millstone imagery in warning sayings.',
  handmill: 'Small grinding mill operated by hand, part of everyday food preparation.',
  plow: 'Farm tool for breaking soil. Biblical imagery can use plowing for work, readiness, or judgment.',
  sickle: 'Harvesting tool. In prophetic/apocalyptic imagery it can signal harvest or judgment.',
  pruninghook: 'Tool for pruning vines; appears in peace imagery with swords beaten into plowshares.',
  plowshare: 'Metal blade of a plow; appears in prophetic peace/judgment imagery.',
  mattock: 'Digging/chopping agricultural tool.',
  winnowingfork: 'Tool used to toss grain so wind separates wheat from chaff. John the Baptist uses this as judgment imagery.',
  fan: 'Older English for winnowing fork or winnowing tool, not an electric fan.',
  granary: 'Storehouse for grain.',
  storehouse: 'Storage place for food, goods, or temple tithes depending on context.',
  barn: 'Storage building for grain or goods; in parables it can symbolize security or harvest.',
  cistern: 'A pit or reservoir for collecting water, sometimes dry and used as a holding place.',
  well: 'A water source. Wells often become meeting places and important narrative settings.',
  spring: 'A source of flowing water; often literal and sometimes life/provision imagery.',
  fountain: 'A flowing water source; can be literal or symbolic of life/cleansing.',
  livingwater: 'Flowing/fresh water; in John 4 and 7 it carries spiritual imagery.',
  bronze: 'Metal alloy often translated bronze or copper. Used in weapons, temple items, and imagery.',
  brass: 'Older English often used where modern translations say bronze or copper.',
  iron: 'Strong metal used for tools, weapons, bondage imagery, or strength.',
  flint: 'Hard stone used for sharp edges or imagery of hardness/determination.',
  sapphire: 'Precious blue stone; ancient gem identifications are sometimes uncertain.',
  onyx: 'Precious stone used in priestly/tabernacle contexts; exact ancient identification can vary.',
  bdellium: 'A substance mentioned in Genesis/Numbers; likely aromatic resin or precious material, exact identification debated.',
  jasper: 'Precious stone used in Revelation imagery; ancient gem color/identity may differ from modern jasper.',
  sardius: 'Precious reddish stone, often translated carnelian or sardius.',
  chalcedony: 'Precious stone in Revelation 21; ancient identification may not match modern mineral categories exactly.',
  emerald: 'Precious green stone; appears in priestly and Revelation imagery.',
  sardonyx: 'Layered precious stone in Revelation 21.',
  chrysolite: 'Precious stone in Revelation 21; ancient identification debated.',
  beryl: 'Precious stone in priestly/Revelation lists.',
  topaz: 'Precious stone; ancient topaz may not be identical with modern topaz.',
  chrysoprase: 'Precious greenish stone in Revelation 21.',
  jacinth: 'Precious stone, likely blue/purple/red-orange depending on ancient usage.',
  amethyst: 'Purple precious stone in priestly/Revelation lists.',
  tunic: 'Basic garment worn next to the body.',
  cloak: 'Outer garment; could also serve as covering/blanket.',
  mantle: 'Outer cloak or robe, sometimes associated with prophetic succession, as with Elijah/Elisha.',
  robe: 'Long garment; context may signal honor, office, wealth, mockery, or worship.',
  linen: 'Cloth made from flax; used for ordinary garments and priestly/temple contexts.',
  sackcloth: 'Coarse cloth worn as a sign of mourning, grief, repentance, or humiliation.',
  phylactery: 'Small Scripture-containing box worn by some Jews in prayer; Jesus mentions phylacteries in critique of showy piety.',
  tassel: 'Fringe on garments commanded in the Law as a reminder of God\'s commands.',
  fringe: 'Garment edge/tassel. In the Gospels people touch the fringe of Jesus\' garment.',
  signetring: 'Ring used to seal documents, symbolizing authority or ownership.',
  turban: 'Head covering; in priestly contexts it can be part of official garments.',
  mitre: 'Older English for priestly turban/headpiece.',
  diadem: 'Royal headband/crown, often symbolizing authority.',
  crown: 'Can mean royal crown, victory wreath, honor, or authority depending on context.',
  wreath: 'Victory/award crown in athletic imagery.',
  purple: 'Color associated with royalty, wealth, or mockery of kingship depending on context.',
  scarlet: 'Red color/dye/fabric. Can appear in luxury, temple, sin imagery, or mocking royal clothing.',
  nomad: 'A mobile herder/traveler lifestyle; useful background for patriarchal stories.',
  tent: 'Portable dwelling. In biblical imagery it can also refer to temporary life or body.',
  booth: 'Temporary shelter. Connected especially with Feast of Booths/Tabernacles.',
  inn: 'Lodging place. In Luke 2 the word may mean guest room/lodging space depending on translation.',
  guestroom: 'A room or lodging space for guests; relevant to Luke 2 and Last Supper settings.',
  upperroom: 'A room upstairs, often used for meals/gatherings in NT narratives.',
  housetop: 'Flat roof area used for work, rest, prayer, or public visibility in ancient houses.',
  parapet: 'Low protective wall around a flat roof, required in Deuteronomy for safety.',
  lamp: 'Oil lamp used for light; often appears in watchfulness, witness, or guidance imagery.',
  bushel: 'Older English measure/container used in sayings about hiding a lamp; modern translations often say basket.',
  basket: 'Container; in Gospel miracle accounts baskets of leftovers use different Greek terms in different stories.',
  alabaster: 'Stone/jar material associated with expensive ointment/perfume in Gospel anointing scenes.',
  ointment: 'Perfumed oil or salve; often used for anointing, hospitality, healing, or burial preparation.',
  alabasterjar: 'A jar made of alabaster, often associated with costly ointment/perfume in Gospel scenes.',
  legiondemons: 'In Mark 5/Luke 8, Legion is the name given by demons, signaling a great number and echoing military language.',
  tables: 'Can mean tables for meals or money-changing tables depending on context.',
  moneychanger: 'Person exchanging currency, especially in temple contexts where specific coinage may be needed.',
  templetax: 'Tax associated with temple support. In Matthew 17 it becomes part of a teaching moment with Peter.',
  didrachma: 'Two-drachma coin; associated with the temple tax in Matthew 17.',
  tribute: 'Payment to a ruler or empire. In NT questions about tribute often involve Rome, politics, and loyalty.',
  caesar: 'Title/name for Roman emperor. In the NT, Caesar represents imperial authority.',
  herod: 'Name used by several rulers in the Herodian dynasty. Context decides which Herod is meant.',
  pilate: 'Pontius Pilate, Roman governor involved in Jesus\' trial and crucifixion.',
  felix: 'Roman governor in Acts before whom Paul appears.',
  festus: 'Roman governor in Acts who hears Paul\'s case after Felix.',
  agrippa: 'Herodian ruler in Acts who hears Paul\'s defense.',
  bernice: 'Sister/companion of Agrippa II in Acts 25.',
  gamaliel: 'Respected Pharisee/teacher in Acts 5; Paul later says he studied under Gamaliel.',
  nicodemus: 'Pharisee and ruler of the Jews in John who speaks with Jesus at night.',
  caiaphas: 'High priest involved in Jesus\' trial.',
  annas: 'Former high priest and influential priestly figure in Jesus\' trial narratives.',
  barabbas: 'Prisoner released instead of Jesus; name may mean son of the father.',
  simon: 'Common Jewish name. Several Simons appear in the NT, so context matters.',
  mary: 'Common female name in the NT. Several Marys appear, so context matters.',
  martha: 'Sister of Mary and Lazarus in Luke/John narratives.',
  lazarus: 'Name of the man raised in John 11 and also a character in Jesus\' Luke 16 story; not necessarily the same person.',
  judas: 'Common name related to Judah. Multiple men named Judas/Jude appear; context matters.',
  jude: 'Short form/name related to Judas/Judah; identifies the author of Jude traditionally.',
  james: 'English form related to Jacob. Several Jameses appear in the NT.',
  john: 'Name meaning Yahweh is gracious. Multiple Johns appear, especially John the Baptist and John the apostle.',
  andrew: 'One of the Twelve, brother of Peter.',
  philip: 'Name of an apostle and also an evangelist in Acts; context decides.',
  nathanael: 'Disciple in John, often associated with Bartholomew by tradition.',
  bartholomew: 'One of the Twelve; name means son of Tolmai.',
  matthew: 'Name meaning gift of Yahweh; one of the Twelve and traditionally associated with the Gospel of Matthew.',
  levi: 'Tribal/name connection with Levi; in the Gospels Levi is also the tax collector called by Jesus.',
  mark: 'John Mark, associated with Acts and traditionally with the Gospel of Mark.',
  luke: 'Companion of Paul and traditionally associated with Luke-Acts.',
  timothy: 'Paul\'s coworker; name means honoring God.',
  titus: 'Paul\'s coworker and recipient of the letter to Titus.',
  silas: 'Paul\'s coworker in Acts, also called Silvanus.',
  apollos: 'Eloquent Alexandrian teacher in Acts and Corinthians.',
  priscilla: 'Coworker with Paul, often mentioned with Aquila.',
  aquila: 'Coworker with Paul, often mentioned with Priscilla.',
  phoebe: 'Servant/deacon-like figure commended by Paul in Romans 16.',
  lydia: 'Seller of purple goods in Acts 16 and early believer in Philippi.',
  sapphira: 'Wife of Ananias in Acts 5.',
  ananias: 'Several men in Acts have this name; context matters.',
  sapphiraananias: 'Ananias and Sapphira are associated with a warning narrative in Acts 5.',
  matthias: 'Chosen to replace Judas among the Twelve in Acts 1.'
});
Object.assign(RHEMA_ENGLISH_BIBLE_ALIASES, {
  chiefpriests: 'chiefpriest', highpriests: 'highpriest', governors: 'governor',
  tetrarchs: 'tetrarch', proconsuls: 'proconsul', asiarchs: 'asiarch',
  townclerks: 'townclerk', jailers: 'jailer', commanders: 'commander',
  captains: 'captain', cohorts: 'cohort', porticoes: 'portico', colonnades: 'colonnade',
  pavements: 'pavement', pottersfield: 'pottersfield', newmoons: 'newmoon',
  shewbread: 'shewbread', showbread: 'showbread', aloes: 'aloes', bitterherb: 'bitterherbs',
  lentil: 'lentils', wineskins: 'wineskin', millstones: 'millstone',
  handmills: 'handmill', plows: 'plow', plough: 'plow', ploughs: 'plow',
  sickles: 'sickle', pruninghooks: 'pruninghook', plowshares: 'plowshare',
  mattocks: 'mattock', fans: 'fan', granaries: 'granary', barns: 'barn',
  wells: 'well', springs: 'spring', fountains: 'fountain', brass: 'brass',
  tunics: 'tunic', cloaks: 'cloak', mantles: 'mantle', robes: 'robe',
  linens: 'linen', phylacteries: 'phylactery', tassels: 'tassel', fringes: 'fringe',
  signetrings: 'signetring', turbans: 'turban', mitres: 'mitre', diadems: 'diadem',
  crowns: 'crown', wreaths: 'wreath', tents: 'tent', booths: 'booth',
  inns: 'inn', guestrooms: 'guestroom', housetops: 'housetop', parapets: 'parapet',
  lamps: 'lamp', bushels: 'bushel', baskets: 'basket', ointments: 'ointment',
  moneychangers: 'moneychanger', didrachmas: 'didrachma', caesars: 'caesar'
});
Object.assign(RHEMA_ENGLISH_BIBLE_PHRASES, {
  'chief priest': 'chiefpriest',
  'chief priests': 'chiefpriest',
  'high priest': 'highpriest',
  'high priests': 'highpriest',
  'ruler of the synagogue': 'rulerofsynagogue',
  'synagogue official': 'synagogueofficial',
  'town clerk': 'townclerk',
  'solomon s portico': 'portico',
  'solomon\u2019s portico': 'portico',
  'the pavement': 'pavement',
  'field of blood': 'aceldama',
  'potter s field': 'pottersfield',
  'potter\u2019s field': 'pottersfield',
  'feast of dedication': 'dedication',
  'new moon': 'newmoon',
  'bread of the presence': 'showbread',
  'show bread': 'showbread',
  'shew bread': 'shewbread',
  'bitter herbs': 'bitterherbs',
  'parched grain': 'parchedgrain',
  'unleavened cakes': 'unleavenedcakes',
  'new wineskins': 'wineskin',
  'old wineskins': 'wineskin',
  'winnowing fork': 'winnowingfork',
  'pruning hook': 'pruninghook',
  'pruning hooks': 'pruninghook',
  'plow share': 'plowshare',
  'plow shares': 'plowshare',
  'living water': 'livingwater',
  'precious stones': 'sapphire',
  'signet ring': 'signetring',
  'alabaster jar': 'alabasterjar',
  'temple tax': 'templetax',
  'money changer': 'moneychanger',
  'money changers': 'moneychanger',
  'tribute money': 'tribute',
  'pontius pilate': 'pilate',
  'john the baptist': 'john',
  'john mark': 'mark',
  'judas iscariot': 'judas',
  'mary magdalene': 'mary',
  'ananias and sapphira': 'sapphiraananias'
});

let _rhemaIlDetails = (() => { try { return localStorage.getItem('rhemaIlDetails') === '1'; } catch { return false; } })();

window.getRhemaScriptureNotesForKey = _rhemaCuratedScriptureNotesForKey;
RHEMA_READER_FONTS.push(...RHEMA_WEB_FONTS);
window.rhemaStartTour = rhemaStartTour;
// Coming back to the app (from the background or a relaunch) always shows the
// reader's bars, even if they were scrolled away when it was left.
(function rhemaChromeOnResume() {
  const reveal = () => { if (document.visibilityState === 'visible' && document.getElementById('rhemaModal')?.classList.contains('open')) _rhemaSetChromeHidden(false); };
  document.addEventListener('visibilitychange', reveal);
  window.addEventListener('pageshow', reveal);
  window.addEventListener('focus', reveal);
})();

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
window.coachGuideShow = coachGuideShow;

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
window.coachBringIntoView = coachBringIntoView;
window.coachVisibleRect = coachVisibleRect;
window.coachPlaceCard = coachPlaceCard;
window.coachNudgeFor = coachNudgeFor;
window.coachGuideHide = coachGuideHide;
window.COACH_GUIDE_ROOM = COACH_GUIDE_ROOM;
window.coachGuideRoom = coachGuideRoom;
window.coachGuideWidth = coachGuideWidth;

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
const VERSE_COACH_STEPS = [
  { before: _coachOpenVerseMenu, target: () => _coachFirst(['#rhemaVerseSheetColors', '#rhemaVerseSheet .rhema-vsheet']), title: 'Highlight', body: 'Tap a color to highlight the verse. Tap the crossed-out drop to clear it.' },
  { before: _coachOpenVerseMenu, target: _coachVsheetBtn(t => /note/i.test(t)), pose: 'thumbs', title: 'Notes', body: 'Write your own note on the verse. All your highlights and notes are listed in the menu.' },
  { before: _coachOpenVerseMenu, target: _coachVsheetBtn(t => /^Multi-view/.test(t)), title: 'Multi-view', body: 'Open this verse in a new Rhēma tab: up to six full Rhēmas, each with its own passage, translation and language. Tap a tab at the top to switch.' },
  { before: _coachOpenVerseMenu, target: _coachVsheetBtn(t => /^Cross references/.test(t)), title: 'Cross references', body: 'How many verses link to this one. Tap to see the best of them right here, with why each is linked; tap one to start a trail through Scripture.' },
  { before: _coachOpenVerseMenu, target: _coachVsheetBtn(t => /^See interpretations/.test(t)), pose: 'inspect', title: 'See interpretations', body: 'How different traditions read this passage, Free Grace first. Each view gets a short summary, real quotes from its teachers, and links to read more.' },
  { before: _coachOpenVerseMenu, target: _coachVsheetBtn(t => /^Copy verse/.test(t)), pose: 'thumbs', title: 'Copy', body: 'Copies the verse with its reference, ready to paste anywhere.' },
  { before: _coachOpenVerseMenu, target: _coachVsheetBtn(t => /^See the (Greek|Hebrew)/.test(t)), pose: 'inspect', title: 'See the Greek', body: 'Your Bible’s words with the Greek (or Hebrew) under each one, or the original phrase by phrase in its own order. Tap any word to see what it means, and tap again to study it.' },
  { before: _coachOpenVerseMenu, target: () => _coachFirst([() => document.querySelector(`#rhemaEnglishDisplay .rhema-chapter-block[data-verse="${_rhemaSelectedVersesSorted?.()[0] || _rhemaVerse}"]`), '#rhemaVerseSheetRef', '#rhemaVerseSheet .rhema-vsheet']), pose: 'thumbs', title: 'Grab a few verses', body: 'While this menu is open, tap more verses to select them too, then highlight, note, copy or compare them all at once. Some verses also show “Follow this journey” to see that trip on a map.' }
];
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
  const lab = [...document.querySelectorAll('#rrpMainBody .rrp-section-label')].find(l => l.textContent.trim().toLowerCase().startsWith(label));
  let el = lab?.nextElementSibling;
  return el && el.offsetParent ? el : null;
};
const READING_COACH_STEPS = [
  { before: _coachMenuShow(_menuSectionAfter('language')), target: _menuSectionAfter('language'), title: 'Language', body: 'Flip the chapter between English and Greek. In the Old Testament you can pick Hebrew or the Greek Old Testament too. In Greek, tap any word to see what it means.' },
  { before: _coachMenuShow(_menuSectionAfter('display')), target: _menuSectionAfter('display'), pose: 'inspect', title: 'Reading helpers', body: 'Parts of Speech adds a row of word types: tap one, like Verb, to color every verb. Font opens the text size and every font you can read in. When Greek is selected, Greek Only hides the small English under each Greek word. A grayed-out tile tells you what to turn on first.' },
  { before: _coachMenuShow(_menuSectionAfter('text')), target: _menuSectionAfter('text'), pose: 'think', title: 'Chapter or verse', body: 'Chapter View shows the whole chapter; turn it off to read one verse at a time. Critical Text switches the Greek New Testament between its two main manuscript traditions.' },
  { before: _coachMenuShow(_menuSectionAfter('study')), target: _menuSectionAfter('study'), title: 'More tools', body: 'The Word Library to look up Greek words, and Copy verse to grab several verses at once. (Cross references are on each verse: tap a verse.)' },
  { before: _coachMenuShow(_menuSectionAfter('marks')), target: _menuSectionAfter('marks'), pose: 'thumbs', title: 'Your saved stuff', body: 'Every highlight and note in one place. Tap one to jump to its verse. (Words you save are in the Word Log.)' },
  { before: _coachMenuShow(() => document.querySelector('#rhemaReaderPanel .rrp-guide.in')), target: () => _coachFirst(['#rhemaReaderPanel .rrp-guide.in', '#rhemaReaderMenuBtn']), title: 'That’s me!', body: 'I pop up somewhere new in this menu each time. Tap me whenever you want another tour.' }
];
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

APP_WELCOME_COACH_STEPS[0].body = 'This app helps you learn enough Greek to observe the New Testament carefully, then keeps lessons, practice, Rhema, notes, cross references, Praises, progress, and community study in one place. Tiny tour, big map. Let’s get you oriented.';
APP_WELCOME_COACH_STEPS[1] = {
  before: () => showNavPage('lessons'),
  target: () => _coachFirst(['#greekClassesPage .gc-class-list', '#lessonModeModal .lm-card', '.lesson-progress-badge', '.learn-path-grid']),
  position: 'bottom',
  title: 'Lessons are the foundation',
  body: 'Greek is taught in four classes: Basics, Advanced, Basic Verbs and Advanced Verbs. Pick any class to start, and switch whenever you like. Each lesson goes one page at a time, with knowledge checks along the way.'
};
APP_WELCOME_COACH_STEPS[2].before = () => {
  if (typeof hideLessonModeModal === 'function') hideLessonModeModal();
  showNavPage('community');
  showLbTab('posts');
};
APP_WELCOME_COACH_STEPS[2].title = 'Community posts';
APP_WELCOME_COACH_STEPS[2].target = () => _coachFirst(['.community-post-add', '#lbPanePosts', '.comm-tabs']);
APP_WELCOME_COACH_STEPS[2].body = 'Posts are the main community feed. Use the plus button to share a verse, question, link, prayer note, or encouragement with friends. You can attach MSB or BSB Scripture, alert friends when something matters, react to posts, and the board clears older posts after 7 days so it stays fresh.';
APP_WELCOME_COACH_STEPS[3].before = () => {
  if (typeof hideLessonModeModal === 'function') hideLessonModeModal();
  showNavPage('community');
  showLbTab('xp');
};
APP_WELCOME_COACH_STEPS[3].body = 'XP rewards steady work: lessons, tests, vocabulary, translation, and study habits. It is not the point of Greek study, but it gives your effort a visible shape. Sometimes a little scoreboard keeps the lamp on.';
APP_WELCOME_COACH_STEPS[4].body = 'The Scholar board is more about careful practice than raw activity. It helps deeper testing and review work show up, so someone doing slow, thoughtful study is not invisible beside someone farming XP.';
APP_WELCOME_COACH_STEPS[5].body = 'Home is the launch point. Tools open vocabulary, translation, and tests. The bell opens Notifications — where app updates and activity notices live — and it also holds a Reminders tab for setting your daily study reminders.';
APP_WELCOME_COACH_STEPS[6].body = 'There are no separate studies to manage. Open Rhēma’s menu for Phrasing, Word Log, Trails and Workspace; everything you save there stays with your account and keeps your notes tied to the actual text.';
APP_WELCOME_COACH_STEPS[7].body = 'Rhema is the Greek word-study reader. It is special because it stays inside your study flow: tap words, compare English, inspect parsing, check lexicons, use syntax, open cross references, and keep a trail without leaving the app.';
APP_WELCOME_COACH_STEPS[8].body = 'Your profile keeps your XP, rank, streak, lesson progress, known words, translation attempts, and achievements — tap "Your Greek Journey" to expand it anytime. The settings gear in the top-left holds appearance, account, and calendar options, and you can replay these coach tours from here.';

// On desktop there is no long-press: point at the note button instead.
if (window.matchMedia && window.matchMedia('(min-width: 960px) and (pointer: fine)').matches) {
  STUDY_RHEMA_COACH_STEPS[1].target = () => _coachFirst(['#rhemaDesktopNoteBtn', '#rhemaEnglishDisplay .rhema-chapter-block']);
  STUDY_RHEMA_COACH_STEPS[1].title = 'Jot a thought';
  STUDY_RHEMA_COACH_STEPS[1].body = 'Click the ✎ button in the verse bar to save a thought about the verse to your Workspace: observe, interpret, apply or ask.';
  delete STUDY_RHEMA_COACH_STEPS[1].demo;
}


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

Object.assign(window, {
  startAppWelcomeCoach,
  startStudyRhemaCoach,
  startCrossRefCoach,
  startWordLibraryCoach,
  startPraisesCoach,
  openCoachReplayModal,
  closeCoachReplayModal,
  openRhemaNerdModal,
  closeRhemaNerdModal,
  openRhemaReaderNote,
  closeRhemaReaderNote,
  openRhemaReaderNoteTrail,
  openRhemaReaderNoteRef,
  startCoachReplay,
  appCoachNext,
  appCoachBack
});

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
    targetFn: () => document.querySelector('.rhema-picker'),
    position: 'below',
    title: 'Go anywhere',
    body: 'Tap the book to jump to any book and chapter (the ⓘ square opens a quick intro to the book). The pill on the right changes your Bible version. Scroll down and these bars slide away so you can just read.',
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

function rhemaCoachSkip() {
  _endRhemaCoach();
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

Object.assign(window, {
  startRhemaCoach,
  startRhemaSyntaxCoach,
  rhemaCoachNext,
  rhemaCoachBack
});
(function bindRhemaFitWordTiles() {
  const start = () => {
    const el = document.getElementById('rhemaVerseDisplay');
    if (!el) return;
    new MutationObserver(_rhemaScheduleFitWordTiles).observe(el, { childList: true, subtree: true });
    window.addEventListener('resize', _rhemaScheduleFitWordTiles);
    document.fonts?.ready?.then(_rhemaScheduleFitWordTiles);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

const RHEMA_NOUN_ENDING_INDEX = RHEMA_NOUN_ENDINGS.reduce((map, item) => {
  const key = _greekEndingKey(item.e);
  if (!map[key]) map[key] = [];
  map[key].push(item);
  return map;
}, {});
// English view of the occurrence list: remembered, and shown in whatever
// version the reader is set to (MSB/BSB on device, NIV/NKJV/… downloaded).
let _rhemaBVEnglish = (() => { try { return localStorage.getItem('rhemaOccEnglish') === '1'; } catch { return false; } })();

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

window.addEventListener('load', () => { setTimeout(_initDesktopNav, 900); });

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

// ── Sermons page ──────────────────────────────────────────────────────────────
let _savedSermons = [];

function _loadSavedSermons() {
  try { _savedSermons = JSON.parse(localStorage.getItem('savedSermons') || '[]'); } catch { _savedSermons = []; }
}

function _persistSavedSermons() {
  try { localStorage.setItem('savedSermons', JSON.stringify(_savedSermons)); } catch {}
}

function showNavPage_sermons() {
  _loadSavedSermons();
  _renderSermonsPage();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('sermonsPage')?.classList.add('active');
  setNavActive('sermons');
}

function _renderSermonsPage() {
  const grid = document.getElementById('sermonsGrid');
  const empty = document.getElementById('sermonsEmpty');
  if (!grid) return;
  if (!_savedSermons.length) {
    grid.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');
  grid.innerHTML = _savedSermons.slice().reverse().map((s, ri) => {
    const i = _savedSermons.length - 1 - ri;
    const date = s.savedAt ? new Date(s.savedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
    return `<div class="sermon-card">
      <div class="sermon-card-icon"><span class="material-symbols-outlined">edit_note</span></div>
      <span class="sermon-card-title">${_escHtml(s.title || 'Untitled')}</span>
      ${s.ref ? `<span class="sermon-card-ref">${_escHtml(s.ref)}</span>` : ''}
      ${date ? `<span class="sermon-card-meta">Saved ${date}</span>` : ''}
      <div class="sermon-card-actions">
        <button class="sermon-card-open-btn" onclick="openSavedSermon(${i})">Open</button>
        <button class="sermon-card-delete-btn" onclick="deleteSavedSermon(${i},event)" title="Delete"><span class="material-symbols-outlined">delete</span></button>
      </div>
    </div>`;
  }).join('');
}

function openSavedSermon(i) {
  _loadSavedSermons();
  const sermon = _savedSermons[i];
  if (!sermon) return;
  _swCurrentSermonIndex = i;
  openSermonWorkshop(sermon);
}

function deleteSavedSermon(i, e) {
  e?.stopPropagation();
  _loadSavedSermons();
  _savedSermons.splice(i, 1);
  _persistSavedSermons();
  _renderSermonsPage();
}

// ── Sermon Workshop ──────────────────────────────────────────────────────────
let _swSermonPoints = [];
let _swIllustrations = [];
let _swCrossRefs = [];
let _swCurrentSermonIndex = -1;
let _swRhemaOpen = false;
let _swAutosaveTimer = null;

function openSermonWorkshop(draft) {
  _desktopCollapseNav();
  const overlay = document.getElementById('sermonWorkshopOverlay');
  if (!overlay) return;
  _loadSermonDraft(draft || null);
  overlay.classList.remove('hidden');
  requestAnimationFrame(() => overlay.classList.add('open'));
}

function closeSermonWorkshop(skipSave) {
  const overlay = document.getElementById('sermonWorkshopOverlay');
  if (!overlay || (!overlay.classList.contains('open') && !overlay.classList.contains('sermon-rhema-hidden'))) return;
  if (!skipSave) saveSermonDraft();
  if (_sermonRhemaMode) _closeSermonRhemaMode();
  else if (_swRhemaOpen) closeSermonRhema();
  overlay.classList.remove('open', 'sermon-rhema-hidden');
  setTimeout(() => overlay.classList.add('hidden'), 320);
  _swCurrentSermonIndex = -1;
}

function saveAndCloseSermon() {
  const title = document.getElementById('swSermonTitle')?.value?.trim();
  if (!title) {
    const el = document.getElementById('swSermonTitle');
    if (el) { el.focus(); el.style.borderColor = '#e53e3e'; setTimeout(() => { el.style.borderColor = ''; }, 2000); }
    _showSwToast('Please give your sermon a title before saving.');
    return;
  }
  _loadSavedSermons();
  const draft = _collectSermonDraft();
  draft.savedAt = Date.now();
  if (_swCurrentSermonIndex >= 0 && _swCurrentSermonIndex < _savedSermons.length) {
    _savedSermons[_swCurrentSermonIndex] = draft;
  } else {
    _savedSermons.push(draft);
    _swCurrentSermonIndex = _savedSermons.length - 1;
  }
  _persistSavedSermons();
  // Close Rhema if open
  const rhemaModal = document.getElementById('rhemaModal');
  if (rhemaModal?.classList.contains('open')) { rhemaModal.classList.remove('open'); showBottomNav(); }
  closeSermonWorkshop(true);
  // Navigate to sermons page
  if (window.matchMedia('(min-width: 960px) and (pointer: fine)').matches) {
    showNavPage_sermons();
  }
}

function _showSwToast(msg) {
  const ind = document.getElementById('swAutosaveIndicator');
  if (ind) { ind.textContent = msg; setTimeout(() => { if (ind.textContent === msg) ind.textContent = ''; }, 3000); }
}

function switchSermonTab(tab) {
  document.querySelectorAll('.sw-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.sw-pane').forEach(p => p.classList.remove('active'));
  const paneMap = { outline: 'swPaneOutline', passage: 'swPanePassage', greek: 'swPaneGreek', crossrefs: 'swPaneCrossrefs', illustration: 'swPaneIllustration', application: 'swPaneApplication', notes: 'swPaneNotes' };
  document.getElementById(paneMap[tab])?.classList.add('active');
}

function addSermonPoint() {
  _swSermonPoints.push({ title: '', body: '' });
  _renderSermonPoints();
  saveSermonDraft();
}

function removeSermonPoint(i) {
  _swSermonPoints.splice(i, 1);
  _renderSermonPoints();
  saveSermonDraft();
}

function _renderSermonPoints() {
  const list = document.getElementById('swPointsList');
  if (!list) return;
  list.innerHTML = _swSermonPoints.map((pt, i) => `
    <div class="sw-point-item">
      <div style="flex:1;display:flex;flex-direction:column;gap:6px">
        <input class="sw-input" style="font-size:0.9rem;padding:9px 12px" placeholder="Point ${i+1} heading…" value="${_escHtml(pt.title||'')}" oninput="_swSermonPoints[${i}].title=this.value;saveSermonDraft()"/>
        <textarea class="sw-textarea" style="min-height:70px;font-size:0.9rem" placeholder="Development and supporting Scripture…" oninput="_swSermonPoints[${i}].body=this.value;saveSermonDraft()">${_escHtml(pt.body||'')}</textarea>
      </div>
      <button class="sw-point-remove" onclick="removeSermonPoint(${i})" title="Remove point"><span class="material-symbols-outlined">close</span></button>
    </div>`).join('');
}

function addSermonIllustration() {
  _swIllustrations.push({ text: '' });
  _renderSermonIllustrations();
  saveSermonDraft();
}

function _renderSermonIllustrations() {
  const list = document.getElementById('swIllustrationsList');
  if (!list) return;
  list.innerHTML = _swIllustrations.map((ill, i) => `
    <div class="sw-illustration-item">
      <div style="display:flex;justify-content:flex-end;margin-bottom:6px">
        <button class="sw-point-remove" onclick="_swIllustrations.splice(${i},1);_renderSermonIllustrations();saveSermonDraft()" title="Remove"><span class="material-symbols-outlined">close</span></button>
      </div>
      <textarea class="sw-textarea" style="min-height:80px" placeholder="Illustration ${i+1}…" oninput="_swIllustrations[${i}].text=this.value;saveSermonDraft()">${_escHtml(ill.text||'')}</textarea>
    </div>`).join('');
}

function addSermonCrossRef() {
  _swCrossRefs.push({ ref: '', note: '' });
  _renderSermonCrossRefs();
  saveSermonDraft();
}

function _renderSermonCrossRefs() {
  const list = document.getElementById('swCrossRefsList');
  if (!list) return;
  list.innerHTML = _swCrossRefs.map((cr, i) => `
    <div class="sw-crossref-item">
      <input placeholder="Reference…" value="${_escHtml(cr.ref||'')}" oninput="_swCrossRefs[${i}].ref=this.value;saveSermonDraft()"/>
      <textarea placeholder="Connection to the passage…" oninput="_swCrossRefs[${i}].note=this.value;saveSermonDraft()">${_escHtml(cr.note||'')}</textarea>
      <button class="sw-point-remove" style="margin-top:4px" onclick="_swCrossRefs.splice(${i},1);_renderSermonCrossRefs();saveSermonDraft()" title="Remove"><span class="material-symbols-outlined">close</span></button>
    </div>`).join('');
}

function _escHtml(s) {
  return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function saveSermonDraft() {
  clearTimeout(_swAutosaveTimer);
  _swAutosaveTimer = setTimeout(() => {
    const draft = _collectSermonDraft();
    try { localStorage.setItem('sermonWorkshopDraft', JSON.stringify(draft)); } catch {}
    const ind = document.getElementById('swAutosaveIndicator');
    if (ind) { ind.textContent = 'Draft saved'; setTimeout(() => { if (ind.textContent === 'Draft saved') ind.textContent = ''; }, 2000); }
  }, 600);
}

function _collectSermonDraft() {
  const g = id => document.getElementById(id)?.value || '';
  return {
    title: g('swSermonTitle'),
    ref: g('swScriptureRef'),
    mainPoint: g('swMainPoint'),
    introduction: g('swIntroduction'),
    conclusion: g('swConclusion'),
    points: _swSermonPoints,
    keyVerses: g('swKeyVerses'),
    structuralObs: g('swStructuralObs'),
    theological: g('swTheologicalContext'),
    historicalBg: g('swHistoricalBg'),
    greekNotes: g('swGreekNotes'),
    textualNotes: g('swTextualNotes'),
    grammarObs: g('swGrammarObs'),
    crossRefs: _swCrossRefs,
    illustrations: _swIllustrations,
    callToAction: g('swCallToAction'),
    applicationPoints: g('swApplicationPoints'),
    distortions: g('swDistortions'),
    generalNotes: g('swGeneralNotes'),
    rhemaPos: (_swRhemaOpen || _sermonRhemaMode) ? { book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse } : null
  };
}

function _loadSermonDraft(draft) {
  let d = draft;
  if (!d) {
    try { d = JSON.parse(localStorage.getItem('sermonWorkshopDraft') || '{}'); } catch { d = {}; }
  }
  _swSermonPoints = Array.isArray(d.points) ? d.points : [];
  _swIllustrations = Array.isArray(d.illustrations) ? d.illustrations.map(x => typeof x === 'string' ? { text: x } : x) : [];
  _swCrossRefs = Array.isArray(d.crossRefs) ? d.crossRefs : [];
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
  set('swSermonTitle', d.title); set('swScriptureRef', d.ref); set('swMainPoint', d.mainPoint);
  set('swIntroduction', d.introduction); set('swConclusion', d.conclusion);
  set('swKeyVerses', d.keyVerses); set('swStructuralObs', d.structuralObs);
  set('swTheologicalContext', d.theological); set('swHistoricalBg', d.historicalBg);
  set('swGreekNotes', d.greekNotes); set('swTextualNotes', d.textualNotes);
  set('swGrammarObs', d.grammarObs);
  set('swCallToAction', d.callToAction); set('swApplicationPoints', d.applicationPoints);
  set('swDistortions', d.distortions); set('swGeneralNotes', d.generalNotes);
  _renderSermonPoints();
  _renderSermonIllustrations();
  _renderSermonCrossRefs();
  switchSermonTab('outline');
  if (d.rhemaPos) {
    _rhemaBook = d.rhemaPos.book || _rhemaBook;
    _rhemaChapter = d.rhemaPos.chapter || _rhemaChapter;
    _rhemaVerse = d.rhemaPos.verse || _rhemaVerse;
  }
}

function exportSermonText() {
  const d = _collectSermonDraft();
  const lines = [];
  if (d.title) lines.push(`SERMON: ${d.title}`);
  if (d.ref) lines.push(`SCRIPTURE: ${d.ref}`);
  if (d.mainPoint) lines.push(`\nEXEGETICAL PROPOSITION:\n${d.mainPoint}`);
  if (d.introduction) lines.push(`\nINTRODUCTION:\n${d.introduction}`);
  if (d.points?.length) { lines.push('\nSTRUCTURAL POINTS:'); d.points.forEach((p,i) => { if (p.title||p.body) lines.push(`${i+1}. ${p.title||''}\n   ${p.body||''}`); }); }
  if (d.keyVerses) lines.push(`\nPASSAGE TEXT:\n${d.keyVerses}`);
  if (d.structuralObs) lines.push(`\nSTRUCTURAL OBSERVATIONS:\n${d.structuralObs}`);
  if (d.theological) lines.push(`\nTHEOLOGICAL CONTEXT:\n${d.theological}`);
  if (d.historicalBg) lines.push(`\nHISTORICAL BACKGROUND:\n${d.historicalBg}`);
  if (d.greekNotes) lines.push(`\nGREEK WORD STUDY:\n${d.greekNotes}`);
  if (d.textualNotes) lines.push(`\nTEXTUAL NOTES:\n${d.textualNotes}`);
  if (d.grammarObs) lines.push(`\nGRAMMAR OBSERVATIONS:\n${d.grammarObs}`);
  if (d.crossRefs?.length) { lines.push('\nCROSS-REFERENCES:'); d.crossRefs.forEach((cr,i) => { if (cr.ref||cr.note) lines.push(`${i+1}. ${cr.ref||''} \u2014 ${cr.note||''}`); }); }
  if (d.illustrations?.length) { lines.push('\nILLUSTRATIONS:'); d.illustrations.forEach((ill,i) => { const t=ill.text||ill; if(t) lines.push(`${i+1}. ${t}`); }); }
  if (d.callToAction) lines.push(`\nCALL TO FAITH / RESPONSE:\n${d.callToAction}`);
  if (d.applicationPoints) lines.push(`\nAPPLICATION:\n${d.applicationPoints}`);
  if (d.distortions) lines.push(`\nDOCTRINAL CORRECTION:\n${d.distortions}`);
  if (d.conclusion) lines.push(`\nCONCLUSION:\n${d.conclusion}`);
  if (d.generalNotes) lines.push(`\nRESEARCH NOTES:\n${d.generalNotes}`);
  const text = lines.join('\n');
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (d.title ? d.title.replace(/[^a-z0-9]/gi,'-').toLowerCase() : 'sermon') + '.txt';
  a.click();
  URL.revokeObjectURL(url);
}

// \u2500\u2500 Sermon Rhema \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
let _sermonRhemaMode = false;
let _sermonRhemaSavedPos = null;

function toggleSermonRhema() {
  if (_sermonRhemaMode) _closeSermonRhemaMode();
  else openSermonRhema();
}

function openSermonRhema() {
  _sermonRhemaMode = true;
  _swRhemaOpen = true;
  // Save global rhema position to restore when leaving
  _sermonRhemaSavedPos = { book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse };
  // Load sermon's saved rhema position if available
  try {
    const draft = JSON.parse(localStorage.getItem('sermonWorkshopDraft') || '{}');
    if (draft.rhemaPos) {
      _rhemaBook = draft.rhemaPos.book || _rhemaBook;
      _rhemaChapter = draft.rhemaPos.chapter || _rhemaChapter;
      _rhemaVerse = draft.rhemaPos.verse || _rhemaVerse;
    }
  } catch {}
  // Hide workshop overlay, show full Rhema with back-to-workshop button
  const overlay = document.getElementById('sermonWorkshopOverlay');
  if (overlay) overlay.classList.add('sermon-rhema-hidden');
  const backBtn = document.getElementById('rhemaWorkshopBackBtn');
  const homeBtn = document.querySelector('#rhemaSlide .rhema-back-btn');
  if (backBtn) backBtn.classList.remove('hidden');
  if (homeBtn) homeBtn.classList.add('hidden');
  showRhema();
}

function _closeSermonRhemaMode() {
  if (!_sermonRhemaMode) return;
  _sermonRhemaMode = false;
  _swRhemaOpen = false;
  // Save current Rhema position back to sermon draft
  try {
    const draft = JSON.parse(localStorage.getItem('sermonWorkshopDraft') || '{}');
    draft.rhemaPos = { book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse };
    localStorage.setItem('sermonWorkshopDraft', JSON.stringify(draft));
  } catch {}
  // Restore global position
  if (_sermonRhemaSavedPos) {
    _rhemaBook = _sermonRhemaSavedPos.book;
    _rhemaChapter = _sermonRhemaSavedPos.chapter;
    _rhemaVerse = _sermonRhemaSavedPos.verse;
    _sermonRhemaSavedPos = null;
  }
  // Restore Rhema header buttons
  const backBtn = document.getElementById('rhemaWorkshopBackBtn');
  const homeBtn = document.querySelector('#rhemaSlide .rhema-back-btn');
  if (backBtn) backBtn.classList.add('hidden');
  if (homeBtn) homeBtn.classList.remove('hidden');
  // Close Rhema and reopen workshop
  const modal = document.getElementById('rhemaModal');
  if (modal) modal.classList.remove('open');
  showBottomNav();
  const overlay = document.getElementById('sermonWorkshopOverlay');
  if (overlay) overlay.classList.remove('sermon-rhema-hidden');
}

function closeSermonRhema() {
  // Side panel no longer used; keep stub for safety
  _swRhemaOpen = false;
  saveSermonDraft();
}

function saveWritingModalToSermon() {
  const ta = document.getElementById('swmTextarea');
  const text = ta?.value?.trim();
  if (!text) { ta?.focus(); return; }
  const book = _swmSavedBook || _rhemaBook;
  const ch = _swmSavedChapter || _rhemaChapter;
  const vs = _swmSavedVerse || _rhemaVerse;
  const bookName = _rhemaBookName ? _rhemaBookName(book) : book;
  const ref = `${bookName} ${ch}:${vs}`;
  const el = document.getElementById('swGreekNotes');
  if (el) {
    const existing = el.value.trim();
    el.value = existing ? `${existing}\n\n[${ref}] ${text}` : `[${ref}] ${text}`;
    el.dispatchEvent(new Event('input'));
  }
  closeWritingModal();
}

function _renderSwrVerse() {
  if (typeof renderRhemaVerse === 'function') {
    const savedTarget = window._rhemaRenderTarget;
    window._rhemaRenderTarget = 'sermon';
    renderRhemaVerse();
    window._rhemaRenderTarget = savedTarget;
  }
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
window.addEventListener('resize', () => { if (_mv) { _mvFit(_mv.active); _mvLayoutTabs(); } });
// From the verse menu: Multi-view with this verse in a new tab.
function rhemaMultiViewFromMenu() {
  const ref = _rhemaMenuRef || (_rhemaSel.size ? _rhemaSelectedRefs()[0] : null);
  rhemaClearSelection();
  closeRhemaVerseSheet();
  rhemaOpenMultiView(ref);
}

// Highlights and notes are shared by the main Rhēma and every Multi-view
// window: when another of them saves, reload them here so nothing is lost.
window.addEventListener('storage', (e) => {
  if (e.key !== 'rhemaMarks') return;
  try { _rhemaLoadLocalMarks(); } catch {}
  if (document.getElementById('rhemaModal')?.classList.contains('open')) { try { renderRhemaVerse(); } catch {} }
});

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

if (window.RHEMA_MV_SLOT) {
  // Nothing in a window leads out of Rhēma, or opens Multi-view inside itself.
  window.closeRhema = function () {};
  window.showScreen = function () {};
  window.rhemaGoBack = function () {};
  window.startRhemaCoach = function () {};
  window.rhemaOpenMultiView = function () {};
  // Signing in inside a tab must not start a second copy of the app's account
  // work (profile restore and write-back, habits/calendar/encouragement
  // listeners, leaderboards, highlight sync): the app around it already does
  // all of that. Several copies at once fought over Firestore's cache.
  window.__onAuthStateReady = async () => { _authReady = true; _appInitialDataReady = true; };
  // In a tab, the verse menu's Multi-view button opens the verse in a new tab
  // (same translation and language as this one).
  window.rhemaMultiViewFromMenu = function () {
    const ref = _rhemaMenuRef || (_rhemaSel.size ? _rhemaSelectedRefs()[0] : null);
    rhemaClearSelection();
    closeRhemaVerseSheet();
    try {
      if (parent.document.querySelectorAll('#mvTabs .mv-tab').length >= MV_MAX) { _showStudyToast(`Multi-view holds up to ${MV_MAX} Rhēmas. Close a tab (✕) to add another.`); return; }
      parent.rhemaMvAdd(ref, window.RHEMA_MV_SLOT);
    } catch (e) { console.warn('Open in new tab', e); }
  };
  const mvRelabel = () => {
    const btn = document.querySelector('.rhema-mv-menu-btn');
    if (btn) btn.innerHTML = '<span class="material-symbols-outlined">add_to_photos</span><span>Open in new tab</span>';
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mvRelabel); else mvRelabel();
  const mvBoot = () => {
    _rhemaAdoptParentData();
    try { _appLaunchReleased = true; } catch {}
    document.getElementById('appLaunchScreen')?.classList.add('dismissed', 'hidden');
    document.getElementById('authModal')?.classList.remove('open');
    try { resumeRhema(); } catch (e) { console.warn('Multi-view window boot', e); }
    // Keep the window's page itself at the top (see style.css).
    const pin = () => { if (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop) { window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0; } };
    window.addEventListener('scroll', pin, { passive: true });
    document.body.addEventListener('scroll', pin, { passive: true });
    // Linked tabs: report this tab's place as it scrolls or moves, and pick up
    // the shared place once open.
    let posTimer = 0, bodyBound = false, lastCh = '';
    const sendPos = () => {
      posTimer = 0;
      if (Date.now() - _mvApplying < 900) return;
      const pos = _mvCurrentPos();
      if (pos) parent.postMessage({ rhemaMVPos: window.RHEMA_MV_SLOT, pos }, location.origin);
    };
    const bindBody = () => {
      const body = document.querySelector('#rhemaModal .rhema-body');
      if (!body || bodyBound) return;
      bodyBound = true;
      body.addEventListener('scroll', () => { if (!posTimer) posTimer = setTimeout(sendPos, 120); }, { passive: true });
      ['touchstart', 'wheel', 'pointerdown'].forEach(ev => body.addEventListener(ev, () => { _mvUserAt = Date.now(); }, { passive: true }));
    };
    setInterval(() => {
      bindBody();
      const ch = `${_rhemaBook} ${_rhemaChapter}`;
      if (_rhemaBook && ch !== lastCh) { lastCh = ch; if (!posTimer) posTimer = setTimeout(sendPos, 300); }
    }, 400);
    setTimeout(() => { try { const p = parent.rhemaMvLinkedPos?.(); if (p) _mvApplyPos(p, true); } catch {} }, 300);
    // Tell Multi-view what this window shows, whenever it changes.
    let last = '';
    setInterval(() => {
      try {
        if (!_rhemaBook) return;
        // The verse at the top of the reader (where it's scrolled), not just the last one picked.
        const v = _mvCurrentPos()?.verse || _rhemaVerse;
        const label = `${_rhemaBookName(_rhemaBook)} ${_rhemaChapter}:${v} · ${_rhemaReaderDisplayLabel()}`;
        const short = `${RHEMA_BOOK_ABBR[_rhemaBook] || _rhemaBook} ${_rhemaChapter}:${v}`;
        if (label !== last) { last = label; parent.postMessage({ rhemaMV: window.RHEMA_MV_SLOT, label, short }, location.origin); }
      } catch {}
    }, 1000);
  };
  if (document.readyState === 'complete') setTimeout(mvBoot, 0);
  else window.addEventListener('load', () => setTimeout(mvBoot, 0));
}

// ── iOS 27 top-edge blur ─────────────────────────────────────────────────────
// iOS 27 draws a frosted blur over the top of installed web apps unless a
// fixed element with an opaque background sits in the top few pixels (WebKit
// samples there; theme-color is ignored). #iosTopFill (index.html + style.css)
// is that element, invisible via background-clip: text. Here we keep its color
// matched to the surface just below it, since iOS extends that color into the
// status bar, and run the one-shot "panel kick" reported to keep the blur from
// coming back: an invisible fixed panel slides in and out once on launch and
// stays parked off-screen (it shifts WebKit's compositing layers).
(function iosTopFill() {
  if (!document.documentElement.classList.contains('ios-standalone')) return;
  const strip = document.getElementById('iosTopFill');
  if (!strip) return;
  function kick() {
    if (kick.done) return;
    kick.done = true;
    const cover = document.createElement('div'); cover.className = 'ios-blur-cover'; cover.setAttribute('aria-hidden', 'true');
    const panel = document.createElement('div'); panel.className = 'ios-blur-panel'; panel.setAttribute('aria-hidden', 'true');
    document.body.append(cover, panel);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      cover.classList.add('is-on'); panel.classList.add('is-in');
      setTimeout(() => { cover.classList.remove('is-on'); panel.classList.remove('is-in'); }, 450);
      setTimeout(() => cover.remove(), 900); // the panel stays parked off-screen
    }));
  }
  if (document.readyState === 'complete') setTimeout(kick, 300);
  else window.addEventListener('load', () => setTimeout(kick, 300), { once: true });

  const parse = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || '');
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const firstGradientColor = (img) => {
    if (!img || img === 'none') return null;
    const m = /rgba?\([^)]+\)/.exec(img);
    return m ? parse(m[0]) : null;
  };
  let opCache = new Map();
  const opacityOf = (el) => {
    if (!el || el.nodeType !== 1) return 1;
    if (opCache.has(el)) return opCache.get(el);
    const v = parseFloat(getComputedStyle(el).opacity);
    const o = (isNaN(v) ? 1 : v) * (v < 0.02 ? 1 : opacityOf(el.parentElement));
    opCache.set(el, o);
    return o;
  };
  let last = '';
  function sample() {
    const h = strip.offsetHeight;
    if (!h) return;
    opCache = new Map();
    const x = Math.round(window.innerWidth / 2), y = h + 2;
    const stack = (document.elementsFromPoint?.(x, y) || []).filter(el => el !== strip && !el.classList.contains('ios-blur-cover') && !el.classList.contains('ios-blur-panel'));
    // Composite front-to-back until opaque.
    let r = 0, g = 0, b = 0, a = 0;
    const minW = window.innerWidth * 0.6;
    for (const el of stack) {
      // Only full-width surfaces (bars, sheets, overlays, the page) count;
      // a button or title under the status bar shouldn't set its color.
      if (el !== document.body && el !== document.documentElement && el.getBoundingClientRect().width < minW) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden') continue;
      let c = parse(cs.backgroundColor);
      if (!c || c.a === 0) c = firstGradientColor(cs.backgroundImage);
      if (!c || c.a === 0) continue;
      const ca = c.a * opacityOf(el);
      if (ca <= 0.01) continue;
      const w = (1 - a) * ca;
      r += c.r * w; g += c.g * w; b += c.b * w; a += w;
      if (a > 0.985) break;
    }
    if (a < 0.985) {
      // Fall back to the page color underneath everything.
      const base = parse(getComputedStyle(document.documentElement).backgroundColor);
      const fb = base && base.a > 0 ? base : (document.body.classList.contains('dark') ? { r: 17, g: 24, b: 39 } : { r: 219, g: 234, b: 254 });
      const w = 1 - a;
      r += fb.r * w; g += fb.g * w; b += fb.b * w;
    }
    const col = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
    if (col !== last) { last = col; strip.style.backgroundColor = col; }
  }
  let t = 0, pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    clearTimeout(t);
    t = setTimeout(() => { pending = false; requestAnimationFrame(sample); }, 120);
  }
  new MutationObserver(schedule).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });
  window.addEventListener('scroll', schedule, { capture: true, passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('orientationchange', schedule);
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('transitionend', schedule, true);
  sample();
  setTimeout(sample, 600);
  window._iosTopFillSample = sample;
})();
