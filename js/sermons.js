// Sermons: the Sermons page and the Sermon Workshop.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Sermons page ──────────────────────────────────────────────────────────────
let _savedSermons = [];

function _loadSavedSermons() {
  try { _savedSermons = JSON.parse(localStorage.getItem('savedSermons') || '[]'); } catch { _savedSermons = []; }
}

function _persistSavedSermons() {
  try { localStorage.setItem('savedSermons', JSON.stringify(_savedSermons)); } catch {}
}

function showNavPage_sermons() {
  _loadSavedSermons();
  _renderSermonsPage();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('sermonsPage')?.classList.add('active');
  setNavActive('sermons');
}

function _renderSermonsPage() {
  const grid = document.getElementById('sermonsGrid');
  const empty = document.getElementById('sermonsEmpty');
  if (!grid) return;
  if (!_savedSermons.length) {
    grid.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');
  grid.innerHTML = _savedSermons.slice().reverse().map((s, ri) => {
    const i = _savedSermons.length - 1 - ri;
    const date = s.savedAt ? new Date(s.savedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
    return `<div class="sermon-card">
      <div class="sermon-card-icon"><span class="material-symbols-outlined">edit_note</span></div>
      <span class="sermon-card-title">${_escHtml(s.title || 'Untitled')}</span>
      ${s.ref ? `<span class="sermon-card-ref">${_escHtml(s.ref)}</span>` : ''}
      ${date ? `<span class="sermon-card-meta">Saved ${date}</span>` : ''}
      <div class="sermon-card-actions">
        <button class="sermon-card-open-btn" onclick="openSavedSermon(${i})">Open</button>
        <button class="sermon-card-delete-btn" onclick="deleteSavedSermon(${i},event)" title="Delete"><span class="material-symbols-outlined">delete</span></button>
      </div>
    </div>`;
  }).join('');
}

function openSavedSermon(i) {
  _loadSavedSermons();
  const sermon = _savedSermons[i];
  if (!sermon) return;
  _swCurrentSermonIndex = i;
  openSermonWorkshop(sermon);
}

function deleteSavedSermon(i, e) {
  e?.stopPropagation();
  _loadSavedSermons();
  _savedSermons.splice(i, 1);
  _persistSavedSermons();
  _renderSermonsPage();
}

// ── Sermon Workshop ──────────────────────────────────────────────────────────
let _swSermonPoints = [];
let _swIllustrations = [];
let _swCrossRefs = [];
let _swCurrentSermonIndex = -1;
let _swRhemaOpen = false;
let _swAutosaveTimer = null;

function openSermonWorkshop(draft) {
  _desktopCollapseNav();
  const overlay = document.getElementById('sermonWorkshopOverlay');
  if (!overlay) return;
  _loadSermonDraft(draft || null);
  overlay.classList.remove('hidden');
  requestAnimationFrame(() => overlay.classList.add('open'));
}

function closeSermonWorkshop(skipSave) {
  const overlay = document.getElementById('sermonWorkshopOverlay');
  if (!overlay || (!overlay.classList.contains('open') && !overlay.classList.contains('sermon-rhema-hidden'))) return;
  if (!skipSave) saveSermonDraft();
  if (_sermonRhemaMode) _closeSermonRhemaMode();
  else if (_swRhemaOpen) closeSermonRhema();
  overlay.classList.remove('open', 'sermon-rhema-hidden');
  setTimeout(() => overlay.classList.add('hidden'), 320);
  _swCurrentSermonIndex = -1;
}

function saveAndCloseSermon() {
  const title = document.getElementById('swSermonTitle')?.value?.trim();
  if (!title) {
    const el = document.getElementById('swSermonTitle');
    if (el) { el.focus(); el.style.borderColor = '#e53e3e'; setTimeout(() => { el.style.borderColor = ''; }, 2000); }
    _showSwToast('Please give your sermon a title before saving.');
    return;
  }
  _loadSavedSermons();
  const draft = _collectSermonDraft();
  draft.savedAt = Date.now();
  if (_swCurrentSermonIndex >= 0 && _swCurrentSermonIndex < _savedSermons.length) {
    _savedSermons[_swCurrentSermonIndex] = draft;
  } else {
    _savedSermons.push(draft);
    _swCurrentSermonIndex = _savedSermons.length - 1;
  }
  _persistSavedSermons();
  // Close Rhema if open
  const rhemaModal = document.getElementById('rhemaModal');
  if (rhemaModal?.classList.contains('open')) { rhemaModal.classList.remove('open'); showBottomNav(); }
  closeSermonWorkshop(true);
  // Navigate to sermons page
  if (window.matchMedia('(min-width: 960px) and (pointer: fine)').matches) {
    showNavPage_sermons();
  }
}

function _showSwToast(msg) {
  const ind = document.getElementById('swAutosaveIndicator');
  if (ind) { ind.textContent = msg; setTimeout(() => { if (ind.textContent === msg) ind.textContent = ''; }, 3000); }
}

function switchSermonTab(tab) {
  document.querySelectorAll('.sw-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.sw-pane').forEach(p => p.classList.remove('active'));
  const paneMap = { outline: 'swPaneOutline', passage: 'swPanePassage', greek: 'swPaneGreek', crossrefs: 'swPaneCrossrefs', illustration: 'swPaneIllustration', application: 'swPaneApplication', notes: 'swPaneNotes' };
  document.getElementById(paneMap[tab])?.classList.add('active');
}

function addSermonPoint() {
  _swSermonPoints.push({ title: '', body: '' });
  _renderSermonPoints();
  saveSermonDraft();
}

function removeSermonPoint(i) {
  _swSermonPoints.splice(i, 1);
  _renderSermonPoints();
  saveSermonDraft();
}

function _renderSermonPoints() {
  const list = document.getElementById('swPointsList');
  if (!list) return;
  list.innerHTML = _swSermonPoints.map((pt, i) => `
    <div class="sw-point-item">
      <div style="flex:1;display:flex;flex-direction:column;gap:6px">
        <input class="sw-input" style="font-size:0.9rem;padding:9px 12px" placeholder="Point ${i+1} heading…" value="${_escHtml(pt.title||'')}" oninput="_swSermonPoints[${i}].title=this.value;saveSermonDraft()"/>
        <textarea class="sw-textarea" style="min-height:70px;font-size:0.9rem" placeholder="Development and supporting Scripture…" oninput="_swSermonPoints[${i}].body=this.value;saveSermonDraft()">${_escHtml(pt.body||'')}</textarea>
      </div>
      <button class="sw-point-remove" onclick="removeSermonPoint(${i})" title="Remove point"><span class="material-symbols-outlined">close</span></button>
    </div>`).join('');
}

function addSermonIllustration() {
  _swIllustrations.push({ text: '' });
  _renderSermonIllustrations();
  saveSermonDraft();
}

function _renderSermonIllustrations() {
  const list = document.getElementById('swIllustrationsList');
  if (!list) return;
  list.innerHTML = _swIllustrations.map((ill, i) => `
    <div class="sw-illustration-item">
      <div style="display:flex;justify-content:flex-end;margin-bottom:6px">
        <button class="sw-point-remove" onclick="_swIllustrations.splice(${i},1);_renderSermonIllustrations();saveSermonDraft()" title="Remove"><span class="material-symbols-outlined">close</span></button>
      </div>
      <textarea class="sw-textarea" style="min-height:80px" placeholder="Illustration ${i+1}…" oninput="_swIllustrations[${i}].text=this.value;saveSermonDraft()">${_escHtml(ill.text||'')}</textarea>
    </div>`).join('');
}

function addSermonCrossRef() {
  _swCrossRefs.push({ ref: '', note: '' });
  _renderSermonCrossRefs();
  saveSermonDraft();
}

function _renderSermonCrossRefs() {
  const list = document.getElementById('swCrossRefsList');
  if (!list) return;
  list.innerHTML = _swCrossRefs.map((cr, i) => `
    <div class="sw-crossref-item">
      <input placeholder="Reference…" value="${_escHtml(cr.ref||'')}" oninput="_swCrossRefs[${i}].ref=this.value;saveSermonDraft()"/>
      <textarea placeholder="Connection to the passage…" oninput="_swCrossRefs[${i}].note=this.value;saveSermonDraft()">${_escHtml(cr.note||'')}</textarea>
      <button class="sw-point-remove" style="margin-top:4px" onclick="_swCrossRefs.splice(${i},1);_renderSermonCrossRefs();saveSermonDraft()" title="Remove"><span class="material-symbols-outlined">close</span></button>
    </div>`).join('');
}

function _escHtml(s) {
  return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function saveSermonDraft() {
  clearTimeout(_swAutosaveTimer);
  _swAutosaveTimer = setTimeout(() => {
    const draft = _collectSermonDraft();
    try { localStorage.setItem('sermonWorkshopDraft', JSON.stringify(draft)); } catch {}
    const ind = document.getElementById('swAutosaveIndicator');
    if (ind) { ind.textContent = 'Draft saved'; setTimeout(() => { if (ind.textContent === 'Draft saved') ind.textContent = ''; }, 2000); }
  }, 600);
}

function _collectSermonDraft() {
  const g = id => document.getElementById(id)?.value || '';
  return {
    title: g('swSermonTitle'),
    ref: g('swScriptureRef'),
    mainPoint: g('swMainPoint'),
    introduction: g('swIntroduction'),
    conclusion: g('swConclusion'),
    points: _swSermonPoints,
    keyVerses: g('swKeyVerses'),
    structuralObs: g('swStructuralObs'),
    theological: g('swTheologicalContext'),
    historicalBg: g('swHistoricalBg'),
    greekNotes: g('swGreekNotes'),
    textualNotes: g('swTextualNotes'),
    grammarObs: g('swGrammarObs'),
    crossRefs: _swCrossRefs,
    illustrations: _swIllustrations,
    callToAction: g('swCallToAction'),
    applicationPoints: g('swApplicationPoints'),
    distortions: g('swDistortions'),
    generalNotes: g('swGeneralNotes'),
    rhemaPos: (_swRhemaOpen || _sermonRhemaMode) ? { book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse } : null
  };
}

function _loadSermonDraft(draft) {
  let d = draft;
  if (!d) {
    try { d = JSON.parse(localStorage.getItem('sermonWorkshopDraft') || '{}'); } catch { d = {}; }
  }
  _swSermonPoints = Array.isArray(d.points) ? d.points : [];
  _swIllustrations = Array.isArray(d.illustrations) ? d.illustrations.map(x => typeof x === 'string' ? { text: x } : x) : [];
  _swCrossRefs = Array.isArray(d.crossRefs) ? d.crossRefs : [];
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
  set('swSermonTitle', d.title); set('swScriptureRef', d.ref); set('swMainPoint', d.mainPoint);
  set('swIntroduction', d.introduction); set('swConclusion', d.conclusion);
  set('swKeyVerses', d.keyVerses); set('swStructuralObs', d.structuralObs);
  set('swTheologicalContext', d.theological); set('swHistoricalBg', d.historicalBg);
  set('swGreekNotes', d.greekNotes); set('swTextualNotes', d.textualNotes);
  set('swGrammarObs', d.grammarObs);
  set('swCallToAction', d.callToAction); set('swApplicationPoints', d.applicationPoints);
  set('swDistortions', d.distortions); set('swGeneralNotes', d.generalNotes);
  _renderSermonPoints();
  _renderSermonIllustrations();
  _renderSermonCrossRefs();
  switchSermonTab('outline');
  if (d.rhemaPos) {
    _rhemaBook = d.rhemaPos.book || _rhemaBook;
    _rhemaChapter = d.rhemaPos.chapter || _rhemaChapter;
    _rhemaVerse = d.rhemaPos.verse || _rhemaVerse;
  }
}

function exportSermonText() {
  const d = _collectSermonDraft();
  const lines = [];
  if (d.title) lines.push(`SERMON: ${d.title}`);
  if (d.ref) lines.push(`SCRIPTURE: ${d.ref}`);
  if (d.mainPoint) lines.push(`\nEXEGETICAL PROPOSITION:\n${d.mainPoint}`);
  if (d.introduction) lines.push(`\nINTRODUCTION:\n${d.introduction}`);
  if (d.points?.length) { lines.push('\nSTRUCTURAL POINTS:'); d.points.forEach((p,i) => { if (p.title||p.body) lines.push(`${i+1}. ${p.title||''}\n   ${p.body||''}`); }); }
  if (d.keyVerses) lines.push(`\nPASSAGE TEXT:\n${d.keyVerses}`);
  if (d.structuralObs) lines.push(`\nSTRUCTURAL OBSERVATIONS:\n${d.structuralObs}`);
  if (d.theological) lines.push(`\nTHEOLOGICAL CONTEXT:\n${d.theological}`);
  if (d.historicalBg) lines.push(`\nHISTORICAL BACKGROUND:\n${d.historicalBg}`);
  if (d.greekNotes) lines.push(`\nGREEK WORD STUDY:\n${d.greekNotes}`);
  if (d.textualNotes) lines.push(`\nTEXTUAL NOTES:\n${d.textualNotes}`);
  if (d.grammarObs) lines.push(`\nGRAMMAR OBSERVATIONS:\n${d.grammarObs}`);
  if (d.crossRefs?.length) { lines.push('\nCROSS-REFERENCES:'); d.crossRefs.forEach((cr,i) => { if (cr.ref||cr.note) lines.push(`${i+1}. ${cr.ref||''} \u2014 ${cr.note||''}`); }); }
  if (d.illustrations?.length) { lines.push('\nILLUSTRATIONS:'); d.illustrations.forEach((ill,i) => { const t=ill.text||ill; if(t) lines.push(`${i+1}. ${t}`); }); }
  if (d.callToAction) lines.push(`\nCALL TO FAITH / RESPONSE:\n${d.callToAction}`);
  if (d.applicationPoints) lines.push(`\nAPPLICATION:\n${d.applicationPoints}`);
  if (d.distortions) lines.push(`\nDOCTRINAL CORRECTION:\n${d.distortions}`);
  if (d.conclusion) lines.push(`\nCONCLUSION:\n${d.conclusion}`);
  if (d.generalNotes) lines.push(`\nRESEARCH NOTES:\n${d.generalNotes}`);
  const text = lines.join('\n');
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (d.title ? d.title.replace(/[^a-z0-9]/gi,'-').toLowerCase() : 'sermon') + '.txt';
  a.click();
  URL.revokeObjectURL(url);
}

// \u2500\u2500 Sermon Rhema \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
let _sermonRhemaMode = false;
let _sermonRhemaSavedPos = null;

function toggleSermonRhema() {
  if (_sermonRhemaMode) _closeSermonRhemaMode();
  else openSermonRhema();
}

function openSermonRhema() {
  _sermonRhemaMode = true;
  _swRhemaOpen = true;
  // Save global rhema position to restore when leaving
  _sermonRhemaSavedPos = { book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse };
  // Load sermon's saved rhema position if available
  try {
    const draft = JSON.parse(localStorage.getItem('sermonWorkshopDraft') || '{}');
    if (draft.rhemaPos) {
      _rhemaBook = draft.rhemaPos.book || _rhemaBook;
      _rhemaChapter = draft.rhemaPos.chapter || _rhemaChapter;
      _rhemaVerse = draft.rhemaPos.verse || _rhemaVerse;
    }
  } catch {}
  // Hide workshop overlay, show full Rhema with back-to-workshop button
  const overlay = document.getElementById('sermonWorkshopOverlay');
  if (overlay) overlay.classList.add('sermon-rhema-hidden');
  const backBtn = document.getElementById('rhemaWorkshopBackBtn');
  const homeBtn = document.querySelector('#rhemaSlide .rhema-back-btn');
  if (backBtn) backBtn.classList.remove('hidden');
  if (homeBtn) homeBtn.classList.add('hidden');
  showRhema();
}

function _closeSermonRhemaMode() {
  if (!_sermonRhemaMode) return;
  _sermonRhemaMode = false;
  _swRhemaOpen = false;
  // Save current Rhema position back to sermon draft
  try {
    const draft = JSON.parse(localStorage.getItem('sermonWorkshopDraft') || '{}');
    draft.rhemaPos = { book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse };
    localStorage.setItem('sermonWorkshopDraft', JSON.stringify(draft));
  } catch {}
  // Restore global position
  if (_sermonRhemaSavedPos) {
    _rhemaBook = _sermonRhemaSavedPos.book;
    _rhemaChapter = _sermonRhemaSavedPos.chapter;
    _rhemaVerse = _sermonRhemaSavedPos.verse;
    _sermonRhemaSavedPos = null;
  }
  // Restore Rhema header buttons
  const backBtn = document.getElementById('rhemaWorkshopBackBtn');
  const homeBtn = document.querySelector('#rhemaSlide .rhema-back-btn');
  if (backBtn) backBtn.classList.add('hidden');
  if (homeBtn) homeBtn.classList.remove('hidden');
  // Close Rhema and reopen workshop
  const modal = document.getElementById('rhemaModal');
  if (modal) modal.classList.remove('open');
  showBottomNav();
  const overlay = document.getElementById('sermonWorkshopOverlay');
  if (overlay) overlay.classList.remove('sermon-rhema-hidden');
}

function closeSermonRhema() {
  // Side panel no longer used; keep stub for safety
  _swRhemaOpen = false;
  saveSermonDraft();
}

function saveWritingModalToSermon() {
  const ta = document.getElementById('swmTextarea');
  const text = ta?.value?.trim();
  if (!text) { ta?.focus(); return; }
  const book = _swmSavedBook || _rhemaBook;
  const ch = _swmSavedChapter || _rhemaChapter;
  const vs = _swmSavedVerse || _rhemaVerse;
  const bookName = _rhemaBookName ? _rhemaBookName(book) : book;
  const ref = `${bookName} ${ch}:${vs}`;
  const el = document.getElementById('swGreekNotes');
  if (el) {
    const existing = el.value.trim();
    el.value = existing ? `${existing}\n\n[${ref}] ${text}` : `[${ref}] ${text}`;
    el.dispatchEvent(new Event('input'));
  }
  closeWritingModal();
}

function _renderSwrVerse() {
  if (typeof renderRhemaVerse === 'function') {
    const savedTarget = window._rhemaRenderTarget;
    window._rhemaRenderTarget = 'sermon';
    renderRhemaVerse();
    window._rhemaRenderTarget = savedTarget;
  }
}
