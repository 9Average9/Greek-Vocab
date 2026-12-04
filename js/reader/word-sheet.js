// Reader: the word detail sheet, its tabs and the grammar examples.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Word detail sheet ─────────────────────────────────────────────────────────

function openRhemaSheet(wordIdx, verse, ochapter) {
  // A tap on a word in the reader opens the quick card (unless Study mode is
  // the default); every other way in opens the full sheet.
  const fromTap = !!_rhemaQuickNext;
  _rhemaQuickNext = null;
  if (!_rhemaData()) return;
  _rhemaHebReturn = null;
  // The word's real place in the original text. Taps from the Hebrew/Greek
  // pane carry it (ochapter + verse); anything else gives an English
  // chapter:verse, which maps to its original spot.
  let oc, ov;
  if (ochapter) {
    oc = String(ochapter); ov = String(verse);
    const eng = _rhemaVersificationFor(_rhemaBook)?.o2e.get(`${oc}:${ov}`);
    const [ec, ev] = (eng || '').split(':');
    if (ec === String(Number(_rhemaChapter)) && ev && ev !== 'title') _rhemaVerse = ev;
    else if (!eng && oc === String(Number(_rhemaChapter))) _rhemaVerse = ov;
    syncRhemaPicker();
  } else {
    if (verse) { _rhemaVerse = verse; syncRhemaPicker(); }
    [oc, ov] = _rhemaOrigRef(_rhemaBook, _rhemaChapter, _rhemaVerse);
  }
  const words = (_rhemaText()[_rhemaBook] || {})[oc]?.[ov] || [];
  const word  = _rhemaResolveWord(words[wordIdx], _rhemaBook, oc);
  if (!word) return;

  closeRhemaPickerSheet();
  _rhemaActiveWord = word;
  _rhemaActiveWordLayer = getCurrentOriginalLanguageLayer();
  // Where this word was tapped — lets the word study say "in this verse" and
  // line up every translation's rendering of this exact occurrence.
  window._rhemaWordCtx = { idx: Number(wordIdx), book: _rhemaBook, chapter: oc, verse: ov, strongs: String(word[1] || '') };

  // Highlight selected word
  document.querySelectorAll('.rhema-word.selected').forEach(el => el.classList.remove('selected'));
  const blockSel = `#rhemaVerseDisplay .rhema-chapter-block[data-ochapter="${oc}"][data-overse="${ov}"] .rhema-word[data-idx="${wordIdx}"]`;
  (document.querySelector(blockSel) || document.querySelector(`.rhema-word[data-idx="${wordIdx}"]`))?.classList.add('selected');

  // Populate header
  const [surface, strongs, morph, lemma] = word;
  const lex = _rhemaLexForWord(word, _rhemaActiveWordLayer, _rhemaBook, oc);

  document.getElementById('rhemaSheetSurface').textContent = _rhemaDisplaySurface(surface);
  document.getElementById('rhemaSheetStrongs').textContent = strongs ? (_rhemaActiveWordLayer === 'hebrew' ? `H${strongs}` : _rhemaGreekNumLabel(strongs)) : (_rhemaActiveWordLayer === 'lxx' ? 'LXX' : '');
  const hebPrep = _rhemaActiveWordLayer === 'hebrew' ? RHEMA_HEB_INSEP_PREP[_rhemaHebPrepCode(word)] : null;
  document.getElementById('rhemaSheetLemma').textContent   =
    lex.lemma ? `${lex.lemma}  (${lex.translit || lex.pronounce || ''})` : hebPrep ? `${hebPrep.heb}  (${hebPrep.tr}) + ending` : (_rhemaActiveWordLayer === 'hebrew' ? '' : (lemma || ''));

  if (_rhemaIsLxxOnly(word, _rhemaActiveWordLayer)) _rhemaFillLxxOnlyHeader(window._rhemaWordCtx);
  _wlSelectedForm = null;
  const sheet = document.getElementById('rhemaSheet');
  const quick = fromTap && !_rhemaStudyDefault();
  _rhemaQuickCtx = fromTap ? window._rhemaWordCtx : null;
  _rhemaSheetSetQuick(quick);
  // Hebrew words open where "In this verse" lives (the word's meaning here,
  // its sound and its parts); Definition is one tap away.
  if (quick) _rhemaRenderQuick(word, true);
  else showRhemaTab(_rhemaStudyTabFor(), word);

  // Study sandbox: show Save Verse and Add to Word Log buttons
  const saveBtn = document.getElementById('rhemaSaveToStudyBtn');
  if (saveBtn) saveBtn.classList.toggle('hidden', !_studySandboxId);

  if (quick) _rhemaQuickPlace();
  _rhemaQuickBackSync();
  if (sheet) void sheet.offsetWidth;
  sheet?.classList.add('open');
  document.getElementById('rhemaSheetBackdrop')?.classList.add('visible');
  document.querySelector('.rhema-sandbox-arrows')?.classList.remove('visible');
  initRhemaSwipeDown(sheet);
}

// Reader word grid: shrink the few Greek/Hebrew words too wide for their tile
// so they fit on one line instead of splitting mid-word (style.css keeps them
// whole). Measures all tiles first, then sets sizes, so it's one layout pass.
function _rhemaFitWordTiles(root) {
  const scope = root || document.getElementById('rhemaVerseDisplay');
  if (!scope) return;
  const texts = [...scope.querySelectorAll('.rhema-chapter-word-grid:not(.greek-only) .rhema-word > .rhema-greek-text')];
  if (!texts.length) return;
  texts.forEach(t => { if (t.style.fontSize) { t.style.fontSize = ''; t.style.letterSpacing = ''; } });
  const plan = [];
  for (const t of texts) {
    const room = t.parentElement.clientWidth - 8;
    const need = t.scrollWidth;
    if (room > 0 && need > room) plan.push([t, Math.max(0.68, room / need)]);
  }
  for (const [t, ratio] of plan) {
    const base = parseFloat(getComputedStyle(t).fontSize) || 18;
    t.style.letterSpacing = '0';
    t.style.fontSize = `${(base * ratio * 0.98).toFixed(2)}px`;
  }
}
let _rhemaFitTilesTimer = 0;
function _rhemaScheduleFitWordTiles() {
  cancelAnimationFrame(_rhemaFitTilesTimer);
  _rhemaFitTilesTimer = requestAnimationFrame(() => _rhemaFitWordTiles());
}

function closeRhemaSheet() {
  window.rhemaWordStudyTourClose?.();
  const sheet = document.getElementById('rhemaSheet');
  if (sheet) {
    sheet.classList.remove('open');
    sheet.style.transform = '';
    sheet.style.transition = '';
  }
  document.getElementById('rhemaSheetBackdrop')?.classList.remove('visible');
  document.querySelectorAll('.rhema-word.selected').forEach(el => el.classList.remove('selected'));
  if (_studySandboxId) document.querySelector('.rhema-sandbox-arrows')?.classList.add('visible');
  document.getElementById('rhemaWlBackBtn')?.classList.add('hidden');
  _rhemaQuickCtx = null;
  _rhemaQuickBackSync();
  // Once it has popped out, the sheet goes back to its full look, so anything
  // else that opens it (Word Library, a word study link) gets the full sheet.
  setTimeout(() => { if (sheet && !sheet.classList.contains('open') && _rhemaIsQuick()) _rhemaSheetSetQuick(false); }, 300);
  _rhemaActiveWord = null;
  _rhemaActiveWordLayer = null;
  window._rhemaWordCtx = null;
}

function copyCurrentRhemaWord() {
  if (!_rhemaActiveWord) return;
  const surface = _rhemaActiveWord[0];
  if (!surface) return;
  const btn = document.querySelector('.rhema-copy-word-btn');
  const icon = btn?.querySelector('.material-symbols-outlined');
  const showCheck = () => {
    if (icon) { icon.textContent = 'check'; setTimeout(() => { icon.textContent = 'content_copy'; }, 1500); }
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(surface).then(showCheck).catch(() => _fallbackCopy(surface, showCheck));
  } else {
    _fallbackCopy(surface, showCheck);
  }
}

function _fallbackCopy(text, cb) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try { document.execCommand('copy'); } catch (_) {}
  document.body.removeChild(ta);
  if (cb) cb();
}

function copyRhemaVerseOrChapter() {
  closeRhemaWheel();
  const bookName = _rhemaBookName(_rhemaBook);
  let text = '';

  if (_rhemaFullChapter) {
    const verseNums = _rhemaVerseList(_rhemaBook, _rhemaChapter).map(Number);
    const header = `${bookName} ${_rhemaChapter}`;
    if (_rhemaShowEnglish) {
      const lines = verseNums.map(vn => {
        const t = _rhemaReaderText(_rhemaBook, _rhemaChapter, String(vn));
        return t ? `${vn} ${t}` : null;
      }).filter(Boolean);
      text = `${header}\n\n${lines.join('\n')}`;
    } else {
      const T = _rhemaText()[_rhemaBook] || {};
      const here = String(Number(_rhemaChapter));
      const lines = _rhemaOrigChapterList(_rhemaBook, _rhemaChapter).map(([oc, ov]) => {
        const words = (T[oc] || {})[ov] || [];
        return `${oc === here ? ov : `${oc}:${ov}`} ${_rhemaOrigVerseText(words, getCurrentOriginalLanguageLayer() === 'hebrew')}`;
      });
      text = `${header}\n\n${lines.join('\n')}`;
    }
  } else {
    const ref = `${bookName} ${_rhemaChapter}:${_rhemaVerse}`;
    if (_rhemaShowEnglish) {
      const t = _rhemaReaderText(_rhemaBook, _rhemaChapter, _rhemaVerse);
      text = `${ref}\n${t}`;
    } else {
      const words = _rhemaOrigWords(_rhemaBook, _rhemaChapter, _rhemaVerse);
      text = `${ref}\n${_rhemaOrigVerseText(words, getCurrentOriginalLanguageLayer() === 'hebrew')}`;
    }
  }

  if (!text) return;
  const showToast = () => {
    const toast = document.getElementById('rhemaChapterToast');
    if (toast) { toast.textContent = 'Copied!'; toast.classList.remove('hidden'); setTimeout(() => toast.classList.add('hidden'), 2000); }
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(showToast).catch(() => _fallbackCopy(text, showToast));
  } else {
    _fallbackCopy(text, showToast);
  }
}

function _rhemaVerseTextFor(book, chapter, verse) {
  // Copy the version the reader is actually showing (MSB/BSB or an API version
  // like NIV/NKJV/NASB), not the app-wide English mode — otherwise every copy
  // falls back to MSB regardless of what the user selected.
  if (_rhemaShowEnglish) return _rhemaReaderText(book, chapter, verse) || '';
  const words = _rhemaOrigWords(book, chapter, verse);
  return _rhemaOrigVerseText(words, getCurrentOriginalLanguageLayer(book) === 'hebrew');
}
function rhemaCopyVerseFromMenu() {
  let text = '';
  if (_rhemaSel.size > 1) {
    // Copy all selected verses as one block.
    const vs = _rhemaSelectedVersesSorted();
    const bookName = _rhemaBookName(_rhemaBook);
    const header = `${bookName} ${_rhemaChapter}:${vs[0]}-${vs[vs.length - 1]}`;
    const body = vs.map(v => `${v} ${_rhemaVerseTextFor(_rhemaBook, _rhemaChapter, v)}`.trim()).join('\n');
    text = `${header}\n${body}`.trim();
    if (!body) return;
    const showToastM = () => {
      _rhemaClearVerseActionSelection();
      const toast = document.getElementById('rhemaChapterToast');
      if (toast) { toast.textContent = 'Verses copied!'; toast.classList.remove('hidden'); setTimeout(() => toast.classList.add('hidden'), 2000); }
      else if (typeof _showStudyToast === 'function') _showStudyToast('Verses copied!');
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(showToastM).catch(() => _fallbackCopy(text, showToastM));
    else _fallbackCopy(text, showToastM);
    return;
  }
  const parsed = _rhemaMenuRef ? _rhemaParseRef(_rhemaMenuRef) : null;
  if (!parsed) return;
  const bookName = _rhemaBookName(parsed.book);
  const ref = `${bookName} ${parsed.chapter}:${parsed.verse}`;
  let verseText = _rhemaVerseTextFor(parsed.book, parsed.chapter, parsed.verse);
  text = `${ref}\n${verseText}`.trim();
  if (!verseText || !text) return;
  const showToast = () => {
    _rhemaClearVerseActionSelection();
    const toast = document.getElementById('rhemaChapterToast');
    if (toast) {
      toast.textContent = 'Verse copied!';
      toast.classList.remove('hidden');
      setTimeout(() => toast.classList.add('hidden'), 2000);
    } else if (typeof _showStudyToast === 'function') {
      _showStudyToast('Verse copied!');
    }
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(showToast).catch(() => _fallbackCopy(text, showToast));
  } else {
    _fallbackCopy(text, showToast);
  }
}

function _updateCopyVerseLabel() {
  const label = document.getElementById('wheelCopyLabel');
  if (label) label.textContent = _rhemaFullChapter ? 'Copy Chapter' : 'Copy Verse';
}

// ── Quick card ↔ Study mode ─────────────────────────────────────────────────
// Tapping a word in the reader opens the sheet as a small card beside the
// word: what it means in this verse and how your Bible words it. Study mode
// is the full sheet (Definition, Parsing, Occurrences), unchanged. It doesn't
// stick: the next word opens quick again, unless the menu's "Study Mode" tile
// makes the full sheet the default. Both looks are the same sheet and the same
// rendered word study; quick mode just shows its answer card.
const RHEMA_STUDY_DEFAULT_KEY = 'rhemaWordStudyDefault';
let _rhemaQuickNext = null;   // set by a reader tap, read by openRhemaSheet
let _rhemaQuickCtx = null;    // the word opened by that tap (for Quick view)
function _rhemaStudyDefault() {
  try { return localStorage.getItem(RHEMA_STUDY_DEFAULT_KEY) === '1'; } catch { return false; }
}
function rhemaToggleStudyDefault() {
  const on = !_rhemaStudyDefault();
  try { on ? localStorage.setItem(RHEMA_STUDY_DEFAULT_KEY, '1') : localStorage.removeItem(RHEMA_STUDY_DEFAULT_KEY); } catch {}
  return on;
}
function rhemaTapWord(el, i, verse, ochapter) {
  _rhemaQuickNext = { el };
  openRhemaSheet(i, verse, ochapter);
}
// The tab Study mode opens on (Hebrew words open on "In this verse").
function _rhemaStudyTabFor() {
  return _rhemaActiveWordLayer === 'hebrew' && _rhemaActiveTab === 'definition' ? 'parsing' : _rhemaActiveTab;
}
function _rhemaIsQuick() {
  return !!document.getElementById('rhemaSheet')?.classList.contains('rhema-quick');
}
// Switch the sheet's look without animating between the two (the caller then
// opens it, so it pops in as a card or slides up as a sheet).
function _rhemaSheetSetQuick(quick) {
  const sheet = document.getElementById('rhemaSheet');
  if (!sheet) return;
  _rhemaQuickInit(sheet);
  sheet.style.transition = 'none';
  if (!quick) ['top', 'bottom', 'left', 'width', 'maxHeight', 'transformOrigin'].forEach(k => { sheet.style[k] = ''; });
  sheet.classList.toggle('rhema-quick', quick);
  document.getElementById('rhemaSheetBackdrop')?.classList.toggle('rhema-quick-bd', quick);
  void sheet.offsetWidth;
  sheet.style.transition = '';
}
// The quick card is the Definition tab's answer card; the tab Study mode
// returns to is kept.
function _rhemaRenderQuick(word, fresh) {
  const keep = _rhemaActiveTab;
  const content = document.getElementById('rhemaTabContent');
  if (fresh || keep !== 'definition' || !content?.querySelector('.ws-hero')) showRhemaTab('definition', word);
  else _rhemaSyncSaveWordBtn();
  _rhemaActiveTab = keep;
  if (content) content.scrollTop = 0;
}
let _rhemaSafeTop = null;
function _rhemaQuickPlace() {
  const sheet = document.getElementById('rhemaSheet');
  const host = sheet?.offsetParent;
  if (!sheet || !host) return;
  const word = document.querySelector('#rhemaVerseDisplay .rhema-word.selected');
  const hr = host.getBoundingClientRect();
  if (_rhemaSafeTop == null) {
    const p = document.createElement('div');
    p.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none';
    document.body.appendChild(p); _rhemaSafeTop = p.offsetHeight || 0; p.remove();
  }
  const head = document.querySelector('#rhemaModal .rhema-header')?.getBoundingClientRect();
  const topLimit = Math.max(hr.top + 10 + _rhemaSafeTop, head && head.bottom > hr.top && head.height ? head.bottom + 8 : 0);
  const botLimit = hr.bottom - 18;
  const W = Math.min(hr.width - 24, 440);
  const r = word?.getBoundingClientRect();
  const cx = r ? r.left + r.width / 2 : hr.left + hr.width / 2;
  const left = Math.max(hr.left + 12, Math.min(hr.right - 12 - W, cx - W / 2));
  const above = r ? (r.top - topLimit) > (botLimit - r.bottom) : false;
  const gap = 12;
  sheet.style.left = `${left - hr.left}px`;
  sheet.style.width = `${W}px`;
  if (!r) {
    sheet.style.top = 'auto'; sheet.style.bottom = `${hr.bottom - botLimit}px`;
    sheet.style.maxHeight = `${botLimit - topLimit}px`;
  } else if (above) {
    sheet.style.top = 'auto'; sheet.style.bottom = `${hr.bottom - r.top + gap}px`;
    sheet.style.maxHeight = `${Math.max(180, r.top - gap - topLimit)}px`;
  } else {
    const top = Math.max(topLimit, r.bottom + gap);
    sheet.style.bottom = 'auto'; sheet.style.top = `${top - hr.top}px`;
    sheet.style.maxHeight = `${Math.max(180, botLimit - top)}px`;
  }
  const ax = Math.max(22, Math.min(W - 22, cx - left));
  sheet.style.setProperty('--qa-x', `${ax}px`);
  sheet.dataset.side = !r ? 'none' : above ? 'above' : 'below';
  sheet.style.transformOrigin = `${ax}px ${above ? '100%' : '0%'}`;
}
// Quick card → full sheet, sliding up from the bottom. `keepDefinition`: a
// tap on something in the answer card goes to that spot in the Definition.
function rhemaQuickToStudy(keepDefinition) {
  const sheet = document.getElementById('rhemaSheet');
  const word = _rhemaActiveWord;
  if (!sheet || !word || !_rhemaIsQuick()) return;
  const tab = keepDefinition ? 'definition' : _rhemaStudyTabFor();
  sheet.classList.remove('open');
  _rhemaSheetSetQuick(false);
  const content = document.getElementById('rhemaTabContent');
  if (tab !== 'definition' || !content?.querySelector('.ws, .rhema-deep-answer')) showRhemaTab(tab, word);
  else _rhemaActiveTab = 'definition';
  if (content && !keepDefinition) content.scrollTop = 0;
  _rhemaQuickBackSync();
  void sheet.offsetWidth;
  sheet.classList.add('open');
  // First time in Study mode: the word study's short tour.
  const root = tab === 'definition' && content?.querySelector('.ws[id^="ws"]');
  if (root) setTimeout(() => window.rhemaWordStudyTour?.(root.id, false), 450);
}
// Study mode → back to the quick card beside the word.
function rhemaStudyToQuick() {
  const sheet = document.getElementById('rhemaSheet');
  const word = _rhemaActiveWord;
  if (!sheet || !word || _rhemaIsQuick()) return;
  window.rhemaWordStudyTourClose?.();
  sheet.classList.remove('open');
  _rhemaSheetSetQuick(true);
  _rhemaRenderQuick(word);
  _rhemaQuickPlace();
  _rhemaQuickBackSync();
  void sheet.offsetWidth;
  sheet.classList.add('open');
}
// "Quick view" shows in Study mode for a word tapped in the reader.
function _rhemaQuickBackSync() {
  const btn = document.getElementById('rhemaQuickBackBtn');
  if (!btn) return;
  const ok = !!_rhemaQuickCtx && _rhemaQuickCtx === window._rhemaWordCtx && !_rhemaIsQuick()
    && !!document.querySelector('#rhemaVerseDisplay .rhema-word.selected')
    && document.getElementById('rhemaWlBackBtn')?.classList.contains('hidden') !== false;
  btn.classList.toggle('hidden', !ok);
}
function _rhemaQuickInit(sheet) {
  if (sheet._quickInit) return;
  sheet._quickInit = true;
  // Tapping something inside the quick card's answer (a meaning, a link)
  // opens Study mode at that spot, then the tap carries on.
  sheet.addEventListener('click', e => {
    if (!_rhemaIsQuick()) return;
    if (e.target.closest('#rhemaTabContent') && e.target.closest('button, [onclick], a, summary')) rhemaQuickToStudy(true);
  }, true);
  // Keep the card beside its word if the screen size changes.
  window.addEventListener('resize', () => { if (_rhemaIsQuick() && sheet.classList.contains('open')) _rhemaQuickPlace(); });
}

function initRhemaSwipeDown(sheet) {
  if (!sheet || sheet._swipeInit) return;
  sheet._swipeInit = true;
  let startY = 0, currentY = 0, dragging = false;

  // Attach to handle + sheet-top so the whole header area is a drag target
  const handle   = sheet.querySelector('.rhema-sheet-handle');
  const sheetTop = sheet.querySelector('.rhema-sheet-top');
  const targets  = [handle, sheetTop].filter(Boolean);

  const onStart = (e) => {
    startY = e.touches[0].clientY;
    currentY = startY;
    dragging = true;
    sheet.style.transition = 'none';
  };
  const onMove = (e) => {
    if (!dragging) return;
    currentY = e.touches[0].clientY;
    const dy = currentY - startY;
    if (dy > 0) {
      e.preventDefault(); // block browser scroll during downward drag
      sheet.style.transform = `translateY(${dy}px)`;
    }
  };
  const onEnd = () => {
    if (!dragging) return;
    dragging = false;
    if (currentY - startY > 80) {
      // Animate from current drag position to fully off-screen, then clean up
      sheet.style.transition = 'transform 0.22s cubic-bezier(0.32, 0, 0.67, 0)';
      sheet.style.transform = 'translateY(110%)';
      sheet.addEventListener('transitionend', () => {
        sheet.style.transition = '';
        sheet.style.transform = '';
        closeRhemaSheet();
      }, { once: true });
    } else {
      sheet.style.transition = '';
      sheet.style.transform = '';
    }
  };

  for (const t of targets) {
    t.addEventListener('touchstart', onStart, { passive: true });
    t.addEventListener('touchmove',  onMove,  { passive: false });
    t.addEventListener('touchend',   onEnd);
  }
}

function initRhemaPickerSwipeDown(overlayId) {
  const overlay = document.getElementById(overlayId);
  if (!overlay || overlay._swipeInit) return;
  overlay._swipeInit = true;
  const sheet = overlay.querySelector('.rhema-picker-sheet');
  if (!sheet) return;
  let startY = 0, currentY = 0, dragging = false;

  const onStart = (e) => {
    startY = e.touches[0].clientY;
    currentY = startY;
    dragging = true;
    sheet.style.transition = 'none';
  };
  const onMove = (e) => {
    if (!dragging) return;
    currentY = e.touches[0].clientY;
    const dy = currentY - startY;
    if (dy > 0) {
      e.preventDefault();
      sheet.style.transform = `translateY(${dy}px)`;
    }
  };
  const onEnd = () => {
    if (!dragging) return;
    dragging = false;
    sheet.style.transition = '';
    if (currentY - startY > 80) {
      sheet.style.transform = '';
      closeRhemaPickerSheet();
    } else {
      sheet.style.transform = '';
    }
  };

  // Drag from handle or header area
  const handle = sheet.querySelector('.rhema-picker-handle');
  const hdr    = sheet.querySelector('.rhema-picker-hdr');
  const targets = [handle, hdr].filter(Boolean);
  for (const t of targets) {
    t.addEventListener('touchstart', onStart, { passive: true });
    t.addEventListener('touchmove',  onMove,  { passive: false });
    t.addEventListener('touchend',   onEnd);
  }
}

// A long Greek or Hebrew word shrinks a little so it never runs into the
// Copy / Save buttons or the close X (1.8rem down to 1.1rem at the most).
function _rhemaFitSheetSurface(id = 'rhemaSheetSurface') {
  const el = document.getElementById(id);
  const row = el?.parentElement;
  if (!el || !row || !row.offsetWidth) return;
  el.style.fontSize = '';
  const cs = getComputedStyle(row);
  const gap = parseFloat(cs.columnGap || cs.gap) || 0;
  const others = [...row.children].filter(c => c !== el && c.offsetParent && getComputedStyle(c).position !== 'absolute');
  const avail = row.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
    - others.reduce((w, c) => w + c.offsetWidth, 0) - gap * others.length - 2;
  let size = parseFloat(getComputedStyle(el).fontSize);
  const min = 17.6;
  for (let i = 0; i < 20 && el.scrollWidth > avail && size > min; i++) {
    size = Math.max(min, size * 0.94);
    el.style.fontSize = `${size}px`;
  }
}
function showRhemaTab(tab, word) {
  _rhemaActiveTab = tab;
  word = word || _rhemaActiveWord;
  if (!word) return;
  _rhemaSyncSaveWordBtn();
  requestAnimationFrame(() => _rhemaFitSheetSurface());

  const [surface, strongs, morph, lemma] = word;
  const layer = _rhemaActiveWordLayer || getCurrentOriginalLanguageLayer();

  document.querySelectorAll('.rhema-tab').forEach(b => b.classList.remove('active'));
  document.getElementById(`rhemaTab${tab.charAt(0).toUpperCase() + tab.slice(1)}`)?.classList.add('active');
  // handle id mismatch for 'occurrences'
  if (tab === 'occurrences') {
    document.getElementById('rhemaTabOcc')?.classList.add('active');
  }

  const content = document.getElementById('rhemaTabContent');
  if (!content) return;

  if (tab === 'parsing') {
    content.innerHTML = renderRhemaParsing(surface, strongs, morph, lemma, layer);
  } else if (tab === 'definition') {
    content.innerHTML = renderRhemaDefinition(strongs, morph, layer);
  } else {
    content.innerHTML = renderRhemaOccurrences(strongs, layer);
  }
}

// ── Tab content renderers ─────────────────────────────────────────────────────

// ── Grammar examples for the "Why this form?" modal ─────────────────────────

const GRAMMAR_EXAMPLES = {
  tense: {
    'Present':     { title:'Present Tense', en:'"He writes" or "He is writing"', body:'The present presents an action as in progress or unfolding — now, habitually, or as a general truth. In statements it usually refers to the present; in commands, infinitives and participles it gives the in-progress view without fixing a time. Context decides how much the ongoing sense matters. ὁ ἄνθρωπος γράφει — "The man is writing" or "The man writes."' },
    'Imperfect':   { title:'Imperfect Tense', en:'"He was writing"', body:'The imperfect presents a past action as in progress — continuing, repeated, or just beginning ("he began to …"). It often paints the background of a story. ἔγραφεν — "He was writing."' },
    'Aorist':      { title:'Aorist Tense', en:'"He wrote" (the action seen as a whole)', body:'The aorist presents an action as a whole, without commenting on how long it lasted or whether it was repeated. In statements it usually refers to the past and is the ordinary storytelling tense. Outside statements (commands, subjunctives, infinitives, participles) it does not mark time — it simply views the action as a whole. It does not mean "once" or "instantaneous": the aorist can sum up a long or repeated action (ἔζησεν … ἔτη, "he lived … years"). ἔγραψεν — "He wrote."' },
    '2nd Aorist':  { title:'2nd Aorist Tense', en:'"He threw" (irregular stem)', body:'Same meaning as the aorist — the action viewed as a whole — but the verb uses a different stem (like English "throw/threw"). Only the form differs.' },
    'Perfect':     { title:'Perfect Tense', en:'"He has written" (and it stands written)', body:'The perfect presents a state that results from an earlier action: done, and still in effect. λέλυκεν — "He has loosed." τετέλεσται — "It is finished" (John 19:30).' },
    '2nd Perfect': { title:'2nd Perfect Tense', en:'"He has become" (irregular stem)', body:'Same meaning as the perfect — a resulting state — using an alternate stem. οἶδα ("I know") is perfect in form and simply means "I know."' },
    'Pluperfect':  { title:'Pluperfect Tense', en:'"He had written"', body:'The pluperfect presents a state that already existed at a point in the past: "had ___". Rare in the NT. With οἶδα, the pluperfect ᾔδει simply means "he knew."' },
    'Future':      { title:'Future Tense', en:'"He will write"', body:'The future presents an action as expected or intended. It can predict, promise, or (sometimes) command. σώσει — "He will save."' },
  },
  voice: {
    'Active':          { title:'Active Voice', en:'"Paul wrote the letter"', body:'The subject does the action. The most common voice. ἔγραψεν Παῦλος — Paul (the subject) wrote.' },
    'Middle':          { title:'Middle Voice', en:'"He washed (himself)" or "He got (for himself)"', body:'The subject is involved in or affected by its own action — doing it to itself, for itself, or as something that happens within it. English has no exact equivalent, so translations use an ordinary active verb or a reflexive ("himself").' },
    'Passive':         { title:'Passive Voice', en:'"He was healed" or "The letter was written"', body:'The subject receives the action. ἐθεραπεύθη — "He was healed." The one who acts is often left unstated; where God is implied, scholars call it a "divine passive", but whether that applies is decided by context.' },
    'Middle or Passive':{ title:'Middle or Passive', en:'Context decides: "he washed" or "he was washed"', body:'In the present, imperfect and perfect, middle and passive share one set of forms. Context and the verb\'s usual use decide which is meant.' },
    'Middle (no active form)': { title:'Middle Form, No Active', en:'"He came", "He answered"', body:'Some verbs appear only (or mainly) in middle forms — ἔρχομαι "I come", γίνομαι "I become". English says them actively. Older grammars call these "deponent" (as if their active had been laid aside); many grammarians now treat them simply as middle verbs whose meaning involves the subject.' },
    'Passive (no active form)': { title:'Passive Form, No Active', en:'"He answered" (ἀπεκρίθη)', body:'Some verbs use passive-looking forms with a meaning English says actively — ἀπεκρίθη "he answered", ἐφοβήθη "he was afraid". Older grammars call them "passive deponents"; many now see these -θη- forms as another way of marking the middle.' },
    'Middle or Passive (no active form)': { title:'Middle or Passive Form, No Active', en:'"He comes", "It happens"', body:'A form that could be middle or passive, from a verb with no active in use. English normally says it actively.' },
    'Impersonal Active': { title:'Impersonal Active', en:'"It is necessary" (δεῖ)', body:'Used without a personal subject: δεῖ "it is necessary", ἔξεστιν "it is permitted".' },
  },
  mood: {
    'Indicative':   { title:'Indicative Mood', en:'"He goes", "Does he go?"', body:'The indicative presents something as actual — the ordinary mood for statements and questions. (It says how the speaker presents it, not whether it is true.) ὑπάγει — "He goes." Usually negated with οὐ.' },
    'Subjunctive':  { title:'Subjunctive Mood', en:'"that he may go", "if he goes", "let us go"', body:'The subjunctive presents an action as possible or intended. It is common after ἵνα (purpose), ἐάν (if), ὅταν (whenever) and ἕως (until), with μή in prohibitions and οὐ μή ("never"), and on its own for "let us …" (ἀγαπῶμεν, "let us love") and "should we …?". ἵνα σωθῶσιν — "that they may be saved."' },
    'Optative':     { title:'Optative Mood', en:'"May it never be!" (μὴ γένοιτο)', body:'The optative expresses a wish or a remote possibility. Rare in the NT (under 70 times). Paul\'s μὴ γένοιτο — "May it never be!" — is optative.' },
    'Imperative':   { title:'Imperative Mood', en:'"Go!" or "Love one another!"', body:'The imperative gives a command or request. ἀγαπᾶτε ἀλλήλους — "Love one another!" Prohibitions use μή with the imperative or the aorist subjunctive.' },
    'Infinitive':   { title:'Infinitive', en:'"to go" or "going"', body:'The infinitive is a verbal noun — it can be a subject, object or complement, and often expresses purpose or result. θέλω πιστεύειν — "I want to believe."' },
    'Participle':   { title:'Participle', en:'"the one going" or "while going"', body:'The participle is a verbal adjective — it has tense and voice like a verb, plus case, number and gender like a noun. It can describe a noun ("the one who …") or add a circumstance ("while …", "after …", "because …").' },
  },
};

function showRhemaGrammarExample(category, value) {
  const entry = GRAMMAR_EXAMPLES[category]?.[value];
  if (!entry) return;
  const modal = document.getElementById('rhemaGrammarModal');
  const title = document.getElementById('rhemaGrammarTitle');
  const body  = document.getElementById('rhemaGrammarBody');
  if (!modal || !title || !body) return;
  title.textContent = entry.title;
  body.innerHTML = `
    <div class="rhema-grammar-example-sentence">${entry.en}</div>
    <div class="rhema-grammar-example-body">${entry.body}</div>
  `;
  modal.classList.remove('hidden');
}

function closeRhemaGrammarModal(e) {
  if (e && e.target !== document.getElementById('rhemaGrammarModal')) return;
  document.getElementById('rhemaGrammarModal')?.classList.add('hidden');
}

const RHEMA_SOURCE_TAG_HELP = {
  freegrace: {
    title: 'Free Grace reading',
    label: 'A theological reading, labeled',
    body: 'Where a word study takes a theological direction, Rhēma follows the Free Grace view. Notes marked <b>Free Grace reading</b> were written or reworded in that review. In brief, the Free Grace view holds that eternal life is a free gift received by faith alone, apart from works or perseverance; that repentance is a change of mind, not an added condition; that assurance rests on Christ’s promise; and that rewards, inheritance and discipleship are distinct from receiving eternal life, so many warnings to believers concern discipline or loss of reward. Other traditions (Reformed, Arminian, Lutheran, Catholic, Orthodox) read some of these passages differently. The measured English renderings and the lexicon entries are the same as for every other word.'
  },
  simple: {
    title: 'Simple Meaning',
    label: 'Best first step',
    body: 'This is the clearest short English meaning Rhema found for the word. It is meant to orient you quickly, not replace checking the full context.'
  },
  lexicon: {
    title: 'Lexicon',
    label: 'Modern English gloss',
    body: 'This comes from the app’s modern lexicon gloss data. It is usually easier to read than older reference works and is a good starting point for the word’s basic sense.'
  },
  checked: {
    title: 'Checked Entry',
    label: 'Greek headword matched',
    body: 'Rhema checked that the Greek headword in the lexicon entry matches the selected Greek lemma before showing it. This helps prevent the wrong entry from appearing.'
  },
  history: {
    title: 'Usage History',
    label: 'Historical examples',
    body: 'This points to historical usage material, especially Moulton-Milligan when available. It can help show how the word was used outside the New Testament.'
  },
  older: {
    title: 'Older Reference',
    label: 'Helpful but dated',
    body: 'This comes from older reference material such as Strong’s. It can be useful, but the English may be dated or less precise, so Rhema does not treat it as the cleanest first explanation.'
  }
};

function showRhemaSourceTagHelp(key) {
  const entry = RHEMA_SOURCE_TAG_HELP[key];
  if (!entry) return;
  const modal = document.getElementById('rhemaGrammarModal');
  const title = document.getElementById('rhemaGrammarTitle');
  const body = document.getElementById('rhemaGrammarBody');
  if (!modal || !title || !body) return;
  title.textContent = entry.title;
  body.innerHTML = `
    <div class="rhema-grammar-example-sentence">${entry.label}</div>
    <div class="rhema-grammar-example-body">${entry.body}</div>
  `;
  modal.classList.remove('hidden');
}

function extractWordEnding(surface, lemma) {
  if (!surface || !lemma) return null;
  let i = 0;
  while (i < surface.length && i < lemma.length && surface[i] === lemma[i]) i++;
  if (i === 0) return null; // no common prefix — irregular
  const stem = surface.slice(0, i);
  const ending = surface.slice(i);
  return { stem, ending: ending || null };
}

function _greekEndingKey(text) {
  return _stripGreekAccents(text).toLowerCase();
}

const RHEMA_NOUN_ENDINGS = [
  { e:'ος', c:'N', n:'S', g:'M' }, { e:'ου', c:'G', n:'S', g:'M' }, { e:'ῳ', c:'D', n:'S', g:'M' },
  { e:'ον', c:'A', n:'S', g:'M' }, { e:'ε', c:'V', n:'S', g:'M' },
  { e:'οι', c:'N', n:'P', g:'M' }, { e:'οι', c:'V', n:'P', g:'M' }, { e:'ων', c:'G', n:'P', g:'M' },
  { e:'οις', c:'D', n:'P', g:'M' }, { e:'ους', c:'A', n:'P', g:'M' },
  { e:'ον', c:'N', n:'S', g:'N' }, { e:'ον', c:'A', n:'S', g:'N' }, { e:'ον', c:'V', n:'S', g:'N' },
  { e:'ου', c:'G', n:'S', g:'N' }, { e:'ῳ', c:'D', n:'S', g:'N' },
  { e:'α', c:'N', n:'P', g:'N' }, { e:'α', c:'A', n:'P', g:'N' }, { e:'α', c:'V', n:'P', g:'N' },
  { e:'ων', c:'G', n:'P', g:'N' }, { e:'οις', c:'D', n:'P', g:'N' },
  { e:'η', c:'N', n:'S', g:'F' }, { e:'η', c:'V', n:'S', g:'F' }, { e:'α', c:'N', n:'S', g:'F' }, { e:'α', c:'V', n:'S', g:'F' },
  { e:'ης', c:'G', n:'S', g:'F' }, { e:'ας', c:'G', n:'S', g:'F' }, { e:'ῃ', c:'D', n:'S', g:'F' }, { e:'ᾳ', c:'D', n:'S', g:'F' },
  { e:'ην', c:'A', n:'S', g:'F' }, { e:'αν', c:'A', n:'S', g:'F' },
  { e:'αι', c:'N', n:'P', g:'F' }, { e:'αι', c:'V', n:'P', g:'F' }, { e:'ων', c:'G', n:'P', g:'F' },
  { e:'αις', c:'D', n:'P', g:'F' }, { e:'ας', c:'A', n:'P', g:'F' },
  { e:'ης', c:'N', n:'S', g:'M' }, { e:'ας', c:'N', n:'S', g:'M' }, { e:'ου', c:'G', n:'S', g:'M' },
  { e:'ῃ', c:'D', n:'S', g:'M' }, { e:'ᾳ', c:'D', n:'S', g:'M' }, { e:'ην', c:'A', n:'S', g:'M' }, { e:'αν', c:'A', n:'S', g:'M' },
  { e:'ς', c:'N', n:'S', g:'M' }, { e:'ς', c:'N', n:'S', g:'F' }, { e:'ος', c:'G', n:'S', g:'M' }, { e:'ος', c:'G', n:'S', g:'F' }, { e:'ος', c:'G', n:'S', g:'N' },
  { e:'ι', c:'D', n:'S', g:'M' }, { e:'ι', c:'D', n:'S', g:'F' }, { e:'ι', c:'D', n:'S', g:'N' },
  { e:'α', c:'A', n:'S', g:'M' }, { e:'α', c:'A', n:'S', g:'F' }, { e:'ν', c:'A', n:'S', g:'M' }, { e:'ν', c:'A', n:'S', g:'F' },
  { e:'ες', c:'N', n:'P', g:'M' }, { e:'ες', c:'N', n:'P', g:'F' }, { e:'ες', c:'V', n:'P', g:'M' }, { e:'ες', c:'V', n:'P', g:'F' },
  { e:'ων', c:'G', n:'P', g:'M' }, { e:'ων', c:'G', n:'P', g:'F' }, { e:'ων', c:'G', n:'P', g:'N' },
  { e:'σιν', c:'D', n:'P', g:'M' }, { e:'σιν', c:'D', n:'P', g:'F' }, { e:'σιν', c:'D', n:'P', g:'N' },
  { e:'σι', c:'D', n:'P', g:'M' }, { e:'σι', c:'D', n:'P', g:'F' }, { e:'σι', c:'D', n:'P', g:'N' },
  { e:'ας', c:'A', n:'P', g:'M' }, { e:'ας', c:'A', n:'P', g:'F' },
];

function _rhemaNounMorphInfo(morph) {
  if (!morph) return null;
  const segs = morph.split('-');
  const pos = segs[0];
  if (pos !== 'N' && pos !== 'RI') return null;
  const cng = segs.find(seg => /^[NGDAV][SP][MFN]/.test(seg || '')) || '';
  const caseCode = cng[0];
  const numberCode = cng[1];
  const genderCode = cng[2];
  if (!MORPH_CASE[caseCode] || !MORPH_NUM[numberCode]) return null;
  return {
    caseCode,
    numberCode,
    genderCode,
    caseLabel: MORPH_CASE[caseCode].l,
    numberLabel: MORPH_NUM[numberCode],
    genderLabel: MORPH_GEN[genderCode] || ''
  };
}

function _findNounEnding(surface, info) {
  const chars = Array.from(String(surface || ''));
  const maxLen = Math.min(5, chars.length);
  for (let len = maxLen; len >= 1; len--) {
    const exact = chars.slice(chars.length - len).join('');
    const analyses = RHEMA_NOUN_ENDING_INDEX[_greekEndingKey(exact)] || [];
    const exactAnalysis = analyses.find(a =>
      a.c === info.caseCode &&
      a.n === info.numberCode &&
      (!a.g || !info.genderCode || a.g === info.genderCode)
    );
    if (exactAnalysis) return { exact, len, analyses, exactAnalysis };
  }
  return null;
}

function buildNounFormHint(surface, strongs, morph) {
  const info = _rhemaNounMorphInfo(morph);
  if (!info) return '';
  const ending = _findNounEnding(surface, info);
  const caseLabel = [info.caseLabel, info.numberLabel, info.genderLabel].filter(Boolean).join(' ');
  let hint = `${surface} &rarr; ${caseLabel}`;
  if (ending?.exact) {
    const chars = Array.from(surface || '');
    const stem = chars.slice(0, chars.length - ending.len).join('');
    hint = `${stem}<strong>${ending.exact}</strong> &rarr; ${caseLabel}`;
    const sameEndingUses = ending.analyses
      .filter(a => a.c !== info.caseCode || a.n !== info.numberCode || (info.genderCode && a.g && a.g !== info.genderCode))
      .map(a => [MORPH_CASE[a.c]?.l, MORPH_NUM[a.n], MORPH_GEN[a.g]].filter(Boolean).join(' '))
      .filter(Boolean);
    const uniqueUses = [...new Set(sameEndingUses)];
    if (uniqueUses.length) {
      hint += `<small>Same ending can also mark ${uniqueUses.slice(0, 3).join(', ')}; this word parses as ${caseLabel}.</small>`;
    }
  }
  return `<div class="rhema-def-sep"></div><div class="rhema-form-hint">${hint}</div>`;
}
