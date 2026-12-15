// Genealogy layout for the reader.
//
// In genealogy chapters, names become chips and the family structure is drawn
// around the verse text, so a family line reads at a glance without opening
// the Family Tree. Two looks:
//   chain — one row per link ("Abraham was the father of Isaac," / "Isaac the
//           father of Jacob,"), with a rail and dots like a timeline; a parent
//           with two or more children fans them out (Judah → Perez, Zerah).
//   list  — "The sons of X: A, B, and C." sets the children out one per line
//           (two columns for many short names), branching off the parent;
//           the next generation's verse steps in with a hook.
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

// The lists in a list verse: "The sons of Japheth: Gomer, Magog, … and
// Tiras." gives the lead text, then one item per child ("Gomer, ", …,
// "and Tiras."), then any text after. Returns [{text:[a,b]} | {items:[[a,b]…]}]
// whose pieces join back into the exact verse, or null for no list.
const GL_LIST_WORDS = new Set(('and the of from clan clans son sons daughter daughters sister brother ' +
  'brothers sisters firstborn first second third fourth fifth sixth seventh eighth his her their in all a an ' +
  'two three four five six seven eight nine ten half granddaughter woman wife father mother ' +
  'heads head families family descendants chief chiefs then').split(' '));

function glListParts(text, spans) {
  const sp = spans.filter(Boolean).sort((a, b) => a.s - b.s);
  const chipIn = (a, b) => sp.some(s => s.s >= a && s.e <= b);
  const cands = [];
  // 1) "…: item, item, and item." — a colon list whose every item names someone.
  const starts = [];
  for (let i = text.indexOf(':'); i >= 0; i = text.indexOf(':', i + 1)) starts.push(i + 1);
  // A verse of "of Seraiah, Meraiah; of Jeremiah, Hananiah;" pairs has no colon.
  if (!starts.length && (text.match(/;/g) || []).length >= 1) starts.push(0);
  // A list carried on from the verse before ("the Hezronite clan from Hezron, and …").
  if (/^(?:and\s+)?the\s+[A-Z]/.test(text) && !starts.includes(0)) starts.unshift(0);
  for (const st of starts) {
    let a = st; while (text[a] === ' ') a++;
    const stop = text.slice(a).search(/\.(?:\s|$)|:/);
    // A list that runs into another colon is that colon's lead, not a list.
    if (stop >= 0 && text[a + stop] === ':') continue;
    const b = stop < 0 ? text.length : a + stop + 1;
    const seg = text.slice(a, b);
    const cuts = [a];
    // Semicolons, when there are any, separate the items (each may hold a comma).
    const re = /;/.test(seg.replace(/;\s*$/, '')) ? /;\s+/g : /[,;]\s+(?!(?:a|an|who|which|whose)\b|the\s+[a-z])|\s+and\s+(?=[A-Z])/g; let m;
    while ((m = re.exec(seg))) {
      // Never inside an aside in brackets.
      const open = seg.slice(0, m.index);
      if ((open.match(/\(/g) || []).length > (open.match(/\)/g) || []).length) continue;
      const at = a + m.index + (m[0].trimStart().startsWith('and') ? m[0].search(/and/) : m[0].length);
      if (at > cuts[cuts.length - 1]) cuts.push(at);
    }
    cuts.push(b);
    let items = [];
    for (let k = 0; k < cuts.length - 1; k++) items.push([cuts[k], cuts[k + 1]]);
    // The list ends at the first item that is more than a name ("but Er and
    // Onan died in the land of Canaan").
    // ("and by Timna, Amalek": Timna is the mother; "Reuben, Jacob’s firstborn":
    // one man.)
    const wordy = ([x, y]) => {
      const raw = text.slice(x, y);
      if (/^\s*(?:but|(?:and\s+)?by)\b/.test(raw) || /^[^,;]*[’']s\s/.test(raw)) return true;
      let t = raw;
      sp.forEach(s => { if (s.s >= x && s.e <= y) t = t.replace(text.slice(s.s, s.e), ''); });
      // An aside in brackets is part of its item ("and Shemed (who built Ono …)").
      t = t.replace(/\([^)]*\)/g, ' ');
      // "Jeriah was the first, Amariah the second, …" counts its sons.
      t = t.replace(/\bwas (?:the |his )?(?:firstborn|first|second|third|fourth|fifth)\b/, ' ');
      if (/\b(?:died|was|were|had|has|lived|became|bore|is|are)\b/.test(t) || t.replace(/[\s,;.]/g, '').length > 32) return true;
      // Only the words a list of names is made of ("and the Gileadite clan
      // from Gilead", "Shemuel, the heads of their families"): anything else is a
      // sentence ("hear my voice", "took wives for themselves").
      const words = (t.match(/[A-Za-z’']+/g) || []).filter(w => /^[a-z]/.test(w));
      return words.some(w => !GL_LIST_WORDS.has(w));
    };
    const firstWordy = items.findIndex(wordy);
    // …but a last item that is a sentence ("and Aaron’s sons were to camp")
    // makes the names its subject, not a list.
    if (firstWordy >= 0 && /^\s*and\s+(?!by\b)/.test(text.slice(...items[firstWordy]))) continue;
    if (firstWordy >= 0) items = items.slice(0, firstWordy);
    const bEnd = items.length ? items[items.length - 1][1] : b;
    if (items.length >= 2 && items.every(([x, y]) => chipIn(x, y)) && items.every(([x, y]) => y - x < 70)) cands.push({ a, b: bEnd, items, sep: true });
  }
  // 2) a run of names joined by commas / "and" (3 or more, or 2 after a colon).
  let run = [];
  const flush = () => {
    if (run.length >= 2) {
      const a = run[0].s, before = text.slice(0, a);
      const after = text.slice(run[run.length - 1].e);
      // Only a list that stands on its own: it ends the clause ("…, and Hur."
      // / "… were the sons of Elpaal"), not one inside a sentence.
      const standsAlone = /^(?:\s*\([^)]*\))?\s*(?:[.;:,—–]|$|were\b|was\b)/.test(after);
      // …and is introduced as a list: after a colon, "were", "of", "bore him", "then"…
      const introduced = !before.trim() || /(?:[:.;—–]|\b(?:were|was|of|bore(?: to)?(?: him)?|birth to|mother of|then|named|by|sons|are))\s*(?:the\s+)?$/.test(before);
      if (standsAlone && introduced && (run.length >= 3 || /:\s*$/.test(before))) {
        const items = [];
        run.forEach((k, i) => {
          const start = i === 0 ? a : items[i - 1][1];
          let end;
          if (i < run.length - 1) {
            const gap = text.slice(k.e, run[i + 1].s);
            const c = gap.match(/^[^,]*,\s*/);
            end = c ? k.e + c[0].length : k.e + gap.match(/^\s*/)[0].length;
          } else end = k.e + text.slice(k.e).match(/^[^\S\n]*[.;,:]?/)[0].length;
          // "the Kittites": the article stays with the name.
          items.push([start, end]);
        });
        let s0 = items[0][0];
        const art = text.slice(0, s0).match(/(?:\band\s+)?\bthe\s+$/);
        if (art) { s0 -= art[0].length; items[0][0] = s0; }
        cands.push({ a: s0, b: items[items.length - 1][1], items });
      }
    }
    run = [];
  };
  for (const s of sp) {
    if (!run.length) { run = [s]; continue; }
    const gap = text.slice(run[run.length - 1].e, s.s);
    if (/^(?:\s*\([^)]*\))?(?:,\s*|,?\s+and\s+)(?:of\s+)?(?:the\s+)?$/.test(gap)) run.push(s);
    // "Reuben the firstborn of Jacob": one item, so Jacob is not a list member.
    else if (run.length === 1 && /^\s+(?:the\s+)?(?:firstborn|son|daughter|wife|brother|sister)\s+of\s+$/.test(gap)) { run[0] = { s: run[0].s, e: s.e, joined: true }; }
    else { flush(); run = [s]; }
  }
  flush();
  // Keep non-overlapping lists, colon lists first.
  cands.sort((x, y) => x.a - y.a);
  const chosen = [];
  for (const c of cands) {
    const clash = chosen.findIndex(o => c.a < o.b && o.a < c.b);
    if (clash < 0) chosen.push(c);
    else if (!chosen[clash].sep && (c.sep || c.items.length > chosen[clash].items.length)) chosen[clash] = c;
  }
  chosen.sort((x, y) => x.a - y.a);
  if (!chosen.length) return null;
  const parts = []; let cur = 0;
  for (const c of chosen) {
    if (c.a > cur) parts.push({ text: [cur, c.a] });
    parts.push({ items: c.items });
    cur = c.b;
  }
  if (cur < text.length) parts.push({ text: [cur, text.length] });
  let at = 0;
  for (const p of parts) for (const [a, b] of (p.text ? [p.text] : p.items)) { if (a !== at) return null; at = b; }
  return at === text.length ? parts : null;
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
    const cls = `gl gl-a gl-l${lvl}${glFamAttr(fam, flags)}`;
    const parts = glListParts(text, spans);
    if (!parts) return `<span class="${cls}">${glPiece(text, 0, text.length, spans)}</span>`;
    let html = '';
    for (const p of parts) {
      if (p.text) { html += `<span class="gl-text">${glPiece(text, p.text[0], p.text[1], spans)}</span>`; continue; }
      // Two columns when there are many children and every name is short.
      const cols = p.items.length > 5 && p.items.every(([a, b]) => b - a <= 16);
      html += `<span class="gl-list${cols ? ' gl-cols' : ''}">` +
        p.items.map(([a, b]) => `<span class="gl-item">${glPiece(text, a, b, spans)}</span>`).join('') + '</span>';
    }
    return `<span class="${cls}">${html}</span>`;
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
  module.exports = { glNameKey, glWords, glFindNames, glListParts, glVerseHtml, glRowCut, GL_CHAPTERS };
}
