// Reader: opening and closing, the read/study chooser, the built-in study, study tools, the read-mode panel and the font sheet.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Modal open/close ──────────────────────────────────────────────────────────

// Footprint of the bottom-nav Rhema button at launch time. Closing folds the
// reader back into it — the same reverse-of-open collapse the Home tools
// (Reading Plan, Memorize, …) use. Only a visible nav yields a usable rect;
// opens from flows that hide the nav keep the last known one.
let _rhemaLaunchRect = null;
function _rhemaCaptureLaunchRect() {
  if (document.getElementById('bottomNav')?.classList.contains('hidden')) return;
  const rect = document.querySelector('#bottomNav .bn-item[data-page="rhema"]')?.getBoundingClientRect();
  if (rect && rect.width > 0 && rect.height > 0) _rhemaLaunchRect = rect;
}

// Reader open/close motion. Each run gets a number; a newer run (say, opening
// again while it is still closing) makes the older one's finish a no-op, so a
// late callback can never yank the reader away or snap it mid-move. A run ends
// when its animation really ends (animationend), with a timer only as a
// backstop in case the event never comes (tab hidden, element removed).
let _rhemaMotionSeq = 0;
function _rhemaRunMotion(modal, cls, animName, backstopMs, onDone) {
  const seq = ++_rhemaMotionSeq;
  const slide = document.getElementById('rhemaSlide');
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    slide?.removeEventListener('animationend', onEnd);
    if (seq !== _rhemaMotionSeq) return;
    modal.classList.remove(cls);
    onDone?.();
  };
  const onEnd = (e) => { if (e.target === slide && e.animationName === animName) finish(); };
  slide?.addEventListener('animationend', onEnd);
  modal.classList.add(cls);
  setTimeout(finish, backstopMs);
  return seq;
}
function _rhemaMotionReduced() {
  return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

// Opening motion: the reader rises out of the bottom bar (from the Read button
// when the bar was showing) as a card, the page underneath dims back behind a
// veil, and the header and text land a beat later.
function _rhemaPlayOpenMotion(modal, fromNav) {
  // Re-opened mid-close: that close will never finish, so undo what it set up.
  if (modal.classList.contains('rhema-closing')) document.body?.classList.remove('app-screen-motion');
  modal.classList.remove('rhema-opening', 'rhema-closing', 'rhema-nav-enter');
  if (_rhemaMotionReduced()) { _rhemaMotionSeq++; return; }
  const r = fromNav ? _rhemaLaunchRect : null;
  const w = window.innerWidth || 1;
  modal.style.setProperty('--rhema-ox', r ? `${Math.round(((r.left + r.width / 2) / w) * 100)}%` : '50%');
  modal.classList.add('rhema-nav-enter');
  _rhemaRunMotion(modal, 'rhema-opening', 'rhemaRiseIn', 1100, () => modal.classList.remove('rhema-nav-enter'));
}

async function showRhema() {
  _rhemaViewKnown = true;
  closeHomeSearch();
  _desktopCollapseNav();
  const fromNav = !document.getElementById('bottomNav')?.classList.contains('hidden');
  _rhemaCaptureLaunchRect();
  hideBottomNav();
  setNavActive('rhema');
  const modal = document.getElementById('rhemaModal');
  if (!modal) return;
  // Read mode = stripped-down Bible reader (no English/Greek swap, no Greek
  // tool wheel); its tools live in the slide-in reader panel instead.
  modal.classList.toggle('rhema-read-mode', !!_rhemaReadMode);
  _applyRhemaReaderFontPrefs();
  // Opening again while it is still closing counts as a fresh open: the close
  // is canceled (its finish becomes a no-op) and the reader rises back up.
  const alreadyOpen = modal.classList.contains('open') && !modal.classList.contains('rhema-closing');
  if (!alreadyOpen) _rhemaPlayOpenMotion(modal, fromNav);
  modal.classList.add('open');
  _rhemaSetChromeHidden?.(false);
  _initRhemaChromeMetrics?.();   // header + bar heights before the first paint
  _rhemaStartMarksSync();
  _rhemaActivateCompareScope();

  // Main entry opens as a plain-English chapter reader; the swap control takes
  // you into the Greek. Sandbox and sermon flows manage their own modes.
  const sermonMode = typeof _sermonRhemaMode !== 'undefined' && _sermonRhemaMode;
  // The reader's own study (phrasing, word log, trails, workspace) is always on.
  if (!_studySandboxId && !sermonMode) _rhemaAttachHomeStudy();
  if (!_studySandboxId && !sermonMode) {
    _rhemaFullChapter = true;
    _rhemaShowEnglish = true;
    _rhemaVerseFocus = false;
  }
  // Standard reader (from the Read/Study chooser) uses the hamburger side menu
  // instead of the radial wheel — including when a study is active (studies are
  // now hosted in the reader). Sermon flow keeps the wheel.
  modal.classList.toggle('rhema-has-menu', !sermonMode);
  _syncRhemaStudyHeader();
  _syncRhemaStudyPill();
  _syncRhemaChapterUi();

  const loading = document.getElementById('rhemaLoadingMsg');
  // Instant paint: if the heavy data hasn't parsed yet and we have a snapshot of
  // this exact chapter, show it right away while the data loads behind it.
  let _painted = false;
  if (!_rhemaLoaded && !_studySandboxId && !sermonMode) {
    _painted = _rhemaPaintChapterSnapshot(_rhemaBook, _rhemaChapter);
    if (_painted) modal.classList.add('rhema-preview');
  }
  if (loading) loading.style.display = _painted ? 'none' : 'block';

  try {
    await loadRhemaScripts();
    if (loading) loading.style.display = 'none';
    initRhemaPicker();
    renderRhemaVerse();
    modal.classList.remove('rhema-preview');
    startRhemaCoach();
  } catch (e) {
    modal.classList.remove('rhema-preview');
    if (loading) loading.textContent = 'Failed to load data. Check your connection.';
  }
}

// ── Read vs Study launch chooser ──────────────────────────────────────────────
let _rhemaReadMode = false;

function openRhemaLaunchMenu(e) {
  if (e) { e.stopPropagation(); }
  // Read mode is retired — Rhema opens straight into Study (no chooser).
  _rhemaReadMode = false;
  resumeRhema();
}
function closeRhemaLaunchMenu() {
  document.getElementById('rhemaLaunchMenu')?.classList.remove('open');
}
function launchRhema(mode) {
  closeRhemaLaunchMenu();
  _rhemaReadMode = false; // Study only.
  resumeRhema();
}

// ── The reader's built-in study ───────────────────────────────────────────────
// There are no separate studies any more: every signed-in reader has one
// personal "home" study behind the reader, and Phrasing, the Word Log, Trails,
// the Workspace, long-press observations and "Add to Word Log" all save into it,
// always. Highlights, notes, compare and reading position stay the reader's own
// (main) ones — _studySandboxId stays null, so nothing is re-scoped. The first
// time, the user's most recently used study becomes the home study and the
// content of any other studies they belong to is copied into it.
let _rhemaHomeStudy = null;
let _rhemaHomeStudyPromise = null;

function _rhemaStudyId() {
  return _studySandboxId || (_rhemaHomeStudy && _activeSandboxStudy?.id === _rhemaHomeStudy.id ? _rhemaHomeStudy.id : null);
}
function _rhemaHomeStudyKey(uid) { return 'rhemaHomeStudy:' + uid; }
function _rhemaStudyLastUsed(s, uid) {
  const d = s?.lastSessionDates?.[uid];
  const t = d ? Date.parse(d) : NaN;
  return Number.isFinite(t) ? t : (s?.createdAt?.seconds || 0) * 1000;
}
async function _rhemaEnsureHomeStudy() {
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (!uid || _guestMode || !window.Studies) return null;
  if (_rhemaHomeStudy && _rhemaHomeStudy._uid === uid) return _rhemaHomeStudy;
  if (_rhemaHomeStudyPromise) return _rhemaHomeStudyPromise;
  _rhemaHomeStudyPromise = (async () => {
    let cachedId = null;
    try { cachedId = localStorage.getItem(_rhemaHomeStudyKey(uid)); } catch {}
    if (typeof _loadMyStudies === 'function') { try { await _loadMyStudies(); } catch {} }
    const mine = (_myStudies || []).filter(s => s && s.collaboratorUids?.includes(uid));
    const owned = mine.filter(s => s.creatorUid === uid);
    let study = owned.find(s => s.isHome) || (cachedId && owned.find(s => s.id === cachedId)) || null;
    if (!study && cachedId && !_myStudies.length) {
      // Offline / list failed: trust the cached id rather than make a duplicate.
      const got = await window.Studies.get?.(cachedId).catch(() => null);
      if (got && got.creatorUid === uid) study = got;
    }
    if (!study && owned.length) {
      study = owned.slice().sort((a, b) => _rhemaStudyLastUsed(b, uid) - _rhemaStudyLastUsed(a, uid))[0];
      window.Studies.markHome?.(study.id);
      study = { ...study, isHome: true };
    }
    // (If the list failed to load and a new study gets made, nothing is lost:
    // the next open finds the older studies and copies them in.)
    if (!study) {
      const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
      study = await window.Studies.create(uid, displayName, {
        name: 'My Study', description: '', color: '', icon: 'menu_book', shareSession: false, isHome: true
      });
      if (!study) return null;
      _myStudies = [...(_myStudies || []), study];
    }
    try { localStorage.setItem(_rhemaHomeStudyKey(uid), study.id); } catch {}
    _rhemaHomeStudy = { ...study, _uid: uid };
    _rhemaMergeOldStudies(uid, _rhemaHomeStudy, mine);
    return _rhemaHomeStudy;
  })().catch(e => { console.warn('home study:', e); return null; })
    .finally(() => { _rhemaHomeStudyPromise = null; });
  return _rhemaHomeStudyPromise;
}
// Copy every other study's content into the home study, once per study.
async function _rhemaMergeOldStudies(uid, home, mine) {
  if (!window.Studies?.mergeInto) return;
  const done = new Set(home.mergedStudyIds || []);
  const others = (mine || []).filter(s => s.id !== home.id && !done.has(s.id));
  let copied = 0;
  for (const s of others) {
    const n = await window.Studies.mergeInto(s.id, home.id);
    if (n > 0) copied += n;
    if (n >= 0) (home.mergedStudyIds = home.mergedStudyIds || []).push(s.id);
  }
  // Highlights / notes made inside an old study join the reader's own marks
  // (an existing reader mark on the same verse wins).
  try {
    const flag = 'rhemaStudyMarksMerged:' + uid;
    if (!localStorage.getItem(flag)) {
      _rhemaLoadLocalMarks();
      const homeMarks = (_rhemaScopedMarks.home = _rhemaScopedMarks.home || {});
      let moved = 0;
      Object.keys(_rhemaScopedMarks).filter(k => k.startsWith('study:')).forEach(scope => {
        Object.entries(_rhemaScopedMarks[scope] || {}).forEach(([ref, mark]) => {
          if (!mark || (!mark.color && !mark.note) || homeMarks[ref]) return;
          homeMarks[ref] = { ...mark, scope: 'home' };
          window.Auth?.saveRhemaMark?.(uid, ref, 'home', homeMarks[ref]).catch(() => {});
          moved++;
        });
      });
      _rhemaPersistLocalMarks();
      localStorage.setItem(flag, '1');
      if (moved && document.getElementById('rhemaModal')?.classList.contains('open')) renderRhemaVerse();
    }
  } catch {}
  if (copied && typeof _showStudyToast === 'function') _showStudyToast('Your studies are now all in one place in the reader');
}
// Attach the home study to the open reader (listeners + tools). Safe to call
// repeatedly; a no-op for guests, signed-out users and the old study sandbox.
async function _rhemaAttachHomeStudy() {
  if (_studySandboxId) return;
  const study = await _rhemaEnsureHomeStudy();
  if (!study || _studySandboxId) return;
  if (!document.getElementById('rhemaModal')?.classList.contains('open')) return;
  if (_activeSandboxStudy?.id === study.id && _sandboxUnsubEntries) return;
  _activeSandboxStudy = study;
  _sandboxTab = 'rhema';
  _rhemaStartStudyListeners(study.id);
  _initStudyLongPress();
  if (document.getElementById('rhemaReaderPanelOverlay')?.classList.contains('open') && typeof _renderRhemaPanelMain === 'function') _renderRhemaPanelMain();
}
// The study this action should save into, attaching the home study on demand.
// Guests are offered an account (study tools save to the account).
async function _rhemaRequireStudy() {
  const id = _rhemaStudyId();
  if (id) return id;
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (!uid || _guestMode) {
    if (typeof _showStudyToast === 'function') _showStudyToast('Create a free account to save your study');
    if (_guestMode && typeof openGuestAccountPrompt === 'function') setTimeout(openGuestAccountPrompt, 400);
    return null;
  }
  await _rhemaAttachHomeStudy();
  return _rhemaStudyId();
}
function closeRhemaStudyPicker() {}
function _rhemaStartStudyListeners(studyId) {
  if (!window.Studies) return;
  _rhemaStopStudyListeners();
  const uid = window.Auth?.getCurrentUser()?.uid;
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
  if (uid) window.Studies.openSession?.(uid, studyId, { displayName, friendsList });
  _sandboxUnsubEntries = window.Studies.listenEntries?.(studyId, entries => {
    _sandboxEntriesCache = entries; if (typeof _renderWorkspaceEntries === 'function') _renderWorkspaceEntries(entries);
  });
  _sandboxUnsubVerses = window.Studies.listenVerses?.(studyId, verses => {
    if (typeof _renderSandboxVerses === 'function') _renderSandboxVerses(verses);
  });
  _sandboxUnsubWordLog = window.Studies.listenWordLog?.(studyId, words => {
    _sandboxWordLogCache = words; if (typeof _renderSandboxWordLog === 'function') _renderSandboxWordLog(words);
  });
  _sandboxUnsubTrails = window.Studies.listenTrails?.(studyId, trails => {
    _sandboxTrailsCache = trails; if (typeof _renderSandboxTrails === 'function') _renderSandboxTrails(trails);
  });
  _sandboxUnsubStructures = window.Studies.listenStructures?.(studyId, structures => {
    _sandboxStructuresCache = structures || []; if (typeof _renderSandboxStructures === 'function') _renderSandboxStructures(_sandboxStructuresCache);
  });
  _sandboxUnsubStudy = window.Studies.listenStudy?.(studyId, updated => { if (updated) _activeSandboxStudy = updated; });
}
function _rhemaStopStudyListeners() {
  _sandboxUnsubEntries?.(); _sandboxUnsubVerses?.(); _sandboxUnsubWordLog?.();
  _sandboxUnsubTrails?.(); _sandboxUnsubStructures?.(); _sandboxUnsubStudy?.(); _sandboxUnsubNotes?.();
  _sandboxUnsubEntries = _sandboxUnsubVerses = _sandboxUnsubWordLog = _sandboxUnsubTrails = _sandboxUnsubStructures = _sandboxUnsubStudy = _sandboxUnsubNotes = null;
  _sandboxEntriesCache = []; _sandboxTrailsCache = []; _sandboxStructuresCache = []; _sandboxWordLogCache = [];
}
function _syncRhemaStudyHeader() {
  const main = document.getElementById('rhemaTitleMain');
  const sub = document.getElementById('rhemaTitleSub');
  if (_studySandboxId && _activeSandboxStudy) {
    if (main) main.textContent = _activeSandboxStudy.name || 'Study';
    if (sub) sub.textContent = 'Study';
  } else {
    if (main) main.textContent = 'Rhēma';
    // Read mode = plain Bible reader; the Study chooser opens the study tool.
    if (sub) sub.textContent = _rhemaReadMode ? 'Bible reader' : 'Study tool';
  }
}
function _syncRhemaStudyPill() {} // the Studies pill is retired

// ── Study tools hosted over the reader (Phase 2) ──────────────────────────────
// The 4 sidebar tools reuse the existing sandbox panes, shown one at a time over
// the reader. Back returns to the reader without ending the study.
const _RHEMA_STUDY_TOOL_PANES = {
  phrasing: 'ssPaneVerses', wordlog: 'ssPaneWordlog', trails: 'ssPaneTrails', workspace: 'ssPaneNotes'
};
const _RHEMA_STUDY_TOOL_TABS = {
  phrasing: 'verses', wordlog: 'wordlog', trails: 'trails', workspace: 'notes'
};
const _RHEMA_STUDY_TOOL_META = {
  phrasing: { icon: 'account_tree', label: 'Phrasing' },
  wordlog: { icon: 'dictionary', label: 'Word Log' },
  trails: { icon: 'route', label: 'Trails' },
  workspace: { icon: 'layers', label: 'Workspace' }
};
async function openStudyTool(tool) {
  const host = document.getElementById('studySandbox');
  const paneId = _RHEMA_STUDY_TOOL_PANES[tool];
  if (!host || !paneId) return;
  if (!_rhemaStudyId()) {
    closeRhemaReaderPanel();
    if (!(await _rhemaRequireStudy())) return;
  }
  if (!_activeSandboxStudy) return;
  closeRhemaReaderPanel();
  // Header: the tool's own name in the reader; the study's name in an old
  // shared-study sandbox (which keeps its members button).
  const iconEl = document.getElementById('ssIcon');
  const titleEl = document.getElementById('ssTitle');
  const meta = _RHEMA_STUDY_TOOL_META[tool] || {};
  const membersBtn = document.getElementById('ssMembers');
  if (_studySandboxId) {
    if (iconEl) { iconEl.textContent = _activeSandboxStudy.icon || 'menu_book'; iconEl.style.color = _activeSandboxStudy.color || ''; }
    if (titleEl) titleEl.textContent = _activeSandboxStudy.name || 'Study';
    if (membersBtn) membersBtn.style.display = '';
    _updateSandboxMembersButton?.(_activeSandboxStudy);
  } else {
    if (iconEl) { iconEl.textContent = meta.icon || 'menu_book'; iconEl.style.color = ''; }
    if (titleEl) titleEl.textContent = meta.label || 'Study';
    if (membersBtn) membersBtn.style.display = 'none';
  }
  // Save-routing indicator so entries/words land in the right place
  _sandboxTab = _RHEMA_STUDY_TOOL_TABS[tool];
  // Show only the chosen pane
  document.querySelectorAll('#studySandbox .ss-pane').forEach(p => p.classList.toggle('active', p.id === paneId));
  // Phrasing = the structured-verses tool only (Saved Verses dropped)
  const versesPane = document.getElementById('ssPaneVerses');
  if (tool === 'phrasing') {
    versesPane?.classList.add('rhema-phrasing-only');
    if (typeof switchStudyVerseTab === 'function') switchStudyVerseTab('structured');
  } else {
    versesPane?.classList.remove('rhema-phrasing-only');
  }
  if (tool === 'workspace' && typeof _buildWsKeyboard === 'function') _buildWsKeyboard();
  document.getElementById('studyTabBar')?.classList.add('hidden');
  // Slide-in over the reader. We deliberately do NOT set body.sandbox-open —
  // that class reserved bottom space for the retired tab bar and floating
  // arrows, so the panes now use the full vertical height.
  host.classList.remove('hidden');
  host.classList.add('tool-host');
  requestAnimationFrame(() => requestAnimationFrame(() => { host.classList.add('in'); _ssNapPlace(); }));
}
function closeStudyToolHost() {
  const host = document.getElementById('studySandbox');
  if (!host) return;
  host.classList.remove('in');
  // Back to the reader "tab" so the long-press mini-wheel works again.
  _sandboxTab = 'rhema';
  // Reassert the study reader chrome so returning from a tool never shows the
  // old swap/wheel or a reset Study pill. The reader sits behind the host.
  const modal = document.getElementById('rhemaModal');
  if (modal) {
    modal.classList.add('open', 'rhema-has-menu');
    if (_studySandboxId) {
      if (!_activeSandboxStudy) _activeSandboxStudy = _myStudies.find(s => s.id === _studySandboxId) || _activeSandboxStudy;
      modal.classList.add('rhema-in-study');
    }
  }
  _syncRhemaStudyHeader();
  _syncRhemaStudyPill();
  if (typeof _syncRhemaChapterUi === 'function') _syncRhemaChapterUi();
  clearTimeout(closeStudyToolHost._t);
  closeStudyToolHost._t = setTimeout(() => {
    host.classList.add('hidden');
    host.classList.remove('tool-host');
  }, 320);
}

// ── Read-mode reader panel (highlights / notes / cross refs / typography) ──────
const RHEMA_READER_FONTS = [
  { id: 'default', label: 'Default',   group: 'system', stack: '' },
  { id: 'serif',   label: 'Serif',     group: 'classic',  stack: 'Georgia, "Iowan Old Style", "Palatino Linotype", "Times New Roman", serif' },
  { id: 'rounded', label: 'Rounded',   group: 'clean',   stack: 'ui-rounded, "SF Pro Rounded", "Hiragino Maru Gothic ProN", "Varela Round", system-ui, sans-serif' },
  { id: 'mono',    label: 'Monospace', group: 'mono',   stack: 'ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace' },
  { id: 'times',        label: 'Times New Roman', group: 'classic', stack: '"Times New Roman", Times, "Liberation Serif", serif' },
  { id: 'georgia',      label: 'Georgia',         group: 'classic', stack: 'Georgia, "Nimbus Roman", "Times New Roman", serif' },
  { id: 'palatino',     label: 'Palatino',        group: 'classic', stack: '"Palatino Linotype", "Book Antiqua", Palatino, "URW Palladio L", serif' },
  { id: 'garamond',     label: 'Garamond',        group: 'classic', stack: 'Garamond, "EB Garamond", "Apple Garamond", "Times New Roman", serif' },
  { id: 'baskerville',  label: 'Baskerville',     group: 'classic', stack: 'Baskerville, "Baskerville Old Face", "Libre Baskerville", "Times New Roman", serif' },
  { id: 'cambria',      label: 'Cambria',         group: 'classic', stack: 'Cambria, "Hoefler Text", "Liberation Serif", Georgia, serif' },
  { id: 'bookman',      label: 'Bookman',         group: 'classic', stack: '"Bookman Old Style", "URW Bookman L", "Palatino Linotype", serif' },
  { id: 'cardo',        label: 'Cardo',           group: 'classic', stack: 'Cardo, "Gentium Plus", "Times New Roman", serif' },
  { id: 'arial',        label: 'Arial',           group: 'clean',  stack: 'Arial, "Helvetica Neue", Helvetica, "Liberation Sans", sans-serif' },
  { id: 'helvetica',    label: 'Helvetica',       group: 'clean',  stack: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  { id: 'verdana',      label: 'Verdana',         group: 'clean',  stack: 'Verdana, Geneva, "DejaVu Sans", sans-serif' },
  { id: 'tahoma',       label: 'Tahoma',          group: 'clean',  stack: 'Tahoma, Geneva, Verdana, sans-serif' },
  { id: 'trebuchet',    label: 'Trebuchet',       group: 'clean',  stack: '"Trebuchet MS", "Segoe UI", "Lucida Grande", sans-serif' },
  { id: 'segoe',        label: 'Segoe UI',        group: 'clean',  stack: '"Segoe UI", Roboto, system-ui, sans-serif' },
  { id: 'calibri',      label: 'Calibri',         group: 'clean',  stack: 'Calibri, Candara, "Segoe UI", "Carlito", sans-serif' },
  { id: 'gillsans',     label: 'Gill Sans',       group: 'clean',  stack: '"Gill Sans", "Gill Sans MT", Calibri, "Trebuchet MS", sans-serif' },
  { id: 'futura',       label: 'Futura',          group: 'clean',  stack: 'Futura, "Century Gothic", "Trebuchet MS", sans-serif' },
  { id: 'centurygothic',label: 'Century Gothic',  group: 'clean',  stack: '"Century Gothic", "URW Gothic L", "Avant Garde", sans-serif' },
  { id: 'optima',       label: 'Optima',          group: 'clean',  stack: 'Optima, Candara, "Segoe UI", sans-serif' },
  { id: 'lucida',       label: 'Lucida',          group: 'clean',  stack: '"Lucida Sans", "Lucida Grande", "Lucida Sans Unicode", sans-serif' },
  { id: 'courier',      label: 'Courier',         group: 'mono',  stack: '"Courier New", Courier, "Liberation Mono", monospace' }
];
// Web fonts (Google Fonts), loaded only when their category is opened or one
// of them is the chosen font. `w` lists the weights each family really has.
const RHEMA_WEB_FONTS = [
  // Classic
  ['ebgaramond', 'EB Garamond', 'classic', '"EB Garamond", Garamond, serif', '400;700'],
  ['lora', 'Lora', 'classic', 'Lora, Georgia, serif', '400;700'],
  ['merriweather', 'Merriweather', 'classic', 'Merriweather, Georgia, serif', '400;700'],
  ['crimson', 'Crimson Pro', 'classic', '"Crimson Pro", Georgia, serif', '400;700'],
  ['librebask', 'Libre Baskerville', 'classic', '"Libre Baskerville", Baskerville, serif', '400;700'],
  // Clean
  ['atkinson', 'Atkinson (extra readable)', 'clean', '"Atkinson Hyperlegible", system-ui, sans-serif', '400;700', 'Atkinson Hyperlegible'],
  ['lexend', 'Lexend', 'clean', 'Lexend, system-ui, sans-serif', '400;700'],
  ['inter', 'Inter', 'clean', 'Inter, system-ui, sans-serif', '400;700'],
  ['nunito', 'Nunito', 'clean', 'Nunito, system-ui, sans-serif', '400;700'],
  ['poppins', 'Poppins', 'clean', 'Poppins, system-ui, sans-serif', '400;700'],
  ['quicksand', 'Quicksand', 'clean', 'Quicksand, system-ui, sans-serif', '400;700'],
  ['montserrat', 'Montserrat', 'clean', 'Montserrat, system-ui, sans-serif', '400;700'],
  // Handwritten
  ['caveat', 'Caveat', 'hand', 'Caveat, cursive', '400;700'],
  ['patrickhand', 'Patrick Hand', 'hand', '"Patrick Hand", cursive'],
  ['kalam', 'Kalam', 'hand', 'Kalam, cursive', '400;700'],
  ['indieflower', 'Indie Flower', 'hand', '"Indie Flower", cursive'],
  ['shadows', 'Shadows Into Light', 'hand', '"Shadows Into Light", cursive'],
  ['gochi', 'Gochi Hand', 'hand', '"Gochi Hand", cursive'],
  ['architects', 'Architects Daughter', 'hand', '"Architects Daughter", cursive'],
  ['nanumpen', 'Nanum Pen', 'hand', '"Nanum Pen Script", cursive', '', 'Nanum Pen Script'],
  // Fancy script
  ['dancing', 'Dancing Script', 'script', '"Dancing Script", cursive', '400;700'],
  ['greatvibes', 'Great Vibes', 'script', '"Great Vibes", cursive'],
  ['pacifico', 'Pacifico', 'script', 'Pacifico, cursive'],
  ['satisfy', 'Satisfy', 'script', 'Satisfy, cursive'],
  ['parisienne', 'Parisienne', 'script', 'Parisienne, cursive'],
  ['sacramento', 'Sacramento', 'script', 'Sacramento, cursive'],
  // Bold & display
  ['playfair', 'Playfair Display', 'display', '"Playfair Display", Georgia, serif', '400;700'],
  ['cinzel', 'Cinzel', 'display', 'Cinzel, serif', '400;700'],
  ['abril', 'Abril Fatface', 'display', '"Abril Fatface", serif'],
  ['bebas', 'Bebas Neue', 'display', '"Bebas Neue", Impact, sans-serif'],
  ['oswald', 'Oswald', 'display', 'Oswald, Impact, sans-serif', '400;700'],
  ['righteous', 'Righteous', 'display', 'Righteous, sans-serif'],
  ['lobster', 'Lobster', 'display', 'Lobster, cursive'],
  ['alfaslab', 'Alfa Slab One', 'display', '"Alfa Slab One", serif'],
  // Fun & retro
  ['unifraktur', 'Old English', 'retro', '"UnifrakturMaguntia", serif', '', 'UnifrakturMaguntia'],
  ['pressstart', 'Pixel (8-bit)', 'retro', '"Press Start 2P", monospace', '', 'Press Start 2P'],
  ['vt323', 'Terminal', 'retro', 'VT323, monospace', '', 'VT323'],
  ['orbitron', 'Orbitron', 'retro', 'Orbitron, sans-serif', '400;700'],
  ['bangers', 'Comic Book', 'retro', 'Bangers, cursive', '', 'Bangers'],
  ['comicneue', 'Comic Neue', 'retro', '"Comic Neue", cursive', '400;700'],
  ['fredoka', 'Fredoka', 'retro', 'Fredoka, sans-serif', '400;600'],
  ['creepster', 'Spooky', 'retro', 'Creepster, cursive', '', 'Creepster'],
  ['specialelite', 'Typewriter', 'retro', '"Special Elite", monospace', '', 'Special Elite'],
  // Typewriter & code
  ['courierprime', 'Courier Prime', 'mono', '"Courier Prime", Courier, monospace', '400;700'],
  ['jetbrains', 'JetBrains Mono', 'mono', '"JetBrains Mono", monospace', '400;700'],
  ['plexmono', 'IBM Plex Mono', 'mono', '"IBM Plex Mono", monospace', '400;700'],
  ['spacemono', 'Space Mono', 'mono', '"Space Mono", monospace', '400;700'],
].map(([id, label, group, stack, w, family]) => ({ id, label, group, stack, web: { family: family || label, w: w || '' } }));
const _rhemaWebFontLinks = new Set();
function _rhemaLoadWebFonts(fonts) {
  const fams = (fonts || []).filter(f => f && f.web).map(f => 'family=' + encodeURIComponent(f.web.family).replace(/%20/g, '+') + (f.web.w ? ':wght@' + f.web.w : ''));
  if (!fams.length) return;
  const href = 'https://fonts.googleapis.com/css2?' + fams.join('&') + '&display=swap';
  if (_rhemaWebFontLinks.has(href)) return;
  _rhemaWebFontLinks.add(href);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

// Category tabs for the font picker — keeps 25 faces browsable without a long scroll.
const RHEMA_READER_FONT_GROUPS = [
  { id: 'classic', label: 'Classic', icon: 'menu_book' },
  { id: 'clean',   label: 'Clean',   icon: 'text_fields' },
  { id: 'hand',    label: 'Handwritten', icon: 'draw' },
  { id: 'script',  label: 'Fancy',   icon: 'auto_awesome' },
  { id: 'display', label: 'Bold',    icon: 'format_bold' },
  { id: 'retro',   label: 'Fun & retro', icon: 'sports_esports' },
  { id: 'mono',    label: 'Typewriter', icon: 'keyboard' }
];
// Finer, wider range of reading sizes (was 6 coarse steps) — index 4 == 100%.
const RHEMA_READER_FONT_STEPS = [0.75, 0.80, 0.85, 0.92, 1.0, 1.08, 1.16, 1.25, 1.35, 1.48, 1.62, 1.78, 1.95];
const RHEMA_READER_FONT_DEFAULT_STEP = 4; // 1.0×
let _rhemaReaderFontTab = null; // active category in the picker (lazily set from selection)

function _rhemaReaderFontPrefs() {
  let size = RHEMA_READER_FONT_DEFAULT_STEP, font = 'default';
  try {
    const raw = JSON.parse(localStorage.getItem('rhemaReaderTypography') || '{}');
    if (Number.isInteger(raw.size)) size = Math.max(0, Math.min(RHEMA_READER_FONT_STEPS.length - 1, raw.size));
    if (raw.font && RHEMA_READER_FONTS.some(f => f.id === raw.font)) font = raw.font;
  } catch {}
  return { size, font };
}
function _saveRhemaReaderFontPrefs(prefs) {
  try { localStorage.setItem('rhemaReaderTypography', JSON.stringify(prefs)); } catch {}
}
function _applyRhemaReaderFontPrefs() {
  const reader = document.querySelector('#rhemaModal .rhema-reader');
  if (!reader) return;
  const { size, font } = _rhemaReaderFontPrefs();
  const chosen = RHEMA_READER_FONTS.find(f => f.id === font) || RHEMA_READER_FONTS[0];
  if (chosen.web) _rhemaLoadWebFonts([chosen]);
  const stack = chosen.stack;
  reader.style.setProperty('--rhema-reader-scale', String(RHEMA_READER_FONT_STEPS[size]));
  reader.style.setProperty('--rhema-reader-font', stack || 'inherit');
}
function rhemaReaderFontStep(dir) {
  const prefs = _rhemaReaderFontPrefs();
  prefs.size = Math.max(0, Math.min(RHEMA_READER_FONT_STEPS.length - 1, prefs.size + dir));
  _saveRhemaReaderFontPrefs(prefs);
  _applyRhemaReaderFontPrefs();
  _syncRhemaReaderFontSizeUi();
}
function rhemaReaderSetFont(id) {
  const prefs = _rhemaReaderFontPrefs();
  prefs.font = id;
  _saveRhemaReaderFontPrefs(prefs);
  _applyRhemaReaderFontPrefs();
  _renderRhemaReaderFontList();
  _syncRhemaFontSheetPick();
}
function rhemaReaderFontTab(group) {
  _rhemaReaderFontTab = group;
  _renderRhemaReaderFontList();
}
function _syncRhemaReaderFontSizeUi() {
  const { size } = _rhemaReaderFontPrefs();
  const pct = (size / (RHEMA_READER_FONT_STEPS.length - 1)) * 100;
  const fill = document.getElementById('rrpFsFill');
  const knob = document.getElementById('rrpFsKnob');
  if (fill) fill.style.width = pct + '%';
  if (knob) knob.style.left = pct + '%';
  const label = Math.round(RHEMA_READER_FONT_STEPS[size] * 100) + '%';
  const pctEl = document.getElementById('rrpFsPct');
  if (pctEl) pctEl.textContent = label;
  const track = document.getElementById('rrpFsTrack');
  if (track) {
    track.setAttribute('aria-valuenow', String(size));
    track.setAttribute('aria-valuetext', label);
  }
}
// Jump straight to a size step (used by the draggable / tappable track).
function rhemaReaderSetFontStep(idx) {
  const prefs = _rhemaReaderFontPrefs();
  const clamped = Math.max(0, Math.min(RHEMA_READER_FONT_STEPS.length - 1, idx));
  if (clamped !== prefs.size) {
    prefs.size = clamped;
    _saveRhemaReaderFontPrefs(prefs);
    _applyRhemaReaderFontPrefs();
  }
  _syncRhemaReaderFontSizeUi();
}
function _rhemaFontStepFromPointer(ev) {
  const track = document.getElementById('rrpFsTrack');
  if (!track) return null;
  const rect = track.getBoundingClientRect();
  if (rect.width <= 0) return null;
  const frac = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
  return Math.round(frac * (RHEMA_READER_FONT_STEPS.length - 1));
}
function rhemaReaderFontSizeDragStart(ev) {
  ev.preventDefault();
  const track = ev.currentTarget;
  const apply = (e) => { const i = _rhemaFontStepFromPointer(e); if (i != null) rhemaReaderSetFontStep(i); };
  apply(ev);
  try { track.setPointerCapture(ev.pointerId); } catch {}
  const move = (e) => apply(e);
  const end = (e) => {
    track.removeEventListener('pointermove', move);
    track.removeEventListener('pointerup', end);
    track.removeEventListener('pointercancel', end);
    try { track.releasePointerCapture(e.pointerId); } catch {}
  };
  track.addEventListener('pointermove', move);
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);
}
function rhemaReaderFontSizeKey(ev) {
  const k = ev.key;
  if (k === 'ArrowLeft' || k === 'ArrowDown') { ev.preventDefault(); rhemaReaderFontStep(-1); }
  else if (k === 'ArrowRight' || k === 'ArrowUp') { ev.preventDefault(); rhemaReaderFontStep(1); }
  else if (k === 'Home') { ev.preventDefault(); rhemaReaderSetFontStep(0); }
  else if (k === 'End') { ev.preventDefault(); rhemaReaderSetFontStep(RHEMA_READER_FONT_STEPS.length - 1); }
}
function _renderRhemaReaderFontList() {
  const wrap = document.getElementById('rrpFontPicker');
  if (!wrap) return;
  const { font } = _rhemaReaderFontPrefs();
  const current = RHEMA_READER_FONTS.find(f => f.id === font) || RHEMA_READER_FONTS[0];
  // Open on the chosen font's category (Default lives in Classic).
  if (!_rhemaReaderFontTab || !RHEMA_READER_FONT_GROUPS.some(g => g.id === _rhemaReaderFontTab)) {
    _rhemaReaderFontTab = RHEMA_READER_FONT_GROUPS.some(g => g.id === current.group) ? current.group : 'classic';
  }
  const tab = _rhemaReaderFontTab;
  const inTab = RHEMA_READER_FONTS.filter(f => f.group === tab);
  _rhemaLoadWebFonts(inTab);   // only this category's fonts download
  const readerSample = document.querySelector('#rhemaModal .rhema-reader');
  const defaultStack = readerSample ? getComputedStyle(readerSample).fontFamily : 'system-ui, sans-serif';
  const previewStack = current.stack || defaultStack;
  const isDefault = current.id === 'default';
  const previewHtml =
    `<div class="rrp-fp-preview">
      <span class="rrp-fp-verse">In the beginning was the Word</span>
      <span class="rrp-fp-meta"><em>${current.label}</em>${isDefault ? '' : `<button class="rrp-fp-reset" type="button" onclick="rhemaReaderSetFont('default')"><span class="material-symbols-outlined">restart_alt</span>Default</button>`}</span>
    </div>`;
  // Categories: all visible at once (they wrap), so nothing hides off the edge.
  const catsHtml =
    `<div class="rrp-fp-cats" role="tablist" aria-label="Font styles">
      ${RHEMA_READER_FONT_GROUPS.map(g => {
        const n = RHEMA_READER_FONTS.filter(f => f.group === g.id).length;
        const has = current.group === g.id && !isDefault;
        return `<button class="rrp-fp-cat${g.id === tab ? ' active' : ''}${has ? ' has-pick' : ''}" role="tab" aria-selected="${g.id === tab}" onclick="rhemaReaderFontTab('${g.id}')"><span class="material-symbols-outlined">${g.icon}</span><span>${g.label}</span><em>${n}</em></button>`;
      }).join('')}
    </div>`;
  // Fonts: a grid of preview tiles — the sample is set in the font itself.
  const tilesHtml =
    `<div class="rrp-fp-grid">
      ${inTab.map(f =>
        `<button class="rrp-fp-tile${f.id === font ? ' active' : ''}" type="button" onclick="rhemaReaderSetFont('${f.id}')" aria-pressed="${f.id === font}" aria-label="${f.label}">
          <span class="rrp-fp-sample">Aa</span>
          <span class="rrp-fp-name">${f.label}</span>
          <span class="rrp-fp-tick material-symbols-outlined">check_circle</span>
        </button>`
      ).join('')}
    </div>`;
  wrap.innerHTML = previewHtml + catsHtml + tilesHtml;
  wrap.querySelector('.rrp-fp-preview').style.fontFamily = previewStack;
  wrap.querySelectorAll('.rrp-fp-sample').forEach((sample, i) => {
    sample.style.fontFamily = inTab[i].stack || defaultStack;
  });
}

// ── Font sheet: Study tools → Display → Font ────────────────────────────────
// A bottom sheet for the reader's typeface and text size: a live preview, the
// size slider, style chips (All + each category) and a two-column grid of
// fonts, each sample set in its own face. Drag the handle down (or tap the
// dimmed reader) to close. Web fonts download only as their tiles scroll in.
const RHEMA_FONT_SHEET_CATS = {
  classic: { label: 'Serif', glyph: 'serif' },
  clean:   { label: 'Sans Serif', glyph: 'sans' },
  hand:    { label: 'Handwritten', icon: 'gesture' },
  script:  { label: 'Script', icon: 'ink_pen' },
  display: { label: 'Display', icon: 'auto_awesome' },
  retro:   { label: 'Retro', icon: 'sports_esports' },
  mono:    { label: 'Typewriter', icon: 'keyboard' }
};
let _rhemaFontSheetCat = 'all';
let _rhemaFontSheetSort = 'suggested';
function _rhemaFontSheetEl() {
  let ov = document.getElementById('rhemaFontSheet');
  if (ov) return ov;
  ov = document.createElement('div');
  ov.id = 'rhemaFontSheet';
  ov.className = 'rfs-overlay';
  ov.setAttribute('onclick', 'closeRhemaFontSheet()');
  ov.innerHTML = `<div class="rfs-sheet" role="dialog" aria-modal="true" aria-labelledby="rfsTitle" onclick="event.stopPropagation()">
      <div class="rfs-drag">
        <div class="rfs-handle" aria-hidden="true"></div>
        <div class="rfs-head"><span class="rfs-badge" aria-hidden="true">Aa</span><h2 id="rfsTitle">Font</h2></div>
      </div>
      <div class="rfs-body" id="rfsBody"></div>
    </div>`;
  document.body.appendChild(ov);
  _rhemaFontSheetDrag(ov);
  return ov;
}
function openRhemaFontSheet() {
  try { closeRhemaReaderPanel(); } catch {}
  const ov = _rhemaFontSheetEl();
  _renderRhemaFontSheet();
  const body = document.getElementById('rfsBody');
  if (body) body.scrollTop = 0;
  ov.classList.add('open');
  requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('in')));
}
function closeRhemaFontSheet() {
  const ov = document.getElementById('rhemaFontSheet');
  if (!ov || !ov.classList.contains('open')) return;
  ov.classList.remove('in');
  clearTimeout(closeRhemaFontSheet._t);
  closeRhemaFontSheet._t = setTimeout(() => {
    ov.classList.remove('open');
    const sh = ov.querySelector('.rfs-sheet');
    if (sh) { sh.style.transform = ''; sh.style.transition = ''; }
  }, 320);
}
function _rhemaFontSheetDrag(ov) {
  const sheet = ov.querySelector('.rfs-sheet');
  const grip = ov.querySelector('.rfs-drag');
  let y0 = 0, dy = 0, on = false;
  grip.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; dy = 0; on = true; sheet.style.transition = 'none'; }, { passive: true });
  grip.addEventListener('touchmove', e => {
    if (!on) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    if (dy > 0) { e.preventDefault(); sheet.style.transform = `translateY(${dy}px)`; }
  }, { passive: false });
  grip.addEventListener('touchend', () => {
    if (!on) return;
    on = false;
    sheet.style.transition = '';
    if (dy > 90) { sheet.style.transform = 'translateY(105%)'; closeRhemaFontSheet(); }
    else sheet.style.transform = '';
  });
}
function _rhemaFontSheetList() {
  let list = RHEMA_READER_FONTS.filter(f => f.id !== 'default' && RHEMA_FONT_SHEET_CATS[f.group]);
  if (_rhemaFontSheetCat !== 'all') list = list.filter(f => f.group === _rhemaFontSheetCat);
  else {
    // Suggested order for All: category by category, as listed above.
    const order = Object.keys(RHEMA_FONT_SHEET_CATS);
    list = list.slice().sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
  }
  if (_rhemaFontSheetSort !== 'suggested') {
    list = list.slice().sort((a, b) => a.label.localeCompare(b.label));
    if (_rhemaFontSheetSort === 'za') list.reverse();
  }
  return list;
}
function _rhemaFontSheetDefaultStack() {
  const r = document.querySelector('#rhemaModal .rhema-reader');
  return r ? getComputedStyle(r).fontFamily : 'system-ui, sans-serif';
}
function _renderRhemaFontSheet() {
  const body = document.getElementById('rfsBody');
  if (!body) return;
  const { font } = _rhemaReaderFontPrefs();
  const cur = RHEMA_READER_FONTS.find(f => f.id === font) || RHEMA_READER_FONTS[0];
  const list = _rhemaFontSheetList();
  const chip = (id, label, ico, active) =>
    `<button class="rfs-cat${active ? ' active' : ''}" type="button" role="tab" aria-selected="${active}" onclick="rhemaFontSheetCat('${id}')">${ico}<span>${label}</span></button>`;
  const cats = chip('all', 'All', '<span class="material-symbols-outlined">menu_book</span>', _rhemaFontSheetCat === 'all') +
    Object.entries(RHEMA_FONT_SHEET_CATS).map(([id, c]) => chip(id, c.label,
      c.glyph ? `<span class="rfs-cat-aa rfs-aa-${c.glyph}">Aa</span>` : `<span class="material-symbols-outlined">${c.icon}</span>`,
      _rhemaFontSheetCat === id)).join('');
  const sortLabel = { suggested: 'Suggested', az: 'A–Z', za: 'Z–A' };
  body.innerHTML = `
    <div class="rfs-preview">
      <span class="rfs-quote" aria-hidden="true">&ldquo;</span>
      <p class="rfs-verse">In the beginning was the Word.</p>
      <div class="rfs-preview-foot">
        <span class="rfs-cur" id="rfsCur">${cur.id === 'default' ? 'Default font' : cur.label}</span>
        <button class="rfs-default" type="button" id="rfsDefault" onclick="rhemaReaderSetFont('default')"${cur.id === 'default' ? ' hidden' : ''}><span class="material-symbols-outlined">restart_alt</span>Default</button>
      </div>
    </div>
    <div class="rfs-size">
      <button class="rfs-size-a" type="button" onclick="rhemaReaderFontStep(-1)" aria-label="Smaller text">Aa</button>
      <span class="rfs-size-label">Text Size</span>
      <div class="rrp-fs-track rfs-track" id="rrpFsTrack" role="slider" tabindex="0" aria-label="Text size"
           aria-valuemin="0" aria-valuemax="${RHEMA_READER_FONT_STEPS.length - 1}"
           onpointerdown="rhemaReaderFontSizeDragStart(event)" onkeydown="rhemaReaderFontSizeKey(event)">
        <div class="rrp-fs-fill" id="rrpFsFill"></div><div class="rrp-fs-knob" id="rrpFsKnob"></div>
      </div>
      <button class="rfs-size-a rfs-size-big" type="button" onclick="rhemaReaderFontStep(1)" aria-label="Larger text">Aa</button>
    </div>
    <h3 class="rfs-h">Categories</h3>
    <div class="rfs-cats" role="tablist" aria-label="Font styles">${cats}</div>
    <div class="rfs-list-head">
      <h3 class="rfs-h">Fonts <span>(${list.length})</span></h3>
      <label class="rfs-sort"><span class="material-symbols-outlined">swap_vert</span><span>${sortLabel[_rhemaFontSheetSort]}</span><span class="material-symbols-outlined">expand_more</span>
        <select aria-label="Sort fonts" onchange="rhemaFontSheetSort(this.value)">
          ${Object.entries(sortLabel).map(([v, l]) => `<option value="${v}"${v === _rhemaFontSheetSort ? ' selected' : ''}>${l}</option>`).join('')}
        </select></label>
    </div>
    <div class="rfs-grid">
      ${list.map(f => `<button class="rfs-tile${f.id === font ? ' active' : ''}" type="button" data-font="${f.id}" onclick="rhemaReaderSetFont('${f.id}')" aria-pressed="${f.id === font}">
          <span class="rfs-sample">Aa</span><span class="rfs-name">${f.label}</span>
          <span class="rfs-tick material-symbols-outlined" aria-hidden="true">check</span>
        </button>`).join('')}
    </div>`;
  const dflt = _rhemaFontSheetDefaultStack();
  body.querySelectorAll('.rfs-tile').forEach((t, i) => { t.querySelector('.rfs-sample').style.fontFamily = list[i].stack || dflt; });
  const prev = body.querySelector('.rfs-preview');
  if (prev) prev.style.fontFamily = cur.stack || dflt;
  _syncRhemaReaderFontSizeUi();
  _rhemaFontSheetLazyFonts(list);
}
// Web fonts load in small batches as their tiles come into view.
function _rhemaFontSheetLazyFonts(list) {
  const body = document.getElementById('rfsBody');
  if (!body) return;
  const byId = Object.fromEntries(list.map(f => [f.id, f]));
  const cur = RHEMA_READER_FONTS.find(f => f.id === _rhemaReaderFontPrefs().font);
  if (cur?.web) _rhemaLoadWebFonts([cur]);
  if (!('IntersectionObserver' in window)) { _rhemaLoadWebFonts(list); return; }
  _rhemaFontSheetLazyFonts._io?.disconnect();
  let batch = [], t = 0;
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const f = byId[e.target.dataset.font];
      if (f?.web) batch.push(f);
    }
    clearTimeout(t);
    t = setTimeout(() => { if (batch.length) { _rhemaLoadWebFonts(batch); batch = []; } }, 60);
  }, { root: body, rootMargin: '200px 0px' });
  _rhemaFontSheetLazyFonts._io = io;
  body.querySelectorAll('.rfs-tile').forEach(t => io.observe(t));
}
function rhemaFontSheetCat(id) { _rhemaFontSheetCat = id; _renderRhemaFontSheet(); }
function rhemaFontSheetSort(v) { _rhemaFontSheetSort = v; _renderRhemaFontSheet(); }
// After a pick: update the preview and ticks in place (keeps the scroll spot).
function _syncRhemaFontSheetPick() {
  const body = document.getElementById('rfsBody');
  if (!body || !document.getElementById('rhemaFontSheet')?.classList.contains('open')) return;
  const { font } = _rhemaReaderFontPrefs();
  const cur = RHEMA_READER_FONTS.find(f => f.id === font) || RHEMA_READER_FONTS[0];
  body.querySelectorAll('.rfs-tile').forEach(t => {
    const on = t.dataset.font === font;
    t.classList.toggle('active', on);
    t.setAttribute('aria-pressed', String(on));
  });
  const prev = body.querySelector('.rfs-preview');
  if (prev) prev.style.fontFamily = cur.stack || _rhemaFontSheetDefaultStack();
  const name = document.getElementById('rfsCur');
  if (name) name.textContent = cur.id === 'default' ? 'Default font' : cur.label;
  const d = document.getElementById('rfsDefault');
  if (d) d.hidden = cur.id === 'default';
}

function openRhemaReaderPanel() {
  const ov = document.getElementById('rhemaReaderPanelOverlay');
  if (!ov) return;
  const title = document.getElementById('rrpMainTitle');
  if (title) title.textContent = _rhemaReadMode ? 'Reader' : 'Study tools';
  _renderRhemaPanelMain();
  showReaderPanelSection('main');
  _rhemaNapAway();
  ov.classList.add('open');
  requestAnimationFrame(() => requestAnimationFrame(_rrpPlaceGuide));
  if (_rhemaStudyId() && !_localFlagSet('studyToolsCoachSeenV3537') && !_anyCoachRunning()) {
    setTimeout(() => { if (ov.classList.contains('open') && !_anyCoachRunning()) startStudyRhemaCoach(); }, 650);
  }
  // Two frames so the from-state (off-screen) paints before the slide-in.
  requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('in')));
}
function closeRhemaReaderPanel() {
  const ov = document.getElementById('rhemaReaderPanelOverlay');
  if (!ov || !ov.classList.contains('open')) return;
  // The guide heads home from wherever he was standing in the panel.
  const pg = document.querySelector('#rhemaReaderPanel:not(.sub-open) .rrp-guide.in');
  const pr = pg?.getBoundingClientRect();
  let from = pr && pr.width && pr.right > 0 && pr.left < window.innerWidth ? { left: pr.left, top: pr.top, width: pr.width, height: pr.height } : null;
  let src = pg?.querySelector('.rrp-guide-img')?.getAttribute('src');
  // Peeking or leaning poses are cut off or one-sided: he flies home standing.
  if (from && /^(peek|lean)$/.test(pg.dataset.pose || '')) {
    const w = from.height / GUIDE_POSES.point;
    from = { left: from.left + (from.width - w) / 2, top: from.top, width: w, height: from.height };
    src = guidePoseSrc('point');
  }
  if (pg) pg.classList.remove('in');
  _rhemaNapReturn(from, src);
  ov.classList.remove('in');            // slide + fade out
  clearTimeout(closeRhemaReaderPanel._t);
  closeRhemaReaderPanel._t = setTimeout(() => ov.classList.remove('open'), 360);
}
function _renderRhemaPanelMain() {
  const el = document.getElementById('rrpMainBody');
  if (!el) return;
  el.innerHTML = (_rhemaReadMode ? _rhemaReadPanelHtml() : _rhemaStudyPanelHtml()) + '<div class="rrp-guide-room" aria-hidden="true"></div>';
  _renderRhemaReaderFontList();
  _syncRhemaReaderFontSizeUi();
}
