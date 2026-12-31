// Reading plans split by verses, in the app: the choice on the form, and a
// reading that starts and ends inside a chapter.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, openApp } = require('./helpers');

test('a plan split by verses, from the form to marking the day done', async () => {
  const env = await setup();
  try {
    const opened = await openApp(env);
    const page = opened.page || opened;
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.evaluate(() => {
      openReadingPlanPage('new');
      Object.assign(_rpState, { scope: 'custom', browseBooks: new Set(['GAL', 'EPH']), timeframe: 'custom', customDate: _rpAddDays(_rpTodayKeyLocal(), 14) });
      rpRenderForm();
    });
    const calc = page.locator('#rpCalc');
    assert.match(await calc.innerText(), /~20\s+verses \/ day[\s\S]*304 verses total/i);
    await calc.locator('.rp-chip', { hasText: 'Whole chapters' }).tap();
    assert.match(await calc.innerText(), /1\s+chapter \/ day[\s\S]*One a day finishes/i);
    await calc.locator('.rp-chip', { hasText: 'Split by verses' }).tap();
    await page.evaluate(() => rpSavePlan());
    // On to its fourth day, Galatians 3:17–4:7.
    await page.evaluate(() => {
      const p = rpActivePlan();
      p.read = _rpDayStart(p.anchor, _rpPlanFlat(p), 3);
      p.startDate = p.anchor.date = _rpAddDays(p.anchor.date, -3);
      _rpWritePlan(p);
      return rpStartReading();
    });
    const look = () => page.evaluate(() => {
      const inside = _rhemaVisibleBlocks().filter(b => !b.classList.contains('rp-outside'));
      return {
        at: _rhemaBook + _rhemaChapter, first: inside[0]?.dataset.verse, last: inside.at(-1)?.dataset.verse,
        gap: inside[0] && Math.round(inside[0].getBoundingClientRect().top - document.querySelector('#rhemaModal .rhema-header').getBoundingClientRect().bottom),
        cardAfter: document.getElementById('rpReaderFoot')?.previousElementSibling?.dataset.verse || ''
      };
    });
    await page.waitForFunction(() => document.querySelector('.rp-outside'));
    await page.waitForTimeout(1300);
    const { gap, ...start } = await look();
    assert.deepEqual(start, { at: 'GAL3', first: '17', last: '29', cardAfter: '' });
    assert.ok(Math.abs(gap - 14) <= 2, `verse 17 sits just under the header (${gap}px)`);
    await page.locator('#rpReaderFoot button', { hasText: 'Next: Galatians 4:1–7' }).tap();
    await page.waitForFunction(() => _rhemaChapter === '4' && document.querySelector('.rp-outside'));
    const day = await look();
    assert.deepEqual([day.at, day.first, day.last, day.cardAfter], ['GAL4', '1', '7', '7']);
    await page.locator('#rpReaderFoot button', { hasText: 'Mark today done' }).tap();
    const after = await page.evaluate(() => { const st = _rpPlanStatus(rpActivePlan()); return [st.todayDone, st.behindDays, rpFmtReading(st.next.chapters)]; });
    assert.deepEqual(after, [true, 0, 'Galatians 4:8–31']);
    // Closing the plan's reading puts the chapter back to normal.
    await page.evaluate(() => rpEndSession());
    assert.equal(await page.locator('.rp-outside').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await env.close(); }
});
