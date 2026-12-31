// Profile: the You page, profile editing, ranks, badges, avatar picker and profile info.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

function showProfileMenu() {
  showNavPage('profile');
}

function hideProfileMenu() {
  // Go back to home if we're on the profile page
  if (document.getElementById('profilePage')?.classList.contains('active')) {
    showNavPage('home');
  }
  // Also close the modal if it somehow got opened
  document.getElementById('profileModal')?.classList.remove('open');
}

function closeProfileModal(event) {
  if (event.target.id === "profileModal") {
    hideProfileMenu();
  }
}


function showProfileValidationMessage(message) {
  let messageBox = document.getElementById("profileValidationMessage");

  if (!messageBox) {
    messageBox = document.createElement("p");
    messageBox.id = "profileValidationMessage";
    messageBox.className = "profile-validation-message";

    const saveBtn = document.getElementById("saveProfileBtn");
    saveBtn.insertAdjacentElement("beforebegin", messageBox);
  }

  messageBox.textContent = message;
}

function setProfileColor(color) {
  profileData.color = color;
  saveProfileData();
  syncUserData();
  updateProfileUI();
  _pcSync();
}

// The profile color sheet: your guide wears the color as you try it on. A tap,
// or letting go of a slider, saves it.
const PC_COLORS = [["#ef4444", "Red"], ["#f97316", "Orange"], ["#d4a93a", "Gold"], ["#22c55e", "Green"], ["#14b8a6", "Teal"], ["#4f8cff", "Blue"], ["#2b3f8f", "Navy"], ["#8b5cf6", "Purple"], ["#ec4899", "Pink"], ["#861434", "Wine"], ["#8a5a3c", "Brown"], ["#39404d", "Charcoal"]];
let _pcNow = "";
function _pcHsl(hex) { const [h, s, l] = _robeHsl(guideHex(hex)); return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)]; }
function _pcHex(h, s, l) {
  s /= 100; l /= 100;
  const f = n => { const k = (n + h / 30) % 12; return Math.round((l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, "0"); };
  return `#${f(0)}${f(8)}${f(4)}`;
}
function _pcDraw() {
  const grid = document.getElementById("pcGrid");
  if (!grid) return;
  if (!grid.children.length) grid.innerHTML = PC_COLORS.map(([c, n]) => `<button type="button" data-c="${c}" style="--c:${c}" onclick="setProfileColor('${c}')" aria-label="${n}"><i><span class="material-symbols-outlined">check</span></i></button>`).join("");
  document.getElementById("pcName").textContent = (profileData.displayName || "You").split(/\s+/)[0];
  _pcSync();
}
function _pcSync() {
  const grid = document.getElementById("pcGrid");
  if (!grid?.children.length) return;
  const hex = guideColor(), [h, s, l] = _pcHsl(hex), hue = document.getElementById("pcHue"), shade = document.getElementById("pcShade");
  [...grid.children].forEach(b => { const on = b.dataset.c === hex; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  if (s > 6) hue.value = h;
  shade.value = 100 - l;
  _pcWear(hex);
}
function _pcWear(hex) {
  const sheet = document.getElementById("youSheetColor");
  sheet.style.setProperty("--c", hex);
  sheet.style.setProperty("--ink", _tfInk(hex));
  sheet.style.setProperty("--hue", document.getElementById("pcHue").value);
  _pcNow = hex;
  if (_pcWear.busy) return;                                      // one coat at a time; the last color wins
  _pcWear.busy = true;
  const go = () => { const c = _pcNow; guideRobePaint(document.getElementById("pcGuide"), "trail-cheer", c).catch(() => {}).then(() => { if (_pcNow !== c) requestAnimationFrame(go); else _pcWear.busy = false; }); };
  go();
}
function pcSlide(save) {
  const s = _pcHsl(_pcNow)[1], hex = _pcHex(+document.getElementById("pcHue").value, Math.max(62, Math.min(90, s)), 100 - document.getElementById("pcShade").value);
  document.querySelectorAll("#pcGrid .on").forEach(b => b.classList.remove("on"));
  if (save) setProfileColor(hex); else _pcWear(hex);
}

function saveProfileData() {
  localStorage.setItem("profileData", JSON.stringify(profileData));
}

const PROFILE_RANKS = [
  { xp: 0, title: "Beginner", desc: "Starting your Koine Greek journey." },
  { xp: 250, title: "Letter Reader", desc: "Greek letters are becoming familiar." },
  { xp: 600, title: "Word Builder", desc: "Vocabulary recognition is taking shape." },
  { xp: 1000, title: "Phrase Reader", desc: "You are beginning to read connected Greek." },
  { xp: 1500, title: "Text Apprentice", desc: "You can follow basic Greek structure." },
  { xp: 2200, title: "Koine Reader", desc: "You are reading with growing confidence." },
  { xp: 3000, title: "NT Greek Reader", desc: "You are steadily working with New Testament Greek." },
  { xp: 4000, title: "Greek Interpreter", desc: "You are reading with structure, context, and care." },
  { xp: 5500, title: "Syntax Tracker", desc: "You are noticing how Greek clauses fit together." },
  { xp: 7500, title: "Text Analyst", desc: "Your study now blends vocabulary, parsing, and context." },
  { xp: 10000, title: "Koine Specialist", desc: "You are building durable Greek reading habits." },
  { xp: 13500, title: "Scripture Linguist", desc: "You can trace meaning through forms, syntax, and discourse." },
  { xp: 17500, title: "Greek Exegete", desc: "You are reading with careful grammatical judgment." },
  { xp: 22500, title: "Rhema Scholar", desc: "You are using lessons, drills, and translation together." },
  { xp: 30000, title: "Koine Strategist", desc: "Greek structure is becoming a working tool." },
  { xp: 40000, title: "Textual Craftsman", desc: "You are steadily building advanced reading skill." },
  { xp: 55000, title: "Greek Sage", desc: "You have sustained a serious long-term Greek practice." },
  { xp: 75000, title: "Master Reader", desc: "You are moving through Greek with deep discipline." },
  { xp: 100000, title: "Rhema Master", desc: "A high-level milestone for exceptional Greek study." },
  { xp: 150000, title: "Koine Luminary", desc: "A rare rank for extraordinary consistency." },
  { xp: 250000, title: "Rhema Legend", desc: "A summit rank for a long, serious Greek journey." }
];

function getRankIconFromXP(xp) {
  let icon = PROFILE_RANKS[0].icon;
  PROFILE_RANKS.forEach(rank => { if (xp >= rank.xp) icon = rank.icon; });
  return icon;
}

function getProfileTitleFromXP(xp) {
  let currentRank = PROFILE_RANKS[0];

  PROFILE_RANKS.forEach(rank => {
    if (xp >= rank.xp) {
      currentRank = rank;
    }
  });

  return currentRank.title;
}

function updateProfileUI() {
  _applyProfileAvatar();

  const displayName = profileData.displayName || "Friend";
  const username = localStorage.getItem("authUsername") || "";

  document.getElementById("profileDisplayName").textContent = displayName;

  const usernameEl = document.getElementById("profileUsername");
  if (usernameEl) usernameEl.textContent = username ? `@${username}` : "";

  const titleTextEl = document.getElementById("profileTitleText");
  if (titleTextEl) titleTextEl.textContent = getProfileTitle();
  else document.getElementById("profileTitle").textContent = getProfileTitle();
  const rankIconEl = document.getElementById("profileRankIcon");
  if (rankIconEl) rankIconEl.textContent = getRankIconFromXP(profileData.xp || 0);

  const xpText = document.getElementById("profileXPText");
  if (xpText) xpText.textContent = `${profileData.xp} XP`;

  const newGreekBtn = document.getElementById("newGreekBtn");
  const basicGreekBtn = document.getElementById("basicGreekBtn");
  if (newGreekBtn && basicGreekBtn) {
    newGreekBtn.classList.toggle("selected", profileData.greekExperience !== "basic");
    basicGreekBtn.classList.toggle("selected", profileData.greekExperience === "basic");
  }

  document.documentElement.style.setProperty("--profile-color", profileData.color);
  guideRobeRefresh();                                            // the guide's robe matches (js/guide-robe.js)

  const fill = document.getElementById("xpFill");
  if (fill) {
    const currentXP = profileData.xp || 0;
    const previousLevelXP = getPreviousTitleXP(currentXP);
    const nextLevelXP = getNextTitleXP(currentXP);
    if (nextLevelXP === null) {
      fill.style.width = "100%";
    } else {
      const levelRange = nextLevelXP - previousLevelXP;
      const currentProgress = currentXP - previousLevelXP;
      fill.style.width = `${Math.min((currentProgress / levelRange) * 100, 100)}%`;
    }
  }

  const isAdvMode = getLessonMode() === "advanced";
  const basicDone = REQUIRED_LESSONS.filter(id => completedLessons[id] === true).length;
  const advDone = REQUIRED_ADVANCED_LESSONS.filter(id => completedAdvancedLessons[id] === true).length;
  const verbBasicDone = typeof VERB_BASIC_LESSONS !== "undefined" && typeof completedVerbBasicLessons !== "undefined"
    ? VERB_BASIC_LESSONS.filter(id => completedVerbBasicLessons[id] === true).length
    : 0;
  const verbAdvDone = typeof VERB_ADV_LESSONS !== "undefined" && typeof completedVerbAdvancedLessons !== "undefined"
    ? VERB_ADV_LESSONS.filter(id => completedVerbAdvancedLessons[id] === true).length
    : 0;
  const completedLessonCount = basicDone + advDone + verbBasicDone + verbAdvDone;
  const totalLessons = REQUIRED_LESSONS.length + REQUIRED_ADVANCED_LESSONS.length +
    (typeof VERB_BASIC_LESSONS !== "undefined" ? VERB_BASIC_LESSONS.length : 0) +
    (typeof VERB_ADV_LESSONS !== "undefined" ? VERB_ADV_LESSONS.length : 0);

  const lessonsStat = document.getElementById("profileLessonsStat");
  const vocabStat = document.getElementById("profileVocabStat");
  const translationsStat = document.getElementById("profileTranslationsStat");
  const testsStat = document.getElementById("profileTestsStat");
  const knownWordsStat = document.getElementById("profileKnownWordsStat");
  const timeStat = document.getElementById("profileTimeStat");
  const streakStat = document.getElementById("profileStreakStat");
  const praiseStreakStat = document.getElementById("profilePraiseStreakStat");
  const modeBadge = document.getElementById("profileModeBadge");

  if (lessonsStat) lessonsStat.textContent = `${completedLessonCount} / ${totalLessons}`;
  if (streakStat) streakStat.textContent = getStreakDays();
  if (praiseStreakStat) praiseStreakStat.textContent = getPraiseStreakDays();
  if (modeBadge) {
    modeBadge.textContent = isAdvMode ? "Advanced Track" : "Basic Track";
    modeBadge.classList.toggle("advanced", isAdvMode);
  }
  if (vocabStat) vocabStat.textContent = getCompletedVocabChaptersCount();
  if (translationsStat) translationsStat.textContent = getTranslationAttemptsCount();
  if (testsStat) testsStat.textContent = getTestsCompletedCount();
  if (knownWordsStat) knownWordsStat.textContent = knownWords.length;
  if (timeStat) timeStat.textContent = formatStudyTime(totalStudySeconds);

  const joinStat = document.getElementById("profileJoinStat");
  if (joinStat) {
    const joinRaw = localStorage.getItem("appJoinDate");
    joinStat.textContent = joinRaw
      ? new Date(joinRaw).toLocaleDateString("en-US", { month: "short", year: "numeric" })
      : "—";
  }

  updateProfileAttention();
  updateReminderButtonUI();
  applyJourneyCardState();
  youRefresh();
}

// ── You (profile + settings on one screen) ───────────────────────────────────
// Your profile on top, then Settings as sections that each open a bottom sheet
// (the same way Rhēma's verse menu works). Every control is the app's existing
// one (same ids, same functions), so nothing about how settings save changed.
const YOU_STYLES = {
  classic: ['Classic', 'Your colors, clean cards'],
  notebook: ['Notebook', 'Ruled paper and ink'],
  blueprint: ['Blueprint', 'Graph paper and drafting'],
  scroll: ['Scroll', 'Aged parchment and sepia'],
  chalkboard: ['Chalkboard', 'Slate and chalk'],
  terminal: ['Terminal', 'Glowing console'],
  candy: ['Candy', 'Pinks and sky blues'],
  fire: ['Fire', 'Reds, oranges and golds'],
  nature: ['Nature', 'Greens and earthy browns'],
};
// A short set of colors to pick from. Whatever color someone already uses
// stays: if it isn't in this set it's shown first as "Your color".
const YOU_COLORS = ['royal', 'ocean', 'sky_pop', 'teal', 'emerald', 'forest', 'parchment', 'coffee', 'orange', 'crimson', 'pink', 'violet', 'slate', 'midnight'];
const YOU_COLOR_NAMES = {"royal": "Royal Blue", "ocean": "Ocean Study", "glacier": "Glacier Blue", "blueprint": "Blueprint Ink", "sapphire": "Sapphire Bright", "sky_pop": "Sky Pop Cyan", "cyan_glow": "Cyan Glow", "emerald": "Emerald Scroll", "teal": "Teal Sea", "forest": "Forest Scroll", "moss": "Moss Study", "lime_burst": "Lime Burst", "spring": "Spring Green", "jade_night": "Jade Night", "crimson": "Crimson Ink", "volcanic": "Volcanic Fire", "coral_deep": "Coral Ink", "ruby": "Ruby Bright", "scarlet": "Scarlet Flame", "cherry": "Cherry Night", "violet": "Byzantine Violet", "neon_night": "Neon Night", "pink": "Rose Pink", "magenta_pop": "Magenta Pop", "orchid": "Orchid Glow", "candy": "Candy Pop", "parchment": "Classic Parchment", "gold_noir": "Gold Noir", "lemon": "Lemon Ink", "sunburst": "Sunburst Gold", "canary": "Canary Yellow", "amber_glow": "Amber Glow", "tangerine": "Tangerine Bright", "orange": "Orange Flame", "midnight": "Midnight Study", "slate": "Clean Slate", "charcoal": "Charcoal Night", "polar": "Polar White", "antique": "Antique Pages"};
const YOU_COLOR_SHORT = { royal: 'Royal', ocean: 'Ocean', sky_pop: 'Sky', teal: 'Teal', emerald: 'Emerald', forest: 'Forest', parchment: 'Parchment', coffee: 'Coffee', orange: 'Orange', crimson: 'Crimson', pink: 'Rose', violet: 'Violet', slate: 'Slate', midnight: 'Midnight' };
function _youThemeName(id) {
  return YOU_COLOR_SHORT[id] || YOU_COLOR_NAMES[id] || String(id).replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}
function _youThemeGradient(id) {
  const t = APP_THEMES[id];
  return t ? `linear-gradient(135deg, ${t.light} 0 30%, ${t.secondary} 30% 72%, ${t.accent} 72%)` : '#888';
}
function _youCurrentTheme() { return localStorage.getItem('appTheme') || 'royal'; }
function _youCurrentSkin() { return localStorage.getItem('appSkin') || 'classic'; }

let _youSheet = '';
function openYouSheet(name) {
  const sh = document.getElementById('youSheet' + name);
  if (!sh) return;
  if (name === 'Color') _pcDraw();
  if (name === 'Account') _tfSyncSwitch();
  if (_youSheet && _youSheet !== name) document.getElementById('youSheet' + _youSheet)?.setAttribute('hidden', '');
  _youSheet = name;
  youRefresh();
  const scrim = document.getElementById('youScrim');
  scrim.hidden = false; sh.hidden = false;
  document.body.classList.add('you-sheet-open');
  sh.querySelector('.you-sheet-body').scrollTop = 0;
  requestAnimationFrame(() => requestAnimationFrame(() => { scrim.classList.add('in'); sh.classList.add('in'); }));
  _youBindSheetDrag(sh);
}
function closeYouSheet() {
  const name = _youSheet;
  _youSheet = '';
  youHideStylePop(true);
  document.body.classList.remove('you-sheet-open');
  const sh = name && document.getElementById('youSheet' + name);
  const scrim = document.getElementById('youScrim');
  scrim?.classList.remove('in');
  if (sh) { sh.classList.remove('in'); sh.style.transform = ''; }
  clearTimeout(closeYouSheet._t);
  closeYouSheet._t = setTimeout(() => {
    if (sh && !sh.classList.contains('in')) sh.hidden = true;
    if (scrim && !scrim.classList.contains('in')) scrim.hidden = true;
  }, 300);
}
// Drag the sheet down by its handle or header to close it.
function _youBindSheetDrag(sh) {
  if (sh._dragBound) return;
  sh._dragBound = true;
  let y0 = null, dy = 0;
  const start = e => { if (!e.target.closest('.you-sheet-grab, .you-sheet-head')) return; y0 = e.touches ? e.touches[0].clientY : e.clientY; dy = 0; sh.style.transition = 'none'; };
  const move = e => { if (y0 == null) return; dy = Math.max(0, (e.touches ? e.touches[0].clientY : e.clientY) - y0); sh.style.transform = `translateY(${dy}px)`; };
  const end = () => { if (y0 == null) return; y0 = null; sh.style.transition = ''; if (dy > 90) closeYouSheet(); else sh.style.transform = ''; };
  sh.addEventListener('touchstart', start, { passive: true });
  sh.addEventListener('touchmove', move, { passive: true });
  sh.addEventListener('touchend', end);
  sh.addEventListener('mousedown', start);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
}

function youSetDark(on) {
  const t = document.getElementById('darkModeToggle');
  if (!t) return;
  t.checked = !!on;
  toggleDarkMode();
  youRefresh();
}
function youPickColor(id) {
  setAppTheme(id);
  youRefresh();
}
let _youStylePrev = null;
function youPickStyle(skin) {
  const cur = _youCurrentSkin();
  if (skin === cur) { if (skin !== 'classic') youShowStylePop(skin); return; }
  _youStylePrev = cur;
  setAppSkin(skin);
  youRefresh();
  if (skin !== 'classic') youShowStylePop(skin); else youHideStylePop(true);
}
// A different style than Classic pops up a preview above the sheet: how Home
// and the reader look in it, with Keep it / Go back.
function youShowStylePop(skin) {
  const pop = document.getElementById('youStylePop');
  if (!pop) return;
  const [name, desc] = YOU_STYLES[skin] || [skin, ''];
  document.getElementById('youPopHome').src = `assets/style-previews/${skin}-home.webp?v=${APP_VERSION}`;
  document.getElementById('youPopRead').src = `assets/style-previews/${skin}-read.webp?v=${APP_VERSION}`;
  document.getElementById('youPopName').textContent = name;
  document.getElementById('youPopDesc').textContent = desc;
  pop.querySelector('.you-pop-undo').hidden = !_youStylePrev || _youStylePrev === skin;
  pop.hidden = false;
  pop.classList.remove('in');
  document.body.classList.add('you-pop-open');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    pop.classList.add('in');
    document.querySelector('#youSheetLook .you-styles .you-style.on')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    document.getElementById('youStyles')?.scrollIntoView({ block: 'nearest' });
  }));
}
function youHideStylePop(now) {
  const pop = document.getElementById('youStylePop');
  if (!pop || pop.hidden) return;
  pop.classList.remove('in');
  document.body.classList.remove('you-pop-open');
  setTimeout(() => { if (!pop.classList.contains('in')) pop.hidden = true; }, now ? 0 : 260);
}
function youStyleKeep() { _youStylePrev = null; youHideStylePop(); }
function youStyleUndo() {
  const back = _youStylePrev || 'classic';
  _youStylePrev = null;
  setAppSkin(back);
  youRefresh();
  youHideStylePop();
}
function youTextSize(dir) {
  rhemaReaderFontStep(dir);
  youRefresh();
}
function youOpenVersion() {
  closeYouSheet();
  setTimeout(() => Promise.resolve(showRhema()).then(() => setTimeout(() => { try { openRhemaVersionPicker(); } catch (e) {} }, 380)), 240);
}
function youOpenMarks(section) {
  Promise.resolve(showRhema()).then(() => setTimeout(() => { try { openRhemaReaderPanel(); setTimeout(() => showReaderPanelSection(section), 60); } catch (e) {} }, 380));
}
function youOpenStudyTool(tool) {
  Promise.resolve(showRhema()).then(() => setTimeout(async () => { try { if (await _rhemaRequireStudy()) openStudyTool(tool); } catch (e) {} }, 380));
}

function _youCounts() {
  let hi = 0, notes = 0;
  try {
    const raw = JSON.parse(localStorage.getItem('rhemaMarks') || '{}') || {};
    const looksFlat = Object.values(raw).some(v => v && (v.color || v.note));
    const home = (looksFlat ? raw : raw.home) || {};
    Object.values(home).forEach(m => { if (m?.color) hi++; if (m?.note) notes++; });
  } catch {}
  const words = typeof _sandboxWordLogCache !== 'undefined' ? _sandboxWordLogCache.length : 0;
  const trails = typeof _sandboxTrailsCache !== 'undefined' ? _sandboxTrailsCache.length : 0;
  return { hi, notes, words, trails };
}
function _youRenderPlan() {
  const wrap = document.getElementById('youPlanWrap');
  if (!wrap) return;
  const plan = (!_guestMode && typeof rpActivePlan === 'function') ? rpActivePlan() : null;
  if (!plan) {
    wrap.innerHTML = `<button class="you-card you-plan you-plan-empty" onclick="openReadingPlanPage('today')" type="button"><span class="you-ic"><span class="material-symbols-outlined">event_note</span></span><span class="you-rt"><b>Start a reading plan</b><small>Read through the Bible at your pace</small></span><span class="material-symbols-outlined you-chev">chevron_right</span></button>`;
    return;
  }
  let st = null;
  try { st = _rpPlanStatus(plan); } catch {}
  const pct = st && st.total ? Math.round(st.read / st.total * 100) : 0;
  let line = plan.name;
  if (st) {
    if (st.done) line = 'Plan complete!';
    else if (st.next.date > st.today) line = `${st.rest ? 'Rest day' : "Today's reading done"} · next: ${rpFmtReading(st.next.chapters)}`;
    else if (st.next.date < st.today) line = `${rpFmtReading(st.next.chapters)} · ${st.behindDays} day${st.behindDays > 1 ? 's' : ''} behind`;
    else line = `Today: ${rpFmtReading(st.next.chapters)}`;
  }
  const esc = t => String(t || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  wrap.innerHTML = `<button class="you-card you-plan" onclick="openReadingPlanPage('today')" type="button"><span class="you-ic"><span class="material-symbols-outlined">event_note</span></span><span class="you-rt"><b>${esc(plan.name)}</b><small>${esc(line)}</small><span class="you-planbar"><i style="width:${pct}%"></i></span></span><span class="you-plan-pct">${pct}%</span></button>`;
}
function youRefresh() {
  if (!document.getElementById('profilePage')) return;
  const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  const c = _youCounts();
  set('youStatHighlights', c.hi); set('youStatNotes', c.notes); set('youStatWords', c.words); set('youStatTrails', c.trails);
  document.getElementById('youStreakPill')?.classList.toggle('hidden', !(getStreakDays?.() > 0));
  _youRenderPlan();
  if (typeof _notifTestSyncRow === 'function') _notifTestSyncRow();
  if (_youSheet === 'Test' && typeof renderNotifTests === 'function') renderNotifTests();
  // Section summaries say what's set right now.
  const dark = localStorage.getItem('darkMode') === 'true';
  const skin = _youCurrentSkin(), theme = _youCurrentTheme();
  set('youSubLook', `${dark ? 'Dark' : 'Light'} · ${(YOU_STYLES[skin] || [skin])[0]}${skin === 'classic' ? ' · ' + _youThemeName(theme) : ''}`);
  const info = window.Auth?.getAuthEmailInfo?.() || {};
  set('youSubAccount', info.signedIn ? (info.isAutoGenerated ? 'No email connected yet' : 'Email connected') : 'Picture, email, password');
  let size = 4, font = 'default';
  try { ({ size, font } = _rhemaReaderFontPrefs()); } catch {}
  const pct = Math.round((RHEMA_READER_FONT_STEPS?.[size] || 1) * 100);
  const fontName = (typeof RHEMA_READER_FONTS !== 'undefined' && RHEMA_READER_FONTS.find(f => f.id === font)?.label) || 'Default';
  const ver = localStorage.getItem('rhemaReaderVersion') || localStorage.getItem('rhemaEnglishVersion') || 'MSB';
  set('youSubReading', `${ver} · ${fontName === 'Default' ? 'Default font' : fontName} · ${pct}%`);
  set('youTextSizeLabel', `${pct}%`); set('youFontLabel', fontName === 'Default' ? 'Default font' : fontName); set('youVersionLabel', ver);
  const remOn = localStorage.getItem('reminderEnabled') === 'true';
  set('youSubNotify', remOn ? `Reminder at ${localStorage.getItem('reminderTime') || 'your set time'}` : 'Daily study reminders');
  set('youReminderLabel', remOn ? `On · ${localStorage.getItem('reminderTime') || ''}` : 'Off');
  set('youSubLessons', getLessonMode?.() === 'advanced' ? 'Advanced path' : 'Basic path');
  set('youVersionNote', `Rhēma version ${APP_VERSION}`);
  // Look sheet: mode, styles, colors.
  document.querySelectorAll('#youModeSeg button').forEach(b => b.classList.toggle('on', (b.dataset.mode === 'dark') === dark));
  const dm = document.getElementById('darkModeToggle'); if (dm) dm.checked = dark;
  const styles = document.getElementById('youStyles');
  if (styles) styles.innerHTML = Object.entries(YOU_STYLES).map(([id, [name, desc]]) =>
    `<button type="button" class="you-style ${id === skin ? 'on' : ''}" onclick="youPickStyle('${id}')" aria-pressed="${id === skin}"><img src="assets/style-previews/${id}-home.webp?v=${APP_VERSION}" alt="" loading="lazy" decoding="async"><b>${name}</b><small>${desc}</small>${id === skin ? '<span class="material-symbols-outlined you-check">check_circle</span>' : ''}</button>`).join('');
  // Keep whatever color they had, even if it's not in the short set.
  let kept = '';
  try { kept = localStorage.getItem('appThemeKept') || ''; } catch {}
  if (!YOU_COLORS.includes(theme) && APP_THEMES[theme] && kept !== theme) { kept = theme; try { localStorage.setItem('appThemeKept', theme); } catch {} }
  const list = (kept && !YOU_COLORS.includes(kept) && APP_THEMES[kept] ? [kept] : []).concat(YOU_COLORS.filter(id => APP_THEMES[id]));
  const sw = document.getElementById('youSwatches');
  if (sw) sw.innerHTML = list.map(id => `<button type="button" class="you-sw ${id === theme ? 'on' : ''}" onclick="youPickColor('${id}')" aria-label="${_youThemeName(id)}" aria-pressed="${id === theme}"><i style="background:${_youThemeGradient(id)}"></i><small>${id === kept ? 'Your color' : _youThemeName(id)}</small></button>`).join('');
  set('youColorsNote', skin === 'classic' ? 'your accent color' : `used by Classic (${(YOU_STYLES[skin] || [skin])[0]} has its own)`);
  updateHighContrastSettingsUI?.();
  updateToolsMatchThemeSettingsUI?.();
  updateConnectEmailSettingsRow?.();
}

function resetAllAppData() {
  const modal = document.getElementById("deleteAccountModal");
  const input = document.getElementById("deleteAccountPassword");
  const err = document.getElementById("deleteAccountError");
  if (input) input.value = "";
  if (err) err.textContent = "";
  if (modal) modal.classList.add("open");
}

function closeDeleteAccountModal(e) {
  if (e && e.target !== document.getElementById("deleteAccountModal")) return;
  document.getElementById("deleteAccountModal")?.classList.remove("open");
}

async function confirmDeleteAccount() {
  const password = document.getElementById("deleteAccountPassword")?.value || "";
  const err = document.getElementById("deleteAccountError");
  if (!password) { if (err) err.textContent = "Please enter your password."; return; }
  if (err) err.textContent = "";
  try {
    await window.Auth.deleteAccount(password);
  } catch (e) {
    if (err) err.textContent = e.code === "auth/wrong-password" || e.code === "auth/invalid-credential"
      ? "Incorrect password."
      : "Error: " + e.message;
    return;
  }
  localStorage.clear();
  location.reload();
}

function signOutAccount() {
  if (!confirm("Sign out of your account?")) return;
  _unsubUserDoc?.();
  _unsubUserDoc = null;
  // Stop this phone getting the account's pushes once signed out.
  const uid = window.Auth?.getCurrentUser()?.uid;
  const token = localStorage.getItem("fcmToken");
  const unregister = uid && token ? window.FCM?.removeToken(uid, token).catch(() => {}) : null;
  Promise.resolve(unregister).then(() => window.Auth.logout()).then(() => {
    localStorage.clear();
    location.reload();
  });
}

function updateProfileAttention() {
  const profileBtn = document.getElementById("profileButton");
  const profileNewsBadge = document.getElementById("profileNewsBadge");
  const profileFocusOverlay = document.getElementById("profileFocusOverlay");

  if (!profileBtn) return;

  const hasUnreadUpdate = localStorage.getItem("hasUnreadUpdate") === "true";

  profileBtn.classList.toggle("profile-attention", false);
  profileBtn.classList.toggle("profile-pulse", false);
  profileBtn.classList.toggle("has-news-update", hasUnreadUpdate);

  if (profileFocusOverlay) {
    profileFocusOverlay.classList.add("hidden");
  }

  if (profileNewsBadge) {
    profileNewsBadge.classList.toggle("hidden", !hasUnreadUpdate);
  }
}

function addXP(amount, reason = "Progress made", showModal = true) {
  if (!profileData) return;

  updateStudyStreak();

  const oldXP = profileData.xp || 0;
  const oldTitle = getProfileTitleFromXP(oldXP);

  profileData.xp = oldXP + amount;

  const newXP = profileData.xp;
  const newTitle = getProfileTitleFromXP(newXP);

  saveProfileData();
  updateProfileUI();
  window.LB?.syncXP(profileData.xp);
  checkProgressAchievements();
  syncUserData();

  if (showModal) {
    showXPModal({
      amount,
      reason,
      oldXP,
      newXP,
      oldTitle,
      newTitle
    });
  }
}

function showXPModal(data) {
  const modal = document.getElementById("xpModal");
  if (!modal) return;

  const reasonText = document.getElementById("xpReasonText");
  const earnedText = document.getElementById("xpEarnedText");
  const titleChange = document.getElementById("xpTitleChange");
  const fill = document.getElementById("xpModalFill");
  const progressText = document.getElementById("xpModalProgressText");

  if (reasonText) reasonText.textContent = data.reason;
  if (earnedText) earnedText.textContent = `+${data.amount} XP`;

  if (titleChange) {
    titleChange.textContent =
      data.oldTitle !== data.newTitle
        ? `${data.oldTitle} → ${data.newTitle}`
        : data.newTitle;
  }

  const previousLevelXP = getPreviousTitleXP(data.newXP);
  const nextLevelXP = getNextTitleXP(data.newXP);

  if (fill && progressText) {
    if (nextLevelXP === null) {
      fill.style.width = "100%";
      progressText.textContent = "Highest title reached!";
    } else {
      const levelRange = nextLevelXP - previousLevelXP;
      const currentProgress = data.newXP - previousLevelXP;
      const percent = Math.min((currentProgress / levelRange) * 100, 100);

      fill.style.width = "0%";

      setTimeout(() => {
        fill.style.width = `${percent}%`;
      }, 80);

      progressText.textContent =
        `${currentProgress} / ${levelRange} XP to next title`;
    }
  }

  modal.classList.add("open");

  const ring = document.querySelector(".xp-ring-progress");

if (ring) {
  ring.classList.remove("animate");
  ring.style.strokeDashoffset = "0";

  void ring.offsetWidth;

  ring.classList.add("animate");
}

  clearTimeout(xpToastTimeout);

  xpToastTimeout = setTimeout(() => {
    hideXPModal();
  }, 9000);
}

function hideXPModal() {
  clearTimeout(xpToastTimeout);

  const toast = document.getElementById("xpModal");
  const ring = document.querySelector(".xp-ring-progress");

  if (toast) {
    toast.classList.remove("open");
  }

  if (ring) {
    ring.classList.remove("animate");
    ring.style.strokeDashoffset = "0";

    void ring.offsetWidth;
  }
}

function openProfileFromXPToast() {
  hideXPModal();
  showProfileMenu();
}

function formatStudyTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }

  return `${minutes}m`;
}

function getCompletedVocabChaptersCount() {
  return Object.keys(localStorage)
    .filter(key => key.startsWith("vocabChapterXP_"))
    .length;
}

function getTranslationAttemptsCount() {
  return Object.values(translationProgress || {}).reduce((total, item) => {
    return total + (item.attempts || 0);
  }, 0);
}

function getTestsCompletedCount() {
  const scores = JSON.parse(localStorage.getItem("testScores")) || [];
  return scores.length;
}

function hideBasicsInfoModal() {
  document.getElementById("basicsInfoModal")?.classList.remove("open");
}

function closeBasicsInfoModal(event) {
  if (event.target.id === "basicsInfoModal") {
    hideBasicsInfoModal();
  }
}

const ACHIEVEMENT_DATA = {
  profileCreated: {
    icon: "👤",
    title: "Profile Created",
    desc: "Started your Greek learning journey."
  },

  firstLesson: {
    icon: "📘",
    title: "First Lesson Complete",
    desc: "Completed your first Greek lesson."
  },

  vocabUnlocked: {
    icon: "📚",
    title: "Vocab Unlocked",
    desc: "Completed the first three lessons."
  },

  allLessonsComplete: {
    icon: "🏛️",
    title: "Training Complete",
    desc: "Completed all beginner Greek lessons."
  },

  firstPerfectTest: {
    icon: "🎯",
    title: "Perfect Test",
    desc: "Got every word right on a test."
  },

  firstVocabChapter: {
    icon: "📝",
    title: "First Vocab Chapter",
    desc: "Finished your first full vocab chapter."
  },

  firstFiveTranslations: {
    icon: "🔤",
    title: "Translation Starter",
    desc: "Completed 5 translation practices."
  },

  firstAdvancedLesson: {
    icon: "⚡",
    title: "Advanced First Step",
    desc: "Completed your first Advanced lesson."
  },

  allAdvancedComplete: {
    icon: "🎓",
    title: "Advanced Scholar",
    desc: "Completed all six Advanced Greek lessons."
  },

  bothTracksComplete: {
    icon: "👑",
    title: "Greek Master",
    desc: "Completed both the Basic and Advanced lesson tracks."
  },

  firstVerbLesson: {
    icon: "🔤",
    title: "First Verb Lesson",
    desc: "Completed your first Greek Verbs lesson."
  },

  verbExplorer: {
    icon: "🔍",
    title: "Verb Explorer",
    desc: "Completed 5 Greek Verbs lessons."
  },

  verbBasicComplete: {
    icon: "📗",
    title: "Verb Foundations",
    desc: "Completed all 28 Basic Verb lessons."
  },

  presentTenseMaster: {
    icon: "⏱️",
    title: "Present Tense Master",
    desc: "Completed the Present Tense and Aspect lessons."
  },

  aoristExplorer: {
    icon: "📜",
    title: "Aorist Explorer",
    desc: "Completed all Aorist lessons in the Advanced Track."
  },

  voiceDetective: {
    icon: "🔎",
    title: "Voice Detective",
    desc: "Completed all Voice lessons in the Advanced Track."
  },

  participleApprentice: {
    icon: "🎓",
    title: "Participle Apprentice",
    desc: "Completed the Participle series in the Advanced Track."
  },

  greekReader1: {
    icon: "📖",
    title: "Greek Reader I",
    desc: "Completed 10 Advanced Verb lessons."
  },

  greekReader2: {
    icon: "📚",
    title: "Greek Reader II",
    desc: "Completed 20 Advanced Verb lessons."
  },

  greekReader3: {
    icon: "🏛️",
    title: "Greek Reader III",
    desc: "Completed all 32 Advanced Verb lessons."
  },

  verbScholar: {
    icon: "⭐",
    title: "Verb Scholar",
    desc: "Mastered the complete Greek Verbs curriculum."
  },

  verbAdvComplete: {
    icon: "🌟",
    title: "Advanced Track Complete",
    desc: "Completed the full Advanced Verb Track."
  },

  xp1000: {
    icon: "1K",
    title: "1,000 XP",
    desc: "Earned your first 1,000 XP."
  },

  xp5000: {
    icon: "5K",
    title: "5,000 XP",
    desc: "Built serious study momentum."
  },

  xp10000: {
    icon: "10K",
    title: "10,000 XP",
    desc: "Reached a major Rhema study milestone."
  },

  xp25000: {
    icon: "25K",
    title: "25,000 XP",
    desc: "Sustained a high-volume Greek practice."
  },

  xp50000: {
    icon: "50K",
    title: "50,000 XP",
    desc: "Reached an elite long-term XP milestone."
  },

  vocabFiveChapters: {
    icon: "V5",
    title: "Vocab Builder",
    desc: "Completed 5 full vocab chapters."
  },

  vocabTenChapters: {
    icon: "V10",
    title: "Vocab Climber",
    desc: "Completed 10 full vocab chapters."
  },

  translation25: {
    icon: "T25",
    title: "Translation Habit",
    desc: "Completed 25 translation practices."
  },

  translation100: {
    icon: "T100",
    title: "Translation Discipline",
    desc: "Completed 100 translation practices."
  },

  firstCaseDrill: {
    icon: "C1",
    title: "Case Drill Started",
    desc: "Completed your first case ending drill."
  },

  caseDrillPerfect: {
    icon: "C+",
    title: "Case Ending Perfect",
    desc: "Finished a case ending drill without missing one."
  },

  firstVerbDrill: {
    icon: "V1",
    title: "Verb Drill Started",
    desc: "Completed your first verb ending drill."
  },

  verbDrillPerfect: {
    icon: "V+",
    title: "Verb Ending Perfect",
    desc: "Finished a verb ending drill without missing one."
  },

  endingDrillTen: {
    icon: "E10",
    title: "Ending Drill Rhythm",
    desc: "Completed 10 case or verb ending drills."
  },

  basicFiveLessons: {
    icon: "B5",
    title: "Foundation Builder",
    desc: "Completed 5 Basic Foundation lessons."
  },

  advancedFiveLessons: {
    icon: "A5",
    title: "Advanced Momentum",
    desc: "Completed 5 Advanced Foundation lessons."
  }
};
function unlockAchievement(id) {
  if (achievements.includes(id)) return;

  achievements.push(id);
  localStorage.setItem("achievements", JSON.stringify(achievements));
}

function checkProgressAchievements() {
  const xp = profileData?.xp || 0;
  [
    ["xp1000", 1000],
    ["xp5000", 5000],
    ["xp10000", 10000],
    ["xp25000", 25000],
    ["xp50000", 50000]
  ].forEach(([id, threshold]) => {
    if (xp >= threshold) unlockAchievement(id);
  });

  const completedVocabChapters = getCompletedVocabChaptersCount();
  if (completedVocabChapters >= 1) unlockAchievement("firstVocabChapter");
  if (completedVocabChapters >= 5) unlockAchievement("vocabFiveChapters");
  if (completedVocabChapters >= 10) unlockAchievement("vocabTenChapters");

  const translationAttempts = Math.max(
    Number(localStorage.getItem("translationXPCount")) || 0,
    typeof getTranslationAttemptsCount === "function" ? getTranslationAttemptsCount() : 0
  );
  if (translationAttempts >= 5) unlockAchievement("firstFiveTranslations");
  if (translationAttempts >= 25) unlockAchievement("translation25");
  if (translationAttempts >= 100) unlockAchievement("translation100");

  const basicLessonCount = typeof REQUIRED_LESSONS !== "undefined"
    ? REQUIRED_LESSONS.filter(id => completedLessons?.[id] === true).length
    : 0;
  const advancedLessonCount = typeof REQUIRED_ADVANCED_LESSONS !== "undefined"
    ? REQUIRED_ADVANCED_LESSONS.filter(id => completedAdvancedLessons?.[id] === true).length
    : 0;
  if (basicLessonCount >= 1) unlockAchievement("firstLesson");
  if (basicLessonCount >= 5) unlockAchievement("basicFiveLessons");
  if (typeof REQUIRED_LESSONS !== "undefined" && basicLessonCount >= REQUIRED_LESSONS.length) unlockAchievement("allLessonsComplete");
  if (advancedLessonCount >= 1) unlockAchievement("firstAdvancedLesson");
  if (advancedLessonCount >= 5) unlockAchievement("advancedFiveLessons");
  if (typeof REQUIRED_ADVANCED_LESSONS !== "undefined" && advancedLessonCount >= REQUIRED_ADVANCED_LESSONS.length) unlockAchievement("allAdvancedComplete");

  const paradigmStats = typeof getParadigmStats === "function" ? getParadigmStats() : { tests: [] };
  const paradigmTests = paradigmStats.tests || [];
  if (paradigmTests.some(test => test.type === "cases")) unlockAchievement("firstCaseDrill");
  if (paradigmTests.some(test => test.type === "verbs")) unlockAchievement("firstVerbDrill");
  if (paradigmTests.some(test => test.type === "cases" && test.total > 0 && test.correct === test.total)) unlockAchievement("caseDrillPerfect");
  if (paradigmTests.some(test => test.type === "verbs" && test.total > 0 && test.correct === test.total)) unlockAchievement("verbDrillPerfect");
  if (paradigmTests.length >= 10) unlockAchievement("endingDrillTen");
}

function showAchievementsModal() {
  checkProgressAchievements();
  renderAchievements();
  document.getElementById("achievementsModal")?.classList.add("open");
}

function hideAchievementsModal() {
  document.getElementById("achievementsModal")?.classList.remove("open");
}

function closeAchievementsModal(event) {
  if (event.target.id === "achievementsModal") {
    hideAchievementsModal();
  }
}

function renderAchievements() {
  const list = document.getElementById("achievementsList");
  if (!list) return;

  const total = Object.keys(ACHIEVEMENT_DATA).length;
  const earned = achievements.length;

  // Update header count if element exists
  const header = document.getElementById("achievementsCount");
  if (header) header.textContent = `${earned} / ${total} earned`;

  list.innerHTML = "";

  Object.entries(ACHIEVEMENT_DATA).forEach(([id, item]) => {
    const isEarned = achievements.includes(id);
    const div = document.createElement("div");
    div.className = "achievement-item" + (isEarned ? "" : " achievement-locked");
    div.innerHTML = `
      <div class="achievement-icon">${item.icon}</div>
      <div>
        <strong>${item.title}</strong>
        <small>${item.desc}</small>
      </div>
    `;
    list.appendChild(div);
  });
}

function showLessonsBreakdownModal(tab, navigate = true) {
  const modal = document.getElementById("lessonsBreakdownModal");
  if (!modal) return;
  _lessonBreakdownNavigate = navigate;
  switchLessonBreakdownTab(tab || getLessonMode(), navigate);
  modal.classList.add("open");
}

function closeLessonsBreakdownModal(event) {
  if (!event || event.target.id === "lessonsBreakdownModal") {
    document.getElementById("lessonsBreakdownModal")?.classList.remove("open");
  }
}

function switchLessonBreakdownTab(tab, navigate) {
  if (navigate === undefined) navigate = _lessonBreakdownNavigate;
  const basicTab = document.getElementById("breakdownBasicTab");
  const advTab = document.getElementById("breakdownAdvancedTab");
  const vbTab = document.getElementById("breakdownVerbBasicTab");
  const vaTab = document.getElementById("breakdownVerbAdvTab");
  const card = document.querySelector(".lessons-breakdown-card");
  if (basicTab) basicTab.classList.toggle("active", tab === "basic");
  if (advTab) advTab.classList.toggle("active", tab === "advanced");
  if (vbTab) vbTab.classList.toggle("active", tab === "verbBasic");
  if (vaTab) vaTab.classList.toggle("active", tab === "verbAdv");
  if (card) {
    card.classList.toggle("adv-tab-active", tab === "advanced");
    card.classList.toggle("verb-adv-tab-active", tab === "verbAdv");
  }

  localStorage.setItem("lessonMode", tab);
  if (navigate) {
    if (tab === "advanced") {
      showAdvancedLearnMenu();
    } else if (tab === "verbBasic") {
      if (typeof showBasicVerbsTrack === "function") showBasicVerbsTrack();
      else _openBasicLearnMenu();
    } else if (tab === "verbAdv") {
      if (typeof showAdvVerbsTrack === "function") showAdvVerbsTrack();
      else showAdvancedLearnMenu();
    } else {
      _openBasicLearnMenu();
    }
  }

  renderLessonsBreakdown(tab);
}

function renderLessonsBreakdown(tab) {
  const list = document.getElementById("lessonsBreakdownList");
  if (!list) return;

  if (tab === "verbBasic" && typeof VERB_BASIC_LESSONS !== "undefined") {
    const completionMap = typeof completedVerbBasicLessons !== "undefined" ? completedVerbBasicLessons : {};
    const titles = typeof VERB_BASIC_LESSON_TITLES !== "undefined" ? VERB_BASIC_LESSON_TITLES : {};
    list.innerHTML = VERB_BASIC_LESSONS.map((id, i) => {
      const done = completionMap[id] === true;
      return `
        <div class="breakdown-lesson-item ${done ? "done" : ""}">
          <span class="breakdown-num">${i + 1}</span>
          <span class="breakdown-name">${titles[id] || id}</span>
          <span class="breakdown-status">${done ? "✓" : "○"}</span>
        </div>`;
    }).join("");
    return;
  }

  if (tab === "verbAdv" && typeof VERB_ADV_LESSONS !== "undefined") {
    const completionMap = typeof completedVerbAdvancedLessons !== "undefined" ? completedVerbAdvancedLessons : {};
    const titles = typeof VERB_ADV_LESSON_TITLES !== "undefined" ? VERB_ADV_LESSON_TITLES : {};
    list.innerHTML = VERB_ADV_LESSONS.map((id, i) => {
      const done = completionMap[id] === true;
      return `
        <div class="breakdown-lesson-item ${done ? "done" : ""}">
          <span class="breakdown-num">${i + 1}</span>
          <span class="breakdown-name">${titles[id] || id}</span>
          <span class="breakdown-status">${done ? "✓" : "○"}</span>
        </div>`;
    }).join("");
    return;
  }

  const isAdv = tab === "advanced";
  const lessons = isAdv ? REQUIRED_ADVANCED_LESSONS : REQUIRED_LESSONS;
  const completionMap = isAdv ? completedAdvancedLessons : completedLessons;

  list.innerHTML = lessons.map((id, i) => {
    const done = completionMap[id] === true;
    return `
      <div class="breakdown-lesson-item ${done ? "done" : ""}">
        <span class="breakdown-num">${i + 1}</span>
        <span class="breakdown-name">${LESSON_LABELS[id]}</span>
        <span class="breakdown-status">${done ? "✓" : "○"}</span>
      </div>`;
  }).join("");
}

function updateLessonMenuProgress() {
  const basicDone = REQUIRED_LESSONS.filter(id => completedLessons[id] === true).length;
  const advDone = REQUIRED_ADVANCED_LESSONS.filter(id => completedAdvancedLessons[id] === true).length;

  const basicEl = document.getElementById("basicLessonsProgressText");
  const advEl = document.getElementById("advancedLessonsProgressText");
  if (basicEl) basicEl.textContent = `${basicDone} of ${REQUIRED_LESSONS.length} complete`;
  if (advEl) advEl.textContent = `${advDone} of ${REQUIRED_ADVANCED_LESSONS.length} complete`;
  syncLessonProgressBadge(basicEl, basicDone, REQUIRED_LESSONS.length);
  syncLessonProgressBadge(advEl, advDone, REQUIRED_ADVANCED_LESSONS.length, true);
}

function syncLessonProgressBadge(textEl, done, total, advanced = false) {
  const badge = textEl?.closest?.(".lesson-progress-badge");
  if (!badge || !total) return;
  const pct = Math.round((done / total) * 100);
  badge.classList.add("lesson-progress-enhanced");
  badge.classList.toggle("advanced-progress", !!advanced);
  badge.style.setProperty("--lesson-progress", `${pct}%`);
  let ring = badge.querySelector(".lesson-progress-ring");
  if (!ring) {
    ring = document.createElement("span");
    ring.className = "lesson-progress-ring";
    badge.insertBefore(ring, badge.firstChild);
  }
  ring.textContent = `${pct}%`;
  let subtitle = badge.querySelector(".lesson-progress-subtitle");
  if (!subtitle) {
    subtitle = document.createElement("small");
    subtitle.className = "lesson-progress-subtitle";
    textEl.insertAdjacentElement("afterend", subtitle);
  }
  subtitle.textContent = done === total ? "Track complete. Strong work." : "Keep going! You're making great progress.";
}

function _localDateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
// The moment a streak ends if nobody studies: midnight at the end of the day
// after the last study day (local time). Saved with the streak so friends in
// any time zone see it right.
function _streakUntilMs(lastKey) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(lastKey || ""));
  if (!m) return 0;
  return new Date(+m[1], +m[2] - 1, +m[3] + 2).getTime();
}
function _localYesterdayKey() {
  const d = new Date(); d.setDate(d.getDate() - 1); return _localDateKey(d);
}

function updateStudyStreak() {
  const today = _localDateKey();
  const last = localStorage.getItem("lastStudyDate");
  let streak = parseInt(localStorage.getItem("studyStreakDays") || "0", 10);

  if (last === today) return;
  // A date ahead of today (another device in a later time zone, or the clock
  // moved back) is still a live streak: leave it rather than reset to 1.
  if (last && last > today) return;

  const yesterday = _localYesterdayKey();
  streak = (last === yesterday) ? Math.max(1, streak + 1) : 1;

  localStorage.setItem("lastStudyDate", today);
  localStorage.setItem("studyStreakDays", String(streak));
  window.LB?.syncStreak(streak);
  syncUserData();
}

function getStreakDays() {
  const last = localStorage.getItem("lastStudyDate");
  if (!last) return 0;
  const today = _localDateKey();
  const yesterday = _localYesterdayKey();
  if (last !== today && last !== yesterday && !(last > today)) return 0;
  return parseInt(localStorage.getItem("studyStreakDays") || "0", 10);
}

function getPraiseStreakDays() {
  const last = localStorage.getItem("mercyLastPostDate");
  if (!last) return 0;
  const today = _localDateKey();
  const yesterday = _localYesterdayKey();
  if (last !== today && last !== yesterday) return 0;
  return parseInt(localStorage.getItem("mercyStreakDays") || "0", 10);
}

function updatePraiseStreakUI() {
  const count = getPraiseStreakDays();
  const top = document.getElementById("praiseStreakTop");
  const profile = document.getElementById("profilePraiseStreakStat");
  if (top) top.textContent = String(count);
  if (profile) profile.textContent = String(count);
}

function waitForMerciesApi(timeout = 4000) {
  if (window.Mercies?.add) return Promise.resolve(true);
  return new Promise(resolve => {
    const started = Date.now();
    const timer = setInterval(() => {
      if (window.Mercies?.add) {
        clearInterval(timer);
        resolve(true);
      } else if (Date.now() - started >= timeout) {
        clearInterval(timer);
        resolve(false);
      }
    }, 100);
  });
}

function getDisplayChapterNumber(mounceChapter) {
  const chapterMap = {
    4: 1,
    6: 2,
    7: 3,
    8: 4,
    9: 5,
    10: 6,
    11: 7,
    12: 8,
    13: 9,
    14: 10,
    15: 11,
    16: 12,
    17: 13,
    18: 14,
    19: 15,
    20: 16,
    21: 17,
    22: 18,
    23: 19,
    24: 20,
    25: 21,
    26: 22,
    27: 23,
    28: 24,
    29: 25,
    30: 26,
    31: 27,
    32: 28,
    33: 29,
    34: 30,
    35: 31
  };

  return chapterMap[mounceChapter] || mounceChapter;
}

function showRanksModal() {
  renderRanksList();
  document.getElementById("ranksModal")?.classList.add("open");
}

function hideRanksModal() {
  document.getElementById("ranksModal")?.classList.remove("open");
}

function closeRanksModal(event) {
  if (event.target.id === "ranksModal") {
    hideRanksModal();
  }
}

function renderRanksList() {
  const list = document.getElementById("ranksList");
  if (!list) return;

  const currentXP = profileData.xp || 0;

  list.innerHTML = "";

  PROFILE_RANKS.forEach(rank => {
    const unlocked = currentXP >= rank.xp;

    const div = document.createElement("div");
    div.className = `rank-item ${unlocked ? "unlocked" : "locked"}`;

    div.innerHTML = `
      <div class="rank-medal">
        <span class="material-symbols-outlined">
          ${unlocked ? rank.icon : "lock"}
        </span>
      </div>

      <div>
        <strong>${rank.title}</strong>
        <small>${rank.xp} XP • ${rank.desc}</small>
      </div>
    `;

    list.appendChild(div);
  });
}

function backToProfileFromProgress() {
  showNavPage('profile');
}

function toggleJourneyCard() {
  const card = document.getElementById("profileJourneySection");
  const btn = document.getElementById("journeyToggleBtn");
  if (!card) return;
  const collapsed = card.classList.toggle("collapsed");
  if (btn) btn.setAttribute("aria-expanded", String(!collapsed));
  localStorage.setItem("journeyCardCollapsed", collapsed ? "true" : "false");
}

function applyJourneyCardState() {
  const card = document.getElementById("profileJourneySection");
  const btn = document.getElementById("journeyToggleBtn");
  if (!card) return;
  // Collapsed by default; only expanded if the user has explicitly chosen so.
  const stored = localStorage.getItem("journeyCardCollapsed");
  const collapsed = stored === null ? true : stored === "true";
  card.classList.toggle("collapsed", collapsed);
  if (btn) btn.setAttribute("aria-expanded", String(!collapsed));
}

// ── Profile Badges ─────────────────────────────────────────────────────────────

// Board badge definitions — each board has its own icon and color class
const LB_BADGE_DEFS = [
  { key: "xp_board",      label: "Global XP Board", icon: "bolt",      cls: "lb-badge-xp" },
  { key: "scholar_board", label: "Scholar Board",    icon: "menu_book", cls: "lb-badge-scholar" }
];
const LB_RANK_LABELS = ["1st Place", "2nd Place", "3rd Place"];

async function updateProfileBadges() {
  const badgeRow = document.getElementById("profileBadgeRow");
  if (!badgeRow || !window.LB) return;

  const optedInAny = window.LB.isXpJoined() || window.LB.isScholarJoined() || window.LB.isConsJoined();
  if (!optedInAny) { badgeRow.innerHTML = ""; return; }

  try {
    const ranks = await window.LB.getUserRanks();
    const badges = [];
    for (const def of LB_BADGE_DEFS) {
      const r = ranks[def.key];
      if (r && r <= 3) {
        const rankCls = `lb-badge-rank-${r}`;
        badges.push(
          `<button class="profile-lb-badge ${def.cls} ${rankCls}" onclick="showBadgeInfo('${def.key}',${r})" title="${def.label} — ${LB_RANK_LABELS[r-1]}">
            <span class="material-symbols-outlined">${def.icon}</span>
            <span class="lb-badge-rank-num">${r}</span>
          </button>`
        );
      }
    }
    badgeRow.innerHTML = badges.join("");
  } catch (e) {
    badgeRow.innerHTML = "";
  }
}

function showBadgeInfo(boardKey, rank) {
  const def = LB_BADGE_DEFS.find(d => d.key === boardKey);
  if (!def) return;
  const modal = document.getElementById("badgeInfoModal");
  document.getElementById("badgeInfoIconWrap").innerHTML =
    `<span class="material-symbols-outlined badge-info-big-icon ${def.cls}">${def.icon}</span>`;
  document.getElementById("badgeInfoTitle").textContent = `${def.label}`;
  document.getElementById("badgeInfoSub").textContent = `You placed ${LB_RANK_LABELS[rank-1]} on this board. Keep it up!`;
  modal.classList.add("open");
}

function closeBadgeInfo() {
  document.getElementById("badgeInfoModal").classList.remove("open");
}

// ── Avatar Picker ─────────────────────────────────────────────────────────────

const AVATAR_ICONS = [
  "person","face","sentiment_satisfied","star","favorite",
  "church","auto_stories","psychology","self_improvement","spa","anchor",
  "bolt","diamond","military_tech","workspace_premium","emoji_events",
  "local_fire_department","rocket_launch","nature","palette","music_note",
  "pets","sports_soccer","travel_explore","groups","volunteer_activism","shield"
];

function openAvatarPicker() {
  const grid = document.getElementById("avatarIconGrid");
  const current = localStorage.getItem("profilePicValue") || "";
  grid.innerHTML = AVATAR_ICONS.map(icon =>
    `<button class="avatar-icon-btn${icon === current ? " selected" : ""}" onclick="selectAvatarIcon('${icon}')">
      <span class="material-symbols-outlined">${icon}</span>
    </button>`
  ).join("");
  document.getElementById("avatarPickerModal").classList.add("open");
}

function closeAvatarPicker() {
  document.getElementById("avatarPickerModal").classList.remove("open");
}

function avatarPickerOverlayClick(e) {
  if (e.target === document.getElementById("avatarPickerModal")) closeAvatarPicker();
}

function selectAvatarIcon(icon) {
  localStorage.setItem("profilePicType", "icon");
  localStorage.setItem("profilePicValue", icon);
  localStorage.removeItem("profilePicRemoteURL");
  _applyProfileAvatar();
  closeAvatarPicker();
  window.LB?.syncAvatar();
  syncUserData();
}

function handleAvatarPhoto(input) {
  const file = input.files[0];
  if (!file) return;
  const previousAvatar = {
    type: localStorage.getItem("profilePicType") || "icon",
    value: localStorage.getItem("profilePicValue") || "",
    remoteUrl: localStorage.getItem("profilePicRemoteURL") || ""
  };
  const reader = new FileReader();
  reader.onload = e => {
    const img = new Image();
    img.onload = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 120; canvas.height = 120;
      const ctx = canvas.getContext("2d");
      const size = Math.min(img.width, img.height);
      const x = (img.width - size) / 2;
      const y = (img.height - size) / 2;
      ctx.drawImage(img, x, y, size, size, 0, 0, 120, 120);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
      const avatarEl = document.getElementById("profileAvatar");
      if (avatarEl) avatarEl.innerHTML = `<img src="${dataUrl}" alt="avatar" class="avatar-photo-img">`;
      closeAvatarPicker();

      const user = window.Auth?.getCurrentUser();
      if (!user || !window.Auth?.uploadAvatarPhoto) {
        _restorePreviousAvatar(previousAvatar);
        alert("Sign in before uploading a profile photo.");
        return;
      }

      try {
        const remoteUrl = await window.Auth.uploadAvatarPhoto(user.uid, dataUrl);
        localStorage.setItem("profilePicType", "photo");
        localStorage.setItem("profilePicRemoteURL", remoteUrl);
        localStorage.removeItem("profilePicValue");
        _applyProfileAvatar();
        window.LB?.syncAvatar();
        syncUserData();
      } catch (err) {
        console.warn("Avatar upload failed:", err);
        _restorePreviousAvatar(previousAvatar);
        alert("Photo upload failed. Your previous avatar was kept.");
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
  input.value = "";
}

function _restorePreviousAvatar(previousAvatar) {
  localStorage.setItem("profilePicType", previousAvatar.type || "icon");
  if (previousAvatar.remoteUrl) localStorage.setItem("profilePicRemoteURL", previousAvatar.remoteUrl);
  else localStorage.removeItem("profilePicRemoteURL");
  if (previousAvatar.type === "photo") localStorage.removeItem("profilePicValue");
  else if (previousAvatar.value) localStorage.setItem("profilePicValue", previousAvatar.value);
  else localStorage.removeItem("profilePicValue");
  _applyProfileAvatar();
}

function _applyProfileAvatar() {
  const el = document.getElementById("profileAvatar");
  if (!el) return;
  const type = localStorage.getItem("profilePicType") || "icon";
  if (type === "photo") {
    const src = localStorage.getItem("profilePicRemoteURL") || localStorage.getItem("profilePicValue") || "";
    el.innerHTML = `<img src="${src}" alt="avatar" class="avatar-photo-img">`;
  } else {
    // "school" (the cap) was the old default every account was saved with,
    // so it counts as "no picture chosen".
    const value = localStorage.getItem("profilePicValue");
    if (value && value !== "school") { el.innerHTML = `<span class="material-symbols-outlined">${value}</span>`; return; }
    // No picture chosen yet: show the first letter of the name, not a cap.
    const name = (typeof profileData !== "undefined" && profileData?.displayName) || localStorage.getItem("authUsername") || "";
    const letter = (Array.from(name.trim())[0] || "").toUpperCase();
    el.innerHTML = letter
      ? `<span class="profile-avatar-initial">${letter.replace(/[&<>"]/g, "")}</span>`
      : `<span class="material-symbols-outlined">person</span>`;
  }
}

// ── Profile Info Modal ─────────────────────────────────────────────────────────

function showLbUserInfo(id) {
  const e = _lbEntryCache[id];
  if (!e) return;

  const avatarEl = document.getElementById("lbUserAvatar");
  avatarEl.innerHTML = _renderAvatar(e.avatar);

  document.getElementById("lbUserName").textContent = e.name || "—";

  // For own entry use live localStorage so values are always current.
  // Fall back to display name match to handle legacy random-UUID entries.
  const myName = localStorage.getItem("authDisplayName");
  const isMe = window.LB?.getUserId() === id || (myName && e.name === myName);
  const joinRaw = isMe ? localStorage.getItem("appJoinDate") : e.joinDate;
  document.getElementById("lbUserJoinDate").textContent = joinRaw
    ? new Date(joinRaw).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    : "—";

  const rawSeconds = isMe
    ? (Number(localStorage.getItem("totalStudySeconds")) || 0)
    : (Number(e.studySeconds) || 0);
  const hours = Math.floor(rawSeconds / 3600);
  const mins = Math.floor((rawSeconds % 3600) / 60);
  document.getElementById("lbUserTime").textContent = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  const tests = isMe
    ? (() => { try { return (JSON.parse(localStorage.getItem("greekVocabStats") || "{}").tests || []).length; } catch { return 0; } })()
    : (e.testsCompleted || 0);
  document.getElementById("lbUserTests").textContent = tests;

  document.getElementById("lbUserModal").classList.add("open");
}

function closeLbUserModal() {
  document.getElementById("lbUserModal").classList.remove("open");
}
