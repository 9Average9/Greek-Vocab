// Reader: See interpretations.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── See interpretations ─────────────────────────────────────────────────────
// A commentary finder for the selected verse or passage: how real Christian
// traditions read it, Free Grace first, and where to read each one. The server
// researches published teaching, keeps only quotes and names it found on the
// linked pages, and saves the result for everyone by passage (so a verse
// inside Hebrews 6:4–6 opens the saved Hebrews 6:4–6).
//
// The sheet goes one step at a time: home (the gist, a shelf of every source,
// the list of views) → one view (its gist, where to read it, then why / who /
// verses / quotes behind taps) → or the full commentary shelf.
const RHEMA_INTERP_STORE = 'rhemaInterpretations.v5';
const _rhemaInterpCache = new Map();
const _rhemaInterpInFlight = new Map();
let _rhemaInterpSel = null;
let _rhemaInterpData = null;
let _rhemaInterpPage = { name: 'home', i: 0 };
let _rhemaInterpTimers = [];
const RHEMA_INTERP_STEPS = [
  'Searching for teachers who wrote on it',
  'Reading what each one says',
  'Checking every quote against its page',
  'Writing up each view'
];
const RHEMA_IP_SHELF = 'assets/reader/shelf/';
// Spine art: [width, height] in px at full shelf size.
const RHEMA_IP_SPINES = { 1: [47, 118], 2: [15, 115], 3: [34, 117], 4: [34, 132], 5: [48, 72], 6: [33, 115] };
const RHEMA_IP_TYPE = { commentary: 'Commentary', article: 'Article', sermon: 'Sermon', book: 'Book' };
const RHEMA_IP_TYPES = { commentary: 'Commentaries', article: 'Articles', sermon: 'Sermons', book: 'Books' };
const RHEMA_IP_ICON = { commentary: 'menu_book', article: 'article', sermon: 'mic', book: 'auto_stories' };

function _rhemaInterpKey(sel) { return `${sel.book}.${sel.chapter}.${sel.startVerse}-${sel.endVerse}`; }
function _rhemaInterpSelRef(sel) {
  const range = sel.endVerse > sel.startVerse ? `${sel.startVerse}–${sel.endVerse}` : `${sel.startVerse}`;
  return `${_rhemaBookName(sel.book)} ${sel.chapter}:${range}`;
}

// Recent results stay on the phone so they open instantly, even offline.
function _rhemaInterpLoadStore() {
  try { return JSON.parse(localStorage.getItem(RHEMA_INTERP_STORE) || '{}') || {}; } catch { return {}; }
}
function _rhemaInterpRemember(key, data) {
  _rhemaInterpCache.set(key, data);
  try {
    const all = _rhemaInterpLoadStore();
    all[key] = { at: Date.now(), data };
    const keys = Object.keys(all).sort((a, b) => (all[b].at || 0) - (all[a].at || 0));
    keys.slice(24).forEach(k => delete all[k]);
    localStorage.setItem(RHEMA_INTERP_STORE, JSON.stringify(all));
  } catch {}
}
function _rhemaInterpRecall(key) {
  if (_rhemaInterpCache.has(key)) return _rhemaInterpCache.get(key);
  const hit = _rhemaInterpLoadStore()[key];
  // Saved copies refresh from the server after two weeks.
  if (hit && hit.data && Date.now() - (hit.at || 0) < 14 * 86400000) {
    _rhemaInterpCache.set(key, hit.data);
    return hit.data;
  }
  return null;
}

// Keeps going on its own until the result is in, so one tap is enough:
// "pending" (someone's look-up is running), a dropped connection, a timeout or
// a server hiccup all just wait and ask again. Only real answers (daily limit,
// bad selection, signed out) stop it early.
const RHEMA_INTERP_GIVE_UP_MS = 5 * 60 * 1000;
function _rhemaInterpFetch(sel) {
  const key = _rhemaInterpKey(sel);
  if (_rhemaInterpInFlight.has(key)) return _rhemaInterpInFlight.get(key);
  const pending = (async () => {
    const started = Date.now();
    const wait = ms => new Promise(res => setTimeout(res, ms));
    let tries = 0;
    for (;;) {
      tries++;
      // Wait for the service and the sign-in to be ready (app just opened).
      if (!window.PassageInterpretations?.get || !window.Auth?.getCurrentUser?.()) {
        if (Date.now() - started > 20000) throw Object.assign(new Error('Sign in to see interpretations.'), { code: 'unauthenticated' });
        await wait(500);
        continue;
      }
      if (navigator.onLine === false) { await wait(3000); continue; }
      let r;
      try {
        r = await window.PassageInterpretations.get(sel);
      } catch (err) {
        const code = String(err?.code || '');
        if (/resource-exhausted|invalid-argument|unauthenticated|permission-denied|failed-precondition/.test(code)) throw err;
        if (Date.now() - started > RHEMA_INTERP_GIVE_UP_MS) throw err;
        await wait(Math.min(12000, 3000 * tries));
        continue;
      }
      if (r && r.status === 'ready') { _rhemaInterpRemember(key, r); return r; }
      if (Date.now() - started > RHEMA_INTERP_GIVE_UP_MS) throw new Error('Interpretations took too long');
      await wait(Math.max(3000, r?.retryAfterMs || 5000));
    }
  })().finally(() => _rhemaInterpInFlight.delete(key));
  _rhemaInterpInFlight.set(key, pending);
  return pending;
}

// "Interpretations on Hebrews 6:4–6 are in!" — an in-app banner when the sheet
// isn't showing it. (When the app is closed, the server sends the same message
// as a phone notification.) Each result announces itself only once.
const _rhemaInterpAnnounced = new Set();
function _rhemaInterpShowingKey() {
  const open = document.getElementById('rhemaInterpModal')?.classList.contains('open');
  return open && _rhemaInterpSel ? _rhemaInterpKey(_rhemaInterpSel) : '';
}
function _rhemaInterpAnnounce(sel, ref) {
  const key = _rhemaInterpKey(sel);
  if (_rhemaInterpAnnounced.has(key) || _rhemaInterpShowingKey() === key) return;
  _rhemaInterpAnnounced.add(key);
  let el = document.getElementById('rhemaInterpBanner');
  if (!el) {
    el = document.createElement('button');
    el.type = 'button';
    el.id = 'rhemaInterpBanner';
    el.className = 'rhema-ip-banner';
    document.body.appendChild(el);
  }
  el.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">forum</span><span>Interpretations on <b>${_escHtml(ref || _rhemaInterpSelRef(sel))}</b> are in!</span><span class="rhema-ip-banner-go">Open</span>`;
  el.onclick = () => { el.classList.remove('show'); rhemaOpenInterpretationsAt(sel); };
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(el._hide);
  el._hide = setTimeout(() => el.classList.remove('show'), 9000);
}

// Open the reader at the passage, then its interpretations (banner taps and
// notification taps from outside the app).
async function rhemaOpenInterpretationsAt(sel) {
  if (!sel || !sel.book) return;
  sel = { book: String(sel.book), chapter: Number(sel.chapter), startVerse: Number(sel.startVerse), endVerse: Number(sel.endVerse || sel.startVerse) };
  if (!(sel.chapter > 0 && sel.startVerse > 0)) return;
  _rhemaInterpHideBack();
  try { await _rhemaJumpToVerse(sel.book, sel.chapter, sel.startVerse); } catch (e) {}
  rhemaOpenInterpretations(sel);
}

function rhemaOpenInterpretationsFromMenu() {
  let sel = null;
  const verses = _rhemaSelectedVersesSorted().map(Number).filter(Number.isFinite);
  if (verses.length) {
    sel = { book: _rhemaBook, chapter: Number(_rhemaChapter), startVerse: verses[0], endVerse: verses[verses.length - 1] };
  } else {
    const p = _rhemaMenuRef ? _rhemaParseRef(_rhemaMenuRef) : null;
    if (p) sel = { book: p.book, chapter: Number(p.chapter), startVerse: Number(p.verse), endVerse: Number(p.endVerse || p.verse) };
  }
  if (!sel) return;
  if (_guestMode || !window.Auth?.getCurrentUser?.()?.uid) {
    if (typeof _showStudyToast === 'function') _showStudyToast('Create a free account to see interpretations');
    if (_guestMode && typeof openGuestAccountPrompt === 'function') setTimeout(openGuestAccountPrompt, 400);
    return;
  }
  if (sel.endVerse - sel.startVerse + 1 > 40) {
    if (typeof _showStudyToast === 'function') _showStudyToast('Pick up to 40 verses to see interpretations');
    return;
  }
  closeRhemaVerseSheet();
  rhemaOpenInterpretations(sel);
}

async function rhemaOpenInterpretations(sel) {
  const modal = document.getElementById('rhemaInterpModal');
  if (!modal || !sel) return;
  const bodyEl = document.getElementById('rhemaInterpBody');
  if (bodyEl && !bodyEl._ipWired) {
    bodyEl._ipWired = true;
    bodyEl.addEventListener('click', _rhemaInterpBodyClick);
    // Enter / space on the shelf preview (it holds book pictures, so it isn't a button).
    bodyEl.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-ip-shelf]')) { e.preventDefault(); _rhemaIpShelf(); }
    });
  }
  _rhemaInterpHideBack();
  _rhemaInterpSel = sel;
  _rhemaInterpData = null;
  const refEl = document.getElementById('rhemaInterpRef');
  if (refEl) refEl.textContent = _rhemaInterpSelRef(sel);
  modal.classList.add('open');
  const card = modal.querySelector('.rhema-ip-card');
  if (card) card.scrollTop = 0;
  const key = _rhemaInterpKey(sel);
  const known = _rhemaInterpRecall(key);
  if (known) { _rhemaRenderInterpretations(known); return; }
  _rhemaRenderInterpLoading();
  try {
    const data = await _rhemaInterpFetch(sel);
    if (_rhemaInterpSel && _rhemaInterpKey(_rhemaInterpSel) === key && modal.classList.contains('open')) {
      _rhemaRenderInterpretations(data, { fresh: true });
    } else {
      _rhemaInterpAnnounce(sel, data.unit?.ref);
    }
  } catch (err) {
    if (!_rhemaInterpSel || _rhemaInterpKey(_rhemaInterpSel) !== key || !modal.classList.contains('open')) return;
    _rhemaRenderInterpError(err);
  }
}

function _rhemaInterpClearTimers() {
  _rhemaInterpTimers.forEach(t => clearTimeout(t));
  _rhemaInterpTimers = [];
}
function _rhemaIpCard() { return document.querySelector('#rhemaInterpModal .rhema-ip-card'); }
function _rhemaIpReduced() { return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; }

// ── The bookshelf ───────────────────────────────────────────────────────────
// Every source is a book in its view's color. Its kind picks the binding:
// commentaries are thick hardbacks, articles thin paperbacks, sermons carry a
// ribbon bookmark, books are cloth. One plain spine image per binding is tinted
// by the view's color (a multiply layer masked to the light parts), so it keeps
// its shading and gold trim in any theme.
function _rhemaIpSpineFor(type, k) {
  if (type === 'article') return 2;
  if (type === 'sermon') return 6;
  if (type === 'book') return k % 2 ? 5 : 3;
  return k % 2 ? 4 : 1;
}
function _rhemaIpSpineName(s) {
  const who = String(s.author || '').split(/\s*(?:&|\band\b|,|;)\s*/)[0]
    .replace(/\b(Jr|Sr|II|III|IV|PhD|ThD|DD|Dr|Rev|Pastor)\.?$/gi, '').trim();
  const words = who.split(/\s+/).filter(Boolean);
  if (words.length) return words[words.length - 1];
  return String(s.site || '').replace(/^www\./, '').split('.')[0];
}
function _rhemaIpBooks(data) {
  const seen = new Set();
  const out = [];
  (data?.views || []).forEach((v, vi) => (v.sources || []).forEach(s => {
    if (!s || seen.has(s.url) || !_rhemaInterpSafeUrl(s.url)) return;
    seen.add(s.url);
    out.push({ ...s, type: RHEMA_IP_TYPE[s.type] ? s.type : 'article', vi, view: v.label });
  }));
  return out;
}
function _rhemaIpBookHtml(b, k, o = {}) {
  const n = _rhemaIpSpineFor(b.type, k);
  const sc = o.scale || 1;
  const [w0, h0] = RHEMA_IP_SPINES[n];
  const w = Math.round(w0 * sc), h = Math.round(h0 * sc);
  const name = b.blank ? '' : _rhemaIpSpineName(b);
  const label = w >= 26 ? `<span style="max-width:${h - 16}px">${_escHtml(name)}</span>`
    : w >= 13 ? `<span class="sm" style="max-width:${h - 12}px">${_escHtml(name)}</span>` : '';
  const delay = o.still ? 0 : (o.delay || 0) + k * (o.step ?? 0.09);
  const tag = o.tag || 'button';
  return `<${tag} ${tag === 'button' ? 'type="button" ' : ''}class="rhema-ip-book ip-hue${b.vi % 6}${o.still ? ' still' : ''}" ${o.tag ? '' : `data-ip-book="${k}" aria-label="${_escHtml(`${RHEMA_IP_TYPE[b.type]}: ${b.title || ''}${b.author ? `, ${b.author}` : ''}`)}"`}
    style="width:${w}px;height:${h}px;animation-delay:${delay.toFixed(2)}s;--r:${(k % 2 ? -1 : 1) * (5 + k % 4)}deg">
    <img src="${RHEMA_IP_SHELF}spine-${n}.webp" alt="" draggable="false"><i class="ip-tint" style="--m:url(${RHEMA_IP_SHELF}spine-${n}-tint.webp)"></i>${label}</${tag}>`;
}
// Books fill each row as far as the case is wide; each row stands on its own plank.
function _rhemaIpShelfHtml(books, o = {}) {
  const sc = o.scale || 1;
  const inner = (o.width || 330) - 28;
  const rows = [[]];
  let used = 0;
  books.forEach((b, k) => {
    const w = RHEMA_IP_SPINES[_rhemaIpSpineFor(b.type, k)][0] * sc + 3;
    const room = inner - (rows.length === 1 && o.guide ? 56 : 0);
    if (used + w > room && rows[rows.length - 1].length) {
      if (o.oneRow) return;
      rows.push([]);
      used = 0;
    }
    if (o.oneRow && used + w > room) return;
    rows[rows.length - 1].push([b, k]);
    used += w;
  });
  const rowH = Math.round(140 * sc);
  return `<div class="rhema-ip-case${o.mini ? ' mini' : ''}">${rows.map((r, ri) => `
    <div class="ip-row" style="height:${rowH}px"${o.rowId && ri === 0 ? ` id="${o.rowId}"` : ''}>${r.map(([b, k]) => _rhemaIpBookHtml(b, k, o)).join('')}${ri === 0 && o.guide ? `<img class="ip-guide${o.reading ? ' reading' : ''}" src="${guidePoseSrc('inspect')}" alt="" decoding="async">` : ''}</div>
    <img class="ip-plank" src="${RHEMA_IP_SHELF}shelf-plank.webp" alt="" style="animation-delay:${o.still ? 0 : ((o.delay || 0) + 0.2 + r.length * (o.step ?? 0.09)).toFixed(2)}s">`).join('')}</div>`;
}

// ── Loading: the shelf fills while the research runs ──
function _rhemaRenderInterpLoading() {
  const body = document.getElementById('rhemaInterpBody');
  if (!body) return;
  _rhemaInterpClearTimers();
  const sel = _rhemaInterpSel;
  body.innerHTML = `
    <div class="rhema-ip-loading" role="status" aria-live="polite">
      <div class="ip-load-h"><b>Finding commentaries</b><small>on ${_escHtml(sel ? _rhemaInterpSelRef(sel) : '')}</small></div>
      ${_rhemaIpShelfHtml([], { guide: true, reading: true, still: true, rowId: 'rhemaIpLoadRow', width: (_rhemaIpCard()?.clientWidth || 360) - 32 })}
      <ol class="ip-steps">${RHEMA_INTERP_STEPS.map((t, i) => `<li class="${i ? '' : 'on'}"><i aria-hidden="true"></i>${t}</li>`).join('')}</ol>
      <p class="ip-wait"><b>No need to wait here.</b> Keep studying and I’ll let you know the moment they’re in. The first look takes a minute or so; after that it opens instantly for everyone.</p>
      <button type="button" class="rhema-ip-retry rhema-ip-keep" onclick="closeRhemaInterpretations()">Keep studying</button>
    </div>`;
  // Books drop in one at a time; the steps tick along at about the pace the
  // research really takes.
  const kinds = ['commentary', 'article', 'book', 'commentary', 'sermon', 'commentary', 'article', 'book'];
  kinds.forEach((type, k) => _rhemaInterpTimers.push(setTimeout(() => {
    const row = document.getElementById('rhemaIpLoadRow');
    if (!row) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = _rhemaIpBookHtml({ type, vi: k % 5, blank: true }, k, { tag: 'span', step: 0 });
    row.insertBefore(tmp.firstElementChild, row.querySelector('.ip-guide'));
  }, 400 + k * 5200)));
  [14000, 32000, 50000].forEach((at, i) => _rhemaInterpTimers.push(setTimeout(() => {
    const steps = document.querySelectorAll('#rhemaInterpBody .ip-steps li');
    if (!steps.length) return;
    steps[i].classList.replace('on', 'done');
    steps[i + 1]?.classList.add('on');
  }, at)));
}

function _rhemaRenderInterpError(err) {
  _rhemaInterpClearTimers();
  const body = document.getElementById('rhemaInterpBody');
  if (!body) return;
  const code = String(err?.code || '');
  let msg = 'Couldn’t load interpretations right now. Check your connection and try again.';
  if (/resource-exhausted|invalid-argument|unavailable/.test(code) && err?.message) msg = err.message;
  else if (/unauthenticated/.test(code)) msg = 'Sign in to see interpretations.';
  body.innerHTML = `
    <div class="rhema-ip-error">
      <span class="material-symbols-outlined" aria-hidden="true">cloud_off</span>
      <p>${_escHtml(msg)}</p>
      <button type="button" class="rhema-ip-retry" onclick="rhemaOpenInterpretations(_rhemaInterpSel)">Try again</button>
    </div>`;
}

function _rhemaInterpSafeUrl(u) {
  try { const url = new URL(u); return /^https?:$/.test(url.protocol) ? url.href : ''; } catch { return ''; }
}

function _rhemaRenderInterpretations(data, opts = {}) {
  _rhemaInterpClearTimers();
  // Free Grace first; the rest alphabetically, so the order never ranks them.
  if (data && Array.isArray(data.views)) {
    const fg = v => (v.tradition === 'free_grace' ? 0 : 1);
    data = { ...data, views: [...data.views].sort((a, b) => (fg(a) - fg(b)) || String(a.label || '').localeCompare(String(b.label || ''))) };
  }
  _rhemaInterpData = data;
  const body = document.getElementById('rhemaInterpBody');
  if (!body || !data) return;
  const refEl = document.getElementById('rhemaInterpRef');
  if (refEl) refEl.textContent = data.unit?.ref || _rhemaInterpSelRef(_rhemaInterpSel);
  body.innerHTML = '<div class="rhema-ip-stage"></div>';
  _rhemaIpHome({ back: !!opts.still, still: !!opts.still });
}

// Older saved results have no gist: use the summary's first sentence.
function _rhemaIpGist(v) {
  if (v.gist) return v.gist;
  const s = String(v.summary || '');
  const m = s.match(/^.{20,160}?[.!?](?=\s|$)/);
  return m ? m[0] : s;
}

// ── Home ──
function _rhemaIpHome(o = {}) {
  const data = _rhemaInterpData, sel = _rhemaInterpSel;
  const stage = document.querySelector('#rhemaInterpBody .rhema-ip-stage');
  if (!data || !stage) return;
  _rhemaInterpPage = { name: 'home', i: 0 };
  const esc = s => _escHtml(String(s ?? ''));
  const u = data.unit || {};
  const views = Array.isArray(data.views) ? data.views : [];
  const books = _rhemaIpBooks(data);
  const card = _rhemaIpCard();
  if (card && !o.keepScroll) card.scrollTop = 0;

  // The saved note is written for the whole passage; this lead ties it to the
  // verse(s) the reader actually picked.
  let lead = '';
  const sameAsUnit = sel && u.startChapter === sel.chapter && u.endChapter === sel.chapter && u.startVerse === sel.startVerse && u.endVerse === sel.endVerse;
  if (data.scope === 'part_of_larger' && sel && !sameAsUnit) {
    const many = sel.endVerse > sel.startVerse;
    lead = `<b>${many ? `Verses ${sel.startVerse}–${sel.endVerse} are` : `Verse ${sel.startVerse} is`}</b> part of ${esc(u.ref)}.`;
  } else if (data.scope === 'supporting_verse') {
    lead = '<b>This verse</b> is usually read together with others.';
  }
  const ctx = lead || data.contextNote
    ? `<div class="ip-ctx"><span class="material-symbols-outlined" aria-hidden="true">${data.scope === 'supporting_verse' ? 'hub' : 'unfold_more'}</span><span>${lead}${data.contextNote ? ` <span class="ip-ctx-note">${esc(data.contextNote)}</span>` : ''}</span></div>`
    : '';
  const anim = !o.still;
  const width = (card?.clientWidth || 360) - 32 - 26;
  const peek = books.length ? `
    <div class="ip-peek" role="button" tabindex="0" data-ip-shelf style="animation-delay:${anim ? 0.05 : 0}s">
      <div class="ip-peek-h"><span><b>Commentary shelf</b><small>${books.length} source${books.length === 1 ? '' : 's'} on this passage</small></span><span class="ip-peek-go">Browse<span class="material-symbols-outlined" aria-hidden="true">chevron_right</span></span></div>
      ${_rhemaIpShelfHtml(books, { width, scale: 0.78, mini: true, oneRow: true, tag: 'span', delay: 0.25, step: 0.06, still: !anim })}
    </div>` : '';
  const rows = views.map((v, i) => {
    const n = (v.sources || []).length;
    const who = (v.teachers || []).slice(0, 2).join(', ');
    return `<button type="button" class="ip-row-v ip-hue${i % 6}" data-ip-view="${i}" style="animation-delay:${anim ? (0.4 + i * 0.07).toFixed(2) : 0}s">
      <span class="ip-t"><span class="ip-k">${esc(v.label)}</span><span class="ip-g">${esc(_rhemaIpGist(v))}</span><span class="ip-m">${n} source${n === 1 ? '' : 's'}${who ? ` · ${esc(who)}` : ''}</span></span>
      <span class="ip-go" aria-hidden="true"><span class="material-symbols-outlined">arrow_forward</span></span></button>`;
  }).join('');
  const updated = data.updatedAt ? new Date(data.updatedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : '';
  stage.innerHTML = `<div class="ip-page${o.back && anim ? ' slide-back' : ''}">
    ${ctx}
    ${data.overview ? `<p class="ip-lead">${esc(data.overview)}</p>` : ''}
    ${peek}
    ${views.length ? `<div class="ip-h"><b>${views.length} way${views.length === 1 ? '' : 's'} Christians read it</b><small>Tap one to go deeper</small></div>
      <div class="ip-list">${rows}</div>` : '<p class="rhema-ip-empty">No published views were found for this passage yet.</p>'}
    <p class="rhema-ip-foot">Each view is described the way its own teachers explain it, from the published sources linked under it; quotes are the pages’ own words. Free Grace, the reading Rhēma follows, is listed first; the others are in alphabetical order, which says nothing about which is right.${updated ? ` Updated ${esc(updated)}.` : ''}</p>
  </div>`;
}

// ── One view ──
function _rhemaIpView(i, o = {}) {
  const data = _rhemaInterpData;
  const stage = document.querySelector('#rhemaInterpBody .rhema-ip-stage');
  const v = data?.views?.[i];
  if (!v || !stage) return;
  const esc = s => _escHtml(String(s ?? ''));
  const views = data.views;
  const from = o.fromEl && !_rhemaIpReduced() ? o.fromEl.getBoundingClientRect() : null;
  if (from && o.ev) _rhemaIpBurst(o.fromEl, o.ev);
  const chip = (r, cls = 'rhema-ip-chip') => _homeRhemaDirectRef(r) ? `<button type="button" class="${cls}" data-ref="${esc(r)}">${esc(r)}</button>` : '';
  const acc = (key, icon, title, count, inner) => `<div class="ip-acc${(o.open || []).includes(key) ? ' open' : ''}" data-acc="${key}">
    <button type="button" class="ip-acc-h" data-ip-acc aria-expanded="${(o.open || []).includes(key)}"><span class="ip-ic" aria-hidden="true"><span class="material-symbols-outlined">${icon}</span></span><b>${title}</b><small>${count}</small><span class="material-symbols-outlined ip-ch" aria-hidden="true">expand_more</span></button>
    <div class="ip-acc-b"><div>${inner}</div></div></div>`;
  const reads = (v.sources || []).map((s, k) => {
    const href = _rhemaInterpSafeUrl(s.url);
    if (!href) return '';
    const type = RHEMA_IP_TYPE[s.type] ? s.type : 'article';
    return `<a class="ip-read" href="${esc(href)}" target="_blank" rel="noopener noreferrer" style="animation-delay:${(0.2 + k * 0.08).toFixed(2)}s">
      <span class="ip-ri" aria-hidden="true"><span class="material-symbols-outlined">${RHEMA_IP_ICON[type]}</span></span>
      <span class="ip-rt"><b>${esc(s.title || s.site)}</b><small><span class="ip-type">${RHEMA_IP_TYPE[type]}</span>${esc(s.author || s.site || '')}</small></span>
      <span class="material-symbols-outlined ip-rgo" aria-hidden="true">open_in_new</span></a>`;
  }).join('');
  const reasons = (v.reasons || []).filter(r => r && (typeof r === 'string' || r.point)).map((r, k) => {
    if (typeof r === 'string') return `<li style="animation-delay:${(k * 0.07).toFixed(2)}s"><span class="ip-wn">${k + 1}</span><div><p>${esc(r)}</p></div></li>`;
    const lean = (r.verses || []).map(x => chip(x, 'rhema-ip-chip sm')).join('');
    const href = _rhemaInterpSafeUrl(r.url);
    const by = r.by ? `<small><span class="material-symbols-outlined" aria-hidden="true">edit_note</span>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(r.by)}</a>` : esc(r.by)}</small>` : '';
    return `<li style="animation-delay:${(k * 0.08).toFixed(2)}s"><span class="ip-wn">${k + 1}</span><div><b>${esc(r.point)}</b><p>${esc(r.explain)}</p>${lean ? `<div class="ip-lean"><span>Leans on</span>${lean}</div>` : ''}${by}</div></li>`;
  }).join('');
  const ini = s => { const w = String(s).split(/\s+/).filter(x => /^[A-Z]/.test(x)); return w.length > 1 ? w[0][0] + w[w.length - 1][0] : (w[0] || String(s))[0] || ''; };
  const teach = (v.teachers || []).map((t, k) => `<span style="animation-delay:${(k * 0.06).toFixed(2)}s"><i aria-hidden="true">${esc(ini(t))}</i>${esc(t)}</span>`).join('');
  const chips = (v.usedWith || []).map(r => chip(r)).filter(Boolean).join('');
  const quotes = (v.quotes || []).map(q => {
    const href = _rhemaInterpSafeUrl(q.url);
    const work = q.work ? (href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(q.work)}</a>` : esc(q.work)) : '';
    const by = q.speaker ? `${esc(q.speaker)}${work ? `, ${work}` : ''}` : `From ${work}`;
    return `<figure class="ip-quote"><blockquote>“${esc(q.text)}”</blockquote><figcaption>${by}</figcaption></figure>`;
  }).join('');
  const reasonCount = (v.reasons || []).filter(r => r && (typeof r === 'string' || r.point)).length;
  const nx = views[i + 1];
  const go = () => {
    const card = _rhemaIpCard();
    if (card) card.scrollTop = 0;
    _rhemaInterpPage = { name: 'view', i };
    stage.innerHTML = `<div class="ip-page ip-hue${i % 6}">
      <div class="ip-nav"><button type="button" class="ip-back" data-ip-home><span class="material-symbols-outlined" aria-hidden="true">chevron_left</span>All views</button>
        <span class="ip-pips" aria-label="View ${i + 1} of ${views.length}">${views.map((x, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</span></div>
      <div class="ip-hero"><div class="ip-k">${esc(v.label)}</div><p>${esc(_rhemaIpGist(v))}</p></div>
      <p class="ip-sum">${esc(v.summary)}</p>
      ${v.usageNote ? `<p class="ip-usage"><span class="material-symbols-outlined" aria-hidden="true">hub</span>${esc(v.usageNote)}</p>` : ''}
      ${reads ? `<div class="ip-sec-h"><span class="material-symbols-outlined" aria-hidden="true">local_library</span>Where to read it</div><div class="ip-reads">${reads}</div>` : ''}
      <div class="ip-more">
        ${reasonCount ? acc('why', 'lightbulb', 'Why they read it this way', `${reasonCount} point${reasonCount === 1 ? '' : 's'}`, `<ol class="ip-why">${reasons}</ol>`) : ''}
        ${teach ? acc('who', 'groups', 'Who teaches it', v.teachers.length, `<div class="ip-teach">${teach}</div>`) : ''}
        ${chips ? acc('verses', 'link', 'Verses read alongside', v.usedWith.length, `<div class="rhema-ip-chips">${chips}</div>`) : ''}
        ${quotes ? acc('quotes', 'format_quote', 'In their own words', v.quotes.length, quotes) : ''}
      </div>
      ${nx ? `<button type="button" class="ip-next ip-hue${(i + 1) % 6}" data-ip-view="${i + 1}" data-slide><span class="ip-t"><small>Next view</small><b>${esc(nx.label)}</b></span><span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></button>`
        : `<button type="button" class="ip-next ip-hue0" data-ip-home><span class="ip-t"><small>That’s every view</small><b>Back to all views</b></span><span class="material-symbols-outlined" aria-hidden="true">undo</span></button>`}
    </div>`;
    const pg = stage.firstElementChild;
    if (o.still) return;
    if (from) {
      const to = pg.getBoundingClientRect();
      pg.style.setProperty('--ct', Math.max(0, from.top - to.top) + 'px');
      pg.style.setProperty('--cb', Math.max(0, to.bottom - from.bottom) + 'px');
      pg.style.setProperty('--cl', Math.max(0, from.left - to.left) + 'px');
      pg.style.setProperty('--cr', Math.max(0, to.right - from.right) + 'px');
      pg.classList.add('reveal');
    } else pg.classList.add('slide');
  };
  if (from && o.ev) setTimeout(go, 160); else go();
}
function _rhemaIpBurst(el, ev) {
  const stage = document.querySelector('#rhemaInterpBody .rhema-ip-stage');
  if (!stage) return;
  const r = el.getBoundingClientRect(), b = stage.getBoundingClientRect();
  const x = (ev.clientX || r.left + r.width - 30) - b.left, y = (ev.clientY || r.top + r.height / 2) - b.top;
  const hue = [...el.classList].find(c => c.startsWith('ip-hue')) || 'ip-hue0';
  for (let k = 0; k < 8; k++) {
    const p = document.createElement('i');
    p.className = 'ip-pop ' + hue;
    const a = k / 8 * Math.PI * 2;
    p.style.cssText = `left:${x - 5}px;top:${y - 5}px;--dx:${(Math.cos(a) * 34).toFixed(1)}px;--dy:${(Math.sin(a) * 34).toFixed(1)}px`;
    stage.appendChild(p);
    setTimeout(() => p.remove(), 700);
  }
}

// ── The full shelf ──
function _rhemaIpShelf(o = {}) {
  const data = _rhemaInterpData;
  const stage = document.querySelector('#rhemaInterpBody .rhema-ip-stage');
  if (!data || !stage) return;
  _rhemaInterpPage = { name: 'shelf', i: 0 };
  const esc = s => _escHtml(String(s ?? ''));
  const books = _rhemaIpBooks(data);
  const card = _rhemaIpCard();
  if (card && !o.keepScroll) card.scrollTop = 0;
  const types = ['all', ...Object.keys(RHEMA_IP_TYPES).filter(t => books.some(b => b.type === t))];
  stage.innerHTML = `<div class="ip-page${o.still ? '' : ' slide'}">
    <div class="ip-nav"><button type="button" class="ip-back" data-ip-home><span class="material-symbols-outlined" aria-hidden="true">chevron_left</span>All views</button></div>
    <div class="ip-title"><b>Commentary shelf</b><small>${books.length} source${books.length === 1 ? '' : 's'} on ${esc(data.unit?.ref || '')} · tap a book</small></div>
    ${types.length > 2 ? `<div class="ip-filters">${types.map((t, k) => `<button type="button" class="${k ? '' : 'on'}" data-ip-filter="${t}">${t === 'all' ? 'All' : RHEMA_IP_TYPES[t]}</button>`).join('')}</div>` : ''}
    ${_rhemaIpShelfHtml(books, { width: (card?.clientWidth || 360) - 32, guide: true, delay: 0.15, still: !!o.still })}
    <div class="ip-legend">${(data.views || []).map((v, i) => `<span class="ip-hue${i % 6}">${esc(v.label)}</span>`).join('')}</div>
    <div class="ip-pick" aria-live="polite"></div>
  </div>`;
}
function _rhemaIpPick(k) {
  const books = _rhemaIpBooks(_rhemaInterpData);
  const s = books[k];
  const pick = document.querySelector('#rhemaInterpBody .ip-pick');
  if (!s || !pick) return;
  const esc = x => _escHtml(String(x ?? ''));
  document.querySelectorAll('#rhemaInterpBody .rhema-ip-case [data-ip-book]').forEach(b => b.classList.toggle('on', +b.dataset.ipBook === k));
  const href = _rhemaInterpSafeUrl(s.url);
  pick.innerHTML = `<div class="ip-card ip-hue${s.vi % 6}">
    <div class="ip-card-top"><span class="ip-type">${RHEMA_IP_TYPE[s.type]}</span><span class="ip-card-view">${esc(s.view)}</span></div>
    <div class="ip-card-t">${esc(s.title || s.site)}</div>
    <div class="ip-card-by">${esc([s.author, s.site].filter(Boolean).join(' · '))}</div>
    <div class="ip-card-btns">${href ? `<a class="p" href="${esc(href)}" target="_blank" rel="noopener noreferrer"><span class="material-symbols-outlined" aria-hidden="true">open_in_new</span>Read it</a>` : ''}<button type="button" class="s" data-ip-view="${s.vi}" data-slide><span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>See this view</button></div>
  </div>`;
  requestAnimationFrame(() => {
    const card = _rhemaIpCard();
    const r = pick.getBoundingClientRect(), c = card?.getBoundingClientRect();
    if (card && c && r.bottom > c.bottom - 8) card.scrollBy({ top: r.bottom - c.bottom + 24, behavior: _rhemaIpReduced() ? 'auto' : 'smooth' });
  });
}
function _rhemaIpFilter(t) {
  const books = _rhemaIpBooks(_rhemaInterpData);
  document.querySelectorAll('#rhemaInterpBody [data-ip-filter]').forEach(b => b.classList.toggle('on', b.dataset.ipFilter === t));
  document.querySelectorAll('#rhemaInterpBody .rhema-ip-case [data-ip-book]').forEach(b => b.classList.toggle('off', t !== 'all' && books[+b.dataset.ipBook]?.type !== t));
}

// The card stops click propagation (so taps inside don't close it), so listen
// on the sheet body itself.
function _rhemaInterpBodyClick(e) {
  const t = e.target.closest?.('[data-ip-view], [data-ip-home], [data-ip-shelf], [data-ip-book], [data-ip-filter], [data-ip-acc], .rhema-ip-chip');
  if (!t) return;
  if (t.hasAttribute('data-ip-view')) {
    const slide = t.hasAttribute('data-slide');
    _rhemaIpView(Number(t.getAttribute('data-ip-view')), slide ? {} : { fromEl: t, ev: e });
    return;
  }
  if (t.hasAttribute('data-ip-home')) { _rhemaIpHome({ back: true }); return; }
  if (t.hasAttribute('data-ip-shelf')) { _rhemaIpShelf(); return; }
  if (t.hasAttribute('data-ip-book')) { _rhemaIpPick(Number(t.getAttribute('data-ip-book'))); return; }
  if (t.hasAttribute('data-ip-filter')) { _rhemaIpFilter(t.getAttribute('data-ip-filter')); return; }
  if (t.hasAttribute('data-ip-acc')) {
    const acc = t.parentElement;
    const open = !acc.classList.contains('open');
    acc.classList.toggle('open', open);
    t.setAttribute('aria-expanded', String(open));
    return;
  }
  const ref = _homeRhemaDirectRef(t.getAttribute('data-ref'));
  if (!ref) return;
  // Remember exactly where the reader was, so they can hop back.
  const card = _rhemaIpCard();
  const back = _rhemaInterpSel ? {
    sel: { ..._rhemaInterpSel },
    page: { ..._rhemaInterpPage },
    scroll: card ? card.scrollTop : 0,
    open: [...document.querySelectorAll('#rhemaInterpBody .ip-acc.open')].map(a => a.dataset.acc),
    ref: document.getElementById('rhemaInterpRef')?.textContent || ''
  } : null;
  closeRhemaInterpretations();
  _rhemaJumpToVerse(ref.book, ref.chapter, ref.verse, { noReturn: !!back }).then(() => { if (back) _rhemaInterpShowBack(back); });
}

let _rhemaInterpBack = null;
function _rhemaInterpShowBack(back) {
  _rhemaInterpBack = back;
  let el = document.getElementById('rhemaInterpBackBtn');
  if (!el) {
    el = document.createElement('div');
    el.id = 'rhemaInterpBackBtn';
    el.className = 'rhema-ip-back';
    el.innerHTML = '<button type="button" class="rhema-ip-back-go"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span><span class="rhema-ip-back-label"></span></button><button type="button" class="rhema-ip-back-x" aria-label="Dismiss"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>';
    el.querySelector('.rhema-ip-back-go').addEventListener('click', rhemaInterpGoBack);
    el.querySelector('.rhema-ip-back-x').addEventListener('click', _rhemaInterpHideBack);
    (document.getElementById('rhemaModal') || document.body).appendChild(el);
  }
  el.querySelector('.rhema-ip-back-label').textContent = `Back to ${back.ref || 'interpretations'}`;
  requestAnimationFrame(() => el.classList.add('show'));
}
function _rhemaInterpHideBack() {
  document.getElementById('rhemaInterpBackBtn')?.classList.remove('show');
}
async function rhemaInterpGoBack() {
  const back = _rhemaInterpBack;
  _rhemaInterpHideBack();
  if (!back) return;
  _rhemaInterpBack = null;
  try { await _rhemaJumpToVerse(back.sel.book, back.sel.chapter, back.sel.startVerse, { noReturn: true }); } catch (e) {}
  await rhemaOpenInterpretations(back.sel);
  if (!_rhemaInterpData) return;
  // Same page, same sections open, same scroll spot.
  if (back.page?.name === 'view') _rhemaIpView(back.page.i, { still: true, open: back.open });
  else if (back.page?.name === 'shelf') _rhemaIpShelf({ still: true });
  const card = _rhemaIpCard();
  if (card) requestAnimationFrame(() => { card.scrollTop = back.scroll; });
}

function closeRhemaInterpretations(e) {
  if (e && e.target !== document.getElementById('rhemaInterpModal')) return;
  document.getElementById('rhemaInterpModal')?.classList.remove('open');
  _rhemaInterpClearTimers();
  _rhemaInterpSel = null;
  try { rhemaClearSelection(); } catch (err) {}
}

function closeRhemaWordPick(e) {
  if (e && e.target !== document.getElementById('rhemaWordPickModal')) return;
  document.getElementById('rhemaWordPickModal')?.classList.remove('open');
  _rhemaClearVerseActionSelection();
}
function rhemaPickEnglishWord(word) {
  if (_rhemaWordPickMode === 'log') return rhemaLogEnglishWord(word);
  return rhemaShowEnglishMeaning(word);
}
function _rhemaCleanEnglishLookupWord(word) {
  return String(word || '').toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '').replace(/\u2019/g, "'");
}
function _rhemaBibleContextKey(word) {
  const clean = _rhemaCleanEnglishLookupWord(word).replace(/[^a-z]/g, '');
  if (!clean) return '';
  const candidates = [
    clean,
    RHEMA_ENGLISH_BIBLE_ALIASES[clean],
    clean.endsWith('ies') ? clean.slice(0, -3) + 'y' : '',
    clean.endsWith('es') ? clean.slice(0, -2) : '',
    clean.endsWith('s') ? clean.slice(0, -1) : '',
    clean.endsWith('ed') ? clean.slice(0, -2) : '',
    clean.endsWith('ing') ? clean.slice(0, -3) : ''
  ].filter(Boolean);
  for (const key of candidates) {
    const alias = RHEMA_ENGLISH_BIBLE_ALIASES[key] || key;
    if (RHEMA_ENGLISH_BIBLE_DICT[alias]) return alias;
  }
  return '';
}
function _rhemaBibleContextForWord(word) {
  const key = _rhemaBibleContextKey(word);
  return key ? RHEMA_ENGLISH_BIBLE_DICT[key] : '';
}

/* ── Bible Dictionary (names, places, customs) ────────────────────────────────
   Encyclopedic who/what/when cards from rhema-bible-dictionary.js, layered on
   top of the one-line Bible-context glossary. Same key normalization: lowercase
   letters only, with plural/variant aliases. */
function _rhemaDictKeyForWord(word) {
  const dict = window.RhemaBibleDictionary;
  if (!dict?.entries) return '';
  const clean = _rhemaCleanEnglishLookupWord(word).replace(/[^a-z]/g, '');
  if (!clean) return '';
  const candidates = [
    clean,
    dict.aliases?.[clean],
    clean.endsWith('ies') ? clean.slice(0, -3) + 'y' : '',
    clean.endsWith('es') ? clean.slice(0, -2) : '',
    clean.endsWith('s') ? clean.slice(0, -1) : ''
  ].filter(Boolean);
  for (const key of candidates) {
    const resolved = dict.aliases?.[key] || key;
    if (dict.entries[resolved]) return resolved;
  }
  return '';
}
function _rhemaDictEntryForWord(word) {
  const key = _rhemaDictKeyForWord(word);
  return key ? window.RhemaBibleDictionary.entries[key] : null;
}
// Surface the dictionary's multi-word terms (Son of Man, Mount of Olives…) as
// single chips in the English word picker alongside the glossary's phrases.
function _rhemaMergeDictionaryPhrases() {
  const phrases = window.RhemaBibleDictionary?.phrases;
  if (phrases) Object.assign(RHEMA_ENGLISH_BIBLE_PHRASES, phrases);
}
const RHEMA_DICT_KIND_LABELS = {
  person: 'Person', place: 'Place', group: 'Group', festival: 'Festival',
  money: 'Money', measure: 'Measure', object: 'Object', custom: 'Custom', title: 'Title'
};
function rhemaDictJumpRef(ref) {
  document.getElementById('rhemaEnglishMeaningModal')?.classList.remove('open');
  _rhemaClearVerseActionSelection();
  rhemaOpenSavedMark(ref);
}
function _rhemaDictSectionHtml(entry) {
  if (!entry) return '';
  const kind = RHEMA_DICT_KIND_LABELS[entry.k] || 'Entry';
  const refChips = (entry.refs || []).map(ref => {
    const p = _rhemaParseRef(ref);
    const label = p ? `${_rhemaBookName(p.book)} ${p.chapter}:${p.verse}` : ref;
    return `<button class="rhema-dict-ref" onclick="rhemaDictJumpRef('${_escapeRhemaAttr(ref)}')">${_escapeRhemaAttr(label)}</button>`;
  }).join('');
  return `
    <div class="rhema-meaning-section rhema-dict-section">
      <h4>Bible Dictionary</h4>
      <div class="rhema-dict-head">
        <strong class="rhema-dict-title">${_escapeRhemaAttr(entry.t)}</strong>
        <span class="rhema-dict-kind rhema-dict-kind-${_escapeRhemaAttr(entry.k)}">${_escapeRhemaAttr(kind)}</span>
      </div>
      ${entry.era ? `<div class="rhema-dict-era"><span class="material-symbols-outlined">schedule</span>${_escapeRhemaAttr(entry.era)}</div>` : ''}
      <p class="rhema-dict-summary">${_escapeRhemaAttr(entry.s)}</p>
      <p class="rhema-dict-body">${_escapeRhemaAttr(entry.b)}</p>
      ${refChips ? `<div class="rhema-dict-refs"><span class="rhema-dict-refs-label">See</span>${refChips}</div>` : ''}
    </div>`;
}
function _rhemaRankModernDefinitions(data, cleanWord) {
  const nicheTerms = [
    'long position', 'financial instrument', 'stock exchange', 'securities',
    'computing', 'programming', 'heraldry', 'obsolete', 'archaic'
  ];
  const exact = String(cleanWord || '').toLowerCase();
  const rows = [];
  (Array.isArray(data) ? data : []).forEach((entry, entryIdx) => {
    const entryWord = String(entry?.word || '').toLowerCase();
    (entry?.meanings || []).forEach((meaning, meaningIdx) => {
      const pos = String(meaning?.partOfSpeech || '').toLowerCase();
      (meaning?.definitions || []).forEach((def, defIdx) => {
        const definition = String(def?.definition || '').trim();
        if (!definition) return;
        const lower = definition.toLowerCase();
        let score = 100 - (entryIdx * 4) - meaningIdx - (defIdx * 0.5);
        if (entryWord === exact) score += 12;
        if (exact.endsWith('ing') && pos === 'noun') score += 18;
        if (exact.endsWith('ing') && pos === 'verb') score -= 5;
        if (['noun', 'verb', 'adjective', 'adverb'].includes(pos)) score += 4;
        if (nicheTerms.some(term => lower.includes(term))) score -= 85;
        if (lower.startsWith('to be appropriate to') || lower === 'to belong.') score -= 35;
        rows.push({
          pos: pos || 'definition',
          definition,
          example: String(def?.example || '').trim(),
          score
        });
      });
    });
  });
  const seen = new Set();
  return rows
    .sort((a, b) => b.score - a.score)
    .filter(row => {
      const key = row.definition.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 4);
}
async function rhemaShowEnglishMeaning(word) {
  const clean = _rhemaCleanEnglishLookupWord(word);
  if (!clean) return;
  _rhemaCurrentEnglishMeaningWord = clean;
  document.getElementById('rhemaWordPickModal')?.classList.remove('open');
  const title = document.getElementById('rhemaMeaningWord');
  const body = document.getElementById('rhemaMeaningBody');
  const logBtn = document.getElementById('rhemaMeaningLogBtn');
  if (title) title.textContent = clean;
  if (body) body.innerHTML = `<div class="rhema-meaning-section"><h4>Loading</h4><p>Checking the English meaning...</p></div>`;
  if (logBtn) {
    const saved = _sandboxWordLogCache.some(w => String(w.strongs) === 'en:' + clean.toLowerCase());
    logBtn.classList.toggle('hidden', !!_guestMode);
    logBtn.disabled = saved;
    logBtn.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">${saved ? 'bookmark_added' : 'bookmark_add'}</span><span>${saved ? 'Saved in your Word Log' : 'Save to Word Log'}</span>`;
  }
  document.getElementById('rhemaEnglishMeaningModal')?.classList.add('open');
  // Names, places, and customs lead with the encyclopedic dictionary card —
  // for a proper noun the modern-English dictionary is usually noise. The
  // one-line Bible-context note only shows when there is no dictionary hit.
  const dictEntry = _rhemaDictEntryForWord(clean);
  const bible = _rhemaBibleContextForWord(clean);
  _rhemaEnsureEnglishDictionary().catch(() => {});
  const render = (modernDefs, pending) => {
    if (!body) return;
    // For a proper name (Bible Dictionary card present), a modern celebrity
    // biography is pure noise — drop it so "Aaron" doesn't read as a baseball
    // player. The dictionary card above already carries the real meaning.
    let filteredOut = false;
    if (dictEntry && modernDefs.length) {
      const kept = modernDefs.filter(d => !_rhemaIsBiographyGloss(d.definition));
      if (kept.length !== modernDefs.length) filteredOut = true;
      modernDefs = kept;
    }
    let modernHtml;
    if (modernDefs.length) {
      modernHtml = `<ol class="rhema-def-list">${modernDefs.map(item => `<li><strong>${_escapeRhemaAttr(item.pos)}</strong><span>${_escapeRhemaAttr(item.definition)}</span>${item.example ? `<em>${_escapeRhemaAttr(item.example)}</em>` : ''}</li>`).join('')}</ol>`;
    } else if (pending) {
      modernHtml = `<p>Checking the English meaning...</p>`;
    } else if (filteredOut) {
      modernHtml = `<p>This is a proper name — see the Bible Dictionary entry above for who or what it refers to.</p>`;
    } else {
      modernHtml = `<p>${_escapeRhemaAttr(`No dictionary entry was found for "${clean}". Use the verse itself and any Bible context note below as supporting context.`)}</p>`;
    }
    const contextHtml = dictEntry ? '' :
      `<div class="rhema-meaning-section"><h4>Bible Context</h4><p>${_escapeRhemaAttr(bible || 'No built-in Bible context note for this word yet. Start with the modern definition, then read the immediate verse and paragraph for how the author is using it.')}</p></div>`;
    body.innerHTML = `
      ${_rhemaDictSectionHtml(dictEntry)}
      <div class="rhema-meaning-section"><h4>Modern English</h4>${modernHtml}</div>
      ${contextHtml}
      <div class="rhema-meaning-section"><h4>In This Verse</h4><p>${_escapeRhemaAttr(_rhemaReaderText(_rhemaBook, _rhemaChapter, _rhemaVerse) || '')}</p></div>`;
  };
  // Render the shell instantly, then patch in definitions as they arrive:
  // bundled offline dictionary first (covers every MSB/BSB word), then the
  // online lookup replaces it when it answers with richer entries.
  render([], true);
  let bundled = [];
  try {
    await _rhemaEnsureEnglishDictionary();
    bundled = _rhemaBundledEnglishDefs(clean);
  } catch {}
  if (_rhemaCurrentEnglishMeaningWord !== clean) return;
  if (bundled.length) render(bundled, true);
  // Curated theological entries (marked 'biblical' — faith, believe, …) are
  // authoritative: never let the generic web dictionary overwrite them.
  if (bundled.some(d => d.pos === 'biblical')) { render(bundled, false); return; }
  let modernDefs = [];
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`);
    if (res.ok) {
      const data = await res.json();
      modernDefs = _rhemaRankModernDefinitions(data, clean);
    }
  } catch {}
  // Bail if the user has already looked up a different word meanwhile.
  if (_rhemaCurrentEnglishMeaningWord !== clean) return;
  render(modernDefs.length ? modernDefs : bundled, false);
}
