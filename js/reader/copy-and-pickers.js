// Reader: copy-verses mode, the verse picker, book introductions and reference history.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Copy-verses mode: dim the chapter, tap verses to select, copy the set ──
let _rhemaCopyMode = false;
let _rhemaCopySel = new Set();

function startRhemaCopyMode() {
  closeRhemaReaderPanel();
  _rhemaCopyMode = true;
  _rhemaCopySel.clear();
  _rhemaSetChromeHidden?.(true);   // slide the pills/nav away for a calm canvas
  document.getElementById('rhemaModal')?.classList.add('rhema-copy-mode');
  document.getElementById('rhemaCopyBanner')?.classList.add('show');
  _rhemaSyncCopyUI();
}
function exitRhemaCopyMode() {
  if (!_rhemaCopyMode) return;
  _rhemaCopyMode = false;
  _rhemaCopySel.clear();
  document.getElementById('rhemaModal')?.classList.remove('rhema-copy-mode');
  document.getElementById('rhemaCopyBanner')?.classList.remove('show');
  const fab = document.getElementById('rhemaCopyFab');
  if (fab) fab.classList.remove('show', 'copied');
  const label = document.getElementById('rhemaCopyFabLabel');
  if (label) label.textContent = 'Copy';
  document.querySelectorAll('.rhema-copy-selected').forEach(el => el.classList.remove('rhema-copy-selected'));
  _rhemaSetChromeHidden?.(false);
}
function rhemaToggleCopyVerse(v) {
  v = String(v);
  if (_rhemaCopySel.has(v)) _rhemaCopySel.delete(v); else _rhemaCopySel.add(v);
  _rhemaSyncCopyUI();
}
function _rhemaSyncCopyUI() {
  document.querySelectorAll('#rhemaEnglishDisplay .rhema-chapter-block[data-verse]').forEach(el => {
    el.classList.toggle('rhema-copy-selected', _rhemaCopySel.has(el.getAttribute('data-verse')));
  });
  const n = _rhemaCopySel.size;
  const label = document.getElementById('rhemaCopyFabLabel');
  if (label) label.textContent = n <= 1 ? `Copy ${n || ''} verse`.trim() : `Copy ${n} verses`;
  document.getElementById('rhemaCopyFab')?.classList.toggle('show', n > 0);
}
// "1-3,6-7" — collapse consecutive verses into ranges, comma-separate gaps.
function _rhemaVerseRangeStr(nums) {
  const parts = [];
  let start = nums[0], prev = nums[0];
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] === prev + 1) { prev = nums[i]; continue; }
    parts.push(start === prev ? `${start}` : `${start}-${prev}`);
    start = prev = nums[i];
  }
  parts.push(start === prev ? `${start}` : `${start}-${prev}`);
  return parts.join(',');
}
function rhemaDoCopySelected() {
  const nums = [..._rhemaCopySel].map(Number).sort((a, b) => a - b);
  if (!nums.length) return;
  const vs = nums.map(String);
  const bookName = _rhemaBookName(_rhemaBook);
  const header = `${bookName} ${_rhemaChapter}:${_rhemaVerseRangeStr(nums)}`;
  const body = vs.map(v => `${v} ${_rhemaVerseTextFor(_rhemaBook, _rhemaChapter, v)}`.trim()).join('\n');
  if (!body) return;
  const text = `${header}\n${body}`.trim();
  const done = () => {
    const fab = document.getElementById('rhemaCopyFab');
    const label = document.getElementById('rhemaCopyFabLabel');
    if (fab) fab.classList.add('copied');
    if (label) label.textContent = 'Verses copied';
    setTimeout(exitRhemaCopyMode, 1000);
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => _fallbackCopy(text, done));
  else _fallbackCopy(text, done);
}

function _rhemaReaderMarksHtml(kind) {
  const wantNote = (kind === 'notes');
  const marks = Object.entries(_rhemaCurMarks())
    .filter(([, m]) => m && (wantNote ? m.note : m.color))
    .sort((a, b) => _rhemaRefSortValue(a[0]) - _rhemaRefSortValue(b[0]));
  if (!marks.length) {
    return `<div class="rrp-empty">${wantNote ? 'No notes saved yet. Long-press a verse to add one.' : 'No highlights yet. Tap a verse to highlight it.'}</div>`;
  }
  // Group the (already canonically sorted) marks by book so each book becomes
  // one labeled dropdown — easier to scan than a long flat list.
  const groups = [];
  const byBook = {};
  for (const [ref, m] of marks) {
    const p = _rhemaParseRef(ref);
    const book = p ? p.book : '?';
    if (!byBook[book]) {
      byBook[book] = { name: p ? _rhemaBookName(book) : ref, items: [] };
      groups.push(byBook[book]);
    }
    byBook[book].items.push([ref, m]);
  }
  const soleBook = groups.length === 1;
  return groups.map(g => {
    const rows = g.items.map(([ref, m]) => {
      const p = _rhemaParseRef(ref);
      const text = p ? (_rhemaEnglishText(p.book, p.chapter, p.verse) || '') : '';
      const color = m.color || m.noteColor || 'var(--secondary-color)';
      const note = m.note ? `<span class="rrp-mark-note">${_escapeRhemaAttr(m.note)}</span>` : '';
      return `<button class="rrp-mark-row" onclick="closeRhemaReaderPanel();rhemaOpenSavedMark('${_escapeRhemaAttr(ref)}')" style="--mark-color:${_escapeRhemaAttr(color)}">
        <span class="rrp-mark-dot"></span>
        <span class="rrp-mark-copy">
          <strong>${_escapeRhemaAttr(_rhemaDisplayRefFromKey(ref) || ref)}</strong>
          ${text ? `<span class="rrp-mark-text">${_escapeRhemaAttr(text)}</span>` : ''}
          ${note}
        </span>
      </button>`;
    }).join('');
    return `<div class="rrp-book-group${soleBook ? ' open' : ''}">
      <button class="rrp-book-head" onclick="rhemaToggleBookGroup(this)">
        <span class="material-symbols-outlined rrp-book-chev">expand_more</span>
        <span class="rrp-book-name">${_escapeRhemaAttr(g.name)}</span>
        <span class="rrp-book-count">${g.items.length}</span>
      </button>
      <div class="rrp-book-items">${rows}</div>
    </div>`;
  }).join('');
}
function rhemaToggleBookGroup(btn) {
  btn.parentElement?.classList.toggle('open');
}

function _syncRhemaChapterUi() {
  const versionBtn = document.getElementById('rhemaEnglishVersionBtn');
  const versionLabel = document.getElementById('rhemaEnglishVersionLabel');
  if (versionBtn) {
    // The pill opens the full version picker (MSB/BSB on device, NIV/NKJV/NASB
    // downloaded in chapter blocks), which applies to every book.
    versionBtn.style.display = '';
    versionBtn.classList.toggle('active', _rhemaReaderVersion() !== 'MSB');
    versionBtn.title = `Bible version: ${_rhemaReaderVersion()}. Tap to choose another version.`;
  }
  if (versionLabel) versionLabel.textContent = _rhemaReaderVersion();
  const hdrVer = document.getElementById('rhemaHdrVersionLabel');
  if (hdrVer) hdrVer.textContent = _rhemaReaderVersion();
  const hdrVerBtn = document.getElementById('rhemaHdrVersionBtn');
  if (hdrVerBtn) hdrVerBtn.title = `Bible version: ${_rhemaReaderVersion()}. Tap to choose another version.`;
  document.getElementById('rhemaVersePillBtn')?.classList.toggle('hidden', _rhemaFullChapter);
  document.getElementById('rhemaHdrVerseBtn')?.classList.toggle('hidden', _rhemaFullChapter);
  _syncRhemaLxxBtn();
}

function closeRhema(keepSandbox = false) {
  if (typeof _rpSession !== 'undefined' && _rpSession) { _rpSession = null; try { _rpSyncReader(); } catch {} }
  setTimeout(_rpRefreshSurfaces, 80); // a reading plan underneath catches up
  rhemaNapSleep();
  rhemaForgetReturn();
  // Guests have nowhere to close the reader to — it is the whole app for them.
  if (_guestMode && !keepSandbox) return;
  closeRhemaSearch();
  // If opened from sermon workshop, handle cleanup via sermon mode
  if (typeof _sermonRhemaMode !== 'undefined' && _sermonRhemaMode) {
    _closeSermonRhemaMode();
    return;
  }
  _saveRhemaPosition();
  _rhemaCommitCompareScope();
  if (typeof rhemaClearSelection === 'function') rhemaClearSelection();
  if (typeof _closeRhemaXrefShell === 'function') _closeRhemaXrefShell();
  // If opened from a study sandbox, hide Save Verse button and update preview
  if (_studySandboxId) {
    document.getElementById('rhemaSaveToStudyBtn')?.classList.add('hidden');
    if (_studySandboxRhemaReturn) {
      _studySandboxRhemaReturn = false;
      // Update the sandbox Rhema position preview
      if (_activeSandboxStudy) {
        const uid = window.Auth?.getCurrentUser()?.uid;
        if (uid) {
          if (!_activeSandboxStudy.rhemaPositions) _activeSandboxStudy.rhemaPositions = {};
          _activeSandboxStudy.rhemaPositions[uid] = {
            book: _rhemaBook,
            chapter: _rhemaChapter,
            verse: _rhemaVerse,
            showEnglish: !!_rhemaShowEnglish,
            syntaxMode: !!_rhemaSyntaxMode,
            greekOnly: !!_rhemaGreekOnly
          };
        }
        _updateSandboxRhemaPreview();
      }
      // Restore the main Rhema position AND modes so homescreen is unchanged
      if (_studySandboxMainRhemaPos) {
        _rhemaBook    = _studySandboxMainRhemaPos.book;
        _rhemaChapter = _studySandboxMainRhemaPos.chapter;
        _rhemaVerse   = _studySandboxMainRhemaPos.verse;
        _rhemaSyntaxMode = _studySandboxMainRhemaPos.syntaxMode || false;
        _rhemaShowEnglish    = _studySandboxMainRhemaPos.showEnglish    || false;
        _rhemaGreekOnly  = _studySandboxMainRhemaPos.greekOnly  || false;
        _studySandboxMainRhemaPos = null;
      }
    } else {
      // Tab-switch within study (keepSandbox=true) — reset modes for isolation
      _rhemaSyntaxMode = false;
      _rhemaShowEnglish = false;
      _rhemaGreekOnly = false;
    }
    if (!keepSandbox) _studySandboxId = null;
  }
  _rhemaActivateCompareScope();

  // Closing to a normal page plays the reverse of the open motion: the reader
  // drops back down as a card (rhemaDropOut) while the page underneath comes
  // forward and the bottom bar rises. Sandbox and reduced-motion flows still
  // close instantly.
  const _rhemaModalEl = document.getElementById('rhemaModal');
  const _rhemaReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const _animatingClose = !!(_rhemaModalEl && _rhemaModalEl.classList.contains('open') &&
    !keepSandbox && !_studySandboxId && !_rhemaReduce);

  // Visual teardown that reverts the reader from its study look (hamburger, pill,
  // hidden swap/wheel) back to the base chrome. When we animate the close this
  // MUST wait until #rhemaSlide has fully faded out — otherwise the header
  // visibly flips to the old Greek/English swap toggle during the fade (the
  // reported "old version" flash). The bottom bar is different: it sits under
  // the reader, so it rises at the start, together with the page.
  // On instant closes (sandbox / reduced motion) it all runs right away.
  const _settleClosedVisuals = () => {
    _rhemaSetChromeHidden?.(false);
    _rhemaModalEl?.classList.remove('rhema-read-mode');
    if (!keepSandbox) _rhemaModalEl?.classList.remove('rhema-has-menu', 'rhema-in-study');
    _syncRhemaStudyHeader();
    _syncRhemaStudyPill();
    document.querySelector('.rhema-sandbox-arrows')?.classList.remove('visible');
    document.getElementById('rhemaHighlightBar')?.classList.add('hidden');
    document.getElementById('rhemaHighlightToggleBtn')?.classList.remove('active');
    updateRhemaBreadcrumb();
    if (!navRestored) _restoreNav(false);
  };
  // Restore nav — determine active page from which screen is visible. Only
  // restore the bottom nav if not staying inside a sandbox session. On an
  // animated close this runs at the start, so the bar rises with the page.
  let navRestored = false;
  const _restoreNav = (rise) => {
    navRestored = true;
    if (!_studySandboxId) {
      // Lessons (Classes, a class, a lesson, practice) stays Lessons: the reader
      // was opened on top of it, so closing goes back there, not Home.
      const LESSON_SCREENS = ['greekClassesPage', 'greekClassPage', 'greekPracticePage', 'greekQuizPage',
        'newLearnMenu', 'advancedLearnMenu', 'basicVerbsLearnMenu', 'advVerbsLearnMenu'];
      const activeId = document.querySelector('.screen.active')?.id || '';
      const inLessons = LESSON_SCREENS.includes(activeId);
      const activePage =
        document.getElementById('profilePage')?.classList.contains('active') ? 'profile' :
        document.getElementById('communityPage')?.classList.contains('active') ? 'community' :
        inLessons ? 'lessons' : 'home';
      setNavActive(activePage);
      // The bar shows on the Classes page; a class, a lesson or a practice
      // round is full screen and keeps it hidden.
      if (!inLessons || activeId === 'greekClassesPage') {
        const nav = document.getElementById('bottomNav');
        const wasHidden = nav?.classList.contains('hidden');
        showBottomNav();
        if (rise && wasHidden && nav && !/collapsed/.test(nav.className)) {
          nav.classList.remove('bn-rise');
          void nav.offsetWidth;
          nav.classList.add('bn-rise');
          setTimeout(() => nav.classList.remove('bn-rise'), 600);
        }
      }
      _updateHomeContinueCard();
    }
  };

  if (_animatingClose) {
    document.body?.classList.add('app-screen-motion');
    _rhemaModalEl.classList.remove('rhema-opening', 'rhema-nav-enter');
    // The bottom bar rises with the page at the start, not after.
    _restoreNav(true);
    _rhemaRunMotion(_rhemaModalEl, 'rhema-closing', 'rhemaDropOut', 900, () => {
      _rhemaModalEl.classList.remove('open', 'rhema-preview');
      document.body?.classList.remove('app-screen-motion');
      _settleClosedVisuals();
    });
  } else {
    _rhemaMotionSeq++;   // any open/close still running must not finish over this
    _rhemaModalEl?.classList.remove('open', 'rhema-opening', 'rhema-closing', 'rhema-preview', 'rhema-nav-leave', 'rhema-collapse-leave');
    document.body?.classList.remove('app-screen-motion');
    _settleClosedVisuals();
  }

  closeRhemaSheet();
  closeRhemaReaderNote();
  closeRhemaPickerSheet();
  closeRhemaReaderPanel();
  if (typeof exitRhemaCopyMode === 'function') exitRhemaCopyMode();
  closeRhemaStudyPicker();
  // On a real close, tear the study down. On a keep-sandbox close (an internal
  // tab switch), preserve the study context + reader chrome so returning to the
  // reader from a tool keeps the study state (hamburger, pill, no swap/wheel).
  if (!keepSandbox) {
    _rhemaStopStudyListeners();
    _activeSandboxStudy = null;
  }
  _rhemaReadMode = false;
  _rhemaTrail = [];
  _rhemaTrailPos = -1;
  _rhemaHighlightStrongs = null;
  _rhemaVerseFocus = false;
  _rhemaPosHighlights.clear();
  _rhemaHighlightBarOn = false;
}

function rhemaGoBack() {
  // In a study: the reader home button closes the reader to home (which clears
  // the study and restores the bottom nav). Reopening starts on the default.
  if (_studySandboxId) { closeRhema(); return; }
  // Back to where a tool took you from (the "Back to …" pill); otherwise home.
  if (_rhemaReturnTo) { rhemaReturnToOrigin(); return; }
  closeRhema(); return;
  if (_rhemaTrail.length === 0) { closeRhema(); return; }
  // Move cursor back without removing any items
  if (_rhemaTrailPos === -1) {
    _rhemaTrailPos = _rhemaTrail.length - 1;
  } else if (_rhemaTrailPos > 0) {
    _rhemaTrailPos--;
  } else {
    closeRhema(); return;
  }
  const target = _rhemaTrail[_rhemaTrailPos];
  _rhemaBook = target.book;
  _rhemaChapter = target.chapter;
  _rhemaVerse = target.verse;
  _rhemaHighlightStrongs = target.strongs || null;
  _rhemaVerseFocus = true;
  closeRhemaSheet();
  syncRhemaPicker();
  renderRhemaVerse();
  updateRhemaBreadcrumb();
}

// ── Verse picker ──────────────────────────────────────────────────────────────

function initRhemaPicker() {
  if (!_rhemaData()) return;
  syncRhemaPicker();
}

function syncRhemaPicker() {
  const bookName = _rhemaBookName(_rhemaBook);
  const b = document.getElementById('rhemaPillBook');
  const v = document.getElementById('rhemaPillVerse');
  const ref = _rhemaIntroMode ? `${bookName} · Intro` : `${bookName} ${_rhemaChapter}`;
  if (b) b.textContent = ref;
  if (v) v.textContent = 'v' + _rhemaVerse;
  // The top bar shows where you are (it replaced the reference row).
  const t = document.getElementById('rhemaTitleMain');
  if (t && t.textContent !== ref) {
    t.textContent = ref;
    if (typeof _rhemaFitTitle === 'function') _rhemaFitTitle();
  }
  const hv = document.getElementById('rhemaHdrVerseLabel');
  if (hv) hv.textContent = 'v' + _rhemaVerse;
}

function openRhemaBookPicker() {
  closeRhemaPickerSheet();
  closeRhemaSheet();
  document.querySelector('.rhema-sandbox-arrows')?.classList.remove('visible');
  const overlay = document.getElementById('rhemaBookPickerOverlay');
  if (!overlay) return; // the list is fixed; it never waits for text to load
  _rhemaBookListOpen = _rhemaBook; // current book opens with its chapters showing
  _rhemaBookTestament = 'all';
  rhemaRenderBookList();
  overlay.classList.remove('hidden');
  document.getElementById('rhemaModal')?.classList.add('picker-open');
  initRhemaPickerSwipeDown('rhemaBookPickerOverlay');
}

// Which book's chapter grid is expanded inline in the Select Book list.
let _rhemaBookListOpen = '';
// The All / OT / NT tabs; the round button beside them opens History.
let _rhemaBookTestament = 'all';
let _rhemaBookView = 'books';

function _rhemaSyncBookPickerChrome(view) {
  _rhemaBookView = view;
  const history = view === 'history';
  const title = document.getElementById('rhemaBookPickerTitle');
  const sub = document.getElementById('rhemaBookPickerSub');
  if (title) title.textContent = history ? 'History' : 'Select Book';
  // Two short lines, so the words stay clear of the guide in the picture.
  if (sub) sub.innerHTML = history ? 'Places you<br>opened recently' : 'Choose a book<br>of the Bible';
  // No back arrow: the lit History button (or a tab) goes back to the books.
  const icon = document.getElementById('rhemaBookPickerIcon');
  if (icon) icon.textContent = history ? 'history' : 'menu_book';
  const hb = document.getElementById('rhemaHistoryBtn');
  hb?.classList.toggle('active', history);
  hb?.setAttribute('aria-pressed', history ? 'true' : 'false');
  // In History no tab is lit; tapping one goes back to that list of books.
  document.querySelectorAll('#rhemaBookPickerOverlay .rhema-bp-tab').forEach(tab => {
    const on = !history && tab.dataset.t === _rhemaBookTestament;
    tab.classList.toggle('active', on);
    tab.setAttribute('aria-selected', on ? 'true' : 'false');
  });
}

function rhemaSetBookTestament(t) {
  _rhemaBookTestament = t;
  if (_rhemaBookView !== 'books') { rhemaRenderBookList(); return; }
  _rhemaSyncBookPickerChrome('books');
  rhemaFilterBooks('');
  const list = document.getElementById('rhemaBookList');
  if (list) list.scrollTop = 0;
}

// The round History button: opens History, and a second tap goes back.
function rhemaToggleBookHistory() {
  if (_rhemaBookView === 'history') rhemaRenderBookList();
  else rhemaShowHistory();
}

// The inline chapter grid for one book: the intro ("chapter zero") info cell
// first, then the chapters — expanded under the book row, Bible-app style.
function _rhemaBookChaptersHtml(code) {
  const chapters = _rhemaChapterList(code);
  return `<div class="rhema-book-chapters" data-for="${code}"><div class="rhema-book-chapter-grid">` +
    `<button class="rhema-num-cell rhema-intro-cell" title="About ${_rhemaBookName(code)}" onclick="openBookIntro('${code}')"><span class="material-symbols-outlined">info</span></button>` +
    chapters.map(ch => {
      const sel = code === _rhemaBook && ch === _rhemaChapter ? ' selected' : '';
      return `<button class="rhema-num-cell${sel}" onclick="rhemaSelectBookChapter('${code}','${ch}')">${ch}</button>`;
    }).join('') + `</div></div>`;
}

function rhemaRenderBookList(keepSearch = false) {
  const list = document.getElementById('rhemaBookList');
  if (!list) return;
  _rhemaSyncBookPickerChrome('books');
  const books = _rhemaPickerBooks();
  const firstOT = books.find(c => RHEMA_OT_BOOK_ORDER.includes(c));
  const firstNT = books.find(c => RHEMA_NT_BOOK_ORDER.includes(c));
  list.innerHTML = books.map(code => {
    const name = _rhemaBookName(code);
    const open = code === _rhemaBookListOpen;
    const sel  = code === _rhemaBook ? ' selected' : '';
    const isNT = RHEMA_NT_BOOK_ORDER.includes(code);
    let out = '';
    if (code === firstOT) out += '<div class="rhema-testament-sep" data-sep="OT">Old Testament</div>';
    if (code === firstNT) out += '<div class="rhema-testament-sep" data-sep="NT">New Testament</div>';
    // The book being read carries a "you're here" tag with its chapter; the
    // book whose chapters are open is filled with the theme color instead.
    const here = sel ? `<span class="rhema-book-here" title="You’re reading this book"><span class="material-symbols-outlined">bookmark</span>${_rhemaIntroMode ? 'Intro' : 'Ch ' + _rhemaChapter}</span>` : '';
    out += `<div class="rhema-book-row${sel}${open ? ' open' : ''}" data-code="${code}" data-testament="${isNT ? 'NT' : 'OT'}" onclick="rhemaShowChaptersForBook('${code}')">
      <span class="material-symbols-outlined rhema-book-icon">menu_book</span>
      <span class="rhema-book-name">${name}</span>${here}
      <span class="material-symbols-outlined rhema-book-check">chevron_right</span>
    </div>`;
    // Chapters expand inline right under the book — no separate sheet.
    if (open) out += _rhemaBookChaptersHtml(code);
    return out;
  }).join('');
  rhemaFilterBooks('');
  requestAnimationFrame(() => {
    const target = list.querySelector('.rhema-book-row.open') || list.querySelector('.selected');
    if (target) list.scrollTop = Math.max(0, target.offsetTop - 8);
  });
}

// Slide a chapter grid open/closed by animating its real height. The books
// below move with the animation instead of snapping, and the list's scroll
// position is never touched — the tapped book cannot jump.
function _biClearAnim(el) {
  if (el._biTimer) { clearTimeout(el._biTimer); el._biTimer = null; }
}

// Height, margins and borders all animate, so nothing is left to snap when
// the grid is added or removed (its spacing used to jump the books below by a
// few pixels at the end of every close).
const _BI_EASE = 'cubic-bezier(.2,.82,.18,1)';
function _biExpandEl(el) {
  _biClearAnim(el);
  const cs = getComputedStyle(el);
  const to = { height: el.offsetHeight + 'px', marginTop: cs.marginTop, marginBottom: cs.marginBottom, borderBottomWidth: cs.borderBottomWidth };
  el.style.overflow = 'hidden';
  el.style.transition = 'none';
  Object.assign(el.style, { height: '0px', marginTop: '0px', marginBottom: '0px', borderBottomWidth: '0px' });
  void el.offsetHeight; // commit the collapsed start frame (no rAF dependency)
  el.style.transition = `height 0.26s ${_BI_EASE}, margin 0.26s ${_BI_EASE}, border-width 0.26s ${_BI_EASE}`;
  Object.assign(el.style, to);
  // Guaranteed end state even if the transition never runs. Tracked on the
  // element so a collapse can cancel it.
  el._biTimer = setTimeout(() => {
    el._biTimer = null;
    for (const p of ['height', 'transition', 'overflow', 'marginTop', 'marginBottom', 'borderBottomWidth']) el.style[p] = '';
  }, 300);
}

function _biCollapseEl(el) {
  _biClearAnim(el);
  // Start from the CURRENT rendered values (the grid may still be mid-expand).
  const cs = getComputedStyle(el);
  el.style.overflow = 'hidden';
  el.style.transition = 'none';
  Object.assign(el.style, { height: el.getBoundingClientRect().height + 'px', marginTop: cs.marginTop, marginBottom: cs.marginBottom, borderBottomWidth: cs.borderBottomWidth });
  void el.offsetHeight;
  el.style.transition = 'height 0.22s ease, margin 0.22s ease, padding 0.22s ease, border-width 0.22s ease, opacity 0.22s ease';
  Object.assign(el.style, { height: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px', borderBottomWidth: '0px', opacity: '0.4' });
  el._biTimer = setTimeout(() => el.remove(), 250);
}

// Tapping a book toggles its inline chapter grid — surgically, without
// re-rendering the list: the grid element is inserted/removed in place and
// height-animated, so everything above stays put and everything below slides.
function rhemaShowChaptersForBook(code) {
  const list = document.getElementById('rhemaBookList');
  const row = list?.querySelector(`.rhema-book-row[data-code="${code}"]`);
  if (!list || !row) return;
  const existing = list.querySelector('.rhema-book-chapters');
  const wasOpen = existing?.dataset.for === code;
  if (existing) {
    if (!wasOpen && existing.offsetTop < row.offsetTop) {
      // The old grid sits ABOVE the tapped book: collapsing it would drag the
      // tapped row up by its height. Remove it and set the compensated scroll
      // as an absolute target (computed before removal — browsers with native
      // scroll anchoring adjust scrollTop themselves on removal, so adding a
      // relative delta afterward would double-compensate).
      const ecs = getComputedStyle(existing);
      const taken = existing.offsetHeight + parseFloat(ecs.marginTop || 0) + parseFloat(ecs.marginBottom || 0);
      const target = Math.max(0, list.scrollTop - taken);
      existing.remove();
      list.scrollTop = target;
    } else {
      _biCollapseEl(existing);
    }
  }
  list.querySelectorAll('.rhema-book-row.open').forEach(r => r.classList.remove('open'));
  _rhemaBookListOpen = wasOpen ? '' : code;
  if (wasOpen) return;
  row.classList.add('open');
  row.insertAdjacentHTML('afterend', _rhemaBookChaptersHtml(code));
  const exp = row.nextElementSibling;
  if (exp) _biExpandEl(exp);
  // No auto-scroll of any kind: the tapped book stays exactly where it is and
  // the chapters unfold beneath it. (The earlier "glide into view" scrolled
  // the row to the very top whenever it sat low on screen — the reported jump.)
}

// ── Book Introductions ──────────────────────────────────────────────────────
// Curated intro cards (bible-intros.js): author, date, setting, purpose, a
// text-anchored theme, reading time from real word counts, outline, and fair
// both-sides write-ups where authorship/date/purpose are genuinely debated.
const BIBLE_INTROS_VERSION = '3.0.584';
function _loadBibleIntros() {
  if (window.BibleIntros) return Promise.resolve(window.BibleIntros);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'bible-intros.js?v=' + BIBLE_INTROS_VERSION;
    s.async = true;
    s.onload = () => resolve(window.BibleIntros);
    s.onerror = () => reject(new Error('Unable to load book introductions.'));
    document.head.appendChild(s);
  });
}

function _introReadingLabel(code) {
  const book = (window.RhemaMSB || {})[code];
  if (!book) return '';
  let words = 0;
  for (const ch of Object.values(book)) {
    for (const t of Object.values(ch)) words += String(t).split(/\s+/).length;
  }
  const mins = Math.max(1, Math.round(words / 200)); // ~200 wpm
  if (mins < 60) return `~${mins} min`;
  const h = Math.floor(mins / 60), m = mins % 60;
  return m ? `~${h} hr ${m} min` : `~${h} hr`;
}

// The intro renders INSIDE the reader as a real "chapter zero" page — not a
// modal (a modal invites dismissal; a page in the flow gets read). While
// _rhemaIntroMode is on, renderRhemaVerse paints the intro page; swiping
// forward leaves it into chapter 1, swiping back crosses into the previous
// book, and any direct navigation (pickers, jumps, history) clears the mode.
let _rhemaIntroMode = false;

function introJumpTo(code, ch) {
  _rhemaIntroMode = false;
  closeRhemaPickerSheet?.();
  rhemaOpenSavedMark(`${code} ${ch}:1`);
}

function introJumpKey(refKey) {
  _rhemaIntroMode = false;
  closeRhemaPickerSheet?.();
  rhemaOpenSavedMark(refKey);
}

function toggleIntroDebate(i) {
  const body = document.getElementById(`biDebate-${i}`);
  const btn = document.getElementById(`biDebateBtn-${i}`);
  if (!body) return;
  const open = body.classList.toggle('open');
  if (btn) btn.innerHTML = open
    ? '<span class="material-symbols-outlined">expand_less</span>Show less'
    : '<span class="material-symbols-outlined">expand_more</span>Read more';
}

// The intro page markup (rendered into the reader's display area).
function _bookIntroPageHtml(code) {
  const e = window.BibleIntros?.books?.[code];
  if (!e) return '';
  const esc = _escapeRhemaAttr;
  const name = _rhemaBookName(code);
  const isNT = RHEMA_NT_BOOK_ORDER.includes(code);
  const chapters = Object.keys((window.RhemaMSB || {})[code] || {}).length;
  const keyP = e.key ? _rhemaParseRef(e.key) : null;
  const keyLabel = keyP ? `${_rhemaBookName(keyP.book)} ${keyP.chapter}:${keyP.verse}` : '';
  const keyText = keyP ? (_rhemaEnglishText(keyP.book, keyP.chapter, keyP.verse) || '') : '';
  const notes = [e.authorNote, e.dateNote].filter(Boolean).join(' ');
  return `<div class="bi-page">
    <div class="bi-kicker">${isNT ? 'New Testament' : 'Old Testament'} · ${esc(e.genre)}</div>
    <h3 class="bi-title">${esc(name)}</h3>
    <div class="bi-facts">
      <div><small>Author</small><strong>${esc(e.author)}</strong></div>
      <div><small>Written</small><strong>${esc(e.date)}</strong></div>
      <div><small>Reading time</small><strong>${_introReadingLabel(code) || '—'}</strong></div>
      <div><small>Chapters</small><strong>${chapters || '—'}</strong></div>
    </div>
    ${notes ? `<p class="bi-factnote">${esc(notes)}</p>` : ''}
    <div class="bi-section"><h4>Setting</h4><p>${esc(e.setting)}</p></div>
    <div class="bi-section"><h4>Purpose</h4><p>${esc(e.purpose)}</p></div>
    <div class="bi-section"><h4>Theme</h4><p>${esc(e.theme)}</p>
      ${keyP ? `<button class="bi-keyverse" onclick="introJumpKey('${esc(e.key)}')">
        <span class="bi-keyref"><span class="material-symbols-outlined">bookmark</span>${esc(keyLabel)}</span>
        ${keyText ? `<span class="bi-keytext">${esc(keyText)}</span>` : ''}
      </button>` : ''}
    </div>
    ${(e.outline && e.outline.length) ? `<div class="bi-section"><h4>Outline</h4>
      ${e.outline.map(([range, title]) => {
        const firstCh = String(range).match(/\d+/)?.[0] || '1';
        return `<button class="bi-outline-row" onclick="introJumpTo('${code}','${firstCh}')">
          <span class="bi-outline-range">${esc(String(range))}</span>
          <span class="bi-outline-title">${esc(title)}</span>
          <span class="material-symbols-outlined">chevron_right</span>
        </button>`;
      }).join('')}
    </div>` : ''}
    ${(e.debates && e.debates.length) ? `<div class="bi-section"><h4>Debated</h4>
      ${e.debates.map((d, i) => `<div class="bi-debate">
        <div class="bi-debate-q">${esc(d.q)}</div>
        <div class="bi-debate-s">${esc(d.s)}</div>
        <div class="bi-debate-more" id="biDebate-${i}"><p>${esc(d.more)}</p></div>
        <button class="bi-debate-btn" id="biDebateBtn-${i}" onclick="toggleIntroDebate(${i})">
          <span class="material-symbols-outlined">expand_more</span>Read more
        </button>
      </div>`).join('')}
    </div>` : ''}
    ${_bookIntroDeeperHtml(code)}
    <button class="bi-startreading" onclick="introJumpTo('${code}','1')">
      Start reading ${esc(name)} 1<span class="material-symbols-outlined">arrow_forward</span>
    </button>
  </div>`;
}

// "Go deeper": free, book-length teaching from literal (grammatical-historical)
// teachers, linked (never copied — both authors reserve republishing).
//  • Dr. Thomas Constable's Expository Notes (Dallas Theological Seminary):
//    every book, on soniclight.com.
//  • Dr. Andy Woods' "Introduction to the Books of the Bible" (Free Grace,
//    dispensational): the books he has written so far, on spiritandtruth.org.
const BOOK_DEEPER_WOODS = {
  GEN: '01_genesis', EZK: '26_ezekiel', DAN: '27_daniel', JON: '32_jonah', MAT: '40_matthew', JOH: '43_john',
  ROM: '45_romans', GAL: '48_galatians', EPH: '49_ephesians', '2TI': '55_2_timothy', HEB: '58_hebrews',
  '2PE': '61_2_peter', JUD: '65_jude', REV: '66_revelation'
};
function _bookIntroDeeperHtml(code) {
  const name = _rhemaBookName(code);
  const slug = code === 'SNG' ? 'song' : String(name).toLowerCase().replace(/[^a-z0-9]/g, '');
  const esc = _escapeRhemaAttr;
  const link = (href, icon, title, by) => `<a class="bi-deeper-row" href="${href}" target="_blank" rel="noopener">
      <span class="material-symbols-outlined bi-deeper-ic">${icon}</span>
      <span class="bi-deeper-copy"><strong>${esc(title)}</strong><small>${esc(by)}</small></span>
      <span class="material-symbols-outlined">open_in_new</span>
    </a>`;
  const woods = BOOK_DEEPER_WOODS[code];
  return `<div class="bi-section bi-deeper"><h4>Go deeper</h4>
    ${woods ? link(`https://spiritandtruth.org/teaching/introduction_to_the_books_of_the_bible/${woods}/index.htm`, 'school',
      `Introduction to ${name}`, 'Dr. Andy Woods · Free Grace, dispensational') : ''}
    ${link(`https://soniclight.com/tcon/notes/html/${slug}/${slug}.htm`, 'menu_book',
      `Expository Notes on ${name}`, 'Dr. Thomas Constable · Dallas Seminary, verse by verse')}
    <p class="bi-deeper-note">Free teaching that reads the text literally in its historical setting. Opens their site.</p>
  </div>`;
}

// Enter the intro page for a book (from a chapter grid's info cell).
async function openBookIntro(code) {
  try { await _loadBibleIntros(); } catch { return; }
  if (!window.BibleIntros?.books?.[code]) return;
  closeRhemaPickerSheet?.();
  closeRhemaSheet?.();
  if (_rhemaBook !== code) _rhemaHandleBookBoundaryLayer(code, _rhemaBook);
  _rhemaBook = code;
  _rhemaChapter = '1';
  _rhemaVerse = _rhemaFirstVerseOfChapter(code, '1');
  _rhemaFullChapter = true;
  _rhemaVerseFocus = false;
  _rhemaHighlightStrongs = null;
  if (_rhemaSyntaxMode) _rhemaSyntaxMode = false;
  _rhemaIntroMode = true;
  syncRhemaPicker();
  renderRhemaVerse();
}

// Switch the reader into intro mode at the current position (swipe path).
function _rhemaEnterIntroInline() {
  _loadBibleIntros().then(() => {
    if (!window.BibleIntros?.books?.[_rhemaBook]) return;
    if (_rhemaSyntaxMode) _rhemaSyntaxMode = false;
    _rhemaIntroMode = true;
    syncRhemaPicker();
    renderRhemaVerse();
  }).catch(() => {});
}

function openRhemaVersePicker() {
  closeRhemaPickerSheet();
  closeRhemaSheet();
  document.querySelector('.rhema-sandbox-arrows')?.classList.remove('visible');
  const overlay = document.getElementById('rhemaVersePickerOverlay');
  if (!overlay || !_rhemaData()) return;
  const verses = _rhemaVerseList(_rhemaBook, _rhemaChapter);
  document.getElementById('rhemaVerseGrid').innerHTML = verses.map(v => {
    const sel = v === _rhemaVerse ? ' selected' : '';
    return `<div class="rhema-num-cell${sel}" onclick="rhemaSelectVerse('${v}')">${v}</div>`;
  }).join('');
  overlay.classList.remove('hidden');
  document.getElementById('rhemaModal')?.classList.add('picker-open');
  initRhemaPickerSwipeDown('rhemaVersePickerOverlay');
}

function closeRhemaPickerSheet() {
  document.getElementById('rhemaModal')?.classList.remove('picker-open');
  ['rhemaBookPickerOverlay','rhemaChapPickerOverlay','rhemaVersePickerOverlay'].forEach(id => {
    const overlay = document.getElementById(id);
    if (!overlay) return;
    overlay.classList.add('hidden');
    const sheet = overlay.querySelector('.rhema-picker-sheet');
    if (sheet) { sheet.style.transform = ''; sheet.style.transition = ''; }
  });
  if (_studySandboxId) document.querySelector('.rhema-sandbox-arrows')?.classList.add('visible');
}

function rhemaFilterBooks(query) {
  const q = query.toLowerCase().trim();
  const list = document.getElementById('rhemaBookList');
  if (!list) return;
  const t = _rhemaBookTestament;
  list.querySelectorAll('.rhema-book-row').forEach(row => {
    const name = row.querySelector('.rhema-book-name')?.textContent?.toLowerCase() || '';
    const inTestament = t === 'all' || !row.dataset.testament || row.dataset.testament === t;
    row.style.display = (inTestament && (!q || name.includes(q))) ? '' : 'none';
  });
  // The inline chapter grid hides and shows with its book row.
  list.querySelectorAll('.rhema-book-chapters').forEach(exp => {
    const row = [...list.querySelectorAll('.rhema-book-row')].find(r => r.nextElementSibling === exp);
    exp.style.display = row && row.style.display !== 'none' ? '' : 'none';
  });
  ['OT', 'NT'].forEach(t => {
    const sep = list.querySelector(`.rhema-testament-sep[data-sep="${t}"]`);
    if (!sep) return;
    const anyVisible = [...list.querySelectorAll(`.rhema-book-row[data-testament="${t}"]`)]
      .some(r => r.style.display !== 'none');
    // With the OT or NT tab picked, the tab already says which testament.
    sep.style.display = anyVisible && t === 'all' ? '' : 'none';
  });
}

// Selecting any reference always opens the whole chapter; the verse picker
// then jumps to (and marks) a verse inside it.
function _rhemaOpenSelectedReference(skipHistory = false) {
  rhemaForgetReturn();
  _rhemaIntroMode = false;
  _rhemaFullChapter = true;
  _rhemaSyntaxMode = false;
  _rhemaHighlightStrongs = null;
  _syncRhemaChapterUi();
  closeRhemaPickerSheet();
  syncRhemaPicker();
  renderRhemaVerse();
  if (!skipHistory) _rhemaRecordHistory(false);
}

// ── Reference history ───────────────────────────────────────────────────────
// Every reader keeps its own trail: the main Rhema has one, and each study
// sandbox Rhema has its own (same scoping idea as compare).
const RHEMA_HISTORY_MAX = 30;
function _rhemaHistoryScope() { return _studySandboxId ? ('study:' + _studySandboxId) : 'main'; }
function _rhemaHistoryAll() {
  try { return JSON.parse(localStorage.getItem('rhemaRefHistory') || '{}') || {}; } catch { return {}; }
}
function _rhemaHistoryList() { return _rhemaHistoryAll()[_rhemaHistoryScope()] || []; }
function _rhemaRecordHistory(withVerse) {
  if (!_rhemaBook || !_rhemaChapter) return;
  const entry = { b: _rhemaBook, c: String(_rhemaChapter), v: withVerse ? String(_rhemaVerse) : null, t: Date.now() };
  const all = _rhemaHistoryAll();
  const scope = _rhemaHistoryScope();
  const list = (all[scope] || []).filter((e) =>
    !(e.b === entry.b && String(e.c) === entry.c && String(e.v || '') === String(entry.v || '')));
  list.unshift(entry);
  all[scope] = list.slice(0, RHEMA_HISTORY_MAX);
  try { localStorage.setItem('rhemaRefHistory', JSON.stringify(all)); } catch {}
}
function rhemaShowHistory() {
  const list = document.getElementById('rhemaBookList');
  if (!list) return;
  _rhemaSyncBookPickerChrome('history');
  const entries = _rhemaHistoryList();
  list.innerHTML = entries.length ? entries.map((e, i) => `
    <div class="rhema-book-row rhema-history-item" onclick="rhemaGoHistory(${i})">
      <span class="material-symbols-outlined rhema-book-icon">history</span>
      <span class="rhema-book-name">${_escapeRhemaAttr(_rhemaBookName(e.b))} ${_escapeRhemaAttr(String(e.c))}${e.v ? ':' + _escapeRhemaAttr(String(e.v)) : ''}</span>
      <span class="material-symbols-outlined rhema-book-check">north_east</span>
    </div>`).join('')
    : '<div class="rhema-history-empty">No history yet — references you open in this reader will show up here.</div>';
  list.scrollTop = 0;
}
function rhemaGoHistory(i) {
  const e = _rhemaHistoryList()[i];
  if (!e || !RHEMA_BOOK_ORDER.includes(e.b)) return; // renderRhemaVerse loads its text
  const fromBook = _rhemaBook;
  _rhemaBook = e.b;
  _rhemaChapter = String(e.c);
  _rhemaVerse = e.v ? String(e.v) : '1';
  _rhemaVerseFocus = false;
  if (isRhemaOTBook(e.b) && !isRhemaOTBook(fromBook)) _rhemaOTLayer = 'hebrew';
  _rhemaOpenSelectedReference(true);
  _rhemaRecordHistory(!!e.v);
  if (e.v) requestAnimationFrame(() => requestAnimationFrame(() =>
    _rhemaScrollVerseToTop?.(String(e.v), { smooth: false })));
}

function rhemaSelectBookChapter(code, ch) {
  const fromBook = _rhemaBook;
  _rhemaBook = code;
  _rhemaChapter = String(ch);
  _rhemaVerse = '1';
  _rhemaVerseFocus = false;
  if (isRhemaOTBook(code) && !isRhemaOTBook(fromBook)) _rhemaOTLayer = 'hebrew';
  _rhemaOpenSelectedReference();
}

function rhemaSelectChap(ch) {
  _rhemaChapter = ch;
  _rhemaVerse   = '1';
  _rhemaVerseFocus = false;
  _rhemaOpenSelectedReference();
}

function rhemaSelectVerse(v) {
  rhemaForgetReturn();
  _rhemaVerse = v;
  _rhemaVerseFocus = true;
  _rhemaHighlightStrongs = null;
  closeRhemaPickerSheet();
  syncRhemaPicker();
  renderRhemaVerse();
  _rhemaRecordHistory(true);
}

function _rhemaAdjacentBook(dir) {
  const books = _rhemaPickerBooks();
  const idx = books.indexOf(_rhemaBook);
  if (idx < 0) return null;
  return books[idx + dir] || null;
}

function _rhemaFirstVerseOfChapter(book, chapter) {
  const verses = _rhemaVerseList(book, chapter);
  return verses[0] || '1';
}

function _rhemaLastChapterOfBook(book) {
  const chapters = _rhemaChapterList(book);
  return chapters[chapters.length - 1] || '1';
}

function _rhemaLastVerseOfChapter(book, chapter) {
  const verses = _rhemaVerseList(book, chapter);
  return verses[verses.length - 1] || '1';
}

function _rhemaAnimateChapterSwipe(dir) {
  const body = document.querySelector('#rhemaModal .rhema-body');
  if (!body) return;
  body.classList.remove('rhema-swipe-left', 'rhema-swipe-right');
  void body.offsetWidth;
  body.classList.add(dir < 0 ? 'rhema-swipe-left' : 'rhema-swipe-right');
  setTimeout(() => body.classList.remove('rhema-swipe-left', 'rhema-swipe-right'), 360);
}

function _rhemaHandleBookBoundaryLayer(nextBook, prevBook) {
  if (isRhemaOTBook(nextBook) && !isRhemaOTBook(prevBook)) _rhemaOTLayer = 'hebrew';
}
