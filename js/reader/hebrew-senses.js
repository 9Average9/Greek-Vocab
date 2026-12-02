// Reader: which of a Hebrew word's meanings a verse uses ("Meaning here").
// Loaded just before app.js; see js/README.md. Pure functions, also run by
// scripts/build-hebrew-senses.js so the app and the build agree exactly.
//
// Each word study with two or more meanings carries `senseKeys`: one list of
// English keywords per meaning (prose.senseLabels order). The meaning in a verse
// is the one whose keywords appear in that verse's English for the word (a
// phrase counts 2, a word 1, forms of one word once). No match, or a tie
// between two meanings, means "not sure": nothing is shown.
//
// `around` (optional) is the English of the Hebrew words just before and after
// it, in Hebrew order: {before, after}. Only phrases look at it, and only when
// the phrase also covers part of this word's own English, so idioms that span
// two Hebrew words ("the face" + "of the earth", "a covenant" + "of salt") can
// be recognized. Single keywords only ever match the word's own English.

function _hebSenseStem(w) {
  w = String(w || '').toLowerCase().replace(/[’']s$/, '').replace(/[^a-z]/g, '');
  if (w.length <= 3) return w;
  w = w.replace(/ies$/, 'y').replace(/ied$/, 'y');
  if (w.length > 4) w = w.replace(/(ing|ed|es|s)$/, '');
  if (w.length > 3) w = w.replace(/e$/, '');
  if (/(.)\1$/.test(w) && w.length > 3) w = w.slice(0, -1); // planned → plan
  return w;
}

function _hebSenseTokens(text) {
  return String(text || '').toLowerCase().replace(/\[[^\]]*\]/g, ' ').replace(/[{}]/g, '')
    .split(/[^a-z’']+/).filter(Boolean).map(_hebSenseStem).filter(Boolean);
}

function _hebSensePlain(t) {
  return String(t || '').toLowerCase().replace(/\[[^\]]*\]/g, ' ').replace(/[^a-z’' ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

// Index of the meaning `english` signals, or -1 when unsure.
function hebSenseFor(senseKeys, english, around) {
  if (!Array.isArray(senseKeys) || senseKeys.length < 2 || !english) return -1;
  const own = _hebSensePlain(english);
  const pre = _hebSensePlain(around && around.before);
  const post = _hebSensePlain(around && around.after);
  // ' before own after ', with own's span marked so a phrase must touch it.
  const plain = ' ' + (pre ? pre + ' ' : '') + own + (post ? ' ' + post : '') + ' ';
  const ownFrom = 1 + (pre ? pre.length + 1 : 0), ownTo = ownFrom + own.length;
  const hasPhrase = key => {
    for (let at = plain.indexOf(' ' + key + ' '); at >= 0; at = plain.indexOf(' ' + key + ' ', at + 1)) {
      if (at + 1 < ownTo && at + 1 + key.length > ownFrom) return true;
    }
    return false;
  };
  const toks = new Set(_hebSenseTokens(english));
  let best = -1, bestScore = 0, tie = false;
  senseKeys.forEach((keys, i) => {
    let score = 0;
    const seen = new Set(); // "fall" and "falls" count once
    for (const k of keys || []) {
      // "well-fed" is the phrase "well fed"
      const key = String(k).toLowerCase().replace(/[-‐‑]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!key) continue;
      const id = key.includes(' ') ? key : _hebSenseStem(key);
      if (seen.has(id)) continue;
      seen.add(id);
      if (key.includes(' ')) { if (hasPhrase(key)) score += 2; }
      else if (toks.has(id)) score += 1;
    }
    if (score > bestScore) { best = i; bestScore = score; tie = false; }
    else if (score && score === bestScore) tie = true;
  });
  return bestScore && !tie ? best : -1;
}

// The `around` for word i of a verse's word-by-word rows ([english, …] per
// Hebrew word, in Hebrew order): the English of the two words either side.
function hebSenseAround(row, i) {
  const en = j => String((row && row[j] && row[j][0]) || '').replace(/\[[^\]]*\]\s*/g, '').replace(/[{}]/g, '').replace(/^-$/, '').trim();
  return { before: [en(i - 2), en(i - 1)].filter(Boolean).join(' '), after: [en(i + 1), en(i + 2)].filter(Boolean).join(' ') };
}
