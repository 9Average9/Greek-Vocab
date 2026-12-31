// Habits: the Habits page, friends on habits, the Home habit widget and reminders.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Habits ────────────────────────────────────────────────────────────────────
let _habitsUnsub = null;
let _habitItems = [];
let _habitsLoaded = false;
let _habitsTab = "mine";
const _habitEntryInProgress = new Set(); // guards against rapid double-taps
let _friendsHabitsCache = {};
let _habitImportRows = [];
let _habitCreateFriends = new Set();
let _habitCreateIcon = "menu_book";
let _habitCreateColor = "";
let _habitSettingsFriends = {};
let _habitFriendCache = {};
let _habitReminderSettings = {};
let _habitCalHabitId = null;
let _habitCalYear = null;
let _habitCalMonth = null;
let _habitNoteHabitId = null;
let _habitNoteDate = null;

const HABIT_ICONS = [
  "menu_book","auto_stories","self_improvement","fitness_center",
  "directions_run","local_drink","restaurant","music_note",
  "code","school","volunteer_activism","favorite",
  "nightlight","wb_sunny","groups","church",
  "psychology","directions_walk","nature","star",
  "bolt","spa","piano","hiking"
];

const HABIT_COLORS = [
  "#2d6a4f","#0891b2","#1d4ed8","#7c3aed",
  "#d97706","#dc2626","#db2777","#0f766e"
];

function _renderHabitIconPicker(targetId, selectedIcon, onSelectFn) {
  const el = document.getElementById(targetId);
  if (!el) return;
  el.innerHTML = HABIT_ICONS.map(icon =>
    `<button type="button" class="habit-icon-option${selectedIcon === icon ? " selected" : ""}" onclick="${onSelectFn}('${icon}')">
      <span class="material-symbols-outlined">${icon}</span>
    </button>`).join("");
}

function _renderHabitColorPicker(targetId, selectedColor, onSelectFn) {
  const el = document.getElementById(targetId);
  if (!el) return;
  const noColor = !selectedColor;
  el.innerHTML =
    `<button type="button" class="habit-color-swatch habit-color-none${noColor ? " selected" : ""}" onclick="${onSelectFn}('')" title="Theme color"><span class="material-symbols-outlined">palette</span></button>` +
    HABIT_COLORS.map(c =>
      `<button type="button" class="habit-color-swatch${selectedColor === c ? " selected" : ""}" style="background:${c}" onclick="${onSelectFn}('${c}')" aria-label="${c}"></button>`
    ).join("");
}

function _applyHabitPreview(iconPreviewId, iconDisplayId, icon, color) {
  const preview = document.getElementById(iconPreviewId);
  const display = document.getElementById(iconDisplayId);
  if (preview) {
    preview.style.background = color ? `color-mix(in srgb,${color} 16%,transparent)` : "";
    preview.style.color = color || "";
  }
  if (display) display.textContent = icon || "menu_book";
}

function _habitEsc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function _habitTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function _habitEncourageKey(ownerUid, habitId, dateKey = _habitTodayKey()) {
  return `habitEncourage:${dateKey}:${ownerUid}:${habitId}`;
}

function _habitEncouragedToday(ownerUid, habitId) {
  try {
    return localStorage.getItem(_habitEncourageKey(ownerUid, habitId)) === "sent";
  } catch {
    return false;
  }
}

function _markHabitEncouragedToday(ownerUid, habitId) {
  try {
    localStorage.setItem(_habitEncourageKey(ownerUid, habitId), "sent");
  } catch {}
}

function _habitDateMs(dateKey) {
  const ms = Date.parse(`${dateKey}T00:00:00`);
  return Number.isFinite(ms) ? ms : 0;
}

function _habitKeyForDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function _habitShiftDateKey(dateKey, deltaDays) {
  const [year, month, day] = String(dateKey || _habitTodayKey()).split("-").map(Number);
  const d = new Date(year, month - 1, day);
  d.setDate(d.getDate() + deltaDays);
  return _habitKeyForDate(d);
}

// ── Planned days ─────────────────────────────────────────────────────────────
// A habit is planned every day, Monday to Friday, or on chosen weekdays
// (schedule.days: 0 = Sunday … 6 = Saturday). A day it isn't planned is a rest
// day: never missed, and it doesn't break a streak. Doing it anyway still counts.
function _habitPlanDays(habit) {
  const s = habit?.schedule || {};
  if (s.type === "days" && Array.isArray(s.days) && s.days.length) {
    const days = [...new Set(s.days.map(Number))].filter(d => d >= 0 && d <= 6).sort((a, b) => a - b);
    if (days.length) return days;
  }
  if (s.type === "weekdays") return [1, 2, 3, 4, 5];
  return [0, 1, 2, 3, 4, 5, 6];
}

function _habitPlannedOn(habit, dateKey) {
  if (!habit) return true;
  return _habitPlanDays(habit).includes(new Date(`${dateKey}T00:00:00`).getDay());
}

// "Every day", "Weekdays", "Thursdays", "Mon, Wed & Fri".
function _habitPlanLabel(habit) {
  const days = _habitPlanDays(habit);
  if (days.length === 7) return "Every day";
  if (days.join() === "1,2,3,4,5") return "Weekdays";
  if (days.join() === "0,6") return "Weekends";
  const order = [1, 2, 3, 4, 5, 6, 0].filter(d => days.includes(d));
  if (order.length === 1) return HABIT_DAY_NAMES[order[0]] + "s";
  const short = order.map(d => HABIT_DAY_NAMES[d].slice(0, 3));
  return short.slice(0, -1).join(", ") + " & " + short[short.length - 1];
}
const HABIT_DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Each day's status. Entries are keyed by date; older ones may not repeat the
// date inside, so the key counts too.
function _habitStatusByDate(entries = {}) {
  const byDate = {};
  Object.entries(entries || {}).forEach(([key, e]) => {
    const date = e?.date || key;
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(date))) byDate[date] = e?.status;
  });
  return byDate;
}
function _habitEntryStatus(entries, dateKey) { return _habitStatusByDate(entries)[dateKey]; }

// Days in a row the habit was kept: done days count, planned skips and rest
// days pass over, and a planned day left undone ends it. Today still being
// open doesn't break it. Pass the habit so its rest days are known.
function _habitCurrentStreak(entries = {}, habit = null) {
  const byDate = _habitStatusByDate(entries);
  const todayKey = _habitTodayKey();
  let key = todayKey;
  let streak = 0;
  for (let i = 0; i < 3660; i++) {
    const status = byDate[key];
    if (status === "success") streak++;
    else if (status === "skipped") { /* planned skip: passes over */ }
    else if (status === "missed") break;
    else if (key === todayKey) { /* still open today */ }
    else if (_habitPlannedOn(habit, key)) break;
    key = _habitShiftDateKey(key, -1);
  }
  return streak;
}

function _habitBestStreak(entries = {}, habit = null) {
  const byDate = _habitStatusByDate(entries);
  const dates = Object.keys(byDate).sort((a, b) => _habitDateMs(a) - _habitDateMs(b));
  if (!dates.length) return 0;
  const todayKey = _habitTodayKey();
  let best = 0;
  let current = 0;
  let key = dates[0];
  for (let i = 0; i < 3660 && _habitDateMs(key) <= _habitDateMs(todayKey); i++) {
    const status = byDate[key];
    if (status === "success") { current++; best = Math.max(best, current); }
    else if (status === "skipped") { /* passes over */ }
    else if (status === "missed") current = 0;
    else if (key !== todayKey && _habitPlannedOn(habit, key)) current = 0;
    key = _habitShiftDateKey(key, 1);
  }
  return best;
}

function _habitFirstDate(entries = {}) {
  const days = Object.keys(_habitStatusByDate(entries))
    .sort((a, b) => _habitDateMs(a) - _habitDateMs(b));
  return days[0] || _habitTodayKey();
}

function _habitStatusLabel(status) {
  if (status === "success") return "Done";
  if (status === "skipped") return "Skipped";
  if (status === "missed") return "Missed";
  if (status === "rest") return "Not planned";
  return "Open";
}

function _habitNormalizeStatus(status) {
  const s = String(status || "").trim().toLowerCase();
  if (["success", "complete", "completed", "done", "yes", "1", "true"].includes(s)) return "success";
  if (["skip", "skipped", "excused"].includes(s)) return "skipped";
  if (["fail", "failed", "missed", "no", "0", "false"].includes(s)) return "missed";
  return s || "open";
}

function _habitMilestoneForStreak(streak) {
  const milestones = [
    { key: "30", days: 30, xp: 750, label: "30-day habit streak" },
    { key: "14", days: 14, xp: 350, label: "14-day habit streak" },
    { key: "7", days: 7, xp: 175, label: "7-day habit streak" },
    { key: "3", days: 3, xp: 75, label: "3-day habit streak" }
  ];
  return milestones.find(m => streak >= m.days) || null;
}

function _habitEntryStatusForDate(habit, dateKey) {
  const entry = habit.entries?.[dateKey];
  if (entry?.status === "success") return "success";
  if (entry?.status === "skipped") return "skipped";
  if (entry?.status === "missed") return "missed";
  const firstEntry = _habitFirstDate(habit.entries || {});
  const created = habit.createdAtMs ? _habitKeyForDate(new Date(habit.createdAtMs)) : firstEntry;
  const start = _habitDateMs(firstEntry) < _habitDateMs(created) ? firstEntry : created;
  if (!_habitPlannedOn(habit, dateKey)) return "rest";
  if (_habitDateMs(dateKey) < _habitDateMs(start)) return "open";
  if (_habitDateMs(dateKey) < _habitDateMs(_habitTodayKey())) return "missed";
  return "open";
}

function _habitLastSevenDays(habit) {
  const today = _habitTodayKey();
  const dayOfWeek = new Date(`${today}T00:00:00`).getDay(); // 0=Sun, 6=Sat
  return Array.from({ length: 7 }, (_, i) => {
    const date = _habitShiftDateKey(today, i - dayOfWeek);
    return { date, status: _habitEntryStatusForDate(habit, date) };
  });
}

// This week as seven colored tiles (letter under each, a dot when that day has a
// note), plus how many of the seven are done. Tiles open that day's note when
// the habit is the user's own, or when a friend's day has a note.
function _habitWeekTilesHtml(habit, allowNoteEdit = false) {
  const days = _habitLastSevenDays(habit);
  const complete = days.filter(d => d.status === "success").length;
  const planned = days.filter(d => d.status !== "rest").length;
  const tiles = days.map(d => {
    const dayLabel = new Date(`${d.date}T00:00:00`).toLocaleDateString(undefined, { weekday: "short" }).slice(0, 1);
    const icon = d.status === "success" ? "check" : d.status === "skipped" ? "remove" : d.status === "missed" ? "close" : d.status === "rest" ? "bedtime" : "";
    const note = (habit.entries?.[d.date]?.comment || "").trim();
    const inner = `<i title="${_habitEsc(d.date)} ${_habitEsc(_habitStatusLabel(d.status))}">${icon ? `<span class="material-symbols-outlined">${icon}</span>` : ""}</i>${dayLabel}<em></em>`;
    const cls = `hb-day ${d.status}${note ? " has-note" : ""}`;
    if (allowNoteEdit || note) {
      return `<button class="${cls}" onclick="openHabitNoteModal('${_habitEsc(habit.id)}','${_habitEsc(d.date)}')" title="${note ? _habitEsc(note) : "Add note for " + _habitEsc(d.date)}">${inner}</button>`;
    }
    return `<div class="${cls}">${inner}</div>`;
  }).join("");
  return { html: `<div class="hb-week" aria-label="This week">${tiles}</div>`, complete, planned };
}

// Text color for a filled button: dark ink on a light color, white on a dark one.
function _habitInk(color) {
  const c = String(color || "").trim();
  let r, g, b, m;
  if ((m = c.match(/^#([0-9a-f]{3,8})$/i))) {
    const h = m[1].length < 6 ? m[1].slice(0, 3).split("").map(x => x + x).join("") : m[1].slice(0, 6);
    [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  } else if ((m = c.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i))) {
    [r, g, b] = [m[1], m[2], m[3]].map(Number);
  } else return "#fff";
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return 1.05 / (L + 0.05) >= 3 ? "#fff" : "#0b1220"; // white unless too light for bold text
}

// The theme color, and the text color for buttons filled with it (set on the
// page so New Habit and the saved-note button stay readable in every theme).
function _habitAccent() {
  return getComputedStyle(document.getElementById("habitsPage") || document.documentElement).getPropertyValue("--secondary-color").trim();
}
function _habitSyncAccentInk() {
  const accent = _habitAccent();
  document.getElementById("habitsPage")?.style.setProperty("--hb-on-accent", _habitInk(accent));
  return accent;
}

// The habit's own color for its card (the theme color when it has none).
function _habitCardColor(habit) {
  const c = String(habit.color || "").trim();
  return /^#[0-9a-f]{3,8}$/i.test(c) || /^(rgb|hsl)a?\([\d\s.,%]+\)$/i.test(c) ? c : "var(--secondary-color)";
}

function _habitCardTopHtml(habit, streak, idOpen) {
  const icon = _habitEsc(habit.icon || "menu_book");
  const id = `<span class="hb-ico"><span class="material-symbols-outlined">${icon}</span></span>
      <span class="hb-name"><b>${_habitEsc(habit.name)}</b>${habit.description ? `<small>${_habitEsc(habit.description)}</small>` : ""}</span>`;
  return `<div class="hb-top">
      ${idOpen ? `<button class="hb-id" onclick="${idOpen}">${id}</button>` : `<div class="hb-id">${id}</div>`}
      <div class="hb-big"><strong><span class="material-symbols-outlined">local_fire_department</span>${streak}</strong><small>current streak</small></div>
    </div>`;
}

function _habitMonthHtml(habit, year, month) {
  const title = new Date(year, month, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const first = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0).getDate();
  const blanks = first.getDay();
  const cells = [];
  for (let i = 0; i < blanks; i++) cells.push('<div class="habit-cal-day blank"></div>');
  for (let day = 1; day <= lastDay; day++) {
    const date = new Date(year, month, day);
    const key = _habitKeyForDate(date);
    const status = _habitEntryStatusForDate(habit, key);
    const isToday = key === _habitTodayKey();
    const icon = status === "success"
      ? '<span class="material-symbols-outlined">check</span>'
      : status === "missed"
        ? '<span class="material-symbols-outlined">close</span>'
        : status === "skipped"
          ? '<span class="material-symbols-outlined">snooze</span>'
          : status === "rest"
            ? `<span class="habit-cal-rest">${day}</span>`
            : String(day);
    const note = (habit.entries?.[key]?.comment || "").trim();
    const dot = note ? '<span class="habit-cal-note-dot"></span>' : '';
    cells.push(`<button class="habit-cal-day ${status}${isToday ? " today" : ""}${note ? " has-note" : ""}" onclick="openHabitNoteModal('${_habitEsc(habit.id)}','${_habitEsc(key)}')" title="${note ? _habitEsc(note) : "Add note for " + _habitEsc(key)}">${icon}${dot}</button>`);
  }
  return `
    <div class="habit-calendar-month">
      <div class="habit-calendar-head"><span>${_habitEsc(title)}</span></div>
      <div class="habit-weekdays"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
      <div class="habit-cal-grid">${cells.join("")}</div>
    </div>`;
}

async function _habitLoadFriendProfiles(uids = friendsList || []) {
  const wanted = [...new Set((uids || []).filter(Boolean))];
  await Promise.all(wanted.map(async uid => {
    if (uid in _habitFriendCache) return;
    const user = await window.Friends?.getUser?.(uid).catch(() => null);
    _habitFriendCache[uid] = user || null;
  }));
  return wanted.map(uid => _habitFriendCache[uid]).filter(u => u && u.uid);
}

// ── Self-healing for deleted accounts ──────────────────────────────────────────
// When a profile lookup comes back empty, confirm the account is actually gone
// (userMissing distinguishes "deleted" from "offline"), then quietly scrub the
// uid out of this user's data: habit share/accountability lists and the friends
// list. Each uid is checked at most once per session.
const _habitPrunedUids = new Set();
async function _habitPruneMissingUids(uids = []) {
  const myUid = window.Auth?.getCurrentUser?.()?.uid;
  if (!myUid || !window.Friends?.userMissing) return;
  const candidates = [...new Set(uids)].filter(uid =>
    uid && uid !== myUid && !_habitPrunedUids.has(uid) && _habitFriendCache[uid] == null);
  for (const uid of candidates) {
    _habitPrunedUids.add(uid);
    const missing = await window.Friends.userMissing(uid).catch(() => null);
    if (missing !== true) continue; // prune only confirmed-deleted accounts
    // Scrub from this user's habits (local mirror immediately, server behind it)
    for (const habit of _habitItems) {
      const partners = habit.accountabilityUids || habit.shareUids || [];
      if (!partners.includes(uid)) continue;
      const cleaned = partners.filter((p) => p !== uid);
      habit.accountabilityUids = cleaned;
      if (habit.shareUids) habit.shareUids = habit.shareUids.filter((p) => p !== uid);
      window.Habits?.update?.(myUid, habit.id, {
        name: habit.name,
        description: habit.description || "",
        scheduleType: habit.schedule?.type || "daily",
        accountabilityUids: cleaned,
        icon: habit.icon || "menu_book",
        color: habit.color || ""
      }).catch(() => {});
    }
    // Scrub from the friends list (our side only — theirs no longer exists)
    if ((friendsList || []).includes(uid)) {
      friendsList = friendsList.filter((f) => f !== uid);
      window.Friends?.removeFriend?.(myUid, uid).catch(() => {});
    }
  }
}

function _drawFriendChips(el, friendUids, selectedSet, onToggleName) {
  const users = (friendUids || [])
    .map(uid => _habitFriendCache[uid])
    .filter(u => u && u.uid)
    .sort((a, b) => (a.displayName || a.username || "").localeCompare(b.displayName || b.username || ""));
  if (!users.length) {
    el.innerHTML = '<p class="study-board-empty">No friends found. Add friends to tag accountability partners.</p>';
    return;
  }
  el.innerHTML = users.map(user => {
    const name = _habitEsc(user.displayName || "Friend");
    const selected = selectedSet.has(user.uid);
    const avatar = _renderAvatar(user?.avatar || "person");
    return `
      <button type="button" class="habit-friend-chip${selected ? " selected" : ""}" onclick="${onToggleName}('${_habitEsc(user.uid)}')">
        <span class="habit-friend-avatar">${avatar}</span>
        <span>${name}</span>
        <span class="material-symbols-outlined">${selected ? "check_circle" : "radio_button_unchecked"}</span>
      </button>`;
  }).join("");
}

async function _renderHabitFriendPicker(targetId, selectedSet, onToggleName) {
  const el = document.getElementById(targetId);
  if (!el) return;
  const friendUids = (friendsList || []).filter(Boolean);
  if (!friendUids.length) {
    el.innerHTML = '<p class="study-board-empty">Add friends first, then choose accountability partners here.</p>';
    return;
  }
  const uncached = friendUids.filter(uid => !(uid in _habitFriendCache));
  if (uncached.length) {
    el.innerHTML = '<p class="study-board-empty">Loading friends...</p>';
    await Promise.all(uncached.map(async uid => {
      const user = await window.Friends?.getUser(uid).catch(() => null);
      _habitFriendCache[uid] = user || null;
    }));
  }
  _drawFriendChips(el, friendUids, selectedSet, onToggleName);
}

function _parseCsvLine(line, delimiter) {
  const cells = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(cell);
      cell = "";
    } else {
      cell += ch;
    }
  }
  cells.push(cell);
  return cells.map(v => v.trim());
}

function parseHabitShareCsv(text) {
  const clean = String(text || "").replace(/^\uFEFF/, "").trim();
  if (!clean) return [];
  const lines = clean.split(/\r?\n/).filter(line => line.trim());
  const delimiter = lines[0].includes("\t") ? "\t" : ",";
  const headers = _parseCsvLine(lines.shift(), delimiter).map(h => h.toLowerCase());
  const idx = {
    habit: headers.indexOf("habit"),
    date: headers.indexOf("date"),
    status: headers.indexOf("status"),
    comment: headers.indexOf("comment")
  };
  if (idx.habit < 0 || idx.date < 0 || idx.status < 0) {
    throw new Error("CSV must include Habit, Date, and Status columns.");
  }
  return lines.map((line, rowIndex) => {
    const cells = _parseCsvLine(line, delimiter);
    const habit = cells[idx.habit] || "";
    const date = cells[idx.date] || "";
    if (!habit || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    return {
      habit,
      date,
      status: _habitNormalizeStatus(cells[idx.status]),
      comment: idx.comment >= 0 ? (cells[idx.comment] || "") : "",
      sourceRow: rowIndex + 2
    };
  }).filter(Boolean);
}

// Opening motion: the picture settles and the sections rise in one after
// another (see habits.css). The class comes off once the motion is done, so
// later redraws (ticking a habit) don't replay it.
function _habitPlayEntrance() {
  const page = document.getElementById("habitsPage");
  if (!page) return;
  clearTimeout(_habitPlayEntrance._t);
  page.classList.remove("hb-enter");
  void page.offsetWidth;
  page.classList.add("hb-enter");
  _habitPlayEntrance._at = performance.now();
  _habitPlayEntrance._t = setTimeout(() => page.classList.remove("hb-enter"), 1600);
  const list = document.getElementById("habitsList");
  if (list) list._hbFresh = true;
}

// Draws the habits list. The habits rise in once per visit, when they first
// show. Their data often arrives two or three times while the page opens (saved
// copy, server, friends' names): the same content isn't drawn again, and a real
// change mid-rise carries on from where the rise was instead of starting over.
function _habitDrawList(list, html, isHabits) {
  const now = performance.now();
  if (list._hbHtml !== html) {
    if (list.classList.contains("hb-in")) list.style.setProperty("--hb-lag", `${Math.round(list._hbLag - (now - list._hbAt))}ms`);
    list._hbHtml = html;
    list.innerHTML = html;
  }
  if (!isHabits || !list._hbFresh) return;
  list._hbFresh = false;
  // Right behind the sections above it, or at once if those are already in.
  list._hbLag = Math.max(0, 300 - (now - (_habitPlayEntrance._at || 0)));
  list._hbAt = now;
  list.style.setProperty("--hb-lag", `${Math.round(list._hbLag)}ms`);
  list.classList.remove("hb-in");
  void list.offsetWidth;
  list.classList.add("hb-in");
  clearTimeout(list._hbT);
  list._hbT = setTimeout(() => list.classList.remove("hb-in"), list._hbLag + 1000);
}
function _habitListNote(list, text) { _habitDrawList(list, `<p class="study-board-empty">${text}</p>`, false); }

// Decode the header picture ahead of time so it is ready the moment the page
// opens (no late pop-in while the page grows out of the Home card).
function _habitWarmHeader() {
  const img = document.querySelector("#habitsPage .hb-hero-img");
  if (!img || img._hbWarm) return;
  img._hbWarm = true;
  img.decode?.().catch(() => { img._hbWarm = false; });
}

// The Home button sits over the picture as a bare white icon; once the page
// scrolls past the picture it gets a small frosted circle so it stays readable.
function _habitBindHomeButton() {
  const page = document.getElementById("habitsPage");
  const sc = page?.querySelector(".habits-scroll");
  if (!sc) return;
  const sync = () => page.classList.toggle("hb-scrolled", sc.scrollTop > 120);
  if (!sc._hbHomeBound) { sc._hbHomeBound = true; sc.addEventListener("scroll", sync, { passive: true }); }
  sync();
}

// opening: the page was just opened (plays the entrance). Without it, this only
// catches the page up, e.g. once sign-in has finished behind it.
async function startHabitsPage(opening = false) {
  const list = document.getElementById("habitsList");
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!list) return;
  _habitSyncAccentInk();
  _habitBindHomeButton();
  _habitWarmHeader();
  if (opening) _habitPlayEntrance();
  if (!uid) {
    if (!_authReady) {
      // Auth is still resolving — show a neutral loading state and retry
      _habitListNote(list, 'Loading habits...');
      setTimeout(() => {
        if (document.getElementById("habitsPage")?.classList.contains("active")) startHabitsPage();
      }, 500);
    } else {
      _habitListNote(list, 'Sign in to track habits.');
    }
    return;
  }
  if (!window.Habits?.listen) {
    _habitListNote(list, 'Loading habits...');
    setTimeout(() => {
      if (document.getElementById("habitsPage")?.classList.contains("active")) startHabitsPage();
    }, 500);
    return;
  }
  // restore tab UI to saved state
  _applyHabitsTabUI(_habitsTab);
  // If the listener is already running, render from cached data immediately
  if (_habitsUnsub) {
    if (_habitsLoaded) renderHabits();
    if (_habitsTab === "friends") loadFriendsHabits();
    return;
  }
  _habitListNote(list, 'Loading habits...');
  _startHabitsListener();
  if (_habitsTab === "friends") loadFriendsHabits();
}

// One shared real-time habits listener feeds both the Habits page and the
// home screen Habit Builder widget.
function _startHabitsListener() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (_habitsUnsub || !uid || !window.Habits?.listen) return;
  (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => _habitWarmHeader());
  _habitsLoaded = false;
  _habitsUnsub = window.Habits.listen(uid, habits => {
    _habitItems = habits || [];
    _habitsLoaded = true;
    rpFollowHabitDays();
    if (typeof _rpDedupeHabits === 'function' && !_rpDedupeHabitsDone) {
      clearTimeout(_startHabitsListener._rpT);
      _startHabitsListener._rpT = setTimeout(_rpDedupeHabits, 4000);
    }
    if (document.getElementById("habitsPage")?.classList.contains("active")) renderHabits();
    _renderHomeHabitWidget();
  });
}

// ── Habit Builder home widget ─────────────────────────────────────────────────
// A glanceable daily pulse: how many habits are done today. Tapping it opens
// the Habits page.
function _renderHomeHabitWidget() {
  const headline = document.getElementById('hhwHeadline');
  if (!headline) return;
  const sub = document.getElementById('hhwSub');
  const progress = document.getElementById('hhwProgress');
  const fill = document.getElementById('hhwBarFill');
  const count = document.getElementById('hhwCount');

  const habits = _habitsLoaded ? (_habitItems || []) : null;
  if (!habits || !habits.length) {
    headline.textContent = 'Build habits that stick';
    if (sub) sub.textContent = '';
    progress?.classList.add('hidden');
    return;
  }

  const today = _habitTodayKey();
  // Only habits planned for today (or done anyway) count toward today.
  const todays = habits.filter(h => _habitPlannedOn(h, today) || h.entries?.[today]?.status === 'success');
  const done = todays.filter(h => h.entries?.[today]?.status === 'success').length;
  const total = todays.length;
  if (!total) {
    headline.textContent = 'Rest day: nothing planned today';
    if (sub) sub.textContent = 'Your habits pick back up on their next day.';
    progress?.classList.add('hidden');
    return;
  }

  headline.textContent = done >= total
    ? 'All habits done today!'
    : `${done} of ${total} habit${total === 1 ? '' : 's'} done today`;
  if (sub) {
    sub.textContent = done >= total
      ? 'Way to show up for what matters.'
      : 'Small daily wins build a lasting walk.';
  }
  if (progress && fill && count) {
    progress.classList.remove('hidden');
    fill.style.width = `${Math.round((done / total) * 100)}%`;
    count.textContent = `${done}/${total}`;
  }
}

function _applyHabitsTabUI(tab) {
  document.getElementById("habitsTabMine")?.classList.toggle("active", tab === "mine");
  document.getElementById("habitsTabFriends")?.classList.toggle("active", tab === "friends");
  const myPane = document.getElementById("myHabitsPane");
  const frPane = document.getElementById("friendsHabitsPane");
  if (myPane) myPane.style.display = tab === "mine" ? "" : "none";
  if (frPane) frPane.style.display = tab === "friends" ? "" : "none";
}

function switchHabitsTab(tab) {
  _habitsTab = tab;
  _applyHabitsTabUI(tab);
  if (tab === "friends") loadFriendsHabits();
}

async function loadFriendsHabits() {
  const container = document.getElementById("friendsHabitsList");
  if (!container) return;
  const friends = (friendsList || []).filter(Boolean);
  if (!friends.length) {
    container.innerHTML = '<p class="study-board-empty">No friends yet. Add friends in the Community tab.</p>';
    return;
  }
  container.innerHTML = '<p class="study-board-empty">Loading friends\' habits...</p>';

  // Load any uncached friends
  const uncached = friends.filter(uid => !(uid in _friendsHabitsCache));
  await Promise.all(uncached.map(async uid => {
    try {
      const profilePromise = (uid in _habitFriendCache)
        ? Promise.resolve(_habitFriendCache[uid])
        : window.Friends?.getUser(uid).catch(() => null);
      const [profile, habits] = await Promise.all([
        profilePromise,
        window.Habits?.getFriendHabits(uid).catch(() => [])
      ]);
      _habitFriendCache[uid] = profile || null;
      _friendsHabitsCache[uid] = { profile: profile || null, habits: habits || [] };
    } catch {
      _habitFriendCache[uid] = _habitFriendCache[uid] ?? null;
      _friendsHabitsCache[uid] = { profile: null, habits: [] };
    }
  }));

  renderFriendsHabits();
  _habitPruneMissingUids(friends);
}

function renderFriendsHabits() {
  const container = document.getElementById("friendsHabitsList");
  if (!container) return;
  const friends = (friendsList || []).filter(Boolean);
  if (!friends.length) {
    container.innerHTML = '<p class="study-board-empty">No friends yet. Add friends in the Community tab.</p>';
    return;
  }

  // Sort alphabetically by display name; skip friends with no resolvable profile
  const sorted = friends
    .map(uid => _friendsHabitsCache[uid])
    .filter(d => d && d.profile && d.profile.uid)
    .sort((a, b) => {
      const na = (a.profile.displayName || a.profile.username || "").toLowerCase();
      const nb = (b.profile.displayName || b.profile.username || "").toLowerCase();
      return na.localeCompare(nb);
    });

  if (!sorted.length) {
    container.innerHTML = '<p class="study-board-empty">Loading friends\' habits...</p>';
    return;
  }

  container.innerHTML = sorted.map(({ profile, habits }) => {
    const name = _habitEsc(profile.displayName || profile.username || "Friend");
    const uid = _habitEsc(profile.uid || "");
    const avatar = _renderAvatar(profile.avatar || "person");
    if (!habits.length) {
      return `<div class="friend-habit-section">
        <div class="friend-habit-section-name">
          <span class="friend-habit-section-avatar">${avatar}</span>${name}
        </div>
        <div class="friend-habit-empty-card">
          <span class="material-symbols-outlined">sentiment_satisfied</span>
          <p>${name} does not have any habits yet, encourage them to start making healthy ones</p>
        </div>
      </div>`;
    }
    const firstHabit = habits[0];
    const moreCount = habits.length - 1;
    return `<div class="friend-habit-section">
      <div class="friend-habit-section-name">
        <span class="friend-habit-section-avatar">${avatar}</span>${name}
      </div>
      <div onclick="showFriendHabitsModal('${uid}')" style="cursor:pointer">
        ${_renderFriendHabitCard(firstHabit, uid)}
      </div>
      ${moreCount > 0 ? `<button class="friend-habit-more-btn" onclick="showFriendHabitsModal('${uid}')">
        <span class="material-symbols-outlined">expand_more</span>
        View all ${habits.length} habits
      </button>` : ""}
    </div>`;
  }).join("");
}

function _renderFriendHabitCard(habit, friendUid = '') {
  const entries = habit.entries || {};
  const count = Object.values(entries).filter(e => e.status === "success").length;
  const streak = _habitCurrentStreak(entries, habit);
  const ownerUidRaw = friendUid || habit.ownerUid || "";
  const ownerUid = _habitEsc(ownerUidRaw);
  const habitId = _habitEsc(habit.id || "");
  const encouraged = _habitEncouragedToday(ownerUidRaw, habit.id || "");
  const week = _habitWeekTilesHtml(habit);
  const encourageBtn = ownerUidRaw
    ? `<button type="button" class="hb-done friend-habit-encourage-btn${encouraged ? " sent" : ""}" onclick="sendFriendHabitEncouragement(event,'${ownerUid}','${habitId}')" ${encouraged ? "disabled" : ""}>
        <span class="material-symbols-outlined">${encouraged ? "check_circle" : "volunteer_activism"}</span>
        <span>${encouraged ? "Sent" : "Encourage"}</span>
      </button>`
    : "";
  const notesBtn = ownerUidRaw
    ? `<button class="hb-ib" onclick="event.stopPropagation();openFriendHabitNotesHistory('${ownerUid}','${habitId}')" title="Notes" aria-label="Notes"><span class="material-symbols-outlined">history_edu</span></button>`
    : "";
  const accent = _habitAccent();
  return `<article class="hb-card friend-habit-card" style="--c:${_habitCardColor(habit)};--c-ink:${_habitInk(habit.color || accent)}">
    ${_habitCardTopHtml(habit, streak, "")}
    ${week.html}
    <div class="hb-meta">
      <span class="hb-chip">${week.complete}/${week.planned} this week</span>
      <span class="hb-chip gold"><span class="material-symbols-outlined">emoji_events</span>${count} completions</span>
    </div>
    ${encourageBtn || notesBtn ? `<div class="hb-row">${encourageBtn}${notesBtn}</div>` : ""}
  </article>`;
}

async function sendFriendHabitEncouragement(event, ownerUid, habitId) {
  event?.preventDefault?.();
  event?.stopPropagation?.();
  const me = window.Auth?.getCurrentUser();
  if (!me || !ownerUid || !habitId) return;
  if (_habitEncouragedToday(ownerUid, habitId)) return;

  const cached = _friendsHabitsCache[ownerUid];
  const habit = cached?.habits?.find(h => h.id === habitId);
  const friendName = cached?.profile?.displayName || cached?.profile?.username || "your friend";
  const btn = event?.currentTarget;
  if (btn) {
    btn.disabled = true;
    btn.classList.add("sending");
    btn.innerHTML = '<span class="material-symbols-outlined">hourglass_top</span><span>Sending</span>';
  }

  // Done today: "… is cheering you on for completing …"; otherwise "… keep going …".
  const reason = _habitEntryStatus(habit?.entries, _habitTodayKey()) === "success" ? "completed" : "encourage";
  const result = await window.Habits?.encourage?.(me.uid, ownerUid, habitId, habit?.name || "habit", _habitTodayKey(), reason);
  if (result?.ok || result?.reason === "alreadySent") {
    _markHabitEncouragedToday(ownerUid, habitId);
    if (btn) {
      btn.classList.remove("sending");
      btn.classList.add("sent", "sent-pop");
      btn.innerHTML = '<span class="material-symbols-outlined">check_circle</span><span>Sent</span>';
      setTimeout(() => btn.classList.remove("sent-pop"), 700);
    }
    return;
  }

  if (btn) {
    btn.disabled = false;
    btn.classList.remove("sending");
    btn.innerHTML = '<span class="material-symbols-outlined">volunteer_activism</span><span>Encourage</span>';
  }
  alert(`Could not send encouragement to ${friendName}. Try again.`);
}

async function showFriendHabitsModal(friendUid) {
  // Opened from a notification or a profile before the Habits page has loaded
  // this friend: fetch them first.
  if (!_friendsHabitsCache[friendUid]?.profile && friendUid) {
    try {
      const [profile, habits] = await Promise.all([
        window.Friends?.getUser(friendUid),
        window.Habits?.getFriendHabits?.(friendUid)
      ]);
      if (profile) _friendsHabitsCache[friendUid] = { profile, habits: habits || [] };
    } catch {}
  }
  const cached = _friendsHabitsCache[friendUid];
  if (!cached || !cached.profile) return;
  const name = cached.profile.displayName || cached.profile.username || "Friend";
  const nameEl = document.getElementById("friendHabitsModalName");
  if (nameEl) {
    const avatar = _renderAvatar(cached.profile.avatar || "person");
    nameEl.innerHTML = `<span class="friend-habit-section-avatar">${avatar}</span>${_habitEsc(name)}`;
  }
  const listEl = document.getElementById("friendHabitsModalList");
  if (listEl) {
    if (!cached.habits.length) {
      listEl.innerHTML = `<div class="friend-habit-empty-card">
        <span class="material-symbols-outlined">sentiment_satisfied</span>
        <p>${_habitEsc(name)} does not have any habits yet, encourage them to start making healthy ones</p>
      </div>`;
    } else {
      listEl.innerHTML = cached.habits.map(h => _renderFriendHabitCard(h, friendUid)).join("");
    }
  }
  document.getElementById("friendHabitsModal")?.classList.add("open");
}

function closeFriendHabitsModal(event) {
  if (!event || event.target.id === "friendHabitsModal") {
    document.getElementById("friendHabitsModal")?.classList.remove("open");
  }
}

function renderHabits() {
  const list = document.getElementById("habitsList");
  if (!list) return;
  const accent = _habitSyncAccentInk();
  const today = _habitTodayKey();
  const total = _habitItems.length;
  const todayDone = _habitItems.filter(h => h.entries?.[today]?.status === "success").length;
  const best = _habitItems.reduce((max, h) => Math.max(max, _habitBestStreak(h.entries || {}, h)), 0);
  document.getElementById("habitTotalCount").textContent = total;
  document.getElementById("habitTodayCount").textContent = todayDone;
  document.getElementById("habitBestStreak").textContent = best;

  if (!total) {
    if (!_habitsLoaded) return;
    _habitDrawList(list, `
      <div class="habits-empty">
        <span class="material-symbols-outlined">checklist</span>
        <strong>No habits yet</strong>
        <p>Create one manually or import a HabitShare CSV export.</p>
      </div>`, true);
    return;
  }

  _habitDrawList(list, _habitItems.map(habit => {
    const entries = habit.entries || {};
    const todayEntry = entries[today];
    const doneToday = todayEntry?.status === "success";
    const skippedToday = todayEntry?.status === "skipped";
    const count = Object.values(entries).filter(e => e.status === "success").length;
    const streak = _habitCurrentStreak(entries, habit);
    const yesterday = _habitShiftDateKey(today, -1);
    const yesterdayStatus = _habitEntryStatusForDate(habit, yesterday);
    const canCatchUp = yesterdayStatus === "missed";
    const todayComment = (todayEntry?.comment || "").trim();
    const calLabel = doneToday ? `Done ${today}` : skippedToday ? `Skipped ${today}` : `Open ${today}`;
    const hid = _habitEsc(habit.id);
    const doneCls = doneToday ? " is" : skippedToday ? " skipped" : "";
    const doneIcon = doneToday ? "check_circle" : skippedToday ? "snooze" : "radio_button_unchecked";
    const restToday = !doneToday && !skippedToday && !_habitPlannedOn(habit, today);
    const doneLabel = doneToday ? "Done Today" : skippedToday ? "Skipped" : restToday ? "Rest day · do it anyway" : "Complete Today";
    const doneAction = (doneToday || skippedToday) ? `'open'` : `'success'`;
    const skipChip = restToday ? "" : !doneToday && !skippedToday
      ? `<button class="hb-chip skip" onclick="skipHabitToday('${hid}')"><span class="material-symbols-outlined">beach_access</span>Plan Skip</button>`
      : skippedToday
        ? `<button class="hb-chip skip" onclick="toggleHabitToday('${hid}', 'open')"><span class="material-symbols-outlined">snooze</span>Planned skip — undo</button>`
        : "";
    const catchUp = canCatchUp
      ? `<button class="hb-catch" onclick="catchUpHabitYesterday('${hid}')"><span class="material-symbols-outlined">history</span>Catch up yesterday</button>`
      : "";
    const week = _habitWeekTilesHtml(habit, true);
    const noteLabel = todayComment ? "Note saved" : "Add note";
    return `
      <article class="hb-card" data-habit="${hid}" style="--c:${_habitCardColor(habit)};--c-ink:${_habitInk(habit.color || accent)}">
        ${_habitCardTopHtml(habit, streak, `openHabitActions('${hid}')`)}
        ${catchUp}
        ${week.html}
        <div class="hb-meta">
          <span class="hb-chip">${week.complete}/${week.planned} this week</span>
          <span class="hb-chip gold"><span class="material-symbols-outlined">emoji_events</span>${count} completions</span>
          ${_habitPlanDays(habit).length < 7 ? `<span class="hb-chip plan"><span class="material-symbols-outlined">event_repeat</span>${_habitEsc(_habitPlanLabel(habit))}</span>` : ""}
          ${skipChip}
          ${trailInviteFits(habit) ? `<button class="hb-chip trail" onclick="openTrailInvite('${hid}')"><span class="material-symbols-outlined">map</span>Turn into a trail</button>` : ""}
        </div>
        <div class="hb-row">
          <button class="hb-done${doneCls}${restToday ? " rest" : ""}" onclick="toggleHabitToday('${hid}', ${doneAction})"><span class="material-symbols-outlined">${doneIcon}</span>${doneLabel}</button>
          <button class="hb-ib${todayComment ? " on" : ""}" onclick="openHabitNoteModal('${hid}')" title="${noteLabel}" aria-label="${noteLabel}"><span class="material-symbols-outlined">${todayComment ? "sticky_note_2" : "edit_note"}</span></button>
          <button class="hb-ib" onclick="openHabitNotesHistory('${hid}')" title="All Notes" aria-label="All Notes"><span class="material-symbols-outlined">history_edu</span></button>
          <button class="hb-ib" onclick="openHabitCalendar('${hid}')" title="${_habitEsc(calLabel)}" aria-label="Open calendar"><span class="material-symbols-outlined">calendar_today</span></button>
        </div>
      </article>`;
  }).join(""), true);

  // "Unseen" must match the loader's own guard (`uid in cache`), NOT truthiness:
  // failed lookups are cached as null (deleted friend account, revoked access),
  // and a truthiness check kept re-queuing them — an instantly-resolving
  // load -> re-render microtask loop that froze the whole Habits page for any
  // user with an unresolvable share/accountability uid.
  const unseen = _habitItems.flatMap(h => h.accountabilityUids || h.shareUids || []).filter(uid => uid && !(uid in _habitFriendCache));
  if (unseen.length) {
    _habitLoadFriendProfiles(unseen).then(() => {
      _habitPruneMissingUids(unseen);
      if (document.getElementById("habitsPage")?.classList.contains("active")) renderHabits();
    });
  }
}

function openHabitCalendar(habitId) {
  _habitCalHabitId = habitId;
  const now = new Date();
  if (_habitCalYear === null) {
    _habitCalYear = now.getFullYear();
    _habitCalMonth = now.getMonth();
  }
  _renderHabitCalModal();
  document.getElementById("habitCalModal")?.classList.add("open");
}

function closeHabitCalModal(event) {
  if (!event || event.target.id === "habitCalModal") {
    document.getElementById("habitCalModal")?.classList.remove("open");
  }
}

function _renderHabitCalModal() {
  const content = document.getElementById("habitCalContent");
  const label = document.getElementById("habitCalMonthLabel");
  const nameEl = document.getElementById("habitCalModalName");
  if (!content) return;

  const habit = _habitItems.find(h => h.id === _habitCalHabitId);
  if (!habit) return;

  const now = new Date();
  const year = _habitCalYear ?? now.getFullYear();
  const month = _habitCalMonth ?? now.getMonth();

  if (nameEl) nameEl.textContent = habit.name || "Calendar";
  if (label) {
    label.textContent = new Date(year, month, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  }
  content.innerHTML = _habitMonthHtml(habit, year, month);
}

function habitCalPrev() {
  const now = new Date();
  let y = _habitCalYear ?? now.getFullYear();
  let m = _habitCalMonth ?? now.getMonth();
  m--;
  if (m < 0) { m = 11; y--; }
  _habitCalYear = y;
  _habitCalMonth = m;
  _renderHabitCalModal();
}

function habitCalNext() {
  const now = new Date();
  let y = _habitCalYear ?? now.getFullYear();
  let m = _habitCalMonth ?? now.getMonth();
  m++;
  if (m > 11) { m = 0; y++; }
  _habitCalYear = y;
  _habitCalMonth = m;
  _renderHabitCalModal();
}

// ── New habit: three short steps with a live card at the top ─────────────
// The card shows the habit as it will look while you answer: the name, icon
// and color, how often, and the note all update as you go.
let _habitWizardStep = 1;
const HABIT_QUICK_PICKS = [
  ["Bible reading", "menu_book"], ["Prayer", "self_improvement"], ["Memorize a verse", "psychology"],
  ["Journal", "auto_stories"], ["Church", "church"], ["Serve someone", "volunteer_activism"], ["Walk", "directions_walk"]
];
let _habitWizardEditId = null;   // set while editing an existing habit
let _habitWizardDays = new Set();  // Pick days: 0 = Sunday … 6 = Saturday

// The schedule the wizard's answers describe, as stored on a habit.
function _habitWizardSchedule() {
  const type = document.getElementById("habitScheduleInput")?.value || "daily";
  if (type === "days") {
    const days = [..._habitWizardDays].sort((a, b) => a - b);
    if (days.length && days.length < 7) return { type: "days", days };
    return { type: "daily", days: [] };
  }
  return { type: type === "weekdays" ? "weekdays" : "daily", days: [] };
}

// Fill the wizard: empty for a new habit, or from an existing one to edit it.
function _habitWizardFill(habit) {
  _habitWizardEditId = habit?.id || null;
  document.getElementById("habitNameInput").value = habit?.name || "";
  document.getElementById("habitDescInput").value = habit?.description || "";
  const sched = habit ? _habitPlanDays(habit) : [0, 1, 2, 3, 4, 5, 6];
  const type = !habit || sched.length === 7 ? "daily" : sched.join() === "1,2,3,4,5" ? "weekdays" : "days";
  document.getElementById("habitScheduleInput").value = type;
  _habitWizardDays = new Set(type === "days" ? sched : []);
  _habitCreateFriends = new Set(habit ? (habit.accountabilityUids || habit.shareUids || []) : []);
  _habitCreateIcon = habit?.icon || "menu_book";
  _habitCreateColor = habit?.color || "";
  _habitWizardStep = 1;
  const modal = document.getElementById("habitCreateModal");
  modal.classList.toggle("editing", !!habit);
  modal.setAttribute("aria-label", habit ? "Edit habit" : "New habit");
  const quick = document.getElementById("hwQuick");
  if (quick) {
    quick.hidden = !!habit;
    quick.innerHTML = habit ? "" : HABIT_QUICK_PICKS.map(([name, icon]) =>
      `<button type="button" class="hw-chip" onclick="habitWizardQuick('${_habitEsc(name)}','${icon}')"><span class="material-symbols-outlined">${icon}</span>${_habitEsc(name)}</button>`).join("");
  }
  const streak = modal.querySelector(".hw-card-streak strong");
  if (streak) streak.innerHTML = `<span class="material-symbols-outlined">local_fire_department</span>${habit ? _habitCurrentStreak(habit.entries || {}, habit) : 0}`;
  _renderHabitIconPicker("habitCreateIconPicker", _habitCreateIcon, "selectHabitCreateIcon");
  _renderHabitColorPicker("habitCreateColorPicker", _habitCreateColor, "selectHabitCreateColor");
  _renderHabitFriendPicker("habitCreateFriendsList", _habitCreateFriends, "toggleHabitCreateFriend");
  _habitWizardDrawDays();
}

function _habitWizardOpen() {
  const modal = document.getElementById("habitCreateModal");
  _habitWizardShow(1, 0);
  habitWizardSync();
  modal.classList.remove("closing");
  modal.classList.add("open");
  document.body.classList.add("hw-open");
}

function openHabitCreateModal() {
  if (!document.getElementById("habitCreateModal")) return;
  _habitWizardFill(null);
  _habitWizardOpen();
}

// Editing a habit opens the same three steps, filled in, with Save on top.
function openHabitDetailModal(habitId) {
  const habit = _habitItems.find(h => h.id === habitId);
  if (!habit || !document.getElementById("habitCreateModal")) return;
  _habitWizardFill(habit);
  _habitWizardOpen();
}
function closeHabitDetailModal() { closeHabitCreateModal(); }

// Monday first, like the card's week.
function _habitWizardDrawDays() {
  const el = document.getElementById("hwDays");
  if (!el) return;
  const type = document.getElementById("habitScheduleInput")?.value || "daily";
  el.hidden = type !== "days";
  el.innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d =>
    `<button type="button" class="${_habitWizardDays.has(d) ? "on" : ""}" aria-pressed="${_habitWizardDays.has(d)}" aria-label="${HABIT_DAY_NAMES[d]}" onclick="habitWizardToggleDay(${d})">${HABIT_DAY_NAMES[d].slice(0, 2)}</button>`).join("");
}

function habitWizardToggleDay(d) {
  if (_habitWizardDays.has(d)) _habitWizardDays.delete(d);
  else _habitWizardDays.add(d);
  _habitWizardDrawDays();
  habitWizardSync(true);
}

// Redraw the live card from the answers so far.
function habitWizardSync(pop) {
  const modal = document.getElementById("habitCreateModal");
  if (!modal) return;
  const color = _habitCreateColor || _habitAccent() || "#1d4ed8";
  modal.style.setProperty("--hw-c", color);
  modal.style.setProperty("--hw-ink", _habitInk(color));
  const name = document.getElementById("habitNameInput")?.value.trim() || "";
  const note = document.getElementById("habitDescInput")?.value.trim() || "";
  const type = document.getElementById("habitScheduleInput")?.value || "daily";
  const schedule = _habitWizardSchedule();
  const plan = _habitPlanDays({ schedule });
  const nameEl = document.getElementById("hwCardName");
  if (nameEl) { nameEl.textContent = name || "Your new habit"; nameEl.classList.toggle("empty", !name); }
  const sub = document.getElementById("hwCardSub");
  if (sub) sub.textContent = type === "days" && !_habitWizardDays.size ? "Pick its days" : _habitPlanLabel({ schedule });
  const noteEl = document.getElementById("hwCardNote");
  if (noteEl) { noteEl.textContent = note; noteEl.hidden = !note; }
  const iconEl = document.getElementById("habitCreateIconDisplay");
  if (iconEl) iconEl.textContent = _habitCreateIcon || "menu_book";
  const week = document.getElementById("hwWeek");
  if (week) {
    const today = new Date().getDay();
    week.innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d =>
      `<span class="hw-day${d === today ? " today" : ""}${plan.includes(d) ? "" : " off"}">${"SMTWTFS"[d]}</span>`).join("");
  }
  document.querySelectorAll("#hwSeg button").forEach(b => b.classList.toggle("on", b.dataset.v === type));
  const hint = document.getElementById("hwDaysHint");
  if (hint) hint.textContent = type === "days"
    ? (_habitWizardDays.size && _habitWizardDays.size < 7 ? "Other days are rest days: they never count as missed." : "Tap the days you plan to do it.")
    : "";
  const ok = !!name && (type !== "days" || _habitWizardDays.size > 0);
  document.getElementById("hwNext")?.classList.toggle("wait", _habitWizardStep === 1 ? !name : _habitWizardStep === 3 && !ok);
  const save = document.getElementById("hwSave");
  if (save) save.classList.toggle("wait", !ok);
  if (pop) {
    const card = document.getElementById("hwCard");
    card?.classList.remove("pop"); void card?.offsetWidth; card?.classList.add("pop");
  }
}

function _habitWizardShow(step, dir) {
  _habitWizardStep = step;
  const modal = document.getElementById("habitCreateModal");
  if (!modal) return;
  const editing = !!_habitWizardEditId;
  modal.dataset.step = String(step);
  modal.querySelectorAll(".hw-step").forEach(sec => {
    const on = sec.dataset.step === String(step);
    sec.hidden = !on;
    sec.classList.remove("in-next", "in-back");
    if (on && dir) { void sec.offsetWidth; sec.classList.add(dir > 0 ? "in-next" : "in-back"); }
    const kick = sec.querySelector(".hw-kick");
    if (kick) kick.textContent = `${editing ? "Edit habit · " : ""}Step ${sec.dataset.step} of 3`;
  });
  modal.querySelector(".hw-steps")?.scrollTo(0, 0);
  const navIcon = document.getElementById("hwNavIcon");
  const closes = step === 1 || editing;
  if (navIcon) navIcon.textContent = closes ? "close" : "arrow_back";
  modal.querySelector(".hw-nav")?.setAttribute("aria-label", closes ? "Close" : "Back");
  const last = step === 3;
  document.getElementById("hwNextText").textContent = last ? (editing ? "Save changes" : "Create habit") : step === 2 ? "Next: when and who" : "Next";
  document.getElementById("hwNextIcon").textContent = last ? "check_circle" : "arrow_forward";
  const csv = document.getElementById("hwCsv");
  if (csv) csv.hidden = step !== 1 || editing;
  const del = document.getElementById("hwDelete");
  if (del) del.hidden = !editing || step !== 3;
  const save = document.getElementById("hwSave");
  if (save) save.hidden = !editing;
  habitWizardSync();
}

// Editing: tap a progress bar to go straight to that step.
function habitWizardJump(step) {
  if (!_habitWizardEditId || step === _habitWizardStep) return;
  if (!document.getElementById("habitNameInput")?.value.trim()) { habitWizardNext(); return; }
  _habitWizardShow(step, step > _habitWizardStep ? 1 : -1);
}

function _habitWizardShakeName() {
  const input = document.getElementById("habitNameInput");
  if (_habitWizardStep !== 1) _habitWizardShow(1, -1);
  input?.classList.remove("shake"); void input?.offsetWidth; input?.classList.add("shake");
  input?.focus();
}

function _habitWizardShakeDays() {
  if (_habitWizardStep !== 3) _habitWizardShow(3, 1);
  const el = document.getElementById("hwDays");
  el?.classList.remove("shake"); void el?.offsetWidth; el?.classList.add("shake");
}

function habitWizardNext() {
  if (_habitWizardStep === 1) {
    const input = document.getElementById("habitNameInput");
    if (!input?.value.trim()) { _habitWizardShakeName(); return; }
    input.blur();
  }
  if (_habitWizardStep < 3) { _habitWizardShow(_habitWizardStep + 1, 1); return; }
  submitHabitWizard();
}

function habitWizardBack() {
  if (_habitWizardStep > 1 && !_habitWizardEditId) _habitWizardShow(_habitWizardStep - 1, -1);
  else closeHabitCreateModal();
}

function habitWizardQuick(name, icon) {
  const input = document.getElementById("habitNameInput");
  if (input) input.value = name;
  _habitCreateIcon = icon;
  _renderHabitIconPicker("habitCreateIconPicker", _habitCreateIcon, "selectHabitCreateIcon");
  habitWizardSync(true);
}

function habitWizardSchedule(value) {
  const input = document.getElementById("habitScheduleInput");
  if (input) input.value = value;
  // Pick days starts from today's weekday, so there's always one chosen.
  if (value === "days" && !_habitWizardDays.size) _habitWizardDays.add(new Date().getDay());
  _habitWizardDrawDays();
  habitWizardSync(true);
}

function selectHabitCreateIcon(icon) {
  _habitCreateIcon = icon;
  _renderHabitIconPicker("habitCreateIconPicker", _habitCreateIcon, "selectHabitCreateIcon");
  habitWizardSync(true);
}

function selectHabitCreateColor(color) {
  _habitCreateColor = color;
  _renderHabitColorPicker("habitCreateColorPicker", _habitCreateColor, "selectHabitCreateColor");
  habitWizardSync(true);
}

function toggleHabitCreateFriend(uid) {
  if (_habitCreateFriends.has(uid)) _habitCreateFriends.delete(uid);
  else _habitCreateFriends.add(uid);
  const el = document.getElementById("habitCreateFriendsList");
  if (el) _drawFriendChips(el, (friendsList || []).filter(Boolean), _habitCreateFriends, "toggleHabitCreateFriend");
}

function closeHabitCreateModal() {
  const modal = document.getElementById("habitCreateModal");
  if (!modal?.classList.contains("open")) return;
  document.activeElement?.blur?.();
  modal.classList.add("closing");
  document.body.classList.remove("hw-open");
  setTimeout(() => modal.classList.remove("open", "closing"), 320);
}

// Create the habit, or save the one being edited.
async function submitHabitWizard() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) { alert(_habitWizardEditId ? "Sign in to edit habits." : "Sign in to create habits."); return; }
  const name = document.getElementById("habitNameInput")?.value.trim();
  if (!name) { _habitWizardShakeName(); return; }
  if ((document.getElementById("habitScheduleInput")?.value || "daily") === "days" && !_habitWizardDays.size) { _habitWizardShakeDays(); return; }
  const description = document.getElementById("habitDescInput")?.value.trim() || "";
  const schedule = _habitWizardSchedule();
  const btns = [document.getElementById("hwNext"), document.getElementById("hwSave")];
  if (btns[0]?.disabled) return;
  btns.forEach(b => { if (b) b.disabled = true; });
  const editId = _habitWizardEditId;
  const fields = {
    name, description, scheduleType: schedule.type, scheduleDays: schedule.days,
    accountabilityUids: [..._habitCreateFriends],
    icon: _habitCreateIcon || "menu_book",
    color: _habitCreateColor || ""
  };
  const daysWere = editId && _habitPlanDays(_habitItems.find(h => h.id === editId)).join();   // the listener may catch up before the save returns
  let ok = false;
  try {
    ok = editId ? await window.Habits?.update?.(uid, editId, fields) : await window.Habits?.create?.(uid, fields);
  } finally { btns.forEach(b => { if (b) b.disabled = false; }); }
  if (!ok) { alert(editId ? "Could not save that habit." : "Could not create that habit yet."); return; }
  if (editId) {
    // Show the new days right away; the listener catches up a moment later.
    const habit = _habitItems.find(h => h.id === editId);
    if (habit) { Object.assign(habit, { name, description, icon: fields.icon, color: fields.color, schedule, accountabilityUids: fields.accountabilityUids }); rpFollowHabitDays(); renderHabits(); }
  }
  closeHabitCreateModal();
  if (editId) {
    const trail = daysWere !== _habitPlanDays({ schedule }).join() && rpHabitOnTrail(editId);
    _showStudyToast(trail ? `Saved. Your trail now follows: ${_habitPlanLabel({ schedule })}` : "Habit saved");
  }
}
// Older name, kept for anything still calling it.
function submitHabitCreate() { return submitHabitWizard(); }

async function deleteHabitFromWizard() {
  const habitId = _habitWizardEditId;
  const habit = _habitItems.find(h => h.id === habitId);
  if (!habitId || !confirm(`Delete "${habit?.name || "this habit"}" and its calendar history?`)) return;
  if (await _habitDelete(habitId)) closeHabitCreateModal();
}
async function _habitDelete(habitId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return false;
  const ok = await window.Habits?.delete?.(uid, habitId);
  if (!ok) { alert("Could not delete that habit."); return false; }
  // Drop any cached reminder settings for the deleted habit so the reminder
  // modal doesn't resurrect a slot for a habit that no longer exists.
  if (_habitReminderSettings?.[habitId]) delete _habitReminderSettings[habitId];
  rpHabitDeleted(habitId);
  _showStudyToast("Habit deleted");
  return true;
}

/* Tapping a habit: Edit or Delete. Delete asks once, in place, then the card
   folds away and the ones below it move up. */
let _habitActs = null;
function openHabitActions(habitId) {
  const habit = _habitItems.find(h => h.id === habitId);
  if (!habit || _habitActs) return;
  const streak = _habitCurrentStreak(habit.entries, habit), count = Object.values(habit.entries || {}).filter(e => e.status === "success").length;
  const name = _habitEsc(habit.name), color = habit.color || _habitAccent();
  const lose = count ? `Its ${streak > 1 ? `${streak}-day streak` : `${count} completion${count > 1 ? "s" : ""}`} and notes will be gone for good.` : "It will be gone for good.";
  const plan = rpLoadPlans().some(p => p.habitId === habitId) ? " Your reading plan stays." : "";
  const el = document.createElement("div");
  el.className = "ha";
  el.style.setProperty("--c", _habitCardColor(habit));
  el.style.setProperty("--c-ink", _habitInk(color));
  el.innerHTML = `<div class="ha-sheet" role="dialog" aria-modal="true" aria-label="${name}" tabindex="-1">
      <div class="ha-top"><span class="ha-ico"><span class="material-symbols-outlined">${_habitEsc(habit.icon || "menu_book")}</span></span>
        <span class="ha-t"><b>${name}</b><small>${_habitEsc(_habitPlanLabel(habit))}${streak ? ` · ${streak} day streak` : ""}</small></span>
        <button class="ha-x" type="button" onclick="closeHabitActions()" aria-label="Close"><span class="material-symbols-outlined">close</span></button></div>
      <div class="ha-tiles">
        <button class="ha-tile edit" type="button" onclick="habitActionsEdit()"><span class="ha-orb"><span class="material-symbols-outlined">edit</span></span>Edit habit</button>
        <button class="ha-tile del" type="button" onclick="habitActionsAsk(true)"><span class="ha-orb"><span class="material-symbols-outlined">delete</span></span>Delete habit</button>
        <div class="ha-ask" inert><strong>Delete this habit?</strong><p>${lose}${plan}</p>
          <div><button type="button" class="ha-keep" onclick="habitActionsAsk(false)">Keep it</button><button type="button" class="ha-yes" onclick="habitActionsDelete()"><span class="material-symbols-outlined">delete</span>Delete</button></div></div>
      </div>
    </div>`;
  el.addEventListener("click", e => { if (e.target === el) closeHabitActions(); });
  _habitActs = { el, habitId };
  document.body.append(el);
  void el.offsetWidth;
  el.classList.add("is-in");
  el.firstElementChild.focus({ preventScroll: true });
}
function closeHabitActions() {
  const a = _habitActs;
  if (!a) return;
  _habitActs = null;
  a.el.classList.remove("is-in");
  setTimeout(() => a.el.remove(), 320);
}
function habitActionsEdit() {
  const a = _habitActs;
  if (!a) return;
  closeHabitActions();
  openHabitDetailModal(a.habitId);
}
function habitActionsAsk(on) {
  const el = _habitActs?.el;
  if (!el) return;
  el.classList.toggle("is-asking", on);
  el.querySelector(".ha-ask").inert = !on;
  el.querySelectorAll(".ha-tile").forEach(b => { b.inert = on; });
}
async function habitActionsDelete() {
  const a = _habitActs;
  if (!a) return;
  closeHabitActions();
  const card = document.querySelector(`#habitsList .hb-card[data-habit="${CSS.escape(a.habitId)}"]`);
  if (card && !_appReduceMotion()) {
    const h = card.offsetHeight, gap = parseFloat(getComputedStyle(card).marginBottom) || 0;
    card.style.pointerEvents = "none";
    card.style.overflow = "hidden";
    const ease = "cubic-bezier(.3, 0, .2, 1)";
    try {
      await card.animate([{ transform: "none", opacity: 1 }, { transform: "scale(1.02)", opacity: 1, offset: .3 }, { transform: "scale(.86)", opacity: 0 }], { duration: 300, delay: 120, easing: ease, fill: "forwards" }).finished;
      await card.animate([{ height: `${h}px`, marginBottom: `${gap}px`, paddingTop: "", paddingBottom: "" }, { height: 0, marginBottom: `-${parseFloat(getComputedStyle(card.parentElement).rowGap) || 0}px`, paddingTop: 0, paddingBottom: 0, borderWidth: 0 }], { duration: 260, easing: ease, fill: "forwards" }).finished;
    } catch {}
  }
  const items = _habitItems, list = document.getElementById("habitsList");
  const draw = () => { if (list) list._hbHtml = null; renderHabits(); };
  _habitItems = items.filter(h => h.id !== a.habitId);
  draw();
  if (!await _habitDelete(a.habitId)) { _habitItems = items; draw(); }
}

// A habit day was just completed: a reading plan's habit carries on along its
// trail; a Bible reading habit without one is offered a trail once (js/trail-invite.js);
// then the quiz offer, if it was Bible reading.
function _habitDone(habit, dateKey, note, again) {
  const quiz = () => { window.BibleQuiz?.maybeOfferHabitQuiz?.({ habitId: habit.id, habitName: habit.name, dateKey, note }); };
  if (!again && (rpHabitDone(habit.id, dateKey) || offerTrailInvite(habit, dateKey, note, quiz))) return;
  quiz();
}

async function toggleHabitToday(habitId, status) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const lockKey = `${habitId}_${_habitTodayKey()}_${status}`;
  if (_habitEntryInProgress.has(lockKey)) return;
  _habitEntryInProgress.add(lockKey);
  try {
    const habit = _habitItems.find(h => h.id === habitId);
    const beforeMilestones = new Set(habit?.awardedMilestones || []);
    const existingComment = habit?.entries?.[_habitTodayKey()]?.comment || (status === "success" ? rpHabitNote(habitId, _habitTodayKey()) : "");
    const ok = await window.Habits?.setEntry?.(uid, habitId, {
      date: _habitTodayKey(),
      status,
      comment: existingComment,
      notify: status === "success"
    });
    if (!ok) alert("Could not update that habit.");
    if (ok && habit) {
      // Keep the local cache in step with what was just written.
      const k = _habitTodayKey();
      habit.entries = { ...(habit.entries || {}), [k]: { ...(habit.entries?.[k] || {}), date: k, status, comment: existingComment } };
    }
    if (ok && status === "success" && habit) {
      const mergedEntries = { ...(habit.entries || {}), [_habitTodayKey()]: { date: _habitTodayKey(), status: "success" } };
      const streak = _habitCurrentStreak(mergedEntries, habit);
      const milestone = _habitMilestoneForStreak(streak);
      if (milestone && !beforeMilestones.has(milestone.key)) {
        addXP(milestone.xp, `${habit.name}: ${milestone.label}`, true);
        await window.Habits?.awardMilestone?.(uid, habitId, milestone.key);
      }
      _habitDone(habit, _habitTodayKey(), existingComment);
    }
    if (ok && status === "open") rpHabitReopened(habitId, _habitTodayKey());
  } finally {
    _habitEntryInProgress.delete(lockKey);
  }
}

async function skipHabitToday(habitId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const lockKey = `${habitId}_${_habitTodayKey()}_skipped`;
  if (_habitEntryInProgress.has(lockKey)) return;
  _habitEntryInProgress.add(lockKey);
  try {
    const ok = await window.Habits?.setEntry?.(uid, habitId, {
      date: _habitTodayKey(),
      status: "skipped",
      comment: "Planned skip",
      notify: true
    });
    if (!ok) alert("Could not update that habit.");
  } finally {
    _habitEntryInProgress.delete(lockKey);
  }
}

async function catchUpHabitYesterday(habitId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const yesterday = _habitShiftDateKey(_habitTodayKey(), -1);
  const habit = _habitItems.find(h => h.id === habitId);
  const existingComment = habit?.entries?.[yesterday]?.comment || rpHabitNote(habitId, yesterday);
  const ok = await window.Habits?.setEntry?.(uid, habitId, {
    date: yesterday,
    status: "success",
    comment: existingComment || "Caught up from yesterday",
    notify: false
  });
  if (!ok) { alert("Could not catch up that habit."); return; }
  _showStudyToast("Yesterday marked complete");
  if (habit) _habitDone(habit, yesterday, existingComment);
}

function selectHabitNoteStatus(status) {
  document.querySelectorAll(".habit-note-status-btn").forEach(btn => {
    btn.classList.toggle("selected", btn.dataset.status === status);
  });
}

// The note box grows with what's written (no length limit); past about a third of
// the screen it scrolls inside, so Save always stays in view.
function _habitNoteAutoGrow(el) {
  if (!el) return;
  // Grow only into the room left on the card, so Save always stays in view.
  let cap = Math.round(window.innerHeight * 0.45);
  const card = el.closest(".modal-card");
  if (card) {
    const cardMax = parseFloat(getComputedStyle(card).maxHeight) || window.innerHeight * 0.85;
    const others = card.scrollHeight - el.offsetHeight;
    cap = Math.max(110, Math.min(cap, Math.floor(cardMax - others - 6)));
  }
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight + 2, cap) + "px";
}
function openHabitNoteModal(habitId, dateKey = _habitTodayKey()) {
  const habit = _habitItems.find(h => h.id === habitId);
  if (!habit) return;
  _habitNoteHabitId = habitId;
  _habitNoteDate = dateKey;
  const entry = habit.entries?.[dateKey] || {};
  const title = document.getElementById("habitNoteTitle");
  const label = document.getElementById("habitNoteDateLabel");
  const input = document.getElementById("habitNoteInput");
  if (title) title.textContent = habit.name || "Habit Note";
  if (label) label.textContent = new Date(`${dateKey}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "long", month: "long", day: "numeric"
  });
  if (input) input.value = entry.comment || "";
  const currentStatus = entry.status;
  document.querySelectorAll(".habit-note-status-btn").forEach(btn => {
    btn.classList.toggle("selected", btn.dataset.status === currentStatus);
  });
  document.getElementById("habitNoteModal")?.classList.add("open");
  requestAnimationFrame(() => _habitNoteAutoGrow(input));
}

function closeHabitNoteModal(event) {
  if (!event || event.target.id === "habitNoteModal") {
    document.getElementById("habitNoteModal")?.classList.remove("open");
  }
}

async function saveHabitNote() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid || !_habitNoteHabitId || !_habitNoteDate) return;
  const habit = _habitItems.find(h => h.id === _habitNoteHabitId);
  const previous = habit?.entries?.[_habitNoteDate] || {};
  const selectedBtn = document.querySelector(".habit-note-status-btn.selected");
  const status = selectedBtn?.dataset?.status || previous.status || "open";
  const comment = document.getElementById("habitNoteInput")?.value.trim() || "";
  const beforeMilestones = new Set(habit?.awardedMilestones || []);
  const ok = await window.Habits?.setEntry?.(uid, _habitNoteHabitId, {
    date: _habitNoteDate,
    status,
    comment,
    notify: false
  });
  if (!ok) { alert("Could not save that note."); return; }
  // Update the local cache immediately — the realtime listener catches up a
  // moment later, but anything that reads this habit in between (like
  // completing it right after saving the note) must see this note, not a
  // stale copy that could also get written back over it.
  if (habit) {
    habit.entries = { ...(habit.entries || {}), [_habitNoteDate]: { ...previous, date: _habitNoteDate, status, comment } };
  }
  if (status === "success" && previous.status !== "success" && habit) {
    const mergedEntries = { ...(habit.entries || {}), [_habitNoteDate]: { date: _habitNoteDate, status: "success" } };
    const streak = _habitCurrentStreak(mergedEntries, habit);
    const milestone = _habitMilestoneForStreak(streak);
    if (milestone && !beforeMilestones.has(milestone.key)) {
      addXP(milestone.xp, `${habit.name}: ${milestone.label}`, true);
      await window.Habits?.awardMilestone?.(uid, _habitNoteHabitId, milestone.key);
    }
  }
  const doneDate = _habitNoteDate;
  closeHabitNoteModal();
  _showStudyToast("Habit day updated");
  // Covers both orders: a note added after completing, or completed here with
  // the passage already in the note. The quiz offer dedupes per habit per day.
  if (status === "success" && habit) _habitDone(habit, doneDate, comment, previous.status === "success");
  else if (status === "open" && previous.status === "success") rpHabitReopened(habit?.id, doneDate);
}

function openHabitNotesHistory(habitId) {
  const habit = _habitItems.find(h => h.id === habitId);
  if (!habit) return;
  const entries = habit.entries || {};
  const notes = Object.entries(entries)
    .filter(([, e]) => e.comment && e.comment.trim())
    .sort((a, b) => b[0].localeCompare(a[0]));
  const title = document.getElementById("habitNotesHistoryTitle");
  const list = document.getElementById("habitNotesHistoryList");
  if (title) title.textContent = habit.name || "Notes";
  if (list) {
    if (!notes.length) {
      list.innerHTML = '<p class="habit-notes-history-empty">No notes yet for this habit.</p>';
    } else {
      list.innerHTML = notes.map(([dateKey, entry]) => {
        const dateStr = new Date(`${dateKey}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
        return `<div class="habit-notes-history-item">
          <div class="habit-notes-history-date">${dateStr}</div>
          <div class="habit-notes-history-text">${_habitEsc(entry.comment)}</div>
        </div>`;
      }).join("");
    }
  }
  document.getElementById("habitNotesHistoryModal")?.classList.add("open");
}

function closeHabitNotesHistory(event) {
  if (!event || event.target.id === "habitNotesHistoryModal") {
    document.getElementById("habitNotesHistoryModal")?.classList.remove("open");
  }
}

function openFriendHabitNotesHistory(friendUid, habitId) {
  const cached = _friendsHabitsCache[friendUid];
  const habit = cached?.habits?.find(h => h.id === habitId);
  if (!habit) return;
  const entries = habit.entries || {};
  const allEntries = Object.entries(entries).sort((a, b) => b[0].localeCompare(a[0]));
  const friendName = cached?.profile?.displayName || cached?.profile?.username || "Friend";
  const title = document.getElementById("habitNotesHistoryTitle");
  const list = document.getElementById("habitNotesHistoryList");
  if (title) title.textContent = `${_habitEsc(habit.name)} — ${_habitEsc(friendName)}`;
  if (list) {
    if (!allEntries.length) {
      list.innerHTML = '<p class="habit-notes-history-empty">No history yet for this habit.</p>';
    } else {
      const statusIcon = { success: "check_circle", skipped: "snooze", missed: "cancel", open: "radio_button_unchecked" };
      list.innerHTML = allEntries.map(([dateKey, entry]) => {
        const dateStr = new Date(`${dateKey}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
        const status = entry.status || "open";
        const icon = statusIcon[status] || "radio_button_unchecked";
        return `<div class="habit-notes-history-item">
          <div class="habit-history-entry-top">
            <span class="habit-history-status ${status}"><span class="material-symbols-outlined">${icon}</span></span>
            <span class="habit-notes-history-date">${dateStr}</span>
          </div>
          ${entry.comment ? `<div class="habit-notes-history-text">${_habitEsc(entry.comment)}</div>` : ""}
        </div>`;
      }).join("");
    }
  }
  document.getElementById("habitNotesHistoryModal")?.classList.add("open");
}

function openHabitSettingsModal() {
  document.getElementById("habitSettingsModal")?.classList.add("open");
  renderHabitSettings();
}

function closeHabitSettingsModal(event) {
  if (!event || event.target.id === "habitSettingsModal") {
    document.getElementById("habitSettingsModal")?.classList.remove("open");
  }
}

async function renderHabitSettings() {
  const list = document.getElementById("habitSettingsList");
  if (!list) return;
  if (!_habitItems.length) {
    list.innerHTML = '<p class="study-board-empty">Create or import a habit first.</p>';
    return;
  }
  list.innerHTML = _habitItems.map(habit => {
    const icon = _habitEsc(habit.icon || "menu_book");
    const color = habit.color || "";
    const iconStyle = color ? ` style="background:color-mix(in srgb,${color} 16%,transparent);color:${color}"` : "";
    return `
      <button class="habit-settings-row-btn" onclick="openHabitDetailModal('${_habitEsc(habit.id)}'); closeHabitSettingsModal();">
        <div class="habit-card-icon-sm"${iconStyle}>
          <span class="material-symbols-outlined">${icon}</span>
        </div>
        <span>${_habitEsc(habit.name)}</span>
        <span class="material-symbols-outlined" style="margin-left:auto;opacity:0.4">chevron_right</span>
      </button>`;
  }).join("");
}

async function handleHabitCsvFile(input) {
  const file = input?.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    _habitImportRows = parseHabitShareCsv(text);
    renderHabitImportPreview();
  } catch (e) {
    alert(e.message || "Could not read that CSV.");
  } finally {
    input.value = "";
  }
}

function renderHabitImportPreview() {
  const panel = document.getElementById("habitImportPreview");
  const title = document.getElementById("habitImportTitle");
  const summary = document.getElementById("habitImportSummary");
  const list = document.getElementById("habitImportList");
  if (!panel || !list) return;
  const grouped = _habitImportRows.reduce((map, row) => {
    if (!map[row.habit]) map[row.habit] = [];
    map[row.habit].push(row);
    return map;
  }, {});
  const names = Object.keys(grouped).sort();
  title.textContent = "HabitShare CSV preview";
  summary.textContent = `${_habitImportRows.length} entries across ${names.length} habit${names.length === 1 ? "" : "s"}`;
  list.innerHTML = names.map(name => {
    const rows = grouped[name].sort((a, b) => _habitDateMs(a.date) - _habitDateMs(b.date));
    const successes = rows.filter(r => r.status === "success").length;
    return `<div><strong>${_habitEsc(name)}</strong><span>${rows[0].date} to ${rows[rows.length - 1].date}</span><small>${successes} completed / ${rows.length} entries</small></div>`;
  }).join("");
  panel.classList.remove("hidden");
}

function clearHabitImportPreview() {
  _habitImportRows = [];
  document.getElementById("habitImportPreview")?.classList.add("hidden");
}

async function confirmHabitImport() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) { alert("Sign in before importing habits."); return; }
  if (!_habitImportRows.length) return;
  const btn = document.getElementById("habitImportSubmitBtn");
  if (btn) { btn.disabled = true; btn.textContent = "Importing..."; }
  const result = await window.Habits?.importHabitShare?.(uid, _habitImportRows);
  if (btn) { btn.disabled = false; btn.textContent = "Import to Habits"; }
  if (!result) { alert("Import failed. Check the CSV and try again."); return; }
  clearHabitImportPreview();
  _showStudyToast(`Imported ${result.entries} habit entries`);
}

// ── Habit Reminder Modal ──────────────────────────────────────────────────────

async function openHabitReminderModal() {
  const modal = document.getElementById("habitReminderModal");
  if (!modal) return;
  modal.classList.add("open");

  const listEl = document.getElementById("habitReminderList");
  if (listEl) listEl.innerHTML = '<p class="habit-reminder-empty">Loading…</p>';

  const notifWarning = document.getElementById("habitReminderNotifWarning");
  if (notifWarning) {
    const granted = typeof Notification !== "undefined" && Notification.permission === "granted";
    notifWarning.classList.toggle("hidden", granted);
  }

  const uid = window.Auth?.getCurrentUser()?.uid;
  if (uid) {
    _habitReminderSettings = await window.HabitReminders?.load?.(uid) || {};
  }
  renderHabitReminderList();
}

function closeHabitReminderModal(event) {
  if (!event || event.target?.id === "habitReminderModal") {
    document.getElementById("habitReminderModal")?.classList.remove("open");
  }
}

function renderHabitReminderList() {
  const listEl = document.getElementById("habitReminderList");
  if (!listEl) return;
  if (!_habitItems.length) {
    listEl.innerHTML = '<p class="habit-reminder-empty">Create a habit first, then set reminders here.</p>';
    return;
  }
  listEl.className = "habit-reminder-list";
  listEl.innerHTML = _habitItems.map(h => _renderHabitReminderItem(h)).join("");
}

// The reminder frequency for a habit's own days ("days:4" = Thursdays), or ""
// when its days are already one of the usual choices.
function _habitPlanReminderFreq(habit) {
  const days = _habitPlanDays(habit);
  const key = days.join();
  if (days.length === 7 || key === "1,2,3,4,5" || key === "0,6") return "";
  return "days:" + key;
}

function _renderHabitReminderItem(habit) {
  const habitId = habit.id;
  const settings = _habitReminderSettings[habitId] || { enabled: false, frequency: "daily", times: ["08:00"] };
  const icon = _habitEsc(habit.icon || "menu_book");
  const color = habit.color || "";
  const iconStyle = color ? ` style="background:color-mix(in srgb,${color} 16%,transparent);color:${color}"` : "";
  const name = _habitEsc(habit.name);
  const enabled = !!settings.enabled;
  const frequency = settings.frequency || "daily";
  const times = (settings.times && settings.times.length) ? settings.times : ["08:00"];
  const eid = _habitEsc(habitId);

  // A habit with chosen days can be reminded on just those days.
  const planFreq = _habitPlanReminderFreq(habit);
  const freqBtns = [
    ["daily", "Daily"],
    ...(planFreq ? [[planFreq, _habitPlanLabel(habit)]] : []),
    ["weekdays", "Weekdays"],
    ["weekends", "Weekends"]
  ]
   .map(([val, label]) =>
    `<button class="habit-reminder-freq-btn${frequency === val ? " active" : ""}" onclick="setHabitReminderFreq('${eid}','${val}')">${label}</button>`
  ).join("");

  const timeRows = times.map((t, i) => `
    <div class="habit-reminder-time-row">
      <input type="time" value="${_habitEsc(t || "08:00")}" onchange="updateHabitReminderTime('${eid}',${i},this.value)"/>
      ${times.length > 1 ? `<button class="habit-reminder-remove-time" onclick="removeHabitReminderTime('${eid}',${i})" aria-label="Remove time">&times;</button>` : ""}
    </div>`).join("");

  return `<div class="habit-reminder-item" id="hri_${eid}">
    <div class="habit-reminder-item-top">
      <div class="habit-card-icon-sm"${iconStyle}><span class="material-symbols-outlined">${icon}</span></div>
      <span class="habit-reminder-item-name">${name}</span>
      <label class="habit-reminder-toggle" title="${enabled ? "Disable reminder" : "Enable reminder"}">
        <input type="checkbox" ${enabled ? "checked" : ""} onchange="toggleHabitReminderEnabled('${eid}',this.checked)">
        <span class="habit-reminder-toggle-track"></span>
      </label>
    </div>
    ${enabled ? `<div class="habit-reminder-settings">
      <div class="habit-reminder-freq-row">${freqBtns}</div>
      <div class="habit-reminder-times-label">Reminder times</div>
      <div class="habit-reminder-times">${timeRows}</div>
      ${times.length < 6 ? `<button class="habit-reminder-add-time-btn" onclick="addHabitReminderTime('${eid}')"><span class="material-symbols-outlined">add_circle</span> Add another time</button>` : ""}
      <button class="habit-reminder-save-btn" id="hrsbtn_${eid}" onclick="saveHabitReminderItem('${eid}')">Save reminders for ${name}</button>
    </div>` : ""}
  </div>`;
}

function _reRenderHabitReminderItem(habitId) {
  const habit = _habitItems.find(h => h.id === habitId);
  if (!habit) return;
  const el = document.getElementById("hri_" + habitId);
  if (!el) return;
  const temp = document.createElement("div");
  temp.innerHTML = _renderHabitReminderItem(habit);
  el.replaceWith(temp.firstElementChild);
}

function toggleHabitReminderEnabled(habitId, enabled) {
  if (!_habitReminderSettings[habitId]) {
    const habit = _habitItems.find(h => h.id === habitId);
    const plan = _habitPlanDays(habit || {}).join();
    _habitReminderSettings[habitId] = { enabled: false, frequency: (habit && _habitPlanReminderFreq(habit)) || (plan === "1,2,3,4,5" ? "weekdays" : plan === "0,6" ? "weekends" : "daily"), times: ["08:00"] };
  }
  _habitReminderSettings[habitId].enabled = enabled;
  _reRenderHabitReminderItem(habitId);
  if (!enabled) {
    const uid = window.Auth?.getCurrentUser()?.uid;
    if (uid) window.HabitReminders?.clear?.(uid, habitId).catch(() => {});
  }
}

function setHabitReminderFreq(habitId, freq) {
  if (!_habitReminderSettings[habitId]) return;
  _habitReminderSettings[habitId].frequency = freq;
  _reRenderHabitReminderItem(habitId);
}

function addHabitReminderTime(habitId) {
  const settings = _habitReminderSettings[habitId];
  if (!settings || (settings.times || []).length >= 6) return;
  if (!settings.times) settings.times = [];
  settings.times = [...settings.times, "08:00"];
  _reRenderHabitReminderItem(habitId);
}

function removeHabitReminderTime(habitId, idx) {
  const settings = _habitReminderSettings[habitId];
  if (!settings || !settings.times || settings.times.length <= 1) return;
  settings.times = settings.times.filter((_, i) => i !== idx);
  _reRenderHabitReminderItem(habitId);
}

function updateHabitReminderTime(habitId, idx, time) {
  const settings = _habitReminderSettings[habitId];
  if (!settings || !settings.times) return;
  settings.times[idx] = time;
}

async function saveHabitReminderItem(habitId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) { alert("Sign in to save reminders."); return; }

  const settings = _habitReminderSettings[habitId];
  if (!settings || !settings.enabled) return;

  let permission;
  try { permission = await Notification.requestPermission(); } catch (e) { permission = "denied"; }
  if (permission !== "granted") {
    alert("Please allow notifications to set habit reminders.");
    return;
  }
  syncNotificationPermissionUI(permission);
  try { await window.FCM?.registerToken(uid); } catch (e) {}

  const habit = _habitItems.find(h => h.id === habitId);
  const habitName = habit?.name || habitId;
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const btn = document.getElementById("hrsbtn_" + habitId);
  if (btn) { btn.disabled = true; btn.textContent = "Saving…"; }

  const ok = await window.HabitReminders?.save?.(uid, habitId, habitName, {
    enabled: true,
    frequency: settings.frequency || "daily",
    times: settings.times || ["08:00"],
    timezone
  });

  if (btn) {
    btn.disabled = false;
    if (ok) {
      btn.textContent = "Saved ✓";
      setTimeout(() => { const b = document.getElementById("hrsbtn_" + habitId); if (b) b.textContent = `Save reminders for ${habit?.name || habitId}`; }, 2500);
      _showStudyToast(`Reminders set for ${habitName}`);
    } else {
      btn.textContent = "Save failed — try again";
    }
  }
}

function _saveRhemaPosition() {
  // Guests keep their place on this device only (no anonymous cloud write).
  const uid = window.Auth?.getCurrentUser()?.uid || (_guestMode ? null : window.LB?.getUserId());
  // Study sandbox Rhema: debounced save to study only — never touch main homescreen position
  if (_studySandboxId) {
    if (!uid) return;
    // Capture values now — close handler restores main position before the timer fires
    const sandboxId = _studySandboxId;
    const book = _rhemaBook, chapter = _rhemaChapter, verse = _rhemaVerse;
    const showEnglish = !!_rhemaShowEnglish, syntaxMode = !!_rhemaSyntaxMode, greekOnly = !!_rhemaGreekOnly;
    clearTimeout(_rhemaPosSaveTimer);
    _rhemaPosSaveTimer = setTimeout(() => {
      const posKey = `${book}|${chapter}|${verse}|${showEnglish}|${syntaxMode}|${greekOnly}`;
      if (posKey === _lastSavedSandboxPos) return;
      _lastSavedSandboxPos = posKey;
      window.Studies?.saveRhemaPos(sandboxId, uid, book, chapter, verse, { showEnglish, syntaxMode, greekOnly });
    }, 2000);
    return;
  }
  const verseSnippet = _rhemaEnglishText(_rhemaBook, _rhemaChapter, _rhemaVerse);
  const greekSnippet = _rhemaData() ? _rhemaOrigWords(_rhemaBook, _rhemaChapter, _rhemaVerse).map(w => w[0]).join(' ') : '';
  const pos = { book: _rhemaBook, chapter: _rhemaChapter, verse: _rhemaVerse, textMode: _rhemaTextMode, englishVersion: _rhemaEnglishVersion(), translation: _rhemaEnglishLabel(), ts: Date.now(), snippet: verseSnippet, greek: greekSnippet };
  localStorage.setItem('rhemaLastPos', JSON.stringify(pos));
  if (window.RHEMA_MV_SLOT) return; // a Multi-view window: its place stays on this device, in its own slot
  // The cloud copy only when actually signed in as this user (signed out, the
  // fallback ID has no permission and every save was refused).
  if (uid && window.LB && window.Auth?.getCurrentUser?.()?.uid === uid) {
    window.LB.saveRhemaPosition?.(uid, pos)?.catch?.(() => {});
  }
}
