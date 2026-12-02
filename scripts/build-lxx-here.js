#!/usr/bin/env node
// "Septuagint here" for the Hebrew word sheet: for every Hebrew word, the
// Septuagint (Greek Old Testament) word that stands for it in the same verse.
//
//   node scripts/build-lxx-here.js
//
// Built from data/lxx-links (MACULA Hebrew's own word-by-word links; see
// scripts/build-lxx-links.py) and the app's Rahlfs text, by running the app's
// own verse pairing (_rhemaOrigRef) in a headless browser, so it matches what
// the reader shows. Only MACULA's main-word links ("m") are used: gap-filled
// closest matches ("x"), prefixes and suffixes are left out, and a Greek word
// without a Strong's number is skipped. A Hebrew word with no such link simply
// has no entry, so the sheet shows nothing for it rather than a guess.
//
// Output data/lxx-here/<BOOK>.json: {"c:v": {"<hebrew word index>": ["<Greek form>", <Strong's>]}}
// keyed by the Hebrew text's own chapter:verse, like the word sheet's context.
const fs = require('fs');
const path = require('path');
const { setup, openApp } = require('../tests/helpers');

const OUT = path.join(__dirname, '..', 'data', 'lxx-here');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const env = await setup();
  const { page, ctx } = await openApp(env, { settle: 1500 });
  page.setDefaultTimeout(300000);
  await page.evaluate(async () => {
    await _rhemaLoadDataFile('rhema-ot-hebrew.js');
    await _rhemaLoadDataFile('rhema-lxx.js');
    _ensureRhemaBibleData();
  });
  const books = await page.evaluate(() => Object.keys(window.RhemaHebrewOT.text));
  let words = 0, linked = 0;
  for (const book of books) {
    const res = await page.evaluate(async (book) => {
      const d = await _rhemaLoadLxxLinks(book);
      if (!d) return null;
      const out = {}; let n = 0;
      for (const [key, links] of Object.entries(d.v || {})) {
        const [ec, ev] = key.split(':');
        const [hc, hv] = _rhemaOrigRef(book, ec, ev, 'hebrew');
        const [lc, lv] = _rhemaOrigRef(book, ec, ev, 'lxx');
        const lxx = window.RhemaLXX.text?.[book]?.[lc]?.[lv] || [];
        for (const t of String(links).split(' ')) {
          const m = t.match(/^(\d+)m(\d+)$/);
          if (!m) continue;
          const g = lxx[Number(m[2])];
          if (!g || !(Number(g[1]) > 0)) continue;
          const slot = (out[`${hc}:${hv}`] = out[`${hc}:${hv}`] || {});
          if (slot[m[1]]) continue; // first main link only
          slot[m[1]] = [g[0], Number(g[1])];
          n++;
        }
      }
      const total = Object.values(window.RhemaHebrewOT.text[book]).reduce((a, vs) => a + Object.values(vs).reduce((b, w) => b + w.length, 0), 0);
      return { out, n, total };
    }, book);
    if (!res) { console.log(`${book}: no links`); continue; }
    fs.writeFileSync(path.join(OUT, `${book}.json`), JSON.stringify(res.out));
    words += res.total; linked += res.n;
    process.stdout.write(`${book} ${Math.round(100 * res.n / res.total)}%  `);
  }
  console.log(`\n${linked.toLocaleString()} of ${words.toLocaleString()} Hebrew words linked (${Math.round(100 * linked / words)}%)`);
  await ctx.close(); await env.close();
})().catch(e => { console.error(e); process.exit(1); });
