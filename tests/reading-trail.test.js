// The reading plan trail: which stones and lands a plan gets, and the guide's
// walk from one reading to the next in the app.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { setup, openApp } = require('./helpers');

// Start a plan in the page and describe its trail.
const start = (page, s, books) => page.evaluate(async ([s, books]) => {
  openReadingPlanPage('new');
  _rpState = Object.assign(_rpFreshState(), s, { browseBooks: new Set(books || []) });
  await _rpSavePlanNow();
  const plan = rpActivePlan(), st = _rpPlanStatus(plan), days = _rptDays(plan, st), { how, stones } = _rptChunks(plan, st, days);
  const lands = []; stones.forEach(x => { if (lands.at(-1) !== x.land) lands.push(x.land); });
  const L = _rptLayout(stones, { lead: 2, pad: 1, tall: true });
  // Every stone sits higher than the last, on the other side of the road.
  const climbs = L.pos.every((p, i) => !i || p.y < L.pos[i - 1].y);
  const sides = L.pos.slice(0, stones.length).map(p => p.x < 471);
  // The road never jumps sideways, across every join between pictures.
  let jump = 0;
  for (let y = 480; y < L.h - 5; y += 4) jump = Math.max(jump, Math.abs(_rptRoadX(L, y + 4) - _rptRoadX(L, y)));
  let at = 0;
  const whole = stones.every(x => { const ok = x.start === at; at = x.end; return ok; }) && at === st.total;
  return { how, n: stones.length, days: days.length, lands, whole, climbs, jump: Math.round(jump), swaps: sides.filter((v, i) => i && v === sides[i - 1]).length, end: days.at(-1).date, finish: _rpKeyOf(st.finish) };
}, [s, books]);

test('each plan gets its own stones and lands', async () => {
  const env = await setup();
  try {
    const { page, errors } = await openApp(env);
    const inDays = n => page.evaluate(n => _rpAddDays(_rpTodayKeyLocal(), n), n);
    const check = (t, how, lands) => {
      assert.equal(t.how, how); assert.deepEqual(t.lands, lands);
      assert.ok(t.whole, 'every reading is on the trail once, in order');
      assert.ok(t.climbs && t.jump < 30, `the road keeps climbing without a break (${t.jump})`);
      assert.equal(t.end, t.finish, 'the last stone is the finish date');
    };
    const all = ['law', 'history', 'poetry', 'major', 'minor', 'gospels', 'acts', 'revelation'];
    let t = await start(page, { scope: 'whole', timeframe: 'y1' });
    check(t, 'books', all); assert.equal(t.n, 66);
    t = await start(page, { scope: 'nt', timeframe: 'm3' });
    check(t, 'books', ['gospels', 'acts', 'revelation']); assert.equal(t.n, 27);
    t = await start(page, { scope: 'custom', customMode: 'browse', timeframe: 'custom', customDate: await inDays(14) }, ['JHN']);
    check(t, 'days', ['gospels']); assert.equal(t.n, 15);
    t = await start(page, { scope: 'custom', customMode: 'browse', timeframe: 'custom', customDate: await inDays(119) }, ['PSA']);
    check(t, 'weeks', ['poetry']); assert.equal(t.n, 18);
    t = await start(page, { scope: 'whole', timeframe: 'y1', order: 'balanced' });
    check(t, 'weeks', all);
    t = await start(page, { scope: 'whole', timeframe: 'y1', order: 'chronological' });
    assert.ok(t.whole && t.climbs && t.jump < 30);
    assert.deepEqual(errors, []);
  } finally { await env.close(); }
});

test('finishing a reading walks the guide to the next stone, and to the summit at the end', async () => {
  const env = await setup();
  try {
    const { page, errors } = await openApp(env);
    await start(page, { scope: 'custom', customMode: 'browse', timeframe: 'custom', customDate: await page.evaluate(() => _rpAddDays(_rpTodayKeyLocal(), 1)), split: false }, ['RUT']);
    await page.evaluate(() => setReadingPlanTab('today'));
    await page.waitForFunction(() => document.querySelector('#rptScene.is-in .rpt-stop.is-now')?.dataset.i === '0');
    assert.match(await page.locator('#rpTodayCard').innerText(), /TODAY'S READING\s+Ruth 1–2/i);
    // "Mark done" needs a second tap.
    const mark = page.locator('.rpt-mark');
    await mark.tap();
    assert.equal(await page.evaluate(() => rpActivePlan().read), 0);
    await mark.tap();
    await page.waitForSelector('#rptScene.is-hopping');
    await page.waitForFunction(() => !document.querySelector('#rptScene.is-hopping'));
    assert.equal(await page.evaluate(() => document.querySelector('.rpt-stop.is-now').dataset.i), '1');
    assert.match(await page.locator('#rpTodayCard:not(.is-down)').innerText(), /See you tomorrow/);
    // Reading ahead in the reader: nothing moves behind it, then the walk plays on the way back.
    await page.evaluate(() => rpStartReading());
    await page.waitForFunction(() => document.getElementById('rhemaModal').classList.contains('open') && document.querySelector('#rpReaderFoot button'));
    await page.evaluate(async () => { _rpSession.part = _rpSession.parts.length - 1; await rpMarkDone(); });
    assert.equal(await page.locator('#rptScene.is-hopping').count(), 0);
    await page.evaluate(() => rpBackToPlan());
    await page.waitForSelector('#rptScene.is-hopping');
    await page.locator('#rptScene').tap({ position: { x: 40, y: 400 } });       // a tap skips to the end
    await page.waitForSelector('#rptScene.at-goal:not(.is-hopping)');
    assert.match(await page.locator('#rpTodayCard:not(.is-down)').innerText(), /You made it!/i);
    // The whole trail opens and closes over it.
    await page.locator('.rpt-acts button', { hasText: 'Whole trail' }).tap();
    assert.equal(await page.locator('#rpTrailView .rpt-stop.is-done').count(), 2);
    await page.locator('#rpTrailView [aria-label="Back"]').tap();
    await page.waitForFunction(() => document.getElementById('rpTrailView').classList.contains('hidden'));
    assert.deepEqual(errors, []);
  } finally { await env.close(); }
});

test('the trail pictures stay small', () => {
  const dir = path.join(__dirname, '../assets/trail'), size = f => fs.statSync(path.join(dir, f)).size;
  const files = fs.readdirSync(dir);
  assert.ok(files.every(f => size(f) < 260 * 1024), 'no picture over 260 KB');
  assert.ok(files.reduce((n, f) => n + size(f), 0) < 1.8 * 1024 * 1024, 'under 1.8 MB together');
});

// iPhone, installed app: iOS reports the page 62px shorter than the screen.
test('every reading plan screen reaches the bottom of an iPhone that reports a short page', async () => {
  const env = await setup();
  try {
    const { page, errors } = await openApp(env, {
      viewport: { width: 440, height: 894 }, storage: { iosTopFillTest: '1' },
      beforeGoto: ctx => ctx.addInitScript(() => {
        Object.defineProperty(screen, 'height', { get: () => window.__screenH || 956 });
        Object.defineProperty(screen, 'width', { get: () => 440 });
      })
    });
    const bottom = sel => page.evaluate(s => Math.round(document.querySelector(s).getBoundingClientRect().bottom), sel);
    await start(page, { scope: 'nt', timeframe: 'm3' });
    for (const tab of ['today', 'new', 'saved']) {
      await page.evaluate(t => setReadingPlanTab(t), tab);
      assert.equal(await bottom('#readingPlanPage'), 956, tab);
      assert.equal(await bottom(tab === 'today' ? '#rptScene' : '.rp-scroll'), 956, tab);
    }
    await page.evaluate(() => { setReadingPlanTab('today'); openRpTrail(); });
    await page.waitForTimeout(500);
    assert.equal(await bottom('.rpt-scroll'), 956, 'whole trail');
    await page.evaluate(() => { closeRpTrail(true); rpViewPlan(rpActivePlan().id); });
    assert.equal(await bottom('#rpViewOverlay'), 956, 'schedule');
    await page.evaluate(() => { closeRpPlanView(); openRpBookPicker(); });
    assert.equal(await bottom('#rpBookPickerOverlay'), 956, 'book picker');
    // Told the right height, it goes back to the page's own.
    await page.evaluate(() => { window.__screenH = 894; window.dispatchEvent(new Event('resize')); });
    await page.waitForFunction(() => Math.round(document.getElementById('readingPlanPage').getBoundingClientRect().bottom) === 894);
    assert.deepEqual(errors, []);
  } finally { await env.close(); }
});

test('a plan can be deleted from Edit plan and from Your plans', async () => {
  const env = await setup();
  try {
    const { page, errors } = await openApp(env);
    const asked = []; let answer = false;
    page.on('dialog', d => { asked.push(d.message()); return answer ? d.accept() : d.dismiss(); });
    const left = () => page.evaluate(() => rpLoadPlans().map(p => p.name));
    await start(page, { scope: 'nt', timeframe: 'm3', name: 'First' });
    await start(page, { scope: 'gospels', timeframe: 'm3', name: 'Second' });
    // Deleting stops the plan's reminder on its habit.
    await page.evaluate(() => {
      const p = rpActivePlan(); p.reminderOn = true; p.habitId = 'h1'; _rpWritePlan(p);
      window.__cleared = [];
      window.HabitReminders = { clear: async (uid, id) => { window.__cleared.push(id); } };
      setReadingPlanTab('today');
    });
    await page.locator('.rpt-acts button', { hasText: 'Edit plan' }).tap();
    await page.locator('.rp-delete-plan').tap();
    assert.deepEqual(await left(), ['First', 'Second'], 'saying no keeps it');
    answer = true;
    await page.locator('.rp-delete-plan').tap();
    assert.deepEqual(await left(), ['First']);
    assert.match(asked[1], /Delete "Second"\?/);
    assert.deepEqual(await page.evaluate(() => [window.__cleared, rpActivePlan(), _rpState.editingId, document.getElementById('readingPlanPage').dataset.view]), [['h1'], null, null, 'saved']);
    await page.locator('.rp-del', { hasText: 'Delete' }).tap();
    assert.deepEqual(await left(), []);
    assert.match(await page.locator('#rpSavedView').innerText(), /No saved plans yet/);
    assert.deepEqual(errors, []);
  } finally { await env.close(); }
});
