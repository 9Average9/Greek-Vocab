#!/usr/bin/env node
// Build rhema-genealogy-layout.js: which names to chip, and how to lay out,
// every genealogy verse listed in scripts/genealogy/passages.js.
//
// Names: a capitalized word in the MSB verse counts as a name when the Hebrew
// interlinear tags that name as a proper noun somewhere in the Old Testament
// (data/hebrew-interlinear, "N-proper"), or it is a people name ending in
// -ite/-ites. Matthew 1 and Luke 3 use the capitalized words of the verse
// (they are almost all names) minus the stop list.
//
// Every verse is checked: the layout, run on the MSB text by the same code the
// reader uses, must give back the verse word for word, and every name must be
// found. A chain verse whose rows don't come out as its clauses say is written
// as a list verse instead. Run with --outline to print a review outline.
//
//   node scripts/genealogy/build.js [--outline]
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..', '..');
const PASSAGES = require('./passages.js');
const GL = require(path.join(R, 'js/reader/genealogy-layout.js'));

global.window = {};
require(path.join(R, 'rhema-msb.js'));
const MSB = window.RhemaMSB;

// ── Name dictionary from the Hebrew proper-noun tags ─────────────────────────
const NAME_KEYS = new Set();
const MALE_KEYS = new Set(); // tagged as a man (or a people) somewhere
const dir = path.join(R, 'data/hebrew-interlinear');
for (const f of fs.readdirSync(dir)) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const ch of Object.values(d)) for (const v of Object.values(ch)) for (const w of v) {
    if (!w || !/N-proper/.test(w[2] || '')) continue;
    const male = /N-proper-m/.test(w[2]);
    for (const tok of String(w[0]).split(/[\s,;:.()]+/)) {
      if (!/^[A-Z]/.test(tok)) continue;
      NAME_KEYS.add(GL.glNameKey(tok));
      if (male) MALE_KEYS.add(GL.glNameKey(tok));
    }
  }
}
// Places: in the app's Bible Atlas and never a man's name. These stay plain
// text, so only people (and peoples) become chips.
require(path.join(R, 'bible-atlas.js'));
const PLACE_KEYS = new Set();
for (const p of window.BIBLE_ATLAS || []) {
  const k = GL.glNameKey(p.name);
  if (!MALE_KEYS.has(k)) PLACE_KEYS.add(k);
}
// Ordinary English words that the Hebrew name list happens to contain; at the
// start of a sentence ("If", "May", "Later") they are not names.
const ENGLISH = new Set(('if may like later one while moreover afterward afterwards before because therefore again even ' +
  'thus here indeed every other others only since until during although many yet or not no nor furthermore likewise ' +
  'besides whoever where what why how behold look see go come let do please surely truly out up down over under ' +
  'through between above below beyond within without concerning regarding instead rather just such same another ' +
  'everyone whatever however additionally meanwhile finally then there were was are is am be been being have had has').split(' '));

const STOP = new Set(['He', 'His', 'Him', 'Himself', 'You', 'Your', 'My', 'Me', 'We', 'Us', 'Our', 'LORD', 'Lord', 'God', 'I', 'The', 'And', 'These', 'This', 'Now', 'So', 'When', 'Then', 'After',
  'All', 'In', 'From', 'Of', 'His', 'Her', 'Their', 'They', 'He', 'She', 'It', 'But', 'For', 'At', 'As', 'Next', 'Altogether',
  'Total', 'Who', 'Whose', 'Each', 'Both', 'Also', 'Among', 'Including', 'On', 'Some', 'By', 'To', 'With', 'Those', 'There',
  'Most', 'High', 'Messiah', 'Christ', 'Spirit', 'Holy', 'Son', 'Father', 'Ruler', 'King', 'Kings', 'Tent', 'Meeting',
  'Ark', 'Covenant', 'Sabbath', 'Passover', 'River', 'Sea', 'Mount', 'Valley', 'House', 'Temple', 'Gate', 'Pass',
  'Salt', 'Wilderness', 'Book', 'Chronicles', 'Records', 'Genealogical', 'Levites', 'Levite', 'Nethinim', 'Israelites']);
for (const w of ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'First', 'Second', 'Third', 'Judean']) STOP.add(w);
const STOP_KEYS = new Set([...STOP].map(GL.glNameKey));

// Women in these lists. The Hebrew tags them like places (feminine), so a
// feminine-only name is read as a place unless it is here.
const WOMEN = new Set(['Adah', 'Zillah', 'Naamah', 'Milcah', 'Rebekah', 'Reumah', 'Keturah', 'Hagar', 'Sarah', 'Bilhah',
  'Leah', 'Rachel', 'Zilpah', 'Basemath', 'Matred', 'Dinah', 'Asenath', 'Jochebed', 'Elisheba', 'Mahlah', 'Hoglah',
  'Miriam', 'Bath-shua', 'Abigail', 'Jerioth', 'Ephrath', 'Ephrathah', 'Atarah', 'Acsah', 'Ahinoam', 'Haggith', 'Abital',
  'Eglah', 'Bathsheba', 'Hazzelelponi', 'Naarah', 'Bithiah', 'Hammolecheth', 'Baara', 'Hodesh', 'Ruth', 'Abijah',
  // men the tags leave unmarked
  'Sabtah', 'Sabta', 'Putiel', 'Eleadah', 'Ahiman',
  // people who share a name with a place in the Atlas
  'Havilah', 'Tamar', 'Tirzah'].map(GL.glNameKey));
// Places that share a man's name somewhere, plus those the context rule misses.
const PLACES = new Set(['Babylon', 'Erech', 'Accad', 'Calneh', 'Assyria', 'Nineveh', 'Resen', 'Egypt', 'Ur', 'Gaza',
  'Sodom', 'Gomorrah', 'Admah', 'Zeboiim', 'Gerar', 'Jerusalem', 'Persia', 'Euphrates', 'Bethlehem', 'Canaanite',
  'Ono', 'Hadid', 'Lod', 'Geba']);
const PLACE_BEFORE = /(?:\b(?:in|into|toward|as far as|land of|country of|city of|cities of|towns of|region of|plain of|hill country of|settled from)|\b[Ii]n the land of)\s+$/;

// Towns in particular verses that share a name with a person elsewhere.
const PLACE_AT = {
  'GEN 25:18': ['Shur'], 'GEN 36:33': ['Bozrah'], '1CH 1:44': ['Bozrah'], '1CH 2:23': ['Geshur'],
  '1CH 3:1': ['Jezreel', 'Carmel'], '1CH 3:2': ['Geshur'], '1CH 4:23': ['Gederah'], '1CH 4:29': ['Bilhah'],
  '1CH 4:31': ['Shaaraim'], '1CH 4:32': ['Etam', 'Rimmon', 'Ashan'], '1CH 4:39': ['Gedor'], '1CH 5:8': ['Baal-meon'],
  '1CH 5:23': ['Baal-hermon'], '1CH 5:26': ['Hara'], '1CH 7:21': ['Gath'], '1CH 7:28': ['Shechem'], '1CH 8:13': ['Gath'],
  'EZR 2:23': ['Anathoth'], 'EZR 2:26': ['Ramah'], 'EZR 2:28': ['Ai'], 'NEH 7:27': ['Anathoth'], 'NEH 7:30': ['Ramah'],
  'NEH 7:32': ['Ai'], 'NEH 7:33': ['Nebo'], '1CH 2:55': ['Jabez'],
};
// Founders' towns listed as a family's descendants.
// Verses whose names are a line of descent, not brothers, so they run as chain
// rows: 'each' gives every name its own row, 'semi' a row per "; " clause, and
// an array the rows themselves.
const ROWS_AT = {
  '1CH 1:1': 'each', '1CH 1:2': 'each', '1CH 1:3': 'each',
  '1CH 1:24': 'each', '1CH 1:25': 'each', '1CH 1:26': 'each', '1CH 1:27': [['Abram', 'Abraham']],
  '1CH 24:20': 'semi', '1CH 24:22': 'semi', '1CH 24:24': 'semi', '1CH 24:25': 'semi',
};
const NAME_AT = { '1CH 2:53': ['Kiriath-jearim'], '1CH 2:54': ['Bethlehem', 'Atroth-beth-joab'] };
// Names the Hebrew tags don't give as names but the MSB does.
const EXTRA_NAMES = new Set(['Haroeh', 'Beno']);
// Israel, Judah and Edom as the nation rather than the man.
const NATION = new Set(['Israel', 'Edom']);
const NATION_BEFORE = /\b(?:God of|men of|king of|Kings of|chiefs of|all|upon|from|for)\s+$/;
// "X the father of Bethlehem": the founder of a town is named in the line.
const FOUNDER_BEFORE = /\bfather of\s+$/;
let CUR_KEY = '';

function namesIn(text, book) {
  const nt = book === 'MAT' || book === 'LUK';
  const out = [];
  for (const w of GL.glWords(text)) {
    const t = w.w;
    if (!/^[A-Z]/.test(t) || STOP.has(t)) continue;
    const before = text.slice(0, w.s).replace(/\s+$/, '');
    const initial = !before || /[.;!?“"(]$/.test(before);
    if (initial && ENGLISH.has(t.toLowerCase()) && !/^(?:[’']s\b| was the father| fathered| became| son of| had | lived)/.test(text.slice(w.e))) continue;
    const key = GL.glNameKey(t);
    if ((PLACE_AT[CUR_KEY] || []).includes(t)) continue;
    if (NATION.has(t) && NATION_BEFORE.test(text.slice(0, w.s))) continue;
    if (EXTRA_NAMES.has(t) || (NAME_AT[CUR_KEY] || []).includes(t) || (!nt && FOUNDER_BEFORE.test(text.slice(0, w.s)) && !(PLACE_AT[CUR_KEY] || []).includes(t))) { out.push(t); continue; }
    if (PLACES.has(t)) continue;
    if (!nt) {
      if (PLACE_KEYS.has(key) && !WOMEN.has(key)) { if (process.env.GL_DROPS) console.error('atlas', t, '|', text.slice(Math.max(0, w.s - 30), w.e + 20)); continue; }
      if (!/ites?$/.test(t) && !MALE_KEYS.has(key) && !MALE_KEYS.has(GL.glNameKey(t.split('-')[0])) && !WOMEN.has(key)) { if (process.env.GL_DROPS && NAME_KEYS.has(key)) console.error('drop', t, '|', text.slice(Math.max(0, w.s - 30), w.e + 20)); continue; }
      if (PLACE_BEFORE.test(text.slice(0, w.s)) && !/^[’']s\b/.test(text.slice(w.e))) continue;
    }
    if (!key || STOP_KEYS.has(key) && !NAME_KEYS.has(key)) continue;
    if (nt || NAME_KEYS.has(key) || /ites?$/.test(t) || NAME_KEYS.has(GL.glNameKey(t.split('-')[0]))) out.push(t);
  }
  return out;
}

// ── Relations ────────────────────────────────────────────────────────────────
const LINK = /\b(?:was the father of|the father of|fathered|became the father of|son of|his son|whose son was|was his son)\b/gi;
const linkCount = t => (t.match(LINK) || []).length;

// The parent this verse is about: "The sons of X", "X son of Y" (→ Y),
// "X was the father of", "When X had lived".
function headOf(text, names) {
  // Only the verse's first sentence names its parent; a later "All these were
  // sons of X" is a summary. A summary line has no parent of its own.
  const first = text.split(/(?<=\.)\s+/)[0];
  if (/^(?:These (?:were|are) the (?:clans|chiefs|families)|All (?:these|of these|of them)|As their)\b/.test(first)) return null;
  const pats = [
    // "The sons of X", "the son of X" (not "Joshah son of Amaziah", which
    // only says who a man is, and not "the daughter of X", X being her father)
    /\b(?:sons|[Tt]he son|children|descendants|clans|families|grandsons|chiefs|clan|family)\s+(?:born\s+to|of)\s+([A-Z][\w’'-]*)/,
    /^(?:And |Now |These were |This is |So )?([A-Z][\w-]*)(?:[’']s sons| was the father of| fathered| became the father of| had| lived)/,
    /\bWhen ([A-Z][\w-]*) had lived/,
  ];
  let best = null;
  for (const re of pats) {
    const m = first.match(re);
    if (m && (best === null || m.index < best.i)) best = { i: m.index, n: m[1].replace(/[’']s$/, '') };
  }
  if (!best) return null;
  // The parent has to be one of the verse's names (not "They").
  return names.find(n => GL.glNameKey(n) === GL.glNameKey(best.n)) || null;
}

// Chain rows from the MSB clauses: a clause that holds a link and a name starts
// a new row; any other clause joins the row before it.
function chainRows(text, book) {
  const clauses = text.match(/[^,;:.]+[,;:.]*/g) || [text];
  const rows = [];
  clauses.forEach((c, i) => {
    const names = namesIn(c, book);
    const starts = i === 0 || (linkCount(c) > 0 && names.length > 0);
    if (starts || !rows.length) rows.push({ names: [...names], bare: linkCount(c) === 0 && names.length === 1 });
    else rows[rows.length - 1].names.push(...names);
  });
  // A row without names joins the one before it.
  const out = [];
  for (const r of rows) {
    if (!r.names.length && out.length) continue;
    if (!r.names.length) { out.push([]); continue; }
    if (out.length && !out[out.length - 1].length) out[out.length - 1].push(...r.names);
    else out.push(r.names);
  }
  return out.filter(r => r.length);
}

// ── Build ────────────────────────────────────────────────────────────────────
const V = {};
const outline = [];
const problems = [];
const chapters = new Set();
const verify = (key, entry, text) => {
  const html = GL.glVerseHtml(entry, text, true);
  if (html === null) return 'layout gave up';
  const plain = html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  if (plain !== text) return 'text changed';
  const want = entry[0] === 'a' ? entry.length - 4 : entry.slice(3).flat().length;
  const got = (html.match(/class="gl-n"/g) || []).length;
  if (got !== want) return `found ${got}/${want} names`;
  return null;
};

for (const P of PASSAGES) {
  chapters.add(`${P.book} ${P.ch}`);
  const chap = MSB[P.book][String(P.ch)];
  const sections = P.sections || [[P.from, null]];
  const famOf = new Map();
  let nextFam = 0;
  outline.push(`\n## ${P.book} ${P.ch}:${P.from}-${P.to}${P.style ? ' (' + P.style + ')' : ''}${P.flat ? ' flat' : ''}`);
  let tree = new Map(), prevLvl = 0;
  const keys = [];
  for (let v = P.from; v <= P.to; v++) {
    const text = chap[String(v)];
    if (!text) continue;
    const key = `${P.book} ${P.ch}:${v}`;
    CUR_KEY = key;
    // Section for this verse.
    let si = 0;
    for (let i = 0; i < sections.length; i++) if (sections[i][0] <= v) si = i;
    const [sStart, root] = sections[si];
    const sEnd = si + 1 < sections.length ? sections[si + 1][0] - 1 : P.to;
    if (v === sStart) { tree = new Map(); prevLvl = 0; }
    let fam = -1;
    if (root && P.style !== 'chain') {
      if (!famOf.has(root)) famOf.set(root, nextFam++ % 6);
      fam = famOf.get(root);
    }
    let flags = (v === sStart ? 1 : 0) | (v === sEnd ? 2 : 0);
    const names = namesIn(text, P.book);
    const flat = P.flat || (P.flatSections || []).includes(sStart);
    let entry = null;
    if (ROWS_AT[key]) {
      const how = ROWS_AT[key];
      const rows = Array.isArray(how) ? how
        : how === 'each' ? names.map(n => [n])
        : text.split(/(?<=;)\s+/).map(c => namesIn(c, P.book)).filter(r => r.length);
      const e = ['b', fam, flags, ...rows];
      const err = verify(key, e, text);
      if (err) problems.push(`${key}: rows ${err}`);
      else entry = e;
    } else if (P.style === 'chain' || (linkCount(text) >= 2 && !flat)) {
      const rows = chainRows(text, P.book);
      const e = ['b', fam, flags, ...rows];
      const err = rows.length >= 2 || P.style === 'chain' ? verify(key, e, text) : 'one row';
      if (!err) entry = e;
      else if (P.style === 'chain') problems.push(`${key}: chain ${err}`);
    }
    // Level (list verses): the head's generation below the section's root.
    const head = headOf(text, names);
    let lvl = prevLvl;
    if (!flat && head) {
      if (root && GL.glNameKey(head) === GL.glNameKey(root)) lvl = 0;
      else if (tree.has(GL.glNameKey(head))) lvl = Math.min(2, tree.get(GL.glNameKey(head)) + 1);
      // A parent not met yet in this section starts a new line of the family.
      else lvl = Math.min(prevLvl, 1);
    }
    // A closing line about the whole family ("These were the clans of Judah")
    // goes back to the family's own level.
    if (!head && root && /^(?:These (?:were|are) the|All (?:these|of these|of them))\b/.test(text) && new RegExp(`\\b${root}\\b`).test(text)) lvl = 0;
    if (flat) lvl = 0;
    for (const n of names) {
      const k = GL.glNameKey(n);
      if (head && k === GL.glNameKey(head)) continue;
      if (!tree.has(k)) tree.set(k, lvl);
    }
    prevLvl = lvl;
    // No parent of its own: it carries on the verse before, so no new branch.
    if (!head && lvl > 0) flags |= 4;
    if (!entry) {
      entry = ['a', lvl, fam, flags, ...names];
      const err = verify(key, entry, text);
      if (err) { problems.push(`${key}: list ${err}`); continue; }
    }
    V[key] = entry;
    keys.push(key);
    const tag = entry[0] === 'b' ? `B rows: ${entry.slice(3).map(r => r.join('+')).join(' | ')}` : `A L${lvl} head=${head || '-'}: ${names.join(', ')}`;
    outline.push(`${v}${flags & 1 ? '*' : ' '} [${root || '-'}] ${tag}`);
  }
  // A rail runs only through neighboring verses of the same look and family:
  // it starts with a dot where that run begins and stops where it ends.
  const run = e => e[0] + (e[0] === 'a' ? e[2] : e[1]);
  const fi = e => (e[0] === 'a' ? 3 : 2);
  keys.forEach((k, i) => {
    const e = V[k], vn = +k.split(':')[1];
    const prev = i > 0 && +keys[i - 1].split(':')[1] === vn - 1 ? V[keys[i - 1]] : null;
    const next = i + 1 < keys.length && +keys[i + 1].split(':')[1] === vn + 1 ? V[keys[i + 1]] : null;
    if (!prev || run(prev) !== run(e)) e[fi(e)] |= 1;
    if (!next || run(next) !== run(e)) e[fi(e)] |= 2;
  });
}

const data = { chapters: [...chapters], v: V };
const banner = '// Generated by scripts/genealogy/build.js — do not edit by hand.\n' +
  '// Genealogy layout for the reader: see js/reader/genealogy-layout.js.\n';
fs.writeFileSync(path.join(R, 'rhema-genealogy-layout.js'), banner + 'window.RhemaGenLayout = ' + JSON.stringify(data) + ';\n');
const missing = [...chapters].filter(c => !GL.GL_CHAPTERS.has(c));
if (missing.length) problems.push('GL_CHAPTERS is missing: ' + missing.join(', '));
if (process.argv.includes('--outline')) console.log(outline.join('\n'));
console.log(`\n${Object.keys(V).length} verses laid out (${Object.values(V).filter(e => e[0] === 'b').length} chain, ${Object.values(V).filter(e => e[0] === 'a').length} list) in ${chapters.size} chapters.`);
if (problems.length) { console.log('Problems:\n  ' + problems.join('\n  ')); process.exitCode = 1; }
