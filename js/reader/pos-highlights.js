// Reader: part-of-speech highlights.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── POS Highlight system ──────────────────────────────────────────────────────

let _rhemaPosHighlights  = new Set(); // active category keys
let _rhemaHighlightBarOn = false;     // whether the bar is visible
const RHEMA_ORIGINAL_NEGATIONS = new Set(['οὐ', 'ου', 'οὐκ', 'ουκ', 'οὐχ', 'ουχ', 'οὐχὶ', 'ουχι', 'οὐχί', 'οὔ', 'οὐδὲ', 'ουδε', 'οὐδέ', 'οὐδ', 'ουδ', 'οὐδεις', 'οὐδεὶς', 'ουδεις', 'μή', 'μὴ', 'μη', 'μηδὲ', 'μηδε', 'μηδέ', 'μηδείς', 'μηδεὶς', 'μηδεις', 'לֹא', 'לא', 'אַל', 'אל', 'בְּלִי']);

// Maps morph-code prefix → canonical highlight key
function normalizePosKey(morphCode) {
  if (!morphCode) return null;
  // Hebrew (H…) and Aramaic (A… like "AVqp3mp", "AR/Ncmsd") codes from
  // OSHB/MorphHB. Greek codes look different ("A-NSM", "ADV"). A Hebrew word
  // can carry prefixes (and/the/in) and a pronoun ending (his/my); its color
  // follows the main word, the last piece that isn't a suffix ("his hand" is a
  // noun, not a pronoun).
  const isAramaic = /^A[A-Z][a-z0-9]/.test(morphCode) || /^A[A-Z](\/|$)/.test(morphCode);
  if (morphCode[0] === 'H' || isAramaic) {
    const segs = morphCode.slice(1).split('/').filter(Boolean);
    const main = [...segs].reverse().find(x => x[0] !== 'S') || segs[segs.length - 1] || '';
    const pos = main[0];
    if (pos === 'T' && main[1] === 'n') return 'NEG';
    if (pos === 'V') return 'V';
    if (pos === 'N') return 'N';
    if (pos === 'A') return 'ADJ';
    if (pos === 'R') return 'PREP';
    if (pos === 'C') return 'CONJ';
    if (pos === 'D') return 'ADV';
    if (pos === 'P' || pos === 'S') return 'PRON';
    if (pos === 'T') return 'T';
    return null;
  }
  const raw = morphCode.split('-')[0];
  if (raw === 'A') return 'ADJ';
  if (raw === 'NEG') return 'NEG';
  // All pronoun subtypes → PRON
  if (['P','R','C','D','F','I','K','Q','X','PRON'].includes(raw)) return 'PRON';
  if (raw === 'RI') return 'N';            // proper noun → noun
  if (['PART','PRT','INJ','COND'].includes(raw)) return 'PART';
  return raw;
}

function _rhemaOriginalHighlightKey(word) {
  const surface = _stripGreekAccents(String(word?.[0] || '')).replace(/[\u0591-\u05C7]/g, '').toLowerCase().replace(/[.,;··]/g, '');
  if (RHEMA_ORIGINAL_NEGATIONS.has(surface) || RHEMA_ORIGINAL_NEGATIONS.has(String(word?.[0] || ''))) return 'NEG';
  return normalizePosKey(word?.[2]);
}

const HIGHLIGHT_CATS = {
  V:    { color:'rgba(251,146,60,0.32)'  },
  N:    { color:'rgba(96,165,250,0.32)'  },
  ADJ:  { color:'rgba(74,222,128,0.32)'  },
  T:    { color:'rgba(167,139,250,0.32)' },
  PRON: { color:'rgba(251,113,133,0.32)' },
  PREP: { color:'rgba(45,212,191,0.32)'  },
  CONJ: { color:'rgba(250,204,21,0.32)'  },
  ADV:  { color:'rgba(253,186,116,0.32)' },
  NEG:  { color:'rgba(248,113,113,0.34)' },
  PART: { color:'rgba(148,163,184,0.34)' },
};

const RHEMA_ENGLISH_NLP_BUNDLE_VERSION = '3.0.104';
const RHEMA_ENGLISH_NEGATIONS = new Set(['no', 'not', "n't", 'never', 'neither', 'nor', 'nothing', 'none', 'without']);
const RHEMA_ENGLISH_POS_TO_HIGHLIGHT = {
  VERB: 'V',
  AUX: 'V',
  NOUN: 'N',
  PROPN: 'N',
  ADJ: 'ADJ',
  DET: 'T',
  PRON: 'PRON',
  ADP: 'PREP',
  SCONJ: 'CONJ',
  CCONJ: 'CONJ',
  ADV: 'ADV',
  PART: 'PART',
  INTJ: 'PART'
};

let _rhemaEnglishNlp = null;
let _rhemaEnglishNlpPromise = null;
let _rhemaEnglishHighlightRenderToken = 0;
const _rhemaEnglishPosCache = new Map();
let _rhemaFlowOn = false;
const _rhemaFlowCats = new Set(['COMMAND', 'REASON', 'CONCLUSION', 'CONTRAST', 'PURPOSE', 'CONDITION', 'EMPHASIS']);
const _rhemaFlowCache = new Map();

const RHEMA_FLOW_CATS = {
  COMMAND: { label: 'Commands', className: 'flow-command' },
  REASON: { label: 'Reasons', className: 'flow-reason' },
  CONCLUSION: { label: 'Conclusions', className: 'flow-conclusion' },
  CONTRAST: { label: 'Turns', className: 'flow-contrast' },
  PURPOSE: { label: 'Purpose', className: 'flow-purpose' },
  CONDITION: { label: 'Conditions', className: 'flow-condition' },
  EMPHASIS: { label: 'Signals', className: 'flow-emphasis' }
};

const RHEMA_FLOW_PHRASES = {
  COMMAND: ['do not let', 'do not be', 'do not', 'let us', 'let him', 'let her', 'let them', 'let it', 'see to it', 'take heed'],
  REASON: ['because of', 'on account of', 'because', 'for this reason', 'for', 'since'],
  CONCLUSION: ['therefore', 'so then', 'as a result', 'finally', 'thus', 'consequently', 'accordingly'],
  CONTRAST: ['nevertheless', 'nonetheless', 'instead', 'rather than', 'rather', 'even though', 'on the contrary', 'on the other hand', 'although', 'though', 'however', 'but', 'yet'],
  PURPOSE: ['so that', 'in order that', 'in order to', 'so as to', 'to this end'],
  CONDITION: ['if', 'unless', 'whether', 'whenever', 'when', 'whoever', 'whatever', 'wherever'],
  EMPHASIS: ['truly, truly', 'amen, amen', 'truly truly', 'amen amen', 'truly', 'amen', 'indeed', 'surely', 'certainly', 'above all', 'behold', 'look']
};

const RHEMA_FLOW_COMMON_VERBS = new Set([
  'abide', 'ask', 'be', 'bear', 'believe', 'bless', 'bring', 'build', 'call', 'come',
  'confess', 'consider', 'continue', 'deny', 'depart', 'do', 'draw', 'eat', 'encounter', 'enter',
  'fear', 'flee', 'follow', 'forgive', 'give', 'go', 'hear', 'hold', 'honor', 'keep',
  'know', 'let', 'listen', 'live', 'look', 'love', 'make', 'pray', 'put', 'receive',
  'knock', 'lean', 'lose', 'prepare', 'present', 'rejoice', 'remain', 'remember', 'repent',
  'resist', 'seek', 'serve', 'set', 'speak', 'stand', 'submit', 'take', 'tell',
  'trust', 'walk', 'watch', 'worship'
]);
const RHEMA_FLOW_AUXILIARY_NOT_COMMAND = new Set(['am', 'are', 'is', 'was', 'were', 'been', 'being', 'has', 'had', 'will', 'would', 'shall', 'should', 'may', 'might', 'can', 'could', 'must']);
const RHEMA_FLOW_INITIAL_FILLERS = new Set(['and', 'but', 'so', 'then', 'now', 'therefore', 'thus', 'indeed', 'behold']);
// Common past-tense narrative verbs (irregular, so no -ed to detect). Used to
// tell temporal "when" (narrative: "When Jesus heard...") from conditional
// "when" ("when you pray..."), and clause-subject nouns from imperatives.
const RHEMA_FLOW_PAST_FORMS = new Set([
  'was', 'were', 'had', 'did', 'came', 'saw', 'heard', 'said', 'went', 'stood',
  'sat', 'rose', 'arose', 'answered', 'replied', 'spoke', 'told', 'took', 'gave',
  'brought', 'found', 'left', 'entered', 'departed', 'arrived', 'fell', 'knew',
  'met', 'sent', 'began', 'became', 'drew', 'ate', 'drank', 'wept', 'cried'
]);
// Words ending in -ed that are not past-tense verbs (nouns/adjectives/presents).
const RHEMA_FLOW_ED_NOT_PAST = new Set([
  'need', 'indeed', 'seed', 'deed', 'creed', 'exceed', 'proceed', 'blessed',
  'wicked', 'beloved', 'sacred', 'naked', 'hundred', 'red', 'bed', 'bread',
  'dead', 'ahead', 'shed', 'heed'
]);
// Words ending in -ing that are nouns, not verbs ("When evening came...").
const RHEMA_FLOW_ING_NOT_VERB = new Set([
  'evening', 'morning', 'nothing', 'anything', 'everything', 'something',
  'offering', 'blessing', 'clothing', 'wedding', 'lightning', 'beginning',
  'king', 'ring', 'spring', 'wing', 'thing'
]);
// Frequent third-person present forms. A clause-initial "verb" followed by one
// of these is a subject noun, not a command ("Fear came...", "Love covers...").
const RHEMA_FLOW_THIRD_PERSON_VERBS = new Set([
  'comes', 'goes', 'says', 'gives', 'takes', 'makes', 'sees', 'hears', 'knows',
  'loves', 'hates', 'believes', 'lives', 'dies', 'covers', 'casts', 'seizes',
  'falls', 'fills', 'brings', 'bears', 'keeps', 'holds', 'leads', 'turns',
  'remains', 'abides', 'endures', 'grows', 'rejoices', 'boasts', 'envies'
]);

function _rhemaEnglishHighlightActive() {
  return _rhemaShowEnglish && _rhemaHighlightBarOn && !_rhemaSyntaxMode;
}

function _rhemaEnglishHighlightSelected() {
  return _rhemaEnglishHighlightActive() && _rhemaPosHighlights.size > 0;
}

function _loadRhemaEnglishNlp() {
  if (_rhemaEnglishNlp) return Promise.resolve(_rhemaEnglishNlp);
  if (_rhemaEnglishNlpPromise) return _rhemaEnglishNlpPromise;
  _rhemaEnglishNlpPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-rhema-english-nlp="true"]');
    const finish = () => {
      const bundle = window.DiscipleBuilderWinkNLP;
      if (!bundle?.winkNLP || !bundle?.model) {
        reject(new Error('Rhema English NLP bundle did not initialize.'));
        return;
      }
      const nlp = bundle.winkNLP(bundle.model);
      _rhemaEnglishNlp = { nlp, its: nlp.its };
      resolve(_rhemaEnglishNlp);
    };
    if (existing) {
      if (window.DiscipleBuilderWinkNLP) finish();
      else existing.addEventListener('load', finish, { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = `assets/vendor/wink-nlp-en.js?v=${RHEMA_ENGLISH_NLP_BUNDLE_VERSION}`;
    script.async = true;
    script.dataset.rhemaEnglishNlp = 'true';
    script.onload = finish;
    script.onerror = () => reject(new Error('Unable to load Rhema English NLP bundle.'));
    document.head.appendChild(script);
  }).catch((error) => {
    console.warn('Rhema English highlighting unavailable:', error);
    _rhemaEnglishNlpPromise = null;
    throw error;
  });
  return _rhemaEnglishNlpPromise;
}

function _requestRhemaEnglishHighlightRender() {
  if (!_rhemaEnglishHighlightActive() || _rhemaEnglishNlp) return;
  const token = ++_rhemaEnglishHighlightRenderToken;
  _loadRhemaEnglishNlp().then(() => {
    if (token !== _rhemaEnglishHighlightRenderToken) return;
    updateHighlightToolbar();
    renderRhemaVerse();
  }).catch(() => updateHighlightToolbar());
}

function _requestRhemaEnglishSyntaxRender() {
  if (!_rhemaSyntaxMode || !_rhemaShowEnglish || _rhemaFullChapter || _rhemaEnglishNlp) return;
  const token = ++_rhemaEnglishHighlightRenderToken;
  _loadRhemaEnglishNlp().then(() => {
    if (token !== _rhemaEnglishHighlightRenderToken) return;
    renderRhemaVerse();
  }).catch(() => {});
}

function _rhemaEnglishPosKey(pos) {
  return RHEMA_ENGLISH_POS_TO_HIGHLIGHT[pos] || null;
}

function _rhemaEnglishTokenCat(token) {
  const value = String(token?.value || '').toLowerCase();
  if (RHEMA_ENGLISH_NEGATIONS.has(value)) return 'NEG';
  return _rhemaEnglishPosKey(token?.pos);
}

function _rhemaEnglishRowsToCats(rows) {
  const cats = new Set();
  rows.forEach((token) => {
    const cat = _rhemaEnglishTokenCat(token);
    if (cat) cats.add(cat);
  });
  return cats;
}

function _rhemaEnglishTokenRows(text) {
  if (!_rhemaEnglishNlp || !text) return [];
  const doc = _rhemaEnglishNlp.nlp.readDoc(text);
  const rows = [];
  const lemmaIts = _rhemaEnglishNlp.its.lemma;
  doc.tokens().each((token) => {
    rows.push({
      value: token.out(),
      pos: token.out(_rhemaEnglishNlp.its.pos),
      // The lemma lets flow analysis decide verb tense by rule: a finite verb
      // whose surface form differs from its lemma and isn't an -s/-ing
      // inflection is past tense (came→come, heard→hear, was→be).
      lemma: lemmaIts ? String(token.out(lemmaIts) || '') : ''
    });
  });
  return rows;
}

function _rhemaEnglishCacheKey(book, chapter, verse) {
  return `${_rhemaReaderVersion()}|${book}|${chapter}|${verse}`;
}

function _rhemaEnglishVerseCats(book, chapter, verse, text) {
  if (!_rhemaEnglishNlp || !text) return new Set(Object.keys(HIGHLIGHT_CATS));
  const key = _rhemaEnglishCacheKey(book, chapter, verse);
  const cached = _rhemaEnglishPosCache.get(key);
  if (cached) return cached;
  const cats = _rhemaEnglishRowsToCats(_rhemaEnglishTokenRows(text));
  _rhemaEnglishPosCache.set(key, cats);
  return cats;
}

function _rhemaFlowActive() {
  return _rhemaShowEnglish && _rhemaFlowOn && !_rhemaSyntaxMode;
}

function _rhemaFlowSelected() {
  return _rhemaFlowActive() && _rhemaFlowCats.size > 0;
}

function _rhemaFlowCacheKey(book, chapter, verse) {
  return `${_rhemaReaderVersion()}|${book}|${chapter}|${verse}|${_rhemaEnglishNlp ? 'nlp' : 'plain'}`;
}

function _rhemaEscapeRegex(text) {
  return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function _rhemaPrevNonSpaceIndex(text, start) {
  for (let i = start - 1; i >= 0; i--) {
    const ch = text[i];
    if (!/\s/.test(ch) && !`"'“”‘’()[]`.includes(ch)) return i;
  }
  return -1;
}

function _rhemaNextNonSpaceIndex(text, start) {
  for (let i = Math.max(0, start); i < text.length; i++) {
    const ch = text[i];
    if (!/\s/.test(ch) && !`"'“”‘’()[]`.includes(ch)) return i;
  }
  return -1;
}

function _rhemaClauseBoundaryScore(text, start) {
  const prev = _rhemaPrevNonSpaceIndex(String(text || ''), start);
  if (prev < 0) return 2;
  const ch = text[prev];
  if (/[.;:?!]/.test(ch)) return 2;
  if (ch === ',' || ch === '-' || ch === '\n') return 1;
  return 0;
}

function _rhemaTokensAfter(tokens, index, count = 8) {
  // Word tokens only: with the NLP loaded the token list includes punctuation,
  // which would silently eat the lookahead window.
  return tokens.filter((token) => token.start >= index && /^[A-Za-z]/.test(String(token.value || ''))).slice(0, count);
}

function _rhemaTokenLooksVerbal(token) {
  const value = String(token?.value || '').toLowerCase();
  if (!value || RHEMA_FLOW_AUXILIARY_NOT_COMMAND.has(value)) return false;
  if (['VERB', 'AUX'].includes(token?.pos)) return true;
  return RHEMA_FLOW_COMMON_VERBS.has(value);
}

function _rhemaTokenLooksClauseVerb(token) {
  const value = String(token?.value || '').toLowerCase();
  if (!value) return false;
  if (['VERB', 'AUX'].includes(token?.pos)) return true;
  if (RHEMA_FLOW_COMMON_VERBS.has(value)) return true;
  if (['am', 'are', 'is', 'was', 'were', 'be', 'been', 'being', 'has', 'have', 'had', 'do', 'does', 'did', 'will', 'would', 'shall', 'should', 'may', 'might', 'can', 'could', 'must'].includes(value)) return true;
  if (RHEMA_FLOW_PAST_FORMS.has(value) || RHEMA_FLOW_THIRD_PERSON_VERBS.has(value)) return true;
  if (['encounter', 'lacks', 'loved', 'killed', 'conceived', 'loses'].includes(value)) return true;
  return /^[a-z]{4,}(ed|ing)$/.test(value) && !RHEMA_FLOW_ED_NOT_PAST.has(value) && !RHEMA_FLOW_ING_NOT_VERB.has(value);
}

function _rhemaHasClauseVerbAfter(tokens, start, count = 8) {
  return _rhemaTokensAfter(tokens, start, count).some((token) => _rhemaTokenLooksClauseVerb(token));
}

function _rhemaFlowFirstVerbAfter(tokens, start, count = 8) {
  return _rhemaTokensAfter(tokens, start, count).find((token) => _rhemaTokenLooksClauseVerb(token)) || null;
}

// Past-tense check for the narrative-vs-conditional distinction. When the NLP
// is loaded this is decided by English morphology rules — a finite VERB/AUX
// whose surface form differs from its lemma and isn't an -s/-ing inflection is
// past tense (came→come, heard→hear, was→be, walked→walk). Without the NLP it
// falls back to the irregular list plus a guarded -ed rule.
function _rhemaFlowTokenLooksPast(token) {
  const value = String(token?.value || '').toLowerCase();
  if (!value) return false;
  const lemma = String(token?.lemma || '').toLowerCase();
  if (lemma && ['VERB', 'AUX'].includes(token?.pos)) {
    if (value === lemma) return false;                       // base form
    if (['is', 'are', 'am', 'has', 'does'].includes(value)) return false; // irregular presents
    if (/ing$/.test(value)) return false;                    // participle
    // Third-person present is specifically lemma+s/es (come→comes, say→says,
    // try→tries) — a bare s-ending like "was" is NOT that.
    if (value === lemma + 's' || value === lemma + 'es') return false;
    if (lemma.endsWith('y') && value === lemma.slice(0, -1) + 'ies') return false;
    return true;                                             // any other inflection is past
  }
  if (RHEMA_FLOW_PAST_FORMS.has(value)) return true;
  if (RHEMA_FLOW_ED_NOT_PAST.has(value)) return false;
  return value.length >= 4 && /ed$/.test(value);
}

// Finite non-base verb (past, or third-person -s). A clause-initial word
// followed by one of these is that clause's subject, not an imperative.
function _rhemaFlowTokenLooksFiniteNonBase(token) {
  if (_rhemaFlowTokenLooksPast(token)) return true;
  const value = String(token?.value || '').toLowerCase();
  if (RHEMA_FLOW_THIRD_PERSON_VERBS.has(value)) return true;
  const lemma = String(token?.lemma || '').toLowerCase();
  return !!lemma && ['VERB', 'AUX'].includes(token?.pos) && value !== lemma && /s$/.test(value);
}

function _rhemaFlowConfidence(cat, phrase, boundary) {
  const p = String(phrase || '').toLowerCase();
  if (cat === 'COMMAND') return 'medium';
  if (cat === 'REASON' && ['for', 'since'].includes(p)) return 'medium';
  if (cat === 'CONDITION' && ['when', 'whether'].includes(p)) return 'medium';
  if (cat === 'CONTRAST' && ['yet', 'though', 'rather'].includes(p)) return 'medium';
  if (cat === 'EMPHASIS' && boundary < 2) return 'medium';
  return 'high';
}

function _rhemaShouldKeepFlowPhrase(cat, phrase, text, start, end, tokens) {
  const p = String(phrase || '').toLowerCase();
  const boundary = _rhemaClauseBoundaryScore(text, start);
  if (cat === 'PURPOSE') return true;
  if (cat === 'REASON') {
    if (['because', 'because of', 'on account of', 'for this reason'].includes(p)) return true;
    // Temporal "since" ("since the beginning of creation") is not a reason.
    if (p === 'since' && /^\s+(the\s+)?(beginning|creation|foundation|birth|childhood|ancient|then\b|that\s+(day|time)|the\s+day)/i.test(String(text || '').slice(end))) return false;
    return boundary > 0 && _rhemaHasClauseVerbAfter(tokens, end);
  }
  if (cat === 'CONCLUSION') return boundary > 0;
  if (cat === 'CONTRAST') {
    if (['rather than', 'even though'].includes(p)) return true;
    return boundary > 0;
  }
  if (cat === 'CONDITION') {
    if (['whoever', 'whatever', 'wherever'].includes(p)) return true;
    const verb = _rhemaFlowFirstVerbAfter(tokens, end);
    if (!verb) return false;
    // Narrative/temporal "when" ("When Jesus heard this...") recounts a past
    // event — it isn't a condition. Conditional "when" reads present/habitual
    // ("when you pray..."). Tense is judged on the first FINITE verb —
    // participles ("When those tending the pigs saw...") aren't the clause verb.
    if (['when', 'whenever'].includes(p)) {
      const finite = _rhemaTokensAfter(tokens, end).find((t) =>
        _rhemaTokenLooksClauseVerb(t) && !/ing$/i.test(String(t.value || ''))) || verb;
      if (_rhemaFlowTokenLooksPast(finite)) return false;
    }
    return true;
  }
  if (cat === 'EMPHASIS') {
    if (['truly, truly', 'amen, amen', 'truly truly', 'amen amen', 'truly', 'amen', 'behold'].includes(p)) return boundary > 0;
    if (p === 'look') {
      const next = _rhemaNextNonSpaceIndex(text, end);
      return boundary > 0 && (next < 0 || [',', ':', '!'].includes(text[next]));
    }
    return boundary > 0;
  }
  if (cat === 'COMMAND') return boundary > 0;
  return true;
}

function _rhemaCommandCandidateAt(tokens, text, index, requireGreekSupport = false) {
  const token = tokens[index];
  const value = String(token?.value || '').toLowerCase();
  if (!value || !/^[a-z][a-z'-]*$/.test(value)) return null;
  if (!_rhemaClauseBoundaryScore(text, token.start)) return null;

  let idx = index;
  // Skip leading fillers AND punctuation tokens ("Therefore, go..." — the NLP
  // token list includes the comma, which otherwise blocks the command scan).
  while (idx < tokens.length && (
    RHEMA_FLOW_INITIAL_FILLERS.has(String(tokens[idx].value || '').toLowerCase()) ||
    !/^[A-Za-z]/.test(String(tokens[idx].value || ''))
  )) idx++;
  const first = tokens[idx] || token;
  const firstValue = String(first.value || '').toLowerCase();
  const second = tokens[idx + 1];
  const secondValue = String(second?.value || '').toLowerCase();
  const third = tokens[idx + 2];

  if (firstValue === 'do' && ['not', "n't"].includes(secondValue) && third) {
    return { start: first.start, end: second.end, nextIndex: idx + 2, confidence: requireGreekSupport ? 'high' : 'medium', note: requireGreekSupport ? 'Backed by Greek imperative mood' : 'Negative English command shape' };
  }
  if (firstValue === 'let' && ['us', 'him', 'her', 'them', 'it'].includes(secondValue) && second) {
    return { start: first.start, end: second.end, nextIndex: idx + 2, confidence: requireGreekSupport ? 'high' : 'medium', note: requireGreekSupport ? 'Backed by Greek imperative mood' : 'English let-command shape' };
  }
  const firstLemma = String(first?.lemma || '').toLowerCase();
  const firstIsListedVerb = _rhemaTokenLooksVerbal(first) && RHEMA_FLOW_COMMON_VERBS.has(firstValue);
  // Grammar-tagged path: the NLP marks the clause-initial word as a VERB in its
  // base form (surface form === lemma). English grammar reads a clause-initial
  // base verb with no subject as an imperative — this catches commands well
  // beyond the curated verb list (Pursue..., Greet..., Devote...).
  const firstIsTaggedImperative = first?.pos === 'VERB' && !!firstLemma && firstValue === firstLemma &&
    !RHEMA_FLOW_AUXILIARY_NOT_COMMAND.has(firstValue);
  if (firstIsListedVerb || firstIsTaggedImperative) {
    // A finite verb right after ("Fear came upon...", "Praise awaits...")
    // means the word is the clause's subject noun, not an imperative.
    const follower = tokens[idx + 1];
    if (follower && _rhemaFlowTokenLooksFiniteNonBase(follower)) return null;
    const note = requireGreekSupport ? 'Backed by Greek imperative mood'
      : (firstIsTaggedImperative ? 'Clause-initial base verb (English grammar)' : 'Clause begins with an English base verb');
    return { start: first.start, end: first.end, nextIndex: idx + 1, confidence: requireGreekSupport ? 'high' : 'medium', note };
  }
  return null;
}

function _rhemaFindCommandCandidate(tokens, text, requireGreekSupport = false) {
  for (let i = 0; i < tokens.length; i++) {
    const candidate = _rhemaCommandCandidateAt(tokens, text, i, requireGreekSupport);
    if (candidate) return candidate;
  }
  return null;
}

function _rhemaAddFlowCommandSpans(text, spans, tokens) {
  for (let i = 0; i < tokens.length; i++) {
    const candidate = _rhemaCommandCandidateAt(tokens, text, i, false);
    if (!candidate) continue;
    spans.push({
      ...candidate,
      cat: 'COMMAND',
      source: text.slice(candidate.start, candidate.end)
    });
    let nextIndex = candidate.nextIndex;
    while (nextIndex < tokens.length) {
      const joiner = String(tokens[nextIndex]?.value || '').toLowerCase();
      const nextToken = tokens[nextIndex + 1];
      const nextValue = String(nextToken?.value || '').toLowerCase();
      if (joiner !== 'and' || !_rhemaTokenLooksVerbal(nextToken) || !RHEMA_FLOW_COMMON_VERBS.has(nextValue)) break;
      spans.push({
        start: nextToken.start,
        end: nextToken.end,
        nextIndex: nextIndex + 2,
        cat: 'COMMAND',
        confidence: candidate.confidence,
        note: 'Coordinated English command',
        source: text.slice(nextToken.start, nextToken.end)
      });
      nextIndex += 2;
    }
    i = Math.max(i, nextIndex - 1);
  }
}

function _rhemaOriginalVerseWords(book, chapter, verse) {
  return ((_rhemaText()?.[book] || {})[chapter] || {})[verse] || [];
}

function _rhemaVerseHasGreekImperative(book, chapter, verse) {
  if (!isRhemaNTBook(book)) return false;
  return _rhemaOriginalVerseWords(book, chapter, verse).some((word) => /^V-[A-Z0-9]*M/i.test(String(word?.[2] || '')));
}

function _rhemaVerseHasGreekSubjunctive(book, chapter, verse) {
  if (!isRhemaNTBook(book)) return false;
  return _rhemaOriginalVerseWords(book, chapter, verse).some((word) => /^V-[A-Z0-9]*S/i.test(String(word?.[2] || '')));
}

function _rhemaVerseHasGreekPurposeMarker(book, chapter, verse) {
  if (!isRhemaNTBook(book)) return false;
  return _rhemaOriginalVerseWords(book, chapter, verse).some((word) => ['2443', '3704'].includes(String(word?.[1] || '')));
}

function _rhemaEnglishTokenRowsWithOffsets(text) {
  const rows = _rhemaEnglishTokenRows(text);
  const source = String(text || '');
  const lower = source.toLowerCase();
  if (!rows.length) {
    const fallback = [];
    const re = /\b[A-Za-z][A-Za-z'-]*\b/g;
    let match;
    while ((match = re.exec(source))) {
      fallback.push({ value: match[0], pos: '', start: match.index, end: match.index + match[0].length });
    }
    return fallback;
  }
  let cursor = 0;
  return rows.map((row) => {
    const value = String(row.value || '');
    const idx = lower.indexOf(value.toLowerCase(), cursor);
    const start = idx >= cursor ? idx : cursor;
    const end = Math.min(source.length, start + value.length);
    cursor = end;
    return { ...row, start, end };
  }).filter((row) => row.end > row.start);
}

function _rhemaAddFlowPhraseSpans(text, spans, tokens) {
  const lower = String(text || '').toLowerCase();
  Object.entries(RHEMA_FLOW_PHRASES).forEach(([cat, phrases]) => {
    [...phrases].sort((a, b) => b.length - a.length).forEach((phrase) => {
      const re = new RegExp(`(^|[^A-Za-z])(${_rhemaEscapeRegex(phrase)})(?=$|[^A-Za-z])`, 'gi');
      let match;
      while ((match = re.exec(lower))) {
        const start = match.index + match[1].length;
        const end = start + match[2].length;
        if (!_rhemaShouldKeepFlowPhrase(cat, phrase, text, start, end, tokens)) continue;
        const confidence = _rhemaFlowConfidence(cat, phrase, _rhemaClauseBoundaryScore(text, start));
        spans.push({
          start,
          end,
          cat,
          confidence,
          note: confidence === 'medium' ? 'Context-sensitive English marker' : (cat === 'COMMAND' ? 'English command marker' : 'English discourse marker'),
          source: text.slice(start, end)
        });
      }
    });
  });
}

function _rhemaAddFlowGrammarSpans(text, book, chapter, verse, spans) {
  const hasGreekImperative = _rhemaVerseHasGreekImperative(book, chapter, verse);
  const hasGreekSubjunctive = _rhemaVerseHasGreekSubjunctive(book, chapter, verse);
  const hasGreekPurposeMarker = _rhemaVerseHasGreekPurposeMarker(book, chapter, verse);
  const tokens = _rhemaEnglishTokenRowsWithOffsets(text);

  if (hasGreekImperative) {
    spans.forEach((span) => {
      if (span.cat === 'COMMAND') {
        span.confidence = 'high';
        span.note = 'Backed by Greek imperative mood';
      }
    });
    if (!spans.some((span) => span.cat === 'COMMAND')) {
      const candidate = _rhemaFindCommandCandidate(tokens, text, true);
      if (candidate) {
        spans.push({
          start: candidate.start,
          end: candidate.end,
          cat: 'COMMAND',
          confidence: candidate.confidence,
          note: candidate.note,
          source: text.slice(candidate.start, candidate.end)
        });
      }
    }
  }

  if (hasGreekSubjunctive || hasGreekPurposeMarker) {
    spans.forEach((span) => {
      if (span.cat === 'PURPOSE') {
        span.confidence = 'high';
        span.note = hasGreekPurposeMarker ? 'Greek purpose marker present in this verse' : 'Greek subjunctive supports purpose/result grammar';
      }
    });
    if (hasGreekPurposeMarker && !spans.some((span) => span.cat === 'PURPOSE')) {
      const match = String(text || '').match(/\bthat\s+(?:you|he|she|they|we|everyone|whoever|all|those)\b/i);
      if (match) {
        spans.push({
          start: match.index,
          end: match.index + 4,
          cat: 'PURPOSE',
          confidence: 'high',
          note: 'Greek purpose marker present in this verse',
          source: text.slice(match.index, match.index + 4)
        });
      }
    }
  }
}

function _rhemaNormalizeFlowSpans(spans) {
  const weight = { high: 3, medium: 2, low: 1 };
  const sorted = spans
    .filter((span) => span && Number.isFinite(span.start) && Number.isFinite(span.end) && span.end > span.start)
    .sort((a, b) => {
      if (a.start !== b.start) return a.start - b.start;
      const aLen = a.end - a.start;
      const bLen = b.end - b.start;
      if (aLen !== bLen) return bLen - aLen;
      return (weight[b.confidence] || 0) - (weight[a.confidence] || 0);
    });
  const accepted = [];
  sorted.forEach((span) => {
    const overlaps = accepted.some((existing) => span.start < existing.end && span.end > existing.start);
    if (!overlaps) accepted.push(span);
  });
  return accepted.sort((a, b) => a.start - b.start);
}

function _rhemaAnalyzeEnglishFlow(text, book, chapter, verse) {
  if (!text) return { spans: [], cats: new Set() };
  const key = _rhemaFlowCacheKey(book, chapter, verse);
  const cached = _rhemaFlowCache.get(key);
  if (cached) return cached;
  const spans = [];
  const tokens = _rhemaEnglishTokenRowsWithOffsets(text);
  _rhemaAddFlowPhraseSpans(text, spans, tokens);
  _rhemaAddFlowCommandSpans(text, spans, tokens);
  _rhemaAddFlowGrammarSpans(text, book, chapter, verse, spans);
  const normalized = _rhemaNormalizeFlowSpans(spans);
  const cats = new Set(normalized.map((span) => span.cat));
  const summaryBits = normalized.slice(0, 4).map((span) => `${RHEMA_FLOW_CATS[span.cat]?.label || span.cat}: "${text.slice(span.start, span.end)}"`);
  const result = {
    spans: normalized,
    cats,
    summary: summaryBits.length ? summaryBits.join(' · ') : 'No major flow markers found in this verse.'
  };
  _rhemaFlowCache.set(key, result);
  return result;
}

function _rhemaFlowPresentCats() {
  const cats = new Set();
  const addVerse = (verse) => {
    const text = _rhemaEnglishText(_rhemaBook, _rhemaChapter, verse);
    _rhemaAnalyzeEnglishFlow(text, _rhemaBook, _rhemaChapter, verse).cats.forEach((cat) => cats.add(cat));
  };
  if (_rhemaFullChapter) {
    _rhemaVerseList(_rhemaBook, _rhemaChapter).forEach(addVerse);
  } else {
    addVerse(_rhemaVerse);
  }
  return cats;
}

function _renderRhemaFlowText(text, book, chapter, verse) {
  const analysis = _rhemaAnalyzeEnglishFlow(text, book, chapter, verse);
  const spans = analysis.spans.filter((span) => _rhemaFlowCats.has(span.cat));
  if (!spans.length) return _escapeRhemaAttr(text);
  let cursor = 0;
  let html = '';
  spans.forEach((span) => {
    html += _escapeRhemaAttr(text.slice(cursor, span.start));
    const catConfig = RHEMA_FLOW_CATS[span.cat] || {};
    const label = catConfig.label || span.cat;
    const title = `${label} · ${span.confidence || 'medium'} confidence · ${span.note || 'Clause Compass marker'}`;
    html += `<span class="rhema-flow-mark ${catConfig.className || ''} flow-${span.confidence || 'medium'}" data-flow-cat="${span.cat}" title="${_escapeRhemaAttr(title)}">${_escapeRhemaAttr(text.slice(span.start, span.end))}</span>`;
    cursor = span.end;
  });
  html += _escapeRhemaAttr(text.slice(cursor));
  return html;
}

function _rhemaEnglishPresentCats() {
  const cats = new Set();
  if (!_rhemaEnglishNlp) return new Set(Object.keys(HIGHLIGHT_CATS));
  const addVerse = (verse) => {
    const text = _rhemaEnglishText(_rhemaBook, _rhemaChapter, verse);
    _rhemaEnglishVerseCats(_rhemaBook, _rhemaChapter, verse, text).forEach((cat) => cats.add(cat));
  };
  if (_rhemaFullChapter) {
    _rhemaVerseList(_rhemaBook, _rhemaChapter).forEach(addVerse);
  } else {
    addVerse(_rhemaVerse);
  }
  return cats;
}

function _renderRhemaEnglishText(text, book = _rhemaBook, chapter = _rhemaChapter, verse = _rhemaVerse) {
  if (!text) return '';
  if (_rhemaFlowSelected()) return _renderRhemaFlowText(text, book, chapter, verse);
  if (!_rhemaEnglishHighlightSelected() || !_rhemaEnglishNlp) {
    // Genealogy chapters: names as chips, family lines drawn around the text.
    const gl = typeof glReaderVerseHtml === 'function' ? glReaderVerseHtml(text, book, chapter, verse) : null;
    return gl || _escapeRhemaAttr(text);
  }
  const rows = _rhemaEnglishTokenRows(text);
  _rhemaEnglishPosCache.set(_rhemaEnglishCacheKey(book, chapter, verse), _rhemaEnglishRowsToCats(rows));
  let cursor = 0;
  let html = '';
  const lowerText = text.toLowerCase();
  rows.forEach((token) => {
    const rawToken = String(token.value || '');
    if (!rawToken) return;
    const idx = lowerText.indexOf(rawToken.toLowerCase(), cursor);
    if (idx < cursor) return;
    html += _escapeRhemaAttr(text.slice(cursor, idx));
    const surface = text.slice(idx, idx + rawToken.length);
    const cat = _rhemaEnglishTokenCat(token);
    const color = cat && _rhemaPosHighlights.has(cat) ? HIGHLIGHT_CATS[cat]?.color : null;
    if (color) {
      html += `<span class="rhema-english-pos-highlight" data-cat="${cat}" style="background:${color}">${_escapeRhemaAttr(surface)}</span>`;
    } else {
      html += _escapeRhemaAttr(surface);
    }
    cursor = idx + rawToken.length;
  });
  html += _escapeRhemaAttr(text.slice(cursor));
  return html;
}

function _rhemaXrefKeyForVerse(book = _rhemaBook, chapter = _rhemaChapter, verse = _rhemaVerse) {
  return `${book} ${chapter}:${verse}`;
}
