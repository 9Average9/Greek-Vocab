// Reader: its state, the display version (any English version, attribution) and "back to where you were".
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ══ Rhēma Word Study ══════════════════════════════════════════════════════════

let _rhemaLoaded = false;
let _rhemaLoading = false;
let _rhemaBook = 'JOH';
let _rhemaChapter = '3';
let _rhemaVerse = '16';
let _rhemaShowEnglish    = false;
let _rhemaGreekOnly  = false;
let _rhemaSyntaxMode = false;
let _rhemaActiveTab = 'definition'; // the word study leads; Parsing is one tap away
let _rhemaActiveWord = null;
let _rhemaActiveWordLayer = null;
let _rhemaTrail = [];       // full cross-ref trail — never auto-shrinks
let _rhemaTrailPos = -1;   // cursor into trail (-1 = at tip, not in trail)
let _rhemaHighlightStrongs = null;
let _rhemaSavedScrollY = 0;
let _rhemaFullChapter = false;
let _rhemaVerseFocus = false; // verse picked to jump to inside the open chapter

const RHEMA_OT_BOOK_ORDER = ['GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA','1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO','ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO','OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL'];
const RHEMA_NT_BOOK_ORDER = ['MAT','MAR','LUK','JOH','ACT','ROM','1CO','2CO','GAL','EPH','PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAM','1PE','2PE','1JO','2JO','3JO','JUD','REV'];
const RHEMA_BOOK_ORDER = [...RHEMA_OT_BOOK_ORDER, ...RHEMA_NT_BOOK_ORDER];

function _rhemaEnglishVersion() {
  return _rhemaEnglishMode === 'BSB' ? 'BSB' : 'MSB';
}

function _rhemaEnglishLabel(version = _rhemaEnglishVersion()) {
  return version === 'BSB' ? 'BSB' : 'MSB';
}

function _rhemaEnglishData(version = _rhemaEnglishVersion()) {
  return version === 'BSB' ? window.RhemaBSB : window.RhemaMSB;
}

function _rhemaEnglishText(book, chapter, verse, version = _rhemaEnglishVersion()) {
  return ((_rhemaEnglishData(version)?.[book] || {})[String(chapter)] || {})[String(verse)] || '';
}

function _rhemaEnglishRangeText(refOrObj, version = _rhemaEnglishVersion()) {
  const parsed = typeof refOrObj === 'string' && typeof _xrefParseRef === 'function'
    ? _xrefParseRef(refOrObj)
    : refOrObj;
  if (!parsed) return '';
  const start = Number(parsed.verse);
  const end = Number(parsed.endVerse || parsed.verse);
  const verses = [];
  for (let v = start; v <= end; v++) {
    const text = _rhemaEnglishText(parsed.book, parsed.chapter, v, version);
    if (text) verses.push(text);
  }
  return verses.join(' ');
}

// ── Reader display version ─────────────────────────────────────────────────────
// The reader can display any version: MSB/BSB (on device) or NIV/NKJV/NASB
// (fetched in ~250-verse chapter blocks, cached to IndexedDB forever). Picking
// MSB/BSB also sets the classic app-wide English mode so every other feature
// follows; picking an API version overlays ONLY the reader's display text —
// everything else (threads, memorization, notes) keeps reading local text.
function _rhemaReaderVersion() {
  try {
    const v = localStorage.getItem('rhemaReaderVersion');
    if (v === 'MSB' || v === 'BSB') return v;
    if (v && typeof VS_VERSION_INFO !== 'undefined' && VS_VERSION_INFO[v] && !VS_VERSION_INFO[v].local) return v;
  } catch {}
  return _rhemaEnglishVersion();
}
function _rhemaReaderVersionIsApi() {
  const v = _rhemaReaderVersion();
  return typeof VS_API_TRANSLATIONS !== 'undefined' && VS_API_TRANSLATIONS.includes(v);
}
// The version whose text is actually on screen right now (falls back to the
// local version while an API chapter downloads or the quota is exhausted).
function _rhemaReaderDisplayLabel() {
  if (!_rhemaReaderVersionIsApi()) return _rhemaReaderVersion();
  const cached = typeof _vsChapterFromMemory === 'function' &&
    _vsChapterFromMemory(_rhemaReaderVersion(), _rhemaBook, _rhemaChapter);
  return cached ? _rhemaReaderVersion() : _rhemaEnglishLabel();
}
function _rhemaReaderText(book, chapter, verse) {
  const ver = _rhemaReaderVersion();
  if (!_rhemaReaderVersionIsApi()) return _rhemaEnglishText(book, chapter, verse, ver);
  const chap = typeof _vsChapterFromMemory === 'function' ? _vsChapterFromMemory(ver, book, chapter) : null;
  if (chap) return chap[String(verse)] || '';
  return _rhemaEnglishText(book, chapter, verse); // local text while the block downloads
}
// Copyright / attribution line for the version whose text is actually on screen
// (falls back to the local version's notice while an API chapter downloads).
// Rendered at the very bottom of every chapter, YouVersion-style.
function _rhemaReaderCopyrightHtml() {
  const ver = _rhemaReaderDisplayLabel();
  const notice = typeof _vsCopyright === 'function' ? _vsCopyright(ver)
    : (typeof VS_VERSION_COPYRIGHT !== 'undefined' ? (VS_VERSION_COPYRIGHT[ver] || '') : '');
  if (!notice) return '';
  return `<div class="rhema-reader-copyright">${notice}</div>`;
}
// Kicks the chapter-block download for the current position when needed.
// Returns 'pending' | 'limited' | false (false = nothing to wait for).
let _rhemaReaderFetchToken = 0;
function _rhemaEnsureReaderChapter() {
  if (!_rhemaReaderVersionIsApi() || typeof _vsEnsureChapter !== 'function') return false;
  const ver = _rhemaReaderVersion();
  // Partial-canon versions (e.g. Brenton LXX, Family 35 NT): no fetch outside
  // their canon — the reader shows local text with an explanatory banner.
  if (typeof _vsBookInScope === 'function' && !_vsBookInScope(ver, _rhemaBook)) return 'scope';
  if (typeof _vsChapterFromMemory === 'function' && _vsChapterFromMemory(ver, _rhemaBook, _rhemaChapter)) {
    // Read-ahead: warm the next chapter (usually a no-op — the block that
    // brought this chapter already covered it).
    const next = String(parseInt(_rhemaChapter, 10) + 1);
    if (((_rhemaText() || {})[_rhemaBook] || {})[next]) _vsEnsureChapter(ver, _rhemaBook, next).catch(() => {});
    return false;
  }
  if (typeof _vsTransLimited === 'function' ? _vsTransLimited(ver)
    : (typeof _vsIsApiLimited === 'function' && _vsIsApiLimited())) return 'limited';
  const token = ++_rhemaReaderFetchToken;
  const b = _rhemaBook, c = _rhemaChapter;
  _vsEnsureChapter(ver, b, c).then((chap) => {
    if (token !== _rhemaReaderFetchToken || !chap) return;
    if (b === _rhemaBook && c === _rhemaChapter && _rhemaReaderVersion() === ver) renderRhemaVerse();
  }).catch(() => {});
  return 'pending';
}

function _syncRhemaEnglishAlias() {
  window.RhemaEnglish = _rhemaEnglishData();
  window.RhemaEnglishBooks = window.RhemaEnglishBooks || window.RhemaMSBBooks || window.RhemaBSBBooks || [];
}

const RHEMA_BOOK_ABBR = {
  GEN:'Ge', EXO:'Ex', LEV:'Le', NUM:'Nu', DEU:'Dt', JOS:'Jos', JDG:'Jdg',
  RUT:'Ru', '1SA':'1Sa', '2SA':'2Sa', '1KI':'1Ki', '2KI':'2Ki',
  '1CH':'1Ch', '2CH':'2Ch', EZR:'Ezr', NEH:'Ne', EST:'Est', JOB:'Job',
  PSA:'Ps', PRO:'Pr', ECC:'Ec', SNG:'Sng', ISA:'Isa', JER:'Jer',
  LAM:'Lam', EZK:'Ezk', DAN:'Da', HOS:'Hos', JOL:'Jl', AMO:'Am',
  OBA:'Ob', JON:'Jon', MIC:'Mic', NAM:'Na', HAB:'Hab', ZEP:'Zep',
  HAG:'Hag', ZEC:'Zec', MAL:'Mal',
  MAT:'Mt', MAR:'Mk', LUK:'Lk', JOH:'Jn', ACT:'Ac', ROM:'Rm',
  '1CO':'1Co', '2CO':'2Co', GAL:'Ga', EPH:'Ep', PHP:'Php', COL:'Co',
  '1TH':'1Th', '2TH':'2Th', '1TI':'1Ti', '2TI':'2Ti', TIT:'Ti', PHM:'Phm',
  HEB:'Hb', JAM:'Jm', '1PE':'1Pe', '2PE':'2Pe', '1JO':'1Jn', '2JO':'2Jn',
  '3JO':'3Jn', JUD:'Jd', REV:'Re'
};

const RHEMA_BOOK_NAMES = {
  GEN:'Genesis', EXO:'Exodus', LEV:'Leviticus', NUM:'Numbers', DEU:'Deuteronomy',
  JOS:'Joshua', JDG:'Judges', RUT:'Ruth', '1SA':'1 Samuel', '2SA':'2 Samuel',
  '1KI':'1 Kings', '2KI':'2 Kings', '1CH':'1 Chronicles', '2CH':'2 Chronicles',
  EZR:'Ezra', NEH:'Nehemiah', EST:'Esther', JOB:'Job', PSA:'Psalms',
  PRO:'Proverbs', ECC:'Ecclesiastes', SNG:'Song of Solomon', ISA:'Isaiah',
  JER:'Jeremiah', LAM:'Lamentations', EZK:'Ezekiel', DAN:'Daniel', HOS:'Hosea',
  JOL:'Joel', AMO:'Amos', OBA:'Obadiah', JON:'Jonah', MIC:'Micah', NAM:'Nahum',
  HAB:'Habakkuk', ZEP:'Zephaniah', HAG:'Haggai', ZEC:'Zechariah', MAL:'Malachi',
  MAT:'Matthew', MAR:'Mark', LUK:'Luke', JOH:'John', ACT:'Acts', ROM:'Romans',
  '1CO':'1 Corinthians', '2CO':'2 Corinthians', GAL:'Galatians', EPH:'Ephesians',
  PHP:'Philippians', COL:'Colossians', '1TH':'1 Thessalonians',
  '2TH':'2 Thessalonians', '1TI':'1 Timothy', '2TI':'2 Timothy', TIT:'Titus',
  PHM:'Philemon', HEB:'Hebrews', JAM:'James', '1PE':'1 Peter', '2PE':'2 Peter',
  '1JO':'1 John', '2JO':'2 John', '3JO':'3 John', JUD:'Jude', REV:'Revelation'
};

let _homeRhemaResults = [];
let _homeRhemaSearchIndex = null;
let _homeRhemaSearchPromise = null;
let _rhemaSearchRequestId = 0;
const _rhemaAiSearchCache = new Map();
const _rhemaAiSearchInFlight = new Map();

const HOME_RHEMA_STOPWORDS = new Set([
  'a','an','and','are','as','at','about','be','but','by','for','from','he','her','his','how','i','in','is','it','like','me','of','on','or','out','passage','she','so','story','that','the','their','them','there','they','this','to','was','were','what','when','where','who','with','you','your'
]);

const HOME_RHEMA_REF_ALIASES = {
  gen: 'GEN', ge: 'GEN', genesis: 'GEN',
  ex: 'EXO', exo: 'EXO', exod: 'EXO', exodus: 'EXO',
  lev: 'LEV', leviticus: 'LEV',
  num: 'NUM', numbers: 'NUM',
  deut: 'DEU', dt: 'DEU', deuteronomy: 'DEU',
  josh: 'JOS', jos: 'JOS', joshua: 'JOS',
  judg: 'JDG', jdg: 'JDG', judges: 'JDG',
  ruth: 'RUT',
  ps: 'PSA', psa: 'PSA', psalm: 'PSA', psalms: 'PSA',
  prov: 'PRO', pr: 'PRO', proverbs: 'PRO',
  eccl: 'ECC', ecclesiastes: 'ECC',
  song: 'SNG', songs: 'SNG',
  isa: 'ISA', isaiah: 'ISA',
  jer: 'JER', jeremiah: 'JER',
  ezek: 'EZK', ezekiel: 'EZK',
  dan: 'DAN', daniel: 'DAN',
  hos: 'HOS', hosea: 'HOS',
  joel: 'JOL',
  amos: 'AMO',
  jonah: 'JON',
  micah: 'MIC',
  matt: 'MAT', mt: 'MAT', mat: 'MAT', matthew: 'MAT',
  mark: 'MAR', mk: 'MAR', mrk: 'MAR',
  luke: 'LUK', lk: 'LUK', luk: 'LUK',
  john: 'JOH', jn: 'JOH', joh: 'JOH',
  acts: 'ACT', ac: 'ACT', act: 'ACT',
  rom: 'ROM', romans: 'ROM',
  '1cor': '1CO', '1co': '1CO', '1corinthians': '1CO', cor: '1CO',
  '2cor': '2CO', '2co': '2CO', '2corinthians': '2CO',
  gal: 'GAL', galatians: 'GAL',
  eph: 'EPH', ephesians: 'EPH',
  phil: 'PHP', php: 'PHP', philippians: 'PHP',
  col: 'COL', colossians: 'COL',
  '1thess': '1TH', '1th': '1TH', '1thessalonians': '1TH', thess: '1TH',
  '2thess': '2TH', '2th': '2TH', '2thessalonians': '2TH',
  '1tim': '1TI', '1ti': '1TI', '1timothy': '1TI', tim: '1TI',
  '2tim': '2TI', '2ti': '2TI', '2timothy': '2TI',
  heb: 'HEB', hebrews: 'HEB',
  jam: 'JAM', james: 'JAM',
  '1pet': '1PE', '1pe': '1PE', '1peter': '1PE', pet: '1PE', peter: '1PE',
  '2pet': '2PE', '2pe': '2PE', '2peter': '2PE',
  '1john': '1JO', '1jn': '1JO', '1jo': '1JO',
  '2john': '2JO', '2jn': '2JO', '2jo': '2JO',
  '3john': '3JO', '3jn': '3JO', '3jo': '3JO',
  jude: 'JUD',
  rev: 'REV', revelation: 'REV'
};

const HOME_RHEMA_TOPIC_RULES = [
  { any: ['noah','ark','flood'], refs: [['GEN','6'], ['GEN','7'], ['GEN','8'], ['GEN','9']], boost: 150 },
  { any: ['babel','tower'], refs: [['GEN','11']], boost: 150 },
  { any: ['burning','bush'], refs: [['EXO','3']], boost: 150 },
  { any: ['red','sea','pharaoh'], refs: [['EXO','14']], boost: 150 },
  { any: ['commandments','sinai','tablets'], refs: [['EXO','20']], boost: 150 },
  { any: ['manna','wilderness','bread'], refs: [['EXO','16']], boost: 95 },
  { any: ['david','goliath','giant'], refs: [['1SA','17']], boost: 190 },
  { any: ['elijah','carmel','fire','prophets'], refs: [['1KI','18']], boost: 170 },
  { any: ['lion','lions','den','daniel'], refs: [['DAN','6']], boost: 190 },
  { any: ['dry','bones','valley'], refs: [['EZK','37']], boost: 170 },
  { any: ['jonah','fish','whale'], refs: [['JON','1'], ['JON','2']], boost: 175 },
  { any: ['esther','time','such'], refs: [['EST','4']], boost: 135 },
  { any: ['ruth','boaz','kinsman'], refs: [['RUT','2'], ['RUT','3'], ['RUT','4']], boost: 125 },
  { any: ['beatitudes','blessed','poor','meek'], refs: [['MAT','5']], boost: 140 },
  { any: ['lord','prayer','kingdom','daily'], refs: [['MAT','6'], ['LUK','11']], boost: 135 },
  { any: ['samaritan','neighbor','road'], refs: [['LUK','10']], boost: 170 },
  { any: ['prodigal','lost','son'], refs: [['LUK','15']], boost: 190 },
  { any: ['lost','sheep'], refs: [['LUK','15'], ['MAT','18']], boost: 135 },
  { any: ['woman','well','living','water'], refs: [['JOH','4']], boost: 170 },
  { any: ['born','again','nicodemus'], refs: [['JOH','3']], boost: 170 },
  { any: ['lazarus','raise','dead','tomb'], refs: [['JOH','11']], boost: 180 },
  { any: ['feeding','five','thousand','loaves','fish'], refs: [['JOH','6'], ['MAT','14'], ['MAR','6'], ['LUK','9']], boost: 150 },
  { any: ['walking','water','storm'], refs: [['MAT','14'], ['MAR','6'], ['JOH','6']], boost: 140 },
  { any: ['transfiguration','mountain','moses','elijah'], refs: [['MAT','17'], ['MAR','9'], ['LUK','9']], boost: 160 },
  { any: ['temple','tables','money','changers'], refs: [['JOH','2'], ['MAT','21'], ['MAR','11'], ['LUK','19']], boost: 150 },
  { any: ['fruit','spirit','love','joy','peace'], refs: [['GAL','5']], boost: 150 },
  { any: ['love','patient','kind'], refs: [['1CO','13']], boost: 170 },
  { any: ['armor','armour','god'], refs: [['EPH','6']], boost: 170 },
  { any: ['faith','works','dead'], refs: [['JAM','2']], boost: 150 },
  { any: ['anxious','worry','worried','birds','lilies'], refs: [['MAT','6']], boost: 150 },
  { any: ['peace','understanding','anxious'], refs: [['PHP','4']], boost: 145 },
  { any: ['new','heaven','earth','tears'], refs: [['REV','21']], boost: 150 }
];

function _homeRhemaEscape(text) {
  return String(text || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

function _homeRhemaNormalize(text) {
  let out = String(text || '').toLowerCase();
  out = out.replace(/[^a-z0-9\s:]/g, ' ');
  const aliases = [
    [/\bcephas\b/g, ' peter cephas '],
    [/\bpeter\b/g, ' peter cephas '],
    [/\bgentiles?\b/g, ' gentile gentiles nations uncircumcised '],
    [/\bget(?:ting)?\s+on\s+to\b/g, ' rebuke oppose correct confront '],
    [/\bcalled\s+out\b/g, ' rebuke oppose correct confront '],
    [/\bconfront(?:ed|ing)?\b/g, ' confront oppose rebuke '],
    [/\brebuk(?:e|ed|ing)\b/g, ' rebuke oppose correct '],
    [/\bact(?:ed|ing)?\b/g, ' conduct behavior hypocrisy '],
    [/\bhypocrit(?:e|es|ical|ically)?\b/g, ' hypocrisy hypocrite '],
    [/\bpaul\b/g, ' paul apostle i '],
    [/\bsaul\b/g, ' saul paul '],
    [/\bradshack\b/g, ' shadrach '],
    [/\bmishack\b/g, ' meshach '],
    [/\babendigo\b/g, ' abednego '],
    [/\babednigo\b/g, ' abednego '],
    [/\bshadrack\b/g, ' shadrach '],
    [/\bmeshack\b/g, ' meshach '],
    [/\bfiery\b/g, ' fire furnace flame burning '],
    [/\bfurnace\b/g, ' furnace fire flame burning '],
    [/\bwhale\b/g, ' fish great fish jonah '],
    [/\bgiants?\b/g, ' giant goliath '],
    [/\bscared\b/g, ' afraid fear anxious '],
    [/\bworried\b/g, ' worry anxious care '],
    [/\bworry(?:ing)?\b/g, ' worry anxious care '],
    [/\banxiety\b/g, ' anxious worry care '],
    [/\bforgive(?:n|ness)?\b/g, ' forgive forgiveness mercy debt '],
    [/\bpraying\b/g, ' pray prayer '],
    [/\bneighbor\b/g, ' neighbor samaritan mercy '],
    [/\bnicodemous\b/g, ' nicodemus '],
    [/\blazurus\b/g, ' lazarus '],
    [/\bresurection\b/g, ' resurrection raise dead '],
    [/\bholy\s+spirit\b/g, ' spirit holy spirit '],
    [/\btablets\b/g, ' commandments tablets law '],
    [/\bten\s+commandments\b/g, ' commandments tablets law sinai '],
    [/\bmoney\s+changers?\b/g, ' money changers temple tables '],
    [/\blord'?s\s+prayer\b/g, ' lord prayer kingdom daily bread '],
    [/\bfruit\s+of\s+the\s+spirit\b/g, ' fruit spirit love joy peace patience kindness goodness faithfulness gentleness self control ']
  ];
  aliases.forEach(([pattern, replacement]) => { out = out.replace(pattern, replacement); });
  return out.replace(/\s+/g, ' ').trim();
}

function _homeRhemaTokens(query) {
  return _homeRhemaNormalize(query)
    .split(' ')
    .map(t => t.trim())
    .filter(t => t.length > 2 && !HOME_RHEMA_STOPWORDS.has(t));
}

async function _ensureHomeRhemaSearchIndex() {
  if (_homeRhemaSearchIndex) return _homeRhemaSearchIndex;
  if (_homeRhemaSearchPromise) return _homeRhemaSearchPromise;
  _homeRhemaSearchPromise = (async () => {
  await loadRhemaScripts();
  const data = window.RhemaMSB || {};
  const entries = [];
  RHEMA_BOOK_ORDER.forEach((book) => {
    const chapters = data[book] || {};
    Object.keys(chapters).forEach((chapter) => {
      const verses = chapters[chapter] || {};
      Object.keys(verses).forEach((verse) => {
        const text = verses[verse] || '';
        if (!text) return;
        const ref = `${_rhemaBookName(book)} ${chapter}:${verse}`;
        const norm = _homeRhemaNormalize(`${ref} ${RHEMA_BOOK_ABBR[book] || ''} ${text}`);
        const tokenSet = new Set(norm.split(' ').filter(t => t.length > 2 && !HOME_RHEMA_STOPWORDS.has(t)));
        entries.push({ book, chapter: String(chapter), verse: String(verse), ref, text, norm, tokenSet });
      });
    });
  });
  _homeRhemaSearchIndex = entries;
  return entries;
  })();
  try { return await _homeRhemaSearchPromise; }
  finally { _homeRhemaSearchPromise = null; }
}

function _homeRhemaEditDistance(a, b, max = 2) {
  if (!a || !b) return max + 1;
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    let rowMin = curr[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      rowMin = Math.min(rowMin, curr[j]);
    }
    if (rowMin > max) return max + 1;
    prev = curr;
  }
  return prev[b.length];
}

function _homeRhemaFuzzyTokenScore(token, entry) {
  if (!entry.tokenSet || token.length < 5) return 0;
  let best = 0;
  entry.tokenSet.forEach((candidate) => {
    if (best >= 5) return;
    if (candidate.length < 5 || Math.abs(candidate.length - token.length) > 2) return;
    const dist = _homeRhemaEditDistance(token, candidate, 2);
    if (dist === 1) best = Math.max(best, 5);
    else if (dist === 2 && token.length >= 7) best = Math.max(best, 3);
  });
  return best;
}

function _homeRhemaDirectRef(query) {
  const raw = String(query || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!raw) return null;
  const aliasMatch = raw.match(/\b([1-3]?\s?[a-z]+)\s+(\d{1,3})(?::(\d{1,3}))?\b/);
  if (aliasMatch) {
    const alias = aliasMatch[1].replace(/\s+/g, '');
    const numberedAlias = aliasMatch[1].replace(/\s+/, '');
    const code = HOME_RHEMA_REF_ALIASES[alias] || HOME_RHEMA_REF_ALIASES[numberedAlias];
    if (code) return { book: code, chapter: aliasMatch[2], verse: aliasMatch[3] || '1' };
  }
  const names = [];
  Object.entries(RHEMA_BOOK_NAMES).forEach(([code, name]) => {
    names.push([code, name.toLowerCase()]);
    names.push([code, (RHEMA_BOOK_ABBR[code] || '').toLowerCase()]);
  });
  names.sort((a, b) => b[1].length - a[1].length);
  for (const [code, name] of names) {
    if (!name) continue;
    const safe = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = raw.match(new RegExp(`\\b${safe}\\s+(\\d{1,3})(?::(\\d{1,3}))?\\b`));
    if (match) return { book: code, chapter: match[1], verse: match[2] || '1' };
  }
  return null;
}

function _homeRhemaTopicContext(normQuery) {
  const has = (word) => normQuery.includes(word);
  return {
    rules: HOME_RHEMA_TOPIC_RULES.flatMap((rule) => {
      const hits = rule.any.filter(term => has(term)).length;
      return hits ? [{ refs: rule.refs, boost: rule.boost + Math.min(hits, 4) * 18 }] : [];
    }),
    paulPeter: (has('paul') || has('apostle')) && (has('peter') || has('cephas')) && (has('gentile') || has('uncircumcised') || has('hypocrisy') || has('rebuke') || has('oppose') || has('confront')),
    damascus: (has('damascus') || has('road')) && (has('saul') || has('paul')),
    prodigal: (has('prodigal') || has('lost')) && has('son'),
    armor: (has('armor') || has('armour')) && has('god'),
    faithWorks: (has('faith') && has('works')) || has('dead'),
    hate: has('hate') && (has('do') || has('paul') || has('want')),
    furnace: (has('shadrach') || has('meshach') || has('abednego')) && (has('furnace') || has('fire') || has('flame') || has('burning') || has('nebuchadnezzar'))
  };
}

function _homeRhemaTopicBoost(context, entry) {
  let score = 0;
  const inRef = (book, chapter, verses) => entry.book === book && entry.chapter === String(chapter) && (!verses || verses.includes(entry.verse));
  context.rules.forEach((rule) => {
    const matchesRef = rule.refs.some(([book, chapter, verses]) => inRef(book, chapter, verses));
    if (!matchesRef) return;
    score += rule.boost;
  });

  if (context.paulPeter) {
    if (inRef('GAL', 2, ['11','12','13','14'])) score += 320;
    else if (entry.book === 'GAL' && entry.chapter === '2') score += 90;
  }
  if (context.damascus) {
    if (entry.book === 'ACT' && entry.chapter === '9') score += 70;
  }
  if (context.prodigal) {
    if (entry.book === 'LUK' && entry.chapter === '15') score += 70;
  }
  if (context.armor) {
    if (entry.book === 'EPH' && entry.chapter === '6') score += 70;
  }
  if (context.faithWorks) {
    if (entry.book === 'JAM' && entry.chapter === '2') score += 55;
  }
  if (context.hate) {
    if (inRef('ROM', 7, ['15'])) score += 340;
    else if (inRef('ROM', 7, ['19'])) score += 120;
  }
  if (context.furnace) {
    if (entry.book === 'DAN' && entry.chapter === '3') score += 220;
  }
  return score;
}

function _scoreHomeRhemaEntry(tokens, entry, directRef, topicContext, allowFuzzy = false) {
  let score = 0;
  if (directRef && entry.book === directRef.book && entry.chapter === directRef.chapter) {
    score += entry.verse === directRef.verse ? 200 : 25;
  }
  let matchedTokens = 0;
  tokens.forEach((token, idx) => {
    const first = entry.norm.indexOf(token);
    if (first === -1) {
      const fuzzy = allowFuzzy ? _homeRhemaFuzzyTokenScore(token, entry) : 0;
      if (fuzzy > 0) matchedTokens++;
      score += fuzzy;
      return;
    }
    matchedTokens++;
    score += first < 30 ? 13 : 7;
    if (entry.norm.includes(` ${token} `)) score += 3;
    if (idx > 0 && entry.norm.includes(`${tokens[idx - 1]} ${token}`)) score += 8;
  });
  score += _homeRhemaTopicBoost(topicContext, entry);
  if (tokens.length >= 2) score += Math.round((matchedTokens / tokens.length) * 24);
  if (matchedTokens >= 3) score += 18;
  if (tokens.length && matchedTokens === tokens.length) score += 20;
  return score;
}

function _rankHomeRhemaEntries(index, query, allowFuzzy = false) {
  const tokens = _homeRhemaTokens(query);
  const directRef = _homeRhemaDirectRef(query);
  const topicContext = _homeRhemaTopicContext(_homeRhemaNormalize(query));
  const best = [];
  for (const entry of index) {
    const score = _scoreHomeRhemaEntry(tokens, entry, directRef, topicContext, allowFuzzy);
    if (score <= 0 || (best.length === 8 && score <= best[7].score)) continue;
    const at = best.findIndex(result => score > result.score);
    best.splice(at < 0 ? best.length : at, 0, { ...entry, score });
    if (best.length > 8) best.pop();
  }
  return best.length ? best.filter(entry => entry.score >= Math.max(7, best[0].score * 0.15)) : best;
}

function _renderHomeRhemaSearchResults(items, status) {
  const target = document.getElementById('rhemaSearchResults');
  if (!target) return;
  if (status) {
    target.innerHTML = `<div class="home-rhema-search-status">${_homeRhemaEscape(status)}</div>`;
    return;
  }
  target.innerHTML = items.map((item, index) => `
    ${index === 1 && items[0]?.reason ? '<div class="rhema-search-related">Other likely passages</div>' : ''}
    <button class="home-rhema-result${index === 0 && item.reason ? ' best' : ''}" type="button" onclick="openHomeRhemaResult(${index})">
      ${index === 0 && item.reason ? '<em>Best match</em>' : ''}
      <strong>${_homeRhemaEscape(item.ref)}</strong>
      <span>${_homeRhemaEscape(item.text)}</span>
      ${item.reason ? `<small>${_homeRhemaEscape(item.reason)}</small>` : ''}
    </button>
  `).join('');
}

function _syncHomeRhemaSearchClear(query = '') {
  document.getElementById('rhemaSearchClear')?.classList.toggle('hidden', !String(query || '').trim());
}

function rhemaSearchInputChanged(value) {
  ++_rhemaSearchRequestId;
  window.RhemaGrammarSearch?.reset();
  const aiStatus = document.getElementById('rhemaSearchAiStatus');
  if (aiStatus) aiStatus.textContent = '';
  const query = String(value || '').trim();
  _syncHomeRhemaSearchClear(query);
  _homeRhemaResults = [];
  _renderHomeRhemaSearchResults([]);
}

// Example searches under the box (tap to run).
function rhemaSearchExample(q) {
  const input = document.getElementById('rhemaSearchInput');
  if (!input) return;
  input.value = q;
  _syncHomeRhemaSearchClear(q);
  submitRhemaSearch();
}
// Word sheet → every place this word appears in this exact form; drop a chip
// to widen (all forms, any person…). Greek NT and Hebrew OT.
function rhemaFindFormsLikeThis() {
  const w = _rhemaActiveWord;
  const layer = _rhemaActiveWordLayer || getCurrentOriginalLanguageLayer();
  if (!w || layer === 'lxx' || !window.RhemaGrammarSearch) return;
  window.RhemaGrammarSearch.fromWord(w[0], w[1], w[2], layer);
}
function _rhemaFormsLikeThisBtn(layer) {
  if (layer === 'lxx') return '';
  return `<button type="button" class="rgs-from-word" onclick="rhemaFindFormsLikeThis()"><span class="material-symbols-outlined">manage_search</span>Find every form like this</button>`;
}
function clearHomeRhemaSearch() {
  _homeRhemaResults = [];
  ++_rhemaSearchRequestId;
  const input = document.getElementById('rhemaSearchInput');
  if (input) input.value = '';
  _syncHomeRhemaSearchClear('');
  _renderHomeRhemaSearchResults([]);
  const aiStatus = document.getElementById('rhemaSearchAiStatus');
  if (aiStatus) aiStatus.textContent = '';
  input?.focus();
}

// The reader owns search. Results appear only after a deliberate submit.
function toggleRhemaSearch() {
  const modal = document.getElementById('rhemaModal');
  if (!modal) return;
  if (modal.classList.contains('rhema-search-open')) { closeRhemaSearch(); return; }
  // The verse menu would sit over the results: close it (and its selection).
  if (typeof _rhemaVerseSheetOpen === 'function' && _rhemaVerseSheetOpen()) closeRhemaVerseSheetAndDeselect();
  // An open word sheet steps aside; closing Search brings it back as it was,
  // and a verse picked from the results remembers it for "Back to …".
  _rhemaTakeSearchSheetSnap();
  modal.classList.add('rhema-search-open');
  _rhemaSetChromeHidden?.(false);
  const toggle = document.getElementById('rhemaSearchToggle');
  toggle?.setAttribute('aria-expanded', 'true');
  toggle?.setAttribute('aria-label', 'Close Bible search');
  if (toggle) toggle.title = 'Close Bible search';
  const icon = toggle?.querySelector('.material-symbols-outlined');
  if (icon) icon.textContent = 'close';
  document.getElementById('rhemaSearchInput')?.focus({ preventScroll: true });
}

function _rhemaTakeSearchSheetSnap() {
  const snap = _rhemaSheetSnapshot();
  if (snap) { _rhemaSearchSheetSnap = snap; closeRhemaSheet(); }
}
function closeRhemaSearch() {
  const modal = document.getElementById('rhemaModal');
  const wasOpen = modal?.classList.contains('rhema-search-open');
  modal?.classList.remove('rhema-search-open');
  // Closed without picking a verse: reopen the word sheet it covered. (A
  // picked verse jumps right after this and takes the snapshot with it.)
  const snap = _rhemaSearchSheetSnap;
  if (wasOpen && snap) setTimeout(() => {
    if (_rhemaSearchSheetSnap !== snap) return;
    _rhemaSearchSheetSnap = null;
    _rhemaRestoreSheet(snap);
  }, 0);
  const toggle = document.getElementById('rhemaSearchToggle');
  toggle?.setAttribute('aria-expanded', 'false');
  toggle?.setAttribute('aria-label', 'Search the Bible');
  if (toggle) toggle.title = 'Search the Bible';
  const icon = toggle?.querySelector('.material-symbols-outlined');
  if (icon) icon.textContent = 'search';
  ++_rhemaSearchRequestId;
  document.getElementById('rhemaSearchInput')?.blur();
}

function closeHomeSearch() {} // Retained for older navigation call sites.

function _getRhemaSearchSuggestions(query) {
  const key = query.toLowerCase().replace(/\s+/g, ' ').trim();
  if (_rhemaAiSearchCache.has(key)) return Promise.resolve(_rhemaAiSearchCache.get(key));
  if (_rhemaAiSearchInFlight.has(key)) return _rhemaAiSearchInFlight.get(key);
  const pending = (async () => {
    if (!window.BibleSearchAI?.search) throw new Error('Bible search service has not loaded');
    // Ask for every likely passage, not just the single best one (parallel
    // accounts, same wording elsewhere, closely related verses).
    const ask = query.length <= 120 ? `${query} (list up to 8 likely passages, best first)` : query;
    const data = (await window.BibleSearchAI.search(ask)) || {};
    // { results, wordSearch } — wordSearch only from the newer search service.
    const out = { results: data.results || [], wordSearch: data.wordSearch || null };
    _rhemaAiSearchCache.set(key, out);
    if (_rhemaAiSearchCache.size > 30) _rhemaAiSearchCache.delete(_rhemaAiSearchCache.keys().next().value);
    return out;
  })().finally(() => _rhemaAiSearchInFlight.delete(key));
  _rhemaAiSearchInFlight.set(key, pending);
  return pending;
}

async function submitRhemaSearch() {
  const query = document.getElementById('rhemaSearchInput')?.value.trim() || '';
  if (!query) return;
  const requestId = ++_rhemaSearchRequestId;
  const aiStatus = document.getElementById('rhemaSearchAiStatus');
  _homeRhemaResults = [];
  _renderHomeRhemaSearchResults([]);
  if (query.length < 2) {
    if (aiStatus) aiStatus.textContent = 'Enter at least two characters.';
    return;
  }
  // A word or a grammatical form ("aorist imperatives in James", "λόγος",
  // "H2617 in Ruth"): answered exactly from the parsed text.
  const grammar = window.RhemaGrammarSearch?.parse(query);
  if (grammar) { window.RhemaGrammarSearch.show(grammar); return; }
  window.RhemaGrammarSearch?.reset();
  if (aiStatus) aiStatus.textContent = 'Finding the best matches…';
  const directRef = _homeRhemaDirectRef(query);
  // Start the remote lookup while the local index loads and ranks verses.
  const suggestionsPromise = directRef ? null : _getRhemaSearchSuggestions(query)
    .then(data => ({ data }), error => ({ error }));
  let index;
  try { index = await _ensureHomeRhemaSearchIndex(); }
  catch { if (requestId === _rhemaSearchRequestId) { if (aiStatus) aiStatus.textContent = ''; _renderHomeRhemaSearchResults([], 'Bible text could not load. Check your connection.'); } return; }
  if (requestId !== _rhemaSearchRequestId) return;
  const local = _rankHomeRhemaEntries(index, query);
  if (directRef && local[0]?.book === directRef.book && local[0]?.chapter === directRef.chapter) {
    _homeRhemaResults = local;
    if (aiStatus) aiStatus.textContent = '';
    _renderHomeRhemaSearchResults(local);
    return;
  }
  try {
    const outcome = await (suggestionsPromise || _getRhemaSearchSuggestions(query).then(data => ({ data }), error => ({ error })));
    if (outcome.error) throw outcome.error;
    const suggestions = outcome.data.results;
    if (requestId !== _rhemaSearchRequestId) return;
    // A question about a word or a form ("every place Paul uses grace"): the
    // smart search names the Greek/Hebrew word; the count is exact, from the text.
    const wordSpec = window.RhemaGrammarSearch?.fromAi(outcome.data.wordSearch);
    if (wordSpec) { window.RhemaGrammarSearch.show(wordSpec); return; }
    const byRef = new Map(index.map(entry => [`${entry.book}:${entry.chapter}:${entry.verse}`, entry]));
    const found = [];
    const seen = new Set();
    suggestions.forEach(suggestion => {
      const ref = _homeRhemaDirectRef(suggestion.reference);
      if (!ref) return;
      const entry = byRef.get(`${ref.book}:${ref.chapter}:${ref.verse}`);
      const key = entry && `${entry.book}:${entry.chapter}:${entry.verse}`;
      if (!entry || seen.has(key)) return;
      seen.add(key);
      found.push({ ...entry, reason: String(suggestion.reason || '').slice(0, 140) });
    });
    // Up to eight likely passages, best first.
    _homeRhemaResults = found.length ? found.slice(0, 8) : local.slice(0, 5);
    if (aiStatus) aiStatus.textContent = found.length ? '' : 'Showing closest matches.';
    _renderHomeRhemaSearchResults(_homeRhemaResults, _homeRhemaResults.length ? '' : 'No matching passages found. Try different words.');
  } catch (err) {
    if (requestId === _rhemaSearchRequestId) {
      const unavailable = /unauthenticated/.test(String(err?.code || ''))
        ? 'Sign in to find more passages.'
        : 'Full search is temporarily unavailable. Showing closest matches.';
      if (aiStatus) aiStatus.textContent = unavailable;
      _homeRhemaResults = local;
      _renderHomeRhemaSearchResults(local, local.length ? '' : 'Try a reference or different words.');
    }
  }
}

function openHomeRhemaTopResult() {
  if (_homeRhemaResults[0]) openHomeRhemaResult(0);
}

async function openHomeRhemaResult(index) {
  const result = _homeRhemaResults[index];
  if (!result) return;
  // Typing a reference ("Romans 8") is moving yourself, like the picker: no
  // "Back to …". Searching words or a topic is a tool finding verses: keep one.
  const query = document.getElementById('rhemaSearchInput')?.value || '';
  const typedRef = !!_homeRhemaDirectRef(query);
  closeRhemaSearch();
  if (typedRef) rhemaForgetReturn();
  await _rhemaJumpToVerse(result.book, result.chapter, result.verse, { noReturn: typedRef });
}

// ── Back to where you were ───────────────────────────────────────────────────
// Tools that take the reader somewhere else (a word's occurrences, verse chips
// in a word study, word/topic search results, Read in cross references, a
// saved note or highlight, Thread verses) remember the verse you were reading. A pill at
// the bottom brings you straight back to it; ✕ dismisses it. It keeps your
// first spot through several jumps. Moving on your own (the book/chapter
// picker, History) or closing the reader forgets it; swiping chapters keeps it.
let _rhemaReturnTo = null;
// The word sheet as it was (word, tab, the Occurrences book list, the card in
// view, scroll), so coming back reopens exactly that screen — selected word
// highlighted again — not just the chapter.
let _rhemaSearchSheetSnap = null; // the sheet that was open when Search opened
function _rhemaSheetSnapshot() {
  const sheet = document.getElementById('rhemaSheet');
  if (!sheet?.classList.contains('open') || !_rhemaActiveWord) return null;
  const content = document.getElementById('rhemaTabContent');
  const bvOpen = !!content?.querySelector('.rhema-xref-header') && _rhemaBVCode;
  return {
    word: _rhemaActiveWord, layer: _rhemaActiveWordLayer,
    ctx: window._rhemaWordCtx ? { ...window._rhemaWordCtx } : null,
    tab: _rhemaActiveTab, form: _wlSelectedForm || null,
    bv: bvOpen ? { code: _rhemaBVCode, strongs: _rhemaBVStrongs } : null,
    card: content?.querySelector('.ws-dtab.on')?.dataset.card || null,
    uid: content?.querySelector('.ws')?.id || null,
    scroll: content ? content.scrollTop : 0
  };
}
function _rhemaRestoreSheet(snap) {
  if (!snap || !snap.word) return;
  try {
    const c = snap.ctx;
    if (c && c.book === _rhemaBook) openRhemaSheet(c.idx, c.verse, c.chapter);
    else if (snap.word[1]) { _wlLibraryLayer = snap.layer; openWlWordDetail(String(snap.word[1]), snap.form || undefined); }
    else return;
  } catch { return; }
  const after = () => {
    if (!document.getElementById('rhemaSheet')?.classList.contains('open')) return;
    _wlSelectedForm = snap.form || null;
    if (snap.tab && snap.tab !== _rhemaActiveTab) showRhemaTab(snap.tab);
    if (snap.bv) openRhemaBookVerses(snap.bv.code, snap.bv.strongs);
    const content = document.getElementById('rhemaTabContent');
    const card = () => { const uid = content?.querySelector('.ws')?.id; if (uid && snap.card && typeof rhemaWordStudyGo === 'function') rhemaWordStudyGo(uid, snap.card); };
    if (snap.tab === 'definition' && snap.card) setTimeout(card, 450);
    const scroll = () => { if (content) content.scrollTop = snap.scroll || 0; };
    requestAnimationFrame(scroll); setTimeout(scroll, 300); setTimeout(scroll, 900);
  };
  setTimeout(after, 60);
}
function _rhemaMarkJumpOrigin() {
  const searchSnap = _rhemaSearchSheetSnap;
  _rhemaSearchSheetSnap = null;
  if (window.RHEMA_MV_SLOT || _rhemaReturnTo) return;
  if (!document.getElementById('rhemaModal')?.classList.contains('open') || !_rhemaBook) return;
  const body = document.querySelector('#rhemaModal .rhema-body');
  _rhemaReturnTo = {
    book: _rhemaBook, chapter: String(_rhemaChapter), verse: String(_rhemaVerse),
    intro: !!_rhemaIntroMode, full: !!_rhemaFullChapter, english: !!_rhemaShowEnglish,
    textMode: _rhemaTextMode, otLayer: _rhemaOTLayer, scroll: body ? body.scrollTop : null,
    focus: !!_rhemaVerseFocus, highlight: _rhemaHighlightStrongs || null,
    sheet: _rhemaSheetSnapshot() || searchSnap,
    // The verse(s) being worked on stay selected when you come back.
    sel: _rhemaSel.size ? [..._rhemaSel] : [],
    menu: typeof _rhemaVerseSheetOpen === 'function' && _rhemaVerseSheetOpen()
  };
}
function _rhemaReturnLabel(r) {
  const name = r.book === 'PSA' && !r.intro ? 'Psalm' : _rhemaBookName(r.book);
  return r.intro ? `${name} · Intro` : r.chapterOnly ? `${name} ${r.chapter}` : `${name} ${r.chapter}:${r.verse}`;
}
function _rhemaSyncReturnPill() {
  const r = _rhemaReturnTo;
  let el = document.getElementById('rhemaReturnBtn');
  const away = r && (r.book !== _rhemaBook || r.chapter !== String(_rhemaChapter) || r.verse !== String(_rhemaVerse) || r.intro !== !!_rhemaIntroMode);
  if (!away) { el?.classList.remove('show'); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'rhemaReturnBtn';
    el.className = 'rhema-ip-back rhema-return-pill';
    el.innerHTML = '<button type="button" class="rhema-ip-back-go" onclick="rhemaReturnToOrigin()"><span class="material-symbols-outlined" aria-hidden="true">undo</span><span class="rhema-ip-back-label"></span></button><button type="button" class="rhema-ip-back-x" onclick="rhemaForgetReturn()" aria-label="Stay here"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>';
    (document.getElementById('rhemaModal') || document.body).appendChild(el);
  }
  el.querySelector('.rhema-ip-back-label').textContent = `Back to ${_rhemaReturnLabel(r)}`;
  requestAnimationFrame(() => el.classList.add('show'));
}
function rhemaForgetReturn() {
  _rhemaReturnTo = null;
  document.getElementById('rhemaReturnBtn')?.classList.remove('show');
}
function rhemaReturnToOrigin() {
  const r = _rhemaReturnTo;
  rhemaForgetReturn();
  if (!r) return;
  closeRhemaSheet?.();
  _rhemaIntroMode = r.intro;
  _rhemaBook = r.book;
  _rhemaChapter = r.chapter;
  _rhemaVerse = r.verse;
  _rhemaFullChapter = r.full;
  _rhemaShowEnglish = r.english;
  _rhemaTextMode = r.textMode;
  _rhemaOTLayer = r.otLayer;
  _rhemaVerseFocus = !!r.focus;
  _rhemaHighlightStrongs = r.highlight || null;
  _rhemaTrail = [];
  _rhemaTrailPos = -1;
  _syncRhemaEnglishAlias?.();
  syncRhemaPicker();
  _syncRhemaChapterUi?.();
  renderRhemaVerse();
  updateRhemaSwapVisibility?.();
  // Same scroll spot (the chapter may still be loading: try again shortly).
  const restore = () => {
    if (_rhemaBook !== r.book || _rhemaChapter !== r.chapter) return;
    const body = document.querySelector('#rhemaModal .rhema-body');
    if (body && r.scroll != null) body.scrollTop = r.scroll;
    else _rhemaScrollVerseToTop?.(r.verse, { smooth: false });
  };
  requestAnimationFrame(() => requestAnimationFrame(restore));
  setTimeout(restore, 350);
  setTimeout(restore, 1200);
  if (r.sheet) setTimeout(() => _rhemaRestoreSheet(r.sheet), 380);
  else if (r.sel?.length) setTimeout(() => {
    if (_rhemaBook !== r.book || String(_rhemaChapter) !== r.chapter) return;
    _rhemaSel = new Set(r.sel);
    _rhemaSelScope = _rhemaSelScopeKey();
    _rhemaSyncVerseSelectionUI();
    if (r.menu) rhemaOpenSelectionSheet();
    else _rhemaMarkActiveVerse(r.sel[0]);
  }, 380);
}

// Open the reader at one verse, scrolled into view (search results, related
// verses in See interpretations).
async function _rhemaJumpToVerse(book, chapter, verse, opts = {}) {
  if (!opts.noReturn) _rhemaMarkJumpOrigin();
  await showRhema();
  _rhemaTextMode = 'majority';
  _syncRhemaEnglishAlias();
  _rhemaBook = book;
  _rhemaChapter = String(chapter);
  _rhemaVerse = String(verse);
  _rhemaFullChapter = true;
  _rhemaShowEnglish = true;
  _rhemaVerseFocus = true;
  _rhemaGreekOnly = false;
  _rhemaSyntaxMode = false;
  _rhemaHighlightStrongs = null;
  syncRhemaPicker();
  _syncRhemaChapterUi();
  renderRhemaVerse();
  updateRhemaSwapVisibility();
  const scrollToSelectedVerse = () => {
    const body = document.querySelector('#rhemaModal .rhema-body');
    const englishDisplay = document.getElementById('rhemaEnglishDisplay');
    const visibleDisplay = _rhemaShowEnglish && englishDisplay && !englishDisplay.classList.contains('hidden')
      ? englishDisplay
      : document.getElementById('rhemaVerseDisplay');
    const target = visibleDisplay?.querySelector(`.rhema-chapter-block[data-verse="${_rhemaVerse}"]`);
    if (body && target) {
      const top = Math.max(0, _rhemaBlockScrollTop(body, target) - 12);
      body.scrollTo ? body.scrollTo({ top, behavior: 'auto' }) : (body.scrollTop = top);
    }
  };
  requestAnimationFrame(scrollToSelectedVerse);
  setTimeout(scrollToSelectedVerse, 180);
}

function isRhemaOTBook(bookCode) {
  return RHEMA_OT_BOOK_ORDER.includes(bookCode);
}

function isRhemaNTBook(bookCode) {
  return RHEMA_NT_BOOK_ORDER.includes(bookCode);
}

function getCurrentOriginalLanguageLayer(bookCode = _rhemaBook) {
  if (isRhemaOTBook(bookCode)) return _rhemaOTLayer === 'lxx' ? 'lxx' : 'hebrew';
  return 'nt-greek';
}

function setRhemaOTLayer(layer) {
  _rhemaOTLayer = layer === 'lxx' ? 'lxx' : 'hebrew';
  localStorage.setItem('rhemaOTLayer', _rhemaOTLayer);
  _rhemaFlowCache.clear();
  closeRhemaSheet();
  _syncWheelState();
  _syncToolWandIndicator();
  renderCurrentRhemaOriginalText();
}

function _rhemaLayerForBook(bookCode = _rhemaBook) {
  return getCurrentOriginalLanguageLayer(bookCode);
}

function _ensureRhemaBibleData() {
  if (!window.RhemaNT) return window.RhemaBible || null;
  // Keep a metadata shell for legacy callers. The active OT text is chosen by
  // getCurrentRhemaTextDataset(), not by merging every original-language layer.
  const lxx = window.RhemaLXX || { books: [], names: {}, text: {} };
  const hebrew = window.RhemaHebrewOT || { books: [], names: {}, text: {} };
  window.RhemaBible = {
    books: [...(hebrew.books?.length ? hebrew.books : lxx.books || []), ...(window.RhemaNT.books || RHEMA_NT_BOOK_ORDER)],
    names: { ...(lxx.names || {}), ...(hebrew.names || {}), ...(window.RhemaNT.names || {}) },
    text: { ...(hebrew.text || {}), ...(window.RhemaNT.text || {}) },
    _hasHebrew: !!window.RhemaHebrewOT,
    _hasLXX: !!window.RhemaLXX,
  };
  return window.RhemaBible;
}

function _rhemaData() {
  return _ensureRhemaBibleData();
}

function getCurrentRhemaTextDataset(bookCode = _rhemaBook) {
  if (isRhemaOTBook(bookCode)) {
    return _rhemaOTLayer === 'lxx' ? window.RhemaLXX : window.RhemaHebrewOT;
  }
  if (_rhemaTextMode === 'critical' && window.RhemaCriticalNT?.text) return window.RhemaCriticalNT;
  return window.RhemaNT;
}

function getCurrentRhemaLexicon(layer = getCurrentOriginalLanguageLayer()) {
  if (layer !== 'hebrew') _rhemaMergeCriticalExtra();
  return layer === 'hebrew' ? (window.RhemaHebrewLexicon || {}) : (window.RhemaLexicon || {});
}
// Critical-text words Strong's doesn't number (rhema-critical-extra.js): add
// their entries (STEPBible's Extended Strong's G6000+, or "SBL…" for the few
// with a short gloss added by Rhēma) to the Greek dictionary once both load.
let _rhemaCriticalExtraMerged = false;
function _rhemaMergeCriticalExtra() {
  if (_rhemaCriticalExtraMerged || !window.RhemaLexicon || !window.RhemaCriticalExtra?.lex) return;
  for (const [k, e] of Object.entries(window.RhemaCriticalExtra.lex)) if (!window.RhemaLexicon[k]) window.RhemaLexicon[k] = e;
  _rhemaCriticalExtraMerged = true;
}
// How a Greek dictionary number is shown: G + Strong's (STEPBible's extended
// numbers too); "SBLGNT" for critical-text words with no number at all.
function _rhemaGreekNumLabel(strongs) {
  return /^\d+$/.test(String(strongs)) ? `G${strongs}` : 'SBLGNT';
}

function getCurrentRhemaOccurrences(strongs, layer = getCurrentOriginalLanguageLayer()) {
  const store = layer === 'hebrew'
    ? window.RhemaHebrewOcc
    : layer === 'lxx'
      ? window.RhemaLXXOcc
      : window.RhemaOcc;
  return store?.[strongs] || null;
}

function _rhemaText() {
  _ensureRhemaBibleData();
  const otText = _rhemaOTLayer === 'lxx' ? (window.RhemaLXX?.text || {}) : (window.RhemaHebrewOT?.text || {});
  const ntText = _rhemaTextMode === 'critical' && window.RhemaCriticalNT?.text
    ? window.RhemaCriticalNT.text
    : (window.RhemaNT?.text || {});
  return { ...otText, ...ntText };
}

function _rhemaTextForMode(mode) {
  _ensureRhemaBibleData();
  const otText = _rhemaOTLayer === 'lxx' ? (window.RhemaLXX?.text || {}) : (window.RhemaHebrewOT?.text || {});
  const ntText = mode === 'critical' && window.RhemaCriticalNT?.text
    ? window.RhemaCriticalNT.text
    : (window.RhemaNT?.text || {});
  return { ...otText, ...ntText };
}

function _rhemaOtherTextMode() {
  return _rhemaTextMode === 'critical' ? 'majority' : 'critical';
}

function _rhemaBookName(code) {
  return _rhemaData()?.names?.[code] || RHEMA_BOOK_NAMES[code] || code;
}

function _rhemaBookOrder() {
  const text = _rhemaText();
  return RHEMA_BOOK_ORDER.filter(code => text[code]);
}
