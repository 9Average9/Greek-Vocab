// The guide's invitation to turn a Bible reading habit into a trail, and
// editing or deleting a habit from its card.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, openApp } = require('./helpers');

const habits = (page, list) => page.evaluate(list => {
  window.__log = [];
  window.addXP = () => {};
  const say = (k, r) => async (u, ...a) => { __log.push([k, ...a]); return r; };
  window.Auth = new Proxy({ getCurrentUser: () => ({ uid: 'u1' }) }, { get: (t, k) => t[k] || (async () => null) });
  window.Habits = new Proxy({ setEntry: say('entry', true), setEntriesBulk: say('bulk', true), setTrailAsked: say('asked', true), update: say('update', true), create: say('create', 'new'), delete: say('delete', true) }, { get: (t, k) => t[k] || (() => () => {}) });
  _habitItems = list.map(([id, name, days, note]) => ({ id, name, color: '#7a1f3d', icon: 'menu_book', createdAtMs: 1,
    entries: { ...Object.fromEntries(Array.from({ length: days || 0 }, (_, i) => _rpAddDays(_rpTodayKeyLocal(), -i - 1)).map(d => [d, { date: d, status: 'success' }])), ...(note ? { [_rpTodayKeyLocal()]: { date: _rpTodayKeyLocal(), status: 'open', comment: note } } : {}) } }));
  _habitsLoaded = true;
  showNavPage('home'); showNavPage('habits'); renderHabits();
}, list);
const done = (page, i) => page.locator('#habitsList .hb-done').nth(i);
const log = (page, k) => page.evaluate(k => __log.filter(x => x[0] === k).map(x => x.slice(1)), k);
const talking = page => page.waitForSelector('.ti.is-talking').then(() => page.waitForTimeout(650));

test('he asks once about a Bible reading habit, before the quiz', async () => {
  const env = await setup();
  try {
    const { page, errors } = await openApp(env);
    const names = await page.evaluate(() => ['Read my Bible', 'Bible', 'Reading', 'Read John', 'Morning read', 'Quiet time', 'Read 3 chapters', 'Prayer', 'Exercise', 'Memorize Scripture', 'Read a novel', 'Read 20 pages', 'Greek word of the day', 'Pray for John', 'Study for exams'].filter(isBibleReadingHabit));
    assert.deepEqual(names, ['Read my Bible', 'Bible', 'Reading', 'Read John', 'Morning read', 'Quiet time', 'Read 3 chapters']);
    await habits(page, [['h1', 'Read my Bible', 4], ['h2', 'Exercise', 2]]);
    assert.equal(await page.locator('.hb-chip.trail').count(), 1);
    await done(page, 1).tap();
    await page.waitForTimeout(1000);
    assert.equal(await page.locator('.ti').count(), 0);
    await done(page, 0).tap();
    await talking(page);
    assert.match(await page.locator('.ti-bubble').innerText(), /Want to do something cool with your Bible reading habit\?/);
    assert.equal(await page.locator('.bq-hm-overlay').count(), 0, 'the quiz waits for the answer');
    await page.locator('.ti-no').tap();
    await page.waitForSelector('.bq-hm-show');
    assert.deepEqual(await log(page, 'asked'), [['h1']]);
    await page.waitForTimeout(600);
    await page.locator('.bq-hm-skip').tap();
    await page.waitForFunction(() => !document.querySelector('.bq-hm-overlay, .ti'));
    // Answered: not again, though the button stays.
    await done(page, 0).tap();
    await page.waitForTimeout(300);
    await done(page, 0).tap();
    await page.waitForTimeout(1300);
    assert.equal(await page.locator('.ti').count(), 0);
    await page.evaluate(() => closeHabitNoteModal?.());
    await page.evaluate(() => openTrailInvite('h1'));
    await talking(page);
    assert.match(await page.locator('.ti-bubble').innerText(), /Let’s walk it together/);
    assert.deepEqual(errors, []);
  } finally { await env.close(); }
});

test('yes: the trail starts where they are, on the same habit', async () => {
  const env = await setup();
  try {
    const { page, errors } = await openApp(env);
    await habits(page, [['h1', 'Read my Bible', 4, 'So good today']]);
    await done(page, 0).tap();
    await talking(page);
    await page.locator('.ti-yes').tap();
    await page.waitForFunction(() => document.querySelector('.ti.is-talking')?.innerText.includes('Let’s walk'));
    await page.waitForTimeout(600);
    await page.locator('.ti-yes').tap();
    await page.waitForSelector('.ti-sheet .ti-guide');
    await page.locator('.ti-sel select').first().selectOption('GEN');
    await page.locator('.ti-sel select').nth(1).selectOption('13');
    assert.match(await page.locator('#tiNext').innerText(), /^Next stone: Genesis 14–1[67]$/);
    await page.locator('#tiGo').tap();
    await page.waitForSelector('#readingPlanPage.active #rptScene.is-hopping');
    await page.waitForSelector('.bq-hm-show');
    assert.match(await page.locator('.bq-hm-card').innerText(), /Quick quiz on Genesis 13\?/);
    await page.waitForTimeout(600);
    await page.locator('.bq-hm-skip').tap();
    const p = await page.evaluate(() => { const p = rpActivePlan(), st = _rpPlanStatus(p), rows = _rpScheduleRows(p, st); return { habit: p.habitId, name: p.name, read: p.read, end: _rpKeyOf(st.finish), want: _rpKeyOf(rpEndDate({ timeframe: 'y1' })), next: st.next.date, tomorrow: _rpAddDays(st.today, 1), today: st.todayDone, streak: _rpStreak(p), rows: rows.length }; });
    assert.deepEqual([p.habit, p.name, p.read, p.end, p.next, p.today, p.streak], ['h1', 'Read my Bible', 13, p.want, p.tomorrow, true, 5]);
    assert.match(await page.locator('#rptScene').innerText(), /Read so far\s+Genesis 1–13/);
    // The habit itself is left alone: nothing renamed or made, today's note kept.
    assert.deepEqual(await log(page, 'update'), []); assert.deepEqual(await log(page, 'create'), []);
    const today = await page.evaluate(() => _rpTodayKeyLocal());
    assert.equal((await log(page, 'bulk'))[0][1].some(e => e.date <= today), false);
    // Read ahead, then undo: today stays checked off, with the note.
    await page.evaluate(async () => { openRpMark(); await rpMarkPicked(); });
    const last = async () => (await log(page, 'entry')).at(-1)[1];
    await page.waitForFunction(() => __log.filter(x => x[0] === 'entry').at(-1)[2].comment.includes('📖'));
    assert.match((await last()).comment, /^So good today\n📖 Genesis 14/);
    await page.evaluate(() => rpUndoMark());
    assert.deepEqual([(await last()).status, (await last()).comment], ['success', 'So good today']);
    assert.equal(await page.evaluate(() => rpActivePlan().read), 13);
    // Changing the date keeps the habit as it is too.
    await page.evaluate(async () => { rpEditPlan(rpActivePlan().id, 2); _rpState.timeframe = 'm6'; await _rpSavePlanNow(); });
    assert.deepEqual(await log(page, 'update'), []); assert.deepEqual(await log(page, 'create'), []);
    assert.equal(await page.evaluate(() => _rpKeyOf(_rpPlanStatus(rpActivePlan()).finish) === _rpKeyOf(rpEndDate({ timeframe: 'm6' }))), true);
    assert.deepEqual(errors, []);
  } finally { await env.close(); }
});

test('from any place, the rest is covered once and ends on its day', async () => {
  const env = await setup();
  try {
    const { page } = await openApp(env);
    await habits(page, [['h1', 'Read my Bible', 1]]);
    const bad = await page.evaluate(() => {
      const out = [], T = _rpTodayKeyLocal();
      const at = [['whole', [], '', 0], ['whole', [], 'GEN', 13], ['whole', [], 'MAL', 4], ['whole', [], 'REV', 21], ['nt', [], 'JHN', 3], ['gospels', [], 'MAT', 1], ['custom', ['JHN'], 'JHN', 7], ['custom', ['JUD', 'RUT'], 'RUT', 2], ['custom', ['PSA'], '', 0]];
      for (const today of [false, true]) for (const [scope, books, code, ch] of at) {
        const h = { ..._habitItems[0], entries: today ? { [T]: { status: 'success' } } : {} }, f = { scope, books: new Set(books), code, ch, when: '', date: _rpAddDays(T, 45) };
        for (const w of [..._tiWhens(5), ..._tiWhens(10), ..._tiWhens(1000), { timeframe: 'custom', date: f.date }]) {
          const p = _tiPlan(f, h, w), tag = [today, scope, code, ch, w.timeframe, w.date].join();
          if (p.bad) { out.push(tag + ' ' + p.bad); continue; }
          let i = p.read, day = p.start, n = 0;
          for (let j = 1; i < p.flat.length && n < 800; j++, n++) { const e = _rpDayStart(p.anchor, p.flat, j); if (e <= i) out.push(tag + ' empty day'); i = e; day = _rpAddDays(p.start, j - 1); }
          // Fewer verses left than days: one a day, done early.
          if (day !== p.end && !(p.verses && p.flat.length - p.read < _rpDayDiff(p.start, p.end) + 1 && day < p.end)) out.push(`${tag} ends ${day}, not ${p.end}`);
          const c = p.next[0], before = p.flat[p.read - 1];
          if (code && (before.code !== code || before.ch !== ch || (c.code === code && c.ch === ch))) out.push(tag + ' wrong place');
          if (p.start !== (today ? _rpAddDays(T, 1) : T)) out.push(tag + ' wrong start');
        }
      }
      const f = { scope: 'custom', books: new Set(['JHN']), code: 'JHN', ch: 21, when: '', date: '' };
      if (!_tiPlan(f, _habitItems[0], { timeframe: 'm3' }).bad) out.push('nothing left to read');
      return out;
    });
    assert.deepEqual(bad, []);
  } finally { await env.close(); }
});

test('tapping a habit offers Edit or Delete', async () => {
  const env = await setup();
  try {
    const { page, errors } = await openApp(env);
    await habits(page, [['h1', 'Read my Bible', 4], ['h2', 'Exercise', 0]]);
    await page.evaluate(() => { openReadingPlanPage('new'); });
    await page.evaluate(async () => { await _rpSavePlanNow(); const p = rpActivePlan(); p.habitId = 'h1'; _rpWritePlan(p); showNavPage('habits'); renderHabits(); });
    const card = page.locator('#habitsList .hb-card .hb-id').first();
    await page.waitForTimeout(500);
    await card.tap();
    await page.waitForTimeout(700);
    await page.locator('.ha-tile.edit').tap();
    await page.waitForSelector('#habitCreateModal.open');
    assert.equal(await page.inputValue('#habitNameInput'), 'Read my Bible');
    await page.evaluate(() => closeHabitCreateModal());
    await page.waitForTimeout(500);
    await card.tap();
    await page.waitForTimeout(700);
    await page.locator('.ha-tile.del').tap();
    await page.waitForTimeout(600);
    assert.match(await page.locator('.ha-ask').innerText(), /4-day streak and notes will be gone for good\. Your reading plan stays\./);
    await page.locator('.ha-keep').tap();
    await page.waitForTimeout(500);
    assert.deepEqual(await log(page, 'delete'), []);
    await page.locator('.ha-tile.del').tap();
    await page.waitForTimeout(600);
    await page.locator('.ha-yes').tap();
    await page.waitForFunction(() => __log.some(x => x[0] === 'delete'));
    assert.deepEqual(await log(page, 'delete'), [['h1']]);
    assert.equal(await page.locator('#habitsList .hb-card').count(), 1);
    assert.equal(await page.evaluate(() => rpActivePlan().habitId), undefined);
    assert.deepEqual(errors, []);
  } finally { await env.close(); }
});
