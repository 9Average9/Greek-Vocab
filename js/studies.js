// Studies: personal studies, the library, sandbox and workspace, word library, saved verses and the word log.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// Personal Studies state
let _myStudies = [];
let _studyCreateColor = '#4f8cff';
let _studyCreateIcon = 'menu_book';
let _studyCreateShareFriends = false;
let _studyCreateDescription = '';
let _studyCreateInviteUids = new Set();
let _activeSandboxStudy = null;     // full study doc of open sandbox
let _sandboxUnsubNotes = null;
let _sandboxUnsubEntries = null;
let _sandboxEntriesCache = [];
let _workspaceTab = 'observations';
let _sandboxUnsubVerses = null;
let _sandboxUnsubWordLog = null;
let _sandboxUnsubTrails = null;
let _sandboxUnsubStructures = null;
let _sandboxTrailsCache = [];
let _sandboxStructuresCache = [];
let _sandboxVerseTab = 'saved';
let _sandboxUnsubStudy = null;
let _sandboxTab = 'notes';
let _rhemaCrossRefMode = false;
let _wlOpen = false;
let _wlIndex = null;
let _wlIndexLayer = null;
let _wlLibraryLayer = 'nt-greek';
let _ntSurfaceIndex = null;
let _wlSelectedForm = null;
let _wlSavedQuery = '';
let _wlOpenedDetail = false;
let _wlKbdVisible = false;
let _writingModalType = null;
let _swmDisplayBook = '', _swmDisplayChapter = '', _swmDisplayVerse = '';
let _swmSavedBook = '', _swmSavedChapter = '', _swmSavedVerse = '';
let _miniWheelLongPressTimer = null;
let _miniWheelLongPressActive = false;
let _sandboxWordLogCache = [];       // local cache for dedup before writing
let _ssActiveWordStrongs = null;     // strongs of word currently shown in sandbox word detail
let _studySandboxId = null;         // set when Rhema is open in study mode
let _studySandboxRhemaReturn = false;
let _studySandboxMainRhemaPos = null; // stashed main position while sandbox Rhema is open
let _rhemaPosSaveTimer = null;        // debounce timer for Firestore position saves
let _lastSavedSandboxPos = null;      // track last-written study position to skip no-ops
let _studyBoardLastLoad = 0;         // timestamp of last board query
let _studyBoardSheetId = null;      // study shown in community board sheet
let _studyBoardStudies = [];
let _communityPosts = [];
let _communityPostsUnsub = null;
let _communityPostKind = 'insight';
let _communityPostVerse = null;
let _communityCommentsPostId = null;
let _communityCommentsUnsub = null;
let _sharedCommentsMode = 'community';
let _mercyCommentsPostId = null;
let _mercyCommentsUnsub = null;
let _merciesPosts = [];
let _merciesUnsub = null;
let _merciesJournalUnsub = null;
let _merciesJournalEntries = [];
let _merciesVisibleCount = 12;
let _merciesFilter = 'latest';
let _mercyImageBlob = null;
let _mercyImageDataUrl = null;
let _mercyOriginalImageFile = null;
let _mercyPhotoPreviewUrl = null;
let _mercyPostWithoutPhoto = false;
let _mercyPhotoAspectRatio = 4 / 3;
let _mercyFriendPickerTargetId = null;
let _mercyPromptMode = 'regular';
let _mercyPromptChoiceMode = 'guided';
let _mercyLockedFriendUid = null;
let _merciesFeedRetryTimer = null;
let _merciesNavCollapseTimer = null;
let _merciesNavScrollBound = false;
let _homeNavCollapseTimer = null;
let _homeNavScrollBound = false;
let _pendingMercyFriendEncouragement = null;
let _studyDeleteMode = false;
let _studyLongPressTimer = null;
let _studyPendingDeleteId = null;
let _studyPendingDeleteMode = 'delete';
let _studyMembersInviteOpen = false;
let _rhemaXrefView = 'main';
let _rhemaXrefActive = { book: 'JOH', chapter: '1', verse: '1' };
let _rhemaXrefBreadcrumb = [];
let _rhemaXrefCategory = null;
let _rhemaXrefSelect = { testament: 'NT', book: 'JOH', chapter: '1', verse: '1' };


const REQUIRED_LESSONS = [
  "history",
  "alphabet",
  "pronunciation",
  "nouns",
  "cases",
  "prepositions",
  "adjectives",
  "pronouns",
  "conjunctions",
  "howToRead"
];

const REQUIRED_ADVANCED_LESSONS = [
  "adv_history",
  "adv_alphabet",
  "adv_pronunciation",
  "adv_nouns",
  "adv_cases",
  "adv_prepositions",
  "adv_adjectives",
  "adv_pronouns",
  "adv_conjunctions",
  "adv_howToRead"
];

const LESSON_LABELS = {
  history: "NT Greek Overview",
  alphabet: "Greek Alphabet",
  pronunciation: "Pronunciation",
  nouns: "Noun System",
  cases: "Case Endings",
  prepositions: "Prepositions",
  adjectives: "Adjectives",
  pronouns: "Pronouns",
  conjunctions: "Conjunctions",
  howToRead: "How to Read Greek",
  adv_history: "NT Greek Overview",
  adv_alphabet: "Greek Alphabet",
  adv_pronunciation: "Pronunciation",
  adv_nouns: "Noun System",
  adv_cases: "Case Endings",
  adv_prepositions: "Prepositions",
  adv_adjectives: "Adjectives",
  adv_pronouns: "Pronouns",
  adv_conjunctions: "Conjunctions & Particles",
  adv_howToRead: "How to Read Greek"
};

const VOCAB_UNLOCK_LESSONS = [
  "history",
  "alphabet",
  "pronunciation"
];

const ADVANCED_VOCAB_UNLOCK_LESSONS = [
  "adv_history",
  "adv_alphabet",
  "adv_pronunciation"
];

let translateSentences = [];
let translateIndex = 0;
let currentSentence = null;


const screens = [
  "homeScreen", "allToolsPage", "profilePage", "habitsPage", "journeysPage", "atlasPage", "memorizationPage", "readingPlanPage", "threadsPage", "merciesPage", "communityPage", "csDetailPage",
  "sermonsPage", "newLearnMenu", "advancedLearnMenu",
  "basicVerbsLearnMenu", "advVerbsLearnMenu",
  "learnMenu", "learnScreen", "translateMenu", "translateScreen",
  "testMenu", "testScreen", "resultsScreen", "progressScreen", "settingsScreen"
];

const NAV_SCREENS = ['homeScreen', 'profilePage', 'habitsPage', 'merciesPage', 'communityPage'];

function _isDesktopStudyShell() {
  return !!(window.matchMedia && window.matchMedia('(min-width: 960px) and (pointer: fine)').matches);
}

// ── Personal Studies ──────────────────────────────────────────────────────────

// onTap: only for a toast that opens something. The toast stays on the page
// (invisible) between messages, so it takes taps only while it is showing;
// otherwise the empty spot it leaves behind would keep catching them.
function _showStudyToast(msg, onTap) {
  let el = document.getElementById('studyToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'studyToast';
    el.className = 'rhema-app-toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.opacity = '1';
  const hide = () => { el.style.opacity = '0'; el.style.pointerEvents = 'none'; el.onclick = null; };
  el.style.pointerEvents = onTap ? 'auto' : 'none';
  el.onclick = onTap ? () => { hide(); onTap(); } : null;
  clearTimeout(el._t);
  el._t = setTimeout(hide, 3000);
}
async function _loadMyStudies() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  _myStudies = await window.Studies?.getMine(uid) || [];
  await _hydrateHomeStudyMembers(_myStudies);
  _renderHomeStudies();
  _studyPruneMissingUids(_myStudies); // self-heal ghosts from deleted accounts
}

// Self-healing for deleted accounts in studies — the study equivalent of
// _habitPruneMissingUids. When a member or pending uid belongs to a
// confirmed-deleted account (userMissing distinguishes "deleted" from
// "offline"), quietly remove it so member counts and pending-invite lists stop
// showing ghosts. Only studies the current user collaborates on are touched
// (the security rules permit those writes), the creator is never pruned, and
// each uid is confirmed at most once per session.
const _studyPrunedUids = new Set();
async function _studyPruneMissingUids(studies = []) {
  const myUid = window.Auth?.getCurrentUser?.()?.uid;
  if (!myUid || !window.Friends?.userMissing) return;
  const mine = studies.filter(s => s.collaboratorUids?.includes(myUid));
  const candidates = [...new Set(mine.flatMap(s => [
    ...(s.collaboratorUids || []),
    ...(s.pendingCollaboratorUids || [])
  ]))].filter(uid => uid && uid !== myUid && !_studyPrunedUids.has(uid));
  let changed = false;
  for (const uid of candidates) {
    _studyPrunedUids.add(uid);
    const missing = await window.Friends.userMissing(uid).catch(() => null);
    if (missing !== true) continue; // prune only confirmed-deleted accounts
    for (const s of mine) {
      if (s.creatorUid === uid) continue; // an orphaned creator is handled elsewhere
      const inCollab = s.collaboratorUids?.includes(uid);
      const inPending = s.pendingCollaboratorUids?.includes(uid);
      if (!inCollab && !inPending) continue;
      if (inCollab) s.collaboratorUids = s.collaboratorUids.filter(u => u !== uid);
      if (inPending) s.pendingCollaboratorUids = s.pendingCollaboratorUids.filter(u => u !== uid);
      changed = true;
      window.Studies?.pruneMember?.(s.id, uid);
    }
  }
  if (changed) _renderHomeStudies();
}

async function _hydrateHomeStudyMembers(studies = []) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  const needed = [...new Set(studies.flatMap(s => (s.collaboratorUids || []).slice(0, 3)).filter(Boolean))];
  const entries = await Promise.all(needed.map(async memberUid => {
    if (memberUid === uid) {
      return [memberUid, {
        uid: memberUid,
        displayName: localStorage.getItem("authDisplayName") || localStorage.getItem("authUsername") || "You",
        avatar: _currentProfileAvatarValue()
      }];
    }
    const user = await (window.Friends?.getUser?.(memberUid) || Promise.resolve(null)).catch(() => null);
    return [memberUid, user];
  }));
  const byUid = new Map(entries.filter(([, user]) => user));
  studies.forEach(study => {
    study._homeMemberProfiles = (study.collaboratorUids || [])
      .slice(0, 3)
      .map(memberUid => byUid.get(memberUid) || { uid: memberUid, avatar: "person" });
  });
}

function _studyMemberAvatarStack(study) {
  const members = study?._homeMemberProfiles || [];
  if (!members.length) return '';
  return `<span class="hs-member-stack" aria-hidden="true">${members.map(member =>
    `<span class="hs-member-avatar">${_renderAvatar(member.avatar)}</span>`
  ).join('')}</span>`;
}

// One book on a shelf — shared by the home shelf and the Study Library so
// both render (and behave) identically: tap to open, ⓘ to peek, long-press
// for delete mode.
function _studyBookHtml(s) {
  const today = new Date().toLocaleDateString("en-CA");
  const uid = window.Auth?.getCurrentUser()?.uid;
  const doneToday = uid && (s.lastSessionDates || {})[uid] === today;
  const isCreator = s.creatorUid === uid;
  const isCollaborator = uid && !isCreator && s.collaboratorUids?.includes(uid);
  return `<div class="hs-book${_studyDeleteMode ? ' jiggle' : ''}" style="--study-color:${s.color}" data-study-id="${s.id}"
    onclick="${_studyDeleteMode ? 'void(0)' : `openStudyBook('${s.id}', this)`}"
    ontouchstart="_startStudyLongPress('${s.id}',event)" ontouchmove="_onStudyLongPressMove(event)" ontouchend="_cancelStudyLongPress()" ontouchcancel="_cancelStudyLongPress()"
    onmousedown="_startStudyLongPress('${s.id}',event)" onmousemove="_onStudyLongPressMove(event)" onmouseup="_cancelStudyLongPress()" onmouseleave="_cancelStudyLongPress()">
    ${_studyDeleteMode && (isCreator || isCollaborator) ? `<button class="hs-delete-btn" onclick="event.stopPropagation();confirmDeleteStudy('${s.id}')"><span class="material-symbols-outlined">${isCreator ? 'close' : 'logout'}</span></button>` : ''}
    ${_studyDeleteMode ? '' : `<button class="hs-book-info" onclick="event.stopPropagation();openStudyBookPeek('${s.id}')" aria-label="About this study"><span class="material-symbols-outlined">info</span></button>`}
    ${doneToday ? '<span class="study-card-done-dot"></span>' : ''}
    <span class="hs-book-icon material-symbols-outlined">${s.icon}</span>
    <span class="hs-book-title${_studyBookTitleTier(s.name)}">${_escHtml(s.name || '')}</span>
    <span class="hs-book-foot">${_studyMemberAvatarStack(s)}<span class="hs-book-meta">${_studyMemberLabel(s)}</span></span>
  </div>`;
}

function _renderHomeStudies() {
  // Studies live in the Study Library now — keep it in sync whenever the
  // study list or delete mode changes, with or without a home shelf present.
  if (!_myStudies.length) _studyDeleteMode = false;
  if (_studyLibraryOpen()) _renderStudyLibrary();

  const grid = document.getElementById('hsGrid');
  const viewAllBtn = document.getElementById('hsViewAllBtn');
  if (!grid) return;

  const shelfUnit = document.getElementById('hsShelfUnit');
  if (!_myStudies.length) {
    shelfUnit?.classList.remove('hs-has-books');
    grid.innerHTML = `<button class="hs-start-btn" onclick="openStudyCreateSheet()">
      <span class="material-symbols-outlined">add</span><span>Start a Study</span></button>`;
    viewAllBtn?.classList.add('hidden');
    return;
  }

  // The shelf scrolls horizontally, so every study gets a book on it
  const books = _myStudies.map(_studyBookHtml).join('');

  const addBook = _studyDeleteMode ? '' : `<button class="hs-add-book" onclick="openStudyCreateSheet()">
    <span class="material-symbols-outlined">add</span><span>New Study</span>
  </button>`;
  shelfUnit?.classList.add('hs-has-books');
  grid.innerHTML = books + addBook;
  _initShelfLean(grid);

  // Header: "Done" in delete mode, "View All" otherwise
  if (_studyDeleteMode) {
    viewAllBtn?.classList.remove('hidden');
    if (viewAllBtn) { viewAllBtn.textContent = 'Done'; viewAllBtn.onclick = _exitStudyDeleteMode; }
  } else if (_myStudies.length > 3) {
    viewAllBtn?.classList.remove('hidden');
    if (viewAllBtn) { viewAllBtn.textContent = `View All (${_myStudies.length})`; viewAllBtn.onclick = openStudiesViewAll; }
  } else {
    viewAllBtn?.classList.add('hidden');
    if (viewAllBtn) viewAllBtn.onclick = openStudiesViewAll;
  }
}

// Long study names get a smaller serif so the full title always fits on the
// cover instead of being cut off.
function _studyBookTitleTier(name = '') {
  const len = String(name || '').length;
  if (len > 30) return ' hs-book-title-xs';
  if (len > 18) return ' hs-book-title-sm';
  return '';
}

// Small info tap on a book: shows the study description without opening it.
function openStudyBookPeek(studyId) {
  const study = _myStudies.find(s => s.id === studyId);
  if (!study) return;
  document.getElementById('studyBookPeek')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'studyBookPeek';
  overlay.className = 'study-peek-overlay';
  overlay.onclick = () => overlay.remove();
  overlay.innerHTML = `
    <div class="study-peek-card" style="--study-color:${study.color}" onclick="event.stopPropagation()">
      <div class="study-peek-band"><span class="material-symbols-outlined">${study.icon}</span></div>
      <h3>${_escHtml(study.name || '')}</h3>
      ${study.description
        ? `<p class="study-peek-desc">${_escHtml(study.description)}</p>`
        : '<p class="study-peek-desc study-peek-desc-empty">No description yet.</p>'}
      <span class="study-peek-meta">${_studyMemberLabel(study)}</span>
      <button class="study-peek-open" onclick="openStudyBookFromPeek('${study.id}')">Open Study</button>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('open'));
}

// Opening from the peek card plays the same book animation, flying out of
// the matching book on the shelf. With the Study Library open, the animation
// starts from the library's copy of the book, not the home shelf behind it.
function openStudyBookFromPeek(studyId) {
  document.getElementById('studyBookPeek')?.remove();
  const scope = (_studyLibraryOpen() && document.getElementById('slBookcase')) || document;
  const bookEl = scope.querySelector(`.hs-book[data-study-id="${CSS.escape(studyId)}"]`)
    || document.querySelector(`.hs-book[data-study-id="${CSS.escape(studyId)}"]`);
  openStudyBook(studyId, bookEl || null);
}

// Books lean in the scroll direction while the shelf slides, then spring
// back upright when it settles.
function _initShelfLean(shelf) {
  if (!shelf || shelf._leanInit) return;
  shelf._leanInit = true;
  let lastX = shelf.scrollLeft;
  let lastT = performance.now();
  let idleTimer = null;
  shelf.addEventListener('scroll', () => {
    const now = performance.now();
    const dx = shelf.scrollLeft - lastX;
    const dt = Math.max(now - lastT, 1);
    lastX = shelf.scrollLeft;
    lastT = now;
    const lean = Math.max(-9, Math.min(9, (dx / dt) * 16));
    shelf.style.setProperty('--shelf-lean', `${lean.toFixed(2)}deg`);
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => shelf.style.setProperty('--shelf-lean', '0deg'), 90);
  }, { passive: true });
}

// ── Study book opening animation ─────────────────────────────────────────────
// The book lifts off the shelf, flies to the center, swings its cover open,
// then the screen dives into the pages. The study session is only revealed
// once the dive has fully covered the home screen.
let _bookOpenAnimating = false;

function openStudyBook(studyId, bookEl) {
  if (_studyDeleteMode) return;
  const study = _myStudies.find(s => s.id === studyId);
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (study && bookEl && !reduceMotion && !_bookOpenAnimating) {
    _animateStudyBookOpen(study, bookEl, () => openStudySandbox(studyId));
  } else {
    openStudySandbox(studyId);
  }
}

function _animateStudyBookOpen(study, bookEl, onReveal) {
  _bookOpenAnimating = true;
  const rect = bookEl.getBoundingClientRect();
  const overlay = document.createElement('div');
  overlay.className = 'book-open-overlay';
  overlay.innerHTML = `
    <div class="book-fly" style="--study-color:${study.color};left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px">
      <div class="book-page"></div>
      <div class="book-cover">
        <div class="book-cover-front">
          <span class="material-symbols-outlined">${study.icon}</span>
          <span class="book-cover-title${_studyBookTitleTier(study.name)}">${_escHtml(study.name || '')}</span>
        </div>
        <div class="book-cover-back"></div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const fly = overlay.querySelector('.book-fly');
  bookEl.classList.add('hs-book-ghost');

  const centerScale = Math.min(2.6, Math.min(window.innerWidth * 0.52, 240) / rect.width);
  const dx = window.innerWidth / 2 - (rect.left + rect.width / 2);
  const dy = window.innerHeight / 2.2 - (rect.top + rect.height / 2);
  const diveScale = Math.max(window.innerWidth / rect.width, window.innerHeight / rect.height) * 1.3;

  const step = (fn, ms) => new Promise(resolve => setTimeout(() => { fn(); resolve(); }, ms));
  requestAnimationFrame(() => requestAnimationFrame(async () => {
    overlay.classList.add('lift');
    fly.style.transform = `translate(${dx}px, ${dy}px) scale(${centerScale})`;
    await step(() => fly.classList.add('open'), 450);
    await step(() => {
      overlay.classList.add('dive');
      fly.style.transform = `translate(${dx}px, ${dy}px) scale(${diveScale})`;
    }, 560);
    // The overlay background is opaque now — open the study behind it so the
    // home screen never flashes away mid-animation.
    await step(() => { onReveal?.(); }, 430);
    await step(() => overlay.classList.add('fade-out'), 240);
    await step(() => {
      overlay.remove();
      bookEl.classList.remove('hs-book-ghost');
      _bookOpenAnimating = false;
    }, 280);
  }));
}

let _studyLongPressStartX = 0, _studyLongPressStartY = 0;

function _startStudyLongPress(studyId, event) {
  _cancelStudyLongPress();
  const touch = event?.touches?.[0];
  _studyLongPressStartX = touch?.clientX ?? event?.clientX ?? 0;
  _studyLongPressStartY = touch?.clientY ?? event?.clientY ?? 0;
  _studyLongPressTimer = setTimeout(() => {
    navigator.vibrate?.(40);
    _studyDeleteMode = true;
    _renderHomeStudies();
  }, 500);
}

function _onStudyLongPressMove(event) {
  const touch = event?.touches?.[0];
  const x = touch?.clientX ?? event?.clientX ?? 0;
  const y = touch?.clientY ?? event?.clientY ?? 0;
  if (Math.abs(x - _studyLongPressStartX) > 8 || Math.abs(y - _studyLongPressStartY) > 8) {
    _cancelStudyLongPress();
  }
}

function _cancelStudyLongPress() {
  clearTimeout(_studyLongPressTimer);
}

function _exitStudyDeleteMode() {
  _studyDeleteMode = false;
  _renderHomeStudies();
}

function confirmDeleteStudy(studyId) {
  _studyPendingDeleteId = studyId;
  const uid = window.Auth?.getCurrentUser()?.uid;
  const study = _myStudies.find(s => s.id === studyId);
  const isCreator = uid && study?.creatorUid === uid;
  _studyPendingDeleteMode = isCreator ? 'delete' : 'leave';
  const nameEl = document.getElementById('studyDeleteConfirmName');
  const titleEl = document.querySelector('#studyDeleteConfirm .study-sheet-title');
  const msgEl = document.getElementById('studyDeleteConfirmMessage');
  const actionEl = document.getElementById('studyDeleteConfirmAction');
  if (nameEl) nameEl.textContent = `"${study?.name || 'this study'}"`;
  if (titleEl) titleEl.textContent = isCreator ? 'Delete Study?' : 'Leave Study?';
  if (msgEl) {
    msgEl.textContent = isCreator
      ? 'This permanently erases all notes, saved verses, and word log. Cannot be undone.'
      : 'This won\'t delete the study, only remove you from it. Would you like to continue?';
  }
  if (actionEl) actionEl.textContent = isCreator ? 'Yes, Delete Everything' : 'Yes, Leave Study';
  document.getElementById('studyDeleteConfirm')?.classList.add('open');
}

function closeStudyDeleteConfirm() {
  document.getElementById('studyDeleteConfirm')?.classList.remove('open');
  _studyPendingDeleteId = null;
  _studyPendingDeleteMode = 'delete';
}

async function executeDeleteStudy() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid || !_studyPendingDeleteId) return;
  const studyId = _studyPendingDeleteId; // capture before clearing
  const mode = _studyPendingDeleteMode;
  // Optimistically remove immediately (like iOS)
  _myStudies = _myStudies.filter(s => s.id !== studyId);
  _studyBoardStudies = _studyBoardStudies.filter(s => s.id !== studyId);
  _studyBoardLastLoad = 0;
  if (_studyBoardSheetId === studyId) closeStudyBoardSheet();
  if (_lbActiveTab === 'studies') _renderStudyBoard(_studyBoardStudies);
  if (!_myStudies.length) _studyDeleteMode = false;
  _renderHomeStudies();
  closeStudyDeleteConfirm();
  const ok = mode === 'leave'
    ? await window.Studies?.leaveCollab(studyId, uid)
    : await window.Studies?.delete(studyId, uid);
  if (!ok) {
    _showStudyToast(mode === 'leave' ? 'Could not leave this study.' : 'Could not delete. Only the creator can delete a study.');
    await _loadMyStudies(); // restore if Firestore rejected it
    await _loadStudyBoard(true);
  }
}

function _studyMemberLabel(s) {
  const count = (s.collaboratorUids || []).length;
  return count > 1 ? `${count} members` : 'Solo';
}

function _updateSandboxMembersButton(study = _activeSandboxStudy) {
  const membersEl = document.getElementById('ssMembers');
  if (!membersEl || !study) return;
  membersEl.textContent = _studyMemberLabel(study);
  membersEl.classList.toggle('hidden', _sandboxTab === 'rhema');
  membersEl.setAttribute('aria-label', `View ${_studyMemberLabel(study)}`);
}

// Create sheet
function openStudyCreateSheet() {
  if (_guestMode) return; // studies need an account
  _studyCreateColor = '#4f8cff';
  _studyCreateIcon = 'menu_book';
  _studyCreateShareFriends = false;
  _studyCreateDescription = '';
  _studyCreateInviteUids = new Set();
  const nameEl = document.getElementById('studyCreateName');
  if (nameEl) nameEl.value = '';
  const descEl = document.getElementById('studyCreateDesc');
  if (descEl) descEl.value = '';
  const toggle = document.getElementById('studyCreateShareToggle');
  if (toggle) toggle.checked = false;
  document.querySelectorAll('.study-color-swatch').forEach(el =>
    el.classList.toggle('selected', el.dataset.color === '#4f8cff'));
  document.querySelectorAll('.study-icon-btn').forEach(el =>
    el.classList.toggle('selected', el.dataset.icon === 'menu_book'));
  document.getElementById('studyCreateSheet')?.classList.add('open');
  document.body.style.overflow = 'hidden';
  _renderStudyInviteFriendsList();
}
function closeStudyCreateSheet() {
  document.getElementById('studyCreateSheet')?.classList.remove('open');
  document.body.style.overflow = '';
}
function selectStudyColor(el) {
  _studyCreateColor = el.dataset.color;
  document.querySelectorAll('.study-color-swatch').forEach(s => s.classList.remove('selected'));
  const dot = document.getElementById('studyCustomColorDot');
  if (dot) dot.style.borderColor = '';
  el.classList.add('selected');
}
function setStudyCustomColor(value) {
  _studyCreateColor = value;
  document.querySelectorAll('.study-color-swatch').forEach(s => s.classList.remove('selected'));
  const dot = document.getElementById('studyCustomColorDot');
  if (dot) {
    dot.classList.add('selected');
    dot.style.borderColor = value;
  }
}
function selectStudyIcon(el) {
  _studyCreateIcon = el.dataset.icon;
  document.querySelectorAll('.study-icon-btn').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
}
function toggleStudyShareFriends(checkbox) { _studyCreateShareFriends = checkbox.checked; }
function toggleStudyInviteFriend(uid) {
  if (_studyCreateInviteUids.has(uid)) _studyCreateInviteUids.delete(uid);
  else _studyCreateInviteUids.add(uid);
  // Update button state
  const btn = document.querySelector(`.study-invite-friend-btn[data-uid="${uid}"]`);
  if (btn) btn.classList.toggle('invited', _studyCreateInviteUids.has(uid));
}

async function _renderStudyInviteFriendsList() {
  const list = document.getElementById('studyCreateFriendsList');
  if (!list) return;
  if (!friendsList.length) { list.innerHTML = '<p class="ss-hint" style="margin:0;padding:4px 0">No friends yet. Add friends in the Community tab.</p>'; return; }
  list.innerHTML = '<p class="ss-hint" style="margin:0;padding:4px 0">Loading…</p>';
  try {
    const users = await Promise.all(friendsList.map(uid => window.Friends?.getUser(uid).catch(() => null)));
    list.innerHTML = users.filter(Boolean).map(u => {
      const name = u.displayName || u.username || 'Friend';
      const isSelected = _studyCreateInviteUids.has(u.uid || u.id);
      const uid = u.uid || u.id;
      return `<button class="study-invite-friend-btn${isSelected ? ' invited' : ''}" data-uid="${uid}" onclick="toggleStudyInviteFriend('${uid}')">
        <span class="study-invite-friend-name">${name}</span>
        <span class="material-symbols-outlined study-invite-friend-check">${isSelected ? 'check_circle' : 'add_circle'}</span>
      </button>`;
    }).join('') || '<p class="ss-hint" style="margin:0">No friends found.</p>';
  } catch { list.innerHTML = '<p class="ss-hint" style="margin:0">Could not load friends.</p>'; }
}

async function submitStudyCreate() {
  let uid = window.Auth?.getCurrentUser()?.uid;
  // On a cold start / PWA resume the UI can render (from cached data) before
  // Firebase finishes restoring the persisted session, leaving currentUser
  // momentarily null. Wait for auth to resolve before treating the user as
  // signed out, so an already-signed-in user isn't wrongly told to sign in.
  if (!uid && window.Auth?.whenAuthReady) {
    uid = (await window.Auth.whenAuthReady())?.uid;
  }
  if (!uid) { _showStudyToast('Sign in to create a study.'); return; }
  const name = document.getElementById('studyCreateName')?.value?.trim();
  if (!name) { document.getElementById('studyCreateName')?.focus(); return; }
  const description = document.getElementById('studyCreateDesc')?.value?.trim() || '';
  const btn = document.querySelector('#studyCreateSheet .main-btn');
  if (btn) { btn.textContent = 'Creating…'; btn.disabled = true; }
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
  const study = await window.Studies?.create(uid, displayName, {
    name, description, color: _studyCreateColor, icon: _studyCreateIcon, shareSession: _studyCreateShareFriends
  });
  if (btn) { btn.textContent = 'Create Study'; btn.disabled = false; }
  if (study) {
    // Optimistically add to local list so home screen updates immediately
    _myStudies = [study, ..._myStudies.filter(s => s.id !== study.id)];
    _renderHomeStudies();
    closeStudyCreateSheet();
    // Open the new study right away
    openStudySandbox(study.id, study);
    // Send invites to selected friends and surface any that fail to send, so a
    // failed invite is not silently swallowed the way a fire-and-forget call was.
    const inviteUids = [..._studyCreateInviteUids];
    if (inviteUids.length) {
      const results = await Promise.all(inviteUids.map(inviteeUid =>
        window.Studies?.inviteCollab(study.id, study.name, inviteeUid, displayName)
      ));
      const failed = results.filter(ok => !ok).length;
      if (failed) {
        _showStudyToast(failed === inviteUids.length
          ? 'Invites could not be sent — you can re-invite from the Members list.'
          : `${failed} invite${failed > 1 ? 's' : ''} could not be sent.`);
      }
    }
  } else {
    _showStudyToast('Could not create study. Check your connection and try again.');
  }
}

// View All modal
function openStudiesViewAll() {
  const list = document.getElementById('studiesViewAllList');
  if (list) {
    list.innerHTML = _myStudies.map(s => `
      <div class="sva-item" onclick="closeStudiesViewAll();openStudySandbox('${s.id}')">
        <span class="sva-icon material-symbols-outlined" style="color:${s.color}">${s.icon}</span>
        <div class="sva-info">
          <span class="sva-name">${s.name}</span>
          <span class="sva-meta">${_studyMemberLabel(s)}</span>
        </div>
        <span class="material-symbols-outlined sva-chev">chevron_right</span>
      </div>
    `).join('');
  }
  document.getElementById('studiesViewAllModal')?.classList.add('open');
}
function closeStudiesViewAll() { document.getElementById('studiesViewAllModal')?.classList.remove('open'); }

// ── Study Library ─────────────────────────────────────────────────────────────
// Full-screen bookcase opened from the Quick Actions grid. Every study sits on
// wooden shelves and behaves exactly like the home shelf: tap to open with the
// book animation, ⓘ to peek, long-press for delete mode, and a ghost book to
// start a new study.

function _studyLibraryOpen() {
  const modal = document.getElementById('studyLibraryModal');
  return !!modal && !modal.classList.contains('hidden');
}

function openStudyLibrary() {
  const modal = document.getElementById('studyLibraryModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  requestAnimationFrame(() => modal.classList.add('open'));
  _renderStudyLibrary();
}

function closeStudyLibrary() {
  const modal = document.getElementById('studyLibraryModal');
  if (!modal) return;
  if (_studyDeleteMode) _exitStudyDeleteMode();
  const finish = () => {
    modal.classList.remove('open');
    modal.classList.add('hidden');
    modal.classList.remove('app-slide-out-right', 'app-screen-collapsing');
  };
  if (_appReduceMotion()) {
    finish();
    return;
  }
  // Reverse of opening: collapse back into the launch button it grew from
  // (same fold-away the other tools use), instead of sliding off-screen.
  const rect = (_appActiveExpandId === 'studyLibraryModal') ? _appActiveExpandRect : null;
  if (rect) {
    _appActiveExpandId = null;
    _appActiveExpandRect = null;
    _appSetExpandOrigin(modal, rect);
    modal.classList.remove('app-slide-out-right', 'app-screen-collapsing');
    void modal.offsetWidth;
    modal.classList.add('app-screen-collapsing');
    modal.addEventListener('animationend', finish, { once: true });
    setTimeout(finish, 460);
    return;
  }
  modal.classList.remove('app-slide-out-right');
  void modal.offsetWidth;
  modal.classList.add('app-slide-out-right');
  modal.addEventListener('animationend', finish, { once: true });
  setTimeout(finish, 360);
}

function _renderStudyLibrary() {
  const bookcase = document.getElementById('slBookcase');
  if (!bookcase) return;
  const doneBtn = document.getElementById('slDoneBtn');
  doneBtn?.classList.toggle('hidden', !_studyDeleteMode);
  const countEl = document.getElementById('slCount');
  if (countEl) countEl.textContent = _myStudies.length === 1 ? '1 study' : `${_myStudies.length} studies`;

  // The bookcase is now a 3D shelf illustration; study "books" sit on its two
  // empty middle shelves (each a horizontal-scroll row) and overflow sideways.
  let rowA, rowB;
  if (!_myStudies.length) {
    rowA = [`<button class="hs-start-btn" onclick="openStudyCreateSheet()">
      <span class="material-symbols-outlined">add</span><span>Start a Study</span>
    </button>`];
    rowB = [];
  } else {
    const books = _myStudies.map(_studyBookHtml);
    if (!_studyDeleteMode) {
      books.push(`<button class="hs-add-book" onclick="openStudyCreateSheet()">
        <span class="material-symbols-outlined">add</span><span>New Study</span>
      </button>`);
    }
    const half = Math.ceil(books.length / 2);
    rowA = books.slice(0, half);
    rowB = books.slice(half);
  }

  bookcase.innerHTML = `
    <div class="sl-shelf-tint" aria-hidden="true"></div>
    <div class="sl-shelf-row sl-shelf-row-a"><div class="hs-shelf sl-img-shelf">${rowA.join('')}</div></div>
    <div class="sl-shelf-row sl-shelf-row-b"><div class="hs-shelf sl-img-shelf">${rowB.join('')}</div></div>
  `;
  bookcase.querySelectorAll('.sl-img-shelf').forEach(_initShelfLean);
}

// ── Study Sandbox ─────────────────────────────────────────────────────────────

async function openStudySandbox(studyId, studyObj) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;

  // Dismiss any pending collab_approved notification for this study when the user opens it
  _inboxMarkReadWhere(m => m.type === 'studyCollabApproved' && m.studyId === studyId);

  // Use pre-loaded object, then local list, then fetch from Firestore
  let study = studyObj || _myStudies.find(s => s.id === studyId);
  if (!study) study = await window.Studies?.get(studyId);
  if (!study) { _showStudyToast('Study not found.'); return; }

  _activeSandboxStudy = study;
  _sandboxTab = 'rhema';

  // Populate header
  const iconEl = document.getElementById('ssIcon');
  const titleEl = document.getElementById('ssTitle');
  const membersEl = document.getElementById('ssMembers');
  if (iconEl) { iconEl.textContent = study.icon; iconEl.style.color = study.color; }
  if (titleEl) titleEl.textContent = study.name;
  if (membersEl) { membersEl.style.display = ''; _updateSandboxMembersButton(study); }

  // Switch to Rhema tab first
  switchSandboxTab('rhema');

  // Show sandbox as the full-screen dashboard. Clear any leftover Phase-2
  // tool-host state so it can't inherit the over-the-reader styling and so the
  // Back button routes to closeStudySandbox (not closeStudyToolHost).
  const _ssHost = document.getElementById('studySandbox');
  clearTimeout(closeStudyToolHost._t);
  _ssHost?.classList.remove('tool-host', 'in', 'hidden');
  document.getElementById('studyTabBar')?.classList.remove('hidden');
  document.getElementById('bottomNav')?.classList.add('hidden');
  document.body.classList.add('sandbox-open');

  // Fire session open (first of day → notify friends)
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
  window.Studies?.openSession(uid, studyId, { displayName, friendsList });

  // Reset efficiency caches for this session
  _sandboxWordLogCache = [];
  _lastSavedSandboxPos = null;
  clearTimeout(_rhemaPosSaveTimer);

  // Start real-time listeners
  _sandboxUnsubNotes?.();
  _sandboxUnsubEntries?.();
  _sandboxUnsubVerses?.();
  _sandboxUnsubWordLog?.();
  _sandboxUnsubTrails?.();
  _sandboxUnsubStructures?.();
  _sandboxUnsubStudy?.();
  _sandboxUnsubEntries = window.Studies.listenEntries(studyId, entries => {
    _sandboxEntriesCache = entries;
    _renderWorkspaceEntries(entries);
  });
  _sandboxUnsubVerses = window.Studies.listenVerses(studyId, _renderSandboxVerses);
  _sandboxUnsubWordLog = window.Studies.listenWordLog(studyId, words => {
    _sandboxWordLogCache = words;
    _renderSandboxWordLog(words);
  });
  _sandboxUnsubTrails = window.Studies.listenTrails?.(studyId, trails => {
    _sandboxTrailsCache = trails;
    if (typeof _renderSandboxTrails === 'function') _renderSandboxTrails(trails);
  });
  _sandboxUnsubStructures = window.Studies.listenStructures?.(studyId, structures => {
    _sandboxStructuresCache = structures || [];
    _renderSandboxStructures(_sandboxStructuresCache);
  });
  // Live study-doc listener — updates collaborator count and Rhema positions in real time
  _sandboxUnsubStudy = window.Studies.listenStudy?.(studyId, updated => {
    if (!updated) return;
    _activeSandboxStudy = updated;
    const membersEl = document.getElementById('ssMembers');
    if (membersEl) _updateSandboxMembersButton(updated);
    _updateSandboxRhemaPreview();
  });


  // Refresh home studies (dot update)
  _loadMyStudies();
  setTimeout(() => startStudyRhemaCoach(), 220);
}

// Single back-button handler for the study surface. #studySandbox is used two
// ways: (1) the full-screen study dashboard opened via openStudySandbox (with
// its own #studyTabBar), and (2) a Phase-2 tool pane hosted OVER the reader
// (marked with the `tool-host` class). Back must do the right thing for each —
// routing everything to closeStudyToolHost (as it once did) left the dashboard's
// #studyTabBar stranded at the bottom of the screen after closing a study.
function studySandboxBack() {
  const host = document.getElementById('studySandbox');
  if (host?.classList.contains('tool-host')) {
    closeStudyToolHost();   // return to the reader, keep the study open
  } else {
    closeStudySandbox();    // close the dashboard, restore the home chrome
  }
}

function closeStudySandbox() {
  // Defensively undo any Phase-2 tool-host state so a mixed session can never
  // leave the sandbox host or its animation timer half-applied.
  const _ssHost = document.getElementById('studySandbox');
  clearTimeout(closeStudyToolHost._t);
  _ssHost?.classList.remove('tool-host', 'in');
  // If Rhema is open in study mode, close it first
  if (_studySandboxId) {
    _studySandboxRhemaReturn = false;
    _studySandboxId = null;
    document.getElementById('rhemaSaveToStudyBtn')?.classList.add('hidden');
  }
  // Restore main Rhema position and modes so nothing from the study carries over
  if (_studySandboxMainRhemaPos) {
    _rhemaBook       = _studySandboxMainRhemaPos.book;
    _rhemaChapter    = _studySandboxMainRhemaPos.chapter;
    _rhemaVerse      = _studySandboxMainRhemaPos.verse;
    _rhemaSyntaxMode = _studySandboxMainRhemaPos.syntaxMode || false;
    _rhemaShowEnglish    = _studySandboxMainRhemaPos.showEnglish    || false;
    _rhemaGreekOnly  = _studySandboxMainRhemaPos.greekOnly  || false;
    _studySandboxMainRhemaPos = null;
  } else {
    _rhemaSyntaxMode = false;
    _rhemaShowEnglish = false;
    _rhemaGreekOnly = false;
  }
  _rhemaPosHighlights.clear();
  _rhemaHighlightBarOn = false;
  // Hide floating nav arrows
  document.querySelector('.rhema-sandbox-arrows')?.classList.remove('visible');
  _sandboxUnsubNotes?.();
  _sandboxUnsubEntries?.();
  _sandboxUnsubVerses?.();
  _sandboxUnsubWordLog?.();
  _sandboxUnsubTrails?.();
  _sandboxUnsubStructures?.();
  _sandboxUnsubStudy?.();
  _sandboxUnsubNotes = _sandboxUnsubEntries = _sandboxUnsubVerses = _sandboxUnsubWordLog = _sandboxUnsubTrails = _sandboxUnsubStructures = _sandboxUnsubStudy = null;
  _sandboxEntriesCache = [];
  _sandboxTrailsCache = [];
  _sandboxStructuresCache = [];
  _activeSandboxStudy = null;
  _sandboxTab = 'rhema';
  document.getElementById('studySandbox')?.classList.add('hidden');
  document.getElementById('studyTabBar')?.classList.add('hidden');
  document.getElementById('rhemaModal')?.classList.remove('open');
  document.getElementById('bottomNav')?.classList.remove('hidden');
  document.body.classList.remove('sandbox-open');
  // Reset the dashboard to its default (Rhema) pane/tab so the next open is
  // clean, even if it was left on a tool pane hidden by a Phase-2 overlay.
  document.querySelectorAll('#studyTabBar .ss-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === 'rhema'));
  document.querySelectorAll('#studySandbox .ss-pane').forEach(p => p.classList.toggle('active', p.id === 'ssPaneRhema'));
  document.getElementById('ssPaneVerses')?.classList.remove('rhema-phrasing-only');
  _loadMyStudies();
}

function switchSandboxTab(tab) {
  if (tab !== 'rhema' && document.getElementById('rhemaModal')?.classList.contains('open')) {
    closeRhema(true); // close Rhema modal but stay inside the sandbox
  }
  // Using the dashboard tabs means the dashboard is the active surface, so its
  // tab bar must be showing — reassert it in case a Phase-2 tool overlay (which
  // hides it) was the last thing to touch it.
  document.getElementById('studyTabBar')?.classList.remove('hidden');
  _sandboxTab = tab;
  document.querySelectorAll('#studyTabBar .ss-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.ss-pane').forEach(p => p.classList.toggle('active', p.id === `ssPane${tab.charAt(0).toUpperCase()+tab.slice(1)}`));
  _updateSandboxMembersButton();
  if (tab === 'rhema') openSandboxRhema();
  if (tab === 'notes') { _buildWsKeyboard(); }
}

async function deleteSandboxNote(noteId) {
  if (!_activeSandboxStudy) return;
  await window.Studies.deleteNote(_activeSandboxStudy.id, noteId);
}

// ── Study Workspace ───────────────────────────────────────────────────────────

const _WS_META = {
  observations:    { icon: 'visibility',    name: 'Observation',    color: '#3b82f6', placeholder: 'What do you notice in the text?' },
  interpretations: { icon: 'psychology',    name: 'Interpretation', color: '#8b5cf6', placeholder: 'What does this mean?' },
  applications:    { icon: 'rocket_launch', name: 'Application',    color: '#10b981', placeholder: 'How does this apply?' },
  questions:       { icon: 'quiz',          name: 'Question',       color: '#f59e0b', placeholder: 'What are you wondering?' },
};

function switchWorkspaceTab(type) {
  _workspaceTab = type;
  document.querySelectorAll('.ws-tab').forEach(b => b.classList.toggle('active', b.dataset.type === type));
  _renderWorkspaceEntries(_sandboxEntriesCache);
  const input = document.getElementById('ssNoteInput');
  if (input) input.placeholder = _WS_META[type]?.placeholder || 'Add a note…';
  _updateWsVerseDisplay();
}

function _updateWsVerseDisplay() {
  const refEl = document.getElementById('wsVerseRef');
  const EnglishEl = document.getElementById('wsVerseEnglish');
  if (!refEl) return;
  const bookName = _rhemaBookName(_rhemaBook) || '';
  refEl.textContent = (bookName && _rhemaChapter && _rhemaVerse)
    ? `${bookName} ${_rhemaChapter}:${_rhemaVerse}` : '';
  if (EnglishEl) {
    EnglishEl.textContent = (_rhemaBook && _rhemaChapter && _rhemaVerse)
      ? _rhemaEnglishText(_rhemaBook, _rhemaChapter, _rhemaVerse, _rhemaReaderVersion()) : '';
  }
}

function _renderWorkspaceEntries(entries) {
  const list = document.getElementById('wsEntriesList');
  if (!list) return;
  const uid = window.Auth?.getCurrentUser()?.uid;
  const filtered = entries.filter(e => e.type === _workspaceTab);
  if (!filtered.length) {
    const meta = _WS_META[_workspaceTab];
    list.innerHTML = `<div class="ws-entry-hint">
      <span class="material-symbols-outlined">${meta?.icon || 'notes'}</span>
      No ${meta?.name?.toLowerCase() || 'entries'} yet.<br>Long-press any verse or type below.
    </div>`;
    return;
  }
  const isCreator = _activeSandboxStudy?.creatorUid === uid;
  list.innerHTML = filtered.map(e => {
    const meta = _WS_META[e.type] || _WS_META.observations;
    const canDel = e.authorUid === uid || isCreator;
    const ts = e.createdAt?.toDate ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(e.createdAt.toDate()) : '';
    const ref = e.verseRef ? `${_rhemaBookName(e.verseRef.book)} ${e.verseRef.chapter}:${e.verseRef.verseLabel || e.verseRef.verse}` : '';
    const clickAttr = ref ? `onclick="jumpToRhemaFromStudy('${e.verseRef.book}','${e.verseRef.chapter}','${e.verseRef.verse}')"` : '';
    return `<div class="ws-entry" style="--ws-entry-color:${meta.color}" ${clickAttr}>
      <div class="ws-entry-head">
        <span class="material-symbols-outlined ws-entry-icon" style="color:${meta.color}">${meta.icon}</span>
        <span class="ws-entry-ref">${ref || 'General'}</span>
        <span class="ws-entry-author">${e.authorName || ''}</span>
        <span class="ws-entry-date">${ts}</span>
        ${canDel ? `<button class="ws-entry-del" onclick="event.stopPropagation();deleteWorkspaceEntry('${e.id}')"><span class="material-symbols-outlined">delete</span></button>` : ''}
      </div>
      ${e.verseSnippet ? `<div class="ws-entry-snippet">"${e.verseSnippet}"</div>` : ''}
      <div class="ws-entry-content">${e.content.replace(/</g,'&lt;')}</div>
    </div>`;
  }).join('');
}

async function submitWorkspaceEntry() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid || !_activeSandboxStudy) return;
  const input = document.getElementById('ssNoteInput');
  const text = input?.value?.trim();
  if (!text) return;
  input.value = ''; input.style.height = 'auto';
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
  const _inReader = !!_rhemaStudyId() && !!_rhemaBook;
  const verseRef = _inReader ? { book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse, bookName: _rhemaBookName(_rhemaBook) } : null;
  const verseSnippet = _inReader ? _getVerseSnippet() : '';
  await window.Studies.addEntry(_activeSandboxStudy.id, uid, displayName, { type: _workspaceTab, content: text, verseRef, verseSnippet });
}

async function deleteWorkspaceEntry(entryId) {
  if (!_activeSandboxStudy) return;
  await window.Studies.deleteEntry(_activeSandboxStudy.id, entryId);
}

function _getVerseSnippet() {
  if (_rhemaShowEnglish) {
    const eng = _rhemaEnglishText(_rhemaBook, _rhemaChapter, _rhemaVerse) || '';
    return eng.length > 90 ? eng.slice(0, 87) + '...' : eng;
  }
  const words = _rhemaOrigWords(_rhemaBook, _rhemaChapter, _rhemaVerse);
  if (!words.length) return '';
  const greek = words.slice(0, 10).map(w => w[0]).join(' ');
  return greek.length > 60 ? greek.slice(0, 57) + '…' : greek;
}

// ── Study Mini Wheel ──────────────────────────────────────────────────────────

function _initStudyLongPress() {
  ['rhemaVerseDisplay', 'rhemaEnglishDisplay'].forEach(id => {
    const display = document.getElementById(id);
    if (!display || display._lpInit) return;
    display._lpInit = true;
    display.addEventListener('touchstart', e => {
      if (!_rhemaStudyId() || _sandboxTab !== 'rhema') return;
      if (e.target.closest('.rsx-diagram') || e.target.closest('.rhema-sheet')) return;
      _miniWheelLongPressActive = true;
      const verseEl = e.target.closest('.rhema-chapter-block[data-verse]');
      if (verseEl?.dataset?.verse) {
        _rhemaVerse = String(verseEl.dataset.verse);
        _rhemaMenuRef = _rhemaXrefKeyForVerse(_rhemaBook, _rhemaChapter, _rhemaVerse);
        syncRhemaPicker?.();
      }
      _miniWheelLongPressTimer = setTimeout(() => {
        if (_miniWheelLongPressActive) {
          e.preventDefault?.();
          // Suppress the trailing click so the verse action sheet doesn't also open.
          _rhemaSuppressVerseTap = true;
          setTimeout(() => { _rhemaSuppressVerseTap = false; }, 700);
          openStudyMiniWheel();
        }
      }, 520);
    }, { passive: true });
    display.addEventListener('touchend',  () => { _miniWheelLongPressActive = false; clearTimeout(_miniWheelLongPressTimer); }, { passive: true });
    display.addEventListener('touchmove', () => { _miniWheelLongPressActive = false; clearTimeout(_miniWheelLongPressTimer); }, { passive: true });
  });
}

function openStudyMiniWheel() {
  const overlay = document.getElementById('studyMiniWheelOverlay');
  if (!overlay) return;
  overlay.classList.remove('hidden');
  requestAnimationFrame(() => overlay.classList.add('open'));
}

function closeStudyMiniWheel() {
  const overlay = document.getElementById('studyMiniWheelOverlay');
  if (!overlay) return;
  overlay.classList.remove('open');
  setTimeout(() => overlay.classList.add('hidden'), 220);
}

function selectMiniWheelItem(type) {
  closeStudyMiniWheel();
  setTimeout(() => openWritingModal(type), 240);
}

// ── Writing Modal ─────────────────────────────────────────────────────────────

let _swmSelectedVerses = new Set();
function _swmChapterVerseList() {
  return _rhemaVerseList(_swmSavedBook, _swmSavedChapter);
}
function _swmRenderRefSelectors() {
  const bookSel = document.getElementById('swmBookSelect');
  const chapSel = document.getElementById('swmChapSelect');
  if (!bookSel || !chapSel) return;
  bookSel.innerHTML = _rhemaPickerBooks().map(code =>
    `<option value="${code}"${code === _swmSavedBook ? ' selected' : ''}>${_escapeRhemaAttr(_rhemaBookName(code))}</option>`).join('');
  const chapters = _rhemaChapterList(_swmSavedBook).map(Number);
  chapSel.innerHTML = chapters.map(c =>
    `<option value="${c}"${String(c) === String(_swmSavedChapter) ? ' selected' : ''}>Chapter ${c}</option>`).join('');
}
function swmSetBook(code) {
  _swmSavedBook = code;
  const chapters = _rhemaChapterList(code).map(Number);
  _swmSavedChapter = String(chapters[0] || '1');
  _swmSelectedVerses = new Set([_swmChapterVerseList()[0] || '1']);
  _swmRenderRefSelectors();
  _swmRenderVerseChips();
  _updateSwmVerseDisplay();
  // Showing the original text of the other Testament: load it, then redraw.
  const file = isRhemaOTBook(code) ? (_rhemaOTLayer === 'lxx' ? 'rhema-lxx.js' : 'rhema-ot-hebrew.js') : null;
  if (!_rhemaShowEnglish && file && !_rhemaDataFileLoaded(file)) {
    _rhemaLoadDataFile(file).then(() => { if (_swmSavedBook === code) _updateSwmVerseDisplay(); }).catch(() => {});
  }
}
function swmSetChapter(ch) {
  _swmSavedChapter = String(ch);
  _swmSelectedVerses = new Set([_swmChapterVerseList()[0] || '1']);
  _swmRenderVerseChips();
  _updateSwmVerseDisplay();
}
function _swmSelectedSorted() {
  return [..._swmSelectedVerses].map(Number).sort((a, b) => a - b);
}
function _swmRenderVerseChips() {
  const wrap = document.getElementById('swmVerseChips');
  if (!wrap) return;
  wrap.innerHTML = _swmChapterVerseList().map(v =>
    `<button class="swm-vchip${_swmSelectedVerses.has(v) ? ' on' : ''}" onclick="swmToggleVerse('${v}')">${v}</button>`
  ).join('');
}
function swmToggleVerse(v) {
  v = String(v);
  if (_swmSelectedVerses.has(v)) {
    if (_swmSelectedVerses.size > 1) _swmSelectedVerses.delete(v); // keep at least one
  } else {
    _swmSelectedVerses.add(v);
  }
  _swmDisplayVerse = v;            // preview follows the tapped verse
  _swmRenderVerseChips();
  _updateSwmVerseDisplay();
}
function openWritingModal(type) {
  _writingModalType = type;
  // Save the original verse ref (this is what gets stored with the note)
  _swmSavedBook = _rhemaBook; _swmSavedChapter = _rhemaChapter; _swmSavedVerse = _rhemaVerse;
  _swmSelectedVerses = new Set([String(_rhemaVerse)]);
  // Display starts at the saved verse
  _swmDisplayBook = _rhemaBook; _swmDisplayChapter = _rhemaChapter; _swmDisplayVerse = _rhemaVerse;
  const meta = _WS_META[type] || _WS_META.observations;
  const modal = document.getElementById('studyWritingModal');
  if (!modal) return;
  // Header chip
  const icon = document.getElementById('swmTypeIcon');
  const name = document.getElementById('swmTypeName');
  const chip = document.getElementById('swmTypeChip');
  if (icon) icon.textContent = meta.icon;
  if (name) name.textContent = meta.name;
  if (chip) chip.style.color = meta.color;
  // Reference selectors + multi-select chips + full text
  _swmRenderRefSelectors();
  _swmRenderVerseChips();
  _updateSwmVerseDisplay();
  // Clear textarea
  const ta = document.getElementById('swmTextarea');
  if (ta) { ta.value = ''; ta.style.height = 'auto'; ta.placeholder = meta.placeholder; }
  // Show "Save to Sermon" button only when in sermon Rhema mode
  const saveSermonBtn = document.getElementById('swmSaveSermonBtn');
  if (saveSermonBtn) saveSermonBtn.classList.toggle('hidden', !_sermonRhemaMode);
  // Show
  modal.classList.remove('hidden');
  requestAnimationFrame(() => modal.classList.add('open'));
  setTimeout(() => ta?.focus(), 320);
}

function _updateSwmVerseDisplay() {
  const full = document.getElementById('swmFullText');
  if (!full) return;
  const versesArr = (_swmSelectedVerses && _swmSelectedVerses.size) ? _swmSelectedSorted().map(String) : [String(_swmSavedVerse)];
  const sourceLabel = _rhemaShowEnglish ? _rhemaEnglishLabel(_rhemaReaderVersion()) : 'Greek';
  const rangeLabel = (typeof _rhemaVerseRangeStr === 'function') ? _rhemaVerseRangeStr(versesArr.map(Number)) : versesArr.join(',');
  const rows = versesArr.map(v => {
    let text;
    if (_rhemaShowEnglish) {
      text = _rhemaEnglishText(_swmSavedBook, _swmSavedChapter, v, _rhemaReaderVersion()) || '';
    } else {
      const words = (_rhemaText()[_swmSavedBook] || {})[_swmSavedChapter]?.[v] || [];
      text = words.map(w => w[0]).join(' ');
    }
    return `<p class="swm-ft-verse"><sup class="swm-ft-num">${_escapeRhemaAttr(v)}</sup>${_escapeRhemaAttr(text)}</p>`;
  }).join('');
  full.innerHTML =
    `<div class="swm-ft-head">
       <span class="swm-ft-ref">${_escapeRhemaAttr(_rhemaBookName(_swmSavedBook))} ${_escapeRhemaAttr(_swmSavedChapter)}:${_escapeRhemaAttr(rangeLabel)}</span>
       <span class="swm-ft-src">${_escapeRhemaAttr(sourceLabel)}</span>
     </div>${rows}`;
}

function closeWritingModal() {
  const modal = document.getElementById('studyWritingModal');
  if (!modal) return;
  modal.classList.remove('open');
  setTimeout(() => modal.classList.add('hidden'), 300);
  _writingModalType = null;
}

async function saveWritingModal() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!_writingModalType) return;
  if (!uid || !(await _rhemaRequireStudy()) || !_activeSandboxStudy) return;
  const ta = document.getElementById('swmTextarea');
  const text = ta?.value?.trim();
  if (!text) { ta?.focus(); return; }
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
  const sourceLanguage = _rhemaShowEnglish ? 'english' : 'greek';
  const versesArr = (_swmSelectedVerses && _swmSelectedVerses.size) ? _swmSelectedSorted().map(String) : [String(_swmSavedVerse)];
  const rangeLabel = (typeof _rhemaVerseRangeStr === 'function') ? _rhemaVerseRangeStr(versesArr.map(Number)) : versesArr.join(',');
  const verseRef = {
    book: _swmSavedBook,
    chapter: _swmSavedChapter,
    verse: versesArr[0],            // first verse — back-compat + jump target
    verses: versesArr,              // full selection
    verseLabel: rangeLabel,         // "1-3,6"
    bookName: _rhemaBookName(_swmSavedBook),
    sourceLanguage,
    version: _rhemaShowEnglish ? _rhemaReaderVersion() : 'Greek'
  };
  const verseSnippet = (() => {
    const oneSnippet = (vv) => {
      if (_rhemaShowEnglish) return _rhemaEnglishText(_swmSavedBook, _swmSavedChapter, vv, _rhemaReaderVersion()) || '';
      const words = (_rhemaText()[_swmSavedBook] || {})[_swmSavedChapter]?.[vv] || [];
      return words.map(w => w[0]).join(' ');
    };
    let combined = versesArr.map(oneSnippet).filter(Boolean).join(' ');
    const cap = _rhemaShowEnglish ? 110 : 70;
    if (combined.length > cap) combined = combined.slice(0, cap - 1) + '…';
    return combined;
  })();
  // Switch workspace to the saved type so user sees their entry
  if (_sandboxTab === 'notes' && _workspaceTab !== _writingModalType) switchWorkspaceTab(_writingModalType);
  await window.Studies.addEntry(_activeSandboxStudy.id, uid, displayName, { type: _writingModalType, content: text, verseRef, verseSnippet });
  closeWritingModal();
}

// ── Word Library ──────────────────────────────────────────────────────────────

function _stripGreekAccents(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/\u0345/g, '\u03b9')
    .replace(/[\u0300-\u0344\u0346-\u036f]/g, '')
    .replace(/\u03c2/g, '\u03c3');
}

function _rhemaGreekSurfaceKey(surface = '') {
  return _stripGreekAccents(surface).toLowerCase().replace(/[^α-ω]/g, '');
}
function _normalizeTranslit(s) {
  return s.toLowerCase()
    .replace(/[ūū]/g,'u').replace(/ō/g,'o').replace(/ē/g,'e')
    .replace(/y/g,'i')   // upsilon → iota for fuzzy matching
    .replace(/[^a-z]/g,'');
}

function _wlBooksForLayer(layer = _wlLibraryLayer) {
  if (layer === 'hebrew') return RHEMA_OT_BOOK_ORDER.filter(code => window.RhemaHebrewOT?.text?.[code]);
  if (layer === 'lxx') return RHEMA_OT_BOOK_ORDER.filter(code => window.RhemaLXX?.text?.[code]);
  return RHEMA_NT_BOOK_ORDER.filter(code => (window.RhemaNT?.text || {})[code] || (window.RhemaCriticalNT?.text || {})[code]);
}

function _wlTextForLayer(layer = _wlLibraryLayer) {
  if (layer === 'hebrew') return window.RhemaHebrewOT?.text || {};
  if (layer === 'lxx') return window.RhemaLXX?.text || {};
  return _rhemaTextForMode(_rhemaTextMode);
}

// Hebrew without its marks, for searching: strip vowels and accents, fold
// final letters ("וַיֹּאמֶר" and "ויאמר" both become "ויאמר"), so pasted or
// typed Hebrew finds the word with or without vowel points.
// How a Hebrew word sounds, simplified so casual spellings match Strong's
// pronunciations: "baw-raw'" → "bara", "kheh'-sed" → "hesed", "shaw-lome'" → "salom".
function _wlHebSound(s) {
  return String(s || '').toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/aw/g, 'a').replace(/ay/g, 'e').replace(/eh/g, 'e').replace(/ee/g, 'i').replace(/oo/g, 'u')
    .replace(/kh|ch/g, 'h').replace(/sh/g, 's').replace(/ph/g, 'p').replace(/th/g, 't').replace(/tz|ts/g, 'z')
    .replace(/([a-z])\1+/g, '$1');
}
function _rhemaHebConsonants(s) {
  // NFD first: the dictionary spells some letters as one precomposed character
  // (בּ U+FB31, שׁ U+FB2A); decomposed, they are the plain letter plus a mark.
  return String(s || '').normalize('NFD').replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => ({ 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' })[c]);
}
// "Exact form" key: Hebrew keeps its letters and vowels but drops accents,
// meteg and verse marks; Greek drops accents and case (as before).
function _rhemaFormKey(surface) {
  const t = String(surface || '');
  if (/[א-ת]/.test(t)) return t.replace(/[֑-ֽ֯־׀׃׆]/g, '').replace(/\s+/g, '');
  return _stripGreekAccents(t).toLowerCase();
}

function _buildWlIndex() {
  const layer = _wlLibraryLayer || getCurrentOriginalLanguageLayer();
  if (_wlIndex && _wlIndexLayer === layer) return;
  const lex = getCurrentRhemaLexicon(layer) || {};
  _wlIndex = Object.entries(lex).map(([s, e]) => ({
    strongs: parseInt(s),
    lemma: e.lemma || '',
    translit: e.translit || e.pronounce || '',
    brief: (e.brief || '').split(',')[0].split(';')[0].trim(),
    occ: e.occ || (layer === 'hebrew' ? (window.RhemaHebrewOcc?.[s]?.total || 0) : layer === 'lxx' ? (window.RhemaLXXOcc?.[s]?.total || 0) : 0),
    lemmaStripped: _stripGreekAccents(e.lemma || '').toLowerCase(),
    lemmaHeb: _rhemaHebConsonants(e.lemma || ''),
    sound: layer === 'hebrew' ? _wlHebSound(e.translit || e.pronounce || '') : '',
    translitNorm: _normalizeTranslit(e.translit || e.pronounce || ''),
    _lex: e, // the dictionary entry, for English search (js/word-library-search.js)
  })).filter(e => e.lemma);
  _wlIndexLayer = layer;
}

function _wlSearchLexicon(q, maxResults) {
  _buildWlIndex();
  if (_wlLibraryLayer === 'hebrew' && /[\u0590-\u05ff]/.test(q)) {
    // Match on letters only, so it works with or without vowel points.
    const qn = _rhemaHebConsonants(q);
    if (!qn) return [];
    const exact = _wlIndex.filter(e => e.lemmaHeb === qn);
    const pre = _wlIndex.filter(e => e.lemmaHeb !== qn && e.lemmaHeb.startsWith(qn));
    const inside = _wlIndex.filter(e => !e.lemmaHeb.startsWith(qn) && e.lemmaHeb.includes(qn));
    const byUse = (a, b) => (b.occ || 0) - (a.occ || 0);
    return [...exact.sort(byUse), ...pre.sort(byUse), ...inside.sort(byUse)].slice(0, maxResults);
  }
  if (/[Ͱ-Ͽἀ-῿]/.test(q)) {
    const qn = _stripGreekAccents(q).toLowerCase();
    const prefix   = _wlIndex.filter(e => e.lemmaStripped.startsWith(qn));
    const contains = _wlIndex.filter(e => !e.lemmaStripped.startsWith(qn) && e.lemmaStripped.includes(qn));
    return [...prefix, ...contains].slice(0, maxResults);
  }
  return _wlLatinSearch(q, maxResults);
}

// Typed in English letters: an English meaning (ranked by how the Berean
// actually translates each word), a Strong's number, or how the word sounds
// ("agape", "chesed"). The best of the three decides each word's place.
let _wlLastCorrected = '';
function _wlLatinSearch(q, maxResults) {
  const heb = _wlLibraryLayer === 'hebrew';
  const scored = new Map();
  const bump = (e, score, why) => {
    const o = scored.get(e);
    if (!o) scored.set(e, { score, why: why || null });
    else { if (score > o.score) o.score = score; if (why && !o.why) o.why = why; }
  };
  const sm = q.trim().match(/^([gh])?\s*(\d{1,5})$/i);
  if (sm) { const n = parseInt(sm[2], 10); _wlIndex.filter(e => e.strongs === n).forEach(e => bump(e, 1000)); }
  let en = { results: [], corrected: '', english: false };
  if (typeof _wlEnSearch === 'function' && /[a-z]/i.test(q)) {
    if (!_wlEnReady(_wlLibraryLayer)) {
      const layer = _wlLibraryLayer;
      _wlEnLoad(layer).then(d => {
        const v = document.getElementById('wlSearchInput')?.value || '';
        if (d && _wlOpen && _wlLibraryLayer === layer && v.trim() === q.trim()) _wlDoSearch(v);
      });
    }
    en = _wlEnSearch(q, _wlLibraryLayer, _wlIndex);
    // The Septuagint's English counts would be the New Testament's: rank by
    // them, but don't show them as the Septuagint's.
    for (const r of en.results) bump(_wlIndex[r.i], r.score, _wlLibraryLayer === 'lxx' || !r.why.length ? null : r.why);
  }
  _wlLastCorrected = en.corrected;
  // How it sounds. A real English word ("sin", "peace") stays an English search
  // first; a spelling that isn't English ("agape", "logos") is the word itself.
  const key = heb ? 'sound' : 'translitNorm';
  const qs = heb ? _wlHebSound(q) : _normalizeTranslit(q);
  if (qs && qs.length >= 2 && !sm) {
    const isEnglish = en.english;
    for (const e of _wlIndex) {
      const v = e[key];
      if (!v) continue;
      const use = Math.log10(1 + (e.occ || 0));
      if (v === qs) bump(e, (isEnglish ? 25 : 200) + use);
      else if (qs.length >= 3 && v.startsWith(qs)) bump(e, (isEnglish ? 6 : 40) + use);
      else if (qs.length >= 4 && v.includes(qs)) bump(e, (isEnglish ? 2 : 10) + use);
    }
  }
  return [...scored.entries()].sort((a, b) => b[1].score - a[1].score).slice(0, maxResults)
    .map(([e, o]) => (o.why ? Object.assign({}, e, { why: o.why }) : e));
}

function _wlScanNTForm(q) {
  // Find exact surface form matches in NT text for Greek queries
  if (_wlLibraryLayer === 'hebrew') {
    if (!/[\u0590-\u05ff]/.test(q)) return [];
    const qn = _rhemaHebConsonants(q);
    if (!qn) return [];
    const found = {};
    const texts = _wlTextForLayer();
    for (const book of _wlBooksForLayer()) {
      const bdata = texts[book] || {};
      for (const ch of Object.keys(bdata)) {
        for (const v of Object.keys(bdata[ch])) {
          for (const word of (bdata[ch][v] || [])) {
            const sn = _rhemaHebConsonants(word[0]);
            const fk = _rhemaFormKey(word[0]);
            if (sn.startsWith(qn) || sn === qn) {
              if (!found[fk]) found[fk] = { strongs: word[1], count: 0, surface: word[0], exact: sn === qn };
              found[fk].count++;
            }
          }
        }
      }
    }
    return Object.values(found).sort((a,b) => (b.exact?1000:0) + b.count - (a.exact?1000:0) - a.count).slice(0, 15);
  }
  if (_wlLibraryLayer === 'lxx') {
    if (!/[\u0370-\u03ff\u1f00-\u1fff]/.test(q) || !_rhemaData()) return [];
    const qn = _stripGreekAccents(q).toLowerCase();
    const found = {};
    const texts = _wlTextForLayer();
    for (const book of _wlBooksForLayer()) {
      const bdata = texts[book] || {};
      for (const ch of Object.keys(bdata)) {
        for (const v of Object.keys(bdata[ch])) {
          for (const word of (bdata[ch][v] || [])) {
            const sn = _stripGreekAccents(word[0]).toLowerCase();
            if (sn.startsWith(qn) || sn === qn) {
              if (!found[word[0]]) found[word[0]] = { strongs: word[1], count: 0, surface: word[0], exact: sn === qn };
              found[word[0]].count++;
            }
          }
        }
      }
    }
    return Object.values(found).sort((a,b) => (b.exact?1000:0) + b.count - (a.exact?1000:0) - a.count).slice(0, 15);
  }
  if (!/[\u0370-\u03ff\u1f00-\u1fff]/.test(q)) return [];
  if (!_rhemaData()) return [];
  const qn = _stripGreekAccents(q).toLowerCase();
  const found = {}; // surface → { strongs, count }
  for (const book of _rhemaBookOrder()) {
    const bdata = (_rhemaText()[book] || {});
    for (const ch of Object.keys(bdata)) {
      for (const v of Object.keys(bdata[ch])) {
        for (const word of (bdata[ch][v] || [])) {
          const sn = _stripGreekAccents(word[0]).toLowerCase();
          if (sn.startsWith(qn) && sn !== qn.replace(/^\s+|\s+$/g,'')) {
            if (!found[word[0]]) found[word[0]] = { strongs: word[1], count: 0, surface: word[0] };
            found[word[0]].count++;
          } else if (sn === qn) {
            if (!found[word[0]]) found[word[0]] = { strongs: word[1], count: 0, surface: word[0], exact: true };
            found[word[0]].count++;
          }
        }
      }
    }
  }
  return Object.values(found).sort((a,b) => (b.exact?1000:0) + b.count - (a.exact?1000:0) - a.count).slice(0, 15);
}

function _rhemaExactFormOccurrences(surface) {
  const books = {};
  const norm = _rhemaFormKey(surface);
  const layer = _rhemaActiveWordLayer || _wlLibraryLayer || getCurrentOriginalLanguageLayer();
  const texts = _wlTextForLayer(layer);
  if (!texts) return books;
  for (const book of _wlBooksForLayer(layer)) {
    const bdata = texts[book] || {};
    let count = 0;
    for (const ch of Object.keys(bdata)) {
      for (const v of Object.keys(bdata[ch])) {
        for (const word of (bdata[ch][v] || [])) {
          if (_rhemaFormKey(word[0]) === norm) count++;
        }
      }
    }
    if (count) books[book] = count;
  }
  return books;
}

// Word Library languages: Greek NT, Hebrew OT, Septuagint. Typing or pasting
// Hebrew switches to Hebrew, Greek letters switch back to Greek.
const WL_LAYERS = [['nt-greek', 'Greek NT'], ['hebrew', 'Hebrew OT'], ['lxx', 'Septuagint']];
const WL_LAYER_TEXT = {
  'nt-greek': ['Greek or English', 'Type English (forgive), Greek (ἀγαπ…) or how it sounds (agape). English finds the words the Berean translates that way, most used first.'],
  hebrew: ['Hebrew or English', 'Type English (mercy), Hebrew with or without vowel marks (בָּרָא or ברא) or how it sounds (bara). English finds the words the Berean translates that way, most used first.'],
  lxx: ['Greek or English', 'Search the Greek Old Testament in English (create), Greek (κτίζω) or how it sounds (ktizo).'],
};
// The page's look per language: Greek NT and the Septuagint share the blue
// Greek page, Hebrew has its own brown one (data-lang on #wlPage).
const WL_LAYER_LOOK = {
  'nt-greek': { lang: 'greek', kicker: 'New Testament', title: 'Greek', sub: 'Word Library', what: 'Greek' },
  hebrew: { lang: 'hebrew', kicker: 'Old Testament', title: 'Hebrew', sub: 'Word Library', what: 'Hebrew' },
  lxx: { lang: 'greek', kicker: 'Greek Old Testament', title: 'Septuagint', sub: 'Word Library', what: 'Septuagint Greek' },
};
const WL_TAB_ICON = { 'nt-greek': '<span class="wl-tab-glyph">α</span>', hebrew: '<span class="wl-tab-glyph wl-tab-heb">א</span>', lxx: '<span class="material-symbols-outlined">menu_book</span>' };
function _wlRenderLayerUi() {
  const look = WL_LAYER_LOOK[_wlLibraryLayer] || WL_LAYER_LOOK['nt-greek'];
  const page = document.getElementById('wlPage');
  if (page) page.dataset.lang = look.lang;
  document.documentElement.classList.toggle('wl-heb', look.lang === 'hebrew');
  const pills = document.getElementById('wlLayerPills');
  if (pills) pills.innerHTML = WL_LAYERS.map(([k, label]) =>
    `<button type="button" class="${k === _wlLibraryLayer ? 'on' : ''}" aria-pressed="${k === _wlLibraryLayer}" onclick="wlSetLayer('${k}')">${WL_TAB_ICON[k]}<span>${label}</span></button>`).join('');
  const hero = document.getElementById('wlHeroTitle');
  if (hero) hero.innerHTML = `<div class="wl-hero-kicker"><span>${look.kicker}</span></div>
    <div class="wl-hero-big wl-hero-en${look.title.length > 7 ? ' wl-hero-long' : ''}">${look.title}</div>
    <div class="wl-hero-sub"><span>${look.sub}</span></div>`;
  const t = WL_LAYER_TEXT[_wlLibraryLayer] || WL_LAYER_TEXT['nt-greek'];
  const input = document.getElementById('wlSearchInput');
  if (input) input.placeholder = t[0];
  // The letter keyboard follows the language: α for Greek, א for Hebrew.
  const heb = _wlLibraryLayer === 'hebrew';
  const kbdBtn = document.getElementById('wlKbdToggleBtn');
  if (kbdBtn) {
    kbdBtn.innerHTML = `<span class="wl-kbd-icon${heb ? ' wl-kbd-heb' : ''}">${heb ? 'א' : 'α'}</span>`;
    kbdBtn.title = kbdBtn.ariaLabel = heb ? 'Hebrew keyboard' : 'Greek keyboard';
  }
  _buildWlKeyboard();
  _wlRenderHome();
  return t[1];
}

// ── Library home: tools and Random Word ──────────────────────────────────────
function _wlRenderHome() {
  const home = document.getElementById('wlHome');
  if (!home) return;
  const heb = _wlLibraryLayer === 'hebrew';
  const look = WL_LAYER_LOOK[_wlLibraryLayer] || WL_LAYER_LOOK['nt-greek'];
  const icon = k => { const u = `url('assets/word-library/icon-${heb ? '' : 'g-'}${k}.webp')`; return `<span class="wl-tool-ic"><span class="wl-tool-mask" style="-webkit-mask-image:${u};mask-image:${u}"></span></span>`; };
  const tools = [
    ['wlShowBrowse()', icon('browse'), heb ? 'Browse<br>א–ת' : 'Browse<br>Α–Ω'],
    ['wlOpenSaved()', icon('saved'), 'Saved<br>Words'],
    ['wlShowRecent()', icon('recent'), 'Recent<br>Searches'],
  ];
  tools.push(['wlShowOptions()', '<span class="wl-tool-ic"><span class="material-symbols-outlined">tune</span></span>', 'Search<br>Options']);
  home.innerHTML = `<div class="wl-tools" style="--n:${tools.length}">${tools.map(([fn, ic, label]) =>
    `<button type="button" class="wl-tool" onclick="${fn}">${ic}<span class="wl-tool-l">${label}</span></button>`).join('')}</div>
  <button type="button" class="wl-random" onclick="wlRandomWord()">
    <img class="wl-random-art" src="assets/word-library/${heb ? 'hebrew' : 'greek'}-book.webp" alt="" aria-hidden="true">
    <span class="wl-random-text"><b>Random Word</b><small>Discover a ${look.what} word to study</small></span>
    <span class="wl-random-go"><span class="material-symbols-outlined">shuffle</span></span>
  </button>
  <p class="wl-home-hint">${_escapeRhemaAttr((WL_LAYER_TEXT[_wlLibraryLayer] || WL_LAYER_TEXT['nt-greek'])[1])}</p>`;
}
// Show the home (empty search) or the results area.
function _wlShowView(results) {
  document.getElementById('wlHome')?.classList.toggle('hidden', !!results);
  document.getElementById('wlResults')?.classList.toggle('hidden', !results);
}
function _wlSubviewHead(title) {
  return `<div class="wl-subhead"><button type="button" class="wl-subback" onclick="wlGoHome()"><span class="material-symbols-outlined">arrow_back_ios_new</span>Library</button><h3>${title}</h3></div>`;
}
function wlGoHome() {
  const input = document.getElementById('wlSearchInput');
  if (input) input.value = '';
  _wlSavedQuery = '';
  _wlShowView(false);
  document.getElementById('wlScroll')?.scrollTo({ top: 0 });
}
function wlSearchNow() {
  const input = document.getElementById('wlSearchInput');
  if (!input) return;
  clearTimeout(_wlSearchTimer);
  _wlSavedQuery = input.value;
  _wlDoSearch(input.value);
  input.blur();
}
// Tapping the search box: open the phone keyboard without the page moving.
// The browser's own focus scrolls the page to "show" the box (it's already in
// view), so focus it ourselves without scrolling, and hold the page where it
// was while the keyboard slides up.
function wlFocusStill(ev) {
  const input = ev.currentTarget;
  if (!input || input.readOnly || document.activeElement === input) return;
  ev.preventDefault();
  const sc = document.getElementById('wlScroll');
  const top = sc ? sc.scrollTop : 0;
  input.focus({ preventScroll: true });
  const until = Date.now() + 800;
  (function hold() {
    if (sc && sc.scrollTop !== top) sc.scrollTop = top;
    if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
    if (Date.now() < until && document.activeElement === input) requestAnimationFrame(hold);
  })();
}
function wlOpenSaved() {
  closeWordLibrary();
  setTimeout(() => openStudyTool('wordlog'), 220);
}
async function _wlReady() {
  if (_wlLexiconReady(_wlLibraryLayer)) return true;
  await wlSetLayer(_wlLibraryLayer, { search: false });
  return _wlLexiconReady(_wlLibraryLayer);
}

// Browse: every word in the dictionary by its first letter, in alphabet order.
const WL_GREEK_LETTERS = 'αβγδεζηθικλμνξοπρστυφχψω'.split('');
const WL_HEB_LETTERS = 'אבגדהוזחטיכלמנסעפצקרשת'.split('');
let _wlBrowseLetter = {};
function _wlFirstLetter(e) {
  return _wlLibraryLayer === 'hebrew' ? e.lemmaHeb.charAt(0) : e.lemmaStripped.replace(/[^α-ω]/g, '').charAt(0);
}
async function wlShowBrowse(letter) {
  if (!(await _wlReady())) return;
  _buildWlIndex();
  const heb = _wlLibraryLayer === 'hebrew';
  const letters = heb ? WL_HEB_LETTERS : WL_GREEK_LETTERS;
  const cur = letter || _wlBrowseLetter[_wlLibraryLayer] || letters[0];
  _wlBrowseLetter[_wlLibraryLayer] = cur;
  const counts = {};
  for (const e of _wlIndex) { const l = _wlFirstLetter(e); counts[l] = (counts[l] || 0) + 1; }
  const key = e => heb ? e.lemmaHeb : e.lemmaStripped;
  const words = _wlIndex.filter(e => _wlFirstLetter(e) === cur)
    .sort((a, b) => key(a).localeCompare(key(b), heb ? 'he' : 'el') || (b.occ || 0) - (a.occ || 0));
  const results = document.getElementById('wlResults');
  if (!results) return;
  results.innerHTML = _wlSubviewHead(heb ? 'Browse א–ת' : 'Browse Α–Ω') +
    `<div class="wl-letters${heb ? ' wl-letters-heb' : ''}" role="group" aria-label="First letter">${letters.map(l =>
      `<button type="button" class="${l === cur ? 'on' : ''}" ${counts[l] ? '' : 'disabled'} onclick="wlShowBrowse('${l}')">${heb ? l : l.toUpperCase()}</button>`).join('')}</div>
    <div class="wl-section-label">${words.length.toLocaleString()} word${words.length === 1 ? '' : 's'} starting with ${heb ? cur : cur.toUpperCase()}</div>` +
    words.map((e, i) => _wlLexRow(e, i)).join('');
  _wlShowView(true);
}
function _wlLexRow(e, i) {
  // English search: how the Berean translates it ("love" 113×, "beloved" 1×).
  const why = e.why?.length ? `<span class="wl-result-why">Translated ${e.why.map(([p, n]) => `“${_escapeRhemaAttr(p)}” ${n}×`).join(', ')}</span>` : '';
  return `<div class="wl-result-item${why ? ' has-why' : ''}" style="--i:${Math.min(i, 14)}" onclick="openWlWordDetail(${e.strongs},null)">
    <span class="wl-result-lemma${_wlLibraryLayer === 'hebrew' ? ' rhema-hebrew-text' : ''}">${e.lemma}</span>
    <span class="wl-result-translit">${e.translit}</span>
    <span class="wl-result-brief">${e.brief}</span>
    ${e.occ ? `<span class="wl-result-count">${e.occ}×</span>` : ''}
    ${why}
  </div>`;
}

// Recent searches: kept on this device, per language.
const WL_RECENT_KEY = 'wlRecentSearches';
function _wlRecentAll() { try { return JSON.parse(localStorage.getItem(WL_RECENT_KEY) || '{}') || {}; } catch { return {}; } }
function _wlRecentRemember(q) {
  q = String(q || '').trim().slice(0, 60);
  if (!q) return;
  const all = _wlRecentAll();
  const list = (all[_wlLibraryLayer] || []).filter(x => x !== q);
  all[_wlLibraryLayer] = [q, ...list].slice(0, 15);
  try { localStorage.setItem(WL_RECENT_KEY, JSON.stringify(all)); } catch {}
}
function wlShowRecent() {
  const list = _wlRecentAll()[_wlLibraryLayer] || [];
  const results = document.getElementById('wlResults');
  if (!results) return;
  const e = _escapeRhemaAttr;
  results.innerHTML = _wlSubviewHead('Recent Searches') + (list.length
    ? list.map((q, i) => `<button type="button" class="wl-recent-row" style="--i:${Math.min(i, 14)}" onclick="wlUseRecent(${i})"><span class="material-symbols-outlined">history</span><span class="wl-recent-q" dir="auto">${e(q)}</span><span class="material-symbols-outlined wl-recent-go">north_west</span></button>`).join('') +
      `<button type="button" class="wl-recent-clear" onclick="wlClearRecent()">Clear recent searches</button>`
    : `<p class="wl-hint">Words you search for and open show up here, so you can find them again.</p>`);
  _wlShowView(true);
}
function wlUseRecent(i) {
  const q = (_wlRecentAll()[_wlLibraryLayer] || [])[i];
  const input = document.getElementById('wlSearchInput');
  if (!q || !input) return;
  input.value = q;
  _wlSavedQuery = q;
  _wlDoSearch(q);
}
function wlClearRecent() {
  const all = _wlRecentAll();
  delete all[_wlLibraryLayer];
  try { localStorage.setItem(WL_RECENT_KEY, JSON.stringify(all)); } catch {}
  wlShowRecent();
}

// Search options: the letter keyboard and how searching works.
function wlShowOptions() {
  const results = document.getElementById('wlResults');
  if (!results) return;
  const heb = _wlLibraryLayer === 'hebrew';
  results.innerHTML = _wlSubviewHead('Search Options') + `
    <button type="button" class="wl-opt-row" onclick="toggleWlKeyboard();wlShowOptions()">
      <span class="wl-opt-ic wl-kbd-icon${heb ? ' wl-kbd-heb' : ''}">${heb ? 'א' : 'α'}</span>
      <span class="wl-opt-t"><b>${heb ? 'Hebrew' : 'Greek'} letter keyboard</b><small>${heb ? 'Type a Hebrew word, like אהב, without changing your phone’s settings. Vowel marks aren’t needed.' : 'Type an exact form, like ἀγαπῶμεν, without changing your phone’s settings.'}</small></span>
      <span class="wl-switch${_wlKbdVisible ? ' on' : ''}" aria-hidden="true"></span>
    </button>
    <button type="button" class="wl-opt-row" onclick="wlPaste()">
      <span class="wl-opt-ic material-symbols-outlined">content_paste</span>
      <span class="wl-opt-t"><b>Paste a word</b><small>Search a word copied from somewhere else.</small></span>
    </button>
    <button type="button" class="wl-opt-row" onclick="openWlInfoModal()">
      <span class="wl-opt-ic material-symbols-outlined">help</span>
      <span class="wl-opt-t"><b>How searching works</b><small>${heb ? 'Hebrew, how it sounds' : 'Greek, transliteration'}, English meanings and exact forms.</small></span>
    </button>`;
  _wlShowView(true);
}

// Random Word: any word used at least five times, so it's one worth studying.
async function wlRandomWord() {
  if (!(await _wlReady())) return;
  _buildWlIndex();
  const pool = _wlIndex.filter(e => (e.occ || 0) >= 5);
  const pick = (pool.length ? pool : _wlIndex)[Math.floor(Math.random() * (pool.length || _wlIndex.length))];
  if (pick) openWlWordDetail(pick.strongs, null);
}
let _wlLayerLoading = null;
function _wlLexiconReady(layer) {
  const lex = getCurrentRhemaLexicon(layer);
  if (!lex) return false;
  for (const k in lex) return true; // has at least one entry
  return false;
}
async function wlSetLayer(layer, { search = true } = {}) {
  if (!WL_LAYER_TEXT[layer]) return;
  const files = layer === 'hebrew' ? ['rhema-hebrew-lexicon.js', 'rhema-ot-hebrew.js']
    : layer === 'lxx' ? ['rhema-lexicon.js', 'rhema-lxx.js'] : ['rhema-lexicon.js', 'rhema-nt.js'];
  const changed = layer !== _wlLibraryLayer;
  _wlLibraryLayer = layer;
  _wlIndex = null;
  const hint = _wlRenderLayerUi();
  const results = document.getElementById('wlResults');
  const missing = files.filter(f => !_rhemaDataFileLoaded(f));
  if (missing.length) {
    if (results) { results.innerHTML = '<p class="wl-hint">Loading words…</p>'; _wlShowView(true); }
    const token = _wlLayerLoading = Symbol(layer);
    try { await Promise.all(missing.map(f => _rhemaLoadDataFile(f))); } catch (e) {}
    if (_wlLayerLoading !== token) return;
  }
  const q = document.getElementById('wlSearchInput')?.value || '';
  if (search && q.trim()) _wlDoSearch(q);
  else if (changed || missing.length) _wlShowView(false);
}
async function wlPaste() {
  const input = document.getElementById('wlSearchInput');
  if (!input) return;
  try {
    const text = (await navigator.clipboard.readText() || '').trim().slice(0, 60);
    if (!text) return;
    input.value = text;
    wlOnSearch(text);
  } catch (e) {
    if (typeof _showStudyToast === 'function') _showStudyToast('Press and hold the search box, then tap Paste');
    input.focus();
  }
}

function openWordLibrary() {
  _desktopCollapseNav();
  _wlLibraryLayer = getCurrentOriginalLanguageLayer();
  if (!getCurrentRhemaLexicon(_wlLibraryLayer)) { _showStudyToast('Word data not loaded yet.'); return; }
  _wlOpen = true;
  _wlSelectedForm = null;
  _wlOpenedDetail = false;
  const overlay = document.getElementById('wordLibraryOverlay');
  if (!overlay) return;
  overlay.classList.remove('hidden');
  requestAnimationFrame(() => overlay.classList.add('open'));
  document.documentElement.classList.add('wl-open');
  const input = document.getElementById('wlSearchInput');
  if (input) {
    input.value = _wlSavedQuery || '';
    input.readOnly = _wlKbdVisible;
    // No automatic focus: the page opens on its tools, not the phone keyboard.
  }
  _wlRenderLayerUi();
  _wlShowView(false);
  // Build keyboard if needed
  _buildWlKeyboard();
  // Make sure this language's words are loaded (e.g. Hebrew opened from the NT).
  wlSetLayer(_wlLibraryLayer, { search: !!_wlSavedQuery });
}

function closeWordLibrary() {
  _wlOpen = false;
  if (!_wlOpenedDetail) _wlSavedQuery = '';
  const overlay = document.getElementById('wordLibraryOverlay');
  if (!overlay) return;
  overlay.classList.remove('open');
  document.documentElement.classList.remove('wl-open');
  setTimeout(() => overlay.classList.add('hidden'), 400);
}

function _buildWlKeyboard() {
  const kbd = document.getElementById('wlGreekKeyboard');
  if (!kbd) return;
  // Greek or Hebrew letters, in alphabet order (Hebrew reads right to left).
  const lang = _wlLibraryLayer === 'hebrew' ? 'hebrew' : 'greek';
  if (kbd._built === lang) return;
  kbd._built = lang;
  const letters = lang === 'hebrew' ? WL_HEB_LETTERS : WL_GREEK_LETTERS;
  kbd.classList.toggle('wl-keyboard-heb', lang === 'hebrew');
  kbd.setAttribute('aria-label', lang === 'hebrew' ? 'Hebrew letters' : 'Greek letters');
  kbd.innerHTML = letters.map(l => `<button type="button" class="wl-key" onclick="wlKbdInput('${l}')">${l}</button>`).join('') +
    `<button type="button" class="wl-key-bs" onclick="wlKbdBackspace()" aria-label="Delete"><span class="material-symbols-outlined">backspace</span></button>`;
}

function toggleWlKeyboard() {
  _wlKbdVisible = !_wlKbdVisible;
  document.getElementById('wlGreekKeyboard')?.classList.toggle('hidden', !_wlKbdVisible);
  document.getElementById('wlKbdToggleBtn')?.classList.toggle('active', _wlKbdVisible);
  const input = document.getElementById('wlSearchInput');
  if (input) {
    input.readOnly = _wlKbdVisible;
    if (_wlKbdVisible) input.blur();
    else input.focus();
  }
}

function isWlGreekKeyboardActive() {
  return _wlKbdVisible;
}

function wlKbdInput(char) {
  const input = document.getElementById('wlSearchInput');
  if (!input) return;
  input.value += char;
  wlOnSearch(input.value);
  input.blur();
}

function wlKbdBackspace() {
  const input = document.getElementById('wlSearchInput');
  if (!input) return;
  input.value = input.value.slice(0, -1);
  wlOnSearch(input.value);
  input.blur();
}

// ── Workspace Greek keyboard ──────────────────────────────────────────────────

let _wsKbdVisible = false;

function _buildWsKeyboard() {
  const kbd = document.getElementById('wsGreekKeyboard');
  if (!kbd || kbd._built) return;
  kbd._built = true;
  const letters = ['α','β','γ','δ','ε','ζ','η','θ','ι','κ','λ','μ','ν','ξ','ο','π','ρ','σ','τ','υ','φ','χ','ψ','ω'];
  kbd.innerHTML = letters.map(l => `<button class="wl-key" onclick="wsKbdInput('${l}')">${l}</button>`).join('') +
    `<button class="wl-key-bs" onclick="wsKbdBackspace()">⌫ del</button>`;
}

function toggleWsKeyboard() {
  _wsKbdVisible = !_wsKbdVisible;
  document.getElementById('wsGreekKeyboard')?.classList.toggle('hidden', !_wsKbdVisible);
  document.getElementById('wsKbdToggleBtn')?.classList.toggle('active', _wsKbdVisible);
  const input = document.getElementById('ssNoteInput');
  if (input) {
    input.readOnly = _wsKbdVisible;
    if (_wsKbdVisible) input.blur();
    else input.focus();
  }
}

function isWsGreekKeyboardActive() {
  return _wsKbdVisible;
}

function wsKbdInput(char) {
  const input = document.getElementById('ssNoteInput');
  if (!input) return;
  input.value += char;
  input.style.height = 'auto';
  input.style.height = input.scrollHeight + 'px';
  input.blur();
}

function wsKbdBackspace() {
  const input = document.getElementById('ssNoteInput');
  if (!input) return;
  input.value = input.value.slice(0, -1);
  input.style.height = 'auto';
  input.style.height = input.scrollHeight + 'px';
  input.blur();
}

function openWlInfoModal() {
  document.getElementById('wlInfoModal')?.classList.add('open');
}

function closeWlInfoModal() {
  document.getElementById('wlInfoModal')?.classList.remove('open');
}

let _wlSearchTimer = null;
function wlOnSearch(q) {
  _wlSavedQuery = q || '';
  clearTimeout(_wlSearchTimer);
  _wlSearchTimer = setTimeout(() => _wlDoSearch(q), 120);
}

function _wlFormLabel(strongs, surface) {
  const morph = _findMorphForSurface(strongs, surface);
  if (_wlLibraryLayer === 'hebrew') {
    const p = _rhemaParseHebCode(_rhemaOshbToBereanCode(morph), morph);
    const form = p.core.rows.find(r => r.label === 'Form')?.value;
    const front = p.prefixes.map(x => x.say).join(' + ');
    return [front && `${front} +`, p.core.label, form && p.core.kind === 'verb' ? form : ''].filter(Boolean).join(' ') || 'Hebrew form';
  }
  const rows = decodeMorph(morph);
  const caseRow = rows.find(r => r.label === 'Case');
  if (caseRow?.value) return caseRow.value;
  const moodRow = rows.find(r => r.label === 'Mood');
  if (moodRow?.value) return moodRow.value;
  const formRow = rows.find(r => r.label === 'Form');
  if (formRow?.value) return formRow.value;
  const posRow = rows.find(r => r.label === 'Part of Speech');
  return posRow?.value || 'Form';
}

function _wlDoSearch(q) {
  const results = document.getElementById('wlResults');
  if (!results) return;
  const query = q.trim();
  if (!query) { _wlShowView(false); return; }
  _wlShowView(true);
  // Hebrew letters → Hebrew library; Greek letters while on Hebrew → Greek.
  if (/[\u05D0-\u05EA]/.test(query) && _wlLibraryLayer !== 'hebrew') { wlSetLayer('hebrew'); return; }
  if (/[\u0370-\u03ff\u1f00-\u1fff]/.test(query) && _wlLibraryLayer === 'hebrew') { wlSetLayer('nt-greek'); return; }
  if (!_wlLexiconReady(_wlLibraryLayer)) { wlSetLayer(_wlLibraryLayer); return; }
  const lexEntries = _wlSearchLexicon(query, 40);
  const formEntries = _wlScanNTForm(query);

  let html = '';
  let _i = 0;
  if (formEntries.length) {
    const where = _wlLibraryLayer === 'hebrew' ? 'in the Hebrew OT' : _wlLibraryLayer === 'lxx' ? 'in the Septuagint' : 'in NT';
    html += `<div class="wl-section-label">Exact Forms ${where}</div>`;
    html += formEntries.map(f => {
      // The dictionary for this language (Hebrew words looked up in Hebrew).
      const lex = getCurrentRhemaLexicon(_wlLibraryLayer)[f.strongs] || {};
      const formLabel = _wlFormLabel(f.strongs, f.surface);
      const isHeb = _wlLibraryLayer === 'hebrew';
      return `<div class="wl-result-item wl-result-form" style="--i:${Math.min(_i++, 14)}" onclick="openWlWordDetail(${f.strongs},'${f.surface.replace(/'/g,"\\'")}')">
        <span class="wl-result-lemma${isHeb ? ' rhema-hebrew-text' : ''}">${isHeb ? _rhemaDisplaySurface(f.surface) : f.surface}</span>
        <span class="wl-result-translit">${isHeb ? (lex.lemma ? `from ${lex.lemma}` : '') : (lex.translit || '')}</span>
        <span class="wl-result-brief">${(lex.brief||'').split(',')[0].trim()}</span>
        <span class="wl-result-form-tag">Form: ${formLabel}</span>
        <span class="wl-result-count">${f.count}×</span>
      </div>`;
    }).join('');
  }
  if (lexEntries.length) {
    if (_wlLastCorrected && !formEntries.length) html += `<p class="wl-corrected">Showing results for <b>${_escapeRhemaAttr(_wlLastCorrected)}</b></p>`;
    html += `<div class="wl-section-label">${lexEntries.some(e => e.why) ? 'Best matches' : 'Lexical Forms'}</div>`;
    html += lexEntries.map(e => _wlLexRow(e, _i++)).join('');
  }
  if (!html) html = `<p class="wl-hint">No results for "${query.replace(/</g,'&lt;')}".<br>Try another word, or search in ${_wlLibraryLayer === 'hebrew' ? 'Hebrew' : 'Greek'}.</p>`;
  results.innerHTML = html;
}

function openWlWordDetail(strongs, formSurface) {
  _wlSavedQuery = document.getElementById('wlSearchInput')?.value || _wlSavedQuery || '';
  _wlRecentRemember(_wlSavedQuery);
  _wlOpenedDetail = true;
  _wlSelectedForm = formSurface || null;
  window._rhemaWordCtx = null; // opened from the library, not from a verse
  const layer = _wlLibraryLayer || getCurrentOriginalLanguageLayer();
  const lex = getCurrentRhemaLexicon(layer)[strongs] || {};
  document.getElementById('rhemaWlBackBtn')?.classList.add('hidden');
  if (!lex.lemma) return;
  const surface = formSurface || lex.lemma;
  const morph = formSurface ? _findMorphForSurface(strongs, formSurface) : _findAnyMorphForStrongs(strongs);
  _rhemaActiveWord = [surface, strongs, morph];
  _rhemaActiveWordLayer = layer;
  // Populate the standard rhema word sheet
  document.getElementById('rhemaSheetSurface').textContent = _rhemaDisplaySurface(surface);
  document.getElementById('rhemaSheetStrongs').textContent = (layer === 'hebrew' ? 'H' : 'G') + strongs;
  document.getElementById('rhemaSheetLemma').textContent   = lex.lemma ? `${lex.lemma}  (${lex.translit || lex.pronounce || ''})` : '';
  // Save-to-study is retired; the header bookmark saves to the Word Log.
  document.getElementById('rhemaSaveToStudyBtn')?.classList.add('hidden');
  // Show definition tab
  showRhemaTab('definition', _rhemaActiveWord);
  _rhemaBackBtn('search', 'Back to search');
  const sheet = document.getElementById('rhemaSheet');
  sheet?.classList.add('open');
  document.getElementById('rhemaSheetBackdrop')?.classList.add('visible');
  closeWordLibrary();
}

function returnToWordLibrarySearch() {
  if (_rhemaHebReturn) { rhemaReturnToHebrewWord(); return; } // came here from a Hebrew word's Greek link
  closeRhemaSheet();
  document.getElementById('rhemaWlBackBtn')?.classList.add('hidden');
  _wlOpenedDetail = false;
  openWordLibrary();
}

function _findMorphForSurface(strongs, surface) {
  const norm = _stripGreekAccents(surface).toLowerCase();
  const texts = _wlOpen ? _wlTextForLayer() : _rhemaText();
  if (!texts) return '';
  const books = _wlOpen ? _wlBooksForLayer() : _rhemaBookOrder();
  for (const book of books) {
    const bdata = texts[book] || {};
    for (const ch of Object.keys(bdata)) {
      for (const v of Object.keys(bdata[ch])) {
        for (const word of (bdata[ch][v] || [])) {
          if (String(word[1]) === String(strongs) && _stripGreekAccents(word[0]).toLowerCase() === norm) return word[2] || '';
        }
      }
    }
  }
  return '';
}

function _findAnyMorphForStrongs(strongs) {
  const texts = _wlOpen ? _wlTextForLayer() : _rhemaText();
  if (!texts) return '';
  const books = _wlOpen ? _wlBooksForLayer() : _rhemaBookOrder();
  for (const book of books) {
    const bdata = texts[book] || {};
    for (const ch of Object.keys(bdata)) {
      for (const v of Object.keys(bdata[ch])) {
        for (const word of (bdata[ch][v] || [])) {
          if (String(word[1]) === String(strongs) && word[2]) return word[2];
        }
      }
    }
  }
  return '';
}

// Saved Verses
function switchStudyVerseTab(type = 'saved') {
  _sandboxVerseTab = type === 'structured' ? 'structured' : 'saved';
  document.querySelectorAll('.ss-subtab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.verseTab === _sandboxVerseTab);
  });
  document.getElementById('ssSavedVersesPane')?.classList.toggle('active', _sandboxVerseTab === 'saved');
  document.getElementById('ssStructuredVersesPane')?.classList.toggle('active', _sandboxVerseTab === 'structured');
}

function _renderSandboxVerses(verses) {
  const list = document.getElementById('ssVersesList');
  if (!list) return;
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!verses.length) { list.innerHTML = ''; return; }
  list.innerHTML = verses.map(v => {
    const label = `${v.bookName || v.book} ${v.chapter}:${v.verse}`;
    const canDel = v.savedByUid === uid || _activeSandboxStudy?.creatorUid === uid;
    return `<div class="ss-verse-item">
      <button class="ss-verse-ref" onclick="jumpToRhemaFromStudy('${v.book}','${v.chapter}','${v.verse}')">${label}</button>
      ${canDel ? `<button class="ss-verse-del" onclick="deleteSandboxVerse('${v.id}')"><span class="material-symbols-outlined">close</span></button>` : ''}
    </div>`;
  }).join('');
}

async function deleteSandboxVerse(verseId) {
  if (!_activeSandboxStudy) return;
  await window.Studies.deleteVerse(_activeSandboxStudy.id, verseId);
}

function _renderSandboxStructures(structures = []) {
  const list = document.getElementById('ssStructuresList');
  if (!list) return;
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!structures.length) {
    list.innerHTML = '';
    return;
  }
  list.innerHTML = structures.map(s => {
    const ref = s.referenceStart === s.referenceEnd ? s.referenceStart : `${s.referenceStart || ''} - ${s.referenceEnd || ''}`;
    const canDel = s.savedByUid === uid || _activeSandboxStudy?.creatorUid === uid;
    return `<div class="ss-verse-item ss-structure-item">
      <button class="ss-verse-ref" onclick="openStudyStructure('${s.id}')">
        <span class="ss-structure-title">${s.name || ref || 'Structured Verse'}</span>
        <span class="ss-structure-meta">${s.name ? ref : ''}${s.bibleVersion ? (s.name ? ' · ' : '') + s.bibleVersion : ''}</span>
      </button>
      ${canDel ? `<button class="ss-verse-del" onclick="deleteStudyStructure('${s.id}')"><span class="material-symbols-outlined">close</span></button>` : ''}
    </div>`;
  }).join('');
}

function openStudyStructure(structureId) {
  if (!_activeSandboxStudy) return;
  const data = _sandboxStructuresCache.find(s => s.id === structureId);
  if (!data || typeof openVSStructureFromData !== 'function') return;
  openVSStructureFromData(data, {
    studyId: _activeSandboxStudy.id,
    structureId,
    studyOnly: true,
    returnToStudy: true
  });
}

function openStudyStructurePicker() {
  if (!_activeSandboxStudy || typeof openVSStructurePicker !== 'function') return;
  // Only the translation follows the reader; the reference is chosen with the
  // phrasing tool's own reference selector.
  openVSStructurePicker({
    studyId: _activeSandboxStudy.id,
    returnToStudy: true,
    translation: (typeof _rhemaReaderVersion === 'function') ? _rhemaReaderVersion() : undefined
  });
}

async function deleteStudyStructure(structureId) {
  if (!_activeSandboxStudy) return;
  await window.Studies.deleteStructure?.(_activeSandboxStudy.id, structureId);
}

// Opens Rhema to a saved verse (in study mode)
function jumpToRhemaFromStudy(book, chapter, verse) {
  if (!_activeSandboxStudy) return;
  // The reader's own study: close the tool and go to the verse in the reader.
  if (!_studySandboxId && document.getElementById('rhemaModal')?.classList.contains('open')) {
    if (document.getElementById('studySandbox')?.classList.contains('tool-host')) closeStudyToolHost();
    _rhemaIntroMode = false;
    _rhemaBook = book; _rhemaChapter = String(chapter); _rhemaVerse = String(verse || 1);
    _rhemaFullChapter = true;
    _rhemaVerseFocus = false;
    _rhemaHighlightStrongs = null;
    syncRhemaPicker?.();
    renderRhemaVerse();
    requestAnimationFrame(() => requestAnimationFrame(() => _rhemaScrollVerseToTop(_rhemaVerse, { smooth: false })));
    return;
  }
  _studySandboxId = _activeSandboxStudy.id;
  _studySandboxRhemaReturn = true;
  // Stash current modes before overriding for study context
  if (!_studySandboxMainRhemaPos) {
    _studySandboxMainRhemaPos = {
      book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse,
      syntaxMode: _rhemaSyntaxMode, showEnglish: _rhemaShowEnglish, greekOnly: _rhemaGreekOnly
    };
  }
  _rhemaBook = book; _rhemaChapter = chapter; _rhemaVerse = verse;
  _rhemaSyntaxMode = false; _rhemaShowEnglish = false; _rhemaGreekOnly = false;
  document.getElementById('rhemaSaveToStudyBtn')?.classList.remove('hidden');
  // Switch sandbox tab indicator to Rhema without resetting position
  _sandboxTab = 'rhema';
  document.querySelectorAll('#studyTabBar .ss-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === 'rhema'));
  showRhema();
}

// Word Log
function _renderSandboxWordLog(words) {
  _rhemaSyncSaveWordBtn();
  // Old device-only saved meanings move into the reader's own Word Log.
  if (!_studySandboxId && typeof _rhemaStudyId === 'function') _rhemaMoveSavedMeanings(_rhemaStudyId());
  const list = document.getElementById('ssWordlogList');
  if (!list) return;
  if (!words.length) {
    list.innerHTML = '<p class="ss-hint">No words saved yet. Tap any word in Rhēma, then tap <b>Save</b> (the bookmark at the top of the word).</p>';
    return;
  }
  const uid = window.Auth?.getCurrentUser()?.uid;
  const e = s => _escapeRhemaAttr(String(s ?? ''));
  list.innerHTML = words.map(w => {
    const canDel = w.loggedByUid === uid || _activeSandboxStudy?.creatorUid === uid;
    const english = String(w.strongs).startsWith('en:');
    const layer = english ? 'english' : (w.layer || 'nt-greek');
    const surface = w.surface || w.lemma;
    const lemma   = w.lemma && w.lemma !== surface ? w.lemma : '';
    const num = english ? 'English' : `${layer === 'hebrew' ? 'H' : 'G'}${e(w.strongs)}`;
    const vm = String(w.verse || '').match(/^(\S+) (\d+):(\d+)$/);
    const verse = vm ? `<button type="button" class="ss-word-verse" onclick="event.stopPropagation();jumpToRhemaVerse('${e(vm[1])}','${e(vm[2])}','${e(vm[3])}','${e(w.strongs)}')"><span class="material-symbols-outlined">menu_book</span>${e(_rhemaBookName(vm[1]))} ${vm[2]}:${vm[3]}</button>` : '';
    return `<div class="ss-word-item ss-word-tappable" onclick="openSandboxWordDetail('${e(w.strongs)}','${e(layer === 'english' ? 'nt-greek' : layer)}')">
      <div class="ss-word-main">
        <span class="ss-word-surface${layer === 'hebrew' ? ' ss-word-heb' : ''}">${e(surface)}</span>
        ${lemma ? `<span class="ss-word-lemma">${e(lemma)}</span>` : ''}
        <span class="ss-word-translit">${e(w.translit)}</span>
        <span class="ss-word-strongs">${num}</span>
      </div>
      ${w.meaning ? `<p class="ss-word-meaning">${e(w.meaning)}</p>` : ''}
      ${w.definition && w.definition !== w.meaning ? `<p class="ss-word-def">${e(w.definition)}</p>` : ''}
      ${verse ? `<div class="ss-word-from"><span>Saved from</span>${verse}</div>` : ''}
      ${canDel ? `<button class="ss-word-del" aria-label="Remove" onclick="event.stopPropagation();deleteSandboxWord('${e(w.id)}')"><span class="material-symbols-outlined">close</span></button>` : ''}
    </div>`;
  }).join('');
}

async function deleteSandboxWord(wordId) {
  if (!_activeSandboxStudy) return;
  await window.Studies.deleteWordLog(_activeSandboxStudy.id, wordId);
}

function openSandboxWordDetail(strongs, layer = 'nt-greek') {
  // English entries (logged as en:<word>) have no Greek parsing — show the
  // English definition instead. Greek/Hebrew entries are unchanged.
  if (String(strongs).startsWith('en:')) {
    const we = _sandboxWordLogCache.find(x => String(x.strongs) === String(strongs));
    const word = we?.surface || we?.lemma || String(strongs).slice(3);
    if (word && typeof rhemaShowEnglishMeaning === 'function') rhemaShowEnglishMeaning(word);
    return;
  }
  const w = _sandboxWordLogCache.find(x => String(x.strongs) === String(strongs) && _rhemaIsHebrewLayer(x.layer) === _rhemaIsHebrewLayer(layer));
  const lexicon = getCurrentRhemaLexicon(layer);
  if (!w && !lexicon?.[strongs]) return;
  _ssActiveWordStrongs = String(strongs);
  _rhemaActiveWordLayer = layer;
  const lex = lexicon[strongs] || {};
  const surface = w?.surface || lex.lemma || '';
  const lemma   = lex.lemma || w?.lemma || '';
  const translit = lex.translit || w?.translit || '';
  document.getElementById('ssWdSurface').textContent = surface;
  document.getElementById('ssWdStrongs').textContent = (layer === 'hebrew' ? 'H' : 'G') + strongs;
  document.getElementById('ssWdLemma').textContent = lemma ? `${lemma}  (${translit})` : '';
  document.querySelectorAll('#ssWordDetailSheet .rhema-tab').forEach(b => b.classList.remove('active'));
  document.getElementById('ssWdTabDef')?.classList.add('active');
  _wlSelectedForm = null;
  const content = document.getElementById('ssWdContent');
  if (content) content.innerHTML = renderRhemaDefinition(strongs);
  document.getElementById('ssWordDetailSheet')?.classList.add('open');
  document.getElementById('ssWordDetailBackdrop')?.classList.add('visible');
}

function showSandboxWordTab(tab) {
  const s = _ssActiveWordStrongs;
  if (!s) return;
  const layer = _rhemaActiveWordLayer || 'nt-greek';
  const tabIdMap = { definition: 'ssWdTabDef', parsing: 'ssWdTabParse', occurrences: 'ssWdTabOcc' };
  document.querySelectorAll('#ssWordDetailSheet .rhema-tab').forEach(b =>
    b.classList.toggle('active', b.id === tabIdMap[tab]));
  const content = document.getElementById('ssWdContent');
  if (!content) return;
  if (tab === 'definition') {
    content.innerHTML = renderRhemaDefinition(s, '', layer);
  } else if (tab === 'parsing') {
    const w = _sandboxWordLogCache.find(x => String(x.strongs) === String(s) && (x.layer || 'nt-greek') === layer);
    const surface = w?.surface || (getCurrentRhemaLexicon(layer)?.[s]?.lemma) || '';
    const morph = _findMorphForSurface(s, surface);
    content.innerHTML = renderRhemaParsing(surface, s, morph, w?.lemma, layer);
  } else {
    content.innerHTML = renderRhemaOccurrences(s, layer);
  }
}

function closeSandboxWordDetail() {
  document.getElementById('ssWordDetailSheet')?.classList.remove('open');
  document.getElementById('ssWordDetailBackdrop')?.classList.remove('visible');
  _ssActiveWordStrongs = null;
  _rhemaActiveWordLayer = null;
}

// Rhema tab in sandbox
function _updateSandboxRhemaPreview() {
  const study = _activeSandboxStudy;
  if (!study) return;
  const uid = window.Auth?.getCurrentUser()?.uid;
  const pos = uid && (study.rhemaPositions || {})[uid];
  const posText = document.getElementById('ssRhemaPositionText');
  if (posText) {
    posText.textContent = pos
      ? `${_rhemaBookName(pos.book)} ${pos.chapter}:${pos.verse}`
      : 'Open the English reader to begin';
  }
}

function openSandboxRhema() {
  if (!_activeSandboxStudy) return;
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const modal = document.getElementById('rhemaModal');
  if (_studySandboxId === _activeSandboxStudy.id && modal?.classList.contains('open')) {
    _studySandboxRhemaReturn = true;
    document.getElementById('rhemaSaveToStudyBtn')?.classList.remove('hidden');
    document.querySelector('.rhema-sandbox-arrows')?.classList.toggle(
      'visible',
      !document.getElementById('rhemaVerseSheet')?.classList.contains('open')
    );
    return;
  }
  _studySandboxId = _activeSandboxStudy.id;
  _studySandboxRhemaReturn = true;
  // Stash the main Rhema position AND modes so we can restore them when sandbox closes
  _studySandboxMainRhemaPos = {
    book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse,
    syntaxMode: _rhemaSyntaxMode, showEnglish: _rhemaShowEnglish, greekOnly: _rhemaGreekOnly
  };
  // Start study Rhema clean — no modes carry in from main
  const pos = (_activeSandboxStudy.rhemaPositions || {})[uid];
  // Start Study Rhema in English the first time. After that, respect the last
  // mode this user left inside this study.
  _rhemaSyntaxMode = !!pos?.syntaxMode;
  _rhemaShowEnglish = pos?.showEnglish !== undefined ? !!pos.showEnglish : true;
  _rhemaGreekOnly = !!pos?.greekOnly;
  _rhemaPosHighlights.clear();
  _rhemaHighlightBarOn = false;
  // Load this study's saved position (or stay wherever main Rhema was as a fallback)
  if (pos) { _rhemaBook = pos.book; _rhemaChapter = pos.chapter; _rhemaVerse = pos.verse; }
  document.getElementById('rhemaSaveToStudyBtn')?.classList.remove('hidden');
  showRhema();
}

async function saveCurrentVerseToStudy() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  const studyId = uid ? await _rhemaRequireStudy() : null;
  if (!uid || !studyId) return;
  const bookName = _rhemaBookName(_rhemaBook);
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
  const btn = document.getElementById('rhemaSaveToStudyBtn');
  if (btn) { btn.textContent = 'Saved!'; btn.disabled = true; }
  await window.Studies.saveVerse(studyId, uid, displayName, {
    book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse, bookName
  });
  setTimeout(() => {
    if (btn) {
      btn.innerHTML = '<span class="material-symbols-outlined">bookmark_add</span> Save Verse to Study';
      btn.disabled = false;
    }
  }, 1500);
}

// ── Saving a word: one button, one place ─────────────────────────────────────
// The bookmark in the word sheet's header is the only save button. It puts the
// word, the meaning it has in this verse and the verse itself in the Word Log
// (Rhēma menu → Study tools → Word Log). Tap it again to take the word out.
function _rhemaIsHebrewLayer(layer) { return layer === 'hebrew'; }
function _rhemaLoggedWord(strongs, layer) {
  const heb = _rhemaIsHebrewLayer(layer);
  return _sandboxWordLogCache.find(w => String(w.strongs) === String(strongs)
    && _rhemaIsHebrewLayer(w.layer) === heb) || null;
}
function _rhemaWordLogId(strongs, layer) {
  return (_rhemaIsHebrewLayer(layer) && !String(strongs).startsWith('en:') ? 'H' : '') + String(strongs);
}
// What the open word sheet would save.
function _rhemaSaveWordPayload() {
  const word = _rhemaActiveWord;
  if (!word) return null;
  const layer = _rhemaActiveWordLayer || getCurrentOriginalLanguageLayer();
  const strongs = String(word[1] ?? '');
  if (!/^\d+[A-Za-z]?$/.test(strongs)) return null; // LXX-only words and bare prefixes have no entry
  const lex = getCurrentRhemaLexicon(layer)[strongs] || {};
  const ctx = window._rhemaWordCtx;
  const verse = ctx && String(ctx.strongs) === strongs ? `${_rhemaBook} ${_rhemaChapter}:${_rhemaVerse}` : '';
  // Greek: the meaning the word study shows for this verse (else its core meaning).
  const here = layer !== 'hebrew' && typeof window.rhemaWordStudyHereMeaning === 'function'
    ? window.rhemaWordStudyHereMeaning(strongs) : null;
  return {
    layer, strongs,
    lemma: lex.lemma || word[0] || '',
    surface: word[0] || lex.lemma || '',
    translit: lex.translit || lex.pronounce || '',
    meaning: here?.label || lex.brief || lex.quick_def || '',
    definition: here?.definition || lex.short_def || lex.brief || lex.quick_def || lex.def || '',
    verse
  };
}
function _rhemaSyncSaveWordBtn() {
  const btn = document.getElementById('rhemaSaveWordBtn');
  if (!btn) return;
  const p = _rhemaSaveWordPayload();
  btn.classList.toggle('hidden', !p || !!window.RHEMA_MV_SLOT);
  if (!p) return;
  const on = !!_rhemaLoggedWord(p.strongs, p.layer);
  btn.classList.toggle('on', on);
  btn.setAttribute('aria-pressed', String(on));
  btn.title = on ? 'Saved in your Word Log (tap to remove)' : 'Save this word to your Word Log';
  btn.innerHTML = `<span class="material-symbols-outlined">${on ? 'bookmark_added' : 'bookmark_add'}</span><span class="rhema-save-word-l">${on ? 'Saved' : 'Save'}</span>`;
}
let _rhemaSaveWordBusy = false;
async function rhemaToggleSaveWord() {
  if (_rhemaSaveWordBusy) return;
  const p = _rhemaSaveWordPayload();
  if (!p) return;
  _rhemaSaveWordBusy = true;
  try {
    const studyId = await _rhemaRequireStudy();
    if (!studyId) return;
    const had = _rhemaLoggedWord(p.strongs, p.layer);
    const toast = (m) => typeof _showStudyToast === 'function' && _showStudyToast(m);
    if (had) {
      await window.Studies?.deleteWordLog?.(studyId, had.id || _rhemaWordLogId(p.strongs, p.layer));
      _sandboxWordLogCache = _sandboxWordLogCache.filter(w => w !== had);
      toast(`Removed “${p.lemma}” from your Word Log`);
    } else {
      const uid = window.Auth?.getCurrentUser()?.uid;
      const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
      await window.Studies?.logWord(studyId, uid, displayName, p);
      if (!_rhemaLoggedWord(p.strongs, p.layer)) _sandboxWordLogCache.push({ ...p, id: _rhemaWordLogId(p.strongs, p.layer) });
      toast(`Saved “${p.lemma}” to your Word Log`);
    }
    _rhemaSyncSaveWordBtn();
  } finally {
    _rhemaSaveWordBusy = false;
  }
}

// Meanings saved on this device before v3.0.614 move into the Word Log once,
// the first time a signed-in reader's Word Log loads.
let _rhemaSavedMeaningsMoving = false;
async function _rhemaMoveSavedMeanings(studyId) {
  if (_rhemaSavedMeaningsMoving || !studyId || _guestMode) return;
  let list = [];
  try { list = JSON.parse(localStorage.getItem('rhemaSavedMeanings') || '[]'); } catch {}
  if (!Array.isArray(list) || !list.length) return;
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (!uid) return;
  _rhemaSavedMeaningsMoving = true;
  try {
    const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
    const seen = new Set();
    for (const x of list) {
      const strongs = String(x.strongs || '');
      if (!strongs || seen.has(strongs) || _rhemaLoggedWord(strongs, 'nt-greek')) continue;
      seen.add(strongs);
      const ok = await window.Studies?.logWord(studyId, uid, displayName, {
        layer: 'nt-greek', strongs, lemma: x.lemma || '', surface: x.lemma || '', translit: x.translit || '',
        meaning: x.label || '', definition: x.definition || '', verse: x.verse || ''
      });
      if (ok === false) return; // try again next time
    }
    localStorage.setItem('rhemaSavedMeaningsMoved', JSON.stringify(list));
    localStorage.removeItem('rhemaSavedMeanings');
  } finally {
    _rhemaSavedMeaningsMoving = false;
  }
}
