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
  // Curated: places where matching chapter totals pair verses wrongly, each
  // checked against the Berean interlinear's English for every Hebrew word
  // (and, for the Septuagint, against which Greek words stand for the
  // Hebrew ones). pairs(e, list): list holds [engVerse, 'c:v', 'c:v', …], the
  // original verse(s) that make up that English verse, in the order shown.
  // The English verse opens the one holding most of it; every one of them
  // points back to it. An original verse split over two English verses
  // (Isaiah 63:19 = English 63:19 and 64:1) points to the first and lists the
  // other in `also`. An English verse whose original verses aren't in this
  // text points nowhere (''), and its chapter stays flagged as approximate.
  const lxx = layer === 'lxx';
  const also = new Map();
  const curatedO = new Set();
  const has = (c, v) => !!(origBook?.[c]?.[v]);
  const pairs = (e, list) => {
    show[e] = [];
    let missing = false;
    const here = new Set();
    for (const [ev, ...refs] of list) {
      const ok = refs.filter(r => { const [c, v] = String(r).split(':'); return has(c, v); });
      if (!ok.length) { e2o.set(`${e}:${ev}`, ''); missing = true; continue; }
      const size = r => { const [c, v] = r.split(':'); return (origBook[c][v] || []).length; };
      e2o.set(`${e}:${ev}`, ok.reduce((a, r) => (size(r) > size(a) ? r : a), ok[0]));
      for (const r of ok) {
        const to = `${e}:${ev}`;
        if (curatedO.has(r) && !here.has(r)) also.set(r, [...(also.get(r) || []), to]);
        else if (here.has(r)) { if (o2e.get(r) !== to) also.set(r, [...(also.get(r) || []), to]); }
        else o2e.set(r, to);
        here.add(r);
        const [c, v] = r.split(':');
        if (!show[e].some(x => `${x[0]}:${x[1]}` === r)) show[e].push([Number(c), Number(v)]);
      }
    }
    here.forEach(r => curatedO.add(r));
    if ((missing && lxx) || list.length !== vs(engBook, e).length) approx.add(e); else approx.delete(e);
  };
  const run = (e, from, to, oc, shift) => { const out = []; for (let v = from; v <= to; v++) out.push([v, `${oc}:${v + shift}`]); return out; };
  const engN = e => vs(engBook, e).length;
  // Septuagint chapters numbered like the Hebrew here (whatever verses it
  // lacks), so the Hebrew's pairing below applies to them too.
  const hebShaped = (c, n) => !lxx || vs(origBook, c).length === n;
  if (book === 'NUM' && engN(25) === 18 && engN(26) === 65 && has(25, 19)) {
    // English 26:1 = Hebrew 25:19 ("After the plague") + 26:1.
    pairs(25, run(25, 1, 18, 25, 0));
    pairs(26, [[1, '25:19', '26:1'], ...run(26, 2, 65, 26, 0)]);
  }
  if (book === '1SA' && engN(20) === 42 && engN(21) === 15 && vs(origBook, 21).length === 16 && hebShaped(24, 23)) {
    // English 20:42 = Hebrew 20:42 + 21:1; English 21 = Hebrew 21:2-16;
    // English 23:29 = Hebrew 24:1; English 24 = Hebrew 24:2-23.
    pairs(20, [...run(20, 1, 41, 20, 0), [42, '20:42', '21:1']]);
    pairs(21, run(21, 1, 15, 21, 1));
    pairs(22, run(22, 1, engN(22), 22, 0));
    pairs(23, [...run(23, 1, 28, 23, 0), [29, '24:1']]);
    pairs(24, run(24, 1, engN(24), 24, 1));
  }
  if (book === '1KI' && engN(22) === 53 && hebShaped(22, 50) && (lxx || vs(origBook, 22).length === 54)) {
    // English 22:43 = Hebrew 22:43-44; English 22:44-53 = Hebrew 22:45-54
    // (the Septuagint numbers it the same way and lacks 22:47-50).
    pairs(22, [...run(22, 1, 42, 22, 0), [43, '22:43', '22:44'], ...run(22, 44, 53, 22, 1)]);
  }
  if (book === '1CH' && engN(12) === 40 && vs(origBook, 12).length === 41) {
    // English 12:4 = Hebrew 12:4-5 (Ishmaiah …; Jeremiah … Jozabad);
    // English 12:5-40 = Hebrew 12:6-41.
    pairs(12, [...run(12, 1, 3, 12, 0), [4, '12:4', '12:5'], ...run(12, 5, 40, 12, 1)]);
  }
  if (book === 'NEH' && !lxx && engN(7) === 73 && vs(origBook, 7).length === 72) {
    // English 7:68 (horses and mules) isn't in the Hebrew text;
    // English 7:69-73 = Hebrew 7:68-72.
    pairs(7, [...run(7, 1, 67, 7, 0), [68], ...run(7, 69, 73, 7, -1)]);
  }
  if (book === 'ISA' && engN(64) === 12 && vs(origBook, 64).length === 11 && has(63, 19)) {
    // Hebrew 63:19 = English 63:19 + 64:1; English 64:2-12 = Hebrew 64:1-11.
    pairs(63, run(63, 1, engN(63), 63, 0));
    pairs(64, [[1, '63:19'], ...run(64, 2, 12, 64, -1)]);
  }
  if (book === 'PSA') {
    // Psalm 13: the original counts the title as verse 1 and joins English
    // 5-6 in its verse 6 (the Septuagint's Psalm 12 does the same).
    const oc = lxx ? 12 : 13;
    if (vs(origBook, oc).length === 6 && engN(13) === 6) {
      pairs(13, [[1, `${oc}:2`], [2, `${oc}:3`], [3, `${oc}:4`], [4, `${oc}:5`], [5, `${oc}:6`], [6, `${oc}:6`]]);
      o2e.set(`${oc}:1`, '13:title');
      show[13] = [1, 2, 3, 4, 5, 6].map(v => [oc, v]);
    }
    // English Psalm 116 = Septuagint 114 (verses 1-9) + 115 (10-19), which
    // lacks English 116:14 (its 115:9 is English 116:18).
    if (lxx && engN(116) === 19 && vs(origBook, 114).length === 9) {
      pairs(116, [...run(116, 1, 9, 114, 0), ...run(116, 10, 13, 115, -9), [14], ...run(116, 15, 19, 115, -9)]);
    }
  }
  if (lxx) {
    const swap = (e, map) => pairs(e, vs(engBook, e).map(v => [v, map[v] || e2o.get(`${e}:${v}`) || `${e}:${v}`]));
    // Chapter breaks the Hebrew moves (the Septuagint follows it here).
    if (book === 'GEN' && engN(31) === 55 && vs(origBook, 32).length === 33) {
      pairs(31, [...run(31, 1, 54, 31, 0), [55, '32:1']]);
      pairs(32, run(32, 1, engN(32), 32, 1));
    }
    if (book === '1KI' && engN(5) === 18 && has(5, 32)) pairs(5, run(5, 1, 18, 5, 14));
    if (book === 'NEH' && engN(4) === 23 && has(3, 38)) pairs(4, [...run(4, 1, 6, 3, 32), ...run(4, 7, 23, 4, -6)]);
    if (book === 'JER' && engN(9) === 26 && has(8, 23)) pairs(9, [[1, '8:23'], ...run(9, 2, 26, 9, -1)]);
    // Verses the Septuagint puts in another order.
    if (book === 'EXO' && has(20, 15)) swap(20, { 13: '20:15', 14: '20:13', 15: '20:14' });     // murder, adultery, steal
    if (book === 'DEU' && has(5, 18)) swap(5, { 17: '5:18', 18: '5:17' });                     // murder, adultery
    if (book === 'NUM' && has(10, 36)) swap(10, { 34: '10:36', 35: '10:34', 36: '10:35' });   // the cloud; "Rise up, O LORD"
    if (book === 'JOS' && has(19, 48)) swap(19, { 47: '19:48', 48: '19:47' });                 // Dan's inheritance; Leshem
    if (book === 'JOS' && has(24, 31)) swap(24, { 29: '24:30', 30: '24:31', 31: '24:29' });   // Joshua's death; Israel served the LORD
    if (book === 'PRO' && has(31, 26)) swap(31, { 25: '31:26', 26: '31:25' });                 // strength and honor; wisdom
    if (book === 'JER' && has(38, 37)) swap(31, { 35: '38:36', 36: '38:37', 37: '38:35' });   // the sun and moon; the heavens measured
    if (book === 'MAL' && engN(4) === 6 && has(3, 24)) {
      // English 4:1-6 = Septuagint 3:19-24, which ends with "Remember the law
      // of Moses" (English 4:4) after Elijah (4:5-6).
      pairs(4, [[1, '3:19'], [2, '3:20'], [3, '3:21'], [4, '3:24'], [5, '3:22'], [6, '3:23']]);
    }
    // Whole chapters the Septuagint swaps: 3 Kingdoms 20 is Naboth's vineyard
    // (English 21) and 21 the wars with Ben-hadad (English 20).
    if (book === '1KI' && engN(20) === 43 && vs(origBook, 21).length === 43 && engN(21) === 29 && vs(origBook, 20).length === 29) {
      pairs(20, run(20, 1, 43, 21, 0));
      pairs(21, run(21, 1, 29, 20, 0));
    }
    // Jeremiah 49 (Septuagint 30 and 25): Ammon (30:17-21; it lacks English
    // 49:6), Edom (30:1-16), Damascus (30:29-33), Kedar (30:23-28) and Elam
    // (25:14-20, its heading split over 25:14 and 25:20).
    if (book === 'JER' && engN(49) === 39 && has(30, 33) && has(25, 20)) {
      pairs(49, [...run(49, 1, 5, 30, 16), [6], ...run(49, 7, 22, 30, -6), ...run(49, 23, 27, 30, 6),
        ...run(49, 28, 33, 30, -5), [34, '25:14', '25:20'], ...run(49, 35, 39, 25, -20)]);
    }
    // Shared verses the Septuagint has, in its own order, only partly:
    // Exodus 36:8-38 (the tabernacle's curtains and frames, told briefly in
    // its 37-38), Numbers 26 (the clans in another order) and Ezekiel 7:3-9.
    // Left flagged as approximate.
    if (book === 'EXO') approx.add(36);
    if (book === 'NUM') approx.add(26);
    if (book === 'EZK') approx.add(7);
  }
  // Original chapters that no English chapter shows (e.g. LXX Psalm 151).
  const shown = new Set(Object.values(show).flat().map(([c, v]) => `${c}:${v}`));
  const extra = O.filter(c => !vs(origBook, c).some(v => shown.has(`${c}:${v}`)));
  extra.forEach(c => { show[c] = show[c] || vs(origBook, c).map(v => [c, v]); });
  const missingVerses = O.flatMap(c => vs(origBook, c).filter(v => !shown.has(`${c}:${v}`) && !extra.includes(c)).map(v => `${c}:${v}`));
  return { e2o, o2e, approx, show, extra, missingVerses, also };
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
  if (hit === '') return [String(Number(chapter)), '']; // an English verse this text doesn't have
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
