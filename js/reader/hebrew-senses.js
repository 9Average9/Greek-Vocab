// Reader: which of a Hebrew word's meanings a verse uses ("Meaning here").
// Loaded just before app.js; see js/README.md. Pure functions, also run by
// scripts/build-hebrew-senses.js so the app and the build agree exactly.
//
// Each word study with two or more meanings carries `senseKeys`: one list of
// English keywords per meaning (prose.senseLabels order). The meaning in a verse
// is the one whose keywords appear in that verse's English for the word. No
// match, or a match for two meanings, means "not sure": nothing is shown.

const HEB_SENSE_STOP = new Set(('a an and the to of in on at by for from with into upon unto as so that this these those it its ' +
  'he him his she her they them their we us our i me my you your who whom which what will would shall should may might ' +
  'can could do does did be is am are was were been being have has had not no nor or but if then there here also all ' +
  'let made make')
  .split(' '));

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
    .split(/[^a-z’']+/).filter(t => t && !HEB_SENSE_STOP.has(t)).map(_hebSenseStem).filter(Boolean);
}

// Index of the meaning `english` signals, or -1 when unsure.
function hebSenseFor(senseKeys, english) {
  if (!Array.isArray(senseKeys) || senseKeys.length < 2 || !english) return -1;
  const plain = ' ' + String(english).toLowerCase().replace(/\[[^\]]*\]/g, ' ').replace(/[^a-z’' ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const toks = new Set(_hebSenseTokens(english));
  let best = -1, bestScore = 0, tie = false;
  senseKeys.forEach((keys, i) => {
    let score = 0;
    for (const k of keys || []) {
      const key = String(k).toLowerCase().trim();
      if (!key) continue;
      if (key.includes(' ')) { if (plain.includes(' ' + key + ' ')) score += 2; }
      else if (toks.has(_hebSenseStem(key))) score += 1;
    }
    if (score > bestScore) { best = i; bestScore = score; tie = false; }
    else if (score && score === bestScore) tie = true;
  });
  return bestScore && !tie ? best : -1;
}
