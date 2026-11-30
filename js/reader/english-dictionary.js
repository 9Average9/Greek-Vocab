// Reader: the bundled offline English dictionary.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Bundled offline English dictionary ─────────────────────────────────────────
// rhema-english-dictionary.js holds a definition for EVERY word in the MSB and
// BSB texts (WordNet glosses + curated biblical terms + generated name entries),
// so word meanings work offline and never come back empty.
const RHEMA_ENGLISH_DICT_VERSION = '3.0.417';
let _rhemaEnglishDictPromise = null;
function _rhemaEnsureEnglishDictionary() {
  if (window.RhemaEnglishDictionary) return Promise.resolve();
  if (_rhemaEnglishDictPromise) return _rhemaEnglishDictPromise;
  _rhemaEnglishDictPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'rhema-english-dictionary.js?v=' + RHEMA_ENGLISH_DICT_VERSION;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { _rhemaEnglishDictPromise = null; reject(new Error('dictionary load failed')); };
    document.head.appendChild(s);
  });
  return _rhemaEnglishDictPromise;
}
// Archaic English used by the KJV / Geneva / Douay-Rheims / ASV / RV 1885
// translations. The bundled dictionary is built from the MSB/BSB vocabulary,
// so these forms need their own entries (same [[pos, definition]] shape).
const RHEMA_ARCHAIC_ENGLISH_DEFS = {
  thee: [['pronoun', 'Archaic form of "you" (as the object of a verb or preposition): "I tell thee."']],
  thou: [['pronoun', 'Archaic form of "you" (as the subject, singular): "thou art."']],
  thy: [['determiner', 'Archaic form of "your" (singular): "thy word."']],
  thine: [['pronoun', 'Archaic form of "yours," or "your" before a vowel: "thine eyes."']],
  ye: [['pronoun', 'Archaic form of "you" (plural subject): "ye are the light of the world."']],
  hath: [['verb', 'Archaic form of "has."']],
  hast: [['verb', 'Archaic form of "have" (used with thou).']],
  hadst: [['verb', 'Archaic form of "had" (used with thou).']],
  doth: [['verb', 'Archaic form of "does."']],
  dost: [['verb', 'Archaic form of "do" (used with thou).']],
  didst: [['verb', 'Archaic form of "did" (used with thou).']],
  shalt: [['verb', 'Archaic form of "shall" (used with thou): "thou shalt not."']],
  wilt: [['verb', 'Archaic form of "will" (used with thou).']],
  art: [['verb', 'Archaic form of "are" (used with thou): "thou art."']],
  wast: [['verb', 'Archaic form of "were" (used with thou).']],
  wert: [['verb', 'Archaic form of "were" (used with thou).']],
  saith: [['verb', 'Archaic form of "says": "thus saith the LORD."']],
  spake: [['verb', 'Archaic past tense of "speak" — spoke.']],
  bade: [['verb', 'Past tense of "bid" — commanded, told.']],
  begat: [['verb', 'Archaic past tense of "beget" — became the father of.']],
  begotten: [['verb', 'Past participle of "beget" — fathered; "only begotten" = one-of-a-kind son.']],
  shew: [['verb', 'Archaic spelling of "show."']],
  shewed: [['verb', 'Archaic spelling of "showed."']],
  sheweth: [['verb', 'Archaic spelling of "shows."']],
  unto: [['preposition', 'Archaic form of "to": "he said unto them."']],
  thereof: [['adverb', 'Of it; of that: "the fruit thereof."']],
  therein: [['adverb', 'In it; in that place or thing.']],
  thereon: [['adverb', 'On it; on that.']],
  thereto: [['adverb', 'To it; in addition.']],
  hereafter: [['adverb', 'From now on; in the future.']],
  hitherto: [['adverb', 'Until now.']],
  wherefore: [['adverb', 'Why; for which reason: "wherefore didst thou doubt?"']],
  whence: [['adverb', 'From where; from which place.']],
  whither: [['adverb', 'To where; to which place.']],
  thither: [['adverb', 'To that place.']],
  hither: [['adverb', 'To this place; here.']],
  wherein: [['adverb', 'In which; in what.']],
  whereby: [['adverb', 'By which.']],
  whereof: [['adverb', 'Of which; of what.']],
  wherewith: [['adverb', 'With which.']],
  howbeit: [['conjunction', 'Nevertheless; however.']],
  peradventure: [['adverb', 'Perhaps; possibly.']],
  verily: [['adverb', 'Truly; certainly: "verily, verily, I say unto you."']],
  betwixt: [['preposition', 'Archaic form of "between."']],
  whosoever: [['pronoun', 'Whoever; any person who.']],
  whatsoever: [['pronoun', 'Whatever; anything that.']],
  wheresoever: [['adverb', 'Wherever.']],
  aught: [['pronoun', 'Anything at all.']],
  naught: [['pronoun', 'Nothing: "come to naught."']],
  nought: [['pronoun', 'Nothing: "set at nought."']],
  ere: [['preposition', 'Before (in time): "ere the harvest."']],
  oft: [['adverb', 'Often.']],
  nigh: [['adverb', 'Near; close: "the kingdom of God is nigh."']],
  yea: [['adverb', 'Yes; indeed; and more than that.']],
  nay: [['adverb', 'No; on the contrary.']],
  lo: [['interjection', 'Look! behold!']],
  hearken: [['verb', 'To listen attentively: "hearken unto me."']],
  hearkened: [['verb', 'Listened attentively; obeyed.']],
  brethren: [['noun', 'Archaic plural of "brother" — brothers; fellow believers.']],
  kine: [['noun', 'Archaic plural of "cow" — cattle.']],
  swine: [['noun', 'Pigs.']],
  raiment: [['noun', 'Clothing; garments.']],
  victuals: [['noun', 'Food; provisions.']],
  sepulchre: [['noun', 'A tomb; a burial chamber.']],
  holpen: [['verb', 'Archaic past participle of "help" — helped.']],
  wot: [['verb', 'Archaic form of "know": "I wot not."']],
  wist: [['verb', 'Archaic past tense of "know" — knew.']],
  trow: [['verb', 'To think or believe.']],
  ensample: [['noun', 'Archaic form of "example."']],
  ensamples: [['noun', 'Archaic form of "examples."']],
  morrow: [['noun', 'The next day: "on the morrow."']],
  twain: [['noun', 'Two: "the twain shall be one flesh."']],
  thrice: [['adverb', 'Three times.']],
  fro: [['adverb', 'Back; away (only in "to and fro").']],
  amongst: [['preposition', 'Among.']],
  whiles: [['conjunction', 'While.']],
  divers: [['adjective', 'Various; several: "divers diseases."']],
  sundry: [['adjective', 'Various; assorted.']],
  forasmuch: [['conjunction', 'Since; because (forasmuch as).']],
  insomuch: [['adverb', 'To such an extent (insomuch that).']],
  notwithstanding: [['conjunction', 'Nevertheless; in spite of that.']],
  haply: [['adverb', 'Perhaps; by chance.']],
  anon: [['adverb', 'At once; soon.']],
  straightway: [['adverb', 'Immediately; at once.']],
  privily: [['adverb', 'Secretly; privately.']],
  froward: [['adjective', 'Stubbornly contrary; perverse.']],
  goodly: [['adjective', 'Attractive; excellent; of fine quality.']],
  wax: [['verb', 'To grow or become: "waxed strong."']],
  waxed: [['verb', 'Grew; became: "waxed cold."']],
  suffer: [['verb', 'In archaic usage: to allow, permit: "suffer the little children to come."']],
  quick: [['adjective', 'In archaic usage: living, alive: "the quick and the dead."']],
  quickened: [['verb', 'Made alive; given life.']],
  quickeneth: [['verb', 'Makes alive; gives life.']],
  meet: [['adjective', 'In archaic usage: fitting, suitable, proper: "it was meet that we should make merry."']],
  wont: [['adjective', 'Accustomed; in the habit of: "as he was wont."']],
  list: [['verb', 'In archaic usage: to wish or please: "the wind bloweth where it listeth."']],
  listeth: [['verb', 'Wishes; pleases: "the wind bloweth where it listeth."']],
  durst: [['verb', 'Archaic past tense of "dare" — dared.']],
  gat: [['verb', 'Archaic past tense of "get" — got.']],
  clave: [['verb', 'Archaic past tense of "cleave" — clung to, or split.']],
  brake: [['verb', 'Archaic past tense of "break" — broke.']],
  drave: [['verb', 'Archaic past tense of "drive" — drove.']],
  sware: [['verb', 'Archaic past tense of "swear" — swore.']],
  bare: [['verb', 'Archaic past tense of "bear" — bore, carried, gave birth to.']],
  gird: [['verb', 'To fasten clothing with a belt, readying for action: "gird up your loins."']],
  girded: [['verb', 'Belted; made ready for action.']],
  girt: [['verb', 'Belted; fastened with a belt.']]
};

// WordNet stores senses by general-corpus frequency, which for a Bible reader
// often leads with irrelevant noise (a → the letter; niche computing / finance /
// heraldry senses; proper names collapsing to a modern celebrity). Gently reorder
// so the most broadly useful sense surfaces first — nothing is ever invented or
// dropped here, only re-ranked. A modern-person biography ("United States
// professional baseball player…") is a strong demote because those collide with
// biblical names (Aaron, Philip, …) where the real meaning lives in the Bible
// Dictionary card shown above the modern section.
const _RHEMA_ENGLISH_DEF_NOISE = [
  'baseball', 'basketball', 'hockey', 'in music', 'heraldry', 'stock exchange',
  'securities', 'long position', 'financial instrument', 'blood group',
  'blood type', 'ten billionth', 'angstrom', 'nautical mile', 'a genus of',
  'genus of', '(computing)', '(programming)', '(obsolete)'
];
const _RHEMA_ENGLISH_DEF_BIOGRAPHY = /^(united states|american|english|british|french|german|italian|russian|greek|dutch|spanish|scottish|irish|canadian|australian) .*\b(player|singer|actor|actress|author|writer|composer|musician|painter|general|politician|statesman|inventor|economist|physicist|philosopher|poet|dramatist|film maker|filmmaker|dancer|architect|chemist|mathematician|astronomer|naturalist|psychologist)\b/;
function _rhemaIsBiographyGloss(definition) {
  return _RHEMA_ENGLISH_DEF_BIOGRAPHY.test(String(definition || '').toLowerCase());
}
function _rhemaRankBundledEnglishDefs(defs) {
  const ranked = defs.map(([pos, definition], i) => {
    const p = String(pos || '').toLowerCase();
    const lower = String(definition || '').toLowerCase();
    let score = 100 - i;
    if (p === 'biblical') score += 200;          // curated theology is authoritative
    if (p === 'name') score += 6;
    if (['noun', 'verb', 'adjective', 'adverb'].includes(p)) score += 3;
    if (_rhemaIsBiographyGloss(definition)) score -= 160;
    if (_RHEMA_ENGLISH_DEF_NOISE.some(t => lower.includes(t))) score -= 120;
    return { pos, definition, example: '', score, i };
  });
  ranked.sort((a, b) => b.score - a.score || a.i - b.i);
  return ranked.map(({ pos, definition, example }) => ({ pos, definition, example }));
}

function _rhemaBundledEnglishDefs(word) {
  const entries = window.RhemaEnglishDictionary?.entries;
  if (!entries) return [];
  const clean = _rhemaCleanEnglishLookupWord(word);
  const defs = entries[clean]
    || entries[clean.replace(/'s$/, '').replace(/'$/, '')]
    || entries[clean.replace(/[^a-z'-]/g, '')]
    || [];
  // A lone "word"-tagged entry is the builder's placeholder for rare forms —
  // let the archaic map and stemming below beat it when they know the word.
  const placeholder = defs.length === 1 && defs[0][0] === 'word';
  if (defs.length && !placeholder) return _rhemaRankBundledEnglishDefs(defs);
  const asDefs = (list) => list.map(([pos, definition]) => ({ pos, definition, example: '' }));
  // Archaic forms from the KJV-family translations.
  const arch = RHEMA_ARCHAIC_ENGLISH_DEFS[clean] || RHEMA_ARCHAIC_ENGLISH_DEFS[clean.replace(/[^a-z'-]/g, '')];
  if (arch) return arch.map(([pos, definition]) => ({ pos, definition, example: '' }));
  // Generic -eth / -est verb endings (loveth → love, comest → come): define the
  // modern stem and say which form this is.
  const m = clean.match(/^([a-z]{2,})(eth|est)$/);
  if (m) {
    for (const stem of [m[1], m[1] + 'e', m[1].replace(/i$/, 'y'), m[1].replace(/([a-z])\1$/, '$1')]) {
      const base = entries[stem];
      if (base) {
        return base.map(([pos, definition]) => ({
          pos, definition: `Archaic form of "${stem}." ${definition}`, example: ''
        }));
      }
    }
  }
  // Nothing better than the placeholder — return it rather than nothing.
  return asDefs(defs);
}
function closeRhemaEnglishMeaning(e) {
  if (e && e.target !== document.getElementById('rhemaEnglishMeaningModal')) return;
  document.getElementById('rhemaEnglishMeaningModal')?.classList.remove('open');
  _rhemaClearVerseActionSelection();
}
function rhemaAddCurrentEnglishMeaningToStudy() {
  if (_rhemaCurrentEnglishMeaningWord) rhemaLogEnglishWord(_rhemaCurrentEnglishMeaningWord);
  document.getElementById('rhemaEnglishMeaningModal')?.classList.remove('open');
  _rhemaClearVerseActionSelection();
}
async function rhemaLogEnglishWord(word) {
  document.getElementById('rhemaWordPickModal')?.classList.remove('open');
  const studyId = await _rhemaRequireStudy();
  if (!studyId) {
    _rhemaClearVerseActionSelection();
    return;
  }
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
  await window.Studies?.logWord?.(studyId, uid, displayName, {
    lemma: word,
    strongs: 'en:' + word.toLowerCase(),
    surface: word,
    definition: '',
    translit: '',
    layer: 'english',
    verse: (typeof _rhemaMenuRef === 'string' && /^\S+ \d+:\d+$/.test(_rhemaMenuRef)) ? _rhemaMenuRef : ''
  });
  _rhemaClearVerseActionSelection();
  if (!_sandboxWordLogCache.some(w => String(w.strongs) === 'en:' + word.toLowerCase())) _sandboxWordLogCache.push({ strongs: 'en:' + word.toLowerCase(), surface: word, lemma: word, layer: 'english' });
  if (typeof _showStudyToast === 'function') _showStudyToast(`Saved “${word}” to your Word Log`);
}

function _rhemaCuratedScriptureNotesForKey(key) {
  const version = typeof _rhemaEnglishVersion === 'function' ? _rhemaEnglishVersion() : 'MSB';
  // The footnote data spells Mark "MRK" (USFM); the app's code is "MAR".
  const k = String(key || '').replace(/^MAR /, 'MRK ');
  const official = window.RhemaScriptureNotes?.[version]?.[k]
    || (version === 'MSB' ? window.RhemaScriptureNotes?.BSB?.[k] : null)
    || [];
  return official.map(item => ({
    ...item,
    ref: String(item.ref || '').replace(/^MRK /, 'MAR '),
    label: item.label || 'Scripture citation footnote.',
    type: item.type || 'scripture citation',
    source: item.source || `${version} official footnote`
  }));
}


function _rhemaInlineNoteHtml(book, chapter, verse) {
  const key = _rhemaXrefKeyForVerse(book, chapter, verse);
  let html = '';
  // The user's own note (tap to view date + text and edit).
  const mark = _rhemaCurMarks()[key];
  if (mark && mark.note) {
    const color = mark.noteColor || RHEMA_MARK_COLORS[0];
    html += `<button class="rhema-reader-note-btn rhema-reader-note-btn-user" style="--rhema-note-color:${color}" onclick="event.stopPropagation();rhemaOpenNoteFor('${_escapeRhemaAttr(book)}','${_escapeRhemaAttr(chapter)}','${_escapeRhemaAttr(verse)}', event)" title="Your note" aria-label="Your note"><span class="material-symbols-outlined">edit_note</span></button>`;
  }
  // Curated Scripture notes (editorial).
  const notes = _rhemaCuratedScriptureNotesForKey(key);
  if (notes.length) {
    const title = `${notes.length} Scripture note${notes.length === 1 ? '' : 's'}`;
    html += `<button class="rhema-reader-note-btn rhema-reader-note-btn-curated" onclick="event.stopPropagation();openRhemaReaderNote('${_escapeRhemaAttr(book)}','${_escapeRhemaAttr(chapter)}','${_escapeRhemaAttr(verse)}')" title="${title}" aria-label="${title}"><span class="material-symbols-outlined">sticky_note_2</span></button>`;
  }
  // Journey map: only on verses that fall on a curated story step (not the whole chapter).
  if (typeof _journeyMatchVerse === 'function' && _journeyMatchVerse(book, chapter, verse)) {
    html += `<button class="rhema-reader-note-btn rhema-reader-map-btn" onclick="event.stopPropagation();openJourneyPeek('${_escapeRhemaAttr(book)}','${_escapeRhemaAttr(chapter)}','${_escapeRhemaAttr(verse)}')" title="See this on the journey map" aria-label="Journey map"><span class="material-symbols-outlined">map</span></button>`;
  }
  // Atlas place pin: verses that name a place in the gazetteer (exact ref match).
  if (typeof _atlasPlacesForVerse === 'function' && _atlasPlacesForVerse(book, chapter, verse).length) {
    html += `<button class="rhema-reader-note-btn rhema-reader-place-btn" onclick="event.stopPropagation();openAtlasPeek('${_escapeRhemaAttr(book)}','${_escapeRhemaAttr(chapter)}','${_escapeRhemaAttr(verse)}')" title="See this place on the map" aria-label="Place on map"><span class="material-symbols-outlined">location_on</span></button>`;
  }
  // Genealogy: verses that record a person's family line get a little person
  // icon that opens the "Who's who" family-tree map focused on them.
  if (window.BibleGenealogy && typeof window.BibleGenealogy.personsForVerse === 'function') {
    const genPeople = window.BibleGenealogy.personsForVerse(book, chapter, verse);
    if (genPeople.length) {
      const who = genPeople.map(p => p.name).join(', ');
      const title = genPeople.length === 1
        ? `${who}'s genealogy — open the family tree`
        : `Genealogy of ${who} — open the family tree`;
      html += `<button class="rhema-reader-note-btn rhema-reader-genealogy-btn" onclick="event.stopPropagation();openGenealogyForVerse('${_escapeRhemaAttr(book)}','${_escapeRhemaAttr(chapter)}','${_escapeRhemaAttr(verse)}')" title="${_escapeRhemaAttr(title)}" aria-label="${_escapeRhemaAttr(title)}"><span class="material-symbols-outlined">family_history</span></button>`;
    }
  }
  return html;
}

function _rhemaDisplayRefFromKey(key) {
  if (typeof _xrefDisplay === 'function') return _xrefDisplay(key);
  const parsed = typeof _xrefParseRef === 'function' ? _xrefParseRef(key) : null;
  if (!parsed) return key;
  return `${_rhemaBookName(parsed.book)} ${parsed.chapter}:${parsed.verse}${parsed.endVerse ? '-' + parsed.endVerse : ''}`;
}

function _rhemaTextForRefKey(key) {
  if (typeof _xrefEnglishText === 'function') return _xrefEnglishText(key);
  const parsed = typeof _xrefParseRef === 'function' ? _xrefParseRef(key) : null;
  if (!parsed) return '';
  return _rhemaEnglishText(parsed.book, parsed.chapter, parsed.verse);
}

function openRhemaReaderNote(book, chapter, verse) {
  const key = _rhemaXrefKeyForVerse(book, chapter, verse);
  const notes = _rhemaCuratedScriptureNotesForKey(key);
  if (!notes.length) return;
  const existing = document.getElementById('rhemaReaderNoteSheet');
  if (existing) existing.remove();
  const sheet = document.createElement('div');
  sheet.id = 'rhemaReaderNoteSheet';
  sheet.className = 'rhema-reader-note-overlay';
  sheet.onclick = (event) => { if (event.target === sheet) closeRhemaReaderNote(); };
  sheet.innerHTML = `<div class="rhema-reader-note-card" onclick="event.stopPropagation()">
    <button class="sheet-x-close" onclick="closeRhemaReaderNote()"><span class="material-symbols-outlined">close</span></button>
    <div class="rhema-reader-note-head">
      <span class="material-symbols-outlined">sticky_note_2</span>
      <div><strong>${_escapeRhemaAttr(_rhemaDisplayRefFromKey(key))}</strong><small>Scripture note</small></div>
    </div>
    <p class="rhema-reader-note-source">${_escapeRhemaAttr(_rhemaEnglishText(book, chapter, verse))}</p>
    <div class="rhema-reader-note-actions">
      <button onclick="openRhemaReaderNoteTrail('${_escapeRhemaAttr(key)}','quoted')"><span class="material-symbols-outlined">route</span>Open as trail</button>
    </div>
    <div class="rhema-reader-note-groups">
      <section>
        <h4><span class="material-symbols-outlined">format_quote</span>Quoted / Alluded Scripture</h4>
        ${notes.map(item => `<button onclick="openRhemaReaderNoteRef('${_escapeRhemaAttr(key)}','${_escapeRhemaAttr(item.ref)}','quoted')">
          <strong>${_escapeRhemaAttr(_rhemaDisplayRefFromKey(item.ref))}</strong>
          <span>${_escapeRhemaAttr(_rhemaTextForRefKey(item.ref))}</span>
          <em><b>${_escapeRhemaAttr(item.type)}</b> - ${_escapeRhemaAttr(item.label)}</em>
        </button>`).join('')}
      </section>
    </div>
  </div>`;
  document.getElementById('rhemaModal')?.appendChild(sheet);
  requestAnimationFrame(() => sheet.classList.add('open'));
}

function openRhemaReaderNoteTrail(sourceRef, category = 'direct') {
  closeRhemaReaderNote();
  if (typeof openRhemaXrefTrailFromReader === 'function') {
    openRhemaXrefTrailFromReader(sourceRef, null, category);
    return;
  }
  const parsed = typeof _xrefParseRef === 'function' ? _xrefParseRef(sourceRef) : null;
  if (parsed) jumpToRhemaVerse(parsed.book, parsed.chapter, parsed.verse);
}

function openRhemaReaderNoteRef(sourceRef, ref, category = '') {
  const parsed = typeof _xrefParseRef === 'function' ? _xrefParseRef(ref) : null;
  if (!parsed) return;
  closeRhemaReaderNote();
  if (typeof openRhemaXrefTrailFromReader === 'function') {
    openRhemaXrefTrailFromReader(sourceRef, ref, category || null);
    return;
  }
  jumpToRhemaVerse(parsed.book, parsed.chapter, parsed.verse);
}

function closeRhemaReaderNote() {
  const sheet = document.getElementById('rhemaReaderNoteSheet');
  if (!sheet) return;
  sheet.classList.remove('open');
  setTimeout(() => sheet.remove(), 220);
}

function toggleRhemaHighlightBar() {
  _rhemaHighlightBarOn = !_rhemaHighlightBarOn;
  const bar = document.getElementById('rhemaHighlightBar');
  if (bar) bar.classList.toggle('hidden', !_rhemaHighlightBarOn);
  _syncWheelBtn('highlight', _rhemaHighlightBarOn);
  if (!_rhemaHighlightBarOn) {
    _rhemaPosHighlights.clear();
    renderRhemaVerse();
  } else {
    _rhemaFlowOn = false;
    document.getElementById('rhemaFlowBar')?.classList.add('hidden');
    _syncWheelBtn('flow', false);
    updateHighlightToolbar();
    _requestRhemaEnglishHighlightRender();
  }
}

let _rhemaPreserveScroll = false;
let _rhemaPreserveScrollTimer = null;
function _rhemaHoldScroll() {
  _rhemaPreserveScroll = true;
  clearTimeout(_rhemaPreserveScrollTimer);
  _rhemaPreserveScrollTimer = setTimeout(() => { _rhemaPreserveScroll = false; }, 600);
}
function toggleRhemaHighlight(cat) {
  _rhemaHoldScroll();
  if (_rhemaEnglishHighlightActive()) {
    const present = _rhemaEnglishPresentCats();
    const hasMatch = present.has(cat);
    if (_rhemaPosHighlights.has(cat)) {
      _rhemaPosHighlights.delete(cat);
    } else {
      if (!hasMatch) {
        const btn = document.querySelector(`.rhema-hl-pill[data-cat="${cat}"]`);
        if (btn) { btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 500); }
        return;
      }
      _rhemaPosHighlights.add(cat);
    }
    renderRhemaVerse();
    _requestRhemaEnglishHighlightRender();
    return;
  }

  let words;
  if (_rhemaFullChapter) {
    words = _rhemaOrigChapterWords(_rhemaBook, _rhemaChapter);
  } else {
    words = _rhemaOrigWords(_rhemaBook, _rhemaChapter, _rhemaVerse);
  }
  const hasMatch = words.some(w => _rhemaOriginalHighlightKey(w) === cat);

  if (_rhemaPosHighlights.has(cat)) {
    _rhemaPosHighlights.delete(cat);
  } else {
    if (!hasMatch) {
      // shake the button and bail
      const btn = document.querySelector(`.rhema-hl-pill[data-cat="${cat}"]`);
      if (btn) { btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 500); }
      return;
    }
    _rhemaPosHighlights.add(cat);
  }
  renderRhemaVerse();
}

function updateHighlightToolbar() {
  if (!_rhemaHighlightBarOn) return;
  if (_rhemaShowEnglish && !_rhemaSyntaxMode) {
    const present = _rhemaEnglishPresentCats();
    for (const cat of Object.keys(HIGHLIGHT_CATS)) {
      const btn = document.querySelector(`.rhema-hl-pill[data-cat="${cat}"]`);
      if (!btn) continue;
      const hasMatch = present.has(cat);
      const isActive = _rhemaPosHighlights.has(cat);
      btn.classList.toggle('hl-active',  isActive && hasMatch);
      btn.classList.toggle('hl-dimmed',  isActive && !hasMatch);
      btn.classList.toggle('hl-present', !isActive && hasMatch);
    }
    _requestRhemaEnglishHighlightRender();
    return;
  }
  let words;
  if (_rhemaFullChapter) {
    words = _rhemaOrigChapterWords(_rhemaBook, _rhemaChapter);
  } else {
    words = _rhemaOrigWords(_rhemaBook, _rhemaChapter, _rhemaVerse);
  }
  for (const cat of Object.keys(HIGHLIGHT_CATS)) {
    const btn = document.querySelector(`.rhema-hl-pill[data-cat="${cat}"]`);
    if (!btn) continue;
    const hasMatch = words.some(w => _rhemaOriginalHighlightKey(w) === cat);
    const isActive = _rhemaPosHighlights.has(cat);
    btn.classList.toggle('hl-active',  isActive && hasMatch);
    btn.classList.toggle('hl-dimmed',  isActive && !hasMatch);
    btn.classList.toggle('hl-present', !isActive && hasMatch);
  }
}

function _requestRhemaFlowRender() {
  if (!_rhemaFlowActive() || _rhemaEnglishNlp) return;
  const token = ++_rhemaEnglishHighlightRenderToken;
  _loadRhemaEnglishNlp().then(() => {
    if (token !== _rhemaEnglishHighlightRenderToken) return;
    _rhemaFlowCache.clear();
    updateRhemaFlowToolbar();
    renderRhemaVerse();
  }).catch(() => updateRhemaFlowToolbar());
}

function toggleRhemaFlowCompass() {
  _rhemaFlowOn = !_rhemaFlowOn;
  const bar = document.getElementById('rhemaFlowBar');
  if (bar) bar.classList.toggle('hidden', !_rhemaFlowOn);
  _syncWheelBtn('flow', _rhemaFlowOn);
  if (_rhemaFlowOn) {
    _rhemaHighlightBarOn = false;
    _rhemaPosHighlights.clear();
    document.getElementById('rhemaHighlightBar')?.classList.add('hidden');
    _syncWheelBtn('highlight', false);
    updateRhemaFlowToolbar();
    _requestRhemaFlowRender();
  }
  renderRhemaVerse();
  _syncToolWandIndicator();
}

function toggleRhemaFlowCat(cat) {
  if (!RHEMA_FLOW_CATS[cat]) return;
  const present = _rhemaFlowPresentCats();
  const hasMatch = present.has(cat);
  if (_rhemaFlowCats.has(cat)) {
    _rhemaFlowCats.delete(cat);
  } else {
    if (!hasMatch) {
      const btn = document.querySelector(`.rhema-flow-chip[data-flow-cat="${cat}"]`);
      if (btn) { btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 500); }
      return;
    }
    _rhemaFlowCats.add(cat);
  }
  updateRhemaFlowToolbar();
  renderRhemaVerse();
}

function updateRhemaFlowToolbar() {
  const bar = document.getElementById('rhemaFlowBar');
  if (!bar) return;
  const active = _rhemaFlowActive();
  bar.classList.toggle('hidden', !active);
  if (!active) return;
  const present = _rhemaFlowPresentCats();
  Object.keys(RHEMA_FLOW_CATS).forEach((cat) => {
    const btn = document.querySelector(`.rhema-flow-chip[data-flow-cat="${cat}"]`);
    if (!btn) return;
    const hasMatch = present.has(cat);
    const isActive = _rhemaFlowCats.has(cat);
    btn.classList.toggle('flow-active', isActive && hasMatch);
    btn.classList.toggle('flow-dimmed', isActive && !hasMatch);
    btn.classList.toggle('flow-present', !isActive && hasMatch);
  });
  const count = Array.from(present).length;
  const status = document.getElementById('rhemaFlowStatus');
  if (status) status.textContent = count ? `${count} flow ${count === 1 ? 'signal' : 'signals'} in view` : 'No strong signals in view';
  _requestRhemaFlowRender();
}
