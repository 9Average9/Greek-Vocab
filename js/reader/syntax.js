// Reader: the syntax analyzer and syntax tree.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Syntax Analyzer ───────────────────────────────────────────────────────────

function _sxPos(morph) {
  if (!morph) return 'UNK';
  const p = morph.split('-')[0];
  if (p === 'T') return 'ART';
  if (p === 'N' || p === 'RI') return 'NOUN';
  if (p === 'V') return 'VERB';
  if (p === 'A') return 'ADJ';
  if (['P','R','C','D','F','I','K','Q','X'].includes(p)) return 'PRON';
  if (p === 'PREP') return 'PREP';
  if (p === 'CONJ') return 'CONJ';
  if (p === 'ADV') return 'ADV';
  if (p === 'COND') return 'COND';
  return 'PART';
}

function _sxCNG(morph) {
  if (!morph) return null;
  for (const seg of morph.split('-').slice(1)) {
    if (/^[NGDAV][SP][MFN]$/.test(seg)) return { case: seg[0], number: seg[1], gender: seg[2] };
    if (/^[NGDAV][SP]$/.test(seg))       return { case: seg[0], number: seg[1], gender: null };
    if (/^\d[NGDAV][SP]$/.test(seg))     return { case: seg[1], number: seg[2], gender: null };
  }
  return null;
}

function _sxVerbType(morph) {
  if (!morph || !morph.startsWith('V-')) return null;
  const form = (morph.split('-')[1] || '').replace(/^2/, '');
  const m = form[form.length - 1];
  if (m === 'P') return 'participle';
  if (m === 'N') return 'infinitive';
  return 'finite';
}

function _sxVerbPerson(morph) {
  if (!morph || !morph.startsWith('V-')) return null;
  const m = (morph.split('-')[2] || '').match(/^([123])/);
  return m ? parseInt(m[1]) : null;
}

// Simple English morphology helpers for verb gloss display

// Irregular verb tables for common NT vocabulary
const _IRREG_PAST_PART = {
  arise:'arisen',bear:'borne',beat:'beaten',become:'become',beget:'begotten',begin:'begun',
  bind:'bound',blow:'blown',bring:'brought',build:'built',burst:'burst',
  buy:'bought',cast:'cast',catch:'caught',choose:'chosen',come:'come',
  cut:'cut',dig:'dug',do:'done',draw:'drawn',drink:'drunk',drive:'driven',
  eat:'eaten',fall:'fallen',feed:'fed',feel:'felt',find:'found',flee:'fled',
  fly:'flown',forbid:'forbidden',forget:'forgotten',forgive:'forgiven',
  get:'gotten',give:'given',go:'gone',grow:'grown',hang:'hung',have:'had',
  hear:'heard',hide:'hidden',hit:'hit',hold:'held',hurt:'hurt',keep:'kept',
  know:'known',lay:'laid',lead:'led',leave:'left',let:'let',light:'lit',
  lose:'lost',make:'made',mean:'meant',meet:'met',overcome:'overcome',
  pay:'paid',put:'put',read:'read',ride:'ridden',rise:'risen',run:'run',
  say:'said',see:'seen',seek:'sought',sell:'sold',send:'sent',set:'set',
  shake:'shaken',shine:'shone',show:'shown',shut:'shut',sit:'sat',sleep:'slept',forsake:'forsaken',
  sow:'sown',speak:'spoken',spend:'spent',spread:'spread',spring:'sprung',
  stand:'stood',steal:'stolen',strike:'struck',swear:'sworn',swim:'swum',
  take:'taken',teach:'taught',tell:'told',think:'thought',throw:'thrown',
  understand:'understood',wake:'woken',weep:'wept',win:'won',write:'written',
  withdraw:'withdrawn',tear:'torn',hew:'hewn',
};
const _IRREG_SIMPLE_PAST = {
  arise:'arose',bear:'bore',beat:'beat',become:'became',beget:'begot',begin:'began',
  bind:'bound',blow:'blew',bring:'brought',build:'built',burst:'burst',
  buy:'bought',cast:'cast',catch:'caught',choose:'chose',come:'came',
  cut:'cut',dig:'dug',do:'did',draw:'drew',drink:'drank',drive:'drove',
  eat:'ate',fall:'fell',feed:'fed',feel:'felt',find:'found',flee:'fled',
  fly:'flew',forbid:'forbade',forget:'forgot',forgive:'forgave',
  get:'got',give:'gave',go:'went',grow:'grew',hang:'hung',have:'had',
  hear:'heard',hide:'hid',hit:'hit',hold:'held',hurt:'hurt',keep:'kept',
  know:'knew',lay:'laid',lead:'led',leave:'left',let:'let',light:'lit',
  lose:'lost',make:'made',mean:'meant',meet:'met',overcome:'overcame',
  pay:'paid',put:'put',read:'read',ride:'rode',rise:'rose',run:'ran',
  say:'said',see:'saw',seek:'sought',sell:'sold',send:'sent',set:'set',
  shake:'shook',shine:'shone',show:'showed',shut:'shut',sit:'sat',sleep:'slept',forsake:'forsook',
  sow:'sowed',speak:'spoke',spend:'spent',spread:'spread',spring:'sprang',
  stand:'stood',steal:'stole',strike:'struck',swear:'swore',swim:'swam',
  take:'took',teach:'taught',tell:'told',think:'thought',throw:'threw',
  understand:'understood',wake:'woke',weep:'wept',win:'won',write:'wrote',
  withdraw:'withdrew',tear:'tore',
};

// Pluralise an English noun brief (e.g. "a word" → "words", "sin" → "sins").
const _PASSIVE_PARTICIPLE_PHRASES = {
  'come to know': 'known',
  'learn': 'learned',
  'realize': 'realized',
  'make clear': 'made clear',
  'make visible': 'made visible',
  'make manifest': 'made manifest',
  'make sufficient': 'made sufficient',
  'make to live': 'made alive',
  'put to death': 'put to death',
  'bring to an end': 'brought to an end',
  'bring to naught': 'brought to nothing',
  'strip off': 'removed',
  'cast off': 'removed',
  'change the form': 'transformed',
};

function _engPlural(base) {
  // Strip leading indefinite / definite article, then pluralise the head noun
  // (the last word), so "little child" → "little children", not "little childs".
  const stripped = base.replace(/^(?:a |an |the )/i, '');
  const parts = stripped.split(' ');
  const word = parts[parts.length - 1];
  const low = word.toLowerCase();
  const IRREG = { man: 'men', woman: 'women', child: 'children', foot: 'feet', tooth: 'teeth', ox: 'oxen' };
  let pl;
  if (IRREG[low]) pl = IRREG[low];
  else if (/(?:s|sh|ch|x|z)$/i.test(word)) pl = word + 'es';
  else if (/[^aeiou]y$/i.test(word)) pl = word.slice(0, -1) + 'ies';
  else if (/fe$/i.test(word)) pl = word.slice(0, -2) + 'ves'; // life→lives, wife→wives
  else if (/lf$/i.test(word)) pl = word.slice(0, -1) + 'ves'; // half→halves
  else pl = word + 's';
  parts[parts.length - 1] = pl;
  return parts.join(' ');
}

// Single-syllable guard: consonant doubling only applies to 1-syllable words
// (e.g. run→running, stop→stopped) not multi-syllable (enter→entering, suffer→suffered)
// Two-syllable verbs stressed on the end double the last letter (prefer →
// preferred, occur → occurred, commit → committed); offer, suffer, differ,
// limit, vomit are stressed first and don't (offered, limited).
const _ENG_DOUBLE_FINAL = /^(?:(?:re|pre|con|in|trans|de)fer|(?:oc|in|re|con)cur|(?:com|sub|per|o|ad|e|re|trans)mit)$/i;
function _isSingleSyllable(w) {
  return (w.toLowerCase().match(/[aeiou]+/g) || []).length === 1;
}
function _engIng(v) {
  if (!v) return v;
  // Conjugate the FIRST word of a phrase ("make a sound" → "making a sound"),
  // not the whole string ("make a sounding"). "am/be" → "being".
  const words = String(v).split(' ');
  let w = words[0];
  const lw = w.toLowerCase();
  if (lw === 'am' || lw === 'is' || lw === 'are' || lw === 'be') w = 'being';
  else if (/ie$/.test(w)) w = w.slice(0, -2) + 'ying';                  // lie→lying, die→dying
  else if (_ENG_DOUBLE_FINAL.test(w)) w = w + w.slice(-1) + 'ing';      // transfer→transferring (not offer→offering)
  else if (/[^aeiou]e$/.test(w)) w = w.slice(0, -1) + 'ing';            // love→loving
  else if (_isSingleSyllable(w) && /[^aeiou][aeiou][^aeiouwxy]$/.test(w)) w = w + w.slice(-1) + 'ing'; // run→running
  else w = w + 'ing';
  words[0] = w;
  return words.join(' ');
}
// Past participle (used with "have" / "be"): known, seen, given, remembered
function _engPast(v) {
  if (!v) return v;
  const words = v.split(' ');
  const key = words[0].toLowerCase();
  if (_IRREG_PAST_PART[key]) { words[0] = _IRREG_PAST_PART[key]; return words.join(' '); }
  const w = words[0];
  if (_ENG_DOUBLE_FINAL.test(w)) words[0] = w + w.slice(-1) + 'ed';     // transfer→transferred (not offer→offered)
  else if (/e$/.test(w)) words[0] = w + 'd';
  else if (/[^aeiou]y$/.test(w)) words[0] = w.slice(0, -1) + 'ied';
  else if (_isSingleSyllable(w) && /[^aeiou][aeiou][^aeiouwxy]$/.test(w)) words[0] = w + w.slice(-1) + 'ed';
  else words[0] = w + 'ed';
  return words.join(' ');
}

function _engPassiveParticiple(v) {
  if (!v) return v;
  const normalized = String(v).trim().toLowerCase();
  if (_PASSIVE_PARTICIPLE_PHRASES[normalized]) return _PASSIVE_PARTICIPLE_PHRASES[normalized];
  return _engPast(v);
}

// Simple past tense (used for aorist): knew, saw, gave, remembered
function _engSimplePast(v) {
  if (!v) return v;
  const words = v.split(' ');
  const key = words[0].toLowerCase();
  if (_IRREG_SIMPLE_PAST[key]) { words[0] = _IRREG_SIMPLE_PAST[key]; return words.join(' '); }
  return _engPast(v); // regular verbs are the same
}
function _eng3sg(v) {
  if (!v) return v;
  if (/(?:s|sh|ch|x|z)$/.test(v)) return v + 'es';
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
  return v + 's';
}

function _rhemaVerbBaseInfo(brief) {
  let base = (brief || '').split(',')[0].split(';')[0].trim().replace(/^I\s+/i, '').trim();
  base = base
    .replace(/^[xX]\s+/, '')
    .replace(/^[-–—+*]+\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Impersonal / fixed-subject phrases ("it is necessary", "there is") keep their
  // own subject and copula; conjugate the copula by tense, not the leading pronoun.
  const cop = base.match(/^((?:it|there|he|she|they|we|you)\b)\s+(?:is|are|was|were)\b\s*(.*)$/i);
  if (cop) return { base, kind: 'copula', leadSubj: cop[1].toLowerCase(), complement: cop[2].trim() };
  const being = base.match(/^(?:am|is|are|was|were|be|being|been)\s+(.+)$/i);
  if (being?.[1]) return { base, kind: 'being', complement: being[1].trim() };
  return { base, kind: 'action', complement: '' };
}

function _sxVerbGloss(morph, brief) {
  const g = _sxVerbGlossRaw(morph, brief);
  // 3rd-person-singular "he / she" is a gender guess that reads wrong for abstract
  // subjects (love, faith…); drop it so the gloss is the clean verb: "is kind",
  // "seeks", "endures", "has been written". 1st/2nd person ("I", "you") stay.
  return /^3S/.test(String(morph).split('-')[2] || '') ? g.replace(/^he \/ she /, '') : g;
}

function _sxVerbGlossRaw(morph, brief) {
  const baseInfo = _rhemaVerbBaseInfo(brief);
  const base = baseInfo.base;
  if (!base) return '';
  if (!morph || !morph.startsWith('V-')) return base;

  const parts   = morph.split('-');
  const form    = (parts[1] || '').replace(/^2/, ''); // strip 2nd-aorist/perfect prefix
  const persNum = parts[2] || '';
  let   tense   = form[0] || '';  // P=present I=imperfect F=future A=aorist R/X=perfect L/Y=pluperfect
  if (tense === 'R') tense = 'X';        // this dataset tags perfect as R…
  else if (tense === 'L') tense = 'Y';   // …and pluperfect as L
  const voice   = form[1] || '';  // A=active M=middle P=passive D/O/Q=deponent
  const mood    = form.slice(2);  // I=indicative S=subjunctive O=optative M=imperative N=infinitive P=participle

  const BE_PRES = { '1S':'am','2S':'are','3S':'is','1P':'are','2P':'are','3P':'are' };
  const BE_PAST = { '1S':'was','2S':'were','3S':'was','1P':'were','2P':'were','3P':'were' };

  if (baseInfo.kind === 'copula') {
    const ls = baseInfo.leadSubj, comp = baseInfo.complement;
    const join = (...xs) => xs.filter(Boolean).join(' ');
    if (mood === 'N') return join('to be', comp);
    if (mood === 'S' || mood === 'O') return join(ls, 'might be', comp);
    switch (tense) {
      case 'I': case 'A': return join(ls, 'was', comp);
      case 'F': return join(ls, 'will be', comp);
      case 'X': return join(ls, 'has been', comp);
      case 'Y': return join(ls, 'had been', comp);
      default:  return join(ls, 'is', comp);
    }
  }

  if (baseInfo.kind === 'being') {
    const comp = baseInfo.complement;
    if (mood === 'N') return `to be ${comp}`;
    if (mood === 'P') return (tense === 'A' || tense === 'X' || tense === 'Y')
      ? `having been ${comp}`
      : `being ${comp}`;

    const pn = persNum.match(/^([123])([SP])/);
    if (!pn) return `be ${comp}`;
    const [, pers, num] = pn;
    const SUBJ = { '1S':'I','2S':'you','3S':'he / she','1P':'we','2P':'you all','3P':'they' };
    const subj = SUBJ[`${pers}${num}`] || '';
    const pnKey = `${pers}${num}`;
    if (mood === 'M') return `be ${comp}!`;
    if (mood === 'S' || mood === 'O') return `${subj} might be ${comp}`;
    switch (tense) {
      case 'P': return `${subj} ${BE_PRES[pnKey] || 'are'} ${comp}`;
      case 'I': return `${subj} ${BE_PAST[pnKey] || 'were'} ${comp}`;
      case 'F': return `${subj} will be ${comp}`;
      case 'A': return `${subj} ${BE_PAST[pnKey] || 'were'} ${comp}`;
      case 'X': return `${subj} ${num==='S'&&pers==='3'?'has':'have'} been ${comp}`;
      case 'Y': return `${subj} had been ${comp}`;
      default:  return `${subj} be ${comp}`;
    }
  }

  // ── Infinitive ────────────────────────────────────────────────────────────────
  if (mood === 'N') return voice === 'P' ? `to be ${_engPassiveParticiple(base)}` : `to ${base}`;

  // ── Participle ────────────────────────────────────────────────────────────────
  if (mood === 'P') {
    if (voice === 'P') {
      const pp = _engPassiveParticiple(base);
      if (tense === 'P' || tense === 'I') return `being ${pp}`;
      return pp;
    }
    return (tense === 'A' || tense === 'X' || tense === 'Y')
      ? `having ${_engPast(base)}`
      : _engIng(base);
  }

  // ── Finite forms: resolve subject ─────────────────────────────────────────────
  const pn = persNum.match(/^([123])([SP])/);
  if (!pn) return base;
  const [, pers, num] = pn;
  const SUBJ  = { '1S':'I','2S':'you','3S':'he / she','1P':'we','2P':'you all','3P':'they' };
  const subj  = SUBJ[`${pers}${num}`] || '';
  const pnKey = `${pers}${num}`;

  // ── Passive voice ─────────────────────────────────────────────────────────────
  if (voice === 'P') {
    const pp = _engPassiveParticiple(base); // past participle: "remembered", "known"
    if (mood === 'M') return `be ${pp}!`;
    if (mood === 'S' || mood === 'O') return `${subj} might be ${pp}`;
    switch (tense) {
      case 'P': return `${subj} ${BE_PRES[pnKey] || 'are'} ${pp}`;           // they are remembered
      case 'I': return `${subj} ${BE_PAST[pnKey] || 'were'} being ${pp}`;    // they were being remembered
      case 'F': return `${subj} will be ${pp}`;                               // they will be remembered
      case 'A': return `${subj} ${BE_PAST[pnKey] || 'were'} ${pp}`;          // they were remembered
      case 'X': return `${subj} ${num==='S'&&pers==='3'?'has':'have'} been ${pp}`; // they have been remembered
      case 'Y': return `${subj} had been ${pp}`;                              // they had been remembered
      default:  return `${subj} be ${pp}`;
    }
  }

  // ── Active / middle / deponent ─────────────────────────────────────────────────
  const isBe = (base === 'am' || base === 'be');

  if (isBe) {
    if (mood === 'M') return 'be!';
    if (mood === 'S' || mood === 'O') return `${subj} might be`;
    switch (tense) {
      case 'P': return `${subj} ${BE_PRES[pnKey] || 'are'}`;
      case 'I': return `${subj} ${BE_PAST[pnKey] || 'were'}`;
      case 'F': return `${subj} will be`;
      case 'A': return `${subj} ${BE_PAST[pnKey] || 'were'}`;
      case 'X': return `${subj} ${num==='S'&&pers==='3'?'has':'have'} been`;
      case 'Y': return `${subj} had been`;
      default:  return `${subj} be`;
    }
  }

  if (mood === 'M') return /[!?.]$/.test(base) ? base : `${base}!`;
  if (mood === 'S' || mood === 'O') return `${subj} might ${base}`;

  // Impersonal / pronoun-led phrases ("it is necessary") must not be 3sg-conjugated
  // on their leading pronoun ("its is necessary").
  const _PRON_LEAD = /^(?:it|he|she|they|we|you|i|there|this|that)\b/i;
  switch (tense) {
    case 'P': { // present: "they remember" / "he remembers"
      const conj = (pers === '3' && num === 'S' && !_PRON_LEAD.test(base))
        ? _eng3sg(base.split(' ')[0]) + (base.includes(' ') ? base.slice(base.indexOf(' ')) : '')
        : base;
      return `${subj} ${conj}`;
    }
    case 'I': { // imperfect: "they were remembering"
      const was = BE_PAST[pnKey] || 'were';
      return `${subj} ${was} ${_engIng(base)}`;
    }
    case 'F': return `${subj} will ${base}`;                                   // future
    case 'A': return `${subj} ${_engSimplePast(base)}`;                        // aorist: "they remembered"
    case 'X': {                                                                 // perfect: "they have remembered"
      const hv = (pers === '3' && num === 'S') ? 'has' : 'have';
      return `${subj} ${hv} ${_engPast(base)}`;
    }
    case 'Y': return `${subj} had ${_engPast(base)}`;                          // pluperfect
    default:  return `${subj} ${base}`;
  }
}

// Case-inflected English gloss for nouns, pronouns, adjectives, and other declinable words.
// Returns a preposition-prefixed gloss (e.g. "of God", "to/for God") based on the Greek case.
// Already-graded or non-gradable English glosses must not be re-graded
// ("least" → "leastest", "first-born" → "most first-born").
const _ENG_NOGRADE = new Set(['more','most','less','only','own','whole','same','such','very','mere','sole','main','chief','former','latter','elder','eldest','foremost','utmost','inner','outer','upper','lower']);
function _engComparative(base = '', sup = false) {
  const IRR = {
    good:['better','best'], well:['better','best'], bad:['worse','worst'],
    great:['greater','greatest'], large:['greater','greatest'], much:['more','most'],
    many:['more','most'], little:['less','least'], far:['further','furthest'],
  };
  const words = String(base).trim().split(' ');
  const w0 = words[0].toLowerCase();
  if (IRR[w0]) { words[0] = IRR[w0][sup ? 1 : 0]; return words.join(' '); }
  // Leave multi-word/hyphenated, already-graded (-er/-st), or known non-gradable glosses alone.
  if (words.length > 1 || /-/.test(base) || /(?:er|st)$/.test(w0) || _ENG_NOGRADE.has(w0)) return base;
  if (/[^aeiou]y$/.test(w0)) { words[0] = sup ? w0.slice(0, -1) + 'iest' : w0.slice(0, -1) + 'ier'; return words.join(' '); }
  if (w0.length <= 7) { const stem = /e$/.test(w0) ? w0.slice(0, -1) : w0; words[0] = sup ? stem + 'est' : stem + 'er'; return words.join(' '); }
  return (sup ? 'most ' : 'more ') + base;
}

function _nounGloss(morph, brief) {
  const base = (brief || '').split(',')[0].split(';')[0].trim();
  if (!base || !morph) return base;
  const segs = morph.split('-');
  const posRaw = segs[0];
  if (posRaw === 'T') return base;  // article — "the" needs no case prefix
  const cng = segs[1] || '';
  if (!cng) return base;
  if (cng === 'PRI' || cng === 'NUI' || cng === 'LI' || cng === 'OI') return base;
  let caseCode;
  if (posRaw === 'P') {
    caseCode = (cng[0] === '1' || cng[0] === '2') ? cng[1] : cng[0];
  } else if (posRaw === 'F') {
    caseCode = cng[1];
  } else if (posRaw === 'S') {
    caseCode = cng[2];
  } else {
    caseCode = cng[0];
  }
  const pronoun = _rhemaPronounGloss(posRaw, cng, base, caseCode);
  if (pronoun) return pronoun;
  if (posRaw === 'A') {            // adjective — render comparative (-C) / superlative (-S) degree
    if (segs[2] === 'C') return _engComparative(base, false);
    if (segs[2] === 'S') return _engComparative(base, true);
    return base;
  }
  if (posRaw === 'D') return cng[1] === 'P' ? (base === 'that' ? 'those' : 'these') : base;  // this→these
  if (posRaw === 'R' || posRaw === 'I' || posRaw === 'X') return base;
  if (posRaw === 'N') {
    const cleanBase = base.replace(/^(?:a |an |the )/i, '');
    if (cng[1] !== 'P') return cleanBase;
    // Pluralizing a descriptive phrase reads badly ("anything hidden" → "anything
    // hiddens"); prefer a single-word noun gloss from the brief when the lead is a phrase.
    let pl = cleanBase;
    if (/\s/.test(cleanBase)) {
      const single = String(brief || '').split(',')
        .map(s => s.trim().replace(/^(?:a |an |the )/i, '').trim())
        .find(p => p && !/\s/.test(p));
      if (single) pl = single;
    }
    return _engPlural(pl);
  }
  return base;
}

function _rhemaPronounGloss(posRaw, cng = '', base = '', caseCode = '') {
  if (posRaw === 'F') {
    const person = cng[0];
    const number = cng[2];
    if (person === '1') return number === 'P' ? 'ourselves' : 'myself';
    if (person === '2') return number === 'P' ? 'yourselves' : 'yourself';
    if (person === '3') {
      if (number === 'P') return 'themselves';
      const gender = cng[3];
      if (gender === 'F') return 'herself';
      if (gender === 'N') return 'itself';
      return 'himself';
    }
  }
  if (posRaw !== 'P') return '';
  const person = cng[0];
  const isFirstOrSecond = person === '1' || person === '2';
  const number = isFirstOrSecond ? cng[2] : cng[1];
  const gender = isFirstOrSecond ? '' : cng[2];
  if (person === '1') {
    if (number === 'P') return ({ N: 'we', G: 'our', D: 'to/for us', A: 'us' })[caseCode] || 'we';
    return ({ N: 'I', G: 'my', D: 'to/for me', A: 'me' })[caseCode] || 'I';
  }
  if (person === '2') {
    if (number === 'P') return ({ N: 'you all', G: 'your', D: 'to/for you', A: 'you' })[caseCode] || 'you all';
    return ({ N: 'you', G: 'your', D: 'to/for you', A: 'you' })[caseCode] || 'you';
  }
  const lower = base.toLowerCase();
  if (!/(?:he|him|she|her|it|they|them|self|you)/.test(lower)) return '';
  if (number === 'P') return ({ N: 'they', G: 'their', D: 'to/for them', A: 'them' })[caseCode] || 'they';
  if (gender === 'F') return ({ N: 'she', G: 'her', D: 'to/for her', A: 'her' })[caseCode] || 'she';
  if (gender === 'N') return ({ N: 'it', G: 'its', D: 'to/for it', A: 'it' })[caseCode] || 'it';
  return ({ N: 'he', G: 'his', D: 'to/for him', A: 'him' })[caseCode] || 'he';
}

const _SX_CLAUSE_TYPES = {
  2443:'purpose',  3704:'purpose',                             // ἵνα, ὅπως
  3754:'content',  5620:'result',
  1487:'conditional', 1437:'conditional',
  3739:'relative', 3748:'relative', 3699:'relative',           // ὅς, ὅστις, ὅπου
  3752:'temporal', 3753:'temporal', 2193:'temporal', 4250:'temporal', // ὅταν,ὅτε,ἕως,πρίν
  5613:'comparative', 2531:'comparative', 5618:'comparative',  // ὡς, καθώς, ὥσπερ
  2509:'comparative',                                          // καθάπερ
  1893:'causal',   1894:'causal',   1063:'explanatory',        // ἐπεί, ἐπειδή, γάρ
  3767:'inferential', 1352:'inferential', 3606:'inferential', 686:'inferential',  // οὖν, διό, ὅθεν, ἄρα
  235:'adversative', 4133:'adversative',                       // ἀλλά, πλήν
  2532:'coordinating', 1161:'coordinating', 5037:'coordinating', 3303:'coordinating', // καί,δέ,τε,μέν
  2228:'alternative', 1535:'alternative',                      // ἤ, εἴτε
  3777:'coordinating',                                         // οὔτε (negative coord)
};

const _SX_CLAUSE_LABELS = {
  purpose:'Purpose', content:'Content Clause', result:'Result',
  conditional:'Conditional', relative:'Relative Clause', temporal:'Temporal',
  comparative:'Comparison', causal:'Reason Clause', explanatory:'Reason',
  inferential:'Conclusion', adversative:'Contrast',
  coordinating:'Continued', alternative:'Alternative', conjunction:'Clause',
};

const _SX_PLAIN_LABELS = {
  subject:        'who does it',
  predicate:      'the action',
  object:         'who / what receives',
  genitive:       'of / belonging to',
  dative:         'to / for / by',
  accusative:     'direction or extent',
  vocative:       'spoken to',
  modifier:       'how / where / by what',
  attributive:    'describes who',
  circumstantial: 'when / why / how',
  infinitive:     'in order to',
  prednom:        'what it is',
  conjunction:    'connects',
  particle:       'tone / emphasis',
  negation:       'negates',
  adverb:         'describes',
  'adv-group':    'which group',
  unknown:        'phrase',
};

// Preposition Strongs → label function(objCase) → plain label string
const _SX_PREP_LABELS = {
  1223: c => c === 'G' ? 'through / by means of' : 'because of',
  1722: () => 'in / within',
  1519: () => 'into / toward',
  4314: () => 'toward / to',
  1537: () => 'from / out of',
  575:  () => 'from / away from',
  5259: c => c === 'G' ? 'by (agent)' : 'under',
  5228: c => c === 'G' ? 'on behalf of' : 'above / beyond',
  2596: c => c === 'G' ? 'against / down from' : 'according to',
  3326: c => c === 'G' ? 'with / among' : 'after',
  4862: () => 'with / together with',
  1909: c => c === 'G' ? 'on / over' : c === 'D' ? 'on / at' : 'upon / onto',
  3844: c => c === 'G' ? 'from beside' : c === 'D' ? 'beside / near' : 'alongside',
  4253: () => 'before / in front of',
  4012: c => c === 'G' ? 'concerning / about' : 'around / near',
};

// Clause type → muted subtitle shown below header label
const _SX_CLAUSE_SUBTITLES = {
  coordinating:  'continues the thought',
  adversative:   'sets up a contrast',
  purpose:       'in order that…',
  content:       'explains what was said / thought',
  result:        'so that…',
  conditional:   'if…',
  relative:      'which / who…',
  temporal:      'when / while…',
  comparative:   'just as…',
  causal:        'because…',
  explanatory:   'explains the reason',
  inferential:   'therefore…',
  alternative:   'or…',
};

// Adverb Strongs sets for semantic classification
const _SX_NEG_STRONGS  = new Set([3756, 3361, 3762, 3367, 3765]);
const _SX_DIST_STRONGS = new Set([3112, 1451, 4139]);
const _SX_LOC_STRONGS  = new Set([1563, 847, 1759, 3606, 1566]);
const _SX_TIME_STRONGS = new Set([3568, 5119, 4218, 3753, 1534, 1899]);

const _SX_ROLE_INFO = {
  subject: {
    title: 'Subject — Who or what is doing it',
    body: 'The nominative case marks the subject — the main actor in the clause. Greek doesn\'t rely on word order to show this; the case ending on the word does that work. This means the subject can appear anywhere in the sentence, often at the end for emphasis.',
    range: null,
    example: 'In English, "The dog chased the cat" and "The cat chased the dog" mean opposite things — word order tells you who did what. In Greek, the nominative case ending on the word does that job instead, so the subject can appear anywhere in the sentence without changing the meaning.',
    question: 'Who is performing this action? Is there anything significant or surprising about who the subject is in this context?',
  },
  predicate: {
    title: 'Verb — The action or state',
    body: 'The finite verb is the engine of the clause. A single Greek verb encodes five things at once: what is happening (its basic meaning), when and how complete the action is (tense-aspect), who acts or is acted on (voice), the speaker\'s certainty or intent (mood), and who is doing it (person and number).',
    range: 'Voice matters: active = the subject acts; passive = the subject is acted upon; middle = the subject acts for its own benefit. Mood matters: indicative = stated as real; subjunctive = potential or purpose; imperative = a command; optative = a wish.',
    example: 'In English, "she ran," "she was running," and "she has run" all describe running — but they mark different aspects of time and completion. Greek tense-aspect works the same way but is encoded directly into the verb: aorist = a single completed event, present = ongoing or repeated action, perfect = a past act whose result still stands now.',
    question: 'What is the tense — completed act (aorist), ongoing action (present), or enduring state (perfect)? Is it active, passive, or middle? What does each of those layers tell you?',
  },
  object: {
    title: 'Direct Object — What receives the action',
    body: 'The accusative case marks the direct object — what the verb acts on. Greek uses the accusative ending to show this regardless of where the word appears in the sentence.',
    range: 'The accusative also expresses extent of time or space ("for three days," "a long way"), direction of movement, or it is the required object of certain prepositions: εἰς ("into"), κατά ("according to / against"), διά ("because of").',
    example: 'In English, "the dog bit the man" and "the man bit the dog" mean opposite things — word order tells you who received the action. In Greek, the accusative case ending does that job regardless of word order, so the direct object can appear anywhere in the sentence.',
    question: 'What is being affected by this action? Is the scope of the object larger or smaller than you expected? Does the specific word choice carry meaning beyond the simple action?',
  },
  genitive: {
    title: 'Genitive — A relationship to another word',
    body: 'The genitive shows how one word relates to another noun. English typically translates it with "of" — but that single English word covers many distinct Greek relationships. Context determines which one applies.',
    range: 'Possible relationships: possession ("the love of God" = God\'s love), source ("from God"), description ("of glory" = glorious), partition ("some of them"), separation ("apart from the law"), or a verbal relationship (subjective genitive = "God\'s act of loving"; objective genitive = "love directed toward God").',
    example: 'English "of" covers many relationships: "a cup of coffee" (contents), "a man of courage" (description), "the king\'s decision" (possession). Greek\'s genitive works the same way — the same ending is used for all of these, and context is what determines which relationship is meant.',
    question: 'What is the nature of this relationship — possession, source, description, or something else? Does the meaning shift if you try a different reading? Which fits the surrounding context?',
  },
  dative: {
    title: 'Dative — To, for, by, in, or with',
    body: 'The dative is Greek\'s most versatile case. English splits its meaning across several different prepositions, but Greek uses one case ending for all of them. The surrounding words and context tell you which sense applies.',
    range: 'Indirect object ("he gave it to them"), means or instrument ("by faith," "with his own hand"), location or sphere ("in Christ," "among the churches"), manner ("with boldness," "with joy"), or the interested party ("for you," "for their benefit").',
    example: 'English splits the dative\'s work across several prepositions: "I gave the book to her" (recipient), "I cut it with a knife" (instrument), "she sat in the room" (location), "he did it for you" (benefit). Greek uses a single dative case ending for all of these — the surrounding words tell you which sense applies.',
    question: 'Which English preposition fits best — to, for, by, in, or with? Does trying a different preposition change your understanding of the verse? Which reading fits the author\'s argument?',
  },
  accusative: {
    title: 'Accusative — Extent, direction, or object of a preposition',
    body: 'Here the accusative is not a direct object but is serving another function: expressing the extent of time or space, the direction of movement, or it is the required object of a preposition.',
    range: 'Common with εἰς ("into / toward / for the purpose of"), κατά ("according to / against"), διά ("because of"), and others. The preposition and context determine the exact meaning.',
    example: 'In "she walked three miles to the store," "three miles" is the extent of the walk and "the store" is the direction. Neither one is what she walked — they modify the action itself. Greek uses the accusative for both of these functions, with the preposition and context marking which one applies.',
    question: 'What is this accusative expressing — direction, extent, purpose, or the object of a preposition? How does the preposition (if there is one) shape the meaning?',
  },
  vocative: {
    title: 'Direct Address — Speaking to someone',
    body: 'The vocative case addresses someone or something directly. It steps outside the grammar of the sentence and turns to speak to a person or entity. It marks prayer, petition, command, and direct appeal.',
    range: null,
    example: 'In "David, come here!" the name David steps outside the grammar of the sentence — it\'s not doing anything or having anything done to it; it\'s being addressed directly. Every language has this function. Greek marks it with its own case ending, making the shift from talking about someone to talking to them visible in the word itself.',
    question: 'Who is being addressed? What does the specific title or name used in the address tell you about the speaker\'s understanding of that person and the nature of this moment?',
  },
  modifier: {
    title: 'Prepositional Phrase — Location, direction, or relationship',
    body: 'A preposition followed by its object phrase. In Greek, the case of the object changes the meaning of the preposition — sometimes dramatically. The same preposition used with different cases can mean very different things.',
    range: 'Key examples: ἐν + dative = "in / among / by means of"; εἰς + accusative = "into / toward / for"; ἐκ + genitive = "out of / from"; διά + genitive = "through"; διά + accusative = "because of"; πρός + accusative = "toward / with / in the presence of."',
    example: 'In English, "in the room," "into the room," and "out of the room" use completely different words to signal different spatial ideas. Greek often uses the same preposition but changes the case of its object to produce different meanings — ἐν + dative = "in/among"; εἰς + accusative = "into/toward." The case does the work the different English words do.',
    question: 'What does this phrase tell you about location, direction, means, or sphere? Does the case of the object shift the meaning? What specific relationship is the author describing?',
  },
  attributive: {
    title: 'Attributive Participle — Describing a person or thing',
    body: 'A participle with an article (ὁ, ἡ, τό) in front of it acts like an adjective — it describes a noun by its characteristic action or ongoing state. It names a category of person by what they do or are.',
    range: 'Best translated as a relative clause: ὁ πιστεύων = "the one who believes" / "the believing one." The present tense participle suggests ongoing, habitual action. The aorist would describe a completed act. The tense choice is deliberate.',
    example: 'In English, "the running man" and "the man who runs" say the same thing — an article plus a description defines a person by what they characteristically do. Greek\'s articular participle (article + participle) works identically. The present tense participle points to ongoing or habitual action; the aorist points to a completed one.',
    question: 'What characteristic does this participle attach to the person or thing being described? Is the action ongoing (present participle) or completed (aorist)? Why does that tense choice matter here?',
  },
  circumstantial: {
    title: 'Circumstantial Participle — When, why, or how the main action happens',
    body: 'A participle without an article frames or qualifies the main verb. It doesn\'t stand on its own — it adds circumstance around the main action. The exact relationship depends on context and the tense of the participle.',
    range: 'Temporal: "while he was speaking / after he spoke." Causal: "because he knew." Means: "by doing this." Conditional: "if you are willing." Concessive: "even though he knew." The same participle can sometimes fit more than one reading — context decides.',
    example: 'In English, "having finished his work, he left" tells you what came first; "while eating, she read" tells you two things happening at once. Greek marks this difference with tense: an aorist participle describes action completed before the main verb; a present participle describes action simultaneous with it. The same "-ing" form in English often leaves this ambiguous — Greek does not.',
    question: 'What is this participle telling you about the main action — when it happened, why, how, or under what condition? Does the tense of the participle (aorist vs. present) affect the timing relationship to the main verb?',
  },
  infinitive: {
    title: 'Infinitive — A verb acting as a noun',
    body: 'The Greek infinitive is a verbal noun. It carries the verb\'s action but plays a noun role in the sentence — it can be a subject, an object, or the complement of another verb. It does not have its own person or number.',
    range: 'Purpose: "in order to save" (often with τοῦ or εἰς τό before it). Result: "so that they believed." Content: "he said that he was going." Complement: "he began to teach" / "he is able to do." Each use answers a different question about the main action.',
    example: 'In English, "to run" can be a subject ("To run is tiring"), a direct object ("she wants to run"), or a purpose ("he trained to run"). Greek infinitives work the same way — one verb form, multiple grammatical roles, determined entirely by where it sits in the sentence and what surrounds it.',
    question: 'What role is this infinitive playing — expressing a purpose, a result, the content of what was said or known, or complementing the main verb? How does identifying that role change your reading of the sentence?',
  },
  prednom: {
    title: 'Predicate Nominative — What the subject is',
    body: 'When a linking verb like εἰμί ("is / was / will be") connects two nominatives, the second one does not name a new actor — it completes or defines the first. Think of the verb as an equals sign between two nominatives.',
    range: 'The presence of the article often (but not always) distinguishes subject from predicate: the nominative with the article tends to be the subject; the one without tends to be the predicate (this principle is called Colwell\'s Rule — a useful guide, not an absolute law).',
    example: 'In "Lincoln was president," "president" doesn\'t introduce a second person — it describes what Lincoln was. In "My sister is the doctor," "the doctor" completes the subject. The linking verb acts like an equals sign. Greek\'s predicate nominative works identically: two nominatives connected by a linking verb, where one names the subject and the other defines or describes it.',
    question: 'What does this predicate tell you about the nature or identity of the subject? Is it defining what something is, or describing its characteristic quality?',
  },
  conjunction: {
    title: 'Conjunction — How this clause connects to what came before',
    body: 'Conjunctions are small words with major structural weight. They don\'t just link clauses — they tell you the logical relationship between them. Reading past them too quickly is one of the most common ways to miss the author\'s argument.',
    range: 'ἵνα = purpose ("in order that") or result ("so that"); ὅτι = content ("that") or reason ("because"); ὥστε = result ("so that / therefore"); εἰ = condition (assumed real); ἐάν = condition (uncertain, future possibility); ὅς / ὅτε / ὅταν = relative / temporal clauses.',
    example: 'In English, "so that," "because," "if," and "when" each signal a different relationship between two clauses — purpose, reason, condition, time. Greek conjunctions do the same precise work. Skipping past them is like reading a legal contract and ignoring "unless" and "provided that" — the small words carry the logical weight of the whole sentence.',
    question: 'What does this conjunction tell you about the relationship between these clauses — goal, consequence, reason, or condition? What would be lost if you skipped over it?',
  },
  particle: {
    title: 'Particle or Adverb — Tone, contrast, or emphasis',
    body: 'Particles and adverbs are small words that shade the meaning of the clause or verb in ways that are easy to miss in translation. Preachers and commentators often focus on the nouns and verbs while these words do quiet but essential work.',
    range: 'γάρ = "for / because" (grounds or explains what was just said — always backward-looking); δέ = mild contrast or continuation; ἀλλά = strong contrast ("but"); γέ = emphasis; οὐ / μή = negation; ἤδη = "already"; οὕτως = "in this way / thus"; μόνον = "only."',
    example: 'In English, "well," "after all," "so," and "indeed" are small words that set tone and signal how what you\'re about to say relates to what came before. "Well, I suppose you\'re right" is different from "So, you\'re right then" — same conclusion, different logical weight. Greek particles do this work at the sentence level.',
    question: 'What is this word contributing — explanation, contrast, emphasis, negation? What would be lost if this word were simply removed? What does it tell you about how the author sees the connection to what came before?',
  },
  negation: {
    title: 'Negation — "Not" / "No"',
    body: 'This negative word negates the verb or the element it immediately precedes. Greek uses two different negatives: οὐ for factual denials of what is objectively true; μή for volitional negation in commands, conditions, and purpose clauses.',
    range: 'Compound forms extend the idea: οὐκέτι = "no longer"; οὐδέποτε = "never"; μηδέ = "nor / and not"; οὐδείς/μηδείς = "no one / nothing." A doubled negative in Greek intensifies rather than cancels: οὐ μή = emphatic denial.',
    example: 'In English, "not" works the same way in any context. Greek makes a distinction: οὐ/οὐκ is used for factual negations ("it is not so"), while μή is used for conditions, commands, and purposes ("do not do this," "lest he come"). The choice tells you something about how the speaker is framing the statement.',
    question: 'Is this a factual negation (οὐ) or a volitional/conditional negation (μή)? What is being negated — the main verb, an adjective, or a particular element? Does the scope of the denial affect your reading?',
  },
  adverb: {
    title: 'Adverb — How, where, or when',
    body: 'An adverb modifies a verb, adjective, or another adverb. It adds circumstantial detail — manner, place, or time — without changing who performs the action or what the action is.',
    range: 'Greek adverbs commonly end in -ως (like English "-ly"). Manner adverbs describe how; place adverbs describe where; time adverbs describe when. Some adverbs function as sentence-level frames, setting the scene rather than modifying a single word.',
    example: 'In English, "she spoke boldly" and "they arrived suddenly" use adverbs to describe how the actions happened. Greek adverbs do the same, but Greek word order often fronts them for special emphasis — an adverb at the start of a clause draws attention to that circumstance as the framing idea.',
    question: 'What kind of adverb is this — manner, place, or time? How does this detail fill in the scene? Is its position suggesting that the author wants to emphasize this circumstance?',
  },
  unknown: {
    title: 'Phrase',
    body: 'The grammatical structure of this phrase is uncertain from morphology alone. This sometimes happens with ambiguous forms or unusual constructions.',
    range: null,
    example: null,
    question: 'Try tapping the individual words within this phrase to see their morphological parsing and lexical definition — you may be able to work out the structure from there.',
  },
};

function _sxGroupPhrases(words) {
  const cats = words.map((w, i) => ({
    i, surface: w[0], strongs: w[1], morph: w[2],
    pos: _sxPos(w[2]), cng: _sxCNG(w[2]), vtype: _sxVerbType(w[2]),
  }));
  const phrases = [];
  let i = 0;
  while (i < cats.length) {
    const c = cats[i];
    if (c.pos === 'CONJ' || c.pos === 'COND') {
      phrases.push({ type: 'conjunction', clauseType: _SX_CLAUSE_TYPES[c.strongs] || 'conjunction', words: [i] });
      i++; continue;
    }
    if (c.pos === 'ART') {
      const g = { type: null, words: [i] };
      const artCase = c.cng?.case;
      i++;
      while (i < cats.length) {
        const n = cats[i];
        if (['CONJ','COND','PREP'].includes(n.pos)) break;
        if (n.pos === 'VERB' && n.vtype === 'finite') break;
        if (n.pos === 'ART' && n.cng?.case !== artCase) break;
        if (n.pos === 'ART') { g.words.push(i); i++; continue; }
        if (n.pos === 'VERB' && n.vtype === 'participle') {
          g.type = 'articular-participle'; g.words.push(i); i++; continue;
        }
        if (['NOUN','ADJ','PRON'].includes(n.pos)) {
          if (!g.type) g.type = n.pos === 'NOUN' ? 'noun-phrase' :
                                  n.pos === 'ADJ'  ? 'adj-phrase'  : 'pron-phrase';
          g.words.push(i); i++; continue;
        }
        break;
      }
      // Bare article: check if followed by adverb (e.g. τοῖς μακράν = "those who are far")
      if (!g.type) {
        if (i < cats.length && cats[i].pos === 'ADV') {
          g.type = 'adv-group'; g.artCase = artCase; g.words.push(i); i++;
        } else {
          g.type = g.words.length > 1 ? 'noun-phrase' : 'particle';
        }
      }
      phrases.push(g); continue;
    }
    if (c.pos === 'PREP') {
      const g = { type: 'prep-phrase', words: [i], prepStrongs: c.strongs };
      i++;
      let prepObjCase = null;
      while (i < cats.length) {
        const n = cats[i];
        if (['CONJ','COND'].includes(n.pos)) break;
        if (n.pos === 'VERB' && n.vtype === 'finite') break;
        if (['ART','NOUN','ADJ','PRON'].includes(n.pos)) {
          if (!prepObjCase && n.cng?.case) prepObjCase = n.cng.case;
          g.words.push(i); i++; continue;
        }
        break;
      }
      g.prepObjCase = prepObjCase;
      phrases.push(g); continue;
    }
    if (c.pos === 'VERB') {
      if (c.vtype === 'finite') { phrases.push({ type: 'finite-verb', words: [i] }); i++; continue; }
      if (c.vtype === 'participle') {
        const g = { type: 'participle-phrase', words: [i] }; i++;
        while (i < cats.length) {
          const n = cats[i];
          if (['CONJ','COND','PREP','ART','VERB'].includes(n.pos)) break;
          if (['NOUN','PRON'].includes(n.pos) && n.cng?.case === 'A') { g.words.push(i); i++; continue; }
          break;
        }
        phrases.push(g); continue;
      }
      phrases.push({ type: 'infinitive', words: [i] }); i++; continue;
    }
    if (c.pos === 'NOUN' || c.pos === 'PRON') {
      const g = { type: c.pos === 'NOUN' ? 'noun-phrase' : 'pron-phrase', words: [i] }; i++;
      while (i < cats.length) {
        if (cats[i].pos === 'PRON' && cats[i].cng?.case === 'G') { g.words.push(i); i++; continue; }
        break;
      }
      phrases.push(g); continue;
    }
    if (c.pos === 'ADJ') { phrases.push({ type: 'adj-phrase', words: [i] }); i++; continue; }
    if (c.pos === 'ADV') { phrases.push({ type: 'adverb', words: [i] }); i++; continue; }
    phrases.push({ type: 'particle', words: [i] }); i++;
  }
  return { phrases, cats };
}

function _sxGetRoleMap(words, book, chapter, verse) {
  const verseData = window.RhemaSyntax?.[book]?.[chapter]?.[verse];
  if (!verseData || !verseData.length) return null;
  const roleMap = {};
  for (const [dsPos, dsStrongs, role] of verseData) {
    const exact = dsPos - 1;
    if (exact >= 0 && exact < words.length && words[exact][1] === dsStrongs) {
      roleMap[exact] = role; continue;
    }
    const lo = Math.max(0, dsPos - 5), hi = Math.min(words.length - 1, dsPos + 1); // dsPos is 1-based
    for (let i = lo; i <= hi; i++) {
      if (words[i][1] === dsStrongs && roleMap[i] === undefined) { roleMap[i] = role; break; }
    }
  }
  return Object.keys(roleMap).length ? roleMap : null;
}

function _sxAssignRoles(phrases, cats, roleMap) {
  const hasFiniteVerb = phrases.some(p => p.type === 'finite-verb');
  const _copulaStrongs = new Set([1510, 1096, 5225]); // εἰμί, γίνομαι, ὑπάρχω

  // Find first copula; detect its person for prednom logic
  let copulaPhrase = null;
  for (const p of phrases) {
    if (p.type === 'finite-verb' && _copulaStrongs.has(cats[p.words[0]]?.strongs)) {
      copulaPhrase = p; break;
    }
  }
  const hasCopula = !!copulaPhrase;
  const copulaPerson = copulaPhrase ? _sxVerbPerson(cats[copulaPhrase.words[0]]?.morph) : null;
  // 1st/2nd person copula → subject implicit in verb ending → all nominatives are predicate nominatives
  // Explicit subject pronouns (ἐγώ, σύ, ἡμεῖς, ὑμεῖς) still treated as subjects
  const _EXPLICIT_SUBJ_STRONGS = new Set([1473, 4771, 2249, 5210]);
  const implicitSubject = hasCopula && (copulaPerson === 1 || copulaPerson === 2);
  const copulaCount = phrases.filter(p =>
    p.type === 'finite-verb' && _copulaStrongs.has(cats[p.words[0]]?.strongs)
  ).length;
  let nomCount = 0;
  let predNomAssigned = 0;

  for (const p of phrases) {
    if (p.type === 'finite-verb') {
      p.role = 'predicate'; p.label = 'Verb'; p.color = 'verb'; p.isMainVerb = true;
    } else if (p.type === 'conjunction') {
      p.role = 'conjunction'; p.label = _SX_CLAUSE_LABELS[p.clauseType] || 'Conjunction'; p.color = 'conj';
    } else if (p.type === 'prep-phrase') {
      p.role = 'modifier'; p.color = 'prep';
      const fn = _SX_PREP_LABELS[p.prepStrongs];
      const prepLabel = fn ? fn(p.prepObjCase) : null;
      p.label = prepLabel ? (prepLabel.charAt(0).toUpperCase() + prepLabel.slice(1)) : 'Prep. Phrase';
      p.plainLabel = prepLabel || 'how / where / by what';
    } else if (p.type === 'adv-group') {
      p.role = 'adv-group'; p.label = 'Group'; p.color = 'other'; p.plainLabel = 'which group';
    } else if (p.type === 'adverb') {
      const firstStrongs = cats[p.words[0]]?.strongs;
      p.label = 'Adverb'; p.color = 'other';
      if (_SX_NEG_STRONGS.has(firstStrongs)) {
        p.role = 'negation'; p.label = 'Negation'; p.plainLabel = 'negates';
      } else if (_SX_DIST_STRONGS.has(firstStrongs)) {
        p.role = 'adverb'; p.plainLabel = 'how far / where';
      } else if (_SX_LOC_STRONGS.has(firstStrongs)) {
        p.role = 'adverb'; p.plainLabel = 'state / location';
      } else if (_SX_TIME_STRONGS.has(firstStrongs)) {
        p.role = 'adverb'; p.plainLabel = 'when';
      } else {
        p.role = 'adverb'; p.plainLabel = 'describes';
      }
    } else if (p.type === 'articular-participle') {
      p.role = 'attributive'; p.label = 'Attr. Participle'; p.color = 'part';
    } else if (p.type === 'participle-phrase') {
      p.role = 'circumstantial'; p.label = 'Participle'; p.color = 'part';
    } else if (p.type === 'infinitive') {
      p.role = 'infinitive'; p.label = 'Infinitive'; p.color = 'part';
    } else if (p.type === 'particle') {
      const firstStrongs = cats[p.words[0]]?.strongs;
      if (_SX_NEG_STRONGS.has(firstStrongs)) {
        p.role = 'negation'; p.label = 'Negation'; p.color = 'other'; p.plainLabel = 'negates';
      } else if (_SX_CLAUSE_TYPES[firstStrongs]) {
        // Discourse particles that connect clauses (ἄρα, γάρ tagged as PART not CONJ)
        p.role = 'conjunction'; p.label = _SX_CLAUSE_LABELS[_SX_CLAUSE_TYPES[firstStrongs]] || 'Connects'; p.color = 'conj'; p.plainLabel = 'connects';
      } else {
        p.role = 'particle'; p.label = 'Particle'; p.color = 'other';
      }
    } else {
      const cng = cats[p.words[0]]?.cng;
      if (!cng) { p.role = 'unknown'; p.label = '?'; p.color = 'other'; continue; }
      if (cng.case === 'N') {
        const firstStrongs = cats[p.words[0]]?.strongs;
        const isExplicitSubjPron = _EXPLICIT_SUBJ_STRONGS.has(firstStrongs);
        if (hasCopula && implicitSubject && !isExplicitSubjPron) {
          p.role = 'prednom'; p.label = 'Predicate'; p.color = 'verb';
          p.plainLabel = copulaPerson === 2 ? 'what you are' : 'what I am';
          predNomAssigned++;
        } else if (hasCopula) {
          nomCount++;
          if (nomCount > 1 && predNomAssigned < copulaCount) {
            predNomAssigned++;
            p.role = 'prednom'; p.label = 'Predicate'; p.color = 'verb';
          } else {
            p.role = 'subject'; p.label = 'Subject'; p.color = 'subj';
          }
        } else {
          p.role = 'subject'; p.label = 'Subject'; p.color = 'subj';
        }
      } else {
        const cm = {
          G: { role:'genitive',  label:'Genitive',   color:'gen'  },
          D: { role:'dative',    label:'Dative',      color:'dat'  },
          A: { role: hasFiniteVerb ? 'object' : 'accusative', label: hasFiniteVerb ? 'Object' : 'Accusative', color:'obj' },
          V: { role:'vocative',  label:'Address',     color:'subj' },
        }[cng.case] || { role:'unknown', label:'?', color:'other' };
        p.role = cm.role; p.label = cm.label; p.color = cm.color;
      }
    }
  }

  // Mark dependent genitives: a genitive immediately following a subject/object/prednom
  const _DEP_ANCHORS = new Set(['subject', 'object', 'prednom']);
  for (let i = 1; i < phrases.length; i++) {
    if (phrases[i].role === 'genitive' && _DEP_ANCHORS.has(phrases[i - 1].role)) {
      phrases[i].isDep = true;
    }
  }

  // Dataset overrides: apply scholar-annotated roles where available
  if (roleMap) {
    for (const p of phrases) {
      for (const wi of p.words) {
        const dr = roleMap[wi];
        if (!dr) continue;
        if (dr === 'p') {
          p.role = 'prednom'; p.label = 'Predicate'; p.color = 'verb'; p.fromDataset = true;
          if (!p.plainLabel) p.plainLabel = copulaPerson === 2 ? 'what you are' : 'what it is';
        } else if (dr === 's') {
          p.role = 'subject'; p.label = 'Subject'; p.color = 'subj'; p.fromDataset = true;
          delete p.plainLabel;
        } else if (dr === 'o') {
          p.role = 'object'; p.label = 'Object'; p.color = 'obj'; p.fromDataset = true;
          delete p.plainLabel;
        } else if (dr === 'io') {
          if (p.role === 'dative') { p.label = 'Indirect Obj.'; p.fromDataset = true; }
        } else if (dr === 'o2') {
          p.role = 'object'; p.label = 'Object (2)'; p.color = 'obj'; p.fromDataset = true;
        }
        break;
      }
    }
  }
  return phrases;
}

function _sxConfidence(words, phrases) {
  const finite = phrases.filter(p => p.type === 'finite-verb').length;
  const conj   = phrases.filter(p => p.type === 'conjunction').length;
  if (words.length > 25 || finite > 3 || conj > 4) return 'complex';
  if (words.length > 15 || finite > 2 || conj > 2) return 'medium';
  return 'clear';
}

// ── Syntax tree builder ───────────────────────────────────────────────────────

function _sxBuildTree(words, verseRef) {
  const { phrases, cats } = _sxGroupPhrases(words);
  const roleMap = (window.RhemaSyntax && verseRef)
    ? _sxGetRoleMap(words, verseRef.book, verseRef.chapter, verseRef.verse)
    : null;
  _sxAssignRoles(phrases, cats, roleMap);
  const confidence = _sxConfidence(words, phrases);

  // Split phrase list into clause segments at conjunction boundaries.
  // γάρ (explanatory) and οὖν (inferential) are discourse-level particles —
  // they don't create subordinate clauses, so keep them as tappable phrases
  // inside the current segment rather than splitting.
  const _SX_NONSPLIT = new Set(['explanatory', 'inferential', 'conjunction']);
  const segments = [];
  let cur = { clauseType: 'main', label: 'Main Clause', conjPhrase: null, phrases: [], isSubordinate: false, children: [] };
  for (const p of phrases) {
    if (p.type === 'conjunction') {
      if (_SX_NONSPLIT.has(p.clauseType)) { cur.phrases.push(p); continue; }
      const isSubord = !['coordinating', 'adversative', 'alternative'].includes(p.clauseType);
      if (cur.phrases.length || cur.conjPhrase) segments.push(cur);
      cur = { clauseType: p.clauseType, label: _SX_CLAUSE_LABELS[p.clauseType] || 'Clause', conjPhrase: p, phrases: [], isSubordinate: isSubord, children: [] };
    } else {
      cur.phrases.push(p);
    }
  }
  if (cur.phrases.length || cur.conjPhrase) segments.push(cur);
  if (!segments.length) segments.push({ clauseType: 'main', label: 'Main Clause', conjPhrase: null, phrases, isSubordinate: false, children: [] });

  // Post-pass: fix subject plain-labels in passive-voice segments.
  // In Greek, passive subjects receive the action rather than perform it —
  // "who does it" is wrong for passive; use "who / what is acted on" instead.
  for (const seg of segments) {
    const verbP = seg.phrases.find(p => p.type === 'finite-verb');
    if (!verbP) continue;
    const morph = cats[verbP.words[0]]?.morph;
    if (!morph?.startsWith('V-')) continue;
    const verbForm = (morph.split('-')[1] || '').replace(/^2/, '');
    const voice = verbForm[1]; // A=active, M=middle, P=passive, O/N=middle-passive
    if (voice === 'P' || voice === 'O' || voice === 'N') {
      for (const p of seg.phrases) {
        if (p.role === 'subject' && !p.fromDataset) p.plainLabel = 'who / what is acted on';
      }
    }
  }

  // Nest clauses using a stack.  Every verse has exactly one root (the first
  // segment). Subordinate conjunctions (ἵνα, ὅτι, ὥστε…) nest under the
  // current clause.  Coordinating/adversative conjunctions (καί, δέ, ἀλλά…)
  // pop back one depth level then attach there — this keeps the tree a single
  // left-to-right horizontal flow instead of stacking independent roots
  // vertically, which confused users.
  const roots = [];
  const stk = [];
  for (const seg of segments) {
    if (!seg.isSubordinate) {
      if (stk.length === 0) {
        // Very first segment — becomes the one and only root
        roots.push(seg);
        stk.push(seg);
      } else {
        // Coordinating: pop one level then attach as child of that parent
        if (stk.length > 1) stk.pop();
        stk[stk.length - 1].children.push(seg);
        stk.push(seg);
      }
    } else {
      if (stk.length) stk[stk.length - 1].children.push(seg);
      else roots.push(seg);
      stk.push(seg);
    }
  }

  const tree = roots.length === 1 ? roots[0] : {
    clauseType: 'main', label: 'Main Clause', conjPhrase: null,
    phrases: [], isSubordinate: false, children: roots,
  };
  return { tree, cats, confidence };
}

// ── Syntax tree renderer ──────────────────────────────────────────────────────

const _SX_CLAUSE_COLORS = {
  main:'var(--secondary-color)', coordinating:'var(--muted-color)', conjunction:'var(--muted-color)',
  purpose:'#8b5cf6', content:'#3b82f6', result:'#10b981', conditional:'#f59e0b',
  relative:'#06b6d4', temporal:'#f97316', comparative:'#84cc16',
  causal:'#ec4899', explanatory:'#6366f1', inferential:'#14b8a6',
  adversative:'#ef4444', alternative:'#a78bfa',
};

function _initDiagramScroll(el) {
  if (!el || el._dragInit) return;
  el._dragInit = true;
  let active = false, startX, startY, scrollLeft, scrollTop;
  el.addEventListener('mousedown', e => {
    active = true;
    el.classList.add('grabbing');
    startX = e.pageX - el.offsetLeft;
    startY = e.pageY - el.offsetTop;
    scrollLeft = el.scrollLeft;
    scrollTop  = el.scrollTop;
    e.preventDefault();
  });
  document.addEventListener('mouseup', () => { active = false; el.classList.remove('grabbing'); });
  el.addEventListener('mouseleave', () => { active = false; el.classList.remove('grabbing'); });
  el.addEventListener('mousemove', e => {
    if (!active) return;
    e.preventDefault();
    el.scrollLeft = scrollLeft - (e.pageX - el.offsetLeft - startX);
    el.scrollTop  = scrollTop  - (e.pageY - el.offsetTop  - startY);
  });
}

function _renderSyntaxView(words, verse) {
  if (!words.length) return '<div class="rsx-tree"><p style="padding:16px;color:var(--muted-color)">No verse data.</p></div>';
  const verseNum = verse || _rhemaVerse;
  const verseRef = { book: _rhemaBook, chapter: _rhemaChapter, verse: verseNum };
  const { tree, cats, confidence } = _sxBuildTree(words, verseRef);
  let html = '<div class="rsx-tree">';
  html += `<div class="rsx-attr-bar">
    <span class="rsx-attr-label">Greek Grammar Analysis</span>
    <button class="rsx-info-btn" onclick="openSyntaxInfoSheet(event)" title="About this tool">
      <span class="material-symbols-outlined">info</span>
    </button>
  </div>`;
  html += '<div class="rsx-diagram">' + _renderDiagramBranch(tree, words, verse) + '</div>';
  html += '</div>';
  return html;
}

function _rhemaEnglishSyntaxRows(text = '') {
  const fallback = String(text || '').match(/\b[\w']+\b|[.,;:!?]/g) || [];
  if (!_rhemaEnglishNlp) {
    return fallback.map(value => ({ value, pos: /[.,;:!?]/.test(value) ? 'PUNCT' : 'WORD' }));
  }
  return _rhemaEnglishTokenRows(text);
}

function _englishSyntaxRole(token, index, rows) {
  const value = String(token.value || '');
  const lower = value.toLowerCase();
  const pos = token.pos;
  if (RHEMA_ENGLISH_NEGATIONS.has(lower)) return { role: 'negation', label: 'Negation', color: 'other' };
  if (['SCONJ', 'CCONJ'].includes(pos)) return { role: 'connector', label: 'Connector', color: 'conjunction' };
  if (pos === 'ADP') return { role: 'prep', label: 'Preposition', color: 'other' };
  if (['VERB', 'AUX'].includes(pos)) return { role: 'predicate', label: 'Predicate', color: 'main' };
  if (['NOUN', 'PROPN', 'PRON'].includes(pos)) {
    const seenVerb = rows.slice(0, index).some(r => ['VERB', 'AUX'].includes(r.pos));
    return seenVerb
      ? { role: 'object', label: 'Object / Complement', color: 'content' }
      : { role: 'subject', label: 'Subject', color: 'main' };
  }
  if (pos === 'ADJ') return { role: 'modifier', label: 'Modifier', color: 'relative' };
  if (pos === 'ADV') return { role: 'modifier', label: 'Adverbial', color: 'temporal' };
  if (pos === 'DET') return { role: 'determiner', label: 'Determiner', color: 'other' };
  return { role: 'word', label: pos === 'PUNCT' ? 'Punctuation' : 'Word', color: 'other' };
}

function _renderEnglishSyntaxView(text = '') {
  if (!text) return '<div class="rsx-tree"><p style="padding:16px;color:var(--muted-color)">No English verse text loaded.</p></div>';
  const rows = _rhemaEnglishSyntaxRows(text);
  let html = '<div class="rsx-tree rsx-english-tree">';
  html += `<div class="rsx-attr-bar">
    <span class="rsx-attr-label">English Syntax Aid</span>
    <button class="rsx-info-btn" onclick="showRhemaVariant('English Syntax Aid', 'This view uses the bundled English parser to show readable sentence structure. Use it as a reading aid; the Greek syntax view is the stronger grammar source.')" title="About English syntax">
      <span class="material-symbols-outlined">info</span>
    </button>
  </div>`;
  html += '<div class="rsx-diagram"><div class="rsx-dg-branch">';
  rows.forEach((row, index) => {
    const role = _englishSyntaxRole(row, index, rows);
    if (role.role === 'word' && row.pos === 'PUNCT') {
      html += `<span class="rsx-en-punct">${_escapeRhemaAttr(row.value)}</span>`;
      return;
    }
    html += `<div class="rsx-dg-chip rsx-c-${role.color}">
      <span class="rsx-dg-chip-role">${_escapeRhemaAttr(role.label)}</span>
      <span class="rsx-dg-chip-gr"><span class="rsx-dg-wd"><span class="rsx-dg-wd-gr">${_escapeRhemaAttr(row.value)}</span><span class="rsx-dg-wd-gl">${_escapeRhemaAttr(row.pos || '')}</span></span></span>
    </div>`;
  });
  html += '</div></div></div>';
  return html;
}

// Gloss for a word in the syntax tree: the meaning chosen for THIS verse (the
// same one the word sheet and interlinear use), falling back to the lexicon's
// first short gloss. (The first short gloss alone gave e.g. Ἐν ἀρχῇ "in ruler".)
let _sxEngMemo = { key: '', eng: null };
function _sxVersionEnglish(words, verse) {
  const key = `${_rhemaBook}|${_rhemaChapter}|${verse}|${words.length}`;
  if (_sxEngMemo.key === key) return _sxEngMemo.eng;
  let eng = null;
  if (window.RhemaBSBAlign && window.RhemaAlign && isRhemaNTBook(_rhemaBook)) {
    try { eng = _rhemaBsbEnglishForTokens(words, _rhemaBook, _rhemaChapter, verse); } catch (e) { eng = null; }
  } else if (isRhemaNTBook(_rhemaBook) && typeof _ensureRhemaBsbAlign === 'function' && !_sxVersionEnglish._loading) {
    // Load the word-for-word alignment once, then redraw the tree with it.
    _sxVersionEnglish._loading = true;
    _ensureRhemaBsbAlign().then(a => { if (a && _rhemaSyntaxMode) renderRhemaVerse(); }).catch(() => {});
  }
  if (eng) _sxEngMemo = { key, eng };   // don't remember "not loaded yet"
  return eng;
}
function _sxContextGloss(w, verse, wi, words) {
  // 1) How the Bible on screen words it (the same word-for-word match as the interlinear).
  const eng = words ? _sxVersionEnglish(words, verse) : null;
  const e = eng && eng[wi] ? String(eng[wi]).replace(/[\[\]]/g, '').trim() : '';
  if (e && e.length <= 28) return e;
  try {
    const d = _rhemaMeaningDecision(w, { book: _rhemaBook, chapter: _rhemaChapter, verse: verse || _rhemaVerse });
    const g = String(d?.inflectedGloss || d?.gloss || '').trim();
    if (g && g.length <= 28) return g;
  } catch (e) {}
  const lex = (window.RhemaLexicon || {})[w[1]] || {};
  return w[2]?.startsWith('V-') ? _sxVerbGloss(w[2], lex.brief) : _nounGloss(w[2], lex.brief);
}
function _renderDiagramBranch(clause, words, verse) {
  // Transparent synthetic root — just render children at root level
  if (!clause.conjPhrase && !clause.phrases.length && clause.children?.length) {
    return `<div class="rsx-dg-roots">${clause.children.map(c => _renderDiagramBranch(c, words, verse)).join('')}</div>`;
  }

  const vArg  = verse ? `, '${verse}'` : '';
  const color = _SX_CLAUSE_COLORS[clause.clauseType] || 'var(--secondary-color)';
  const children = clause.children || [];
  const multi = children.length > 1;

  let html = `<div class="rsx-dg-branch">`;

  // ── Node card ─────────────────────────────────────────────────────────
  html += `<div class="rsx-dg-node" style="--clr:${color}">`;
  html += `<div class="rsx-dg-hdr">`;
  if (clause.conjPhrase) {
    const cw = words[clause.conjPhrase.words[0]];
    if (cw) html += `<span class="rsx-dg-conj">${cw[0]}</span>`;
  }
  const subtitle = _SX_CLAUSE_SUBTITLES[clause.clauseType] || '';
  html += `<span class="rsx-dg-lbl">${clause.label}</span>`;
  if (subtitle) html += `<span class="rsx-dg-subtitle">${subtitle}</span>`;
  html += `</div>`;

  for (const p of clause.phrases) {
    const greekStr = p.words.map(wi => words[wi]?.[0] || '').join(' ').replace(/"/g, '&quot;');
    const chipMod = p.isMainVerb ? ' rsx-dg-chip--main' : p.isDep ? ' rsx-dg-chip--dep' : '';
    html += `<div class="rsx-dg-chip rsx-c-${p.color || 'other'}${chipMod}"
      data-role="${p.role}" data-label="${p.label}" data-greek="${greekStr}"
      onclick="openRhemaSyntaxSheet(this)">`;
    html += `<span class="rsx-dg-chip-role">${p.plainLabel || _SX_PLAIN_LABELS[p.role] || p.label}</span>`;
    html += `<span class="rsx-dg-chip-gr">`;
    for (const wi of p.words) {
      const w = words[wi];
      if (!w) continue;
      const gloss = _sxContextGloss(w, verse, wi, words);
      html += `<span class="rsx-dg-wd" onclick="event.stopPropagation();openRhemaSheet(${wi}${vArg})">`;
      html += `<span class="rsx-dg-wd-gr">${w[0]}</span>`;
      if (gloss) html += `<span class="rsx-dg-wd-gl">${gloss}</span>`;
      html += `</span>`;
    }
    html += `</span></div>`;
  }
  html += `</div>`; // end .rsx-dg-node

  // ── Children connected by arrows ──────────────────────────────────────
  if (children.length) {
    html += `<div class="rsx-dg-subtree${multi ? ' rsx-dg-multi' : ''}">`;
    for (const child of children) {
      const cc = _SX_CLAUSE_COLORS[child.clauseType] || 'var(--secondary-color)';
      html += `<div class="rsx-dg-child"><div class="rsx-dg-arm" style="--clr:${cc}"><div class="rsx-dg-arr"></div></div>`;
      html += _renderDiagramBranch(child, words, verse);
      html += `</div>`;
    }
    html += `</div>`;
  }

  html += `</div>`; // end .rsx-dg-branch
  return html;
}

function openRhemaSyntaxSheet(el) {
  document.querySelector('.rhema-sandbox-arrows')?.classList.remove('visible');
  const role  = el?.dataset?.role  || 'unknown';
  const greek = el?.dataset?.greek || '';
  const info  = _SX_ROLE_INFO[role] || _SX_ROLE_INFO.unknown;

  document.querySelectorAll('.rsx-dg-chip.rsx-selected').forEach(e => e.classList.remove('rsx-selected'));
  el?.classList.add('rsx-selected');

  document.getElementById('rsxSheetGreek').textContent = greek;
  document.getElementById('rsxSheetRole').textContent  = info.title;

  let body = `<p class="rsx-body-main">${info.body}</p>`;
  if (info.range) {
    body += `<div class="rsx-body-section"><span class="rsx-section-label">Range of meanings</span><p>${info.range}</p></div>`;
  }
  if (info.example) {
    body += `<div class="rsx-body-section"><span class="rsx-section-label">Example</span><p>${info.example}</p></div>`;
  }
  body += `<div class="rsx-body-section rsx-study-q"><span class="rsx-section-label">For your study</span><p>${info.question}</p></div>`;
  document.getElementById('rsxSheetBody').innerHTML = body;

  const sheet = document.getElementById('rhemaSyntaxSheet');
  if (!sheet) return;
  if (!sheet._swipeInit) {
    sheet._swipeInit = true;
    const handle = sheet.querySelector('.rhema-sheet-handle');
    let sy = 0, cy = 0, dr = false;
    handle?.addEventListener('touchstart', e => { sy = e.touches[0].clientY; cy = sy; dr = true; sheet.style.transition = 'none'; }, { passive: true });
    handle?.addEventListener('touchmove', e => { if (!dr) return; cy = e.touches[0].clientY; const dy = cy - sy; if (dy > 0) { e.preventDefault(); sheet.style.transform = `translateY(${dy}px)`; } }, { passive: false });
    handle?.addEventListener('touchend', () => { if (!dr) return; dr = false; if (cy - sy > 80) closeRhemaSyntaxSheet(); else { sheet.style.transition = 'transform 0.25s ease'; sheet.style.transform = 'translateY(0)'; } });
  }
  sheet.classList.add('open');
  document.getElementById('rhemaSheetBackdrop')?.classList.add('visible');
}

function openSyntaxInfoSheet(e) {
  if (e) e.stopPropagation();
  document.querySelector('.rhema-sandbox-arrows')?.classList.remove('visible');
  const sheet = document.getElementById('rhemaSyntaxInfoSheet');
  if (!sheet) return;
  if (!sheet._swipeInit) {
    sheet._swipeInit = true;
    const handle = sheet.querySelector('.rhema-sheet-handle');
    let sy = 0, cy = 0, dr = false;
    handle?.addEventListener('touchstart', ev => { sy = ev.touches[0].clientY; cy = sy; dr = true; sheet.style.transition = 'none'; }, { passive: true });
    handle?.addEventListener('touchmove', ev => { if (!dr) return; cy = ev.touches[0].clientY; const dy = cy - sy; if (dy > 0) { ev.preventDefault(); sheet.style.transform = `translateY(${dy}px)`; } }, { passive: false });
    handle?.addEventListener('touchend', () => { if (!dr) return; dr = false; if (cy - sy > 80) closeSyntaxInfoSheet(); else { sheet.style.transition = 'transform 0.25s ease'; sheet.style.transform = 'translateY(0)'; } });
  }
  sheet.classList.add('open');
  document.getElementById('rhemaSheetBackdrop')?.classList.add('visible');
}

function closeSyntaxInfoSheet() {
  const sheet = document.getElementById('rhemaSyntaxInfoSheet');
  if (sheet) { sheet.classList.remove('open'); sheet.style.transform = ''; sheet.style.transition = ''; }
  document.getElementById('rhemaSheetBackdrop')?.classList.remove('visible');
  if (_studySandboxId) document.querySelector('.rhema-sandbox-arrows')?.classList.add('visible');
}

function closeRhemaSyntaxSheet() {
  const sheet = document.getElementById('rhemaSyntaxSheet');
  if (sheet) { sheet.classList.remove('open'); sheet.style.transform = ''; sheet.style.transition = ''; }
  document.getElementById('rhemaSheetBackdrop')?.classList.remove('visible');
  document.querySelectorAll('.rsx-dg-chip.rsx-selected').forEach(e => e.classList.remove('rsx-selected'));
  if (_studySandboxId) document.querySelector('.rhema-sandbox-arrows')?.classList.add('visible');
}

function closeAnyRhemaSheet() {
  closeRhemaSheet();
  closeRhemaSyntaxSheet();
  closeSyntaxInfoSheet();
  closeRhemaReaderNote();
}

function toggleRhemaChapterMode() {
  if (_rhemaFullChapter && !_rhemaSyntaxMode && !_rhemaVerseFocus) {
    // Leaving chapter mode: land on the verse the reader is looking at
    const visible = document.getElementById(_rhemaShowEnglish ? 'rhemaEnglishDisplay' : 'rhemaVerseDisplay');
    const verse = _rhemaChapterScrollVerse(visible);
    if (verse) _rhemaVerse = verse;
  }
  _rhemaFullChapter = !_rhemaFullChapter;
  if (_rhemaFullChapter) _rhemaSyntaxMode = false;
  _syncRhemaChapterUi();
  // Toast feedback
  const toast = document.getElementById('rhemaChapterToast');
  if (toast) {
    toast.textContent = _rhemaFullChapter ? 'Full chapter mode on' : 'Full chapter mode off';
    toast.classList.remove('hidden');
    toast.style.animation = 'none';
    void toast.offsetWidth;
    toast.style.animation = '';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.add('hidden'), 1800);
  }
  closeRhemaSheet();
  syncRhemaPicker();
  renderRhemaVerse();
}

function _rhemaOriginalLabel() {
  return getCurrentOriginalLanguageLayer() === 'hebrew' ? 'Hebrew' : 'Greek';
}

function updateRhemaSwapVisibility() {
  const gr  = document.getElementById('rhemaVerseDisplay');
  const English = document.getElementById('rhemaEnglishDisplay');
  const btn = document.getElementById('rhemaSwapBtn');
  if (gr)   gr.classList.toggle('hidden', _rhemaShowEnglish);
  if (English)  English.classList.toggle('hidden', !_rhemaShowEnglish);
  // English-reading mode tucks the Greek/Hebrew-only tools away and frames the
  // swap as an inviting "go deeper" into the original language.
  const englishReading = _rhemaShowEnglish && !_rhemaSyntaxMode && !_rhemaGreekOnly;
  document.getElementById('rhemaModal')?.classList.toggle('rhema-english-mode', englishReading);
  if (btn) {
    const original = _rhemaOriginalLabel();
    btn.innerHTML =
      `<span class="rhema-swap-seg${_rhemaShowEnglish ? ' active' : ''}">English</span>` +
      `<span class="rhema-swap-seg rhema-swap-deeper${_rhemaShowEnglish ? '' : ' active'}">${original}</span>`;
    btn.title = _rhemaShowEnglish
      ? `Go deeper — open the ${original} text`
      : `Swap to English (${_rhemaEnglishLabel()})`;
  }
}

// Tapping a verse in the English reading view selects it, so the verse pill,
// nav bar, and a swap into the original language all land on that verse.
function rhemaFocusEnglishVerse(v) {
  const verse = String(v);
  if (_rhemaVerseFocus && verse === _rhemaVerse) {
    _rhemaVerseFocus = false; // tap the selected verse again to dismiss
  } else {
    _rhemaVerse = verse;
    _rhemaVerseFocus = true;
  }
  syncRhemaPicker();
  updateRhemaVerseNav();
  ['rhemaVerseDisplay', 'rhemaEnglishDisplay'].forEach(id => {
    document.getElementById(id)?.querySelectorAll('.rhema-chapter-block').forEach(block =>
      block.classList.toggle('rhema-chapter-block-target', _rhemaVerseFocus && block.dataset.verse === _rhemaVerse)
    );
  });
  _saveRhemaPosition();
}
