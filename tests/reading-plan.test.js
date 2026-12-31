// Reading plans: the date math. Runs js/reading-plan.js on its own with a
// pretend "today", so every option can be checked on many start dates.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(root, 'js/reading-plan.js'), 'utf8') +
  fs.readFileSync(path.join(root, 'app.js'), 'utf8').match(/const RP_NAME_LOOKUP = [\s\S]*?\n\}\)\(\);/)[0] +
  ';globalThis.set = o => { _rpState = Object.assign(_rpFreshState(), o, { browseBooks: new Set(o.browseBooks || []) }); }; globalThis.state = () => _rpState;' +
  'globalThis.session = o => { _rpSession = o; }; globalThis.BOOKS = RP_BOOKS;';
const script = new vm.Script(SRC);

function load(today) {
  let now;
  class D extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } }
  const store = {};
  const c = {
    Date: D, console, setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame() {},
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
    confirm: () => true, _habitItems: [], _habitFriendCache: {}, friendsList: [], _guestMode: false, _showStudyToast: m => { c.toast = m; }
  };
  c.window = c;
  c.setToday = t => { now = new Date(t + 'T21:30:00').getTime(); };
  c.setToday(today);
  vm.createContext(c);
  script.runInContext(c);
  return c;
}
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const add = (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return key(d); };
const diff = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
const id = x => x.code + x.ch;

async function start(c, opts) {
  c.set(opts);
  const calc = c.rpCompute();
  await c._rpSavePlanNow();
  return { calc, plan: c.rpActivePlan() };
}
// The whole schedule, checked: one reading a day in a row, every chapter once.
function checkSchedule(c, plan, from, label) {
  const st = c._rpPlanStatus(plan);
  const rows = c._rpScheduleRows(plan, st).filter(r => !r.done);
  let at = st.read;
  rows.forEach((r, i) => {
    assert.equal(r.date, add(from, i), `${label}: day ${i + 1} date`);
    assert.equal(r.start, at, `${label}: day ${i + 1} starts where the last ended`);
    assert.ok(r.end > r.start, `${label}: no empty day`);
    at = r.end;
  });
  assert.equal(at, st.total, `${label}: covers everything`);
  const sizes = rows.map(r => r.end - r.start);
  assert.equal(rows.at(-1).date, key(st.finish), `${label}: last day is the finish date shown`);
  return { st, rows, sizes };
}

const SCOPES = [
  { scope: 'whole' }, { scope: 'ot' }, { scope: 'nt' }, { scope: 'gospels' },
  { scope: 'custom', customMode: 'browse', browseBooks: ['ROM', 'PSA', 'GEN'] },
  { scope: 'custom', customMode: 'type', typeText: 'John, Romans 1–8, Psalms 1-50, 1 John' }
];
const ORDERS = ['straight', 'chronological', 'fresh', 'balanced'];

for (const tz of ['America/New_York', 'Australia/Sydney', 'UTC']) {
  test(`every option ends on its date (${tz})`, async () => {
    process.env.TZ = tz;
    for (const today of ['2026-12-31', '2027-01-01', '2026-11-30', '2027-02-28', '2028-02-29', '2027-08-31', '2027-10-15', '2027-12-05']) {
      const times = [['year'], ['month'], ['m3'], ['m6'], ['y1'], ['custom', today], ['custom', add(today, 1)], ['custom', add(today, 44)], ['custom', add(today, 365)], ['custom', add(today, 800)]];
      for (const s of SCOPES) for (const [timeframe, customDate = ''] of times) for (const order of ORDERS) {
        const label = [today, s.typeText || s.browseBooks || s.scope, timeframe, customDate, order].join(' ');
        const c = load(today);
        const { calc, plan } = await start(c, { ...s, timeframe, customDate, order });
        const end = key(calc.end), days = diff(today, end) + 1;
        if (customDate) assert.equal(end, customDate, label);
        assert.equal(calc.days, days, label);
        const { st, sizes } = checkSchedule(c, plan, today, label);
        const flat = Array.from(st.flat, id);
        assert.equal(new Set(flat).size, calc.total, label + ': no chapter twice');
        assert.deepEqual([...flat].sort(), Array.from(c.rpFlatChapters(c.rpSegments(c.rpCfgFromPlan(plan)), 'straight'), id).sort(), label + ': same chapters');
        assert.equal(key(calc.finishDate), key(st.finish), label + ': form and plan agree');
        assert.equal(plan.endDate, end, label);
        assert.equal(key(st.finish), calc.total >= days ? end : add(today, calc.total - 1), label + ': finish');
        const lo = Math.min(...sizes), hi = Math.max(...sizes);
        assert.ok(hi - lo <= 1, label + ': even days');
        assert.equal(calc.pace, lo === hi ? String(hi) : `${lo}–${hi}`, label + ': pace shown');
        assert.deepEqual(Array.from(calc.day1, id), flat.slice(0, sizes[0]), label + ': day 1 shown');
      }
    }
  });
}

test('the dates behind each choice', () => {
  process.env.TZ = 'America/New_York';
  const end = (today, timeframe) => { const c = load(today); c.set({ timeframe }); return key(c.rpEndDate()); };
  assert.equal(end('2027-03-10', 'year'), '2027-12-31');
  assert.equal(end('2026-12-31', 'year'), '2027-12-31');
  assert.equal(end('2027-03-10', 'month'), '2027-03-31');
  assert.equal(end('2026-12-31', 'month'), '2027-01-31');
  assert.equal(end('2027-01-31', 'month'), '2027-02-28');
  assert.equal(end('2026-11-30', 'm3'), '2027-02-28');
  assert.equal(end('2027-08-31', 'm6'), '2028-02-29');
  assert.equal(end('2028-02-29', 'y1'), '2029-02-28');
  const c = load('2026-12-31');
  c.set({ timeframe: 'custom', customDate: '2027-12-31' });
  assert.deepEqual([c.rpCompute().pace, key(c.rpCompute().finishDate)], ['3–4', '2027-12-31']);
  c.set({ timeframe: 'custom' });
  assert.match(c.rpCalcInner(c.rpCompute()), /Pick the date/);
  c.set({ timeframe: 'custom', customDate: '2026-12-30' });
  assert.match(c.rpCalcInner(c.rpCompute()), /in the past/);
  assert.equal(c.BOOKS.reduce((n, b) => n + b.ch, 0), 1189);
});

test('typed references', () => {
  const c = load('2027-01-01');
  const read = t => Array.from(c.rpParseReferences(t), s => `${s.code} ${s.from}-${s.to}`).join(', ');
  assert.equal(read('John, Romans 1–8, 1 John'), 'JHN 1-21, ROM 1-8, 1JN 1-5');
  assert.equal(read('Romans 1-8, 12'), 'ROM 1-8, ROM 12-12');
  assert.equal(read('John 3:16-18; Gen. 5, ps23'), 'GEN 5-5, PSA 23-23, JHN 3-3');
  assert.equal(read('Genesis 1:1-2:3, 1 John 2'), 'GEN 1-2, 1JN 2-2');
  assert.equal(read('John, John 1-3, Romans 5-8, Romans 1-6'), 'JHN 1-21, ROM 1-8');
  assert.equal(read('Romans 8-1, Jude 5, John 40, nonsense 3, 4'), 'ROM 1-8, JUD 1-1');
});

test('reading along: on pace, behind, ahead, spread out, new date', async () => {
  process.env.TZ = 'America/New_York';
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const scope of ['whole', 'nt', 'gospels']) for (const len of [30, 89, 200, 366]) for (const order of ['straight', 'balanced']) {
    const label = `${scope} ${len} ${order}`;
    let today = '2026-12-31';
    const c = load(today);
    const target = add(today, len - 1);
    let { plan } = await start(c, { scope, order, timeframe: 'custom', customDate: target });
    const read = async () => {
      const st = c._rpPlanStatus(c.rpActivePlan());
      c.session({ planId: plan.id, start: st.next.start, end: st.next.end, date: st.next.date, parts: [], part: 0, done: false });
      await c.rpMarkDone();
    };
    for (let d = 0; d < 60; d++) {
      let st = c._rpPlanStatus(c.rpActivePlan());
      if (st.done) break;
      const r = rnd();
      if (r < 0.7) await read();                                   // reads one day
      else if (r < 0.8) {                                          // reads ahead
        while (!c._rpPlanStatus(c.rpActivePlan()).done && c._rpPlanStatus(c.rpActivePlan()).next.date <= today) await read();
        st = c._rpPlanStatus(c.rpActivePlan());
        if (!st.done) {
          await read();
          const after = c._rpPlanStatus(c.rpActivePlan());
          if (!after.done) assert.equal(key(after.finish), add(key(st.finish), -1), label + ': one day read ahead finishes one day sooner');
        }
      } else if (r < 0.88 && st.behindDays) {                      // spreads out what's left
        const goal = c.rpActivePlan().endDate;
        await c.rpSpreadOut();
        const p = c.rpActivePlan(), s2 = c._rpPlanStatus(p);
        assert.equal(s2.behindDays, 0, label);
        if (goal >= today && s2.total - s2.read >= diff(today, goal) + 1) assert.equal(key(s2.finish), goal, label + ': still ends on the date');
        checkSchedule(c, p, p.anchor.date, label + ' spread');
      }
      plan = c.rpActivePlan();
      st = c._rpPlanStatus(plan);
      if (!st.done) {
        const missed = c._rpScheduleRows(plan, st).filter(x => !x.done && x.date < today);
        assert.equal(st.behindDays, missed.length, label + ': days behind = unread days before today');
        assert.equal(st.next.date, c._rpScheduleRows(plan, st).find(x => !x.done).date, label);
      }
      const seen = Array.from(plan.history, h => [h.start, h.end]).sort((a, b) => a[0] - b[0]);
      assert.equal(seen.reduce((n, h) => n + h[1] - h[0], 0), st.read, label + ': history holds what was read');
      today = add(today, 1);
      c.setToday(today);
    }
  }
});

test('editing a plan', async () => {
  process.env.TZ = 'America/New_York';
  const c = load('2027-01-01');
  let { plan } = await start(c, { scope: 'whole', timeframe: 'm6' });
  const end = plan.endDate;
  const day = async () => { const st = c._rpPlanStatus(c.rpActivePlan()); c.session({ planId: plan.id, start: st.next.start, end: st.next.end, date: st.next.date, parts: [], part: 0 }); await c.rpMarkDone(); };
  for (let i = 0; i < 20; i++) { c.setToday(add('2027-01-01', i)); await day(); }
  const before = c._rpPlanStatus(c.rpActivePlan());
  // Renaming changes nothing else, however much later.
  c.rpEditPlan(plan.id);
  c.state().name = 'Renamed';
  assert.equal(c.rpCompute().read, before.read);
  await c._rpSavePlanNow();
  plan = c.rpActivePlan();
  assert.deepEqual([plan.name, plan.endDate, plan.read, plan.history.length], ['Renamed', end, before.read, 20]);
  assert.equal(key(c._rpPlanStatus(plan).finish), end);
  // A new date paces only what's left, from tomorrow (today's reading is done).
  c.rpEditPlan(plan.id);
  Object.assign(c.state(), { timeframe: 'custom', customDate: '2027-12-31' });
  const calc = c.rpCompute();
  await c._rpSavePlanNow();
  plan = c.rpActivePlan();
  const { st } = checkSchedule(c, plan, '2027-01-21', 'new date');
  assert.deepEqual([key(st.finish), key(calc.finishDate), plan.read, plan.history.length], ['2027-12-31', '2027-12-31', before.read, 20]);
  // Past its date, it can still be renamed.
  c.setToday('2028-02-01');
  c.rpEditPlan(plan.id);
  c.state().name = 'Late';
  await c._rpSavePlanNow();
  assert.equal(c.rpActivePlan().name, 'Late');
});

test('plans saved before the even pace', async () => {
  process.env.TZ = 'America/New_York';
  const c = load('2027-01-10');
  const old = { id: 'rp_old', name: 'Bible in a Year', scope: 'whole', customMode: 'browse', browseBooks: [], typeText: '', timeframe: 'custom', customDate: '2027-12-31',
    order: 'balanced', total: 1189, perDay: 4, days: 366, mixHint: 4, startDate: '2026-12-31', endDate: '2027-12-31', read: 40, log: {}, session: null, anchor: { date: '2026-12-31', idx: 0, perDay: 4 }, createdAt: 1, updatedAt: 1 };
  c.localStorage.setItem('rp_plans_v1', JSON.stringify([old]));
  c.localStorage.setItem('rp_active_plan_v1', 'rp_old');
  const st = c._rpPlanStatus(c.rpActivePlan());
  assert.deepEqual([st.P, key(st.finish), st.next.start, st.next.end], [4, '2027-10-24', 40, 44]); // left as they are
  const flat = Array.from(st.flat, id);
  c.rpEditPlan('rp_old'); // Edit, then Save: the rest is spread to the plan's own date
  await c._rpSavePlanNow();
  const s2 = c._rpPlanStatus(c.rpActivePlan());
  assert.deepEqual([key(s2.finish), s2.read, s2.pace], ['2027-12-31', 40, '3–4']);
  assert.deepEqual(Array.from(s2.flat, id), flat);
});
