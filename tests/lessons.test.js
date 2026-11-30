// Greek classes in a phone-sized browser: every lesson pages through, the
// knowledge checks highlight the right answer, and finishing a lesson moves on
// inside the same class. Run: npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { setup, openApp, state } = require('./helpers');

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

const CLASSES = ['basic', 'advanced', 'verbBasic', 'verbAdv'];

test('Classes page shows four classes with the bottom bar and no back arrow', async () => {
  const { page, ctx, errors } = await openApp(env);
  await page.click('.bn-item[data-page="lessons"]');
  await page.waitForTimeout(800);
  const m = await page.evaluate(() => ({
    cards: document.querySelectorAll('#greekClassesPage .gc-class-card').length,
    back: !!document.querySelector('#greekClassesPage .gc-brand-row .gc-icon-btn')
  }));
  const s = await state(page);
  assert.equal(m.cards, 4);
  assert.equal(m.back, false, 'Classes page has a back arrow');
  assert.ok(s.navVisible && s.navActive === 'lessons');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('lesson content loads on its own shortly after launch', async () => {
  const { page, ctx, errors } = await openApp(env, { settle: 300 });
  await page.waitForFunction(() => ['newLearnMenu', 'advancedLearnMenu', 'basicVerbsLearnMenu', 'advVerbsLearnMenu'].every(id => document.getElementById(id)?.dataset.lessonsLoaded === '1'), null, { timeout: 15000 });
  const n = await page.evaluate(() => document.querySelectorAll('.learn-lesson, .adv-learn-lesson, .basic-verb-lesson, .adv-verb-lesson').length);
  assert.equal(n, 80);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('opening a lesson before its content has arrived waits for it, then opens', async () => {
  let release;
  const gate = new Promise(r => { release = r; });
  const { page, ctx, errors } = await openApp(env, {
    settle: 300,
    beforeGoto: c => c.route(/\/lessons\/[a-z-]+\.html/, async route => { await gate; route.continue(); })
  });
  assert.equal(await page.evaluate(() => document.getElementById('advancedLearnMenu').dataset.lessonsLoaded || ''), '', 'lessons loaded too early for this test');
  await page.evaluate(() => { window.gcOpenHub('classes'); window.gcOpenClass('advanced'); window.gcOpenLesson('advanced', 'adv_cases'); });
  await page.waitForTimeout(300);
  release();
  await page.waitForFunction(() => document.querySelector('.gc-player-on .gc-player-sub')?.textContent === 'Lesson 5 of 10 · Advanced', null, { timeout: 10000 });
  // the old entry points (e.g. the paradigm "take the lesson first" link) also land in the player
  await page.evaluate(() => window.navigateToParadigmLesson('verbBasic', 'vb_12'));
  await page.waitForFunction(() => document.querySelector('.gc-player-on .gc-player-sub')?.textContent === 'Lesson 16 of 28 · Basic Verbs', null, { timeout: 10000 });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('all 80 lessons page through: one page per section, nothing empty', async () => {
  const { page, ctx, errors } = await openApp(env);
  const report = await page.evaluate(async (classes) => {
    const out = [];
    for (const k of classes) {
      window.gcOpenClass(k);
      await new Promise(r => setTimeout(r, 30));
      const ids = [...document.querySelectorAll('#greekClassPage .gc-lesson-row')].map(b => b.getAttribute('onclick').match(/'([^']+)'\)$/)[1]);
      for (const id of ids) {
        window.gcOpenLesson(k, id);
        await new Promise(r => setTimeout(r, 15));
        const screen = document.querySelector('.gc-player-on');
        const sec = screen?.querySelector(':scope > .active');
        if (!sec) { out.push({ id, problem: 'player did not open' }); continue; }
        let pages = 0, empty = 0, kinds = new Set(), last = '';
        for (let guard = 0; guard < 80; guard++) {
          pages++; kinds.add(sec.dataset.gcKind);
          const shown = [...sec.querySelectorAll('.gc-container > *')].filter(e => e.offsetParent && !e.classList.contains('gc-pg-hide'));
          if (!shown.some(e => e.textContent.trim().length > 20)) empty++;
          last = screen.querySelector('.gc-next-btn span').textContent;
          if (last !== 'Next') break;
          window.gcNextPage();
        }
        const blocks = sec.querySelectorAll('.lesson-block').length;
        const expected = blocks + 1 + (kinds.has('quiz') ? 1 : 0) + (kinds.has('checks') ? 1 : 0);
        if (empty || pages !== expected || !/Complete|quiz|Continue|Back/.test(last)) out.push({ id, pages, expected, empty, last });
      }
      out.push({ cls: k, count: ids.length });
    }
    return out;
  }, CLASSES);
  const counts = Object.fromEntries(report.filter(r => r.cls).map(r => [r.cls, r.count]));
  assert.deepEqual(counts, { basic: 10, advanced: 10, verbBasic: 28, verbAdv: 32 });
  assert.deepEqual(report.filter(r => !r.cls), [], 'lessons with page problems');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('knowledge checks highlight the correct answer, even after shuffling', async () => {
  const { page, ctx, errors } = await openApp(env);
  const wrong = await page.evaluate(async () => {
    const bad = [];
    for (const [k, ids] of [['advanced', null], ['verbAdv', null]]) {
      window.gcOpenClass(k);
      const lessonIds = [...document.querySelectorAll('#greekClassPage .gc-lesson-row')].map(b => b.getAttribute('onclick').match(/'([^']+)'\)$/)[1]);
      for (const id of lessonIds) {
        window.gcOpenLesson(k, id); // advanced-verb lessons shuffle their options here
        const sec = document.querySelector('.gc-player-on > .active');
        for (const kc of sec.querySelectorAll('.knowledge-check:not(.answered)')) {
          const data = (typeof ADV_KC_DATA !== 'undefined' && ADV_KC_DATA[kc.id]) || (typeof VERB_ADV_KC_DATA !== 'undefined' && VERB_ADV_KC_DATA[kc.id]);
          const i = data.findIndex(o => o.correct);
          const btn = kc.querySelector(`.kc-opt[data-opt="${i}"]`);
          btn.click();
          const marked = [...kc.querySelectorAll('.kc-opt.kc-correct')];
          if (marked.length !== 1 || marked[0] !== btn) bad.push(kc.id);
        }
      }
    }
    return bad;
  });
  assert.deepEqual(wrong, []);
  assert.deepEqual(errors, []);
  await ctx.close();
});

// Finish one lesson (answering checks and passing the quiz where there is one)
// and return where the "lesson complete" button leads.
async function finishLesson(page, cls, id) {
  await page.evaluate(([c, i]) => { window.gcOpenHub('classes'); window.gcOpenClass(c); window.gcOpenLesson(c, i); }, [cls, id]);
  await page.waitForTimeout(300);
  for (let k = 0; k < 60; k++) {
    await page.evaluate(() => {
      document.querySelectorAll('.gc-player-on > .active .knowledge-check:not(.answered)').forEach(kc => {
        const d = (typeof ADV_KC_DATA !== 'undefined' && ADV_KC_DATA[kc.id]) || (typeof VERB_ADV_KC_DATA !== 'undefined' && VERB_ADV_KC_DATA[kc.id]);
        kc.querySelector(`.kc-opt[data-opt="${d ? d.findIndex(o => o.correct) : 0}"]`)?.click();
      });
    });
    if (await page.textContent('.gc-player-on .gc-next-btn span') !== 'Next') break;
    await page.click('.gc-player-on .gc-next-btn');
  }
  const label = await page.textContent('.gc-player-on .gc-next-btn span');
  await page.click('.gc-player-on .gc-next-btn');
  await page.waitForTimeout(400);
  if (/quiz/i.test(label)) {
    for (let q = 0; q < 30; q++) {
      const step = await page.evaluate(() => {
        const modal = document.querySelector('#advQuizModal.open, #verbQuizModal.open, #verbQuizModal.active, #advQuizModal.active');
        if (!modal) return 'closed';
        const done = modal.querySelector('[id$="Result"]:not(.hidden) .main-btn');
        if (done) { done.click(); return 'done'; }
        const see = modal.querySelector('.quiz-see-results-btn');
        if (see) { see.click(); return 'see'; }
        const verb = modal.id === 'verbQuizModal';
        const data = verb ? VERB_ADV_QUIZ_DATA[_currentVerbQuizLesson] : ADV_QUIZ_DATA[currentQuizLesson];
        const q = data.questions[verb ? _currentVerbQuizQIdx : currentQuizQIdx];
        modal.querySelectorAll('.quiz-modal-opt')[q.correct ?? q.answer]?.click();
        return 'answer';
      });
      await page.waitForTimeout(320);
      if (step === 'done' || step === 'closed') break;
    }
    await page.waitForTimeout(400);
  }
  const popup = await page.evaluate(() => document.querySelector('#lessonCompleteModal.active #nextLessonBtn, #verbLessonCompleteModal.active #verbNextLessonBtn')?.textContent.trim() || null);
  await page.evaluate(() => document.querySelector('#lessonCompleteModal.active #nextLessonBtn, #verbLessonCompleteModal.active #verbNextLessonBtn')?.click());
  await page.waitForTimeout(600);
  return { popup, sub: await page.evaluate(() => document.querySelector('.gc-player-on .gc-player-sub')?.textContent || null), mode: await page.evaluate(() => localStorage.getItem('lessonMode')), screen: (await state(page)).screen };
}

test('finishing a lesson moves to the next lesson of the same class', async () => {
  const { page, ctx, errors } = await openApp(env);
  const cases = [
    ['advanced', 'adv_history', 'Lesson 2 of 10 · Advanced', 'advanced'],
    ['basic', 'history', 'Lesson 2 of 10 · Basics', 'basic'],
    ['verbBasic', 'vb_01', 'Lesson 2 of 28 · Basic Verbs', 'verbBasic'],
    ['verbAdv', 'va_01', 'Lesson 2 of 32 · Advanced Verbs', 'verbAdvanced']
  ];
  for (const [cls, id, sub, mode] of cases) {
    const r = await finishLesson(page, cls, id);
    assert.equal(r.popup, 'Next Lesson', `${cls}: pop-up button`);
    assert.equal(r.sub, sub, `${cls}: landed on ${r.sub}`);
    assert.equal(r.mode, mode, `${cls}: remembered class changed to ${r.mode}`);
  }
  const lastOne = await finishLesson(page, 'basic', 'howToRead');
  assert.equal(lastOne.popup, 'Back to lessons');
  assert.equal(lastOne.screen, 'greekClassPage');
  assert.deepEqual(errors, []);
  await ctx.close();
});
