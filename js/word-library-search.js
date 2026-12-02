// Word Library: English search.
//
// Typing English finds the Greek or Hebrew words the Berean Standard Bible
// actually translates that way, ranked by how often (data/english-search,
// built by scripts/build-english-search.js), plus each word's dictionary
// meaning and the KJV's renderings (so "lovingkindness" or "charity" work too).
// Forgiving: word endings (love, loved, loving), half-typed words, small typos,
// two words run together, and phrasing like "Greek word for grace".
const WL_EN_VERSION = '3.0.684';
const _wlEnData = {};      // 'greek' | 'hebrew' → { "<Strong's>": [uses, [[english, n], …]] }
const _wlEnLoading = {};
const _wlEnIndexes = {};   // layer → built index

// Small words that only carry grammar. A search made only of these ("against",
// "not") matches renderings that are exactly those words.
const WL_EN_FILLER = new Set(('a an the and or but nor so then also of to in on at by for with from into upon unto ' +
  'he she it they them his her hers its their theirs him i me my mine you your yours we us our ours ' +
  'thee thou thy thine ye who whom whose which that this these those is was were be been being am are ' +
  'will shall would should may might must can could let do did does have has had there here as').split(' '));
const WL_EN_IRREGULAR = {
  went: 'go', gone: 'go', goes: 'go', said: 'say', says: 'say', men: 'man', women: 'woman', children: 'child',
  feet: 'foot', teeth: 'tooth', spoke: 'speak', spoken: 'speak', gave: 'give', given: 'give', came: 'come',
  took: 'take', taken: 'take', saw: 'see', seen: 'see', knew: 'know', known: 'know', wrote: 'write',
  written: 'write', ate: 'eat', eaten: 'eat', rose: 'rise', risen: 'rise', arose: 'arise', arisen: 'arise',
  fell: 'fall', fallen: 'fall', brought: 'bring', sought: 'seek', taught: 'teach', thought: 'think',
  bought: 'buy', made: 'make', heard: 'hear', kept: 'keep', slept: 'sleep', wept: 'weep', sat: 'sit',
  stood: 'stand', led: 'lead', fed: 'feed', fled: 'flee', struck: 'strike', sent: 'send', built: 'build',
  began: 'begin', begun: 'begin', became: 'become', chose: 'choose', chosen: 'choose', drank: 'drink',
  drunk: 'drink', forgave: 'forgive', forgiven: 'forgive', slain: 'slay', slew: 'slay', ran: 'run', sang: 'sing', sung: 'sing', told: 'tell', sold: 'sell',
  found: 'find', bound: 'bind', laid: 'lay', paid: 'pay', hid: 'hide', hidden: 'hide',
  oxen: 'ox', lice: 'louse', mice: 'mouse', died: 'die', dying: 'die',
};
// A word's base, so "loves", "loved" and "loving" all meet "love".
function _wlEnStem(w) {
  w = String(w || '').toLowerCase();
  if (WL_EN_IRREGULAR[w]) w = WL_EN_IRREGULAR[w];
  if (w.length <= 3) return w;
  if (/ies$/.test(w) && w.length > 4) w = w.slice(0, -3) + 'y';
  else if (/(ss|us|is)$/.test(w)) { /* keep */ }
  else if (/(ch|sh|x|z|ss)es$/.test(w)) w = w.slice(0, -2);
  else if (/s$/.test(w)) w = w.slice(0, -1);
  if (/eed$/.test(w)) { /* keep: "seed", "deed" */ }
  else if (/ied$/.test(w) && w.length > 4) w = w.slice(0, -3) + 'y';
  else if (/ed$/.test(w) && w.length > 4) w = w.slice(0, -2);
  else if (/ing$/.test(w) && w.length > 5) w = w.slice(0, -3);
  if (/([b-df-hj-km-np-tv-z])\1$/.test(w) && !/(ll|ss|zz|ff)$/.test(w)) w = w.slice(0, -1);
  if (/e$/.test(w) && w.length > 3) w = w.slice(0, -1);
  return w;
}
function _wlEnWords(s) {
  return String(s || '').toLowerCase().replace(/n['’]t\b/g, ' not').replace(/[’']s\b/g, '')
    .replace(/[^a-z\s-]/g, ' ').replace(/-/g, ' ').split(/\s+/).filter(Boolean);
}

function _wlEnLang(layer) { return layer === 'hebrew' ? 'hebrew' : 'greek'; }
function _wlEnReady(layer) { return !!_wlEnData[_wlEnLang(layer)]; }
function _wlEnLoad(layer) {
  const lang = _wlEnLang(layer);
  if (_wlEnData[lang]) return Promise.resolve(_wlEnData[lang]);
  if (!_wlEnLoading[lang]) {
    _wlEnLoading[lang] = fetch(`data/english-search/${lang}.json?v=${WL_EN_VERSION}`)
      .then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then(d => { delete _wlEnLoading[lang]; if (d) _wlEnData[lang] = d; return d; });
  }
  return _wlEnLoading[lang];
}

// One index per library: every word's renderings and dictionary meanings,
// with stem → words lookups and the vocabulary for spelling help.
function _wlEnIndex(layer, entries) {
  const key = layer;
  const have = _wlEnIndexes[key];
  if (have && have.entries === entries && have.data === (_wlEnData[_wlEnLang(layer)] || null)) return have;
  const data = _wlEnData[_wlEnLang(layer)] || null;
  const inv = new Map();      // stem → Set of entry positions
  const vocab = new Map();    // whole English word → how often it's used
  const recs = [];
  const put = (stem, i) => { let s = inv.get(stem); if (!s) inv.set(stem, (s = new Set())); s.add(i); };
  entries.forEach((e, i) => {
    const lex = e._lex || {};
    const d = data?.[e.strongs];
    // Septuagint: Greek renderings come from the New Testament, so they help
    // the ranking but aren't shown as this book's counts.
    const rends = (d ? d[1] : []).map(([ph, n]) => { const w = _wlEnWords(ph); return { ph, n, w, st: w.map(_wlEnStem) }; });
    const gloss = String(lex.brief || '').split(/[,;]/).map(g => _wlEnWords(g).map(_wlEnStem)).filter(g => g.length);
    const kjv = new Set(_wlEnWords(lex.kjv_def).map(_wlEnStem));
    recs.push({ uses: d ? d[0] : 0, rends, gloss, kjv });
    for (const r of rends) { r.st.forEach(st => put(st, i)); r.w.forEach(w => vocab.set(w, (vocab.get(w) || 0) + r.n)); }
    for (const g of gloss) g.forEach(st => put(st, i));
    kjv.forEach(st => put(st, i));
    _wlEnWords(lex.brief).concat(_wlEnWords(lex.kjv_def)).forEach(w => { if (!vocab.has(w)) vocab.set(w, 1); });
  });
  const stems = [...inv.keys()];
  return (_wlEnIndexes[key] = { entries, data, inv, vocab, stems, recs });
}

// Spelling help: the closest real word (one slip for short words, two for long).
function _wlEnEditDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j), prev2 = null;
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev; prev = cur;
  }
  return prev[b.length];
}
function _wlEnFix(tok, idx) {
  const max = tok.length >= 7 ? 2 : 1;
  let best = null, bestD = max + 1, bestN = -1;
  for (const [w, n] of idx.vocab) {
    if (w[0] !== tok[0] && !(tok.length > 4 && w[1] === tok[1])) continue;
    const d = _wlEnEditDistance(tok, w, max);
    if (d < bestD || (d === bestD && n > bestN)) { best = w; bestD = d; bestN = n; }
  }
  return bestD <= max ? best : null;
}

// Phrasing people use that isn't the meaning itself.
function _wlEnCleanQuery(q) {
  let t = ' ' + _wlEnWords(q.replace(/["“”]/g, ' ')).join(' ') + ' ';
  t = t.replace(/ (what|which) (is|are) /g, ' ')
    .replace(/ (the )?(greek|hebrew|septuagint|original|biblical|bible) (word|words|term|terms)?( for| of| meaning| that means)? /g, ' ')
    .replace(/ (a |the )?(word|words|term|terms) (for|meaning|that means|of) /g, ' ')
    .replace(/ (meaning of|definition of|define|translated as|translated) /g, ' ');
  const out = t.trim().split(' ').filter(Boolean);
  return out.length ? out : _wlEnWords(q);
}

// Search: returns [{ i (entry position), score, why: [[english, n], …] }] and
// the corrected query when a word was respelled.
function _wlEnSearch(q, layer, entries) {
  const idx = _wlEnIndex(layer, entries);
  let toks = _wlEnCleanQuery(q);
  const content = toks.filter(t => !WL_EN_FILLER.has(t));
  const exactOnly = !content.length; // "against", "not": match the whole rendering
  if (!exactOnly) toks = content;
  let corrected = false;
  const last = toks.length - 1;
  const fixed = [];
  toks.forEach((t, k) => {
    if (exactOnly || idx.inv.has(_wlEnStem(t)) || idx.vocab.has(t)) { fixed.push(t); return; }
    // Still typing the last word: let it match words it begins.
    if (k === last && t.length >= 3 && idx.stems.some(s => s.startsWith(t))) { fixed.push(t); return; }
    // Two words run together: "lovingkindness".
    if (t.length >= 8) for (let c = 3; c <= t.length - 3; c++) {
      const a = t.slice(0, c), b = t.slice(c);
      if (idx.vocab.has(a) && idx.vocab.has(b) && !WL_EN_FILLER.has(a) && !WL_EN_FILLER.has(b)) { fixed.push(a, b); corrected = true; return; }
    }
    const f = t.length >= 4 ? _wlEnFix(t, idx) : null;
    if (f) { fixed.push(f); corrected = true; } else fixed.push(t);
  });
  toks = fixed;
  const Q = toks.map(_wlEnStem);
  const partialLast = !exactOnly && toks[toks.length - 1].length >= 3 ? toks[toks.length - 1] : null;

  // Words that could match.
  const cand = new Set();
  if (exactOnly) {
    const phrase = toks.join(' ');
    idx.recs.forEach((r, i) => { if (r.rends.some(x => x.ph === phrase) || r.gloss.some(g => g.join(' ') === Q.join(' '))) cand.add(i); });
  } else {
    for (const st of Q) idx.inv.get(st)?.forEach(i => cand.add(i));
    if (partialLast) for (const st of idx.stems) if (st.startsWith(partialLast) && st !== Q[Q.length - 1]) idx.inv.get(st).forEach(i => cand.add(i));
  }

  // A share of the word's uses, softened so a word used once or twice can't
  // outrank a common word just by being translated that way every time.
  // Plus a little for sheer number, so "repent" still finds the common word
  // that is only sometimes translated that way.
  const S = (m, uses) => (m && uses ? (m / (uses + 2)) * (1 + Math.log2(1 + m)) * 10 + Math.log2(1 + m) * 2 : 0);
  const exactHit = (r, q) => r.st.includes(q);
  const hit = (r, q, k) => r.st.includes(q) || (k === Q.length - 1 && partialLast && r.w.some(w => w.startsWith(partialLast)));
  const out = [];
  for (const i of cand) {
    const r = idx.recs[i], e = idx.entries[i];
    let score = 0, covered = 0;
    // A dictionary meaning counts for less on a word used only once or twice.
    const sure = 0.4 + 0.6 * Math.min(1, Math.log10(1 + (e.occ || 0)) / 2);
    const why = new Map();
    if (exactOnly) {
      const phrase = toks.join(' ');
      const m = r.rends.filter(x => x.ph === phrase).reduce((a, x) => a + x.n, 0);
      if (m) why.set(phrase, m);
      score = S(m, r.uses) * 1.5 + (r.gloss.some(g => g.join(' ') === Q.join(' ')) ? 15 : 0);
      covered = 1;
    } else {
      // Each searched word: how much of this word's use is translated with it.
      let per = 0, all = 0, exact = 0;
      Q.forEach((q, k) => {
        let m = 0, partial = false;
        // "mercy seat" counts for "mercy", but less than "mercy" on its own.
        for (const x of r.rends) if (hit(x, q, k)) { m += x.n * (x.st.length <= Q.length ? 1 : 0.35); if (!x.st.includes(q)) partial = true; }
        const inGloss = r.gloss.some(g => g.includes(q) || (k === Q.length - 1 && partialLast && g.some(s => s.startsWith(partialLast))));
        const inKjv = r.kjv.has(q);
        if (m || inGloss || inKjv) covered++;
        per += S(m, r.uses) * (partial && !r.rends.some(x => x.st.includes(q)) ? 0.45 : 1) + (inGloss ? 12 * sure : 0) + (inKjv ? 4 : 0);
      });
      for (const x of r.rends) {
        if (Q.every((q, k) => hit(x, q, k))) {
          if (Q.every(q => exactHit(x, q))) { all += x.n * (x.st.length <= Q.length ? 1 : 0.35); if (x.st.length === Q.length) exact += x.n; }
          if (why.size < 3) why.set(x.ph, x.n);
        }
      }
      if (!why.size) for (const x of r.rends) if (Q.some((q, k) => hit(x, q, k)) && why.size < 2) why.set(x.ph, x.n);
      // The dictionary meaning is exactly what was typed ("grace").
      const glossExact = r.gloss.some(g => g.join(' ') === Q.join(' '));
      score = per / Q.length + S(all, r.uses) * 0.6 + S(exact, r.uses) * 0.4 + (glossExact ? 24 * sure : 0);
    }
    if (!score) continue;
    const cover = covered / Q.length;
    score *= cover * cover;
    score += Math.log10(1 + (e.occ || 0)) * 1.5;
    if (layer === 'lxx' && !e.occ) score *= 0.3; // not in the Septuagint itself
    out.push({ i, score, why: [...why.entries()] });
  }
  out.sort((a, b) => b.score - a.score);
  return { results: out, corrected: corrected ? toks.join(' ') : '', english: !!(Q.length && Q.every(q => idx.inv.has(q))) };
}
