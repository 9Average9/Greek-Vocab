// Reading plans: building, saving and syncing plans, guided reading, the Today tab and Home card.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

/* =========================
   READING PLAN
   A full-screen tool that turns a scripture goal (whole Bible, a testament,
   the gospels, or any custom selection) plus a deadline into a daily reading
   pace, with optional commit to the Habit Builder. Self-contained: it carries
   its own canonical book + chapter-count table so it never waits on the large
   Rhema text files to load.
========================= */

const RP_BOOKS = [
  { code:"GEN", name:"Genesis", t:"OT", ch:50 },   { code:"EXO", name:"Exodus", t:"OT", ch:40 },
  { code:"LEV", name:"Leviticus", t:"OT", ch:27 }, { code:"NUM", name:"Numbers", t:"OT", ch:36 },
  { code:"DEU", name:"Deuteronomy", t:"OT", ch:34 }, { code:"JOS", name:"Joshua", t:"OT", ch:24 },
  { code:"JDG", name:"Judges", t:"OT", ch:21 },    { code:"RUT", name:"Ruth", t:"OT", ch:4 },
  { code:"1SA", name:"1 Samuel", t:"OT", ch:31 },  { code:"2SA", name:"2 Samuel", t:"OT", ch:24 },
  { code:"1KI", name:"1 Kings", t:"OT", ch:22 },   { code:"2KI", name:"2 Kings", t:"OT", ch:25 },
  { code:"1CH", name:"1 Chronicles", t:"OT", ch:29 }, { code:"2CH", name:"2 Chronicles", t:"OT", ch:36 },
  { code:"EZR", name:"Ezra", t:"OT", ch:10 },      { code:"NEH", name:"Nehemiah", t:"OT", ch:13 },
  { code:"EST", name:"Esther", t:"OT", ch:10 },    { code:"JOB", name:"Job", t:"OT", ch:42 },
  { code:"PSA", name:"Psalms", t:"OT", ch:150 },   { code:"PRO", name:"Proverbs", t:"OT", ch:31 },
  { code:"ECC", name:"Ecclesiastes", t:"OT", ch:12 }, { code:"SNG", name:"Song of Solomon", t:"OT", ch:8 },
  { code:"ISA", name:"Isaiah", t:"OT", ch:66 },    { code:"JER", name:"Jeremiah", t:"OT", ch:52 },
  { code:"LAM", name:"Lamentations", t:"OT", ch:5 }, { code:"EZK", name:"Ezekiel", t:"OT", ch:48 },
  { code:"DAN", name:"Daniel", t:"OT", ch:12 },    { code:"HOS", name:"Hosea", t:"OT", ch:14 },
  { code:"JOL", name:"Joel", t:"OT", ch:3 },       { code:"AMO", name:"Amos", t:"OT", ch:9 },
  { code:"OBA", name:"Obadiah", t:"OT", ch:1 },    { code:"JON", name:"Jonah", t:"OT", ch:4 },
  { code:"MIC", name:"Micah", t:"OT", ch:7 },      { code:"NAM", name:"Nahum", t:"OT", ch:3 },
  { code:"HAB", name:"Habakkuk", t:"OT", ch:3 },   { code:"ZEP", name:"Zephaniah", t:"OT", ch:3 },
  { code:"HAG", name:"Haggai", t:"OT", ch:2 },     { code:"ZEC", name:"Zechariah", t:"OT", ch:14 },
  { code:"MAL", name:"Malachi", t:"OT", ch:4 },
  { code:"MAT", name:"Matthew", t:"NT", ch:28 },   { code:"MRK", name:"Mark", t:"NT", ch:16 },
  { code:"LUK", name:"Luke", t:"NT", ch:24 },      { code:"JHN", name:"John", t:"NT", ch:21 },
  { code:"ACT", name:"Acts", t:"NT", ch:28 },      { code:"ROM", name:"Romans", t:"NT", ch:16 },
  { code:"1CO", name:"1 Corinthians", t:"NT", ch:16 }, { code:"2CO", name:"2 Corinthians", t:"NT", ch:13 },
  { code:"GAL", name:"Galatians", t:"NT", ch:6 },  { code:"EPH", name:"Ephesians", t:"NT", ch:6 },
  { code:"PHP", name:"Philippians", t:"NT", ch:4 }, { code:"COL", name:"Colossians", t:"NT", ch:4 },
  { code:"1TH", name:"1 Thessalonians", t:"NT", ch:5 }, { code:"2TH", name:"2 Thessalonians", t:"NT", ch:3 },
  { code:"1TI", name:"1 Timothy", t:"NT", ch:6 },  { code:"2TI", name:"2 Timothy", t:"NT", ch:4 },
  { code:"TIT", name:"Titus", t:"NT", ch:3 },      { code:"PHM", name:"Philemon", t:"NT", ch:1 },
  { code:"HEB", name:"Hebrews", t:"NT", ch:13 },   { code:"JAS", name:"James", t:"NT", ch:5 },
  { code:"1PE", name:"1 Peter", t:"NT", ch:5 },    { code:"2PE", name:"2 Peter", t:"NT", ch:3 },
  { code:"1JN", name:"1 John", t:"NT", ch:5 },     { code:"2JN", name:"2 John", t:"NT", ch:1 },
  { code:"3JN", name:"3 John", t:"NT", ch:1 },     { code:"JUD", name:"Jude", t:"NT", ch:1 },
  { code:"REV", name:"Revelation", t:"NT", ch:22 }
];
const RP_BOOK_BY_CODE = Object.fromEntries(RP_BOOKS.map(b => [b.code, b]));
const RP_CANON_INDEX = Object.fromEntries(RP_BOOKS.map((b, i) => [b.code, i]));
const RP_GOSPELS = ["MAT","MRK","LUK","JHN"];
// Book-level chronological-ish order (approximate — good enough for "read it in
// roughly the order events happened / letters were written").
const RP_CHRONO = [
  "JOB","GEN","EXO","LEV","NUM","DEU","JOS","JDG","RUT","1SA","2SA","PSA","1CH","2CH",
  "PRO","ECC","SNG","1KI","2KI","JON","AMO","HOS","ISA","MIC","NAM","ZEP","HAB","JER",
  "LAM","OBA","EZK","DAN","EZR","EST","NEH","HAG","ZEC","MAL","JOL",
  "LUK","MRK","MAT","JHN","ACT","1TH","2TH","1CO","2CO","GAL","ROM","EPH","PHP","COL",
  "PHM","1TI","TIT","1PE","JAS","2TI","HEB","2PE","JUD","1JN","2JN","3JN","REV"
];
const RP_CHRONO_INDEX = Object.fromEntries(RP_CHRONO.map((c, i) => [c, i]));
const RP_PLANS_KEY = "rp_plans_v1";
const RP_ACTIVE_KEY = "rp_active_plan_v1";
// The plan's book table uses a few different codes from the reader (Rhēma).
const RP_TO_RHEMA = { JHN: "JOH", MRK: "MAR", JAS: "JAM", "1JN": "1JO", "2JN": "2JO", "3JN": "3JO" };
function _rpRhemaBook(code) { return RP_TO_RHEMA[code] || code; }

let _rpState = null;
function _rpFreshState() {
  return {
    scope: "whole",          // whole | ot | nt | gospels | custom
    customMode: "browse",    // browse | type
    browseBooks: new Set(),  // Set<code> whole-book selection
    typeText: "",
    refs: 2,                 // how typed references are read (see rpParseReferences)
    split: "",               // short plans: "verses" | "chapters" ("" = not chosen)
    timeframe: "year",       // year | month | m3 | m6 | y1 | custom
    customDate: "",          // YYYY-MM-DD
    order: "straight",       // straight | chronological | fresh
    reminderOn: false,
    reminderTime: "08:00",
    name: "",
    nameEdited: false,
    step: 1,                 // the setup screen: 1 what, 2 when, 3 the rest
    editingId: null,
    committedHabitId: null,
    partners: new Set(),     // friends tagged on the plan's habit
    partnersTouched: false
  };
}

function openReadingPlanPage(tab) {
  setNavActive('reading-plan');
  hideBottomNav();
  window._fullScreenHeight?.();
  _rpFromHabit = null;
  if (!document.getElementById('readingPlanPage')?.classList.contains('active')) _rptHold = new Promise(r => setTimeout(r, 500));
  showScreen('readingPlanPage');
  hideBottomNav();
  if (!_rpState) _rpState = _rpFreshState();
  closeRpTrail(true);
  setReadingPlanTab(tab || (rpActivePlan() ? 'today' : 'new'));
  setTimeout(_applyPendingAppUpdateReload, 50);
}
// Back to Home, or into the habit's card when the trail opened from there.
let _rpFromHabit = null;
function closeReadingPlan() {
  const from = _rpFromHabit;
  _rpFromHabit = null;
  if (!from) { showNavPage('home'); return; }
  const page = document.getElementById('readingPlanPage'), habits = document.getElementById('habitsPage'), list = document.getElementById('habitsList');
  _appSuppressNextSlideIn = true;
  try { showNavPage('habits'); } finally { _appSuppressNextSlideIn = false; }
  const put = () => from.scroll.forEach(([el, y]) => { el.scrollTop = y; });
  put(); requestAnimationFrame(put);
  // It was there all along: no entrance this time.
  habits?.classList.remove('screen-enter', 'hb-enter');
  if (list) { list._hbFresh = false; list.classList.remove('hb-in'); }
  if (page) _appCollapseToLauncher(page, from.rect);
}

// The page shows one of three views: today (the trail), new (setting up or
// editing a plan) and saved.
function setReadingPlanTab(tab) {
  if (tab === 'today' && !rpActivePlan()) tab = 'new';
  const page = document.getElementById('readingPlanPage');
  if (page) page.dataset.view = tab;
  document.getElementById('rpTodayView')?.classList.toggle('hidden', tab !== 'today');
  document.getElementById('rpNewView')?.classList.toggle('hidden', tab !== 'new');
  document.getElementById('rpSavedView')?.classList.toggle('hidden', tab !== 'saved');
  if (tab === 'today') rpRenderToday();
  if (tab === 'new') rpRenderForm();
  if (tab === 'saved') rpRenderSaved();
  _rpScrollTop();
}
function _rpScrollTop() {
  const scroll = document.querySelector('#readingPlanPage .rp-scroll');
  if (scroll) scroll.scrollTop = 0;
}
function rpNewPlan() { _rpState = _rpFreshState(); setReadingPlanTab('new'); }
// Back from setting up a plan or from the saved plans.
function rpViewBack() {
  const v = document.getElementById('readingPlanPage')?.dataset.view;
  if (v === 'new' && _rpState.step > 1) { rpGoStep(_rpState.step - 1); return; }
  if (v === 'new' && _rpState.editingId) { rpCancelEdit(); return; }
  if (rpActivePlan()) setReadingPlanTab('today'); else closeReadingPlan();
}
function rpGoStep(n) {
  if (n > 1 && !rpSegments().length) { _showStudyToast("Pick what to read first"); return; }
  if (n > 2 && !rpCompute().perDay) { _showStudyToast(rpEndDate() ? "Pick a deadline in the future" : "Pick a date to finish by"); return; }
  _rpState.step = n;
  rpRenderForm();
  _rpScrollTop();
}

/* ---------- selection → chapter math ---------- */
function _rpScopeBooks(st = _rpState) {
  const s = st;
  if (s.scope === "whole") return RP_BOOKS.map(b => b.code);
  if (s.scope === "ot") return RP_BOOKS.filter(b => b.t === "OT").map(b => b.code);
  if (s.scope === "nt") return RP_BOOKS.filter(b => b.t === "NT").map(b => b.code);
  if (s.scope === "gospels") return RP_GOSPELS.slice();
  return null; // custom handled separately
}

// Returns normalized segments [{code, from, to}] honoring scope/custom selection.
function rpSegments(st = _rpState) {
  const s = st;
  const codes = _rpScopeBooks(s);
  if (codes) return codes.map(code => ({ code, from: 1, to: RP_BOOK_BY_CODE[code].ch }));
  // custom
  if (s.customMode === "type") {
    const parsed = rpParseReferences(s.typeText, s.refs);
    if (parsed.length) return parsed;
    return [];
  }
  const books = s.browseBooks instanceof Set ? [...s.browseBooks] : (s.browseBooks || []);
  return books
    .sort((a, b) => RP_CANON_INDEX[a] - RP_CANON_INDEX[b])
    .map(code => ({ code, from: 1, to: RP_BOOK_BY_CODE[code].ch }));
}

// Flat ordered chapter list for the chosen reading order.
function rpFlatChapters(segments, order, perDayHint = null, days = 0) {
  // canonical flat list first
  let flat = [];
  segments
    .slice()
    .sort((a, b) => RP_CANON_INDEX[a.code] - RP_CANON_INDEX[b.code])
    .forEach(seg => {
      const b = RP_BOOK_BY_CODE[seg.code];
      const from = Math.max(1, seg.from || 1);
      const to = Math.min(b.ch, seg.to || b.ch);
      for (let c = from; c <= to; c++) flat.push({ code: seg.code, name: b.name, ch: c });
    });
  if (order === "chronological") {
    flat.sort((a, b) => {
      const ia = RP_CHRONO_INDEX[a.code] ?? 999, ib = RP_CHRONO_INDEX[b.code] ?? 999;
      return ia !== ib ? ia - ib : a.ch - b.ch;
    });
  } else if (order === "fresh") {
    // Spread book-runs evenly across the whole plan so it still bounces between
    // books, but without forcing every single chapter to come from a different
    // book. This keeps days readable, e.g. "Genesis 1-4, 2 Kings 3-4".
    const groups = {};
    flat.forEach(it => { (groups[it.code] = groups[it.code] || []).push(it); });
    const keyed = [];
    const blockSize = Math.max(1, Math.min(6, perDayHint || 1, Math.ceil((perDayHint || 1) / 2)));
    Object.keys(groups).forEach(code => {
      const arr = groups[code];
      const chunks = [];
      for (let i = 0; i < arr.length; i += blockSize) chunks.push(arr.slice(i, i + blockSize));
      chunks.forEach((chunk, i) => keyed.push({
        chunk,
        pos: (i + 0.5) / chunks.length,
        ci: RP_CANON_INDEX[code]
      }));
    });
    keyed.sort((a, b) => (a.pos !== b.pos ? a.pos - b.pos : a.ci - b.ci));
    flat = keyed.flatMap(k => k.chunk);
  } else if (order === "balanced") {
    flat = _rpBalancedOrder(flat, perDayHint, days);
  }
  return flat;
}

// Balanced mix: every day takes a share of each stream — the Old Testament,
// Psalms & Proverbs, and the New Testament — sized so all three finish together
// (a day of four chapters reads like "Genesis 1–2, Psalm 1, Matthew 1"). It is
// built day by day with the plan's own day sizes, so the slices line up with it.
function _rpBalancedOrder(flat, perDay, days) {
  const wis = c => c === "PSA" || c === "PRO";
  const streams = [
    flat.filter(i => RP_BOOK_BY_CODE[i.code].t === "OT" && !wis(i.code)),
    flat.filter(i => wis(i.code)),
    flat.filter(i => RP_BOOK_BY_CODE[i.code].t === "NT")
  ].filter(st => st.length);
  if (streams.length < 2) return flat;
  const total = flat.length;
  const pace = { idx: 0, perDay: Math.max(1, perDay || 1), days: days || 0 };
  const pos = streams.map(() => 0);
  const out = [];
  for (let day = 1; out.length < total; day++) {
    const after = _rpDayStart(pace, flat, day);
    const take = after - out.length;
    // How far each stream should be by the end of this day, then hand out the
    // day's chapters one at a time to whichever stream is furthest behind.
    const need = streams.map((st, k) => st.length * after / total - pos[k]);
    const q = streams.map(() => 0);
    for (let n = 0; n < take; n++) {
      let best = -1;
      for (let k = 0; k < streams.length; k++) {
        if (pos[k] + q[k] >= streams[k].length) continue;
        if (best < 0 || need[k] - q[k] > need[best] - q[best]) best = k;
      }
      if (best < 0) break;
      q[best]++;
    }
    streams.forEach((st, k) => { out.push(...st.slice(pos[k], pos[k] + q[k])); pos[k] += q[k]; });
  }
  return out;
}

/* ---------- plans split by verses ----------
   With fewer chapters than days, whole chapters can't fill the days, so the
   plan counts verses instead: the same chapters in the same order, one item per
   verse. An item is {code, name, ch, v, k, n, stop}: the k-th of the chapter's n
   verses, and how well a reading can stop after it (0 mid-sentence … 3 the
   chapter's end; see js/data/reading-verses.js). */
const _rpVerseCache = {};
function _rpChapterVerses(code, ch) {
  const book = _rpVerseCache[code] = _rpVerseCache[code] || RP_VERSES[code].split(" ").map(t => {
    const [, max, missing, packed] = t.match(/^(\d+)((?:-\d+)*)(.*)$/);
    const skip = missing.split("-").map(Number);
    const out = [];
    for (let v = 1; v <= +max; v++) if (!skip.includes(v)) out.push({ v, stop: 0 });
    out.forEach((x, k) => { x.stop = Math.floor("abcdefghijklmnopqrstuvwxyz_".indexOf(packed[Math.floor(k / 3)]) / [9, 3, 1][k % 3]) % 3; });
    out[out.length - 1].stop = 3;
    return out;
  });
  return book[ch - 1];
}
function _rpVerseFlat(chapters) {
  return chapters.flatMap(c => _rpChapterVerses(c.code, c.ch).map((x, k, all) => ({ code: c.code, name: c.name, ch: c.ch, v: x.v, k, n: all.length, stop: x.stop })));
}

function _rpStartOfDay(d) { const x = new Date(d); x.setHours(0,0,0,0); return x; }
// The same day some months on; a month too short for it ends on its last day
// (Nov 30 + 3 months is Feb 28, not Mar 2).
function _rpAddMonths(d, n) {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
}
// On the last day itself, "end of month" means the next month's end and "end of
// year" the next year's; any other day they mean the one you're in.
function _rpYearEnd(now) { return new Date(now.getFullYear() + (now.getMonth() === 11 && now.getDate() === 31 ? 1 : 0), 11, 31); }
function _rpMonthEnd(now) {
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return now.getDate() === end.getDate() ? new Date(now.getFullYear(), now.getMonth() + 2, 0) : end;
}
function rpEndDate(st = _rpState) {
  const s = st;
  const now = _rpStartOfDay(new Date());
  if (s.timeframe === "year") return _rpYearEnd(now);
  if (s.timeframe === "month") return _rpMonthEnd(now);
  if (s.timeframe === "m3") return _rpAddMonths(now, 3);
  if (s.timeframe === "m6") return _rpAddMonths(now, 6);
  if (s.timeframe === "y1") return _rpAddMonths(now, 12);
  if (s.timeframe === "custom" && s.customDate) return _rpStartOfDay(s.customDate + "T00:00:00");
  return null;
}

/* ---------- what falls on which day ----------
   An anchor {date, idx, perDay, days} lays the plan's items (chapters, or verses
   for a plan split by verses) from idx on over days starting at date. With
   `days`, they are spread over exactly that many days as evenly as possible
   (1,189 chapters over 366 days: 3 most days, 4 on some), so the plan ends on
   its date. Without it (older plans, or fewer items than days) every day has
   perDay items. A plan on a habit that's only for certain days keeps them in
   `wd` (0 = Sunday): "day j" is then the j-th of those days, and the days between
   are rest days. Everything about dates goes through these. */
function _rpAnchor(date, idx, total, days, wd) {
  const left = Math.max(0, total - idx);
  return _rpOnDays(days > 0 && left >= days
    ? { date, idx, perDay: Math.ceil(left / days), days }
    : { date, idx, perDay: 1 }, wd);
}
function _rpWeekdayNo(key) { return _rpStartOfDay(key + "T00:00:00").getDay(); }
// The weekdays a plan reads on, or undefined for every day.
function _rpWd(days) { return days?.length && days.length < 7 ? [...days].sort((a, b) => a - b) : undefined; }
function _rpReadsOn(wd, key) { return !wd || wd.includes(_rpWeekdayNo(key)); }
// The anchor on those weekdays, moved to the first of them from its date on.
function _rpOnDays(a, wd) {
  if (!wd) return a;
  let date = a.date;
  while (!_rpReadsOn(wd, date)) date = _rpAddDays(date, 1);
  return { ...a, date, wd };
}
// Days from the anchor to each reading day of its first week: Mon, Wed, Fri from
// a Wednesday are 0, 2, 5.
function _rpWeekSteps(a) { const s = _rpWeekdayNo(a.date); return a.wd.map(d => (d - s + 7) % 7).sort((x, y) => x - y); }
// The date of day j.
function _rpDateAt(a, j) {
  if (!a.wd) return _rpAddDays(a.date, j);
  const steps = _rpWeekSteps(a), n = steps.length;
  return _rpAddDays(a.date, 7 * Math.floor(j / n) + steps[j % n]);
}
// How many of the plan's days come before a date (below 0 before it starts).
function _rpDaysBefore(a, key) {
  const d = _rpDayDiff(a.date, key);
  if (!a.wd || d <= 0) return d;
  return Math.floor(d / 7) * a.wd.length + _rpWeekSteps(a).filter(x => x < d % 7).length;
}
// Reading days from one date through another.
function _rpDaysIn(from, to, wd) { return _rpDaysBefore(_rpOnDays({ date: from }, wd), _rpAddDays(to, 1)); }
// The first item of day j (0 is the anchor's date). Verses: the even split moves
// by up to a quarter of a day to the best place to stop nearby (a chapter's end,
// else the end of a thought, else of a sentence). Every day still has a reading
// and the last day still ends the plan.
function _rpDayStart(a, flat, j) {
  const total = flat.length;
  if (j <= 0) return Math.min(a.idx, total);
  if (!a.days) return Math.min(total, a.idx + j * Math.max(1, a.perDay || 1));
  if (j >= a.days) return total;
  const even = a.idx + Math.ceil((total - a.idx) * j / a.days);
  if (flat[0].v === undefined) return even;
  const avg = Math.floor((total - a.idx) / a.days);
  const reach = avg < 3 ? 0 : Math.max(1, Math.floor(avg / 4));
  let best = even;
  for (let d = 1; d <= reach; d++) for (const at of [even - d, even + d]) {
    if (flat[at - 1].stop > flat[best - 1].stop) best = at;
  }
  return best;
}
function _rpDayCount(a, total) {
  return a.days || Math.ceil(Math.max(0, total - a.idx) / Math.max(1, a.perDay || 1));
}
// The day item number `pos` falls on.
function _rpDayOf(a, flat, pos) {
  if (pos <= a.idx) return 0;
  if (!a.days) return Math.floor((pos - a.idx) / Math.max(1, a.perDay || 1));
  let j = Math.floor((pos - a.idx) * a.days / (flat.length - a.idx));
  while (j > 0 && _rpDayStart(a, flat, j) > pos) j--;
  while (j < a.days && _rpDayStart(a, flat, j + 1) <= pos) j++;
  return j;
}
// The daily amount as [number, unit]: "4", or "3–4" when the days differ by
// one; "~22" verses, as days bend a little to stop in a good place.
function _rpPace(a, flat) {
  const verses = flat[0]?.v !== undefined;
  const hi = Math.max(1, a.perDay || 1);
  const avg = a.days ? (flat.length - a.idx) / a.days : hi;
  const lo = Math.floor(avg);
  const num = verses && avg >= 3 ? `~${Math.round(avg)}` : lo && lo < hi ? `${lo}–${hi}` : String(hi);
  return [num, `${verses ? "verse" : "chapter"}${hi > 1 ? "s" : ""}`];
}
// For "…/day": "3–4", "~22 verses".
function _rpPaceText(a, flat) {
  const [num, unit] = _rpPace(a, flat);
  return unit.startsWith("verse") ? `${num} ${unit}` : num;
}
function _rpUnit(plan) { return plan.verses ? "verses" : "chapters"; }

/* ---------- editing a saved plan ---------- */
function _rpSameContent(plan, s) {
  return !!plan && plan.scope === s.scope && plan.order === s.order && (s.scope !== "custom" || (
    (plan.customMode || "browse") === s.customMode &&
    JSON.stringify([...(plan.browseBooks || [])].sort()) === JSON.stringify([...(s.browseBooks || [])].sort()) &&
    (plan.typeText || "") === (s.typeText || "")));
}
// The plan as it would be after saving: null when this is a new plan, or one
// that starts over because what to read changed. The deadline moves (and the
// rest is paced again) only when another one was picked, or for an older plan
// whose rounded-up pace finishes before its own date.
function _rpEdited(st) {
  const saved = st.editingId ? rpGetPlan(st.editingId) : null;
  if (!_rpSameContent(saved, st)) return null;
  const plan = _rpNormalizePlan(saved);
  const today = _rpTodayKeyLocal();
  const sameDate = plan.timeframe === st.timeframe && (st.timeframe !== "custom" || (plan.customDate || "") === (st.customDate || ""));
  let target = _rpTarget(plan);
  if (!sameDate) {
    const end = rpEndDate(st);
    target = end ? _rpKeyOf(end) : "";
    if (!target || target < today) return { plan, bad: true, end };
    plan.endDate = plan.targetDate = target;
  }
  // Split by verses or not: only a plan with fewer chapters left than days has
  // the choice, and one already being read by verses stays that way.
  const ps = _rpPlanStatus(plan);
  const daysLeft = target >= today ? _rpDaysIn(_rpRestart(plan, ps), target, plan.anchor.wd) : 0;
  const short = !plan.verses ? !ps.done && ps.total - ps.read < daysLeft
    : !ps.read && _rpPlanFlat({ ...plan, verses: false }).length < daysLeft;
  let paceAgain = !sameDate;
  if (short && !plan.verses && (st.split || (sameDate ? "chapters" : "verses")) === "verses") {
    _rpReanchor(plan, target, true);
    plan.endDate = target;
    paceAgain = false;
  } else if (short && plan.verses && st.split === "chapters") {
    plan.verses = false;
    plan.total = _rpPlanFlat(plan).length;
    paceAgain = true;
  } else if (sameDate && !plan.verses && target >= today && !plan.anchor.days && plan.anchor.perDay > 1 && _rpKeyOf(ps.finish) < plan.endDate) {
    paceAgain = true;
  }
  if (paceAgain) _rpReanchor(plan, target);
  return { plan, short };
}
// The date a plan was asked to finish by. Reading ahead moves endDate earlier;
// this one stays. (Plans saved before it was kept: the picked date, or endDate.)
function _rpTarget(plan) {
  const picked = plan.timeframe === "custom" ? plan.customDate || "" : "";
  return plan.targetDate || (picked > (plan.endDate || "") ? picked : plan.endDate || "");
}

// The pace and preview for the form. perDay is null until there is something to
// read and a date to finish by.
function rpCompute(st = _rpState) {
  const today = _rpTodayKeyLocal();
  const segments = rpSegments(st);
  const edited = _rpEdited(st);
  const wd = edited ? edited.plan.anchor.wd : st.editingId ? rpGetPlan(st.editingId)?.anchor?.wd : undefined;
  let a = null, flat, read = 0, end, finishDate = null, short = !!edited?.short, verses = !!edited?.plan.verses;
  if (edited) {
    const ps = _rpPlanStatus(edited.plan);
    flat = ps.flat; read = ps.read;
    end = edited.end !== undefined ? edited.end : edited.plan.endDate ? _rpStartOfDay(edited.plan.endDate + "T00:00:00") : ps.finish;
    if (!edited.bad) { a = edited.plan.anchor; finishDate = ps.finish; }
  } else {
    flat = rpFlatChapters(segments, st.order === "chronological" ? "chronological" : "straight");
    end = rpEndDate(st);
    const days = end ? _rpDaysIn(today, _rpKeyOf(end), wd) : 0;
    short = flat.length > 0 && flat.length < days;
    verses = short && st.split !== "chapters";
    if (verses) {
      flat = _rpVerseFlat(rpFlatChapters(segments, st.order, 1));
      a = _rpAnchor(today, 0, flat.length, days, wd);
    } else if (flat.length && days > 0) {
      a = _rpAnchor(today, 0, flat.length, days, wd);
      if (st.order === "fresh" || st.order === "balanced") flat = rpFlatChapters(segments, st.order, a.perDay, a.days);
    }
    if (a) finishDate = _rpStartOfDay(_rpDateAt(a, Math.max(0, _rpDayCount(a, flat.length) - 1)) + "T00:00:00");
  }
  const total = flat.length;
  const j = a ? _rpDayOf(a, flat, read) : 0;
  const slice = k => a ? flat.slice(Math.max(read, _rpDayStart(a, flat, j + k)), _rpDayStart(a, flat, j + k + 1)) : [];
  return {
    segments, flat, total, read, end, finishDate, short, verses, anchor: a, plan: edited?.plan || null,
    days: end ? _rpDaysIn(today, _rpKeyOf(end), wd) : null, // counting today
    perDay: a ? a.perDay : null, pace: a ? _rpPace(a, flat) : null,
    day1: slice(0), day2: slice(1)
  };
}

// Rebuild a transient state object from a stored plan so we can recompute it.
function rpCfgFromPlan(p) {
  return {
    scope: p.scope, customMode: p.customMode || "browse",
    browseBooks: new Set(p.browseBooks || []), typeText: p.typeText || "", refs: p.refs || 1,
    timeframe: p.timeframe, customDate: p.customDate || "", order: p.order
  };
}

/* ---------- formatting ---------- */
function rpFmtDate(d) {
  if (!d) return "—";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
function rpScopeLabel(st = _rpState) {
  const s = st;
  if (s.scope === "whole") return "Whole Bible";
  if (s.scope === "ot") return "Old Testament";
  if (s.scope === "nt") return "New Testament";
  if (s.scope === "gospels") return "The Gospels";
  const segs = rpSegments(s);
  if (!segs.length) return "Custom selection";
  if (segs.length <= 3) return segs.map(rpSegLabel).join(", ");
  return `${segs.length} selections`;
}
function rpSegLabel(seg) {
  const b = RP_BOOK_BY_CODE[seg.code];
  if (!b) return "";
  if ((seg.from || 1) === 1 && (seg.to || b.ch) === b.ch) return b.name;
  if ((seg.from || 1) === (seg.to || b.ch)) return `${b.name} ${seg.from}`;
  return `${b.name} ${seg.from || 1}–${seg.to || b.ch}`;
}
function rpOrderLabel(o) {
  return o === "chronological" ? "Chronological" : o === "fresh" ? "Fresh mix" : o === "balanced" ? "Balanced mix" : "Straight through";
}
// One day's reading as "Genesis 1–4, Exodus 1", or "John 3:17–4:12" by verses.
function rpFmtReading(items) {
  return items && items.length ? _rpParts(items).map(_rpPartLabel).join(", ") : "—";
}

/* ---------- reference text parser ---------- */
function _rpNormName(s) { return String(s).toLowerCase().replace(/\s+/g, " ").trim(); }
// Typed references → [{code, from, to}]: "Romans 1-8, 12" (the 12 is still
// Romans), "John 3:16-18" (chapter 3), "Gen. 5"; a chapter named twice counts
// once. refs is stored on the plan: ones saved before this keep the reading
// they were made with, so nobody's place in a plan shifts.
function rpParseReferences(text, refs = 2) {
  if (!text) return [];
  if (refs !== 2) return _rpParseReferencesOld(text);
  const segs = [];
  let last = null;
  String(text).split(/[,;\n]+/).forEach(raw => {
    const tok = _rpNormName(raw.replace(/\./g, " "));
    if (!tok) return;
    const m = tok.match(/^(?:(.*[a-z])\s*)?(\d+)(:\d+[a-z]?)?(?:\s*[-–—]\s*(\d+)(:\d+[a-z]?)?)?$/);
    const name = m ? (m[1] || "") : tok;
    const code = name ? (RP_NAME_LOOKUP[name] || RP_NAME_LOOKUP[name.replace(/\s/g, "")]) : last;
    if (name) last = code || null;
    if (!code) return;
    const max = RP_BOOK_BY_CODE[code].ch;
    if (!m) { segs.push({ code, from: 1, to: max }); return; }
    const a = parseInt(m[2], 10);
    const b = m[4] && !(m[3] && !m[5]) ? parseInt(m[4], 10) : a; // 3:16-18 stays in chapter 3
    let from = Math.max(1, Math.min(a, b)), to = Math.min(max, Math.max(a, b));
    if (max === 1) from = to = 1;                                // "Jude 5" is a verse
    if (from <= to) segs.push({ code, from, to });
  });
  segs.sort((x, y) => RP_CANON_INDEX[x.code] - RP_CANON_INDEX[y.code] || x.from - y.from);
  const out = [];
  segs.forEach(g => {
    const p = out[out.length - 1];
    if (p && p.code === g.code && g.from <= p.to + 1) p.to = Math.max(p.to, g.to);
    else out.push(g);
  });
  return out;
}
function _rpParseReferencesOld(text) {
  const segs = [];
  String(text).split(/[,;\n]+/).forEach(rawTok => {
    const tok = _rpNormName(rawTok);
    if (!tok) return;
    // split trailing chapter spec: e.g. "1 john 1-3" -> name="1 john" range="1-3"
    const m = tok.match(/^(.*?)(?:\s+(\d+)\s*(?:[-–]\s*(\d+))?(?::\d+)?)?$/);
    if (!m) return;
    let namePart = (m[1] || "").trim();
    const chA = m[2] ? parseInt(m[2], 10) : null;
    const chB = m[3] ? parseInt(m[3], 10) : null;
    if (!namePart && chA) { namePart = (m[0] || "").replace(/[\d\s:–-]+$/, "").trim(); }
    let code = RP_NAME_LOOKUP[namePart] || RP_NAME_LOOKUP[namePart.replace(/\s/g, "")];
    if (!code) return;
    const b = RP_BOOK_BY_CODE[code];
    let from = chA ? Math.max(1, Math.min(b.ch, chA)) : 1;
    let to = chB ? Math.max(from, Math.min(b.ch, chB)) : (chA ? from : b.ch);
    segs.push({ code, from, to });
  });
  return segs;
}

/* ---------- form rendering ---------- */
function rpChip(label, active, onclick, sub) {
  return `<button type="button" class="rp-chip${active ? " active" : ""}" onclick="${onclick}">${label}${sub ? `<span class="rp-chip-sub">${sub}</span>` : ""}</button>`;
}
// The painted top of the setup and saved-plans screens.
function _rpHero(title, sub, tag) {
  const home = !rpActivePlan() && !(_rpState?.step > 1) && !_rpState?.editingId;
  return `<div class="rp-hero${_rptNight() ? " is-night" : ""}">
      <img class="rp-hero-sky" src="${_rptSrc("summit")}" alt=""><canvas class="rpt-flag rp-hero-flag"></canvas>
      <img class="rp-hero-clouds" src="${_rptSrc("clouds")}" alt=""><img class="rp-hero-guide" src="${_rptSrc("guide-cheer")}" alt="">
      ${tag ? `<span class="rp-hero-tag"><i>Finish</i><b>${tag}</b></span>` : ""}
      <header class="rpt-top"><button class="rpt-round" type="button" onclick="rpViewBack()" aria-label="${home ? "Home" : "Back"}">${home ? _RP_HOME_IC : '<span class="material-symbols-outlined">arrow_back</span>'}</button>
        <div class="rpt-title"><strong>${title}</strong><small>${sub}</small></div><span class="rpt-round-gap"></span></header>
    </div>`;
}
const _RP_HOME_IC = '<svg class="home-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.4 12 4l8 6.4V19a1.6 1.6 0 0 1-1.6 1.6H14.6v-5.2a1.4 1.4 0 0 0-1.4-1.4h-2.4a1.4 1.4 0 0 0-1.4 1.4v5.2H5.6A1.6 1.6 0 0 1 4 19z"/></svg>';
const _RP_SCOPES = [
  ["whole", "Whole Bible", "1,189 chapters", "summit"],
  ["ot", "Old Testament", "929 chapters", "law"],
  ["nt", "New Testament", "260 chapters", "acts"],
  ["gospels", "The Gospels", "89 chapters", "gospels"],
  ["custom", "Choose my own", "Any books or chapters", "history"]
];
const _RP_TIMES = [["month", "End of month"], ["m3", "3 months"], ["m6", "6 months"], ["y1", "One year"], ["year", "End of year"], ["custom", "My own date"]];
const _RP_ORDERS = [
  ["straight", "Straight through", "In the Bible's order"],
  ["chronological", "Chronological", "Roughly in time order"],
  ["fresh", "Fresh mix", "Bounce between books"],
  ["balanced", "Balanced mix", "OT, Psalms & NT mixed"]
];
function rpRenderForm() {
  const host = document.getElementById('rpNewView');
  if (!host) return;
  if (!_rpState) _rpState = _rpFreshState();
  const s = _rpState, calc = rpCompute();
  const body = s.step === 2 ? _rpStepWhen(s, calc) : s.step === 3 ? _rpStepRest(s, calc) : _rpStepWhat(s);
  const bars = ["What to read", "Finish date", "Reading order and more"].map((l, i) =>
    `<button type="button" class="${i < s.step ? "on" : ""}" onclick="rpGoStep(${i + 1})" aria-label="Step ${i + 1}: ${l}"${i + 1 === s.step ? ' aria-current="step"' : ""}><span></span></button>`).join("");
  host.innerHTML = _rpHero(s.editingId ? "Edit plan" : "New plan", `Step ${s.step} of 3`, s.step > 1 && calc.perDay ? rpFmtDate(calc.end) : "") + `
    <div class="rp-sheet"><div class="rp-bars">${bars}</div>${body}
    ${s.editingId ? `<button class="rp-cancel-edit" onclick="rpCancelEdit()">Cancel edit</button>
    <button class="rp-delete-plan" onclick="rpDeletePlan('${s.editingId}')"><span class="material-symbols-outlined">delete</span>Delete this plan</button>` : ""}</div>`;
  _rptWave(host.querySelector('.rp-hero-flag'));
  if (s.step === 3) _rpRenderFriendPicker();
}
function _rpStepWhat(s) {
  let customBlock = "";
  if (s.scope === "custom") {
    const segs = rpSegments();
    const summary = segs.length
      ? segs.map(rpSegLabel).join(", ")
      : `<span class="rp-muted">Nothing selected yet</span>`;
    customBlock = `
      <div class="rp-subcard">
        <div class="rp-mode-toggle">
          <button class="${s.customMode==='browse'?'active':''}" onclick="rpSetCustomMode('browse')"><span class="material-symbols-outlined">checklist</span>Pick books</button>
          <button class="${s.customMode==='type'?'active':''}" onclick="rpSetCustomMode('type')"><span class="material-symbols-outlined">edit</span>Type references</button>
        </div>
        ${s.customMode === "browse"
          ? `<button class="rp-picker-open" onclick="openRpBookPicker()"><span class="material-symbols-outlined">menu_book</span>Choose books</button>
             <div class="rp-selection-summary">${summary}</div>`
          : `<textarea id="rpTypeInput" class="rp-textarea" placeholder="e.g. John, Romans 1–8, Psalms 1-50, 1 John" oninput="rpOnTypeInput(this.value)">${s.typeText.replace(/</g,"&lt;")}</textarea>
             <div class="rp-selection-summary">${segs.length ? `Recognized: ${summary}` : `<span class="rp-muted">Type book names with optional chapter ranges, separated by commas.</span>`}</div>`}
      </div>`;
  }
  return `<h2 class="rp-ask">What do you want to read?</h2>
    <div class="rp-lands">${_RP_SCOPES.map(([v, l, sub, art]) => `<button type="button" class="rp-land${s.scope === v ? " active" : ""}${v === "custom" ? " wide" : ""}" onclick="rpSetScope('${v}')" aria-pressed="${s.scope === v}">
      <img src="${_rptSrc(art)}" alt="" class="a-${art}"><span class="rp-land-t"><strong>${l}</strong><small>${sub}</small></span><span class="material-symbols-outlined rp-tick">check_circle</span></button>`).join("")}</div>
    ${customBlock}
    <button class="rp-btn rp-btn-primary rp-next" onclick="rpGoStep(2)">Next: finish date<span class="material-symbols-outlined">arrow_forward</span></button>`;
}
function _rpStepWhen(s, calc) {
  // Each choice with the date it lands on and what it asks for a day.
  const cards = _RP_TIMES.map(([v, l]) => {
    const own = v === "custom", c = own ? (s.timeframe === v ? calc : null) : rpCompute({ ...s, timeframe: v });
    const end = own ? (s.customDate ? _rpStartOfDay(s.customDate + "T00:00:00") : null) : c.end;
    const pace = c?.pace ? `${c.pace[0]}${c.verses ? " verses" : ""} a day` : "";
    return `<button type="button" class="rp-when${s.timeframe === v ? " active" : ""}" onclick="rpSetTimeframe('${v}')" aria-pressed="${s.timeframe === v}"><strong>${l}</strong><small>${end ? rpFmtDate(end) : own ? "Pick a day" : ""}</small><em>${pace}</em></button>`;
  }).join("");
  return `<h2 class="rp-ask">When do you want to finish?</h2>
    <p class="rp-ask-sub">${_rpEsc(rpScopeLabel())}</p>
    <div class="rp-whens">${cards}</div>
    ${s.timeframe === "custom" ? `<label class="rp-own-date"><span class="material-symbols-outlined">edit_calendar</span><span>Finish on</span><input type="date" id="rpCustomDate" class="rp-date" value="${s.customDate}" min="${_rpTodayKeyLocal()}" onchange="rpOnCustomDate(this.value)"/></label>` : ""}
    <div class="rp-calc" id="rpCalc">${rpCalcInner(calc)}</div>
    <button class="rp-btn rp-btn-primary rp-next" onclick="rpGoStep(3)">Next: reading order<span class="material-symbols-outlined">arrow_forward</span></button>`;
}
function _rpStepRest(s, calc) {
  const orderChips = _RP_ORDERS.map(([v,l,sub]) => rpChip(l, s.order === v, `rpSetOrder('${v}')`, sub)).join("");
  return `<h2 class="rp-ask">How do you want to read?</h2>
    <div class="rp-chip-row" id="rpOrderChips">${orderChips}</div>

    <div class="rp-calc" id="rpCalc">${rpCalcInner(calc)}</div>

    <div class="rp-step">
      <div class="rp-step-label">Name this plan</div>
      <input type="text" id="rpNameInput" class="rp-name-input" placeholder="${_rpEsc(rpDefaultName(calc))}" value="${_rpEsc(s.name || "")}" oninput="rpOnNameInput(this.value)"/>
    </div>

    <div class="rp-step" id="rpReminderStep">
      <div class="rp-step-label">Reminder</div>
      <div class="rp-reminder">
        <button type="button" class="rp-switch${s.reminderOn ? " on" : ""}" role="switch" aria-checked="${s.reminderOn}" onclick="rpToggleReminder()">
          <span class="rp-switch-track"><span class="rp-switch-thumb"></span></span>
          <span class="rp-switch-label">Daily reading reminder</span>
        </button>
        ${s.reminderOn ? `<div class="rp-reminder-time">
          <label for="rpReminderTime">Remind me at</label>
          <input type="time" id="rpReminderTime" class="rp-date" value="${s.reminderTime}" onchange="rpOnReminderTime(this.value)"/>
          <p class="rp-reminder-hint">You'll get a daily “Reading Plan” notification — <em>“It's ${rpFmtDate(_rpStartOfDay(new Date()))}, time to read <span id="rpHintReading">${rpFmtReading(calc.day1)}</span>.”</em> </p>
        </div>` : ""}
      </div>
    </div>

    <div class="rp-step">
      <div class="rp-step-label">Read with friends</div>
      <p class="rp-step-hint">Tag friends as accountability partners. They're added to this plan's habit in Habit Builder and get a notification each time you finish a day's reading.</p>
      <div class="habit-friend-picker rp-friend-picker" id="rpFriendsList"></div>
    </div>

    <div class="rp-actions rp-actions-one">
      <button class="rp-btn rp-btn-primary" onclick="rpSavePlan()" id="rpSaveBtn"><span class="material-symbols-outlined">${s.editingId ? "check" : "flag"}</span>${s.editingId ? "Save changes" : "Start plan"}</button>
    </div>
    <p class="rp-actions-note">${window.Auth?.getCurrentUser?.()?.uid
      ? "Your plan is added to Habit Builder, so each day you read counts toward your streak."
      : "Sign in to track your streak in Habit Builder and read with friends."}</p>`;
}
function _rpRenderFriendPicker() {
  const el = document.getElementById('rpFriendsList');
  if (!el) return;
  if (!window.Auth?.getCurrentUser?.()?.uid) {
    el.innerHTML = '<p class="study-board-empty">Sign in to read with friends.</p>';
    return;
  }
  _renderHabitFriendPicker('rpFriendsList', _rpState.partners, 'rpToggleFriend');
}
function rpToggleFriend(uid) {
  const set = _rpState.partners;
  if (set.has(uid)) set.delete(uid); else set.add(uid);
  _rpState.partnersTouched = true;
  const el = document.getElementById('rpFriendsList');
  if (el) _drawFriendChips(el, (friendsList || []).filter(Boolean), set, 'rpToggleFriend');
}

function rpCalcInner(calc) {
  if (!calc.total) {
    return `<div class="rp-calc-empty"><span class="material-symbols-outlined">menu_book</span> Pick what to read to see your daily pace.</div>`;
  }
  if (calc.days === null) {
    return `<div class="rp-calc-empty"><span class="material-symbols-outlined">event</span> Pick the date you want to finish by.</div>`;
  }
  if (!calc.perDay) {
    return `<div class="rp-calc-empty rp-calc-warn"><span class="material-symbols-outlined">event_busy</span> That deadline is in the past — pick a later date.</div>`;
  }
  const left = calc.total - calc.read;
  if (!left) {
    return `<div class="rp-calc-empty"><span class="material-symbols-outlined">task_alt</span> You've read every chapter of this plan.</div>`;
  }
  const { day1, day2 } = calc;
  const [pace, paceUnit] = calc.pace;
  const unit = calc.verses ? "verse" : "chapter";
  const oneADay = !calc.anchor.days && calc.perDay === 1;
  const finishEarly = calc.finishDate && calc.end && (calc.finishDate < _rpStartOfDay(calc.end));
  return `
    <div class="rp-calc-hero">
      <div class="rp-calc-big"><strong>${pace}</strong><span>${paceUnit} / day</span></div>
      <div class="rp-calc-meta">
        <div><span class="material-symbols-outlined">menu_book</span> ${calc.read ? `${left.toLocaleString()} of ${calc.total.toLocaleString()} ${unit}s left` : `${calc.total.toLocaleString()} ${unit}${calc.total > 1 ? "s" : ""} total`}</div>
        <div><span class="material-symbols-outlined">event</span> Finish by ${rpFmtDate(calc.end)}</div>
        <div><span class="material-symbols-outlined">calendar_month</span> ${Math.max(0, calc.days).toLocaleString()} ${calc.anchor.wd ? "reading " : ""}day${calc.days === 1 ? "" : "s"} available</div>
        ${finishEarly ? `<div class="rp-calc-good"><span class="material-symbols-outlined">check_circle</span> ${oneADay ? `${calc.short ? "One" : `Fewer ${unit}s than days: one`} a day finishes ${rpFmtDate(calc.finishDate)}` : `At this pace you'd finish ${rpFmtDate(calc.finishDate)}`}</div>` : ""}
      </div>
    </div>
    ${calc.short ? `<div class="rp-split">
      <div class="rp-preview-title">Fewer chapters than days</div>
      <div class="rp-chip-row">
        ${rpChip("Split by verses", calc.verses, "rpSetSplit('verses')", "Finish on your date")}
        ${rpChip("Whole chapters", !calc.verses, "rpSetSplit('chapters')", "One a day, finish early")}
      </div>
    </div>` : ""}
    <div class="rp-preview">
      <div class="rp-preview-title">Sample days</div>
      <div class="rp-preview-row"><span>${calc.read ? "Next" : "Day 1"}</span> ${rpFmtReading(day1)}</div>
      ${day2.length ? `<div class="rp-preview-row"><span>${calc.read ? "Then" : "Day 2"}</span> ${rpFmtReading(day2)}</div>` : ""}
    </div>`;
}

function rpRefreshCalc() {
  const el = document.getElementById('rpCalc');
  const calc = rpCompute();
  if (el) el.innerHTML = rpCalcInner(calc);
  const hint = document.getElementById('rpHintReading');
  if (hint) hint.textContent = rpFmtReading(calc.day1);
  // keep the name placeholder fresh
  const nameInput = document.getElementById('rpNameInput');
  if (nameInput && !_rpState.name) nameInput.placeholder = rpDefaultName(calc);
}

function rpDefaultName(calc) {
  const s = _rpState;
  if (s.scope === "whole" && calc.days >= 350 && calc.days <= 380) return "Bible in a Year";
  if (s.scope === "nt") return "New Testament Journey";
  if (s.scope === "ot") return "Old Testament Journey";
  if (s.scope === "gospels") return "Through the Gospels";
  return `${rpScopeLabel()} Reading Plan`;
}

/* ---------- form input handlers ---------- */
function rpSetScope(v) { _rpState.scope = v; rpRenderForm(); }
function rpSetTimeframe(v) { _rpState.timeframe = v; rpRenderForm(); }
function rpSetSplit(v) { _rpState.split = v; rpRefreshCalc(); }
function rpSetOrder(v) { _rpState.order = v; rpRefreshCalc(); _rpSyncOrderChips(); }
function _rpSyncOrderChips() {
  document.querySelectorAll('#rpOrderChips .rp-chip').forEach((c, i) => {
    c.classList.toggle('active', _RP_ORDERS[i][0] === _rpState.order);
  });
}
function rpSetCustomMode(m) { _rpState.customMode = m; rpRenderForm(); }
function rpOnTypeInput(v) { _rpState.typeText = v; _rpState.refs = 2; rpRefreshCalc(); _rpUpdateTypeSummary(); }
function _rpUpdateTypeSummary() {
  const segs = rpSegments();
  const el = document.querySelector('#rpNewView .rp-subcard .rp-selection-summary');
  if (el) el.innerHTML = segs.length ? `Recognized: ${segs.map(rpSegLabel).join(", ")}` : `<span class="rp-muted">Type book names with optional chapter ranges, separated by commas.</span>`;
}
function rpOnCustomDate(v) { _rpState.customDate = v; rpRenderForm(); }
function rpOnNameInput(v) { _rpState.name = v; _rpState.nameEdited = true; }
function rpToggleReminder() {
  _rpState.reminderOn = !_rpState.reminderOn;
  // Ask now, during the tap: iPhone ignores a request made later, after saving.
  if (_rpState.reminderOn) rhemaAskNotificationPermission();
  rpRenderForm();
}
function rpOnReminderTime(v) { _rpState.reminderTime = v || "08:00"; }
function _rpTodayKeyLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

/* ---------- book picker ---------- */
let _rpPickerSel = null;
function openRpBookPicker() {
  _rpPickerSel = new Set(_rpState.browseBooks);
  document.getElementById('rpBookPickerOverlay')?.classList.remove('hidden');
  rpRenderQuickRow();
  rpRenderBookList();
  rpUpdatePickerCount();
}
function closeRpBookPicker() { document.getElementById('rpBookPickerOverlay')?.classList.add('hidden'); }
function rpRenderQuickRow() {
  const row = document.getElementById('rpQuickRow');
  if (!row) return;
  const quick = [
    ["All", "all"], ["Old Testament","ot"], ["New Testament","nt"],
    ["Gospels","gospels"], ["Torah","torah"], ["Clear","clear"]
  ];
  row.innerHTML = quick.map(([l,v]) => `<button class="rp-quick" onclick="rpQuickSelect('${v}')">${l}</button>`).join("");
}
function rpQuickSelect(kind) {
  if (kind === "clear") _rpPickerSel = new Set();
  else if (kind === "all") _rpPickerSel = new Set(RP_BOOKS.map(b => b.code));
  else if (kind === "ot") RP_BOOKS.filter(b => b.t==="OT").forEach(b => _rpPickerSel.add(b.code));
  else if (kind === "nt") RP_BOOKS.filter(b => b.t==="NT").forEach(b => _rpPickerSel.add(b.code));
  else if (kind === "gospels") RP_GOSPELS.forEach(c => _rpPickerSel.add(c));
  else if (kind === "torah") ["GEN","EXO","LEV","NUM","DEU"].forEach(c => _rpPickerSel.add(c));
  rpRenderBookList();
  rpUpdatePickerCount();
}
function rpRenderBookList(filter) {
  const list = document.getElementById('rpBookList');
  if (!list) return;
  const q = _rpNormName(filter || "");
  let html = "";
  let lastT = null;
  RP_BOOKS.forEach(b => {
    if (q && !_rpNormName(b.name).includes(q)) return;
    if (b.t !== lastT) {
      html += `<div class="rp-book-sep">${b.t === "OT" ? "Old Testament" : "New Testament"}</div>`;
      lastT = b.t;
    }
    const on = _rpPickerSel.has(b.code);
    html += `<button class="rp-book-row${on ? " selected" : ""}" onclick="rpToggleBook('${b.code}')">
      <span class="rp-book-check"><span class="material-symbols-outlined">${on ? "check_circle" : "radio_button_unchecked"}</span></span>
      <span class="rp-book-name">${b.name}</span>
      <span class="rp-book-ch">${b.ch} ch</span>
    </button>`;
  });
  list.innerHTML = html || `<div class="rp-muted" style="padding:18px;text-align:center">No books match.</div>`;
}
function rpFilterBooks(v) { rpRenderBookList(v); }
function rpToggleBook(code) {
  if (_rpPickerSel.has(code)) _rpPickerSel.delete(code); else _rpPickerSel.add(code);
  rpRenderBookList(document.getElementById('rpBookSearch')?.value || "");
  rpUpdatePickerCount();
}
function rpUpdatePickerCount() {
  const el = document.getElementById('rpPickerCount');
  if (!el) return;
  const codes = [..._rpPickerSel];
  const ch = codes.reduce((sum, c) => sum + (RP_BOOK_BY_CODE[c]?.ch || 0), 0);
  el.textContent = codes.length ? `${codes.length} book${codes.length>1?"s":""} · ${ch.toLocaleString()} chapters` : "Nothing selected";
}
function applyRpBookPicker() {
  _rpState.browseBooks = new Set(_rpPickerSel);
  closeRpBookPicker();
  rpRenderForm();
}

/* ---------- save / commit ---------- */
// One save at a time: a second tap while the first is still talking to Habit
// Builder used to make a second plan and a second habit.
async function rpSavePlan() {
  if (rpSavePlan._busy) return;
  rpSavePlan._busy = true;
  const btn = document.getElementById('rpSaveBtn');
  const label = btn?.innerHTML;
  if (btn) { btn.disabled = true; btn.classList.add('is-busy'); btn.innerHTML = '<span class="material-symbols-outlined rp-spin">progress_activity</span>Starting…'; }
  try { await _rpSavePlanNow(); }
  finally {
    rpSavePlan._busy = false;
    const b = document.getElementById('rpSaveBtn');
    if (b && b === btn && document.body.contains(b)) { b.disabled = false; b.classList.remove('is-busy'); b.innerHTML = label; }
  }
}
async function _rpSavePlanNow() {
  const calc = rpCompute();
  if (!calc.total) { _showStudyToast("Pick what to read first"); return; }
  if (!calc.perDay) { _showStudyToast(calc.days === null ? "Pick a date to finish by" : "Pick a deadline in the future"); return; }
  const s = _rpState;
  const name = (s.name || rpDefaultName(calc)).trim() || rpDefaultName(calc);
  const now = Date.now();
  const prevPlan = s.editingId ? rpLoadPlans().find(p => p.id === s.editingId) : null;
  const plan = {
    id: s.editingId || ("rp_" + now.toString(36) + Math.random().toString(36).slice(2, 6)),
    name,
    scope: s.scope,
    customMode: s.customMode,
    browseBooks: [...s.browseBooks],
    typeText: s.typeText,
    refs: s.refs,
    split: s.split,
    verses: calc.verses,
    timeframe: s.timeframe,
    customDate: s.customDate,
    order: s.order,
    reminderOn: s.reminderOn,
    reminderTime: s.reminderTime,
    scopeLabel: rpScopeLabel(),
    total: calc.total,
    perDay: calc.perDay,
    days: calc.days,
    ...(prevPlan?.ownHabit ? { ownHabit: true } : {}),
    startDate: prevPlan?.startDate || _rpTodayKeyLocal(),
    endDate: calc.end ? _rpKeyOf(calc.end) : "",
    targetDate: calc.end ? _rpKeyOf(calc.end) : "",
    habitId: s.committedHabitId || null,
    partners: [...(s.partners || [])],
    createdAt: now,
    updatedAt: now
  };

  const plans = rpLoadPlans();
  const existingIdx = plans.findIndex(p => p.id === plan.id);
  if (existingIdx >= 0) { plan.createdAt = plans[existingIdx].createdAt || now; plan.habitId = plans[existingIdx].habitId || plan.habitId; }
  // Progress: where today's reading comes from. A new plan (or one whose
  // books/order changed) starts fresh today; a new deadline keeps your place
  // and re-paces what's left; anything else (name, reminder) changes nothing.
  const prev = existingIdx >= 0 ? plans[existingIdx] : null;
  if (!calc.plan) {
    if (prev && (prev.read || 0) > 0 && !confirm("Changing what you read starts this plan over from today. Continue?")) return;
    Object.assign(plan, { startDate: _rpTodayKeyLocal(), mixHint: calc.verses ? 1 : calc.perDay, mixDays: calc.verses ? 0 : calc.anchor.days || 0, read: 0, log: {}, history: [], session: null,
      anchor: calc.anchor });
  } else {
    // calc.plan is the saved plan, already paced again if its date changed.
    const { name: _n, split, timeframe, customDate, reminderOn, reminderTime, scopeLabel, partners, habitId, updatedAt } = plan;
    Object.assign(plan, calc.plan, { name, split, timeframe, customDate, reminderOn, reminderTime, scopeLabel, partners, habitId, updatedAt });
  }

  // Signed in: every plan lives on Habit Builder too (streak, friends,
  // reminders, the quiz after each day).
  if (window.Auth?.getCurrentUser?.()?.uid) {
    const habitId = await rpCommitToHabit(plan, { partnersTouched: s.partnersTouched || !plan.habitId });
    if (habitId) plan.habitId = habitId;
    if (prev?.reminderOn && !plan.reminderOn) _rpStopReminder(plan);
  }

  if (existingIdx >= 0) plans[existingIdx] = plan; else plans.push(plan);
  rpPersistPlans(plans);
  // A newly made plan becomes the one you're reading.
  if (existingIdx < 0 || !rpActivePlan()) rpSetActivePlan(plan.id, true);

  _rpState = _rpFreshState();
  rpRenderForm();
  rpRenderSaved();
  setReadingPlanTab(rpActivePlan()?.id === plan.id ? 'today' : 'saved');
  _rpRefreshSurfaces();
  const verb = existingIdx >= 0 ? "Plan updated" : "Plan started";
  _showStudyToast(plan.habitId
    ? (plan.partners.length ? `${verb} · ${plan.partners.length} friend${plan.partners.length > 1 ? "s" : ""} will be notified` : `${verb} · tracking in Habit Builder`)
    : verb);
}

async function rpCommitToHabit(plan, opts = {}) {
  if (!plan.anchor) _rpNormalizePlan(plan);
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (!uid) { _showStudyToast("Sign in to add it to Habit Builder"); return null; }
  const endDateObj = plan.endDate ? _rpStartOfDay(plan.endDate + "T00:00:00") : null;
  const desc = `${plan.scopeLabel} · ${plan.total.toLocaleString()} ${_rpUnit(plan)} · ~${_rpPaceText(plan.anchor, _rpPlanFlat(plan)).replace("~", "")}/day · ${rpOrderLabel(plan.order)} · finish by ${rpFmtDate(endDateObj)}`;
  let habitId = plan.habitId || null;
  // A habit the plan was added to stays the way its owner made it.
  const own = habitId && plan.ownHabit ? _habitItems.find(h => h.id === habitId) : null;
  if (habitId && plan.ownHabit && !own && _habitsLoaded) { habitId = null; delete plan.ownHabit; }   // deleted in Habit Builder
  try {
    if (own) {
      if (opts.partnersTouched) await window.Habits?.update?.(uid, habitId, { name: own.name, description: own.description, icon: own.icon, color: own.color, accountabilityUids: plan.partners || [] });
    } else if (habitId && !plan.ownHabit) {
      // Partners: the plan's tagged friends when they were changed here;
      // otherwise leave the habit's partners (maybe set in Habit Builder) alone.
      const ok = await window.Habits?.update?.(uid, habitId, {
        name: plan.name, description: desc, icon: "auto_stories", color: "#0d9488",   // its days stay as set in Habit Builder
        ...(opts.partnersTouched ? { accountabilityUids: plan.partners || [] } : {})
      });
      if (ok === false) habitId = null; // deleted in Habit Builder: make a new one
    }
    if (!habitId) {
      habitId = await window.Habits?.create?.(uid, {
        name: plan.name, description: desc, scheduleType: plan.anchor.wd ? "days" : "daily", scheduleDays: plan.anchor.wd || [], icon: "auto_stories", color: "#0d9488",
        id: plan.id, accountabilityUids: plan.partners || []
      }) || null;
    }
  } catch (e) { console.warn("reading plan habit commit failed", e); _showStudyToast("Could not reach Habit Builder"); return null; }
  if (!habitId) return null;

  // Each day's reading goes into the habit's note calendar (the reminder and
  // the quiz after each day read it from there).
  const reminderOn = !!(plan.reminderOn && plan.reminderTime);
  const ok = await _rpSeedHabitCalendar(plan, uid, habitId);
  if (!ok) _showStudyToast("Couldn't add the daily readings to your habit calendar");

  // Daily reminder at the chosen time.
  if (reminderOn) {
    await rpRegisterReminder(uid, habitId, plan);
  }
  return habitId;
}

// "19:00" as "7:00 PM", whatever clock the phone uses.
function _rpClock(t) {
  const [h, m] = String(t).split(":").map(Number);
  return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
// The plan's daily reminder lives on its habit: turn it off there.
function _rpStopReminder(plan) {
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (uid && plan.habitId) Promise.resolve(window.HabitReminders?.clear?.(uid, plan.habitId)).catch(e => console.warn("reading plan reminder not cleared", e));
}
function _rpReminderDays(plan) { return plan.anchor?.wd ? "days:" + plan.anchor.wd.join() : "daily"; }
async function rpRegisterReminder(uid, habitId, plan) {
  try {
    if (typeof Notification === "undefined") { _showStudyToast("Reminders aren't supported on this device"); return; }
    let permission = Notification.permission;
    if (permission !== "granted") {
      try { permission = await Notification.requestPermission(); } catch { permission = "denied"; }
    }
    if (permission !== "granted") { _showStudyToast("Allow notifications to get reading reminders"); return; }
    try { await window.FCM?.registerToken?.(uid); } catch {}
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const ok = await window.HabitReminders?.save?.(uid, habitId, plan.name, {
      enabled: true, frequency: _rpReminderDays(plan), times: [plan.reminderTime], timezone, kind: "reading-plan"
    });
    if (ok) _showStudyToast(`${plan.anchor?.wd ? "R" : "Daily r"}eminder set for ${_rpClock(plan.reminderTime)}`);
  } catch (e) { console.warn("reading plan reminder failed", e); }
}

/* ---------- saved plans ---------- */
function rpLoadPlans() {
  try { return JSON.parse(localStorage.getItem(RP_PLANS_KEY) || "[]"); } catch { return []; }
}
// Saving stamps each changed plan with a new revision (_rev) and remembers
// deleted plans, so the cloud copy can follow (see _rpCloudFlush).
function rpPersistPlans(plans) {
  let prev = [];
  try { prev = JSON.parse(localStorage.getItem(RP_PLANS_KEY) || "[]"); } catch {}
  const prevById = new Map(prev.map(p => [p.id, p]));
  const bare = x => { const { _rev, ...rest } = x || {}; return JSON.stringify(rest); };
  const now = Date.now();
  const dirty = new Set();
  plans.forEach(p => {
    const old = prevById.get(p.id);
    if (!old || bare(old) !== bare(p)) { p._rev = Math.max(now, (old?._rev || 0) + 1); dirty.add(p.id); }
    else if (!p._rev && old._rev) p._rev = old._rev;
  });
  const ids = new Set(plans.map(p => p.id));
  const dead = _rpTombstones();
  prev.forEach(p => { if (!ids.has(p.id)) { dead[p.id] = now; dirty.add(p.id); } });
  if (dirty.size) _rpSaveTombstones(dead);
  try { localStorage.setItem(RP_PLANS_KEY, JSON.stringify(plans)); } catch {}
  if (dirty.size) { _rpCloudQueue(dirty); tfShareSoon(); }
}

/* Cloud sync for reading plans: the same plans (and progress) on every device
   you sign in on. Each plan is one doc in users/{uid}/readingPlans; the
   newer revision wins, deleted plans stay deleted, and plans made before
   signing in are uploaded once you do. */
const RP_DEAD_KEY = "rp_deleted_v1";
const RP_ACTIVE_REV_KEY = "rp_active_rev_v1";
function _rpTombstones() { try { return JSON.parse(localStorage.getItem(RP_DEAD_KEY) || "{}") || {}; } catch { return {}; } }
function _rpSaveTombstones(t) { try { localStorage.setItem(RP_DEAD_KEY, JSON.stringify(t)); } catch {} }
function _rpActiveRev() { try { return Number(localStorage.getItem(RP_ACTIVE_REV_KEY) || 0); } catch { return 0; } }
let _rpCloudTimer = 0;
const _rpCloudDirty = new Set();
function _rpCloudQueue(ids) {
  ids.forEach(i => _rpCloudDirty.add(i));
  clearTimeout(_rpCloudTimer);
  _rpCloudTimer = setTimeout(_rpCloudFlush, 1200);
}
async function _rpCloudFlush() {
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (!uid || !window.Auth?.saveReadingPlanDoc) return; // stays dirty; the next sign-in sync uploads it
  const ids = [..._rpCloudDirty];
  _rpCloudDirty.clear();
  const plans = rpLoadPlans();
  const dead = _rpTombstones();
  for (const id of ids) {
    let ok = true;
    if (id === "_active") ok = await window.Auth.saveReadingPlanDoc(uid, "_active", { activeId: _rpActiveId(), rev: _rpActiveRev() || Date.now() });
    else {
      const p = plans.find(x => x.id === id);
      if (p) ok = await window.Auth.saveReadingPlanDoc(uid, id, { data: JSON.stringify(p), rev: p._rev || p.updatedAt || 1 });
      else if (dead[id]) ok = await window.Auth.saveReadingPlanDoc(uid, id, { deleted: true, rev: dead[id] });
    }
    if (!ok) _rpCloudDirty.add(id);
  }
}
let _rpCloudUnsub = null;
function _rpStartCloudSync() {
  _rpCloudUnsub?.(); _rpCloudUnsub = null;
  if (window.RHEMA_MV_SLOT) return;
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (!uid || !window.Auth?.listenReadingPlans) return;
  // Plans on this device that belong to a different account stay with that
  // account (they're already in its cloud); plans made while signed out are
  // adopted by whoever signs in.
  try {
    const owner = localStorage.getItem("rp_sync_uid");
    if (owner && owner !== uid) {
      [RP_PLANS_KEY, RP_ACTIVE_KEY, RP_DEAD_KEY, RP_ACTIVE_REV_KEY].forEach(k => localStorage.removeItem(k));
      _rpCloudDirty.clear();
    }
    localStorage.setItem("rp_sync_uid", uid);
  } catch {}
  _rpCloudUnsub = window.Auth.listenReadingPlans(uid, cloud => {
    try { _rpMergeCloud(cloud); } catch (e) { console.warn("reading plan sync", e); }
  });
}

function _rpMergeCloud(cloud) {
  let local = [];
  try { local = JSON.parse(localStorage.getItem(RP_PLANS_KEY) || "[]"); } catch {}
  const byId = new Map(local.map(p => [p.id, p]));
  const dead = _rpTombstones();
  const rev = p => p?._rev || p?.updatedAt || 1;
  const push = new Set();
  let changed = false;
  for (const [id, c] of Object.entries(cloud || {})) {
    if (id === "_active") continue;
    const mine = byId.get(id);
    const crev = Number(c.rev || 0);
    if (c.deleted) {
      if (mine && rev(mine) <= crev) { byId.delete(id); changed = true; }
      else if (mine) push.add(id);
      if (!(dead[id] >= crev)) dead[id] = crev;
      continue;
    }
    let cp = null;
    try { cp = JSON.parse(c.data || "null"); } catch {}
    if (!cp || !cp.id) continue;
    if (dead[id] && dead[id] >= crev) { push.add(id); continue; } // deleted here after that version
    if (!mine || crev > rev(mine)) { cp._rev = crev; byId.set(id, cp); changed = true; }
    else if (rev(mine) > crev) push.add(id);
  }
  // Plans and deletions the cloud hasn't seen yet (e.g. made before signing in).
  for (const p of byId.values()) if (!cloud?.[p.id]) push.add(p.id);
  for (const id of Object.keys(dead)) if (!cloud?.[id] && !byId.has(id)) push.add(id);
  if (changed) { try { localStorage.setItem(RP_PLANS_KEY, JSON.stringify([...byId.values()])); } catch {} }
  _rpSaveTombstones(dead);
  const ca = cloud?._active;
  if (ca && Number(ca.rev || 0) > _rpActiveRev()) {
    if (!ca.activeId || byId.has(ca.activeId)) {
      try {
        ca.activeId ? localStorage.setItem(RP_ACTIVE_KEY, ca.activeId) : localStorage.removeItem(RP_ACTIVE_KEY);
        localStorage.setItem(RP_ACTIVE_REV_KEY, String(ca.rev));
      } catch {}
      changed = true;
    }
  } else if (_rpActiveId() && _rpActiveRev() >= Number(ca?.rev || 0) && (!ca || ca.activeId !== _rpActiveId())) {
    if (!_rpActiveRev()) { try { localStorage.setItem(RP_ACTIVE_REV_KEY, String(Date.now())); } catch {} }
    push.add("_active");
  }
  if (changed) _rpRefreshSurfaces();
  if (push.size) _rpCloudQueue(push);
  tfShareSoon(4000);                                             // where friends see you
}
function rpRenderSaved() {
  const host = document.getElementById('rpSavedView');
  if (!host) return;
  const plans = rpLoadPlans().map(_rpNormalizePlan).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  if (!plans.length) {
    host.innerHTML = _rpHero("Your plans", "None yet") + `<div class="rp-sheet"><div class="rp-empty"><span class="material-symbols-outlined">bookmarks</span><p>No saved plans yet.</p><button class="rp-btn rp-btn-primary" onclick="rpNewPlan()">Create a plan</button></div></div>`;
    return;
  }
  const activeId = _rpActiveId();
  host.innerHTML = _rpHero("Your plans", `${plans.length} saved`) + `<div class="rp-sheet">` + plans.map(p => {
    const st = _rpPlanStatus(p);
    const art = st.done ? "summit" : _rptLandOf(st.next.chapters[0].code);
    const pct = st.total ? Math.round(st.read / st.total * 100) : 0;
    const isActive = p.id === activeId;
    return `<div class="rp-saved-card${isActive ? ' is-current' : ''}">
      <div class="rp-saved-art"><img src="${_rptSrc(art)}" alt="" class="a-${art}"></div>
      <div class="rp-saved-top">
        <strong>${(p.name||"Reading plan").replace(/</g,"&lt;")}</strong>
        ${isActive ? `<span class="rp-badge rp-badge-current"><span class="material-symbols-outlined">bookmark</span> Current</span>` : ""}
        ${p.habitId ? `<span class="rp-badge"><span class="material-symbols-outlined">task_alt</span> Habit</span>` : ""}
      </div>
      <div class="rp-saved-sub">${p.scopeLabel || ""}</div>
      <div class="rp-saved-progress"><span style="width:${pct}%"></span></div>
      <div class="rp-saved-stats">
        <span><strong>${pct}%</strong> read</span>
        <span><strong>${st.pace}</strong>/day</span>
        <span>${(st.total||0).toLocaleString()} ${p.verses ? "verses" : "ch"}</span>
        <span>by ${rpFmtDate(st.finish)}</span>
        <span>${rpOrderLabel(p.order)}</span>
      </div>
      <div class="rp-saved-actions">
        ${isActive
          ? `<button onclick="setReadingPlanTab('today')"><span class="material-symbols-outlined">today</span>Today</button>`
          : `<button onclick="rpSetActivePlan('${p.id}')"><span class="material-symbols-outlined">bookmark_add</span>Make current</button>`}
        <button onclick="rpViewPlan('${p.id}')"><span class="material-symbols-outlined">calendar_month</span>Schedule</button>
        <button onclick="openRpTrail('${p.id}')"><span class="material-symbols-outlined">map</span>Trail</button>
        <button onclick="rpEditPlan('${p.id}')"><span class="material-symbols-outlined">edit</span>Edit</button>
        ${p.habitId ? "" : `<button onclick="rpCommitSaved('${p.id}')"><span class="material-symbols-outlined">add_task</span>Add habit</button>`}
        <button class="rp-del" onclick="rpDeletePlan('${p.id}')" aria-label="Delete ${_rpEsc(p.name || "plan")}"><span class="material-symbols-outlined">delete</span>Delete</button>
      </div>
    </div>`;
  }).join("") + `<button class="rp-btn rp-btn-primary rp-next" onclick="rpNewPlan()"><span class="material-symbols-outlined">add</span>New plan</button></div>`;
  _rptWave(host.querySelector('.rp-hero-flag'));
}
function rpEditPlan(id, step) {
  const plan = rpLoadPlans().find(p => p.id === id);
  if (!plan) return;
  _rpState = _rpFreshState();
  Object.assign(_rpState, {
    scope: plan.scope, customMode: plan.customMode || "browse",
    browseBooks: new Set(plan.browseBooks || []), typeText: plan.typeText || "", refs: plan.refs || 1, split: plan.split || "",
    timeframe: plan.timeframe, customDate: plan.customDate || "",
    order: plan.order, reminderOn: !!plan.reminderOn, reminderTime: plan.reminderTime || "08:00",
    name: plan.name, nameEdited: true,
    step: step || 1, editingId: plan.id, committedHabitId: plan.habitId || null
  });
  const onHabit = plan.habitId ? (_habitItems.find(h => h.id === plan.habitId)?.accountabilityUids || null) : null;
  _rpState.partners = new Set(onHabit || plan.partners || []);
  _rpState.partnersTouched = false;
  closeRpTrail(true);
  setReadingPlanTab('new');
}
// The bell on the Today screen: straight to the plan's reminder.
function rpEditReminder(id) {
  rpEditPlan(id, 3);
  document.getElementById('rpReminderStep')?.scrollIntoView({ block: 'center' });
}
// The full day-by-day schedule of a plan: every date with its reading, a check
// on the days already read, and today's / the next reading highlighted. The next
// unread day starts the guided reading; any other day opens in the reader.
function rpViewPlan(id, at) {
  const plan = _rpNormalizePlan(rpGetPlan(id));
  if (!plan) return;
  const overlay = document.getElementById('rpViewOverlay');
  const nameEl = document.getElementById('rpViewName');
  const subEl = document.getElementById('rpViewSub');
  const metaEl = document.getElementById('rpViewMeta');
  const listEl = document.getElementById('rpViewList');
  if (!overlay || !listEl) return;
  const st = _rpPlanStatus(plan);
  const rows = _rpScheduleRows(plan, st);

  if (nameEl) nameEl.textContent = plan.name || "Reading plan";
  if (subEl) subEl.textContent = plan.scopeLabel || "";
  if (metaEl) {
    const pct = st.total ? Math.round(st.read / st.total * 100) : 0;
    metaEl.innerHTML =
      `<span><span class="material-symbols-outlined">menu_book</span>${(st.total || 0).toLocaleString()} ${_rpUnit(plan)}</span>` +
      `<span><span class="material-symbols-outlined">done_all</span>${pct}% read</span>` +
      `<span><span class="material-symbols-outlined">bolt</span>${st.pace}/day</span>` +
      `<span><span class="material-symbols-outlined">flag</span>by ${rpFmtDate(st.finish)}</span>` +
      `<span><span class="material-symbols-outlined">sort</span>${rpOrderLabel(plan.order)}</span>`;
  }
  const todayKey = _rpTodayKeyLocal();
  listEl.innerHTML = rows.length
    ? rows.map((row, i) => {
        const isToday = row.date === todayKey;
        const isNext = st.next && row.start === st.next.start;
        const d = _rpStartOfDay(row.date + "T00:00:00");
        const dateLabel = row.sofar ? "Read so far" : d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
        const state = row.done ? ' is-done' : (row.date < todayKey ? ' is-missed' : '');
        return `<button type="button" class="rp-view-row${isToday ? ' is-today' : ''}${isNext ? ' is-next' : ''}${state}" data-from="${row.start}" data-to="${row.end}" onclick="rpOpenScheduleRow('${plan.id}', ${row.start}, ${isNext ? 1 : 0})">
          <span class="rp-view-daynum">${row.done ? '<span class="material-symbols-outlined">check</span>' : i + 1}</span>
          <span class="rp-view-body">
            <span class="rp-view-date">${dateLabel}${isToday ? ' &middot; Today' : ''}${isNext && !isToday ? (row.date < todayKey ? ' &middot; Catch up' : ' &middot; Up next') : ''}</span>
            <span class="rp-view-ref">${(row.reading || '').replace(/</g, "&lt;")}</span>
          </span>
          ${isNext ? '<span class="material-symbols-outlined rp-view-go">play_circle</span>' : ''}
        </button>`;
      }).join("")
    : `<div class="rp-empty"><span class="material-symbols-outlined">error</span><p>Couldn't rebuild this plan's schedule. Try editing it to refresh.</p></div>`;

  overlay.classList.remove('hidden');
  const rowAt = at === undefined ? null : [...listEl.children].find(r => at >= +r.dataset.from && at < +r.dataset.to);
  rowAt?.classList.add('is-picked');
  requestAnimationFrame(() => (rowAt || listEl.querySelector('.is-next, .is-today'))?.scrollIntoView({ block: 'center' }));
}
function closeRpPlanView() {
  document.getElementById('rpViewOverlay')?.classList.add('hidden');
}
function rpCancelEdit() { _rpState = _rpFreshState(); setReadingPlanTab('today'); }
async function rpCommitSaved(id) {
  if (rpCommitSaved._busy) return;
  rpCommitSaved._busy = true;
  try { await _rpCommitSavedNow(id); } finally { rpCommitSaved._busy = false; }
}
async function _rpCommitSavedNow(id) {
  const plans = rpLoadPlans();
  const plan = plans.find(p => p.id === id);
  if (!plan) return;
  const habitId = await rpCommitToHabit(plan, { partnersTouched: true });
  if (habitId) { plan.habitId = habitId; plan.updatedAt = Date.now(); rpPersistPlans(plans); rpRenderSaved(); _rpRefreshSurfaces(); }
}
async function rpDeletePlan(id) {
  const plans = rpLoadPlans();
  const plan = plans.find(p => p.id === id);
  if (!plan) return;
  if (!confirm(`Delete "${plan.name || "Reading plan"}"?\n\nIts schedule and progress will be gone for good.${plan.habitId ? " Its habit and streak stay in Habit Builder." : ""}`)) return;
  if (plan.reminderOn) _rpStopReminder(plan);
  if (_rpState?.editingId === id) _rpState = _rpFreshState();
  closeRpTrail(true);
  closeRpPlanView();
  rpPersistPlans(plans.filter(p => p.id !== id));
  if (_rpActiveId() === id) rpSetActivePlan(null, true);
  rpRenderSaved();
  setReadingPlanTab('saved');
  _rpRefreshSurfaces();
  _showStudyToast("Plan deleted");
}

/* ---------- progress, current plan, guided reading ----------
   A plan's chapters (or verses, plan.verses) come in a fixed order
   (_rpPlanFlat). Progress is `read`: how many of them are done, always whole days. `anchor` says how they map to
   dates (see _rpDayStart). Spreading the rest out (or a new deadline) re-anchors at today from where you are. */
function rpGetPlan(id) { return rpLoadPlans().find(p => p.id === id) || null; }
function _rpActiveId() { try { return localStorage.getItem(RP_ACTIVE_KEY) || ""; } catch { return ""; } }
function rpActivePlan() {
  const id = _rpActiveId();
  const p = id ? rpGetPlan(id) : null;
  return p ? _rpNormalizePlan(p) : null;
}
function rpSetActivePlan(id, silent) {
  try { id ? localStorage.setItem(RP_ACTIVE_KEY, id) : localStorage.removeItem(RP_ACTIVE_KEY); localStorage.setItem(RP_ACTIVE_REV_KEY, String(Date.now())); } catch {}
  _rpCloudQueue(["_active"]);
  if (silent) return;
  rpRenderSaved();
  setReadingPlanTab('today');
  _rpRefreshSurfaces();
  _showStudyToast("This is now your current plan");
}
function _rpWritePlan(plan) {
  const plans = rpLoadPlans();
  const i = plans.findIndex(p => p.id === plan.id);
  if (i < 0) return;
  plans[i] = plan;
  rpPersistPlans(plans);
}
function _rpKeyOf(d) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
function _rpAddDays(key, n) { const d = _rpStartOfDay(key + "T00:00:00"); d.setDate(d.getDate() + n); return _rpKeyOf(d); }
function _rpDayDiff(a, b) { return Math.round((_rpStartOfDay(b + "T00:00:00") - _rpStartOfDay(a + "T00:00:00")) / 86400000); }
function _rpWeekday(key) { return _rpStartOfDay(key + "T00:00:00").toLocaleDateString(undefined, { weekday: "long" }); }
function _rpEsc(t) { return String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

const _rpFlatCache = new Map();
function _rpPlanFlat(plan) {
  const key = JSON.stringify([plan.scope, plan.customMode, plan.browseBooks, plan.typeText, plan.order, plan.mixHint || plan.perDay, plan.mixDays || 0, plan.refs || 1, !!plan.verses]);
  let flat = _rpFlatCache.get(key);
  if (!flat) {
    flat = rpFlatChapters(rpSegments(rpCfgFromPlan(plan)), plan.order, plan.mixHint || plan.perDay, plan.mixDays);
    if (plan.verses) flat = _rpVerseFlat(flat);
    _rpFlatCache.set(key, flat);
  }
  return flat;
}
// Plans saved before progress tracking get an anchor at their start date and
// are assumed to be on pace up to today (they had no way to mark days read).
function _rpNormalizePlan(p) {
  if (!p) return p;
  if (p.anchor) { _rpFixFutureLog(p); return p; }
  const today = _rpTodayKeyLocal();
  const P = Math.max(1, p.perDay || 1);
  const start = p.startDate && p.startDate <= today ? p.startDate : today;
  p.mixHint = p.mixHint || P;
  p.anchor = { date: start, idx: 0, perDay: P };
  p.read = Math.min(_rpPlanFlat(p).length, Math.max(0, _rpDayDiff(start, today)) * P);
  p.log = p.log || {};
  p.session = null;
  _rpWritePlan(p);
  return p;
}
function _rpPlanStatus(plan) {
  const flat = _rpPlanFlat(plan);
  const total = flat.length;
  const a = plan.anchor;
  const P = Math.max(1, a.perDay || 1);
  const today = _rpTodayKeyLocal();
  const tj = _rpDaysBefore(a, today);
  const read = Math.min(Math.max(plan.read || 0, 0), total);
  const dueBefore = _rpDayStart(a, flat, tj);
  const dueToday = _rpDayStart(a, flat, a.wd ? _rpDaysBefore(a, _rpAddDays(today, 1)) : tj + 1);
  const behind = Math.max(0, dueBefore - read);
  let next = null;
  if (read < total) {
    const j = _rpDayOf(a, flat, read);
    const end = Math.min(total, Math.max(read + 1, _rpDayStart(a, flat, j + 1)));
    next = { j, start: read, end, date: _rpDateAt(a, j), chapters: flat.slice(read, end) };
  }
  const count = _rpDayCount(a, total);
  const finish = _rpStartOfDay(_rpDateAt(a, Math.max(0, count - 1)) + "T00:00:00");
  return {
    flat, total, P, pace: _rpPaceText(a, flat), today, read, finish, next,
    done: read >= total,
    todayDone: read >= dueToday,
    rest: !_rpReadsOn(a.wd, today) && !plan.log?.[today],        // no reading today, and none done anyway
    behind, behindDays: behind ? Math.min(tj, count) - next.j : 0,
    dayNum: Math.max(1, _rpDayDiff(plan.startDate || a.date, today) + 1)
  };
}
// Where the rest of the plan can start again: tomorrow once today's reading is
// done, else today (its first reading day from there on).
function _rpRestart(plan, st = _rpPlanStatus(plan)) { return st.todayDone && !st.rest ? _rpAddDays(st.today, 1) : st.today; }
// Re-pace what's left from today so it finishes by endKey (or, if that date has
// passed, keep the pace and move the finish date out). byVerses also turns a
// plan of whole chapters into one split by verses, at the same place. `wd`: the
// weekdays to read on, when they changed.
function _rpReanchor(plan, endKey, byVerses, wd = plan.anchor?.wd) {
  if (plan.anchor) _rpBackfillHistory(plan);
  const start = plan.anchor ? _rpRestart(plan) : _rpTodayKeyLocal();
  if (byVerses && !plan.verses) {
    const verseAt = [0];
    _rpPlanFlat(plan).forEach((c, i) => verseAt.push(verseAt[i] + _rpChapterVerses(c.code, c.ch).length));
    const at = i => verseAt[Math.min(i || 0, verseAt.length - 1)];
    plan.mixHint = plan.mixHint || plan.perDay;
    plan.read = at(plan.read);
    plan.history = (plan.history || []).map(h => ({ ...h, start: at(h.start), end: at(h.end), ...(h.cuts ? { cuts: h.cuts.map(at) } : {}) }));
    plan.verses = true;
    plan.total = at(Infinity);
  }
  const total = _rpPlanFlat(plan).length;
  const read = Math.min(plan.read || 0, total);
  const daysLeft = endKey ? _rpDaysIn(start, endKey, wd) : 0;
  const pace = Math.max(1, plan.anchor?.perDay || plan.perDay || 1);
  plan.anchor = daysLeft > 0 ? _rpAnchor(start, read, total, daysLeft, wd)
    : plan.verses ? _rpAnchor(start, read, total, Math.ceil((total - read) / pace), wd)
    : _rpOnDays({ date: start, idx: read, perDay: pace }, wd);
  plan.perDay = plan.anchor.perDay;
  plan.days = Math.max(1, _rpDayCount(plan.anchor, total));
  if (!(daysLeft > 0)) plan.endDate = _rpDateAt(plan.anchor, plan.days - 1);
  plan.session = null;
}
function _rpScheduleRows(plan, st) {
  st = st || _rpPlanStatus(plan);
  // Days already read, as they were read (a day you read ahead shows
  // everything you read that day), then the schedule from the anchor on.
  const hist = (Array.isArray(plan.history) ? plan.history : [])
    .filter(h => h.end > h.start && h.start < st.total)
    .map(h => ({ date: h.date, start: h.start, end: Math.min(st.total, h.end), reading: rpFmtReading(st.flat.slice(h.start, Math.min(st.total, h.end))), done: true, ...(h.sofar ? { sofar: true } : {}) }));
  const covered = i => hist.some(h => i >= h.start && i < h.end);
  const histDates = new Set(hist.map(h => h.date));
  const rows = [];
  for (let start = plan.anchor.idx, j = 0, end; start < st.total; start = end, j++) {
    end = _rpDayStart(plan.anchor, st.flat, j + 1);
    const date = _rpDateAt(plan.anchor, j);
    const done = end <= st.read;
    if (done && (histDates.has(date) || covered(start))) continue;
    rows.push({ date, start, end, reading: rpFmtReading(st.flat.slice(start, end)), done });
  }
  return [...hist, ...rows].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.start - b.start));
}
// Record what was read on a day (a second reading the same day extends it).
function _rpLogDay(plan, date, start, end) {
  const h = plan.history = Array.isArray(plan.history) ? plan.history : [];
  const cur = h.find(x => x.date === date);
  if (cur) {
    if (start === cur.end) cur.cuts = [...(cur.cuts || []), start]; // where one reading ended and the next began
    cur.start = Math.min(cur.start, start); cur.end = Math.max(cur.end, end);
  }
  else h.push({ date, start, end });
  h.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.start - b.start));
  if (h.length > 1300) h.splice(0, h.length - 1300);
  plan.log = { ...(plan.log || {}), [date]: true };
}
function _rpTodayHistory(plan) {
  const today = _rpTodayKeyLocal();
  return (plan.history || []).find(h => h.date === today) || null;
}
// Reading ahead counts as today: today keeps today's date and lists all you
// read, and the rest of the plan starts again tomorrow at the same pace, so
// every later day moves up and the plan finishes sooner.
// Before re-pacing, keep the days already read in the schedule's history.
function _rpBackfillHistory(plan) {
  const today = _rpTodayKeyLocal();
  try {
    _rpScheduleRows(plan).filter(r => r.done && r.date <= today).forEach(r => {
      if (!(plan.history || []).some(h => h.date === r.date)) _rpLogDay(plan, r.date, r.start, r.end);
    });
  } catch {}
}
function _rpPullForward(plan) {
  _rpBackfillHistory(plan);
  const today = _rpTodayKeyLocal(), tomorrow = _rpAddDays(today, 1);
  const flat = _rpPlanFlat(plan), total = flat.length;
  const read = Math.min(plan.read || 0, total);
  const a = plan.anchor, left = Math.max(0, total - read);
  const daysLeft = a.days && left ? a.days - _rpDayOf(a, flat, read) : 0;
  plan.anchor = daysLeft > 0 ? _rpAnchor(tomorrow, read, total, daysLeft, a.wd) : _rpOnDays({ date: tomorrow, idx: read, perDay: Math.max(1, a.perDay || 1) }, a.wd);
  plan.perDay = plan.anchor.perDay;
  plan.days = Math.max(1, _rpDayCount(plan.anchor, total));
  plan.endDate = left ? _rpDateAt(plan.anchor, plan.days - 1) : today;
  plan.session = null;
}
// Plans read ahead before this worked that way have days marked done on
// future dates. Fold them into today, pull the schedule forward, and fix the
// habit calendar (those future days go back to open).
function _rpFixFutureLog(plan) {
  const today = _rpTodayKeyLocal();
  const future = Object.keys(plan.log || {}).filter(d => d > today && plan.log[d]).sort();
  if (!future.length) { if (plan.habitFix?.length) setTimeout(() => _rpSyncAheadHabit(plan.id), 0); return; }
  const last = future[future.length - 1];
  const rows = _rpScheduleRows(plan).filter(r => r.done && r.date >= today && r.date <= last);
  if (rows.length) _rpLogDay(plan, today, Math.min(...rows.map(r => r.start)), Math.max(...rows.map(r => r.end)));
  future.forEach(d => { delete plan.log[d]; });
  plan.log[today] = true;
  if (Array.isArray(plan.history)) plan.history = plan.history.filter(h => h.date <= today);
  _rpPullForward(plan);
  plan.habitFix = [...new Set([...(plan.habitFix || []), ...future])];
  _rpWritePlan(plan);
  setTimeout(() => _rpSyncAheadHabit(plan.id), 0);
}
// Habit Builder after reading ahead: today checked with everything read
// today; future days that had been checked go back to open; the calendar
// notes for the coming days follow the new schedule.
let _rpAheadSyncing = false;
async function _rpSyncAheadHabit(planId) {
  if (_rpAheadSyncing) return;
  const plan = rpGetPlan(planId);
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (!plan || !plan.habitId || !uid || !window.Habits?.setEntry) return;
  _rpAheadSyncing = true;
  try {
    const today = _rpTodayKeyLocal();
    const h = _rpTodayHistory(plan);
    if (h) {
      const note = `📖 ${rpFmtReading(_rpPlanFlat(plan).slice(h.start, h.end))}`;
      await window.Habits.setEntry(uid, plan.habitId, { date: today, status: "success", comment: note, source: "reading-plan", notify: false });
      const habit = _habitItems.find(x => x.id === plan.habitId);
      if (habit) habit.entries = { ...(habit.entries || {}), [today]: { ...(habit.entries?.[today] || {}), date: today, status: "success", comment: note } };
    }
    for (const d of plan.habitFix || []) {
      if (d <= today) continue;
      await window.Habits.setEntry(uid, plan.habitId, { date: d, status: "open", comment: "", source: "reading-plan", notify: false });
      const habit = _habitItems.find(x => x.id === plan.habitId);
      if (habit?.entries?.[d]) habit.entries[d] = { ...habit.entries[d], status: "open" };
    }
    await _rpSeedHabitCalendar(plan, uid, plan.habitId);
    const fresh = rpGetPlan(planId);
    if (fresh) { delete fresh.habitFix; fresh.calendarSeeded = true; _rpWritePlan(fresh); }
  } catch (e) { console.warn("read-ahead habit sync failed", e); }
  finally { _rpAheadSyncing = false; }
}
// What someone wrote on a habit day themselves, without the plan's own line.
function _rpOwnNote(comment) { return String(comment || "").split("📖")[0].trim(); }
// Today onward into the habit's note calendar (days already done keep their check).
async function _rpSeedHabitCalendar(plan, uid, habitId) {
  try {
    const today = _rpTodayKeyLocal(), mine = plan.ownHabit && _habitItems.find(h => h.id === habitId)?.entries;
    const entries = _rpScheduleRows(plan).filter(r => r.date >= today && !r.done && !_rpOwnNote(mine?.[r.date]?.comment))
      .map(r => ({ date: r.date, status: "open", comment: `📖 ${r.reading}` }));
    plan.calendarSeeded = true;
    return !!(await window.Habits?.setEntriesBulk?.(uid, habitId, entries, { pruneFrom: today }));
  } catch (e) { console.warn("reading plan calendar sync failed", e); return false; }
}
// One day's reading as the parts you read in a row: Genesis 1–3, then Joshua
// 5–6. first/last are chapters; v1/v2 the verses it starts and ends at when it's
// not whole chapters (v1 0: from the chapter's start, v2 0: to its end).
function _rpParts(items) {
  const out = [];
  let prev = null;
  items.forEach(it => {
    const cur = out[out.length - 1];
    const starts = !it.k, ends = it.v === undefined || it.k === it.n - 1;
    const follows = cur && cur.code === it.code && (it.ch === cur.last ? it.v !== undefined && it.k === prev.k + 1 : it.ch === cur.last + 1 && starts && !cur.v2);
    if (follows) { cur.last = it.ch; cur.v2 = ends ? 0 : it.v; }
    else out.push({ code: it.code, name: it.name, book: _rpRhemaBook(it.code), first: it.ch, last: it.ch, v1: starts ? 0 : it.v, v2: ends ? 0 : it.v });
    prev = it;
  });
  return out;
}
function _rpPartLabel(p) {
  const one = p.first === p.last;
  const name = p.code === "PSA" && one ? "Psalm" : p.name;
  if (!p.v1 && !p.v2) return one ? `${name} ${p.first}` : `${name} ${p.first}–${p.last}`;
  const lastVerse = p.v2 || _rpChapterVerses(p.code, p.last).at(-1).v;
  const from = `${name} ${p.first}:${p.v1 || 1}`;
  return one ? (lastVerse === (p.v1 || 1) ? from : `${from}–${lastVerse}`) : `${from}–${p.last}:${lastVerse}`;
}
function _rpDayName(dateKey) {
  const today = _rpTodayKeyLocal();
  if (dateKey === today) return "today's reading";
  if (dateKey === _rpAddDays(today, -1)) return "yesterday's reading";
  if (dateKey < today) return `${_rpWeekday(dateKey)}'s reading`;
  if (dateKey === _rpAddDays(today, 1)) return "tomorrow's reading";
  return `${_rpWeekday(dateKey)}'s reading`;
}
function _rpCap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

/* Guided reading: the day's parts open one after another in Rhēma. */
let _rpSession = null;
async function rpStartReading(planId) {
  const plan = planId ? _rpNormalizePlan(rpGetPlan(planId)) : rpActivePlan();
  if (!plan) { openReadingPlanPage('new'); return; }
  const st = _rpPlanStatus(plan);
  if (!st.next) { _showStudyToast("You've finished this plan! 🎉"); return; }
  const parts = _rpParts(st.next.chapters);
  const saved = plan.session && plan.session.start === st.next.start ? plan.session : null;
  const part = saved ? Math.min(Math.max(0, saved.part || 0), parts.length - 1) : 0;
  let ch = parts[part].first;
  if (saved && saved.ch >= parts[part].first && saved.ch <= parts[part].last) ch = saved.ch;
  _rpSession = { planId: plan.id, start: st.next.start, end: st.next.end, date: st.next.date, parts, part, done: false };
  if (st.next.date > st.today) _rpSession.aheadOf = st.next.date;
  closeRpPlanView();
  closeRpTrail(true);
  await _rpOpenPart(parts[part], ch, { show: true });
}
// A part's chapter, at the verse the reading starts on.
function _rpOpenPart(p, ch, opts = {}) {
  return _rpOpenChapter(p.book, ch, { ...opts, verse: ch === p.first ? p.v1 : 0 });
}
async function _rpOpenChapter(book, ch, opts = {}) {
  if (opts.show) await showRhema();
  try { rhemaForgetReturn(); } catch {}
  try { closeRhemaSheet(); } catch {}
  const from = _rhemaBook;
  _rhemaIntroMode = false;
  _rhemaTrail = []; _rhemaTrailPos = -1;
  _rhemaBook = book;
  _rhemaChapter = String(ch);
  let v = "1";
  try { v = _rhemaFirstVerseOfChapter(book, String(ch)) || "1"; } catch {}
  _rhemaVerse = String(opts.verse || v);
  if (isRhemaOTBook(book) && !isRhemaOTBook(from)) _rhemaOTLayer = 'hebrew';
  _rhemaFullChapter = true;
  _rhemaShowEnglish = true;
  _rhemaVerseFocus = false;
  _rhemaGreekOnly = false;
  _rhemaSyntaxMode = false;
  _rhemaHighlightStrongs = null;
  syncRhemaPicker();
  try { _syncRhemaChapterUi(); } catch {}
  renderRhemaVerse();
  try { updateRhemaSwapVisibility(); } catch {}
  const body = document.querySelector('#rhemaModal .rhema-body');
  const top = () => { if (body) body.scrollTop = 0; };
  if (opts.verse) { _rpHoldAtVerse(book, ch, opts.verse); return; }
  top(); requestAnimationFrame(top); setTimeout(top, 180);
}
// Put the verse a reading starts on right under the header, and keep it there
// while the page settles (text still loading in, the opening animation), until
// you touch the page.
function _rpHoldAtVerse(book, ch, verse) {
  const body = document.querySelector('#rhemaModal .rhema-body');
  const header = document.querySelector('#rhemaModal .rhema-header');
  if (!body || !header) return;
  const until = Date.now() + 1200;
  let touched = false;
  const stop = () => { touched = true; };
  ['touchstart', 'wheel', 'pointerdown'].forEach(t => body.addEventListener(t, stop, { once: true, passive: true }));
  const place = () => {
    if (touched || Date.now() > until || _rhemaBook !== book || _rhemaChapter !== String(ch)) return;
    const block = _rhemaVisibleBlocks().find(b => parseInt(b.dataset.verse, 10) >= verse);
    const off = block ? block.getBoundingClientRect().top - header.getBoundingClientRect().bottom - 14 : 0;
    if (Math.abs(off) > 1) {
      body.scrollTop += off;
      body._rhemaLastChromeScrollTop = body.scrollTop;
      _rhemaMarkPlaced(body);
    }
    requestAnimationFrame(place);
  };
  requestAnimationFrame(() => requestAnimationFrame(place));
}
function _rpRememberSpot(s, part, ch) {
  const plan = rpGetPlan(s.planId);
  if (!plan) return;
  const cur = plan.session || {};
  if (cur.start === s.start && cur.part === part && cur.ch === ch) return;
  plan.session = { start: s.start, part, ch };
  _rpWritePlan(plan);
}
// Called as the reader renders: the plan bar and the end-of-chapter card
// (_rpMarkReading then places the card once the chapter is on the page).
function _rpSyncReader() {
  const modal = document.getElementById('rhemaModal');
  const s = _rpSession;
  let bar = document.getElementById('rpReaderBar');
  let foot = document.getElementById('rpReaderFoot');
  if (!s || !modal?.classList.contains('open') || window.RHEMA_MV_SLOT) {
    bar?.classList.remove('show');
    if (foot) foot.hidden = true;
    return;
  }
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'rpReaderBar';
    bar.className = 'rp-reader-bar';
    modal.appendChild(bar);
  }
  if (!foot) {
    foot = document.createElement('div');
    foot.id = 'rpReaderFoot';
  }
  foot.className = 'rp-reader-foot';
  document.querySelector('#rhemaModal .rhema-content-area')?.appendChild(foot);
  const ch = parseInt(_rhemaChapter, 10);
  const idx = _rhemaIntroMode ? -1 : s.parts.findIndex(p => p.book === _rhemaBook && ch >= p.first && ch <= p.last);
  if (idx >= 0 && !s.done) { s.part = idx; _rpRememberSpot(s, idx, ch); }
  const part = s.parts[s.part];
  const of = s.parts.length > 1 ? ` · ${s.part + 1} of ${s.parts.length}` : "";
  const away = idx < 0;
  const label = s.done ? (s.ahead ? "Read ahead ✓ Counted for today" : `${_rpCap(_rpDayName(s.date))} is done`) : away ? `Back to ${_rpPartLabel(part)}` : `${s.aheadOf ? "Reading ahead · " : ""}${_rpPartLabel(part)}${of}`;
  const icon = s.done ? "task_alt" : away ? "undo" : "auto_stories";
  bar.innerHTML = `<button type="button" class="rp-rb-go" onclick="rpReaderBarTap()"${away ? "" : ' tabindex="-1"'}><span class="material-symbols-outlined" aria-hidden="true">${icon}</span><span class="rp-rb-label">${_rpEsc(label)}</span></button>` +
    `<button type="button" class="rp-rb-x" onclick="rpEndSession()" aria-label="Stop reading the plan"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>`;
  bar.classList.toggle('is-away', away);
  requestAnimationFrame(() => bar.classList.add('show'));
  if (away || !_rhemaFullChapter) { foot.hidden = true; return; }
  foot.hidden = false;
  foot.innerHTML = _rpFootHtml(s, idx, ch);
}
// A reading that starts or ends inside this chapter: the verses outside it fade
// back and the card sits right after its last verse. Runs once the chapter is
// on the page (the end of renderRhemaVerse) and when the card changes.
function _rpMarkReading() {
  const s = _rpSession, foot = document.getElementById('rpReaderFoot');
  const on = s && foot && !foot.hidden;
  const ch = parseInt(_rhemaChapter, 10), p = on ? s.parts[s.part] : null;
  const from = p && ch === p.first ? p.v1 : 0, to = p && ch === p.last ? p.v2 : 0;
  let last = null;
  _rhemaVisibleBlocks().forEach(b => {
    const v = parseInt(b.dataset.verse, 10);
    const out = v < from || (to > 0 && v > to);
    b.classList.toggle('rp-outside', out);
    if (!out) last = b;
  });
  if (!to || !last) return;
  foot.classList.add('is-inside');
  last.after(foot);
}
function _rpFootHtml(s, idx, ch) {
  const dayName = _rpDayName(s.date);
  const steps = s.parts.length > 1
    ? `<div class="rp-rf-steps" aria-hidden="true">${s.parts.map((q, i) => `<span class="${s.done || i < idx ? "done" : i === idx ? "on" : ""}"></span>`).join("")}</div>` : "";
  if (s.done) {
    const plan = rpGetPlan(s.planId);
    const st = plan ? _rpPlanStatus(_rpNormalizePlan(plan)) : null;
    const more = st && st.next && st.next.date <= st.today;
    const msg = st?.done ? "You finished the whole plan! 🎉"
      : s.ahead ? `Counted for today. The rest of your plan moved up and now finishes ${rpFmtDate(st.finish)}.`
      : more ? `Next up: ${_rpDayName(st.next.date)}, ${_rpEsc(rpFmtReading(st.next.chapters))}.`
      : "Nice work. See you tomorrow.";
    const keepAhead = s.ahead && st && !st.done;
    return `<div class="rp-rf-card rp-rf-done">
      <span class="material-symbols-outlined rp-rf-check" aria-hidden="true">task_alt</span>
      <strong>${s.ahead ? "Read ahead ✓" : `${_rpCap(dayName)} is done`}</strong>
      <p>${msg}</p>
      <div class="rp-rf-actions">
        ${more || keepAhead ? `<button type="button" class="rp-rf-primary" onclick="rpStartReading()">${keepAhead ? "Keep reading ahead" : "Keep going"}<span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></button>` : ""}
        <button type="button" class="rp-rf-ghost" onclick="rpBackToPlan()">Back to plan</button>
      </div>
    </div>`;
  }
  const p = s.parts[idx];
  if (ch < p.last) {
    const nextName = _rpPartLabel({ ...p, first: ch + 1, last: ch + 1, v1: 0, v2: ch + 1 === p.last ? p.v2 : 0 });
    return `<div class="rp-rf-card">${steps}
      <span class="rp-rf-kicker">Chapter ${ch - p.first + 1} of ${p.last - p.first + 1} · ${_rpEsc(_rpPartLabel(p))}</span>
      <button type="button" class="rp-rf-primary" onclick="rpReaderNextChapter()">Next: ${_rpEsc(nextName)}<span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></button>
    </div>`;
  }
  if (idx < s.parts.length - 1) {
    const n = s.parts[idx + 1];
    return `<div class="rp-rf-card">${steps}
      <span class="rp-rf-kicker">${_rpEsc(_rpPartLabel(p))} done · part ${idx + 1} of ${s.parts.length}</span>
      <button type="button" class="rp-rf-primary rp-rf-continue" onclick="rpContinuePart()">
        <span class="rp-rf-btn-text"><small>Continue to the next part</small>${_rpEsc(_rpPartLabel(n))}</span>
        <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
      </button>
    </div>`;
  }
  if (s.aheadOf) {
    return `<div class="rp-rf-card">${steps}
    <span class="rp-rf-kicker">That's all of ${dayName}, read ahead</span>
    <button type="button" class="rp-rf-primary rp-rf-finish" onclick="rpMarkDone()"><span class="material-symbols-outlined" aria-hidden="true">check_circle</span>Mark done · counts for today</button>
  </div>`;
  }
  return `<div class="rp-rf-card">${steps}
    <span class="rp-rf-kicker">That's all of ${dayName}</span>
    <button type="button" class="rp-rf-primary rp-rf-finish" onclick="rpMarkDone()"><span class="material-symbols-outlined" aria-hidden="true">check_circle</span>Mark ${dayName === "today's reading" ? "today" : dayName.replace(/'s reading$/, "")} done</button>
  </div>`;
}
function rpReaderBarTap() {
  const s = _rpSession;
  if (!s) return;
  const ch = parseInt(_rhemaChapter, 10);
  const inPlan = !_rhemaIntroMode && s.parts.some(p => p.book === _rhemaBook && ch >= p.first && ch <= p.last);
  if (inPlan || s.done) return;
  const p = s.parts[s.part];
  const saved = rpGetPlan(s.planId)?.session;
  const to = saved && saved.start === s.start && saved.part === s.part && saved.ch >= p.first && saved.ch <= p.last ? saved.ch : p.first;
  _rpOpenPart(p, to);
}
function rpReaderNextChapter() {
  const ch = parseInt(_rhemaChapter, 10);
  _rpOpenChapter(_rhemaBook, ch + 1);
}
function rpContinuePart() {
  const s = _rpSession;
  if (!s || s.part >= s.parts.length - 1) return;
  s.part++;
  const n = s.parts[s.part];
  _rpOpenPart(n, n.first);
}
function rpEndSession() {
  _rpSession = null;
  _rpSyncReader();
  _rpMarkReading();
}
function rpBackToPlan() {
  _rpSession = null;
  try { closeRhema(); } catch {}
  setTimeout(() => openReadingPlanPage('today'), 60);
}
// Mark done from the Today screen, for a reading done somewhere else (a paper
// Bible, say). Asks for a second tap, since it can't be undone.
// Mark readings done without opening them here, for people who read in their
// own Bible: pick the last one you've read and everything before it goes too.
let _rpMark = null;
function openRpMark(opts = {}) {
  const plan = rpActivePlan(), host = document.getElementById('rpTodayView');
  const st = plan && _rpPlanStatus(plan);
  if (!st?.next || !host) return;
  const rows = _rpScheduleRows(plan, st).filter(r => !r.done && r.end > st.read).map(r => ({ start: Math.max(r.start, st.read), end: r.end, date: r.date }));
  _rpMark?.el.remove();
  const el = document.createElement('div');
  el.className = 'rpt-pick';
  el.innerHTML = `<div class="rpt-pick-panel" role="dialog" aria-modal="true" aria-label="${_rpEsc(opts.title || "How far have you read?")}">
      <div class="rpt-pick-head"><div><strong>${_rpEsc(opts.title || "How far have you read?")}</strong><small>Reading in your own Bible counts too. Tap the last one you finished.</small></div>
      <button class="rpt-round" type="button" onclick="closeRpMark()" aria-label="Close"><span class="material-symbols-outlined">close</span></button></div>
      <div class="rpt-pick-list"></div>
      <p class="rpt-note"></p>
      <button class="rp-btn rp-btn-primary" type="button" onclick="rpMarkPicked()"></button>
    </div>`;
  el.addEventListener('click', e => { if (e.target === el) closeRpMark(); });
  _rpMark = { el, rows, plan, st, n: 0, shown: 0 };
  host.append(el);
  _rpMarkMore();
  rpMarkPick(0);
  void el.offsetWidth;
  el.classList.add('is-in');
}
function _rpMarkMore() {
  const m = _rpMark, list = m.el.querySelector('.rpt-pick-list');
  list.querySelector('.rpt-pick-more')?.remove();
  const to = Math.min(m.rows.length, m.shown + (m.shown ? 60 : 21));
  list.insertAdjacentHTML('beforeend', m.rows.slice(m.shown, to).map((r, i) => `<button type="button" class="rpt-pick-row" onclick="rpMarkPick(${m.shown + i})">
      <span class="rpt-pick-stone"><img src="${_rptSrc('stone')}" alt=""><img src="${_rptSrc('done')}" alt=""></span>
      <span><i>${_rpEsc(_rptDayLabel(r.date))}</i><b>${_rpEsc(rpFmtReading(m.st.flat.slice(r.start, r.end)))}</b></span></button>`).join('')
    + (to < m.rows.length ? `<button type="button" class="rpt-pick-more" onclick="_rpMarkMore();rpMarkPick(_rpMark.n)">Show more</button>` : ''));
  m.shown = to;
}
function rpMarkPick(n) {
  const m = _rpMark, today = m.st.today, last = m.rows[n];
  m.n = n;
  m.el.querySelectorAll('.rpt-pick-row').forEach((b, i) => { b.classList.toggle('on', i <= n); b.setAttribute('aria-pressed', i <= n); });
  const ahead = last.date > today, late = m.rows[0].date < today && n;
  m.el.querySelector('.rpt-note').textContent = ahead ? "This counts for today, and the rest of your plan moves up." : late ? "Each one is checked off on its own day." : "";
  const one = rpFmtReading(m.st.flat.slice(m.rows[0].start, last.end));
  m.el.querySelector('.rp-btn-primary').innerHTML = `<span class="material-symbols-outlined">check</span>${n ? `Mark ${n + 1} readings done` : one.length > 24 ? "Mark this reading done" : `Mark ${_rpEsc(one)} done`}`;
}
function closeRpMark(now) {
  const m = _rpMark;
  if (!m) return;
  _rpMark = null;
  m.el.classList.remove('is-in');
  setTimeout(() => m.el.remove(), now || _rptStill() ? 0 : 320);
}
async function rpMarkPicked() {
  const m = _rpMark;
  if (!m) return;
  closeRpMark();
  const plans = rpLoadPlans(), plan = plans.find(p => p.id === m.plan.id);
  if (!plan) return;
  _rpNormalizePlan(plan);
  if ((plan.read || 0) !== m.st.read) { _rpRefreshSurfaces(); return; }   // it moved on another device meanwhile
  const reads = m.rows.slice(0, m.n + 1), rec = _rpRecord(plan, reads);
  rpPersistPlans(plans);
  _rpRefreshSurfaces();
  await _rpAfterReading(plan, rec);
}

// Write readings down as done: each under its own day, and anything ahead under
// today with the rest of the plan moved up. Keeps what it takes to undo it.
function _rpRecord(plan, reads) {
  const today = _rpTodayKeyLocal(), start = reads[0].start, end = reads[reads.length - 1].end;
  const days = [...new Set(reads.map(r => r.date > today ? today : r.date))], ahead = reads[reads.length - 1].date > today;
  const undo = {
    on: today, read: plan.read || 0, end, ahead,
    was: { anchor: { ...plan.anchor }, perDay: plan.perDay, days: plan.days, endDate: plan.endDate },
    days: days.map(date => { const h = (plan.history || []).find(x => x.date === date); return { date, was: h ? { ...h } : null, ...(plan.log?.[date] ? { logged: true } : {}) }; })
  };
  reads.forEach(r => _rpLogDay(plan, r.date > today ? today : r.date, r.start, r.end));
  plan.read = Math.max(plan.read || 0, end);
  if (ahead) _rpPullForward(plan);
  plan.session = null;
  plan.undo = { ...undo, now: JSON.stringify(plan.anchor) };
  return { start, end, days, ahead, onlyAhead: reads[0].date > today, n: reads.length };
}
// The last mark can be taken back the same day, until something else changes.
function _rpUndoable(plan) {
  const u = plan?.undo;
  return u && u.on === _rpTodayKeyLocal() && plan.read === u.end && u.now === JSON.stringify(plan.anchor) ? u : null;
}
function _rpTakeBack(plan) {
  const u = _rpUndoable(plan);
  if (!u) return null;
  Object.assign(plan, u.was, { read: u.read, session: null });
  u.days.forEach(({ date, was, logged }) => {
    plan.history = (plan.history || []).filter(h => h.date !== date);
    if (was) plan.history.push(was); else if (plan.log && !logged) delete plan.log[date];
  });
  plan.history.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.start - b.start));
  delete plan.undo;
  return u;
}
async function rpUndoMark() {
  const plans = rpLoadPlans(), plan = plans.find(p => p.id === _rpActiveId()), u = plan && _rpTakeBack(plan);
  if (!u) return;
  rpPersistPlans(plans);
  _rpRefreshSurfaces();
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (!uid || !plan.habitId || !window.Habits?.setEntry) return;
  const flat = _rpPlanFlat(plan), rows = _rpScheduleRows(plan), habit = _habitItems.find(h => h.id === plan.habitId);
  for (const { date, was, logged } of u.days) {
    const reading = was ? rpFmtReading(flat.slice(was.start, was.end)) : rows.find(r => r.date === date)?.reading;
    // A day checked off before the trail began stays checked.
    const wrote = plan.ownHabit ? _rpOwnNote(habit?.entries?.[date]?.comment) : "", line = reading && (was || !logged) ? `📖 ${reading}` : "";
    const entry = { date, status: was || logged ? "success" : "open", comment: [wrote, line].filter(Boolean).join("\n") };
    await window.Habits.setEntry(uid, plan.habitId, { ...entry, source: "reading-plan", notify: false });
    if (habit) habit.entries = { ...(habit.entries || {}), [date]: { ...(habit.entries?.[date] || {}), ...entry } };
  }
  if (u.ahead) { await _rpSeedHabitCalendar(plan, uid, plan.habitId); _rpWritePlan(plan); }
  _rpRefreshSurfaces();
}

async function rpMarkDone() {
  const s = _rpSession;
  if (!s || s.done) return;
  const plans = rpLoadPlans();
  const plan = plans.find(p => p.id === s.planId);
  if (!plan) return;
  const rec = _rpRecord(plan, [s]);
  rpPersistPlans(plans);
  s.done = true;
  s.ahead = rec.ahead;
  s.date = rec.days[0];
  _rpSyncReader();
  _rpMarkReading();
  _rpRefreshSurfaces();
  await _rpAfterReading(plan, rec);
}
// After readings are written down: the habit's days (each note lists everything
// read that day), then one quiz offer on exactly what was just read.
async function _rpAfterReading(plan, rec, opts = {}) {
  const flat = _rpPlanFlat(plan), last = rec.days[rec.days.length - 1];
  if (!opts.habitDone) for (const d of rec.days) {
    const h = plan.history.find(x => x.date === d);
    const note = `📖 ${rpFmtReading(flat.slice(h ? h.start : rec.start, h ? h.end : rec.end))}`;
    await _rpCompleteHabitDay(plan, d, note, { quiet: rec.onlyAhead || d !== last });
  }
  _rpOfferQuiz(plan, rec, flat.slice(rec.start, rec.end), last);    // on its own: nothing waits for it
  if (rec.ahead) {
    const uid = window.Auth?.getCurrentUser?.()?.uid;
    if (uid && plan.habitId) _rpSeedHabitCalendar(plan, uid, plan.habitId).then(() => _rpWritePlan(plan));
  }
}
// In the reader a moment passes first; on the trail the guide walks first.
async function _rpOfferQuiz(plan, rec, items, last) {
  if (!_rpTodayShowing()) await new Promise(r => setTimeout(r, 700));
  if (_rpTodayShowing()) await rptSettled();
  if ((rpGetPlan(plan.id)?.read ?? 0) <= rec.start) return;    // taken back meanwhile
  window.BibleQuiz?.maybeOfferHabitQuiz?.({
    habitId: plan.habitId || `rp-${plan.id}`, dateKey: last, refs: _rpQuizRefs(items), now: true,
    kicker: rec.n > 1 ? `${rec.n} readings done` : rec.onlyAhead ? "Read ahead" : `${_rpCap(_rpDayName(last))} is done`
  });
}
// What was read as passages for the quiz, each book's chapters together.
function _rpQuizRefs(items) {
  const by = new Map();
  items.forEach(it => { by.has(it.code) ? by.get(it.code).push(it) : by.set(it.code, [it]); });
  const parts = [...by.values()].flatMap(list => _rpParts(list.slice().sort((a, b) => a.ch - b.ch || (a.k || 0) - (b.k || 0))));
  return parts.slice(0, 5).map(_rpPartLabel).join("; ");
}
async function _rpCompleteHabitDay(plan, dateKey, note, opts = {}) {
  const today = _rpTodayKeyLocal();
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (uid && plan.habitId && window.Habits?.setEntry) {
    const habit = _habitItems.find(h => h.id === plan.habitId);
    const before = new Set(habit?.awardedMilestones || []), wrote = plan.ownHabit && _rpOwnNote(habit?.entries?.[dateKey]?.comment);
    if (wrote) note = `${wrote}\n${note}`;
    const ok = await window.Habits.setEntry(uid, plan.habitId, {
      date: dateKey, status: "success", comment: note, source: "reading-plan", notify: dateKey <= today && !opts.quiet
    });
    if (!ok) _showStudyToast("Saved here, but your habit couldn't be updated");
    else if (habit) {
      habit.entries = { ...(habit.entries || {}), [dateKey]: { ...(habit.entries?.[dateKey] || {}), date: dateKey, status: "success", comment: note } };
      if (dateKey === today) {
        const m = _habitMilestoneForStreak(_habitCurrentStreak(habit.entries, habit));
        if (m && !before.has(m.key)) {
          addXP(m.xp, `${habit.name}: ${m.label}`, true);
          await window.Habits?.awardMilestone?.(uid, plan.habitId, m.key);
        }
      }
    }
  }
}
/* A habit checked off in Habit Builder. When it belongs to a plan with a reading
   due by that day, the trail opens out of the habit's card: the reading is
   marked, the guide walks and the quiz knows what was read. If earlier readings
   are still open, it asks how far you've read instead of guessing. Returns
   false for every other habit, which stays in Habit Builder as always. */
function rpHabitDone(habitId, dateKey) {
  const plans = rpLoadPlans(), plan = plans.find(p => p.habitId === habitId);
  if (!plan) return false;
  _rpNormalizePlan(plan);
  const st = _rpPlanStatus(plan);
  // Checked off on a rest day: it asks what was read, too.
  if (!st.next || dateKey > st.today || (st.next.date > dateKey && !(st.rest && dateKey === st.today))) return false;
  const due = st.next.date === dateKey;
  _rptSetSeen(plan.id, _rptCur(_rptDays(plan, st)));
  let rec = null;
  if (due) { rec = _rpRecord(plan, [st.next]); rpPersistPlans(plans); }
  if (_rpActiveId() !== plan.id) rpSetActivePlan(plan.id, true);
  _rpRefreshSurfaces();
  renderHabits();
  ['summit', 'clouds', 'stone', 'gold', 'done', 'guide-cheer', _rptLandOf(st.next.chapters[0].code)].forEach(n => _rptImg(n).catch(() => {}));
  setTimeout(() => {                                             // the check mark lands first
    if (!document.getElementById('habitsPage')?.classList.contains('active')) { if (rec) _rpAfterReading(plan, rec, { habitDone: true }); return; }
    _rpOpenFromHabit(habitId);
    if (rec) _rpAfterReading(plan, rec, { habitDone: true });
    else setTimeout(() => { if (_rpTodayShowing()) openRpMark(); }, 650);
  }, 480);
  return true;
}
// Grows out of the habit's card, or `from`; Back always folds into the card.
function _rpOpenFromHabit(habitId, from) {
  const card = [...document.querySelectorAll('#habitsList .hb-card')].find(c => c.querySelector('.hb-done')?.getAttribute('onclick')?.includes(`'${habitId}'`)) || null;
  const rect = _appLauncherRect(card), grow = _appLauncherRect(from) || rect, under = document.getElementById('habitsPage');
  const scroll = [under, ...under.querySelectorAll('*')].filter(e => e.scrollTop > 0).map(e => [e, e.scrollTop]);
  _appSuppressNextSlideIn = true;
  try { openReadingPlanPage('today'); } finally { _appSuppressNextSlideIn = false; }
  if (grow) _appExpandTargetFromElement(document.getElementById('readingPlanPage'), card || from, grow);
  scroll.forEach(([el, y]) => { el.scrollTop = y; });             // leaving the page rewound it; it still shows behind
  _rpFromHabit = { rect, scroll };
  rpRenderToday();
}
// The reading a plan's habit stands for on a day, for that day's note.
function rpHabitNote(habitId, dateKey) {
  const plan = _rpNormalizePlan(rpLoadPlans().find(p => p.habitId === habitId));
  if (!plan) return "";
  const st = _rpPlanStatus(plan), h = (plan.history || []).find(x => x.date === dateKey && !x.sofar);
  const items = h ? st.flat.slice(h.start, h.end) : st.next?.date === dateKey ? st.next.chapters : null;
  return items ? `📖 ${rpFmtReading(items)}` : "";
}
// A plan reads on its habit's days. When those change in Habit Builder, what's
// left is spread over the new ones up to the same finish date.
async function rpFollowHabitDays() {
  const plans = rpLoadPlans(), moved = [];
  plans.forEach(p => {
    const habit = p.anchor && p.habitId && _habitItems.find(h => h.id === p.habitId);
    // A habit loads a moment before its days do; their notes must be known first.
    if (!habit || (p.calendarSeeded && !Object.keys(habit.entries || {}).length)) return;
    const wd = _rpWd(_habitPlanDays(habit));
    if (String(wd || "") === String(p.anchor.wd || "") || _rpPlanStatus(p).done) return;
    _rpReanchor(p, p.endDate, false, wd || null);               // null: every day again
    moved.push(p);
  });
  if (!moved.length) return;
  rpPersistPlans(plans);
  _rpRefreshSurfaces();
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (uid) for (const p of moved) {
    await _rpSeedHabitCalendar(p, uid, p.habitId);
    if (p.reminderOn && p.reminderTime) await window.HabitReminders?.save?.(uid, p.habitId, p.name, { enabled: true, frequency: _rpReminderDays(p), times: [p.reminderTime], timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, kind: "reading-plan" });
  }
}
function rpHabitOnTrail(habitId) { return rpLoadPlans().some(p => p.habitId === habitId && p.anchor && !_rpPlanStatus(p).done); }
// Deleted in Habit Builder: its plan carries on by itself.
function rpHabitDeleted(habitId) {
  const plans = rpLoadPlans(), mine = plans.filter(p => p.habitId === habitId);
  if (!mine.length) return;
  mine.forEach(p => { delete p.habitId; delete p.ownHabit; p.reminderOn = false; });
  rpPersistPlans(plans);
  _rpRefreshSurfaces();
}
// Unchecked again in Habit Builder: the reading it marked is taken back too.
function rpHabitReopened(habitId, dateKey) {
  const plans = rpLoadPlans(), plan = plans.find(p => p.habitId === habitId), u = _rpUndoable(plan);
  if (!u || u.days.length !== 1 || u.days[0].date !== dateKey || u.days[0].was || u.days[0].logged) return;
  _rpTakeBack(plan);
  rpPersistPlans(plans);
  _rpRefreshSurfaces();
}
// Behind: re-pace the rest from today (keeping the finish date if it's still
// ahead) and refresh the habit calendar.
async function rpSpreadOut() {
  const plans = rpLoadPlans();
  const plan = plans.find(p => p.id === _rpActiveId());
  if (!plan) return;
  _rpNormalizePlan(plan);
  const before = plan.endDate;
  _rpReanchor(plan, plan.endDate);
  rpPersistPlans(plans);
  rpRenderToday();
  _rpRefreshSurfaces();
  const moved = plan.endDate !== before;
  const pace = _rpPlanStatus(plan).pace;
  _showStudyToast(moved ? `New pace: ${pace}/day, finishing ${rpFmtDate(_rpStartOfDay(plan.endDate + "T00:00:00"))}` : `New pace: ${pace}${plan.verses ? "" : ` chapter${plan.perDay > 1 ? "s" : ""}`} a day`);
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (uid && plan.habitId && (plan.calendarSeeded || plan.reminderOn)) {
    await _rpSeedHabitCalendar(plan, uid, plan.habitId);
    _rpWritePlan(plan);
  }
}
function rpOpenScheduleRow(planId, start, isNext) {
  if (isNext) { rpStartReading(planId); return; }
  const plan = rpGetPlan(planId);
  const it = plan && _rpPlanFlat(plan)[start];
  if (!it) return;
  closeRpPlanView();
  closeRpTrail(true);
  _rpSession = null;
  _rpOpenChapter(_rpRhemaBook(it.code), it.ch, { show: true, verse: it.k ? it.v : 0 });
}

/* Duplicates from a double-tapped save (before the save was locked): the
   same plan saved twice within a couple of minutes, and/or a second habit for
   it. Keep the first (or the current) plan; drop the copy, and delete the
   copy's habit only if nothing on it was ever checked off. Runs once per
   session, after the habits (and their entries) have loaded. */
function _rpDedupePlansLocal() {
  const plans = rpLoadPlans();
  const key = p => JSON.stringify([p.name, p.scope, p.customMode, [...(p.browseBooks || [])].sort(), p.typeText || "", p.order, p.timeframe, p.customDate || ""]);
  const activeId = _rpActiveId();
  const drop = new Set();
  plans.forEach((p, i) => plans.slice(i + 1).forEach(q => {
    if (drop.has(p.id) || drop.has(q.id) || key(p) !== key(q)) return;
    if (Math.abs((p.createdAt || 0) - (q.createdAt || 0)) > 120000) return;
    if ((p.read || 0) !== (q.read || 0) && (p.read || q.read)) return; // both used: leave them
    const keepP = q.id === activeId ? false : p.id === activeId ? true : (p.createdAt || 0) <= (q.createdAt || 0);
    drop.add(keepP ? q.id : p.id);
  }));
  if (drop.size) rpPersistPlans(plans.filter(p => !drop.has(p.id)));
  return drop.size;
}
let _rpDedupeHabitsDone = false;
async function _rpDedupeHabits() {
  if (_rpDedupeHabitsDone) return;
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (!uid || !window.Habits?.delete || !_habitsLoaded) return;
  _rpDedupeHabitsDone = true;
  const droppedPlans = _rpDedupePlansLocal();
  const linked = new Set(rpLoadPlans().map(p => p.habitId).filter(Boolean));
  const habits = _habitItems.slice();
  let removed = 0;
  for (const h of habits) {
    if (!/^rp_/.test(h.id) || linked.has(h.id)) continue;
    const twin = habits.find(o => o.id !== h.id && linked.has(o.id) && o.name === h.name &&
      Math.abs((o.createdAtMs || 0) - (h.createdAtMs || 0)) < 120000);
    if (!twin) continue;
    const entries = Object.values(h.entries || {});
    if (!entries.length) continue; // entries not loaded yet: leave it
    if (entries.some(e => e.status === "success" || e.status === "skipped")) continue;
    try { if (await window.Habits.delete(uid, h.id)) removed++; } catch (e) { console.warn("reading plan dedupe", e); }
  }
  if (droppedPlans || removed) { _rpRefreshSurfaces(); _showStudyToast("Removed a duplicate reading plan"); }
}

/* The Today screen: the trail around today, with a card for the reading. */
// Showing right now, not behind the reader or the quiz.
function _rpTodayShowing() {
  const page = document.getElementById('readingPlanPage');
  return !!page?.classList.contains('active') && page.dataset.view === 'today' && !document.getElementById('rhemaModal')?.classList.contains('open') && !document.querySelector('#bibleQuizPage:not(.bq-hidden)');
}
// Days in a row: the habit's streak, or the plan's own days when it has none.
function _rpStreak(plan) {
  const habit = plan.habitId ? _habitItems.find(h => h.id === plan.habitId) : null;
  if (habit?.entries) return _habitCurrentStreak(habit.entries, habit) || 0;
  const today = _rpTodayKeyLocal(), log = plan.log || {}, wd = plan.anchor?.wd;
  let n = 0;
  for (let d = log[today] ? today : _rpAddDays(today, -1); log[d] || !_rpReadsOn(wd, d); d = _rpAddDays(d, -1)) if (log[d]) n++;
  return n;
}
function rpRenderToday() {
  const host = document.getElementById('rpTodayView');
  if (!host) return;
  const plan = rpActivePlan();
  if (!plan) { host.innerHTML = ""; return; }
  const st = _rpPlanStatus(plan);
  if (!document.getElementById('rpTodayCard')) {
    host.innerHTML = `<div class="rpt" id="rptScene"></div><div class="rpt-topwrap" id="rpTodayTop"></div><div class="rpt-card" id="rpTodayCard"></div>`;
  }
  const streak = _rpStreak(plan);
  document.getElementById('rpTodayTop').innerHTML = `<header class="rpt-top">
      <button class="rpt-round" type="button" onclick="closeReadingPlan()" aria-label="${_rpFromHabit ? "Back to Habit Builder" : "Home"}">${_rpFromHabit ? '<span class="material-symbols-outlined">arrow_back</span>' : _RP_HOME_IC}</button>
      <button class="rpt-title${(plan.name || "").length > 19 ? " long" : ""}" type="button" onclick="setReadingPlanTab('saved')" aria-label="${_rpEsc(plan.name || "Reading plan")}. See all your plans"><strong><span>${_rpEsc(plan.name || "Reading plan")}</span><span class="material-symbols-outlined">expand_more</span></strong><small>${st.done ? "Finished" : `Day ${st.dayNum.toLocaleString()} of ${Math.max(st.dayNum, _rpDayDiff(plan.startDate || plan.anchor.date, _rpKeyOf(st.finish)) + 1).toLocaleString()}`}</small></button>
      <button class="rpt-round" type="button" onclick="rpNewPlan()" aria-label="New plan"><span class="material-symbols-outlined">add</span></button>
    </header>
    <div class="rpt-pills">${streak > 0 ? `<span class="rpt-pill fire"><span class="material-symbols-outlined">local_fire_department</span>${streak} day${streak > 1 ? "s" : ""}</span>` : "<span></span>"}<span class="rpt-pill"><span class="material-symbols-outlined">flag</span>${_rptDate(_rpKeyOf(st.finish), _rpKeyOf(st.finish).slice(0, 4) !== st.today.slice(0, 4))}</span></div>`;
  if (_rpMark && _rpMark.plan.id !== plan.id) closeRpMark(true);
  const card = document.getElementById('rpTodayCard'), old = card.innerHTML ? card.cloneNode(true) : null;
  card.innerHTML = _rpTodayCardHtml(plan, st);
  // New readings done: the old card makes way while the guide walks.
  if (rptRenderScene(document.getElementById('rptScene'), plan, st) && old) {
    old.removeAttribute('id');
    old.classList.add('is-old');
    host.append(old);
    setTimeout(() => old.remove(), 450);
  }
  tfToday();                                                     // friends on the trail (js/trail-friends.js)
}
function _rpTodayCardHtml(plan, st) {
  const pct = st.total ? Math.floor(st.read / st.total * 100) : 0;
  const undo = _rpUndoable(plan) ? `<button class="rpt-undo" type="button" onclick="rpUndoMark()" aria-label="Undo the last reading marked done"><span class="material-symbols-outlined">undo</span>Undo</button>` : "";
  const ring = `<svg class="rpt-ring" viewBox="0 0 62 62" role="img" aria-label="${pct}% read"><circle cx="31" cy="31" r="26"/><circle class="on" cx="31" cy="31" r="26" pathLength="100" stroke-dasharray="${st.read ? Math.max(1.5, st.read / st.total * 100) : 0} 200"/><text x="31" y="36">${pct}%</text></svg>`;
  const head = (kick, title, sub) => `<div class="rpt-chead"><div><span class="rpt-kick">${kick}</span>${undo}<strong class="${title.length > 42 ? "xs" : title.length > 21 ? "sm" : ""}">${_rpEsc(title)}</strong><small>${sub}</small></div>${ring}</div>`;
  const own = `<button class="rpt-own" type="button" onclick="openRpMark()"><span class="material-symbols-outlined">menu_book</span><span><b>Reading in your own Bible?</b>Mark more as read</span><span class="material-symbols-outlined">chevron_right</span></button>`;
  const act = (icon, label, fn) => `<button type="button" onclick="${fn}"><span class="material-symbols-outlined">${icon}</span>${label}</button>`;
  const remind = plan.reminderOn && plan.reminderTime
    ? _rpClock(plan.reminderTime) : "Reminder";
  const acts = `<div class="rpt-acts">${act("map", "Whole trail", `openRpTrail('${plan.id}')`)}${act("calendar_month", "Schedule", `rpViewPlan('${plan.id}')`)}${act("notifications", remind, `rpEditReminder('${plan.id}')`)}${act("edit", "Edit plan", `rpEditPlan('${plan.id}')`)}</div>`;
  if (st.done) {
    return head("You made it!", plan.name || "Reading plan", `Every ${plan.verses ? "verse" : "chapter"} read. Well done!`) +
      `<div class="rpt-btns"><button class="rp-btn rp-btn-primary" onclick="rpNewPlan()"><span class="material-symbols-outlined">add_circle</span>Start a new plan</button></div>
      <div class="rpt-acts">${act("map", "Whole trail", `openRpTrail('${plan.id}')`)}${act("calendar_month", "Schedule", `rpViewPlan('${plan.id}')`)}${act("bookmarks", "Your plans", "setReadingPlanTab('saved')")}</div>`;
  }
  const n = st.next, parts = _rpParts(n.chapters), sess = plan.session && plan.session.start === n.start ? plan.session : null;
  const names = (plan.partners || []).map(u => _habitFriendCache[u]?.displayName).filter(Boolean);
  const count = n.end - n.start, unit = `${count} ${plan.verses ? "verse" : "chapter"}${count > 1 ? "s" : ""}`;
  const extra = names.length ? `with ${_rpEsc(names.join(", "))}` : _rptMixed(plan) ? "" : _rpEsc(RPT_LANDS[_rptLandOf(n.chapters[0].code)].name);
  const sub = `${unit}${extra ? ` · ${extra}` : ""}`;
  const habit = plan.habitId ? "" : `<button class="rpt-habit" type="button" onclick="rpCommitSaved('${plan.id}')"><span class="material-symbols-outlined">add_task</span>Add to Habit Builder to track your streak</button>`;
  if (n.date > st.today) {
    const th = _rpTodayHistory(plan);
    return head(st.rest ? "Rest day" : "Done for today", n.date === _rpAddDays(st.today, 1) ? "See you tomorrow" : `See you ${_rpWeekday(n.date)}`, `Next: ${_rpEsc(rpFmtReading(n.chapters))}`) +
      `<div class="rpt-btns"><button class="rp-btn rp-btn-soft" onclick="rpStartReading()"><span class="material-symbols-outlined">fast_forward</span>Read ahead</button>${th ? `<button class="rp-btn rp-btn-soft" onclick="rpOpenScheduleRow('${plan.id}', ${th.start}, 0)"><span class="material-symbols-outlined">menu_book</span>Read again</button>` : ""}</div>${own}${acts}${habit}`;
  }
  const late = n.date < st.today;
  const at = sess && parts.length > 1 ? `Part ${Math.min(parts.length, (sess.part || 0) + 1)} of ${parts.length}: ${_rpEsc(_rpPartLabel(parts[Math.min(parts.length - 1, sess.part || 0)]))}` : sub;
  const behind = late ? `<div class="rpt-behind"><span class="material-symbols-outlined">schedule</span><span><b>${st.behindDays} day${st.behindDays > 1 ? "s" : ""} behind</b></span><button type="button" onclick="rpSpreadOut()">Spread out what’s left</button></div>` : "";
  return behind + head(late ? `Catch up: ${_rpEsc(_rpDayName(n.date).replace(/'s reading$/, ""))}` : "Today's reading", rpFmtReading(n.chapters), at) +
    `<div class="rpt-btns"><button class="rp-btn rp-btn-primary" onclick="rpStartReading()"><span class="material-symbols-outlined">${sess ? "play_circle" : "auto_stories"}</span>${sess ? "Resume reading" : late ? "Catch up" : "Start reading"}</button><button class="rp-btn rp-btn-soft rpt-mark" onclick="openRpMark()"><span class="material-symbols-outlined">check</span>Mark done</button></div>${acts}${habit}`;
}
function _rpRefreshSurfaces() {
  try { renderHomePlanWidget(); } catch (e) { console.warn(e); }
  const page = document.getElementById('readingPlanPage');
  if (!page?.classList.contains('active')) return;
  if (_rpTodayShowing()) { if (rpActivePlan()) rpRenderToday(); else setReadingPlanTab('new'); }
  else if (page.dataset.view === 'saved') rpRenderSaved();
}

/* Home: the current plan's card, swiping with Journey Maps. */
function renderHomePlanWidget() {
  const w = document.getElementById('homePlanWidget');
  if (!w) return;
  const plan = _guestMode ? null : rpActivePlan();
  const wasHidden = w.classList.contains('hidden');
  w.classList.toggle('hidden', !plan);
  document.getElementById('homeSwipeDots')?.classList.toggle('hidden', !plan);
  document.getElementById('homeSwipe')?.classList.toggle('has-plan', !!plan);
  _bindHomeSwipe();
  if (!plan) return;
  if (wasHidden) homeSwipeTo(0, true);
  const st = _rpPlanStatus(plan);
  const pct = st.total ? Math.round(st.read / st.total * 100) : 0;
  const head = document.getElementById('hpwHeadline');
  const sub = document.getElementById('hpwSub');
  const go = document.getElementById('hpwGo');
  const goLabel = document.getElementById('hpwGoLabel');
  let h, sb, g = "Read";
  if (st.done) { h = "Plan complete! 🎉"; sb = plan.name; g = ""; }
  else if (st.next.date > st.today) { h = st.rest ? "Rest day" : "Today’s reading done ✓"; sb = `Next: ${rpFmtReading(st.next.chapters)}`; g = "Ahead"; }
  else if (st.next.date < st.today) { h = rpFmtReading(st.next.chapters); sb = `${st.behindDays} day${st.behindDays > 1 ? "s" : ""} behind · ${plan.name}`; g = "Catch up"; }
  else { h = rpFmtReading(st.next.chapters); sb = `Today · ${plan.name}`; g = plan.session && plan.session.start === st.next.start ? "Resume" : "Read"; }
  if (head) head.textContent = h;
  if (sub) sub.textContent = sb;
  if (go) go.classList.toggle('hidden', !g);
  if (goLabel) goLabel.textContent = g;
  const fill = document.getElementById('hpwBarFill');
  if (fill) fill.style.width = `${pct}%`;
  const count = document.getElementById('hpwCount');
  if (count) count.textContent = `${pct}%`;
}
function openReadingPlanFromWidget() { openReadingPlanPage('today'); }
function homeSwipeTo(i, instant) {
  const track = document.getElementById('homeSwipeTrack');
  const slides = track ? [...track.querySelectorAll('.home-swipe-slide:not(.hidden)')] : [];
  const el = slides[i];
  if (!track || !el) return;
  track.scrollTo({ left: el.offsetLeft - track.offsetLeft - (parseFloat(getComputedStyle(track).paddingLeft) || 0), behavior: instant ? 'auto' : 'smooth' });
}
function _bindHomeSwipe() {
  const track = document.getElementById('homeSwipeTrack');
  if (!track || track._rpBound) return;
  track._rpBound = true;
  const sync = () => {
    const slides = [...track.querySelectorAll('.home-swipe-slide:not(.hidden)')];
    const w = track.clientWidth || 1;
    const i = Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / w)));
    document.querySelectorAll('#homeSwipeDots button').forEach((b, k) => {
      b.classList.toggle('active', k === i);
      b.setAttribute('aria-selected', String(k === i));
    });
  };
  track.addEventListener('scroll', () => { cancelAnimationFrame(track._rpRaf); track._rpRaf = requestAnimationFrame(sync); }, { passive: true });
  sync();
}
