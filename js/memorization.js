// Memorization practice: drills, spoken recitation checking and progress.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

/* =========================
   MEMORIZATION PRACTICE
========================= */

let _memSource = 'verse';
let _memMode = 'read';
let _memCurrent = null;
let _memRecognition = null;
let _memRecording = false;
let _memReciting = false;
let _memFinalTranscript = '';
let _memInterimTranscript = '';
let _memSpeechErrored = false;
let _memSavedFilter = 'all';
let _memLastRecitation = null;
let _memRestartAttempts = 0;
const MEM_SAVED_KEY = 'memorizationSavedPassages';
const MEM_MIC_ALLOWED_KEY = 'memorizationMicAllowed';

const MEM_FILLER_WORDS = new Set([
  'um','umm','uh','uhh','er','erm','ah','hmm','like','wait','sorry','okay','ok',
  'so','well','actually','just','let','lets','lemme','start','again'
]);
const MEM_SOFT_EXTRA_WORDS = new Set(['and','but','so','then','amen','okay','ok','right','yeah']);
// Strong "ignore everything before this, I'm restarting" cues — we keep only
// what was said AFTER the last one, so a false start costs nothing.
const MEM_RESTART_CUES = [
  'start over','starting over','scratch that','let me restart','let me start over',
  'let me try again','start again','starting again','from the top','let me redo',
  'redo that','strike that','take two'
];
// Weak "oops" cues — just drop the cue words; the recitation around them stands.
const MEM_CORRECTION_CUES = [
  'no wait','wait no','hold on','one moment','i mean','i messed up','my bad'
];

// Decode the raw spoken words like a person would: honor restarts (keep only
// the final attempt) and quietly remove little "oops" asides. Cues are ignored
// when the verse itself legitimately contains those words.
function _memApplySpeechCorrections(words = [], targetSet = new Set()) {
  let arr = words.slice();
  const cueInVerse = parts => parts.every(w => targetSet.has(w));
  const matchAt = (parts, i) => parts.every((p, k) => arr[i + k] === p);
  // Strong restart: cut everything up to and including the LAST restart cue.
  let cutEnd = -1;
  MEM_RESTART_CUES.forEach(cue => {
    const parts = cue.split(' ');
    if (cueInVerse(parts)) return;
    for (let i = 0; i + parts.length <= arr.length; i++) {
      if (matchAt(parts, i)) cutEnd = Math.max(cutEnd, i + parts.length);
    }
  });
  if (cutEnd > 0) arr = arr.slice(cutEnd);
  // Weak correction asides: splice the cue words out where they appear.
  MEM_CORRECTION_CUES.forEach(cue => {
    const parts = cue.split(' ');
    if (cueInVerse(parts)) return;
    for (let i = 0; i + parts.length <= arr.length; i++) {
      if (matchAt(parts, i)) { arr.splice(i, parts.length); i--; }
    }
  });
  return arr;
}
// Similarity at/above this is treated as "you said it, the mic just heard it a
// little wrong" — full credit, no confirmation prompt. Below it (but still a
// match) is genuinely ambiguous, so we ask the user.
const MEM_ACCEPT_SIM = 0.85;
// Words that commonly come back from speech-to-text as a near-homophone, or
// that get slurred together in fast recitation. These let the matcher anticipate
// what a word "should" have sounded like and offer a "did you mean" confirmation.
const MEM_SOUNDALIKE_PAIRS = [
  ['and', 'an'],
  ['to', 'too'], ['to', 'two'], ['too', 'two'],
  ['their', 'there'], ['their', 'theyre'], ['there', 'theyre'],
  ['your', 'youre'], ['its', 'its'],
  ['here', 'hear'], ['no', 'know'], ['knew', 'new'],
  ['son', 'sun'], ['for', 'four'], ['for', 'fore'],
  ['be', 'bee'], ['by', 'buy'], ['by', 'bye'],
  ['whose', 'whos'], ['were', 'where'], ['were', 'wear'],
  ['thee', 'thy'], ['thou', 'though'], ['hath', 'has'],
  ['o', 'oh'], ['ye', 'yee'], ['holy', 'wholly'],
  ['peace', 'piece'], ['grace', 'graced'], ['lord', 'lords'],
  ['through', 'thru'], ['unto', 'into'], ['will', 'well']
];
const MEM_CONTRACTIONS = {
  "cant": "can not",
  "cannot": "can not",
  "couldnt": "could not",
  "didnt": "did not",
  "doesnt": "does not",
  "dont": "do not",
  "hadnt": "had not",
  "hasnt": "has not",
  "havent": "have not",
  "hes": "he is",
  "heres": "here is",
  "im": "i am",
  "isnt": "is not",
  "lets": "let us",
  "shes": "she is",
  "shouldnt": "should not",
  "thats": "that is",
  "theres": "there is",
  "theyre": "they are",
  "wasnt": "was not",
  "weve": "we have",
  "whos": "who is",
  "wont": "will not",
  "wouldnt": "would not",
  "youre": "you are"
};

// Spoken numbers come back from speech-to-text as words ("twelve") while a verse
// may print digits ("12"), or vice versa. Canonicalizing both sides to the same
// token lets the matcher line them up. The mapping only has to be internally
// consistent — both target and spoken use it — so it does not need to be a true
// numeric value (e.g. hundred → "100" on both sides still aligns).
const MEM_NUMBER_CANON = {
  zero:'0', one:'1', two:'2', three:'3', four:'4', five:'5', six:'6', seven:'7',
  eight:'8', nine:'9', ten:'10', eleven:'11', twelve:'12', thirteen:'13',
  fourteen:'14', fifteen:'15', sixteen:'16', seventeen:'17', eighteen:'18',
  nineteen:'19', twenty:'20', thirty:'30', forty:'40', fourty:'40', fifty:'50',
  sixty:'60', seventy:'70', eighty:'80', ninety:'90', hundred:'100',
  thousand:'1000', million:'1000000',
  first:'1st', second:'2nd', third:'3rd', fourth:'4th', fifth:'5th', sixth:'6th',
  seventh:'7th', eighth:'8th', ninth:'9th', tenth:'10th'
};

function _memNormWord(piece = '') {
  const w = String(piece || '').toLowerCase().replace(/['‘’]/g, '');
  return MEM_NUMBER_CANON[w] || w;
}

// Recitation target words, kept 1:1 with the on-screen word tokens so the
// "what I heard" diff can color each printed word by its result.
function _memReciteWords(text = '') {
  const out = [];
  _memRenderTokenWords(text, piece => { out.push(_memNormWord(piece)); return ''; });
  return out;
}

// Spoken words normalized the same way as the target (apostrophes dropped,
// numbers canonicalized), with fillers, stutters, and run-together pairs handled.
function _memReciteSpokenWords(transcript = '', targetWords = []) {
  const targetSet = new Set(targetWords);
  const joinedPairs = new Map();
  // Longest run of each word repeated back-to-back in the actual verse (e.g.
  // "holy holy holy" → 3). Anything beyond that, when a reciter says a word
  // again right after itself, is treated as them re-reading aloud / stumbling
  // — not a real duplicate — and is collapsed away so it costs nothing.
  const targetMaxRun = new Map();
  for (let i = 0; i < targetWords.length;) {
    let j = i;
    while (j < targetWords.length && targetWords[j] === targetWords[i]) j++;
    targetMaxRun.set(targetWords[i], Math.max(targetMaxRun.get(targetWords[i]) || 0, j - i));
    i = j;
  }
  targetWords.forEach((word, idx) => {
    if (idx < targetWords.length - 1) joinedPairs.set(`${word}${targetWords[idx + 1]}`, [word, targetWords[idx + 1]]);
  });
  const allowedRun = word => targetMaxRun.get(word) || 1;
  const rawWords = _memNormalizeSpeechText(transcript)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(_memNormWord);
  const raw = _memApplySpeechCorrections(rawWords, targetSet);
  const out = [];
  let runWord = null, runCount = 0;
  const push = word => {
    if (word === runWord) {
      if (runCount >= allowedRun(word)) return; // immediate repeat beyond the verse's own → drop
      runCount += 1;
    } else {
      runWord = word;
      runCount = 1;
    }
    out.push(word);
  };
  raw.forEach(word => {
    if (!targetSet.has(word) && joinedPairs.has(word)) {
      joinedPairs.get(word).forEach(push);
      return;
    }
    if (MEM_FILLER_WORDS.has(word) && !targetSet.has(word)) return;
    push(word);
  });
  return out;
}

function openMemorizationPage() {
  setNavActive('memorization');
  hideBottomNav();
  showScreen('memorizationPage');
  hideBottomNav();
  closeMemorizationWorkshop();
  startMemorizationPage();
  setTimeout(_applyPendingAppUpdateReload, 50);
}

let _memHubTab = 'new';

function setMemorizationHubTab(tab) {
  _memHubTab = tab === 'library' ? 'library' : 'new';
  document.getElementById('memHubTabNew')?.classList.toggle('active', _memHubTab === 'new');
  document.getElementById('memHubTabLibrary')?.classList.toggle('active', _memHubTab === 'library');
  document.getElementById('memHubNew')?.classList.toggle('hidden', _memHubTab !== 'new');
  document.getElementById('memHubLibrary')?.classList.toggle('hidden', _memHubTab !== 'library');
  document.querySelector('.mem-hub-scroll')?.scrollTo({ top: 0 });
  if (_memHubTab === 'library') renderMemorizationSavedList();
}

function openMemorizationWorkshop() {
  document.getElementById('memHubView')?.classList.add('hidden');
  document.getElementById('memWorkshopView')?.classList.remove('hidden');
  document.querySelector('.mem-workshop-scroll')?.scrollTo({ top: 0 });
  updateMemorizationProgressUI();
  renderMemorizationPractice();
}

function closeMemorizationWorkshop() {
  if (_memRecording) { try { _memRecognition?.stop?.(); } catch {} _memRecording = false; _memReciting = false; }
  closeMemorizationProgress();
  document.getElementById('memWorkshopView')?.classList.add('hidden');
  document.getElementById('memHubView')?.classList.remove('hidden');
  renderMemorizationSavedList();
}

function _memEsc(value = '') {
  return String(value || '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function _memStorageKey(id = _memCurrent?.id || '') {
  return `memorizationProgress:${id}`;
}

function _memHash(text = '') {
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash) ^ text.charCodeAt(i);
  return (hash >>> 0).toString(36);
}

function _memModeLabel(mode = '') {
  return ({
    read: 'Read',
    third: 'Every 3rd',
    letters: 'First letter',
    blank: 'Fill blanks',
    scramble: 'Scramble',
    progressive: 'Vanish',
    voice: 'Voice recitation'
  })[mode] || 'Practice';
}

function _memGetProgress(id = _memCurrent?.id || '') {
  if (!id) return _memNormalizeProgress(null);
  try { return _memNormalizeProgress(JSON.parse(localStorage.getItem(_memStorageKey(id)) || '{}')); }
  catch { return _memNormalizeProgress(null); }
}

function _memNormalizeProgress(raw) {
  const progress = raw && typeof raw === 'object' ? raw : {};
  return {
    attempts: Number(progress.attempts || 0),
    best: Number(progress.best || 0),
    last: Number(progress.last || 0),
    updatedAt: Number(progress.updatedAt || 0),
    history: Array.isArray(progress.history) ? progress.history.slice(-40) : [],
    weakWords: progress.weakWords && typeof progress.weakWords === 'object' ? progress.weakWords : {},
    weakPhrases: progress.weakPhrases && typeof progress.weakPhrases === 'object' ? progress.weakPhrases : {},
    modeStats: progress.modeStats && typeof progress.modeStats === 'object' ? progress.modeStats : {}
  };
}

function _memBumpCountMap(map = {}, values = [], weight = 1) {
  const next = { ...(map || {}) };
  values.filter(Boolean).forEach(value => {
    const key = String(value).toLowerCase().trim();
    if (!key) return;
    next[key] = Number(next[key] || 0) + weight;
  });
  return next;
}

function _memTopEntries(map = {}, limit = 6) {
  return Object.entries(map || {})
    .filter(([key, count]) => key && Number(count) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]) || a[0].localeCompare(b[0]))
    .slice(0, limit);
}

function _memSaveProgress(score, details = {}) {
  if (!_memCurrent?.id) return;
  const prev = _memGetProgress(_memCurrent.id);
  const cleanScore = Math.max(0, Math.min(100, Math.round(Number(score || 0))));
  const mode = details.mode || _memMode || 'read';
  const missingWords = Array.isArray(details.missingWords) ? details.missingWords : [];
  const addedWords = Array.isArray(details.addedWords) ? details.addedWords : [];
  const weakPhrases = Array.isArray(details.weakPhrases) ? details.weakPhrases : [];
  const fuzzyMatches = Array.isArray(details.fuzzyMatches) ? details.fuzzyMatches : [];
  const modePrev = prev.modeStats?.[mode] || {};
  const historyItem = {
    ts: Date.now(),
    mode,
    label: details.label || _memModeLabel(mode),
    score: cleanScore,
    missingWords: missingWords.slice(0, 30),
    addedWords: addedWords.slice(0, 20),
    weakPhrases: weakPhrases.slice(0, 10),
    fuzzyMatches: fuzzyMatches.slice(0, 12).map(item => ({
      target: item.target,
      spoken: item.spoken,
      sim: Number(item.sim || 0)
    }))
  };
  const next = {
    ...prev,
    attempts: prev.attempts + 1,
    best: Math.max(prev.best, cleanScore),
    last: cleanScore,
    updatedAt: historyItem.ts,
    history: [...prev.history, historyItem].slice(-40),
    weakWords: _memBumpCountMap(prev.weakWords, missingWords, 1),
    weakPhrases: _memBumpCountMap(prev.weakPhrases, weakPhrases, 1),
    modeStats: {
      ...prev.modeStats,
      [mode]: {
        attempts: Number(modePrev.attempts || 0) + 1,
        best: Math.max(Number(modePrev.best || 0), cleanScore),
        last: cleanScore,
        updatedAt: historyItem.ts
      }
    }
  };
  localStorage.setItem(_memStorageKey(_memCurrent.id), JSON.stringify(next));
  _memUpsertSavedPassage(_memCurrent, next);
  _memAwardMemorizedXP(_memCurrent, next.best);
  updateMemorizationProgressUI();
  renderMemorizationProgress();
}

// Award XP the first time a passage is truly memorized (a perfect spoken
// recitation, best === 100). Longer references are worth more, so a single
// short verse earns far less than a long multi-verse passage.
const MEM_XP_KEY_PREFIX = 'memorizationXPAwarded:';
function _memAwardMemorizedXP(passage, best) {
  if (!passage?.id || !passage?.text || Number(best || 0) < 100) return;
  const key = MEM_XP_KEY_PREFIX + passage.id;
  if (localStorage.getItem(key) === '1') return; // one-and-done per passage
  // Don't burn the one-time flag if the profile/XP system isn't ready yet.
  if (typeof addXP !== 'function' || typeof profileData === 'undefined' || !profileData) return;
  localStorage.setItem(key, '1');
  const words = _memReciteWords(passage.text).length;
  // Base reward + per-word scaling, capped so it stays reasonable — longer
  // references are worth meaningfully more than a single short verse.
  const xp = Math.max(20, Math.min(400, Math.round(20 + words * 5)));
  addXP(xp, `Memorized ${passage.ref || 'a passage'}! (${words} words)`, true);
}

function _memSavedList() {
  try {
    const list = JSON.parse(localStorage.getItem(MEM_SAVED_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function _memPersistSavedList(list) {
  localStorage.setItem(MEM_SAVED_KEY, JSON.stringify(list.slice(0, 80)));
}

function _memUpsertSavedPassage(passage = _memCurrent, progress = _memGetProgress(passage?.id || '')) {
  if (!passage?.id || !passage?.text) return;
  const list = _memSavedList().filter(item => item.id !== passage.id);
  const best = Number(progress?.best || 0);
  list.unshift({
    id: passage.id,
    ref: passage.ref || 'Saved passage',
    version: passage.version || 'Custom',
    text: passage.text,
    best,
    status: best >= 100 ? 'memorized' : 'work',
    updatedAt: Date.now()
  });
  _memPersistSavedList(list);
  renderMemorizationSavedList();
}

function renderMemorizationSavedList() {
  const el = document.getElementById('memSavedList');
  if (!el) return;
  document.getElementById('memSavedTabAll')?.classList.toggle('active', _memSavedFilter === 'all');
  document.getElementById('memSavedTabWork')?.classList.toggle('active', _memSavedFilter === 'work');
  document.getElementById('memSavedTabMemorized')?.classList.toggle('active', _memSavedFilter === 'memorized');
  const all = _memSavedList();
  const list = all.filter(item => _memSavedFilter === 'all' || item.status === _memSavedFilter);
  if (!list.length) {
    const empty = _memSavedFilter === 'memorized'
      ? 'Perfect recitations will show up here.'
      : _memSavedFilter === 'work'
        ? 'Verses you are still practicing will show up here.'
        : 'Loaded verses will save here.';
    el.innerHTML = `<p class="mem-empty">${empty}</p>`;
    return;
  }
  el.innerHTML = list.map(item => {
    const status = item.status === 'memorized' ? 'Memorized' : 'Work in progress';
    const icon = item.status === 'memorized' ? 'verified' : 'pending_actions';
    return `<article class="mem-saved-item ${item.id === _memCurrent?.id ? 'active' : ''}">
      <button class="mem-saved-main" onclick="openMemorizationSaved('${_memEsc(item.id)}')">
        <span class="material-symbols-outlined">${icon}</span>
        <span><strong>${_memEsc(item.ref)}</strong><small>${_memEsc(status)} | ${Math.round(Number(item.best || 0))}% best</small></span>
      </button>
      <button class="mem-saved-delete" onclick="deleteMemorizationSaved('${_memEsc(item.id)}')" aria-label="Remove saved passage"><span class="material-symbols-outlined">close</span></button>
    </article>`;
  }).join('');
}

function setMemorizationSavedFilter(filter) {
  _memSavedFilter = ['work', 'memorized'].includes(filter) ? filter : 'all';
  renderMemorizationSavedList();
}

function openMemorizationSaved(id) {
  const item = _memSavedList().find(saved => saved.id === id);
  if (!item) return;
  _memCurrent = { id: item.id, ref: item.ref, version: item.version, text: item.text };
  _memMode = 'read';
  document.querySelectorAll('.mem-mode-wheel button').forEach(btn => btn.classList.toggle('active', btn.dataset.mode === 'read'));
  localStorage.setItem('memorizationLastPassage', JSON.stringify(_memCurrent));
  document.getElementById('memFeedback').innerHTML = '';
  _memSetRecitationStatus('Ready when you are.');
  updateMemorizationProgressUI();
  openMemorizationWorkshop();
}

function deleteMemorizationSaved(id) {
  _memPersistSavedList(_memSavedList().filter(item => item.id !== id));
  if (_memCurrent?.id === id) {
    _memCurrent = null;
    localStorage.removeItem('memorizationLastPassage');
    document.getElementById('memFeedback').innerHTML = '';
    _memSetRecitationStatus('Ready when you are.');
    renderMemorizationPractice();
  }
  updateMemorizationProgressUI();
}

function _memNormalizeSpeechText(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\b([a-z]+)'(s|re|ve|ll|d|m|t)\b/g, '$1$2')
    .replace(/\b([a-z]+)in'\b/g, '$1ing');
}

function _memIsWordToken(token = '') {
  return /[A-Za-z0-9]/.test(token);
}

function _memRenderTokenWords(text = '', renderWord) {
  let wordIndex = 0;
  return _memDisplayTokens(text).map(part => {
    if (/^\s+$/.test(part)) return part;
    const pieces = part.match(/[A-Za-z0-9]+(?:['\u2019][A-Za-z0-9]+)?|[^A-Za-z0-9]+/g) || [];
    return pieces.map(piece => {
      if (!/[A-Za-z0-9]/.test(piece)) return _memEsc(piece);
      wordIndex += 1;
      return renderWord(piece, wordIndex);
    }).join('');
  }).join('');
}

async function startMemorizationPage() {
  await loadRhemaScripts().catch(() => {});
  await _rhemaLoadDataFile('rhema-bsb.js').catch(() => {}); // BSB is a Memorize option
  if (typeof _syncRhemaEnglishAlias === 'function') _syncRhemaEnglishAlias();
  _populateVersionSelect(document.getElementById('memVersionSelect'));
  populateMemorizationBooks();
  setMemorizationSource(_memSource);
  if (!_memCurrent) {
    try {
      const saved = JSON.parse(localStorage.getItem('memorizationLastPassage') || 'null');
      if (saved?.text) _memCurrent = saved;
    } catch {}
  }
  setMemorizationHubTab(_memSavedList().length ? _memHubTab : 'new');
  updateMemorizationProgressUI();
  renderMemorizationSavedList();
}

function setMemorizationSource(source) {
  _memSource = source === 'paste' ? 'paste' : 'verse';
  document.getElementById('memVerseSource')?.classList.toggle('hidden', _memSource !== 'verse');
  document.getElementById('memPasteSource')?.classList.toggle('hidden', _memSource !== 'paste');
  document.getElementById('memSourceVerseBtn')?.classList.toggle('active', _memSource === 'verse');
  document.getElementById('memSourcePasteBtn')?.classList.toggle('active', _memSource === 'paste');
  updateMemorizationCopyLink();
}

function populateMemorizationBooks() {
  const sel = document.getElementById('memBookSelect');
  if (!sel) return;
  const books = window.RhemaEnglishBooks || window.RhemaMSBBooks || window.RhemaBSBBooks || [];
  const current = sel.value || 'JOH';
  sel.innerHTML = books.map(book => `<option value="${_memEsc(book.code)}">${_memEsc(book.name)}</option>`).join('');
  if ([...sel.options].some(o => o.value === current)) sel.value = current;
  else if ([...sel.options].some(o => o.value === 'JOH')) sel.value = 'JOH';
  populateMemorizationChapters();
}

function _memSelectedVersion() {
  const v = document.getElementById('memVersionSelect')?.value;
  if (v === 'MSB' || v === 'BSB') return v;
  if (v && typeof VS_VERSION_INFO !== 'undefined' && VS_VERSION_INFO[v] && !VS_VERSION_INFO[v].local) return v;
  return 'MSB';
}

// Fill a <select> with every version from the registry (main + additional).
function _populateVersionSelect(sel) {
  if (!sel || typeof VS_VERSIONS === 'undefined') return;
  if (sel.dataset.verCount === String(VS_VERSIONS.length)) return;
  const keep = sel.value;
  const opt = (v) => `<option value="${v.code}">${v.code}</option>`;
  sel.innerHTML =
    VS_VERSIONS.filter(v => !v.more).map(opt).join('') +
    `<optgroup label="Additional versions">${VS_VERSIONS.filter(v => v.more).map(opt).join('')}</optgroup>`;
  sel.dataset.verCount = String(VS_VERSIONS.length);
  if (keep && [...sel.options].some(o => o.value === keep)) sel.value = keep;
}

// Book/chapter/verse structure source. API versions (NIV/NKJV/NASB) borrow the
// MSB structure for the dropdowns — chapter and verse numbering match.
function _memEnglishData() {
  return _memSelectedVersion() === 'BSB' ? window.RhemaBSB : window.RhemaMSB;
}

// The selected chapter's verse map in the selected version. For API versions it
// reads the downloaded chapter block; null means the block isn't on device yet.
function _memChapterData(book, chapter) {
  const v = _memSelectedVersion();
  if (v === 'MSB' || v === 'BSB') return _memEnglishData()?.[book]?.[String(chapter)] || {};
  const chap = typeof _vsChapterFromMemory === 'function' && _vsChapterFromMemory(v, book, String(chapter));
  return chap || null;
}

// Kick the ~250-verse block download for the selected passage and rerun `then`
// when it lands (same permanent IndexedDB cache the Rhema reader fills).
function _memEnsureChapter(then) {
  const v = _memSelectedVersion();
  const book = document.getElementById('memBookSelect')?.value;
  const chapter = document.getElementById('memChapterSelect')?.value;
  if (!book || !chapter || typeof _vsEnsureChapter !== 'function') return;
  _vsEnsureChapter(v, book, String(chapter)).then((chap) => {
    if (!chap) return;
    if (_memSelectedVersion() === v && document.getElementById('memBookSelect')?.value === book &&
        document.getElementById('memChapterSelect')?.value === chapter) then();
  }).catch(() => {});
}

function populateMemorizationChapters() {
  const book = document.getElementById('memBookSelect')?.value;
  const sel = document.getElementById('memChapterSelect');
  const data = _memEnglishData()?.[book] || {};
  if (!sel) return;
  const current = sel.value || '3';
  const chapters = Object.keys(data).map(Number).sort((a, b) => a - b);
  sel.innerHTML = chapters.map(ch => `<option value="${ch}">${ch}</option>`).join('');
  if (chapters.includes(Number(current))) sel.value = current;
  populateMemorizationVerses();
}

function populateMemorizationVerses() {
  const book = document.getElementById('memBookSelect')?.value;
  const chapter = document.getElementById('memChapterSelect')?.value;
  const startSel = document.getElementById('memStartVerseSelect');
  const endSel = document.getElementById('memEndVerseSelect');
  const data = _memEnglishData()?.[book]?.[chapter] || {};
  if (!startSel || !endSel) return;
  const currentStart = startSel.value || '16';
  const verses = Object.keys(data).map(Number).sort((a, b) => a - b);
  const html = verses.map(v => `<option value="${v}">${v}</option>`).join('');
  startSel.innerHTML = html;
  endSel.innerHTML = html;
  if (verses.includes(Number(currentStart))) startSel.value = currentStart;
  endSel.value = startSel.value || verses[0] || '';
}

function syncMemorizationEndVerse() {
  const start = Number(document.getElementById('memStartVerseSelect')?.value || 1);
  const endSel = document.getElementById('memEndVerseSelect');
  if (endSel && Number(endSel.value || 0) < start) endSel.value = String(start);
}

function _memCurrentRefParts() {
  const version = _memSelectedVersion();
  const book = document.getElementById('memBookSelect')?.value;
  const chapter = Number(document.getElementById('memChapterSelect')?.value || 1);
  const start = Number(document.getElementById('memStartVerseSelect')?.value || 1);
  const end = Math.max(start, Number(document.getElementById('memEndVerseSelect')?.value || start));
  const bookName = (window.RhemaEnglishBooks || []).find(b => b.code === book)?.name || (typeof RHEMA_BOOK_NAMES !== 'undefined' ? RHEMA_BOOK_NAMES[book] : '') || book;
  return { version, book, bookName, chapter, start, end };
}

function _memRefLabel({ bookName, chapter, start, end, version } = {}) {
  const range = start === end ? `${chapter}:${start}` : `${chapter}:${start}-${end}`;
  return `${bookName || 'Passage'} ${range}${version ? ` ${version}` : ''}`;
}

function updateMemorizationCopyLink() {
  const el = document.getElementById('memCopyLinkText');
  if (el) {
    const parts = _memCurrentRefParts();
    el.textContent = `Find ${parts.bookName || 'passage'} ${parts.start === parts.end ? `${parts.chapter}:${parts.start}` : `${parts.chapter}:${parts.start}-${parts.end}`}`;
  }
  const pasteFind = document.getElementById('memPasteFindText');
  if (pasteFind) {
    const ref = (document.getElementById('memPasteRef')?.value || '').trim();
    pasteFind.textContent = ref ? `Find ${ref}` : 'Find verse';
  }
  _memUpdateVersePreview();
}

function _memSelectedPassageText() {
  const parts = _memCurrentRefParts();
  const data = _memChapterData(parts.book, parts.chapter);
  if (data === null) return { parts, text: '', pending: true };
  const verses = [];
  for (let v = parts.start; v <= parts.end; v++) {
    if (data[String(v)]) verses.push(data[String(v)]);
  }
  return { parts, text: verses.join(' ') };
}

function _memUpdateVersePreview() {
  const el = document.getElementById('memVersePreview');
  if (!el) return;
  const { parts, text, pending } = _memSelectedPassageText();
  if (pending) {
    if (typeof _vsBookInScope === 'function' && !_vsBookInScope(parts.version, parts.book)) {
      el.innerHTML = `<p class="mem-empty">${_memEsc(parts.version)} covers the ${_memEsc(_vsScopeLabel(parts.version))} only — pick another version for this book.</p>`;
      return;
    }
    if (typeof _vsTransLimited === 'function' ? _vsTransLimited(parts.version)
      : (typeof _vsIsApiLimited === 'function' && _vsIsApiLimited())) {
      el.innerHTML = `<p class="mem-empty">${_memEsc(parts.version)} can't load right now (${typeof _vsLimitLabel === 'function' ? _vsLimitLabel(parts.version) : 'monthly'} limit reached). Pick MSB or BSB, or try again later.</p>`;
      return;
    }
    const memStream = typeof VS_VERSION_INFO !== 'undefined' && VS_VERSION_INFO[parts.version]?.stream;
    el.innerHTML = memStream
      ? `<p class="mem-empty">Loading ${_memEsc(parts.version)}&hellip;</p>`
      : `<p class="mem-empty">Downloading ${_memEsc(parts.version)}&hellip; it saves to your device and stays.</p>`;
    _memEnsureChapter(() => _memUpdateVersePreview());
    return;
  }
  if (!text) { el.innerHTML = '<p class="mem-empty">Pick a reference to preview it here.</p>'; return; }
  el.innerHTML = `<span class="mem-preview-ref">${_memEsc(_memRefLabel(parts))}</span><p>${_memEsc(text)}</p>`;
}

function _memBibleHubBookPath(bookName = '') {
  return String(bookName || '').toLowerCase().replace(/song of solomon/, 'songs').replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') || 'john';
}

function openMemorizationCopySource() {
  let url;
  if (_memSource === 'verse') {
    // BibleHub's single-verse page lists every major translation side by side,
    // so it is the cleanest place to copy the exact reference in any version.
    const parts = _memCurrentRefParts();
    url = `https://biblehub.com/${_memBibleHubBookPath(parts.bookName)}/${parts.chapter}-${parts.start}.htm`;
  } else {
    // Keep the web query short so the first result is a copyable verse page.
    // The translation is folded in here, so the user never types it into Google.
    const ref = (document.getElementById('memPasteRef')?.value || '').trim();
    const translation = (document.getElementById('memPasteTranslation')?.value || '').trim();
    const query = [ref || 'Bible verse', translation].filter(Boolean).join(' ');
    url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
  }
  window.open(url, '_blank', 'noopener');
}

function loadMemorizationPassage() {
  const parts = _memCurrentRefParts();
  const data = _memChapterData(parts.book, parts.chapter);
  if (data === null) {
    if (typeof _vsBookInScope === 'function' && !_vsBookInScope(parts.version, parts.book)) {
      _showStudyToast(`${parts.version} covers the ${_vsScopeLabel(parts.version)} only`);
      return;
    }
    if (typeof _vsTransLimited === 'function' ? _vsTransLimited(parts.version)
      : (typeof _vsIsApiLimited === 'function' && _vsIsApiLimited())) {
      _showStudyToast(`${parts.version} can't load right now (${typeof _vsLimitLabel === 'function' ? _vsLimitLabel(parts.version) : 'monthly'} limit)`);
      return;
    }
    _showStudyToast(`${typeof VS_VERSION_INFO !== 'undefined' && VS_VERSION_INFO[parts.version]?.stream ? 'Loading' : 'Downloading'} ${parts.version}…`);
    _memEnsureChapter(() => loadMemorizationPassage());
    return;
  }
  const verses = [];
  for (let v = parts.start; v <= parts.end; v++) {
    const text = data[String(v)];
    if (text) verses.push(text);
  }
  if (!verses.length) { _showStudyToast('Could not load that passage yet'); return; }
  setMemorizationCurrent({
    id: `verse:${parts.version}:${parts.book}:${parts.chapter}:${parts.start}-${parts.end}`,
    ref: _memRefLabel(parts),
    version: parts.version,
    text: verses.join(' ')
  });
}

function loadMemorizationPastedText() {
  const text = document.getElementById('memPasteText')?.value.trim() || '';
  const ref = document.getElementById('memPasteRef')?.value.trim() || 'Pasted passage';
  if (_memWords(text).length < 3) { _showStudyToast('Paste a little more text first'); return; }
  setMemorizationCurrent({ id: `paste:${_memHash(ref + ':' + text)}`, ref, version: 'Custom', text });
}

function setMemorizationCurrent(next) {
  _memCurrent = next;
  _memMode = 'read';
  document.querySelectorAll('.mem-mode-wheel button').forEach(btn => btn.classList.toggle('active', btn.dataset.mode === 'read'));
  localStorage.setItem('memorizationLastPassage', JSON.stringify(next));
  _memUpsertSavedPassage(next);
  document.getElementById('memFeedback').innerHTML = '';
  _memSetRecitationStatus('Ready when you are.');
  updateMemorizationProgressUI();
  openMemorizationWorkshop();
}

function updateMemorizationProgressUI() {
  const refEl = document.getElementById('memCurrentRef');
  const headerEl = document.getElementById('memHeaderTitle');
  const bestEl = document.getElementById('memBestScore');
  const suggestion = document.getElementById('memSuggestion');
  if (refEl) refEl.textContent = _memCurrent?.ref || 'Choose a passage';
  if (headerEl) headerEl.textContent = _memCurrent?.ref || 'Choose a passage';
  const progress = _memGetProgress();
  const overall = _memOverallScore(progress);
  if (bestEl) bestEl.textContent = `${overall}%`;
  if (!suggestion) return;
  const triedVoice = Number(progress.modeStats?.voice?.attempts || 0) > 0;
  let html = '';
  if (_memCurrent && overall >= 88 && !triedVoice) html = '<strong>Drills look great.</strong> Recite it out loud to lock in the score.';
  else if (_memCurrent && overall >= 92) html = '<strong>You are cooking.</strong> Final round is ready when you are.';
  else if (_memCurrent && overall >= 78 && !['progressive','blank'].includes(_memMode)) html = '<strong>Looks like it is sticking.</strong> Try Vanish or Fill Blanks for a cleaner challenge.';
  suggestion.innerHTML = html;
  suggestion.classList.toggle('hidden', !html);
  renderMemorizationSavedList();
}

// A single drill (one Scramble or one Fill-blanks pass) should NOT make the
// passage look 99% memorized. The headline number blends the scored modes,
// scales by how many different drills have actually been tried, and treats a
// spoken recitation as the authoritative test of real memorization.
function _memOverallScore(progress = _memGetProgress()) {
  const ms = progress.modeStats || {};
  const bestOf = mode => Number(ms[mode]?.best || 0);
  const tried = mode => Number(ms[mode]?.attempts || 0) > 0;
  // Drills that support memorization (everything except spoken recitation).
  const support = [
    { mode: 'blank', weight: 1.0 },
    { mode: 'third', weight: 0.85 },
    { mode: 'scramble', weight: 0.7 }
  ];
  let triedWeight = 0, weightedSum = 0, totalWeight = 0;
  support.forEach(({ mode, weight }) => {
    totalWeight += weight;
    if (tried(mode)) { triedWeight += weight; weightedSum += weight * bestOf(mode); }
  });
  const supportAvg = triedWeight ? weightedSum / triedWeight : 0;
  const supportCoverage = totalWeight ? triedWeight / totalWeight : 0;
  // Drill score is held back until several different drills agree.
  const supportScore = supportAvg * (0.45 + 0.4 * supportCoverage);
  if (!tried('voice')) {
    // No spoken check yet: drills alone can never read as fully memorized.
    return Math.round(Math.max(0, Math.min(90, supportScore)));
  }
  const voice = bestOf('voice');
  if (voice >= 100) return 100;
  // Spoken recitation leads; drills nudge it up a little.
  const blended = Math.max(voice, voice * 0.9 + supportScore * 0.1);
  return Math.round(Math.max(0, Math.min(99, blended)));
}

function _memProgressReadiness(progress = _memGetProgress()) {
  const overall = _memOverallScore(progress);
  const attempts = Number(progress.attempts || 0);
  const triedVoice = Number(progress.modeStats?.voice?.attempts || 0) > 0;
  if (!attempts) return { label: 'Not checked yet', copy: 'Try Fill blanks, Scramble, or a voice recitation and this will start learning your weak spots.' };
  if (overall >= 100) return { label: 'Memorized', copy: 'Perfect spoken recitation is on the board. Keep it warm with a quick review later.' };
  if (overall >= 95) return { label: 'Almost locked', copy: 'You are close enough that the last few misses matter. Drill the weak phrases below.' };
  if (overall >= 85) return { label: 'Very close', copy: triedVoice ? 'The shape is there. Tighten the specific words that keep falling out.' : 'Strong on the drills — now prove it with a spoken recitation to lock it in.' };
  if (overall >= 70) return { label: 'Taking shape', copy: 'You know the road. Use Vanish or Fill blanks before the next spoken check.' };
  if (overall >= 45) return { label: 'Building fast', copy: triedVoice ? 'Good progress. Keep reciting and chip away at the weak words below.' : 'Nice start on the drills. Mix in another mode, then recite it out loud.' };
  return { label: 'Still building', copy: 'Stay slow and honest. Read it once, then use First letter before trying to recite.' };
}

function _memProgressRecommendation(progress = _memGetProgress()) {
  const topWords = _memTopEntries(progress.weakWords, 3).map(([word]) => word);
  const topPhrases = _memTopEntries(progress.weakPhrases, 2).map(([phrase]) => phrase);
  const latest = progress.history?.[progress.history.length - 1];
  if (!progress.attempts) return 'Start with Fill blanks, then finish with one voice recitation so the app can build a real progress profile.';
  if (topPhrases.length) return `Work this phrase next: "${topPhrases[0]}". Use First letter or Vanish, then recite again.`;
  if (topWords.length) return `The words to slow down on are ${topWords.map(w => `"${w}"`).join(', ')}.`;
  if (latest?.mode === 'scramble' && Number(latest.score || 0) < 90) return 'Run Scramble once more, then say it out loud without looking.';
  if (Number(progress.best || 0) >= 92) return 'Try the final voice round again. You are in striking distance.';
  return 'Use Vanish until the verse still feels natural with most words hidden.';
}

function renderMemorizationProgress() {
  const sheet = document.getElementById('memProgressSheet');
  const content = document.getElementById('memProgressContent');
  const title = document.getElementById('memProgressTitle');
  if (!sheet || sheet.classList.contains('hidden') || !content) return;
  if (title) title.textContent = _memCurrent?.ref || 'Passage';
  if (!_memCurrent?.id) {
    content.innerHTML = '<p class="mem-empty">Load a passage first and I will track progress here.</p>';
    return;
  }
  const progress = _memGetProgress(_memCurrent.id);
  const readiness = _memProgressReadiness(progress);
  const overall = _memOverallScore(progress);
  const topWords = _memTopEntries(progress.weakWords, 8);
  const topPhrases = _memTopEntries(progress.weakPhrases, 5);
  const modeStats = Object.entries(progress.modeStats || {})
    .sort((a, b) => Number(b[1]?.updatedAt || 0) - Number(a[1]?.updatedAt || 0));
  const recent = (progress.history || []).slice(-5).reverse();
  content.innerHTML = `
    <section class="mem-progress-hero">
      <div><span class="mem-kicker">How close?</span><strong>${_memEsc(readiness.label)}</strong><p>${_memEsc(readiness.copy)}</p></div>
      <div class="mem-progress-ring"><strong>${overall}%</strong><span>memorized</span></div>
    </section>
    <div class="mem-progress-stats">
      <div><strong>${Math.round(progress.best || 0)}%</strong><span>best run</span></div>
      <div><strong>${Number(progress.attempts || 0)}</strong><span>checks</span></div>
      <div><strong>${recent[0] ? _memEsc(_memModeLabel(recent[0].mode)) : 'None'}</strong><span>last mode</span></div>
    </div>
    <section class="mem-progress-block">
      <div class="mem-progress-block-head"><span class="material-symbols-outlined">target</span><strong>Work this next</strong></div>
      <p>${_memEsc(_memProgressRecommendation(progress))}</p>
    </section>
    <section class="mem-progress-block">
      <div class="mem-progress-block-head"><span class="material-symbols-outlined">psychology_alt</span><strong>Weakest words</strong></div>
      ${topWords.length ? `<div class="mem-chip-list">${topWords.map(([word, count]) => `<span>${_memEsc(word)} <small>x${Number(count)}</small></span>`).join('')}</div>` : '<p>No repeated weak words yet. Nice and mysterious.</p>'}
    </section>
    <section class="mem-progress-block">
      <div class="mem-progress-block-head"><span class="material-symbols-outlined">format_quote</span><strong>Weakest phrases</strong></div>
      ${topPhrases.length ? `<div class="mem-phrase-list">${topPhrases.map(([phrase, count]) => `<span>${_memEsc(phrase)} <small>x${Number(count)}</small></span>`).join('')}</div>` : '<p>Phrase-level trouble spots will show after recitation or scramble checks.</p>'}
    </section>
    <section class="mem-progress-block">
      <div class="mem-progress-block-head"><span class="material-symbols-outlined">checklist</span><strong>Tool checks</strong></div>
      ${modeStats.length ? `<div class="mem-mode-stats">${modeStats.map(([mode, stat]) => `<div><strong>${_memEsc(_memModeLabel(mode))}</strong><span>${Math.round(Number(stat.best || 0))}% best | ${Number(stat.attempts || 0)} checks</span></div>`).join('')}</div>` : '<p>Fill blanks, Scramble, and Voice recitation can score and save progress.</p>'}
    </section>
    <section class="mem-progress-block">
      <div class="mem-progress-block-head"><span class="material-symbols-outlined">history</span><strong>Recent checks</strong></div>
      ${recent.length ? `<div class="mem-recent-checks">${recent.map(item => `<div><strong>${Math.round(Number(item.score || 0))}%</strong><span>${_memEsc(item.label || _memModeLabel(item.mode))}</span></div>`).join('')}</div>` : '<p>No checks yet.</p>'}
    </section>`;
}

function openMemorizationProgress() {
  document.getElementById('memProgressSheet')?.classList.remove('hidden');
  renderMemorizationProgress();
}

function closeMemorizationProgress() {
  document.getElementById('memProgressSheet')?.classList.add('hidden');
}

function setMemorizationMode(mode) {
  _memMode = ['read','third','letters','blank','scramble','progressive'].includes(mode) ? mode : 'read';
  document.querySelectorAll('.mem-mode-wheel button').forEach(btn => btn.classList.toggle('active', btn.dataset.mode === _memMode));
  renderMemorizationPractice();
}

function renderMemorizationPractice() {
  const card = document.getElementById('memPracticeCard');
  if (!card) return;
  updateMemorizationProgressUI();
  if (!_memCurrent?.text) {
    card.innerHTML = '<p class="mem-empty">Load a verse or paste text to begin.</p>';
    return;
  }
  if (_memReciting) {
    card.innerHTML = `<div class="mem-reciting-cover listening">
      <div class="mem-listen-orb">
        <span class="mem-listen-ring"></span>
        <span class="mem-listen-ring"></span>
        <span class="mem-listen-ring"></span>
        <span class="material-symbols-outlined">graphic_eq</span>
      </div>
      <div class="mem-listen-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <strong>Listening…</strong>
      <p>Say it from memory — I will read it back when you stop.</p>
    </div>`;
    return;
  }
  const text = _memCurrent.text;
  if (_memMode === 'blank') card.innerHTML = _memBlankHtml(text);
  else if (_memMode === 'third') { card.innerHTML = _memThirdDropHtml(text); _memInitThirdDrop(); }
  else if (_memMode === 'scramble') { card.innerHTML = _memScrambleHtml(text); _memInitScrambleBoard(); }
  else card.innerHTML = `<div class="mem-rendered-text">${_memRenderTextByMode(text, _memMode)}</div>`;
}

function _memRenderTextByMode(text, mode) {
  const progressivePct = Math.min(1, 0.25 + Math.floor(Number(_memGetProgress().best || 0) / 25) * 0.25);
  return _memRenderTokenWords(text, (token, wordIndex) => {
    const clean = token.replace(/[^A-Za-z0-9]/g, '');
    const hide = mode === 'progressive'
          ? ((wordIndex * 37) % 100) < progressivePct * 100
          : false;
    if (mode === 'letters') return `<span class="mem-first-letter">${_memEsc(clean[0] || '')}</span>`;
    return hide ? `<span class="mem-hidden-word" style="width:${Math.max(4, Math.min(clean.length, 16))}ch"></span>` : _memEsc(token);
  });
}

function _memThirdDropHtml(text) {
  const hidden = [];
  let wordIdx = 0;
  const rendered = _memRenderTokenWords(text, token => {
    wordIdx += 1;
    const answer = _memWords(token)[0] || '';
    if (wordIdx % 3 !== 0 || !answer) return _memEsc(token);
    const slotId = hidden.length;
    hidden.push(answer);
    return `<button class="mem-third-slot" data-answer="${_memEsc(answer)}" data-slot="${slotId}" style="width:${Math.max(4.2, Math.min(answer.length + 1.2, 16))}ch" type="button" ondragover="event.preventDefault()" ondrop="dropMemorizationThirdWord(event)" onclick="placeSelectedMemorizationThirdWord(this)" aria-label="Hidden word slot">&nbsp;</button>`;
  });
  const bank = _memShuffleDistinct(hidden.map((word, i) => ({ word, i }))).map(item =>
    `<button class="mem-third-word" data-word="${_memEsc(item.word)}" data-bank="${item.i}" draggable="true" ondragstart="dragMemorizationThirdWord(event)" onclick="selectMemorizationThirdWord(this)" type="button">${_memEsc(item.word)}</button>`
  ).join('');
  return `<div class="mem-rendered-text mem-third-text">${rendered}</div>
    <div class="mem-third-bank" id="memThirdBank">${bank || '<span class="mem-mode-note">This passage is too short for Every 3rd.</span>'}</div>
    <div class="mem-scramble-actions">
      <button class="mem-secondary-btn" onclick="resetMemorizationThirdDrop()"><span class="material-symbols-outlined">restart_alt</span>Reset</button>
      <button class="mem-primary-btn" onclick="checkMemorizationThirdDrop()"><span class="material-symbols-outlined">task_alt</span>Check words</button>
    </div>
    <div class="mem-scramble-result" id="memThirdResult"><span class="material-symbols-outlined">touch_app</span><div><strong>Fill every third word</strong><span>Tap a word, then press the blank space where you think it belongs.</span></div></div>`;
}

let _memThirdSelected = null;

function _memInitThirdDrop() {
  _memThirdSelected = null;
  document.querySelectorAll('#memPracticeCard .mem-third-slot').forEach(slot => {
    slot.addEventListener('dragover', event => event.preventDefault());
    slot.addEventListener('drop', dropMemorizationThirdWord);
  });
}

function dragMemorizationThirdWord(event) {
  const word = event.currentTarget?.dataset?.word || '';
  const bank = event.currentTarget?.dataset?.bank || '';
  event.dataTransfer?.setData('text/plain', JSON.stringify({ word, bank }));
}

function selectMemorizationThirdWord(button) {
  document.querySelectorAll('#memPracticeCard .mem-third-word').forEach(btn => btn.classList.remove('selected'));
  _memThirdSelected = button ? { word: button.dataset.word || '', bank: button.dataset.bank || '' } : null;
  button?.classList.add('selected');
}

function _memPlaceThirdWord(slot, word, bank = '') {
  if (!slot || !word) return;
  const prior = slot.dataset.value || '';
  const priorBank = slot.dataset.bank || '';
  if (prior) _memReturnThirdWord(prior, priorBank);
  slot.dataset.value = word;
  slot.dataset.bank = bank;
  slot.textContent = word;
  slot.classList.remove('correct', 'wrong', 'empty');
  const bankWord = [...document.querySelectorAll('#memThirdBank .mem-third-word')]
    .find(btn => btn.dataset.word === word && String(btn.dataset.bank || '') === String(bank));
  bankWord?.classList.add('used');
  _memThirdSelected = null;
  document.querySelectorAll('#memPracticeCard .mem-third-word').forEach(btn => btn.classList.remove('selected'));
}

function _memReturnThirdWord(word, bank = '') {
  const button = [...document.querySelectorAll('#memThirdBank .mem-third-word.used')]
    .find(btn => btn.dataset.word === word && String(btn.dataset.bank || '') === String(bank));
  button?.classList.remove('used');
}

function dropMemorizationThirdWord(event) {
  event.preventDefault();
  let payload = {};
  try { payload = JSON.parse(event.dataTransfer?.getData('text/plain') || '{}'); }
  catch { payload = { word: event.dataTransfer?.getData('text/plain') || '', bank: '' }; }
  _memPlaceThirdWord(event.currentTarget, payload.word || '', payload.bank || '');
}

function placeSelectedMemorizationThirdWord(slot) {
  if (_memThirdSelected) {
    _memPlaceThirdWord(slot, _memThirdSelected.word, _memThirdSelected.bank);
    return;
  }
  const prior = slot?.dataset?.value || '';
  const priorBank = slot?.dataset?.bank || '';
  if (prior) {
    _memReturnThirdWord(prior, priorBank);
    slot.dataset.value = '';
    slot.dataset.bank = '';
    slot.innerHTML = '&nbsp;';
    slot.classList.remove('correct', 'wrong');
  }
}

function resetMemorizationThirdDrop() {
  renderMemorizationPractice();
}

function checkMemorizationThirdDrop() {
  const slots = [...document.querySelectorAll('#memPracticeCard .mem-third-slot')];
  if (!slots.length) return;
  let right = 0;
  const missedWords = [];
  slots.forEach(slot => {
    const answer = slot.dataset.answer || '';
    const value = slot.dataset.value || '';
    const ok = answer === value;
    slot.classList.toggle('correct', ok);
    slot.classList.toggle('wrong', !ok);
    slot.classList.toggle('empty', !value);
    if (ok) right += 1;
    else if (answer) missedWords.push(answer);
  });
  const total = slots.length;
  const score = total ? Math.round((right / total) * 100) : 0;
  _memSaveProgress(Math.min(score, 99), {
    mode: 'third',
    label: 'Every 3rd',
    missingWords: missedWords,
    weakPhrases: _memGroupWords(missedWords)
  });
  const result = document.getElementById('memThirdResult');
  if (result) {
    result.className = 'mem-scramble-result ' + (score >= 90 ? 'good' : 'needs-work');
    result.innerHTML = score >= 90
      ? `<span class="material-symbols-outlined">verified</span><div><strong>${score}% placed</strong><span>${right}/${total} blanks are right. Good rhythm.</span></div>`
      : `<span class="material-symbols-outlined">edit</span><div><strong>${total - right} blanks need work</strong><span>The red slots are the ones to practice next.</span></div>`;
  }
}

function _memBlankHtml(text) {
  const words = _memWords(text);
  let idx = 0;
  const rendered = _memRenderTokenWords(text, token => {
    const word = words[idx++] || '';
    if (idx % 3 !== 0 && word.length < 6) return _memEsc(token);
    return `<input class="mem-blank-input" data-answer="${_memEsc(word)}" aria-label="Missing word"/>`;
  });
  return `<div class="mem-rendered-text">${rendered}</div><button class="mem-secondary-btn mem-check-blanks" onclick="checkMemorizationBlanks()"><span class="material-symbols-outlined">done_all</span>Check blanks</button>`;
}

function checkMemorizationBlanks() {
  let total = 0, right = 0;
  const missedWords = [];
  document.querySelectorAll('#memPracticeCard .mem-blank-input').forEach(input => {
    total += 1;
    const answer = _memWords(input.dataset.answer || '')[0] || '';
    const ok = answer === (_memWords(input.value || '')[0] || '');
    if (ok) right += 1;
    else if (answer) missedWords.push(answer);
    input.classList.toggle('correct', ok);
    input.classList.toggle('wrong', !ok && !!input.value);
  });
  const score = total ? Math.round((right / total) * 100) : 0;
  _memSaveProgress(Math.min(score, 99), {
    mode: 'blank',
    label: 'Fill blanks',
    missingWords: missedWords,
    weakPhrases: _memGroupWords(missedWords)
  });
  document.getElementById('memFeedback').innerHTML = `<div class="mem-feedback-card"><strong>${score}% on the blanks</strong><p>${right}/${total} right. ${score >= 90 ? 'Very sturdy.' : 'A few words are still slippery.'}</p></div>`;
}

function _memScrambleChunks(text) {
  const clauses = String(text || '')
    .split(/(?<=[,.;:!?])\s+|\s+(?=(?:for|and|but|because|that|who|whom|which|therefore|so)\b)/i)
    .map(s => s.trim())
    .filter(Boolean);
  let chunks = clauses.length >= 3 ? clauses : String(text || '').split(/\s+/).filter(Boolean).reduce((acc, word, i) => {
    if (i % 4 === 0) acc.push([]);
    acc[acc.length - 1].push(word);
    return acc;
  }, []).map(group => group.join(' '));
  // Keep the puzzle approachable on small screens.
  if (chunks.length > 12) {
    const merged = [];
    const groupSize = Math.ceil(chunks.length / 10);
    for (let i = 0; i < chunks.length; i += groupSize) merged.push(chunks.slice(i, i + groupSize).join(' '));
    chunks = merged;
  }
  return chunks;
}

function _memShuffleDistinct(arr) {
  if (arr.length < 2) return arr.slice();
  let out, tries = 0;
  do {
    out = arr.map(v => ({ v, s: Math.random() })).sort((a, b) => a.s - b.s).map(o => o.v);
    tries += 1;
  } while (tries < 16 && out.every((o, idx) => o.i === idx));
  return out;
}

function _memScrambleHtml(text) {
  const chunks = _memScrambleChunks(text);
  if (chunks.length < 2) {
    return '<p class="mem-mode-note">This passage is too short to scramble. Try a longer verse or a different mode.</p>';
  }
  const shuffled = _memShuffleDistinct(chunks.map((chunk, i) => ({ chunk, i })));
  const tiles = shuffled.map(item =>
    `<div class="mem-scramble-tile" data-correct="${item.i}"><span class="mem-tile-grip material-symbols-outlined">drag_indicator</span><span class="mem-tile-text">${_memEsc(item.chunk)}</span><span class="mem-tile-flag">incorrect</span></div>`
  ).join('');
  return `<div class="mem-scramble-board" id="memScrambleBoard">${tiles}</div>
    <div class="mem-scramble-actions">
      <button class="mem-secondary-btn" onclick="shuffleMemorizationScramble()"><span class="material-symbols-outlined">shuffle</span>Shuffle</button>
      <button class="mem-primary-btn" onclick="checkMemorizationScramble()"><span class="material-symbols-outlined">task_alt</span>Check order</button>
    </div>
    <div class="mem-scramble-result" id="memScrambleResult"><span class="material-symbols-outlined">touch_app</span><div><strong>Put the phrases in order</strong><span>Touch a phrase and drag it into place.</span></div></div>`;
}

let _memScrambleDrag = null;

function _memInitScrambleBoard() {
  const board = document.getElementById('memScrambleBoard');
  if (!board) return;
  board.querySelectorAll('.mem-scramble-tile').forEach(tile => {
    tile.addEventListener('pointerdown', _memScramblePointerDown);
  });
}

function _memScramblePointerDown(e) {
  if (e.button != null && e.button > 0) return;
  const tile = e.currentTarget;
  const board = tile.parentElement;
  const startX = e.clientX, startY = e.clientY;
  const isTouch = e.pointerType === 'touch';
  const pointerId = e.pointerId;
  let armed = false;

  const detach = () => {
    document.removeEventListener('pointermove', move, { passive: false });
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', up);
  };

  const begin = () => {
    if (armed) return;
    armed = true;
    const rect = tile.getBoundingClientRect();
    const ph = document.createElement('div');
    ph.className = 'mem-scramble-placeholder';
    ph.style.width = rect.width + 'px';
    ph.style.height = rect.height + 'px';
    board.insertBefore(ph, tile);
    tile.classList.add('dragging');
    tile.style.width = rect.width + 'px';
    tile.style.height = rect.height + 'px';
    tile.style.position = 'fixed';
    tile.style.left = rect.left + 'px';
    tile.style.top = rect.top + 'px';
    _memScrambleDrag = { tile, ph, board, grabX: startX - rect.left, grabY: startY - rect.top };
    document.body.classList.add('mem-dragging');
    try { tile.setPointerCapture(pointerId); } catch {}
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch {} }
  };

  const timer = setTimeout(begin, isTouch ? 150 : 80);

  function move(ev) {
    if (!armed) {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 9) {
        clearTimeout(timer);
        if (!isTouch) begin();
        else { detach(); return; }
      }
      if (!armed) return;
    }
    ev.preventDefault();
    const d = _memScrambleDrag;
    if (!d) return;
    d.tile.style.left = (ev.clientX - d.grabX) + 'px';
    d.tile.style.top = (ev.clientY - d.grabY) + 'px';
    _memScramblePositionPlaceholder(ev.clientX, ev.clientY);
  }

  function up() {
    clearTimeout(timer);
    detach();
    if (armed && _memScrambleDrag) _memScrambleDrop();
  }

  document.addEventListener('pointermove', move, { passive: false });
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
}

function _memScramblePositionPlaceholder(x, y) {
  const d = _memScrambleDrag;
  if (!d) return;
  const tiles = [...d.board.querySelectorAll('.mem-scramble-tile:not(.dragging)')];
  let best = null, bestDist = Infinity, after = false;
  tiles.forEach(t => {
    const r = t.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dist = Math.hypot(x - cx, y - cy);
    if (dist < bestDist) { bestDist = dist; best = t; after = (y > r.bottom) || (y >= r.top && x > cx); }
  });
  if (!best) { d.board.appendChild(d.ph); return; }
  if (after) best.after(d.ph); else best.before(d.ph);
}

function _memScrambleDrop() {
  const d = _memScrambleDrag;
  _memScrambleDrag = null;
  const { tile, ph } = d;
  ph.parentElement.insertBefore(tile, ph);
  ph.remove();
  tile.classList.remove('dragging');
  tile.removeAttribute('style');
  document.body.classList.remove('mem-dragging');
  // Order changed: clear prior check marks so feedback stays honest.
  d.board.querySelectorAll('.mem-scramble-tile').forEach(t => t.classList.remove('correct', 'wrong'));
  const result = document.getElementById('memScrambleResult');
  if (result && result.dataset.checked) {
    result.dataset.checked = '';
    result.className = 'mem-scramble-result';
    result.innerHTML = '<span class="material-symbols-outlined">touch_app</span><div><strong>Keep arranging</strong><span>Hit Check order again when it looks right.</span></div>';
  }
}

function shuffleMemorizationScramble() {
  renderMemorizationPractice();
}

function checkMemorizationScramble() {
  const board = document.getElementById('memScrambleBoard');
  if (!board) return;
  const tiles = [...board.querySelectorAll('.mem-scramble-tile')];
  if (!tiles.length) return;
  let correct = 0;
  const misplacedPhrases = [];
  tiles.forEach((t, pos) => {
    const ok = Number(t.dataset.correct) === pos;
    t.classList.toggle('correct', ok);
    t.classList.toggle('wrong', !ok);
    if (ok) correct += 1;
    else {
      const phrase = t.querySelector('.mem-tile-text')?.textContent?.trim();
      if (phrase) misplacedPhrases.push(phrase);
    }
  });
  const total = tiles.length;
  const allRight = correct === total;
  const score = total ? Math.round((correct / total) * 100) : 0;
  // Reserve a perfect 100 (and the "memorized" badge) for spoken recitation.
  _memSaveProgress(allRight ? 99 : Math.min(score, 90), {
    mode: 'scramble',
    label: 'Scramble order',
    weakPhrases: misplacedPhrases.slice(0, 8)
  });
  const result = document.getElementById('memScrambleResult');
  if (result) {
    result.dataset.checked = '1';
    result.className = 'mem-scramble-result ' + (allRight ? 'good' : 'needs-work');
    result.innerHTML = allRight
      ? `<span class="material-symbols-outlined">verified</span><div><strong>Perfect order!</strong><span>All ${total} phrases are exactly right. Try reciting it out loud next.</span></div>`
      : `<span class="material-symbols-outlined">swap_vert</span><div><strong>${total - correct} out of place</strong><span>The red phrases marked “incorrect” need to move. Drag one into place.</span></div>`;
  }
}

function _memLcsCompare(targetWords, spokenWords) {
  const n = targetWords.length, m = spokenWords.length;
  const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  const choice = Array.from({ length: n + 1 }, () => Array(m + 1).fill(''));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    const sim = _memWordSimilarity(targetWords[i], spokenWords[j]);
    const take = sim >= 0.72 ? sim + dp[i + 1][j + 1] : -1;
    const skipTarget = dp[i + 1][j];
    const skipSpoken = dp[i][j + 1] - (MEM_SOFT_EXTRA_WORDS.has(spokenWords[j]) ? 0.03 : 0.08);
    if (take >= skipTarget && take >= skipSpoken) {
      dp[i][j] = take;
      choice[i][j] = 'take';
    } else if (skipTarget >= skipSpoken) {
      dp[i][j] = skipTarget;
      choice[i][j] = 'skipTarget';
    } else {
      dp[i][j] = skipSpoken;
      choice[i][j] = 'skipSpoken';
    }
  }
  const matchedTarget = new Set(), matchedSpoken = new Set(), fuzzyMatches = [];
  // Per-target-word result, indexed by position, so the UI can color the verse.
  const targetStatus = targetWords.map((word, ti) => ({ ti, word, state: 'miss' }));
  let i = 0, j = 0, exactMatched = 0;
  while (i < n && j < m) {
    if (choice[i][j] === 'take') {
      const sim = _memWordSimilarity(targetWords[i], spokenWords[j]);
      matchedTarget.add(i);
      matchedSpoken.add(j);
      if (sim >= 1) {
        targetStatus[i].state = 'hit';
        exactMatched++;
      } else if (sim >= MEM_ACCEPT_SIM) {
        // High-confidence near match: almost certainly right, mic heard it
        // slightly off. Give it to the user — full credit, no prompt.
        targetStatus[i].state = 'hit';
        exactMatched++;
      } else {
        // Genuinely ambiguous — worth asking about.
        fuzzyMatches.push({ target: targetWords[i], spoken: spokenWords[j], sim, ti: i });
        targetStatus[i].state = 'fuzzy';
        targetStatus[i].spoken = spokenWords[j];
        targetStatus[i].sim = sim;
      }
      i++;
      j++;
    } else if (choice[i][j] === 'skipTarget') i++;
    else j++;
  }
  const missing = targetWords.map((w, idx) => matchedTarget.has(idx) ? null : w).filter(Boolean);
  const added = spokenWords.map((w, idx) => matchedSpoken.has(idx) ? null : w).filter(Boolean);
  const hardAdded = added.filter(w => !MEM_SOFT_EXTRA_WORDS.has(w));
  return { matched: matchedTarget.size, exactMatched, missing, added, hardAdded, fuzzyMatches, targetStatus, total: n };
}

// Turn the alignment into a score. The user can correct anything the audio got
// wrong: confirm a slurred/near-homophone word as right ("yes"), reject it
// ("no"), or tell us a flat miss was actually spoken ("said"). Every per-word
// state is resolved here so the score, the diff colors, and the saved progress
// all stay in sync.
function _memScoreRecitation(result, decisions = {}) {
  const n = Number(result.total || 0);
  if (!n) return { score: 0, missing: [], hardAdded: [], unresolved: 0 };
  const status = result.targetStatus || [];
  let credit = 0, unresolved = 0;
  const missing = [];
  const hardAdded = (result.hardAdded || []).slice();
  status.forEach(t => {
    const decision = decisions[t.ti];
    if (t.state === 'hit') { credit += 1; return; }
    if (t.state === 'fuzzy') {
      if (decision === 'yes') credit += 1;
      else if (decision === 'no') {
        missing.push(t.word);
        if (t.spoken && !MEM_SOFT_EXTRA_WORDS.has(t.spoken)) hardAdded.push(t.spoken);
      } else { credit += (t.sim || 0); unresolved += 1; }
      return;
    }
    // flat miss
    if (decision === 'said') credit += 1;
    else missing.push(t.word);
  });
  const additionPenalty = Math.min(12, hardAdded.length * 2.25);
  const base = (credit / n) * 100;
  const clean = credit >= n && hardAdded.length === 0 && unresolved === 0;
  const score = clean ? 100 : Math.max(0, Math.min(99, Math.round(base - additionPenalty)));
  return { score, missing, hardAdded, unresolved };
}

function _memPrepareSpokenWords(transcript = '', targetWords = []) {
  const targetSet = new Set(targetWords);
  const joinedPairs = new Map();
  const targetRepeats = new Set();
  targetWords.forEach((word, idx) => {
    if (idx > 0 && targetWords[idx - 1] === word) targetRepeats.add(word);
    if (idx < targetWords.length - 1) joinedPairs.set(`${word}${targetWords[idx + 1]}`, [word, targetWords[idx + 1]]);
  });
  const raw = _memWords(transcript);
  const out = [];
  raw.forEach(word => {
    if (!targetSet.has(word) && joinedPairs.has(word)) {
      joinedPairs.get(word).forEach(part => {
        if (out[out.length - 1] === part && !targetRepeats.has(part)) return;
        out.push(part);
      });
      return;
    }
    if (MEM_FILLER_WORDS.has(word) && !targetSet.has(word)) return;
    if (out[out.length - 1] === word && !targetRepeats.has(word)) return;
    out.push(word);
  });
  return out;
}

function _memStemWord(word = '') {
  const w = String(word || '');
  if (w.length > 5 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 6 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 5 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith('es')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s')) return w.slice(0, -1);
  return w;
}

function _memConsonantShape(word = '') {
  const w = _memStemWord(word);
  return (w[0] || '') + w.slice(1).replace(/[aeiou]/g, '').replace(/(.)\1+/g, '$1');
}

function _memEditDistance(a = '', b = '') {
  if (a === b) return 0;
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return rows[a.length][b.length];
}

// A rough phonetic "cypher" of a word — what it broadly sounds like — so that
// speech-to-text mishears that SOUND like the right word (the mic is never
// perfect) still line up even when spelled nothing alike.
function _memPhoneticKey(word = '') {
  let w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return '';
  const first = w[0];
  w = w
    .replace(/[aeiou]+/g, 'a')      // collapse vowel runs to a single placeholder
    .replace(/ph/g, 'f')
    .replace(/gh/g, '')             // mostly silent
    .replace(/ough/g, 'a')
    .replace(/tion/g, 'shn')
    .replace(/sion/g, 'shn')
    .replace(/ck/g, 'k')
    .replace(/qu?/g, 'k')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/z/g, 's')
    .replace(/wr/g, 'r')
    .replace(/kn/g, 'n')
    .replace(/mb$/g, 'm')
    .replace(/[wh]/g, '')           // weak/silent
    .replace(/y/g, 'a');
  // consonant skeleton: keep the first sound, drop the vowel placeholders after
  const skeleton = (first.replace(/[aeiou]/, 'a')) + w.slice(1).replace(/a/g, '');
  return skeleton.replace(/(.)\1+/g, '$1');
}

function _memWordSimilarity(target = '', spoken = '') {
  if (!target || !spoken) return 0;
  if (target === spoken) return 1;
  if (MEM_SOUNDALIKE_WORDS.get(target)?.has(spoken)) return 0.92;
  const tStem = _memStemWord(target);
  const sStem = _memStemWord(spoken);
  if (tStem === sStem && Math.min(target.length, spoken.length) >= 4) return 0.94;
  const maxLen = Math.max(target.length, spoken.length);
  const dist = _memEditDistance(target, spoken);
  if (maxLen >= 8 && dist <= 2 && target[0] === spoken[0]) return 0.88;
  if (maxLen >= 5 && dist <= 1) return 0.9;
  // Phonetic ("sounds like") match — generous, because the mic mishears a lot.
  const tPhon = _memPhoneticKey(target);
  const sPhon = _memPhoneticKey(spoken);
  if (tPhon && tPhon === sPhon && Math.min(target.length, spoken.length) >= 3) return 0.86;
  if (tPhon && sPhon && maxLen >= 5 && _memEditDistance(tPhon, sPhon) <= 1) return 0.8;
  const tShape = _memConsonantShape(target);
  const sShape = _memConsonantShape(spoken);
  if (maxLen >= 6 && tShape === sShape) return 0.84;
  if (maxLen >= 7 && _memEditDistance(tShape, sShape) <= 1 && target[0] === spoken[0]) return 0.78;
  return 0;
}

function _memGroupWords(words = [], maxGroups = 4) {
  if (!words.length) return [];
  const groups = [];
  let current = [];
  words.forEach(word => {
    current.push(word);
    if (current.length >= 5) { groups.push(current.join(' ')); current = []; }
  });
  if (current.length) groups.push(current.join(' '));
  return groups.slice(0, maxGroups);
}

function scoreMemorizationRecitation(transcript = '') {
  if (!_memCurrent?.text) return null;
  // Target words stay 1:1 with the printed verse tokens so the diff can color
  // each word; the spoken side is normalized the same way for fair alignment.
  const target = _memReciteWords(_memCurrent.text);
  // Original printed words (1:1 with target) so prompts can show real casing.
  const display = [];
  _memRenderTokenWords(_memCurrent.text, piece => { display.push(piece); return ''; });
  const spoken = _memReciteSpokenWords(transcript, target);
  const result = _memLcsCompare(target, spoken);
  _memLastRecitation = { target, display, spoken, result, decisions: {} };
  const scored = _memScoreRecitation(result, {});
  _memSaveProgress(scored.score, {
    mode: 'voice',
    label: 'Voice recitation',
    missingWords: scored.missing,
    addedWords: scored.hardAdded,
    weakPhrases: _memGroupWords(scored.missing, 6),
    fuzzyMatches: result.fuzzyMatches
  });
  _memRenderRecitationFeedback();
  return result;
}

// Colored, word-by-word "what I heard" view of the whole passage. Stays 1:1
// with the printed verse (works for single verses or long multi-verse ranges)
// and reflects any corrections the user has made.
function _memReciteDiffHtml() {
  if (!_memLastRecitation) return '';
  const status = _memLastRecitation.result.targetStatus || [];
  const decisions = _memLastRecitation.decisions;
  const body = _memRenderTokenWords(_memCurrent.text, (piece, wi) => {
    const t = status[wi - 1];
    let cls = 'mem-d-hit';
    if (t) {
      if (t.state === 'fuzzy') cls = decisions[t.ti] === 'yes' ? 'mem-d-fixed' : decisions[t.ti] === 'no' ? 'mem-d-miss' : 'mem-d-slur';
      else if (t.state === 'miss') cls = decisions[t.ti] === 'said' ? 'mem-d-fixed' : 'mem-d-miss';
    }
    return `<span class="mem-d ${cls}">${_memEsc(piece)}</span>`;
  });
  return `<div class="mem-recite-diff">${body}</div>`;
}

// A warm, human, text-message-style read on how the recitation went. Pulls from
// the live alignment plus saved history so it can talk about swaps, where you
// trailed off, how you did vs last time, and the words that keep tripping you.
function _memCoachLine(scored, result, target, display, score) {
  const status = result.targetStatus || [];
  const total = target.length || 1;
  const decisions = _memLastRecitation?.decisions || {};
  const dispWord = t => display[t.ti] || t.word;
  const quoteList = (arr, max = 3) => {
    const a = arr.slice(0, max).map(w => `“${w}”`);
    if (arr.length > max) a.push(`+${arr.length - max} more`);
    return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : (a[0] || '');
  };
  // Outstanding (unresolved) trouble only.
  const misses = status.filter(t => (t.state === 'miss' && decisions[t.ti] !== 'said')).map(dispWord);
  const swaps = status.filter(t => t.state === 'fuzzy' && !decisions[t.ti]).map(t => ({ said: t.spoken, meant: dispWord(t) }));

  // Did they recite a solid chunk then stop? (long trailing run of misses)
  let lastGood = -1;
  status.forEach(t => { if (!(t.state === 'miss' && decisions[t.ti] !== 'said')) lastGood = t.ti; });
  const trailing = total - 1 - lastGood;
  const partial = lastGood >= 2 && lastGood < total - 1 &&
    trailing >= Math.max(3, Math.round(total * 0.25)) &&
    status.slice(lastGood + 1).every(t => t.state === 'miss' && decisions[t.ti] !== 'said');

  const extras = (scored.hardAdded || []);
  let msg;
  if (score >= 100) {
    msg = 'Word for word — that one is locked in. 🎉 Come back later to keep it warm.';
  } else if (partial) {
    msg = `You had the first ${lastGood + 1} words solid, then it trailed off around “${dispWord(status[lastGood + 1])}.” Want to pick it up from there?`;
  } else if (!misses.length && !swaps.length && extras.length) {
    msg = `You said the whole verse! 🙌 You just slipped in ${quoteList(extras)} — leave ${extras.length > 1 ? 'those' : 'that'} out and it is word-perfect.`;
  } else if (!misses.length && swaps.length) {
    msg = `Really close — every word was there. Just confirm ${quoteList(swaps.map(s => s.meant))} below (I heard ${quoteList(swaps.map(s => s.said))}).`;
  } else if (score >= 85) {
    msg = misses.length
      ? `So close! Only ${quoteList(misses)} slipped. One more pass and it is yours.`
      : 'Crisp run — barely anything to tidy up.';
  } else if (score >= 65) {
    const bits = [];
    if (misses.length) bits.push(`missed ${quoteList(misses)}`);
    if (swaps.length) bits.push(`swapped ${quoteList(swaps.map(s => `${s.said}→${s.meant}`))}`);
    msg = `Solid run — you ${bits.join(', and ') || 'were mostly there'}. Tighten those and you are nearly home.`;
  } else {
    msg = misses.length
      ? `Good start — the shape is coming. The trickiest spots were ${quoteList(misses)}. Try First letter or Vanish, then say it again.`
      : 'Good start — keep reading it through, then come back and recite.';
  }

  // Trend vs the previous spoken attempt.
  const voiceHist = (_memGetProgress().history || []).filter(h => h.mode === 'voice');
  const prev = voiceHist.length >= 2 ? voiceHist[voiceHist.length - 2] : null;
  let trend = '';
  if (prev) {
    const delta = score - Math.round(Number(prev.score || 0));
    if (delta >= 5) trend = `📈 Up from ${Math.round(prev.score)}% last time`;
    else if (delta <= -5) trend = `Down from ${Math.round(prev.score)}% — shake it off and run it again`;
    else if (score >= 95) trend = 'Holding steady up here 👌';
  }

  // Words that keep tripping them across attempts (memory).
  const persistent = _memTopEntries(_memGetProgress().weakWords, 4)
    .filter(([, count]) => Number(count) >= 2)
    .map(([w]) => w);

  return { msg, trend, persistent };
}

function _memRenderRecitationFeedback() {
  const el = document.getElementById('memFeedback');
  if (!el || !_memLastRecitation) return;
  const { target, display = [], result, decisions } = _memLastRecitation;
  const scored = _memScoreRecitation(result, decisions);
  const score = scored.score;
  const total = target.length;
  const matched = total - scored.missing.length;
  const status = result.targetStatus || [];
  const word = t => display[t.ti] || t.word;

  const verdict = score >= 100 ? 'Memorized — flawless.'
    : score >= 95 ? 'Nearly perfect.'
    : score >= 85 ? 'Strong recitation.'
    : score >= 65 ? 'Good progress.'
    : 'Keep building.';
  const tone = score >= 85 ? 'good' : score >= 65 ? 'okay' : 'needs-work';
  const ringColor = score >= 85 ? '#16a34a' : score >= 65 ? '#d97706' : '#dc2626';
  const coach = _memCoachLine(scored, result, target, display, score);

  // Group consecutive actionable words into a single prompt so a run of slurred
  // words is shown together ("did you mean 'X Y Z'") instead of one at a time.
  const groups = [];
  let run = null;
  const flush = () => { if (run) { groups.push(run); run = null; } };
  status.forEach(t => {
    const type = t.state === 'fuzzy' ? 'slur' : t.state === 'miss' ? 'miss' : null;
    if (!type) { flush(); return; }
    if (run && run.type === type) run.items.push(t);
    else { flush(); run = { type, items: [t] }; }
  });
  flush();

  const shown = groups.slice(0, 16);
  const moreCount = groups.length - shown.length;
  const fixHtml = groups.length ? `
    <div class="mem-fix">
      <span class="mem-fix-head"><span class="material-symbols-outlined">hearing</span>Fix anything I misheard</span>
      <div class="mem-fix-rows">
        ${shown.map(g => {
          const ids = g.items.map(t => t.ti);
          const idsCsv = ids.join(',');
          if (g.type === 'slur') {
            const heard = g.items.map(t => t.spoken).join(' ');
            const meant = g.items.map(t => word(t)).join(' ');
            const allYes = ids.every(id => decisions[id] === 'yes');
            const allNo = ids.every(id => decisions[id] === 'no');
            const state = allYes ? 'resolved-yes' : allNo ? 'resolved-no' : '';
            return `<div class="mem-fix-row ${state}">
              <div class="mem-fix-text">Heard <strong>“${_memEsc(heard)}”</strong> — did you mean <strong>“${_memEsc(meant)}”</strong>?</div>
              <div class="mem-fix-btns">
                <button class="mem-fix-yes ${allYes ? 'on' : ''}" onclick="memFixGroup('${idsCsv}', 'yes')" aria-label="Yes, I said it right"><span class="material-symbols-outlined">check</span></button>
                <button class="mem-fix-no ${allNo ? 'on' : ''}" onclick="memFixGroup('${idsCsv}', 'no')" aria-label="No, I missed it"><span class="material-symbols-outlined">close</span></button>
              </div>
            </div>`;
          }
          const phrase = g.items.map(t => word(t)).join(' ');
          const allSaid = ids.every(id => decisions[id] === 'said');
          return `<div class="mem-fix-row ${allSaid ? 'resolved-yes' : ''}">
            <div class="mem-fix-text">Missed <strong>“${_memEsc(phrase)}”</strong>${allSaid ? ' — counted as said' : ''}</div>
            <div class="mem-fix-btns">
              <button class="mem-fix-said ${allSaid ? 'on' : ''}" onclick="memFixGroup('${idsCsv}', 'said')">${allSaid ? 'Undo' : 'I said it'}</button>
            </div>
          </div>`;
        }).join('')}
      </div>
      ${moreCount > 0 ? `<p class="mem-fix-more">+${moreCount} more highlighted in the verse above.</p>` : ''}
    </div>` : '';

  const addedHtml = scored.hardAdded.length
    ? `<div class="mem-feedback-list"><span>Extra words you added (${scored.hardAdded.length})</span><div class="mem-word-chips extra">${scored.hardAdded.map(w => `<span>${_memEsc(w)}</span>`).join('')}</div></div>`
    : '';

  const trendHtml = coach.trend ? `<div class="mem-coach-trend">${_memEsc(coach.trend)}</div>` : '';
  const persistentHtml = coach.persistent.length
    ? `<div class="mem-coach-persist"><span class="material-symbols-outlined">push_pin</span><div>These keep tripping you up — worth a focused pass: <strong>${coach.persistent.map(w => _memEsc(w)).join(', ')}</strong></div></div>`
    : '';

  el.innerHTML = `<div class="mem-feedback-card ${tone}">
    <div class="mem-result-head">
      <div class="mem-result-ring" style="background:conic-gradient(${ringColor} ${Math.max(score, 2) * 3.6}deg, color-mix(in srgb, var(--secondary-color) 14%, transparent) 0)"><div><strong>${score}<small>%</small></strong></div></div>
      <div class="mem-result-meta">
        <strong>${verdict}</strong>
        <span>${matched} of ${total} words matched</span>
        ${trendHtml}
      </div>
    </div>
    <p class="mem-coach-msg">${coach.msg}</p>
    <div class="mem-recite-diff-wrap">
      <div class="mem-diff-label">What I heard</div>
      ${_memReciteDiffHtml()}
      <div class="mem-diff-legend"><span class="mem-lg hit">Got it</span><span class="mem-lg slur">Sounded off</span><span class="mem-lg miss">Missed</span></div>
    </div>
    ${fixHtml}
    ${addedHtml}
    ${persistentHtml}
    <button class="mem-coach-retry" onclick="toggleMemorizationRecording()"><span class="material-symbols-outlined">mic</span>Try it again</button>
  </div>`;
}

function memFixGroup(idsCsv, decision) {
  if (!_memLastRecitation) return;
  const ids = String(idsCsv).split(',').map(Number).filter(n => !Number.isNaN(n));
  if (!ids.length) return;
  const decisions = _memLastRecitation.decisions;
  // Tapping the same choice for the whole group again undoes it.
  const allSet = ids.every(id => decisions[id] === decision);
  ids.forEach(id => { if (allSet) delete decisions[id]; else decisions[id] = decision; });
  const scored = _memScoreRecitation(_memLastRecitation.result, decisions);
  // Correct the score we already logged in place rather than adding an attempt.
  _memReviseLastRecitation(scored.score, {
    missingWords: scored.missing,
    addedWords: scored.hardAdded,
    weakPhrases: _memGroupWords(scored.missing, 6)
  });
  _memRenderRecitationFeedback();
}

// Revise the most recent recitation log without inflating the attempt count.
function _memReviseLastRecitation(score, details = {}) {
  if (!_memCurrent?.id) return;
  const prev = _memGetProgress(_memCurrent.id);
  if (!prev.history.length) return _memSaveProgress(score, { mode: 'voice', label: 'Voice recitation', ...details });
  const cleanScore = Math.max(0, Math.min(100, Math.round(Number(score || 0))));
  const history = prev.history.slice();
  const lastIdx = history.length - 1;
  const last = { ...history[lastIdx] };
  if (last.mode !== 'voice') return;
  last.score = cleanScore;
  if (Array.isArray(details.missingWords)) last.missingWords = details.missingWords.slice(0, 30);
  if (Array.isArray(details.addedWords)) last.addedWords = details.addedWords.slice(0, 20);
  if (Array.isArray(details.weakPhrases)) last.weakPhrases = details.weakPhrases.slice(0, 10);
  history[lastIdx] = last;
  const best = history.reduce((max, h) => Math.max(max, Number(h.score || 0)), 0);
  const voicePrev = prev.modeStats?.voice || {};
  const next = {
    ...prev,
    best,
    last: cleanScore,
    history,
    weakWords: _memBumpCountMap({}, [].concat(...history.map(h => h.missingWords || [])), 1),
    modeStats: {
      ...prev.modeStats,
      voice: {
        ...voicePrev,
        best: Math.max(Number(voicePrev.best || 0), cleanScore),
        last: cleanScore,
        updatedAt: Date.now()
      }
    }
  };
  localStorage.setItem(_memStorageKey(_memCurrent.id), JSON.stringify(next));
  _memUpsertSavedPassage(_memCurrent, next);
  _memAwardMemorizedXP(_memCurrent, next.best);
  updateMemorizationProgressUI();
  renderMemorizationProgress();
}

function _memSetRecitationStatus(text) {
  const el = document.getElementById('memTranscript');
  if (el) el.textContent = text || 'Ready when you are.';
}

function _memMicBtnHtml(icon, title, sub) {
  return `<span class="mem-mic-icon"><span class="material-symbols-outlined">${icon}</span></span>`
    + `<span class="mem-mic-label"><strong>${title}</strong><small>${sub}</small></span>`;
}

function _memResetMicUI(status = 'Ready when you are.') {
  _memRecording = false;
  _memReciting = false;
  _memRecognition = null;
  const micBtn = document.getElementById('memMicBtn');
  micBtn?.classList.remove('recording');
  if (micBtn) micBtn.innerHTML = _memMicBtnHtml('mic', 'Start reciting', 'The verse hides while you speak.');
  renderMemorizationPractice();
  _memSetRecitationStatus(status);
}

async function _memQueryMicPermission() {
  try {
    if (!navigator.permissions?.query) return 'unknown';
    const status = await navigator.permissions.query({ name: 'microphone' });
    return status?.state || 'unknown';
  } catch {
    return 'unknown';
  }
}

async function _memEnsureMicPermission() {
  const savedGrant = localStorage.getItem(MEM_MIC_ALLOWED_KEY) === 'true';
  const permission = await _memQueryMicPermission();
  if (permission === 'granted') {
    localStorage.setItem(MEM_MIC_ALLOWED_KEY, 'true');
    return { ok: true, remembered: savedGrant };
  }
  // Even if a previous "block" left the state as denied, still ATTEMPT to get
  // the mic. On most browsers this re-shows the prompt (or, if it was only a
  // dismiss, lets them allow it now). We never bail before trying, so tapping
  // the button again always gives another real chance to allow.
  if (!navigator.mediaDevices?.getUserMedia) {
    // No getUserMedia: let SpeechRecognition raise its own permission prompt.
    return { ok: true, viaSpeech: true };
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(track => track.stop());
    localStorage.setItem(MEM_MIC_ALLOWED_KEY, 'true');
    return { ok: true };
  } catch (err) {
    localStorage.removeItem(MEM_MIC_ALLOWED_KEY);
    // NotAllowedError after a real prompt, or a sticky denied state, means the
    // browser is blocking at the settings level — surface clear guidance.
    const hardBlocked = permission === 'denied' || err?.name === 'NotAllowedError';
    return { ok: false, denied: true, hardBlocked, error: err };
  }
}

async function toggleMemorizationRecording() {
  if (_memRecording) {
    _memRecording = false;
    try { _memRecognition?.stop?.(); } catch {}
    return;
  }
  if (!_memCurrent?.text) { _showStudyToast('Load a passage first'); return; }
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    document.getElementById('memFeedback').innerHTML = '<div class="mem-feedback-card needs-work"><strong>Voice practice is not available in this browser.</strong><p>Try Chrome or Safari with microphone permission enabled.</p></div>';
    return;
  }
  const micBtn = document.getElementById('memMicBtn');
  if (micBtn) micBtn.innerHTML = _memMicBtnHtml('mic_external_on', 'Checking mic', 'One moment…');
  const micPermission = await _memEnsureMicPermission();
  if (!micPermission.ok) {
    _memResetMicUI('Mic is blocked right now. Tap Start reciting to try again.');
    document.getElementById('memFeedback').innerHTML = micPermission.hardBlocked
      ? '<div class="mem-feedback-card needs-work"><strong>Mic permission needed</strong><p>Tap <strong>Start reciting</strong> again and choose Allow. If no prompt appears, your browser remembers a previous "block" — open this site\'s settings (the lock/aA icon by the address bar, or app settings) and switch the microphone to Allow, then tap again.</p></div>'
      : '<div class="mem-feedback-card needs-work"><strong>Mic permission needed</strong><p>Tap <strong>Start reciting</strong> again and choose Allow when the prompt appears.</p></div>';
    return;
  }
  _memFinalTranscript = '';
  _memInterimTranscript = '';
  _memSpeechErrored = false;
  _memRestartAttempts = 0;
  _memRecognition = new Recognition();
  _memRecognition.lang = 'en-US';
  _memRecognition.interimResults = true;
  _memRecognition.continuous = true;
  _memRecording = true;
  _memReciting = true;
  micBtn?.classList.add('recording');
  if (micBtn) micBtn.innerHTML = _memMicBtnHtml('stop_circle', 'Stop &amp; score', 'Listening… keep going.');
  _memSetRecitationStatus('Listening — say the whole verse, pauses and stumbles are fine. Tap Stop when done.');
  renderMemorizationPractice();
  _memRecognition.onresult = event => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0]?.transcript || '';
      if (event.results[i].isFinal) _memFinalTranscript += ` ${text}`;
      else interim += ` ${text}`;
    }
    _memInterimTranscript = interim;
    // We heard speech — reset the "gone quiet" counter so a mid-verse pause or
    // stumble never ends the session early.
    _memRestartAttempts = 0;
  };
  _memRecognition.onerror = event => {
    const permissionIssue = ['not-allowed', 'service-not-allowed', 'permission-denied'].includes(event.error);
    if (permissionIssue) {
      // Only a permission problem is fatal — stop and explain.
      _memSpeechErrored = true;
      localStorage.removeItem(MEM_MIC_ALLOWED_KEY);
      _memResetMicUI('Mic was blocked. Tap Start reciting to try again.');
      document.getElementById('memFeedback').innerHTML = '<div class="mem-feedback-card needs-work"><strong>Mic permission needed</strong><p>Tap <strong>Start reciting</strong> again and choose Allow. If the prompt no longer appears, open this site\'s settings and switch the microphone to Allow.</p></div>';
      return;
    }
    // Everything else (no-speech, aborted, audio-capture, network) is NOT fatal.
    // Don't tear the session down — onend will fire next and keep listening.
  };
  _memRecognition.onend = () => {
    if (_memSpeechErrored) return;
    // If the user hasn't tapped Stop, the engine just auto-paused (silence /
    // end of an utterance). Restart so we keep hearing the REST of the verse
    // instead of scoring a half-finished attempt.
    if (_memRecording) {
      _memRestartAttempts += 1;
      if (_memRestartAttempts <= 6) {
        try { _memRecognition.start(); }
        catch { setTimeout(() => { if (_memRecording) { try { _memRecognition.start(); } catch {} } }, 250); }
        return;
      }
      // Long silence with nothing new — assume they finished and score it.
    }
    _memFinalizeRecitation();
  };
  try {
    _memRecognition.start();
  } catch (err) {
    _memResetMicUI('Ready when you are.');
    document.getElementById('memFeedback').innerHTML = `<div class="mem-feedback-card needs-work"><strong>Mic could not start</strong><p>${_memEsc(err?.message || 'Check microphone permission and try again.')}</p></div>`;
  }
}

// Combine every captured chunk (finalized + any trailing interim words) and score.
function _memFinalizeRecitation() {
  _memRecording = false;
  const transcript = `${_memFinalTranscript} ${_memInterimTranscript}`.trim();
  _memResetMicUI(transcript ? 'Scored. Try again whenever you want.' : 'I did not catch enough to score.');
  if (transcript) scoreMemorizationRecitation(transcript);
}

const LESSON_HEADER_FACTS = [
  "Koine Greek was the everyday Greek of the New Testament world.",
  "The word Koine means common, shared, or public.",
  "Greek word endings often carry the job a word is doing in a sentence.",
  "Cases are like built-in sentence labels for Greek nouns.",
  "The Septuagint is an ancient Greek translation of the Old Testament.",
  "Many New Testament writers quote the Old Testament in Greek.",
  "Greek verbs can pack person, number, tense, voice, and mood into one form.",
  "Word order in Greek is flexible because endings do so much work.",
  "The article in Greek often does more than the English word the.",
  "A lemma is the dictionary form of a Greek word.",
  "An inflected form is the exact shape a word takes in a sentence.",
  "The nominative case often marks the subject of a clause.",
  "The genitive case often marks relationship, source, or possession.",
  "The dative case often points to interest, means, location, or recipient.",
  "The accusative case often marks the direct object or extent of an action.",
  "Participles are verbal adjectives: part verb, part adjective, fully worth your attention.",
  "The aorist usually views an action as a whole event.",
  "The present tense often highlights ongoing or repeated action.",
  "The perfect tense often points to a completed action with continuing result.",
  "Many early Christians heard Scripture read aloud before they ever read it privately.",
  "Papyrus letters help scholars understand ordinary Koine Greek usage.",
  "Greek accents help pronunciation history, but endings do the heavy grammar lifting.",
  "Learning nouns first gives verb lessons a sturdier floor to stand on.",
  "Small Greek words can do surprisingly large jobs in a sentence.",
  "Reading slowly is not failure; it is how the language starts opening up.",
  "The New Testament was written in a real historical language, not a secret code.",
  "Greek conjunctions show how thoughts are stitched together.",
  "Prepositions often change shade depending on the case that follows.",
  "The same Greek root can show up in several different-looking forms.",
  "A good parsing habit is boring at first and powerful later."
];

let _lessonHeaderFactBag = [];

function _nextLessonHeaderFact() {
  if (!_lessonHeaderFactBag.length) {
    _lessonHeaderFactBag = LESSON_HEADER_FACTS
      .map((text, sort) => ({ text, sort: Math.random() }))
      .sort((a, b) => a.sort - b.sort)
      .map(item => item.text);
  }
  return _lessonHeaderFactBag.pop();
}

function _isLessonScreenId(id) {
  return [
    "newLearnMenu",
    "advancedLearnMenu",
    "basicVerbsLearnMenu",
    "advVerbsLearnMenu",
    "learnMenu",
    "learnScreen"
  ].includes(id);
}

function _updateAppHeaderForScreen(id) {
  const header = document.querySelector(".app-header");
  if (!header) return;
  const title = header.querySelector("h1");
  const subtitle = header.querySelector("p");
  const hint = header.querySelector(".header-info-hint");
  if (_isLessonScreenId(id)) {
    if (title) title.textContent = "Rhēma";
    if (subtitle) subtitle.textContent = _nextLessonHeaderFact();
    if (hint) hint.innerHTML = `<span class="material-symbols-outlined">auto_awesome</span> Tiny Greek fact`;
    header.classList.add("lesson-header-mode");
  } else {
    if (title) title.textContent = "Rhēma";
    if (subtitle) subtitle.textContent = "Scripture, word by word. Grow together.";
    if (hint) hint.innerHTML = `<span class="material-symbols-outlined">info</span> About this app`;
    header.classList.remove("lesson-header-mode");
  }
}

function showHome() {
  showScreen("homeScreen");
  setNavActive('home');
  showBottomNav();
  populateHomeScreen();
  _startHomeFlip();
  bindHomeNavCollapse();
  expandHomeNavOnEntry();
  // Wire fog scroll listener once
  const scr = document.getElementById('homeScroll');
  if (scr && !scr._fogBound) {
    scr._fogBound = true;
    scr.addEventListener('scroll', () => {
      document.getElementById('homeScreen')?.classList.toggle('scrolled-top', scr.scrollTop > 10);
    }, { passive: true });
  }
  const homeScreen = document.getElementById('homeScreen');
  if (homeScreen) {
    homeScreen.addEventListener('contextmenu', e => e.preventDefault());
    homeScreen.addEventListener('selectstart', e => e.preventDefault());
  }
}

const HOME_VERSES = [
  { text: "Your word I have treasured in my heart, that I may not sin against you.", ref: "Psalm 119:11", greek: "ἐν τῇ καρδίᾳ μου ἔκρυψα τὰ λόγιά σου ὅπως ἂν μὴ ἁμάρτω σοι" },
  { text: "The grass withers, the flower fades, but the word of our God will stand forever.", ref: "Isaiah 40:8", greek: "τὸ δὲ ῥῆμα τοῦ θεοῦ ἡμῶν μένει εἰς τὸν αἰῶνα" },
  { text: "Do not let this Book of the Law depart from your mouth; meditate on it day and night.", ref: "Joshua 1:8", greek: "οὐκ ἀποστήσεται ἡ βίβλος τοῦ νόμου τούτου ἐκ τοῦ στόματός σου καὶ μελετήσεις ἐν αὐτῷ ἡμέρας καὶ νυκτός" },
  { text: "For the word of God is alive and active, sharper than any double-edged sword.", ref: "Hebrews 4:12", greek: "ζῶν γὰρ ὁ λόγος τοῦ θεοῦ καὶ ἐνεργὴς καὶ τομώτερος ὑπὲρ πᾶσαν μάχαιραν δίστομον" },
  { text: "Blessed is the one who reads aloud the words of this prophecy, and blessed are those who hear it.", ref: "Revelation 1:3", greek: "μακάριος ὁ ἀναγινώσκων καὶ οἱ ἀκούοντες τοὺς λόγους τῆς προφητείας" },
  { text: "Let the word of Christ dwell in you richly as you teach and admonish one another with all wisdom.", ref: "Colossians 3:16", greek: "ὁ λόγος τοῦ Χριστοῦ ἐνοικείτω ἐν ὑμῖν πλουσίως ἐν πάσῃ σοφίᾳ" },
  { text: "I can do all things through him who strengthens me.", ref: "Philippians 4:13", greek: "πάντα ἰσχύω ἐν τῷ ἐνδυναμοῦντί με" },
  { text: "If God is for us, who can be against us?", ref: "Romans 8:31", greek: "εἰ ὁ θεὸς ὑπὲρ ἡμῶν τίς καθ' ἡμῶν" },
  { text: "Be strong and courageous. Do not be afraid; do not be discouraged, for the Lord your God will be with you wherever you go.", ref: "Joshua 1:9", greek: "ἴσχυε καὶ ἀνδρίζου μὴ δειλία μηδὲ φοβηθῇς ὅτι μετὰ σοῦ κύριος ὁ θεός σου εἰς πάντα οὗ ἐὰν πορεύῃ" },
  { text: "Neither death nor life, nor angels nor rulers, nor things present nor things to come, nor powers, nor height nor depth, nor anything else in all creation, will be able to separate us from the love of God in Christ Jesus our Lord.", ref: "Romans 8:38–39", greek: "πέπεισμαι γὰρ ὅτι οὔτε θάνατος οὔτε ζωὴ οὔτε ἄγγελοι οὔτε ἀρχαὶ οὔτε ἐνεστῶτα οὔτε μέλλοντα οὔτε δυνάμεις οὔτε ὕψωμα οὔτε βάθος οὔτε τις κτίσις ἑτέρα δυνήσεται ἡμᾶς χωρίσαι ἀπὸ τῆς ἀγάπης τοῦ θεοῦ τῆς ἐν Χριστῷ Ἰησοῦ τῷ κυρίῳ ἡμῶν" },
  { text: "My grace is sufficient for you, for my power is made perfect in weakness.", ref: "2 Corinthians 12:9", greek: "ἀρκεῖ σοι ἡ χάρις μου ἡ γὰρ δύναμις ἐν ἀσθενείᾳ τελεῖται" },
  { text: "In this world you will have trouble. But take heart! I have overcome the world.", ref: "John 16:33", greek: "ἐν τῷ κόσμῳ θλῖψιν ἕξετε ἀλλὰ θαρσεῖτε ἐγὼ νενίκηκα τὸν κόσμον" },
  { text: "God is faithful, and he will not let you be tempted beyond your ability, but with the temptation he will also provide the way of escape.", ref: "1 Corinthians 10:13", greek: "πιστὸς δὲ ὁ θεός ὃς οὐκ ἐάσει ὑμᾶς πειρασθῆναι ὑπὲρ ὃ δύνασθε ἀλλὰ ποιήσει σὺν τῷ πειρασμῷ καὶ τὴν ἔκβασιν" },
  { text: "Those who hope in the Lord will renew their strength. They will soar on wings like eagles; they will run and not grow weary, they will walk and not be faint.", ref: "Isaiah 40:31", greek: "οἱ δὲ ὑπομένοντες τὸν θεὸν ἀλλάξουσιν ἰσχύν πτεροφυήσουσιν ὡς ἀετοί δραμοῦνται καὶ οὐ κοπιάσουσιν πορεύσονται καὶ οὐ πεινάσουσιν" },
  { text: "Fear not, for I am with you; be not dismayed, for I am your God; I will strengthen you, I will help you, I will uphold you with my righteous right hand.", ref: "Isaiah 41:10", greek: "μὴ φοβοῦ ὅτι μετὰ σοῦ εἰμί μὴ πλανῶ ὅτι ἐγώ εἰμι ὁ θεός σου ἐνίσχυσά σε καὶ ἐβοήθησά σοι" },
  { text: "We know that in all things God works for the good of those who love him, who have been called according to his purpose.", ref: "Romans 8:28", greek: "οἴδαμεν δὲ ὅτι τοῖς ἀγαπῶσιν τὸν θεὸν πάντα συνεργεῖ εἰς ἀγαθόν" },
  { text: "In all these things we are more than conquerors through him who loved us.", ref: "Romans 8:37", greek: "ἀλλ' ἐν τούτοις πᾶσιν ὑπερνικῶμεν διὰ τοῦ ἀγαπήσαντος ἡμᾶς" },
  { text: "The Lord is my light and my salvation — whom shall I fear? The Lord is the stronghold of my life — of whom shall I be afraid?", ref: "Psalm 27:1", greek: "κύριος φωτισμός μου καὶ σωτήρ μου τίνα φοβηθήσομαι κύριος ὑπερασπιστὴς τῆς ζωῆς μου ἀπὸ τίνος δειλιάσω" },
  { text: "Count it all joy, my brothers, when you meet trials of various kinds, for you know that the testing of your faith produces steadfastness.", ref: "James 1:2–3", greek: "πᾶσαν χαρὰν ἡγήσασθε ἀδελφοί μου ὅταν πειρασμοῖς περιπέσητε ποικίλοις γινώσκοντες ὅτι τὸ δοκίμιον ὑμῶν τῆς πίστεως κατεργάζεται ὑπομονήν" },
  { text: "After you have suffered a little while, the God of all grace, who has called you to his eternal glory in Christ, will himself restore, confirm, strengthen, and establish you.", ref: "1 Peter 5:10", greek: "ὁ δὲ θεὸς πάσης χάριτος ὁ καλέσας ὑμᾶς εἰς τὴν αἰώνιον αὐτοῦ δόξαν ἐν Χριστῷ ὀλίγον παθόντας αὐτὸς καταρτίσει στηρίξει σθενώσει θεμελιώσει" },
  { text: "God gave us a spirit not of fear but of power and love and self-control.", ref: "2 Timothy 1:7", greek: "οὐ γὰρ ἔδωκεν ἡμῖν ὁ θεὸς πνεῦμα δειλίας ἀλλὰ δυνάμεως καὶ ἀγάπης καὶ σωφρονισμοῦ" },
  { text: "Be strong in the Lord and in the strength of his might.", ref: "Ephesians 6:10", greek: "ἐνδυναμοῦσθε ἐν κυρίῳ καὶ ἐν τῷ κράτει τῆς ἰσχύος αὐτοῦ" },
  { text: "The Lord himself goes before you and will be with you; he will never leave you nor forsake you. Do not be afraid; do not be discouraged.", ref: "Deuteronomy 31:8", greek: "καὶ κύριος ὁ συμπορευόμενος μετὰ σοῦ οὐκ ἀνήσει σε οὐδὲ ἐγκαταλείψει σε μὴ φοβοῦ μηδὲ δειλία" },
  { text: "The steadfast love of the Lord never ceases; his mercies never come to an end; they are new every morning; great is your faithfulness.", ref: "Lamentations 3:22–23", greek: "τὰ ἐλέη κυρίου ὅτι οὐκ ἐξέλιπον ὅτι οὐ συνετελέσθησαν οἱ οἰκτιρμοί αὐτοῦ καινὰ εἰς τὰ πρωΐ πολλὴ ἡ πίστις σου" },
  { text: "Even though I walk through the valley of the shadow of death, I will fear no evil, for you are with me; your rod and your staff, they comfort me.", ref: "Psalm 23:4", greek: "ἐὰν γὰρ καὶ πορευθῶ ἐν μέσῳ σκιᾶς θανάτου οὐ φοβηθήσομαι κακά ὅτι σὺ μετ' ἐμοῦ εἶ ἡ ῥάβδος σου καὶ ἡ βακτηρία σου αὗταί με παρεκάλεσαν" },
  { text: "I consider that our present sufferings are not worth comparing with the glory that will be revealed in us.", ref: "Romans 8:18", greek: "λογίζομαι γὰρ ὅτι οὐκ ἄξια τὰ παθήματα τοῦ νῦν καιροῦ πρὸς τὴν μέλλουσαν δόξαν ἀποκαλυφθῆναι εἰς ἡμᾶς" },
  { text: "Our light and momentary troubles are achieving for us an eternal glory that far outweighs them all.", ref: "2 Corinthians 4:17", greek: "τὸ γὰρ παραυτίκα ἐλαφρὸν τῆς θλίψεως ἡμῶν καθ' ὑπερβολὴν εἰς ὑπερβολὴν αἰώνιον βάρος δόξης κατεργάζεται ἡμῖν" },
  { text: "The Lord is good, a stronghold in the day of trouble; he knows those who take refuge in him.", ref: "Nahum 1:7", greek: "χρηστὸς κύριος τοῖς ὑπομένουσιν αὐτὸν ἐν ἡμέρᾳ θλίψεως" },
  { text: "I lift up my eyes to the mountains — where does my help come from? My help comes from the Lord, the Maker of heaven and earth.", ref: "Psalm 121:1–2", greek: "ἦρα τοὺς ὀφθαλμούς μου εἰς τὰ ὄρη ὅθεν ἥξει ἡ βοήθειά μου ἡ βοήθειά μου παρὰ κυρίου τοῦ ποιήσαντος τὸν οὐρανὸν καὶ τὴν γῆν" },
  { text: "Be strong and courageous and do it. Do not be afraid and do not be dismayed, for the Lord God, even my God, is with you. He will not leave you or forsake you.", ref: "1 Chronicles 28:20", greek: "ἴσχυε καὶ ἀνδρίζου καὶ ποίει μὴ φοβοῦ μηδὲ πτοηθῇς ὅτι κύριος ὁ θεός μου μετὰ σοῦ ἔσται" },
  { text: "Though I have fallen, I will rise. Though I sit in darkness, the Lord will be my light.", ref: "Micah 7:8", greek: "μὴ ἐπίχαιρέ μοι ἡ ἐχθρά μου ὅτι πέπτωκα καὶ ἀναστήσομαι ὅτι ἐὰν καθίσω ἐν τῷ σκότει κύριος φωτιεῖ μοι" },
  { text: "The righteous falls seven times and rises again, but the wicked stumble in times of calamity.", ref: "Proverbs 24:16", greek: "ἑπτάκις γὰρ πεσεῖται ὁ δίκαιος καὶ ἀναστήσεται οἱ δὲ ἀσεβεῖς ἀσθενήσουσιν ἐν κακοῖς" },
  { text: "You keep him in perfect peace whose mind is stayed on you, because he trusts in you.", ref: "Isaiah 26:3", greek: "τὸ ἀντεχόμενον σὺ φυλάξεις εἰρήνην εἰρήνην ὅτι ἐπὶ σοὶ ἤλπισαν" },
  { text: "The Lord your God is in your midst, a mighty one who will save; he will rejoice over you with gladness; he will quiet you by his love.", ref: "Zephaniah 3:17", greek: "κύριος ὁ θεός σου ἐν σοί δυνατός σώσει σε ἐπάξει ἐπὶ σὲ εὐφροσύνην καὶ καινιεῖ σε ἐν τῇ ἀγαπήσει αὐτοῦ" },
  { text: "Since we are surrounded by so great a cloud of witnesses, let us lay aside every weight and sin which clings so closely, and let us run with endurance the race that is set before us.", ref: "Hebrews 12:1", greek: "τοιγαροῦν καὶ ἡμεῖς τοσοῦτον ἔχοντες περικείμενον ἡμῖν νέφος μαρτύρων ὄγκον ἀποθέμενοι πάντα καὶ τὴν εὐπερίστατον ἁμαρτίαν δι' ὑπομονῆς τρέχωμεν τὸν προκείμενον ἡμῖν ἀγῶνα" },
  { text: "May the God of hope fill you with all joy and peace in believing, so that by the power of the Holy Spirit you may abound in hope.", ref: "Romans 15:13", greek: "ὁ δὲ θεὸς τῆς ἐλπίδος πληρώσαι ὑμᾶς πάσης χαρᾶς καὶ εἰρήνης ἐν τῷ πιστεύειν εἰς τὸ περισσεύειν ὑμᾶς ἐν τῇ ἐλπίδι ἐν δυνάμει πνεύματος ἁγίου" },
  { text: "He gives power to the faint, and to him who has no might he increases strength.", ref: "Isaiah 40:29", greek: "ὁ διδοὺς τοῖς πεινῶσιν ἰσχύν καὶ τοῖς μὴ ἔχουσιν ἰσχὺν δύναμιν πληθύνει" },
  { text: "The Lord is my rock, my fortress and my deliverer; my God is my rock, in whom I take refuge, my shield and the horn of my salvation, my stronghold.", ref: "Psalm 18:2", greek: "κύριος στερέωμά μου καὶ καταφυγή μου καὶ ῥύστης μου ὁ θεός μου βοηθός μου ἐλπιῶ ἐπ' αὐτόν ὑπερασπιστής μου καὶ κέρας σωτηρίας μου" },
  { text: "The Lord is faithful. He will establish you and guard you against the evil one.", ref: "2 Thessalonians 3:3", greek: "πιστὸς δέ ἐστιν ὁ κύριος ὃς στηρίξει ὑμᾶς καὶ φυλάξει ἀπὸ τοῦ πονηροῦ" },
  { text: "You are from God and have overcome them, for he who is in you is greater than he who is in the world.", ref: "1 John 4:4", greek: "ὑμεῖς ἐκ τοῦ θεοῦ ἐστε τεκνία καὶ νενικήκατε αὐτούς ὅτι μείζων ἐστὶν ὁ ἐν ὑμῖν ἢ ὁ ἐν τῷ κόσμῳ" },
  { text: "The Lord will fight for you; you need only to be still.", ref: "Exodus 14:14", greek: "κύριος πολεμήσει περὶ ὑμῶν καὶ ὑμεῖς σιγήσετε" },
  { text: "Commit your work to the Lord, and your plans will be established.", ref: "Proverbs 16:3", greek: "ἀποκάλυψον πρὸς κύριον τὰ ἔργα σου καὶ κατορθωθήσονται αἱ διάνοιαί σου" },
  { text: "Do not be anxious about anything, but in everything by prayer and supplication with thanksgiving let your requests be made known to God.", ref: "Philippians 4:6", greek: "μηδὲν μεριμνᾶτε ἀλλ' ἐν παντὶ τῇ προσευχῇ καὶ τῇ δεήσει μετὰ εὐχαριστίας τὰ αἰτήματα ὑμῶν γνωριζέσθω πρὸς τὸν θεόν" },
  { text: "The peace of God, which surpasses all understanding, will guard your hearts and your minds in Christ Jesus.", ref: "Philippians 4:7", greek: "ἡ εἰρήνη τοῦ θεοῦ ἡ ὑπερέχουσα πάντα νοῦν φρουρήσει τὰς καρδίας ὑμῶν καὶ τὰ νοήματα ὑμῶν ἐν Χριστῷ Ἰησοῦ" },
  { text: "He heals the brokenhearted and binds up their wounds.", ref: "Psalm 147:3", greek: "ὁ ἰώμενος τοὺς συντετριμμένους τῇ καρδίᾳ καὶ δεσμεύων τὰ συντρίμματα αὐτῶν" },
  { text: "The name of the Lord is a strong tower; the righteous man runs into it and is safe.", ref: "Proverbs 18:10", greek: "πύργος ἰσχυρὸς ὄνομα κυρίου εἰς αὐτὸν δὲ τρέχει δίκαιος καὶ ὑψοῦται" },
  { text: "Let us hold fast the confession of our hope without wavering, for he who promised is faithful.", ref: "Hebrews 10:23", greek: "κατέχωμεν τὴν ὁμολογίαν τῆς ἐλπίδος ἀκλινῆ πιστὸς γὰρ ὁ ἐπαγγειλάμενος" },
  { text: "When you pass through the waters, I will be with you; and through the rivers, they shall not overwhelm you; when you walk through fire you shall not be burned.", ref: "Isaiah 43:2", greek: "ἐὰν διαβαίνῃς δι' ὕδατος μετὰ σοῦ εἰμί καὶ ποταμοὶ οὐ συγκλύσουσίν σε ἐὰν διέλθῃς διὰ πυρός οὐ μὴ κατακαυθῇς" },
  { text: "Blessed is the man who remains steadfast under trial, for when he has stood the test he will receive the crown of life.", ref: "James 1:12", greek: "μακάριος ἀνὴρ ὃς ὑπομένει πειρασμόν ὅτι δόκιμος γενόμενος λήμψεται τὸν στέφανον τῆς ζωῆς" },
  { text: "Do not throw away your confidence; it will be richly rewarded. You need to persevere so that when you have done the will of God, you will receive what he has promised.", ref: "Hebrews 10:35–36", greek: "μὴ ἀποβάλητε οὖν τὴν παρρησίαν ὑμῶν ἥτις ἔχει μεγάλην μισθαποδοσίαν ὑπομονῆς γὰρ ἔχετε χρείαν" },
  { text: "He who began a good work in you will carry it on to completion until the day of Christ Jesus.", ref: "Philippians 1:6", greek: "πεποιθὼς αὐτὸ τοῦτο ὅτι ὁ ἐναρξάμενος ἐν ὑμῖν ἔργον ἀγαθὸν ἐπιτελέσει ἄχρι ἡμέρας Χριστοῦ Ἰησοῦ" },
  { text: "For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, plans to give you hope and a future.", ref: "Jeremiah 29:11", greek: "ἐγὼ γὰρ οἶδα τοὺς λογισμοὺς οὓς ἐγὼ λογίζομαι ἐφ' ὑμᾶς λέγει κύριος λογισμοὺς εἰρήνης καὶ οὐ κακῶν" },
  { text: "In God I trust and am not afraid. What can man do to me?", ref: "Psalm 56:11", greek: "ἐπὶ τῷ θεῷ ἤλπισα οὐ φοβηθήσομαι τί ποιήσει μοι ἄνθρωπος" },
  { text: "Now to him who is able to do far more abundantly than all that we ask or think, according to the power at work within us — to him be glory.", ref: "Ephesians 3:20–21", greek: "τῷ δὲ δυναμένῳ ὑπὲρ πάντα ποιῆσαι ὑπερεκπερισσοῦ ὧν αἰτούμεθα ἢ νοοῦμεν κατὰ τὴν δύναμιν τὴν ἐνεργουμένην ἐν ἡμῖν αὐτῷ ἡ δόξα" },
  { text: "Cast your burden on the Lord, and he will sustain you; he will never permit the righteous to be moved.", ref: "Psalm 55:22", greek: "ἐπίρριψον ἐπὶ κύριον τὴν μέριμνάν σου καὶ αὐτός σε διαθρέψει οὐ δώσει εἰς τὸν αἰῶνα σάλον τῷ δικαίῳ" },
  { text: "I am the Lord your God who takes hold of your right hand and says to you, Do not fear; I will help you.", ref: "Isaiah 41:13", greek: "ὅτι ἐγὼ ὁ θεός σου ὁ κρατῶν τῆς δεξιᾶς σου ὁ λέγων σοι μὴ φοβοῦ ἐβοήθησά σοι" }
];

function populateHomeScreen() {
  // Greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'morning,' : hour < 17 ? 'afternoon,' : 'evening,';
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('username') || 'Friend';
  const el1 = document.getElementById('homeGreetingLine1');
  const el2 = document.getElementById('homeGreetingName');
  if (el1) el1.textContent = greeting;
  if (el2) el2.textContent = displayName;

  // Verse (rotate daily by day of year)
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const verse = HOME_VERSES[dayOfYear % HOME_VERSES.length];
  const vt = document.getElementById('homeVerseText');
  if (vt) vt.textContent = verse.text;
  const vref = document.querySelector('.home-verse-ref');
  if (vref) vref.textContent = '— ' + verse.ref;

  // Continue Studying
  _updateHomeContinueCard();

  // Notifications dot
  _updateNotifBadge();
}
