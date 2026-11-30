// Knowledge Check practice in a phone-sized browser: locked until a lesson is
// finished, a full round, results, and saved progress. Run: npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { setup, openApp, state } = require('./helpers');

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

test('practice stays locked until a lesson is finished', async () => {
  const { page, ctx, errors } = await openApp(env);
  await page.evaluate(() => window.gcOpenHub('kc'));
  await page.waitForFunction(() => document.querySelector('#greekClassesPage .gp-stats'), null, { timeout: 15000 });
  const m = await page.evaluate(() => ({
    mixDisabled: document.querySelector('#greekClassesPage .gp-mix .gp-go')?.disabled,
    lockedClasses: document.querySelectorAll('#greekClassesPage .gp-cls.gp-locked').length
  }));
  assert.equal(m.mixDisabled, true);
  assert.equal(m.lockedClasses, 4);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a practice round runs, scores, and saves progress', async () => {
  const { page, ctx, errors } = await openApp(env, { storage: { completedLessons: { history: true, alphabet: true } } });
  await page.evaluate(() => window.gcOpenHub('kc'));
  await page.waitForFunction(() => document.querySelector('#greekClassesPage .gp-cls:not(.gp-locked)'), null, { timeout: 15000 });
  await page.click('#greekClassesPage .gp-cls >> nth=0');
  await page.waitForTimeout(800);
  assert.equal((await state(page)).screen, 'greekPracticePage');
  await page.click('#greekPracticePage .gp-row:not(.gp-locked) >> nth=1'); // Greek Alphabet
  await page.waitForTimeout(700);
  assert.equal((await state(page)).screen, 'greekQuizPage');
  let right = 0;
  for (let i = 0; i < 10; i++) {
    const answerRight = i % 4 !== 3;
    await page.evaluate((ok) => {
      const qtext = document.querySelector('#gpBody .gp-qtext').textContent;
      const glyph = document.querySelector('#gpBody .gp-glyph')?.textContent || '';
      const q = window.GREEK_PRACTICE.alphabet.find(x => x.q === qtext && (x.greek || '') === glyph);
      if (!q) throw new Error('question not found in alphabet: ' + qtext);
      const correct = q.options[q.answer];
      [...document.querySelectorAll('#gpBody .gp-opt')].find(b => (b.querySelector('.gp-o').textContent === correct) === ok).click();
    }, answerRight);
    if (answerRight) right++;
    await page.waitForTimeout(250);
    const sheet = await page.evaluate(() => document.querySelector('#gpSheet').className);
    assert.match(sheet, answerRight ? /gp-good/ : /gp-bad/);
    await page.click('#gpSheet .gp-go');
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(2200);
  const result = await page.evaluate(() => ({ score: document.querySelector('.gp-num b')?.textContent, missedBtn: document.querySelector('.gp-btns .gp-go')?.textContent }));
  assert.equal(result.score, String(right));
  assert.match(result.missedBtn, new RegExp(`Practice the ${10 - right} you missed`));
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('gcPracticeV1')));
  assert.equal(saved.n, 10);
  assert.equal(saved.r, right);
  await page.click('.gp-ghost');
  await page.waitForTimeout(800);
  assert.equal((await state(page)).screen, 'greekPracticePage');
  assert.deepEqual(errors, []);
  await ctx.close();
});
