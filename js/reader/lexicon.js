// Reader: Septuagint words without Strong's numbers, the deep lexicon and the Definition tab's answer-first block.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Septuagint words with no Strong's number ────────────────────────────────
// Strong's numbers (what the Greek dictionaries here are keyed to) only cover
// New Testament words, so about 1 Septuagint word in 15 (names, and words the
// NT never uses) has none. data/lxx-words/<BOOK>.json gives each such word its
// dictionary form and a short gloss (CenterBLC LXX) and the Hebrew word it
// translates there (MACULA Hebrew's alignment of the Hebrew with the LXX).
// Built by scripts/build-lxx-words.py.
const RHEMA_LXX_WORDS_VERSION = '3.0.592';
const _rhemaLxxWordsData = new Map();   // book -> data
const _rhemaLxxWordsLoading = new Map(); // book -> Promise
function _rhemaLoadLxxWords(book) {
  if (_rhemaLxxWordsData.has(book)) return Promise.resolve(_rhemaLxxWordsData.get(book));
  let p = _rhemaLxxWordsLoading.get(book);
  if (!p) {
    p = fetch(`data/lxx-words/${encodeURIComponent(book)}.json?v=${RHEMA_LXX_WORDS_VERSION}`)
      .then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then(d => { _rhemaLxxWordsLoading.delete(book); if (d) _rhemaLxxWordsData.set(book, d); return d; });
    _rhemaLxxWordsLoading.set(book, p);
  }
  return p;
}
// The entry for one word (book, Septuagint chapter:verse, word index), once loaded.
function _rhemaLxxWordSync(book, oc, ov, idx) {
  const d = _rhemaLxxWordsData.get(book);
  const rec = d?.w?.[`${oc}:${ov}`]?.[String(idx)];
  if (!rec) return null;
  const [lemma, heb, hebHere, how] = rec;
  const [gloss, pos, count] = d.lemmas?.[lemma] || ['', '', 0];
  const h = heb ? d.heb?.[heb] : null;
  return { lemma, gloss, pos, count, heb: heb || '', hebHere: hebHere || '', byHand: how === 'hand', hebLemma: h?.[0] || '', hebTranslit: h?.[1] || '', hebUsual: h?.[2] || '',
    name: /^\p{Lu}/u.test(lemma) };
}
function _rhemaIsLxxOnly(word, layer) { return layer === 'lxx' && Array.isArray(word) && !word[1]; }
function _rhemaLxxOnlyHtml(e, ctx) {
  const esc = _escapeRhemaAttr;
  if (!e) return `<div class="ws"><p class="ws-note">This Septuagint word has no entry in the word data yet.</p></div>`;
  const where = ctx ? `${_rhemaBookName(ctx.book)} ${ctx.chapter}:${ctx.verse}` : '';
  const gloss = String(e.gloss || '').replace(/\s*;\s*/g, '; ');
  const heb = e.heb ? `
    <section class="ws-card rhema-lxxonly-heb">
      <div class="ws-answer-k">The Hebrew behind it${e.hebHere ? ' here' : ''}</div>
      <button type="button" class="rhw-lxx-chip rhema-lxxonly-chip" onclick="rhemaOpenHebrewFromLxx('${esc(e.heb)}')">
        <b class="rhema-hebrew-text" lang="he" dir="rtl">${esc(e.hebLemma)}</b>
        <small>${e.hebHere ? `“${esc(e.hebHere)}” · ` : (e.hebUsual ? `“${esc(e.hebUsual)}” · ` : '')}H${esc(e.heb)}</small>
      </button>
      <p class="ws-note">${e.byHand
        ? 'The source data tags this word as ἄρτος “bread”, but the Hebrew at this spot is מַשָּׂא “load, what is carried”, so Rhēma lists it separately. Tap to study the Hebrew word.'
        : e.hebHere
        ? 'From MACULA Hebrew’s word-by-word alignment of the Hebrew text with the Septuagint. Tap to study the Hebrew word.'
        : 'This spot isn’t aligned word by word, so this is the Hebrew word it usually translates (MACULA Hebrew). Tap to study it.'}</p>
    </section>` : '';
  const stats = [`${Number(e.count || 1).toLocaleString()}× in the Septuagint`, 'Not in the New Testament'];
  return `<div class="ws rhema-lxxonly">
    <div class="ws-hero">
      <div class="ws-hero-top"><span class="ws-lemma">${esc(e.lemma)}</span><span class="ws-g">LXX only</span></div>
      ${gloss ? `<div class="ws-answer"><span class="ws-answer-k">${e.name ? 'Name' : (where ? `In ${esc(where)}` : 'Meaning')}</span><strong>${esc(gloss)}</strong></div>` : ''}
      <div class="ws-glance">${stats.map(x => `<span>${esc(x)}</span>`).join('')}</div>
    </div>
    ${heb}
    <section class="ws-card">
      <div class="ws-answer-k">Why there’s less here</div>
      <p class="ws-note">The Greek dictionaries in Rhēma are keyed to Strong’s numbers, which only cover words used in the New Testament. ${e.name ? 'This name' : 'This word'} appears only in the Septuagint, so it has no number. Its dictionary form and short gloss come from the CenterBLC Septuagint data (Rahlfs 1935, the text shown here).</p>
    </section>
  </div>`;
}
function renderRhemaLxxOnly() {
  const ctx = window._rhemaWordCtx;
  if (!ctx) return '';
  const id = `rhemaLxxOnly-${Date.now()}`;
  const now = _rhemaLxxWordSync(ctx.book, ctx.chapter, ctx.verse, ctx.idx);
  if (now) return _rhemaLxxOnlyHtml(now, ctx);
  _rhemaLoadLxxWords(ctx.book).then(() => {
    const el = document.getElementById(id);
    if (el) el.outerHTML = _rhemaLxxOnlyHtml(_rhemaLxxWordSync(ctx.book, ctx.chapter, ctx.verse, ctx.idx), ctx);
  });
  return `<div id="${id}"><div class="ws-loading">Looking up this word…</div></div>`;
}
// Header: the dictionary form under the word, "LXX only" in place of a number.
function _rhemaFillLxxOnlyHeader(ctx) {
  const set = () => {
    if (window._rhemaWordCtx !== ctx) return;
    const e = _rhemaLxxWordSync(ctx.book, ctx.chapter, ctx.verse, ctx.idx);
    const el = document.getElementById('rhemaSheetLemma');
    if (el && e) el.textContent = e.gloss && e.name ? `${e.lemma}  (${String(e.gloss).split(';')[0]})` : e.lemma;
  };
  const st = document.getElementById('rhemaSheetStrongs');
  if (st) st.textContent = 'LXX only';
  _rhemaLoadLxxWords(ctx.book).then(set);
}
// Occurrences of an LXX-only word: every place in this book, and the total.
function renderRhemaLxxOnlyOccurrences() {
  const ctx = window._rhemaWordCtx;
  const esc = _escapeRhemaAttr;
  const e = ctx && _rhemaLxxWordSync(ctx.book, ctx.chapter, ctx.verse, ctx.idx);
  const d = ctx && _rhemaLxxWordsData.get(ctx.book);
  if (!e || !d) return `<p style="opacity:.5;font-size:.85rem">No occurrence data found.</p>`;
  const refs = [];
  for (const [ref, ws] of Object.entries(d.w)) if (Object.values(ws).some(r => r[0] === e.lemma)) refs.push(ref);
  const vf = _rhemaVersificationFor(ctx.book, 'lxx');
  const rows = refs.map(r => {
    const eng = vf?.o2e?.get(r) || r;
    const [c, v] = String(eng).split(':');
    return `<button type="button" class="rhw-ref" onclick="rhemaHebStudyGo('${esc(`${ctx.book} ${c}:${v}`)}')">${esc(`${_rhemaBookName(ctx.book)} ${eng}`)}</button>`;
  });
  return `<div class="rhema-lxxonly-occ">
    <p class="rhema-occ-explain">${esc(e.lemma)} appears ${Number(e.count || refs.length).toLocaleString()}× in the Septuagint${refs.length ? `, ${refs.length} of them in ${esc(_rhemaBookName(ctx.book))}` : ''}. It isn’t in the New Testament.</p>
    <div class="rhw-refs">${rows.join('')}</div>
  </div>`;
}
// The Hebrew word behind an LXX-only word → its Hebrew study, with a way back.
async function rhemaOpenHebrewFromLxx(h) {
  try { await _rhemaLoadDataFile('rhema-hebrew-lexicon.js'); } catch {}
  const lx = window.RhemaHebrewLexicon?.[h];
  if (!lx) return;
  _rhemaHebReturn = { word: _rhemaActiveWord, layer: _rhemaActiveWordLayer, ctx: window._rhemaWordCtx ? { ...window._rhemaWordCtx } : null, sel: {
    surface: document.getElementById('rhemaSheetSurface')?.textContent || '',
    strongs: document.getElementById('rhemaSheetStrongs')?.textContent || '',
    lemma: document.getElementById('rhemaSheetLemma')?.textContent || '' } };
  window._rhemaWordCtx = null;
  _rhemaActiveWordLayer = 'hebrew';
  _rhemaActiveWord = [lx.lemma || '', String(h), '', ''];
  const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  set('rhemaSheetSurface', lx.lemma || ''); set('rhemaSheetStrongs', `H${h}`); set('rhemaSheetLemma', lx.pronounce || lx.translit || '');
  showRhemaTab('definition', _rhemaActiveWord);
  _rhemaBackBtn('arrow_back', `Back to ${_rhemaHebReturn.sel.surface || 'the Greek word'}`);
}

function renderRhemaDefinition(strongs, morph, layer = getCurrentOriginalLanguageLayer()) {
  if (layer === 'hebrew' && !strongs) {
    const prep = RHEMA_HEB_INSEP_PREP[_rhemaHebPrepCode(_rhemaActiveWord)];
    if (prep) return renderHebrewPrepDefinition(prep);
  }
  if (layer === 'hebrew') return renderHebrewDefinition(strongs);
  if (_rhemaIsLxxOnly(_rhemaActiveWord, layer) && !strongs) return renderRhemaLxxOnly();
  // Greek (NT + LXX): the full Word Study (rhema-word-study.js).
  if (typeof renderRhemaWordStudy === 'function') return renderRhemaWordStudy(strongs, morph, layer);
  const activeWord = _rhemaActiveWord && String(_rhemaActiveWord[1]) === String(strongs)
    ? _rhemaActiveWord
    : ['', strongs, morph || ''];
  const decision = _rhemaMeaningDecision(activeWord, { layer, book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse });
  const lex = decision.lex;
  if (!lex) return `<p style="opacity:.5;font-size:.85rem">${layer === 'hebrew' ? 'No Hebrew lexicon entry loaded yet.' : 'No definition found.'}</p>`;

  const sections = [];

  // Answer-first block: filled in asynchronously from the deep lexicon once
  // the word's shard arrives. Shows the measured sense for the verse being
  // read, so the reader gets the answer before the reference material.
  const answerId = `rhemaDeepAnswer-${strongs}-${++_deepAnswerSeq}`;
  sections.push(`<div class="rhema-deep-answer hidden" id="${answerId}"></div>`);
  setTimeout(() => _populateDeepAnswer(answerId, strongs, layer), 0);

  if (lex.lemma) {
    sections.push(`<div class="rhema-def-section">
      <div class="rhema-def-label">Root Word</div>
      <div class="rhema-def-text" style="font-size:1.1rem;font-weight:700">${lex.lemma}</div>
      ${lex.translit ? `<div class="rhema-def-text" style="opacity:.6;font-style:italic">${lex.translit}</div>` : ''}
    </div>`);
  }

  const _inflGloss = decision.inflectedGloss || decision.gloss || '';
  const summary = decision.summary || _rhemaDefinitionSummary(lex);
  const quickDefinition = decision.gloss || decision.definition || _inflGloss || '';
  if (quickDefinition) {
    // Source tags and the "why" walkthrough stay one tap away instead of
    // crowding the panel — the data is intact, the surface is calm.
    const whyContent = `${_rhemaSourceConfidenceHtml({ ...lex, strongs }, summary)}${_rhemaMeaningEvidenceHtml(decision)}${_rhemaWhyDefinitionHtml({ lex, morph, quickDefinition, summary, inflectedGloss: _inflGloss })}`;
    sections.push(`<div class="rhema-def-section rhema-def-quick">
      <div class="rhema-def-label">Quick Definition</div>
      <div class="rhema-def-quick-text"><strong>${_escapeRhemaAttr(quickDefinition)}</strong></div>
      ${_inflGloss && _inflGloss !== quickDefinition ? `<div class="rhema-current-form-gloss">This form: <strong>${_escapeRhemaAttr(_inflGloss)}</strong></div>` : ''}
      ${whyContent.trim() ? `<button type="button" class="rhema-why-toggle" onclick="this.nextElementSibling.classList.toggle('hidden');this.classList.toggle('open')">
        <span>Why this definition?</span><span class="material-symbols-outlined rhema-deep-why-arrow">expand_more</span>
      </button>
      <div class="rhema-why-wrap hidden">${whyContent}</div>` : ''}
      <button class="rhema-range-btn" onclick="toggleRhemaRangeMeaning('${_escapeRhemaAttr(strongs)}','${_escapeRhemaAttr(layer)}')">
        <span class="material-symbols-outlined">travel_explore</span>
        <span>Range of Meaning</span>
      </button>
      <div class="rhema-range-panel hidden" id="rhemaRangePanel-${_escapeRhemaAttr(strongs)}"></div>
    </div>`);
  }

  // Reference lexica are depth, not the answer — they live behind one
  // expander so the panel leads with what the reader actually asked for.
  const refSections = [];

  if (lex.abbott_smith && _rhemaAbbottMatchesLex(lex)) {
    refSections.push(`<div class="rhema-def-section">
      <div class="rhema-def-label">Abbott-Smith Lexicon</div>
      <div class="rhema-def-text rhema-def-abbott">${lex.abbott_smith}</div>
    </div>`);
  }

  const moultonMilligan = lex.moulton_milligan || (window.RhemaMoultonMilligan || {})[strongs] || '';
  if (moultonMilligan) {
    refSections.push(`<div class="rhema-def-section">
      <div class="rhema-def-label">Moulton-Milligan Lexicon</div>
      <div class="rhema-def-text rhema-def-mm">${moultonMilligan}</div>
    </div>`);
  }

  if (lex.extended || lex.brief) {
    refSections.push(`<div class="rhema-def-section">
      <div class="rhema-def-label">Dodson Lexicon</div>
      <div class="rhema-def-text">${lex.extended || lex.brief}</div>
    </div>`);
  }

  if (lex.strongs_def) {
    refSections.push(`<div class="rhema-def-section">
      <div class="rhema-def-label">Strong's Definition</div>
      <div class="rhema-def-text">${lex.strongs_def}</div>
      ${lex.kjv_def ? `<div class="rhema-def-english">Glosses: ${lex.kjv_def}</div>` : ''}
    </div>`);
  }

  if (lex.deriv) {
    refSections.push(`<div class="rhema-def-section">
      <div class="rhema-def-label">Etymology</div>
      <div class="rhema-def-text" style="opacity:.7">${lex.deriv}</div>
    </div>`);
  }

  if (refSections.length) {
    const names = [];
    if (lex.abbott_smith && _rhemaAbbottMatchesLex(lex)) names.push('Abbott-Smith');
    if (moultonMilligan) names.push('Moulton-Milligan');
    if (lex.extended || lex.brief) names.push('Dodson');
    if (lex.strongs_def) names.push("Strong's");
    sections.push(`<button type="button" class="rhema-deep-lexica-btn" onclick="this.nextElementSibling.classList.toggle('hidden');this.classList.toggle('open')">
      <span class="material-symbols-outlined">menu_book</span>
      <span>Full lexicon entries${names.length ? ` · ${names.join(', ')}` : ''}</span>
      <span class="material-symbols-outlined rhema-deep-why-arrow">expand_more</span>
    </button>
    <div class="rhema-deep-lexica hidden">${refSections.join('<div class="rhema-def-sep"></div>')}</div>`);
  }

  return sections.join('<div class="rhema-def-sep"></div>') || `<p style="opacity:.5;font-size:.85rem">No definition found.</p>`;
}

function _rhemaSemanticRangePartsClean(lex = {}) {
  const cleanRangePart = part => _rhemaCleanGlossFragment(part)
    .replace(/^[\s.:;-]+|[\s.:;-]+$/g, '')
    .trim();
  const text = [
    lex.brief,
    lex.extended,
    lex.kjv_def,
    lex.strongs_def
  ].map(rhemaPlainDefinitionText).filter(Boolean).join('; ');
  return [...new Set(text
    .replace(/^--\s*/, '')
    .split(/[,;]|\bor\b|\band\b/i)
    .map(cleanRangePart)
    .filter(part => part.length > 2 && part.length < 52 && !/^(?:x|or|and|the|to)$/i.test(part))
  )].slice(0, 12);
}

function _rhemaRegexEscape(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Irregular English inflections so a gloss like "speak" still highlights
// "spoke"/"spoken" in the verse text. Regular -s/-ed/-ing forms are generated.
const _RHEMA_IRREGULAR_ENGLISH_FORMS = {
  arise: ['arose', 'arisen'], bear: ['bore', 'borne', 'born'], begin: ['began', 'begun'],
  bind: ['bound'], blow: ['blew', 'blown'], break: ['broke', 'broken'], bring: ['brought'],
  build: ['built'], buy: ['bought'], cast: ['cast'], catch: ['caught'], child: ['children'],
  choose: ['chose', 'chosen'], come: ['came'], cut: ['cut'], die: ['died', 'dying'],
  draw: ['drew', 'drawn'], drink: ['drank', 'drunk'], drive: ['drove', 'driven'],
  dwell: ['dwelt', 'dwelled'], eat: ['ate', 'eaten'], fall: ['fell', 'fallen'],
  feed: ['fed'], feel: ['felt'], fight: ['fought'], find: ['found'], flee: ['fled'],
  fly: ['flew', 'flown'], foot: ['feet'], forgive: ['forgave', 'forgiven'],
  forsake: ['forsook', 'forsaken'], get: ['got', 'gotten'], give: ['gave', 'given'],
  go: ['went', 'gone', 'goes', 'going'], grow: ['grew', 'grown'],
  have: ['had', 'has', 'having'], hear: ['heard'], hide: ['hid', 'hidden'], hold: ['held'],
  keep: ['kept'], know: ['knew', 'known'], lay: ['laid'], lead: ['led'], leave: ['left'],
  let: ['let'], lie: ['lay', 'lain', 'lying'], light: ['lit'], make: ['made'], man: ['men'],
  mean: ['meant'], meet: ['met'], pay: ['paid'], put: ['put'], rise: ['rose', 'risen'],
  run: ['ran', 'running'], say: ['said'], see: ['saw', 'seen'], seek: ['sought'],
  sell: ['sold'], send: ['sent'], set: ['set'], shake: ['shook', 'shaken'],
  shine: ['shone'], show: ['showed', 'shown'], shut: ['shut'], sing: ['sang', 'sung'],
  sit: ['sat', 'sitting'], slay: ['slew', 'slain'], sleep: ['slept'],
  speak: ['spoke', 'spoken'], spring: ['sprang', 'sprung'], stand: ['stood'],
  steal: ['stole', 'stolen'], strike: ['struck'], swear: ['swore', 'sworn'],
  take: ['took', 'taken'], teach: ['taught'], tear: ['tore', 'torn'], tell: ['told'],
  think: ['thought'], throw: ['threw', 'thrown'], understand: ['understood'],
  wear: ['wore', 'worn'], weep: ['wept'], win: ['won'], woman: ['women'],
  write: ['wrote', 'written']
};

// Function words and lexicographer jargon that should never be highlighted on
// their own when pulled out of a multi-word gloss phrase.
const _RHEMA_GLOSS_STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'into', 'unto', 'upon',
  'have', 'has', 'had', 'been', 'being', 'was', 'were', 'are', 'will', 'shall',
  'would', 'should', 'could', 'may', 'might', 'must', 'his', 'her', 'him', 'she',
  'they', 'them', 'their', 'there', 'then', 'than', 'these', 'those', 'some',
  'such', 'thus', 'very', 'much', 'more', 'most', 'also', 'even', 'only', 'any',
  'all', 'each', 'both', 'either', 'neither', 'one', 'who', 'whom', 'whose',
  'what', 'when', 'where', 'which', 'while', 'why', 'how', 'not', 'but', 'its',
  'our', 'your', 'out', 'own', 'off', 'etc', 'implication', 'specially',
  'especially', 'particularly', 'properly', 'literally', 'figuratively'
]);

function _rhemaEnglishWordForms(word) {
  const base = String(word || '').toLowerCase();
  const forms = new Set([base]);
  const irregular = _RHEMA_IRREGULAR_ENGLISH_FORMS[base];
  if (irregular) irregular.forEach(form => forms.add(form));
  if (base.length < 3) return [...forms];
  const endsConsonantY = /[^aeiou]y$/.test(base);
  const sibilant = /(?:s|x|z|ch|sh)$/.test(base);
  const doubled = /[^aeiou][aeiou]([^aeiouwxy])$/.exec(base);
  // Plural / third person singular
  if (endsConsonantY) forms.add(base.slice(0, -1) + 'ies');
  else if (/[^f]fe$/.test(base)) forms.add(base.slice(0, -2) + 'ves');
  else if (/[^f]f$/.test(base)) forms.add(base.slice(0, -1) + 'ves');
  if (!endsConsonantY) forms.add(base + (sibilant ? 'es' : 's'));
  // Present participle
  if (/ie$/.test(base)) forms.add(base.slice(0, -2) + 'ying');
  else if (/e$/.test(base) && !/ee$/.test(base)) forms.add(base.slice(0, -1) + 'ing');
  else forms.add(base + 'ing');
  if (doubled) forms.add(base + doubled[1] + 'ing');
  // Regular past — irregular verbs never take it (avoids "see" -> "seed")
  if (!irregular) {
    if (endsConsonantY) forms.add(base.slice(0, -1) + 'ied');
    else if (/e$/.test(base)) forms.add(base + 'd');
    else forms.add(base + 'ed');
    if (doubled) forms.add(base + doubled[1] + 'ed');
  }
  return [...forms];
}

// Words too ambiguous to highlight reliably as a full gloss: in a verse like
// "the king and the people", there is no way to know which "the"/"and" renders
// the Greek word, so highlighting one would mislead more than help.
const _RHEMA_UNHIGHLIGHTABLE_GLOSSES = new Set(['the', 'a', 'an', 'and', 'or', 'to', 'of', 'in', 'on', 'at', 'by', 'as', 'so']);

function _rhemaBuildTranslationMatchers(lex = {}) {
  const sources = [
    { text: _rhemaDefinitionSummary(lex).text, priority: 0 },
    { text: lex.brief, priority: 1 },
    { text: lex.extended, priority: 2 },
    { text: lex.kjv_def, priority: 3 },
    { text: lex.strongs_def, priority: 4 }
  ];
  const entries = new Map();
  const addEntry = (value, priority) => {
    const base = value.toLowerCase();
    const words = base.split(/\s+/).filter(Boolean);
    if (!words.length || words.length > 4) return;
    if (!words.every(word => /^[a-z][a-z'-]*$/.test(word))) return;
    if (words.length === 1 && (base.length < 3 || _RHEMA_UNHIGHLIGHTABLE_GLOSSES.has(base))) return;
    const existing = entries.get(base);
    if (!existing || existing.priority > priority) entries.set(base, { base, words, priority });
  };
  sources.forEach(({ text, priority }) => {
    _rhemaCleanGlossFragment(text)
      .split(/[,;]|\bor\b|\band\b/i)
      .map(part => part.replace(/^[\s.:;-]+|[\s.:;-]+$/g, '').replace(/\s+/g, ' ').trim())
      .filter(part => part && part.length < 48)
      .forEach(part => {
        const phrase = part.replace(/^(?:to|the|a|an)\s+/i, '').trim();
        if (!phrase) return;
        addEntry(phrase, priority);
        // Significant words inside a phrase are fallbacks, ranked after it
        if (/\s/.test(phrase)) {
          phrase.split(/\s+/)
            .map(word => word.replace(/^[^a-z']+|[^a-z']+$/gi, '').toLowerCase())
            .filter(word => word.length > 2 && !_RHEMA_GLOSS_STOPWORDS.has(word))
            .forEach(word => addEntry(word, priority + 5));
        }
      });
  });
  return [...entries.values()]
    .map(entry => {
      const wordPatterns = entry.words.map(word =>
        `(?:${_rhemaEnglishWordForms(word).sort((a, b) => b.length - a.length).map(_rhemaRegexEscape).join('|')})`
      );
      return {
        base: entry.base,
        priority: entry.priority,
        wordCount: entry.words.length,
        re: new RegExp(`\\b(${wordPatterns.join("[\\s,;:.'’-]+")})\\b`, 'i')
      };
    })
    .sort((a, b) =>
      b.wordCount - a.wordCount || a.priority - b.priority || b.base.length - a.base.length
    );
}

function _rhemaMatchEnglishTranslation(text = '', matchers = []) {
  const raw = String(text || '');
  if (!raw) return null;
  for (const matcher of matchers) {
    const match = raw.match(matcher.re);
    if (match?.[1]) {
      return {
        hit: match[1],
        start: match.index,
        end: match.index + match[1].length,
        base: matcher.base
      };
    }
  }
  return null;
}

function _rhemaEnglishWithTranslationHit(text = '', match = null) {
  const raw = String(text || '');
  if (!match?.hit || match.start < 0 || match.end <= match.start) return _escapeRhemaAttr(raw);
  return [
    _escapeRhemaAttr(raw.slice(0, match.start)),
    `<span class="rhema-range-english-hit">${_escapeRhemaAttr(raw.slice(match.start, match.end))}</span>`,
    _escapeRhemaAttr(raw.slice(match.end))
  ].join('');
}

function _rhemaTranslationRows(book, ch, v, matchers = []) {
  const active = _rhemaEnglishVersion();
  const versions = [...new Set([active, active === 'BSB' ? 'MSB' : 'BSB'])];
  const rows = [];
  versions.forEach(version => {
    const text = _rhemaEnglishText(book, ch, v, version);
    if (!text) return;
    const match = _rhemaMatchEnglishTranslation(text, matchers);
    const prev = rows[rows.length - 1];
    if (prev && prev.text === text) {
      prev.version += ' · ' + version;
      return;
    }
    rows.push({ version, text, hit: match?.hit || '', base: match?.base || '', match });
  });
  return rows;
}

function _rhemaRangeVerseHtml(words = [], strongs) {
  const target = String(strongs);
  return words.map(w =>
    String(w[1]) === target
      ? `<span class="rhema-range-hit">${_escapeRhemaAttr(w[0])}</span>`
      : _escapeRhemaAttr(w[0])
  ).join(' ');
}

function _rhemaRangeOccurrences(strongs, layer) {
  const text = _wlTextForLayer(layer);
  const target = String(strongs);
  const occurrences = [];
  for (const book of _wlBooksForLayer(layer)) {
    const bdata = text?.[book] || {};
    for (const ch of Object.keys(bdata).sort((a, b) => +a - +b)) {
      const verses = bdata[ch] || {};
      for (const v of Object.keys(verses).sort((a, b) => +a - +b)) {
        const words = verses[v] || [];
        if (words.some(w => String(w[1]) === target)) occurrences.push({ book, ch, v, words });
      }
    }
  }
  return occurrences;
}

function _rhemaRangeExamples(strongs, layer = getCurrentOriginalLanguageLayer(), max = 10) {
  const lex = getCurrentRhemaLexicon(layer)[strongs] || {};
  const matchers = _rhemaBuildTranslationMatchers(lex);
  const occurrences = _rhemaRangeOccurrences(strongs, layer);
  if (!occurrences.length) return [];

  // English matching is the expensive part, so for very common words only a
  // sample of occurrences is matched — spread evenly so examples still span
  // the whole corpus instead of clustering in Matthew.
  const scanCap = 120;
  let scanned = occurrences;
  if (occurrences.length > scanCap) {
    const step = occurrences.length / scanCap;
    scanned = Array.from({ length: scanCap }, (_, i) => occurrences[Math.floor(i * step)]);
  }

  const scored = scanned.map((occ, order) => {
    const translations = _rhemaTranslationRows(occ.book, occ.ch, occ.v, matchers);
    const primary = translations.find(row => row.hit);
    return {
      ...occ,
      order,
      translations,
      // Key on the matched gloss base so "say"/"says"/"saying" count as one
      // rendering and the examples show genuinely different translations.
      translationKey: primary
        ? (primary.base || primary.hit.toLowerCase())
        : `unmatched-${occ.book}-${occ.ch}-${occ.v}`
    };
  });

  // Verses with a confirmed English highlight teach the most, so they fill
  // the variety slots first; a couple of looser "in context" renderings are
  // still included since free translations are part of the word's range too.
  const matched = scored.filter(ex => !ex.translationKey.startsWith('unmatched-'));
  const unmatched = scored.filter(ex => ex.translationKey.startsWith('unmatched-'));
  const selected = [];
  const seenTranslations = new Set();
  for (const example of matched) {
    if (selected.length >= max) break;
    if (seenTranslations.has(example.translationKey)) continue;
    seenTranslations.add(example.translationKey);
    selected.push(example);
  }
  for (const example of unmatched.slice(0, 2)) {
    if (selected.length >= max) break;
    selected.push(example);
  }
  for (const example of [...matched, ...unmatched]) {
    if (selected.length >= max) break;
    if (!selected.includes(example)) selected.push(example);
  }
  selected.sort((a, b) => a.order - b.order);

  return selected.map(({ book, ch, v, words, translations, translationKey }) => ({
    ref: `${_rhemaBookName(book)} ${ch}:${v}`,
    book, ch, v,
    verseHtml: _rhemaRangeVerseHtml(words, strongs),
    translations,
    translationKey
  }));
}

function renderRhemaRangeMeaning(strongs, layer = getCurrentOriginalLanguageLayer()) {
  const lex = getCurrentRhemaLexicon(layer)[strongs] || {};
  const ranges = _rhemaSemanticRangePartsClean(lex);
  const examples = _rhemaRangeExamples(strongs, layer, 10);
  const renderings = new Set(
    examples.map(ex => ex.translationKey).filter(key => !key.startsWith('unmatched-'))
  );
  const headParts = [`${examples.length} example${examples.length === 1 ? '' : 's'}`];
  if (renderings.size > 1) headParts.push(`${renderings.size} renderings`);
  const rangeHtml = ranges.length
    ? `<div class="rhema-range-chip-row">${ranges.map(r => `<span>${_escapeRhemaAttr(r)}</span>`).join('')}</div>`
    : `<p class="rhema-range-muted">No separate range glosses found for this word.</p>`;
  const exampleHtml = examples.length
    ? examples.map(ex => `<button class="rhema-range-example" onclick="jumpToRhemaVerse('${ex.book}','${ex.ch}','${ex.v}','${_escapeRhemaAttr(strongs)}')">
        <span class="rhema-range-ref">${_escapeRhemaAttr(ex.ref)}</span>
        <span class="rhema-range-verse">${ex.verseHtml}</span>
        ${ex.translations?.length ? `<span class="rhema-range-translation-list">${ex.translations.map(row => `
          <span class="rhema-range-translation-row">
            <em>${_escapeRhemaAttr(row.version)}</em>
            ${row.hit ? `<strong>${_escapeRhemaAttr(row.hit)}</strong>` : '<strong class="rhema-range-no-hit">in context</strong>'}
            <span>${_rhemaEnglishWithTranslationHit(row.text, row.match)}</span>
          </span>`).join('')}</span>` : ''}
      </button>`).join('')
    : `<p class="rhema-range-muted">No verse examples found in the loaded text.</p>`;
  return `
    <div class="rhema-range-head">
      <strong>Semantic Range</strong>
      <small>${headParts.join(' · ')}</small>
    </div>
    ${rangeHtml}
    <div class="rhema-range-examples">${exampleHtml}</div>
  `;
}

function toggleRhemaRangeMeaning(strongs, layer = getCurrentOriginalLanguageLayer()) {
  const panel = document.getElementById(`rhemaRangePanel-${strongs}`);
  if (!panel) return;
  const willOpen = panel.classList.contains('hidden');
  document.querySelectorAll('.rhema-range-panel').forEach(p => p.classList.add('hidden'));
  if (!willOpen) return;
  panel.innerHTML = renderRhemaRangeMeaning(strongs, layer);
  panel.classList.remove('hidden');
  _injectDeepLexiconRange(panel, strongs, layer);
}

// ── Deep lexicon (corpus-measured range of meaning) ──────────────────────────
// Built by scripts/build-deep-lexicon.js. Entries are sharded JSON (100
// Strong's numbers each) fetched on demand, so the app never carries the
// whole dataset: in-memory cache here, service-worker runtime cache offline.

const DEEP_LEXICON_VERSION = '3.0.592';
const _deepLexiconShards = new Map(); // shard lo-number → Promise<object|null>
const _deepLexiconData = new Map();   // shard lo-number → resolved shard (sync access)

const DEEP_HEBREW_LEXICON_VERSION = '3.0.592';
const _deepHebrewShards = new Map();  // shardFile → Promise<object|null>
const _deepHebrewData = new Map();    // shardFile → resolved shard (sync access)
let _deepHebrewShardIndex = null;     // [{file, from, to}] loaded from index.json

function _loadDeepHebrewShardIndex() {
  if (_deepHebrewShardIndex) return Promise.resolve(_deepHebrewShardIndex);
  return fetch(`data/deep-hebrew-lexicon/index.json?v=${DEEP_HEBREW_LEXICON_VERSION}`)
    .then(r => r.ok ? r.json() : null)
    .then(d => { _deepHebrewShardIndex = (d && d.shards) || []; return _deepHebrewShardIndex; })
    .catch(() => { _deepHebrewShardIndex = []; return _deepHebrewShardIndex; });
}

function loadDeepHebrewLexiconEntry(strongs) {
  const num = parseInt(strongs, 10);
  if (!num || num < 1 || num > 9000) return Promise.resolve(null);
  return _loadDeepHebrewShardIndex().then(idx => {
    const info = idx.find(s => num >= s.from && num <= s.to);
    if (!info) return null;
    const key = info.file;
    if (!_deepHebrewShards.has(key)) {
      const promise = fetch(`data/deep-hebrew-lexicon/${key}?v=${DEEP_HEBREW_LEXICON_VERSION}`)
        .then(r => r.ok ? r.json() : null)
        .catch(() => null);
      _deepHebrewShards.set(key, promise);
      promise.then(data => {
        if (!data) _deepHebrewShards.delete(key);
        else _deepHebrewData.set(key, data);
      });
    }
    return _deepHebrewShards.get(key).then(shard => (shard && shard[num]) || null);
  });
}

function _deepHebrewEntrySync(strongs) {
  const num = parseInt(strongs, 10);
  if (!num || !_deepHebrewShardIndex) return null;
  const info = _deepHebrewShardIndex.find(s => num >= s.from && num <= s.to);
  if (!info) return null;
  const shard = _deepHebrewData.get(info.file);
  return (shard && shard[num]) || null;
}

function loadDeepLexiconEntry(strongs) {
  const num = parseInt(strongs, 10);
  if (!num || num <= 0 || num > 5700) return Promise.resolve(null);
  const lo = Math.floor((num - 1) / 100) * 100 + 1;
  if (!_deepLexiconShards.has(lo)) {
    const file = `data/deep-lexicon/shard-${String(lo).padStart(4, '0')}.json`;
    const promise = fetch(`${file}?v=${DEEP_LEXICON_VERSION}`)
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null);
    _deepLexiconShards.set(lo, promise);
    promise.then(data => {
      if (!data) _deepLexiconShards.delete(lo); // allow retry
      else _deepLexiconData.set(lo, data);
    });
  }
  return _deepLexiconShards.get(lo).then(shard => (shard && shard[num]) || null);
}

// The spine stores [lemma, top measured gloss, count, confidence] per Strong's
// number. The top gloss is the word's dominant NT sense (measured across every
// occurrence), so it's what the verse grid should lead with before the heavier
// per-word shard loads — e.g. ἀρχή → "beginning", not the brief's lead "ruler".
// Returned as an alignment hint (same shape the deep summary uses) so it only
// promotes a matching lexicon-brief segment; it never becomes the gloss on its
// own. Once the full shard loads, the verse-specific sense supersedes it.
function _rhemaSpineAlignHint(strongs) {
  const num = parseInt(strongs, 10);
  const row = num && window.RhemaSpine && window.RhemaSpine[num];
  const gloss = Array.isArray(row) ? row[1] : '';
  return gloss ? { short: gloss, raw: gloss, text: gloss } : null;
}

// Tiny spine (lemma + top measured gloss per word) — fetched once alongside
// the Rhema data so the verse grid can gloss from the Rhema Lexicon.
function loadDeepLexiconSpine() {
  if (window.RhemaSpine || window._rhemaSpineLoading) return;
  window._rhemaSpineLoading = true;
  fetch(`data/deep-lexicon/spine.json?v=${DEEP_LEXICON_VERSION}`)
    .then(r => (r.ok ? r.json() : null))
    .then(d => {
      if (!d) { window._rhemaSpineLoading = false; return; }
      window.RhemaSpine = d;
      // Re-gloss the open chapter once the spine arrives
      if (document.getElementById('rhemaModal')?.classList.contains('open')) {
        try { renderRhemaVerse(); } catch { /* not fatal */ }
      }
    })
    .catch(() => { window._rhemaSpineLoading = false; });
}

// Middle/passive-deponent verbs tagged passive but carrying an ACTIVE meaning,
// mapped to a clean modern conjugation base so the headline reads "lacks", not
// "is lacked" / archaic "is wanting". Curated (not read from the deep shard) so
// the interlinear and the Definition tab stay consistent even before a shard
// loads. (True passives like γέγραπται are NOT here — they stay passive.)
const RHEMA_DEPONENT_ACTIVE = new Map([
  [3007, 'lack'],        // λείπομαι
  [5302, 'fall short'],  // ὑστερέομαι
  [390,  'live'],        // ἀναστρέφομαι — mid./pass. "conduct oneself, live" (active = "overturn")
  [1410, 'be able'],     // δύναμαι — "be able, can" (brief wrongly leads "powerful")
  [5316, 'appear'],      // φαίνομαι — mid./pass. "appear" (active = "shine")
  [4016, 'wear'],        // περιβάλλομαι — mid. "wear, clothe oneself" (active = "cast around")
  [3164, 'quarrel'],     // μάχομαι — deponent "quarrel, dispute" (brief "engage in battle")
  [868,  'depart'],      // ἀφίσταμαι — mid./pass. "depart, withdraw" (active = "lead away")
]);

// Curated interlinear gloss for words whose lexicon brief leads with a misleading
// or rare sense. Verified against the deep "smart sense" lexicon, so the glossary
// reads with the word's dominant NT meaning (πνεῦμα → "spirit", not "wind").
const RHEMA_PREFERRED_GLOSS = new Map([
  [4151, 'spirit'],      // πνεῦμα (brief leads "wind")
  [3581, 'stranger'],    // ξένος (brief leads "new")
  [2310, 'foundation'],  // θεμέλιος (brief leads "belonging to the foundation")
  [1271, 'mind'],        // διάνοια (brief leads "understanding")
  [435,  'man'],         // ἀνήρ (brief leads "male human being")
  [2540, 'time'],        // καιρός (brief leads "fitting season")
  [4487, 'word'],        // ῥῆμα (brief "a thing spoken" → plural "thing spokens")
  [3816, 'servant'],     // παῖς (brief "a boy or girl child" → "boy or girl childs")
  [4712, 'furlong'],     // στάδιον (brief "one eighth of a Roman mile")
  [1124, 'Scripture'],   // γραφή (brief leads "a writing" → "writings")
  [1248, 'ministry'],    // διακονία (brief leads "waiting at table")
]);

// Active (non-deponent) verbs whose lexicon brief leads with an archaic or
// non-dominant sense; use a clean modern base for conjugation.
const RHEMA_VERB_BASE = new Map([
  [599,  'die'],         // ἀποθνήσκω (brief "I am dying")
  [2348, 'die'],         // θνήσκω
  [991,  'see'],         // βλέπω (brief leads "look"; passive → "being seen")
  [4637, 'dwell'],       // σκηνόω (brief "dwell as in a tent")
  [1259, 'reconcile'],   // διαλλάσσομαι (brief "become reconciled to" → "be become reconciled")
  [837,  'grow'],        // αὐξάνω (brief leads "cause to increase")
  [565,  'depart'],      // ἀπέρχομαι (brief "come or go away from" → "came or go away from")
  [1896, 'look upon'],   // ἐπεῖδον (brief "I looked upon" → double-past "lookeded upon")
  [1247, 'serve'],       // διακονέω (brief leads "wait at table")
  [3179, 'remove'],      // μεθίστημι (brief "move out of its place")
  [2106, 'be pleased'],  // εὐδοκέω (brief "I am resolved" → "was resolved")
  [483,  'speak against'], // ἀντιλέγω (brief "speak or say in opposition")
  [873,  'separate'],    // ἀφορίζω (brief leads "rail off")
  [2516, 'sit'],         // καθέζομαι (brief "I am sitting" → "being sitting")
  [4977, 'tear'],        // σχίζω (brief "rend" → "was rended"; the veil was torn)
  [2998, 'hew'],         // λατομέω (brief "hew stones" → "hewed stones")
  [5254, 'undergo'],     // ὑπέχω (brief "submit to" → "submiting to")
  [1929, 'give'],        // ἐπιδίδωμι (brief "hand in" → "was handing in")
  [5302, 'fall short'],  // ὑστερέω active (brief "I am lacking" → "having been lacking")
  [310,  'cry out'],     // ἀναβοάω (brief "shout upwards")
  [3958, 'suffer'],      // πάσχω (brief "I am acted upon" → "is acted upon")
  [2650, 'remain'],      // καταμένω (brief leads "wait" → "waiting")
  [4052, 'abound'],      // περισσεύω (brief leads "exceed"; grace "abounded")
]);

// ἵστημι is transitive ("set, place") in the present/imperfect/future/1-aorist
// active, but intransitive ("stand") in the perfect, pluperfect, 2-aorist, and
// middle/passive — so a single brief gloss mis-renders half its forms.
function _istemiTransitive(morph) {
  const raw = String(morph).split('-')[1] || '';
  if (raw.startsWith('2')) return false;                 // 2-aorist → stand
  const form = raw.replace(/^2/, '');
  if (form[0] === 'R' || form[0] === 'L') return false;  // perfect/pluperfect → stand
  if (form[1] === 'P' || form[1] === 'M') return false;  // middle/passive → stand
  return true;
}

// Words that carry meaning in a brief but are never the distinguishing sense —
// stripped before matching a brief segment against the measured deep sense.
const _RHEMA_BRIEF_GLUE = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'of', 'to', 'in', 'on', 'at', 'by',
  'with', 'from', 'into', 'upon', 'as', 'esp', 'especially', 'usually',
  'properly', 'figuratively', 'literally', 'plur', 'sing', 'quasi',
]);

function _rhemaBriefContentWords(text = '') {
  return String(text)
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(w => w.length > 2 && !_RHEMA_BRIEF_GLUE.has(w));
}

// A lexicon brief lists senses in the lexicographer's order, which is often NOT
// the word's dominant New Testament sense — ἀρχή's brief leads "ruler, beginning"
// though "beginning" is 70% of NT uses. When the measured deep sense (verse-
// specific when known, else the dominant sense) matches a *later* segment of the
// brief, promote that segment to the front so the interlinear gloss, the "Here:"
// line, and the Quick Definition all read with the meaning the reader is looking
// at — matching the prose. Only reorders existing brief segments; never invents a
// word, and leaves the brief untouched when nothing matches.
function _rhemaAlignBriefToDeep(brief = '', deep = null) {
  if (!brief || !deep) return brief;
  const keys = new Set([
    ..._rhemaBriefContentWords(deep.short || ''),
    ..._rhemaBriefContentWords(deep.raw || ''),
    ..._rhemaBriefContentWords(deep.text || ''),
  ]);
  if (!keys.size) return brief;
  const segs = brief.split(/\s*[,;]\s*/).map(s => s.trim()).filter(Boolean);
  if (segs.length < 2) return brief;
  const segMatches = seg => _rhemaBriefContentWords(seg).some(w => keys.has(w));
  // Already aligned — the lead segment already expresses the measured sense.
  if (segMatches(segs[0])) return brief;
  const idx = segs.findIndex(segMatches);
  if (idx <= 0) return brief;
  return [segs[idx], ...segs.slice(0, idx), ...segs.slice(idx + 1)].join(', ');
}

function _rhemaBaseInterlinearGloss(morph = '', lex = {}, deep = null, strongs = '') {
  if (lex._rhemaPronounGloss) return lex._rhemaPronounGloss;
  const num = parseInt(strongs, 10);
  if (morph?.startsWith('V-')) {
    // Deponents tagged middle/passive carry an ACTIVE meaning that the archaic
    // brief ("I am wanting") obscures. Render their curated modern base actively
    // — but only for the middle/passive forms, since some (e.g. ἀναστρέφω) keep a
    // genuine active sense. Other verbs keep the lexicon brief (or a curated base).
    const depBase = RHEMA_DEPONENT_ACTIVE.get(num);
    if (depBase) {
      const parts = String(morph).split('-');
      const form = (parts[1] || '').replace(/^2/, '');
      if (form[1] && form[1] !== 'A') {
        parts[1] = form[0] + 'A' + form.slice(2);
        return _sxVerbGloss(parts.join('-'), depBase);
      }
    }
    if (num === 2476) return _sxVerbGloss(morph, _istemiTransitive(morph) ? 'set' : 'stand');
    return _sxVerbGloss(morph, RHEMA_VERB_BASE.get(num) || lex.brief);
  }
  return _nounGloss(morph, RHEMA_PREFERRED_GLOSS.get(num) || _rhemaAlignBriefToDeep(lex.brief, deep)) || getRhemaQuickDefinition(lex);
}

function _rhemaCompactInterlinearGloss(value = '') {
  let text = _deepCleanMeaningText(value)
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';
  text = text
    .split(/\s+or\s+|,\s+|\s*;\s*/i)[0]
    .replace(/^(?:to\s+)?(?:be\s+)?/i, match => match.toLowerCase())
    .trim();
  if (text.length > 34) text = text.slice(0, 31).trimEnd() + '...';
  return text;
}

function _rhemaInterlinearDeepCandidate(entry = {}, senseIndex = null, morph = '') {
  if (!entry) return '';
  const senses = entry.senses || [];
  const idx = senseIndex != null ? senseIndex : 0;
  const sense = senses[idx];
  const meaning = _deepSenseMeaning(entry, sense, idx);
  const raw = _deepCleanMeaningText(meaning.raw || sense?.display || '');
  const label = _rhemaCompactInterlinearGloss(meaning.text || '');
  const rawLooksBad = raw ? _deepLooksLikeAlignmentArtifact(raw, _deepExpectedMeaningWords(entry)) : false;
  const pos = String(morph || '').split('-')[0];

  // Verbs and ordinary nouns read best from their parsed form ("we begin",
  // "of letters"). Deep labels are definition evidence, not sentence grammar.
  if (pos === 'V' || pos === 'N' || pos === 'P' || pos === 'T' || pos === 'F' ||
      pos === 'ADV' || pos === 'PREP' || pos === 'CONJ' || pos === 'COND' || pos === 'PRT') {
    return '';
  }

  // For adjectives and other modifiers with bad measured fragments, prefer the
  // prose label if it is concise. This fixes cases like συστατικός -> people.
  if (label && (rawLooksBad || meaning.source !== 'measured rendering' || entry.confidence === 'low')) {
    return label;
  }

  // Only let a measured rendering become the interlinear gloss when it is
  // clean, corroborated enough, and not just a sentence-function word.
  if (sense && raw && !rawLooksBad && (sense.corroborated?.length || sense.share >= 0.7 || entry.confidence === 'high')) {
    return _rhemaCompactInterlinearGloss(raw);
  }
  return '';
}

// Gloss for the verse grid. This intentionally does not use the spine's top
// measured rendering as a fallback: top renderings are good evidence for the
// Definition tab, but they can be wrong for a specific verse in the interlinear.
function _rhemaDeepGloss(strongs, refStr, morph = '', lex = {}) {
  const num = parseInt(strongs, 10);
  if (!num) return '';
  const lo = Math.floor((num - 1) / 100) * 100 + 1;
  const entry = _deepLexiconData.get(lo)?.[num];
  if (entry && entry.senses?.length) {
    if (refStr && entry.verseSense && refStr in entry.verseSense) {
      return _rhemaInterlinearDeepCandidate(entry, entry.verseSense[refStr], morph);
    }
    return _rhemaInterlinearDeepCandidate(entry, 0, morph);
  }
  return '';
}

function _deepRefButton(refStr, strongs) {
  const m = String(refStr).match(/^(\S+) (\d+):(\d+)$/);
  if (!m) return '';
  const [, code, ch, v] = m;
  const label = `${_rhemaBookName(code) || code} ${ch}:${v}`;
  return `<button type="button" onclick="event.stopPropagation();jumpToRhemaVerse('${code}','${ch}','${v}','${_escapeRhemaAttr(strongs)}')">${_escapeRhemaAttr(label)}</button>`;
}

const _DEEP_CORROBORATION_NAMES = { dodson: 'Dodson', strongs: "Strong's", kjv: 'KJV' };
const _DEEP_CONFIDENCE_LABELS = {
  high: 'Common in NT', good: 'Frequent in NT', moderate: 'Occasional use',
  low: 'Rare in NT', none: 'Lexicon entry',
};
const _DEEP_HEBREW_CONFIDENCE_LABELS = {
  high: 'Common in OT', good: 'Frequent in OT', moderate: 'Moderate use',
  low: 'Rare in OT', none: 'Lexicon entry',
};

const _DEEP_FRAGMENT_ARTIFACTS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'for', 'of', 'to', 'in', 'on', 'at', 'by',
  'with', 'from', 'into', 'upon', 'any', 'all', 'one', 'some', 'those', 'these',
  'this', 'that', 'what', 'who', 'whom', 'whose', 'which', 'when', 'where', 'why',
  'how', 'he', 'she', 'it', 'they', 'them', 'his', 'her', 'their', 'our', 'your',
  'my', 'me', 'we', 'you', 'him', 'us', 'own', 'up', 'out', 'off', 'then',
]);

function _deepCleanMeaningText(value = '') {
  return rhemaPlainDefinitionText(value)
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Pure connective/article/preposition glue — words that are never a standalone
// content meaning, only sentence scaffolding.
const _DEEP_GLUE_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'for', 'of', 'to', 'in', 'on', 'at',
  'by', 'with', 'from', 'into', 'upon',
]);

// The set of English words that legitimately express THIS word's meaning, drawn
// from its lexicon glosses and the deep-lexicon prose. Used so a measured
// rendering that matches the word's own meaning (e.g. πᾶς → "all", λαός →
// "people") is never mistaken for a stray alignment fragment.
function _deepExpectedMeaningWords(entry = {}, lex = {}) {
  const src = [
    ...(entry?.prose?.senseLabels || []),
    entry?.prose?.def || '',
    lex?.brief || '', lex?.extended || '',
  ].join(' ').toLowerCase();
  const set = new Set();
  for (const w of src.split(/[^a-z]+/)) {
    if (w.length > 1 && !_DEEP_GLUE_WORDS.has(w)) set.add(w);
  }
  // A word that means "be" is legitimately rendered by any copula inflection
  // (is/are/was/were…), so those are its meaning, not surrounding wording.
  if (set.has('be')) ['am', 'is', 'are', 'was', 'were', 'been', 'being'].forEach(w => set.add(w));
  return set;
}

function _deepMatchesExpectedMeaning(clean, expected) {
  if (!expected || !expected.size) return false;
  const words = clean.split(/\s+/).filter(w => w && !_DEEP_GLUE_WORDS.has(w));
  return words.length > 0 && words.every(w => expected.has(w));
}

function _deepLooksLikeAlignmentArtifact(value = '', expected = null) {
  const clean = _deepCleanMeaningText(value).toLowerCase();
  if (!clean) return true;
  // A rendering that matches the word's own established meaning is the meaning,
  // not a stray fragment — even when it's a short, common word like "all".
  if (_deepMatchesExpectedMeaning(clean, expected)) return false;
  if (_DEEP_FRAGMENT_ARTIFACTS.has(clean)) return true;
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 1) return _RHEMA_GLOSS_STOPWORDS.has(clean);
  const meaningful = words.filter(w => !_DEEP_FRAGMENT_ARTIFACTS.has(w) && !_RHEMA_GLOSS_STOPWORDS.has(w));
  return meaningful.length === 0;
}

function _deepSenseMeaning(entry = {}, sense = null, senseIndex = 0) {
  const proseLabels = entry.prose?.senseLabels || [];
  const label = _deepCleanMeaningText(proseLabels[senseIndex] || '');
  if (label) return { text: label, source: 'lexicon-backed sense', raw: sense?.display || '' };

  const raw = _deepCleanMeaningText(sense?.display || '');
  if (raw && !_deepLooksLikeAlignmentArtifact(raw, _deepExpectedMeaningWords(entry))) {
    return { text: raw, source: 'measured rendering', raw };
  }

  const def = _deepCleanMeaningText(entry.prose?.def || '');
  if (def) return { text: def, source: 'plain-English lexicon definition', raw };
  return { text: raw, source: 'measured rendering', raw };
}

function _deepDefinitionSummary(entry = {}, senseIndex = null) {
  const senses = entry.senses || [];
  const sense = senseIndex != null ? senses[senseIndex] : senses[0];
  const idx = senseIndex != null ? senseIndex : 0;
  const meaning = _deepSenseMeaning(entry, sense, idx);
  const def = _deepCleanMeaningText(entry.prose?.def || '');
  return {
    text: meaning.text || def || '',
    short: meaning.text || '',
    def,
    source: meaning.source,
    raw: meaning.raw || '',
    rawLooksSuspect: meaning.raw ? _deepLooksLikeAlignmentArtifact(meaning.raw, _deepExpectedMeaningWords(entry)) : false,
  };
}

function renderDeepLexiconEvidence(entry, strongs) {
  const esc = _escapeRhemaAttr;
  const parts = [];
  const expectedMeaning = _deepExpectedMeaningWords(entry);

  parts.push(`<div class="rhema-deep-head">
    <strong>Rhema Lexicon · Range of Meaning</strong>
    <span class="rhema-deep-conf rhema-deep-conf-${esc(entry.confidence)}">${esc(_DEEP_CONFIDENCE_LABELS[entry.confidence] || entry.confidence)}</span>
  </div>`);
  parts.push(_rhemaRareWordNote(entry));

  const senses = (entry.senses || []).slice(0, 6);
  const senseLabels = entry.prose?.senseLabels || [];
  if (senses.length) {
    parts.push(`<div class="rhema-deep-senses">${senses.map((sense, i) => {
      const pct = Math.round((sense.share || 0) * 100);
      const meaning = _deepSenseMeaning(entry, sense, i);
      const raw = _deepCleanMeaningText(sense.display || '');
      const showRaw = raw && raw !== meaning.text;
      const meta = [];
      if (sense.bsbAgree != null) meta.push(`BSB agrees ${Math.round(sense.bsbAgree * 100)}%`);
      if (sense.corroborated?.length) meta.push(`in ${sense.corroborated.map(c => _DEEP_CORROBORATION_NAMES[c] || c).join(', ')}`);
      const refs = (sense.refs || []).slice(0, 3).map(r => _deepRefButton(r, strongs)).join('');
      return `<div class="rhema-deep-sense">
        <div class="rhema-deep-sense-top">
          <span class="rhema-deep-gloss">${esc(meaning.text || raw)}</span>
          <span class="rhema-deep-count">${sense.count}× · ${pct}%</span>
        </div>
        ${showRaw ? `<div class="rhema-deep-sense-label">${_deepLooksLikeAlignmentArtifact(raw, expectedMeaning) ? 'MSB alignment checked; phrase also includes' : 'MSB renders'}: ${esc(raw)}</div>` : ''}
        <div class="rhema-deep-bar"><span style="width:${Math.max(pct, 2)}%"></span></div>
        ${meta.length ? `<div class="rhema-deep-meta">${esc(meta.join(' · '))}</div>` : ''}
        ${refs ? `<div class="rhema-deep-refs">${refs}</div>` : ''}
      </div>`;
    }).join('')}</div>`);
  } else if (entry.count) {
    parts.push(`<p class="rhema-range-muted">No single English rendering could be isolated for this word — see the explanation below.</p>`);
  }

  if (entry.contexts?.length) {
    parts.push(`<div class="rhema-deep-patterns">
      <div class="rhema-deep-patterns-head">Greek usage patterns</div>
      ${entry.contexts.map((c, i) => `<div class="rhema-deep-pattern">
        <div class="rhema-deep-pattern-top"><span>Pattern ${i + 1}</span><span class="rhema-deep-count">${c.n}× · ${c.share}%</span></div>
        <div class="rhema-deep-pattern-comp">keeps company with ${c.companions.map(x => `<em>${esc(x)}</em>`).join(', ')}</div>
        <div class="rhema-deep-meta">rendered ${c.renderings.map(r => r.r === '(absorbed)' ? `woven into phrasing ${r.pct}%` : `“${esc(r.r)}” ${r.pct}%`).join(' · ')}</div>
        ${(c.refs || []).length ? `<div class="rhema-deep-refs">${c.refs.map(r => _deepRefButton(r, strongs)).join('')}</div>` : ''}
      </div>`).join('')}
      <div class="rhema-deep-note">Patterns group occurrences by the Greek words around them — no English involved. The same English rendering across different company can hide a wider range.</div>
    </div>`);
  }

  const dia = [];
  if (entry.classical?.lsj) dia.push('classical Greek (in LSJ)');
  if (entry.lxx) dia.push(`Septuagint ${entry.lxx.count}×`);
  if (entry.count) dia.push(`NT ${entry.count}×`);
  if (entry.classical?.af) dia.push(`Apostolic Fathers ≈${entry.classical.af}×`);
  if (dia.length > 1) {
    const extraBiblical = entry.classical?.lsj || entry.classical?.af;
    parts.push(`<div class="rhema-deep-note">Across Greek literature: ${esc(dia.join(' · '))}${extraBiblical
      ? `<div class="rhema-deep-note-sub">Classical authors (LSJ) and the Apostolic Fathers are outside the Bible — they only witness how Greek speakers used the word. All measured senses come from Scripture itself.</div>` : ''}</div>`);
  }

  if (entry.rare?.length) {
    parts.push(`<div class="rhema-deep-note">Rare renderings: ${entry.rare.slice(0, 4).map(r => esc(r.display)).join(', ')}</div>`);
  }
  if (entry.untranslated && entry.count && entry.untranslated >= Math.max(2, entry.count * 0.05)) {
    parts.push(`<div class="rhema-deep-note">Absorbed into the English phrasing (no word of its own) ${entry.untranslated}× of ${entry.count}.</div>`);
  }
  if (entry.lxx) {
    const heb = (entry.lxx.hebrew || []).slice(0, 3).map(h => `${h.lemma || 'H' + h.h} (${h.count}×)`).join(', ');
    parts.push(`<div class="rhema-deep-note">Septuagint: ${entry.lxx.count}× in ${entry.lxx.books} book${entry.lxx.books === 1 ? '' : 's'}${heb ? ` · translates Hebrew ${esc(heb)}` : ''}</div>`);
  }

  if (entry.why?.length) {
    parts.push(`<button type="button" class="rhema-deep-why-btn" onclick="event.stopPropagation();this.nextElementSibling.classList.toggle('hidden');this.classList.toggle('open')">
      <span class="material-symbols-outlined">help</span><span>Why this range?</span>
      <span class="material-symbols-outlined rhema-deep-why-arrow">expand_more</span>
    </button>
    <div class="rhema-deep-why hidden">${entry.why.map(p => `<p>${esc(p)}</p>`).join('')}</div>`);
  }

  parts.push(`<div class="rhema-deep-foot">Measured from every occurrence in the Byzantine text against the MSB, cross-checked with the BSB. The app shows lexicon-backed meaning first, then the observed English wording where it helps; tap “Why this range?” for the evidence trail.</div>`);
  return parts.join('');
}

// ── Answer-first block (Definition tab) ──────────────────────────────────────
// Leads with what the word means *in the verse being read*, measured from the
// MSB's actual rendering of this occurrence, before any reference material.

let _deepAnswerSeq = 0;

function _rhemaDeepAnswerHtml(decision = {}) {
  const esc = _escapeRhemaAttr;
  const main = decision.gloss || decision.definition || '';
  if (!main) return '';
  const sub = [];
  if (decision.definition && decision.definition !== main) sub.push(`lexicon sense: "${_rhemaCompactQuickDefinitionText(decision.definition) || decision.definition}"`);
  if (decision.source) sub.push(decision.source);
  if (decision.confidence) sub.push(decision.confidence);
  const caution = decision.deep?.rawLooksSuspect && decision.deep?.raw
    ? `<div class="rhema-deep-caution">English alignment was checked, but "${esc(decision.deep.raw)}" looks like surrounding sentence wording, so Rhema shows the lexicon-backed meaning here.</div>`
    : '';
  return `<div class="rhema-deep-answer-main">Here: <strong>"${esc(main)}"</strong></div>
    ${sub.length ? `<div class="rhema-deep-answer-sub">${esc(sub.join(' · '))}</div>` : ''}
    ${caution}`;
}

// For a word that occurs only a handful of times (or not at all) in the NT, the
// corpus statistics are necessarily thin — but the meaning itself is established
// by the lexicon. This note reassures the reader so a "Rare in NT" tag never
// reads as if the meaning is doubtful.
function _rhemaRareWordNote(entry = {}) {
  const c = entry.confidence;
  if (c !== 'low' && c !== 'none') return '';
  const n = Number(entry.count || 0);
  const freq = c === 'none' || n === 0
    ? 'This word is defined in the lexicon but does not occur in the Byzantine New Testament'
    : n === 1
      ? 'This word occurs only once in the New Testament'
      : `This word occurs just ${n} times in the New Testament`;
  return `<div class="rhema-deep-rare-note">${freq}, so the meaning above rests on the established lexicon rather than corpus frequency. The definition is reliable — only the usage statistics are limited.</div>`;
}

function _rhemaDeepAnswerReceiptsHtml(decision = {}, entry = {}, strongs = '', book = '', ch = '', v = '') {
  const esc = _escapeRhemaAttr;
  const parts = [_rhemaDeepAnswerHtml(decision)];
  const prose = entry.prose || {};
  const ref = book && ch && v && isRhemaNTBook(book) ? `${book} ${ch}:${v}` : '';
  const idx = ref && entry.verseSense && ref in entry.verseSense ? entry.verseSense[ref] : null;
  const sense = idx != null ? (entry.senses || [])[idx] : (entry.senses || [])[0];
  if (sense && entry.count) {
    const meaning = _deepDefinitionSummary(entry, idx);
    const pct = Math.round((sense.share || 0) * 100);
    const meta = [];
    meta.push(idx === 0 || idx == null
      ? `usual sense: ${sense.count} of ${entry.count} NT uses (${pct}%)`
      : `secondary sense: ${sense.count} of ${entry.count} NT uses (${pct}%); usual sense is "${_deepDefinitionSummary(entry, 0).short || (entry.senses || [])[0]?.display || ''}"`);
    if (sense.bsbAgree != null) meta.push(`BSB agrees ${Math.round(sense.bsbAgree * 100)}%`);
    if (meaning.raw && meaning.raw !== meaning.text && !meaning.rawLooksSuspect) {
      meta.push(`MSB renders "${meaning.raw}"`);
    } else if (meaning.rawLooksSuspect) {
      meta.push('English alignment checked; surrounding wording was not used as the meaning');
    }
    parts.push(`<div class="rhema-deep-answer-sub">${esc(meta.filter(Boolean).join(' · '))}</div>`);
  }
  parts.push(_rhemaRareWordNote(entry));
  if (prose.def) parts.push(`<div class="rhema-deep-answer-def">${esc(prose.def)}</div>`);
  if (prose.article) {
    parts.push(`<button type="button" class="rhema-deep-article-btn" onclick="event.stopPropagation();this.nextElementSibling.classList.toggle('hidden');this.classList.toggle('open')">
      <span>About this word</span><span class="material-symbols-outlined rhema-deep-why-arrow">expand_more</span>
    </button>
    <div class="rhema-deep-article hidden">${esc(prose.article)}${prose.caution ? `<div class="rhema-deep-caution">${esc(prose.caution)}</div>` : ''}</div>`);
  } else if (prose.caution) {
    parts.push(`<div class="rhema-deep-caution">${esc(prose.caution)}</div>`);
  }
  if (entry.why?.length) {
    parts.push(`<button type="button" class="rhema-deep-why-btn" onclick="event.stopPropagation();this.nextElementSibling.classList.toggle('hidden');this.classList.toggle('open')">
      <span class="material-symbols-outlined">help</span><span>Evidence trail</span>
      <span class="material-symbols-outlined rhema-deep-why-arrow">expand_more</span>
    </button>
    <div class="rhema-deep-why hidden">${entry.why.map(p => `<p>${esc(p)}</p>`).join('')}</div>`);
  }
  return parts.filter(Boolean).join('');
}

function _populateDeepAnswer(elId, strongs, layer) {
  if (layer === 'hebrew') {
    loadDeepHebrewLexiconEntry(strongs).then(entry => {
      const el = document.getElementById(elId);
      if (!el) return;
      const prose = entry && entry.prose;
      if (!prose || (!prose.def && !prose.senseLabels?.length)) { el.remove(); return; }
      const esc = _escapeRhemaAttr;
      const lines = [];
      if (prose.def) {
        lines.push(`<div class="rhema-deep-answer-main">${esc(prose.def)}</div>`);
      }
      if (prose.senseLabels && prose.senseLabels.length) {
        lines.push(`<div class="rhema-deep-answer-sub">Range of meaning: ${esc(prose.senseLabels.join(' · '))}</div>`);
      }
      // Usage counts and the Septuagint's Greek now come from the Hebrew Word
      // Study below (counted from the Berean tables). The old "why" lines
      // miscounted prefixed words ("Primarily functions as: q"), so they're gone.
      if (prose.article) {
        lines.push(`<button type="button" class="rhema-deep-article-btn" onclick="event.stopPropagation();this.nextElementSibling.classList.toggle('hidden');this.classList.toggle('open')">
          <span>About this word</span><span class="material-symbols-outlined rhema-deep-why-arrow">expand_more</span>
        </button>
        <div class="rhema-deep-article hidden">${esc(prose.article)}${prose.caution ? `<div class="rhema-deep-caution">${esc(prose.caution)}</div>` : ''}</div>`);
      } else if (prose.caution) {
        lines.push(`<div class="rhema-deep-caution">${esc(prose.caution)}</div>`);
      }
      if (!lines.length) { el.remove(); return; }
      const conf = entry.confidence || 'none';
      const confLabel = _DEEP_HEBREW_CONFIDENCE_LABELS[conf] || 'Lexicon entry';
      const confClass = conf in _DEEP_HEBREW_CONFIDENCE_LABELS ? conf : 'none';
      el.innerHTML = `<div class="rhema-deep-answer-head">
          <span class="rhema-def-label">Hebrew Word Study</span>
          <span class="rhema-deep-conf rhema-deep-conf-${esc(confClass)}">${esc(confLabel)}</span>
        </div>${lines.join('')}`;
      el.classList.remove('hidden');
    });
    return;
  }
  // Capture reader position now — globals may move before the shard arrives.
  const book = _rhemaBook, ch = _rhemaChapter, v = _rhemaVerse;
  const activeWord = _rhemaActiveWord && String(_rhemaActiveWord[1]) === String(strongs) ? _rhemaActiveWord : null;
  loadDeepLexiconEntry(strongs).then(entry => {
    const el = document.getElementById(elId);
    if (!el) return;
    if (!entry || (!entry.count && !entry.prose?.def)) { el.remove(); return; }
    const decisionWord = activeWord || ['', strongs, ''];
    const decision = _rhemaMeaningDecision(decisionWord, { layer, book, chapter: ch, verse: v, entry });
    const decisionHtml = _rhemaDeepAnswerReceiptsHtml(decision, entry, strongs, book, ch, v);
    if (decisionHtml) {
      el.innerHTML = `<div class="rhema-deep-answer-head">
          <span class="rhema-def-label">${book && ch && v ? `In ${_escapeRhemaAttr(_rhemaBookName(book) || book)} ${_escapeRhemaAttr(ch)}:${_escapeRhemaAttr(v)}` : 'Rhema Lexicon'}</span>
          <span class="rhema-deep-conf rhema-deep-conf-${_escapeRhemaAttr(entry.confidence)}">${_escapeRhemaAttr(_DEEP_CONFIDENCE_LABELS[entry.confidence] || entry.confidence || decision.confidence || '')}</span>
        </div>${decisionHtml}`;
      el.classList.remove('hidden');
      return;
    }
    const esc = _escapeRhemaAttr;
    const top = (entry.senses || [])[0];

    // Only claim "in this verse" when the tapped word really sits in the
    // current NT verse (the Word Library opens definitions with no verse).
    let verseRef = null, verseSenseIdx;
    if (book && ch && v && isRhemaNTBook(book)) {
      const words = (_rhemaText()?.[book] || {})[ch]?.[v] || [];
      if (words.some(w => String(w[1]) === String(strongs))) {
        verseRef = `${book} ${ch}:${v}`;
        verseSenseIdx = (entry.verseSense || {})[verseRef];
      }
    }

    const lines = [];
    const prose = entry.prose || null;
    if (verseRef && verseSenseIdx !== undefined) {
      const sense = entry.senses[verseSenseIdx];
      const meaning = _deepDefinitionSummary(entry, verseSenseIdx);
      lines.push(`<div class="rhema-deep-answer-main">Here: <strong>“${esc(meaning.short || meaning.text)}”</strong></div>`);
      const pct = Math.round(sense.share * 100);
      const rawNote = meaning.raw && meaning.raw !== meaning.text
        ? ` · MSB phrase includes “${esc(meaning.raw)}”`
        : '';
      lines.push(`<div class="rhema-deep-answer-sub">${verseSenseIdx === 0
        ? `Its usual sense — ${sense.count} of ${entry.count} NT uses (${pct}%)`
        : `A secondary sense — ${sense.count} of ${entry.count} NT uses (${pct}%); most often “${esc(_deepDefinitionSummary(entry, 0).short || top.display)}”`}${sense.bsbAgree != null ? ` · BSB agrees ${Math.round(sense.bsbAgree * 100)}%` : ''}${rawNote}</div>`);
    } else if (verseRef && top) {
      const meaning = _deepDefinitionSummary(entry, 0);
      lines.push(`<div class="rhema-deep-answer-main">Here: <strong>“${esc(meaning.short || meaning.text)}”</strong></div>`);
      lines.push(`<div class="rhema-deep-answer-sub">Its English wording is woven into the phrase here. Across NT usage, this is the lexicon-backed sense (${Math.round(top.share * 100)}% measured from ${entry.count} uses).</div>`);
    } else if (top) {
      const meaning = _deepDefinitionSummary(entry, 0);
      lines.push(`<div class="rhema-deep-answer-main">Usually: <strong>“${esc(meaning.short || meaning.text)}”</strong></div>`);
      const rawNote = meaning.raw && meaning.raw !== meaning.text
        ? ` · MSB phrase includes “${esc(meaning.raw)}”`
        : '';
      lines.push(`<div class="rhema-deep-answer-sub">${top.count} of ${entry.count} NT uses (${Math.round(top.share * 100)}%)${top.bsbAgree != null ? ` · BSB agrees ${Math.round(top.bsbAgree * 100)}%` : ''}${rawNote}</div>`);
    } else if (prose?.def) {
      const meaning = _deepDefinitionSummary(entry, null);
      lines.push(`<div class="rhema-deep-answer-main">Meaning: <strong>“${esc(meaning.text)}”</strong></div>`);
      if (entry.count) lines.push(`<div class="rhema-deep-answer-sub">This word is woven into the English phrasing, so the lexicon-backed definition is the clearer guide.</div>`);
    } else { el.remove(); return; }

    lines.push(_rhemaRareWordNote(entry));
    if (prose?.def) {
      lines.push(`<div class="rhema-deep-answer-def">${esc(prose.def)}</div>`);
    }
    if (prose?.article) {
      lines.push(`<button type="button" class="rhema-deep-article-btn" onclick="event.stopPropagation();this.nextElementSibling.classList.toggle('hidden');this.classList.toggle('open')">
        <span>About this word</span><span class="material-symbols-outlined rhema-deep-why-arrow">expand_more</span>
      </button>
      <div class="rhema-deep-article hidden">${esc(prose.article)}${prose.caution ? `<div class="rhema-deep-caution">${esc(prose.caution)}</div>` : ''}</div>`);
    } else if (prose?.caution) {
      lines.push(`<div class="rhema-deep-caution">${esc(prose.caution)}</div>`);
    }

    el.innerHTML = `<div class="rhema-deep-answer-head">
        <span class="rhema-def-label">${verseRef ? `In ${esc(_rhemaBookName(book) || book)} ${esc(ch)}:${esc(v)}` : 'Rhema Lexicon'}</span>
        <span class="rhema-deep-conf rhema-deep-conf-${esc(entry.confidence)}">${esc(_DEEP_CONFIDENCE_LABELS[entry.confidence] || entry.confidence)}</span>
      </div>${lines.join('')}`;
    el.classList.remove('hidden');

    // Slot the LSJ classical entry into the lexica expander (built before the
    // shard arrived, so it gets appended here).
    if (entry.classical?.lsj) {
      const lexica = el.parentElement?.querySelector('.rhema-deep-lexica');
      if (lexica && !lexica.querySelector('.rhema-deep-lsj')) {
        const div = document.createElement('div');
        div.className = 'rhema-def-section rhema-deep-lsj';
        div.innerHTML = `<div class="rhema-def-label">LSJ — Classical Greek</div>
          <div class="rhema-def-text">${esc(entry.classical.lsj)}</div>
          <div class="rhema-def-english">Liddell-Scott-Jones: this word across all of ancient Greek literature — classical and secular authors included. Language evidence for its range of meaning, not Scripture.</div>`;
        lexica.insertBefore(div, lexica.firstChild);
        const label = lexica.previousElementSibling?.querySelectorAll('span')[1];
        if (label && !label.textContent.includes('LSJ')) label.textContent += ', LSJ';
      }
    }
  });
}

function _populateParsingQuickDefinition(elId, strongs, layer, morph = '', inflectedGloss = '', word = null) {
  if (layer === 'hebrew') {
    loadDeepHebrewLexiconEntry(strongs).then(entry => {
      const el = document.getElementById(elId);
      if (!el) return;
      const def = entry && entry.prose && entry.prose.def;
      if (!def) return;
      el.innerHTML = `
        <div class="rhema-def-label">Quick Definition</div>
        <div class="rhema-def-quick-text"><strong>${_escapeRhemaAttr(def)}</strong></div>
      `;
      el.classList.remove('hidden');
    });
    return;
  }
  loadDeepLexiconEntry(strongs).then(entry => {
    const el = document.getElementById(elId);
    if (!el || !entry) return;
    const decision = _rhemaMeaningDecision(word || ['', strongs, morph], {
      layer, book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse, entry
    });
    const decisionQuick = decision.gloss || decision.definition || '';
    if (decisionQuick) {
      const formGloss = decision.inflectedGloss || decision.gloss || inflectedGloss;
      const formHtml = formGloss && formGloss !== decisionQuick
        ? `<div class="rhema-current-form-gloss">This form: <strong>${_escapeRhemaAttr(formGloss)}</strong></div>`
        : '';
      const caution = decision.deep?.rawLooksSuspect && decision.deep?.raw
        ? `<div class="rhema-deep-caution">English alignment was checked, but "${_escapeRhemaAttr(decision.deep.raw)}" looks like surrounding sentence wording, so the quick definition uses the lexicon-backed meaning.</div>`
        : '';
      el.innerHTML = `
        <div class="rhema-def-label">Quick Definition</div>
        <div class="rhema-def-quick-text"><strong>${_escapeRhemaAttr(decisionQuick)}</strong></div>
        ${formHtml}
        ${caution}
      `;
      el.classList.remove('hidden');
      return;
    }
    const deep = _deepDefinitionSummary(entry, null);
    const quick = deep.text || inflectedGloss || '';
    if (!quick) return;
    const formHtml = inflectedGloss && inflectedGloss !== quick
      ? `<div class="rhema-current-form-gloss">This form: <strong>${_escapeRhemaAttr(inflectedGloss)}</strong></div>`
      : '';
    const caution = deep.rawLooksSuspect && deep.raw
      ? `<div class="rhema-deep-caution">English alignment was checked, but "${_escapeRhemaAttr(deep.raw)}" looks like surrounding sentence wording, so the quick definition uses the lexicon-backed meaning.</div>`
      : '';
    el.innerHTML = `
      <div class="rhema-def-label">Quick Definition</div>
      <div class="rhema-def-quick-text"><strong>${_escapeRhemaAttr(quick)}</strong></div>
      ${formHtml}
      ${caution}
    `;
    el.classList.remove('hidden');
  });
}

function _injectDeepLexiconRange(panel, strongs, layer) {
  if (layer === 'hebrew') return;
  panel.querySelectorAll('.rhema-deep-block').forEach(el => el.remove());
  const holder = document.createElement('div');
  holder.className = 'rhema-deep-block';
  holder.innerHTML = '<div class="rhema-deep-loading">Measuring attested usage…</div>';
  const head = panel.querySelector('.rhema-range-head');
  if (head && head.nextSibling) panel.insertBefore(holder, head.nextSibling);
  else panel.insertBefore(holder, panel.firstChild);
  loadDeepLexiconEntry(strongs).then(entry => {
    if (!holder.isConnected) return;
    if (!entry || (!entry.count && !entry.lxx)) { holder.remove(); return; }
    holder.innerHTML = renderDeepLexiconEvidence(entry, strongs);
    // The measured senses supersede the heuristic gloss chips.
    if (entry.senses?.length) {
      const chips = panel.querySelector('.rhema-range-chip-row');
      if (chips) chips.style.display = 'none';
    }
  });
}

// Occurrences: "All forms" (every place the word appears, in any form) or
// "Exact form" (only this exact spelling, e.g. וַיֹּאמֶר "and he said" rather
// than every form of אָמַר "say"). Works for Greek and Hebrew.
function _rhemaOccFormSurface() {
  return _wlSelectedForm || (_rhemaActiveWord && _rhemaActiveWord[0]) || '';
}
function rhemaOccSetExact(on) {
  _wlSelectedForm = on ? ((_rhemaActiveWord && _rhemaActiveWord[0]) || null) : null;
  if (document.getElementById('ssWordDetailSheet')?.classList.contains('open') && typeof showSandboxWordTab === 'function') showSandboxWordTab('occurrences');
  else showRhemaTab('occurrences');
}
function renderRhemaOccurrences(strongs, layer = getCurrentOriginalLanguageLayer()) {
  if (!strongs && _rhemaIsLxxOnly(_rhemaActiveWord, layer)) return renderRhemaLxxOnlyOccurrences();
  if (!strongs) return `<p style="opacity:.5;font-size:.85rem">No occurrence data found.</p>`;
  const esc = _escapeRhemaAttr;
  const surface = _rhemaOccFormSurface();
  const isHeb = /[\u05D0-\u05EA]/.test(surface);
  const shownForm = isHeb ? _rhemaFormKey(surface) : _rhemaDisplaySurface(surface);
  const occ = getCurrentRhemaOccurrences(strongs, layer);
  const exact = !!_wlSelectedForm;
  const row = (code, n) => `
        <div class="rhema-occ-row tappable" onclick="openRhemaBookVerses('${code}',${strongs})">
          <span class="rhema-occ-book">${_rhemaBookName(code)}</span>
          <div style="display:flex;align-items:center;gap:4px">
            <span class="rhema-occ-count">${n}×</span>
            <span class="material-symbols-outlined" style="font-size:1rem;opacity:0.4;color:var(--secondary-color)">chevron_right</span>
          </div>
        </div>`;
  const toggle = surface ? `
    <div class="rhema-occ-mode" role="group" aria-label="Which occurrences">
      <button type="button" class="${exact ? '' : 'on'}" aria-pressed="${!exact}" onclick="rhemaOccSetExact(false)">All forms${occ ? ` <small>${occ.total}×</small>` : ''}</button>
      <button type="button" class="${exact ? 'on' : ''}" aria-pressed="${exact}" onclick="rhemaOccSetExact(true)">Exact form <small class="${isHeb ? 'rhema-hebrew-text' : ''}">${esc(shownForm)}</small></button>
    </div>
    <p class="rhema-occ-explain">${exact
      ? `Only this exact spelling${isHeb ? ', with the same prefixes and endings' : ''}.`
      : 'Every place this word appears, in any of its forms.'}</p>` : '';

  if (exact) {
    const exactBooks = _rhemaExactFormOccurrences(surface);
    const exactTotal = Object.values(exactBooks).reduce((a, b) => a + b, 0);
    if (exactTotal === 0) return toggle + `<p style="opacity:.5;font-size:.85rem">No occurrences of "${esc(shownForm)}" found.</p>`;
    const bookRows = RHEMA_BOOK_ORDER.filter(code => exactBooks[code]).map(code => row(code, exactBooks[code])).join('');
    return toggle + `
      <div class="rhema-occ-total">This form appears <span>${exactTotal}</span>×</div>
      <div class="rhema-occ-list">${bookRows}</div>`;
  }
  if (!occ) return toggle + `<p style="opacity:.5;font-size:.85rem">No occurrence data found.</p>`;
  const bookRows = RHEMA_BOOK_ORDER.filter(code => occ.books[code]).map(code => row(code, occ.books[code])).join('');
  return toggle + `
    <div class="rhema-occ-total">Appears <span>${occ.total}</span>× in Rhema</div>
    <div class="rhema-occ-list">${bookRows}</div>`;
}

let _rhemaBVCode    = null;
let _rhemaBVStrongs = null;
let _rhemaBVRefs    = [];
let _rhemaBVFetchToken = 0;

function openRhemaBookVerses(code, strongs) {
  const layer = _rhemaActiveWordLayer || getCurrentOriginalLanguageLayer(code);
  const bookText = (_wlTextForLayer(layer) || {})[code];
  if (!bookText) return;

  const formNorm = _wlSelectedForm ? _rhemaFormKey(_wlSelectedForm) : null;
  const refs = [];
  const chapters = Object.keys(bookText).sort((a,b) => +a - +b);
  for (const ch of chapters) {
    const verseNums = Object.keys(bookText[ch]).sort((a,b) => +a - +b);
    for (const v of verseNums) {
      const words = bookText[ch][v];
      // Resolve numbers first so critical-text words the SBLGNT left
      // unnumbered (οὕτως…) and the εἷς/εἰς fix are counted too.
      const isWord = (w) => String((_rhemaResolveWord(w, code, ch) || w)[1]) === String(strongs);
      const wordIdx = formNorm
        ? words.findIndex(w => isWord(w) && _rhemaFormKey(w[0]) === formNorm)
        : words.findIndex(isWord);
      if (wordIdx >= 0) refs.push({ ch, v, wordIdx, words });
    }
  }

  _rhemaBVCode    = code;
  _rhemaBVStrongs = strongs;
  _rhemaBVRefs    = refs;
  renderRhemaBookVerses();
  _rhemaBVPrepareEnglish();
}

function toggleRhemaBookViewEnglish() {
  _rhemaBVEnglish = !_rhemaBVEnglish;
  try { localStorage.setItem('rhemaOccEnglish', _rhemaBVEnglish ? '1' : '0'); } catch {}
  renderRhemaBookVerses();
  if (_rhemaBVEnglish) _rhemaBVPrepareEnglish();
}

// The English view needs the Berean word table (to find the exact English
// words) and, for a downloaded version, its chapters. Chapters are fetched one
// at a time so a single ~250-verse block covers its neighbors; each lands in
// the device's permanent version store and the list redraws as it arrives.
async function _rhemaBVPrepareEnglish() {
  const token = ++_rhemaBVFetchToken;
  const code = _rhemaBVCode;
  const stillHere = () => token === _rhemaBVFetchToken && _rhemaBVCode === code;
  if (!window.RhemaBSBAlign && typeof _ensureRhemaBsbAlign === 'function') {
    await _ensureRhemaBsbAlign();
    if (!stillHere()) return;
    renderRhemaBookVerses();
  }
  const ver = _rhemaReaderVersion();
  if (!_rhemaReaderVersionIsApi() || typeof _vsEnsureChapter !== 'function') return;
  if (typeof _vsBookInScope === 'function' && !_vsBookInScope(ver, code)) return;
  if (typeof _vsTransLimited === 'function' && _vsTransLimited(ver)) return;
  const chapters = [...new Set(_rhemaBVRefs.map(r => String(r.ch)))];
  for (const ch of chapters) {
    if (_vsChapterFromMemory(ver, code, ch)) continue;
    try { await _vsEnsureChapter(ver, code, ch); } catch {}
    if (!stillHere()) return;
    renderRhemaBookVerses();
  }
}

// Verse text in the reader's version; falls back to the on-device version
// while a downloaded version's chapter is still on its way.
function _rhemaBVVerseText(code, ch, v) {
  const ver = _rhemaReaderVersion();
  if (_rhemaReaderVersionIsApi()) {
    const chap = typeof _vsChapterFromMemory === 'function' ? _vsChapterFromMemory(ver, code, String(ch)) : null;
    if (chap) return { text: String(chap[String(v)] || ''), ver, fallback: false };
    return { text: _rhemaEnglishText(code, ch, v), ver: _rhemaEnglishLabel(), fallback: true };
  }
  return { text: _rhemaEnglishText(code, ch, v, ver), ver, fallback: false };
}

// The verse with the exact English words for this occurrence in bold: the
// Greek token is lined up through the Berean word table and found in this
// version's sentence (same matcher as the interlinear). Falls back to a gloss
// search when no alignment is possible.
// The tapped word's place in each verse of the list, two passes (graded
// against Strong's-tagged KJV text): line every verse up, learn how THIS
// version words it from its confident matches in the list, then retry the
// verses it missed. Weak fallbacks are left unbolded rather than guessed
// (Greek: 98.6% right when bold, Hebrew 96.5%; most "misses" are tagging
// differences in the answer key).
function _rhemaBVItems(code, ch, v, words, wordIdx, learned) {
  const isOT = isRhemaOTBook(code);
  if (isOT && typeof _rhemaHebBridgeItems === 'function') {
    const items = _rhemaHebBridgeItems(code, ch, v);
    if (items && items.length === words.length) return items.map((it, i) => i === wordIdx && learned ? { ...it, learned } : { ...it });
  }
  const layer = _rhemaActiveWordLayer || getCurrentOriginalLanguageLayer(code);
  const d = _rhemaMeaningDecision(_rhemaResolveWord(words[wordIdx], code, ch), { layer, book: code, chapter: ch, verse: v });
  const meanings = _rhemaBridgeMeanings(d.entry, d.lex);
  const eng = isOT
    ? words.map((_, i) => _rhemaHebILWord(code, ch, v, i)?.en || null)
    : _rhemaBsbEnglishForTokens(words, code, ch, v);
  return words.map((w, i) => i === wordIdx
    ? { bsb: eng[i], gloss: String(d.gloss || '').split(/[;,(]/)[0], meanings, ...(learned ? { learned } : {}) }
    : { bsb: eng[i] });
}
function _rhemaBVAlignAll(rows) {
  if (!window.RhemaAlign) return rows.map(() => null);
  const out = rows.map(x => {
    if (!x.text) return null;
    try { return RhemaAlign.bridgeToVersion(_rhemaBVItems(x.code, x.ch, x.v, x.words, x.wordIdx), x.text, _rhemaBridgeOpts(x.ver))[x.wordIdx] || null; } catch { return null; }
  });
  if (RhemaAlign.learnRenderings && RhemaAlign.learnedFor) {
    const byVer = new Map();
    rows.forEach((x, i) => { const r = out[i]; if (r && r.kind === 'match' && r.text) { if (!byVer.has(x.ver)) byVer.set(x.ver, new Map()); RhemaAlign.learnRenderings([{ key: 'w' }], [r], byVer.get(x.ver)); } });
    rows.forEach((x, i) => {
      const r = out[i];
      if (!x.text || (r && r.kind === 'match' && r.text) || (r && r.kind === 'none')) return;
      const table = byVer.get(x.ver);
      const learned = table ? RhemaAlign.learnedFor(table, 'w', 8) : [];
      if (!learned.length) return;
      try {
        const r2 = RhemaAlign.bridgeToVersion(_rhemaBVItems(x.code, x.ch, x.v, x.words, x.wordIdx, learned), x.text, _rhemaBridgeOpts(x.ver))[x.wordIdx];
        if (r2 && r2.text) out[i] = r2;
      } catch {}
    });
  }
  return out;
}
function _rhemaBVEnglishHtml(text, code, ch, v, words, wordIdx, strongs, ver, aligned) {
  const esc = _escapeRhemaAttr;
  if (!text) return '';
  const r = aligned !== undefined ? aligned : _rhemaBVAlignAll([{ code, ch, v, words, wordIdx, text, ver }])[0];
  const weak = r && (r.via === 'neg' || (r.kind === 'inferred' && /^(small|grammar)$/.test(r.via || '')));
  if (r && r.text && r.start != null && !weak) {
    return esc(text.slice(0, r.start)) +
      `<strong class="xref-match${r.kind === 'inferred' ? ' xref-match-approx' : ''}"${r.kind === 'inferred' ? ' title="Best match by meaning and position"' : ''}>${esc(text.slice(r.start, r.end))}</strong>` +
      esc(text.slice(r.end));
  }
  if (r && r.kind === 'none') {
    return `${esc(text)} <span class="rhema-xref-none">(no separate word in ${esc(ver)})</span>`;
  }
  // Not sure which English word it is: leave the verse unbolded, never guess.
  return esc(text);
}

function _EnglishHighlight(EnglishText, strongs) {
  const lex = getCurrentRhemaLexicon(_rhemaActiveWordLayer || getCurrentOriginalLanguageLayer())[strongs] || {};
  const raw = (lex.kjv_def || '').replace(/^-+/, '').trim();
  if (!raw) return EnglishText;
  // Try full phrase then first word; skip tiny function words
  const candidates = [raw, raw.split(' ')[0]].filter(c => c.length > 2);
  for (const term of candidates) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b(${escaped}\\w{0,4})\\b`, 'i');
    const result = EnglishText.replace(re, '<span class="xref-match">$1</span>');
    if (result !== EnglishText) return result;
  }
  return EnglishText;
}

function renderRhemaBookVerses() {
  const code    = _rhemaBVCode;
  const strongs = _rhemaBVStrongs;
  const refs    = _rhemaBVRefs;
  const bookName = _rhemaBookName(code);
  const inSandbox = document.getElementById('ssWordDetailSheet')?.classList.contains('open');

  // Old Testament occurrences are listed by the Hebrew's own chapter:verse;
  // show and open them by the English reference (Hebrew Malachi 3:19 is
  // English 4:1), and fetch the book's Berean word table for the highlight.
  const isOT = isRhemaOTBook(code);
  const vmap = isOT ? _rhemaVersificationFor(code) : null;
  const engRef = (ch, v) => {
    const e = vmap?.o2e.get(`${ch}:${v}`);
    if (!e || e.endsWith(':title')) return { ch: String(ch), v: String(v), title: !!e };
    const [ec, ev] = e.split(':');
    return { ch: ec, v: ev, title: false };
  };
  if (isOT && !_rhemaHebILData(code)) {
    _rhemaLoadHebIL(code).then(d => { if (d && _rhemaBVCode === code && _rhemaBVStrongs === strongs) renderRhemaBookVerses(); });
  }
  // Every English word the BSB uses for each Hebrew word: lets other
  // versions' wording be recognized (loaded once).
  if (isOT && typeof _rhemaLoadHebRend === 'function' && !_rhemaHebRend) {
    _rhemaLoadHebRend().then(d => { if (d && _rhemaBVCode === code && _rhemaBVStrongs === strongs) renderRhemaBookVerses(); });
  }
  // Each verse: the reader's own version with this word's English in bold,
  // then the original line — a few words around it, the word itself, its
  // parsing and its word-for-word English (like the grammar search rows).
  const lang = isOT ? 'hebrew' : 'greek';
  const texts = refs.map(({ ch, v, wordIdx, words }) => {
    const er = isOT ? engRef(ch, v) : { ch, v };
    const { text, ver } = _rhemaBVVerseText(code, er.ch, er.v);
    return { code, ch, v, wordIdx, words, text, ver };
  });
  const aligned = _rhemaBVAlignAll(texts);
  const rows = refs.map(({ ch, v, wordIdx, words }, k) => {
    const er = isOT ? engRef(ch, v) : { ch, v };
    const { text, ver } = texts[k];
    const english = text ? `<span class="rhema-xref-verse-text">${_rhemaBVEnglishHtml(text, code, ch, v, words, wordIdx, strongs, ver, aligned[k])}</span>` : '';
    const w = _rhemaResolveWord(words[wordIdx], code, ch) || words[wordIdx];
    const start = Math.max(0, wordIdx - 2);
    const end   = Math.min(words.length - 1, wordIdx + 2);
    const snippet = words.slice(start, end + 1).map((x, i) => (start + i) === wordIdx
      ? `<b>${_escapeRhemaAttr(_rhemaDisplaySurface(x[0]))}</b>` : _escapeRhemaAttr(_rhemaDisplaySurface(x[0]))).join(' ');
    const form = window.RhemaGrammarSearch?.formLabel ? window.RhemaGrammarSearch.formLabel(w?.[2] || '', lang) : '';
    let wordEn = '';
    try {
      wordEn = isOT ? (_rhemaHebILWord(code, ch, v, wordIdx)?.en || '')
        : ((_rhemaBsbEnglishForTokens(words, code, ch, v) || [])[wordIdx] || '');
    } catch { wordEn = ''; }
    wordEn = String(wordEn).replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
    const orig = `<span class="rhema-occ-orig${isOT ? ' rhema-occ-orig-heb' : ''}"><span class="rhema-occ-snip">${start > 0 ? '… ' : ''}${snippet}${end < words.length - 1 ? ' …' : ''}</span>` +
      `<span class="rhema-occ-parse">${_escapeRhemaAttr(form)}${wordEn ? ` · “${_escapeRhemaAttr(wordEn)}”` : ''}</span></span>`;
    const jumpFn = inSandbox
      ? `closeSandboxWordDetail();jumpToRhemaVerse('${code}','${er.ch}','${er.v}',${strongs})`
      : `jumpToRhemaVerse('${code}','${er.ch}','${er.v}',${strongs})`;
    return `<div class="rhema-xref-verse-row rhema-occ-verse" onclick="${jumpFn}">
      <span class="rhema-xref-verse-ref">${_escapeRhemaAttr(bookName)} ${er.ch}:${er.v}${er.title ? ' <small>(title)</small>' : ''}</span>
      ${english}
      ${orig}
    </div>`;
  }).join('');

  const contentId = inSandbox ? 'ssWdContent' : 'rhemaTabContent';
  const content = document.getElementById(contentId);
  if (!content) return;
  const backFn = inSandbox ? "showSandboxWordTab('occurrences')" : "showRhemaTab('occurrences')";
  const readerVer = _rhemaReaderVersion();
  // Tell the reader when some verses are still in the on-device version.
  let note = '';
  if (_rhemaReaderVersionIsApi()) {
    const waiting = refs.some(r => _rhemaBVVerseText(code, r.ch, r.v).fallback);
    if (waiting) {
      const limited = typeof _vsTransLimited === 'function' && _vsTransLimited(readerVer);
      const scope = typeof _vsBookInScope === 'function' && !_vsBookInScope(readerVer, code);
      note = `<div class="rhema-xref-note">${scope ? `${_escapeRhemaAttr(readerVer)} doesn’t cover this book`
        : limited ? `${_escapeRhemaAttr(readerVer)} can’t load right now`
        : `Downloading ${_escapeRhemaAttr(readerVer)}…`} — showing ${_escapeRhemaAttr(_rhemaEnglishLabel())} meanwhile.</div>`;
    }
  }
  content.innerHTML = `
    <div class="rhema-xref-header">
      <button class="rhema-xref-back-btn" onclick="${backFn}">← Occurrences</button>
      <span class="rhema-xref-title">${bookName} · ${refs.length} verse${refs.length !== 1 ? 's' : ''}</span>
      <span class="rhema-occ-ver">${_escapeRhemaAttr(_rhemaBVVerseText(code, refs[0]?.ch || 1, refs[0]?.v || 1).ver || readerVer)}</span>
    </div>
    ${note}
    <div>${rows}</div>`;
}
