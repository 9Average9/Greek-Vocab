// Genealogy layout for the reader.
//
// In genealogy chapters, names become chips and the family structure is drawn
// around the verse text, so a family line reads at a glance without opening
// the Family Tree. Two looks:
//   chain — one row per link ("Abraham was the father of Isaac," / "Isaac the
//           father of Jacob,"), with a rail and dots like a timeline; a parent
//           with two or more children fans them out (Judah → Perez, Zerah).
//   list  — "The sons of X: A, B, C." stays a paragraph with the names as
//           chips, and a rail in the family's color, indented by generation.
//
// The words are never changed. The layout only cuts the verse text that is on
// screen into pieces and wraps names, and every piece is a slice of that exact
// text, so the verse reads word for word as the translation has it. Which names
// to look for comes from rhema-genealogy-layout.js (built by
// scripts/genealogy/build.js from the MSB text and the Hebrew name tags). For
// NIV/NKJV/NASB the names are found by a spelling-tolerant match; if a chain
// verse's names can't all be found in order, that verse shows as normal text.
//
// Data: window.RhemaGenLayout = { chapters: {"GEN 10": 1, …}, v: {"GEN 10:2": entry} }
//   list entry:  ['a', level, family, flags, name, name, …]
//   chain entry: ['b', family, flags, [rowNames…], [rowNames…], …]
//   family: -1 none (theme color) or 0-5; flags: 1 first verse of a family,
//   2 last verse of a family, 4 carries on the verse before (no new branch).

const GL_DATA_FILE = 'rhema-genealogy-layout.js';
// Chapters that have a layout (kept here so the data file only loads for them).
const GL_CHAPTERS = new Set([
  'GEN 4', 'GEN 5', 'GEN 10', 'GEN 11', 'GEN 22', 'GEN 25', 'GEN 35', 'GEN 36', 'GEN 46',
  'EXO 6', 'NUM 3', 'NUM 26', 'RUT 4',
  '1CH 1', '1CH 2', '1CH 3', '1CH 4', '1CH 5', '1CH 6', '1CH 7', '1CH 8', '1CH 9', '1CH 23', '1CH 24',
  'EZR 2', 'EZR 7', 'NEH 7', 'NEH 11', 'NEH 12', 'MAT 1', 'LUK 3'
]);

// Spelling-tolerant key for a name: "Meshech" and "Meshek", "Sabteca" and
// "Sabteka", "Tubal-cain" and "Tubal-Cain" all give the same key.
function glNameKey(s) {
  let k = String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  k = k.replace(/[’']s$/, '').replace(/[^a-z]/g, '');
  k = k.replace(/ph/g, 'f').replace(/ch/g, 'k').replace(/kh/g, 'k').replace(/c/g, 'k').replace(/q/g, 'k').replace(/z/g, 's');
  k = k.replace(/h/g, '').replace(/(.)\1+/g, '$1');
  return k;
}
function glSkeleton(key) { return key.charAt(0) + key.slice(1).replace(/[aeiouy]/g, ''); }

// Words in the text: [{ s: start, e: end, w: word }]. Possessive ’s is left
// outside the word so only the name itself becomes a chip.
function glWords(text) {
  const out = [];
  const re = /[A-Za-zÀ-ɏ][A-Za-zÀ-ɏ’'-]*/g;
  let m;
  while ((m = re.exec(text))) {
    let w = m[0], e = m.index + w.length;
    const poss = w.match(/[’']s$/);
    if (poss) { w = w.slice(0, -2); e -= 2; }
    w = w.replace(/[-’']+$/, ''); e = m.index + w.length;
    if (w) out.push({ s: m.index, e, w });
  }
  return out;
}

// Does this word of the text spell the name? exact: same spelling (MSB);
// otherwise the spelling-tolerant key, or the same consonants (Machir/Makir).
function glNameMatches(word, name, exact) {
  if (exact) return word === name;
  const k = glNameKey(word), key = glNameKey(name);
  return k === key || (k.length > 3 && key.length > 3 && glSkeleton(k) === glSkeleton(key) && Math.abs(k.length - key.length) <= 2);
}
// Every place a one-word name appears in the text.
function glNameSpans(text, name, exact) {
  if (String(name).includes(' ')) return [];
  return glWords(text).filter(w => /^[A-ZÀ-ɏ]/.test(w.w) && glNameMatches(w.w, name, exact)).map(w => ({ s: w.s, e: w.e }));
}

// Find each name, in order, in the text. exact: true (MSB/BSB) needs the same
// spelling; otherwise the spelling-tolerant key decides. Returns an array of
// {s, e} (null where a name was not found).
function glFindNames(text, names, exact) {
  const words = glWords(text);
  const found = [];
  let wi = 0;
  for (const name of names) {
    const parts = String(name).split(' ');
    let hit = null;
    for (let i = wi; i < words.length; i++) {
      const first = words[i].w;
      if (!/^[A-ZÀ-ɏ]/.test(first)) continue;
      if (parts.length > 1) {
        const seq = words.slice(i, i + parts.length);
        if (seq.length === parts.length && seq.map(x => x.w).join(' ') === name) { hit = { s: seq[0].s, e: seq[seq.length - 1].e }; wi = i + parts.length; break; }
        continue;
      }
      if (glNameMatches(first, name, exact)) { hit = { s: words[i].s, e: words[i].e }; wi = i + 1; break; }
    }
    found.push(hit);
  }
  return found;
}

function glEsc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function glChip(t) { return `<span class="gl-n">${glEsc(t)}</span>`; }
// Text with chips around the given spans (all within [from, to)).
function glPiece(text, from, to, spans) {
  let html = '', cur = from;
  for (const sp of spans) {
    if (!sp || sp.s < from || sp.e > to) continue;
    html += glEsc(text.slice(cur, sp.s)) + glChip(text.slice(sp.s, sp.e));
    cur = sp.e;
  }
  return html + glEsc(text.slice(cur, to));
}

// Where a chain row begins: just after the last , ; : . before its first name
// (so "and Jacob the father of Judah" keeps its "and"), else right after the
// previous row's last name.
function glRowCut(text, prevEnd, anchorStart) {
  const gap = text.slice(prevEnd, anchorStart);
  const m = gap.match(/^[\s\S]*[,;:.](\s*)/);
  return m ? prevEnd + m[0].length : prevEnd;
}

function glFamAttr(fam, flags) {
  let c = fam >= 0 ? ` gl-f${fam}` : '';
  if (flags & 1) c += ' gl-start';
  if (flags & 2) c += ' gl-end';
  if (flags & 4) c += ' gl-cont';
  return c;
}

// Build the layout HTML for one verse, or null to leave it as normal text.
function glVerseHtml(entry, text, exact) {
  if (!entry || !text) return null;
  if (entry[0] === 'a') {
    const [, lvl, fam, flags, ...names] = entry;
    const spans = glFindNames(text, names, exact);
    // Another translation may give the names in a different order ("the days
    // of Adam after he fathered Seth" for "after he had fathered Seth, Adam
    // lived"): look for any still missing anywhere in the verse.
    if (!exact && spans.some(sp => !sp)) {
      const used = spans.filter(Boolean);
      names.forEach((n, i) => {
        if (spans[i]) return;
        const free = glNameSpans(text, n, false).find(c => !used.some(u => c.s < u.e && u.s < c.e));
        if (free) { spans[i] = free; used.push(free); }
      });
      spans.sort((a, b) => (a ? a.s : Infinity) - (b ? b.s : Infinity));
    }
    return `<span class="gl gl-a gl-l${lvl}${glFamAttr(fam, flags)}">${glPiece(text, 0, text.length, spans)}</span>`;
  }
  if (entry[0] === 'b') {
    const [, fam, flags, ...rows0] = entry;
    const spans0 = glFindNames(text, rows0.flat(), exact);
    // A row starts at its first name. If another translation words a link so
    // that name can't be found ("Ram" / "Arni"), that row joins the one above
    // it; its other names still become chips where found.
    let rows = [], k = 0;
    for (const r of rows0) {
      const rs = spans0.slice(k, k + r.length);
      k += r.length;
      if (rs[0] || !rows.length) rows.push(rs);
      else rows[rows.length - 1].push(...rs);
    }
    rows = rows.map(r => r.filter(Boolean)).filter(r => r.length);
    if (!rows.length || (!exact && rows.length < Math.ceil(rows0.length / 2))) return null;
    if (exact && spans0.some(sp => !sp)) return null;
    const cuts = [0];
    for (let r = 1; r < rows.length; r++) cuts.push(glRowCut(text, rows[r - 1][rows[r - 1].length - 1].e, rows[r][0].s));
    cuts.push(text.length);
    let html = '';
    for (let r = 0; r < rows.length; r++) html += glRowHtml(text, cuts[r], cuts[r + 1], rows[r]);
    return `<span class="gl gl-b${glFamAttr(fam, flags)}">${html}</span>`;
  }
  return null;
}

// One chain row. A parent with two or more children joined by "and" / commas
// ("Judah was the father of Perez and Zerah by Tamar") fans the children out.
function glRowHtml(text, from, to, rs) {
  if (rs.length >= 3) {
    const lead = text.slice(rs[0].e, rs[1].s);
    // The children that are joined by "and" / commas, from the first one on.
    let n = 1;
    while (n < rs.length - 1 && /^\s*(,|,?\s*and)\s*$/.test(text.slice(rs[n].e, rs[n + 1].s))) n++;
    const kids = rs.slice(1, n + 1);
    if (kids.length >= 2 && /father of|fathered|begot|became the father/i.test(lead)) {
      let html = `<span class="gl-row gl-fan-row"><span class="gl-lead">${glPiece(text, from, kids[0].s, [rs[0]])}</span><span class="gl-fan">`;
      kids.forEach((kid, i) => {
        const start = i === 0 ? kid.s : kids[i - 1].e;
        const last = i === kids.length - 1;
        // The last child carries the rest of the row ("by Tamar,").
        html += `<span class="gl-kid">${glPiece(text, start, last ? to : kid.e, last ? rs.slice(n) : [kid])}</span>`;
      });
      return html + '</span></span>';
    }
  }
  return `<span class="gl-row">${glPiece(text, from, to, rs)}</span>`;
}

// ── Reader hook ──────────────────────────────────────────────────────────────
let _glLoadStarted = false;
function _glData() { return window.RhemaGenLayout || null; }
function _glEnsureLoaded() {
  if (_glData() || _glLoadStarted || typeof _rhemaLoadDataFile !== 'function') return;
  _glLoadStarted = true;
  _rhemaLoadDataFile(GL_DATA_FILE).then(() => {
    // Redraw the open chapter in place now that the layout has arrived.
    if (!_glData() || typeof renderRhemaVerse !== 'function') return;
    if (typeof _rhemaBook === 'undefined' || !GL_CHAPTERS.has(`${_rhemaBook} ${_rhemaChapter}`)) return;
    if (typeof _rhemaHoldScroll === 'function') _rhemaHoldScroll();
    renderRhemaVerse();
  }).catch(() => { _glLoadStarted = false; });
}
// Called from _renderRhemaEnglishText: the layout HTML for this verse, or null.
function glReaderVerseHtml(text, book, chapter, verse) {
  if (!GL_CHAPTERS.has(`${book} ${chapter}`)) return null;
  const data = _glData();
  if (!data) { _glEnsureLoaded(); return null; }
  const entry = data.v[`${book} ${chapter}:${verse}`];
  if (!entry) return null;
  // The layout data is spelled as the MSB has it; other versions use the
  // spelling-tolerant match.
  const exact = typeof _rhemaReaderVersion === 'function' && _rhemaReaderVersion() === 'MSB';
  try { return glVerseHtml(entry, text, exact); } catch (e) { return null; }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { glNameKey, glWords, glFindNames, glVerseHtml, glRowCut, GL_CHAPTERS };
}
