/* Rhēma word alignment — pure functions, no DOM (unit-tested in Node by
   scripts/test-interlinear-align.js).

   Two jobs:

   1. alignGreekToRows(): map the app's Greek tokens (Byzantine RP2018 or
      SBLGNT) onto the Berean word table rows for the same verse
      (window.RhemaBSBAlign, keyed by Strong's in Greek order, made from a
      critical-style text in English versification). This is an ORDERED
      alignment (weighted LCS), so repeated words (αὐτῶν … αὐτοῖς, ὁ … ὁ) can
      no longer swap, it understands where the two sources number the same
      Greek word differently (εἶπον G2036 vs G3004, τίς G5101 vs G5100, …),
      and it looks into the neighbouring verse when the two texts divide
      verses differently (2 Cor 13:12–14, 3 John 14–15, Rev 12:17–18).

   2. bridgeToVersion(): find, inside a version's verse sentence (NIV, NASB,
      MSB, …), the English word(s) that render each Greek token, using the
      exact Berean rendering as the seed. Matches are anchored and ordered,
      multi-word renderings stay whole ("is looking for"), translator-supplied
      words never count, and every result carries a `kind` so the UI can say
      honestly how it was found:
        exact    – the Berean table itself (BSB only)
        match    – the same word(s) found in this version's sentence
        inferred – the only unclaimed words in the right slot (≈)
        none     – this version has no separate word for it (articles, …)
        ''       – no reliable match; show the literal meaning instead
*/
(function (root) {
  'use strict';

  // ── Strong's numbering conventions ─────────────────────────────────────────
  // Measured from the data (scripts/test-interlinear-align.js --equiv): pairs
  // that sit in the same slot of the same verse hundreds of times. Each group
  // is ONE Greek lexeme that the Berean tables and the app's texts number
  // differently (suppletive verbs, comparative forms, accent homographs).
  const STRONGS_GROUPS = [
    [3004, 2036, 2046, 4483],   // λέγω / εἶπον / ἐρῶ / ῥέω — "say"
    [3708, 2400, 2396, 1492],   // ὁράω / ἰδού / ἴδε / εἶδον — "see, behold"
    [5100, 5101],               // τις / τίς
    [1519, 1520],               // εἰς / εἷς (the app's tagging confuses them)
    [4183, 4119, 4118],         // πολύς / πλείων / πλεῖστος
    [1210, 1163],               // δέω / δεῖ
    [2068, 5315],               // ἐσθίω / φάγω — "eat"
    [757, 756],                 // ἄρχω / ἄρχομαι — "begin"
    [2413, 2411],               // ἱερός / ἱερόν — "temple"
    [3441, 3440],               // μόνος / μόνον
    [4413, 4412],               // πρῶτος / πρῶτον
    [2117, 2112],               // εὐθύς / εὐθέως
    [4225, 4226],               // που / ποῦ
    [681, 680],                 // ἅπτω / ἅπτομαι
    [685, 686, 687],            // ἀρά / ἄρα / ἆρα
    [302, 1437],                // ἄν / ἐάν
    [1438, 848, 846],           // ἑαυτοῦ / αὑτοῦ / αὐτός
    [4218, 4219],               // ποτέ / πότε
    [4055, 4053],               // περισσότερος / περισσός
    [4056, 4057],               // περισσοτέρως / περισσῶς
    [3375, 3376],               // μήν (particle) / μήν (month) — tagging overlap
    [5598, 5599],               // Ω / ὦ
    [2455, 2448],               // Ἰούδας / Ἰουδά
    [1622, 1623],               // ἐκτός / ἕκτος
    [3777, 3761],               // οὔτε / οὐδέ
    [5616, 5613],               // ὡσεί / ὡς
    [3062, 3063],               // λοιπός / λοιπόν
    [4387, 4386],               // πρότερος / πρότερον
    [3117, 3112],               // μακρός / μακράν
  ];
  const CANON = new Map();
  for (const g of STRONGS_GROUPS) for (const s of g) CANON.set(String(s), String(g[0]));
  const canon = (s) => CANON.get(String(s)) || String(s);
  // Within a group, pairs that are never the same word in one slot: ἴδε
  // "look!" is an imperative, not εἶδον "I looked" (the Byzantine Rev 6:1, 5, 7
  // "Come and see" took the Berean's "I looked" from the next sentence).
  const NOT_SAME_SLOT = new Set(['2396|3708', '3708|2396', '2396|1492', '1492|2396']);
  const sameLexeme = (x, y) => canon(x) === canon(y) && !NOT_SAME_SLOT.has(`${x}|${y}`);

  // Weighted ordered alignment (LCS) of token Strong's against row Strong's.
  // Returns the matched pairs [tokenIdx, rowIdx] in order.
  function _orderedPairs(a, b, rowBonus) {
    const n = a.length, m = b.length;
    const score = (i, j) => {
      if (!a[i]) return 0;
      if (a[i] === b[j]) return 4 + (rowBonus ? rowBonus[j] : 0);
      // A neighbouring verse's row (bonus 0) only counts with the same number:
      // a related form there is usually a different word (Rev 6:1 "Come and
      // see" vs the next verse's "So I looked and saw").
      if (sameLexeme(a[i], b[j]) && !(rowBonus && rowBonus[j] === 0)) return 3 + (rowBonus ? rowBonus[j] : 0);
      return 0;
    };
    const d = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        const s = score(i, j);
        d[i][j] = Math.max(d[i + 1][j], d[i][j + 1], s ? d[i + 1][j + 1] + s : 0);
      }
    }
    const pairs = [];
    let i = 0, j = 0;
    while (i < n && j < m) {
      const s = score(i, j);
      if (s && d[i][j] === d[i + 1][j + 1] + s) { pairs.push([i, j]); i++; j++; }
      else if (d[i + 1][j] >= d[i][j + 1]) i++;
      else j++;
    }
    return pairs;
  }

  // Fill what the ordered pass left: words that swapped places (Χριστὸς
  // Ἰησοῦς ↔ Ἰησοῦς Χριστός) and tokens with no Strong's number sitting alone
  // in a 1-for-1 gap.
  function _fillGaps(a, b, map) {
    const n = a.length, m = b.length;
    const usedRow = new Array(m).fill(false);
    map.forEach(j => { if (j >= 0) usedRow[j] = true; });
    // Anchor bounds for each token.
    const leftRow = new Array(n), rightRow = new Array(n);
    let last = -1;
    for (let i = 0; i < n; i++) { if (map[i] >= 0) last = map[i]; leftRow[i] = last; }
    last = m;
    for (let i = n - 1; i >= 0; i--) { if (map[i] >= 0) last = map[i]; rightRow[i] = last; }
    // Transpositions: nearest unused same-lexeme row within 3 slots of the gap.
    for (let i = 0; i < n; i++) {
      if (map[i] >= 0 || !a[i]) continue;
      const lo = Math.max(0, leftRow[i] - 3), hi = Math.min(m - 1, rightRow[i] + 3);
      let best = -1, bestD = Infinity;
      const mid = (leftRow[i] + rightRow[i]) / 2;
      for (let j = lo; j <= hi; j++) {
        if (usedRow[j] || !sameLexeme(a[i], b[j])) continue;
        // ἴδε "look!" fills a gap only with its own row, not ἰδού / εἶδον.
        if (a[i] !== b[j] && (a[i] === '2396' || b[j] === '2396')) continue;
        const dd = Math.abs(j - mid);
        if (dd < bestD) { bestD = dd; best = j; }
      }
      if (best >= 0) { map[i] = best; usedRow[best] = true; }
    }
    // Lone unnumbered token in a 1-for-1 gap (SBLGNT tokens the app couldn't
    // number, e.g. οὕτως): take the single unused row between the anchors.
    for (let i = 0; i < n; i++) {
      if (map[i] >= 0 || a[i]) continue;
      let li = i - 1; while (li >= 0 && map[li] < 0) li--;
      let ri = i + 1; while (ri < n && map[ri] < 0) ri++;
      if (li !== i - 1 || ri !== i + 1) continue; // only a truly isolated token
      const lr = li >= 0 ? map[li] : -1, rr = ri < n ? map[ri] : m;
      const free = [];
      for (let j = lr + 1; j < rr; j++) if (!usedRow[j]) free.push(j);
      if (free.length === 1) { map[i] = free[0]; usedRow[free[0]] = true; }
    }
    return map;
  }

  function _alignTo(a, rows, rowBonus) {
    const b = rows.map(r => String(r[0]));
    const map = new Array(a.length).fill(-1);
    for (const [i, j] of _orderedPairs(a, b, rowBonus)) map[i] = j;
    _fillGaps(a, b, map);
    const matched = map.filter(j => j >= 0).length;
    return { map, matched };
  }

  /**
   * @param {string[]} tokenStrongs  Strong's per Greek token ('' if unknown)
   * @param {Array} rows   Berean rows for the verse: [[strongs, english], …]
   * @param {object} [nb]  { prev: rows of v-1, next: rows of v+1 }
   * @returns {{english: string[], rowIdx: number[], ratio: number, region: string}}
   *   english[i] is the Berean rendering for token i ('' = no standalone word),
   *   or null when the token has no row (no reliable alignment).
   */
  function alignGreekToRows(tokenStrongs, rows, nb = {}) {
    const a = tokenStrongs.map(s => (s ? String(s) : ''));
    const numbered = a.filter(Boolean).length || 1;
    const empty = { english: a.map(() => null), rowIdx: a.map(() => -1), ratio: 0, region: 'none' };
    const candidates = [];
    if (rows && rows.length) candidates.push({ region: 'own', rows, bonus: null });
    // Different verse division: try this verse together with its neighbours.
    // Rows from the reader's own verse get a small bonus so a neighbour is
    // only used where the verse really continues there.
    const withBonus = (parts) => {
      const all = [], bonus = [];
      for (const [r, own] of parts) for (const row of (r || [])) { all.push(row); bonus.push(own ? 0.25 : 0); }
      return { rows: all, bonus };
    };
    if (nb.prev?.length) candidates.push({ region: 'prev+own', ...withBonus([[nb.prev, false], [rows, true]]) });
    if (nb.next?.length) candidates.push({ region: 'own+next', ...withBonus([[rows, true], [nb.next, false]]) });
    if (!candidates.length) return empty;
    let best = null;
    for (const c of candidates) {
      const r = _alignTo(a, c.rows, c.bonus);
      // A neighbour only wins with clearly more matches (≥2) than the own verse.
      if (!best || r.matched > best.r.matched + (best.c.region === 'own' ? 1 : 0)) best = { c, r };
    }
    const ratio = best.r.matched / Math.max(1, Math.min(numbered, best.c.rows.length));
    // Below this the "alignment" is mostly coincidental common words — say
    // nothing rather than put a wrong word under the Greek.
    if (ratio < 0.45) return { ...empty, ratio, region: best.c.region };
    return {
      english: best.r.map.map(j => (j >= 0 ? String(best.c.rows[j][1] || '') : null)),
      rowIdx: best.r.map,
      ratio,
      region: best.c.region,
    };
  }

  // ── Berean rendering text helpers ─────────────────────────────────────────
  // "[The people] were astonished" — [ ] marks words the translators supplied;
  // "{Do} not" — { } marks a word moved from elsewhere in the sentence.
  const bsbDirect = (s) => String(s || '').replace(/\[[^\]]*\]/g, ' ').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
  const bsbFull = (s) => String(s || '').replace(/[\[\]{}]/g, '').replace(/\s+/g, ' ').trim();

  // ── English normalisation ─────────────────────────────────────────────────
  const IRREGULAR = {
    said: 'say', says: 'say', saith: 'say', went: 'go', gone: 'go', goes: 'go', going: 'go',
    came: 'come', comes: 'come', coming: 'come', heard: 'hear', saw: 'see', seen: 'see', sees: 'see',
    took: 'take', taken: 'take', gave: 'give', given: 'give', knew: 'know', known: 'know',
    spoke: 'speak', spoken: 'speak', spake: 'speak', began: 'begin', begun: 'begin', ate: 'eat', eaten: 'eat',
    drank: 'drink', drunk: 'drink', wrote: 'write', written: 'write', brought: 'bring', bought: 'buy',
    sought: 'seek', thought: 'think', taught: 'teach', caught: 'catch', found: 'find', stood: 'stand',
    sat: 'sit', led: 'lead', fled: 'flee', fell: 'fall', fallen: 'fall', rose: 'rise', risen: 'rise',
    arose: 'arise', arisen: 'arise', lying: 'lie', dying: 'die', used: 'use', uses: 'use', using: 'use', seest: 'see', goest: 'go', doest: 'do', fleest: 'flee', liest: 'lie', diest: 'die', seeth: 'see', goeth: 'go', doeth: 'do', fleeth: 'flee', lieth: 'lie', tying: 'tie', lied: 'lie', died: 'die', did: 'do', done: 'do', doth: 'do', made: 'make', men: 'man',
    women: 'woman', children: 'child', brethren: 'brother', feet: 'foot', teeth: 'tooth', kept: 'keep',
    slept: 'sleep', wept: 'weep', sent: 'send', built: 'build', felt: 'feel', met: 'meet', paid: 'pay',
    held: 'hold', told: 'tell', sold: 'sell', threw: 'throw', thrown: 'throw', grew: 'grow', grown: 'grow',
    drew: 'draw', drawn: 'draw', chose: 'choose', chosen: 'choose', hid: 'hide', hidden: 'hide',
    bore: 'bear', born: 'bear', borne: 'bear', broke: 'break', broken: 'break', forgave: 'forgive',
    forgiven: 'forgive', became: 'become', understood: 'understand', lay: 'lie', lain: 'lie', laid: 'lay',
    struck: 'strike', stricken: 'strike', fought: 'fight', sang: 'sing', sung: 'sing', ran: 'run',
    swore: 'swear', sworn: 'swear', shook: 'shake', shaken: 'shake', woke: 'wake', awoke: 'wake',
    hung: 'hang', bound: 'bind', wound: 'wind', lost: 'lose', meant: 'mean', dealt: 'deal', dwelt: 'dwell',
    lit: 'light', sprang: 'spring', sprung: 'spring', clothed: 'clothe', loosed: 'loose', lives: 'life',
    oxen: 'ox', wives: 'wife', knives: 'knife', leaves: 'leaf', loaves: 'loaf', sheaves: 'sheaf',
    are: 'be', is: 'be', was: 'be', were: 'be', been: 'be', being: 'be', am: 'be', art: 'be',
    has: 'have', had: 'have', hath: 'have', having: 'have', hast: 'have',
    thee: 'you', thou: 'you', ye: 'you', thy: 'your', thine: 'your',
    // Older English (KJV, ASV, NKJV quotations): the same words, older forms.
    shew: 'show', shewed: 'show', shewn: 'show', shewing: 'show', shewest: 'show', sheweth: 'show',
    spake: 'speak', drave: 'drive', drove: 'drive', brake: 'break', sware: 'swear', gat: 'get',
    wrought: 'work', clave: 'cleave', slew: 'slay', slain: 'slay', abode: 'abide', bare: 'bear',
    holpen: 'help', digged: 'dig', saith: 'say', sayest: 'say', doth: 'do', dost: 'do', didst: 'do',
    wilt: 'will', shalt: 'shall', canst: 'can', couldest: 'could', wouldest: 'would', shouldest: 'should',
    mayest: 'may', mightest: 'might', knowest: 'know', wast: 'be', wert: 'be',
  };
  // Porter stemmer (M. F. Porter, 1980): every form of a word reduces to the
  // same stem (render / renders / rendered -> render; deliver / delivered ->
  // deliv; need / needed -> need), which is what matching needs. Older and
  // British English are normalised first: -eth/-est/-edst read as -ed
  // (rendereth, lovest, lovedst), honour -> honor.
  const _pV = /[aeiouy]/;
  function _pCons(w, i) { const c = w[i]; if ('aeiou'.includes(c)) return false; if (c === 'y') return i === 0 ? true : !_pCons(w, i - 1); return true; }
  function _pM(w) { let n = 0, i = 0; const L = w.length; while (i < L && _pCons(w, i)) i++; while (i < L) { while (i < L && !_pCons(w, i)) i++; if (i >= L) break; n++; while (i < L && _pCons(w, i)) i++; } return n; }
  function _pHasV(w) { for (let i = 0; i < w.length; i++) if (!_pCons(w, i)) return true; return false; }
  function _pDbl(w) { const L = w.length; return L > 1 && w[L - 1] === w[L - 2] && _pCons(w, L - 1); }
  function _pCvc(w) { const L = w.length; return L >= 3 && _pCons(w, L - 3) && !_pCons(w, L - 2) && _pCons(w, L - 1) && !'wxy'.includes(w[L - 1]); }
  const _pS2 = [['ational', 'ate'], ['tional', 'tion'], ['enci', 'ence'], ['anci', 'ance'], ['izer', 'ize'], ['bli', 'ble'], ['alli', 'al'], ['entli', 'ent'], ['eli', 'e'], ['ousli', 'ous'], ['ization', 'ize'], ['ation', 'ate'], ['ator', 'ate'], ['alism', 'al'], ['iveness', 'ive'], ['fulness', 'ful'], ['ousness', 'ous'], ['aliti', 'al'], ['iviti', 'ive'], ['biliti', 'ble'], ['logi', 'log']];
  const _pS3 = [['icate', 'ic'], ['ative', ''], ['alize', 'al'], ['iciti', 'ic'], ['ical', 'ic'], ['ful', ''], ['ness', '']];
  const _pS4 = ['al', 'ance', 'ence', 'er', 'ic', 'able', 'ible', 'ant', 'ement', 'ment', 'ent', 'ion', 'ou', 'ism', 'ate', 'iti', 'ous', 'ive', 'ize'];
  function porter(w) {
    if (w.length < 3) return w;
    if (w[0] === 'y') w = 'Y' + w.slice(1);
    // 1a
    if (w.endsWith('sses')) w = w.slice(0, -2); else if (w.endsWith('ies')) w = w.slice(0, -2); else if (!w.endsWith('ss') && w.endsWith('s')) w = w.slice(0, -1);
    // 1b
    let again = false;
    if (w.endsWith('eed')) { if (_pM(w.slice(0, -3)) > 0) w = w.slice(0, -1); }
    else if (w.endsWith('ed') && _pHasV(w.slice(0, -2))) { w = w.slice(0, -2); again = true; }
    else if (w.endsWith('ing') && _pHasV(w.slice(0, -3))) { w = w.slice(0, -3); again = true; }
    if (again) {
      if (/(at|bl|iz)$/.test(w)) w += 'e';
      else if (_pDbl(w) && !/[lsz]$/.test(w)) w = w.slice(0, -1);
      else if (_pM(w) === 1 && _pCvc(w)) w += 'e';
    }
    // 1c
    if (w.endsWith('y') && _pHasV(w.slice(0, -1))) w = w.slice(0, -1) + 'i';
    // 2, 3
    for (const [a, b] of _pS2) if (w.endsWith(a)) { if (_pM(w.slice(0, -a.length)) > 0) w = w.slice(0, -a.length) + b; break; }
    for (const [a, b] of _pS3) if (w.endsWith(a)) { if (_pM(w.slice(0, -a.length)) > 0) w = w.slice(0, -a.length) + b; break; }
    // 4
    for (const a of _pS4) if (w.endsWith(a)) {
      const st = w.slice(0, -a.length);
      if (_pM(st) > 1 && (a !== 'ion' || /[st]$/.test(st))) w = st;
      break;
    }
    // 5
    // (never down to two letters: one / on, use / us, ore / or stay apart)
    if (w.endsWith('e') && w.length > 3) { const st = w.slice(0, -1); const m = _pM(st); if (m > 1 || (m === 1 && !_pCvc(st))) w = st; }
    if (_pM(w) > 1 && _pDbl(w) && w.endsWith('l')) w = w.slice(0, -1);
    return w.replace(/^Y/, 'y');
  }
  const _BRIT = /^(hon|lab|fav|neighb|col|sav|behavi|savi|arm|vig|rig|od|hum|harb|ard|clam|vap|rum|splend|tum|val|rance|fervour|parl|endeav|succ)our/;
  // -est that is part of the word itself (best, rest, forest), not the old
  // "thou" ending; and adjectives whose -est/-er is the superlative/comparative.
  const _EST_WORD = /^(be|gu|hon|inter|man|pri|que|re|te|we|wr|ch|for|gr|harv|j|mol|n|r|v|fe|cr|qu|ne|l|t|z|di|br|lo|mod|prot|invest|arr|ab|chr|conqu|digest|imm)est$|(ll|nn|ss|tt)est$/;
  const _ADJ = new Set(('great small high low old young strong wise near long short hard soft rich poor deep fair full kind late bright clean ' +
    'close light loud mean pure quick rough sharp sick slow sweet tall thick thin weak wild bold brave calm cheap cold cool dark dull fast fine ' +
    'fresh grand harsh lean mild neat odd plain proud rare ripe safe sore stern stiff vast warm wide dear high few big fat wet hot sad red ' +
    'holy happy mighty heavy early easy lowly worthy wealthy angry busy dry ready lovely costly needy').split(' '));
  function stem(word) {
    let w = String(word || '').toLowerCase().replace(/[’']s$/, '').replace(/[^a-z]/g, '');
    if (!w) return '';
    if (IRREGULAR[w]) w = IRREGULAR[w];
    w = w.replace(_BRIT, (m) => m.slice(0, -3) + 'or');
    // greatest / greater -> great; holiest / holier -> holy.
    const sup = w.match(/^(.+?)(est|er)$/);
    if (sup && (_ADJ.has(sup[1]) || _ADJ.has(sup[1].replace(/(.)\1$/, '$1')) || _ADJ.has(sup[1].replace(/i$/, 'y')))) {
      w = _ADJ.has(sup[1]) ? sup[1] : _ADJ.has(sup[1].replace(/(.)\1$/, '$1')) ? sup[1].replace(/(.)\1$/, '$1') : sup[1].replace(/i$/, 'y');
      return porter(w);
    }
    // lies / dies / ties -> lie (Porter would give "li").
    if (w.length <= 5 && w.endsWith('ies')) w = w.slice(0, -1);
    // Older English verb endings read as -ed: curseth, believest, lovedst.
    if (w.length > 5 && w.endsWith('edst')) w = w.slice(0, -4) + 'ed';
    else if (w.length > 4 && w.endsWith('eth')) w = w.slice(0, -3) + 'ed';
    else if (w.length > 5 && w.endsWith('est') && !_EST_WORD.test(w)) w = w.slice(0, -3) + 'ed';
    if (IRREGULAR[w]) w = IRREGULAR[w];
    return porter(w);
  }

  // English words that translations supply as grammar: articles, prepositions,
  // pronouns, auxiliaries, conjunctions. A Greek CONTENT word must map to the
  // content word of its rendering, never to one of these.
  const GRAMMAR = new Set((
    'a an the and or but nor for of to in on at by with from into upon onto unto out off over under up down ' +
    'i me my mine myself you your yours yourself yourselves he him his himself she her hers herself it its itself ' +
    'we us our ours ourselves they them their theirs themselves this that these those who whom whose which what ' +
    'is are was were be been being am has have had having do does did done will would shall should may might can ' +
    'could must when while as if then than so not no there here also even just let thee thou thy thine ye unto'
  ).split(' '));
  const isGrammar = (w) => GRAMMAR.has(String(w || '').toLowerCase());
  // Helper words a rendering leans on but that aren't its meaning.
  const LIGHT = new Set(['make', 'made', 'do', 'cause', 'give', 'take', 'put', 'set', 'bring', 'come', 'go', 'get', 'way', 'thing', 'one', 'each', 'all', 'every', 'many', 'much']
    .map(w => stem(w)));

  function tokenizeEnglish(text) {
    const out = [];
    const re = /[A-Za-z][A-Za-z’'-]*[A-Za-z]|[A-Za-z]|\d[\d,]*/g;
    let m;
    while ((m = re.exec(String(text || '')))) {
      const raw = m[0];
      const low = raw.toLowerCase().replace(/[’']s$/, '');
      out.push({ raw, low, stem: /^\d/.test(raw) ? raw.replace(/,/g, '') : stem(low), grammar: isGrammar(low), start: m.index, end: m.index + raw.length });
    }
    return out;
  }
  function wordsOf(text) { return tokenizeEnglish(text).map(t => t); }

  // ── Bridge a version's sentence to the Greek tokens ───────────────────────
  /**
   * @param {Array<{bsb: (string|null), gloss?: string, meanings?: string[]}>} items
   *   One per Greek token, in Greek order. bsb = Berean rendering ('' = the
   *   Berean table says no standalone English; null = unknown).
   * @param {string} versionText  The version's verse sentence.
   * @returns {Array<{text: string, kind: string}>}
   */
  // opts.loose: the version paraphrases (NLT, The Message…): skip the
  // position-only guesses, which go wrong there more often than right.
  function bridgeToVersion(items, versionText, opts = {}) {
    const toks = tokenizeEnglish(versionText);
    const n = items.length;
    const out = items.map(() => ({ text: '', kind: '' }));
    if (!toks.length || !n) return out;
    const used = new Array(toks.length).fill(false);
    const span = new Array(n).fill(null); // [start, end] in toks

    const prep = items.map((it) => {
      const direct = it.bsb == null ? null : wordsOf(bsbDirect(it.bsb));
      const directContent = direct ? direct.filter(t => !t.grammar) : [];
      const glossAll = wordsOf(String(it.gloss || '').replace(/\//g, ' '));
      const gloss = glossAll.filter(t => !t.grammar);
      const meanings = new Set();
      for (const m of (it.meanings || [])) for (const t of wordsOf(m)) if (!t.grammar && t.stem.length >= 3) meanings.add(t.stem);
      const directSet = new Set(directContent.map(t => t.stem).filter(Boolean));
      const glossSet = new Set(gloss.map(t => t.stem).filter(Boolean));
      // The rendering's real content words, without helper verbs ("You made
      // [it] stand" -> stand), when it has any.
      const heavy = new Set([...directSet].filter(x => !LIGHT.has(x)));
      const support = new Set([...directSet, ...glossSet, ...meanings]);
      return {
        directSet, glossSet, heavy,
        none: it.bsb === '' || (direct && direct.length === 0 && it.bsb != null),
        phrase: direct && direct.length ? direct.map(t => t.stem) : null,
        content: new Set([...directContent, ...gloss].map(t => t.stem).filter(Boolean)),
        // Grammar-word renderings: the Berean wording, or — for a word the
        // Berean base text lacks (a Majority-text reading) — its literal gloss.
        func: new Set((direct && direct.length && !directContent.length ? direct
          : (it.bsb == null && !gloss.length ? glossAll : [])).map(t => t.stem)),
        meanings,
        // How this version renders the word elsewhere (stem sequences, most
        // frequent first) — see learnRenderings().
        // A learned wording counts once this version has used it twice, or
        // when it agrees with the word's own meanings ("cause" learned from
        // "cause thine ear to hear" must not become the word for "hear").
        learned: Array.isArray(it.learned) ? it.learned.filter(q => q && q.length) : [],
      };
    });

    // Where token i is expected in the English, from the anchors so far.
    const expectedAt = (i) => {
      let l = i - 1; while (l >= 0 && !span[l]) l--;
      let r = i + 1; while (r < n && !span[r]) r++;
      const ratio = toks.length / Math.max(1, n);
      if (l >= 0 && r < n) return span[l][1] + (i - l) * (span[r][0] - span[l][1]) / (r - l);
      if (l >= 0) return span[l][1] + (i - l) * ratio;
      if (r < n) return span[r][0] - (r - i) * ratio;
      return i * ratio;
    };
    // via: which step found it — phrase (the Berean wording verbatim), word (a
    // content word of it), learned (this version's own wording), lexicon,
    // second (word the Berean leaves out), grammar, gap (inferred).
    const claim = (i, s, e, kind, via) => {
      for (let k = s; k <= e; k++) used[k] = true;
      span[i] = [s, e];
      // start/end: character range in versionText, for exact highlighting.
      out[i] = { text: toks.slice(s, e + 1).map(t => t.raw).join(' '), kind, via, start: toks[s].start, end: toks[e].end };
    };
    // All unused contiguous occurrences of a stem sequence.
    const findSeq = (seq) => {
      const hits = [];
      for (let s = 0; s + seq.length <= toks.length; s++) {
        let ok = true;
        for (let k = 0; k < seq.length; k++) { if (used[s + k] || toks[s + k].stem !== seq[k]) { ok = false; break; } }
        if (ok) hits.push(s);
      }
      return hits;
    };

    // Phase 1 — the whole Berean phrase appears verbatim (MSB, and most of
    // NASB/ESV/KJV). Longest, then rarest, first; unique hits become anchors.
    const order = [...Array(n).keys()].filter(i => prep[i].phrase && prep[i].content.size)
      .sort((x, y) => prep[y].phrase.length - prep[x].phrase.length);
    for (let pass = 0; pass < 2; pass++) {
      for (const i of order) {
        if (span[i]) continue;
        const seq = prep[i].phrase;
        const hits = findSeq(seq);
        if (!hits.length) continue;
        if (hits.length === 1 || pass === 1) {
          const exp = expectedAt(i);
          const s = hits.reduce((b, h) => (Math.abs(h - exp) < Math.abs(b - exp) ? h : b), hits[0]);
          claim(i, s, s + seq.length - 1, 'match', 'phrase');
        }
      }
    }

    // Nearest unused token whose stem is in `set`, optionally within `cap`.
    const nearest = (i, set, allowGrammar, cap) => {
      const exp = expectedAt(i);
      let best = -1, bestD = Infinity;
      for (let j = 0; j < toks.length; j++) {
        if (used[j] || !set.has(toks[j].stem)) continue;
        if (!allowGrammar && toks[j].grammar) continue;
        const dd = Math.abs(j - exp);
        if (dd < bestD && dd <= cap) { bestD = dd; best = j; }
      }
      return best;
    };
    // Punctuation between English tokens k and k+1. A rendering grown or
    // extended word by word stops there: "Amon, Amon" is two words' English,
    // "So am I. Are they" two sentences.
    const breakAfter = (k) => k >= 0 && k + 1 < toks.length && /[.,;:!?]/.test(versionText.slice(toks[k].end, toks[k + 1].start));
    // Grow a single matched word into its adjacent content words that are
    // also part of the rendering ("living water", "Holy Spirit").
    const grow = (i, j, set) => {
      let s = j, e = j;
      while (s - 1 >= 0 && !used[s - 1] && !breakAfter(s - 1) && !toks[s - 1].grammar && set.has(toks[s - 1].stem)) s--;
      while (e + 1 < toks.length && !used[e + 1] && !breakAfter(e) && !toks[e + 1].grammar && set.has(toks[e + 1].stem)) e++;
      // Keep a rendering whole across its small words: "put them to shame",
      // not just "put" (only when the far word is part of the same rendering).
      const across = (from, dir) => {
        let k = from + dir, hops = 0;
        const crosses = (x) => breakAfter(dir > 0 ? x - 1 : x);
        if (k >= 0 && k < toks.length && crosses(k)) return -1;
        while (k >= 0 && k < toks.length && !used[k] && toks[k].grammar && hops < 3) {
          k += dir; hops++;
          if (k >= 0 && k < toks.length && crosses(k)) return -1;
        }
        return hops > 0 && k >= 0 && k < toks.length && !used[k] && !toks[k].grammar && set.has(toks[k].stem) ? k : -1;
      };
      for (let k; (k = across(e, 1)) >= 0;) e = k;
      for (let k; (k = across(s, -1)) >= 0;) s = k;
      return [s, e];
    };

    // Phase 2 — content words of the rendering (distinctive, so a wide cap).
    const wide = Math.max(6, Math.ceil(toks.length * 0.6));
    // The Berean's own content words first (without helper verbs when it has
    // others), then the word's dictionary meaning.
    for (let i = 0; i < n; i++) {
      if (span[i] || prep[i].none || !prep[i].content.size) continue;
      const j = nearest(i, prep[i].content, false, wide);
      if (j >= 0) { const [s, e] = grow(i, j, prep[i].content); claim(i, s, e, 'match', 'word'); }
    }
    // Phase 2b — this version's own wording for the word, learned from the
    // other verses of the chapter ("teachers of the law", "offences"). The
    // most frequent rendering that occurs near the expected place wins.
    for (let i = 0; i < n; i++) {
      if (span[i] || prep[i].none || !prep[i].learned.length) continue;
      const exp = expectedAt(i);
      let best = null;
      for (const seq of prep[i].learned) {
        for (const h of findSeq(seq)) {
          const d = Math.abs(h - exp);
          if (d <= wide && (!best || d < best.d)) best = { h, d, len: seq.length };
        }
        if (best) break;
      }
      if (best) claim(i, best.h, best.h + best.len - 1, 'match', 'learned');
    }
    // Phase 3 — wider lexicon meanings for content words still open.
    for (let i = 0; i < n; i++) {
      // Content words only: a function word's lexicon list ("also, moreover,
      // now…") would grab unrelated words across the sentence.
      if (span[i] || prep[i].none || !prep[i].meanings.size || !prep[i].content.size) continue;
      const j = nearest(i, prep[i].meanings, false, wide);
      if (j >= 0) claim(i, j, j, 'inferred', 'lexicon'); // a meaning match (~77–90% right when graded): shown as ≈
    }
    const near = Math.max(4, Math.ceil(toks.length * 0.25));
    // Phase 3n — a negative (לֹא, οὐ: "not") that this version words as "no",
    // "nothing", "never"… ("I shall not want" / NIV "I lack nothing").
    const NEG = new Set(['not', 'no', 'nothing', 'never', 'none', 'neither', 'nor', 'nobody', 'cannot', 'without', 'nowhere', 'nay', 'nought', 'naught']);
    for (let i = 0; i < n; i++) {
      if (span[i]) continue;
      const own = [...wordsOf(bsbDirect(items[i].bsb || '')), ...wordsOf(items[i].gloss || '')];
      if (!own.some(t => NEG.has(t.low))) continue;
      const exp = expectedAt(i);
      let best = -1, bestD = Infinity;
      for (let j = 0; j < toks.length; j++) {
        if (used[j] || !NEG.has(toks[j].low)) continue;
        const dd = Math.abs(j - exp);
        if (dd < bestD && dd <= near) { bestD = dd; best = j; }
      }
      if (best >= 0) claim(i, best, best, 'match', 'neg');
    }
    // Phase 3c — a word the Berean leaves without English of its own (its
    // base text lacks it, or folds it into a phrase) can still have its own
    // word in this version ("lo", "trespasses"): try this version's learned
    // wording, the gloss and the lexicon meanings — close to where expected.
    for (let i = 0; i < n; i++) {
      if (span[i] || !prep[i].none || !prep[i].content.size) continue;
      const exp = expectedAt(i);
      let best = null;
      for (const seq of prep[i].learned) {
        for (const h of findSeq(seq)) { const d = Math.abs(h - exp); if (d <= near && (!best || d < best.d)) best = { h, d, len: seq.length }; }
        if (best) break;
      }
      if (best) { claim(i, best.h, best.h + best.len - 1, 'match', 'second'); continue; }
      let j = prep[i].content.size ? nearest(i, prep[i].content, false, near) : -1;
      if (j < 0 && prep[i].meanings.size) j = nearest(i, prep[i].meanings, false, near);
      if (j >= 0) claim(i, j, j, 'match', 'second');
    }
    // (No guess for a word the Berean leaves without English: grabbing the
    // nearest unused "the" / "and" / "for" linked the article or καί to some
    // other word's English — every sampled link of that kind was wrong.)
    // Phase 3b — a grammar-word rendering ("His", "to them") that occurs only
    // once in the sentence is unambiguous even if it sits a few words away.
    for (let i = 0; i < n; i++) {
      if (span[i] || prep[i].none || !prep[i].func.size) continue;
      const seqs = prep[i].phrase ? [prep[i].phrase] : [...prep[i].func].map(x => [x]);
      const hits = [];
      for (const seq of seqs) for (const h of findSeq(seq)) hits.push([h, seq.length]);
      if (hits.length === 1 && Math.abs(hits[0][0] - expectedAt(i)) <= Math.max(6, toks.length * 0.4)) {
        claim(i, hits[0][0], hits[0][0] + hits[0][1] - 1, 'match', 'grammar');
      }
    }
    // Phase 4 — Greek function words whose rendering IS a grammar word (καί
    // "and", σε "you"): only very close to where they're expected, since
    // these words repeat all through a sentence.
    for (let i = 0; i < n; i++) {
      if (span[i] || prep[i].none || !prep[i].func.size) continue;
      const j = opts.loose ? -1 : nearest(i, prep[i].func, true, 2.5);
      if (j >= 0) claim(i, j, j, 'inferred', 'grammar'); // small words repeat: ~85% right when graded, shown as ≈
    }
    // Phase 5 — a content word with no lexical match, alone in its slot: if
    // the anchors on either side leave a short run of unclaimed English with
    // content in it, that run is this version's rendering (NIV "teachers of
    // the law" for γραμματεῖς). Marked as inferred.
    for (let i = 0; i < n && !opts.loose; i++) {
      if (span[i] || prep[i].none || !prep[i].content.size) continue;
      let l = i - 1; while (l >= 0 && !span[l]) l--;
      let r = i + 1; while (r < n && !span[r]) r++;
      // Every other token between the anchors must be one with no English.
      let alone = true;
      for (let k = l + 1; k < r; k++) if (k !== i && !prep[k].none && (prep[k].content.size || prep[k].func.size)) alone = false;
      if (!alone) continue;
      const from = l >= 0 ? span[l][1] + 1 : 0, to = r < n ? span[r][0] - 1 : toks.length - 1;
      if (to < from) continue;
      let s = from, e = to;
      for (let k = from; k <= to; k++) if (used[k]) { s = -1; break; }
      if (s < 0) continue;
      while (s <= e && toks[s].grammar) s++;
      while (e >= s && toks[e].grammar) e--;
      if (s > e || e - s > 3) continue; // longer runs swallow neighbours' words ("teachers of the law" fits)
      let broken = false;
      for (let k = s; k < e; k++) if (breakAfter(k)) broken = true;
      if (broken) continue; // "Child, they spread widely" is two words' English
      claim(i, s, e, 'inferred', 'gap');
    }
    // Phase 5b — keep a rendering whole at its edges: a verb's particle
    // ("brought up", "lie down", "cast out") and a preposition the Berean
    // wording itself has ("with us", "by him").
    const PARTICLE = new Set(['up', 'down', 'out', 'off', 'away', 'forth', 'back', 'together', 'aside']);
    for (let i = 0; i < n; i++) {
      if (!span[i]) continue;
      const own = new Set(wordsOf(bsbDirect(items[i].bsb || '')).map(t => t.low));
      let [s0, e0] = span[i];
      const nx = e0 + 1;
      if (nx < toks.length && !used[nx] && !breakAfter(e0) && PARTICLE.has(toks[nx].low) && (own.has(toks[nx].low) || items[i].verb)) e0 = nx;
      const pv = s0 - 1;
      if (pv >= 0 && !used[pv] && !breakAfter(pv) && toks[pv].grammar && own.has(toks[pv].low) && !PARTICLE.has(toks[pv].low)) s0 = pv;
      if (s0 !== span[i][0] || e0 !== span[i][1]) claim(i, s0, e0, out[i].kind, out[i].via);
    }
    // Phase 6 — names spelled a little differently (KJV "Hazezon-tamar", BSB
    // "Hazazon-tamar"; "Beth-lehem" / "Bethlehem"): a capitalised word within
    // two letters of the Berean / lexicon name, near where it's expected.
    const lev = (x, y) => {
      if (Math.abs(x.length - y.length) > 2) return 9;
      const d = Array.from({ length: x.length + 1 }, (_, r) => [r]);
      for (let c = 1; c <= y.length; c++) d[0][c] = c;
      for (let r = 1; r <= x.length; r++) for (let c = 1; c <= y.length; c++) d[r][c] = Math.min(d[r - 1][c] + 1, d[r][c - 1] + 1, d[r - 1][c - 1] + (x[r - 1] === y[c - 1] ? 0 : 1));
      return d[x.length][y.length];
    };
    for (let i = 0; i < n; i++) {
      if (span[i]) continue;
      const names = [...wordsOf(bsbDirect(items[i].bsb || '')), ...wordsOf(items[i].gloss || '')]
        .filter(t => /^[A-Z][a-z]/.test(t.raw) && !t.grammar && t.low.length >= 4).map(t => t.low.replace(/[^a-z]/g, ''));
      if (!names.length) continue;
      const exp = expectedAt(i);
      let best = -1, bestD = Infinity;
      for (let j = 0; j < toks.length; j++) {
        if (used[j] || !/^[A-Z]/.test(toks[j].raw) || toks[j].grammar) continue;
        const w = toks[j].low.replace(/[^a-z]/g, '');
        if (!names.some(nm => lev(nm, w) <= (nm.length >= 6 ? 2 : 1))) continue;
        const dd = Math.abs(j - exp);
        if (dd < bestD && dd <= wide) { bestD = dd; best = j; }
      }
      if (best >= 0) claim(i, best, best, 'match', 'name');
    }
    // Phase 7 — a word the Berean folds into its neighbour's English ("forty
    // years old" for בֶּן + אַרְבָּעִים + שָׁנָה; "to Bethel"): when this word's
    // own meaning is one of the words inside a neighbour's span, it shares
    // that word (the neighbour keeps its whole span).
    const glossStems = items.map(it => new Set(wordsOf(String(it.gloss || '').replace(/\//g, ' ')).filter(t => !t.grammar).map(t => t.stem)));
    const owner = new Array(toks.length).fill(-1);
    span.forEach((sp, k) => { if (sp) for (let q = sp[0]; q <= sp[1]; q++) owner[q] = k; });
    for (let i = 0; i < n; i++) {
      if (span[i] || !glossStems[i].size) continue;
      const exp = expectedAt(i);
      let best = -1, bestD = Infinity;
      for (let j = 0; j < toks.length; j++) {
        const k = owner[j];
        if (k < 0 || k === i || toks[j].grammar || !glossStems[i].has(toks[j].stem) || glossStems[k].has(toks[j].stem)) continue;
        if (span[k][0] === span[k][1]) continue; // a one-word span is that word's own rendering
        const dd = Math.abs(j - exp);
        if (dd < bestD && dd <= near) { bestD = dd; best = j; }
      }
      if (best >= 0) out[i] = { text: toks[best].raw, kind: 'match', via: 'within', start: toks[best].start, end: toks[best].end };
    }
    for (let i = 0; i < n; i++) if (!span[i] && !out[i].text && prep[i].none) out[i] = { text: '', kind: 'none' };
    return out;
  }

  // ── Version-specific renderings ───────────────────────────────────────
  // After bridging some verses of a version, record how it rendered each
  // Greek word (items[i].key, e.g. a Strong's number): its content stems as
  // a sequence. Confident matches count 1; position-inferred ones ½, so an
  // inference only counts once the version repeats it.
  function learnRenderings(items, out, into) {
    for (let i = 0; i < items.length; i++) {
      const o = out[i], key = items[i] && items[i].key;
      if (!key || !o || !o.text || (o.kind !== 'match' && o.kind !== 'inferred')) continue;
      const t = tokenizeEnglish(o.text);
      let a = 0, b = t.length - 1;
      while (a <= b && t[a].grammar) a++;
      while (b >= a && t[b].grammar) b--;
      if (a > b || b - a > 4) continue;
      const seq = t.slice(a, b + 1).map(x => x.stem).join(' ');
      if (!into.has(key)) into.set(key, new Map());
      const m = into.get(key);
      m.set(seq, (m.get(seq) || 0) + (o.kind === 'match' ? 1 : 0.5));
    }
    return into;
  }
  // The learned renderings for a key worth trusting, most frequent first.
  function learnedFor(table, key, max = 6) {
    const m = table && table.get(key);
    if (!m) return [];
    return [...m.entries()].filter(([, c]) => c >= 1).sort((x, y) => y[1] - x[1] || y[0].length - x[0].length)
      .slice(0, max).map(([seq, c]) => Object.assign(seq.split(' '), { count: c }));
  }

  // Exact Berean display for the BSB itself.
  function bsbRenderings(english) {
    return english.map((e) => {
      if (e == null) return { text: '', kind: '' };
      const d = bsbDirect(e);
      return d ? { text: d, kind: 'exact', full: bsbFull(e) } : { text: '', kind: 'none', full: bsbFull(e) };
    });
  }

  // ── Greek surface → SBL-style transliteration ─────────────────────────────
  // The interlinear shows the word as it stands in the verse (ἠγάπησεν →
  // ēgapēsen), not the dictionary form's transliteration.
  const GR = {
    α: 'a', β: 'b', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'ē', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm',
    ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'ph', χ: 'ch', ψ: 'ps', ω: 'ō',
  };
  const VOWELS = new Set(['α', 'ε', 'η', 'ι', 'ο', 'υ', 'ω']);
  function translitGreek(word) {
    const letters = [];
    for (const ch of String(word || '').normalize('NFD')) {
      const low = ch.toLowerCase();
      if (GR[low]) letters.push({ ch: low, upper: ch !== low, rough: false });
      else if (ch === '̔' && letters.length) letters[letters.length - 1].rough = true; // rough breathing
    }
    let out = '';
    for (let i = 0; i < letters.length; i++) {
      const L = letters[i], prev = letters[i - 1], next = letters[i + 1];
      let t = GR[L.ch];
      // υ in a diphthong (αυ, ευ, ηυ, ου, υι) is "u".
      if (L.ch === 'υ' && ((prev && ['α', 'ε', 'η', 'ο'].includes(prev.ch)) || (next && next.ch === 'ι'))) t = 'u';
      // γ before γ κ ξ χ is nasal: ἄγγελος → angelos.
      if (L.ch === 'γ' && next && ['γ', 'κ', 'ξ', 'χ'].includes(next.ch)) t = 'n';
      // Rough breathing sits on the second vowel of a diphthong but is said first.
      const takesNextRough = i === 0 && next && next.rough && VOWELS.has(L.ch) && VOWELS.has(next.ch);
      const roughHere = takesNextRough || (L.rough && !(i === 1 && prev && VOWELS.has(prev.ch)));
      if (L.ch === 'ρ' && L.rough) t = 'rh';
      else if (roughHere && VOWELS.has(L.ch)) t = 'h' + t;
      if (L.upper) t = t.charAt(0).toUpperCase() + t.slice(1);
      out += t;
    }
    return out;
  }

  // Display form of an SBLGNT surface: drop the text-critical sigla (⸀⸂⸃…).
  const cleanSurface = (s) => String(s || '').replace(/[⸀-⸏]/g, '').trim();

  // ── Lemma → Strong's (for SBLGNT tokens the critical text left unnumbered) ─
  // SBLGNT supplies a lemma for every word; ~500 tokens carry no Strong's
  // number (οὕτω(ς), ἕνεκεν, οἶδα, middle-voice lemmas like φοβέομαι). Look the
  // lemma up in the lexicon: an explicit table → exact → accent-free → middle
  // -ομαι as active -ω. No guessing from look-alike spellings: a one-letter
  // difference is as often a different word (δεσμός "bond" / δέσμιος
  // "prisoner", στεῖρα "barren" / σειρά "chain", χρυσοῦς "golden" / χρυσός
  // "gold") as a spelling variant, so the variants are listed by hand.
  const lemmaKey = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/ς/g, 'σ').replace(/[^α-ω]/g, '');
  const LEMMA_ALIASES = { οιδα: 'ειδω', ενεκεν: 'ενεκα', εινεκεν: 'ενεκα', εχθεσ: 'χθεσ', αχρισ: 'αχρι', μηγε: 'μη' };
  // Critical-text lemmas whose Strong's headword is spelled too differently to
  // match automatically (Μωϋσῆς/Μωσεύς, Δαυίδ/Δαβίδ, νοέω/νοιέω, ἐλεάω/ἐλεέω…).
  // Each maps to the entry the Byzantine text uses in the same verses.
  const STRONGS_BY_LEMMA = { 'Μωϋσῆς': '3475', 'Δαυίδ': '1138', 'δείκνυμι': '1166', 'ἐλεάω': '1653', 'ἐπικαλέω': '1941', 'λοιπός': '3062', 'πίμπλημι': '4130', 'τεσσεράκοντα': '5062', 'Καφαρναούμ': '2584', 'συνίστημι': '4921', 'ὀψία': '3798', 'ἀμφότεροι': '297', 'νοέω': '3539', 'ἀφίσταμαι': '868', 'κράβαττος': '2895', 'ἔνατος': '1766', 'μέλει': '3199', 'δάκρυον': '1144', 'ἄρσην': '730', 'ἕλκω': '1670', 'γαμίζω': '1061', 'στάδιος': '4712', 'ἐγκακέω': '1573', 'ἐραυνάω': '2045', 'ἀνεκτός': '414', 'διαρρήγνυμι': '1284', 'ἔπειμι': '1966', 'πετρῶδες': '4075', 'ἐνενήκοντα': '1768', 'λεγιών': '3003', 'εἴωθα': '1486', 'ἑκατόνταρχος': '1543', 'Ἰσκαριώθ': '2469', 'Γερασηνός': '1086', 'ἀροτριάω': '722', 'οἶμαι': '3633', 'νηφάλιος': '3524', 'Ἄλφα': '1', 'Βόες': '1003', 'Ἰωβήδ': '5601', 'Ναζαρά': '3478', 'Καναναῖος': '2581', 'ψίξ': '5589', 'ἔνθεν': '1782', 'ψευδόμαρτυς': '5575', 'λεμά': '2982', 'χοῦς': '5522', 'προσαίτης': '4319', 'ἀνάγαιον': '508', 'ὠτάριον': '5621', 'ἐλωΐ': '1682', 'ἐφοράω': '1896', 'Καϊνάμ': '2536', 'ἐπιλέγω': '1951', 'Βαρσαββᾶς': '923', 'σύνοιδα': '4894', 'τεσσερακονταετής': '5063', 'συνοράω': '4894', 'πλοῦς': '4144', 'φιλοξενία': '5381', 'ἀνακεφαλαιόω': '346', 'ἥσσων': '2276', 'αὔξω': '837', 'σωτήριος': '4992', 'βραχύ': '1024', 'ἐάνπερ': '1437', 'ἔοικα': '1503', 'σάρδιον': '4556', 'Ἰεζάβελ': '2403', 'διαυγής': '1307', 'φάρμακον': '5331', 'ἅλα': '217', 'Βοανηργές': '993', 'μεγιστάν': '3175', 'ἐξουδενέω': '1847', 'Ἰτουραῖος': '2484', 'συκομορέα': '4809', 'ἀθροίζω': '4867', 'τετράμηνος': '5072', 'ἐπάρατος': '1944', 'οἰκοδόμος': '3618', 'Σάπφιρα': '4551', 'θεμέλιον': '2310', 'ἀκριβής': '196', 'ἀντίτυπος': '499', 'ἀνέλεος': '448', 'δοκιμασία': '1381', 'Χεροῦβ': '5502', 'μύλινος': '3458', 'μαράνα': '3134', 'θά': '3134', 'κορβανᾶς': '2878', 'Μαγαδάν': '3093', 'Βελιάρ': '955', 'κουμ': '2891', 'καθώσπερ': '2509', 'ζηλεύω': '2206',
    // Look-alike headwords that are other words (checked against STEPBible TAGNT).
    'δεσμός': '1199', 'χρυσοῦς': '5552', 'ἀργυροῦς': '693', 'σιδηροῦς': '4603', 'χαλκοῦς': '5470',
    'στεῖρα': '4723', 'τετραπλοῦς': '5073', 'Ἄρειος': '697', 'Ἰωανάν': '2490' };
  // SBLGNT spellings of a Strong's headword (Μαθθαῖος / Ματθαῖος, -λημψ- /
  // -ληψ-, -ία / -εία), each checked against STEPBible TAGNT. These used to be
  // found by a one-letter match, which also produced the wrong words above.
  const SPELLING_VARIANTS = {
    'αἱμορροέω': '131', 'Ἁκελδαμάχ': '184', 'ἀνάλημψις': '354', 'ἀνεπίλημπτος': '423', 'ἄντικρυς': '481',
    'ἀντίλημψις': '484', 'ἀντιπέρα': '495', 'ἀπορίπτω': '641', 'ἀπροσωπολήμπτως': '678', 'ἄραφος': '729',
    'Ἁρμαγεδών': '717', 'βαλλάντιον': '905', 'Βαριωνᾶ': '920', 'Βηθσαϊδάν': '966', 'βιβλαρίδιον': '974',
    'Γεθσημανί': '1068', 'γρηγορέω': '1127', 'γυμνιτεύω': '1130', 'δανιστής': '1157', 'ἐθελοθρησκία': '1479',
    'εἰδωλολατρία': '1495', 'Ἐλιακίμ': '1662', 'Ἐλισαῖος': '1666', 'ἐμπίμπλημι': '1705', 'ἐνδώμησις': '1739',
    'ἐπαρχεία': '1885', 'ἐπικάλυμμα': '1942', 'ἐπιράπτω': '1976', 'ἐπιρίπτω': '1977', 'εὐθύμως': '2115',
    'ἥμισυς': '2255', 'θυμιατήριον': '2369', 'Ἰάϊρος': '2383', 'Ἰανναί': '2388', 'Ἰουνία': '2458',
    'Ἰσσαχάρ': '2466', 'κακοπαθία': '2552', 'κάλυμμα': '2571', 'καταφρονητής': '2707', 'καυστηριάζω': '2743',
    'κέλευσμα': '2752', 'κεφαλιόω': '2775', 'κιννάμωμον': '2792', 'λογεία': '3048', 'Μαθθαῖος': '3156',
    'Μαθθάτ': '3158', 'Μαθθίας': '3159', 'μαμωνᾶς': '3126', 'Μαριάμ': '3137', 'μασάομαι': '3145',
    'μεταμέλομαι': '3338', 'Ναζαρέτ': '3478', 'Νεφθαλίμ': '3508', 'οἰκτίρω': '3627', 'ὀφθαλμοδουλία': '3787',
    'πανοικεί': '3832', 'παραβολεύομαι': '3851', 'παραρρέω': '3901', 'παρεισδύω': '3921',
    'περιρήγνυμι': '4048', 'πρόϊμος': '4406', 'πρόσλημψις': '4356', 'προσωπολημπτέω': '4380',
    'προσωπολήμπτης': '4381', 'προσωπολημψία': '4382', 'πυκτεύω': '4438', 'ραββουνι': '4462',
    'ῥώννυμαι': '4517', 'Σαμαρίτης': '4541', 'Σαμαρῖτις': '4542', 'σάπφιρος': '4552', 'Σεμεΐν': '4584',
    'σιρικός': '4596', 'σιτομέτριον': '4620', 'στιβάς': '4746', 'Στοϊκός': '4770', 'στυγητός': '4767',
    'συναπόλλυμαι': '4881', 'συνιστάνω': '4921', 'σφυδρόν': '4974', 'τετρααρχέω': '5075',
    'τετραάρχης': '5076', 'ὑπερεκχύννομαι': '5240', 'Φύγελος': '5436', 'Χαναναῖος': '5478',
    'χρεοφειλέτης': '5533',
  };
  function buildLemmaIndex(lexicon) {
    const exact = new Map(), norm = new Map();
    for (const [s, e] of Object.entries(lexicon || {})) {
      if (!e || !e.lemma) continue;
      const l = String(e.lemma).normalize('NFC');
      if (!exact.has(l)) exact.set(l, []);
      exact.get(l).push(s);
      const k = lemmaKey(l);
      if (!norm.has(k)) norm.set(k, []);
      norm.get(k).push(s);
    }
    return { exact, norm };
  }
  function strongsForLemma(index, lemma) {
    if (!index || !lemma) return '';
    const raw = String(lemma).normalize('NFC');
    if (STRONGS_BY_LEMMA[raw]) return STRONGS_BY_LEMMA[raw];
    if (SPELLING_VARIANTS[raw]) return SPELLING_VARIANTS[raw];
    const forms = [raw];
    if (/\(/.test(raw)) forms.push(raw.replace(/[()]/g, ''), raw.replace(/\([^)]*\)/g, ''));
    for (const f of forms) { const e = index.exact.get(f); if (e && e.length === 1) return e[0]; }
    const keys = [];
    for (const f of forms) {
      const k = lemmaKey(f);
      keys.push(LEMMA_ALIASES[k] || k);
      if (k.endsWith('ομαι')) keys.push(k.slice(0, -4) + 'ω');
    }
    for (const k of keys) { const e = index.norm.get(k); if (e && e.length === 1) return e[0]; }
    for (const f of forms) { const e = index.exact.get(f); if (e && e.length) return e[0]; }
    for (const k of keys) { const e = index.norm.get(k); if (e && e.length) return e[0]; }
    return '';
  }

  // Moulton–Milligan entries are keyed by Strong's number, and a few are
  // filed under the wrong one (φάγω holds the φαίνω article, Βαραββᾶς holds
  // βάρβαρος). The entry's own headword ("φαίνω [page 664]") tells us: accept
  // it when any headword form is the lemma, contains it, or (for longer words)
  // differs by at most two letters — spelling variants like ἐνκαινίζω /
  // ἐγκαινίζω or Γερασηνός / Γεργεσηνός.
  function _dist(a, b) {
    const m = a.length, n = b.length;
    if (Math.abs(m - n) > 2) return 3;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  function mmHeadwordMatches(text, lemma) {
    const head = (String(text || '').match(/^([^\[<]+?)\s*\[page/) || [])[1];
    if (!head || !lemma) return true; // no headword to judge by
    const mid = (k) => k.replace(/ομαι$/, 'ω');
    const lk = mid(lemmaKey(lemma));
    const words = head.split(/[\s,\/~]+/).filter(Boolean);
    const whole = head.split(/[,\/~]/)[0];
    const forms = [...words, whole.replace(/[()]/g, ''), whole.replace(/\([^)]*\)/g, '')]
      .map((f) => mid(lemmaKey(f))).filter(Boolean);
    return forms.some((k) => k === lk || (k.length >= 4 && lk.includes(k)) ||
      (lk.length >= 4 && k.length >= 4 && _dist(k, lk) <= (lk.length >= 6 ? 2 : 1)));
  }

  // LSJ entries are matched to Strong's numbers by spelling, and accents tell
  // homographs apart: φῶς "light" vs φώς "man", ἔλεος "mercy" vs ἐλεός
  // "kitchen table", αἰών vs ἀϊών "shore". Normalise LSJ's conventions (length
  // marks, hyphens, ρρ/ῤῥ, diaeresis, iota subscript, grave→acute, *), then
  // require the same letters, breathings and accents.
  function _lsjForm(w) {
    return String(w || '').normalize('NFD')
      .replace(/[\u0304\u0306\u0308\u0345\-‐*\[\]]/g, '')
      .replace(/\u0300/g, '\u0301')
      .replace(/ρ\u0313ρ\u0314|ρ\u0314ρ|ρρ\u0314|ρ\u0313ρ/g, 'ρρ')
      .normalize('NFC').toLowerCase().replace(/ς/g, 'σ');
  }
  function lsjHeadwordMatches(lsj, lemma) {
    const toks = String(lsj || '').replace(/^\s*\*\s*/, '').split(/[\s,]+/).filter(Boolean);
    if (!toks.length || !lemma) return true;
    const lk = _lsjForm(lemma);
    return _lsjForm(toks[0]) === lk || (toks[1] && _lsjForm(toks[0] + toks[1]) === lk);
  }

  const api = { lsjHeadwordMatches, mmHeadwordMatches, buildLemmaIndex, strongsForLemma, lemmaKey, translitGreek, cleanSurface, STRONGS_GROUPS, canon, alignGreekToRows, bridgeToVersion, learnRenderings, learnedFor, bsbRenderings, bsbDirect, bsbFull, stem, tokenizeEnglish, isGrammar };
  root.RhemaAlign = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
