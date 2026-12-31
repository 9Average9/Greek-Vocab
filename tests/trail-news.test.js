// The evening news from friends on the trail: what counts as news, lived
// through day by day, and the server sending it (functions/, with a small
// stand-in for the database).
const { test } = require('node:test');
const assert = require('node:assert');
const Module = require('module');
const { trailNews, trailNewsCopy } = require('../functions/trail-news');

const day = (n, from = '2027-01-01') => new Date(Date.parse(from) + n * 86400000).toISOString().slice(0, 10);
const plan = (f, at, o = {}) => ({ id: 'p', name: 'Bible in a Year', size: 1189, n: 365, f, at, done: f >= 1, ...o });
// Lives through some days; mine(d) and sam(d) give each one's plan that evening.
function live(days, mine, sam) {
  let state = {}; const out = [];
  for (let d = 0; d < days; d++) {
    const r = trailNews({ today: day(d), me: [mine(d)].flat().filter(Boolean), friends: [{ uid: 'sam', plans: [sam(d)].flat().filter(Boolean) }], state });
    state = JSON.parse(JSON.stringify(r.state));
    r.news.forEach(n => out.push([d, n.kind, n.days || n.at || n.plan]));
  }
  return out;
}

test('reading at the same pace: only 30 and 100 days side by side', () => {
  const year = d => plan(d / 365, day(d));
  assert.deepStrictEqual(live(300, year, year), [[30, 'side', 30], [100, 'side', 100]]);
  // A day here and there apart, and different books, change nothing.
  assert.deepStrictEqual(live(120, year, d => plan(Math.max(0, d - d % 4) / 365, day(d - d % 4), { id: 'other', size: 900 })).map(x => x[2]), [30, 100]);
});

test('caught up: well behind first, then level, past 10%, once a month', () => {
  const me = d => plan(.3 + d * .001, day(d));
  const catching = d => plan(Math.min(.2 + d * .006, .3 + d * .001), day(d));
  const got = live(29, me, catching);
  assert.deepStrictEqual(got.map(x => x[1]), ['caught']);
  assert.match(got[0][2], /^(about )?3[12]%$/);
  // A little behind and back is not news.
  assert.deepStrictEqual(live(25, me, d => plan(.3 + d * .001 - (d % 5) * .008, day(d))), []);
  // Under 10% it's too early.
  assert.deepStrictEqual(live(20, d => plan(.08, day(d)), d => plan(d < 10 ? .01 : .08, day(d))), []);
  // Far past in one go (marked as already read) says nothing.
  assert.deepStrictEqual(live(20, d => plan(.4, day(d)), d => plan(d < 10 ? .2 : .8, day(d))), []);
  // Back and forth: at most once in 30 days.
  const swing = live(100, d => plan(.4, day(d)), d => plan(d % 10 < 5 ? .3 : .4, day(d))).filter(x => x[1] === 'caught').map(x => x[0]);
  assert.ok(swing.length >= 3); swing.slice(1).forEach((d, i) => assert.ok(d - swing[i] >= 30));
  // On a short plan, 5% can be under three readings.
  assert.deepStrictEqual(live(9, d => plan(.4, day(d), { n: 30, size: 28 }), d => plan(d < 5 ? .334 : .4, day(d), { n: 30, size: 28 })), []);
});

test('drifting apart, stopping, or a new plan starts the side-by-side days over', () => {
  const me = d => plan(d / 365, day(d));
  assert.deepStrictEqual(live(55, me, d => plan(d < 20 ? d / 365 : d < 28 ? .2 : d / 365, day(d))), [], 'apart for a week');
  assert.deepStrictEqual(live(55, me, d => plan((d > 15 && d < 26 ? 15 : d) / 365, day(d > 15 && d < 26 ? 15 : d))), [], 'stopped reading');
  assert.deepStrictEqual(live(55, me, d => plan(d / 365, day(d), { id: d < 28 ? 'a' : 'b' })), [], 'another plan');
});

test('finished: told once, whichever plan, never an old one', () => {
  assert.deepStrictEqual(live(30, () => null, d => plan(d < 10 ? .99 : 1, day(Math.min(d, 10)))), [[10, 'done', 'Bible in a Year']]);
  assert.deepStrictEqual(live(5, () => null, () => plan(1, day(-20))), []);
  assert.deepStrictEqual(live(10, () => null, d => [plan(.1, day(d)), plan(d < 4 ? .5 : 1, day(Math.min(d, 4)), { id: 'g', name: 'Gospels', size: 89 })]), [[4, 'done', 'Gospels']]);
  assert.deepStrictEqual(live(5, () => null, () => plan(1, day(0), { n: 1, size: 1 })), [], 'a one-reading plan');
});

test('the plan compared is the one my trail shows, and their longest', () => {
  const mine = d => [plan(.9, day(d), { id: 'big' }), plan(d / 365, day(d), { id: 'on', size: 300, cur: true })];
  assert.deepStrictEqual(live(35, mine, d => [plan(d / 365, day(d)), plan(.9, day(d), { id: 'g', size: 89 })]).map(x => x[1]), ['side']);
});

test('one notification for a day, in words that never say who is behind', () => {
  const sam = { uid: 's', name: 'Sam Lee' }, al = { uid: 'a', name: 'Al' }, jo = { uid: 'j', name: 'Jo' };
  let c = trailNewsCopy([{ ...sam, kind: 'caught', at: '60%' }]);
  assert.strictEqual(c.title, 'Sam Lee');
  assert.match(c.body, /^Caught up to you in your Bible reading! You’re both 60% through/);
  c = trailNewsCopy([sam, al, jo].map(x => ({ ...x, kind: 'caught', at: '60%' })));
  assert.match(c.text, /Sam and 2 others caught up to you/);
  assert.ok(!/60%/.test(c.text));
  c = trailNewsCopy([{ ...al, kind: 'caught', at: '60%' }, { ...sam, kind: 'done', plan: 'Gospels' }, { ...jo, kind: 'side', days: 30 }]);
  assert.strictEqual(c.lead.uid, 's');
  assert.match(c.text, /Sam made it to the top! They finished Gospels.*30 days side by side! You and Jo.*Al caught up/);
  assert.ok(!/behind|slow|ahead/i.test(c.text));
});

// ---- the server ----
function server(docs) {
  const store = new Map(Object.entries(docs)), inbox = [];
  const snap = path => ({ id: path.split('/').pop(), exists: store.has(path), data: () => store.get(path), ref: ref(path) });
  function ref(path) {
    return { path, id: path.split('/').pop(), collection: n => coll(`${path}/${n}`), get: async () => snap(path),
      set: async d => { store.set(path, d); if (/^encouragements\//.test(path)) inbox.push([path, d]); },
      update: async d => { store.set(path, { ...store.get(path), ...d }); }, delete: async () => { store.delete(path); } };
  }
  function coll(path) {
    const q = f => ({ where: (k, op, v) => q(x => f(x) && op === '<=' && x[k] && x[k] <= v), limit: () => q(f),
      get: async () => { const l = [...store].filter(([p, d]) => p.startsWith(path + '/') && p.split('/').length === path.split('/').length + 1 && f(d)).map(([p]) => snap(p)); return { empty: !l.length, docs: l }; } });
    return { ...q(() => true), doc: id => ref(`${path}/${id}`) };
  }
  const db = { collection: coll, getAll: async (...r) => Promise.all(r.map(x => x.get())), collectionGroup: () => coll('none') };
  let tick; const any = new Proxy(function () {}, { get: (t, k) => k === 'schedule' ? () => ({ onRun: f => { tick ||= f; f.isTick = true; return f; } }) : k === Symbol.toPrimitive ? () => '' : any, apply: () => any, construct: () => any });
  const load = Module._load;
  Module._load = function (name, ...rest) {
    if (name === 'firebase-admin/firestore') return { getFirestore: () => db, FieldValue: { serverTimestamp: () => 'now' }, Timestamp: {} };
    if (/^(firebase-|@anthropic)/.test(name)) return any;
    return load.call(this, name, ...rest);
  };
  const file = require.resolve('../functions/index.js');
  delete require.cache[file];
  let fns; try { fns = require(file); } finally { Module._load = load; }
  return { store, inbox, async at(iso) { const D = Date; global.Date = class extends D { constructor(...a) { super(...(a.length ? a : [iso])); } static now() { return D.parse(iso); } }; try { await fns.sendScheduledReminders(); } finally { global.Date = D; } } };
}

test('the server: 6 in the evening where they are, one a day, only real friends who share', async () => {
  const tz = 'America/New_York', done = at => ({ plans: [plan(1, at)] });
  const s = server({
    'users/me': { friends: ['sam', 'ex', 'hid'] },
    'users/sam': { friends: ['me'], displayName: 'Sam Lee' }, 'users/ex': { friends: [], displayName: 'Ex' }, 'users/hid': { friends: ['me'], displayName: 'Hid' },
    'users/sam/friendTrail/me': done('2027-01-05'), 'users/ex/friendTrail/me': done('2027-01-05'), 'users/hid/friendTrail/me': { hidden: true, ...done('2027-01-05') },
    'trailNews/me': { tz, off: false, nextAt: new Date('2027-01-05T15:00:00Z') },
    'users/quiet': { friends: ['sam'] }, 'trailNews/quiet': { tz, off: true, nextAt: new Date('2027-01-05T23:00:00Z') }
  });
  await s.at('2027-01-05T15:02:10Z');                    // 10 in the morning there: wait for the evening
  assert.strictEqual(s.inbox.length, 0);
  assert.strictEqual(s.store.get('trailNews/me').nextAt.toISOString(), '2027-01-05T23:00:00.000Z');
  await s.at('2027-01-05T23:01:10Z');                    // looked at every five minutes
  assert.strictEqual(s.inbox.length, 0);
  await s.at('2027-01-05T23:02:10Z');
  assert.strictEqual(s.inbox.length, 1);
  const [path, m] = s.inbox[0];
  assert.strictEqual(path, 'encouragements/me/messages/trailNews_2027-01-05');
  assert.deepStrictEqual([m.type, m.fromUid, m.title, m.kind], ['trailNews', 'sam', 'Sam Lee', 'done']);
  assert.strictEqual(s.store.get('trailNews/me').nextAt.toISOString(), '2027-01-06T23:00:00.000Z');
  assert.strictEqual(s.store.get('trailNews/quiet').nextAt.toISOString(), '2027-01-06T23:00:00.000Z');
  await s.at('2027-01-06T23:02:10Z');
  assert.strictEqual(s.inbox.length, 1, 'not told twice');
});
