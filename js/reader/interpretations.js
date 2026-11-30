// Reader: See interpretations.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── See interpretations ─────────────────────────────────────────────────────
// How real Christian traditions read the selected verse or passage, Free Grace
// first. The server researches published teaching, keeps only quotes it found
// word for word on the linked pages, and saves the result for everyone by
// passage (so a verse inside Hebrews 6:4–6 opens the saved Hebrews 6:4–6).
const RHEMA_INTERP_STORE = 'rhemaInterpretations.v2';
const _rhemaInterpCache = new Map();
const _rhemaInterpInFlight = new Map();
let _rhemaInterpSel = null;
let _rhemaInterpData = null;
let _rhemaInterpStepTimer = null;
const RHEMA_INTERP_STEPS = [
  'Finding what teachers have written on this passage…',
  'Reading what each tradition says…',
  'Checking every quote against its source…',
  'Putting it all together…'
];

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
const RHEMA_INTERP_GIVE_UP_MS = 4 * 60 * 1000;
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
  if (bodyEl && !bodyEl._ipWired) { bodyEl._ipWired = true; bodyEl.addEventListener('click', _rhemaInterpBodyClick); }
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
      _rhemaRenderInterpretations(data);
    } else {
      _rhemaInterpAnnounce(sel, data.unit?.ref);
    }
  } catch (err) {
    if (!_rhemaInterpSel || _rhemaInterpKey(_rhemaInterpSel) !== key || !modal.classList.contains('open')) return;
    _rhemaRenderInterpError(err);
  }
}

function _rhemaRenderInterpLoading() {
  const body = document.getElementById('rhemaInterpBody');
  if (!body) return;
  clearInterval(_rhemaInterpStepTimer);
  body.innerHTML = `
    <div class="rhema-ip-loading" role="status" aria-live="polite">
      <div class="rhema-ip-note">
        <b>No need to wait here.</b> Keep studying and I’ll let you know the moment they’re in.
      </div>
      <img class="rhema-ip-guide" src="${guidePoseSrc('inspect')}" alt="" width="84" height="91" decoding="async">
      <div class="rhema-ip-step" id="rhemaInterpStep">${RHEMA_INTERP_STEPS[0]}</div>
      <div class="rhema-ip-bar"><span></span></div>
      <button type="button" class="rhema-ip-retry rhema-ip-keep" onclick="closeRhemaInterpretations()">Keep studying</button>
      <p class="rhema-ip-wait">Takes about half a minute the first time. After that it opens instantly for everyone.</p>
    </div>`;
  let i = 0;
  _rhemaInterpStepTimer = setInterval(() => {
    const el = document.getElementById('rhemaInterpStep');
    if (!el) { clearInterval(_rhemaInterpStepTimer); return; }
    i = Math.min(i + 1, RHEMA_INTERP_STEPS.length - 1);
    el.textContent = RHEMA_INTERP_STEPS[i];
    if (i === RHEMA_INTERP_STEPS.length - 1) clearInterval(_rhemaInterpStepTimer);
  }, 6000);
}

function _rhemaRenderInterpError(err) {
  clearInterval(_rhemaInterpStepTimer);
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

function _rhemaRenderInterpretations(data) {
  clearInterval(_rhemaInterpStepTimer);
  _rhemaInterpData = data;
  const body = document.getElementById('rhemaInterpBody');
  if (!body || !data) return;
  const sel = _rhemaInterpSel;
  const u = data.unit || {};
  const views = Array.isArray(data.views) ? data.views : [];
  const esc = s => _escHtml(String(s ?? ''));
  const unitRef = u.ref || '';
  const refEl = document.getElementById('rhemaInterpRef');
  if (refEl) refEl.textContent = unitRef || _rhemaInterpSelRef(sel);

  // The saved note is written for the whole passage; this lead line ties it to
  // the verse(s) the reader actually picked.
  let context = '';
  const sameAsUnit = sel && u.startChapter === sel.chapter && u.endChapter === sel.chapter && u.startVerse === sel.startVerse && u.endVerse === sel.endVerse;
  if (data.scope === 'part_of_larger' || data.scope === 'supporting_verse') {
    let lead = '';
    if (data.scope === 'part_of_larger' && sel && !sameAsUnit) {
      const many = sel.endVerse > sel.startVerse;
      lead = `${many ? `Verses ${sel.startVerse}–${sel.endVerse} are` : `Verse ${sel.startVerse} is`} part of ${unitRef}.`;
    } else if (data.scope === 'supporting_verse') {
      lead = 'This verse is usually read together with others.';
    }
    if (lead || data.contextNote) {
      context = `<div class="rhema-ip-context">
        <span class="material-symbols-outlined" aria-hidden="true">${data.scope === 'supporting_verse' ? 'hub' : 'unfold_more'}</span>
        <p>${lead ? `<b>${esc(lead)}</b> ` : ''}${esc(data.contextNote)}</p>
      </div>`;
    }
  }
  const overview = data.overview
    ? `<div class="rhema-ip-overview"><div class="rhema-ip-label">In short</div><p>${esc(data.overview)}</p></div>`
    : '';

  const viewHtml = views.map((v, i) => {
    const open = i === 0;
    const reasons = (v.reasons || []).length
      ? `<div class="rhema-ip-sub">Why they read it this way</div><ul class="rhema-ip-reasons">${v.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`
      : '';
    const usage = v.usageNote ? `<div class="rhema-ip-sub">How it’s used</div><p class="rhema-ip-usage">${esc(v.usageNote)}</p>` : '';
    const chips = (v.usedWith || []).filter(r => _homeRhemaDirectRef(r)).map(r =>
      `<button type="button" class="rhema-ip-chip" data-ref="${esc(r)}">${esc(r)}</button>`).join('');
    const usedWith = chips ? `<div class="rhema-ip-sub">Read alongside</div><div class="rhema-ip-chips">${chips}</div>` : '';
    const quotes = (v.quotes || []).map(q => {
      const href = _rhemaInterpSafeUrl(q.url);
      const work = q.work ? (href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(q.work)}</a>` : esc(q.work)) : '';
      // Quotes are the exact words the page itself says; credit the page.
      const by = q.speaker ? `${esc(q.speaker)}${work ? `, ${work}` : ''}` : `From ${work}${q.site ? ` <span class="rhema-ip-site">· ${esc(q.site)}</span>` : ''}`;
      return `<figure class="rhema-ip-quote"><blockquote>“${esc(q.text)}”</blockquote><figcaption>${by}</figcaption></figure>`;
    }).join('');
    const sources = (v.sources || []).map(s => {
      const href = _rhemaInterpSafeUrl(s.url);
      if (!href) return '';
      return `<a class="rhema-ip-src" href="${esc(href)}" target="_blank" rel="noopener noreferrer">
        <span class="rhema-ip-src-text"><b>${esc(s.title || s.site)}</b><small>${esc(s.site || '')}</small></span>
        <span class="material-symbols-outlined" aria-hidden="true">open_in_new</span></a>`;
    }).join('');
    return `<section class="rhema-ip-view${open ? ' open' : ''}" data-trad="${esc(v.tradition)}">
      <button type="button" class="rhema-ip-view-hd" aria-expanded="${open}" data-ip-toggle="${i}">
        <span class="rhema-ip-dot" aria-hidden="true"></span>
        <span class="rhema-ip-name">${esc(v.label)}</span>
        <span class="material-symbols-outlined rhema-ip-chev" aria-hidden="true">expand_more</span>
      </button>
      <div class="rhema-ip-view-bd"><div class="rhema-ip-view-in">
        <p class="rhema-ip-sum">${esc(v.summary)}</p>
        ${(v.teachers || []).length ? `<p class="rhema-ip-teachers"><span class="material-symbols-outlined" aria-hidden="true">person</span>Held by ${esc(v.teachers.join(', '))}</p>` : ''}
        ${reasons}${usage}${usedWith}${quotes}
        ${sources ? `<div class="rhema-ip-sub">Read more</div><div class="rhema-ip-srcs">${sources}</div>` : ''}
      </div></div>
    </section>`;
  }).join('');

  const updated = data.updatedAt ? new Date(data.updatedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : '';
  body.innerHTML = `${context}${overview}
    ${views.length ? `<div class="rhema-ip-views">${viewHtml}</div>` : '<p class="rhema-ip-empty">No published views were found for this passage yet.</p>'}
    <p class="rhema-ip-foot">Each view is described the way its own teachers explain it. The summaries are drawn from the published sources linked under each view; quotes are the pages’ own words, so you can read them in full. Free Grace, the reading Rhēma follows, is listed first and searched first; the other views follow in the order the research found them.${updated ? ` Updated ${esc(updated)}.` : ''}</p>`;
}

function rhemaInterpToggle(i) {
  const sec = document.querySelectorAll('#rhemaInterpBody .rhema-ip-view')[i];
  if (!sec) return;
  const open = !sec.classList.contains('open');
  sec.classList.toggle('open', open);
  sec.querySelector('.rhema-ip-view-hd')?.setAttribute('aria-expanded', String(open));
}

// The card stops click propagation (so taps inside don't close it), so listen
// on the sheet body itself.
function _rhemaInterpBodyClick(e) {
  const t = e.target.closest?.('[data-ip-toggle], .rhema-ip-chip');
  if (!t) return;
  if (t.hasAttribute('data-ip-toggle')) { rhemaInterpToggle(Number(t.getAttribute('data-ip-toggle'))); return; }
  const ref = _homeRhemaDirectRef(t.getAttribute('data-ref'));
  if (!ref) return;
  // Remember exactly where the reader was, so they can hop back.
  const card = document.querySelector('#rhemaInterpModal .rhema-ip-card');
  const back = _rhemaInterpSel ? {
    sel: { ..._rhemaInterpSel },
    scroll: card ? card.scrollTop : 0,
    open: [...document.querySelectorAll('#rhemaInterpBody .rhema-ip-view')].map((v, i) => v.classList.contains('open') ? i : -1).filter(i => i >= 0),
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
  // Same views open, same scroll spot.
  const views = document.querySelectorAll('#rhemaInterpBody .rhema-ip-view');
  views.forEach((v, i) => {
    const open = back.open.includes(i);
    v.classList.toggle('open', open);
    v.querySelector('.rhema-ip-view-hd')?.setAttribute('aria-expanded', String(open));
  });
  const card = document.querySelector('#rhemaInterpModal .rhema-ip-card');
  if (card) requestAnimationFrame(() => { card.scrollTop = back.scroll; });
}

function closeRhemaInterpretations(e) {
  if (e && e.target !== document.getElementById('rhemaInterpModal')) return;
  document.getElementById('rhemaInterpModal')?.classList.remove('open');
  clearInterval(_rhemaInterpStepTimer);
  _rhemaInterpSel = null;
  try { rhemaClearSelection(); } catch (err) {}
}

function rhemaStudyLogWordFromMenu() {
  return _rhemaOpenWordPicker('log');
  const p = _rhemaMenuRef ? _rhemaParseRef(_rhemaMenuRef) : null;
  if (!p) return;
  const text = _rhemaEnglishText(p.book, p.chapter, p.verse) || '';
  const words = [...new Set(text.replace(/[^A-Za-z'’\- ]/g, ' ').split(/\s+/).filter(w => w.length > 1))];
  const wrap = document.getElementById('rhemaWordPickChips');
  if (wrap) wrap.innerHTML = words.map(w =>
    `<button class="rhema-word-chip" onclick="rhemaLogEnglishWord('${_escapeRhemaAttr(w)}')">${_escapeRhemaAttr(w)}</button>`).join('');
  document.getElementById('rhemaWordPickRef').textContent = _rhemaDisplayRefFromKey(_rhemaMenuRef) || _rhemaMenuRef;
  closeRhemaVerseSheet();
  document.getElementById('rhemaWordPickModal')?.classList.add('open');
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
