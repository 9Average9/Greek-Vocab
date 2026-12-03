#!/usr/bin/env node
// Critical text (rhema-critical.js): Strong's numbers that the lemma → number
// lookup in build-rhema-critical.js (and the app's lemma fallback) got wrong,
// checked word by word against STEPBible's TAGNT (SBL edition words).
//
// SBLGNT files some words under a lemma that Strong's splits in two, and a few
// lemmas are spelled so that the nearest Strong's headword is a different word:
//   ἱερόν "temple" (G2411) is filed under the adjective ἱερός "sacred" (G2413);
//   μακράν "far off" (adverb, G3112) under μακρός "long" (G3117);
//   δεῖ / ἔδει / δέον "it is necessary" (G1163) and δέομαι "ask" (G1189) under
//     δέω "bind" (G1210) — fix-critical-homographs.js catches most, not all;
//   Ἠλί the name (Heli, Luke 3:23, G2242) vs ἠλί "my God" (G2241);
//   the material adjectives χρυσοῦς "golden" (G5552), ἀργυροῦς (G693),
//     σιδηροῦς (G4603), χαλκοῦς (G5470) vs the metals themselves;
//   δεσμός "bond" (G1199) vs δέσμιος "prisoner" (G1198), and others below.
// John 6:17 ἤρχοντο "they were going" is ἔρχομαι, not ἄρχω (MorphGNT lemma).
//
// Idempotent. Run after build-rhema-critical.js and fix-critical-homographs.js:
//   node scripts/build-rhema-critical.js [--src DIR]
//   node scripts/fix-critical-homographs.js
//   node scripts/fix-critical-strongs.js
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const file = path.join(R, 'rhema-critical.js');
const src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('window.RhemaCriticalNT = ') + 'window.RhemaCriticalNT = '.length;
const data = JSON.parse(src.slice(a, src.lastIndexOf(';')));
const key = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ').replace(/[^α-ω]/g, '');

// Lemmas that always mean one Strong's entry (the lemma lookup picked a
// look-alike: δεσμός → δέσμιος, στεῖρα → σειρά, Ἄρειος → ἀχρεῖος…).
const BY_LEMMA = {
  'δεσμός': 1199, 'χρυσοῦς': 5552, 'ἀργυροῦς': 693, 'σιδηροῦς': 4603, 'χαλκοῦς': 5470,
  'στεῖρα': 4723, 'τετραπλοῦς': 5073, 'Ἄρειος': 697, 'Ἰωανάν': 2490, 'Ἠλί': 2242,
};
const IMPERSONAL_DEI = new Set(['δει', 'εδει', 'δεη', 'δεον', 'δεοντα']); // δέῃ: "if it must"

const counts = {};
const set = (w, n, why) => { if (String(w[1]) !== String(n)) { w[1] = n; counts[why] = (counts[why] || 0) + 1; } };
for (const b in data.text) for (const c in data.text[b]) for (const v in data.text[b][c]) {
  const ws = data.text[b][c][v];
  ws.forEach((w, i) => {
    const lemma = String(w[3] || '').normalize('NFC');
    const k = key(w[0]);
    if (BY_LEMMA[lemma]) return set(w, BY_LEMMA[lemma], lemma);
    // ἱερόν "temple" is the neuter singular used as a noun; the plural τὰ
    // ἱερά is "sacred things / writings" (1 Cor 9:13, 2 Tim 3:15).
    if (lemma === 'ἱερός' && /^A-.SN/.test(w[2])) return set(w, 2411, 'ἱερόν');
    // μακράν on its own is the adverb "far off"; next to a feminine noun it
    // is the adjective ("to a distant country", Luke 15:13, 19:12).
    if (lemma === 'μακρός' && k === 'μακραν') {
      const nounNear = [ws[i - 1], ws[i + 1]].some(x => x && /^N-ASF/.test(x[2]));
      if (!nounNear) return set(w, 3112, 'μακράν');
    }
    if (lemma === 'δέω') {
      if (IMPERSONAL_DEI.has(k)) return set(w, 1163, 'δεῖ');
      // δέομαι "ask, beg": δέομαι, δεόμενοι, ἐδεήθη, δεήθητε, ἐδεῖτο.
      if (/^ε?δε(ομ|η)/.test(k) || k === 'εδειτο') return set(w, 1189, 'δέομαι');
    }
    if (b === 'JOH' && c === '6' && v === '17' && lemma === 'ἄρχω' && k === 'ηρχοντο') {
      w[3] = 'ἔρχομαι';
      return set(w, 2064, 'ἔρχομαι (John 6:17)');
    }
  });
}
fs.writeFileSync(file, src.slice(0, a) + JSON.stringify(data) + src.slice(src.lastIndexOf(';')));
console.log('retagged', Object.values(counts).reduce((s, n) => s + n, 0), 'words', counts);
