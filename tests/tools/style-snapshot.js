// Style snapshot: records the final computed style of every element (and its
// ::before / ::after) across several looks, so a CSS refactor can be proven to
// change nothing. Usage:
//   node tests/tools/style-snapshot.js out.json        # take a snapshot
//   node tests/tools/style-snapshot.js --diff before.json after.json [before2.json]
// With before2 (a second untouched run), elements that differ between the two
// untouched runs (font previews, images still loading) are ignored.
// Not part of `npm test` (it takes a few minutes); run it around CSS moves.
const fs = require('fs');
const crypto = require('crypto');
const { setup, openApp } = require('../helpers');

const LOOKS = [
  { name: 'classic-light', storage: { appSkin: 'classic', darkMode: 'false', appTheme: 'royal' } },
  { name: 'classic-dark', storage: { appSkin: 'classic', darkMode: 'true', appTheme: 'royal' } },
  { name: 'candy', storage: { appSkin: 'candy', darkMode: 'false', appTheme: 'royal' } },
  { name: 'notebook', storage: { appSkin: 'notebook', darkMode: 'false', appTheme: 'royal' } },
  { name: 'chalkboard', storage: { appSkin: 'chalkboard', darkMode: 'false', appTheme: 'royal' } },
  { name: 'terminal-dark', storage: { appSkin: 'terminal', darkMode: 'true', appTheme: 'royal' } }
];

// Screens to visit in each look; each builds the DOM it needs, then the whole
// document is snapshotted.
const VISITS = [
  ['home', () => window.showNavPage('home')],
  ['all-tools', () => window.openAllTools()],
  ['classes', () => window.gcOpenHub('classes')],
  ['practice', () => window.gcOpenHub('kc')],
  ['lesson', () => { window.gcOpenLesson('advanced', 'adv_cases'); window.gcNextPage(); }],
  ['profile', () => window.showNavPage('profile')],
  ['reader', () => window.showNavPage('rhema')]
];

async function snapshot(out) {
  const env = await setup();
  const result = {};
  try {
    for (const look of LOOKS) {
      const { page, ctx } = await openApp(env, {
        storage: { ...look.storage, completedLessons: { history: true, alphabet: true } }, settle: 3500,
        // Hold still: fixed clock, fixed "random" choices, no motion.
        beforeGoto: async c => {
          await c.clock.setFixedTime(new Date('2026-06-01T10:00:00'));
          await c.addInitScript(() => {
            let seed = 12345; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
            const freeze = () => { const st = document.createElement('style'); st.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:auto!important}'; document.documentElement.appendChild(st); };
            if (document.documentElement) freeze(); else document.addEventListener('DOMContentLoaded', freeze);
          });
        }
      });
      page.on('dialog', d => d.dismiss().catch(() => {}));
      page.setDefaultTimeout(20000);
      await page.waitForFunction(() => document.getElementById('advVerbsLearnMenu')?.dataset.lessonsLoaded === '1', null, { timeout: 20000 }).catch(() => {});
      for (const [vi, [name, fn]] of VISITS.entries()) {
        await Promise.race([page.evaluate(fn).catch(() => {}), new Promise(r => setTimeout(r, 8000))]);
        await page.waitForTimeout(name === 'practice' || name === 'reader' ? 1800 : 700);
        // First visit: every element in the page. Later visits: what is on screen.
        const snap = await page.evaluate((full) => {
          const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
          const props = [...getComputedStyle(document.documentElement)].filter(p => !p.startsWith('--') && !/^(transition|animation)/.test(p));
          const pathOf = el => { const parts = []; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { if (e.id) { parts.unshift('#' + e.id); break; } let i = 1; for (let s = e.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === e.tagName) i++; parts.unshift(e.tagName.toLowerCase() + ':' + i); } return parts.join('>'); };
          const out = {};
          for (const el of document.querySelectorAll('body *')) {
            if (el.closest('svg, script, style, canvas')) { if (el.tagName !== 'svg') continue; }
            if (!full && !el.getClientRects().length) continue;
            const cs = getComputedStyle(el);
            let s = props.map(p => cs.getPropertyValue(p)).join('|');
            for (const pe of ['::before', '::after']) {
              const ps = getComputedStyle(el, pe);
              if (ps.content && ps.content !== 'none' && ps.content !== 'normal') s += pe + props.map(p => ps.getPropertyValue(p)).join('|');
            }
            out[pathOf(el)] = hash(s);
          }
          return out;
        }, vi === 0);
        for (const [k, v] of Object.entries(snap)) result[`${look.name}/${name}/${k}`] = v;
      }
      await ctx.close();
      process.stderr.write(`snapshotted ${look.name}\n`);
    }
  } finally { await env.close(); }
  fs.writeFileSync(out, JSON.stringify(result));
  console.log(`${Object.keys(result).length} element styles written to ${out}`);
}

function diff(a, b, a2) {
  const A = JSON.parse(fs.readFileSync(a, 'utf8')), B = JSON.parse(fs.readFileSync(b, 'utf8'));
  const A2 = a2 ? JSON.parse(fs.readFileSync(a2, 'utf8')) : null;
  const volatile = new Set(A2 ? Object.keys(A).filter(k => k in A2 && A[k] !== A2[k]) : []);
  if (volatile.size) console.log(`ignoring ${volatile.size} element styles that vary between untouched runs`);
  const changed = Object.keys(A).filter(k => k in B && A[k] !== B[k] && !volatile.has(k));
  const onlyA = Object.keys(A).filter(k => !(k in B)).length, onlyB = Object.keys(B).filter(k => !(k in A)).length;
  console.log(`compared ${Object.keys(A).length} element styles: ${changed.length} changed, ${onlyA} only in first, ${onlyB} only in second`);
  changed.slice(0, 40).forEach(k => console.log('  changed:', k));
  process.exitCode = changed.length ? 1 : 0;
}

if (process.argv[2] === '--diff') diff(process.argv[3], process.argv[4], process.argv[5]);
else snapshot(process.argv[2] || 'style-snapshot.json').catch(e => { console.error(e); process.exit(1); });
