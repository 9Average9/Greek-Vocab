// Shared setup for the browser tests: one local server and one Chromium per
// test file, a fresh phone-sized page per test, Firebase replaced by an
// in-memory stand-in, and first-run tours and pop-ups turned off.
const fs = require('fs');
const path = require('path');
const { startServer } = require('./server');

let pw;
try { pw = require('playwright'); } catch { pw = require('playwright-core'); }

const STUB = fs.readFileSync(path.join(__dirname, 'firebase-stub.js'), 'utf8') +
  '\nsetTimeout(() => window.__onAuthStateReady?.(user), 400);';

const SEEN_FLAGS = ['appWelcomeCoachSeenV275', 'guideBigNewsV3627', 'rhemaCoachSeenV3537', 'hasSeenProfileFocus', 'guideReinstallV3647', 'glanceCoachSeenV1', 'trailTourSeenV2'];

// root: serve another checkout of the app (the dev tools compare two).
async function setup(root) {
  const { server, url } = await startServer(root);
  const launchOpts = {};
  if (process.env.CHROMIUM_PATH) launchOpts.executablePath = process.env.CHROMIUM_PATH;
  const browser = await pw.chromium.launch(launchOpts);
  return {
    url, browser,
    async close() { await browser.close(); server.close(); }
  };
}

// Open the app on a fresh phone-sized page and land on Home.
// opts.storage: extra localStorage values; opts.viewport: {width,height}.
async function openApp(env, opts = {}) {
  const ctx = await env.browser.newContext({
    viewport: opts.viewport || { width: 393, height: 852 },
    deviceScaleFactor: 1, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    serviceWorkers: 'block'
  });
  await ctx.route(/firebase-lb\.js/, r => r.fulfill({ contentType: 'application/javascript', body: STUB }));
  await ctx.addInitScript(([flags, extra]) => {
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    flags.forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('hasSeenHomeIntro', 'true');
    localStorage.setItem('installPromptDismissed', 'true');
    Object.entries(extra || {}).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)));
  }, [SEEN_FLAGS, opts.storage || {}]);
  if (opts.beforeGoto) await opts.beforeGoto(ctx);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(env.url + '/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.showNavPage === 'function' && document.getElementById('homeScreen'), null, { timeout: 30000 });
  await page.waitForTimeout(opts.settle ?? 2500);
  await clearOverlays(page);
  if (opts.home !== false) { await page.evaluate(() => window.showNavPage('home')); await page.waitForTimeout(600); }
  return { page, ctx, errors };
}

// Close whatever start-up layer is showing (launch splash, news, modals, reader).
async function clearOverlays(page) {
  await page.evaluate(() => {
    document.getElementById('appLaunchScreen')?.remove();
    document.querySelectorAll('.gn-overlay').forEach(e => e.remove());
    document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
    if (document.getElementById('rhemaModal')?.classList.contains('open')) window.rhemaGoBack?.();
  });
}

const state = page => page.evaluate(() => ({
  screen: document.querySelector('.screen.active')?.id || null,
  navVisible: !document.getElementById('bottomNav')?.classList.contains('hidden') && getComputedStyle(document.getElementById('bottomNav')).display !== 'none',
  navActive: document.querySelector('.bn-item.active')?.dataset.page || null,
  readerOpen: !!document.getElementById('rhemaModal')?.classList.contains('open')
}));

module.exports = { setup, openApp, clearOverlays, state };
