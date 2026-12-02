#!/usr/bin/env node
// "Meaning here" for Hebrew words: merge the per-meaning English keyword lists
// (data/hebrew-sense-keys.jsonl, one {"s": <Strong's>, "keys": [[…], …]} per
// line, in prose.senseLabels order) into the Hebrew word studies as
// `senseKeys`, and report how often a verse gets a confident answer.
//
//   node scripts/build-hebrew-senses.js [--dry]
//
// The keyword lists were drafted from each word's Berean (BSB) renderings across
// the Old Testament; js/reader/hebrew-senses.js is the matcher the app runs, and
// this script runs the very same code. A keyword that stems the same as one
// under another meaning of the word is dropped from both (it could only tie).
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const DRY = process.argv.includes('--dry');
const D = path.join(ROOT, 'data', 'deep-hebrew-lexicon');
const sb = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/reader/hebrew-senses.js'), 'utf8'), sb);
const { hebSenseFor, hebSenseAround, _hebSenseStem } = sb;

const keys = {};
for (const line of fs.readFileSync(path.join(ROOT, 'data', 'hebrew-sense-keys.jsonl'), 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line);
  keys[r.s] = r.keys;
}

// Drop keywords whose stems collide across two meanings of the same word.
let dropped = 0;
for (const [s, lists] of Object.entries(keys)) {
  const owner = new Map();
  const id = k => { const n = String(k).toLowerCase().replace(/[-‐‑]/g, ' ').replace(/\s+/g, ' ').trim(); return n.includes(' ') ? n : _hebSenseStem(n); };
  lists.forEach((list, i) => list.forEach(k => {
    const st = id(k);
    if (owner.has(st) && owner.get(st) !== i) owner.set(st, -1); else if (!owner.has(st)) owner.set(st, i);
  }));
  keys[s] = lists.map(list => list.filter(k => { const ok = owner.get(id(k)) !== -1; if (!ok) dropped++; return ok; }));
}

// Every Hebrew word with its BSB English, to measure coverage.
global.window = global;
require(path.join(ROOT, 'rhema-ot-hebrew.js'));
const T = window.RhemaHebrewOT.text;
const stats = {}; // s → [assigned, total]
// s → per meaning: verses (Hebrew numbering, each once, in Bible order) and
// how often each English rendering was used for it.
const uses = {};
const REF_CAP = 60;
for (const book of window.RhemaHebrewOT.books || Object.keys(T)) {
  const IL = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'hebrew-interlinear', `${book}.json`), 'utf8'));
  for (const [c, vs] of Object.entries(T[book] || {})) for (const [v, ws] of Object.entries(vs)) ws.forEach((w, i) => {
    const s = String(w[1]); if (!keys[s]) return;
    const en = String(IL[c]?.[v]?.[i]?.[0] || '').replace(/\[[^\]]*\]\s*/g, '').replace(/[{}]/g, '').trim();
    const st = (stats[s] = stats[s] || [0, 0]);
    st[1]++;
    const k = en ? hebSenseFor(keys[s], en, hebSenseAround(IL[c]?.[v], i)) : -1;
    const u = (uses[s] = uses[s] || { n: keys[s].map(() => 0), u: 0, refs: keys[s].map(() => []), seen: keys[s].map(() => new Set()), ren: keys[s].map(() => new Map()) });
    if (k < 0) { u.u++; return; }
    st[0]++;
    u.n[k]++;
    const ref = `${book} ${c}:${v}`;
    if (!u.seen[k].has(ref)) { u.seen[k].add(ref); if (u.refs[k].length < REF_CAP) u.refs[k].push(ref); }
    const r = en.toLowerCase();
    const m = u.ren[k];
    if (!m.has(r)) m.set(r, { n: 0, ref, en });
    m.get(r).n++;
  });
}
// The compact form stored on each study: counts, unsorted count, verses, and
// one example per meaning: the first verse with its most common English.
function senseUse(s) {
  const u = uses[s];
  if (!u) return null;
  const ex = u.ren.map(m => { const top = [...m.values()].sort((a, b) => b.n - a.n)[0]; return top ? [top.ref, top.en] : null; });
  return { n: u.n, u: u.u, refs: u.refs, ex };
}

// Merge into the study shards (only the senseKeys field changes).
let merged = 0, mismatched = 0;
for (const f of fs.readdirSync(D).filter(f => /^shard/.test(f))) {
  const file = path.join(D, f);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  let changed = false;
  for (const [s, e] of Object.entries(data)) {
    const k = keys[s];
    const labels = e.prose?.senseLabels || [];
    if (!k) { if (e.senseKeys || e.senseUse) { delete e.senseKeys; delete e.senseUse; changed = true; } continue; }
    if (k.length !== labels.length) { mismatched++; continue; }
    if (k.every(l => !l.length)) { if (e.senseKeys || e.senseUse) { delete e.senseKeys; delete e.senseUse; changed = true; } continue; }
    e.senseKeys = k; merged++; changed = true;
    const use = senseUse(s);
    if (use) e.senseUse = use; else delete e.senseUse;
  }
  if (changed && !DRY) fs.writeFileSync(file, JSON.stringify(data));
}

const tot = Object.values(stats).reduce((a, [x, n]) => [a[0] + x, a[1] + n], [0, 0]);
console.log(`keyword lists: ${Object.keys(keys).length} words; merged ${merged}; label-count mismatches ${mismatched}; stem-colliding keywords dropped ${dropped}`);
console.log(`occurrences of multi-meaning words with a confident "Meaning here": ${tot[0].toLocaleString()} of ${tot[1].toLocaleString()} (${Math.round(100 * tot[0] / tot[1])}%)`);
if (DRY) console.log('(dry run: nothing written)');
