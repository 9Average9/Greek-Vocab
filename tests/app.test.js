// Core app paths in a phone-sized browser: launch, Home layout, bottom-bar
// navigation, the reader, and All Tools. Run: npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { setup, openApp, state } = require('./helpers');

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

test('launches to Home with no script errors', async () => {
  const { page, ctx, errors } = await openApp(env);
  const s = await state(page);
  assert.equal(s.screen, 'homeScreen');
  assert.ok(s.navVisible, 'bottom bar hidden on Home');
  assert.equal(s.navActive, 'home');
  assert.deepEqual(errors, []);
  await ctx.close();
});

for (const vp of [{ width: 375, height: 667 }, { width: 393, height: 852 }, { width: 430, height: 932 }]) {
  test(`Home fits above the bottom bar at ${vp.width}×${vp.height}`, async () => {
    const { page, ctx, errors } = await openApp(env, { viewport: vp });
    await page.waitForTimeout(1500); // let Home finish sizing itself
    const m = await page.evaluate(() => {
      const tiles = [...document.querySelectorAll('#homeScreen .home-action-tile')].filter(t => t.offsetParent);
      const last = tiles[tiles.length - 1].getBoundingClientRect();
      const nav = document.getElementById('bottomNav').getBoundingClientRect();
      return { tiles: tiles.length, gap: Math.round(nav.top - last.bottom), overflowX: document.documentElement.scrollWidth - window.innerWidth };
    });
    assert.ok(m.tiles >= 3, 'tools missing');
    assert.ok(m.gap >= 0, `tools overlap the bottom bar by ${-m.gap}px`);
    assert.ok(m.overflowX <= 1, `page scrolls sideways by ${m.overflowX}px`);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('Home tools keep their size when coming back from Lessons', async () => {
  const { page, ctx, errors } = await openApp(env);
  await page.waitForTimeout(1500);
  const size = () => page.evaluate(() => [...document.querySelectorAll('#homeScreen .home-action-tile')].filter(t => t.offsetParent).map(t => `${t.offsetWidth}x${t.offsetHeight}`).join(','));
  const beforeSize = await size();
  await page.click('.bn-item[data-page="lessons"]');
  await page.waitForTimeout(800);
  const seen = await page.evaluate(async () => {
    const out = new Set();
    document.querySelector('.bn-item[data-page="home"]').click();
    await new Promise(r => { let n = 0; const f = () => { out.add([...document.querySelectorAll('#homeScreen .home-action-tile')].filter(t => t.offsetParent).map(t => `${t.offsetWidth}x${t.offsetHeight}`).join(',')); if (++n < 90) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
    return [...out];
  });
  assert.deepEqual(seen, [beforeSize], 'tool sizes changed on the way back to Home');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('bottom bar opens each page and highlights it', async () => {
  const { page, ctx, errors } = await openApp(env);
  const expect = { lessons: 'greekClassesPage', profile: 'profilePage', home: 'homeScreen' };
  for (const [item, screen] of Object.entries(expect)) {
    await page.click(`.bn-item[data-page="${item}"]`);
    await page.waitForTimeout(700);
    const s = await state(page);
    assert.equal(s.screen, screen, `${item} opened ${s.screen}`);
    if (item !== 'profile') assert.equal(s.navActive, item);
    if (item === 'profile') { await page.evaluate(() => window.showNavPage('home')); await page.waitForTimeout(500); }
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('reader: opens with its bar, closes back to where it was opened', async () => {
  const { page, ctx, errors } = await openApp(env);
  for (const [from, screen] of [['home', 'homeScreen'], ['lessons', 'greekClassesPage']]) {
    await page.click(`.bn-item[data-page="${from}"]`);
    await page.waitForTimeout(700);
    await page.click('.bn-item[data-page="rhema"]');
    await page.waitForTimeout(1500);
    let s = await state(page);
    assert.ok(s.readerOpen, 'reader did not open');
    assert.equal(await page.evaluate(() => document.getElementById('rhemaModal').classList.contains('rhema-chrome-hidden')), false, 'reader opened without its bar');
    await page.click('.rhema-back-btn');
    await page.waitForTimeout(900);
    s = await state(page);
    assert.equal(s.readerOpen, false);
    assert.equal(s.screen, screen, `closing the reader opened from ${from} went to ${s.screen}`);
    assert.equal(s.navActive, from, `bottom bar highlights ${s.navActive} after closing the reader from ${from}`);
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('reader: scrolling the app does itself never hides the bar', async () => {
  const { page, ctx, errors } = await openApp(env);
  await page.click('.bn-item[data-page="rhema"]');
  await page.waitForTimeout(1500);
  const hidden = await page.evaluate(async () => {
    const area = document.querySelector('#rhemaModal .rhema-body');
    area._rhemaInputAt = -1e9; area._rhemaUserScrollAt = -1e9;
    for (const y of [60, 400, 900]) { area.scrollTop = y; await new Promise(r => setTimeout(r, 400)); }
    return document.getElementById('rhemaModal').classList.contains('rhema-chrome-hidden');
  });
  assert.equal(hidden, false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('reader: a finger swipe hides the bar in a chapter a little longer than the screen', async () => {
  const { page, ctx, errors } = await openApp(env);
  await page.click('.bn-item[data-page="rhema"]');
  await page.waitForTimeout(1500);
  // Psalm 23 is only a little longer than a phone screen.
  await page.evaluate(() => window.rhemaSelectBookChapter('PSA', 23));
  await page.waitForTimeout(2500);
  // Pad the chapter so it runs ~1/3 screen past the bottom on any font size.
  await page.evaluate(() => {
    const area = document.querySelector('#rhemaModal .rhema-body');
    const extra = Math.round(area.clientHeight * 1.35) - area.scrollHeight;
    if (extra > 0) { const pad = document.createElement('div'); pad.style.height = extra + 'px'; area.appendChild(pad); }
  });
  const c = await ctx.newCDPSession(page);
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 650 }] });
  for (let i = 1; i <= 12; i++) {
    await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 650 - 180 * i / 12 }] });
    await page.waitForTimeout(16);
  }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(700);
  const hidden = await page.evaluate(() => document.getElementById('rhemaModal').classList.contains('rhema-chrome-hidden'));
  assert.equal(hidden, true, 'the bar stayed after swiping down');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('All Tools opens and closes', async () => {
  const { page, ctx, errors } = await openApp(env);
  await page.click('#homeToolsAllBtn');
  await page.waitForTimeout(900);
  assert.equal((await state(page)).screen, 'allToolsPage');
  const n = await page.evaluate(() => document.querySelectorAll('#allToolsPage .at-tool').length);
  assert.ok(n >= 8, `only ${n} tools listed`);
  await page.evaluate(() => window.closeAllTools());
  await page.waitForTimeout(700);
  assert.equal((await state(page)).screen, 'homeScreen');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Greek reading view shows each word in its in-context English', async () => {
  const { page, ctx, errors } = await openApp(env);
  await page.evaluate(() => window.showNavPage('rhema'));
  await page.waitForTimeout(2500);
  await page.evaluate(() => _rhemaJumpToVerse('ROM', 8, 28, { noReturn: true }));
  await page.waitForTimeout(500);
  // reading in English never loads the Berean tables
  assert.equal(await page.evaluate(() => !!window.RhemaBSBAlign), false, 'English reading loaded the Greek tables');
  await page.evaluate(() => { if (_rhemaShowEnglish) toggleRhemaEnglish(); });
  // switching to the Greek loads them; the glosses fill in place
  await page.waitForFunction(() => !!window.RhemaBSBAlign && !document.querySelector('.rhema-gloss-pending'), null, { timeout: 15000 });
  const glosses = await page.evaluate(() => {
    const block = document.querySelector('#rhemaVerseDisplay .rhema-chapter-block[data-overse="28"]');
    const out = {};
    block?.querySelectorAll('.rhema-word[data-idx]').forEach(el => {
      out[el.querySelector('.rhema-original-text')?.textContent.trim()] = el.querySelector('.rhema-gloss')?.textContent.trim();
    });
    return out;
  });
  assert.equal(glosses['κατὰ'], 'according to', JSON.stringify(glosses));
  assert.equal(glosses['πρόθεσιν'], 'purpose');
  assert.equal(glosses['οὖσιν'], 'are', 'the restored end of Romans 8:28 is shown');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Hebrew word sheet: this verse first, the Septuagint word, one count', async () => {
  const { page, ctx, errors } = await openApp(env, { storage: { rhemaWsTourDone: '1' } });
  await page.evaluate(() => window.showNavPage('rhema'));
  await page.waitForTimeout(2500);
  await page.evaluate(() => _rhemaJumpToVerse('ISA', 53, 5, { noReturn: true }));
  await page.waitForTimeout(600);
  await page.evaluate(() => { if (_rhemaShowEnglish) toggleRhemaEnglish(); });
  await page.waitForTimeout(3000);
  // tap מְחֹלָל ("was pierced"), the second word of Isaiah 53:5
  await page.evaluate(() => document.querySelector('#rhemaVerseDisplay .rhema-chapter-block[data-overse="5"] .rhema-word[data-idx="1"]').click());
  await page.waitForTimeout(1500);
  // Hebrew words open on Parsing; switch to Definition
  await page.evaluate(() => [...document.querySelectorAll('button, [role="tab"], .rhema-tab')].find(b => /^definition$/i.test(b.textContent.trim()))?.click());
  await page.waitForFunction(() => /Septuagint here/.test(document.querySelector('.rhd')?.textContent || ''), null, { timeout: 15000 });
  const m = await page.evaluate(() => {
    const r = document.querySelector('.rhd');
    return {
      answer: r.querySelector('.ws-answer')?.textContent.replace(/\s+/g, ' ').trim(),
      lxx: r.querySelector('.rhd-lxxhere-b')?.textContent.replace(/\s+/g, ' ').trim(),
      glance: r.querySelector('.rhd-glance')?.textContent.trim()
    };
  });
  assert.match(m.answer, /In Isaiah 53:5\s*was pierced/);
  assert.match(m.lxx, /ἐτραυματίσθη.*τραυματίζω.*to wound/);
  assert.match(m.glance, /^143× in the Hebrew OT/, 'the count matches the Hebrew text (and the Occurrences tab)');
  // Meanings card: each meaning with its verses; this verse's meaning opens first.
  await page.waitForFunction(() => document.querySelector('.rhd .ws-mx-card.on'), null, { timeout: 15000 });
  const mx = await page.evaluate(() => {
    const on = document.querySelector('.rhd .ws-mx-card.on');
    return {
      label: on.querySelector('.ws-mx-label')?.textContent.trim(),
      here: !!on.querySelector('.ws-mx-herebadge'),
      uses: on.querySelector('.ws-mx-def')?.textContent.trim(),
      example: !!on.querySelector('.ws-mx-ex b'),
      how: !!document.querySelector('.rhd .rhd-how')
    };
  });
  assert.deepEqual(mx, { label: 'Wound / violate', here: true, uses: '6 of its 143 uses', example: true, how: true });
  assert.deepEqual(errors, []);
  await ctx.close();
});
