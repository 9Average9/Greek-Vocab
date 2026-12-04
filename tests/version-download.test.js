// Whole-version downloads finish in one go: failed requests, failed saves and a
// chapter the version doesn't have must not leave a version part-downloaded,
// and an unfinished download resumes from the queue.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

const root = path.join(__dirname, '..');

// A small in-memory IndexedDB: open / getAllKeys / get / put, async like the real one.
function fakeIndexedDB({ failPut } = {}) {
  const data = new Map();
  const later = (fn) => setTimeout(fn, 0);
  const request = (run) => { const r = {}; later(() => run(r)); return r; };
  const db = {
    transaction: () => ({
      objectStore: () => ({
        getAllKeys: () => request(r => { r.result = [...data.keys()]; r.onsuccess?.(); }),
        get: (k) => request(r => { r.result = data.get(k); r.onsuccess?.(); }),
        put: (v, k) => request(r => {
          if (failPut && failPut(k)) { r.onerror?.(); return; }
          data.set(k, v); r.onsuccess?.();
        }),
      }),
    }),
  };
  return {
    data,
    open: () => request(r => { r.result = db; r.onupgradeneeded?.(); r.onsuccess?.(); }),
  };
}

function load({ idb, store = {} }) {
  const ctx = {
    window: {}, console, setTimeout, clearTimeout,
    indexedDB: idb,
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  };
  vm.createContext(ctx);
  for (const f of ['rhema-msb.js', 'verse-structure.js'])
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  // Retry waits are real time; keep the test quick.
  vm.runInContext('_vsSleep = (ms) => new Promise(r => setTimeout(r, Math.min(ms, 5)));', ctx);
  return ctx;
}

// Answers api.bible passage requests from the MSB text, with chosen failures.
function fakeApi(ctx, { failEvery = 0, skipChapter } = {}) {
  const msb = ctx.window.RhemaMSB;
  const apiToApp = { MRK: 'MAR', JHN: 'JOH', JAS: 'JAM', '1JN': '1JO', '2JN': '2JO', '3JN': '3JO' };
  const stats = { calls: 0 };
  ctx.fetch = async (url) => {
    stats.calls++;
    if (failEvery && stats.calls % failEvery === 0) throw new Error('network dropped');
    const m = String(url).match(/\/passages\/([A-Z0-9]+)\.(\d+)(?:-[A-Z0-9]+\.(\d+))?\?/);
    const apiBook = m[1], s = Number(m[2]), e = Number(m[3] || m[2]);
    const appBook = apiToApp[apiBook] || apiBook;
    const items = [];
    for (let c = s; c <= e; c++) {
      if (skipChapter && skipChapter === `${appBook} ${c}`) continue;
      const count = Object.keys(msb[appBook]?.[String(c)] || {}).length;
      for (let v = 1; v <= count; v++) {
        items.push({ type: 'tag', name: 'verse', attrs: { number: String(v), sid: `${apiBook} ${c}:${v}` }, items: [{ type: 'text', text: String(v) }] });
        items.push({ type: 'text', text: `${appBook} ${c}:${v} text.` });
      }
    }
    return { ok: true, status: 200, json: async () => ({ data: { content: [{ type: 'tag', name: 'para', attrs: { style: 'p' }, items }] } }) };
  };
  return stats;
}

test('one press saves every chapter even when requests keep failing', async () => {
  const idb = fakeIndexedDB();
  const ctx = load({ idb });
  fakeApi(ctx, { failEvery: 3 }); // every third request drops
  const done = await vm.runInContext('_vsDownloadWholeVersion("TCENT", null)', ctx);
  const stats = vm.runInContext('_vsVersionCacheStats("TCENT")', ctx);
  assert.strictEqual(done, true);
  assert.strictEqual(stats.cached, stats.total);
  assert.ok(stats.total > 250);
  assert.ok([...idb.data.keys()].filter(k => k.startsWith('TCENT|')).length === stats.total, 'every chapter is in device storage');
});

test('a chapter whose save to the device failed is saved again before finishing', async () => {
  let failed = 0;
  const idb = fakeIndexedDB({ failPut: (k) => (k === 'TCENT|ROM|8' || k === 'TCENT|JOH|3') && failed++ < 2 });
  const ctx = load({ idb });
  fakeApi(ctx);
  const done = await vm.runInContext('_vsDownloadWholeVersion("TCENT", null)', ctx);
  assert.strictEqual(done, true);
  assert.ok(idb.data.has('TCENT|ROM|8') && idb.data.has('TCENT|JOH|3'), 'failed saves were written on a later try');
});

test('a chapter the version does not have does not stop the download finishing', async () => {
  const idb = fakeIndexedDB();
  const ctx = load({ idb });
  fakeApi(ctx, { skipChapter: 'GAL 6' });
  const done = await vm.runInContext('_vsDownloadWholeVersion("TCENT", null)', ctx);
  const stats = vm.runInContext('_vsVersionCacheStats("TCENT")', ctx);
  assert.strictEqual(done, true);
  assert.strictEqual(stats.cached, stats.total);
});

test('chapters already on the device are not downloaded again', async () => {
  const idb = fakeIndexedDB();
  const ctx = load({ idb });
  const api = fakeApi(ctx);
  await vm.runInContext('_vsDownloadWholeVersion("TCENT", null)', ctx);
  // A fresh launch on the same storage: the registry loads before the check.
  const ctx2 = load({ idb });
  const api2 = fakeApi(ctx2);
  const done = await vm.runInContext('_vsDownloadWholeVersion("TCENT", null)', ctx2);
  assert.strictEqual(done, true);
  assert.ok(api.calls > 0);
  assert.strictEqual(api2.calls, 0);
});

test('an unfinished download is remembered and finishes from the queue', async () => {
  const idb = fakeIndexedDB();
  const store = { vs_bulk_queue: JSON.stringify(['TCENT']) }; // left over from a closed app
  const ctx = load({ idb, store });
  fakeApi(ctx, { failEvery: 4 });
  await vm.runInContext('_vsRunBulkQueue()', ctx);
  const stats = vm.runInContext('_vsVersionCacheStats("TCENT")', ctx);
  assert.strictEqual(stats.cached, stats.total);
  assert.strictEqual(store.vs_bulk_queue, '[]');
});

test('two versions tapped one after the other both download', async () => {
  const idb = fakeIndexedDB();
  const ctx = load({ idb });
  fakeApi(ctx);
  vm.runInContext('_vsQueueWholeVersion("TCENT")', ctx);
  await vm.runInContext('_vsQueueWholeVersion("F35")', ctx);
  for (const code of ['TCENT', 'F35']) {
    const stats = vm.runInContext(`_vsVersionCacheStats("${code}")`, ctx);
    assert.strictEqual(stats.cached, stats.total, code);
  }
});
