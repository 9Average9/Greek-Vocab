#!/usr/bin/env node
/* Interlinear alignment checks (node scripts/test-interlinear-align.js).

   Runs rhema-align.js over the whole NT, for both the Byzantine (RP2018) and
   critical (SBLGNT) texts, against the Berean word tables, and asserts known
   verses. Exits non-zero on a failed assertion.

     --stats   also print corpus-wide coverage numbers
*/
const path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = {};
for (const f of ['rhema-bsb-align.js', 'rhema-nt.js', 'rhema-critical.js', 'rhema-critical-fallbacks.js', 'rhema-msb.js', 'rhema-bsb.js', 'rhema-lexicon.js']) {
  require(path.join(ROOT, f));
}
const A = require(path.join(ROOT, 'rhema-align.js'));
const W = global.window;
const LEMMAS = A.buildLemmaIndex(W.RhemaLexicon);

// Minimal mirror of the app's _rhemaResolveWord numbering rules.
function strongsOf(tok) {
  let s = tok[1];
  if (!s && tok[0]) {
    const key = String(tok[0]).normalize('NFC').replace(/[⸀-⸏.,;··()]/g, '').toLowerCase();
    s = W.RhemaCriticalFallbacks[tok[0]] || W.RhemaCriticalFallbacks[key] || A.strongsForLemma(LEMMAS, tok[3]) || '';
  }
  if (String(s) === '1519' && /^A-/.test(tok[2] || '')) s = 1520;
  return s ? String(s) : '';
}
function verseRows(book, c, v) { return (((W.RhemaBSBAlign[book] || {})[c] || {})[v]) || null; }
function align(text, book, c, v) {
  const toks = ((text[book] || {})[c] || {})[v] || [];
  const rows = verseRows(book, c, v);
  const res = A.alignGreekToRows(toks.map(strongsOf), rows || [], {
    prev: verseRows(book, c, String(+v - 1)), next: verseRows(book, c, String(+v + 1)),
  });
  return { toks, res };
}
const TEXTS = { majority: W.RhemaNT.text, critical: W.RhemaCriticalNT.text };

let failures = 0;
function check(label, cond, detail) {
  if (cond) console.log('  ok   ' + label);
  else { failures++; console.log('  FAIL ' + label + (detail ? '\n       ' + detail : '')); }
}
function eng(mode, book, c, v, surface, nth = 0) {
  const { toks, res } = align(TEXTS[mode], book, c, v);
  let seen = 0;
  for (let i = 0; i < toks.length; i++) {
    if (toks[i][0].replace(/[⸀-⸏.,;··]/g, '') === surface && seen++ === nth) return res.english[i];
  }
  return undefined;
}

console.log('Greek → Berean rows');
check('John 1:1 λόγος → "Word"', eng('majority', 'JOH', '1', '1', 'λόγος') === 'Word');
check('Luke 1:13 εἶπεν (G3004 vs Berean G2036) → "said"', /said/i.test(eng('majority', 'LUK', '1', '13', 'Εἶπεν') || eng('majority', 'LUK', '1', '13', 'εἶπεν') || ''),
  'got ' + JSON.stringify(eng('majority', 'LUK', '1', '13', 'εἶπεν')));
check('Mark 1:22 διδαχῇ → "teaching"', eng('majority', 'MAR', '1', '22', 'διδαχῇ') === 'teaching');
check('Mark 1:22 ἐδίδασκεν → "He taught"', eng('majority', 'MAR', '1', '22', 'διδάσκων') === 'He taught' || eng('majority', 'MAR', '1', '22', 'ἐδίδασκεν') === 'He taught',
  'got ' + JSON.stringify([eng('majority', 'MAR', '1', '22', 'διδάσκων'), eng('majority', 'MAR', '1', '22', 'ἐδίδασκεν')]));
{
  const a = eng('majority', 'MAT', '12', '25', 'αὐτῶν'), b = eng('majority', 'MAT', '12', '25', 'αὐτοῖς');
  check('Matt 12:25 αὐτῶν/αὐτοῖς not swapped', !/them/i.test(a || '') && !/their/i.test(b || ''), `αὐτῶν=${a} αὐτοῖς=${b}`);
}
{
  const { toks, res } = align(TEXTS.critical, '2CO', '13', '13');
  const i = toks.findIndex(t => /ἁγίου/.test(t[0]));
  check('2 Cor 13:13 (SBL "grace" verse) ἁγίου is not "saints"', !/saints/i.test(res.english[i] || ''), `got ${res.english[i]} via ${res.region}`);
}

// Ordered-alignment invariant: two tokens with the same Strong's never cross.
function crossings(mode) {
  let n = 0;
  const T = TEXTS[mode];
  for (const b in W.RhemaBSBAlign) for (const c in W.RhemaBSBAlign[b]) for (const v in W.RhemaBSBAlign[b][c]) {
    const { toks, res } = align(T, b, c, v);
    const last = {};
    toks.forEach((t, i) => {
      const s = strongsOf(t); const j = res.rowIdx[i];
      if (!s || j < 0 || res.region !== 'own') return;
      if (last[s] != null && j < last[s]) n++;
      last[s] = j;
    });
  }
  return n;
}

console.log('\nVersion bridge');
function bridge(book, c, v, text, mode = 'majority') {
  const { toks, res } = align(TEXTS[mode], book, c, v);
  return { toks, out: A.bridgeToVersion(toks.map((t, i) => ({ bsb: res.english[i] })), text) };
}
function under(r, surface, nth = 0) {
  let seen = 0;
  for (let i = 0; i < r.toks.length; i++) if (r.toks[i][0].replace(/[⸀-⸏.,;··]/g, '') === surface && seen++ === nth) return r.out[i];
  return null;
}
{
  // NIV wording, quoted for a test fixture.
  const r = bridge('MAR', '1', '22', 'The people were amazed at his teaching, because he taught them as one who had authority, not as the teachers of the law.');
  const art = under(r, 'τῇ');
  check('NIV Mark 1:22 article τῇ does not take the supplied "The"', !art || art.text.toLowerCase() !== 'the', JSON.stringify(art));
  const amazed = under(r, 'ἐξεπλήσσοντο');
  check('NIV Mark 1:22 ἐξεπλήσσοντο → "amazed"', /amazed/.test(amazed?.text || ''), JSON.stringify(amazed));
  const scribes = under(r, 'γραμματεῖς');
  check('NIV Mark 1:22 γραμματεῖς → "teachers of the law" (inferred)', /teachers/.test(scribes?.text || '') && scribes.kind === 'inferred', JSON.stringify(scribes));
  const kai = r.toks.map((t, i) => t[0] === 'καὶ' || t[0] === 'Καὶ' ? r.out[i] : null).filter(Boolean);
  check('NIV Mark 1:22 the καί before οὐχ is "not"-adjacent or none, never the first-word "and"', kai.every(x => x.text !== 'The'), JSON.stringify(kai));
}
{
  const text = W.RhemaMSB.JOH['3']['16'];
  const r = bridge('JOH', '3', '16', text);
  const loved = under(r, 'ἠγάπησεν');
  check('bridge returns exact character offsets', loved && text.slice(loved.start, loved.end) === loved.text, JSON.stringify(loved));
}
{
  const msb = W.RhemaMSB.MAR['1']['22'];
  const r = bridge('MAR', '1', '22', msb);
  // Found = a match, or a best match (≈) for a small word that repeats in the sentence.
  const matched = r.out.filter(o => o.kind === 'match' || o.kind === 'inferred').length, words = r.out.filter(o => o.kind !== 'none').length;
  check(`MSB Mark 1:22 near-complete (${matched}/${words})`, matched >= words - 1, JSON.stringify(r.out));
}
{
  const r = bridge('JOH', '3', '16', W.RhemaMSB.JOH['3']['16']);
  const loved = under(r, 'ἠγάπησεν');
  check('MSB John 3:16 ἠγάπησεν → "loved"', /loved/.test(loved?.text || ''), JSON.stringify(loved));
  const one = under(r, 'μονογενῆ');
  check('MSB John 3:16 μονογενῆ → "only begotten"/"one and only"', /only/.test(one?.text || ''), JSON.stringify(one));
}
check('older English stems: curseth/curses/cursed, shewed/show, believest/believe, seeth/sees, spake/speak',
  A.stem('curseth') === A.stem('curses') && A.stem('cursed') === A.stem('curses') && A.stem('shewed') === A.stem('show') &&
  A.stem('believest') === A.stem('believe') && A.stem('seeth') === A.stem('sees') && A.stem('spake') === A.stem('speak') &&
  A.stem('priest') !== A.stem('pry') && A.stem('harvest') === 'harvest');
{
  // A version's own wording, learned from other verses, turns a guess into a
  // match: NIV "teachers of the law" for γραμματεῖς in Mark 1:22.
  const text = 'The people were amazed at his teaching, because he taught them as one who had authority, not as the teachers of the law.';
  const { toks, res } = align(TEXTS.majority, 'MAR', '1', '22');
  const items = toks.map((t, i) => ({ bsb: res.english[i], key: strongsOf(t) }));
  const table = new Map();
  A.learnRenderings([{ key: '1122' }], [{ text: 'teachers of the law', kind: 'match' }], table);
  A.learnRenderings([{ key: '1122' }], [{ text: 'teachers of the law', kind: 'match' }], table);
  items.forEach(it => { it.learned = A.learnedFor(table, it.key); });
  const out = A.bridgeToVersion(items, text);
  const i = toks.findIndex(t => /γραμματ/.test(t[0]));
  check('learned wording: NIV Mark 1:22 γραμματεῖς → "teachers of the law" as a match', out[i] && /teachers/.test(out[i].text) && out[i].kind === 'match' && out[i].via === 'learned', JSON.stringify(out[i]));
}
check('lemma lookup: οὕτω(ς) → G3779, οἶδα → G1492; γαμίζω is NOT γεμίζω',
  A.strongsForLemma(LEMMAS, 'οὕτω(ς)') === '3779' && A.strongsForLemma(LEMMAS, 'οἶδα') === '1492' && A.strongsForLemma(LEMMAS, 'γαμίζω') !== '1072');
check('critical lemmas spelled unlike Strong\'s: Μωϋσῆς → G3475, νοέω → G3539, Δαυίδ → G1138, ἐλεάω → G1653',
  A.strongsForLemma(LEMMAS, 'Μωϋσῆς') === '3475' && A.strongsForLemma(LEMMAS, 'νοέω') === '3539' && A.strongsForLemma(LEMMAS, 'Δαυίδ') === '1138' && A.strongsForLemma(LEMMAS, 'ἐλεάω') === '1653');
check('no look-alike lemma guesses: δεσμός → G1199 (not δέσμιος), στεῖρα → G4723 (not σειρά), χρυσοῦς → G5552, Τίτιος left to its own entry',
  A.strongsForLemma(LEMMAS, 'δεσμός') === '1199' && A.strongsForLemma(LEMMAS, 'στεῖρα') === '4723' && A.strongsForLemma(LEMMAS, 'χρυσοῦς') === '5552' &&
  A.strongsForLemma(LEMMAS, 'Τίτιος') === '' && A.strongsForLemma(LEMMAS, 'Μαθθαῖος') === '3156');
{
  // Byzantine "Ἔρχου καὶ ἴδε": ἴδε is "see!", never the next sentence's "I looked".
  for (const v of ['1', '5', '7']) {
    const { toks, res } = align(TEXTS.majority, 'REV', '6', v);
    const i = toks.findIndex(t => t[0] === 'ἴδε');
    check(`Rev 6:${v} ἴδε is not "I looked"`, i >= 0 && !/looked/.test(res.english[i] || ''), JSON.stringify(res.english[i]));
  }
  // A rendering doesn't run across punctuation into another word's English.
  // (with each word's dictionary gloss, as the app passes it)
  const glossBridge = (book, c, v) => {
    const { toks, res } = align(TEXTS.majority, book, c, v);
    const items = toks.map((t, i) => ({ bsb: res.english[i], gloss: String((W.RhemaLexicon[strongsOf(t)] || {}).brief || '').split(/[;,(]/)[0] }));
    return { toks, out: A.bridgeToVersion(items, W.RhemaMSB[book][c][v]) };
  };
  const r = glossBridge('MAT', '1', '10');
  const amon = r.out.filter((o, i) => /Ἀμ/.test(r.toks[i][0])).map(o => o.text);
  check('MSB Matt 1:10 each Ἀμών is one "Amon", not "Amon, Amon"', amon.every(t => t === 'Amon'), JSON.stringify(amon));
  // A word the Berean leaves without English gets no guessed "the"/"and".
  const r2 = glossBridge('ROM', '4', '5');
  check('MSB Rom 4:5 untranslated article ἡ takes no "the"', r2.out.every((o, i) => !(r2.toks[i][0] === 'ἡ' && o.text)), JSON.stringify(r2.out.filter((o, i) => r2.toks[i][0] === 'ἡ')));
}
check('translit of surface forms', A.translitGreek('ἠγάπησεν') === 'ēgapēsen' && A.translitGreek('υἱὸν') === 'huion' && A.translitGreek('ἄγγελος') === 'angelos' && A.translitGreek('ῥῆμα') === 'rhēma');
{
  const s = A.stem;
  check('stems: teacher/teachers, father/fathers, love/loved/loves/loving, said/say', s('teacher') === s('teachers') && s('father') === s('fathers') && new Set(['love', 'loved', 'loves', 'loving'].map(s)).size === 1 && s('said') === s('say'));
}

if (process.argv.includes('--stats')) {
  console.log('\nCorpus coverage');
  for (const mode of ['majority', 'critical']) {
    let tok = 0, aligned = 0, verses = 0, low = 0;
    const T = TEXTS[mode];
    for (const b in T) for (const c in T[b]) for (const v in T[b][c]) {
      const { toks, res } = align(T, b, c, v);
      verses++; tok += toks.length;
      aligned += res.english.filter(e => e != null).length;
      if (res.ratio < 0.45) low++;
    }
    console.log(`  ${mode}: ${aligned}/${tok} tokens aligned (${(100 * aligned / tok).toFixed(1)}%), ${low} of ${verses} verses withheld as unreliable, same-Strong's crossings: ${crossings(mode)}`);
  }
}

console.log(failures ? `\n${failures} failure(s)` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
