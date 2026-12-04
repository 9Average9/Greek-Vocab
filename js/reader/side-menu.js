// Reader: Rhema's guide in the side menu and the panel content.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Rhēma's guide in the side menu ──────────────────────────────────────────
// He turns up somewhere new each time the menu opens, in one of a few ways:
//   stand  – hovering in an empty strip (beside a section label, in the header
//            next to the title, at the foot of the menu)
//   peek   – peeking out from behind the close button, a lone tile, or the
//            panel's own edge (the peek pose has a flat cut edge, which is
//            tucked behind the thing he hides behind)
//   lean   – leaning a hand on the side of a lone tile
// Every spot is sized from the pose's real proportions and checked against
// all the menu's buttons (except the one he hides behind or leans on), so he
// never covers anything you can press. Tapping him: "ouch!", then the tours.
const RRP_STAND_POSES = ['point', 'wow', 'thumbs', 'cheer', 'think', 'inspect'];
let _rrpGuideLast = '';
function _rrpGuideEl(pane) {
  let g = pane.querySelector(':scope > .rrp-guide');
  if (!g) {
    const body = document.getElementById('rrpMainBody');
    if (body && typeof ResizeObserver !== 'undefined') {
      let t = 0;
      new ResizeObserver(() => { clearTimeout(t); t = setTimeout(_rrpGuideRecheck, 80); }).observe(body);
    }
    g = document.createElement('button');
    g.type = 'button';
    g.className = 'rrp-guide';
    g.setAttribute('aria-label', 'Tours: let the Rhēma guide show you around');
    g.title = 'Need a tour?';
    g.innerHTML = `<span class="rrp-guide-fig"><span class="rrp-guide-flip"><span class="rrp-guide-bob">
        <img class="rrp-guide-img" alt="" draggable="false" decoding="async">
        <img class="rrp-guide-spark" src="assets/mascot/guide-spark.webp" alt="" draggable="false" decoding="async">
      </span></span></span>`;
    g.querySelector('.rrp-guide-img').addEventListener('error', () => _rrpGuideSetPose(g, 'point', parseFloat(g.style.height) || 46));
    g.addEventListener('click', e => { e.stopPropagation(); _rrpGuidePoke(g); });
    pane.appendChild(g);
  }
  return g;
}
// Tapped: a quick "ouch!" jolt, then "What would you like to do?" (or the current challenge).
function _rrpGuidePoke(g) {
  if (g._poking) return;
  g._poking = true;
  const img = g.querySelector('.rrp-guide-img');
  g.dataset.prevPose = g.dataset.pose || 'point';
  _rrpGuideSetPose(g, 'ouch', parseFloat(g.style.height) || 46);
  g.classList.remove('poked'); void g.offsetWidth; g.classList.add('poked');
  setTimeout(() => {
    g._poking = false;
    g.classList.remove('poked');
    _rrpGuideSetPose(g, g.dataset.prevPose, parseFloat(g.style.height) || 46);
    if (window.RhemaChallenge) { closeRhemaReaderPanel?.(); RhemaChallenge.guideTap(); }
    else showReaderPanelSection('tours');
  }, 460);
}
function _rrpGuideSetPose(g, pose, h) {
  const ratio = GUIDE_POSES[pose] || GUIDE_POSES.point;
  const w = h / ratio;
  g.dataset.pose = pose;
  const img = g.querySelector('.rrp-guide-img');
  if (img && img.getAttribute('src') !== guidePoseSrc(pose)) img.setAttribute('src', guidePoseSrc(pose));
  // Keep his right edge (or left, when flipped) anchored while the pose changes width.
  if (g.dataset.anchor === 'right') g.style.left = (parseFloat(g.style.left) + (parseFloat(g.style.width) || w) - w) + 'px';
  g.style.width = w + 'px';
  g.style.height = h + 'px';
}
function _rrpTextRight(el) {
  let right = el.getBoundingClientRect().left;
  el.childNodes.forEach(n => {
    let r = null;
    if (n.nodeType === 3) { const rg = document.createRange(); rg.selectNodeContents(n); r = rg.getBoundingClientRect(); }
    else if (n.getBoundingClientRect) r = n.getBoundingClientRect();
    if (r && r.width) right = Math.max(right, r.right);
  });
  return right;
}
function _rrpGuideCandidates(pane) {
  const pr = pane.getBoundingClientRect();
  const st = pane.scrollTop;
  const X = v => v - pr.left, Y = v => v - pr.top + st;
  const out = [];
  // Sizes follow the thing he's next to: a small close button gets a small
  // peeker, a tall tile a taller one.
  const rnd = (lo, hi) => lo + Math.random() * Math.max(0, hi - lo);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const add = c => out.push(c);
  // 1) Standing in a free strip: random x inside [x0, x1], feet at `bottom`.
  const stand = (kind, x0, x1, bottom, h) => {
    for (let i = 0; i < 3; i++) {
      const pose = pick(RRP_STAND_POSES), w = h / GUIDE_POSES[pose];
      if (x1 - x0 < w) continue;
      const left = rnd(x0, x1 - w);
      add({ kind, mode: 'stand', pose, w, h, left: X(left), top: Y(bottom - h) });
    }
  };
  // Header: the free strip between the title and the header's right edge.
  const title = pane.querySelector('.rrp-header .rrp-title');
  const header = pane.querySelector('.rrp-header');
  if (title && header) {
    const hr = header.getBoundingClientRect();
    const padR = parseFloat(getComputedStyle(header).paddingRight) || 12;
    stand('hdr', _rrpTextRight(title) + 14, hr.right - padR, hr.bottom - 6, Math.max(34, Math.min(44, hr.height * 0.55)));
  }
  pane.querySelectorAll('#rrpMainBody .rrp-section-label').forEach((lab, i) => {
    const lr = lab.getBoundingClientRect();
    stand('lab' + i, _rrpTextRight(lab) + 14, lr.right - 12, lr.bottom - 2, 40);
  });
  // 3) A lone tile in a two-column grid leaves an empty cell beside it.
  pane.querySelectorAll('#rrpMainBody .rrp-grid').forEach(grid => {
    const tiles = [...grid.children].filter(t => t.offsetParent);
    if (tiles.length % 2 !== 1) return;
    const tile = tiles[tiles.length - 1];
    const tr = tile.getBoundingClientRect(), gr = grid.getBoundingClientRect();
    const cellR = gr.right - parseFloat(getComputedStyle(grid).paddingRight || 0);
    const mid = tr.top + tr.height / 2;
    // peek out from behind the tile's right edge (flipped: flat edge on his left)
    let h = Math.max(48, Math.min(90, tr.height * 0.95)), w = h / GUIDE_POSES.peek;
    add({ kind: 'tilePeek', mode: 'peek', pose: 'peek', flip: true, w, h, left: X(tr.right - 1), top: Y(mid - h * 0.425), anchor: tile, anchorSide: 'left' });
    // lean a hand on the tile's right side (flipped: hand reaching left)
    h = Math.max(48, Math.min(92, tr.height * 1.0)); w = h / GUIDE_POSES.lean;
    if (tr.right + 2 + w <= cellR) add({ kind: 'tileLean', mode: 'lean', pose: 'lean', flip: true, w, h, left: X(tr.right + 1), top: Y(mid - h * 0.385), anchor: tile, anchorSide: 'left' });
    // or just hang out in the empty cell
    stand('cell', tr.right + 14, cellR - 6, tr.bottom, Math.max(40, Math.min(tr.height * 0.78, 64)));
  });
  // 4) The foot of the menu: stand, or peek in from behind either panel edge
  //    (the pane clips him, so the cut edge sits right on the panel's edge).
  const room = pane.querySelector('#rrpMainBody .rrp-guide-room');
  if (room) {
    const rr = room.getBoundingClientRect();
    stand('foot', rr.left + 16, rr.right - 16, rr.bottom - 8, 56);
    const h = Math.min(74, rr.height - 6), w = h / GUIDE_POSES.peek;
    add({ kind: 'edgeR', mode: 'peek', pose: 'peek', w, h, left: pr.width - w + 2, top: Y(rr.top + 2), edge: true });
    add({ kind: 'edgeL', mode: 'peek', pose: 'peek', flip: true, w, h, left: -2, top: Y(rr.top + 2), edge: true });
  }
  const blockers = _rrpGuideBlockers(pane);
  return out.filter(c => {
    if (!c.edge && (c.left < 2 || c.left + c.w > pr.width - 2)) return false;
    if (c.top < 0) return false;
    return !_rrpGuideHits(blockers, c, c.anchor);
  });
}
// Never over anything you can press (or the text size slider).
function _rrpGuideBlockers(pane) {
  const pr = pane.getBoundingClientRect();
  const st = pane.scrollTop;
  return [...pane.querySelectorAll('button:not(.rrp-guide), a, input, select, textarea, [role="slider"], [onclick], .rrp-fs-pct')]
    .filter(el => el.offsetParent || el.getClientRects().length)
    .map(el => ({ el, r: el.getBoundingClientRect() })).filter(o => o.r.width && o.r.height)
    .map(({ el, r }) => ({ el, l: r.left - pr.left - 4, t: r.top - pr.top + st - 4, r: r.right - pr.left + 4, b: r.bottom - pr.top + st + 4 }));
}
function _rrpGuideHits(blockers, c, anchor) {
  return blockers.some(b => (!anchor || (b.el !== anchor && !anchor.contains(b.el) && !b.el.contains(anchor))) &&
    c.left < b.r && c.left + c.w > b.l && c.top < b.b && c.top + c.h > b.t);
}
// If the menu re-renders or reflows (a tool toggled, the font list opened) and
// something pressable ends up under him, he moves to another free spot.
function _rrpGuideRecheck() {
  const pane = document.querySelector('#rhemaReaderPanel .rrp-pane-main');
  const g = pane?.querySelector(':scope > .rrp-guide');
  if (!g || g._poking || !document.getElementById('rhemaReaderPanelOverlay')?.classList.contains('open')) return;
  const c = { left: parseFloat(g.style.left) || 0, top: parseFloat(g.style.top) || 0, w: parseFloat(g.style.width) || 0, h: parseFloat(g.style.height) || 0 };
  const anchorGone = g._anchor && !g._anchor.isConnected;
  if (g.classList.contains('away') || anchorGone || _rrpGuideHits(_rrpGuideBlockers(pane), c, g._anchor)) _rrpPlaceGuide();
}
function _rrpPlaceGuide() {
  const pane = document.querySelector('#rhemaReaderPanel .rrp-pane-main');
  if (!pane) return;
  const g = _rrpGuideEl(pane);
  _guidePreloadPoses();
  g.classList.remove('in', 'flip', 'm-stand', 'm-peek', 'm-lean', 'poked');
  const spots = _rrpGuideCandidates(pane);
  if (!spots.length) { g.classList.add('away'); return; }
  g.classList.remove('away');
  // Pick a kind of spot first (so peeks and leans come up as often as
  // standing), never the same kind twice in a row, then a spot of that kind.
  const kinds = [...new Set(spots.map(c => c.kind.replace(/\d+$/, '')))];
  const fresh = kinds.filter(k => k !== _rrpGuideLast);
  const kind = (fresh.length ? fresh : kinds)[Math.floor(Math.random() * (fresh.length ? fresh : kinds).length)];
  const pool = spots.filter(c => c.kind.replace(/\d+$/, '') === kind);
  const c = pool[Math.floor(Math.random() * pool.length)];
  _rrpGuideLast = kind;
  g._anchor = c.anchor || null;
  g.dataset.anchor = c.anchorSide || '';
  g.dataset.kind = kind;
  g.style.left = Math.round(c.left) + 'px';
  g.style.top = Math.round(c.top) + 'px';
  g.style.width = '';
  _rrpGuideSetPose(g, c.pose, c.h);
  g.style.left = Math.round(c.left) + 'px';
  g.classList.add('m-' + c.mode);
  if (c.flip) g.classList.add('flip');
  void g.offsetWidth;
  g.classList.add('in');
}
const RHEMA_TOURS = [
  { id: 'rhema', icon: 'auto_stories', title: 'Rhēma basics', desc: 'Reading, turning pages, search, and getting around.' },
  { id: 'verses', icon: 'touch_app', title: 'Tapping a verse', desc: 'Highlights, notes, compare, copy, define and interlinear.' },
  { id: 'reading', icon: 'tune', title: 'The menu', desc: 'Greek and Hebrew, reading helpers, your saved stuff, text size.' },
  { id: 'wordstudy', icon: 'menu_book', title: 'Greek words', desc: 'What a word means here, its parsing, and everywhere it shows up.' },
  { id: 'study', icon: 'layers', title: 'Study tools', desc: 'Phrasing, Word Log, Trails and Workspace.', account: true },
  { id: 'xref', icon: 'hub', title: 'Cross references', desc: 'Tap a verse, then Cross references: find verses that connect and follow the trail.' },
  { id: 'wordlib', icon: 'local_library', title: 'Word Library', desc: 'Look up any Greek word, any way you can spell it.' }
];
function _rhemaToursHtml() {
  const rows = RHEMA_TOURS.filter(t => !t.account || !_guestMode).map(t =>
    `<button class="rrp-tour" onclick="rhemaStartTour('${t.id}')">
      <span class="rrp-tour-ico"><span class="material-symbols-outlined">${t.icon}</span></span>
      <span class="rrp-tour-copy"><strong>${t.title}</strong><small>${t.desc}</small></span>
      <span class="material-symbols-outlined rrp-chev">play_arrow</span>
    </button>`).join('');
  return `<div class="rrp-tours-hero">
      <span class="rrp-tours-guide" aria-hidden="true"><img src="assets/mascot/guide-wow.webp" alt="" draggable="false"></span>
      <p class="rrp-tours-say">Pick a tour and I’ll walk you through it!</p>
    </div>
    <div class="rrp-tours">${rows}</div>`;
}
function rhemaStartTour(id) {
  // Picking a tour puts away any tour already on screen (say the first-time
  // basics tour), so two never run on top of each other.
  if (!document.getElementById('rhemaCoachOverlay')?.classList.contains('hidden')) _endRhemaCoach();
  if (_appCoachSteps.length && !_appCoachFinishing) _endAppCoach();
  window.rhemaWordStudyTourClose?.();
  closeRhemaReaderPanel();
  const go = fn => setTimeout(fn, 380);
  if (id === 'rhema') go(() => startRhemaCoach(true));
  else if (id === 'verses') go(() => startVerseCoach());
  else if (id === 'reading') go(() => startReadingToolsCoach());
  else if (id === 'study') go(async () => { if (await _rhemaRequireStudy()) startStudyRhemaCoach(true); });
  else if (id === 'xref') go(() => openRhemaCrossReferences(true));
  else if (id === 'syntax') go(() => {
    // The tree needs a New Testament verse in verse view.
    if (!isRhemaNTBook(_rhemaBook)) { _rhemaBook = 'JOH'; _rhemaChapter = '1'; _rhemaVerse = '1'; syncRhemaPicker?.(); renderRhemaVerse(); }
    if (_rhemaShowEnglish) rhemaLanguagePick('greek');
    let tries = 0;
    setTimeout(() => {
      if (_rhemaFullChapter) toggleRhemaChapterMode();
      if (!_rhemaSyntaxMode) toggleWheelTool('syntax');
    }, 700);
    let moved = false;
    const wait = setInterval(() => {
      if (!document.querySelector('.rsx-dg-node')) { if (++tries > 40) clearInterval(wait); return; }
      // The tour shows the arrows between clauses; a one-clause verse has none,
      // so hop to John 1:1, which does.
      if (!document.querySelector('.rsx-dg-arm') && !moved) {
        moved = true;
        _rhemaBook = 'JOH'; _rhemaChapter = '1'; _rhemaVerse = '1';
        syncRhemaPicker?.(); renderRhemaVerse();
        return;
      }
      clearInterval(wait); _coachSyntaxDone = false; startRhemaSyntaxCoach(true);
    }, 150);
  });
  else if (id === 'wordlib') go(() => startWordLibraryCoach(true));
  else if (id === 'wordstudy') go(() => {
    // Open a well-known word (λόγος) and run the word-study tour on it.
    if (typeof rhemaOpenWordStudy !== 'function') return;
    rhemaOpenWordStudy('3056');
    let tries = 0;
    const wait = setInterval(() => {
      const root = document.querySelector('#rhemaSheet.open .ws[id^="ws"]');
      if (root && root.offsetParent) { clearInterval(wait); setTimeout(() => window.rhemaWordStudyTour?.(root.id, true), 350); }
      else if (++tries > 40) clearInterval(wait);
    }, 150);
  });
}
function showReaderPanelSection(section) {
  const panel = document.getElementById('rhemaReaderPanel');
  if (!panel) return;
  if (section === 'main') { panel.classList.remove('sub-open'); return; }
  if (section === 'crossrefs') {
    // Cross references is a full Scripture-Trail experience — hand off to it.
    closeRhemaReaderPanel();
    setTimeout(() => { if (typeof openRhemaCrossReferences === 'function') openRhemaCrossReferences(); }, 220);
    return;
  }
  const title = document.getElementById('rrpSubTitle');
  const body = document.getElementById('rrpSubBody');
  if (section === 'tours') {
    if (title) title.textContent = 'Tours';
    if (body) body.innerHTML = _rhemaToursHtml();
    panel.classList.add('sub-open');
    return;
  }
  if (section === 'meanings') {
    // Saved Greek meanings (from any Word Study) — rendered by rhema-word-study.js.
    if (title) title.textContent = 'Saved meanings';
    if (body) body.innerHTML = typeof rhemaSavedMeaningsHtml === 'function' ? rhemaSavedMeaningsHtml() : '';
    panel.classList.add('sub-open');
    return;
  }
  if (title) title.textContent = section === 'notes' ? 'Notes' : 'Highlights';
  if (body) body.innerHTML = _rhemaReaderMarksHtml(section);
  panel.classList.add('sub-open');
}

// ── Panel content: Reader (read mode) vs Study tools ──
function _rhemaFontControlsHtml() {
  return `<div class="rrp-section-label"><span>Text size</span><span class="rrp-fs-pct" id="rrpFsPct">100%</span></div>
    <div class="rrp-fontsize">
      <button class="rrp-fs-btn" onclick="rhemaReaderFontStep(-1)" aria-label="Smaller text"><span style="font-size:0.85rem">A</span></button>
      <div class="rrp-fs-track" id="rrpFsTrack" role="slider" tabindex="0" aria-label="Text size"
           aria-valuemin="0" aria-valuemax="${RHEMA_READER_FONT_STEPS.length - 1}"
           onpointerdown="rhemaReaderFontSizeDragStart(event)"
           onkeydown="rhemaReaderFontSizeKey(event)">
        <div class="rrp-fs-fill" id="rrpFsFill"></div><div class="rrp-fs-knob" id="rrpFsKnob"></div>
      </div>
      <button class="rrp-fs-btn" onclick="rhemaReaderFontStep(1)" aria-label="Larger text"><span style="font-size:1.3rem">A</span></button>
    </div>
    <div class="rrp-section-label">Font</div>
    <div class="rrp-fontpicker" id="rrpFontPicker"></div>`;
}
// Saved words live in the Word Log now. A device that still holds meanings
// saved the old way (a guest, before signing up) keeps a row to see them.
function _rhemaOldSavedMeaningsRow() {
  let n = 0;
  try { const l = JSON.parse(localStorage.getItem('rhemaSavedMeanings') || '[]'); n = Array.isArray(l) ? l.length : 0; } catch {}
  return n ? `<button class="rrp-row" onclick="showReaderPanelSection('meanings')"><span class="material-symbols-outlined rrp-row-icon">bookmarks</span><span class="rrp-row-label">Saved meanings</span><span class="material-symbols-outlined rrp-chev">chevron_right</span></button>` : '';
}
function _rhemaReadPanelHtml() {
  return `<div class="rrp-list">
      <button class="rrp-row" onclick="showReaderPanelSection('highlights')"><span class="material-symbols-outlined rrp-row-icon">ink_highlighter</span><span class="rrp-row-label">Highlights</span><span class="material-symbols-outlined rrp-chev">chevron_right</span></button>
      <button class="rrp-row" onclick="showReaderPanelSection('notes')"><span class="material-symbols-outlined rrp-row-icon">sticky_note_2</span><span class="rrp-row-label">Notes</span><span class="material-symbols-outlined rrp-chev">chevron_right</span></button>
      ${_rhemaOldSavedMeaningsRow()}
    </div>
    ${_rhemaFontControlsHtml()}`;
}

// Study tool descriptors — availability mirrors the tool-wheel sync rules so an
// unavailable tool (e.g. the syntax tree in the Old Testament / Hebrew) shows a
// reason instead of acting.
function _rhemaStudyTools() {
  const isOT = isRhemaOTBook(_rhemaBook);
  const isNT = isRhemaNTBook(_rhemaBook);
  const hebrew = isOT && getCurrentOriginalLanguageLayer() === 'hebrew';
  const orig = hebrew ? 'Hebrew' : 'Greek';
  const tools = [
    // The syntax tree and Hebrew "Who Does What" were retired.
    { id: 'pos', label: 'Parts of Speech', icon: 'ink_highlighter', active: _rhemaHighlightBarOn, reason: '',
      action: () => toggleWheelTool('highlight') },
    { id: 'font', label: 'Font', icon: 'match_case', active: false, reason: '',
      action: () => openRhemaFontSheet() },
    // Greek/Hebrew Only shows only while the original language is on screen.
    ...(!_rhemaShowEnglish ? [{ id: 'greek', label: `${orig} Only`, icon: 'translate', active: _rhemaGreekOnly, reason: '',
      action: () => toggleWheelTool('greek-only') }] : []),
    // Words open as a quick card; this makes them open straight in Study mode.
    { id: 'studymode', label: 'Study Mode', icon: 'school', active: _rhemaStudyDefault(), reason: '',
      action: () => _rhemaPanelToast(rhemaToggleStudyDefault()
        ? 'Words now open in Study mode.'
        : 'Words now open as a quick card.') },
    { id: 'chapter', label: 'Chapter View', icon: 'article', active: _rhemaFullChapter, reason: '',
      action: () => toggleRhemaChapterMode() },
    { id: 'critical', label: _rhemaTextMode === 'critical' ? 'Majority Text' : 'Critical Text', icon: 'difference',
      active: _rhemaTextMode === 'critical',
      reason: !isNT ? 'The critical text is only available for the New Testament.'
            : _rhemaShowEnglish ? 'Switch to Greek to choose a text type.' : '',
      action: () => toggleWheelTool('critical') }
  ];
  // Multi-view: up to six Rhēmas side by side (not inside a Multi-view window).
  if (!window.RHEMA_MV_SLOT) tools.push({ id: 'multiview', label: 'Multi-view', icon: 'dashboard', active: false, reason: '',
    action: () => { try { closeRhemaReaderPanel(); } catch {} rhemaOpenMultiView(); } });
  return tools;
}
function _rhemaStudyTileHtml(t) {
  const cls = ['rrp-tile'];
  if (t.active) cls.push('on');
  if (t.reason) cls.push('is-disabled');
  return `<button class="${cls.join(' ')}" data-tool="${t.id}" onclick="rhemaStudyTool('${t.id}',event)">
      <span class="material-symbols-outlined">${t.icon}</span>
      <span>${t.label}</span>${t.active ? '<em>On</em>' : ''}
    </button>`;
}
function _rhemaStudyToolsGridHtml() {
  // Always available in the reader; everything saves to the reader's study.
  // (Guests have no account to save to, so the study tools stay hidden.)
  if (_guestMode) return '';
  if (typeof _sermonRhemaMode !== 'undefined' && _sermonRhemaMode) return '';
  const btn = (tool, icon, label) =>
    `<button class="rrp-study-btn" onclick="openStudyTool('${tool}')">
      <span class="material-symbols-outlined">${icon}</span><span>${label}</span>
    </button>`;
  return `<div class="rrp-section-label">${_studySandboxId ? 'This study' : 'Your study'}</div>
    <div class="rrp-study-grid">
      ${btn('phrasing', 'account_tree', 'Phrasing')}
      ${btn('wordlog', 'dictionary', 'Word Log')}
      ${btn('trails', 'route', 'Trails')}
      ${btn('workspace', 'layers', 'Workspace')}
    </div>`;
}
function _rhemaStudyPanelHtml() {
  const tools = _rhemaStudyTools();
  const pick = ids => tools.filter(t => ids.includes(t.id)).map(_rhemaStudyTileHtml).join('');
  const display = pick(['pos', 'font', 'greek', 'studymode']);
  const textTiles = pick(['chapter', 'critical']);
  return `${_rhemaStudyToolsGridHtml()}
    <div class="rrp-section-label">Display</div>
    <div class="rrp-grid">${display}</div>
    <div class="rrp-section-label">Text</div>
    <div class="rrp-grid">${textTiles}</div>
    <div class="rrp-section-label">Language</div>
    ${_rhemaLanguageBarHtml()}
    <div class="rrp-section-label">Study</div>
    <div class="rrp-list">
      <button class="rrp-row" onclick="closeRhemaReaderPanel();setTimeout(openWordLibrary,220)"><span class="material-symbols-outlined rrp-row-icon">local_library</span><span class="rrp-row-label">Word Library</span><span class="material-symbols-outlined rrp-chev">chevron_right</span></button>
      <button class="rrp-row" onclick="startRhemaCopyMode()"><span class="material-symbols-outlined rrp-row-icon">content_copy</span><span class="rrp-row-label">Copy verse</span></button>
    </div>
    <div class="rrp-section-label">Marks</div>
    <div class="rrp-list">
      <button class="rrp-row" onclick="showReaderPanelSection('highlights')"><span class="material-symbols-outlined rrp-row-icon">ink_highlighter</span><span class="rrp-row-label">Highlights</span><span class="material-symbols-outlined rrp-chev">chevron_right</span></button>
      <button class="rrp-row" onclick="showReaderPanelSection('notes')"><span class="material-symbols-outlined rrp-row-icon">sticky_note_2</span><span class="rrp-row-label">Notes</span><span class="material-symbols-outlined rrp-chev">chevron_right</span></button>
      ${_rhemaOldSavedMeaningsRow()}
    </div>`;
}
function rhemaStudyTool(id, ev) {
  const t = _rhemaStudyTools().find(x => x.id === id);
  if (!t) return;
  if (t.reason) {
    const tile = ev && ev.currentTarget;
    if (tile) { tile.classList.add('shake'); setTimeout(() => tile.classList.remove('shake'), 450); }
    _rhemaPanelToast(t.reason);
    return;
  }
  t.action();
  _renderRhemaPanelMain();
}
// One toggle bar for the reading language. NT: English / Greek. OT: English /
// Hebrew / Greek, where Greek is the Septuagint (LXX) layer.
function _rhemaLanguageBarHtml() {
  const isOT = isRhemaOTBook(_rhemaBook);
  const showEng = !!_rhemaShowEnglish;
  const seg = (label, on, target) =>
    `<button class="rrp-seg-btn${on ? ' on' : ''}" onclick="rhemaLanguagePick('${target}')">${label}</button>`;
  let bar = seg('English', showEng, 'english');
  if (isOT) {
    const lxx = _rhemaOTLayer === 'lxx';
    bar += seg('Hebrew', !showEng && !lxx, 'hebrew');
    bar += seg('Greek', !showEng && lxx, 'lxx');
  } else {
    bar += seg('Greek', !showEng, 'greek');
  }
  return `<div class="rrp-seg">${bar}</div>`;
}
function rhemaLanguagePick(target) {
  if (target === 'english') {
    if (!_rhemaShowEnglish) toggleRhemaEnglish();
  } else if (target === 'greek') {            // NT original
    if (_rhemaShowEnglish) toggleRhemaEnglish();
  } else if (target === 'hebrew' || target === 'lxx') {  // OT layers
    if (_rhemaOTLayer !== target) setRhemaOTLayer(target);
    if (_rhemaShowEnglish) toggleRhemaEnglish();
  }
  _renderRhemaPanelMain();
}
function _rhemaPanelToast(msg) {
  const t = document.getElementById('rrpToast');
  if (!t) return;
  t.textContent = msg;
  t.classList.remove('show');
  void t.offsetWidth;
  t.classList.add('show');
  clearTimeout(_rhemaPanelToast._t);
  _rhemaPanelToast._t = setTimeout(() => t.classList.remove('show'), 2600);
}
