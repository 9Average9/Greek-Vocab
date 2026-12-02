// Reader: Old Testament numbering (English, Hebrew and Septuagint chapter and verse numbers).
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Old Testament numbering (English ↔ Hebrew ↔ Septuagint) ──────────────────
// English chapter and verse numbers are the address everywhere in the reader:
// the picker, next/back, search, notes, highlights. The Hebrew (Masoretic)
// and the Septuagint (Rahlfs) sometimes number the same passage differently:
// chapter breaks in other places (English Malachi 4 = Hebrew 3:19-24),
// psalm titles counted as verse 1, the Septuagint's Psalms one behind, its
// Jeremiah 25-51 in another order, its Proverbs 25-29 at 30-36, passages it
// adds or leaves out. This works out, from the texts themselves, which
// original verses belong to each English chapter, so switching to Hebrew or
// Greek always shows the same passage — with a note explaining any difference.
function rhemaBuildVersification(book, layer, engBook, origBook) {
  const chs = t => Object.keys(t || {}).map(Number).filter(n => n > 0).sort((a, b) => a - b);
  const vs = (t, c) => Object.keys((t || {})[c] || {}).map(Number).filter(n => n >= 0).sort((a, b) => a - b);
  const E = chs(engBook), O = chs(origBook);
  const segsFor = {}; // eng chapter -> [{c, from, to}] in original
  const whole = c => ({ c, from: -Infinity, to: Infinity });
  const R = (c, from, to) => ({ c, from, to });
  let curated = null;
  if (layer === 'lxx' && book === 'PSA') {
    curated = {};
    for (const e of E) {
      if (e <= 8 || e >= 148) curated[e] = [whole(e)];
      else if (e === 9) curated[e] = [R(9, 0, 21)];
      else if (e === 10) curated[e] = [R(9, 22, 999)];
      else if (e <= 113) curated[e] = [whole(e - 1)];
      else if (e === 114) curated[e] = [R(113, 0, 8)];
      else if (e === 115) curated[e] = [R(113, 9, 999)];
      else if (e === 116) curated[e] = [whole(114), whole(115)];
      else if (e <= 146) curated[e] = [whole(e - 1)];
      else if (e === 147) curated[e] = [whole(146), whole(147)];
    }
  } else if (layer === 'lxx' && book === 'PRO') {
    curated = {};
    for (const e of E) curated[e] = [whole(e >= 25 && e <= 29 ? e + 7 : e)];
  } else if (layer === 'lxx' && book === 'JER') {
    curated = {};
    // Rahlfs order: the oracles on the nations (English 46-51) sit in 25-31,
    // so English 26-43 are LXX 33-50, and 44-45 share LXX 51.
    const m = { 25: [R(25, 0, 13), R(32, 0, 999)], 46: [whole(26)], 47: [R(29, 0, 999)], 48: [whole(31)],
      49: [R(30, 17, 22), R(30, 1, 16), R(30, 29, 33), R(30, 23, 28), R(25, 14, 999)], 50: [whole(27)], 51: [whole(28)], 44: [R(51, 0, 30)], 45: [R(51, 31, 999)] };
    for (const e of E) curated[e] = m[e] || [whole(e >= 26 && e <= 43 ? e + 7 : e)];
  }
  if (curated) Object.assign(segsFor, curated);
  else if (book === 'PSA') { for (const e of E) segsFor[e] = [whole(e)]; }
  else {
    // Generic: walk chapter totals; a region closes when both sides' totals
    // match at a chapter end (chapter breaks moved, nothing added or lost).
    const ec = E.map(c => [c, vs(engBook, c).length]), oc = O.map(c => [c, vs(origBook, c).length]);
    let i = 0, j = 0;
    while (i < ec.length) {
      let si = i, sj = j, sE = 0, sO = 0, ok = false;
      while (i < ec.length || j < oc.length) {
        if ((sE <= sO && i < ec.length) || j >= oc.length) sE += ec[i++][1]; else sO += oc[j++][1];
        // Only a real match when both sides span a similar number of chapters
        // (Malachi 3-4 = Hebrew 3 is fine; four chapters = two is chance).
        if (sE === sO && sE > 0) { ok = Math.abs((i - si) - (j - sj)) <= 1 && Math.max(i - si, j - sj) <= 3; break; }
        if (i - si > 3 || j - sj > 3) break;
      }
      if (ok) {
        // Exact region: map verses in order.
        const eList = ec.slice(si, i).flatMap(([c]) => vs(engBook, c).map(v => [c, v]));
        const oList = oc.slice(sj, j).flatMap(([c]) => vs(origBook, c).map(v => [c, v]));
        eList.forEach(([c, v], k) => { (segsFor[c] ||= []).push({ exact: [oList[k][0], oList[k][1]], ev: v }); });
      } else {
        // No clean match: pair the same-numbered chapter and flag it.
        i = si + 1; j = Math.max(sj, oc.findIndex(x => x[0] === ec[si][0]));
        if (j < 0) j = sj;
        const c = ec[si][0];
        segsFor[c] = [{ ...whole(c), approx: true }];
        j = oc.findIndex(x => x[0] > c); if (j < 0) j = oc.length;
      }
    }
  }
  // Turn segments into verse pairs and, per English chapter, the list of
  // original verses to show (in the original's order).
  const e2o = new Map(), o2e = new Map(), approx = new Set(), show = {};
  for (const e of E) {
    const segs = segsFor[e] || [whole(e)];
    const eVs = vs(engBook, e);
    if (segs.some(s => s.exact)) {
      show[e] = segs.map(s => s.exact);
      segs.forEach(s => { e2o.set(`${e}:${s.ev}`, `${s.exact[0]}:${s.exact[1]}`); o2e.set(`${s.exact[0]}:${s.exact[1]}`, `${e}:${s.ev}`); });
      continue;
    }
    const oVs = segs.flatMap(s => vs(origBook, s.c).filter(v => v >= s.from && v <= s.to).map(v => [s.c, v]));
    show[e] = oVs;
    let off = 0, isApprox = segs.some(s => s.approx);
    if (!isApprox && oVs.length > eVs.length && oVs.length - eVs.length <= 3 && (segs[0].from === -Infinity || segs[0].from === 0)) off = oVs.length - eVs.length; // titles counted as verses
    else if (oVs.length !== eVs.length) isApprox = true;
    if (isApprox) { approx.add(e); continue; } // shown whole, never paired verse by verse
    eVs.forEach((v, k) => { const o = oVs[k + off]; if (o) { e2o.set(`${e}:${v}`, `${o[0]}:${o[1]}`); o2e.set(`${o[0]}:${o[1]}`, `${e}:${v}`); } });
    oVs.slice(0, off).forEach(o => o2e.set(`${o[0]}:${o[1]}`, `${e}:title`));
  }
  // Curated: places where matching chapter totals pair verses wrongly.
  const pairs = (e, list, extra = []) => { // list: [engVerse, origC, origV]
    show[e] = [];
    for (const [ev, oc, ov] of list) { e2o.set(`${e}:${ev}`, `${oc}:${ov}`); o2e.set(`${oc}:${ov}`, `${e}:${ev}`); show[e].push([oc, ov]); }
    for (const [oc, ov, to] of extra) { o2e.set(`${oc}:${ov}`, to); show[e].push([oc, ov]); }
    show[e] = [...new Map(show[e].map(x => [`${x[0]}:${x[1]}`, x])).values()];
    approx.delete(e);
  };
  if (layer === 'hebrew' && book === '1SA' && vs(origBook, 21).length === 16) {
    // English 20:42 = Hebrew 20:42 + 21:1; English 21 = Hebrew 21:2-16;
    // English 23:29 = Hebrew 24:1; English 24 = Hebrew 24:2-23.
    pairs(20, vs(engBook, 20).map(v => [v, 20, v]), [[21, 1, '20:42']]);
    pairs(21, vs(engBook, 21).map(v => [v, 21, v + 1]));
    pairs(22, vs(engBook, 22).map(v => [v, 22, v]));
    pairs(23, vs(engBook, 23).map(v => (v <= 28 ? [v, 23, v] : [v, 24, 1])));
    pairs(24, vs(engBook, 24).map(v => [v, 24, v + 1]));
  }
  if (book === 'PSA') {
    // Psalm 13: the original counts the title as verse 1 and joins English
    // 5-6 in its verse 6 (the Septuagint's Psalm 12 does the same).
    const oc = layer === 'lxx' ? 12 : 13;
    if (vs(origBook, oc).length === 6 && vs(engBook, 13).length === 6) {
      pairs(13, [[1, oc, 2], [2, oc, 3], [3, oc, 4], [4, oc, 5], [5, oc, 6], [6, oc, 6]], [[oc, 1, '13:title']]);
      show[13] = [1, 2, 3, 4, 5, 6].map(v => [oc, v]);
      o2e.set(`${oc}:6`, '13:5');
    }
  }
  // Original chapters that no English chapter shows (e.g. LXX Psalm 151).
  const shown = new Set(Object.values(show).flat().map(([c, v]) => `${c}:${v}`));
  const extra = O.filter(c => !vs(origBook, c).some(v => shown.has(`${c}:${v}`)));
  extra.forEach(c => { show[c] = show[c] || vs(origBook, c).map(v => [c, v]); });
  const missingVerses = O.flatMap(c => vs(origBook, c).filter(v => !shown.has(`${c}:${v}`) && !extra.includes(c)).map(v => `${c}:${v}`));
  return { e2o, o2e, approx, show, extra, missingVerses };
}

const _rhemaVersificationCache = new Map();
// layer: 'hebrew' / 'lxx' to ask about one text whatever the reader shows.
function _rhemaVersificationFor(book, layer) {
  if (!book || !isRhemaOTBook(book)) return null;
  const lxx = layer ? layer === 'lxx' : _rhemaOTLayer === 'lxx';
  const orig = lxx ? window.RhemaLXX?.text?.[book] : window.RhemaHebrewOT?.text?.[book];
  const eng = _rhemaEnglishData()?.[book];
  if (!orig || !eng) return null;
  const key = `${lxx ? 'lxx' : 'hebrew'}|${_rhemaEnglishVersion()}|${book}`;
  if (!_rhemaVersificationCache.has(key)) {
    try { _rhemaVersificationCache.set(key, rhemaBuildVersification(book, lxx ? 'lxx' : 'hebrew', eng, orig)); }
    catch (e) { console.warn('versification', book, e); _rhemaVersificationCache.set(key, null); }
  }
  return _rhemaVersificationCache.get(key);
}
// The original-language spot for an English chapter:verse ([chapter, verse]).
function _rhemaOrigRef(book, chapter, verse, layer) {
  const m = _rhemaVersificationFor(book, layer);
  const hit = m?.e2o.get(`${Number(chapter)}:${Number(verse)}`);
  if (hit) { const [c, v] = hit.split(':'); return [c, v]; }
  return [String(chapter), String(verse)];
}
function _rhemaOrigWords(book, chapter, verse) {
  const [c, v] = _rhemaOrigRef(book, chapter, verse);
  return ((_rhemaText()[book] || {})[c] || {})[v] || [];
}
// Original verses to show for an English chapter, in the original's order.
function _rhemaOrigChapterList(book, chapter) {
  const m = _rhemaVersificationFor(book);
  const list = m?.show[Number(chapter)];
  if (list) return list.map(([c, v]) => [String(c), String(v)]);
  return Object.keys((_rhemaText()[book] || {})[chapter] || {}).map(Number).sort((a, b) => a - b).map(v => [String(chapter), String(v)]);
}
function _rhemaOrigChapterWords(book, chapter) {
  const T = _rhemaText()[book] || {};
  return _rhemaOrigChapterList(book, chapter).flatMap(([c, v]) => (T[c] || {})[v] || []);
}
// The verses of a chapter in the reader's numbering: English for the Old
// Testament (once the English is in), the Greek text's for the New.
function _rhemaVerseList(book, chapter) {
  if (isRhemaOTBook(book)) {
    const eng = Object.keys((_rhemaEnglishData()?.[book] || {})[String(chapter)] || {}).map(Number).filter(n => n > 0);
    if (eng.length) return eng.sort((a, b) => a - b).map(String);
  }
  const greek = Object.keys((_rhemaText()[book] || {})[chapter] || {}).map(Number);
  return _rhemaNTEnglishVerseNums(book, chapter, greek).map(String);
}

// New Testament verses for the English pane and the verse pickers: the Greek
// text's verses plus any the English has that this Greek text numbers
// differently or leaves out (the Berean's Romans 16:25-27 against the Majority
// text's 14:24-26; Acts 19:41, 2 Corinthians 13:14 and John 7:53-8:11 against
// the critical text), so no English verse is ever left off the page.
function _rhemaNTEnglishVerseNums(book, chapter, greekNums) {
  const set = new Set((greekNums || []).map(Number).filter(n => n > 0));
  const addKeys = (chap) => Object.keys(chap || {}).forEach(k => { const n = Number(k); if (n > 0) set.add(n); });
  addKeys((_rhemaEnglishData()?.[book] || {})[String(Number(chapter))]);
  if (typeof _rhemaReaderVersionIsApi === 'function' && _rhemaReaderVersionIsApi() && typeof _vsChapterFromMemory === 'function') {
    addKeys(_vsChapterFromMemory(_rhemaReaderVersion(), book, chapter));
  }
  return [...set].sort((a, b) => a - b);
}

// Every chapter of every book, fixed (English numbering). Used until the
// English text is in, so the pickers never wait on a download.
const RHEMA_CHAPTER_COUNTS = {
  GEN:50, EXO:40, LEV:27, NUM:36, DEU:34, JOS:24, JDG:21, RUT:4, '1SA':31, '2SA':24, '1KI':22,
  '2KI':25, '1CH':29, '2CH':36, EZR:10, NEH:13, EST:10, JOB:42, PSA:150, PRO:31, ECC:12, SNG:8,
  ISA:66, JER:52, LAM:5, EZK:48, DAN:12, HOS:14, JOL:3, AMO:9, OBA:1, JON:4, MIC:7, NAM:3,
  HAB:3, ZEP:3, HAG:2, ZEC:14, MAL:4, MAT:28, MAR:16, LUK:24, JOH:21, ACT:28, ROM:16, '1CO':16,
  '2CO':13, GAL:6, EPH:6, PHP:4, COL:4, '1TH':5, '2TH':3, '1TI':6, '2TI':4, TIT:3, PHM:1,
  HEB:13, JAM:5, '1PE':5, '2PE':3, '1JO':5, '2JO':1, '3JO':1, JUD:1, REV:22
};
function _rhemaPickerBooks() { return RHEMA_BOOK_ORDER.slice(); }
function _rhemaChapterList(book) {
  const set = new Set();
  if (isRhemaOTBook(book)) {
    Object.keys(_rhemaEnglishData()?.[book] || {}).map(Number).filter(c => c > 0).forEach(c => set.add(c));
    (_rhemaVersificationFor(book)?.extra || []).forEach(c => set.add(Number(c))); // e.g. LXX Psalm 151
  } else {
    let loaded = null;
    try { loaded = _rhemaText()[book] || null; } catch (e) {}
    Object.keys(loaded || {}).map(Number).filter(c => c > 0).forEach(c => set.add(c));
  }
  if (!set.size) for (let i = 1; i <= (RHEMA_CHAPTER_COUNTS[book] || 1); i++) set.add(i);
  return [...set].sort((a, b) => a - b).map(String);
}

function renderCurrentRhemaOriginalText() {
  renderRhemaVerse();
}
