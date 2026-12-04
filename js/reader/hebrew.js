// Reader: Hebrew word by word, Hebrew in your English version, Who does what, and Across translations.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Hebrew word by word (Berean tables) ──────────────────────────────────────
// For every word of the Hebrew Old Testament: the Berean Standard Bible's
// English for that exact spot ("In the beginning", "and he said"), how the
// word sounds (bə·rê·šîṯ) and its parsing ("Conj-w | V-Qal-ConsecImperf-3ms").
// Built by scripts/build-hebrew-interlinear.py; one file per book, loaded when
// a book is opened in Hebrew.
const RHEMA_HEB_IL_VERSION = '3.0.690';
const _rhemaHebIL = new Map(); // book -> data, or a Promise while it loads
function _rhemaHebILData(book) { const d = _rhemaHebIL.get(book); return d && typeof d.then !== 'function' ? d : null; }
function _rhemaLoadHebIL(book) {
  if (!book || !isRhemaOTBook(book)) return Promise.resolve(null);
  const cur = _rhemaHebIL.get(book);
  if (cur) return typeof cur.then === 'function' ? cur : Promise.resolve(cur);
  _rhemaLoadHebRend();
  const p = fetch(`data/hebrew-interlinear/${book}.json?v=${RHEMA_HEB_IL_VERSION}`)
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null)
    .then(d => { if (d) _rhemaHebIL.set(book, d); else _rhemaHebIL.delete(book); return d; });
  _rhemaHebIL.set(book, p);
  return p;
}
// { en, tr, ps } for word i of the Hebrew text at chapter:verse (MT numbering).
function _rhemaHebILWord(book, chapter, verse, i) {
  const w = _rhemaHebILData(book)?.[String(chapter)]?.[String(verse)]?.[Number(i)];
  return w ? { en: w[0] || '', tr: w[1] || '', ps: w[2] || '' } : null;
}
// ── Maqaf, paseq, ketiv and qere ────────────────────────────────────────────
// rhema-ot-hebrew.js keeps every word's letters exactly as the text has them
// (so lookups, search and word numbers never change) and marks, in an optional
// fifth slot, what the printed page shows around a word
// (scripts/build-rhema-hebrew.js): m a maqaf (־) joins it to the next word;
// p a paseq (׀) follows it; k it's a ketiv, the written form, and the qere
// after it is what's read; w a ketiv with no qere ("written, not read");
// q a qere; r a qere with no ketiv ("read, not written").
function _rhemaHebFlags(w) { return Array.isArray(w) && typeof w[4] === 'string' ? w[4] : ''; }
// A ketiv with a qere after it: the reading text shows the qere instead.
function _rhemaHebHidden(w) { return _rhemaHebFlags(w).includes('k'); }
// The word as the reading text shows it: its letters plus a trailing maqaf
// (and paseq, when asked). The next shown word is joined to it after a maqaf.
function _rhemaHebShown(w, withPaseq = false) {
  const f = _rhemaHebFlags(w);
  return _rhemaDisplaySurface(w?.[0]) + (f.includes('m') ? '־' : '') + (withPaseq && f.includes('p') ? ' ׀' : '');
}
function _rhemaHebJoined(w) { return _rhemaHebFlags(w).includes('m'); }
// The written form (ketiv) behind the qere at words[i]: the ketiv word(s) just
// before its group of qere words.
function _rhemaHebKetivFor(words, i) {
  if (!_rhemaHebFlags(words?.[i]).includes('q')) return '';
  let j = i - 1;
  while (j >= 0 && _rhemaHebFlags(words[j]).includes('q')) j--;
  const out = [];
  while (j >= 0 && _rhemaHebFlags(words[j]).includes('k')) out.unshift(_rhemaDisplaySurface(words[j--][0]));
  return out.join(' ');
}
// A verse's words as one line of text (copying): Hebrew as printed, with
// maqaf and paseq and the qere in place of its ketiv.
function _rhemaOrigVerseText(words, hebrew) {
  if (!hebrew) return words.map(w => w[0]).join(' ');
  let out = '';
  for (const w of words) {
    if (_rhemaHebHidden(w)) continue;
    const f = _rhemaHebFlags(w);
    out += w[0] + (f.includes('m') ? '־' : f.includes('p') ? ' ׀ ' : ' ');
  }
  return out.trim();
}
// One line for the word sheet: where the written and the read text differ.
function _rhemaHebKetivNoteHtml(book, c, v, i) {
  const words = (window.RhemaHebrewOT?.text?.[book] || {})[String(c)]?.[String(v)] || [];
  const w = words[Number(i)];
  const f = _rhemaHebFlags(w);
  if (!f) return '';
  const he = t => `<span class="rhema-hebrew-text" lang="he" dir="rtl">${_escapeRhemaAttr(t)}</span>`;
  if (f.includes('q')) {
    const k = _rhemaHebKetivFor(words, Number(i));
    return k ? `<div class="rhw-alt">Written (ketiv): ${he(k)}. Read (qere) as shown.</div>` : '';
  }
  if (f.includes('r')) return `<div class="rhw-alt">Read (qere), though not in the written text.</div>`;
  if (f.includes('w')) return `<div class="rhw-alt">Written (ketiv), but not read: there is no qere for it.</div>`;
  if (f.includes('k')) return `<div class="rhw-alt">Written (ketiv); the word after it (qere) is read instead.</div>`;
  return '';
}

// The reader paints first and fills in the in-context English when the book's
// file arrives (in place, so the scroll position never jumps).
function _rhemaEnsureHebIL() {
  if (!isRhemaOTBook(_rhemaBook) || getCurrentOriginalLanguageLayer() !== 'hebrew' || _rhemaHebILData(_rhemaBook)) return;
  const book = _rhemaBook;
  _rhemaLoadHebIL(book).then(d => {
    if (!d || _rhemaBook !== book || getCurrentOriginalLanguageLayer() !== 'hebrew') return;
    document.querySelectorAll('#rhemaVerseDisplay .rhema-chapter-block[data-ochapter]').forEach(block => {
      const oc = block.dataset.ochapter, ov = block.dataset.overse;
      block.querySelectorAll('.rhema-word[data-idx]').forEach(el => {
        const he = _rhemaHebEnglish(book, oc, ov, el.dataset.idx);
        if (!he.text) return;
        let g = el.querySelector('.rhema-gloss');
        if (!g) { g = document.createElement('span'); g.className = 'rhema-gloss'; el.appendChild(g); }
        g.textContent = he.text;
      });
    });
    if (document.getElementById('rhemaInterlinearModal')?.classList.contains('open') && _rhemaInterlinearRef) _rhemaRenderInterlinear(_rhemaInterlinearRef);
  });
}

// ── Hebrew in the reader's own English version ───────────────────────────────
// The Berean table gives the BSB's English for every Hebrew word. For any other
// version (NIV, NKJV, KJV, NASB…), the same bridge the Greek uses finds that
// word's English inside the version's own verse: seeded by the BSB wording, the
// word's lexicon meanings, and how this version renders the same Hebrew word in
// the rest of the chapter. Computed on the device from the reader's own text.
// Meaning-based / paraphrase versions: no position-only guesses (graded on
// sample chapters: the NLT's ≈ guesses were right only half the time).
const RHEMA_LOOSE_VERSIONS = new Set(['NLT', 'MSG', 'CEV', 'GNT', 'NIRV', 'T4T', 'FBV', 'ERV', 'ICB', 'TLB', 'NCV']);
function _rhemaBridgeOpts(ver) { return { loose: RHEMA_LOOSE_VERSIONS.has(String(ver || '').toUpperCase()) }; }
// Every English word the BSB uses for each Hebrew word across the Old
// Testament (scripts/build-hebrew-renderings.py): lets the matcher recognize
// other versions' wording ("lives", "settled" for יָשַׁב). Loaded once.
let _rhemaHebRend = null, _rhemaHebRendP = null;
function _rhemaLoadHebRend() {
  if (_rhemaHebRend || _rhemaHebRendP) return _rhemaHebRendP || Promise.resolve(_rhemaHebRend);
  _rhemaHebRendP = fetch(`data/hebrew-renderings.json?v=${RHEMA_HEB_IL_VERSION}`).then(r => (r.ok ? r.json() : null)).catch(() => null).then(d => {
    _rhemaHebRendP = null;
    if (d) {
      _rhemaHebRend = d;
      // Anything worked out before it arrived is redone with it.
      _rhemaHebMeaningsCache.clear(); _rhemaHebItemsCache.clear(); _rhemaHebVerWordsCache.clear(); _rhemaHebVerLexCache.clear();
    }
    return d;
  });
  return _rhemaHebRendP;
}
const _rhemaHebItemsCache = new Map();   // book|c|v -> bridge items
const _rhemaHebVerLexCache = new Map();  // ver|book|englishChapter -> learned table
const _rhemaHebVerWordsCache = new Map();
function _rhemaHebBridgeItems(book, oc, ov) {
  const k = `${book}|${oc}|${ov}`;
  if (_rhemaHebItemsCache.has(k)) return _rhemaHebItemsCache.get(k);
  const words = (window.RhemaHebrewOT?.text?.[book] || {})[String(oc)]?.[String(ov)] || [];
  const items = words.map((w, i) => {
    // A ketiv the text reads as the qere after it: no English of its own.
    if (_rhemaHebHidden(w)) return { bsb: '', verb: false, gloss: '', meanings: [], key: '' };
    const il = _rhemaHebILWord(book, oc, ov, i);
    let d = null;
    try { d = _rhemaMeaningDecision(_rhemaResolveWord(w, book, oc), { layer: 'hebrew', book, chapter: oc, verse: ov }); } catch {}
    const s = String(w[1] || '');
    return {
      bsb: il ? il.en : null,
      verb: /(^|\| )V-/.test(il?.ps || ''),
      gloss: String((d && d.gloss) || '').split(/[;,(]/)[0],
      meanings: _rhemaHebMeanings(s),
      key: s ? 'H' + s : '',
    };
  });
  // Cache only once everything it's built from has arrived.
  if (window.RhemaHebrewLexicon && _rhemaHebILData(book)) _rhemaHebItemsCache.set(k, items);
  if (_rhemaHebItemsCache.size > 600) _rhemaHebItemsCache.delete(_rhemaHebItemsCache.keys().next().value);
  return items;
}
// Every English word translators use for a Hebrew word: Strong's list of the
// KJV's renderings, read whole ("ever(-lasting)" -> everlasting, "plenteous(-
// ness)" -> plenteousness, "(n-)ever" -> never), plus its short meaning. The
// definition prose ("a primitive root…") is left out: it isn't English the
// word is ever translated with.
function _rhemaKjvDefWords(kjv) {
  const out = [];
  String(kjv || '').replace(/[X+]/g, ' ').split(/,(?![^()]*\))/).forEach(item => {
    let it = item.trim();
    const m = it.match(/^\(([a-z]+)-\)\s*(.*)$/);
    if (m) { out.push(m[1] + m[2]); it = m[2]; }
    const base = it.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    if (base) out.push(base);
    for (const sm of it.matchAll(/([A-Za-z]+)\(-\s*([a-z]+)(?:,\s*-\s*([a-z]+))*\)/g)) {
      for (const suf of sm[0].slice(sm[1].length + 1, -1).split(',')) {
        const x = suf.replace(/[-\s]/g, '');
        if (x) out.push(sm[1] + x);
      }
    }
    for (const sm of it.matchAll(/\(([^)]*)\)/g)) { const x = sm[1].replace(/-/g, ' ').trim(); if (x && !/^[a-z]{1,3}$/.test(x)) out.push(x); }
  });
  return out;
}
const _rhemaHebMeaningsCache = new Map();
function _rhemaHebMeanings(strongs) {
  const k = String(strongs || '');
  if (_rhemaHebMeaningsCache.has(k)) return _rhemaHebMeaningsCache.get(k);
  if (!window.RhemaHebrewLexicon) return []; // not loaded yet: don't cache an empty list
  const lex = window.RhemaHebrewLexicon[k] || {};
  const words = new Set();
  for (const phrase of [lex.gloss || '', ..._rhemaKjvDefWords(lex.kjv_def), (_rhemaHebRend && _rhemaHebRend[k]) || '']) {
    for (const w of String(phrase).toLowerCase().split(/[^a-z]+/)) if (w.length > 2 && !(typeof _DEEP_GLUE_WORDS !== 'undefined' && _DEEP_GLUE_WORDS.has(w))) words.add(w);
  }
  const out = [...words].slice(0, 120);
  _rhemaHebMeaningsCache.set(k, out);
  return out;
}
// The English verse for a Hebrew (MT) verse, or null for a psalm title.
function _rhemaHebEngRef(book, oc, ov) {
  const e = _rhemaVersificationFor(book, 'hebrew')?.o2e.get(`${Number(oc)}:${Number(ov)}`);
  if (e && e.endsWith(':title')) return null;
  return e ? e.split(':') : [String(oc), String(ov)];
}
// How this version renders each Hebrew word across the English chapter.
function _rhemaHebVersionLexicon(ver, book, ec) {
  const list = _rhemaVerseList(book, ec);
  const avail = list.filter(v => _rhemaVersionChapterText(ver, book, ec, v)).length;
  const key = `${ver}|${book}|${ec}`;
  const cached = _rhemaHebVerLexCache.get(key);
  if (cached && cached.avail >= avail) return cached.table;
  const table = new Map();
  for (const ev of list) {
    const text = _rhemaVersionChapterText(ver, book, ec, ev);
    if (!text) continue;
    const [oc, ov] = _rhemaOrigRef(book, ec, ev, 'hebrew');
    const items = _rhemaHebBridgeItems(book, oc, ov);
    if (!items.length) continue;
    const copy = items.map(it => ({ ...it }));
    RhemaAlign.learnRenderings(copy, RhemaAlign.bridgeToVersion(copy, text, _rhemaBridgeOpts(ver)), table);
  }
  _rhemaHebVerLexCache.set(key, { table, avail });
  if (_rhemaHebVerLexCache.size > 24) _rhemaHebVerLexCache.delete(_rhemaHebVerLexCache.keys().next().value);
  return table;
}
// One { text, kind } per Hebrew word of MT verse oc:ov in the reader's version
// (kind: exact · match · inferred · none · ''), with .version set. null when the
// reader is on the BSB, or the version's verse isn't on the device yet.
function _rhemaHebVersionWords(book, oc, ov) {
  if (!window.RhemaAlign || !_rhemaHebILData(book) || !window.RhemaHebrewOT?.text?.[book]) return null;
  const ver = _rhemaReaderVersion();
  if (!ver || ver === 'BSB') return null;
  const er = _rhemaHebEngRef(book, oc, ov);
  if (!er) return null;
  const [ec, ev] = er;
  const text = _rhemaVersionChapterText(ver, book, ec, ev);
  if (!text) return null;
  const ck = `${ver}|${book}|${oc}|${ov}|${text.length}|${_rhemaHebVerLexCache.get(`${ver}|${book}|${ec}`)?.avail || 0}`;
  if (_rhemaHebVerWordsCache.has(ck)) return _rhemaHebVerWordsCache.get(ck);
  const items = _rhemaHebBridgeItems(book, oc, ov).map(it => ({ ...it }));
  if (!items.length) return null;
  let out;
  try {
    if (text === _rhemaEnglishText(book, ec, ev, 'BSB')) {
      // Same wording as the BSB here (the MSB's Old Testament): exact.
      out = RhemaAlign.bsbRenderings(items.map(it => it.bsb));
    } else {
      let table = null;
      try { table = _rhemaHebVersionLexicon(ver, book, ec); } catch {}
      if (table) items.forEach(it => { it.learned = RhemaAlign.learnedFor(table, it.key); });
      out = RhemaAlign.bridgeToVersion(items, text, _rhemaBridgeOpts(ver));
    }
  } catch { return null; }
  out.version = ver;
  const fk = `${ver}|${book}|${oc}|${ov}|${text.length}|${_rhemaHebVerLexCache.get(`${ver}|${book}|${ec}`)?.avail || 0}`;
  if (window.RhemaHebrewLexicon) _rhemaHebVerWordsCache.set(fk, out); // not before its meanings have arrived
  if (_rhemaHebVerWordsCache.size > 800) _rhemaHebVerWordsCache.delete(_rhemaHebVerWordsCache.keys().next().value);
  return out;
}
// The English for Hebrew word i of MT verse c:v as the reader's version has it:
// { text, ver, kind }. The version's own words when they're found; otherwise
// the BSB's (kind 'bsb'); text '' when neither has a separate word for it.
function _rhemaHebEnglish(book, c, v, i) {
  const il = _rhemaHebILWord(book, c, v, i);
  const vw = _rhemaHebVersionWords(book, c, v);
  const r = vw?.[Number(i)];
  if (r && r.text && r.kind !== '') return { text: r.text, ver: vw.version, kind: r.kind };
  if (r && r.kind === 'none') return { text: '', ver: vw.version, kind: 'none' };
  const bsb = il?.en ? String(il.en).replace(/\[[^\]]*\]\s*/g, '').replace(/[{}]/g, '').trim() : '';
  return { text: bsb, ver: 'BSB', kind: bsb ? (vw ? 'bsb' : 'exact') : (il ? 'none' : '') };
}
// BSB wording without brackets / braces, for comparing and showing.
function _rhemaHebPlain(t) { return String(t || '').replace(/\[[^\]]*\]\s*/g, '').replace(/[{}]/g, '').trim(); }
// Label for credits: which version the English comes from.
function _rhemaHebEnglishLabel() {
  const v = _rhemaReaderVersion();
  return v && v !== 'BSB' ? `${v} (found with the help of the BSB’s word-by-word tables)` : 'BSB';
}

// ── Who does what (MACULA Hebrew) ────────────────────────────────────────────
// Per book: for each Hebrew word, a verb's semantic roles (who does it, to what
// or whom, who causes it), who its built-in subject is, who a pronoun refers to,
// and the Septuagint's Greek word here. Built by scripts/build-hebrew-roles.py.
const _rhemaHebRoles = new Map();
function _rhemaHebRolesData(book) { const d = _rhemaHebRoles.get(book); return d && typeof d.then !== 'function' ? d : null; }
function _rhemaLoadHebRoles(book) {
  if (!book || !isRhemaOTBook(book)) return Promise.resolve(null);
  const cur = _rhemaHebRoles.get(book);
  if (cur) return typeof cur.then === 'function' ? cur : Promise.resolve(cur);
  const p = fetch(`data/hebrew-roles/${book}.json?v=${RHEMA_HEB_IL_VERSION}`)
    .then(r => (r.ok ? r.json() : null)).catch(() => null)
    .then(d => { if (d) _rhemaHebRoles.set(book, d); else _rhemaHebRoles.delete(book); return d; });
  _rhemaHebRoles.set(book, p);
  return p;
}
function _rhemaHebRoleWord(book, c, v, i) {
  const e = _rhemaHebRolesData(book)?.[String(c)]?.[String(v)]?.[Number(i)];
  return e && typeof e === 'object' ? e : null;
}
// A short, plain note on what kind of action a verb is.
function _rhemaHebVerbNote(code) {
  const seg = String(code || '').split(' | ').find(x => /^V-/.test(x)) || '';
  const [, stem, formFull] = seg.split('-');
  const [form, mood] = String(formFull || '').split('.');
  const notes = [];
  // What the form usually signals; Hebrew forms are flexible, so "often".
  const F = { Perf: 'often past / completed', Imperf: 'future, repeated or “may”', ConsecImperf: 'and… (main story verb)', ConjPerf: 'often “and (then) will…”',
    ConjImperf: 'and… / often “so that”', Imp: 'a command or request', Inf: 'to…', InfAbs: 'often emphasis or command', Prtcpl: 'ongoing (…ing)', QalPassPrtcpl: 'passive (…ed)' };
  if (mood === 'Jus') notes.push('let it…');
  else if (mood === 'Cohort' || mood === 'h') notes.push('let me / let us…');
  else if (F[form]) notes.push(F[form]);
  const S = { Nifal: 'often passive / reflexive', Pual: 'passive', Hofal: 'passive', Hifil: 'often causes it', Hitpael: 'often reflexive', Piel: 'often “make…” / result' };
  if (S[stem]) notes.push(S[stem]);
  return notes.join(' · ');
}
function _rhemaHebWho(e, book, oc, ov) {
  const T = (_rhemaText()[book] || {});
  const PRON = /^(?:he|him|his|she|her|it|its|they|them|their|you|your|me|my|we|us|our|himself|herself|itself|themselves)$/i;
  const chip = ([c, v, i, eng]) => {
    const w = T[String(c)]?.[String(v)]?.[i];
    // The word's own short gloss ("earth", "God"); the version's phrasing only if none.
    let label = String(eng || '').trim() || _rhemaHebEnglish(book, c, v, i).text.replace(/^(?:and|then|now|so|but|let)\s+/i, '');
    // A pronoun ("him") → who it is ("him = Isaac").
    const r = _rhemaHebRoleWord(book, c, v, i);
    if (r?.p && (PRON.test(label) || /\b(?:him|her|them|it)$/i.test(label))) {
      const who = String(r.p[3] || '').trim();
      if (who) label = `${PRON.test(label) ? label : label.split(' ').pop()} = ${who}`;
    }
    const here = String(c) === String(oc) && String(v) === String(ov);
    const where = here ? '' : `<small>${String(c) === String(oc) ? `v. ${v}` : `${c}:${v}`}</small>`;
    const surf = w ? `<span class="rhema-hebrew-text">${_rhemaDisplaySurface(w[0])}</span>` : '';
    return here
      ? `<button type="button" class="rhs-chip" onclick="openRhemaSheet(${i},'${v}','${c}')"><b>${_escapeRhemaAttr(label)}</b>${surf}</button>`
      : `<span class="rhs-chip rhs-chip-far"><b>${_escapeRhemaAttr(label)}</b>${surf}${where}</span>`;
  };
  const by = k => (e.f || []).filter(a => a[0] === k).map(a => a.slice(1));
  const AA = by('AA'), A0 = by('A0'), A1 = by('A1'), A2 = by('A2');
  const rows = [];
  if (AA.length) {
    rows.push(['Who makes it happen', AA.map(chip).join('')]);
    if (A0.length) rows.push(['Made to do / be it', A0.map(chip).join('')]);
  } else if (A0.length) rows.push(['Who', A0.map(chip).join('')]);
  else if (e.s) rows.push(['Who', chip(e.s) + '<span class="rhs-hint">built into the verb</span>']);
  if (A1.length) rows.push(['What / whom', A1.map(chip).join('')]);
  if (A2.length) rows.push(['To / for whom', A2.map(chip).join('')]);
  return rows;
}
function _rhemaHebrewSentenceMap(book, oc, ov) {
  const esc = _escapeRhemaAttr;
  if (!_rhemaHebRolesData(book) || !_rhemaHebILData(book)) {
    Promise.all([_rhemaLoadHebRoles(book), _rhemaLoadHebIL(book)]).then(([a, b]) => {
      if (a && b && _rhemaBook === book && _rhemaSyntaxMode) renderRhemaVerse();
    });
    return '<div class="rhs-map"><p class="rhs-intro">Loading who does what…</p></div>';
  }
  const words = (_rhemaText()[book] || {})[String(oc)]?.[String(ov)] || [];
  const cards = [], refs = [];
  words.forEach((w, i) => {
    const e = _rhemaHebRoleWord(book, oc, ov, i);
    if (!e) return;
    const il = _rhemaHebILWord(book, oc, ov, i);
    if (e.f || e.s) {
      const rows = _rhemaHebWho(e, book, oc, ov);
      const note = _rhemaHebVerbNote(il?.ps);
      cards.push(`<div class="rhs-act">
        <button type="button" class="rhs-verb" onclick="openRhemaSheet(${i},'${ov}','${oc}')">
          <span class="rhema-hebrew-text">${_rhemaDisplaySurface(w[0])}</span>
          <b>${esc(_rhemaHebEnglish(book, oc, ov, i).text || (window.RhemaHebrewLexicon?.[w[1]]?.gloss) || '')}</b>
          ${note ? `<small>${esc(note)}</small>` : ''}
        </button>
        ${rows.map(([k, v]) => `<div class="rhs-row"><span class="rhs-k">${k}</span><div class="rhs-v">${v}</div></div>`).join('')}
      </div>`);
    }
    if (e.p && !(e.f || e.s)) {
      const [c, v, j, eng] = e.p;
      const tgt = _rhemaHebEnglish(book, c, v, j).text || eng;
      const here = _rhemaHebEnglish(book, oc, ov, i).text;
      refs.push(`<li><span class="rhema-hebrew-text">${_rhemaDisplaySurface(w[0])}</span>${here ? ` “${esc(here)}”` : ''} — points back to <b>${esc(String(tgt || '').replace(/^(?:and|the)\s+/i, ''))}</b>${String(c) === String(oc) && String(v) === String(ov) ? '' : ` <small>(${String(c) === String(oc) ? 'v. ' + v : c + ':' + v})</small>`}</li>`);
    }
  });
  if (!cards.length && !refs.length) return '<div class="rhs-map"><p class="rhs-intro">No verbs with tagged roles in this verse (it may be a list, a title or a sentence without a verb).</p></div>';
  return `<div class="rhs-map">
    <p class="rhs-intro">Who does what in this verse, as tagged by MACULA Hebrew, in Hebrew word order. Tap any word to study it.</p>
    ${cards.join('')}
    ${refs.length ? `<div class="rhs-sub">Who’s who</div><ul class="rhs-refs">${refs.join('')}</ul>` : ''}
    <p class="rhs-credit">Roles and who-is-who links: MACULA Hebrew’s tagging (Clear Bible &amp; Groves Center, CC BY 4.0). Some links are judgment calls; check the context. English: ${esc(_rhemaHebEnglishLabel())}.</p>
  </div>`;
}

// Plain-English Hebrew grammar. Reads the Berean parsing code (falls back to
// the OSHB code) and explains each part the way a teacher would.
const RHEMA_HEB_PREFIX = {
  'Conj-w': { say: 'and', name: 'Conjunction “and” (וְ)', explain: 'The little word “and” joined to the front of the word. In stories it often reads as “then” or “so”.' },
  'Conj': { say: 'and', name: 'Conjunction', explain: 'A joining word like “and”, “for” or “that”.' },
  'Prep-b': { say: 'in / with', name: 'Preposition “in” (בְּ)', explain: '“In”, “with”, “by” or “when”, joined to the front of the word.' },
  'Prep-l': { say: 'to / for', name: 'Preposition “to” (לְ)', explain: '“To”, “for” or “belonging to”, joined to the front of the word.' },
  'Prep-k': { say: 'like / as', name: 'Preposition “like” (כְּ)', explain: '“Like”, “as” or “about”, joined to the front of the word.' },
  'Prep-m': { say: 'from', name: 'Preposition “from” (מִ)', explain: '“From”, “out of” or “more than”, joined to the front of the word.' },
  'Prep': { say: 'preposition', name: 'Preposition', explain: 'A position or relation word: on, over, before, with.' },
  'Art': { say: 'the', name: 'Article “the” (הַ)', explain: 'Hebrew’s “the”, joined to the front of the word.' },
  'Interrog': { say: '(question)', name: 'Question marker (הֲ)', explain: 'Turns the sentence into a yes-or-no question.' },
  'Pro-r': { say: 'who / that', name: 'Relative “that” (שֶׁ)', explain: '“Who”, “which” or “that”, joined to the front of the word.' },
};
const RHEMA_HEB_STEM = {
  Qal: ['Qal', 'The basic, simple form of the verb: plain action or state (“she went”, “he was old”).'],
  Nifal: ['Niphal', 'Usually passive or reflexive: the action happens to the subject (“was created”, “hid himself”).'],
  Piel: ['Piel', 'Often brings about a state or result (“made holy”, “shattered”) or repeats an action. Older books call it “intensive”, now seen as too simple.'],
  Pual: ['Pual', 'The passive of the Piel: the subject receives the Piel action (“was shattered”).'],
  Hifil: ['Hiphil', 'Usually causative: makes someone or something do or be it (“made to go out” = “brought out”).'],
  Hofal: ['Hophal', 'The passive of the Hiphil: the subject is caused to do or be it (“was brought out”).'],
  Hitpael: ['Hithpael', 'Reflexive or back-and-forth action: doing it to or for oneself, or repeatedly (“walked about”, “prayed”, “hid themselves”).'],
  QalPass: ['Qal passive', 'An older passive of the basic form (“was taken”).'],
  Polel: ['Polel', 'A rarer form that works like the Piel.'], Polal: ['Polal', 'The passive of the Polel.'],
  Hitpolel: ['Hithpolel', 'A rarer reflexive form, much like the Hithpael.'],
  Pilpel: ['Pilpel', 'A form with a repeated syllable; works like the Piel.'], Poel: ['Poel', 'A rarer form that works like the Piel.'],
  Hishtafel: ['Hishtaphel', 'The special form of “bow down / worship” (older books call it Hithpalel).'],
  Peal: ['Peal (Aramaic)', 'Aramaic’s basic, simple form of the verb.'], Peil: ['Peil (Aramaic)', 'Aramaic passive of the basic form.'],
  Pael: ['Pael (Aramaic)', 'Aramaic’s counterpart of Hebrew’s Piel.'], Haphel: ['Haphel (Aramaic)', 'Aramaic causative, like Hebrew’s Hiphil.'],
  Aphel: ['Aphel (Aramaic)', 'Aramaic causative, like Hebrew’s Hiphil.'], Hophal: ['Hophal (Aramaic)', 'Aramaic passive causative.'],
  Hitpeel: ['Hithpeel (Aramaic)', 'Aramaic passive or reflexive.'], Hitpaal: ['Hithpaal (Aramaic)', 'Aramaic reflexive/passive of the Pael.'],
  Ithpeel: ['Ithpeel (Aramaic)', 'Aramaic passive or reflexive.'], Ithpaal: ['Ithpaal (Aramaic)', 'Aramaic reflexive/passive of the Pael.'],
  Shafel: ['Shaphel (Aramaic)', 'A rare Aramaic causative.'],
};
const RHEMA_HEB_FORM = {
  Perf: ['Perfect', 'Views an action as a whole. Usually past (“he created”); with state verbs often present (“I know”); sometimes a settled certainty.'],
  Imperf: ['Imperfect', 'A flexible form: future (“he will”), ongoing or repeated (“he keeps”), or possible (“he may”, “he would”).'],
  ConsecImperf: ['Consecutive imperfect (wayyiqtol)', 'Hebrew’s main storytelling verb: “and he …”. Usually moves a past story forward, though not always in strict time order.'],
  ConjPerf: ['Consecutive perfect (weqatal)', 'Usually “and (then) he will …”, continuing future events or instructions; after past verbs it can mean “he would (regularly) …”.'],
  ConjImperf: ['Imperfect with “and”', 'An imperfect joined by “and”, often expressing purpose or result (“so that he may …”).'],
  Imp: ['Imperative', 'A command or request: “Do this!”'],
  Inf: ['Infinitive construct', 'The verb used like a noun: “to ___” or “when ___ing”. Often has “to”, “in” or “when” in front.'],
  InfAbs: ['Infinitive absolute', 'Often doubles the main verb for emphasis: “you shall surely ___”. Can also act as a command.'],
  Prtcpl: ['Participle', '“___ing”: ongoing action, or someone described by what they do (“the one who keeps”, “a shepherd”).'],
  QalPassPrtcpl: ['Passive participle', '“___ed”: describes the result of an action (“blessed”, “written”).'],
};
const RHEMA_HEB_MOOD = {
  Jus: ['Jussive', '“Let it …” / “May he …” — a wish or a command to someone else.'],
  Cohort: ['Cohortative', '“Let me …” / “Let us …” — the speaker’s resolve or wish.'],
  h: ['Cohortative (if the context fits)', '“Let me …” / “Let us …” — the speaker’s resolve or wish.'],
};
const RHEMA_HEB_PGN = {
  '1cs': ['I', 'my / me'], '1cp': ['we', 'our / us'], '2ms': ['you (one man)', 'your / you'], '2fs': ['you (one woman)', 'your / you'],
  '2mp': ['you all', 'your / you'], '2fp': ['you all (women)', 'your / you'], '3ms': ['he / it', 'his / him'], '3fs': ['she / it', 'her'],
  '3mp': ['they', 'their / them'], '3fp': ['they (women)', 'their / them'], '3cp': ['they', 'their / them'], '2cp': ['you all', 'your / you'],
};
const RHEMA_HEB_GENDER = { m: 'masculine', f: 'feminine', c: 'common', b: 'common' };
const RHEMA_HEB_NUMBER = { s: 'singular', p: 'plural', d: 'dual (a pair)' };
function _rhemaHebGNS(code) {
  // "fs", "mpc", "msd" → gender, number, state
  const m = String(code || '').match(/^([mfcb])?([spd])?([cad])?$/);
  if (!m) return [];
  const out = [];
  if (m[1]) out.push(RHEMA_HEB_GENDER[m[1]]);
  if (m[2]) out.push(RHEMA_HEB_NUMBER[m[2]]);
  return { parts: out, construct: m[3] === 'c', emphatic: m[3] === 'd' };
}
// Berean code → { prefixes: [...], core: { kind, label, rows: [...] }, suffixes: [...] }
// `oshb` (optional): the word's OSHB morphology, which marks the endings the
// Berean code folds into "3fs": the direction ending ה ("toward", Sd) and the
// lengthened ending ה (Sh). Neither means "her".
function _rhemaParseHebCode(code, oshb = '') {
  const segs = String(code || '').split(' | ').map(x => x.trim()).filter(Boolean);
  // Pronoun endings, incl. the "energic" variants (1cse, 2fs2…) and lists ("1cs, Pn").
  const isSuffix = x => x.split(/,\s*/).every(y => /^[123][mfc][sp][e2]?$/.test(y) || y === 'Pn');
  let coreAt = -1;
  segs.forEach((x, i) => { if (!isSuffix(x)) coreAt = i; });
  const prefixSegs = coreAt > 0 ? segs.slice(0, coreAt).flatMap(x => x.split(/,\s*/)) : [];
  const coreSeg = coreAt >= 0 ? segs[coreAt] : '';
  const suffixSegs = segs.slice(coreAt + 1).flatMap(x => x.split(/,\s*/));
  const oshbEnd = String(oshb || '').match(/\/S([dhn])\b/)?.[1] || '';
  const prefixes = prefixSegs.map(x => ({ code: x, ...(RHEMA_HEB_PREFIX[x] || { say: x, name: x, explain: '' }) }));
  const rows = [];
  let kind = 'word', label = 'Word';
  const parts = coreSeg.split('-');
  const head = parts[0];
  if (head === 'V') {
    kind = 'verb'; label = 'Verb';
    const stem = RHEMA_HEB_STEM[parts[1]] || [parts[1], ''];
    const [form, mood] = String(parts[2] || '').split('.');
    const f = RHEMA_HEB_FORM[form] || [form, ''];
    rows.push({ label: 'Stem', value: stem[0], desc: stem[1] });
    rows.push({ label: 'Form', value: f[0], desc: f[1] });
    if (mood && RHEMA_HEB_MOOD[mood]) rows.push({ label: 'Mood', value: RHEMA_HEB_MOOD[mood][0], desc: RHEMA_HEB_MOOD[mood][1] });
    let pgn = parts[3] || '';
    // Commands are always addressed to "you": the code gives only gender/number.
    if (form === 'Imp' && /^[mf][sp]$/.test(pgn)) pgn = '2' + pgn;
    if (RHEMA_HEB_PGN[pgn]) rows.push({ label: 'Who', value: RHEMA_HEB_PGN[pgn][0], desc: 'The verb’s form shows who; the subject may also be named.' });
    else if (pgn) {
      const g = _rhemaHebGNS(pgn);
      if (g.parts?.length) rows.push({ label: 'Describes', value: g.parts.join(', '), desc: g.construct ? 'Linked to the next word (“___ of”).' : '' });
    }
  } else if (head === 'N' || head === 'Adj' || head === 'Number') {
    const proper = parts[1] === 'proper';
    kind = head === 'N' ? 'noun' : head === 'Adj' ? 'adjective' : 'number';
    label = head === 'N' ? (proper ? 'Name' : 'Noun') : head === 'Adj' ? 'Adjective' : 'Number';
    const g = _rhemaHebGNS(parts[proper ? 2 : 1]);
    if (g.parts?.length) rows.push({ label: 'Form', value: g.parts.join(', '), desc: g.parts.includes('dual (a pair)') ? 'Hebrew has a special form for pairs (hands, eyes) and some measures (“two days”).' : '' });
    // A noun with a pronoun ending is written in its "construct" shape, but the
    // ending (not the next word) completes it: "his ___", "their ___".
    const hasPronounEnd = suffixSegs.some(x => /^[123]/.test(x)) && !oshbEnd;
    if (g.construct && hasPronounEnd) rows.push({ label: 'State', value: 'With a pronoun ending', desc: 'The ending works like “of”: “his ___”, “their ___”.' });
    else if (g.construct) rows.push({ label: 'State', value: 'Construct', desc: 'Linked to the next word: “___ of …”. Hebrew shows “of” by joining the two words this way.' });
    if (g.emphatic) rows.push({ label: 'State', value: 'Emphatic (Aramaic)', desc: 'Aramaic’s way of saying “the ___”.' });
  } else if (head === 'Pro') {
    kind = 'pronoun'; label = 'Pronoun';
    const t = parts[1] || '';
    if (t === 'r') rows.push({ label: 'Type', value: 'Relative', desc: '“Who”, “which”, “that” — introduces a description.' });
    else if (t === 'i') rows.push({ label: 'Type', value: 'Question', desc: '“Who?” or “what?”' });
    else if (t === 'd' || /^d/.test(t)) rows.push({ label: 'Type', value: 'Pointing', desc: '“This”, “that”, “these”.' });
    else if (RHEMA_HEB_PGN[t]) rows.push({ label: 'Means', value: RHEMA_HEB_PGN[t][0], desc: 'A stand-alone pronoun. Hebrew usually builds “he/she/they” into the verb, so beside a verb it may add emphasis or contrast; in “I am…” sentences it’s simply needed.' });
  } else if (head === 'Adv') {
    kind = 'adverb'; label = parts[1] === 'NegPrt' ? 'Negative' : 'Adverb';
    if (parts[1] === 'NegPrt') rows.push({ label: 'Means', value: 'not / no', desc: 'Says something is not so, or forbids it.' });
  } else if (head === 'DirObjM') {
    kind = 'marker'; label = 'Object marker';
    rows.push({ label: 'Job', value: 'Points to the object', desc: 'אֵת marks the specific thing being acted on (“God created → the heavens”). It has no English word, so translations leave it out.' });
  } else if (head === 'Interjection') {
    kind = 'interjection'; label = 'Interjection';
    rows.push({ label: 'Job', value: 'Exclamation', desc: '“Behold!”, “Look!”, “Oh!” — grabs attention or shows feeling.' });
  } else if (head === 'Prep' || head === 'Conj' || head === 'Art' || head === 'Interrog') {
    const d = RHEMA_HEB_PREFIX[coreSeg] || RHEMA_HEB_PREFIX[head];
    kind = 'particle'; label = d?.name || head;
    if (d?.explain) rows.push({ label: 'Job', value: d.name, desc: d.explain });
  } else if (coreSeg) {
    label = coreSeg;
  }
  const isInf = kind === 'verb' && /^Inf(\b|$)/.test(String(parts[2] || ''));
  const suffixes = suffixSegs.map(x => {
    if (x === 'Pn') return { code: x, say: '', name: 'Extra “n” ending', explain: 'An extra “n” ending; its purpose (style or emphasis) is debated. It doesn’t change the basic meaning.' };
    // OSHB marks these two; the Berean code shows them as "her" (3fs).
    if (oshbEnd === 'd') return { code: x, say: 'toward', name: 'Direction ending (ה)', explain: 'A final -āh meaning “toward ___”: סְדֹמָה “toward Sodom”, אַרְצָה “to the ground”. It is not the pronoun “her”.' };
    if (oshbEnd === 'h') return { code: x, say: '', name: 'Lengthened ending (ה)', explain: 'An extra -āh, common on commands (“come!”, “let us …”) and for style. It doesn’t add a meaning and is not the pronoun “her”.' };
    const base = x.replace(/[e2]$/, '');
    const say = RHEMA_HEB_PGN[base]?.[1] || x;
    const energic = base !== x;
    const name = energic ? 'Pronoun ending (with an extra “n”)' : 'Pronoun ending';
    let explain;
    if (isInf) explain = `Joined to an infinitive, the ending usually says who does the action (בְּהִבָּרְאָם “when they were created”), sometimes who receives it: “${say}”.`;
    else if (kind === 'verb') explain = `An object joined to the end of the verb: “${say}”.`;
    else explain = `Joined to the end: “${say}”.`;
    if (energic) explain += ' The extra “n” before it is a stylistic (“energic”) form.';
    return { code: x, say, name, explain };
  });
  return { prefixes, core: { code: coreSeg, kind, label, rows }, suffixes };
}

const HEBREW_POS = {
  A: 'adjective',
  C: 'conjunction',
  D: 'adverb',
  N: 'noun',
  P: 'pronoun',
  R: 'preposition',
  S: 'suffix',
  T: 'article / direct object marker',
  V: 'verb',
};

const HEBREW_STEM = {
  q: 'Qal', N: 'Niphal', p: 'Piel', P: 'Pual', h: 'Hiphil', H: 'Hophal',
  t: 'Hithpael', o: 'Polel', O: 'Polal', r: 'Hithpolel', m: 'Poel',
  M: 'Poal', k: 'Palel', K: 'Pulal', Q: 'Qal passive', l: 'Pilpel',
  L: 'Polpal', f: 'Hithpalpel', D: 'Nithpael', j: 'Pealal', i: 'Pilel',
  u: 'Hothpaal', c: 'Tiphil', v: 'Hishtaphel', w: 'Nithpalel', y: 'Nithpoel',
  z: 'Hithpoel',
};

const HEBREW_CONJ = {
  p: 'perfect', q: 'sequential perfect', i: 'imperfect', w: 'sequential imperfect',
  h: 'cohortative', j: 'jussive', v: 'imperative', r: 'participle active',
  s: 'participle passive', a: 'infinitive absolute', c: 'infinitive construct',
};

const HEBREW_GENDER = { m: 'masculine', f: 'feminine', b: 'common' };
const HEBREW_NUMBER = { s: 'singular', p: 'plural', d: 'dual' };
const HEBREW_STATE = { a: 'absolute', c: 'construct', d: 'determined' };
const HEBREW_PERSON = { 1: '1st person', 2: '2nd person', 3: '3rd person' };

function _decodeHebrewMorphPart(part) {
  const raw = String(part || '').replace(/^H/, '');
  if (!raw) return [];
  const pos = raw[0];
  const body = raw.slice(1);
  const rows = [];
  if (HEBREW_POS[pos]) rows.push({ label: 'Part of Speech', value: HEBREW_POS[pos], desc: '' });
  if (pos === 'V') {
    if (HEBREW_STEM[body[0]]) rows.push({ label: 'Stem / Binyan', value: HEBREW_STEM[body[0]], desc: '' });
    if (HEBREW_CONJ[body[1]]) rows.push({ label: 'Conjugation', value: HEBREW_CONJ[body[1]], desc: '' });
    if (HEBREW_PERSON[body[2]]) rows.push({ label: 'Person', value: HEBREW_PERSON[body[2]], desc: '' });
    if (HEBREW_GENDER[body[3]]) rows.push({ label: 'Gender', value: HEBREW_GENDER[body[3]], desc: '' });
    if (HEBREW_NUMBER[body[4]]) rows.push({ label: 'Number', value: HEBREW_NUMBER[body[4]], desc: '' });
  } else if (['N', 'A', 'P', 'S'].includes(pos)) {
    const type = body[0];
    if (pos === 'N' && type === 'p') rows.push({ label: 'Noun Type', value: 'proper noun', desc: '' });
    if (pos === 'N' && type === 'c') rows.push({ label: 'Noun Type', value: 'common noun', desc: '' });
    const offset = pos === 'S' ? 0 : 1;
    if (HEBREW_GENDER[body[offset]]) rows.push({ label: 'Gender', value: HEBREW_GENDER[body[offset]], desc: '' });
    if (HEBREW_NUMBER[body[offset + 1]]) rows.push({ label: 'Number', value: HEBREW_NUMBER[body[offset + 1]], desc: '' });
    if (HEBREW_STATE[body[offset + 2]]) rows.push({ label: 'State', value: HEBREW_STATE[body[offset + 2]], desc: '' });
  } else if (pos === 'T' && body) {
    rows.push({ label: 'Marker', value: body === 'd' ? 'definite article' : body === 'o' ? 'direct object marker' : body, desc: '' });
  }
  if (!rows.length) rows.push({ label: 'Morphology', value: part, desc: 'Raw OSHB/MorphHB morphology code.' });
  return rows;
}

function renderHebrewParsing(surface, strongs, morph, lemma) {
  const esc = _escapeRhemaAttr;
  const ctx = window._rhemaWordCtx || {};
  const il = ctx.book ? _rhemaHebILWord(ctx.book, ctx.chapter, ctx.verse, ctx.idx) : null;
  if (ctx.book && !_rhemaHebRolesData(ctx.book)) {
    const wantR = `${ctx.book}|${ctx.chapter}|${ctx.verse}|${ctx.idx}`;
    _rhemaLoadHebRoles(ctx.book).then(d => {
      const now = window._rhemaWordCtx || {};
      if (!d || `${now.book}|${now.chapter}|${now.verse}|${now.idx}` !== wantR) return;
      const el = document.getElementById('rhemaHebPanel');
      if (el) el.outerHTML = renderHebrewParsing(surface, strongs, morph, lemma);
    });
  }
  if (ctx.book && !il && !_rhemaHebILData(ctx.book)) {
    // Fetch the book's word table, then redraw this panel if it's still open.
    const want = `${ctx.book}|${ctx.chapter}|${ctx.verse}|${ctx.idx}`;
    _rhemaLoadHebIL(ctx.book).then(d => {
      const now = window._rhemaWordCtx || {};
      if (!d || `${now.book}|${now.chapter}|${now.verse}|${now.idx}` !== want) return;
      const el = document.getElementById('rhemaHebPanel');
      if (el) el.outerHTML = renderHebrewParsing(surface, strongs, morph, lemma);
    });
  }
  const lex = (window.RhemaHebrewLexicon || {})[strongs] || {};
  const prep = !strongs ? RHEMA_HEB_INSEP_PREP[_rhemaHebPrepCode([surface, strongs, morph, lemma])] : null;
  const meaning = lex.gloss || lex.brief || (prep ? `${prep.heb} ${prep.gloss}` : '');
  const shown = _rhemaDisplaySurface(surface);
  const hereEn = ctx.book ? _rhemaHebEnglish(ctx.book, ctx.chapter, ctx.verse, ctx.idx) : { text: '', ver: 'BSB', kind: '' };
  const code = il?.ps || '';
  const parsed = code ? _rhemaParseHebCode(code, morph) : _rhemaParseHebCode(_rhemaOshbToBereanCode(morph), morph);
  // OSHB morphology starts with the language: H (Hebrew) or A (Aramaic).
  const isAramaic = /^A/.test(String(morph || ''));
  // Shown by the English reference (Hebrew Malachi 3:19 is Malachi 4:1).
  const engAt = ctx.book ? _rhemaHebEngRef(ctx.book, ctx.chapter, ctx.verse) : null;
  const ref = ctx.book ? `${_rhemaBookName(ctx.book)} ${engAt ? engAt.join(':') : `${ctx.chapter}:${ctx.verse}`}` : '';

  // Who's acting / who a pronoun means (MACULA Hebrew).
  const role = ctx.book ? _rhemaHebRoleWord(ctx.book, ctx.chapter, ctx.verse, ctx.idx) : null;
  let whoHtml = '';
  if (role && (role.f || role.s)) {
    const rows = _rhemaHebWho(role, ctx.book, ctx.chapter, ctx.verse);
    if (rows.length) whoHtml = `<div class="rhw-who">${rows.map(([k, v]) => `<div class="rhs-row"><span class="rhs-k">${k}</span><div class="rhs-v">${v}</div></div>`).join('')}</div>`;
  } else if (role?.p) {
    const [c, v, j, eng] = role.p;
    const tgt = _rhemaHebEnglish(ctx.book, c, v, j).text || eng;
    whoHtml = `<div class="rhw-who"><div class="rhs-row"><span class="rhs-k">Points back to</span><div class="rhs-v"><span class="rhs-chip rhs-chip-far"><b>${esc(String(tgt || '').replace(/^(?:and|the)\s+/i, ''))}</b>${String(c) === String(ctx.chapter) && String(v) === String(ctx.verse) ? '' : `<small>${c}:${v}</small>`}</span></div></div></div>`;
  }

  // 1) What it means right here.
  const hero = `<div class="rhw-hero">
      ${hereEn.text ? `<div class="rhw-k">In this verse${ref ? ` <span>${esc(ref)}</span>` : ''}</div>
        <div class="rhw-here">“${esc(hereEn.text)}”<small>${esc(hereEn.ver)}</small></div>${hereEn.kind === 'bsb' && il?.en ? `<div class="rhw-alt">Not pinned down in the ${esc(_rhemaReaderVersion())} wording; the BSB’s word is shown.</div>` : ''}${hereEn.ver !== 'BSB' && il?.en && _rhemaHebPlain(il.en) !== _rhemaHebPlain(hereEn.text) ? `<div class="rhw-alt">BSB: “${esc(_rhemaHebPlain(il.en))}”</div>` : ''}`
      : il ? `<div class="rhw-k">In this verse</div><div class="rhw-here rhw-none">No separate English word<small>its meaning is carried by the words around it</small></div>`
      : `<div class="rhw-k">Meaning</div><div class="rhw-here">${esc(meaning || 'Hebrew word')}</div>`}
      <div class="rhw-say"><span class="rhema-hebrew-text">${esc(shown)}</span>${il?.tr ? `<span class="rhw-tr">${esc(il.tr)}</span>` : ''}${isAramaic ? '<span class="rhw-aram">Aramaic</span>' : ''}</div>
      ${ctx.book ? _rhemaHebKetivNoteHtml(ctx.book, ctx.chapter, ctx.verse, ctx.idx) : ''}
      ${whoHtml}
    </div>`;

  // 2) The word's parts: prefixes + core + endings.
  const chip = (cls, big, small) => `<span class="rhw-part ${cls}"><b>${esc(big)}</b><small>${esc(small)}</small></span>`;
  const coreBig = meaning || parsed.core.label;
  const pieces = [
    ...parsed.prefixes.map(x => chip('pre', x.say, x.name.replace(/\s*\(.*\)$/, ''))),
    chip('core', coreBig, parsed.core.label.toLowerCase()),
    ...parsed.suffixes.filter(x => x.say).map(x => chip('suf', x.say, x.name.toLowerCase())),
  ];
  const anatomy = pieces.length > 1
    ? `<div class="rhw-sub">Built from</div><div class="rhw-parts">${pieces.join('<span class="rhw-plus">+</span>')}</div>`
    : '';

  // 3) Grammar, in plain words.
  const rows = [
    ...parsed.prefixes.filter(x => x.explain).map(x => ({ label: 'Front', value: x.name, desc: x.explain })),
    { label: 'Word', value: parsed.core.label + (meaning ? ` · “${meaning}”` : ''), desc: prep ? prep.explain : '' },
    ...parsed.core.rows,
    ...parsed.suffixes.filter(x => x.explain).map(x => ({ label: 'Ending', value: x.say ? `${x.name}: ${x.say}` : x.name, desc: x.explain })),
  ];
  const grid = `<div class="rhw-sub">Grammar, in plain words</div><div class="rhema-parsing-grid">` +
    rows.map(r => `
      <div class="rhema-parse-row">
        <div class="rhema-parse-label">${esc(r.label)}</div>
        <div>
          <div class="rhema-parse-value">${esc(r.value)}</div>
          ${r.desc ? `<div class="rhema-parse-desc">${esc(r.desc)}</div>` : ''}
        </div>
      </div>`).join('') + `</div>`;
  const codes = `<details class="rhw-codes"><summary>Technical codes</summary>
      ${code ? `<div>Berean parsing: <code>${esc(code)}</code></div>` : ''}
      ${morph ? `<div>OSHB morphology: <code>${esc(morph)}</code></div>` : ''}
      ${strongs ? `<div>Strong’s: <code>H${esc(strongs)}</code></div>` : ''}
    </details>`;
  const credit = il ? `<p class="rhw-credit">English, sound and parsing for each word: Berean Bible translation tables.</p>` : '';
  return `<div id="rhemaHebPanel" class="rhw-panel">${hero}${anatomy}${grid}${codes}${credit}</div>`;
}

// OSHB morphology ("HC/Vqw3ms", "HR/Ncmsc/Sp3ms", "AVqp3mp") → a Berean-style
// code, so the same plain-English decoder works before the word table loads.
function _rhemaOshbToBereanCode(morph) {
  const raw = String(morph || '');
  const lang = raw[0] === 'A' ? 'A' : 'H';
  const parts = raw.replace(/^[HA]/, '').split('/').filter(Boolean);
  const STEM = { q: 'Qal', N: 'Nifal', p: 'Piel', P: 'Pual', h: 'Hifil', H: 'Hofal', t: 'Hitpael', Q: 'QalPass', o: 'Polel', O: 'Polal', r: 'Hitpolel', l: 'Pilpel', m: 'Poel', v: 'Hishtafel' };
  const ASTEM = { q: 'Peal', Q: 'Peil', p: 'Pael', h: 'Haphel', a: 'Aphel', H: 'Hophal', t: 'Hitpeel', i: 'Ithpeel', T: 'Hitpaal', u: 'Ithpaal', s: 'Shafel' };
  const FORM = { p: 'Perf', q: 'ConjPerf', i: 'Imperf', w: 'ConsecImperf', h: 'Imperf.Cohort', j: 'Imperf.Jus', v: 'Imp', r: 'Prtcpl', s: 'QalPassPrtcpl', a: 'InfAbs', c: 'Inf' };
  const out = [];
  let pre = [];
  for (const x of parts) {
    const pos = x[0], b = x.slice(1);
    if (pos === 'C') { pre.push('Conj-w'); continue; }
    if (pos === 'R' && parts.indexOf(x) < parts.length - 1) { pre.push('Prep'); continue; }
    if (pos === 'T' && b[0] === 'd' && parts.indexOf(x) < parts.length - 1) { pre.push('Art'); continue; }
    if (pos === 'T' && b[0] === 'i') { pre.push('Interrog'); continue; }
    if (pre.length) { out.push(pre.join(', ')); pre = []; }
    if (pos === 'V') {
      const st = (lang === 'A' ? ASTEM : STEM)[b[0]] || b[0];
      const f = FORM[b[1]] || b[1];
      const rest = b.slice(2);
      const pgn = /^[123]/.test(rest) ? rest.slice(0, 3).replace('b', 'c') : rest.slice(0, 2).replace('b', 'c') + (rest[2] === 'c' ? 'c' : '');
      out.push(`V-${st}-${f}${pgn ? '-' + pgn : ''}`);
    } else if (pos === 'N') {
      const proper = b[0] === 'p';
      const gns = proper ? b.slice(1).replace('b', 'c') : b.slice(1).replace('b', 'c').replace(/a$/, '');
      out.push(`N-${proper ? 'proper-' : ''}${gns}`);
    } else if (pos === 'A') {
      out.push(`Adj-${b.slice(1).replace('b', 'c').replace(/a$/, '')}`);
    } else if (pos === 'S') {
      if (b[0] === 'p') out.push(b.slice(1).replace('b', 'c'));
      else if (b[0] === 'n') out.push('Pn');
    } else if (pos === 'P') {
      out.push(b[0] === 'p' ? `Pro-${b.slice(1).replace('b', 'c')}` : `Pro-${b[0] || ''}`);
    } else if (pos === 'T') {
      out.push(b[0] === 'o' ? 'DirObjM' : b[0] === 'n' ? 'Adv-NegPrt' : b[0] === 'j' ? 'Interjection' : b[0] === 'd' ? 'Art' : 'Adv');
    } else if (pos === 'R') out.push('Prep');
    else if (pos === 'D') out.push('Adv');
  }
  if (pre.length) out.push(pre.join(', '));
  return out.join(' | ');
}

const RHEMA_HEB_STATS_VERSION = '3.0.611'; // every verse per rendering (Across translations)
const _rhemaHebStats = new Map(); // shard start -> data | Promise
function _rhemaLoadHebStats(strongs) {
  const n = parseInt(strongs, 10);
  if (!n || n < 1) return Promise.resolve(null);
  const start = Math.floor((n - 1) / 100) * 100 + 1;
  let p = _rhemaHebStats.get(start);
  if (!p) {
    p = fetch(`data/hebrew-word-stats/s-${String(start).padStart(4, '0')}.json?v=${RHEMA_HEB_STATS_VERSION}`)
      .then(r => (r.ok ? r.json() : null)).catch(() => null);
    _rhemaHebStats.set(start, p);
    p.then(d => { if (!d) _rhemaHebStats.delete(start); });
  }
  return p.then(d => (d && d[String(n)]) || null);
}
// Greek words that are mostly grammar ("the", "and", "him", "in"): shown only
// when they really are the main Greek equivalent.
// Greek words that stand in for grammar (the, and, him, my…) rather than
// rendering the Hebrew word's meaning; includes the older Strong's numbers
// for pronoun forms (σοῦ 4675, ἡμῶν 2257, μου 3450…).
const _RHEMA_LXX_FILLER = new Set([3588, 2532, 846, 1722, 1519, 1537, 4314, 1473, 4771, 1909, 575, 3754, 1161, 3739, 5100, 3778, 1565, 3956, 1510, 3361, 3756, 1063, 2443, 5613, 1223, 3326, 2596, 5259, 4012, 1438,
  4675, 2257, 5216, 3450, 4671, 3427, 2254, 5213, 4571, 3165, 2248, 5209, 1691, 1698, 1700, 4674, 5212, 2251, 5212, 848, 1683, 4572, 1438]);
// ── Hebrew: Across translations ──────────────────────────────────────────────
// How each English version renders a Hebrew word everywhere it appears in the
// Old Testament, with every verse behind each rendering (the Greek word study's
// "Across translations", for the Hebrew Bible). The BSB is counted in advance
// from the Berean tables (data/hebrew-word-stats, which also serves the MSB:
// its Old Testament is the BSB's wording). Any other version is counted ON THIS
// DEVICE from its own text, like the reader does: every use is lined up
// word for word, seeded by the BSB wording and the word's meanings, then
// re-tried with how that version renders the word elsewhere.
const _rhwStats = new Map();   // ver|strongs -> { ver, total, matched, none, unmatched, noText, renderings:[{text,count,refs}] }
const _rhwBusy = new Map();    // ver|strongs -> { phase, done, total, limited }
const _rhwSel = new Map();     // strongs -> selected version
const _rhwOpen = new Set();    // `${ver}|${strongs}|${i}` rows showing every verse
const _rhwBsb = new Map();     // strongs -> precomputed BSB stats (st)
const _rhwHost = new Map();    // strongs -> element id
function _rhwVersions() {
  const reader = _rhemaReaderVersion();
  const list = ['BSB', reader === 'MSB' ? 'BSB' : reader, ...(typeof _rhemaCompareList === 'function' ? _rhemaCompareList() : [])];
  const known = typeof VS_VERSIONS !== 'undefined' ? new Set(VS_VERSIONS.map(v => v.code)) : null;
  return [...new Set(list)].filter(v => v && v !== 'MSB' && (!known || known.has(v)) && !(typeof _vsBookInScope === 'function' && !_vsBookInScope(v, 'GEN') && !_vsBookInScope(v, 'PSA')));
}
function _rhwOccurrences(strongs) {
  const T = window.RhemaHebrewOT?.text || {};
  const out = [];
  for (const book of RHEMA_OT_BOOK_ORDER) {
    const B = T[book]; if (!B) continue;
    for (const c of Object.keys(B).sort((a, b) => a - b)) for (const v of Object.keys(B[c]).sort((a, b) => a - b)) {
      const words = B[c][v];
      for (let i = 0; i < words.length; i++) if (String(words[i][1]) === String(strongs)) out.push({ book, oc: c, ov: v, idx: i });
    }
  }
  return out;
}
function _rhwMissing(ver, occs) {
  if (ver === 'BSB') return [];
  const seen = new Set(), out = [];
  for (const o of occs) {
    const er = _rhemaHebEngRef(o.book, o.oc, o.ov);
    if (!er) continue;
    const k = `${o.book} ${er[0]}`;
    if (seen.has(k)) continue;
    seen.add(k);
    if (typeof _vsBookInScope === 'function' && !_vsBookInScope(ver, o.book)) continue;
    if (!_vsChapterFromMemory(ver, o.book, String(er[0]))) out.push([o.book, er[0]]);
  }
  return out;
}
const _rhwTidy = (t) => {
  const words = String(t || '').split(/\s+/).filter(Boolean);
  const isG = (w) => window.RhemaAlign && RhemaAlign.isGrammar(w.toLowerCase().replace(/[’']s$/, ''));
  let a = 0, b = words.length;
  while (a < b - 1 && isG(words[a])) a++;
  while (b - 1 > a && isG(words[b - 1])) b--;
  return words.slice(a, b).join(' ');
};
async function _rhwMeasure(strongs, ver) {
  const key = `${ver}|${strongs}`;
  if (_rhwStats.has(key) || _rhwBusy.has(key)) return;
  const busy = { phase: 'prepare', done: 0, total: 0 };
  _rhwBusy.set(key, busy);
  const redraw = () => _rhwRender(strongs);
  redraw();
  try {
    await Promise.all([_rhemaLoadDataFile('rhema-ot-hebrew.js'), _rhemaLoadDataFile('rhema-hebrew-lexicon.js'), _rhemaLoadHebRend()]).catch(() => {});
    const occs = _rhwOccurrences(strongs);
    const books = [...new Set(occs.map(o => o.book))];
    busy.phase = 'tables'; busy.total = books.length; busy.done = 0; redraw();
    for (const b of books) { await _rhemaLoadHebIL(b); busy.done++; if (busy.done % 4 === 0) redraw(); }
    const missing = _rhwMissing(ver, occs);
    if (missing.length) {
      busy.phase = 'download'; busy.total = missing.length; busy.done = 0; redraw();
      for (const [book, ch] of missing) {
        if (typeof _vsTransLimited === 'function' && _vsTransLimited(ver)) { busy.limited = true; break; }
        if (!_vsChapterFromMemory(ver, book, String(ch))) { try { await _vsEnsureChapter(ver, book, ch); } catch {} }
        busy.done++;
        if (busy.done % 3 === 0) redraw();
      }
    }
    busy.phase = 'measure'; busy.total = occs.length; busy.done = 0; redraw();
    const opts = _rhemaBridgeOpts(ver);
    const results = new Array(occs.length);
    for (let k = 0; k < occs.length; k++) {
      const o = occs[k];
      const er = _rhemaHebEngRef(o.book, o.oc, o.ov);
      if (!er) { results[k] = { noText: true }; continue; }
      const text = _rhemaVersionChapterText(ver, o.book, er[0], er[1]);
      const vk = `${o.book} ${er[0]}:${er[1]}`;
      if (!text) { results[k] = { vk, noText: true }; continue; }
      const items = _rhemaHebBridgeItems(o.book, o.oc, o.ov).map(it => ({ ...it }));
      if (!items.length) { results[k] = { vk, noText: true }; continue; }
      let r;
      try {
        r = text === _rhemaEnglishText(o.book, er[0], er[1], 'BSB')
          ? RhemaAlign.bsbRenderings(items.map(it => it.bsb))[o.idx]
          : RhemaAlign.bridgeToVersion(items, text, opts)[o.idx];
      } catch { r = null; }
      results[k] = { vk, r: r || { kind: '', text: '' }, text, items };
      if (k % 120 === 119) { busy.done = k + 1; redraw(); await new Promise(res => setTimeout(res, 0)); }
    }
    // Pass 2: how THIS version renders the word where it matched confidently,
    // to place the uses it missed or only guessed.
    const table = new Map();
    for (let k = 0; k < occs.length; k++) {
      const x = results[k];
      if (x && x.r && x.r.kind === 'match' && x.r.text) RhemaAlign.learnRenderings([{ key: 'w' }], [x.r], table);
    }
    const learned = RhemaAlign.learnedFor(table, 'w', 8);
    if (learned.length) {
      for (let k = 0; k < occs.length; k++) {
        const x = results[k];
        if (!x || !x.items || (x.r.kind === 'match' && x.r.text)) continue;
        const items = x.items.map((it, i) => (i === occs[k].idx ? { ...it, learned } : it));
        try { const r2 = RhemaAlign.bridgeToVersion(items, x.text, opts)[occs[k].idx]; if (r2 && r2.text) x.r = r2; } catch {}
      }
    }
    const tally = new Map();
    let none = 0, unmatched = 0, noText = 0, guessed = 0;
    for (const x of results) {
      if (!x || x.noText) { noText++; continue; }
      if (x.r.kind === 'none') { none++; continue; }
      if (!x.r.text) { unmatched++; continue; }
      // Accuracy first: placed only by meaning or position ("inferred", ~85%
      // right against the Strong's-tagged KJV), or by the weaker fallbacks
      // ("second", "learned" ~91–92%, "neg"), isn't counted. What's counted
      // grades 97.8% right against the KJV's tagging.
      if (x.r.kind === 'inferred' || /^(neg|second|learned)$/.test(x.r.via || '')) { guessed++; continue; }
      let shown = _rhwTidy(x.r.text);
      if (x.r.start != null && /^[A-Z][a-z]/.test(shown) && !/^(God|Lord|LORD|I)\b/.test(shown) && (x.r.start === 0 || /[.!?“"‘'(—:;]\s*$/.test(x.text.slice(0, x.r.start)))) shown = shown.charAt(0).toLowerCase() + shown.slice(1);
      const norm = shown.toLowerCase();
      if (!tally.has(norm)) tally.set(norm, { forms: new Map(), count: 0, refs: [] });
      const t = tally.get(norm);
      t.count++;
      t.forms.set(shown, (t.forms.get(shown) || 0) + 1);
      if (t.refs[t.refs.length - 1] !== x.vk) t.refs.push(x.vk);
    }
    const renderings = [...tally.values()].map(t => ({ text: [...t.forms.entries()].sort((a, b) => b[1] - a[1])[0][0], count: t.count, refs: t.refs }))
      .sort((a, b) => b.count - a.count);
    _rhwStats.set(key, { ver, total: occs.length, matched: occs.length - none - unmatched - noText - guessed, none, unmatched, noText, guessed, renderings, limited: !!busy.limited });
  } finally {
    _rhwBusy.delete(key);
    redraw();
  }
}
// Group renderings the same way for every version so they compare fairly:
// "were created", "have created", "hath created", "created them" are all
// "created" (the helper and object words belong to the sentence). The forms
// folded in are kept and shown under the bar.
const _RHW_LEAD = /^(?:was|were|is|are|be|been|being|am|art|wast|wert|has|have|had|hath|hast|hadst|shall|shalt|will|wilt|would|should|may|might|must|can|could|do|does|did|doth|didst|let|not|to)\s+/i;
const _RHW_TAIL = /\s+(?:him|her|it|them|me|us|you|thee|ye|himself|herself|itself|themselves|myself|yourself|yourselves|ourselves)$/i;
function _rhwCore(text) {
  let t = String(text || '').trim(), prev = null;
  while (prev !== t) { prev = t; t = t.replace(_RHW_LEAD, '').replace(_RHW_TAIL, '').trim(); }
  return t || String(text || '').trim();
}
function _rhwGroup(renderings) {
  const g = new Map();
  for (const r of renderings || []) {
    const core = _rhwCore(r.text);
    const k = core.toLowerCase();
    if (!g.has(k)) g.set(k, { labels: new Map(), count: 0, refs: new Set(), forms: new Map() });
    const x = g.get(k);
    x.count += r.count;
    x.labels.set(core, (x.labels.get(core) || 0) + r.count);
    if (r.text.toLowerCase() !== k) x.forms.set(r.text, (x.forms.get(r.text) || 0) + r.count);
    for (const ref of r.refs || []) x.refs.add(ref);
  }
  const order = (a, b) => a.localeCompare(b, undefined, { numeric: true });
  return [...g.values()].map(x => ({
    text: [...x.labels.entries()].sort((a, b) => b[1] - a[1])[0][0],
    count: x.count,
    forms: [...x.forms.entries()].sort((a, b) => b[1] - a[1]),
    refs: [...x.refs].sort((a, b) => {
      const [ba, ra] = a.split(' '), [bb, rb] = b.split(' ');
      const ia = RHEMA_OT_BOOK_ORDER.indexOf(ba), ib = RHEMA_OT_BOOK_ORDER.indexOf(bb);
      return ia !== ib ? ia - ib : order(ra, rb);
    }),
  })).sort((a, b) => b.count - a.count);
}
const _rhwMenu = new Set();
function rhemaHebXlVersion(strongs, ver) {
  _rhwSel.set(String(strongs), ver);
  _rhwMenu.delete(String(strongs));
  const key = `${ver}|${strongs}`;
  if (ver !== 'BSB' && !_rhwStats.has(key) && !_rhwBusy.has(key)) {
    // Measure right away: only the chapters this word needs that aren't on
    // the device are downloaded (each is kept), unless the limit is reached.
    const limited = typeof _vsTransLimited === 'function' && _vsTransLimited(ver);
    if (!limited) _rhwMeasure(String(strongs), ver);
  }
  _rhwRender(String(strongs));
}
function rhemaHebVerMenu(strongs) {
  const k = String(strongs);
  if (_rhwMenu.has(k)) _rhwMenu.delete(k); else _rhwMenu.add(k);
  const host = _rhwHost.get(k);
  const m = document.getElementById(`${host}-vmenu`);
  const b = document.getElementById(`${host}-vpick`);
  if (m) m.hidden = !_rhwMenu.has(k);
  if (b) b.setAttribute('aria-expanded', String(_rhwMenu.has(k)));
  document.querySelectorAll('.rhd').forEach(r => _rhdFit(r.id));
}
function rhemaHebXlMeasure(strongs, ver) { _rhwMeasure(String(strongs), ver); }
function _rhwRender(strongs) {
  const el = document.getElementById(_rhwHost.get(String(strongs)) || '');
  if (!el) return;
  const esc = _escapeRhemaAttr;
  const vers = _rhwVersions();
  const sel = _rhwSel.get(String(strongs)) || (vers.includes(_rhemaReaderVersion()) ? _rhemaReaderVersion() : 'BSB');
  const bsb = _rhwBsb.get(String(strongs));
  const statsFor = (v) => {
    const raw = v === 'BSB'
      ? (bsb ? { ver: 'BSB', total: bsb.n, noText: 0, none: bsb.u || 0, unmatched: 0, renderings: (bsb.r || []).map(([text, count, refs]) => ({ text, count, refs: refs || [] })) } : null)
      : _rhwStats.get(`${v}|${strongs}`);
    return raw ? { ...raw, renderings: _rhwGroup(raw.renderings) } : null;
  };
  const reader = _rhemaReaderVersion();
  const host = _rhwHost.get(String(strongs));
  const order = [...new Set([vers.includes(reader) ? reader : null, ...vers].filter(Boolean))];
  const label = (v) => v === 'BSB' ? 'BSB · MSB' : v;
  const items = order.map(v => {
    const done = !!statsFor(v);
    const sub = v === reader || (v === 'BSB' && (reader === 'MSB' || reader === 'BSB')) ? 'Your reader version'
      : (typeof VS_VERSION_INFO !== 'undefined' && VS_VERSION_INFO[v]?.name) || (v === 'BSB' ? 'Berean Standard Bible' : done ? 'On this device' : 'Downloads once');
    return `<button type="button" role="option" aria-selected="${v === sel}" class="ws-vitem${v === sel ? ' on' : ''}" onclick="rhemaHebXlVersion('${esc(strongs)}','${esc(v)}')">
      <b>${esc(label(v))}</b><small>${esc(sub)}</small><span class="material-symbols-outlined">${done ? 'check_circle' : v === 'BSB' ? 'radio_button_unchecked' : 'download'}</span></button>`;
  }).join('');
  const open = _rhwMenu.has(String(strongs));
  const chips = `<div class="ws-vpickwrap">
    <button type="button" class="ws-vpick" id="${host}-vpick" aria-haspopup="listbox" aria-expanded="${open}" onclick="rhemaHebVerMenu('${esc(strongs)}')">
      <span class="material-symbols-outlined">menu_book</span><b>${esc(label(sel))}</b>${sel === reader || (sel === 'BSB' && (reader === 'MSB' || reader === 'BSB')) ? '<small>your Bible</small>' : ''}<span class="material-symbols-outlined ws-vpick-chev">expand_more</span></button>
    <div class="ws-vmenu" id="${host}-vmenu" role="listbox" ${open ? '' : 'hidden'}>${items}</div>
  </div>`;
  const stats = statsFor(sel);
  const busy = _rhwBusy.get(`${sel}|${strongs}`);
  let body = '';
  if (busy) {
    const pct = busy.total ? Math.round(100 * busy.done / busy.total) : 0;
    const msg = busy.phase === 'tables' ? `Getting the word-by-word tables… ${busy.done}/${busy.total} books`
      : busy.phase === 'download' ? `Downloading ${esc(sel)}’s Old Testament chapters for this word… ${busy.done}/${busy.total}`
      : busy.phase === 'measure' ? `Lining up all ${busy.total.toLocaleString()} uses in ${esc(sel)}…` : 'Preparing…';
    body = `<div class="ws-progress"><div class="ws-note">${msg}</div><div class="ws-bar"><span style="width:${Math.max(3, pct)}%"></span></div></div>`;
  } else if (stats) {
    const counted = stats.renderings.reduce((x, r) => x + r.count, 0);
    const withText = Math.max(1, stats.total - stats.noText);
    const top = stats.renderings[0];
    body = `<p class="ws-note"><b>${esc(sel === 'BSB' ? 'The BSB (and MSB)' : sel)}</b> renders it <b>${stats.renderings.length}</b> way${stats.renderings.length === 1 ? '' : 's'} across ${counted.toLocaleString()}${(() => { const t = window.RhemaHebrewOcc?.[strongs]?.total; return t && t > counted ? ` of its ${t.toLocaleString()}` : ''; })()} Old Testament use${counted === 1 ? '' : 's'}${top ? `, most often “${esc(top.text)}” (${Math.round(100 * top.count / Math.max(1, counted))}%)` : ''}.</p>
      <div class="xlv-host" id="${_rhwHost.get(String(strongs))}-xlv"></div>
      <div class="xlv-acc"><span class="material-symbols-outlined">verified</span><span>${sel === 'BSB' ? `From the Berean translators’ word-by-word tables: ${counted.toLocaleString()} of ${withText.toLocaleString()} uses have an English word of their own.` : `Matched word for word in ${esc(sel)}’s own text: ${counted.toLocaleString()} of ${withText.toLocaleString()} uses (${Math.round(100 * counted / withText)}%). Only these are in the chart.`}</span></div>
      <p class="ws-fine">${[
        stats.guessed ? `${stats.guessed} placed only by meaning or position (left out, to keep it exact)` : '',
        stats.none ? `${stats.none.toLocaleString()} use${stats.none === 1 ? '' : 's'} with no English word of its own` : '',
        stats.unmatched ? `${stats.unmatched} not confidently matched` : '',
        stats.noText ? `${stats.noText} in verses ${esc(sel)} doesn’t have here${stats.limited ? ' (download limit reached — try again later)' : ''}` : '',
      ].filter(Boolean).join(' · ')}</p>`;
  } else if (sel !== 'BSB') {
    const limited = typeof _vsTransLimited === 'function' && _vsTransLimited(sel);
    const occs = window.RhemaHebrewOT ? _rhwOccurrences(strongs) : null;
    const missing = occs ? _rhwMissing(sel, occs).length : 0;
    body = limited
      ? `<p class="ws-note">${esc(sel)} can’t be downloaded right now (its usage limit is reached). Try again later.</p>`
      : `<p class="ws-note">To count how ${esc(sel)} translates this word everywhere it appears, Rhēma needs ${missing ? `${missing} Old Testament chapter${missing === 1 ? '' : 's'}` : 'its Old Testament chapters'} of ${esc(sel)} on this device. They download once${sel === 'ESV' ? ' for this session (Crossway doesn’t allow saving the ESV)' : ' and stay for offline reading'}.</p>
         <button type="button" class="ws-btn" onclick="rhemaHebXlMeasure('${esc(strongs)}','${esc(sel)}')"><span class="material-symbols-outlined">download</span>Measure ${esc(sel)} across the Old Testament</button>`;
  } else {
    body = '<p class="ws-fine">Counting…</p>';
  }
  const measured = vers.map(statsFor).filter(Boolean);
  const table = measured.length >= 2 ? `<div class="ws-vtable"><div class="ws-sub-h">Side by side</div>
    <table><thead><tr><th>Version</th><th>Most often</th><th>Ways</th></tr></thead><tbody>${measured.map(m => {
      const cov = Math.max(1, m.renderings.reduce((x, r) => x + r.count, 0)); // same count as the chart
      const t = m.renderings[0], t2 = m.renderings[1];
      return `<tr><td><b>${esc(m.ver === 'BSB' ? 'BSB' : m.ver)}</b></td><td>${t ? `${esc(t.text)} <span class="ws-fine">${Math.round(100 * t.count / cov)}%</span>` : '—'}${t2 ? `<div class="ws-fine">then ${esc(t2.text)} ${Math.round(100 * t2.count / cov)}%</div>` : ''}</td><td>${m.renderings.length}</td></tr>`;
    }).join('')}</tbody></table></div>` : '';
  const inDeck = !!el.closest('.rhd');
  el.innerHTML = `${inDeck ? '' : '<div class="rhw-sub">Across translations <small>every Old Testament use</small></div>'}${chips}${body}${table}`;
  const deckRoot = el.closest('.rhd');
  if (deckRoot) setTimeout(() => _rhdFit(deckRoot.id), 0);
  const xlHost = document.getElementById(`${_rhwHost.get(String(strongs))}-xlv`);
  if (xlHost && stats && !busy && window.RhemaXlViews) {
    const tidy = (m) => ({ ver: m.ver === 'BSB' ? 'BSB · MSB' : m.ver, covered: m.renderings.reduce((x, r) => x + r.count, 0), renderings: m.renderings });
    window.RhemaXlViews.render(xlHost, {
      key: `H${strongs}`, ver: sel === 'BSB' ? 'BSB · MSB' : sel, word: (window.RhemaHebrewLexicon || {})[strongs]?.lemma || '',
      total: stats.total, covered: tidy(stats).covered, renderings: stats.renderings,
      compare: measured.filter(m => m.ver !== sel).map(tidy),
      refChip: (x) => `<button type="button" class="rhw-ref" onclick="rhemaHebStudyGo('${esc(x)}')">${esc(_rhemaDisplayRefFromKey(x) || x)}</button>`,
      // The MSB's Old Testament is the BSB's own text, so it stands in when the
      // BSB's OT isn't on the device.
      verseText: (x) => { const m = String(x).match(/^(\S+) (\d+):(\d+)$/); try { return m ? (_rhemaVersionChapterText(sel, m[1], m[2], m[3]) || (sel === 'BSB' ? _rhemaVersionChapterText('MSB', m[1], m[2], m[3]) : '') || '') : ''; } catch { return ''; } },
    });
  }
}

function _rhemaFillHebrewStudy(elId, strongs, uid) {
  const esc = _escapeRhemaAttr;
  Promise.all([_rhemaLoadHebStats(strongs), loadDeepHebrewLexiconEntry(strongs).catch(() => null)]).then(([st, deep]) => {
    const el = document.getElementById(elId);
    if (!el) return;
    const out = [];
    const parts = { versions: [], forms: [], where: [] };
    if (st) {
      const shown = st.r || [];
      const max = Math.max(1, ...shown.map(r => r[1]));
      const u = st.u || 0;
      const untranslated = u && u / st.n >= 0.2
        ? `<p class="rhw-note">Often it has no English word of its own (${u.toLocaleString()} of ${st.n.toLocaleString()} times): its job is carried by the grammar or the words around it.</p>`
        : '';
      if (st.alias) out.push(`<p class="rhw-note">Counted together with H${Number(st.alias)}: the Berean tables file this same word under that number.</p>`);
      // How it's translated, in every version (the BSB counted in advance).
      _rhwBsb.set(String(strongs), st);
      _rhwHost.set(String(strongs), `${elId}-xl`);
      out.push(`<p class="rhw-note">Used <b>${st.n.toLocaleString()}</b> times.</p>${untranslated}<div class="rhw-xl" id="${elId}-xl"></div>`);
      parts.versions.push(`${untranslated}<div class="rhw-xl" id="${elId}-xl"></div>`);
      const stems = Object.entries(st.st || {});
      if (stems.length) {
        const forms = Object.entries(st.fm || {}).slice(0, 4);
        out.push(`<div class="rhw-sub">Forms it takes</div><div class="rhema-parsing-grid">` +
          stems.map(([k, c]) => {
            const d = RHEMA_HEB_STEM[k] || [k, ''];
            return `<div class="rhema-parse-row"><div class="rhema-parse-label">${c.toLocaleString()}×</div><div><div class="rhema-parse-value">${esc(d[0])}</div>${d[1] ? `<div class="rhema-parse-desc">${esc(d[1])}</div>` : ''}</div></div>`;
          }).join('') + `</div>` +
          (forms.length ? `<p class="rhw-note">Most often as: ${forms.map(([k, c]) => `${esc((RHEMA_HEB_FORM[k] || [k])[0])} (${c.toLocaleString()}×)`).join(', ')}.</p>` : ''));
        parts.forms.push(out[out.length - 1].replace('<div class="rhw-sub">Forms it takes</div>', '<p class="rhw-note">The stems (verb patterns) it appears in, counted in every use.</p>'));
      }
      const books = Object.entries(st.b || {}).slice(0, 6);
      if (books.length) {
        out.push(`<div class="rhw-sub">Where it appears most</div><div class="rhw-books">${books.map(([b, c]) => `<span class="rhw-book"><b>${esc(_rhemaBookName(b))}</b> ${c.toLocaleString()}</span>`).join('')}</div>`);
        parts.where.push(out[out.length - 1]);
      }
    }
    const lxx = (deep?.lxxGreek || []).filter(x => x && x.g);
    if (lxx.length) {
      // Share of the places where the Septuagint has a Greek word aligned to it.
      const total = deep.lxxAligned || lxx.reduce((a, x) => a + (x.count || 0), 0) || 1;
      // How much of the word the alignment actually covers: MACULA links only
      // Greek words that have New Testament (Strong's) numbers, so for some
      // words just a handful of places line up and the chips would mislead.
      const uses = deep.count || total;
      const coverage = total / Math.max(1, uses);
      const isName = /\b(?:proper name|name of|an? (?:Israelite|Levite|Edomite|Canaanite|Philistine|Moabite|Ammonite|Egyptian|place|town|city|region|district|mountain|river|valley|king|priest|chief)\b)/i.test((window.RhemaHebrewLexicon || {})[strongs]?.strongs_def || '');
      const main = lxx.filter(x => !_RHEMA_LXX_FILLER.has(Number(x.g)) || x.count / total >= 0.4).slice(0, 4);
      if (main.length && !isName && (coverage >= 0.25 || total >= 20)) {
        const G = window.RhemaLexicon || {};
        out.push(`<div class="rhw-sub">In the Greek Old Testament</div>
          <p class="rhw-note">Greek words the Septuagint (an early Greek translation) put in its place, with how often — based on the ${total.toLocaleString()} of its ${uses.toLocaleString()} places that line up word for word (MACULA Hebrew’s alignment, which only links Greek words also found in the New Testament). They show how ancient translators understood it, not a definition. Tap one to study the Greek word.</p>
          <div class="rhw-lxx">${main.map(x => {
            const gl = G[x.g]?.gloss || G[x.g]?.brief || '';
            return `<button type="button" class="rhw-lxx-chip" onclick="rhemaOpenGreekFromHebrew(${Number(x.g)})"><b>${esc(x.lemma || G[x.g]?.lemma || '')}</b><small>${gl ? esc(String(gl).split(/[,;]/)[0]) + ' · ' : ''}${Math.round(x.count / total * 100)}%</small></button>`;
          }).join('')}</div>`);
        parts.where.push(out[out.length - 1]);
      }
    }
    if (uid && document.getElementById(uid)) {
      // The answer card's one-line glance, then each card's own content.
      const glance = document.getElementById(`${uid}-glance`);
      // The count of the Hebrew text itself (as on the Occurrences tab and in
      // the word study), not the Berean tables' (which can differ by a few).
      const occ = window.RhemaHebrewOcc?.[strongs];
      const total = occ?.total ?? st?.n;
      if (glance && total) {
        const topBook = Object.entries(occ?.books || st?.b || {}).sort((a, b) => b[1] - a[1])[0];
        glance.innerHTML = [`${total.toLocaleString()}× in the Hebrew OT`, topBook ? `most in ${esc(_rhemaBookName(topBook[0]))}` : '']
          .filter(Boolean).map(x => `<span>${x}</span>`).join('');
      }
      const put = (id, items) => {
        const slot = document.getElementById(`${uid}-${id}`);
        if (!slot) return;
        const c = RHD_CARDS.find(k => k.id === id);
        slot.innerHTML = items.length ? `<section class="ws-card"><header class="ws-card-h"><span class="material-symbols-outlined">${c.icon}</span><span class="ws-card-t">${c.label}</span></header>${items.join('')}</section>` : '';
      };
      put('versions', parts.versions);
      put('forms', parts.forms);
      put('where', parts.where);
      _rhdRefresh(uid);
      el.remove();
      if (st) {
        const vers = _rhwVersions();
        rhemaHebXlVersion(strongs, _rhwSel.get(String(strongs)) || (vers.includes(_rhemaReaderVersion()) ? _rhemaReaderVersion() : 'BSB'));
      }
      return;
    }
    el.innerHTML = out.join('') || '';
    if (!out.length) { el.remove(); return; }
    if (st) {
      const vers = _rhwVersions();
      rhemaHebXlVersion(strongs, _rhwSel.get(String(strongs)) || (vers.includes(_rhemaReaderVersion()) ? _rhemaReaderVersion() : 'BSB'));
    }
  });
}
// Example verse from the study → open it in the reader.
function rhemaHebStudyGo(ref) {
  const m = String(ref).match(/^(\S+) (\d+):(\d+)$/);
  if (!m) return;
  try { closeRhemaSheet(); } catch (e) {}
  _rhemaJumpToVerse(m[1], m[2], m[3]);
}
// Septuagint chip → the Greek word's study, with a way back to the Hebrew word.
let _rhemaHebReturn = null;
// The sheet's back button: "Back to search" from the word library, or back to
// the word you came from (Hebrew ⇄ Greek links).
function _rhemaBackBtn(icon, label) {
  const btn = document.getElementById('rhemaWlBackBtn');
  if (!btn) return;
  btn.innerHTML = `<span class="material-symbols-outlined">${icon}</span><span>${_escapeRhemaAttr(label)}</span>`;
  btn.classList.remove('hidden');
  if (typeof _rhemaQuickBackSync === 'function') _rhemaQuickBackSync();
}
function rhemaOpenGreekFromHebrew(g) {
  if (!window.RhemaLexicon?.[g] || typeof rhemaOpenWordStudy !== 'function') return;
  _rhemaHebReturn = { word: _rhemaActiveWord, ctx: window._rhemaWordCtx ? { ...window._rhemaWordCtx } : null, sel: {
    surface: document.getElementById('rhemaSheetSurface')?.textContent || '',
    strongs: document.getElementById('rhemaSheetStrongs')?.textContent || '',
    lemma: document.getElementById('rhemaSheetLemma')?.textContent || '' } };
  rhemaOpenWordStudy(g);
  setTimeout(() => {
    // returnToWordLibrarySearch() sends it back to the Hebrew word
    _rhemaBackBtn('arrow_back', `Back to ${_rhemaHebReturn?.sel?.surface || 'the Hebrew word'}`);
  }, 300);
}
function rhemaReturnToHebrewWord() {
  const r = _rhemaHebReturn;
  document.getElementById('rhemaWlBackBtn')?.classList.add('hidden');
  if (!r?.word) return;
  _rhemaHebReturn = null;
  window._rhemaWordCtx = r.ctx;
  _rhemaActiveWord = r.word;
  _rhemaActiveWordLayer = r.layer || 'hebrew';
  const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  set('rhemaSheetSurface', r.sel.surface); set('rhemaSheetStrongs', r.sel.strongs); set('rhemaSheetLemma', r.sel.lemma);
  showRhemaTab('definition', r.word);
}

function renderHebrewPrepDefinition(prep) {
  const esc = _escapeRhemaAttr;
  return `<div class="ws rhema-lxxonly">
    <div class="ws-hero">
      <div class="ws-hero-top"><span class="ws-lemma rhema-hebrew-text" lang="he" dir="rtl">${esc(prep.heb)}</span><span class="ws-translit">${esc(prep.tr)}</span><span class="ws-g">Preposition</span></div>
      <div class="ws-answer"><span class="ws-answer-k">Meaning</span><strong>${esc(prep.gloss)}</strong><span class="ws-form">+ a pronoun ending (see Parsing)</span></div>
    </div>
    <section class="ws-card"><p class="ws-note">${esc(prep.explain)}</p>
      <p class="ws-note">Why there’s no number: Strong’s numbering (which the Hebrew dictionaries here use) doesn’t give the one-letter prepositions בְּ, לְ and כְּ numbers of their own, because they’re normally written joined to the next word. The Parsing tab shows the ending and what it refers to in this verse.</p></section>
  </div>`;
}

// Hebrew Definition: the same calm layout as a Greek word — an answer card,
// then cards you swipe (Across translations · Meanings · Forms · Where it's
// used), with the full lexicon entries folded below. Nothing is left out.
const RHD_CARDS = [
  { id: 'versions', label: 'Across translations', icon: 'compare_arrows' },
  { id: 'meanings', label: 'Meanings', icon: 'auto_awesome' },
  { id: 'forms', label: 'Forms', icon: 'category' },
  { id: 'where', label: 'Where it’s used', icon: 'travel_explore' },
];
// ── Hebrew word sheet: this verse ─────────────────────────────────────────────
// The tapped word in its verse: its English here (Berean tables), which of its
// meanings this verse uses (js/reader/hebrew-senses.js), how the reader's own
// Bible words it, and the Septuagint's Greek word for it in the same verse
// (data/lxx-here, from MACULA Hebrew's word links; scripts/build-lxx-here.js).
const RHEMA_LXX_HERE_VERSION = '3.0.690';
const _rhemaLxxHereData = new Map();
const _rhemaLxxHereLoading = new Map();
function _rhemaLoadLxxHere(book) {
  if (_rhemaLxxHereData.has(book)) return Promise.resolve(_rhemaLxxHereData.get(book));
  let p = _rhemaLxxHereLoading.get(book);
  if (!p) {
    p = fetch(`data/lxx-here/${encodeURIComponent(book)}.json?v=${RHEMA_LXX_HERE_VERSION}`)
      .then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then(d => { _rhemaLxxHereLoading.delete(book); if (d) _rhemaLxxHereData.set(book, d); return d; });
    _rhemaLxxHereLoading.set(book, p);
  }
  return p;
}
// The word-sheet context for this Hebrew word, if it was tapped in a verse.
function _rhemaHebWordCtx(strongs) {
  const c = window._rhemaWordCtx;
  return c && String(c.strongs) === String(strongs) && isRhemaOTBook(c.book) && c.chapter != null ? c : null;
}
// "Isaiah 53:5" for the Hebrew numbering oc:ov (the English address).
function _rhemaHebEngRefLabel(book, oc, ov) {
  const m = _rhemaVersificationFor(book, 'hebrew');
  const e = m?.o2e?.get(`${Number(oc)}:${Number(ov)}`) || `${Number(oc)}:${Number(ov)}`;
  const [c, v] = e.split(':');
  return `${_rhemaBookName(book) || book} ${c}${v === 'title' ? ' (title)' : `:${v}`}`;
}
// The Berean (BSB) English for the tapped word, without its bracketed helpers.
function _rhemaHebCtxBsb(ctx) {
  const il = ctx ? _rhemaHebILWord(ctx.book, ctx.chapter, ctx.verse, ctx.idx) : null;
  return _rhemaHebPlain(il?.en);
}
// Which of the study's meanings (prose.senseLabels) this verse uses, or -1.
function _rhemaHebSenseHere(entry, ctx) {
  const labels = entry?.prose?.senseLabels || [];
  if (!ctx || !entry?.senseKeys || labels.length < 2 || typeof hebSenseFor !== 'function') return -1;
  const row = _rhemaHebILData(ctx.book)?.[String(ctx.chapter)]?.[String(ctx.verse)];
  const i = hebSenseFor(entry.senseKeys, _rhemaHebCtxBsb(ctx), typeof hebSenseAround === 'function' ? hebSenseAround(row, Number(ctx.idx)) : null);
  return i >= 0 && i < labels.length ? i : -1;
}
function _rhemaHebMarkRange(root, si) {
  root?.querySelectorAll('.rhd-range-p').forEach((el, i) => el.classList.toggle('on', i === si));
}
async function _rhdFillHere(uid, strongs, ctx) {
  if (!ctx) return;
  const esc = _escapeRhemaAttr;
  const [entry, , here] = await Promise.all([
    loadDeepHebrewLexiconEntry(strongs).catch(() => null),
    _rhemaLoadHebIL(ctx.book).catch(() => null),
    _rhemaLoadLxxHere(ctx.book),
  ]);
  const root = document.getElementById(uid);
  if (!root) return;
  const where = _rhemaHebEngRefLabel(ctx.book, ctx.chapter, ctx.verse);
  const bsb = _rhemaHebCtxBsb(ctx);
  const ans = document.getElementById(`${uid}-answer`);
  if (ans && bsb) { ans.innerHTML = `<span class="ws-answer-k">In ${esc(where)}</span><strong>${esc(bsb)}</strong>`; ans.classList.remove('ws-answer-def'); }
  // Meaning here: only when this verse's English clearly points to one meaning.
  const labels = entry?.prose?.senseLabels || [];
  const si = _rhemaHebSenseHere(entry, ctx);
  const hs = document.getElementById(`${uid}-hsense`);
  if (hs && si >= 0) {
    const others = labels.filter((_, i) => i !== si);
    hs.innerHTML = `<span class="ws-answer-k">Meaning here</span><div class="ws-hsense-b rhd-hsense-b"><b>${esc(labels[si])}</b> — picked from how this verse is translated. Elsewhere this word can mean: ${esc(others.join(' · '))}.</div>`;
  }
  // Quick card only (when no single meaning is picked for this verse): the
  // word study's meanings, so the card still says what the word can mean.
  // No English of its own here (אֵת, the object marker, and other small
  // words): when the word study gives it one meaning ("Direct object
  // marker"), that leads instead of the dictionary's note on where it comes from.
  if (ans && !bsb && labels.length === 1) {
    ans.innerHTML = `<span class="ws-answer-k">Meaning</span><strong>${esc(labels[0])}</strong>`;
    ans.classList.remove('ws-answer-def');
  }
  const qm = document.getElementById(`${uid}-qmeans`);
  if (qm && si < 0 && labels.length && !(ans && !bsb && labels.length === 1)) qm.innerHTML = `<span class="ws-answer-k">${labels.length > 1 ? 'Can mean' : 'Meaning'}</span><div>${esc(labels.join(' · '))}</div>`;
  _rhemaHebMarkRange(root, si);
  // How the reader's own Bible words it.
  const he = _rhemaHebEnglish(ctx.book, ctx.chapter, ctx.verse, ctx.idx);
  const yours = document.getElementById(`${uid}-yours`);
  if (yours && he?.text) yours.innerHTML = `<span class="ws-answer-k">Your ${esc(he.ver || 'BSB')}</span><span>“<b>${esc(he.text)}</b>”</span>`;
  // The Septuagint's word for it in this verse.
  const g = here?.[`${Number(ctx.chapter)}:${Number(ctx.verse)}`]?.[String(ctx.idx)];
  const G = window.RhemaLexicon || {};
  const lx = document.getElementById(`${uid}-lxxhere`);
  if (lx && g && G[g[1]]) {
    // Greek verbs are glossed in the first person ("I wound"): read as "to wound".
    const gl = String(G[g[1]].gloss || G[g[1]].brief || '').split(/[,;]/)[0].trim()
      .replace(/^I am\b/, 'to be').replace(/^I (?=[a-z])/, 'to ');
    lx.innerHTML = `<span class="ws-answer-k">Septuagint here</span><button type="button" class="rhd-lxxhere-b" onclick="rhemaOpenGreekFromHebrew(${Number(g[1])})">` +
      `<span class="rhd-lxxhere-g">${esc(g[0])}</span><span class="rhd-lxxhere-d">The Greek Old Testament’s word in this verse: from <b>${esc(G[g[1]].lemma || '')}</b>${gl ? `, “${esc(gl)}”` : ''}</span>` +
      `<span class="material-symbols-outlined">chevron_right</span></button>`;
  }
}

// ── Hebrew word study: each meaning with its verses ─────────────────────────
// Same explorer as a Greek word's Meanings card (numbered tabs, one meaning at
// a time, an example verse, every other verse), built from the study's
// `senseUse` (scripts/build-hebrew-senses.js): which meaning each place uses,
// read from the Berean English for the word. Places whose English doesn't make
// the meaning clear are counted as unsorted, never guessed.
const RHD_SENSE_COLORS = ['#2498df', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444', '#0ea5e9', '#d946ef', '#84cc16'];
const _rhdSel = new Map();
// "ISA 53:5" (Hebrew numbering) → [book, English chapter, English verse].
function _rhdEngRef(ref) {
  const m = String(ref || '').match(/^(\S+) (\d+):(\d+)$/);
  if (!m) return null;
  const e = _rhemaVersificationFor(m[1], 'hebrew')?.o2e?.get(`${Number(m[2])}:${Number(m[3])}`);
  const [c, v] = (e || `${m[2]}:${m[3]}`).split(':');
  return v === 'title' ? [m[1], c, '1'] : [m[1], c, v];
}
function _rhdRefChip(ref, strongs) {
  const r = _rhdEngRef(ref);
  if (!r) return '';
  const esc = _escapeRhemaAttr;
  return `<button type="button" class="ws-ref" onclick="event.stopPropagation();jumpToRhemaVerse('${esc(r[0])}','${esc(r[1])}','${esc(r[2])}','${esc(strongs)}')">${esc(`${_rhemaBookName(r[0]) || r[0]} ${r[1]}:${r[2]}`)}</button>`;
}
// The example verse in the reader's on-device Bible, the word's English in bold
// (where the Berean wording for it appears in the verse).
function _rhdExampleHtml(ex, strongs) {
  const r = ex && _rhdEngRef(ex[0]);
  if (!r) return '';
  const esc = _escapeRhemaAttr;
  const reader = typeof _rhemaReaderVersion === 'function' ? _rhemaReaderVersion() : 'MSB';
  const ver = reader === 'BSB' ? 'BSB' : 'MSB';
  const text = _rhemaEnglishText(r[0], r[1], r[2], ver) || '';
  if (!text) return '';
  const en = String(ex[1] || '').trim();
  const at = en ? text.toLowerCase().indexOf(en.toLowerCase()) : -1;
  const html = at >= 0 ? `${esc(text.slice(0, at))}<b>${esc(text.slice(at, at + en.length))}</b>${esc(text.slice(at + en.length))}` : esc(text);
  return `<blockquote class="ws-mx-ex"><p>${html}</p><footer>${_rhdRefChip(ex[0], strongs)}<span class="ws-fine">${esc(ver)}</span></footer></blockquote>`;
}
function _rhdMeaningsHtml(uid, entry, strongs, ctx) {
  const esc = _escapeRhemaAttr;
  const labels = entry?.prose?.senseLabels || [];
  const use = entry?.senseUse;
  if (!use || labels.length < 2 || use.n.length !== labels.length) return '';
  const total = use.n.reduce((a, b) => a + b, 0) + (use.u || 0);
  const hereI = _rhemaHebSenseHere(entry, ctx);
  const sel = _rhdSel.has(uid) ? _rhdSel.get(uid) : (hereI >= 0 ? hereI : use.n.indexOf(Math.max(...use.n)));
  _rhdSel.set(uid, sel);
  const n = labels.length;
  const picks = `<div class="ws-mx-hint"><span class="material-symbols-outlined">swipe</span>Swipe the meanings below to see all ${n}</div><div class="ws-mx-picks" role="tablist">${labels.map((l, i) =>
    `<button type="button" role="tab" class="ws-mx-pick${i === sel ? ' on' : ''}${i === hereI ? ' here' : ''}" style="--c:${RHD_SENSE_COLORS[i % RHD_SENSE_COLORS.length]}" onclick="rhemaHebSense('${uid}',${i})"><span class="ws-mx-n">${i + 1}</span><span class="ws-mx-l">${esc(l)}</span></button>`).join('')}</div>`;
  const cards = labels.map((l, i) => {
    const refs = use.refs[i] || [];
    const ex = use.ex?.[i];
    const example = use.n[i] ? _rhdExampleHtml(ex, strongs) : '';
    const others = refs.filter(r => !example || r !== ex[0]);
    const shown = others.slice(0, 6).map(r => _rhdRefChip(r, strongs)).join('');
    const rest = others.slice(6).map(r => _rhdRefChip(r, strongs)).join('');
    const capped = use.n[i] > refs.length ? `<p class="ws-fine">The first ${refs.length} verses are listed.</p>` : '';
    const share = total ? Math.round(100 * use.n[i] / total) : 0;
    return `<article class="ws-mx-card${i === sel ? ' on' : ''}" data-i="${i}" style="--c:${RHD_SENSE_COLORS[i % RHD_SENSE_COLORS.length]}">
      <div class="ws-mx-top"><span class="ws-mx-count">Meaning ${i + 1} of ${n}</span>${i === hereI ? '<span class="ws-mx-herebadge"><span class="material-symbols-outlined">my_location</span>this verse</span>' : ''}</div>
      <h4 class="ws-mx-label">${esc(l)}</h4>
      <p class="ws-mx-def">${use.n[i] ? `${use.n[i].toLocaleString()} of its ${total.toLocaleString()} uses` : 'No place in the Old Testament is clearly translated this way in the Berean Standard Bible.'}</p>
      ${use.n[i] ? `<div class="ws-bar"><span style="width:${Math.max(share, 2)}%"></span></div>` : ''}
      ${example}
      ${shown ? `<div class="ws-refs">${shown}</div>` : ''}
      ${rest ? `<details class="ws-more"><summary>More verses</summary><div class="ws-more-body"><div class="ws-refs">${rest}</div></div></details>` : ''}
      ${capped}
      <div class="ws-mx-nav">
        <button type="button" class="ws-mx-prev" ${i === 0 ? 'disabled' : ''} onclick="rhemaHebSense('${uid}',${i - 1})"><span class="material-symbols-outlined">chevron_left</span><span><small>Previous</small>${i > 0 ? esc(labels[i - 1]) : ''}</span></button>
        <button type="button" class="ws-mx-next" ${i === n - 1 ? 'disabled' : ''} onclick="rhemaHebSense('${uid}',${i + 1})"><span><small>Next meaning</small>${i < n - 1 ? esc(labels[i + 1]) : ''}</span><span class="material-symbols-outlined">chevron_right</span></button>
      </div>
    </article>`;
  }).join('');
  const unsorted = use.u ? `<p class="ws-fine rhd-unsorted">${use.u.toLocaleString()} more place${use.u === 1 ? '' : 's'} ${use.u === 1 ? 'isn’t' : 'aren’t'} sorted: the English there doesn’t make the meaning clear.</p>` : '';
  return `<div class="ws-mx" id="${uid}-mx">${picks}${cards}</div>${unsorted}`;
}
function rhemaHebSense(uid, i) {
  const mx = document.getElementById(`${uid}-mx`);
  if (!mx) return;
  _rhdSel.set(uid, i);
  mx.querySelectorAll('.ws-mx-pick').forEach((b, k) => b.classList.toggle('on', k === i));
  mx.querySelectorAll('.ws-mx-card').forEach(c => c.classList.toggle('on', Number(c.dataset.i) === i));
  const pick = mx.querySelectorAll('.ws-mx-pick')[i];
  if (pick && pick.parentElement) pick.parentElement.scrollTo({ left: Math.max(0, pick.offsetLeft - 12), behavior: 'smooth' });
  if (typeof _rhdFit === 'function') _rhdFit(uid);
}
// "How we know": where each number on this word comes from.
function _rhdHowWeKnowHtml(entry, strongs) {
  const esc = _escapeRhemaAttr;
  const lines = [];
  const occ = window.RhemaHebrewOcc?.[strongs];
  if (occ?.total) {
    const books = Object.keys(occ.books || {}).length;
    lines.push(`<b>${occ.total.toLocaleString()} use${occ.total === 1 ? '' : 's'}${books ? ` in ${books} book${books === 1 ? '' : 's'}` : ''}</b>, counted in the Hebrew text itself (the Open Scriptures Hebrew Bible, from the Westminster Leningrad Codex).`);
  }
  const labels = entry?.prose?.senseLabels || [];
  const use = entry?.senseUse;
  if (use && labels.length > 1) {
    const sorted = use.n.reduce((a, b) => a + b, 0);
    lines.push(`<b>Meanings</b> are the word study’s. Which one each place uses is read from the Berean Standard Bible’s English for this word: ${sorted.toLocaleString()} place${sorted === 1 ? '' : 's'} sorted${use.u ? `, ${use.u.toLocaleString()} left unsorted because the English isn’t clear` : ''}. A figurative use can be sorted with the literal meaning when the English uses the same word.`);
  } else if (labels.length > 1) {
    lines.push(`<b>Meanings</b> are the word study’s. Its English doesn’t tell them apart, so places aren’t sorted by meaning.`);
  }
  const lxx = (entry?.lxxGreek || []).filter(x => x && x.g && !_RHEMA_LXX_FILLER.has(Number(x.g)));
  if (entry?.lxxAligned && lxx.length) {
    const G = window.RhemaLexicon || {};
    const gl = g => String(G[g]?.gloss || G[g]?.brief || '').split(/[,;]/)[0].trim().replace(/^I am\b/, 'to be').replace(/^I (?=[a-z])/, 'to ');
    lines.push(`<b>Greek Old Testament:</b> in ${entry.lxxAligned.toLocaleString()} places the Septuagint’s Greek lines up word for word (MACULA Hebrew). Most often ${lxx.slice(0, 2).map(x => `<span class="rhd-greek">${esc(x.lemma || G[x.g]?.lemma || '')}</span>${gl(x.g) ? ` “${esc(gl(x.g))}”` : ''} (${x.count})`).join(' and ')}.`);
  }
  const bdb = (window.RhemaHebrewBDB || {})[parseInt(strongs, 10)];
  const roots = bdb ? (bdb.entries || [bdb]) : [];
  if (roots.length > 1) lines.push(`<b>Dictionary:</b> Brown-Driver-Briggs lists it under ${roots.length} separate roots (${roots.map(r => esc(r.def || '')).filter(Boolean).join(' · ')}).`);
  else if (roots.length) lines.push(`<b>Dictionary:</b> Brown-Driver-Briggs.`);
  if (!lines.length) return '';
  return `<details class="ws-extras rhd-how"><summary><span class="material-symbols-outlined">science</span>How we know<span class="material-symbols-outlined ws-extras-chev">expand_more</span></summary><div class="ws-xslot"><ul class="rhd-how-list">${lines.map(l => `<li>${l}</li>`).join('')}</ul></div></details>`;
}
async function _rhdFillMeanings(uid, strongs, ctx, bdbHtml) {
  const entry = await loadDeepHebrewLexiconEntry(strongs).catch(() => null);
  const root = document.getElementById(uid);
  if (!root || !entry) return;
  const mx = _rhdMeaningsHtml(uid, entry, strongs, ctx);
  const slot = document.getElementById(`${uid}-meanings`);
  if (mx && slot) {
    const n = entry.prose.senseLabels.length;
    slot.innerHTML = `<section class="ws-card"><header class="ws-card-h"><span class="material-symbols-outlined">auto_awesome</span><span class="ws-card-t">Meanings</span><em class="ws-teaser">${n} meanings · tap one</em></header>${mx}` +
      (bdbHtml ? `<details class="ws-more"><summary>Brown-Driver-Briggs dictionary</summary><div class="ws-more-body">${bdbHtml}</div></details>` : '') + `</section>`;
  }
  const how = _rhdHowWeKnowHtml(entry, strongs);
  if (how && !root.querySelector('.rhd-how')) {
    const study = root.querySelector(':scope > [hidden]');
    study ? study.insertAdjacentHTML('beforebegin', how) : root.insertAdjacentHTML('beforeend', how);
  }
  if (typeof _rhdRefresh === 'function') _rhdRefresh(uid);
}

function renderHebrewDefinition(strongs) {
  const lex = (window.RhemaHebrewLexicon || {})[strongs];
  if (!lex) return `<p style="opacity:.5;font-size:.85rem">No Hebrew lexicon entry loaded yet.</p>`;
  const esc = _escapeRhemaAttr;
  const uid = `rhd${++_deepAnswerSeq}`;
  const answerId = `rhemaDeepAnswer-${strongs}-${_deepAnswerSeq}`;
  const studyId = `rhemaHebStudy-${strongs}-${_deepAnswerSeq}`;
  setTimeout(() => _populateDeepAnswer(answerId, strongs, 'hebrew'), 0);
  const ctx = _rhemaHebWordCtx(strongs);
  setTimeout(() => { _rhdRefresh(uid); _rhemaFillHebrewStudy(studyId, strongs, uid); _rhdFillHere(uid, strongs, ctx); _rhdFillMeanings(uid, strongs, ctx, meanings.join('<div class="rhema-def-sep"></div>')); }, 0);
  const quick = getRhemaQuickDefinition(lex);
  const hereEn = ctx ? _rhemaHebCtxBsb(ctx) : '';

  // Meanings: BDB's senses (every homonym), else Strong's.
  const bdbEntry = (window.RhemaHebrewBDB || {})[parseInt(strongs, 10)];
  const bdbBlock = (e, label) => {
    const parts = [];
    if (e.pos) parts.push(`<div class="rhema-def-text" style="opacity:.6;font-style:italic">${esc(e.pos)}</div>`);
    if (e.def) parts.push(`<div class="rhema-def-text"><strong>${esc(e.def)}</strong></div>`);
    if (e.senses && e.senses.length) parts.push(`<ol class="rhema-bdb-senses">${e.senses.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`);
    return `<div class="rhema-def-section"><div class="rhema-def-label">${label}</div>${parts.join('')}</div>`;
  };
  const meanings = [];
  if (bdbEntry) {
    const list = bdbEntry.entries || [bdbEntry];
    list.forEach((e, i) => meanings.push(bdbBlock(e, `Brown-Driver-Briggs${list.length > 1 ? ` (${['I', 'II', 'III', 'IV'][i] || i + 1})` : ''}`)));
  }
  const strongsBlock = (lex.strongs_def || lex.extended)
    ? `<div class="rhema-def-section"><div class="rhema-def-label">Strong's Hebrew Definition</div><div class="rhema-def-text">${esc(lex.strongs_def || lex.extended)}</div>${lex.kjv_def ? `<div class="rhema-def-english">Glosses: ${esc(lex.kjv_def)}</div>` : ''}</div>`
    : lex.kjv_def ? `<div class="rhema-def-section"><div class="rhema-def-label">English Glosses</div><div class="rhema-def-english">${esc(lex.kjv_def)}</div></div>` : '';
  if (!meanings.length && strongsBlock) meanings.push(strongsBlock);
  const card = (id, body) => {
    const c = RHD_CARDS.find(x => x.id === id);
    return `<div class="ws-slot" id="${uid}-${id}" data-card="${id}">${body ? `<section class="ws-card"><header class="ws-card-h"><span class="material-symbols-outlined">${c.icon}</span><span class="ws-card-t">${c.label}</span></header>${body}</section>` : ''}</div>`;
  };
  const loading = '<div class="rhw-loading">Counting every use…</div>';
  // Full entries folded below the cards: Strong's (when BDB leads the
  // Meanings card) — the Hebrew root and pronunciation sit in the answer card.
  const extras = bdbEntry && strongsBlock ? strongsBlock : '';

  return `<div class="ws rhd" id="${uid}" data-strongs="${esc(strongs)}">
    <div class="ws-hero rhd-hero">
      <div class="ws-hero-top">
        <span class="ws-lemma rhd-lemma">${esc(lex.lemma || '')}</span>
        <span class="ws-translit">${esc(lex.pronounce || lex.translit || '')}</span>
        <span class="ws-hero-r"><span class="ws-g">H${esc(strongs)}</span></span>
      </div>
      <div class="ws-answer${hereEn ? '' : ' ws-answer-def'}" id="${uid}-answer">${hereEn
        ? `<span class="ws-answer-k">In ${esc(_rhemaHebEngRefLabel(ctx.book, ctx.chapter, ctx.verse))}</span><strong>${esc(hereEn)}</strong>`
        : quick ? `<span class="ws-answer-k">Quick definition</span><strong>${esc(quick)}</strong>` : ''}</div>
      <div class="ws-hsense" id="${uid}-hsense"></div>
      <div class="ws-yours" id="${uid}-yours"></div>
      <div class="rhd-qmeans" id="${uid}-qmeans"></div>
      <div class="rhd-lxxhere" id="${uid}-lxxhere"></div>
      <div class="rhema-deep-answer hidden" id="${answerId}"></div>
      <div class="ws-glance rhd-glance" id="${uid}-glance"></div>
    </div>
    <div class="ws-deckwrap">
      <div class="ws-deck" id="${uid}-deck">
        ${card('versions', loading)}
        ${card('meanings', meanings.join('<div class="rhema-def-sep"></div>'))}
        ${card('forms', loading)}
        ${card('where', loading)}
      </div>
      <nav class="ws-dots" id="${uid}-dots" aria-label="Cards"></nav>
    </div>
    ${extras ? `<details class="ws-extras"><summary><span class="material-symbols-outlined">library_books</span>Full lexicon entry · Strong's<span class="material-symbols-outlined ws-extras-chev">expand_more</span></summary><div class="ws-xslot">${extras}</div></details>` : ''}
    <div id="${studyId}" hidden></div>
  </div>`;
}
// The swipe deck for a Hebrew word (same look and feel as a Greek word's).
const _rhdActive = new Map();
function _rhdSlots(uid) {
  return [...document.querySelectorAll(`#${uid}-deck > .ws-slot`)].filter(x => x.innerHTML.trim());
}
function _rhdRefresh(uid) {
  const root = document.getElementById(uid);
  if (!root) return;
  root.querySelectorAll('.ws-deck > .ws-slot').forEach(x => x.classList.toggle('ws-slot-empty', !x.innerHTML.trim()));
  const slots = _rhdSlots(uid);
  let active = _rhdActive.get(uid);
  if (!slots.some(x => x.dataset.card === active)) active = slots[0]?.dataset.card;
  _rhdActive.set(uid, active);
  const dots = document.getElementById(`${uid}-dots`);
  if (dots) dots.innerHTML = slots.length > 1 ? slots.map(x => {
    const c = RHD_CARDS.find(k => k.id === x.dataset.card);
    return `<button type="button" class="ws-dot${x.dataset.card === active ? ' on' : ''}" data-card="${c.id}" aria-label="${c.label}" onclick="rhemaHebDeckGo('${uid}','${c.id}')"><span class="material-symbols-outlined">${c.icon}</span><span class="ws-dot-l">${c.label}</span></button>`;
  }).join('') : '';
  const deck = document.getElementById(`${uid}-deck`);
  if (deck && !deck._rhdInit) {
    deck._rhdInit = true;
    ['touchstart', 'touchmove', 'touchend'].forEach(t => deck.addEventListener(t, e => e.stopPropagation(), { passive: true }));
    let timer = 0;
    deck.addEventListener('scroll', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        let best = null, bestD = Infinity;
        for (const x of _rhdSlots(uid)) { const d = Math.abs(x.offsetLeft - deck.scrollLeft); if (d < bestD) { bestD = d; best = x; } }
        if (best) _rhdSetActive(uid, best.dataset.card, false);
      }, 60);
    }, { passive: true });
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => _rhdFit(uid));
      deck.querySelectorAll('.ws-slot').forEach(x => ro.observe(x));
    }
  }
  _rhdSetActive(uid, active, false);
}
function _rhdFit(uid) {
  const deck = document.getElementById(`${uid}-deck`);
  const slot = document.getElementById(`${uid}-${_rhdActive.get(uid)}`);
  if (deck && slot && slot.offsetHeight) deck.style.height = `${slot.offsetHeight}px`;
}
function _rhdSetActive(uid, id, scroll) {
  if (!id) return;
  _rhdActive.set(uid, id);
  document.querySelectorAll(`#${uid}-dots .ws-dot`).forEach(d => d.classList.toggle('on', d.dataset.card === id));
  const deck = document.getElementById(`${uid}-deck`);
  const slot = document.getElementById(`${uid}-${id}`);
  if (deck && slot && scroll) deck.scrollTo({ left: slot.offsetLeft, behavior: 'smooth' });
  _rhdFit(uid);
}
function rhemaHebDeckGo(uid, id) { _rhdSetActive(uid, id, true); }

function renderRhemaParsing(surface, strongs, morph, lemma, layer = getCurrentOriginalLanguageLayer()) {
  if (layer === 'hebrew') return renderHebrewParsing(surface, strongs, morph, lemma);
  const rows = decodeMorph(morph);
  if (!rows.length) return `<p style="opacity:.5;font-size:.85rem">No parsing data for "${morph}".</p>`;

  const safeStr = (v) => v.replace(/'/g, "\\'").replace(/\//g, '\\/');

  const decision = _rhemaMeaningDecision([surface, strongs, morph, lemma], {
    layer, book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse
  });
  const inflectedGloss = decision.inflectedGloss || decision.gloss || '';
  const quickDefinition = decision.gloss || decision.definition || '';
  const parseQuickId = `rhemaParseQuick-${strongs}-${++_deepAnswerSeq}`;
  const quickHtml = quickDefinition
    ? `<div class="rhema-parse-quick" id="${parseQuickId}">
        <div class="rhema-def-label">Quick Definition</div>
        <div class="rhema-def-quick-text"><strong>${_escapeRhemaAttr(quickDefinition)}</strong></div>
      </div>`
    : `<div class="rhema-parse-quick hidden" id="${parseQuickId}"></div>`;
  setTimeout(() => _populateParsingQuickDefinition(parseQuickId, strongs, layer, morph, inflectedGloss, [surface, strongs, morph, lemma]), 0);
  const glossHtml = inflectedGloss
    ? `<div class="rhema-inflected-gloss">This form: "${inflectedGloss}"</div>`
    : '';

  return quickHtml + glossHtml + `<div class="rhema-parsing-grid">` +
    rows.map(r => {
      // Render the value as a tappable link when a grammar example exists for it
      let valueHtml = `<div class="rhema-parse-value">${r.value}</div>`;
      if (r.label === 'Tense' && GRAMMAR_EXAMPLES.tense[r.value]) {
        valueHtml = `<button class="rhema-parse-value rhema-value-link" onclick="showRhemaGrammarExample('tense','${r.value}')">${r.value}</button>`;
      } else if (r.label === 'Voice' && GRAMMAR_EXAMPLES.voice[r.value]) {
        valueHtml = `<button class="rhema-parse-value rhema-value-link" onclick="showRhemaGrammarExample('voice','${safeStr(r.value)}')">${r.value}</button>`;
      } else if (r.label === 'Mood' && GRAMMAR_EXAMPLES.mood[r.value]) {
        valueHtml = `<button class="rhema-parse-value rhema-value-link" onclick="showRhemaGrammarExample('mood','${r.value}')">${r.value}</button>`;
      }
      return `
      <div class="rhema-parse-row">
        <div class="rhema-parse-label">${r.label}</div>
        <div>
          ${valueHtml}
          ${r.desc ? `<div class="rhema-parse-desc">${r.desc}</div>` : ''}
        </div>
      </div>`;
    }).join('') +
    `</div>` +
    buildNounFormHint(surface, strongs, morph);
}

function rhemaPlainDefinitionText(value) {
  return String(value || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function getRhemaQuickDefinition(lex) {
  return _rhemaDefinitionSummary(lex).text;
}

function _rhemaCleanGlossFragment(value = '') {
  return rhemaPlainDefinitionText(value)
    .replace(/^--\s*/, '')
    .replace(/^[xX]\s+/, '')
    .replace(/^[-–—+*]+\s*/, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(i\.e\.|e\.g\.|figuratively|literally|properly|by implication|specially)\b[:,;]?\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function _rhemaReadableDefinitionSentence(value = '') {
  let text = _rhemaCleanGlossFragment(value)
    .split(/(?:;|\.)\s+/)[0]
    .split(/\s--\s/)[0]
    .trim();
  text = text
    .replace(/^I\s+am\b/i, 'to be')
    .replace(/^I\s+am\s+/i, 'to be ')
    .replace(/^I\s+/i, 'to ')
    .replace(/^am\s+/i, 'to be ')
    .replace(/^is\s+/i, 'to be ')
    .replace(/^are\s+/i, 'to be ')
    .replace(/^be\s+/i, 'to be ')
    .replace(/^the\s+the\s+/i, 'the ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';
  if (/^(?:God|Christ|Lord|Moses|Israel|Jesus|Spirit)\b/.test(text)) return text;
  if (/^(?:to|the|a|an|one|not|without|in|for|of|with|from|into|upon)\b/i.test(text)) {
    return text;
  }
  return text.length <= 28 && /^[a-z]/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1);
}

function _rhemaCompactQuickDefinitionText(value = '') {
  let text = _rhemaReadableDefinitionSentence(value);
  if (!text) return '';
  if (/^the basic verb "?to be"?/i.test(text)) return 'to be, exist, or be present';
  text = text
    .replace(/\s+(?:--|-|–|—)\s+.*$/, '')
    .replace(/\s*\bused to\b.*$/i, '')
    .replace(/\s*\bdepending on context\b.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  const commaParts = text.split(/\s*,\s*/).filter(Boolean);
  if (text.split(/\s+/).length > 9 && commaParts.length > 1) {
    text = commaParts.slice(0, 3).join(', ');
  }
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length > 12) text = words.slice(0, 12).join(' ');
  return text.replace(/[;,.]\s*$/, '').trim();
}

function _rhemaDefinitionSummary(lex = {}) {
  const candidates = [
    { source: 'Dodson concise gloss', text: lex.brief, confidence: 'High' },
    { source: 'Dodson expanded gloss', text: lex.extended, confidence: 'High' },
    { source: "Strong's definition", text: lex.strongs_def, confidence: 'Reference' },
    { source: 'Traditional English glosses', text: lex.kjv_def, confidence: 'Gloss list' }
  ];
  for (const candidate of candidates) {
    const text = _rhemaCompactQuickDefinitionText(candidate.text);
    if (text && text.length > 1) {
      return {
        text: text.length > 150 ? text.slice(0, 147).trimEnd() + '...' : text,
        source: candidate.source,
        confidence: candidate.confidence
      };
    }
  }
  const plain = rhemaPlainDefinitionText(lex.quick_def || '');
  if (!plain) return { text: '', source: '', confidence: '' };
  const compact = _rhemaCompactQuickDefinitionText(plain) || plain;
  return {
    text: compact.length > 150 ? compact.slice(0, 147).trimEnd() + '...' : compact,
    source: 'Lexicon gloss',
    confidence: 'Reference'
  };
}

function _rhemaAbbottHeadword(abbott) {
  const match = String(abbott || '').match(/<b>(.*?)<\/b>/i);
  return match ? rhemaPlainDefinitionText(match[1]) : '';
}

function _rhemaGreekCompareKey(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ς/g, 'σ')
    .replace(/[^\p{Script=Greek}]+/gu, '');
}

function _rhemaGreekStemKey(text) {
  let key = _rhemaGreekCompareKey(text);
  const endings = ['ομαι', 'εομαι', 'αομαι', 'ησομαι', 'θησομαι', 'ω', 'εω', 'αω', 'οω', 'μι', 'ος', 'ον', 'ης', 'ας', 'ου', 'ων', 'η', 'α'];
  for (const ending of endings) {
    if (key.length > ending.length + 3 && key.endsWith(ending)) {
      key = key.slice(0, -ending.length);
      break;
    }
  }
  return key;
}

function _rhemaEditDistance(a, b) {
  const left = Array.from(a || '');
  const right = Array.from(b || '');
  const dp = Array.from({ length: left.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= right.length; j++) dp[0][j] = j;
  for (let i = 1; i <= left.length; i++) {
    for (let j = 1; j <= right.length; j++) {
      dp[i][j] = left[i - 1] === right[j - 1]
        ? dp[i - 1][j - 1]
        : Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]) + 1;
    }
  }
  return dp[left.length][right.length];
}

function _rhemaGreekKeysClose(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
  const maxLen = Math.max(a.length, b.length);
  const distance = _rhemaEditDistance(a, b);
  return maxLen >= 5 && (distance / maxLen) <= 0.28;
}

function _rhemaAbbottMatchesLex(lex = {}) {
  if (!lex.abbott_smith) return false;
  const headword = _rhemaAbbottHeadword(lex.abbott_smith);
  if (!headword || !/[\u0370-\u03ff\u1f00-\u1fff]/.test(headword)) return false;
  const lemmaKey = _rhemaGreekCompareKey(lex.lemma);
  const headKey = _rhemaGreekCompareKey(headword);
  if (_rhemaGreekKeysClose(lemmaKey, headKey)) return true;
  return _rhemaGreekKeysClose(_rhemaGreekStemKey(lex.lemma), _rhemaGreekStemKey(headword));
}

function _rhemaSourceConfidenceHtml(lex = {}, summary = {}) {
  const chips = [];
  if (summary.source) chips.push({ key: 'simple', label: 'Simple meaning' });
  if (lex.brief || lex.extended) chips.push({ key: 'lexicon', label: 'Lexicon' });
  if (lex.abbott_smith && _rhemaAbbottMatchesLex(lex)) chips.push({ key: 'checked', label: 'Checked entry' });
  if (lex.moulton_milligan || (window.RhemaMoultonMilligan || {})[lex.strongs]) chips.push({ key: 'history', label: 'Usage history' });
  if (lex.strongs_def && !chips.some(chip => chip.key === 'older')) chips.push({ key: 'older', label: 'Older reference' });
  return chips.length
    ? `<div class="rhema-source-chips">${chips.slice(0, 5).map(chip =>
        `<button type="button" onclick="event.stopPropagation();showRhemaSourceTagHelp('${_escapeRhemaAttr(chip.key)}')">${_escapeRhemaAttr(chip.label)}<span class="material-symbols-outlined">info</span></button>`
      ).join('')}</div>`
    : '';
}

function _rhemaMorphWhyParts(morph = '') {
  if (!morph) return [];
  const parts = morph.split('-');
  const pos = parts[0];
  const rows = [];
  const posLabel = MORPH_POS[pos];
  if (posLabel) rows.push(`The form is parsed as ${posLabel.toLowerCase()}.`);
  if (pos === 'V') {
    const form = (parts[1] || '').replace(/^2/, '');
    const persNum = parts[2] || '';
    const tense = MORPH_TENSE[form[0]]?.l;
    const voice = MORPH_VOICE[form[1]]?.l;
    const mood = MORPH_MOOD[form.slice(2)]?.l;
    const pn = persNum.match(/^([123])([SP])/);
    if (tense || voice || mood) rows.push([tense, voice, mood].filter(Boolean).join(', ') + '.');
    if (pn) rows.push(`${MORPH_PERSON[pn[1]]}, ${MORPH_NUM[pn[2]]?.toLowerCase()}.`);
  } else {
    const info = _rhemaNounMorphInfo(morph);
    if (info) rows.push(`${info.caseLabel}, ${info.numberLabel.toLowerCase()}${info.genderLabel ? `, ${info.genderLabel.toLowerCase()}` : ''}.`);
  }
  return rows.filter(Boolean);
}

function _rhemaWhyDefinitionHtml({ lex = {}, morph = '', quickDefinition = '', summary = {}, inflectedGloss = '' } = {}) {
  const bits = [];
  if (lex.lemma) bits.push(`Dictionary form: ${lex.lemma}.`);
  if (quickDefinition) bits.push(`Plain meaning chosen from ${summary.source || 'the loaded lexicon data'}: "${quickDefinition}."`);
  if (inflectedGloss && inflectedGloss !== quickDefinition) bits.push(`This exact form is rendered as "${inflectedGloss}" because of its parsing.`);
  bits.push(..._rhemaMorphWhyParts(morph));
  return bits.length
    ? `<div class="rhema-why-def"><div class="rhema-def-label">Why this definition?</div>${bits.map(bit => `<p>${_escapeRhemaAttr(bit)}</p>`).join('')}</div>`
    : '';
}

function _rhemaMeaningEvidenceHtml(decision = {}) {
  const lines = [];
  if (decision.source) lines.push(`Chosen by ${decision.source}${decision.confidence ? `; ${decision.confidence}` : ''}.`);
  lines.push(...(decision.evidence || []));
  return lines.length
    ? `<div class="rhema-why-def"><div class="rhema-def-label">Why Rhema chose this</div>${lines.map(line => `<p>${_escapeRhemaAttr(line)}</p>`).join('')}</div>`
    : '';
}
