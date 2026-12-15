// Fast checks that need no browser: the offline cache, versions, code syntax,
// page structure and the lesson/practice data. Run: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const INDEX = read('index.html');
// The lesson bodies live in lessons/*.html and are loaded into the page at run time.
const LESSON_FILES = ['basic', 'advanced', 'verb-basic', 'verb-adv'].map(n => `lessons/${n}.html`);
const LESSONS = LESSON_FILES.map(read).join('\n');
const PAGE = INDEX + '\n' + LESSONS;
const SW = read('service-worker.js');
// Code moved out of app.js lives in js/ and loads just before app.js.
const JS_FILES = fs.readdirSync(path.join(ROOT, 'js'), { recursive: true }).filter(f => f.endsWith('.js')).map(f => `js/${f.split(path.sep).join('/')}`).sort();
const APP = read('app.js');

function swFiles() {
  const m = SW.match(/const FILES_TO_CACHE = \[([\s\S]*?)\];/);
  assert.ok(m, 'FILES_TO_CACHE not found in service-worker.js');
  return [...m[1].matchAll(/"([^"]+)"/g)].map(x => x[1]);
}

test('every file the offline cache lists exists', () => {
  const missing = swFiles().filter(e => e !== './').map(e => e.replace(/^\.\//, '').split('?')[0]).filter(f => !fs.existsSync(path.join(ROOT, f)));
  assert.deepEqual(missing, [], `listed in FILES_TO_CACHE but missing on disk: ${missing.join(', ')}`);
});

test('page assets and the offline cache ask for the same versions', () => {
  const cached = new Map(swFiles().map(e => { const [f, q] = e.replace(/^\.\//, '').split('?'); return [f, q || '']; }));
  const mismatched = [];
  for (const m of INDEX.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]+?\.(?:js|css))\?v=([^"]+)"/g)) {
    const [, file, ver] = m;
    if (/^https?:/.test(file)) continue;
    if (cached.has(file) && cached.get(file) !== 'v=' + ver) mismatched.push(`${file}: page v=${ver}, cache ${cached.get(file)}`);
  }
  assert.deepEqual(mismatched, []);
});

test('the lesson files are cached offline at the app version', () => {
  const app = APP.match(/const APP_VERSION = "([^"]+)"/)?.[1];
  const cached = swFiles();
  const missing = LESSON_FILES.filter(f => !cached.includes(`./${f}?v=${app}`));
  assert.deepEqual(missing, [], 'lesson files missing from FILES_TO_CACHE at the current version');
  for (const f of LESSON_FILES) assert.ok(!/<script\b/i.test(read(f)), `${f} contains a <script>, which would not run when inserted`);
});

test('feature stylesheets are linked after style.css and cached at the app version', () => {
  const app = APP.match(/const APP_VERSION = "([^"]+)"/)?.[1];
  const files = fs.readdirSync(path.join(ROOT, 'css')).filter(f => f.endsWith('.css')).map(f => `css/${f}`);
  assert.ok(files.length > 0, 'no files in css/');
  const links = [...INDEX.matchAll(/<link\b[^>]*href="([^"?]+\.css)\?v=([^"]+)"[^>]*>/g)].map(m => ({ file: m[1], ver: m[2], at: m.index }));
  const main = links.find(l => l.file === 'style.css');
  assert.ok(main, 'style.css link missing');
  const cached = swFiles();
  const problems = [];
  for (const f of files) {
    const found = links.filter(l => l.file === f);
    if (found.length !== 1) { problems.push(`${f}: linked ${found.length} times`); continue; }
    if (found[0].at < main.at) problems.push(`${f}: linked before style.css`);
    if (found[0].ver !== app) problems.push(`${f}: linked at v=${found[0].ver}, app is ${app}`);
    if (!cached.includes(`./${f}?v=${app}`)) problems.push(`${f}: not in FILES_TO_CACHE at the app version`);
  }
  for (const l of links) if (l.file.startsWith('css/') && !files.includes(l.file)) problems.push(`${l.file}: linked but missing`);
  assert.deepEqual(problems, []);
});

test('js/ files load just before app.js and are cached at the app version', () => {
  const app = APP.match(/const APP_VERSION = "([^"]+)"/)?.[1];
  const tags = [...INDEX.matchAll(/<script\b[^>]*\bsrc="([^"?]+)\?v=([^"]+)"[^>]*><\/script>/g)].map(m => ({ file: m[1], ver: m[2], at: m.index }));
  const main = tags.find(t => t.file === 'app.js');
  assert.ok(main, 'app.js script tag missing');
  const before = tags.filter(t => t.at < main.at).map(t => t.file);
  const cached = swFiles();
  const problems = [];
  for (const f of JS_FILES) {
    const found = tags.filter(t => t.file === f);
    if (found.length !== 1) { problems.push(`${f}: loaded ${found.length} times`); continue; }
    if (!before.includes(f)) problems.push(`${f}: loaded after app.js`);
    if (found[0].ver !== app) problems.push(`${f}: loaded at v=${found[0].ver}, app is ${app}`);
    if (!cached.includes(`./${f}?v=${app}`)) problems.push(`${f}: not in FILES_TO_CACHE at the app version`);
  }
  for (const t of tags) if (t.file.startsWith('js/') && !JS_FILES.includes(t.file)) problems.push(`${t.file}: loaded but missing`);
  assert.deepEqual(problems, []);
});

test('js/ files only define things: nothing runs against the page while they load', () => {
  // They load before app.js, so at load time they may use builtins and their own
  // definitions only. An empty sandbox (no window, document or app code) proves it.
  const bad = [];
  for (const f of JS_FILES) {
    try { vm.runInNewContext(read(f), Object.create(null), { filename: f }); }
    catch (e) { bad.push(`${f}: ${e.message}`); }
  }
  assert.deepEqual(bad, []);
});

test('app version, cache version and newest update note agree', () => {
  const app = APP.match(/const APP_VERSION = "([^"]+)"/)?.[1];
  const sw = SW.match(/APP_SW_VERSION\s*=\s*['"]([^'"]+)/)?.[1];
  const note = APP.match(/const UPDATE_NOTES_HTML = `\s*<div class="un-version-label">v([\d.]+)/)?.[1];
  assert.ok(app, 'APP_VERSION missing');
  assert.equal(sw, app, 'service-worker APP_SW_VERSION differs from APP_VERSION');
  assert.equal(note, app, 'the first update note is not for the current version');
});

test('all app scripts parse', () => {
  const { execFileSync } = require('child_process');
  const os = require('os');
  const skip = new Set(['OneSignalSDKWorker.js']);
  const bad = [];
  for (const f of [...fs.readdirSync(ROOT).filter(f => f.endsWith('.js') && !skip.has(f)), ...JS_FILES]) {
    const src = read(f);
    try {
      if (/^\s*(import|export)\s/m.test(src)) {
        // ES module: check it as .mjs.
        const tmp = path.join(os.tmpdir(), `rhema-check-${process.pid}-${f.replace(/\.js$/, '.mjs')}`);
        fs.writeFileSync(tmp, src);
        try { execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); } finally { fs.unlinkSync(tmp); }
      } else new vm.Script(src, { filename: f });
    } catch (e) { bad.push(`${f}: ${String(e.stderr || e.message).split('\n').slice(0, 3).join(' ')}`); }
  }
  assert.deepEqual(bad, []);
});

test('the page has no duplicate element IDs (lessons included)', () => {
  const html = PAGE.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const seen = new Map();
  for (const m of html.matchAll(/\sid="([^"]+)"/g)) seen.set(m[1], (seen.get(m[1]) || 0) + 1);
  const dups = [...seen].filter(([, n]) => n > 1).map(([id, n]) => `${id} ×${n}`);
  assert.deepEqual(dups, []);
});

// Data objects defined with `const NAME = {...}` in a script file.
// `file` is where it lived originally; it may since have moved into js/.
function constObject(file, name) {
  const where = [file, ...JS_FILES].find(f => read(f).includes(`const ${name} = {`));
  assert.ok(where, `${name} not found in ${file} or js/`);
  const src = read(where);
  const start = src.indexOf(`const ${name} = {`);
  let i = src.indexOf('{', start), depth = 0, inStr = null;
  for (; i < src.length; i++) {
    const c = src[i];
    if (inStr) { if (c === '\\') i++; else if (c === inStr) inStr = null; continue; }
    if (c === '"' || c === "'" || c === '`') inStr = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) break;
  }
  return vm.runInNewContext('(' + src.slice(src.indexOf('{', start), i + 1) + ')');
}

test('every knowledge check matches its answer data', () => {
  const data = { ...constObject('app.js', 'ADV_KC_DATA'), ...constObject('greek-verbs.js', 'VERB_ADV_KC_DATA') };
  const problems = [];
  const kcs = [...PAGE.matchAll(/<div class="knowledge-check" id="([^"]+)">([\s\S]*?)<div class="kc-feedback"/g)];
  assert.ok(kcs.length >= 100, `expected 100+ knowledge checks, found ${kcs.length}`);
  for (const [, id, body] of kcs) {
    const opts = [...body.matchAll(/data-opt="(\d+)"/g)].map(m => +m[1]);
    const d = data[id];
    if (!d) { problems.push(`${id}: no answer data`); continue; }
    if (opts.length !== d.length) problems.push(`${id}: ${opts.length} buttons, ${d.length} answers`);
    if (new Set(opts).size !== opts.length || opts.some(o => o >= d.length)) problems.push(`${id}: bad data-opt values ${opts}`);
    if (d.filter(o => o.correct).length !== 1) problems.push(`${id}: ${d.filter(o => o.correct).length} correct answers`);
  }
  assert.deepEqual(problems, []);
});

test('every lesson link opens a lesson that exists', () => {
  const suffix = { Learn: 'Lesson', Advanced: 'Lesson', BasicVerb: 'VbLesson', AdvVerb: 'VaLesson' };
  const broken = [];
  for (const [, kind, id] of PAGE.matchAll(/show(Learn|Advanced|BasicVerb|AdvVerb)Lesson\('([^']+)'\)/g)) {
    if (!PAGE.includes(`id="${id}${suffix[kind]}"`)) broken.push(`${kind}: ${id}`);
  }
  assert.deepEqual([...new Set(broken)], []);
});

test('practice library: 30 well-formed questions for every lesson', () => {
  const sandbox = { window: {} };
  vm.runInNewContext(read('greek-practice.js'), sandbox);
  const G = sandbox.window.GREEK_PRACTICE;
  const lessonIds = [...INDEX.matchAll(/onclick="show(?:Learn|Advanced|BasicVerb|AdvVerb)Lesson\('([^']+)'\)"/g)].map(m => m[1]);
  assert.equal(new Set(lessonIds).size, 80, `expected 80 lessons linked from the page, found ${new Set(lessonIds).size}`);
  const problems = [];
  for (const id of new Set(lessonIds)) {
    const qs = G[id];
    if (!qs) { problems.push(`${id}: no practice questions`); continue; }
    if (qs.length !== 30) problems.push(`${id}: ${qs.length} questions`);
    qs.forEach((q, i) => {
      if (!q.q || !Array.isArray(q.options) || !(q.answer >= 0 && q.answer < q.options.length)) problems.push(`${id}#${i}: malformed`);
      if (q.kind === 'truefalse' ? q.options.join() !== 'True,False' : q.options.length !== 4) problems.push(`${id}#${i}: wrong option count`);
      if (new Set(q.options).size !== q.options.length) problems.push(`${id}#${i}: duplicate options`);
      if (!q.explain) problems.push(`${id}#${i}: no explanation`);
    });
  }
  assert.deepEqual(problems, []);
});

test('Greek New Testament verses are complete (none cut short)', () => {
  const load = (file, name) => { const sb = { window: {} }; vm.runInNewContext(read(file), sb); return sb.window[name].text; };
  const MAJ = load('rhema-nt.js', 'RhemaNT'), CRIT = load('rhema-critical.js', 'RhemaCriticalNT');
  // A parsing bug once dropped the rest of a verse after a word with two parsings.
  const restored = { 'MAT 4:15': 13, 'MAT 26:45': 27, 'MAT 27:9': 23, 'MAR 14:41': 26, 'JOH 1:9': 13, 'JOH 5:39': 18, 'JOH 15:18': 11, 'JOH 21:15': 30, 'ACT 4:9': 12, 'ROM 8:28': 16, '1CO 2:13': 17, '1CO 7:36': 22, 'GAL 3:7': 10, '2TI 2:6': 8, 'HEB 13:23': 12, 'JAM 2:24': 12, 'JAM 4:5': 16, '1PE 1:6': 12, '2PE 2:19': 15, '1JO 5:1': 24, 'REV 3:17': 27 };
  const words = (T, ref) => { const [b, cv] = ref.split(' '); const [c, v] = cv.split(':'); return T[b]?.[c]?.[v] || []; };
  const short = Object.entries(restored).filter(([ref, n]) => words(MAJ, ref).length !== n).map(([ref, n]) => `${ref}: ${words(MAJ, ref).length} words, expected ${n}`);
  assert.deepEqual(short, []);
  // Every word has a Strong's number and a parsing.
  const bad = [];
  for (const [b, chs] of Object.entries(MAJ)) for (const [c, vs] of Object.entries(chs)) for (const [v, ws] of Object.entries(vs)) {
    if (!ws.length) bad.push(`${b} ${c}:${v}: empty`);
    ws.forEach((w, i) => { if (!(w[1] > 0) || !w[2]) bad.push(`${b} ${c}:${v} word ${i + 1}: ${JSON.stringify(w)}`); });
  }
  assert.deepEqual(bad.slice(0, 10), []);
  // Much shorter than the SBL text only where the two editions split verses
  // differently or genuinely differ (checked by hand).
  const known = new Set(['MAR 16:8', 'LUK 6:18', 'LUK 7:18', 'ACT 3:20', 'ACT 13:38', 'ROM 9:12', '2CO 8:14', '2CO 13:12', '2CO 13:13', 'HEB 1:2', '1JO 2:23', 'REV 2:28']);
  const suspicious = [];
  for (const [b, chs] of Object.entries(MAJ)) for (const [c, vs] of Object.entries(chs)) for (const [v, ws] of Object.entries(vs)) {
    const ref = `${b} ${c}:${v}`, cl = (CRIT[b]?.[c]?.[v] || []).length;
    if (cl >= 6 && ws.length < cl * 0.6 && !known.has(ref)) suspicious.push(`${ref}: ${ws.length} words vs ${cl} in the SBL text`);
  }
  assert.deepEqual(suspicious, []);
});

test('Hebrew "Meaning here": keyword lists line up with each word\'s meanings', () => {
  const sb = {};
  vm.runInNewContext(read('js/reader/hebrew-senses.js'), sb);
  const D = path.join(ROOT, 'data', 'deep-hebrew-lexicon');
  const problems = [];
  let n = 0;
  for (const f of fs.readdirSync(D).filter(f => /^shard/.test(f))) {
    for (const [s, e] of Object.entries(JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')))) {
      if (!e.senseKeys) continue;
      n++;
      const labels = e.prose?.senseLabels || [];
      if (e.senseKeys.length !== labels.length) problems.push(`H${s}: ${e.senseKeys.length} keyword lists for ${labels.length} meanings`);
      const u = e.senseUse;
      if (u && (u.n.length !== labels.length || u.refs.length !== labels.length || u.ex.length !== labels.length)) problems.push(`H${s}: senseUse doesn't match its ${labels.length} meanings`);
      if (u && u.n.some((c, i) => c > 0 && !u.ex[i])) problems.push(`H${s}: a meaning with uses but no example`);
    }
  }
  assert.ok(n > 3000, `expected 3,000+ words with keyword lists, found ${n}`);
  assert.deepEqual(problems, []);
  // A few verses where the meaning is clear from the English.
  const keysFor = s => { const f = fs.readdirSync(D).find(f => /^shard/.test(f) && +f.match(/\d+/)[0] <= s && s < +f.match(/\d+/)[0] + 100); return JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'))[s]; };
  const e = keysFor(2490); // חָלַל
  assert.equal(e.prose.senseLabels[sb.hebSenseFor(e.senseKeys, 'was pierced')], 'Wound / violate');
  assert.equal(e.prose.senseLabels[sb.hebSenseFor(e.senseKeys, 'they began')], 'Begin / initiate');
  assert.equal(e.prose.senseLabels[sb.hebSenseFor(e.senseKeys, 'and they profaned')], 'Profane / defile');
  assert.equal(sb.hebSenseFor(e.senseKeys, 'enjoy its fruit'), -1, 'unclear English must give no answer');
  // Neighboring words: a phrase may run into them, but only if it also covers
  // the word's own English; single keywords never look at them.
  const k = [['face', 'faces'], ['face of the earth', 'surface']];
  assert.equal(sb.hebSenseFor(k, 'the face', { before: 'over', after: 'of the earth' }), 1);
  assert.equal(sb.hebSenseFor(k, 'the face', { before: 'over', after: 'of the' }), 0);
  assert.equal(sb.hebSenseFor([['a'], ['surface']], 'the face', { after: 'surface' }), -1, 'a single keyword in a neighbor must not count');
  assert.equal(sb.hebSenseFor([['x'], ['of the earth']], 'the face', { after: 'of the earth' }), -1, 'a phrase wholly inside a neighbor must not count');
  const row = [['In the beginning'], ['God'], ['created'], ['-'], ['the heavens']];
  assert.deepEqual({ ...sb.hebSenseAround(row, 2) }, { before: 'In the beginning God', after: 'the heavens' });
});

test('Word Library English search finds the words the Berean translates that way', () => {
  const sb = { window: {} };
  vm.runInNewContext(read('js/word-library-search.js') + ';this._wlEnData = _wlEnData;', sb);
  sb._wlEnData.greek = JSON.parse(read('data/english-search/greek.json'));
  sb._wlEnData.hebrew = JSON.parse(read('data/english-search/hebrew.json'));
  const entries = lexFile => {
    const w = {};
    vm.runInNewContext(read(lexFile), { window: w });
    const lex = Object.values(w)[0];
    return Object.entries(lex).map(([s, e]) => ({ strongs: +s, lemma: e.lemma, occ: e.occ || 0, _lex: e })).filter(e => e.lemma);
  };
  const G = entries('rhema-lexicon.js'), H = entries('rhema-hebrew-lexicon.js');
  const top = (layer, ents, q, n = 2) => Array.from(sb._wlEnSearch(q, layer, ents).results.slice(0, n), r => ents[r.i].strongs);
  assert.deepEqual(top('nt-greek', G, 'love').sort(), [25, 26], 'love → ἀγαπάω, ἀγάπη');
  assert.deepEqual(top('nt-greek', G, 'Greek word for grace', 1), [5485], 'phrasing is ignored: χάρις');
  assert.deepEqual(top('nt-greek', G, 'repent', 1), [3340], 'μετανοέω');
  assert.deepEqual(top('nt-greek', G, 'beleive', 1), [4100], 'a typo still finds πιστεύω');
  assert.equal(sb._wlEnSearch('beleive', 'nt-greek', G).corrected, 'believe');
  assert.deepEqual(top('nt-greek', G, 'forgi', 2).sort(), [859, 863], 'half-typed: ἄφεσις, ἀφίημι');
  assert.deepEqual(top('hebrew', H, 'lovingkindness', 1), [2617], 'two words run together: חֶסֶד');
  assert.deepEqual(top('hebrew', H, 'shepherd', 1), [7462], 'רָעָה');
  assert.deepEqual(top('hebrew', H, 'not', 2).sort((a, b) => a - b), [408, 3808], 'small words match whole renderings: אַל, לֹא');
});

test('genealogy layout keeps every verse word for word and finds its names', () => {
  const GL = require(path.join(ROOT, 'js/reader/genealogy-layout.js'));
  const load = (file, name) => { const sb = { window: {} }; vm.runInNewContext(read(file), sb); return sb.window[name]; };
  const data = load('rhema-genealogy-layout.js', 'RhemaGenLayout');
  const MSB = load('rhema-msb.js', 'RhemaMSB');
  const BSB = load('rhema-bsb.js', 'RhemaBSB');
  const plain = h => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const bad = [];
  let n = 0;
  for (const [key, entry] of Object.entries(data.v)) {
    const [bc, v] = key.split(':');
    const [book, ch] = bc.split(' ');
    assert.ok(GL.GL_CHAPTERS.has(bc), `${bc} is missing from GL_CHAPTERS`);
    const names = entry[0] === 'a' ? entry.slice(4) : entry.slice(3).flat();
    // MSB: exact spelling, every name found, text unchanged.
    const msb = MSB[book][ch][v];
    const html = GL.glVerseHtml(entry, msb, true);
    if (html === null || plain(html) !== msb) { bad.push(`${key} MSB text`); continue; }
    if ((html.match(/class="gl-n"/g) || []).length !== names.length) bad.push(`${key} MSB names`);
    // Other wordings (spelling-tolerant match): the text must never change.
    const bsb = BSB?.[book]?.[ch]?.[v];
    if (bsb) { const h2 = GL.glVerseHtml(entry, bsb, false); if (h2 !== null && plain(h2) !== bsb) bad.push(`${key} BSB text`); }
    n++;
  }
  assert.deepEqual(bad, []);
  assert.ok(n > 800, `only ${n} genealogy verses`);
});
