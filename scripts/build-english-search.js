#!/usr/bin/env node
// English search for the Word Library: how the Berean Standard Bible translates
// every Greek (NT) and Hebrew (OT) word, with counts, so typing English finds
// the words actually translated that way, most-used first.
//
//   node scripts/build-english-search.js
//
// Writes data/english-search/greek.json and hebrew.json:
//   { "<Strong's>": [uses, [["<english>", count], …]] }
// The English is lowercased, with words the translators supplied ([brackets])
// and words that only carry a Hebrew prefix or suffix (and, the, his, …) taken
// out, so "and he went" counts as "went". The 10 most common renderings, plus any
// other used at least twice (up to 40), most common first; `uses` is every occurrence, translated or not.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'english-search');
global.window = global;

// Words a Hebrew prefix or suffix (or a Greek article) adds to the English.
// Kept when they are the whole rendering of a word with no prefix ("against",
// "not"), so those words can still be searched.
const FILLER = new Set(('a an the and or but nor so then also of to in on at by for with from into upon unto ' +
  'he she it they them his her hers its their theirs him i me my mine you your yours we us our ours ' +
  'thee thou thy thine ye who whom whose which that this these those is was were be been being am are ' +
  'will shall would should may might must can could let do did does have has had there here as').split(' '));
const MAX = 10, MAX_ALL = 40; // the 10 most common, then any used twice or more

const clean = s => String(s || '').replace(/n['’]t\b/gi, ' not').replace(/\[[^\]]*\]/g, ' ').replace(/[{}]/g, '')
  .toLowerCase().replace(/[’']s\b/g, '').replace(/[^a-z\s-]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
// The English a word stands for: content words only, unless the rendering is
// nothing but small words and the word carries no prefix.
function rendering(en, hasPrefix) {
  const t = clean(en);
  if (!t) return '';
  const content = t.split(' ').filter(w => !FILLER.has(w));
  if (content.length) return content.join(' ');
  return hasPrefix ? '' : t;
}

function finish(map) {
  const out = {};
  for (const [s, { n, r }] of map) {
    const top = [...r.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).filter(([, c], i) => i < MAX || (c >= 2 && i < MAX_ALL));
    out[s] = [n, top];
  }
  return out;
}
function add(map, s, en, hasPrefix) {
  if (!s) return;
  const m = map.get(s) || { n: 0, r: new Map() };
  map.set(s, m);
  m.n++;
  const r = rendering(en, hasPrefix);
  if (r) m.r.set(r, (m.r.get(r) || 0) + 1);
}

// Greek New Testament: the Berean's word-by-word alignment.
require(path.join(ROOT, 'rhema-bsb-align.js'));
const G = new Map();
for (const ch of Object.values(window.RhemaBSBAlign)) for (const vs of Object.values(ch)) for (const ws of Object.values(vs))
  for (const [s, en] of ws) add(G, String(s), en, false);

// Hebrew Old Testament: the Berean interlinear, lined up with the Hebrew words.
require(path.join(ROOT, 'rhema-ot-hebrew.js'));
const T = window.RhemaHebrewOT.text;
const H = new Map();
for (const book of Object.keys(T)) {
  const IL = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'hebrew-interlinear', `${book}.json`), 'utf8'));
  for (const [c, vs] of Object.entries(T[book])) for (const [v, ws] of Object.entries(vs)) ws.forEach((w, i) => {
    const row = IL[c]?.[v]?.[i] || [];
    const en = String(row[0] || '').replace(/^-$/, '');
    add(H, String(w[1]), en, /\|/.test(String(row[2] || '')) || /\//.test(String(w[2] || '')));
  });
}

fs.mkdirSync(OUT, { recursive: true });
for (const [name, map] of [['greek', G], ['hebrew', H]]) {
  const data = finish(map);
  const file = path.join(OUT, `${name}.json`);
  fs.writeFileSync(file, JSON.stringify(data));
  console.log(`${name}: ${Object.keys(data).length} words, ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}
