#!/usr/bin/env node
// One-command releases, so every release takes the same steps in the same order.
//
//   node scripts/release.js prepare --title "Short title" --note "<li>…</li>" [--note "<li>…</li>"]
//     Bumps the version (x.y.z -> x.y.z+1) in app.js, index.html and the service
//     worker, adds the update note, re-syncs the data-file versions, checks the
//     spelling, and runs the full test suite. Stops at the first problem.
//
//   node scripts/release.js ship --message commit-message.txt --pr-title "…" --pr-body pr-body.md
//     Commits everything, pushes the current branch, opens a pull request into
//     main, waits for the tests on GitHub, merges it, brings the branch up to date
//     with main, and waits until the new version is live on GitHub Pages.
//     Needs the `gh` CLI signed in.
//
// Both halves stop at the first problem.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LIVE_SW = 'https://9average9.github.io/Greek-Vocab/service-worker.js';
const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: opts.quiet ? 'pipe' : ['ignore', 'pipe', 'inherit'], ...opts }).trim();
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);
const fail = msg => { console.error(`\n✗ ${msg}`); process.exit(1); };
const step = msg => console.log(`• ${msg}`);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function args() {
  const out = { _: [] };
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith('--')) { out._.push(a[i]); continue; }
    const k = a[i].slice(2), v = a[++i];
    if (v === undefined) fail(`--${k} needs a value`);
    if (k === 'note') (out.note = out.note || []).push(v); else out[k] = v;
  }
  return out;
}

function currentVersion() {
  const v = read('app.js').match(/const APP_VERSION = "(\d+)\.(\d+)\.(\d+)"/);
  if (!v) fail('APP_VERSION not found in app.js');
  return v.slice(1).map(Number);
}

function prepare(o) {
  if (!o.title || !o.note) fail('prepare needs --title and at least one --note');
  const [a, b, c] = currentVersion();
  const from = `${a}.${b}.${c}`, to = `${a}.${b}.${c + 1}`;
  step(`version ${from} -> ${to}`);
  const esc = from.replace(/\./g, '\\.');
  for (const f of ['index.html', 'service-worker.js']) write(f, read(f).replace(new RegExp(esc, 'g'), to));
  let app = read('app.js').replace(`const APP_VERSION = "${from}"`, `const APP_VERSION = "${to}"`);
  const anchor = 'const UPDATE_NOTES_HTML = `\n';
  if (!app.includes(anchor)) fail('UPDATE_NOTES_HTML not found in app.js');
  const items = o.note.map(n => (n.trim().startsWith('<li>') ? n.trim() : `<li>${n.trim()}</li>`)).join('\n');
  app = app.replace(anchor, `${anchor}<div class="un-version-label">v${to} — ${o.title}</div>\n<ul>\n${items}\n</ul>\n`);
  write('app.js', app);
  step(sh('node', ['scripts/sync-sw-versions.js']));
  const spelling = sh('python3', ['scripts/americanize-spelling.py', '--dry']);
  step(spelling.split('\n').pop());
  if (!/Would change 0 words/.test(spelling)) fail('British spellings found; run scripts/americanize-spelling.py (without --dry), review, then rerun');
  step('running the full test suite');
  try { execFileSync('npm', ['test'], { cwd: ROOT, stdio: 'inherit' }); } catch { fail('tests failed'); }
  console.log(`\n✓ v${to} prepared. Review the changes, then run: node scripts/release.js ship …`);
}

function repoSlug() {
  const url = sh('git', ['remote', 'get-url', 'origin'], { quiet: true });
  const m = url.match(/([^/:]+)\/([^/]+?)(?:\.git)?$/);
  if (!m) fail(`cannot read owner/repo from ${url}`);
  return `${m[1]}/${m[2]}`;
}

async function ship(o) {
  for (const k of ['message', 'pr-title', 'pr-body']) if (!o[k]) fail(`ship needs --${k}`);
  const [a, b, c] = currentVersion();
  const version = `${a}.${b}.${c}`;
  const repo = repoSlug();
  const branch = sh('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { quiet: true });
  if (branch === 'main') fail('ship from a feature branch, not main');

  sh('git', ['add', '-A']);
  if (sh('git', ['status', '--porcelain'], { quiet: true })) {
    step(`committing v${version} on ${branch}`);
    sh('git', ['commit', '-q', '-F', path.resolve(o.message)]);
  } else step('nothing new to commit; continuing with the last commit');
  for (let i = 0, wait = 2000; ; i++, wait *= 2) {
    try { sh('git', ['push', '-q', '-u', 'origin', branch]); break; } catch (e) { if (i >= 3) fail('push failed'); step(`push failed, retrying in ${wait / 1000}s`); await sleep(wait); }
  }
  const sha = sh('git', ['rev-parse', 'HEAD'], { quiet: true });

  const open = JSON.parse(sh('gh', ['api', `repos/${repo}/pulls?head=${repo.split('/')[0]}:${branch}&state=open`], { quiet: true }));
  const pr = open[0]?.number || JSON.parse(sh('gh', ['api', `repos/${repo}/pulls`, '-f', `title=${o['pr-title']}`, '-f', `head=${branch}`, '-f', 'base=main', '-F', `body=@${path.resolve(o['pr-body'])}`], { quiet: true })).number;
  step(`pull request #${pr}`);

  step('waiting for the tests on GitHub');
  let checks = '';
  for (let i = 0; i < 80; i++) {
    let runs = [];
    try { runs = JSON.parse(sh('gh', ['api', `repos/${repo}/commits/${sha}/check-runs`], { quiet: true })).check_runs || []; }
    catch { await sleep(15000); continue; } // a network blip: just ask again
    checks = runs.map(r => `${r.name}=${r.status}/${r.conclusion}`).join(' ');
    if (runs.length && runs.every(r => r.status === 'completed')) break;
    await sleep(15000);
  }
  if (!checks || !/=completed\/success/.test(checks) || /=completed\/(failure|cancelled|timed_out)/.test(checks)) fail(`tests on GitHub did not pass: ${checks || 'none reported'}`);
  step(checks);

  step(`merging #${pr}`);
  const merged = JSON.parse(sh('gh', ['api', '-X', 'PUT', `repos/${repo}/pulls/${pr}/merge`, '-f', 'merge_method=squash', '-f', `sha=${sha}`], { quiet: true }));
  if (!merged.merged) fail(`merge refused: ${merged.message}`);
  sh('git', ['fetch', '-q', 'origin', 'main']);
  sh('git', ['merge', '-q', '-s', 'ours', 'origin/main', '-m', 'Sync with main']);
  sh('git', ['push', '-q']);

  step('waiting for GitHub Pages');
  for (let i = 0; i < 60; i++) {
    try {
      const live = sh('curl', ['-fsS', `${LIVE_SW}?x=${Date.now()}`], { quiet: true }).match(/APP_SW_VERSION\s*=\s*['"]([^'"]+)/)?.[1];
      if (live === version) { console.log(`\n✓ v${version} is live`); return; }
    } catch {}
    await sleep(15000);
  }
  fail(`merged, but v${version} was not live after 15 minutes; check GitHub Pages`);
}

const o = args();
if (o._[0] === 'prepare') prepare(o);
else if (o._[0] === 'ship') ship(o).catch(e => fail(e.message));
else { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 16).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(o._[0] ? 1 : 0); }
