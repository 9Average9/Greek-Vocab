// Reader: Word by word, Your English, Look up a word, Septuagint word links, interlinear-lite and the Berean alignment.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Word by word ──────────────────────────────────────────────────────────────
// One sheet for a verse's words, two ways round: "Your English" (your version
// in reading order with the original word under each part) and the original's
// own order (Hebrew or Septuagint for the Old Testament, Greek for the New).
// ‹ › step through the chapter's verses.
let _rhemaWbwTab = 'en';
let _rhemaWbwRef = null;
// Old Testament: the sheet shows the Hebrew or the Septuagint (the Greek Old
// Testament), switched with the ⇄ button above the tabs. This is the sheet's
// own choice; the reader's Hebrew/Septuagint setting is left alone.
let _rhemaWbwOT = 'hebrew';
function _rhemaWbwOTMode() { return _rhemaWbwOT === 'lxx' ? 'lxx' : 'hebrew'; }
// Run fn with the Old Testament layer set to `layer` (the text, numbering and
// word lookups all read it), then put the reader's setting back.
function _rhemaAsOTLayer(layer, fn) {
  const prev = _rhemaOTLayer;
  _rhemaOTLayer = layer === 'lxx' ? 'lxx' : 'hebrew';
  try { return fn(); } finally { _rhemaOTLayer = prev; }
}
function _rhemaWbwTabsFor(book) {
  if (!isRhemaOTBook(book)) return [['en', 'Your English'], ['greek', 'Greek order']];
  return _rhemaWbwOTMode() === 'lxx' ? [['en', 'Your English'], ['lxx', 'Greek order']] : [['en', 'Your English'], ['hebrew', 'Hebrew order']];
}
function _rhemaWbwOrigTab(book) { return isRhemaOTBook(book) ? _rhemaWbwOTMode() : 'greek'; }
function rhemaWbwSwap() {
  if (!_rhemaWbwRef) return;
  _rhemaWbwOT = _rhemaWbwOTMode() === 'lxx' ? 'hebrew' : 'lxx';
  rhemaWbwShow(_rhemaWbwRef, _rhemaWbwTab === 'en' ? 'en' : _rhemaWbwOT);
}
// Tabs, arrows and which parts of the sheet show, for the current tab.
function _rhemaWbwChrome(p) {
  const tabs = _rhemaWbwTabsFor(p.book);
  if (!tabs.some(t => t[0] === _rhemaWbwTab)) _rhemaWbwTab = _rhemaWbwTab === 'en' ? 'en' : tabs[1][0];
  const bar = document.getElementById('rhemaWbwTabs');
  if (bar) bar.innerHTML = tabs.map(([k, l]) => `<button type="button" role="tab" class="rhema-wbw-tab${k === _rhemaWbwTab ? ' on' : ''}" aria-selected="${k === _rhemaWbwTab}" onclick="rhemaWbwShow(_rhemaWbwRef,'${k}')">${l}</button>`).join('');
  const isEn = _rhemaWbwTab === 'en';
  ['rhemaInterlinearEnglish', 'rhemaInterlinearGrid', 'rhemaInterlinearFoot'].forEach(id => { const el = document.getElementById(id); if (el) el.hidden = isEn; });
  const vn = document.getElementById('rhemaInterlinearVersionNote'); if (vn && isEn) vn.style.display = 'none';
  const en = document.getElementById('rhemaWbwEnglish'); if (en) en.hidden = !isEn;
  const list = _rhemaVerseList(p.book, String(p.chapter));
  const at = list.indexOf(String(p.verse));
  const prev = document.getElementById('rhemaWbwPrev'), next = document.getElementById('rhemaWbwNext');
  if (prev) prev.disabled = at <= 0;
  if (next) next.disabled = at < 0 || at >= list.length - 1;
  const refEl = document.getElementById('rhemaInterlinearRef');
  if (refEl) refEl.textContent = `${_rhemaBookName(p.book)} ${p.chapter}:${p.verse}`;
  const ot = isRhemaOTBook(p.book), lxx = ot && _rhemaWbwOTMode() === 'lxx';
  const kick = document.getElementById('rhemaWbwKicker');
  if (kick) kick.innerHTML = lxx ? 'See the Greek <small>Septuagint</small>' : `See the ${ot ? 'Hebrew' : 'Greek'}`;
  const swap = document.getElementById('rhemaWbwSwap');
  if (swap) {
    swap.hidden = !ot;
    const lbl = document.getElementById('rhemaWbwSwapLabel');
    if (lbl) lbl.innerHTML = lxx ? 'Back to the Hebrew' : 'Septuagint Greek <small>LXX</small>';
    swap.setAttribute('aria-label', lxx ? 'Show the Hebrew' : 'Show the Septuagint, the Greek Old Testament');
  }
}
// A clear serif for the Greek and Septuagint lines (cached for offline by
// the service worker; Georgia until it arrives).
function _rhemaWbwFont() {
  if (document.getElementById('wbwGreekFont')) return;
  const l = document.createElement('link');
  l.id = 'wbwGreekFont'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Gentium+Book+Plus:wght@400;700&display=swap';
  document.head.appendChild(l);
}
function rhemaOpenWordByWord() {
  const refs = _rhemaSel.size > 1 ? _rhemaSelectedRefs() : (_rhemaMenuRef ? [_rhemaMenuRef] : []);
  if (!refs.length) return;
  closeRhemaVerseSheet();
  _rhemaWbwOT = 'hebrew'; // "See the Hebrew" opens on the Hebrew; ⇄ switches
  rhemaWbwShow(refs[0], 'en');
}
async function rhemaWbwShow(ref, tab) {
  const p = ref ? _rhemaParseRef(ref) : null;
  if (!p) return;
  if (tab) _rhemaWbwTab = tab;
  _rhemaWbwRef = ref;
  _rhemaWbwFont();
  if (_rhemaWbwTab !== 'en') {
    // The original's own order: the interlinear (Hebrew / Septuagint / Greek).
    if (isRhemaOTBook(p.book)) _rhemaWbwOT = _rhemaWbwTab === 'lxx' ? 'lxx' : 'hebrew';
    return rhemaOpenInterlinear(ref);
  }
  _rhemaInterlinearRef = ref;
  _rhemaWbwChrome(p);
  document.getElementById('rhemaInterlinearModal')?.classList.add('open');
  const en = document.getElementById('rhemaWbwEnglish');
  if (!en) return;
  en.innerHTML = '<div class="rhema-lk-loading">Lining up the words…</div>';
  const lxx = isRhemaOTBook(p.book) && _rhemaWbwOTMode() === 'lxx';
  try { await _rhemaEnsureLinkData(p.book); if (lxx) await _rhemaEnsureLxxLinkData(p.book); } catch {}
  if (_rhemaWbwRef !== ref || _rhemaWbwTab !== 'en' || (isRhemaOTBook(p.book) && (_rhemaWbwOTMode() === 'lxx') !== lxx)) return;
  const L = lxx ? _rhemaLxxVerseLinks(ref) : _rhemaVerseLinks(ref);
  _rhemaLookupLinks = [L]; _rhemaLookupRefs = [ref];
  const lang = lxx ? 'Greek' : isRhemaOTBook(p.book) ? 'Hebrew' : 'Greek';
  if (!L) { en.innerHTML = `<p class="rhema-lk-foot">This verse’s words can’t be lined up with the ${lxx ? 'Septuagint' : lang} yet.</p>`; return; }
  const esc = _escapeRhemaAttr;
  _rhemaWbwSel = -1;
  en.innerHTML = _rhemaWbwTip(`Tap a word to see it in ${lang}`,
      (lxx ? _rhemaLxxAboutHtml() : '') +
      `<p>${esc(L.ver)} in reading order, with the ${lxx ? 'Septuagint' : lang} word under each part.</p>` +
      `<p><b>≈</b> closest match · <span class="wbw-key-part">faded</span> part of the word beside it · ` +
      (lxx ? 'a word with nothing under it has no word-for-word partner in the Septuagint (tap it to see why).</p>'
        : 'a word with nothing under it is added for English (tap it for its English meaning).</p>') +
      (_rhemaBridgeOpts(L.ver).loose ? `<p>The ${esc(L.ver)} says things in its own words, so fewer words line up one to one with the ${lang}. For word-for-word study, a more literal version (BSB, NASB, ESV, KJV) links more.</p>` : '')) +
    _rhemaWbwEnHtml(L) +
    `<button type="button" class="wbw-link" onclick="rhemaWbwEnglishMeanings()">English meanings of every word</button>` +
    `<div class="wbw-peek" id="rhemaWbwPeek" hidden></div>`;
}

// ── Word by word, Your English: the verse in reading order with the original
// word under each piece (no boxes). Tap a word for a small card about it; tap
// it again (or "Study this word") for its full study.
let _rhemaWbwSel = -1;
// The one-line hint with a small ⓘ that opens the longer explanation.
function _rhemaWbwTip(text, info) {
  return `<p class="wbw-tip"><span class="material-symbols-outlined">touch_app</span><span>${text}</span>` +
    (info ? `<button type="button" class="wbw-info-btn" onclick="rhemaWbwInfo(this)" aria-label="More about this view" aria-expanded="false"><span class="material-symbols-outlined">info</span></button>` : '') +
    `</p>` + (info ? `<div class="wbw-info" hidden>${info}</div>` : '');
}
function rhemaWbwInfo(btn) {
  const box = btn.closest('.wbw-tip')?.nextElementSibling;
  if (!box || !box.classList.contains('wbw-info')) return;
  box.hidden = !box.hidden;
  btn.classList.toggle('on', !box.hidden);
  btn.setAttribute('aria-expanded', String(!box.hidden));
}
// A piece's English with the punctuation around it ("Son," / “Follow).
function _rhemaWbwPunct(L, k) {
  const pcs = L.pieces, pc = pcs[k];
  const before = L.text.slice(k ? pcs[k - 1].end : 0, pc.start);
  const after = L.text.slice(pc.end, k < pcs.length - 1 ? pcs[k + 1].start : L.text.length);
  const lead = (before.match(/[“‘"(\[]+$/) || [''])[0];
  let trail = (after.match(/^[^\s“‘(\[]*/) || [''])[0];
  return { lead, trail };
}
function _rhemaWbwEnHtml(L) {
  const esc = _escapeRhemaAttr, heb = L.layer === 'hebrew';
  return `<div class="wbwa" dir="ltr">` + L.pieces.map((pc, k) => {
    const { lead, trail } = _rhemaWbwPunct(L, k);
    const en = `${esc(lead)}${esc(pc.text)}${esc(trail)}`;
    if (!pc.orig.length) {
      return `<button type="button" class="wbwa-w wbwa-none" data-k="${k}" onclick="rhemaWbwPick(${k})"><span class="wbwa-en">${en}</span><span class="wbwa-o">&nbsp;</span></button>`;
    }
    const orig = pc.orig.map(i => esc(_rhemaOrigSurface(L, i))).join(' ');
    return `<button type="button" class="wbwa-w${pc.part ? ' wbwa-part' : ''}" data-k="${k}" onclick="rhemaWbwPick(${k})">` +
      `<span class="wbwa-en">${en}</span>` +
      `<span class="wbwa-o${heb ? ' rhema-hebrew-text' : ''}" dir="auto">${pc.kind === 'inferred' ? '<i class="wbwa-approx">≈</i>' : ''}${orig}</span></button>`;
  }).join('') + `</div>`;
}
// What the card says about one original word: its sound, dictionary form,
// meaning and grammar (the same sources the word study uses).
function _rhemaWbwWordInfo(book, chapter, verse, layer, word, i, il) {
  const info = { surface: '', translit: '', lemma: '', gloss: '', gram: '' };
  if (!word) return info;
  const heb = layer === 'hebrew';
  info.surface = heb ? _rhemaDisplaySurface(word[0]) : (window.RhemaAlign ? RhemaAlign.cleanSurface(word[0]) : word[0]);
  let resolved = word;
  try { resolved = _rhemaResolveWord(word, book, chapter) || word; } catch {}
  const strongs = String(resolved[1] || '');
  const lex = (heb ? window.RhemaHebrewLexicon : window.RhemaLexicon || {})?.[strongs] || {};
  try { info.gloss = String(_rhemaMeaningDecision(resolved, { layer, book, chapter, verse }).gloss || ''); } catch {}
  if (!info.gloss) info.gloss = String(lex.gloss || lex.brief || '').split(/[;,(]/)[0];
  info.lemma = lex.lemma || '';
  if (!heb) {
    // The dictionary sense ("to love"), not this verse's wording ("loved").
    let m = String(lex.brief || '').split(/[;,(]/)[0].trim();
    if (/^I /.test(m) && /^V/.test(String(resolved[2] || ''))) m = 'to ' + m.slice(2);
    if (m) info.gloss = m;
  }
  if (heb) {
    info.translit = il?.tr || lex.pronounce || '';
    try {
      const pc = il?.ps ? _rhemaParseHebCode(il.ps, resolved[2]) : null;
      if (pc) {
        const parts = [];
        (pc.prefixes || []).forEach(x => { const t = x.say || x.name || x.label; if (t) parts.push(`“${t}” in front`); });
        if (pc.core) parts.push(pc.core.label, ...(pc.core.rows || []).map(r => r.value));
        (pc.suffixes || []).forEach(x => { if (x.say) parts.push(`ending “${x.say}”`); });
        info.gram = parts.filter(Boolean).join(' · ');
      }
    } catch {}
  } else {
    info.translit = window.RhemaAlign ? RhemaAlign.translitGreek(info.surface) : (lex.translit || '');
    try { info.gram = decodeMorph(resolved[2] || '').map(r => r.value).join(' · '); } catch {}
  }
  return info;
}
function _rhemaWbwInfoFor(L, i, il) {
  if (L.layer !== 'lxx') return _rhemaWbwWordInfo(L.p.book, L.p.chapter, L.p.verse, L.layer, L.words[i], i, il);
  return _rhemaLxxWordInfo(L.p.book, L.p.chapter, L.p.verse, L.oc, L.ov, L.words[i], i);
}
// A Septuagint word's card: Strong's-numbered words from the Greek
// dictionary; the rest (names, words the NT never uses) from the LXX word data.
function _rhemaLxxWordInfo(book, chapter, verse, oc, ov, word, i) {
  const info = _rhemaAsOTLayer('lxx', () => _rhemaWbwWordInfo(book, chapter, verse, 'lxx', word, i, null));
  if (!word?.[1]) {
    const e = _rhemaLxxWordSync(book, oc, ov, i);
    if (e) { info.lemma = e.lemma || info.lemma; info.gloss = String(e.gloss || '').split(/\s*;\s*/)[0] || info.gloss; }
  }
  return info;
}
function _rhemaWbwCardHtml(info, opts) {
  const esc = _escapeRhemaAttr;
  const heb = opts.heb;
  return `<div class="wbw-pk">` +
    `<div class="wbw-pk-top"><span class="wbw-pk-o${heb ? ' rhema-hebrew-text' : ''}" dir="auto">${esc(info.surface)}</span>${info.translit ? `<i>${esc(info.translit)}</i>` : ''}</div>` +
    `<p>${opts.here ? `<b>${esc(opts.here)}</b>` : ''}${info.lemma ? `${opts.here ? ' · ' : ''}from <span class="${heb ? 'rhema-hebrew-text' : 'wbw-gk'}" dir="auto">${esc(info.lemma)}</span>` : ''}${info.gloss ? `${opts.here || info.lemma ? ', ' : ''}<i>${esc(info.gloss)}</i>` : ''}</p>` +
    (opts.part ? `<p class="wbw-pk-gram">“${esc(opts.here)}” is part of this ${heb ? 'Hebrew' : 'Greek'} word.</p>` : '') +
    (info.gram ? `<p class="wbw-pk-gram">${esc(info.gram)}</p>` : '') +
    (opts.hereSlot || '') +
    `<button type="button" class="wbw-pk-go" onclick="${opts.study}">Study this word<span class="material-symbols-outlined">arrow_forward</span></button></div>`;
}
// "Meaning here" on a card: the same meaning the word sheet shows for this
// verse. Greek: the word study's meaning that lists this verse. Hebrew: the
// meaning read from how this verse is translated. Nothing when neither is
// known (the card's gloss stands). Filled in once the study has loaded.
let _rhemaWbwHereSeq = 0;
function _rhemaWbwHereSlot(layer, book, oc, ov, idx, word) {
  if (layer === 'lxx' || !word || oc == null || ov == null) return '';
  let strongs = '';
  try { strongs = String((_rhemaResolveWord(word, book, oc) || word)[1] || ''); } catch { strongs = String(word[1] || ''); }
  if (!/^\d+$/.test(strongs)) return '';
  const id = `wbwHere${++_rhemaWbwHereSeq}`;
  const ctx = { book, chapter: String(oc), verse: String(ov), idx: Number(idx) };
  setTimeout(() => _rhemaWbwFillHere(id, layer, strongs, ctx), 0);
  return `<div class="wbw-pk-here" id="${id}" hidden></div>`;
}
async function _rhemaWbwFillHere(id, layer, strongs, ctx) {
  const esc = _escapeRhemaAttr;
  let html = '';
  try {
    if (layer === 'hebrew') {
      const [entry] = await Promise.all([
        loadDeepHebrewLexiconEntry(strongs).catch(() => null),
        _rhemaLoadHebIL(ctx.book).catch(() => null)]);
      const labels = entry?.prose?.senseLabels || [];
      const si = _rhemaHebSenseHere(entry, ctx);
      if (si >= 0) {
        const others = labels.filter((_, i) => i !== si);
        html = `<b>${esc(labels[si])}</b>${others.length ? `<span class="wbw-pk-else">Elsewhere it can mean: ${esc(others.join(' · '))}</span>` : ''}`;
      }
    } else {
      const entry = await loadDeepLexiconEntry(strongs).catch(() => null);
      const ref = `${ctx.book} ${ctx.chapter}:${ctx.verse}`;
      const sense = (entry?.study?.senses || []).find(x => (x.refs || []).includes(ref));
      if (sense) html = `<b>${esc(sense.label)}</b> — ${esc(sense.definition)}`;
    }
  } catch {}
  const el = document.getElementById(id);
  if (!el || !html) return;
  el.innerHTML = `<span class="wbw-pk-here-k">Meaning here</span><p>${html}</p>`;
  el.hidden = false;
}
function _rhemaWbwShowPeek(id, html) {
  const peek = document.getElementById(id);
  if (!peek) return;
  peek.innerHTML = `<button type="button" class="wbw-pk-x" onclick="this.parentNode.hidden=true;_rhemaWbwClearSel()" aria-label="Close"><span class="material-symbols-outlined">close</span></button>` + html;
  peek.hidden = false;
}
function _rhemaWbwClearSel() {
  _rhemaWbwSel = -1;
  document.querySelectorAll('.wbwa-w.on, .wbwd .lit').forEach(el => el.classList.remove('on', 'lit'));
}
function rhemaWbwPick(k) {
  const L = _rhemaLookupLinks[0];
  const pc = L?.pieces?.[k];
  if (!pc) return;
  const esc = _escapeRhemaAttr;
  const lang = L.layer === 'hebrew' ? 'Hebrew' : 'Greek';
  if (_rhemaWbwSel === k && pc.orig.length === 1) return rhemaLookupOpen(0, pc.orig[0]); // second tap: study it
  _rhemaWbwSel = k;
  document.querySelectorAll('#rhemaWbwEnglish .wbwa-w').forEach(b => b.classList.toggle('on', Number(b.dataset.k) === k));
  if (!pc.orig.length) {
    const why = L.layer === 'lxx' && pc.noGreek
      ? `The Hebrew behind this word has no word-for-word partner in the Septuagint here: the Greek says it its own way or leaves it out.`
      : L.layer === 'lxx'
        ? `No Septuagint word sits under this one: the ${esc(L.ver)} adds it so the sentence reads well in English.`
        : `No ${lang} word sits under this one: the ${esc(L.ver)} adds it so the sentence reads well in English.`;
    return _rhemaWbwShowPeek('rhemaWbwPeek', `<div class="wbw-pk"><p><b>${esc(pc.text)}</b></p>` +
      `<p class="wbw-pk-gram">${why}</p>` +
      `<button type="button" class="wbw-pk-go" onclick="rhemaShowEnglishMeaning(decodeURIComponent('${encodeURIComponent(pc.text)}'))">English meaning<span class="material-symbols-outlined">arrow_forward</span></button></div>`);
  }
  const html = pc.orig.slice(0, 3).map(i => {
    const il = L.layer === 'hebrew' ? _rhemaHebILWord(L.p.book, L.oc, L.ov, i) : null;
    const info = _rhemaWbwInfoFor(L, i, il);
    return _rhemaWbwCardHtml(info, { heb: L.layer === 'hebrew', here: pc.text, part: pc.part, study: `rhemaLookupOpen(0,${i})`,
      hereSlot: _rhemaWbwHereSlot(L.layer, L.p.book, L.oc, L.ov, i, L.words[i]) });
  }).join('');
  _rhemaWbwShowPeek('rhemaWbwPeek', (pc.orig.length > 1 ? `<p class="wbw-pk-many">“${esc(pc.text)}” is ${pc.orig.length} ${lang} words:</p>` : '') + html);
}
function rhemaWbwStep(d) {
  const p = _rhemaWbwRef ? _rhemaParseRef(_rhemaWbwRef) : null;
  if (!p) return;
  const list = _rhemaVerseList(p.book, String(p.chapter));
  const v = list[list.indexOf(String(p.verse)) + d];
  if (v) rhemaWbwShow(_rhemaXrefKeyForVerse(p.book, p.chapter, v));
}
function rhemaWbwEnglishMeanings() {
  const ref = _rhemaWbwRef;
  closeRhemaInterlinear();
  _rhemaMenuRef = ref;
  _rhemaOpenWordPicker('english');
}

// ── Look up a word: the Hebrew / Greek word behind each English word ──────────
// The verse menu's word picker lists the verse in the reader's own English, in
// reading order, with the original word under each piece of it. Tapping a
// piece opens that Hebrew (Old Testament) or Greek (New Testament) word's
// sheet. The pairing is the interlinear's matcher run on the version on
// screen: "≈" marks a best match; words with no original word behind them
// (supplied for English, or worded too differently to pin down) stay plain and
// open their English meaning instead.
let _rhemaLookupLinks = [];
async function _rhemaEnsureLinkData(book) {
  if (isRhemaOTBook(book)) {
    await Promise.all([_rhemaLoadDataFile('rhema-ot-hebrew.js'), _rhemaLoadDataFile('rhema-hebrew-lexicon.js')]);
    await Promise.all([_rhemaLoadHebIL(book), _rhemaLoadHebRend()]);
  } else {
    if (!_rhemaData()) await loadRhemaScripts();
    await _ensureRhemaBsbAlign();
  }
  if (!window.RhemaAlign) throw new Error('aligner missing');
}
// The verse's English cut into pieces in reading order, each with the original
// words it renders: { text, start, end, orig: [index…], kind }.
function _rhemaVerseLinks(ref) {
  const p = ref ? _rhemaParseRef(ref) : null;
  if (!p || !window.RhemaAlign) return null;
  const text = _rhemaReaderText(p.book, p.chapter, p.verse) || '';
  if (!text) return null;
  const ver = (typeof _rhemaReaderDisplayLabel === 'function' && _rhemaReaderDisplayLabel()) || 'BSB';
  let words, out, oc, ov, layer;
  try {
    if (isRhemaOTBook(p.book)) {
      layer = 'hebrew';
      [oc, ov] = _rhemaOrigRef(p.book, p.chapter, p.verse, 'hebrew');
      words = (window.RhemaHebrewOT?.text?.[p.book] || {})[oc]?.[ov] || [];
      if (!words.length || !_rhemaHebILData(p.book)) return null;
      const items = _rhemaHebBridgeItems(p.book, oc, ov).map(it => ({ ...it }));
      if (ver !== 'BSB') {
        let table = null;
        try { table = _rhemaHebVersionLexicon(ver, p.book, String(p.chapter)); } catch {}
        if (table) items.forEach(it => { it.learned = RhemaAlign.learnedFor(table, it.key); });
      }
      out = RhemaAlign.bridgeToVersion(items, text, _rhemaBridgeOpts(ver));
    } else {
      layer = 'nt-greek';
      oc = String(p.chapter); ov = String(p.verse);
      words = _rhemaOrigWords(p.book, p.chapter, p.verse);
      if (!words.length) return null;
      const decisions = words.map(w => _rhemaMeaningDecision(_rhemaResolveWord(w, p.book, p.chapter), { layer, book: p.book, chapter: p.chapter, verse: p.verse }));
      // Bridge even for the BSB itself: the pieces need character positions.
      out = _rhemaVersionRenderingsForVerse(p, words, decisions, text, ver === 'BSB' ? 'BSB text' : ver, ver === 'BSB' ? { learn: false } : {});
    }
  } catch (e) { console.warn('lookup links', e); return null; }
  const toks = RhemaAlign.tokenizeEnglish(text);
  const owners = toks.map(() => []);
  out.forEach((r, i) => {
    if (!r || !r.text || r.start == null) return;
    toks.forEach((t, k) => { if (t.start >= r.start && t.end <= r.end) owners[k].push(i); });
  });
  const pieces = [];
  toks.forEach((t, k) => {
    const key = owners[k].join(',');
    const last = pieces[pieces.length - 1];
    if (last && key && last.key === key && last.endTok === k - 1) { last.end = t.end; last.endTok = k; last.text = text.slice(last.start, last.end); return; }
    const kinds = owners[k].map(i => out[i].kind);
    pieces.push({ key, start: t.start, end: t.end, endTok: k, text: t.raw, orig: owners[k], kind: !owners[k].length ? '' : kinds.every(x => x === 'match' || x === 'exact') ? 'match' : 'inferred' });
  });
  // Greek: English "the" / "a" takes the article right in front of the Greek
  // word its next English word goes with ("the world" = τὸν κόσμον, not the ὁ
  // of ὁ θεός), allowing one adjective or name between (ἡ Ἰουδαία χώρα). If
  // there's none and its current article belongs to another phrase, it shows
  // no Greek rather than a wrong one.
  if (layer === 'nt-greek') {
    const ART = /^(the|a|an)$/i;
    const isArt = j => /^T-/.test(String(words[j]?.[2] || ''));
    const taken = new Set();
    pieces.forEach(pc => { if (!ART.test(pc.text)) pc.orig.forEach(i => taken.add(i)); });
    pieces.forEach((pc, k) => {
      if (!ART.test(pc.text)) return;
      const next = pieces[k + 1];
      if (!next || !next.orig.length || ART.test(next.text)) return;
      const lo = Math.min(...next.orig);
      let cand = -1;
      if (isArt(lo - 1) && !taken.has(lo - 1)) cand = lo - 1;
      else if (isArt(lo - 2) && !taken.has(lo - 2) && /^(N-|A-)/.test(String(words[lo - 1]?.[2] || ''))) cand = lo - 2;
      if (cand >= 0) { pc.orig = [cand]; pc.kind = 'match'; taken.add(cand); return; }
      if (pc.orig.length && pc.orig.every(i => isArt(i)) && pc.orig.some(i => i < lo - 3 || i >= lo)) { pc.orig = []; pc.kind = ''; }
      else pc.orig.forEach(i => taken.add(i));
    });
  }
  // Hebrew packs pronouns and "and" into its words: "he refreshes" is one verb
  // (its ending says "he"), "his name" is one noun with a "his" ending, "and"
  // is the וְ on the front of the next word. A pronoun or "and" left over goes
  // with the neighboring word whose grammar (Berean parsing) shows exactly it.
  if (layer === 'hebrew') {
    // A name written as two Hebrew words (עִמָּנוּ אֵל, "Immanuel"): the word
    // data marks the first with "+". Both go under the English name.
    words.forEach((w, i) => {
      if (!/\+$/.test(String(w?.[3] || '')) || i + 1 >= words.length) return;
      const a = pieces.find(pc => pc.orig.includes(i)), b = pieces.find(pc => pc.orig.includes(i + 1));
      if (b && !a) b.orig = [i, ...b.orig].sort((x, y) => x - y);
      else if (a && !b) a.orig = [...a.orig, i + 1].sort((x, y) => x - y);
    });
    const PGN = { he: ['3ms'], him: ['3ms'], his: ['3ms'], himself: ['3ms'], she: ['3fs'], her: ['3fs'], herself: ['3fs'], it: ['3ms', '3fs'], its: ['3ms', '3fs'],
      they: ['3mp', '3fp', '3cp'], them: ['3mp', '3fp', '3cp'], their: ['3mp', '3fp', '3cp'], themselves: ['3mp', '3fp', '3cp'],
      i: ['1cs'], me: ['1cs'], my: ['1cs'], mine: ['1cs'], myself: ['1cs'], we: ['1cp'], us: ['1cp'], our: ['1cp'],
      you: ['2ms', '2fs', '2mp', '2fp'], your: ['2ms', '2fs', '2mp', '2fp'], yourself: ['2ms', '2fs'], thou: ['2ms', '2fs'], thee: ['2ms', '2fs'], thy: ['2ms', '2fs'], thine: ['2ms', '2fs'], ye: ['2mp', '2fp'] };
    // "I", "he", "they"… (the one doing it) live in a verb's ending; "my",
    // "his", "them"… (whose / to whom) in a word's suffix ("| 1cs").
    const SUBJ = new Set(['i', 'he', 'she', 'we', 'they', 'thou', 'ye']);
    const OBJ = new Set(['me', 'my', 'mine', 'myself', 'him', 'his', 'himself', 'her', 'herself', 'us', 'our', 'them', 'their', 'themselves', 'thee', 'thy', 'thine', 'yourself']);
    const fits = (ps, low, g) => {
      const [main, ...suf] = String(ps).split(' | ');
      const inVerb = /^(?:.*, )?V-/.test(main) && new RegExp(`-${g}\\b`).test(main);
      const inSuffix = suf.some(x => x.trim() === g);
      return SUBJ.has(low) ? inVerb : OBJ.has(low) ? inSuffix : (inVerb || inSuffix);
    };
    pieces.forEach((pc, k) => {
      if (pc.orig.length) return;
      const low = pc.text.toLowerCase();
      const want = PGN[low] || (low === 'and' ? 'and' : null);
      if (!want) return;
      // The nearest word (either side, up to three pieces away) whose grammar fits.
      let best = null;
      for (const dir of (want === 'and' ? [1] : [1, -1])) {
        for (let d = 1; d <= 3; d++) {
          const x = pieces[k + dir * d]; if (!x) break;
          if (!x.orig.length) continue;
          const hit = x.orig.find(i => {
            const ps = _rhemaHebILWord(p.book, oc, ov, i)?.ps || '';
            return want === 'and' ? /(^|\| )Conj-w\b/.test(ps) : want.some(g => fits(ps, low, g));
          });
          if (hit != null) { if (!best || d < best.d) best = { hit, d }; break; }
        }
      }
      if (best) { pc.orig = [best.hit]; pc.kind = 'match'; pc.part = true; }
    });
  }
  return { ref, p, text, ver, layer, oc, ov, words, out, pieces };
}
// ── Septuagint word links ──────────────────────────────────────────────────
// Your English is translated from the Hebrew, so the Septuagint's words are
// lined up with it through the Hebrew word behind each English word: MACULA
// Hebrew's word-by-word alignment of the Hebrew with the Greek says which
// Septuagint word stands for each part of each Hebrew word (its prefix, the
// word itself, its suffix). data/lxx-links/<BOOK>.json, built by
// scripts/build-lxx-links.py. A Greek word the alignment doesn't pair is left
// unlinked, never guessed.
const RHEMA_LXX_LINKS_VERSION = '3.0.690';
const _rhemaLxxLinksData = new Map();
const _rhemaLxxLinksLoading = new Map();
function _rhemaLoadLxxLinks(book) {
  if (_rhemaLxxLinksData.has(book)) return Promise.resolve(_rhemaLxxLinksData.get(book));
  let p = _rhemaLxxLinksLoading.get(book);
  if (!p) {
    p = fetch(`data/lxx-links/${encodeURIComponent(book)}.json?v=${RHEMA_LXX_LINKS_VERSION}`)
      .then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then(d => { _rhemaLxxLinksLoading.delete(book); if (d) _rhemaLxxLinksData.set(book, d); return d; });
    _rhemaLxxLinksLoading.set(book, p);
  }
  return p;
}
async function _rhemaEnsureLxxLinkData(book) {
  await _rhemaEnsureLinkData(book);
  await Promise.all([_rhemaLoadDataFile('rhema-lxx.js'), _rhemaLoadLxxLinks(book), _rhemaLoadLxxWords(book)]);
}
function _rhemaLxxAboutHtml() {
  return `<p>The Septuagint is the Greek translation of the Old Testament, made in the centuries before Jesus. The New Testament writers often quote it.</p>` +
    `<p>Your English is translated from the Hebrew, so each Greek word is matched through the Hebrew word behind it (MACULA Hebrew’s word-by-word alignment of the Hebrew with the Greek).</p>`;
}
const _RHEMA_GREEK_AND = new Set(['και', 'δε', 'τε']);
function _rhemaLxxVerseLinks(ref) {
  const p = ref ? _rhemaParseRef(ref) : null;
  if (!p || !isRhemaOTBook(p.book) || !window.RhemaLXX) return null;
  const d = _rhemaLxxLinksData.get(p.book);
  if (!d) return null;
  const H = _rhemaAsOTLayer('hebrew', () => _rhemaVerseLinks(ref));
  if (!H) return null;
  const [lc, lv] = _rhemaOrigRef(p.book, p.chapter, p.verse, 'lxx');
  const words = window.RhemaLXX.text?.[p.book]?.[lc]?.[lv] || [];
  if (!words.length) return null;
  // Hebrew word → { p: prefix, m: the word, s: suffix } → Septuagint word
  // indexes. x: the word's Greek found by gap filling (between its neighbors'
  // Greek), shown as a closest match (≈).
  const map = {};
  const gapFilled = new Set();
  String(d.v?.[`${Number(p.chapter)}:${Number(p.verse)}`] || '').split(' ').forEach(t => {
    const m = t.match(/^(\d+)([pmsx])(\d+)$/);
    if (!m || Number(m[3]) >= words.length) return;
    if (m[2] === 'x') gapFilled.add(Number(m[3]));
    ((map[m[1]] = map[m[1]] || { p: [], m: [], s: [] })[m[2] === 'x' ? 'm' : m[2]]).push(Number(m[3]));
  });
  const bare = i => String(words[i]?.[0] || '').normalize('NFD').replace(/[̀-ͯ’'᾿]/g, '').toLowerCase();
  // "his", "them"… (a Hebrew suffix) and "and" (a Hebrew prefix) take only that
  // part's Greek; the word they were split from keeps the rest.
  const claimed = new Set();
  const partGreek = (pc) => {
    const low = pc.text.toLowerCase();
    const out = [];
    pc.orig.forEach(h => {
      const e = map[h]; if (!e) return;
      if (low === 'and') e.p.filter(i => _RHEMA_GREEK_AND.has(bare(i))).forEach(i => out.push(i));
      else e.s.forEach(i => out.push(i));
    });
    out.forEach(i => claimed.add(i));
    return out;
  };
  // An English pronoun matched to a whole Hebrew word ("Him" for שְׁמוֹ, "his
  // name") is the word's suffix: take only the suffix's Greek (αὐτοῦ).
  const PRON = /^(he|him|his|himself|she|her|herself|it|its|they|them|their|themselves|i|me|my|mine|myself|we|us|our|you|your|yourself|yourselves|thou|thee|thy|thine|ye)$/i;
  const pronounOnly = pc => !pc.part && PRON.test(pc.text) && pc.orig.some(h => map[h]?.s.length);
  const partOut = H.pieces.map(pc => (pc.part || pronounOnly(pc) ? partGreek(pc) : null));
  // Does this Hebrew word have a main part (not just "and"/"the"/"in" in
  // front or a "his"/"my" ending)? Same split as the link builder.
  const hasMain = h => {
    const segs = String(H.words[h]?.[2] || '').replace(/^[HA]/, '').split('/');
    let main = false;
    for (const sg of segs) { if (/^S/.test(sg)) continue; if (!main && /^(C|R|Td|Ti|Tr)/.test(sg)) continue; main = true; }
    return main;
  };
  const pieces = H.pieces.map((pc, k) => {
    let orig;
    if (partOut[k]) orig = partOut[k];
    else {
      orig = [];
      pc.orig.forEach(h => {
        const e = map[h]; if (!e) return;
        const gk = [...e.p, ...e.m, ...e.s].filter(i => !claimed.has(i));
        // The word's own Greek wasn't found and only small attached words are
        // left ("in", "the", "his"): they'd misstate it, so show nothing.
        if (!e.m.length && hasMain(h) && gk.every(i => /^(T-|PREP|CONJ|PRT|PRON)/.test(String(words[i]?.[2] || '')))) return;
        gk.forEach(i => orig.push(i));
      });
    }
    orig = [...new Set(orig)].sort((a, b) => a - b);
    const noGreek = !orig.length && pc.orig.length > 0;
    const kind = !orig.length ? '' : orig.some(i => gapFilled.has(i)) ? 'inferred' : pc.kind;
    return { ...pc, orig, noGreek, kind, part: orig.length ? pc.part : false };
  });
  return { ...H, layer: 'lxx', words, oc: lc, ov: lv, out: [], pieces, heb: H };
}
function _rhemaOrigSurface(L, i) {
  const w = L.words[i];
  return w ? (L.layer === 'hebrew' ? _rhemaDisplaySurface(w[0]) : (window.RhemaAlign ? RhemaAlign.cleanSurface(w[0]) : w[0])) : '';
}
function _rhemaLookupChipsHtml(L, li) {
  const esc = _escapeRhemaAttr;
  return L.pieces.map((pc, pi) => {
    if (!pc.orig.length) {
      return `<button class="rhema-word-chip rhema-lk-chip rhema-lk-none" onclick="rhemaShowEnglishMeaning(decodeURIComponent('${encodeURIComponent(pc.text)}'))"><span class="rhema-lk-en">${esc(pc.text)}</span><span class="rhema-lk-orig">&nbsp;</span></button>`;
    }
    const orig = pc.orig.map(i => _rhemaOrigSurface(L, i)).join(' · ');
    return `<button class="rhema-word-chip rhema-lk-chip${pc.kind === 'inferred' ? ' rhema-lk-approx' : ''}${pc.part ? ' rhema-lk-part' : ''}" onclick="rhemaLookupPiece(${li},${pi})"${pc.part ? ` title="Part of this ${L.layer === 'hebrew' ? 'Hebrew' : 'Greek'} word"` : ''}>` +
      `<span class="rhema-lk-en">${esc(pc.text)}</span>` +
      `<span class="rhema-lk-orig${L.layer === 'hebrew' ? ' rhema-hebrew-text' : ''}">${pc.kind === 'inferred' ? '≈ ' : ''}${esc(orig)}</span></button>`;
  }).join('');
}
let _rhemaLookupRefs = [];
async function _rhemaOpenLookup(again) {
  const refs = again && _rhemaLookupRefs.length ? _rhemaLookupRefs
    : (_rhemaSel.size > 1 ? _rhemaSelectedRefs() : (_rhemaMenuRef ? [_rhemaMenuRef] : []));
  if (!refs.length) return;
  _rhemaLookupRefs = refs;
  const p0 = _rhemaParseRef(refs[0]);
  const wrap = document.getElementById('rhemaWordPickChips');
  const refEl = document.getElementById('rhemaWordPickRef');
  const label = document.getElementById('rhemaWordPickLabel');
  _rhemaWordPickMode = 'lookup';
  closeRhemaVerseSheet();
  document.getElementById('rhemaWordPickModal')?.classList.add('open');
  const lang = p0 && isRhemaOTBook(p0.book) ? 'Hebrew' : 'Greek';
  if (label) label.textContent = `Tap a word to see the ${lang} behind it`;
  if (refEl) refEl.textContent = refs.length > 1 ? `${refs.length} verses` : (_rhemaDisplayRefFromKey(refs[0]) || refs[0]);
  if (wrap) wrap.innerHTML = '<div class="rhema-lk-loading">Lining up the words…</div>';
  try { await _rhemaEnsureLinkData(p0.book); } catch {}
  if (!document.getElementById('rhemaWordPickModal')?.classList.contains('open') || _rhemaWordPickMode !== 'lookup') return;
  _rhemaLookupLinks = refs.map(_rhemaVerseLinks);
  if (!_rhemaLookupLinks.some(Boolean)) { _rhemaOpenWordPicker('lookup'); return; } // no original text here: English meanings
  const groups = _rhemaLookupLinks.map((L, li) => {
    if (!L) return '';
    const chips = `<div class="rhema-word-chips rhema-lk-chips">${_rhemaLookupChipsHtml(L, li)}</div>`;
    return refs.length > 1 ? `<div class="rhema-wordpick-group"><div class="rhema-wordpick-grouphd">${_escapeRhemaAttr(_rhemaDisplayRefFromKey(L.ref) || L.ref)}</div>${chips}</div>` : chips;
  }).join('');
  const ver = _rhemaLookupLinks.find(Boolean)?.ver || '';
  _rhemaWordPickSwitch('English meanings instead', "_rhemaOpenWordPicker('english')");
  if (wrap) wrap.innerHTML = groups +
    (_rhemaBridgeOpts(ver).loose ? `<p class="rhema-lk-foot">The ${_escapeRhemaAttr(ver)} says things in its own words, so fewer words line up one to one with the ${lang}. For word-for-word study, a more literal version (BSB, NASB, ESV, KJV) links more.</p>` : '') +
    `<p class="rhema-lk-foot">${_escapeRhemaAttr(ver)} in reading order · <b>≈</b> best match · <span class="rhema-lk-key-part">faded</span> part of the word beside it · <span class="rhema-lk-key-none">plain</span> no ${lang} word (tap for its English meaning)</p>` +
    '';
}
// The picker's second button (next to Close): switch between the original
// words and English meanings; hidden when there's nothing to switch to.
function _rhemaWordPickSwitch(label, action) {
  const b = document.getElementById('rhemaWordPickSwitch');
  if (!b) return;
  b.hidden = !label;
  if (label) { b.textContent = label; b.setAttribute('onclick', action); }
}
// A piece of English → its original word's sheet; two or more → choose one.
function rhemaLookupPiece(li, pi) {
  const L = _rhemaLookupLinks[li];
  const pc = L?.pieces?.[pi];
  if (!pc || !pc.orig.length) return;
  if (pc.orig.length === 1) return rhemaLookupOpen(li, pc.orig[0]);
  const esc = _escapeRhemaAttr;
  const lex = L.layer === 'hebrew' ? (window.RhemaHebrewLexicon || {}) : (window.RhemaLexicon || {});
  const inSheet = document.getElementById('rhemaInterlinearModal')?.classList.contains('open') && _rhemaWbwTab === 'en';
  const wrap = document.getElementById(inSheet ? 'rhemaWbwEnglish' : 'rhemaWordPickChips');
  const label = document.getElementById('rhemaWordPickLabel');
  const pickMsg = `“${pc.text}” is ${pc.orig.length} ${L.layer === 'hebrew' ? 'Hebrew' : 'Greek'} words. Pick one:`;
  if (label && !inSheet) label.textContent = pickMsg;
  if (wrap) wrap.innerHTML = (inSheet ? `<div class="rhema-wbw-hint">${esc(pickMsg)}</div>` : '') + pc.orig.map(i => {
    const w = L.words[i] || [];
    const e = lex[String(w[1])] || {};
    const here = L.layer === 'hebrew' ? (_rhemaHebILWord(L.p.book, L.oc, L.ov, i)?.en || '') : '';
    return `<button type="button" class="rhema-lk-choice" onclick="rhemaLookupOpen(${li},${i})">` +
      `<span><b>${esc(e.gloss || e.brief || here || '')}</b>${here ? `<small>BSB here: “${esc(_rhemaHebPlain(here))}”</small>` : ''}</span>` +
      `<span class="rhema-lk-choice-w${L.layer === 'hebrew' ? ' rhema-hebrew-text' : ''}">${esc(_rhemaOrigSurface(L, i))}</span></button>`;
  }).join('') + (inSheet ? `<button type="button" class="rhema-lk-switch" onclick="rhemaWbwShow(_rhemaWbwRef,'en')">Back to the verse</button>` : '');
  if (!inSheet) _rhemaWordPickSwitch('Back to the verse', '_rhemaOpenLookup(true)');
}
function rhemaLookupOpen(li, i) {
  const L = _rhemaLookupLinks[li];
  if (!L) return;
  closeRhemaWordPick();
  if (document.getElementById('rhemaInterlinearModal')?.classList.contains('open')) closeRhemaInterlinear();
  // The word's sheet reads the reader's Old Testament text: switch it to the
  // Hebrew or the Septuagint to match the word being studied.
  if (L.layer === 'hebrew' && _rhemaOTLayer === 'lxx') setRhemaOTLayer('hebrew');
  if (L.layer === 'lxx' && _rhemaOTLayer !== 'lxx') setRhemaOTLayer('lxx');
  if (L.p.book !== _rhemaBook) return;
  openRhemaSheet(i, L.ov, L.oc);
}

// ── Interlinear-lite ───────────────────────────────────────────────────────────
// Tap a verse → the original text word by word, each with transliteration and a
// lexicon-checked English gloss. This uses the SAME _rhemaMeaningDecision resolver
// the Greek reader trusts, so every gloss is per original-language token — the one
// direction that is actually accurate. English translations are not word-aligned
// to the Greek, so we never place a Greek word "under" an English one.
let _rhemaInterlinearRef = null;
let _rhemaInterlinearChoiceRef = null;

function closeRhemaInterlinearChoice(e) {
  if (e && e.target !== document.getElementById('rhemaInterlinearChoiceModal')) return;
  document.getElementById('rhemaInterlinearChoiceModal')?.classList.remove('open');
  _rhemaInterlinearChoiceRef = null;
}

function chooseRhemaInterlinearLayer(layer) {
  const ref = _rhemaInterlinearChoiceRef;
  if (!ref) return;
  closeRhemaInterlinearChoice();
  if (_rhemaOTLayer !== layer) setRhemaOTLayer(layer);
  rhemaOpenInterlinear(ref);
}

async function rhemaOpenInterlinear(ref) {
  ref = ref || _rhemaXrefKeyForVerse(_rhemaBook, _rhemaChapter, _rhemaVerse);
  _rhemaInterlinearRef = ref;
  const modal = document.getElementById('rhemaInterlinearModal');
  if (!modal) return;
  const p = _rhemaParseRef(ref);
  const refEl = document.getElementById('rhemaInterlinearRef');
  const engEl = document.getElementById('rhemaInterlinearEnglish');
  const gridEl = document.getElementById('rhemaInterlinearGrid');
  if (p) { _rhemaWbwRef = ref; if (_rhemaWbwTab === 'en') _rhemaWbwTab = _rhemaWbwOrigTab(p.book); _rhemaWbwChrome(p); }
  if (refEl && p) refEl.textContent = `${_rhemaBookName(p.book)} ${p.chapter}:${p.verse}`;
  if (engEl && p) engEl.textContent = _rhemaReaderText(p.book, p.chapter, p.verse) || '';
  if (gridEl) gridEl.innerHTML = '<div class="rhema-il-loading">Loading…</div>';
  _rhemaSetInterlinearVersionNote('');
  modal.classList.add('open');
  if (!_rhemaData()) {
    try { await loadRhemaScripts(); }
    catch { if (gridEl) gridEl.innerHTML = '<div class="rhema-il-loading">Could not load the scripture data. Check your connection.</div>'; return; }
    if (_rhemaInterlinearRef !== ref) return; // user moved on while loading
  }
  if (p && isRhemaOTBook(p.book)) {
    // Both modes line up through the Hebrew; the Septuagint also needs its
    // text, word links and word data.
    try {
      await _rhemaEnsureLinkData(p.book).catch(() => _rhemaLoadDataFile('rhema-ot-hebrew.js'));
      if (_rhemaWbwOTMode() === 'lxx') await _rhemaEnsureLxxLinkData(p.book).catch(() => _rhemaLoadDataFile('rhema-lxx.js'));
    }
    catch { if (gridEl) gridEl.innerHTML = '<div class="rhema-il-loading">Could not load the original-language text. Check your connection.</div>'; return; }
    if (_rhemaInterlinearRef !== ref) return;
  }
  // Word-for-word English needs the Berean alignment; load it (once) before we
  // render so the very first open already shows the version's words.
  if (!window.RhemaBSBAlign) {
    await _ensureRhemaBsbAlign();
    if (_rhemaInterlinearRef !== ref) return; // user moved on while loading
  }
  _rhemaRenderInterlinear(ref);
}

// Per-token English for the version on screen. Shared by the interlinear and
// the word study's "How translations render it here". Each result carries a
// kind (see rhema-align.js): exact · match · inferred · none · ''.
// Every English word the lexicons give for a word — including Strong's list of
// how the KJV rendered it — so a version's synonym can still be found.
function _rhemaBridgeMeanings(entry, lex) {
  let m = [];
  try { m = [..._deepExpectedMeaningWords(entry || {}, lex || {}) || []]; } catch {}
  const kjvDef = String((lex && lex.kjv_def) || '').toLowerCase().replace(/^--/, '');
  for (const w of kjvDef.split(/[^a-z]+/)) if (w.length > 2 && !(typeof _DEEP_GLUE_WORDS !== 'undefined' && _DEEP_GLUE_WORDS.has(w))) m.push(w);
  return [...new Set(m)].slice(0, 40);
}
function _rhemaBridgeItems(p, words, decisions) {
  const bsbEng = _rhemaBsbEnglishForTokens(words, p.book, p.chapter, p.verse);
  return decisions.map((d, i) => {
    // Hebrew/LXX glosses can be whole definitions — only the head is a rendering.
    const gloss = String((d && d.gloss) || '').split(/[;,(]/)[0];
    const s = (_rhemaResolveWord(words[i], p.book, p.chapter) || words[i] || [])[1];
    return { bsb: bsbEng[i], gloss, meanings: _rhemaBridgeMeanings(d && d.entry, d && d.lex), key: s ? String(RhemaAlign.canon ? RhemaAlign.canon(s) : s) : '' };
  });
}

// A version's own wording, learned from the other verses of the chapter that
// are on this device: bridge every verse once, record how this version rendered
// each Greek word, then use that for the verse being read. Turns the NIV's
// "teachers of the law" or the KJV's "offences" from guesses into matches.
// Nothing leaves the device; it's computed from the reader's own copy.
const _rhemaVerLexCache = new Map();
const _rhemaChapterItemsCache = new Map();
function _rhemaVersionChapterText(version, book, chapter, verse) {
  if (version === 'MSB' || version === 'BSB') return _rhemaEnglishText(book, chapter, verse, version) || '';
  const chap = typeof _vsChapterFromMemory === 'function' ? _vsChapterFromMemory(version, book, String(chapter)) : null;
  return chap ? String(chap[String(verse)] || '') : '';
}
function _rhemaVersionChapterLexicon(book, chapter, version, textOf) {
  if (typeof isRhemaNTBook === 'function' && !isRhemaNTBook(book)) return null;
  const verses = (_rhemaText()[book] || {})[chapter];
  if (!verses) return null;
  const key = `${version}|${_rhemaTextMode}|${book}|${chapter}`;
  const cached = _rhemaVerLexCache.get(key);
  // Re-learn if more of the chapter has arrived since (API blocks stream in).
  const avail = Object.keys(verses).filter(v => textOf(v)).length;
  if (cached && cached.avail >= avail) return cached.table;
  const table = new Map();
  // The Greek side of each verse doesn't depend on the version: build it once
  // per chapter and reuse it for every version.
  const ik = `${_rhemaTextMode}|${book}|${chapter}`;
  let itemsByVerse = _rhemaChapterItemsCache.get(ik);
  if (!itemsByVerse) {
    itemsByVerse = {};
    _rhemaChapterItemsCache.set(ik, itemsByVerse);
    if (_rhemaChapterItemsCache.size > 12) _rhemaChapterItemsCache.delete(_rhemaChapterItemsCache.keys().next().value);
  }
  for (const v of Object.keys(verses)) {
    const text = textOf(v);
    if (!text) continue;
    if (!itemsByVerse[v]) {
      const ws = verses[v];
      const decisions = ws.map(w => _rhemaMeaningDecision(_rhemaResolveWord(w, book, chapter), { layer: 'nt-greek', book, chapter, verse: v }));
      itemsByVerse[v] = _rhemaBridgeItems({ book, chapter, verse: v }, ws, decisions);
    }
    const items = itemsByVerse[v].map(it => ({ ...it }));
    RhemaAlign.learnRenderings(items, RhemaAlign.bridgeToVersion(items, text, _rhemaBridgeOpts(version)), table);
  }
  _rhemaVerLexCache.set(key, { table, avail });
  if (_rhemaVerLexCache.size > 24) _rhemaVerLexCache.delete(_rhemaVerLexCache.keys().next().value);
  return table;
}

function _rhemaVersionRenderingsForVerse(p, words, decisions, versionText, version, opts = {}) {
  if (!window.RhemaAlign) return words.map(() => ({ text: '', kind: '' }));
  const bsbEng = _rhemaBsbEnglishForTokens(words, p.book, p.chapter, p.verse);
  if (version === 'BSB' && bsbEng.some(e => e != null)) return RhemaAlign.bsbRenderings(bsbEng);
  const items = _rhemaBridgeItems(p, words, decisions);
  if (opts.learn !== false && RhemaAlign.learnRenderings) {
    let table = null;
    try {
      const textOf = opts.chapterText || ((v) => _rhemaVersionChapterText(version, p.book, p.chapter, v));
      table = _rhemaVersionChapterLexicon(p.book, p.chapter, version, textOf);
    } catch {}
    if (table) items.forEach(it => { it.learned = RhemaAlign.learnedFor(table, it.key); });
  }
  return RhemaAlign.bridgeToVersion(items, versionText, _rhemaBridgeOpts(version));
}
function rhemaToggleInterlinearDetails() {
  _rhemaIlDetails = !_rhemaIlDetails;
  try { localStorage.setItem('rhemaIlDetails', _rhemaIlDetails ? '1' : '0'); } catch {}
  if (_rhemaInterlinearRef) _rhemaRenderInterlinear(_rhemaInterlinearRef);
}

function _rhemaRenderInterlinear(ref) {
  const p = _rhemaParseRef(ref);
  if (p && isRhemaOTBook(p.book)) return _rhemaAsOTLayer(_rhemaWbwOTMode(), () => _rhemaRenderInterlinearNow(ref));
  return _rhemaRenderInterlinearNow(ref);
}
function _rhemaRenderInterlinearNow(ref) {
  const gridEl = document.getElementById('rhemaInterlinearGrid');
  if (!gridEl) return;
  const p = _rhemaParseRef(ref);
  if (!p) { gridEl.innerHTML = ''; return; }
  const layer = getCurrentOriginalLanguageLayer(p.book);
  const isHebrew = layer === 'hebrew';
  const words = _rhemaOrigWords(p.book, p.chapter, p.verse);
  if (!words.length) {
    gridEl.innerHTML = '<div class="rhema-il-loading">No original-language text is available for this verse yet.</div>';
    _rhemaSetInterlinearVersionNote('');
    return;
  }
  gridEl.classList.toggle('rhema-il-rtl', isHebrew);
  gridEl.classList.toggle('rhema-il-details', _rhemaIlDetails);
  // Hebrew: the Berean word table gives each word's English and sound for this
  // exact verse. Fetch the book's table first if it isn't here yet.
  const [ilC, ilV] = isHebrew ? _rhemaOrigRef(p.book, p.chapter, p.verse) : [null, null];
  if (isHebrew && !_rhemaHebILData(p.book)) {
    _rhemaLoadHebIL(p.book).then(d => { if (d && _rhemaInterlinearRef === ref) _rhemaRenderInterlinear(ref); });
  }
  const hebIL = isHebrew && _rhemaHebILData(p.book) ? words.map((_, i) => _rhemaHebILWord(p.book, ilC, ilV, i)) : null;

  // Resolve each token once; the decision drives both the literal gloss and the
  // candidate renderings used to find the current version's words.
  const rows = words.map((w, wi) => {
    const resolved = _rhemaResolveWord(w, p.book, p.chapter);
    const lex = _rhemaLexForWord(resolved, layer, p.book, p.chapter);
    const decision = _rhemaMeaningDecision(resolved, { layer, book: p.book, chapter: p.chapter, verse: p.verse });
    // Hebrew: as the reading text shows it (a maqaf joining it to the next word).
    const surface = isHebrew ? _rhemaHebShown(w) : window.RhemaAlign ? RhemaAlign.cleanSurface(w[0]) : (w[0] || '');
    const translit = !isHebrew && window.RhemaAlign
      ? RhemaAlign.translitGreek(surface)
      : (hebIL?.[wi]?.tr || lex.translit || lex.pronounce || '');
    return { orig: surface, translit, gloss: decision.gloss || '', decision, strongs: resolved?.[1] || '', morph: resolved?.[2] || '' };
  });
  // Septuagint words with no Strong's number: the short gloss from the LXX
  // word data (loaded per book; draw again once it arrives).
  if (layer === 'lxx' && rows.some(r => !r.strongs)) {
    const [lc, lv] = _rhemaOrigRef(p.book, p.chapter, p.verse);
    if (!_rhemaLxxWordsData.has(p.book)) _rhemaLoadLxxWords(p.book).then(d => { if (d && _rhemaInterlinearRef === ref) _rhemaRenderInterlinear(ref); });
    rows.forEach((r, i) => {
      if (r.strongs || r.gloss) return;
      const e = _rhemaLxxWordSync(p.book, lc, lv, i);
      if (e?.gloss) r.gloss = String(e.gloss).split(/\s*;\s*/)[0];
    });
  }

  const versionText = _rhemaReaderText(p.book, p.chapter, p.verse) || '';
  const versionLabel = (typeof _rhemaReaderDisplayLabel === 'function' && _rhemaReaderDisplayLabel()) || '';
  const readerVer = (typeof _rhemaReaderVersion === 'function' && _rhemaReaderVersion()) || '';
  let renders;
  const foot = document.getElementById('rhemaInterlinearFoot');
  if (foot) {
    if (!foot.dataset.greek) foot.dataset.greek = foot.textContent;
    const hv = _rhemaReaderVersion();
    foot.textContent = layer === 'lxx'
      ? 'Tap a Greek word to light up its English and see what it means; tap it again for its full study.'
      : isHebrew
      ? (hv && hv !== 'BSB'
        ? `Hebrew reads right to left. Tap a Hebrew word to light up its English (the ${hv}’s, found with the help of the Berean word-by-word tables) and see what it means; tap it again for its full study.`
        : 'Hebrew reads right to left. Tap a Hebrew word to light up its English (the Berean Standard Bible’s, from the Berean word-by-word tables) and see what it means; tap it again for its full study.')
      : foot.dataset.greek;
  }
  const hebVer = hebIL ? _rhemaHebVersionWords(p.book, ilC, ilV) : null;
  if (hebIL && hebVer) {
    // Another version: its own words, found through the BSB's word table; the
    // BSB's word (gray) where this version's can't be pinned down.
    renders = hebVer.map((r, i) => (r.kind ? r : (hebIL[i]?.en ? { text: hebIL[i].en, kind: 'bsb' } : r)));
    _rhemaSetInterlinearVersionNote(hebVer.version, true);
  } else if (hebIL) {
    // The Berean table is the BSB's own word-by-word English: exact, not guessed.
    renders = hebIL.map(il => il?.en ? { text: il.en, kind: 'exact' } : { text: '', kind: il ? 'none' : '' });
    _rhemaSetInterlinearVersionNote('BSB');
  } else if (layer === 'lxx') {
    // Filled in from the word links below (through the Hebrew), never guessed
    // from the English: your English was translated from the Hebrew.
    renders = words.map(() => ({ text: '', kind: '' }));
  } else {
    renders = _rhemaVersionRenderingsForVerse(p, words, rows.map(r => r.decision), versionText, readerVer === 'BSB' ? 'BSB' : versionLabel);
    _rhemaSetInterlinearVersionNote(versionLabel);
  }

  const esc = _escapeRhemaAttr;
  const pfx = isHebrew ? 'H' : 'G';
  // Each word's English (your version), literal meaning, Strong's and parsing:
  // shown under the word when "word details" is on.
  const wordEnglish = (r, i) => {
    const v = renders[i] || { text: '', kind: '' };
    if (v.text && (v.kind === 'exact' || v.kind === 'match')) return `<span class="rhema-il-version">${esc(v.text)}</span>`;
    if (v.text && v.kind === 'inferred') return `<span class="rhema-il-version rhema-il-inferred" title="Best match by position">≈ ${esc(v.text)}</span>`;
    if (v.kind === 'none') return `<span class="rhema-il-none" title="${esc(versionLabel)} has no separate word for this">—</span>`;
    if (v.text && v.kind === 'bsb') return `<span class="rhema-il-gloss" title="The BSB’s word here (not found in ${esc(hebVer?.version || versionLabel)})">${esc(v.text)}</span>`;
    return r.gloss ? `<span class="rhema-il-gloss" title="Literal meaning (not found in ${esc(versionLabel)})">${esc(r.gloss)}</span>` : '';
  };
  const wordDetails = (r, i) => {
    const v = renders[i] || { text: '', kind: '' };
    const showLit = r.gloss && (v.kind === 'exact' || v.kind === 'match' || v.kind === 'inferred' || v.kind === 'none')
      && r.gloss.toLowerCase() !== String(v.text || '').toLowerCase();
    return (r.translit ? `<span class="rhema-il-translit">${esc(r.translit)}</span>` : '') + wordEnglish(r, i) +
      `<span class="rhema-il-detail">` + (showLit ? `<span class="rhema-il-lit">lit. ${esc(r.gloss)}</span>` : '') +
      `<span class="rhema-il-code">${r.strongs ? pfx + esc(r.strongs) : ''}${r.strongs && r.morph ? ' · ' : ''}${esc(r.morph)}</span></span>`;
  };
  // Phrase by phrase: the original in its own order on top, your version's
  // English for that phrase underneath. Tap a word: its partner lights up.
  let L = null;
  if (layer === 'hebrew' || layer === 'nt-greek') L = _rhemaVerseLinks(ref);
  else if (layer === 'lxx') {
    L = _rhemaLxxVerseLinks(ref);
    if (!L && !_rhemaLxxLinksData.has(p.book)) _rhemaEnsureLxxLinkData(p.book).then(() => { if (_rhemaInterlinearRef === ref) _rhemaRenderInterlinear(ref); }).catch(() => {});
    if (L) L.pieces.forEach(pc => pc.orig.forEach(i => { if (renders[i] && !renders[i].text) renders[i] = { text: pc.text, kind: pc.kind === 'inferred' ? 'inferred' : 'match' }; else if (renders[i]) renders[i] = { ...renders[i], text: `${renders[i].text} … ${pc.text}` }; }));
    _rhemaSetInterlinearVersionNote(versionLabel);
  }
  _rhemaIlLinks = L;
  const phrases = _rhemaWbwPhrases(rows, L);
  const linked = new Set();
  if (L) L.pieces.forEach(pc => pc.orig.forEach(i => linked.add(i)));
  // Septuagint: Greek words with no partner in your English that aren't just
  // "the"/"and" — the Greek adding something or saying it its own way.
  const greekOwn = new Set();
  if (L && layer === 'lxx') rows.forEach((r, i) => {
    if (linked.has(i)) return;
    const m = String(words[i]?.[2] || '');
    const b = String(r.orig || '').normalize('NFD').replace(/[\u0300-\u036f’'᾿]/g, '').toLowerCase();
    if (/^(T-|CONJ|PRT|INJ)/.test(m) || _RHEMA_GREEK_AND.has(b) || ['γαρ', 'ουν', 'μεν'].includes(b)) return;
    greekOwn.add(i);
  });
  const details = _rhemaIlDetails || !L;
  _rhemaWbwdState = { ref, rows, renders, L, layer, isHebrew, versionLabel, il: hebIL, ilC, ilV, words };
  _rhemaWbwSel = -1;
  gridEl.classList.toggle('rhema-il-rtl', false);
  gridEl.classList.toggle('rhema-il-details', details);
  gridEl.classList.add('wbwd-mode');
  gridEl.innerHTML = `<div class="wbwd${details ? ' wbwd-details' : ''}">` + phrases.map((ph, n) => {
    // A ketiv isn't read: its qere stands in the line instead (hebrew.js).
    const origLine = ph.idx.filter(i => !(isHebrew && _rhemaHebHidden(words[i]))).map(i => {
      const r = rows[i];
      const own = greekOwn.has(i);
      const mute = L && !linked.has(i) && !own;
      return `<button type="button" class="wbwd-w${mute ? ' wbwd-mute' : ''}${own ? ' wbwd-own' : ''}" data-i="${i}" onclick="rhemaWbwdOrig(${i})">` +
        `<span class="wbwd-o${isHebrew ? ' rhema-hebrew-text' : ''}">${esc(r.orig)}</span>` +
        (details ? wordDetails(r, i) : '') + `</button>`;
    }).join('');
    let enLine = '';
    if (L && ph.pieces.length) {
      const pcs = L.pieces;
      ph.pieces.forEach((k, j) => {
        const pc = pcs[k];
        if (j) {
          const prev = ph.pieces[j - 1];
          enLine += prev === k - 1 ? esc(L.text.slice(pcs[prev].end, pc.start)) : ' … ';
        } else {
          enLine += esc(_rhemaWbwPunct(L, k).lead);
        }
        enLine += pc.orig.length
          ? `<span class="wbwd-en" data-k="${k}" onclick="rhemaWbwdEn(${k})">${esc(pc.text)}</span>`
          : `<span class="wbwd-en wbwd-en-none" data-k="${k}">${esc(pc.text)}</span>`;
      });
      const lastK = ph.pieces[ph.pieces.length - 1];
      enLine += esc(_rhemaWbwPunct(L, lastK).trail);
    }
    const ownIdx = ph.idx.filter(i => greekOwn.has(i));
    const ownLine = ownIdx.length
      ? `<div class="wbwd-own-n">No word-for-word partner in your English: <span class="wbw-gk">${ownIdx.map(i => esc(rows[i].orig)).join(' ')}</span></div>` : '';
    return `<div class="wbwd-ph${isHebrew ? ' wbwd-rtl' : ''}"><span class="wbwd-n">${n + 1}</span>` +
      `<div class="wbwd-oline" dir="${isHebrew ? 'rtl' : 'ltr'}">${origLine}</div>` +
      (enLine ? `<div class="wbwd-eline">${enLine}</div>` : '') + ownLine + `</div>`;
  }).join('') + `</div><div class="wbw-peek" id="rhemaWbwdPeek" hidden></div>`;
  _rhemaSetInterlinearVersionNote(hebIL && hebVer ? hebVer.version : (hebIL ? 'BSB' : versionLabel), !!(hebIL && hebVer));
  const engEl = document.getElementById('rhemaInterlinearEnglish');
  if (engEl) {
    // With phrase cards the English sits under each phrase; the Septuagint
    // (not linked word by word) keeps the whole verse on top.
    engEl.hidden = !!L;
    if (!L) engEl.textContent = versionText;
  }
}
// Split a verse into phrases for "Greek / Hebrew order": breaks come from your
// version's punctuation, carried over to the original words it translates.
// Words with no English of their own go with the next word (an article with
// its noun). Without word links (Septuagint), break before "and" (καί).
let _rhemaWbwdState = null;
function _rhemaWbwPhrases(rows, L) {
  const n = rows.length;
  if (!n) return [];
  if (!L) {
    const out = [];
    let cur = [];
    rows.forEach((r, i) => {
      const bare = String(r.orig || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      if (cur.length >= 3 && (bare === 'και' || cur.length >= 8)) { out.push(cur); cur = []; }
      cur.push(i);
    });
    if (cur.length) out.push(cur);
    return out.map(idx => ({ idx, pieces: [] }));
  }
  const pcs = L.pieces;
  const pPhr = [];
  let e = 0;
  pcs.forEach((pc, k) => {
    pPhr[k] = e;
    const gap = L.text.slice(pc.end, k < pcs.length - 1 ? pcs[k + 1].start : L.text.length);
    if (/[,;:.!?—–]/.test(gap)) e++;
  });
  const oPhr = new Array(n).fill(null);
  pcs.forEach((pc, k) => pc.orig.forEach(i => { if (i < n && oPhr[i] == null) oPhr[i] = pPhr[k]; }));
  const known = oPhr.slice();
  for (let i = 0; i < n; i++) {
    if (oPhr[i] != null) continue;
    let j = i + 1; while (j < n && known[j] == null) j++;
    if (j < n) { oPhr[i] = known[j]; continue; }
    let q = i - 1; while (q >= 0 && known[q] == null) q--;
    oPhr[i] = q >= 0 ? known[q] : 0;
  }
  // Greek: also start a new card at a word that opens a clause ("so that",
  // "in order that", "because"…) once a card already has a few words.
  const CLAUSE = new Set(['ωστε', 'ινα', 'οτι', 'αλλ', 'αλλα', 'οπως', 'διοτι', 'οταν', 'εαν', 'και', 'καθως', 'επει']);
  const greek = L.layer === 'nt-greek' || L.layer === 'lxx';
  const out = [];
  for (let i = 0; i < n; i++) {
    const last = out[out.length - 1];
    const bare = greek ? String(rows[i].orig || '').normalize('NFD').replace(/[\u0300-\u036f’']/g, '').toLowerCase() : '';
    const clause = greek && last && last.idx.length >= 3 && CLAUSE.has(bare) && n - i >= 3;
    if (last && last.ph === oPhr[i] && !clause) last.idx.push(i);
    else out.push({ ph: oPhr[i], idx: [i], pieces: [] });
  }
  const runOf = new Array(n);
  out.forEach((ph, r) => ph.idx.forEach(i => { runOf[i] = r; }));
  // Each English piece goes under the phrase of its (first) original word; an
  // English-only word goes with the piece before it.
  let prevRun = 0;
  const pieceRun = pcs.map(pc => {
    const r = pc.orig.length ? runOf[Math.min(...pc.orig.filter(i => i < n))] : null;
    if (r != null && !Number.isNaN(r)) { prevRun = r; return r; }
    return null;
  });
  pcs.forEach((pc, k) => {
    let r = pieceRun[k];
    if (r == null) {
      let j = k - 1; while (j >= 0 && pieceRun[j] == null) j--;
      if (j >= 0) r = pieceRun[j];
      else { j = k + 1; while (j < pcs.length && pieceRun[j] == null) j++; r = j < pcs.length ? pieceRun[j] : 0; }
    }
    (out[r] || out[0]).pieces.push(k);
  });
  out.forEach(ph => ph.pieces.sort((a, b) => a - b));
  return out;
}
function _rhemaWbwdLight(idxs, ks) {
  document.querySelectorAll('.wbwd .lit').forEach(el => el.classList.remove('lit'));
  idxs.forEach(i => document.querySelector(`.wbwd .wbwd-w[data-i="${i}"]`)?.classList.add('lit'));
  ks.forEach(k => document.querySelector(`.wbwd .wbwd-en[data-k="${k}"]`)?.classList.add('lit'));
}
function _rhemaWbwdCard(i) {
  const st = _rhemaWbwdState;
  if (!st) return '';
  const p = _rhemaParseRef(st.ref);
  const words = st.words || _rhemaOrigWords(p.book, p.chapter, p.verse);
  const il = st.il ? st.il[i] : null;
  const info = st.layer === 'lxx' && st.L ? _rhemaWbwInfoFor(st.L, i, null)
    : st.layer === 'lxx' ? _rhemaLxxWordInfo(p.book, p.chapter, p.verse, ...(_rhemaOrigRef(p.book, p.chapter, p.verse, 'lxx')), words[i], i)
    : _rhemaWbwWordInfo(p.book, p.chapter, p.verse, st.layer, words[i], i, il);
  const r = st.rows[i];
  if (!info.surface) info.surface = r.orig;
  if (!info.translit) info.translit = r.translit;
  if (!info.gloss) info.gloss = r.gloss;
  const v = st.renders[i] || {};
  let here = '';
  if (st.L) here = st.L.pieces.filter(pc => pc.orig.includes(i)).map(pc => pc.text).join(' … ');
  if (!here && v.text && v.kind !== 'none') here = v.text;
  let oc = st.L?.oc, ov = st.L?.ov;
  if (oc == null && st.layer !== 'lxx') { try { [oc, ov] = _rhemaOrigRef(p.book, p.chapter, p.verse); } catch {} }
  return _rhemaWbwCardHtml(info, { heb: st.isHebrew, here, study: `_rhemaInterlinearOpenWord(${i})`,
    hereSlot: _rhemaWbwHereSlot(st.layer, p.book, oc, ov, i, words[i]) }) +
    (!here && st.L ? `<p class="wbw-pk-gram wbw-pk-note">${st.layer === 'lxx'
      ? `No word-for-word partner in the ${_escapeRhemaAttr(st.versionLabel || 'English')}: the Greek adds it or says it its own way.`
      : `The ${_escapeRhemaAttr(st.versionLabel || 'version')} has no separate word for this one.`}</p>` : '');
}
function rhemaWbwdOrig(i) {
  const st = _rhemaWbwdState;
  if (!st) return;
  if (_rhemaWbwSel === 'o' + i) return _rhemaInterlinearOpenWord(i); // second tap: study it
  _rhemaWbwSel = 'o' + i;
  const ks = st.L ? st.L.pieces.map((pc, k) => pc.orig.includes(i) ? k : -1).filter(k => k >= 0) : [];
  _rhemaWbwdLight([i], ks);
  _rhemaWbwShowPeek('rhemaWbwdPeek', _rhemaWbwdCard(i));
}
function rhemaWbwdEn(k) {
  const st = _rhemaWbwdState;
  const pc = st?.L?.pieces?.[k];
  if (!pc || !pc.orig.length) return;
  if (_rhemaWbwSel === 'e' + k && pc.orig.length === 1) return _rhemaInterlinearOpenWord(pc.orig[0]);
  _rhemaWbwSel = 'e' + k;
  _rhemaWbwdLight(pc.orig, [k]);
  _rhemaWbwShowPeek('rhemaWbwdPeek', pc.orig.slice(0, 3).map(_rhemaWbwdCard).join(''));
}
// Press and hold a tile to light up its English in the verse above; tap a word
// of the verse to light up its tile(s). Same pairing as Look up a word.
let _rhemaIlLinks = null, _rhemaIlHoldTimer = 0, _rhemaIlHeld = false;
function _rhemaIlClearLight() {
  document.querySelectorAll('#rhemaInterlinearEnglish .lit, #rhemaInterlinearGrid .lit').forEach(el => el.classList.remove('lit'));
}
function rhemaIlLightFromTile(i) {
  const L = _rhemaIlLinks; if (!L) return;
  _rhemaIlClearLight();
  document.querySelectorAll('#rhemaInterlinearGrid .rhema-il-word')[i]?.classList.add('lit');
  let first = null;
  L.pieces.forEach((pc, k) => { if (pc.orig.includes(i)) { const el = document.querySelector(`#rhemaInterlinearEnglish [data-p="${k}"]`); el?.classList.add('lit'); first = first || el; } });
  if (navigator.vibrate) try { navigator.vibrate(12); } catch {}
  first?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function rhemaIlLightFromEnglish(k) {
  const L = _rhemaIlLinks; const pc = L?.pieces?.[k]; if (!pc) return;
  _rhemaIlClearLight();
  document.querySelector(`#rhemaInterlinearEnglish [data-p="${k}"]`)?.classList.add('lit');
  const tiles = document.querySelectorAll('#rhemaInterlinearGrid .rhema-il-word');
  pc.orig.forEach(i => tiles[i]?.classList.add('lit'));
  tiles[pc.orig[0]]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function _rhemaSetInterlinearVersionNote(versionLabel, hebBridge) {
  const el = document.getElementById('rhemaInterlinearVersionNote');
  if (!el) return;
  const foot = document.getElementById('rhemaInterlinearFoot');
  if (versionLabel) {
    const esc = _escapeRhemaAttr;
    const st = _rhemaWbwdState;
    const linked = !!(st && st.L) || !st;
    const lang = st?.isHebrew ? 'Hebrew' : 'Greek';
    // The longer explanation (and the footnote) sit behind the ⓘ.
    const lxx = st?.layer === 'lxx';
    const info = (lxx ? _rhemaLxxAboutHtml() : '') + (linked
        ? `<p>Each card is a phrase: the ${lxx ? 'Septuagint' : lang} in its own order on top, the ${esc(versionLabel)} under it. <span class="wbw-key-part">Faded</span> words aren’t translated on their own.` +
          (lxx ? ` <span class="wbw-key-own">Dotted</span> words have no word-for-word partner in your English: the Greek adds them or says it its own way.` : '') + `</p>`
        : `<p>Under each word: how it sounds, then the ${esc(versionLabel)}’s word for it.</p>`) +
      (_rhemaIlDetails || !linked ? `<p><b>≈</b> closest match · <b>—</b> no separate word · gray: ${hebBridge ? 'the BSB’s word (not found)' : 'literal meaning'}.</p>` : '') +
      (foot && foot.textContent ? `<p>${esc(foot.textContent)}</p>` : '');
    if (foot) foot.hidden = true;
    el.innerHTML = _rhemaWbwTip(linked ? 'Tap a word to light up its partner' : 'Tap a word to study it', info) +
      (linked ? `<button type="button" class="rhema-il-detail-btn${_rhemaIlDetails ? ' on' : ''}" onclick="rhemaToggleInterlinearDetails()">` +
      `<span class="material-symbols-outlined">${_rhemaIlDetails ? 'visibility_off' : 'visibility'}</span>${_rhemaIlDetails ? 'Hide' : 'Show'} each word’s details</button>` : '');
    el.style.display = '';
  } else {
    el.textContent = '';
    el.style.display = 'none';
  }
}

// ── Exact Greek → BSB alignment (Berean word tables) ───────────────────────
// window.RhemaBSBAlign[BOOK][ch][vs] = [[strongs, "BSB English"], …] in Greek
// order. Lazy-loaded (a couple of MB) the first time the interlinear opens, then
// precached for offline use.
const RHEMA_BSB_ALIGN_VERSION = '3.0.2';
let _rhemaBsbAlignPromise = null;
function _ensureRhemaBsbAlign() {
  if (!window.RhemaBSBAlign && window.RHEMA_MV_SLOT) _rhemaAdoptParentData();
  if (window.RhemaBSBAlign) return Promise.resolve(window.RhemaBSBAlign);
  if (_rhemaBsbAlignPromise) return _rhemaBsbAlignPromise;
  _rhemaBsbAlignPromise = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'rhema-bsb-align.js?v=' + RHEMA_BSB_ALIGN_VERSION;
    s.onload = () => resolve(window.RhemaBSBAlign || null);
    s.onerror = () => { _rhemaBsbAlignPromise = null; resolve(null); }; // retry next open
    document.head.appendChild(s);
  });
  return _rhemaBsbAlignPromise;
}
// The Greek reading view paints first and fills in each word's in-context
// English once the Berean tables arrive (in place, so the scroll never jumps).
// Only while the Greek is on screen: English readers never load the tables.
function _rhemaGreekILWanted() {
  return isRhemaNTBook(_rhemaBook) && !_rhemaGreekOnly && !_rhemaShowEnglish && !_rhemaSyntaxMode;
}
function _rhemaEnsureGreekIL() {
  if (window.RhemaBSBAlign || !_rhemaGreekILWanted()) return;
  const book = _rhemaBook;
  _ensureRhemaBsbAlign().then(a => {
    const T = _rhemaText()[book] || {};
    document.querySelectorAll('#rhemaVerseDisplay .rhema-chapter-block[data-ochapter]').forEach(block => {
      const oc = block.dataset.ochapter, ov = block.dataset.overse;
      let eng = null;
      if (a && _rhemaBook === book) {
        const words = (T[oc] || {})[ov];
        try { eng = words ? _rhemaBsbEnglishForTokens(words, book, oc, ov) : null; } catch (e) { eng = null; }
      }
      block.querySelectorAll('.rhema-word[data-idx]').forEach(el => {
        const g = el.querySelector('.rhema-gloss.rhema-gloss-pending');
        if (!g) return;
        const text = _rhemaHebPlain((eng || [])[Number(el.dataset.idx)]) || g.dataset.fallback || '';
        g.classList.remove('rhema-gloss-pending');
        if (text) g.textContent = text; else g.remove();
      });
    });
  });
}
function _rhemaBsbAlignVerse(book, chapter, verse) {
  const a = window.RhemaBSBAlign;
  if (!a) return null;
  return ((a[book] || {})[String(chapter)] || {})[String(verse)] || null;
}
// Map the app's Greek tokens onto the Berean rows for the verse (ordered
// alignment, numbering-convention aware, verse-division tolerant: see
// rhema-align.js). Returns one entry per token: the Berean English, '' when
// the word has no standalone English (e.g. an article), or null when there is
// no reliable alignment for it.
function _rhemaBsbEnglishForTokens(appTokens, book, chapter, verse) {
  const rows = _rhemaBsbAlignVerse(book, chapter, verse);
  if (!window.RhemaAlign || !window.RhemaBSBAlign) return appTokens.map(() => null);
  const strongs = appTokens.map(t => String((_rhemaResolveWord(t, book, chapter) || t || [])[1] || ''));
  return RhemaAlign.alignGreekToRows(strongs, rows || [], {
    prev: _rhemaBsbAlignVerse(book, chapter, Number(verse) - 1),
    next: _rhemaBsbAlignVerse(book, chapter, Number(verse) + 1),
  }).english;
}

function _rhemaInterlinearOpenWord(idx) {
  if (_rhemaIlHeld) { _rhemaIlHeld = false; return; } // that was a press-and-hold
  const ref = _rhemaInterlinearRef;
  const p = ref ? _rhemaParseRef(ref) : null;
  if (!p) return;
  closeRhemaInterlinear();
  // The word study reads the reader's Old Testament text (Hebrew or
  // Septuagint): match it to what the sheet was showing.
  if (isRhemaOTBook(p.book) && _rhemaOTLayer !== _rhemaWbwOTMode()) setRhemaOTLayer(_rhemaWbwOTMode());
  // Point the reader at this verse so the word study reads the right token.
  _rhemaBook = p.book; _rhemaChapter = p.chapter;
  openRhemaSheet(idx, p.verse);
}

function closeRhemaInterlinear(e) {
  if (e && e.target !== document.getElementById('rhemaInterlinearModal')) return;
  document.getElementById('rhemaInterlinearModal')?.classList.remove('open');
  _rhemaInterlinearRef = null;
  // Clear the verse selection so its outline doesn't linger on the reader after
  // the tool closes (and won't compound onto the next verse you tap).
  try { rhemaClearSelection(); } catch (e) {}
}
