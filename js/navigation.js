// Navigation: the All Tools page, the bottom bar, screen changes and their transitions.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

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
