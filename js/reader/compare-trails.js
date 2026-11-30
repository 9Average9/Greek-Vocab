// Reader: Trails, Compare (a verse across versions) and the compare version picker.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Compare → Trails ──────────────────────────────────────────────────────────
// Collect verses (in any order) into a comparison, reorder them, and save the
// list as a named Trail. Trails persist to localStorage + Firestore.
let _rhemaCompare = [];        // ordered array of { ref, version }
let _rhemaCompareScopes = {};
let _rhemaCompareScopeKey = null;
let _rhemaTrails = [];         // saved comparisons [{id,title,items,createdAt}]
let _rhemaTrailsUnsub = null;
let _rhemaCompareAdding = false;
let _rhemaCompareOpenedFromMenu = false;
let _rhemaSuppressVerseTap = false;
let _rhemaCompareTab = 'current';
let _rhemaWordPickMode = 'lookup';
let _rhemaCurrentEnglishMeaningWord = '';
const RHEMA_ENGLISH_BIBLE_DICT = {
  faith: 'Full persuasion — being convinced that something is true. In passages about receiving eternal life it is believing Christ\'s promise (John 20:31); elsewhere context may stress ongoing trust or faithful living. It is not a blind leap: Abraham was "fully persuaded that God had power to do what He had promised" (Rom 4:21).',
  grace: 'Often points to favor or gift rather than something earned. Watch whether the verse is emphasizing God\'s generosity, enablement, or kindness.',
  gospel: 'Means good news. In the NT, context usually connects it to the message about Jesus Christ and what God has done through Him.',
  righteousness: 'Can refer to what is right, God\'s justice, right standing, or righteous conduct. Context decides which sense is in view.',
  justify: 'Can mean to declare, show, or regard as right/righteous. Watch the surrounding argument before deciding whether the focus is legal standing, vindication, or ordinary usage.',
  salvation: 'Can refer broadly to rescue or deliverance. Context decides whether the passage is about eternal life, deliverance from danger, present growth, or final rescue.',
  covenant: 'A binding arrangement or relationship, often with promises and obligations. Let the passage identify which covenant or promise is being discussed.',
  sin: 'Can refer to a wrong act, rebellion against God, a condition, or a ruling power. Context gives the level of meaning.',
  flesh: 'Can mean the physical body, human weakness, or fallen human orientation depending on context.',
  spirit: 'Can refer to the Holy Spirit, the human spirit, breath, life, or an inner disposition depending on context.',
  law: 'Can mean instruction, the Mosaic Law, Scripture, a principle, or a governing power. Check the author and argument.',
  glory: 'Can mean honor, splendor, praise, or visible greatness. Context determines whether it is human honor, divine glory, or future glory.',
  mercy: 'Compassion or help shown to someone in need. It may include pity, kindness, or rescue.',
  peace: 'Can mean calm, wholeness, reconciliation, or well-being. It is broader than simply no conflict.',
  love: 'Can refer to affection, loyal concern, or self-giving action. Context and object matter.',
  hope: 'Often confident expectation rather than wishful thinking, especially when grounded in God\'s promise.',
  repent: 'Can mean to change one\'s mind, turn, or reorient. Let the verse decide what is being turned from or toward.',
  holy: 'Set apart, dedicated, or pure. Context decides whether the stress is status, conduct, or God\'s own holiness.',
  word: 'Can mean a spoken saying, message, matter, or divine self-expression depending on context.',
  truth: 'Can mean what is real, reliable, faithful, or in accord with God\'s revelation.',
  life: 'Can mean physical life, eternal life, or fullness of life. In John especially, eternal life is a major theme.',
  light: 'Can suggest revelation, goodness, life, or God\'s presence, often contrasted with darkness.',
  world: 'Can mean creation, humanity, or the fallen human order opposed to God depending on context.',
  church: 'A gathered assembly or community. In the NT it usually refers to God\'s people rather than a building.',
  kingdom: 'Can refer to rule, reign, realm, or kingdom life. Context decides whether the stress is present rule, future kingdom, or authority.',
  lord: 'Can mean master, owner, ruler, or a divine title depending on context.',
  christ: 'Means Messiah or Anointed One; a title, not Jesus\' last name.',
  apostle: 'A sent messenger or authorized representative; in the NT often a commissioned witness of Christ.',
  disciple: 'A learner or follower. Context decides whether it is describing general followers, committed students, or the Twelve.',
  baptism: 'A washing or immersion. Context decides whether the focus is water, identification, cleansing, or a figurative use.',
  resurrection: 'Rising from the dead. Context may point to Jesus\' resurrection, future resurrection, or resurrection life.',
  redemption: 'Release, rescue, or buying back. Often uses marketplace or slavery-release imagery.',
  fellowship: 'Shared participation, partnership, and communion.',
  wisdom: 'Skill, insight, or practical understanding for living rightly. Biblical wisdom is often tied to fearing God.'
};
const RHEMA_ENGLISH_BIBLE_ALIASES = {
  cubits: 'cubit', spans: 'span', handbreadths: 'handbreadth', reeds: 'reed',
  ephahs: 'ephah', baths: 'bath', homers: 'homer', kors: 'kor', omers: 'omer',
  seahs: 'seah', hins: 'hin', logs: 'log', shekels: 'shekel', gerahs: 'gerah',
  bekahs: 'bekah', minas: 'mina', talents: 'talent', denarii: 'denarius',
  drachmas: 'drachma', staters: 'stater', lepta: 'lepton', mites: 'mite',
  quadrants: 'quadrant', watches: 'watch',
  unleavenedbread: 'unleavened', feastofbooths: 'tabernacles', feastofweeks: 'pentecost',
  feastoftabernacles: 'tabernacles', booths: 'tabernacles', sabbaths: 'sabbath',
  altars: 'altar', arkofthecovenant: 'ark', mercyseat: 'mercyseat', mercyseats: 'mercyseat',
  ephods: 'ephod', breastplate: 'breastpiece', breastplates: 'breastpiece',
  lampstands: 'lampstand', offerings: 'offering', burntoffering: 'burnt',
  grainoffering: 'grain', peaceoffering: 'peaceoffering', peaceofferings: 'peaceoffering',
  sinoffering: 'sinoffering', sinofferings: 'sinoffering', guiltoffering: 'guiltoffering',
  guiltofferings: 'guiltoffering', waveoffering: 'waveoffering', waveofferings: 'waveoffering',
  tithes: 'tithe', levites: 'levite', priests: 'priest', nazirites: 'nazirite',
  cleansed: 'clean', cleansing: 'clean', leprous: 'leprosy', circumcised: 'circumcision',
  cherub: 'cherubim', seraph: 'seraphim', highplaces: 'highplace', highplace: 'highplace',
  grave: 'sheol', pit: 'sheol',
  abram: 'abram', abraham: 'abraham', sarah: 'sarah', sarai: 'sarai',
  pharisees: 'pharisee', sadducees: 'sadducee', scribes: 'scribe', synagogues: 'synagogue',
  gentiles: 'gentile', samaritans: 'samaritan', publicans: 'publican',
  taxes: 'tax', taxation: 'tax', collectors: 'collector', taxcollectors: 'taxcollector',
  centurions: 'centurion', legions: 'legion',
  apostles: 'apostle', deacons: 'deacon', elders: 'elder', overseers: 'overseer',
  parables: 'parable', beatitudes: 'beatitude', rabbis: 'rabbi',
  christ: 'messiah', emmanuel: 'immanuel'
};
const RHEMA_ENGLISH_BIBLE_PHRASES = {
  'ark of the covenant': 'ark',
  'ark of covenant': 'ark',
  'mercy seat': 'mercyseat',
  'burnt offering': 'burnt',
  'grain offering': 'grain',
  'peace offering': 'peaceoffering',
  'sin offering': 'sinoffering',
  'guilt offering': 'guiltoffering',
  'wave offering': 'waveoffering',
  'high place': 'highplace',
  'high places': 'highplace',
  'tax collector': 'taxcollector',
  'tax collectors': 'taxcollector',
  'son of man': 'sonofman',
  'son of god': 'sonofgod',
  'holy spirit': 'holyspirit',
  'kingdom of god': 'kingdomofgod',
  'kingdom of heaven': 'kingdomofheaven',
  'feast of booths': 'tabernacles',
  'feast of tabernacles': 'tabernacles',
  'feast of weeks': 'pentecost'
};

function _rhemaParseRef(ref) {
  const m = String(ref).match(/^(.*) (\d+):(\d+)(?:-(\d+))?$/);
  return m ? { book: m[1], chapter: m[2], verse: m[3], endVerse: m[4] || null } : null;
}
function rhemaAddToCompareFromMenu() {
  let ref = _rhemaMenuRef || (_rhemaSel.size ? _rhemaSelectedRefs()[0] : null);
  let verses = null, label = null;
  // Multi-verse selection: compare exactly the selected verses — sorted, and
  // gaps respected (16 + 18 without 17 compares only 16 and 18). Selection is
  // chapter-scoped, so the set always lives in one chapter.
  if (_rhemaSel.size > 1) {
    const sorted = _rhemaSelectedVersesSorted();
    if (sorted.length) {
      const lo = sorted[0], hi = sorted[sorted.length - 1];
      ref = hi !== lo ? `${_rhemaBook} ${_rhemaChapter}:${lo}-${hi}` : `${_rhemaBook} ${_rhemaChapter}:${lo}`;
      verses = sorted;
      label = _rhemaFormatVerseSelectionRef(); // "John 3:16, 18-19" style
    }
  }
  rhemaClearSelection();
  closeRhemaVerseSheet();
  rhemaOpenCompare(ref, verses, label);
}
// Compare shows one verse in every version other than the one on screen — a
// quick read-across, nothing to save or rearrange. With no explicit reference
// (e.g. opened from the tool wheel) it falls back to the current reader verse.
function rhemaOpenCompare(ref, verses, label) {
  _rhemaCompareRef = ref || _rhemaXrefKeyForVerse(_rhemaBook, _rhemaChapter, _rhemaVerse);
  _rhemaCompareVerses = Array.isArray(verses) && verses.length > 1 ? verses : null;
  _rhemaCompareLabel = label || null;
  _rhemaRenderCompare();
  document.getElementById('rhemaCompareOverlay')?.classList.add('open');
}
function closeRhemaCompare(e) {
  if (e && e.target !== document.getElementById('rhemaCompareOverlay')) return;
  document.getElementById('rhemaCompareOverlay')?.classList.remove('open');
  // Clear the verse selection so its outline doesn't linger after closing.
  try { rhemaClearSelection(); } catch (e) {}
}
// ── Compare: the tapped verse across every other version ───────────────────────
// A read-across of all versions except the one currently selected in the reader.
// MSB/BSB read straight off the device. The licensed api.bible translations are
// pulled as whole ~250-verse chapter blocks (one passages call caches the chapter
// and its neighbors to IndexedDB forever), so comparing more verses in the same
// area of Scripture costs no further API calls.
// The four Compare slots come from the pool below, skipping the version already
// on screen (NLT steps in when the reader is one of the top four). "Add
// versions" lets the user pin any other version; picks are remembered.
const RHEMA_COMPARE_BASE = ['NIV', 'NKJV', 'NASB', 'KJV', 'NLT'];
let _rhemaCompareRef = null;    // the verse/span reference currently compared
let _rhemaCompareVerses = null; // explicit verse list when the selection had gaps
let _rhemaCompareLabel = null;  // display label for gapped selections ("3:16, 18")

function _rhemaCompareExtras() {
  try {
    const arr = JSON.parse(localStorage.getItem('rhemaCompareExtras') || '[]');
    if (Array.isArray(arr)) {
      return arr.filter(v => v === 'MSB' || v === 'BSB' ||
        (typeof VS_VERSION_INFO !== 'undefined' && VS_VERSION_INFO[v] && !VS_VERSION_INFO[v].local));
    }
  } catch {}
  return [];
}

function _rhemaSetCompareExtras(extras) {
  try { localStorage.setItem('rhemaCompareExtras', JSON.stringify(extras)); } catch {}
}

// The versions Compare shows right now: 4 constants (minus the current reader
// version) followed by the user's added versions.
function _rhemaCompareList() {
  const current = _rhemaReaderVersion();
  const base = RHEMA_COMPARE_BASE.filter(v => v !== current).slice(0, 4);
  const extras = _rhemaCompareExtras().filter(v => v !== current && !base.includes(v));
  return base.concat(extras);
}

function _rhemaCompareIsApiVersion(v) {
  return typeof VS_API_TRANSLATIONS !== 'undefined'
    ? VS_API_TRANSLATIONS.includes(v)
    : ['NIV', 'NKJV', 'NASB'].includes(v);
}

// The verses a compare ref covers: the explicit selection when it had gaps
// (16 + 18 without 17), otherwise the contiguous span.
function _rhemaCompareVerseNums(p) {
  if (_rhemaCompareVerses) return _rhemaCompareVerses;
  const s = parseInt(p.verse, 10);
  const e = Math.max(s, parseInt(p.endVerse || p.verse, 10));
  const out = [];
  for (let v = s; v <= e; v++) out.push(String(v));
  return out;
}

// Joins the covered verses as escaped HTML, prefixing each verse's number
// whenever more than one verse is shown (spans and gapped selections).
function _rhemaCompareVersesHtml(getText, p) {
  const nums = _rhemaCompareVerseNums(p);
  const multi = nums.length > 1;
  const parts = [];
  for (const v of nums) {
    const t = getText(v);
    if (t) parts.push((multi ? `<sup class="rhema-cmp-vnum">${v}</sup>` : '') + _escapeRhemaAttr(t));
  }
  return parts.join(' ');
}

// Covered verses out of a chapter map ({ verseNum: text }) → escaped HTML.
function _rhemaCompareChapText(chap, p) {
  return _rhemaCompareVersesHtml((v) => chap[v], p);
}

// Covered verses from an on-device version (MSB/BSB) → escaped HTML.
function _rhemaCompareLocalText(ver, p) {
  return _rhemaCompareVersesHtml((v) => _rhemaEnglishText(p.book, p.chapter, v, ver), p);
}

// Returns cached text for an api.bible span (as escaped HTML) without ever
// hitting the network, or null if it isn't cached yet.
function _rhemaCompareApiCached(ver, p) {
  // Chapter blocks already in memory are authoritative for their verses.
  const chap = typeof _vsChapterFromMemory === 'function' && _vsChapterFromMemory(ver, p.book, p.chapter);
  if (chap) return _rhemaCompareChapText(chap, p);
  if (p.endVerse || _rhemaCompareVerses) return null; // spans need the chapter block
  const key = `${ver}|${p.book}|${p.chapter}|${p.verse}`;
  if (typeof _vsTextCache !== 'undefined' && _vsTextCache.has(key)) return _escapeRhemaAttr(_vsTextCache.get(key));
  try {
    const stored = localStorage.getItem('vs_v_' + key);
    if (stored !== null) return _escapeRhemaAttr(stored);
  } catch {}
  return null;
}

// Fetches any pending api.bible verses in the rendered list and patches the text
// in when it lands. _vsFetchVerse is block-first: one passages call downloads the
// whole surrounding chapter window and saves it to IndexedDB, so later compares
// nearby are free.
async function _rhemaCompareLoadAsync() {
  if (typeof _vsFetchVerse !== 'function') return;
  const list = document.getElementById('rhemaCompareList');
  if (!list) return;
  const pendingEls = Array.from(list.querySelectorAll('.rhema-compare-loading'));
  if (!pendingEls.length) return;

  const limited = typeof _vsIsApiLimited === 'function' && _vsIsApiLimited();

  await Promise.all(pendingEls.map(async (el) => {
    const ref = el.dataset.cmpRef;
    const ver = el.dataset.cmpVer;
    const p = _rhemaParseRef(ref);
    if (!p) { el.classList.remove('rhema-compare-loading'); el.textContent = ''; return; }

    if (typeof _vsTransLimited === 'function' ? _vsTransLimited(ver) : limited) {
      // Over quota / offline: fall back to a local version so the row still shows
      // something useful, with a quiet note.
      const fallback = _rhemaCompareLocalText('MSB', p); // escaped HTML
      el.classList.remove('rhema-compare-loading');
      el.classList.add('rhema-compare-fallback');
      el.innerHTML = fallback ? `${fallback}  (showing MSB — ${ver} unavailable right now)` : `${ver} unavailable right now.`;
      return;
    }

    // Chapter-block first (covers single verses AND selected spans); the
    // single-verse endpoint is only a fallback for lone verses.
    let html = null;
    if (typeof _vsEnsureChapter === 'function') {
      const chap = await _vsEnsureChapter(ver, p.book, p.chapter).catch(() => null);
      if (chap) html = _rhemaCompareChapText(chap, p);
    }
    if (html == null && !p.endVerse && !_rhemaCompareVerses) {
      const single = await _vsFetchVerse(ver, p.book, p.chapter, p.verse).catch(() => null);
      if (single) html = _escapeRhemaAttr(single);
    }
    el.classList.remove('rhema-compare-loading');
    if (html) {
      el.innerHTML = html;
    } else {
      const fallback = _rhemaCompareLocalText('MSB', p); // escaped HTML
      el.classList.add('rhema-compare-fallback');
      el.innerHTML = fallback ? `${fallback}  (showing MSB — ${ver} unavailable)` : `${ver} unavailable.`;
    }
  }));
}

function _rhemaRenderCompare() {
  const list = document.getElementById('rhemaCompareList');
  const refLabel = document.getElementById('rhemaCompareRefLabel');
  const ref = _rhemaCompareRef;
  const p = ref ? _rhemaParseRef(ref) : null;
  if (refLabel) refLabel.textContent = p ? (_rhemaCompareLabel || _rhemaDisplayRefFromKey(ref) || ref) : '';
  if (!list) return;
  if (!p) {
    list.innerHTML = `<div class="rhema-compare-empty">Tap a verse in the reader and choose <strong>Compare</strong> to see it in your other Bible versions.</div>`;
    return;
  }
  const limited = typeof _vsIsApiLimited === 'function' && _vsIsApiLimited();
  const rows = _rhemaCompareList()
    // Partial-canon picks (LXX, F35…) only show on verses inside their canon.
    .filter(ver => typeof _vsBookInScope !== 'function' || _vsBookInScope(ver, p.book));
  list.innerHTML = rows.map(ver => {
    let bodyClass = 'rhema-compare-text', bodyText;
    if (!_rhemaCompareIsApiVersion(ver)) {
      // MSB/BSB live on the device — read them directly, no network ever.
      const local = _rhemaCompareLocalText(ver, p); // escaped HTML
      if (local) {
        bodyText = local;
      } else {
        bodyClass += ' rhema-compare-fallback';
        bodyText = `This verse is not included in the ${ver} translation.`;
      }
      return `<div class="rhema-compare-item">
        <div class="rhema-compare-item-hd">
          <span class="rhema-compare-ver-static">${ver}</span>
        </div>
        <div class="${bodyClass}">${bodyText}</div>
      </div>`;
    }
    const cached = _rhemaCompareApiCached(ver, p);
    if (cached === '') {
      bodyClass += ' rhema-compare-fallback';
      bodyText = `This verse is not included in the ${ver} translation.`;
    } else if (cached != null) {
      bodyText = cached; // escaped HTML
    } else if (typeof _vsTransLimited === 'function' ? _vsTransLimited(ver) : limited) {
      // Over quota / offline: show a local version so the row still reads,
      // with a quiet note that the licensed translation is unavailable.
      const fallback = _rhemaCompareLocalText('MSB', p); // escaped HTML
      bodyClass += ' rhema-compare-fallback';
      bodyText = fallback
        ? `${fallback}  (showing MSB — ${ver} unavailable right now)`
        : `${ver} unavailable right now.`;
    } else {
      bodyClass += ' rhema-compare-loading';
      bodyText = `Loading ${ver}…`;
    }
    return `<div class="rhema-compare-item">
      <div class="rhema-compare-item-hd">
        <span class="rhema-compare-ver-static">${ver}</span>
      </div>
      <div class="${bodyClass}" data-cmp-ref="${_escapeRhemaAttr(ref)}" data-cmp-ver="${ver}">${bodyText}</div>
    </div>`;
  }).join('') +
  `<button class="rhema-compare-addver" onclick="openRhemaCompareVerPicker()">
    <span class="material-symbols-outlined">add</span>Add versions
  </button>`;
  _rhemaCompareLoadAsync();
}

// ── Compare version picker: pin extra versions to the read-across ─────────────
let _rhemaCmpPickTab = 'main';

function openRhemaCompareVerPicker(tab) {
  if (tab === 'main' || tab === 'more') _rhemaCmpPickTab = tab;
  const current = _rhemaReaderVersion();
  const base = RHEMA_COMPARE_BASE.filter(v => v !== current).slice(0, 4);
  const extras = _rhemaCompareExtras();
  const all = typeof VS_VERSIONS !== 'undefined' ? VS_VERSIONS : [];
  const list = all.filter(v => !!v.more === (_rhemaCmpPickTab === 'more') && v.code !== current);
  let sheet = document.getElementById('rhemaCmpPickSheet');
  if (!sheet) {
    sheet = document.createElement('div');
    sheet.id = 'rhemaCmpPickSheet';
    sheet.className = 'rhema-cmp-ver-sheet';
    sheet.addEventListener('click', (e) => { if (e.target === sheet) closeRhemaCompareVerPicker(); });
    document.body.appendChild(sheet);
  }
  sheet.innerHTML = `<div class="rhema-cmp-ver-card rhema-ver-card-scroll">
    <div class="rhema-cmp-ver-title">Compare Versions</div>
    <div class="rhema-ver-tabs">
      <button class="rhema-ver-tab${_rhemaCmpPickTab === 'main' ? ' active' : ''}" onclick="openRhemaCompareVerPicker('main')">Versions</button>
      <button class="rhema-ver-tab${_rhemaCmpPickTab === 'more' ? ' active' : ''}" onclick="openRhemaCompareVerPicker('more')">Additional versions</button>
    </div>
    ${list.map(v => {
      const isBase = base.includes(v.code);
      const on = isBase || extras.includes(v.code);
      const tags =
        (v.study ? '<em class="rhema-ver-tag rhema-ver-tag-study">Study</em>' : '') +
        (v.stream ? '<em class="rhema-ver-tag">Online</em>' : '') +
        (v.scope ? `<em class="rhema-ver-tag">${v.scope === 'nt' ? 'New Testament' : 'Old Testament'}</em>` : '');
      return `<button class="rhema-cmp-ver-opt${on ? ' active' : ''}" ${isBase ? 'disabled' : ''} onclick="rhemaToggleCompareVersion('${v.code}')">
        <span><span class="rhema-ver-abbr">${v.code}${tags}</span><small class="rhema-ver-note">${v.name}${isBase ? ' — always shown' : ''}</small></span>
        ${on ? '<span class="material-symbols-outlined">check</span>' : ''}
      </button>`;
    }).join('')}
  </div>`;
  requestAnimationFrame(() => sheet.classList.add('open'));
}

function closeRhemaCompareVerPicker() {
  document.getElementById('rhemaCmpPickSheet')?.classList.remove('open');
}

function rhemaToggleCompareVersion(code) {
  const extras = _rhemaCompareExtras();
  _rhemaSetCompareExtras(extras.includes(code) ? extras.filter(v => v !== code) : extras.concat(code));
  openRhemaCompareVerPicker();
  _rhemaRenderCompare();
}

function rhemaOpenHighlightsNotes() {
  const modal = document.getElementById('rhemaHighlightsNotesModal');
  const list = document.getElementById('rhemaMarksList');
  const label = document.getElementById('rhemaMarksScopeLabel');
  if (!modal || !list) return;
  const marks = Object.entries(_rhemaCurMarks())
    .filter(([, mark]) => mark && (mark.color || mark.note))
    .sort((a, b) => _rhemaRefSortValue(a[0]) - _rhemaRefSortValue(b[0]));
  if (label) label.textContent = _studySandboxId ? 'Saved in this study' : 'Saved in main Rhema';
  list.innerHTML = marks.length ? marks.map(([ref, mark]) => {
    const p = _rhemaParseRef(ref);
    const text = p ? (_rhemaEnglishText(p.book, p.chapter, p.verse) || '') : '';
    const note = mark.note ? `<p class="rhema-mark-note">${_escapeRhemaAttr(mark.note)}</p>` : '';
    const color = mark.color || mark.noteColor || 'var(--secondary-color)';
    return `<button class="rhema-mark-row" onclick="rhemaOpenSavedMark('${_escapeRhemaAttr(ref)}')" style="--mark-color:${_escapeRhemaAttr(color)}">
      <span class="rhema-mark-dot"></span>
      <span class="rhema-mark-copy">
        <strong>${_escapeRhemaAttr(_rhemaDisplayRefFromKey(ref) || ref)}</strong>
        ${text ? `<span>${_escapeRhemaAttr(text)}</span>` : ''}
        ${note}
      </span>
      <span class="material-symbols-outlined">chevron_right</span>
    </button>`;
  }).join('') : `<div class="rhema-compare-empty">No highlights or notes saved in this reader yet.</div>`;
  modal.classList.add('open');
}

function closeRhemaHighlightsNotes(e) {
  if (e && e.target !== document.getElementById('rhemaHighlightsNotesModal')) return;
  document.getElementById('rhemaHighlightsNotesModal')?.classList.remove('open');
}

function rhemaOpenSavedMark(ref) {
  const p = _rhemaParseRef(ref);
  if (!p) return;
  _rhemaMarkJumpOrigin();
  closeRhemaHighlightsNotes();
  _rhemaClearVerseActionSelection();
  _rhemaIntroMode = false;
  _rhemaBook = p.book;
  _rhemaChapter = String(p.chapter);
  _rhemaVerse = String(p.verse);
  _rhemaFullChapter = true;
  _rhemaVerseFocus = false;
  _rhemaHighlightStrongs = null;
  syncRhemaPicker?.();
  renderRhemaVerse();
  requestAnimationFrame(() => requestAnimationFrame(() => _rhemaScrollVerseToTop(_rhemaVerse, { smooth: false })));
}

// ── Phase 5: English verse/word into the study (reuse existing study logic) ────
function rhemaStudySaveVerseFromMenu() {
  _rhemaClearVerseActionSelection();
  saveCurrentVerseToStudy();
  if (typeof _showStudyToast === 'function') _showStudyToast('Verse saved to study');
}
// Desktop note button: observe / interpret / apply / ask about the current verse.
async function rhemaStudyCaptureCurrent() {
  if (!(await _rhemaRequireStudy())) return;
  if (typeof openStudyMiniWheel === 'function') openStudyMiniWheel();
}
async function rhemaStudyCaptureFromMenu() {
  const p = _rhemaMenuRef ? _rhemaParseRef(_rhemaMenuRef) : null;
  if (p && p.book === _rhemaBook && String(p.chapter) === String(_rhemaChapter)) _rhemaVerse = String(p.verse);
  closeRhemaVerseSheet?.();
  _rhemaClearVerseActionSelection();
  if (!(await _rhemaRequireStudy())) return;
  if (typeof openStudyMiniWheel === 'function') openStudyMiniWheel();
}
function _rhemaCompareScope() {
  return _studySandboxId ? `study:${_studySandboxId}` : 'main';
}
function _rhemaActivateCompareScope(scope = _rhemaCompareScope()) {
  if (_rhemaCompareScopeKey === scope) return;
  if (_rhemaCompareScopeKey) _rhemaCompareScopes[_rhemaCompareScopeKey] = _rhemaCompare;
  _rhemaCompareScopeKey = scope;
  _rhemaCompare = _rhemaCompareScopes[scope] || [];
  _rhemaCompareScopes[scope] = _rhemaCompare;
  _rhemaCompareAdding = false;
  _rhemaCompareOpenedFromMenu = false;
}
function _rhemaCommitCompareScope() {
  _rhemaCompareScopes[_rhemaCompareScopeKey || _rhemaCompareScope()] = _rhemaCompare;
}
function _rhemaSavedComparisonsForScope() {
  const scope = _rhemaCompareScope();
  return _rhemaTrails.filter(t => (t.scope || 'main') === scope);
}
function _rhemaEnglishWordsForRef(ref) {
  const p = ref ? _rhemaParseRef(ref) : null;
  if (!p) return [];
  // Words come from the version actually on screen (NIV/KJV/…), not just the
  // local MSB/BSB text — _rhemaReaderText reads the downloaded chapter block
  // and falls back to local while one is still in flight.
  const text = _rhemaReaderText(p.book, p.chapter, p.verse) || '';
  const normalized = text.toLowerCase().replace(/[^a-z'\u2019\- ]/g, ' ').replace(/\s+/g, ' ').trim();
  const phrases = Object.keys(RHEMA_ENGLISH_BIBLE_PHRASES)
    .filter(phrase => new RegExp(`(^| )${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( |$)`).test(normalized))
    .map(phrase => phrase.replace(/\b\w/g, ch => ch.toUpperCase()));
  const words = text.replace(/[^A-Za-z'\u2019\- ]/g, ' ').split(/\s+/).filter(w => w.length > 1);
  return [...new Set([...phrases, ...words])];
}
function _rhemaEnglishWordsForMenuRef() { return _rhemaEnglishWordsForRef(_rhemaMenuRef); }
function _rhemaOpenWordPicker(mode = 'lookup') {
  _rhemaEnsureEnglishDictionary().catch(() => {}); // warm the offline dictionary
  const wrap = document.getElementById('rhemaWordPickChips');
  const refEl = document.getElementById('rhemaWordPickRef');
  const label = document.getElementById('rhemaWordPickLabel');
  // Words come from every selected verse (grouped by reference) when several are
  // chosen, otherwise just the single verse.
  const refs = _rhemaSel.size > 1 ? _rhemaSelectedRefs() : (_rhemaMenuRef ? [_rhemaMenuRef] : []);
  if (!refs.length) return;
  // Words with a Bible Dictionary entry get a marked chip so names, places,
  // and customs are discoverable at a glance.
  const chip = (w) => `<button class="rhema-word-chip${_rhemaDictKeyForWord(w) ? ' rhema-word-chip-dict' : ''}" onclick="rhemaPickEnglishWord(decodeURIComponent('${encodeURIComponent(w)}'))">${_escapeRhemaAttr(w)}</button>`;
  if (refs.length > 1) {
    let any = false;
    const html = refs.map(ref => {
      const words = _rhemaEnglishWordsForRef(ref);
      if (!words.length) return '';
      any = true;
      return `<div class="rhema-wordpick-group">` +
        `<div class="rhema-wordpick-grouphd">${_escapeRhemaAttr(_rhemaDisplayRefFromKey(ref) || ref)}</div>` +
        `<div class="rhema-word-chips">${words.map(chip).join('')}</div></div>`;
    }).join('');
    if (!any) return;
    if (wrap) wrap.innerHTML = html;
    if (refEl) refEl.textContent = `${refs.length} verses`;
  } else {
    const words = _rhemaEnglishWordsForRef(refs[0]);
    if (!words.length) return;
    if (wrap) wrap.innerHTML = words.map(chip).join('');
    if (refEl) refEl.textContent = _rhemaDisplayRefFromKey(refs[0]) || refs[0];
  }
  _rhemaWordPickMode = mode;
  if (label) label.textContent = mode === 'log' ? 'Tap a word to save it to your Word Log' : 'Tap a word to see its English meaning';
  _rhemaWordPickSwitch(mode === 'english' && _rhemaLookupLinks.some(Boolean) ? 'Show the original words' : '', '_rhemaOpenLookup(true)');
  closeRhemaVerseSheet();
  document.getElementById('rhemaWordPickModal')?.classList.add('open');
}
