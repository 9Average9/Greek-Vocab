// Reader: the morphology decoder (parsing codes into plain English).
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Morphology decoder ───────────────────────────────────────────────────────

const MORPH_POS = {
  N:'Noun', V:'Verb', T:'Article', ADJ:'Adjective', A:'Adjective',
  PREP:'Preposition', CONJ:'Conjunction', ADV:'Adverb', PART:'Particle',
  INJ:'Interjection', PRT:'Particle', COND:'Conditional Particle',
  HEB:'Hebrew/Aramaic', ARAM:'Aramaic', INF:'Infinitive',
  P:'Personal Pronoun', PRON:'Pronoun', R:'Relative Pronoun', RI:'Proper Noun',
  C:'Relative Pronoun', D:'Demonstrative Pronoun', F:'Reflexive Pronoun',
  I:'Interrogative Pronoun', K:'Correlative Pronoun', Q:'Correlative Pronoun',
  S:'Possessive Pronoun', X:'Indefinite Pronoun',
};
const MORPH_CASE = {
  N:{l:'Nominative', d:'subject of the verb'},
  G:{l:'Genitive',   d:'possession or relationship'},
  D:{l:'Dative',     d:'indirect object, location, or means'},
  A:{l:'Accusative', d:'direct object'},
  V:{l:'Vocative',   d:'direct address'},
};
const MORPH_NUM  = { S:'Singular', P:'Plural' };
const MORPH_GEN  = { M:'Masculine', F:'Feminine', N:'Neuter' };
const MORPH_TENSE = {
  P:{l:'Present',     d:'action in progress (or a general truth)'},
  I:{l:'Imperfect',   d:'ongoing past action'},
  F:{l:'Future',      d:'future action'},
  A:{l:'Aorist',      d:'action viewed as a whole (past in statements)'},
  R:{l:'Perfect',     d:'completed with present result'},
  L:{l:'Pluperfect',  d:'completed past with past result'},
  '2A':{l:'2nd Aorist', d:'action viewed as a whole (2nd form)'},
  '2R':{l:'2nd Perfect',d:'completed with present result (2nd form)'},
};
const MORPH_VOICE = {
  A:{l:'Active',         d:'subject performs the action'},
  M:{l:'Middle',         d:'subject acts for itself'},
  P:{l:'Passive',        d:'subject receives the action'},
  E:{l:'Middle or Passive', d:'the form fits both; context decides'},
  D:{l:'Middle (no active form)', d:'middle form; English often says it actively'},
  O:{l:'Passive (no active form)', d:'passive form; English often says it actively'},
  N:{l:'Middle or Passive (no active form)', d:'middle or passive form; English often says it actively'},
  Q:{l:'Impersonal Active', d:'used without a personal subject: “it is …”'},
  X:{l:'No voice stated', d:''},
};
const MORPH_MOOD = {
  I:{l:'Indicative',  d:'presents as actual (statement or question)'},
  S:{l:'Subjunctive', d:'possibility or contingency'},
  O:{l:'Optative',    d:'wish or remote possibility'},
  M:{l:'Imperative',  d:'command'},
  N:{l:'Infinitive',  d:'verbal noun'},
  P:{l:'Participle',  d:'verbal adjective'},
};
const MORPH_PERSON = { '1':'1st Person', '2':'2nd Person', '3':'3rd Person' };
// Degree suffix on adjectives, adverbs and a few nouns: A-NSM-C, ADV-S.
const MORPH_DEGREE = {
  C:{l:'Comparative', d:'“more …, …-er”'},
  S:{l:'Superlative', d:'“most …, …-est”, or “very …”'},
};

function decodeMorph(code) {
  if (!code) return [];
  const rows = [];

  const segs = code.split('-');
  const posRaw = segs[0];
  const vSegs  = segs.slice(1);

  // Indeclinable words — just show part of speech
  const INDECLINABLE = { PREP:1, CONJ:1, ADV:1, PART:1, INJ:1, PRT:1, COND:1, HEB:1, ARAM:1 };
  if (INDECLINABLE[posRaw]) {
    const out = [{ label:'Part of Speech', value: MORPH_POS[posRaw] || posRaw, desc:'' }];
    const deg = MORPH_DEGREE[vSegs[vSegs.length - 1]];
    if (deg && vSegs.length === 1) out.push({ label:'Degree', value: deg.l, desc: deg.d });
    return out;
  }

  // Detect 2nd aorist/perfect prefix on verb segments
  let tensePrefix = '';
  if (vSegs[0] && /^2[ARILP]/.test(vSegs[0])) {
    tensePrefix = '2';
    vSegs[0] = vSegs[0].substring(1);
  }

  const posLabel = MORPH_POS[posRaw];
  if (posLabel) rows.push({ label:'Part of Speech', value: posLabel, desc:'' });

  if (posRaw === 'V') {
    // Verb: [TVM]-[PN or CNG]
    const tvm = vSegs[0] || '';
    const pn  = vSegs[1] || '';
    const t = tensePrefix + tvm[0];
    const v = tvm[1];
    const m = tvm[2];
    const tObj = MORPH_TENSE[t] || MORPH_TENSE[tvm[0]];
    if (tObj) rows.push({ label:'Tense', value: tObj.l, desc: tObj.d });
    const vObj = MORPH_VOICE[v];
    if (vObj) rows.push({ label:'Voice', value: vObj.l, desc: vObj.d });
    const mObj = MORPH_MOOD[m];
    if (mObj) rows.push({ label:'Mood',  value: mObj.l, desc: mObj.d });
    if (m === 'N') {
      // infinitive — no person/number
    } else if (m === 'P') {
      // participle — case/number/gender
      const c = MORPH_CASE[pn[0]];
      const n = MORPH_NUM[pn[1]];
      const g = MORPH_GEN[pn[2]];
      if (c) rows.push({ label:'Case',   value: c.l, desc: c.d });
      if (n) rows.push({ label:'Number', value: n,   desc: '' });
      if (g) rows.push({ label:'Gender', value: g,   desc: '' });
    } else if (pn) {
      const person = MORPH_PERSON[pn[0]];
      const num    = MORPH_NUM[pn[1]];
      if (person) rows.push({ label:'Person', value: person, desc:'' });
      if (num)    rows.push({ label:'Number', value: num,    desc:'' });
    }

  } else if (posRaw === 'P' || posRaw === 'PRON') {
    // Personal pronoun: P-1AS (1st/2nd person: person+case+num) or P-APM (3rd: CNG)
    const seg = vSegs[0] || '';
    if (seg[0] === '1' || seg[0] === '2') {
      const person = MORPH_PERSON[seg[0]];
      const c = MORPH_CASE[seg[1]];
      const n = MORPH_NUM[seg[2]];
      if (person) rows.push({ label:'Person', value: person, desc:'' });
      if (c) rows.push({ label:'Case',   value: c.l, desc: c.d });
      if (n) rows.push({ label:'Number', value: n,   desc: '' });
    } else {
      const c = MORPH_CASE[seg[0]];
      const n = MORPH_NUM[seg[1]];
      const g = MORPH_GEN[seg[2]];
      if (c) rows.push({ label:'Case',   value: c.l, desc: c.d });
      if (n) rows.push({ label:'Number', value: n,   desc: '' });
      if (g) rows.push({ label:'Gender', value: g,   desc: '' });
    }

  } else if (posRaw === 'F') {
    // Reflexive pronoun: F-[person]CNG  e.g. F-1APM = 1st person Acc Pl Masc
    const seg = vSegs[0] || '';
    const person = MORPH_PERSON[seg[0]];
    const c = MORPH_CASE[seg[1]];
    const n = MORPH_NUM[seg[2]];
    const g = MORPH_GEN[seg[3]];
    if (person) rows.push({ label:'Person', value: person, desc:'' });
    if (c) rows.push({ label:'Case',   value: c.l, desc: c.d });
    if (n) rows.push({ label:'Number', value: n,   desc: '' });
    if (g) rows.push({ label:'Gender', value: g,   desc: '' });

  } else if (posRaw === 'S') {
    // Possessive pronoun/adjective: S-[person][possessor_num]CNG
    // e.g. S-1SNSM = 1st person Singular-possessor, Nom Sg Masc ("my")
    //      S-1PNSF = 1st person Plural-possessor, Nom Sg Fem ("our")
    const seg = vSegs[0] || '';
    const person  = MORPH_PERSON[seg[0]];
    const posNum  = MORPH_NUM[seg[1]];   // possessor's number
    const c = MORPH_CASE[seg[2]];
    const n = MORPH_NUM[seg[3]];
    const g = MORPH_GEN[seg[4]];
    if (person) rows.push({ label:'Person',   value: person,  desc:'' });
    if (posNum) rows.push({ label:'Possessor', value: posNum, desc:'' });
    if (c) rows.push({ label:'Case',   value: c.l, desc: c.d });
    if (n) rows.push({ label:'Number', value: n,   desc: '' });
    if (g) rows.push({ label:'Gender', value: g,   desc: '' });

  } else if (['N','T','ADJ','A','R','C','D','I','K','Q','X'].includes(posRaw)) {
    // Standard CNG: Noun, Article, Adjective, Relative/Demonstrative/Interrogative/
    // Correlative/Indefinite pronouns — vSegs[0] is CNG (ignore any trailing -K variant marker)
    const cng = vSegs[0] || '';
    // Indeclinable subtypes: PRI = proper noun, NUI = numeral, LI/OI = other indeclinables
    if (cng === 'PRI' || cng === 'NUI' || cng === 'LI' || cng === 'OI') {
      const label = cng === 'PRI' ? 'Proper Noun (Indeclinable)' :
                    cng === 'NUI' ? 'Numeral (Indeclinable)' : 'Indeclinable';
      rows.push({ label:'Form', value: label, desc:'' });
    } else {
      const c = MORPH_CASE[cng[0]];
      const n = MORPH_NUM[cng[1]];
      const g = MORPH_GEN[cng[2]];
      if (c) rows.push({ label:'Case',   value: c.l, desc: c.d });
      if (n) rows.push({ label:'Number', value: n,   desc: '' });
      if (g) rows.push({ label:'Gender', value: g,   desc: '' });
    }
    const deg = vSegs.length > 1 && MORPH_DEGREE[vSegs[vSegs.length - 1]];
    if (deg) rows.push({ label:'Degree', value: deg.l, desc: deg.d });
  }

  return rows;
}
