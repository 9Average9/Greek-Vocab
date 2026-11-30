// Globals snapshot: after launch, a tour of the main screens and opening every
// tool on the All Tools page, records every
// top-level name defined in app.js and js/ (its type, and its source or data),
// plus any page errors. Used to check that moving code out of app.js changed
// nothing the app ends up with. Usage:
//   node tests/tools/globals-snapshot.js out.json [path to another checkout]
//   node tests/tools/globals-snapshot.js --diff before.json after.json [before2.json]
// Not part of `npm test`.
const fs = require('fs');
const path = require('path');
const { setup, openApp } = require('../helpers');

const REPO = path.join(__dirname, '..', '..');
function topLevelNames() {
  const files = ['app.js', ...fs.readdirSync(path.join(REPO, 'js'), { recursive: true }).filter(f => f.endsWith('.js')).map(f => path.join('js', f))];
  const names = new Set();
  for (const f of files) {
    for (const m of fs.readFileSync(path.join(REPO, f), 'utf8').matchAll(/^(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1]);
  }
  return [...names].sort();
}

const VISITS = [
  ['home', () => window.showNavPage('home')],
  ['all-tools', () => window.openAllTools()],
  ['classes', () => window.gcOpenHub('classes')],
  ['lesson', () => { window.gcOpenLesson('advanced', 'adv_cases'); window.gcNextPage(); }],
  ['profile', () => window.showNavPage('profile')],
  ['reader', () => window.showNavPage('rhema')]
];

async function snapshot(out, root) {
  let result_tools = [];
  const env = await setup(root);
  const names = topLevelNames();
  try {
    const { page, ctx, errors } = await openApp(env, {
      storage: { completedLessons: { history: true, alphabet: true } }, settle: 3500,
      beforeGoto: async c => {
        await c.clock.setFixedTime(new Date('2026-06-01T10:00:00'));
        await c.addInitScript(() => { let seed = 12345; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); });
      }
    });
    page.on('dialog', d => d.dismiss().catch(() => {}));
    for (const [, fn] of VISITS) {
      await Promise.race([page.evaluate(fn).catch(e => errors.push(String(e))), new Promise(r => setTimeout(r, 8000))]);
      await page.waitForTimeout(800);
    }
    // Every tool on the All Tools page, opened straight (locks skipped), then back Home.
    const tools = await page.evaluate(() => (typeof AT_TOOLS !== 'undefined' ? AT_TOOLS.map(t => t.id) : []));
    for (const id of tools) {
      await Promise.race([page.evaluate(id => { window.openAllTools(); AT_TOOLS.find(t => t.id === id).open(); }, id).catch(e => errors.push(`${id}: ${e}`)), new Promise(r => setTimeout(r, 8000))]);
      await page.waitForTimeout(900);
      await Promise.race([page.evaluate(() => { document.querySelectorAll('.modal.open, .modal.active').forEach(m => m.classList.remove('open', 'active')); window.showNavPage('home'); }).catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
      await page.waitForTimeout(300);
    }
    result_tools = tools;
    const result = await page.evaluate((names) => {
      const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
      const out = {};
      for (const n of names) {
        let v;
        try { v = (0, eval)(n); } catch (e) { out[n] = 'missing: ' + e.name; continue; }
        let body;
        if (typeof v === 'function') body = String(v);
        else if (v instanceof Node) body = v.nodeName + '#' + (v.id || '');
        else { try { body = JSON.stringify(v, (k, x) => (x instanceof Node ? x.nodeName : x instanceof Map || x instanceof Set ? [...x] : x)); } catch { body = 'unserializable'; } }
        out[n] = typeof v + ':' + hash(String(body));
      }
      return out;
    }, names);
    result.__errors = errors.join('\n');
    result.__tools = result_tools.join(',');
    await ctx.close();
    fs.writeFileSync(out, JSON.stringify(result));
    console.log(`${names.length} names written to ${out}${errors.length ? `; ${errors.length} page errors` : ''}`);
  } finally { await env.close(); }
}

function diff(a, b, a2) {
  const A = JSON.parse(fs.readFileSync(a, 'utf8')), B = JSON.parse(fs.readFileSync(b, 'utf8'));
  const A2 = a2 ? JSON.parse(fs.readFileSync(a2, 'utf8')) : null;
  const volatile = new Set(A2 ? Object.keys(A).filter(k => !k.startsWith('__') && A[k] !== A2[k]) : []);
  if (volatile.size) console.log(`ignoring ${volatile.size} names that vary between untouched runs: ${[...volatile].slice(0, 12).join(', ')}`);
  const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
  const changed = [...keys].filter(k => !k.startsWith('__') && A[k] !== B[k] && !volatile.has(k));
  console.log(`compared ${[...keys].filter(k => !k.startsWith('__')).length} names after opening ${(B.__tools || '').split(',').filter(Boolean).length} tools: ${changed.length} differ`);
  changed.slice(0, 40).forEach(k => console.log(`  ${k}: ${A[k]} -> ${B[k]}`));
  if (A.__errors !== B.__errors) console.log('page errors differ:\n  before: ' + (A.__errors || 'none') + '\n  after: ' + (B.__errors || 'none'));
  process.exitCode = changed.length || A.__errors !== B.__errors ? 1 : 0;
}

if (process.argv[2] === '--diff') diff(process.argv[3], process.argv[4], process.argv[5]);
else snapshot(process.argv[2] || 'globals-snapshot.json', process.argv[3]).catch(e => { console.error(e); process.exit(1); });
