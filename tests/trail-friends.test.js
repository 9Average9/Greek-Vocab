// Friends on the trail: what is shared, who stands where, the friend's card and
// cheer, the guide's robe in your color, and his one-time news.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { setup, openApp } = require('./helpers');

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

// Friends with plans: { uid, name, color, plans: [{ f, size, ago, … }] }
const friends = (page, list, mine = { hidden: false, plans: [] }) => page.evaluate(([list, mine]) => {
  const today = _rpTodayKeyLocal(), docs = {};
  window.__saved = []; window.__pushes = [];
  list.forEach(f => { docs[f.uid] = { hidden: !!f.hidden, plans: f.plans.map((p, i) => ({ id: 'p' + i, name: 'Bible in a Year', size: 1189, done: p.f >= 1, at: _rpAddDays(today, -(p.ago || 0)), now: 'Luke 5', next: 'Luke 6', to: today, ...p })) }; });
  window.Friends.getTrail = async u => u === 'u1' ? mine : docs[u] || null;
  window.Friends.saveTrail = async (u, d) => { window.__saved.push(d); return true; };
  window.Friends.getUser = async u => { const f = list.find(x => x.uid === u); return f ? { uid: u, displayName: f.name, color: f.color } : null; };
  window.FCM.sendPushNotification = async (...a) => { window.__pushes.push(a); return true; };
  friendsList = list.map(f => f.uid);
}, [list, mine]);
// A plan with some of it read.
const plan = (page, read, s = {}) => page.evaluate(async ([read, s]) => {
  openReadingPlanPage('new');
  Object.assign(_rpState, { scope: 'nt', timeframe: 'm6', order: 'straight' }, s);
  await _rpSavePlanNow();
  const p = rpActivePlan();
  p.read = read; p.history = [{ date: _rpAddDays(_rpTodayKeyLocal(), -1), start: 0, end: read }]; p.log = { [_rpAddDays(_rpTodayKeyLocal(), -1)]: true };
  _rptSetSeen(p.id, 0);
  _rpWritePlan(p);
  setReadingPlanTab('today');
  await rptSettled();
}, [read, s]);

test('friends stand as far up my trail as they are up theirs', async () => {
  const { page, ctx, errors } = await openApp(env);
  await friends(page, [
    { uid: 'half', name: 'Maya Torres', color: '#ec4899', plans: [{ f: .5 }] },
    { uid: 'top', name: 'Sam', color: '#22c55e', plans: [{ f: 1 }] },
    { uid: 'gone', name: 'Jo', color: '#22c55e', plans: [{ f: .4, ago: 45 }] },
    { uid: 'hid', name: 'Al', color: '#22c55e', hidden: true, plans: [] }
  ]);
  await plan(page, 60);
  await page.evaluate(() => tfLoad(true));
  const r = await page.evaluate(() => {
    openRpTrail(null, true);
    const stones = _rptWhole.trail.stones, on = uid => tfFriends().find(f => f.uid === uid);
    const s = stones[_tfStone(on('half').plan.f, stones)], me = stones[_rptWhole.trail.cur];
    return { who: tfFriends().map(f => f.uid), half: s.start <= 130 && s.end > 130, top: _tfStone(1, stones) === stones.length, me: _tfStone(60 / 260, stones) === _rptWhole.trail.cur && me.start <= 60,
      drawn: [...document.querySelectorAll('#rpTrailView .tf-one')].map(e => e.dataset.uid).sort(), faces: document.querySelectorAll('#rpTrailView .tf-row button').length };
  });
  assert.deepStrictEqual(r.who, ['top', 'half'], 'hidden friends and ones away a month are not there');
  assert.ok(r.half && r.top && r.me, 'the same share of the trail');
  assert.deepStrictEqual(r.drawn, ['half', 'top']);
  assert.strictEqual(r.faces, 2);
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('the longest plan shows, and a tap on another moves their guide there', async () => {
  const { page, ctx, errors } = await openApp(env);
  await friends(page, [{ uid: 'a', name: 'Maya Torres', color: '#ec4899', plans: [
    { f: .9, size: 89, name: 'Gospels' }, { f: .2, size: 1189, streak: 12 }, { f: .5, size: 1300, name: 'Left alone', ago: 20 }, { f: 1, size: 2000, name: 'Finished', ago: 2 }] }]);
  await plan(page, 30);
  await page.evaluate(() => tfLoad(true));
  await page.evaluate(async () => { await tfGo('a'); });
  const card = () => page.evaluate(() => document.querySelector('.tf-sheet:not(.is-out) .tf-card')?.textContent.replace(/\s+/g, ' ') || '');
  let t = await card();
  assert.match(t, /Maya Torres.*Bible in a Year.*20%/);
  assert.match(t, /12-day streak/);
  assert.match(t, /Now reading ?Luke 5.*Up next ?Luke 6/);
  assert.match(t, /Also reading.*Gospels, 90%/);
  assert.ok(!/behind|Finished/i.test(t));
  const y = () => page.evaluate(() => parseFloat(document.querySelector('#rpTrailView .tf-one').style.top));
  const y0 = await y();
  await page.evaluate(() => tfOther('a', 'p0'));
  assert.ok(await y() < y0 - 100, 'further up');
  assert.match(await card(), /Gospels.*90%/);
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('one cheer a day for each friend, taken back if it fails', async () => {
  const { page, ctx, errors } = await openApp(env);
  await friends(page, [{ uid: 'a', name: 'Maya Torres', color: '#ec4899', plans: [{ f: .2 }] }]);
  await plan(page, 30);
  await page.evaluate(async () => { await tfLoad(true); tfToday(); tfCard('a'); });
  await page.evaluate(async () => { window.__ok = FCM.sendPushNotification; FCM.sendPushNotification = async () => false; await tfCheer('a'); FCM.sendPushNotification = window.__ok; });
  assert.ok(await page.$('.tf-go button'), 'can try again');
  await page.evaluate(async () => { await tfCheer('a'); await tfCheer('a'); });
  const r = await page.evaluate(() => ({ p: window.__pushes, sent: document.querySelector('.tf-sent')?.textContent || '' }));
  assert.strictEqual(r.p.length, 1);
  assert.deepStrictEqual(r.p[0].slice(0, 2), ['a', 'trailCheer']);
  assert.match(r.sent, /You cheered Maya on today/);
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('friends on one stone hang out in different poses, one asleep', async () => {
  const { page, ctx, errors } = await openApp(env);
  await friends(page, Array.from({ length: 7 }, (_, i) => ({ uid: 'f' + i, name: 'Friend' + i, color: '#22c55e', plans: [{ f: 60 / 260 }] })));
  await plan(page, 60);
  const r = await page.evaluate(async () => {
    await tfLoad(true); tfToday();
    const at = [...document.querySelectorAll('#rptScene .tf-one')], b = at.map(e => e.getBoundingClientRect());
    const a = { poses: at.map(e => e.className.match(/is-(\w+)/)[1]), more: document.querySelector('#rptScene .tf-more')?.textContent, inside: b.every(x => x.left >= -8 && x.right <= innerWidth + 8) };
    tfToday();
    a.same = [...document.querySelectorAll('#rptScene .tf-one')].map(e => e.dataset.uid).join() === at.map(e => e.dataset.uid).join();
    document.querySelector('#rptScene .tf-more').click();
    a.list = document.querySelectorAll('.tf-list button').length;
    return a;
  });
  assert.strictEqual(r.poses.length, 3);
  assert.strictEqual(new Set(r.poses).size, 3, 'all different');
  assert.ok(r.poses.includes('nap'));
  assert.strictEqual(r.more, '+4');
  assert.strictEqual(r.list, 7);
  assert.ok(r.inside && r.same);
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('friends see you by default, only the summary, and hiding empties it', async () => {
  const { page, ctx, errors } = await openApp(env, { storage: { tf_none: '1' } });
  await friends(page, [], null);
  await page.evaluate(() => { localStorage.removeItem('trailTourSeenV2'); _tfMine = null; });
  assert.ok(await page.evaluate(() => document.getElementById('tfShareToggle').checked && !tfHidden()), 'on without being asked');
  await plan(page, 30);
  const r = await page.evaluate(async () => {
    await tfShare(); await tfShare();
    const one = window.__saved.slice();
    await tfSetHidden(true);
    const hid = window.__saved[window.__saved.length - 1];
    await tfSetHidden(false);
    const back = window.__saved[window.__saved.length - 1];
    await tfSetHidden(false);                                      // already so: nothing left waiting
    return { one, hid, back, wait: localStorage.getItem('tf_hide_waiting_v1') };
  });
  assert.strictEqual(r.one.length, 1, 'saved once, not again unchanged');
  const p = r.one[0].plans[0];
  assert.deepStrictEqual(Object.keys(p).sort(), ['at', 'cur', 'done', 'f', 'id', 'n', 'name', 'next', 'now', 'size', 'streak', 'to']);
  assert.strictEqual(p.size, 260); assert.ok(p.n > 150 && p.n < 200, `${p.n} readings in six months`); assert.strictEqual(p.f, Math.round(30 / 260 * 1e4) / 1e4);
  assert.match(p.now, /Mark 3/); assert.match(p.next, /Mark/); assert.strictEqual(p.streak, 1);
  assert.deepStrictEqual(r.hid, { hidden: true, plans: [] });
  assert.strictEqual(r.back.plans.length, 1);
  assert.strictEqual(r.wait, null);
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('hidden on one phone stays hidden on another; no answer means no sharing', async () => {
  const { page, ctx } = await openApp(env);
  await friends(page, [], { hidden: true, plans: [] });
  await page.evaluate(() => { _tfMine = null; });
  await plan(page, 30);
  const r = await page.evaluate(async () => {
    await tfShare();
    const a = { hid: tfHidden(), plans: window.__saved.flatMap(s => s.plans).length };
    _tfMine = null; localStorage.removeItem('tf_hidden_v1'); localStorage.removeItem('tf_sent_v1');
    Friends.getTrail = async () => undefined; window.__saved = [];
    a.ok = await tfShare(); a.n = window.__saved.length;
    return a;
  });
  assert.deepStrictEqual(r, { hid: true, plans: 0, ok: false, n: 0 });
  await ctx.close();
});

test('the guide wears the profile color everywhere, and changes with it', async () => {
  const { page, ctx, errors } = await openApp(env);
  // The average color of a picture's robe (a spot on the hood).
  const robe = sel => page.evaluate(async sel => {
    const im = document.querySelector(sel);
    for (let i = 0; i < 60 && !im.src.startsWith('blob:'); i++) await new Promise(r => setTimeout(r, 100));
    await im.decode();
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(im.naturalWidth * .22, im.naturalHeight * .34, 6, 6).data;
    return [d[0], d[1], d[2]];
  }, sel);
  await page.evaluate(() => { showNavPage('profile'); setProfileColor('#22c55e'); });
  await page.waitForTimeout(800);
  const g = await robe('.you-hero-guide');
  assert.ok(g[1] > g[0] + 40 && g[1] > g[2] + 40, `green: ${g}`);
  await page.evaluate(() => setProfileColor('#4f8cff'));
  await page.waitForTimeout(600);
  const b = await robe('.you-hero-guide');
  assert.ok(b[2] > b[0] + 40, `blue: ${b}`);
  // Pictures added later, and ones asked to stay brown.
  const r = await page.evaluate(async () => {
    const d = document.createElement('div');
    d.innerHTML = '<img src="assets/mascot/guide-wow.webp"><img data-robe="off" src="assets/mascot/guide-wow.webp"><img src="assets/mascot/guide-spark.webp">';
    document.body.append(d);
    await new Promise(r => setTimeout(r, 50));
    return [...d.children].map(i => i.getAttribute('src').startsWith('blob:'));
  });
  assert.deepStrictEqual(r, [true, false, false]);
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('a recolored picture is as see-through as the original', async () => {
  const { page, ctx, errors } = await openApp(env);
  const off = await page.evaluate(async () => {
    const alpha = async src => {
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement('canvas'); c.width = 60; c.height = 40;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0, 60, 40);
      return g.getImageData(0, 0, 60, 40).data.filter((_, i) => i % 4 === 3);
    };
    const bad = [];
    for (const key of Object.keys(GUIDE_ROBES)) {
      const [a, b] = await Promise.all([alpha(guideRobeSrc(key)), guideRobe(key, '#39404d').then(alpha)]);
      if (a.some((v, i) => Math.abs(v - b[i]) > 12)) bad.push(key);
    }
    return bad;
  });
  assert.deepStrictEqual(off, []);
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('the color sheet: presets, a custom color, and it opens from the You page', async () => {
  const { page, ctx, errors } = await openApp(env);
  await page.evaluate(() => showNavPage('profile'));
  await page.waitForTimeout(500);
  await page.click('.you-hero-robe');
  await page.waitForTimeout(500);
  await page.click('#pcGrid [data-c="#8b5cf6"]');
  assert.strictEqual(await page.evaluate(() => profileData.color), '#8b5cf6');
  const r = await page.evaluate(() => {
    const h = document.getElementById('pcHue'), s = document.getElementById('pcShade');
    h.value = 120; s.value = 60;
    h.dispatchEvent(new Event('input')); const during = profileData.color;
    h.dispatchEvent(new Event('change'));
    return { during, c: profileData.color, hsl: _pcHsl(profileData.color), on: document.querySelectorAll('#pcGrid .on').length };
  });
  assert.strictEqual(r.during, '#8b5cf6', 'only saved when let go');
  assert.ok(Math.abs(r.hsl[0] - 120) <= 1 && Math.abs(r.hsl[2] - 40) <= 1, r.c);
  assert.strictEqual(r.on, 0);
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('the guide’s news: plays through once, sends nothing, and asks before sharing', async () => {
  const { page, ctx, errors } = await openApp(env);
  await friends(page, [{ uid: 'a', name: 'Maya Torres', color: '#ec4899', plans: [{ f: .2 }] }], null);
  await page.evaluate(() => { localStorage.removeItem('trailTourSeenV2'); _tfMine = null; trailTourOpen = () => false; trailTourWait(); });
  await page.waitForTimeout(3500);
  assert.ok(!(await page.$('.tt')), 'waits for New Year’s Day');
  await page.evaluate(() => { trailTourOpen = () => true; trailTourWait(); });
  await page.waitForSelector('.tt', { timeout: 15000 });
  const says = re => page.waitForFunction(s => new RegExp(s).test(document.querySelector('.tt-card')?.textContent || ''), re.source, { timeout: 8000 });
  await says(/Notice anything new about me/);
  await page.click('.tt-go'); await says(/wearing your color/);
  await page.click('.tt-colors button:nth-child(9)');
  assert.strictEqual(await page.evaluate(() => profileData.color), '#ec4899');
  await page.click('.tt-go'); await says(/Your Bible reading trail/);
  await page.click('.tt-go'); await says(/It’s Maya!/);
  await page.click('.tt-one'); await says(/Now reading/);
  await page.click('.tt-go'); await says(/make someone’s day/);
  await page.click('.tt-go'); await says(/read the Bible together this year/);
  assert.strictEqual(await page.evaluate(() => window.__saved.length + window.__pushes.length), 0);
  assert.ok(!(await page.evaluate(() => trailTourSeen())), 'not done before the answer');
  await page.click('.tt-no'); await says(/You’re hidden.*Start my trail/);
  assert.deepStrictEqual(await page.evaluate(() => [window.__saved, tfHidden(), trailTourSeen()]), [[{ hidden: true, plans: [] }], true, true]);
  await page.click('.tt-go');
  await page.waitForFunction(() => !document.querySelector('.tt') && document.getElementById('readingPlanPage').classList.contains('active'));
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('the news opens at midnight on New Year’s Day', async () => {
  const { page, ctx } = await openApp(env);
  assert.deepStrictEqual(await page.evaluate(() => [new Date(2026, 11, 31, 23, 59), new Date(2027, 0, 1), new Date(2027, 1, 9)].map(d => trailTourOpen(d))), [false, true, true]);
  await ctx.close();
});

test('skipping the news goes to the one question', async () => {
  const { page, ctx, errors } = await openApp(env);
  await friends(page, [], null);
  await plan(page, 30);
  await page.evaluate(() => { localStorage.removeItem('trailTourSeenV2'); _tfMine = null; openTrailTour(); });
  await page.click('.tt-skip');
  await page.waitForFunction(() => /read the Bible together this year/.test(document.querySelector('.tt-card').textContent));
  await page.click('.tt-go');
  await page.waitForFunction(() => /Add a friend/.test(document.querySelector('.tt-card').textContent) && window.__saved.length === 1 && !tfHidden());
  assert.strictEqual(await page.evaluate(() => window.__saved[0].plans.length), 1);
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('trail news: starts after the tour, keeps the switch, and a tap goes to the friend', async () => {
  const { page, ctx, errors } = await openApp(env);
  await friends(page, [{ uid: 'a', name: 'Maya Torres', color: '#ec4899', plans: [{ f: .7 }] }]);
  await plan(page, 30);
  const r = await page.evaluate(async () => {
    const asked = [], a = {};
    Friends.trailNews = async (u, w) => { asked.push(w); return { tz: w.tz, off: w.off === true }; };
    localStorage.removeItem('tf_news_v1');
    await tfShare(); await tfShare(); await new Promise(r => setTimeout(r, 50));
    a.first = asked.length;
    await tfNewsSync(true);
    a.off = document.getElementById('tfNewsToggle').checked; a.sent = asked[1].off;
    Friends.trailNews = async () => undefined;                      // no signal: the choice waits
    await tfNewsSync(false); a.wait = _tfRead('tf_news_v1').wait; a.on = document.getElementById('tfNewsToggle').checked;
    Friends.trailNews = async (u, w) => { asked.push(w); return { tz: w.tz, off: w.off === true }; };
    await tfNewsSync(); a.later = asked[2].off; a.done = _tfRead('tf_news_v1');
    a.row = _inboxItemHTML({ id: 'x', type: 'trailNews', kind: 'caught', fromUid: 'a', fromName: 'Maya <Torres', text: 'Look who’s here! Maya caught up <b>x', ms: Date.now() });
    return a;
  });
  assert.strictEqual(r.first, 1, 'asked once');
  assert.deepStrictEqual([r.off, r.sent, r.wait, r.on, r.later, r.done.off, r.done.wait], [false, true, true, true, false, false, undefined]);
  assert.match(r.row, /<b>Maya<\/b> caught up &lt;b&gt;x/);
  assert.match(r.row, /Go see Maya/);
  await page.evaluate(() => { showNavPage('home'); return tfVisit('a'); });
  await page.waitForSelector('#rpTrailView .tf-sheet[data-uid="a"]');
  assert.ok(await page.$('#rpTrailView .tf-one[data-uid="a"] .tt-burst'), 'a little party');
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});
