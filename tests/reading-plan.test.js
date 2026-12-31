// Reading plans: the date math. Runs js/reading-plan.js on its own with a
// pretend "today", so every option can be checked on many start dates.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(root, 'js/data/reading-verses.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/data/trail-roads.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/reading-plan.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/reading-trail.js'), 'utf8') +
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
    confirm: () => true, _habitItems: [], _habitFriendCache: {}, friendsList: [], _guestMode: false, _rhemaChapter: '1', _rhemaVisibleBlocks: () => [], _showStudyToast: m => { c.toast = m; }, tfShareSoon() {}, tfToday() {}
  };
  c.window = c;
  c.clear = () => { for (const k in store) delete store[k]; };
  c.setToday = t => { now = new Date(t + 'T21:30:00').getTime(); };
  c.setToday(today);
  vm.createContext(c);
  script.runInContext(c);
  return c;
}
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const add = (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return key(d); };
const diff = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
const id = x => x.code + x.ch + (x.v ? ':' + x.v : '');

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
      const c = load(today); // one app per date, emptied between plans
      const times = [['year'], ['month'], ['m3'], ['m6'], ['y1'], ['custom', today], ['custom', add(today, 1)], ['custom', add(today, 44)], ['custom', add(today, 365)], ['custom', add(today, 800)]];
      for (const s of SCOPES) for (const [timeframe, customDate = ''] of times) for (const order of ORDERS) for (const split of ['', 'chapters']) {
        const label = [today, s.typeText || s.browseBooks || s.scope, timeframe, customDate, order, split].join(' ');
        c.clear();
        const { calc, plan } = await start(c, { ...s, timeframe, customDate, order, split });
        if (split && !calc.short) continue; // the choice is only for short plans
        const end = key(calc.end), days = diff(today, end) + 1;
        if (customDate) assert.equal(end, customDate, label);
        assert.equal(calc.days, days, label);
        const { st, sizes } = checkSchedule(c, plan, today, label);
        const flat = Array.from(st.flat, id);
        assert.equal(new Set(flat).size, calc.total, label + ': no chapter twice');
        const chapters = c.rpFlatChapters(c.rpSegments(c.rpCfgFromPlan(plan)), 'straight');
        assert.equal(calc.short, chapters.length < days, label);
        assert.equal(plan.verses, calc.short && !split, label);
        assert.deepEqual([...flat].sort(), Array.from(plan.verses ? c._rpVerseFlat(chapters) : chapters, id).sort(), label + ': same chapters');
        assert.equal(key(calc.finishDate), key(st.finish), label + ': form and plan agree');
        assert.equal(plan.endDate, end, label);
        assert.equal(key(st.finish), calc.total >= days ? end : add(today, calc.total - 1), label + ': finish');
        const lo = Math.min(...sizes), hi = Math.max(...sizes);
        const avg = calc.total / days;
        if (plan.verses && avg >= 3) {
          // A day stays within a quarter day of its even share at each end.
          assert.ok(lo >= avg / 2 - 1 && hi <= avg * 1.5 + 1, `${label}: ${lo}–${hi} verses around ${avg}`);
          assert.deepEqual([...calc.pace], [`~${Math.round(avg)}`, 'verses'], label);
        } else {
          assert.ok(hi - lo <= 1, label + ': even days');
          assert.deepEqual([...calc.pace], [lo === hi ? String(hi) : `${lo}–${hi}`, (plan.verses ? 'verse' : 'chapter') + (hi > 1 ? 's' : '')], label + ': pace shown');
        }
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
  assert.equal(end('2026-12-02', 'year'), '2026-12-31');
  assert.equal(end('2026-12-30', 'year'), '2026-12-31');
  assert.equal(end('2026-12-03', 'month'), '2026-12-31');
  assert.equal(end('2027-01-30', 'month'), '2027-01-31');
  assert.equal(end('2027-03-10', 'month'), '2027-03-31');
  assert.equal(end('2026-12-31', 'month'), '2027-01-31');
  assert.equal(end('2027-01-31', 'month'), '2027-02-28');
  assert.equal(end('2026-11-30', 'm3'), '2027-02-28');
  assert.equal(end('2027-08-31', 'm6'), '2028-02-29');
  assert.equal(end('2028-02-29', 'y1'), '2029-02-28');
  const c = load('2026-12-31');
  c.set({ timeframe: 'custom', customDate: '2027-12-31' });
  assert.deepEqual([c.rpCompute().pace[0], key(c.rpCompute().finishDate)], ['3–4', '2027-12-31']);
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
  for (const scope of ['whole', 'nt', 'gospels']) for (const len of [30, 89, 200, 366]) for (const order of ['straight', 'balanced']) for (const split of ['', 'chapters']) {
    const label = `${scope} ${len} ${order} ${split}`;
    let today = '2026-12-31';
    const c = load(today);
    const target = add(today, len - 1);
    let { plan } = await start(c, { scope, order, timeframe: 'custom', customDate: target, split });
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

// A habit that's only for certain days: readings land on those days only.
const HABIT_DAYS = [[1, 3, 5], [1, 2, 3, 4, 5], [0, 6], [0], [2, 4], [0, 1, 2, 3, 4, 5]];
const dow = k => new Date(k + 'T12:00:00Z').getUTCDay();
const onDays = (from, to, wd) => { const out = []; for (let d = from; d <= to; d = add(d, 1)) if (wd.includes(dow(d))) out.push(d); return out; };

for (const tz of ['America/New_York', 'Australia/Sydney']) {
  test(`a plan on certain days reads only on them and ends on time (${tz})`, async () => {
    process.env.TZ = tz;
    for (const today of ['2026-12-31', '2027-02-28', '2027-03-10', '2027-10-15']) {
      const c = load(today);
      for (const s of [{ scope: 'whole' }, { scope: 'gospels' }, { scope: 'custom', customMode: 'browse', browseBooks: ['JHN'] }, { scope: 'whole', order: 'balanced' }])
        for (const [timeframe, customDate = ''] of [['m3'], ['y1'], ['custom', add(today, 7)], ['custom', add(today, 44)]]) for (const wd of HABIT_DAYS) {
          c.clear();
          const { plan } = await start(c, { order: 'straight', ...s, timeframe, customDate });
          const end = plan.endDate, label = [today, s.scope, timeframe, customDate, wd].join(' '), days = onDays(today, end, wd);
          c._rpReanchor(plan, end, false, wd);
          const st = c._rpPlanStatus(plan), rows = Array.from(c._rpScheduleRows(plan, st));
          const n = Math.min(days.length, st.total);
          assert.deepEqual(rows.map(r => r.date), days.slice(0, n), label);
          assert.equal(key(st.finish), days[n - 1], label);
          let at = 0;
          rows.forEach(r => { assert.equal(r.start, at, label); assert.ok(r.end > r.start, label); at = r.end; });
          assert.equal(at, st.total, label);
          if (!plan.verses) { const z = rows.map(r => r.end - r.start); assert.ok(Math.max(...z) - Math.min(...z) <= 1, label + ' even'); }
          assert.equal(st.rest, !wd.includes(dow(today)), label);
        }
    }
  });
}

test('certain days, lived through: rest days are never behind, missed ones are', async () => {
  process.env.TZ = 'America/New_York';
  const wd = [1, 3, 5], T = '2027-03-10';                         // a Wednesday; the clocks change that Sunday
  const c = load(T);
  const { plan: p0 } = await start(c, { scope: 'gospels', order: 'straight', timeframe: 'm3' });
  c._rpReanchor(p0, p0.endDate, false, wd); c._rpWritePlan(p0);
  const end = onDays(T, p0.endDate, wd).at(-1), at = d => { c.setToday(d); const p = c.rpActivePlan(); return { p, st: c._rpPlanStatus(p) }; };
  const read = p => { const st = c._rpPlanStatus(p); c._rpRecord(p, [st.next]); c._rpWritePlan(p); };
  // Three weeks on pace.
  let d = T;
  for (; d < '2027-03-31'; d = add(d, 1)) {
    const { p, st } = at(d), on = wd.includes(dow(d));
    assert.deepEqual([st.behind, st.rest, st.todayDone, st.next.date], [0, !on, !on, onDays(d, add(d, 7), wd)[0]], d);
    if (on) read(p);
    assert.equal(key(c._rpPlanStatus(c.rpActivePlan()).finish), end, d);
  }
  assert.equal(c._rpStreak(c.rpActivePlan()), 9);
  // Wednesday the 31st is missed: one reading behind from Thursday, two on Saturday, not more on Sunday.
  assert.deepEqual(['2027-03-31', '2027-04-01', '2027-04-02', '2027-04-03', '2027-04-04', '2027-04-05'].map(x => at(x).st.behindDays), [0, 1, 1, 2, 2, 2]);
  c.setToday('2027-04-04');                                      // spread out on a Sunday: Monday is next, same finish
  await c.rpSpreadOut();
  let { p, st } = at('2027-04-04');
  assert.deepEqual([st.behind, st.rest, st.next.date, key(st.finish)], [0, true, '2027-04-05', end]);
  // Monday's reading, done on the rest day: it's today's, and the rest moves up one reading day.
  const was = JSON.stringify([p.anchor, p.read]);
  read(p); ({ p, st } = at('2027-04-04'));
  assert.deepEqual([st.rest, st.todayDone, st.next.date, key(st.finish)], [false, true, '2027-04-05', onDays(T, add(end, -1), wd).at(-1)]);
  c._rpTakeBack(p);
  assert.equal(JSON.stringify([p.anchor, p.read]), was);
  // A new date keeps the days; so does starting over with other books.
  c.rpEditPlan(p.id); c.state().timeframe = 'm6'; await c._rpSavePlanNow();
  ({ p, st } = at('2027-04-04'));
  assert.deepEqual([Array.from(p.anchor.wd), key(st.finish)], [wd, onDays('2027-04-04', p.endDate, wd).at(-1)]);
  c.rpEditPlan(p.id); c.state().scope = 'nt'; await c._rpSavePlanNow();
  ({ p, st } = at('2027-04-04'));
  assert.deepEqual(Array.from(c._rpScheduleRows(p, st), r => r.date), onDays('2027-04-04', p.endDate, wd));
  // After the finish date has passed the pace stays and the date moves out, on its days.
  c.setToday(add(p.endDate, 3));
  await c.rpSpreadOut();
  ({ p, st } = at(add(p.targetDate, 3)));
  assert.ok(wd.includes(dow(key(st.finish))) && st.behind === 0 && key(st.finish) === p.endDate);
});

test('a plan follows its habit when the days change', async () => {
  process.env.TZ = 'America/New_York';
  const c = load('2027-03-09');                                  // a Tuesday
  const { plan } = await start(c, { scope: 'nt', order: 'straight', timeframe: 'm6' });
  c._habitPlanDays = h => h.days;
  c._rpRecord(plan, [c._rpPlanStatus(plan).next]);
  Object.assign(plan, { habitId: 'h', calendarSeeded: true }); c._rpWritePlan(plan);
  const seen = async (days, entries = { x: {} }) => { c._habitItems[0] = { id: 'h', days, entries }; await c.rpFollowHabitDays(); const p = c.rpActivePlan(); return { p, st: c._rpPlanStatus(p) }; };
  const before = JSON.stringify(c.rpActivePlan());
  await seen([0, 1, 2, 3, 4, 5, 6]);
  assert.equal(JSON.stringify(c.rpActivePlan()), before);        // nothing changed, nothing written
  await seen([2, 4], {});
  assert.equal(JSON.stringify(c.rpActivePlan()), before);        // the habit's days haven't loaded yet
  let { p, st } = await seen([2, 4]);
  assert.deepEqual([p.read, p.history.length, st.next.date, key(st.finish)], [plan.read, 1, '2027-03-11', onDays('2027-03-10', plan.endDate, [2, 4]).at(-1)]);
  c.setToday('2027-03-10');                                      // back to every day, on a rest day: today counts again
  ({ p, st } = await seen([0, 1, 2, 3, 4, 5, 6]));
  assert.deepEqual([p.anchor.wd, st.next.date, key(st.finish)], [undefined, '2027-03-10', plan.endDate]);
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

test('the verse table matches the MSB', () => {
  assert.equal(fs.readFileSync(path.join(root, 'js/data/reading-verses.js'), 'utf8'), require('../scripts/build-reading-verses.js').build());
  const c = load('2027-01-01');
  const all = c._rpVerseFlat(c.rpFlatChapters(Array.from(c.BOOKS, b => ({ code: b.code, from: 1, to: b.ch })), 'straight'));
  assert.equal(all.length, 31098);
  assert.equal(all.filter(x => x.stop === 3).length, 1189);
});

test('split by verses: references and stopping places', async () => {
  process.env.TZ = 'America/New_York';
  const c = load('2027-01-01');
  // Ten chapters or fewer over more days: Ruth (4) in 10, 2 Timothy (4) in 15.
  for (const [book, days] of [['RUT', 10], ['2TI', 15], ['EPH', 15], ['PSA', 365], ['JUD', 25], ['JUD', 60]]) {
    const { calc, plan } = await start(c, { scope: 'custom', browseBooks: [book], timeframe: 'custom', customDate: add('2027-01-01', days - 1) });
    const { rows, st } = checkSchedule(c, plan, '2027-01-01', book + days);
    assert.equal(rows.length, Math.min(days, calc.total));
    // Reading every line of the schedule in order gives each verse once.
    const seen = [];
    rows.forEach(r => {
      const m = r.reading.match(/^(.*) (\d+)(?::(\d+))?(?:–(?:(\d+):)?(\d+))?$/);
      const from = [+m[2], m[3] ? +m[3] : 1];
      const lastOf = ch => c._rpChapterVerses(book, ch).at(-1).v;
      const to = m[3] ? (m[4] ? [+m[4], +m[5]] : [+m[2], m[5] ? +m[5] : +m[3]]) : m[5] ? [+m[5], lastOf(+m[5])] : [+m[2], lastOf(+m[2])];
      for (let ch = from[0]; ch <= to[0]; ch++) for (let v = ch === from[0] ? from[1] : 1; v <= (ch === to[0] ? to[1] : lastOf(ch)); v++) seen.push(book + ch + ':' + v);
    });
    assert.deepEqual(seen, Array.from(st.flat, id), book + days + ': the references say exactly what is read');
  }
  const label = (a, b) => c.rpFmtReading(c._rpVerseFlat(c.rpFlatChapters([{ code: 'PSA', from: 1, to: 3 }], 'straight')).slice(a, b));
  assert.deepEqual([label(0, 6), label(0, 4), label(4, 5), label(4, 10), label(0, 18), label(6, 18)],
    ['Psalm 1', 'Psalm 1:1–4', 'Psalm 1:5', 'Psalms 1:5–2:4', 'Psalms 1–2', 'Psalm 2']);
});

test('switching a plan already started to verses', async () => {
  process.env.TZ = 'America/New_York';
  const c = load('2027-01-01');
  let { plan } = await start(c, { scope: 'nt', timeframe: 'custom', customDate: '2027-12-31', split: 'chapters' });
  for (let i = 0; i < 5; i++) {
    c.setToday(add('2027-01-01', i));
    const st = c._rpPlanStatus(c.rpActivePlan());
    c.session({ planId: plan.id, start: st.next.start, end: st.next.end, date: st.next.date, parts: [], part: 0 });
    await c.rpMarkDone();
  }
  const readings = () => Array.from(c._rpScheduleRows(c.rpActivePlan()).filter(r => r.done), r => r.reading);
  const before = readings();
  // Only renaming it leaves it alone.
  c.rpEditPlan(plan.id); c.state().name = 'NT'; await c._rpSavePlanNow();
  assert.ok(!c.rpActivePlan().verses);
  c.rpEditPlan(plan.id);
  assert.ok(c.rpCompute().short);
  c.rpSetSplit('verses');
  await c._rpSavePlanNow();
  plan = c.rpActivePlan();
  const { st } = checkSchedule(c, plan, '2027-01-06', 'switched');
  assert.equal(key(st.finish), '2027-12-31');
  assert.equal(id(st.flat[st.read]), 'MAT6:1');
  assert.deepEqual(readings(), before);
  assert.deepEqual(before, ['Matthew 1', 'Matthew 2', 'Matthew 3', 'Matthew 4', 'Matthew 5']);
  // A later rename keeps the verses, the place and the date.
  c.rpEditPlan(plan.id); c.state().name = 'NT 2'; await c._rpSavePlanNow();
  assert.deepEqual([c.rpActivePlan().verses, key(c._rpPlanStatus(c.rpActivePlan()).finish), c.rpActivePlan().read], [true, '2027-12-31', plan.read]);
});

test('reminder times read as AM and PM', () => {
  const c = load('2027-01-01');
  assert.deepEqual(['19:00', '07:30', '00:05', '12:00', '23:59'].map(t => c._rpClock(t)), ['7:00 PM', '7:30 AM', '12:05 AM', '12:00 PM', '11:59 PM']);
});
