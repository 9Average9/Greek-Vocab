// Downloaded (api.bible) versions: the passage parser keeps editorial matter
// out of verses, and versions that number the Old Testament differently are
// read at the English chapter and verse.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

const root = path.join(__dirname, '..');
function load() {
  const ctx = { window: {}, console, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
  vm.createContext(ctx);
  for (const f of ['rhema-msb.js', 'rhema-api-versemap.js', 'verse-structure.js'])
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  return ctx;
}
const ctx = load();
const t = (text, attrs) => ({ type: 'text', text, ...(attrs ? { attrs } : {}) });
const verse = (sid) => ({ type: 'tag', name: 'verse', attrs: { number: sid.split(':')[1], sid }, items: [t(sid.split(':')[1])] });
const para = (style, items, vid) => ({ type: 'tag', name: 'para', attrs: vid ? { style, vid } : { style }, items });

test('editorial lines and labels never join a verse', () => {
  const out = ctx._vsParsePassageJson([
    para('p', [verse('JHN 7:52'), t('No prophet comes from Galilee.')]),
    para('p', [t('¥¥¥¥¥¥¥¥¥¥')], 'JHN 7:52'),
    para('iex', [t('[The earliest manuscripts do not have John 7:53–8:11.]')], 'JHN 7:52'),
    para('pc', [t('----------')], 'JHN 7:52'),
    para('m', [t('['), verse('JHN 7:53'), t('Then each went home.')], 'JHN 7:52'),
    para('cl', [t('Psalm 4')], 'JHN 7:53'),
  ], 'JHN');
  assert.strictEqual(out['7']['52'], 'No prophet comes from Galilee.');
  assert.strictEqual(out['7']['53'], '[Then each went home.');
});

test('a bracketed heading stays only when text follows it', () => {
  const out = ctx._vsParsePassageJson([
    para('p', [verse('MRK 16:8'), t('They were afraid.')]),
    para('pc', [t('[Shorter Ending of Mark]')], 'MRK 16:8'),
    para('m', [t('Then they reported all this.')], 'MRK 16:8'),
    para('pc', [t('[Longer Ending of Mark]')], 'MRK 16:8'),
  ], 'MRK');
  assert.strictEqual(out['16']['8'], 'They were afraid. [Shorter Ending of Mark] Then they reported all this.');
});

test('grouped and part verses: "ACT.8.27-ACT.8.28", "JHN 8:6b-8"', () => {
  const out = ctx._vsParsePassageJson([
    para('p', [{ type: 'tag', name: 'verse', attrs: { number: '27-28' }, items: [t('27-28')] }, t('So Philip went.', { verseId: 'ACT.8.27-ACT.8.28' })]),
  ], 'ACT');
  assert.strictEqual(out['8']['27'], 'So Philip went.');
  assert.match(out['8']['28'], /combined with verse 27/);
  const msg = ctx._vsParsePassageJson([para('p', [verse('JHN 8:6b-8'), t('Jesus bent down.')])], 'JHN');
  assert.strictEqual(msg['8']['6'], 'Jesus bent down.');
  assert.match(msg['8']['8'], /combined with verse 6/);
});

test('CSB dash marks and stray quote spaces are closed up', () => {
  assert.strictEqual(ctx._vsRepairJoin('about it #— #that its works'), 'about it—that its works');
  assert.strictEqual(ctx._vsRepairJoin('are you? ” they replied'), 'are you?” they replied');
});

test('F35 offers only the books api.bible carries', () => {
  assert.strictEqual(ctx._vsBookInScope('F35', 'JOH'), true);
  assert.strictEqual(ctx._vsBookInScope('F35', 'ROM'), false);
  assert.strictEqual(ctx._vsBookInScope('TCENT', 'ROM'), true);
});

test('Douay-Rheims, Brenton and OJB verses land at the English chapter and verse', () => {
  const dra = ctx._vsRemapInfo('DRA', 'PSA');
  assert.strictEqual([...dra.e2n.get(51)].join(), '50', 'English Psalm 51 is the Vulgate Psalm 50');
  assert.strictEqual(JSON.stringify(ctx._vsRemapTarget(dra, 50, 3)), '{"ec":51,"ev":1,"plus":false}');
  const ojb = ctx._vsRemapInfo('TOJB', 'MAL');
  assert.strictEqual(JSON.stringify(ctx._vsRemapTarget(ojb, 3, 19)), '{"ec":4,"ev":1,"plus":false}', 'Malachi 3:19 is English 4:1');
  const neh = ctx._vsRemapInfo('LXXEN', 'NEH');
  assert.strictEqual(neh.api, 'EZR'); assert.strictEqual(neh.off, 10);
  assert.strictEqual(ctx._vsRemapInfo('LXXEN', 'DAN').api, 'DAG');
  assert.strictEqual(ctx._vsRemapInfo('KJV', 'PSA'), null, 'English-numbered versions are untouched');
  // Remapping a whole chapter: OJB Joel 4 becomes English Joel 3.
  const joel = ctx._vsRemapInfo('TOJB', 'JOL');
  const own = { 4: {} }; for (let v = 1; v <= joel.n[3]; v++) own[4][v] = `j4:${v}`;
  const eng = ctx._vsRemapChapters(joel, own);
  assert.strictEqual(eng['3']['1'], 'j4:1');
  assert.strictEqual(eng['3']['21'], 'j4:21');
});

test('psalm titles open verse 1; section headings and speaker labels are dropped', () => {
  const out = ctx._vsParsePassageJson([
    para('cl', [t('Psalm 3')]),
    para('d', [t('A psalm of David.')]),
    para('s1', [t('Trust in the Lord')]),
    para('q1', [verse('PSA 3:1'), t('Lord, how many are my foes!')]),
    para('sp', [t('She')], 'PSA 3:1'),
    para('q1', [verse('PSA 3:2'), t('Many are saying of me.')]),
  ], 'PSA');
  assert.strictEqual(out['3']['1'], 'A psalm of David. Lord, how many are my foes!');
  assert.strictEqual(out['3']['2'], 'Many are saying of me.');
});
