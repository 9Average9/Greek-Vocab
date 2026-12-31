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
    // "Mark done" asks how far you've read before anything changes.
    await page.locator('.rpt-mark').tap();
    assert.equal(await page.evaluate(() => rpActivePlan().read), 0);
    await page.waitForTimeout(500);
    await page.locator('.rpt-pick .rp-btn-primary').tap();
    await page.waitForSelector('#rptScene.is-hopping');
    await page.waitForFunction(() => !document.querySelector('#rptScene.is-hopping'));
    assert.equal(await page.evaluate(() => document.querySelector('.rpt-stop.is-now').dataset.i), '1');
    assert.match(await page.locator('#rpTodayCard:not(.is-down)').innerText(), /See you tomorrow/);
    const skipQuiz = async () => { await page.waitForSelector('.bq-hm-show'); await page.waitForTimeout(600); await page.locator('.bq-hm-skip').tap(); await page.waitForFunction(() => !document.querySelector('.bq-hm-overlay')); };
    await skipQuiz();
    // Reading ahead in the reader: nothing moves behind it, then the walk plays on the way back.
    await page.evaluate(() => rpStartReading());
    await page.waitForFunction(() => document.getElementById('rhemaModal').classList.contains('open') && document.querySelector('#rpReaderFoot button'));
    await page.evaluate(async () => { _rpSession.part = _rpSession.parts.length - 1; await rpMarkDone(); });
    assert.equal(await page.locator('#rptScene.is-hopping').count(), 0);
    await skipQuiz();
    await page.evaluate(() => rpBackToPlan());
    await page.waitForSelector('#rptScene.is-hopping');
    await page.locator('#rptScene').tap({ position: { x: 40, y: 400 } });       // a tap skips to the end
    await page.waitForSelector('#rptScene.at-goal:not(.is-hopping)');
    assert.match(await page.locator('#rpTodayCard:not(.is-down)').innerText(), /You made it!/i);
    // The whole trail opens and closes over it (once the old card has slid away).
    await page.waitForFunction(() => document.querySelectorAll('.rpt-acts').length === 1);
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

test('marking far ahead: the guide lands on every stone on the way', async () => {
  const env = await setup();
  try {
    const { page, errors } = await openApp(env);
    await john(page);
    await page.evaluate(() => setReadingPlanTab('today'));
    await page.waitForSelector('#rptScene.is-in');
    await page.evaluate(() => {
      window.__on = new Set();
      openRpMark(); rpMarkPick(9); rpMarkPicked();
      (function look() {
        const a = document.querySelector('#rptScene .rpt-gshade')?.getBoundingClientRect(), x = a && a.left + a.width / 2, y = a && a.top + a.height / 2;
        document.querySelectorAll('#rptScene .rpt-stop').forEach(e => { const r = e.getBoundingClientRect(); if (Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y) < 24) __on.add(+e.dataset.i); });
        requestAnimationFrame(look);
      })();
    });
    await page.waitForSelector('#rptScene.is-hopping');
    await page.waitForFunction(() => !document.querySelector('#rptScene.is-hopping'));
    assert.deepEqual(await page.evaluate(() => [...__on].sort((a, b) => a - b)), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(await page.evaluate(() => document.querySelector('.rpt-stop.is-now').dataset.i), '10');
    assert.deepEqual(errors, []);
  } finally { await env.close(); }
});

const john = page => page.evaluate(() => _rpAddDays(_rpTodayKeyLocal(), 14)).then(customDate => start(page, { scope: 'custom', customMode: 'browse', timeframe: 'custom', customDate }, ['JHN']));
const drag = async (page, from, steps, dy, hold = 0) => {
  const c = await page.context().newCDPSession(page), send = (type, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: 200, y }] });
  await send('touchStart', from);
  for (let i = 1; i <= steps; i++) { await send('touchMove', from + i * dy); await page.waitForTimeout(16); }
  await page.waitForTimeout(hold);
  await send('touchEnd');
};

test('readings done in your own Bible: several at once, one quiz on them, and undo', async () => {
  const env = await setup();
  try {
    const { page, errors } = await openApp(env);
    await john(page);
    await page.evaluate(() => { window.BibleQuizAI = { generate: async o => ({ reference: o.reference, questions: [0, 1, 2].map(i => ({ question: `Q${i} ${o.reference}`, reference: 'John 1:1', options: ['a', 'b', 'c', 'd'], answerIndex: 0 })) }) }; setReadingPlanTab('today'); });
    await page.waitForSelector('#rptScene.is-in');
    const plan = () => page.evaluate(() => { const p = rpActivePlan(); return { read: p.read, hist: (p.history || []).map(h => [h.start, h.end]), anchor: p.anchor, end: _rpKeyOf(_rpPlanStatus(p).finish), log: Object.keys(p.log || {}).length }; });
    const before = await plan();
    await page.locator('.rpt-mark').tap();
    await page.waitForTimeout(500);
    await page.locator('.rpt-pick-row').nth(2).tap();
    assert.equal(await page.locator('.rpt-pick-row.on').count(), 3);
    await page.locator('.rpt-pick .rp-btn-primary').tap();
    await page.waitForSelector('#rptScene.is-hopping');
    assert.equal(await page.locator('.bq-hm-overlay').count(), 0, 'the quiz waits for the guide');
    await page.waitForSelector('.bq-hm-show');
    const after = await plan();
    assert.equal(after.read, 5); assert.deepEqual(after.hist, [[0, 5]]); assert.equal(after.log, 1);
    assert.ok(after.end < before.end, 'the rest of the plan moved up');
    assert.match(await page.locator('.bq-hm-card').innerText(), /3 readings done\s+Quick quiz on John 1–5\?/i);
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => !!document.elementFromPoint(200, innerHeight - 40).closest('.bq-hm-card')), true, 'the offer is on top of the plan');
    // The quiz walks its own trail and folds back into the plan.
    await page.locator('.bq-hm-go').tap();
    await page.waitForSelector('#bibleQuizPage.bq-trail .rpt-strip .rpt-stop.is-now');
    for (let i = 0; i < 3; i++) {
      await page.waitForFunction(i => document.querySelector('.bq-walk-count')?.textContent.startsWith(`Question ${i + 1} `), i);
      await page.locator('.bq-opt').first().tap();
      await page.locator('.bq-next').tap();
      await page.waitForTimeout(80);
      await page.locator('.bq-next').tap();
    }
    await page.locator('.bq-next', { hasText: 'Back to the trail' }).tap();
    await page.waitForFunction(() => document.getElementById('bibleQuizPage').classList.contains('bq-hidden'));
    await page.locator('.rpt-undo').tap();
    assert.deepEqual(await plan(), before);
    assert.equal(await page.locator('.rpt-undo').count(), 0);
    // Undone while the guide is still walking: no quiz on it.
    await page.evaluate(() => { openRpMark(); rpMarkPicked(); });
    await page.waitForSelector('#rptScene.is-hopping');
    await page.evaluate(() => rpUndoMark());
    await page.waitForTimeout(4500);
    assert.equal(await page.locator('.bq-hm-overlay').count(), 0);
    assert.deepEqual(await plan(), before);
    assert.deepEqual(errors, []);
  } finally { await env.close(); }
});

test('dragging the trail opens the whole trail; a nudge springs back', async () => {
  const env = await setup();
  try {
    const { page, errors } = await openApp(env);
    await john(page);
    await page.evaluate(() => setReadingPlanTab('today'));
    await page.waitForSelector('#rptScene.is-in');
    const hidden = () => page.evaluate(() => document.getElementById('rpTrailView').classList.contains('hidden'));
    const clean = () => page.evaluate(() => [document.getElementById('rpTodayCard').style.transform, document.getElementById('rpTodayTop').style.opacity, document.getElementById('rptScene').className].join('|'));
    const was = await clean();
    await drag(page, 250, 4, 9, 150);
    await page.waitForFunction(() => document.getElementById('rpTrailView').classList.contains('hidden'));
    assert.equal(await clean(), was);
    // The guide stays under the finger as the view pulls back, then the trail glides on.
    await drag(page, 180, 32, 12);
    await page.waitForFunction(() => !document.getElementById('rpTrailView').matches('.hidden, .is-morph'));
    await page.waitForTimeout(1500);
    const s = await page.evaluate(() => { const e = document.querySelector('.rpt-scroll'); return { op: getComputedStyle(e.firstElementChild).opacity, tf: e.style.transform, stops: [...e.querySelectorAll('.rpt-stop')].filter(x => { const r = x.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).map(x => +x.dataset.i) }; });
    assert.equal(s.op, '1'); assert.equal(s.tf, ''); assert.ok(Math.max(...s.stops) >= 6, 'further up the trail');
    assert.equal(await page.locator('#rpViewOverlay.hidden').count(), 1, 'letting go does not count as a tap');
    await page.locator('.rpt-here').tap();
    await page.waitForTimeout(700);
    await page.locator('#rpTrailView [aria-label="Back"]').tap();
    await page.waitForFunction(() => document.getElementById('rpTrailView').classList.contains('hidden'));
    assert.equal(await clean(), was);
    assert.equal(await hidden(), true);
    assert.deepEqual(errors, []);
  } finally { await env.close(); }
});

test('a plan checked off in Habit Builder carries on along its trail; other habits stay', async () => {
  const env = await setup();
  try {
    const { page, errors } = await openApp(env);
    await john(page);
    await page.evaluate(() => {
      window.__set = [];
      window.Auth = new Proxy({ getCurrentUser: () => ({ uid: 'u1' }) }, { get: (t, k) => t[k] || (async () => null) });
      window.Habits = new Proxy({ setEntry: async (u, id, e) => { __set.push([id, e.date, e.status, e.comment]); return true; }, setEntriesBulk: async () => true }, { get: (t, k) => t[k] || (() => () => {}) });
      _habitItems = [['h1', 'John Reading Plan'], ['h2', 'Read my Bible'], ['h3', 'Exercise']].map(([id, name]) => ({ id, name, color: '#7a1f3d', icon: 'menu_book', entries: {}, createdAtMs: 1 }));
      _habitsLoaded = true;
      const p = rpActivePlan(); p.habitId = 'h1'; _rpWritePlan(p);
      showNavPage('home'); showNavPage('habits'); renderHabits();
    });
    const on = () => page.evaluate(() => document.querySelector('.screen.active').id), done = i => page.locator('#habitsList .hb-done').nth(i);
    // No plan: the page stays, with the usual offer only for Bible reading.
    await done(2).tap();
    await page.waitForTimeout(1200);
    assert.equal(await on(), 'habitsPage'); assert.equal(await page.locator('.bq-hm-overlay').count(), 0);
    await done(1).tap();
    await page.waitForSelector('.ti.is-talking');                  // the guide's invitation comes first (trail-invite.test.js)
    await page.waitForTimeout(600);
    await page.locator('.ti-no').tap();
    await page.waitForSelector('.bq-hm-show .bq-hm-input');
    assert.equal(await on(), 'habitsPage');
    await page.waitForTimeout(600);
    await page.locator('.bq-hm-skip').tap();
    await page.waitForFunction(() => !document.querySelector('.bq-hm-overlay'));
    // The plan's habit: marked once, the trail opens, the guide walks, then the quiz.
    await done(0).tap();
    await page.waitForSelector('#readingPlanPage.active #rptScene.is-hopping');
    await page.waitForSelector('.bq-hm-show');
    assert.match(await page.locator('.bq-hm-card').innerText(), /Quick quiz on John 1–2\?/);
    const mine = () => page.evaluate(() => __set.filter(x => x[0] === 'h1').map(x => x.slice(2)));
    assert.deepEqual(await mine(), [['success', '📖 John 1–2']]);
    assert.equal(await page.evaluate(() => rpActivePlan().read), 2);
    await page.waitForTimeout(600);
    await page.locator('.bq-hm-skip').tap();
    await page.waitForTimeout(600);
    // Back goes to Habit Builder, and unchecking takes the reading back.
    await page.locator('[aria-label="Back to Habit Builder"]').tap();
    await page.waitForTimeout(700);
    assert.equal(await on(), 'habitsPage');
    await done(0).tap();
    await page.waitForFunction(() => rpActivePlan().read === 0);
    assert.equal(await on(), 'habitsPage');
    // Behind: it asks how far instead of guessing.
    await page.evaluate(() => { const p = rpActivePlan(); p.anchor.date = p.startDate = _rpAddDays(_rpTodayKeyLocal(), -2); _rpWritePlan(p); renderHabits(); });   // the live list redraws itself
    await done(0).tap();
    await page.waitForSelector('.rpt-pick.is-in');
    assert.equal(await page.evaluate(() => rpActivePlan().read), 0);
    assert.deepEqual(errors, []);
  } finally { await env.close(); }
});
