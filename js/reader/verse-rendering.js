// Reader: rendering verses.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Verse rendering ───────────────────────────────────────────────────────────

function _escapeRhemaAttr(value = '') {
  return String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function _normalizeRhemaSurface(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[()\u2E00-\u2E0F.,;··]/g, '')
    .replace(/ς/g, 'σ')
    .toLowerCase();
}

function _rhemaVariantMap(words, verse) {
  if (!_rhemaData() || !window.RhemaCriticalNT?.text || !RHEMA_NT_BOOK_ORDER.includes(_rhemaBook)) return {};
  const otherText = _rhemaTextForMode(_rhemaOtherTextMode());
  const otherWords = (otherText[_rhemaBook] || {})[_rhemaChapter]?.[verse || _rhemaVerse] || [];
  if (!otherWords.length) return {};

  const a = words.map(w => _normalizeRhemaSurface(w[0]));
  const b = otherWords.map(w => _normalizeRhemaSurface(w[0]));
  const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const variants = {};
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i++; j++;
      continue;
    }
    const startI = i;
    const startJ = j;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) break;
      if (j >= b.length || (i < a.length && dp[i + 1][j] >= dp[i][j + 1])) i++;
      else j++;
    }
    const currentPhrase = words.slice(startI, i).map(w => w[0]).join(' ').trim();
    const otherPhrase = otherWords.slice(startJ, j).map(w => w[0]).join(' ').trim();
    if (!otherPhrase && !currentPhrase) continue;
    const label = _rhemaTextMode === 'critical' ? 'Majority' : 'Critical';
    const text = otherPhrase || `omits ${currentPhrase}`;
    const from = startI < i ? startI : Math.max(0, startI - 1);
    const to = startI < i ? i : Math.min(words.length, from + 1);
    for (let k = from; k < to; k++) variants[k] = { label, text };
  }
  return variants;
}

function showRhemaVariant(label, text) {
  const toast = document.getElementById('rhemaChapterToast');
  if (!toast) return;
  toast.classList.add('hidden');
  toast.style.animation = 'none';
  void toast.offsetWidth;
  toast.style.animation = '';
  toast.textContent = `${label}: ${text}`;
  toast.classList.remove('hidden');
  clearTimeout(showRhemaVariant._timer);
  showRhemaVariant._timer = setTimeout(() => toast.classList.add('hidden'), 2600);
}

function _rhemaLayerBadge(bookCode = _rhemaBook) {
  const layer = getCurrentOriginalLanguageLayer(bookCode);
  if (layer === 'hebrew') return '<div class="rhema-layer-label">Hebrew OT</div>';
  if (layer === 'lxx') return '<div class="rhema-layer-label">LXX · Septuagint Greek</div>';
  return '';
}

const RHEMA_SURFACE_STRONGS_FALLBACKS = {
  συνιστανειν: '4921',
  μωυσεωσ: '3475',
  μωυσησ: '3475',
  καλυμμα: '2571',
  μεταμορφουμεθα: '3339',
  εινεκεν: '1752',
};

const RHEMA_CONTEXTUAL_BRIEFS = {
  '2CO 3': {
    757: 'I begin',
    4921: 'I commend, recommend',
    4956: 'recommendation',
    1992: 'letter',
    4006: 'confidence',
    2316: 'God',
    5547: 'Christ',
    1247: 'I serve, minister',
    4151: 'Spirit',
    2588: 'heart',
    2425: 'sufficient',
    2426: 'sufficiency',
    2427: 'I make sufficient',
    1249: 'servant, minister',
    2537: 'new',
    1242: 'covenant',
    1121: 'letter, written code',
    1248: 'ministry',
    1391: 'glory',
    2571: 'veil',
    2673: 'I make powerless, bring to an end',
    3954: 'boldness, confidence',
    3820: 'old',
    343: 'I unveil',
    2962: 'Lord',
    3475: 'Moses',
    1657: 'freedom',
    2734: 'I behold as in a mirror, reflect',
    3339: 'I transform',
  },
};

// Hebrew one-letter prepositions (written joined to the next word). Strong's
// gives them no numbers, so a preposition carrying only a pronoun ending (בּוֹ
// "in him", לָהֶם "to them", כָּמוֹךָ "like you") had no dictionary entry.
// מִן "from" does have one (H4480).
const RHEMA_HEB_INSEP_PREP = {
  b: { heb: 'בְּ', tr: 'bə', gloss: 'in, at, with, by', explain: 'The one-letter preposition בְּ, “in, at, with, by”. With a pronoun ending it stands as its own word: בּוֹ “in him / in it”, בָּהֶם “in them”.' },
  l: { heb: 'לְ', tr: 'lə', gloss: 'to, for', explain: 'The one-letter preposition לְ, “to, for”; it can also mark belonging (“of, belonging to”). With a pronoun ending it stands as its own word: לוֹ “to him / for him”, לָהֶם “to them”. With “there is / was”, לְ is how Hebrew says “have”: “there is to him” = “he has”.' },
  k: { heb: 'כְּ', tr: 'kə', gloss: 'like, as', explain: 'The one-letter preposition כְּ, “like, as”. With a pronoun ending it takes a longer form: כָּמוֹהוּ “like him”, כָּמוֹךָ “like you”.' },
};
function _rhemaHebPrepCode(word) {
  if (!Array.isArray(word) || word[1] || !/^[HA]/.test(String(word[2] || ''))) return '';
  const last = String(word[3] || '').split('/').pop();
  return /^[blkm]$/.test(last) ? last : '';
}
function _rhemaResolveWord(word = [], book = _rhemaBook, chapter = _rhemaChapter) {
  if (!Array.isArray(word)) return word;
  if (_rhemaHebPrepCode(word) === 'm') return [word[0], '4480', word[2] || '', word[3] || ''];
  // Correct a known SBLGNT mistag: ἕν "one" (εἷς, G1520) carries εἰς's number
  // (G1519) in the Critical text. εἰς is only ever a preposition, so an
  // adjective morph on G1519 is unambiguously εἷς "one".
  if (String(word[1]) === '1519' && /^A-/.test(String(word[2] || ''))) {
    return [word[0], '1520', word[2] || '', word[3] || ''];
  }
  // Byzantine text: ποῦ with a circumflex is "where?" (G4226); RP2018 tags it
  // G4225 πού "somewhere" in Mark 15:47, John 1:39 and 1 John 2:11.
  if (String(word[1]) === '4225' && /ποῦ/i.test(String(word[0] || '').normalize('NFC'))) {
    return [word[0], '4226', word[2] || '', word[3] || ''];
  }
  // νεωτερικός "youthful" (2 Tim 2:22) is not a comparative: RP2018 and
  // STEPBible both parse it A-APF; the app's Byzantine data says A-APF-C.
  if (String(word[1]) === '3512' && /-C$/.test(String(word[2] || ''))) {
    return [word[0], word[1], String(word[2]).replace(/-C$/, ''), word[3] || ''];
  }
  if (word[1]) return word;
  const key = _rhemaGreekSurfaceKey(word[0]);
  const fallback = RHEMA_SURFACE_STRONGS_FALLBACKS[key] || window.RhemaCriticalFallbacks?.[key]
    || _rhemaStrongsFromLemma(word[3]) || window.RhemaCriticalExtra?.lemma?.[word[3]];
  return fallback ? [word[0], fallback, word[2] || '', word[3] || ''] : word;
}

// SBLGNT gives every word a lemma even where it gives no Strong's number
// (οὕτω(ς), οἶδα, middle-voice lemmas…). Resolve those through the lexicon so
// the word study and interlinear work for them too. See rhema-align.js.
let _rhemaLemmaIndex = null;
const _rhemaLemmaCache = new Map();
function _rhemaStrongsFromLemma(lemma) {
  if (!lemma || !window.RhemaAlign || !window.RhemaLexicon) return '';
  if (_rhemaLemmaCache.has(lemma)) return _rhemaLemmaCache.get(lemma);
  if (!_rhemaLemmaIndex) _rhemaLemmaIndex = RhemaAlign.buildLemmaIndex(window.RhemaLexicon);
  const s = RhemaAlign.strongsForLemma(_rhemaLemmaIndex, lemma) || '';
  _rhemaLemmaCache.set(lemma, s);
  return s;
}

function _rhemaContextualBrief(word = [], book = _rhemaBook, chapter = _rhemaChapter) {
  const strongs = parseInt(word?.[1], 10);
  if (!strongs) return '';
  const morph = String(word?.[2] || '');
  const surfaceKey = _rhemaGreekSurfaceKey(word?.[0] || '');

  // G757 has two legitimate senses. In the middle voice, as in 2 Cor 3:1
  // Ἀρχόμεθα, it is ἄρχομαι: "begin," not "rule/reign."
  if (strongs === 757 && morph.startsWith('V-') && morph[3] === 'M' && surfaceKey.startsWith('αρχ')) {
    return 'I begin';
  }

  return RHEMA_CONTEXTUAL_BRIEFS[`${book} ${chapter}`]?.[strongs] || '';
}

function _rhemaContextualPronounGloss(word = []) {
  const strongs = parseInt(word?.[1], 10);
  const morph = String(word?.[2] || '');
  const cng = morph.split('-')[1] || '';
  if (!strongs || !cng) return '';
  const caseCode = cng[0] === '1' || cng[0] === '2' ? cng[1] : cng[0];
  const numberCode = cng[0] === '1' || cng[0] === '2' ? cng[2] : cng[1];

  if (strongs === 1473) {
    if (numberCode === 'P') return ({ N: 'we', G: 'our', D: 'to/for us', A: 'us' })[caseCode] || '';
    return ({ N: 'I', G: 'my', D: 'to/for me', A: 'me' })[caseCode] || '';
  }
  if (strongs === 4771) {
    if (numberCode === 'P') return ({ N: 'you all', G: 'your', D: 'to/for you', A: 'you' })[caseCode] || '';
    return ({ N: 'you', G: 'your', D: 'to/for you', A: 'you' })[caseCode] || '';
  }
  if (strongs === 1438) {
    // reflexive ἑαυτοῦ — morph is F-[person][case][number][gender] (e.g. 3GSF, 3GPM),
    // so person/number/gender come from fixed positions, not the personal-pronoun layout.
    const person = cng[0], number = cng[2], gender = cng[3];
    if (number === 'P') return person === '1' ? 'ourselves' : person === '2' ? 'yourselves' : 'themselves';
    if (gender === 'F') return 'herself';
    if (gender === 'N') return 'itself';
    return person === '1' ? 'myself' : person === '2' ? 'yourself' : 'himself';
  }
  if (strongs === 846) {
    if (numberCode === 'P') return ({ N: 'they', G: 'their', D: 'to/for them', A: 'them' })[caseCode] || '';
    return ({ N: 'he/she/it', G: 'his/her/its', D: 'to/for him/her/it', A: 'him/her/it' })[caseCode] || '';
  }
  return '';
}

function _rhemaLexForWord(word = [], layer = getCurrentOriginalLanguageLayer(), book = _rhemaBook, chapter = _rhemaChapter) {
  const resolved = _rhemaResolveWord(word, book, chapter);
  const lex = getCurrentRhemaLexicon(layer)[resolved?.[1]] || {};
  const brief = layer === 'hebrew' ? '' : _rhemaContextualBrief(resolved, book, chapter);
  const pronounGloss = layer === 'hebrew' ? '' : _rhemaContextualPronounGloss(resolved);
  if (!brief && !pronounGloss) return lex;
  const patched = { ...lex };
  if (brief) patched.brief = brief;
  if (pronounGloss) {
    patched._rhemaPronounGloss = pronounGloss;
    if (!brief) patched.brief = pronounGloss;
  }
  if (!patched.extended || patched.extended === lex.brief || /^I reign, rule\.?$/i.test(patched.extended)) {
    const text = brief || pronounGloss;
    patched.extended = text.endsWith('.') ? text : `${text}.`;
  }
  if (parseInt(resolved?.[1], 10) === 757 && brief === 'I begin') {
    patched.lemma = 'ἄρχομαι';
    patched.translit = 'árchomai';
  }
  return patched;
}

function _rhemaDeepEntrySync(strongs) {
  const num = parseInt(strongs, 10);
  if (!num) return null;
  const lo = Math.floor((num - 1) / 100) * 100 + 1;
  return _deepLexiconData.get(lo)?.[num] || null;
}

// Keep the headline gloss crisp: a verbose prose sentence is an explanation, not
// a quick gloss. When the answer line would be long, prefer the lexicon's short
// gloss, else the quoted core of the prose ('meaning "look!" or "behold!"').
function _rhemaIsVerboseGloss(text = '') {
  const t = String(text || '').trim();
  return t.length > 48 || t.split(/\s+/).filter(Boolean).length > 8;
}

function _rhemaExtractQuotedGloss(text = '') {
  const out = [];
  const re = /[“"]([^”"]{1,24})[”"]/g;
  let m;
  while ((m = re.exec(String(text))) && out.length < 3) {
    const g = m[1].replace(/[.,;:]+$/, '').trim();
    if (g && !out.includes(g)) out.push(g);
  }
  return out.join(' / ');
}

// Greek capitalizes true proper-name lemmas (Ἰησοῦς, Μωσεύς, Ἰσραήλ…), so their
// English gloss should read capitalized wherever it surfaces — including when the
// source is a lowercase measured rendering. θεός and κύριος are common Greek nouns
// but render as the divine titles God/Lord in their overwhelming NT usage.
const RHEMA_DIVINE_TITLE_CASE = { 2316: 'God', 2962: 'Lord' };
const _RHEMA_LEAD_FUNCWORD = /^(?:a|an|the|to|of|for|in|on|by|with|from|and|or|but|as|at)\s/i;

function _rhemaProperCaseGloss(text = '', strongs, lemma = '', lex = {}) {
  if (!text) return text;
  const n = parseInt(strongs, 10);
  const forced = RHEMA_DIVINE_TITLE_CASE[n];
  if (forced && new RegExp('^' + forced + '\\b', 'i').test(text)) {
    return forced + text.slice(forced.length);
  }
  const lem = String(lemma || lex.lemma || '').normalize('NFC');
  if (lem && /^\p{Lu}/u.test(lem) && /^\p{Ll}/u.test(text) && !_RHEMA_LEAD_FUNCWORD.test(text)) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
  return text;
}

// A content word's displayed definition should never collapse to a bare English
// function word like "one", "some", or "the" — that is an alignment artifact, not
// a meaning. When the measured deep sense degrades this way, fall back to the
// curated lexicon sense instead.
const _RHEMA_FUNCWORD_DEF = /^(?:a|an|the|and|or|but|for|of|to|in|on|at|by|with|from|any|some|one|it|this|that)$/i;

function _rhemaMeaningDecision(word = [], {
  layer = getCurrentOriginalLanguageLayer(),
  book = _rhemaBook,
  chapter = _rhemaChapter,
  verse = _rhemaVerse,
  entry = null,
} = {}) {
  const resolved = _rhemaResolveWord(word, book, chapter);
  const strongs = resolved?.[1];
  const morph = resolved?.[2] || '';
  const lex = _rhemaLexForWord(resolved, layer, book, chapter);
  if (layer === 'hebrew') {
    const cachedHeb = _deepHebrewEntrySync(strongs);
    const proseDef = cachedHeb && cachedHeb.prose && cachedHeb.prose.def;
    const text = proseDef || getRhemaQuickDefinition(lex);
    // The line under each word is the short gloss ("water", "create"); the
    // full word-study sentence is the definition shown in the word sheet.
    const gloss = lex?.gloss || lex?.brief || text;
    return { word: resolved, lex, gloss, definition: text, source: proseDef ? 'Hebrew word study' : 'Hebrew lexicon', confidence: proseDef ? 'Word study' : 'Reference', evidence: [] };
  }

  const pos = String(morph || '').split('-')[0];
  const summary = _rhemaDefinitionSummary(lex);
  const contextual = _rhemaContextualBrief(resolved, book, chapter);
  const loadedEntry = entry || _rhemaDeepEntrySync(strongs);
  const ref = book && chapter && verse && isRhemaNTBook(book) ? `${book} ${chapter}:${verse}` : '';
  let deep = null;
  if (loadedEntry?.senses?.length) {
    const idx = ref && loadedEntry.verseSense && ref in loadedEntry.verseSense
      ? loadedEntry.verseSense[ref]
      : 0;
    const deepSummary = _deepDefinitionSummary(loadedEntry, idx);
    if (deepSummary.text) deep = { ...deepSummary, senseIndex: idx };
  } else if (loadedEntry?.prose?.def) {
    const deepSummary = _deepDefinitionSummary(loadedEntry, null);
    if (deepSummary.text) deep = { ...deepSummary, senseIndex: null };
  }

  // Verb headline reads from the modern deep sense ("lacks") when available,
  // not the archaic lexicon brief ("is wanting"); see _rhemaBaseInterlinearGloss.
  // Before the full shard loads, fall back to the spine's dominant measured sense
  // so the verse grid still leads with "beginning", not the brief's "ruler"; the
  // hint only reorders the brief, never replaces the rest of the decision.
  const glossHint = deep || _rhemaSpineAlignHint(strongs);
  const inflectedGloss = _rhemaBaseInterlinearGloss(morph, lex, glossHint, strongs);

  const expectedMeaning = _deepExpectedMeaningWords(loadedEntry, lex);
  const formFirst = pos === 'V' || pos === 'N' || pos === 'P' || pos === 'F' || pos === 'T' ||
    pos === 'A' || pos === 'D' || pos === 'R' || pos === 'I' || pos === 'X';
  const deepSafeForGrid = deep && !_deepLooksLikeAlignmentArtifact(deep.text, expectedMeaning) &&
    !['V', 'N', 'P', 'F', 'T'].includes(pos);
  const rawGloss = contextual
    ? (inflectedGloss || contextual)
    : formFirst
      ? (inflectedGloss || summary.text || deep?.text || '')
      : (deepSafeForGrid ? deep.text : (inflectedGloss || summary.text || deep?.text || ''));
  // Content words (verb/noun/adjective/reflexive) must not present a bare function
  // word as their definition; prefer the curated lexicon sense when the deep
  // rendering collapses that way.
  const isContentPos = pos === 'V' || pos === 'N' || pos === 'A' || pos === 'F';
  const deepDefUsable = deep?.text && !(isContentPos && _RHEMA_FUNCWORD_DEF.test(String(deep.text).trim()));
  const rawDefinition = contextual
    ? (summary.text || contextual || rawGloss || '')
    : ((deepDefUsable ? deep.text : '') || summary.text || deep?.text || rawGloss || '');
  // The headline gloss should stay crisp; a verbose prose definition belongs in
  // the explanation, not the answer line. Fall back to the short lexicon gloss.
  let crispGloss = rawGloss;
  if (_rhemaIsVerboseGloss(crispGloss)) {
    const briefGloss = summary.text && !_rhemaIsVerboseGloss(summary.text) ? summary.text : '';
    crispGloss = briefGloss || _rhemaExtractQuotedGloss(crispGloss) ||
      _rhemaCompactQuickDefinitionText(crispGloss) || crispGloss;
  }
  const lemmaForCase = resolved?.[3] || lex.lemma || '';
  const gloss = _rhemaProperCaseGloss(crispGloss, strongs, lemmaForCase, lex);
  const definition = _rhemaProperCaseGloss(rawDefinition, strongs, lemmaForCase, lex);
  const confidence = contextual
    ? 'Context checked'
    : deep?.source
      ? (loadedEntry?.confidence ? (_DEEP_CONFIDENCE_LABELS[loadedEntry.confidence] || loadedEntry.confidence) : deep.source)
      : (summary.confidence || 'Reference');
  const source = contextual
    ? 'Greek form + chapter context'
    : deep?.source || summary.source || 'Loaded lexicon';
  const evidence = [];
  if (inflectedGloss) evidence.push(`Form gloss: ${inflectedGloss}.`);
  if (contextual) evidence.push(`Context note: ${_rhemaBookName(book)} ${chapter} favors "${contextual}".`);
  if (deep?.text) {
    evidence.push(`Rhema Lexicon: ${deep.text}${deep.source ? ` (${deep.source})` : ''}.`);
    if (deep.raw && deep.raw !== deep.text) {
      evidence.push(_deepLooksLikeAlignmentArtifact(deep.raw, expectedMeaning)
        ? `Measured English phrase includes "${deep.raw}", but that looks like surrounding wording.`
        : `Measured rendering evidence includes "${deep.raw}".`);
    }
  }
  if (summary.text && summary.text !== definition) evidence.push(`Reference gloss: ${summary.text}.`);

  return { word: resolved, lex, gloss, definition, source, confidence, evidence, inflectedGloss, summary, deep, entry: loadedEntry };
}

// Hebrew marks every verse end with sof pasuq (׃) and some word breaks with
// paseq (׀). They're reading punctuation, not part of the word, and showed up
// as a stray "period" in the word grid, so the grid and word sheet hide them.
// The SBL Greek text's apparatus sigla (⸀⸁⸂⸃⸄⸅, "a variant starts/ends
// here") aren't part of the word either.
function _rhemaDisplaySurface(surface) {
  return String(surface || '').replace(/[\u05C3\u05C0\u2E00-\u2E0F]/g, '').trim();
}

function _renderVerseWords(words, verse, ochapter) {
  // ochapter: the original-language chapter these words come from, when the
  // Hebrew/Greek pane shows a passage the original numbers elsewhere.
  const vArg = verse ? `, '${verse}'${ochapter ? `, '${ochapter}'` : ''}` : '';
  const variantMap = _rhemaVariantMap(words, verse);
  const layer = getCurrentOriginalLanguageLayer();
  const isHebrew = layer === 'hebrew';
  if (_rhemaGreekOnly) {
    return words.map((w, i) => {
      if (isHebrew && _rhemaHebHidden(w)) return ''; // a ketiv: its qere is read (hebrew.js)
      const isXref = _rhemaHighlightStrongs !== null && w[1] === _rhemaHighlightStrongs;
      const posKey = _rhemaOriginalHighlightKey(w);
      const hlColor = _rhemaPosHighlights.has(posKey) ? HIGHLIGHT_CATS[posKey]?.color : null;
      const style = hlColor ? ` style="background:${hlColor};border-radius:4px"` : '';
      const variant = variantMap[i];
      const cls = `${isXref ? 'rhema-word xref' : 'rhema-word'}${variant ? ' has-variant' : ''}`;
      const variantTag = variant
        ? `<button class="rhema-variant-tag" onclick="event.stopPropagation();showRhemaVariant('${variant.label}', '${_escapeRhemaAttr(variant.text)}')" title="Text variant">var</button>`
        : '';
      return `<span class="${cls}"${style} data-idx="${i}" onclick="rhemaTapWord(this,${i}${vArg})"><span class="rhema-greek-text rhema-original-text${isHebrew ? ' rhema-hebrew-text' : ''}">${isHebrew ? _rhemaHebShown(w, true) : _rhemaDisplaySurface(w[0])}</span>${variantTag}</span>` +
             (i < words.length - 1 && !(isHebrew && _rhemaHebJoined(w)) ? '<span class="rhema-word-space"> </span>' : '');
    }).join('');
  } else {
    // New Testament Greek: the English the Berean tables give this exact word
    // in this verse ("according to", "purpose"), like the Hebrew view does,
    // instead of the word's general dictionary meaning ("down from",
    // "show-bread"). Empty where the English gives the word no word of its
    // own (e.g. many articles): those keep the general meaning.
    const ntEnglish = !isHebrew && layer === 'nt-greek' && window.RhemaBSBAlign
      ? (() => { try { return _rhemaBsbEnglishForTokens(words, _rhemaBook, ochapter || _rhemaChapter, verse || _rhemaVerse); } catch (e) { return null; } })()
      : null;
    // While the tables are on their way, each line stays blank (keeping its
    // height) rather than flashing the general meaning; _rhemaEnsureGreekIL
    // fills it in, or falls back to the general meaning if they can't load.
    const ntPending = !isHebrew && layer === 'nt-greek' && !window.RhemaBSBAlign && _rhemaGreekILWanted();
    return words.map((w, i) => {
      if (isHebrew && _rhemaHebHidden(w)) return ''; // a ketiv: its qere is read (hebrew.js)
      const word = _rhemaResolveWord(w, _rhemaBook, _rhemaChapter);
      const isXref = _rhemaHighlightStrongs !== null && String(word[1]) === String(_rhemaHighlightStrongs);
      const posKey = _rhemaOriginalHighlightKey(word);
      const hlColor = _rhemaPosHighlights.has(posKey) ? HIGHLIGHT_CATS[posKey]?.color : null;
      const style = hlColor ? ` style="background:${hlColor};border-radius:4px"` : '';
      const variant = variantMap[i];
      const cls = `${isXref ? 'rhema-word xref' : 'rhema-word'}${variant ? ' has-variant' : ''}`;
      const decision = _rhemaMeaningDecision(word, { layer, book: _rhemaBook, chapter: _rhemaChapter, verse: verse || _rhemaVerse });
      // Hebrew: the reader's version's English for this exact spot ("In the
      // beginning", "and he said"), falling back to the word's general meaning.
      const he = isHebrew ? _rhemaHebEnglish(_rhemaBook, ochapter || _rhemaChapter, verse || _rhemaVerse, i) : null;
      const ntText = ntEnglish ? _rhemaHebPlain(ntEnglish[i]) : '';
      const gloss = (he && he.text) ? _escapeRhemaAttr(he.text) : ntText ? _escapeRhemaAttr(ntText) : decision.gloss;
      const glossHtml = ntPending
        ? `<span class="rhema-gloss rhema-gloss-pending" data-fallback="${_escapeRhemaAttr(decision.gloss || '')}">&nbsp;</span>`
        : gloss ? `<span class="rhema-gloss">${gloss}</span>` : '';
      const variantTag = variant
        ? `<button class="rhema-variant-tag" onclick="event.stopPropagation();showRhemaVariant('${variant.label}', '${_escapeRhemaAttr(variant.text)}')" title="Text variant">var</button>`
        : '';
      return `<span class="${cls}"${style} data-idx="${i}" onclick="rhemaTapWord(this,${i}${vArg})"><span class="rhema-greek-text rhema-original-text${isHebrew ? ' rhema-hebrew-text' : ''}">${isHebrew ? _rhemaHebShown(w) : _rhemaDisplaySurface(w[0])}</span>${variantTag}${glossHtml}</span>`;
    }).join('');
  }
}

// Scroll position of a chapter block measured against the scroll container
// itself — block.offsetTop is relative to the modal, which includes the
// header/picker height and lands the verse hidden behind the top bar.
// The picker chrome now overlays the top of the scroll body, so aligning a
// block with the body's top edge would tuck it underneath; land it just
// below the chrome instead.
function _rhemaBlockScrollTop(body, block) {
  const chrome = document.getElementById('rhemaTopChrome');
  const chromeH = chrome ? chrome.offsetHeight : 0;
  return block.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - chromeH;
}

// The note on top of the Hebrew/Greek pane when that text numbers this
// English chapter differently: where the passage is, and why.
function _rhemaRangesText(book, list) {
  const parts = [];
  for (const [c, v] of list) {
    const last = parts[parts.length - 1];
    if (last && last.c === c && +v === +last.to + 1) last.to = v;
    else parts.push({ c, from: v, to: v });
  }
  return parts.map(p => `${p.c}:${p.from}${p.to !== p.from ? '–' + p.to : ''}`);
}
function _rhemaOrigNoteHtml(book, chapter, list, vmap) {
  if (!isRhemaOTBook(book)) return '';
  const lxx = _rhemaOTLayer === 'lxx';
  const layer = lxx ? 'the Septuagint' : 'the Hebrew';
  const Layer = lxx ? 'The Septuagint' : 'The Hebrew';
  const name = _escapeRhemaAttr(_rhemaBookName(book));
  const ch = Number(chapter);
  const box = html => `<div class="rhema-versification-note"><span class="material-symbols-outlined" aria-hidden="true">swap_vert</span><div>${html}</div></div>`;
  if (!list.length) return box(`${Layer} has no text for ${name} ${ch}. Switch the language to English to read it.`);
  if (!vmap) return '';
  const engVerses = Object.keys((_rhemaEnglishData()?.[book] || {})[String(ch)] || {});
  if (!engVerses.length) return ''; // a chapter only the original has (Psalm 151): the English pane explains
  const ranges = _rhemaRangesText(book, list);
  const chapters = [...new Set(list.map(([c]) => String(c)))];
  const titles = list.filter(([c, v]) => (vmap.o2e.get(`${c}:${v}`) || '').endsWith(':title')).length;
  // "Psalm 22", not "Psalms 22".
  const one = book === 'PSA' ? 'Psalm' : name;
  if (vmap.approx.has(ch)) {
    const which = chapters.length === 1 && chapters[0] === String(ch)
      ? `${layer}'s own ${one} ${ch}`
      : `${layer}'s ${one} ${chapters.join(', ')}`;
    const order = lxx && book === 'JER' && chapters[0] !== String(ch) ? " The Septuagint arranges Jeremiah's chapters in a different order." : '';
    return box(lxx
      ? `Shown here is ${which}.${order} The Greek text is longer, shorter or ordered differently in this part, so it won't match the English verse for verse.`
      : `Shown here is ${which}. The Hebrew numbers a verse or two differently around here, so it may not match the English verse for verse.`);
  }
  const sameNumbers = chapters.length === 1 && chapters[0] === String(ch) && !titles &&
    list.every(([c, v]) => vmap.o2e.get(`${c}:${v}`) === `${ch}:${v}`);
  if (sameNumbers) return '';
  if (chapters.length === 1 && chapters[0] === String(ch) && titles) {
    return box(`${Layer} counts this psalm's title as ${titles === 1 ? 'verse 1' : `verses 1–${titles}`} (shown as “Title”), so its verse numbers run ${titles === 1 ? 'one' : titles} ahead of the English.`);
  }
  const lacks = engVerses.filter(v => vmap.e2o.get(`${ch}:${v}`) === '').map(Number).sort((a, b) => a - b);
  let why = chapters.length === 1 && chapters[0] === String(ch)
    ? `${Layer} divides some verses here differently than English Bibles.`
    : `${Layer} starts and ends some chapters in different places than English Bibles.`;
  if (lacks.length) why += ` ${lacks.length === 1 ? 'English verse' : 'English verses'} ${lacks.join(', ')} ${lacks.length === 1 ? 'isn’t' : 'aren’t'} in it.`;
  if (lxx && book === 'PSA') why = 'The Septuagint numbers most Psalms one behind English Bibles (English Psalm 23 is its Psalm 22).';
  else if (lxx && book === 'JER') why = "The Septuagint arranges Jeremiah's chapters in a different order.";
  else if (lxx && book === 'PRO') why = 'The Septuagint arranges the last chapters of Proverbs in a different order.';
  return box(`In ${layer} this passage is <b>${one} ${ranges.join(' and ')}</b>. ${why} Verse numbers below are ${layer}'s own.`);
}
// English pane: only for a chapter the original has and English Bibles don't.
function _rhemaEngNoteHtml(book, chapter, hasEng, hasOrig) {
  if (hasEng || !hasOrig) return '';
  const lxx = _rhemaOTLayer === 'lxx';
  const box = html => `<div class="rhema-versification-note"><span class="material-symbols-outlined" aria-hidden="true">swap_vert</span><div>${html}</div></div>`;
  if (book === 'PSA' && Number(chapter) === 151) return box(`Psalm 151 is in the Septuagint (a Hebrew form is in the Dead Sea Scrolls), but most English Bibles leave it out. Switch the language to Greek to read it.`);
  return box(`Many English Bibles, including this one, don't have ${_escapeRhemaAttr(_rhemaBookName(book))} ${chapter}. It's in ${lxx ? 'the Septuagint' : 'the Hebrew'}. Switch the language to read it.`);
}

// ── Keep your place through background redraws ─────────────────────────────
// The reader opens at once at the saved verse, then redraws as things arrive in
// the background (your highlights from the account, word glosses, ...). Those
// redraws used to scroll back to the saved verse, pulling you back if you had
// already started reading. Now: when the chapter, verse and view are the same as
// the last time the reader placed you, and you have scrolled since, a redraw
// keeps the verse at the top of the screen right where it is. Going somewhere
// (another chapter or verse, English/original) still places you as before.
function _rhemaPlaceKey() {
  return [_rhemaBook, _rhemaChapter, _rhemaVerse, _rhemaShowEnglish ? 'en' : getCurrentOriginalLanguageLayer(), _rhemaFullChapter ? 'ch' : 'v'].join('|');
}
function _rhemaVisibleBlocks() {
  const en = document.getElementById('rhemaEnglishDisplay');
  const box = _rhemaShowEnglish && !_rhemaSyntaxMode && en ? en : document.getElementById('rhemaVerseDisplay');
  return box ? [...box.querySelectorAll('.rhema-chapter-block[data-verse]')] : [];
}
function _rhemaCaptureReadingPlace() {
  const body = document.querySelector('#rhemaModal .rhema-body');
  if (!body || !_rhemaFullChapter || body._rhemaPlacedKey !== _rhemaPlaceKey()) return null;
  if (Math.abs((body.scrollTop || 0) - (body._rhemaPlacedTop || 0)) < 4) return null; // not scrolled since
  const chrome = document.getElementById('rhemaTopChrome');
  const viewTop = body.getBoundingClientRect().top + (chrome ? chrome.offsetHeight : 0);
  const block = _rhemaVisibleBlocks().find(b => b.getBoundingClientRect().bottom > viewTop + 1);
  if (!block) return null;
  return { verse: block.dataset.verse, offset: _rhemaBlockScrollTop(body, block) - body.scrollTop };
}
function _rhemaRestoreReadingPlace(body, keep) {
  const block = _rhemaVisibleBlocks().find(b => b.dataset.verse === keep.verse);
  if (!block) return false;
  body.scrollTop = Math.max(0, _rhemaBlockScrollTop(body, block) - keep.offset);
  body._rhemaLastChromeScrollTop = body.scrollTop || 0;
  return true;
}
function _rhemaMarkPlaced(body) {
  body._rhemaPlacedKey = _rhemaPlaceKey();
  body._rhemaPlacedTop = body.scrollTop || 0;
}

function renderRhemaVerse() {
  if (!_rhemaData()) return;
  const keepPlace = _rhemaCaptureReadingPlace();
  // The syntax tree and Who Does What were retired, so a saved position or
  // study can't strand the reader in them.
  if (_rhemaSyntaxMode) _rhemaSyntaxMode = false;
  // A navigation into a part of the Bible whose text hasn't loaded yet (e.g.
  // Genesis while the Hebrew OT is still queued, or switching to BSB / LXX):
  // fetch just that dataset, then render.
  const missing = _rhemaMissingViewFiles();
  if (missing.length) {
    const token = (renderRhemaVerse._waitToken = (renderRhemaVerse._waitToken || 0) + 1);
    const loading = document.getElementById('rhemaLoadingMsg');
    if (loading) { loading.textContent = 'Loading Rhēma data…'; loading.style.display = 'block'; }
    Promise.all(missing.map(_rhemaLoadDataFile)).then(() => {
      if (token !== renderRhemaVerse._waitToken) return;
      if (loading) loading.style.display = 'none';
      _syncRhemaEnglishAlias();
      renderRhemaVerse();
    }).catch(() => {
      if (loading) loading.textContent = 'Failed to load data. Check your connection.';
    });
    return;
  }
  closeRhemaSheet();
  closeRhemaSyntaxSheet();
  _bindRhemaBottomWave();
  _rhemaSyncReturnPill();
  if (typeof _rpSyncReader === 'function') _rpSyncReader();

  const display = document.getElementById('rhemaVerseDisplay');
  const EnglishDiv  = document.getElementById('rhemaEnglishDisplay');
  if (!display) return;
  const layer = getCurrentOriginalLanguageLayer();
  const isHebrew = layer === 'hebrew';
  display.classList.toggle('rhema-hebrew-layer', isHebrew);
  display.classList.toggle('rhema-lxx-layer', layer === 'lxx');

  // Intro mode: the book introduction renders as this book's "chapter zero"
  // page, right in the reading flow — swipe forward into chapter 1, swipe
  // back across into the previous book.
  if (_rhemaIntroMode) {
    const introHtml = _bookIntroPageHtml(_rhemaBook);
    if (introHtml) {
      display.classList.remove('greek-only', 'chapter-mode', 'rsx-chapter-mode');
      const showEnglishPane = _rhemaShowEnglish && EnglishDiv;
      if (showEnglishPane) {
        EnglishDiv.classList.add('rhema-english-reading');
        EnglishDiv.classList.remove('rhema-english-single');
        EnglishDiv.innerHTML = introHtml;
        display.innerHTML = '';
      } else {
        display.innerHTML = introHtml;
        if (EnglishDiv) EnglishDiv.innerHTML = '';
      }
      _syncRhemaChapterUi();
      updateRhemaVerseNav();
      initRhemaVerseSwipe();
      updateRhemaFlowToolbar();
      _rhemaSetChromeHidden?.(false);
      const body = document.querySelector('#rhemaModal .rhema-body');
      if (body) { body.scrollTop = 0; body._rhemaLastChromeScrollTop = 0; }
      return;
    }
    _rhemaIntroMode = false; // no intro data — fall through to the chapter
  }

  // API reader versions (NIV/NKJV/NASB): make sure this chapter's block is
  // downloaded. While it's in flight (or the quota is out) the local text shows
  // with a small banner; the resolved block re-renders this view automatically.
  const readerState = _rhemaEnsureReaderChapter();
  const readerBanner = !readerState ? '' :
    `<div class="rhema-reader-downloading">${readerState === 'limited'
      ? `${_rhemaReaderVersion()} can't load right now (${typeof _vsLimitLabel === 'function' ? _vsLimitLabel(_rhemaReaderVersion()) : 'monthly'} limit reached) — showing ${_rhemaEnglishLabel()}.`
      : readerState === 'scope'
        ? `${_rhemaReaderVersion()} covers the ${typeof _vsScopeLabel === 'function' ? _vsScopeLabel(_rhemaReaderVersion()) : ''} only — showing ${_rhemaEnglishLabel()} for this book.`
        : `${typeof VS_VERSION_INFO !== 'undefined' && VS_VERSION_INFO[_rhemaReaderVersion()]?.stream ? 'Loading' : 'Downloading'} ${_rhemaReaderVersion()}… showing ${_rhemaEnglishLabel()} until it lands.`}</div>`;

  _rhemaEnsureHebIL();
  _rhemaEnsureGreekIL();
  if (_rhemaFullChapter) {
    const chapterData = (_rhemaText()[_rhemaBook] || {})[_rhemaChapter] || {};
    const verseNums = Object.keys(chapterData).map(Number).sort((a, b) => a - b);
    const focusVerse = (_rhemaHighlightStrongs !== null || _rhemaVerseFocus) ? _rhemaVerse : null;

    display.classList.remove('greek-only');
    display.classList.toggle('chapter-mode', !_rhemaSyntaxMode);
    display.classList.toggle('rsx-chapter-mode', _rhemaSyntaxMode);
    // Old Testament: English numbering is the address. The English pane lists
    // the English verses; the Hebrew/Greek pane shows the original verses that
    // ARE this English chapter (maybe numbered elsewhere), each labeled with
    // its own number when it differs, plus a note explaining why.
    const isOT = isRhemaOTBook(_rhemaBook);
    const vmap = isOT ? _rhemaVersificationFor(_rhemaBook) : null;
    const origList = isOT ? _rhemaOrigChapterList(_rhemaBook, _rhemaChapter) : verseNums.map(v => [String(_rhemaChapter), String(v)]);
    // English verses only (none for a chapter just the original has, like
    // Psalm 151 — the English pane explains instead).
    const englishNums = isOT
      ? Object.keys((_rhemaEnglishData()?.[_rhemaBook] || {})[String(_rhemaChapter)] || {}).map(Number).filter(n => n > 0).sort((a, b) => a - b)
      : _rhemaNTEnglishVerseNums(_rhemaBook, _rhemaChapter, verseNums);
    const origNote = isOT ? _rhemaOrigNoteHtml(_rhemaBook, _rhemaChapter, origList, vmap) : '';
    const engNote = isOT ? _rhemaEngNoteHtml(_rhemaBook, _rhemaChapter, englishNums.length > 0, origList.length > 0) : '';
    const T = _rhemaText()[_rhemaBook] || {};
    const here = String(Number(_rhemaChapter));
    display.innerHTML = _rhemaLayerBadge() + origNote + origList.map(([oc, ov]) => {
      const words = (T[oc] || {})[ov] || [];
      const engRef = vmap?.o2e.get(`${oc}:${ov}`) || (oc === here ? `${oc}:${ov}` : '');
      const [ec, ev] = engRef.split(':');
      const isTitle = ev === 'title';
      const v = ec === here && ev && !isTitle ? ev : `${oc}:${ov}`;
      const label = isTitle ? 'Title' : (oc === here ? ov : `${oc}:${ov}`);
      const isTarget = v === focusVerse;
      const inner = _rhemaSyntaxMode
        ? (isHebrew ? _rhemaHebrewSentenceMap(_rhemaBook, oc, ov) : _renderSyntaxView(words, ov))
        : `<div class="rhema-chapter-word-grid${_rhemaGreekOnly ? ' greek-only' : ''}${isHebrew ? ' rhema-hebrew-layer' : ''}">${_renderVerseWords(words, ov, oc)}</div>`;
      return `<div class="rhema-chapter-block${isTarget ? ' rhema-chapter-block-target' : ''}" data-verse="${v}" data-ochapter="${oc}" data-overse="${ov}">` +
             `<div class="rhema-chapter-verse-label${label !== ov ? ' rhema-verse-label-other' : ''}">${label}</div>` + inner + `</div>`;
    }).join('');

    if (EnglishDiv) {
      EnglishDiv.classList.toggle('rhema-english-reading', !_rhemaSyntaxMode);
      EnglishDiv.classList.remove('rhema-english-single');
      EnglishDiv.innerHTML = _rhemaSyntaxMode ? '' :
        `<div class="rhema-english-chapter-title"><span class="rhema-chapter-title-text">${_escapeRhemaAttr(_rhemaBookName(_rhemaBook))} ${_escapeRhemaAttr(_rhemaChapter)}</span>${window.RhemaGlance && !window.RHEMA_MV_SLOT ? RhemaGlance.buttonHtml() : ''}</div>` +
        readerBanner + engNote +
        englishNums.reduce((html, vn) => {
          const v = String(vn);
          const engText = _rhemaReaderText(_rhemaBook, _rhemaChapter, v);
          // Translations legitimately omit certain verses (e.g. NIV drops
          // Matthew 17:21). Skip those entirely — YouVersion-style — instead of
          // leaving an empty "not included" placeholder that implies missing text.
          if (!engText) return html;
          const _vhl = _rhemaCurMarks()[_rhemaXrefKeyForVerse(_rhemaBook, _rhemaChapter, v)]?.color;
          return html +
            `<div class="rhema-chapter-block rhema-english-verse${v === focusVerse ? ' rhema-chapter-block-target' : ''}${_vhl ? ' rhema-verse-highlighted' : ''}" data-verse="${v}"${_vhl ? ` style="--rhema-hl:${_vhl}"` : ''} onclick="rhemaOpenVerseMenu('${v}', event)">` +
            `<sup class="rhema-english-vnum">${vn}</sup>${_renderRhemaEnglishText(engText, _rhemaBook, _rhemaChapter, v)}${_rhemaInlineNoteHtml(_rhemaBook, _rhemaChapter, v)}</div>`;
        }, '') +
        _rhemaReaderCopyrightHtml();
    }

    // Snapshot this rendered chapter so a future open can paint it instantly
    // from localStorage while the heavy data loads in the background.
    _rhemaCaptureChapterSnapshot();

    requestAnimationFrame(() => {
      const body = document.querySelector('#rhemaModal .rhema-body');
      if (!body) return;
      // Highlight/POS refreshes keep the reader exactly where it is instead of
      // jumping back to the top / focus verse.
      if (_rhemaPreserveScroll) {
        body._rhemaLastChromeScrollTop = body.scrollTop || 0;
        _rhemaSetChromeHidden?.(false);
        return;
      }
      // A background redraw after you've scrolled: stay where you are.
      if (keepPlace && _rhemaRestoreReadingPlace(body, keepPlace)) return;
      // A fresh chapter open starts at the top; only scroll when jumping to a
      // focused verse or resuming somewhere mid-chapter.
      if (!focusVerse && _rhemaVerse === String(verseNums[0])) {
        body.scrollTop = 0;
        body._rhemaLastChromeScrollTop = body.scrollTop || 0;
        _rhemaMarkPlaced(body);
        _rhemaSetChromeHidden?.(false);
        return;
      }
      const visibleDisplay = _rhemaShowEnglish && !_rhemaSyntaxMode && EnglishDiv ? EnglishDiv : display;
      const target = visibleDisplay.querySelector(`.rhema-chapter-block[data-verse="${_rhemaVerse}"]`);
      if (target) body.scrollTop = Math.max(0, _rhemaBlockScrollTop(body, target) - 12);
      body._rhemaLastChromeScrollTop = body.scrollTop || 0;
      _rhemaMarkPlaced(body);
      _rhemaSetChromeHidden?.(false);
    });
  } else {
    const [svOc, svOv] = _rhemaOrigRef(_rhemaBook, _rhemaChapter, _rhemaVerse);
    const words = ((_rhemaText()[_rhemaBook] || {})[svOc] || {})[svOv] || [];
    const svNote = isRhemaOTBook(_rhemaBook) && words.length > 0 && (svOc !== String(Number(_rhemaChapter)) || svOv !== String(Number(_rhemaVerse)))
      ? `<div class="rhema-versification-note"><span class="material-symbols-outlined" aria-hidden="true">swap_vert</span><div>In ${_rhemaOTLayer === 'lxx' ? 'the Septuagint' : 'the Hebrew'} this verse is <b>${_escapeRhemaAttr(_rhemaBookName(_rhemaBook))} ${svOc}:${svOv}</b>.</div></div>`
      : '';
    display.classList.remove('chapter-mode', 'rsx-chapter-mode');
    // Single English verse reads in the same Bible-app style as the full
    // chapter view — just one verse.
    EnglishDiv?.classList.toggle('rhema-english-reading', !_rhemaSyntaxMode);
    EnglishDiv?.classList.toggle('rhema-english-single', !_rhemaSyntaxMode);
    if (_rhemaSyntaxMode) {
      display.classList.remove('greek-only');
      if (_rhemaShowEnglish) {
        const engText = _rhemaReaderText(_rhemaBook, _rhemaChapter, _rhemaVerse);
        display.innerHTML = _renderEnglishSyntaxView(engText);
        _requestRhemaEnglishSyntaxRender();
      } else if (isRhemaOTBook(_rhemaBook) && getCurrentOriginalLanguageLayer() === 'hebrew') {
        display.innerHTML = _rhemaLayerBadge() + svNote + _rhemaHebrewSentenceMap(_rhemaBook, svOc, svOv);
      } else {
        display.innerHTML = _rhemaLayerBadge() + _renderSyntaxView(words, null);
      }
      if (EnglishDiv) EnglishDiv.innerHTML = '';
      requestAnimationFrame(() => _initDiagramScroll(display.querySelector('.rsx-diagram')));
    } else {
      display.classList.toggle('greek-only', _rhemaGreekOnly);
      display.innerHTML = _rhemaLayerBadge() + svNote + (words.length
        ? _renderVerseWords(words, svOv, svOc)
        : `<div class="rhema-versification-note"><span class="material-symbols-outlined" aria-hidden="true">swap_vert</span><div>This verse isn't in ${_rhemaOTLayer === 'lxx' && isRhemaOTBook(_rhemaBook) ? 'the Septuagint' : 'the original-language text'}.</div></div>`);
      if (EnglishDiv) {
        const engText = _rhemaReaderText(_rhemaBook, _rhemaChapter, _rhemaVerse);
        const _svhl = _rhemaCurMarks()[_rhemaXrefKeyForVerse(_rhemaBook, _rhemaChapter, _rhemaVerse)]?.color;
        EnglishDiv.innerHTML = readerBanner + (engText
          ? `<div class="rhema-chapter-block rhema-english-verse${_svhl ? ' rhema-verse-highlighted' : ''}" data-verse="${_rhemaVerse}"${_svhl ? ` style="--rhema-hl:${_svhl}"` : ''} onclick="rhemaOpenVerseMenu('${_rhemaVerse}', event)">` +
            `<sup class="rhema-english-vnum">${_rhemaVerse}</sup>` +
            _renderRhemaEnglishText(engText, _rhemaBook, _rhemaChapter, _rhemaVerse) +
            _rhemaInlineNoteHtml(_rhemaBook, _rhemaChapter, _rhemaVerse) + `</div>` +
            _rhemaReaderCopyrightHtml() +
            `<button class="rhema-full-chapter-back" onclick="rhemaBackToFullChapter()">Back to full chapter</button>`
          : `<em class="rhema-no-english">This verse is not included in the ${_rhemaReaderDisplayLabel()} translation.</em>`);
      }
    }
  }

  if (typeof _rpMarkReading === 'function') _rpMarkReading();
  _syncRhemaChapterUi();
  updateRhemaSwapVisibility();
  updateRhemaVerseNav();
  initRhemaVerseSwipe();
  updateHighlightToolbar();
  updateRhemaFlowToolbar();
  _syncToolWandIndicator();
  _saveRhemaPosition();
  if (_rhemaStudyId()) _initStudyLongPress();
  // Multi-verse selection: clear it if the chapter changed, then re-apply the
  // underline + floating arrow to the freshly rendered verses.
  if (_rhemaSelScope !== _rhemaSelScopeKey()) { _rhemaSel.clear(); _rhemaSelScope = _rhemaSelScopeKey(); }
  _rhemaSyncVerseSelectionUI();
}

// Top-most verse currently scrolled into view in a chapter display, so mode
// swaps can keep the reader's place instead of snapping back to verse 1.
function _rhemaChapterScrollVerse(displayEl) {
  const body = document.querySelector('#rhemaModal .rhema-body');
  if (!body || !displayEl) return null;
  const bodyTop = body.getBoundingClientRect().top;
  let current = null;
  for (const block of displayEl.querySelectorAll('.rhema-chapter-block')) {
    if (block.getBoundingClientRect().top - bodyTop <= 40) current = block;
    else break;
  }
  return current?.dataset?.verse || null;
}

function toggleRhemaEnglish() {
  _rhemaShowEnglish = !_rhemaShowEnglish;
  if (_rhemaFullChapter && !_rhemaSyntaxMode && !_rhemaVerseFocus) {
    // The display being swapped away from is the opposite of the new state
    const prev = document.getElementById(_rhemaShowEnglish ? 'rhemaVerseDisplay' : 'rhemaEnglishDisplay');
    const verse = _rhemaChapterScrollVerse(prev);
    if (verse) { _rhemaVerse = verse; syncRhemaPicker(); }
  }
  renderRhemaVerse();
  _requestRhemaEnglishHighlightRender();
  _requestRhemaFlowRender();
  closeRhemaSheet();
}

// The old MSB<->BSB toggle now opens the full version picker.
function toggleRhemaEnglishVersion() { openRhemaVersionPicker(); }

let _rhemaVerSheetTab = 'main'; // 'main' | 'more' | 'study'

// ── Version picker ──────────────────────────────────────────────────────────
// Picture header, Versions / More / Study tabs, and one card per version: a
// badge with its abbreviation, the full name, a line saying where it reads
// from (built in, saved on the phone, online, downloading…), and on the right
// the current-version check or the download control. Downloads run through
// the queue in verse-structure.js, which finishes the whole version on its own
// and reports progress with 'vs-bulk' events that repaint the card live.
const _rhemaVpIc = (n) => `<span class="material-symbols-outlined">${n}</span>`;

function _rhemaVpInfo(code) {
  const v = typeof VS_VERSION_INFO !== 'undefined' ? VS_VERSION_INFO[code] : null;
  const limited = typeof _vsIsApiLimited === 'function' && _vsIsApiLimited();
  const dis = !!v && !v.local && (typeof _vsTransLimited === 'function' ? _vsTransLimited(code) : limited);
  const stats = v && !v.local && !v.stream && typeof _vsVersionCacheStats === 'function' ? _vsVersionCacheStats(code) : null;
  const state = typeof _vsBulkState === 'function' ? _vsBulkState(code) : '';
  const pct = stats && stats.total ? Math.floor(stats.cached / stats.total * 100) : 0;
  const saved = !!stats && stats.total > 0 && stats.cached >= stats.total;
  return { v, dis, stats, state, pct, saved };
}

function _rhemaVpStatusHtml(code) {
  const { v, dis, state, pct, saved } = _rhemaVpInfo(code);
  if (!v) return '';
  const tags = (v.study ? '<em class="rhema-vp-chip">Study</em>' : '') +
    (v.scope ? `<em class="rhema-vp-chip">${v.scope === 'nt' ? 'NT only' : 'OT only'}</em>` : '');
  let line;
  if (v.local) line = `${_rhemaVpIc('smartphone')}Built in`;
  else if (dis) line = `${_rhemaVpIc('block')}Unavailable right now`;
  else if (v.stream) line = `${_rhemaVpIc('cloud')}Reads online only`;
  else if (saved) line = `${_rhemaVpIc('offline_pin')}Saved on your phone`;
  else if (state === 'downloading') line = `${_rhemaVpIc('downloading')}Downloading… ${pct}%`;
  else if (state === 'queued') line = `${_rhemaVpIc('schedule')}Waiting to download`;
  else line = `${_rhemaVpIc('cloud')}Reads online${pct ? ` · ${pct}% saved` : ''} · tap ↓ to save`;
  return `<span class="rhema-vp-status">${line}</span>${tags}`;
}

// The version being read keeps its download control next to its check, so it
// can be saved to the phone without switching away from it first.
function _rhemaVpRightHtml(code, cur) {
  const { v, dis, state, pct, saved } = _rhemaVpInfo(code);
  if (!v) return '';
  const isCur = code === cur;
  const check = isCur ? `<span class="rhema-vp-ok">${_rhemaVpIc('check')}</span>` : '';
  if (v.local || v.stream || dis) return check;
  if (saved) return check || `<span class="rhema-vp-saved" title="Saved on this device">${_rhemaVpIc('offline_pin')}</span>`;
  if (state === 'downloading' || state === 'queued') {
    const C = 94.25; // 2πr, r = 15
    const off = C * (1 - (state === 'queued' ? 0 : pct / 100));
    return `<span class="rhema-vp-ring${state === 'queued' ? ' queued' : ''}" title="${state === 'queued' ? 'Waiting to download' : 'Downloading'}">
      <svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="trk"/><circle cx="18" cy="18" r="15" class="bar" style="stroke-dasharray:${C};stroke-dashoffset:${off.toFixed(1)}"/></svg>
      <span class="rhema-vp-ring-txt">${state === 'queued' ? _rhemaVpIc('schedule') : pct}</span></span>${check}`;
  }
  return `<span class="rhema-vp-dl" role="button" aria-label="Download ${code} to this phone" title="Download the whole version to this phone"
    onclick="event.stopPropagation(); rhemaDownloadWholeVersion('${code}')">${_rhemaVpIc('download')}</span>${check}`;
}

function _rhemaVersionOptHtml(v, cur) {
  const { dis } = _rhemaVpInfo(v.code);
  const long = v.code.length > 4 ? ' long' : '';
  return `<button class="rhema-vp-row${v.code === cur ? ' cur' : ''}" data-code="${v.code}" ${dis ? 'disabled' : ''} onclick="rhemaPickReaderVersion('${v.code}')">
    <span class="rhema-vp-badge${long}">${v.code}</span>
    <span class="rhema-vp-nm"><b>${v.name}</b><small class="rhema-vp-line">${_rhemaVpStatusHtml(v.code)}</small></span>
    <span class="rhema-vp-right">${_rhemaVpRightHtml(v.code, cur)}</span>
  </button>`;
}

// Repaint one card's status and right side (download progress, done, queued).
function _rhemaVpRepaint(code) {
  const row = document.querySelector(`#rhemaVersionSheet .rhema-vp-row[data-code="${code}"]`);
  if (!row) return;
  const cur = _rhemaReaderVersion();
  const line = row.querySelector('.rhema-vp-line');
  const right = row.querySelector('.rhema-vp-right');
  if (line) line.innerHTML = _rhemaVpStatusHtml(code);
  if (right) right.innerHTML = _rhemaVpRightHtml(code, cur);
}

if (typeof window !== 'undefined' && !window._rhemaVpBulkListener) {
  window._rhemaVpBulkListener = true;
  window.addEventListener('vs-bulk', (e) => {
    const { code, state } = e.detail || {};
    if (!code) return;
    _rhemaVpRepaint(code);
    if (typeof _showStudyToast !== 'function') return;
    if (state === 'done') _showStudyToast(`${code} is fully saved on this phone`);
    else if (state === 'failed') _showStudyToast(`${code} couldn’t finish downloading. Check your connection and tap ↓ to try again.`);
    else if (state === 'limited') _showStudyToast(`Downloads are paused until the version limit resets. ${code} will finish then.`);
  });
}

function rhemaDownloadWholeVersion(code) {
  if (typeof _vsQueueWholeVersion !== 'function') return;
  if (typeof _vsTransLimited === 'function' && _vsTransLimited(code)) return;
  const busy = typeof _vsBulkTrans !== 'undefined' && _vsBulkTrans && _vsBulkTrans !== code;
  _vsQueueWholeVersion(code);
  _rhemaVpRepaint(code);
  if (typeof _showStudyToast === 'function') {
    _showStudyToast(busy ? `${code} will download next` : `Downloading ${code}. You can keep using the app.`);
  }
}

function _rhemaVpList(tab) {
  const all = typeof VS_VERSIONS !== 'undefined' ? VS_VERSIONS : [];
  if (tab === 'study') return all.filter(v => v.study);
  return all.filter(v => !!v.more === (tab === 'more'));
}

function openRhemaVersionPicker(tab) {
  closeRhemaSheet?.();
  const cur = _rhemaReaderVersion();
  if (tab === 'main' || tab === 'more' || tab === 'study') _rhemaVerSheetTab = tab;
  else _rhemaVerSheetTab = (typeof VS_VERSION_INFO !== 'undefined' && VS_VERSION_INFO[cur]?.more) ? 'more' : 'main';
  let sheet = document.getElementById('rhemaVersionSheet');
  const fresh = !sheet;
  if (!sheet) {
    sheet = document.createElement('div');
    sheet.id = 'rhemaVersionSheet';
    sheet.className = 'rhema-cmp-ver-sheet';
    sheet.addEventListener('click', (e) => { if (e.target === sheet) closeRhemaVersionPicker(); });
    document.body.appendChild(sheet);
  }
  const tabBtn = (t, icon, label) => `<button type="button" role="tab" aria-selected="${_rhemaVerSheetTab === t}" class="rhema-vp-tab${_rhemaVerSheetTab === t ? ' active' : ''}" onclick="openRhemaVersionPicker('${t}')">${_rhemaVpIc(icon)}${label}</button>`;
  const list = _rhemaVpList(_rhemaVerSheetTab);
  const card = sheet.querySelector('.rhema-vp-card');
  const body = `<div class="rhema-vp-tabs" role="tablist">${tabBtn('main', 'menu_book', 'Versions')}${tabBtn('more', 'library_books', 'More')}${tabBtn('study', 'school', 'Study')}</div>
    <div class="rhema-vp-list">${list.map(v => _rhemaVersionOptHtml(v, cur)).join('')}</div>`;
  if (card) {
    // Switching tabs: keep the header, swap the tabs and list.
    card.querySelector('.rhema-vp-body').innerHTML = body;
  } else {
    sheet.innerHTML = `<div class="rhema-cmp-ver-card rhema-vp-card" onclick="event.stopPropagation()">
      <div class="rhema-vp-hero">
        <img alt="" aria-hidden="true" class="rhema-vp-hero-img" decoding="async" src="assets/reader/version-picker-hero.webp">
        <span class="rhema-vp-handle"></span>
        <div class="rhema-vp-hero-text">${_rhemaVpIc('auto_stories')}<div class="rhema-vp-hero-words"><span class="rhema-vp-title">Versions</span><span class="rhema-vp-sub">Choose how you<br>read Scripture</span></div></div>
      </div>
      <div class="rhema-vp-body">${body}</div>
    </div>`;
    _rhemaVpInitSwipe(sheet);
  }
  if (fresh) void sheet.offsetHeight;
  requestAnimationFrame(() => sheet.classList.add('open'));
  // The current version's card in view when the list is long.
  requestAnimationFrame(() => {
    const listEl = sheet.querySelector('.rhema-vp-list');
    const curRow = listEl?.querySelector('.rhema-vp-row.cur');
    if (listEl) listEl.scrollTop = curRow ? Math.max(0, curRow.offsetTop - 8) : 0;
  });
}

// Swipe the picture header down to close (there is no X).
function _rhemaVpInitSwipe(sheet) {
  const hero = sheet.querySelector('.rhema-vp-hero');
  const card = sheet.querySelector('.rhema-vp-card');
  if (!hero || !card) return;
  let y0 = 0, dy = 0, on = false;
  hero.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; dy = 0; on = true; card.style.transition = 'none'; }, { passive: true });
  hero.addEventListener('touchmove', (e) => {
    if (!on) return;
    dy = e.touches[0].clientY - y0;
    if (dy > 0) { e.preventDefault(); card.style.transform = `translateY(${dy}px)`; }
  }, { passive: false });
  hero.addEventListener('touchend', () => {
    if (!on) return;
    on = false;
    card.style.transition = '';
    card.style.transform = '';
    if (dy > 80) closeRhemaVersionPicker();
  });
}
function closeRhemaVersionPicker() {
  document.getElementById('rhemaVersionSheet')?.classList.remove('open');
}
function rhemaPickReaderVersion(v) {
  try { localStorage.setItem('rhemaReaderVersion', v); } catch {}
  if (v === 'MSB' || v === 'BSB') {
    _rhemaEnglishMode = v;
    localStorage.setItem('rhemaEnglishVersion', v);
    _syncRhemaEnglishAlias();
  }
  closeRhemaVersionPicker();
  _syncRhemaChapterUi();
  _rhemaFlowCache.clear();
  renderRhemaVerse();
  updateRhemaSwapVisibility();
  _requestRhemaEnglishHighlightRender();
  _requestRhemaFlowRender();
}

function toggleRhemaMode() {
  _rhemaGreekOnly = !_rhemaGreekOnly;
  _syncWheelBtn('greek-only', _rhemaGreekOnly);
  _syncToolWandIndicator();
  renderRhemaVerse();
}

function toggleRhemaTextMode() {
  if (!isRhemaNTBook(_rhemaBook)) {
    showRhemaVariant('Text Mode', 'Critical/Majority applies to New Testament Greek. Old Testament uses Hebrew, with LXX available as its own toolbar layer.');
    closeRhemaWheel();
    return;
  }
  if (!window.RhemaCriticalNT?.text || !RHEMA_NT_BOOK_ORDER.includes(_rhemaBook)) {
    showRhemaVariant('Text Mode', 'Critical/Majority applies to New Testament Greek. Old Testament uses Hebrew, with LXX available as its own toolbar layer.');
    closeRhemaWheel();
    return;
  }
  _rhemaTextMode = _rhemaTextMode === 'critical' ? 'majority' : 'critical';
  localStorage.setItem('rhemaTextMode', _rhemaTextMode);
  _syncRhemaEnglishAlias();
  _syncRhemaTextModeBtn();
  _syncToolWandIndicator();
  _rhemaFlowCache.clear();
  renderRhemaVerse();
  closeRhemaWheel();
}
