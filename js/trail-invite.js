/* The guide's invitation: when a Bible reading habit without a reading trail is
   checked off, he hops in from the side and offers to turn it into one, before
   any quiz. Saying yes takes one short screen (what you're reading, where you
   are, when you'd like to finish) and the trail opens at that spot, on the same
   habit: its name, look, friends, reminders and streak stay as they are.
   He asks once per habit; the habit's card keeps a "Turn into a trail" button.
   Uses js/reading-plan.js (the plan) and js/reading-trail.js (the pictures). */

const TI_ASKED_KEY = "rp_trail_asked_v1";
let _ti = null;                                                  // the open invitation

/* ---------- which habits ---------- */
// Reading the Bible, not praying, memorizing or reading something else.
function isBibleReadingHabit(name) {
  const n = String(name || "");
  if (/\b(memor\w*|pray\w*|quiz\w*|crossword|vocab\w*|sing\w*|journal\w*)\b/i.test(n) && !/\bread(ing)?\b/i.test(n)) return false;
  if (/\b(bible|scriptures?|gospels?|(old|new)\s+testament|god'?s\s+word|the\s+word|quiet\s+time|devotion\w*)\b/i.test(n)) return true;
  if (window.BibleQuiz?.bookIn?.(n) && /\b(read(ing)?|study(ing)?|chapters?)\b/i.test(n)) return true;
  return /\bread(ing)?\b/i.test(n) && !/\b(books?|novels?|pages?|fiction|magazines?|news\w*|articles?|kids?|son|daughter|blogs?|e?mails?|school|class|homework|for\s+fun)\b/i.test(n);
}
// No trail yet (or this habit's own trail is finished).
function trailInviteFits(habit) {
  if (!habit || _guestMode || !isBibleReadingHabit(habit.name)) return false;
  return !rpLoadPlans().some(p => p.habitId === habit.id && !(p.ownHabit && _rpPlanStatus(_rpNormalizePlan(p)).done));
}
function _tiAsked(habit) {
  if (habit.trailAsked) return true;
  try { return !!JSON.parse(localStorage.getItem(TI_ASKED_KEY) || "{}")[habit.id]; } catch { return false; }
}
// Answered, on every device: he won't ask about this habit again.
function _tiAnswered(habit) {
  habit.trailAsked = true;
  try { localStorage.setItem(TI_ASKED_KEY, JSON.stringify({ ...JSON.parse(localStorage.getItem(TI_ASKED_KEY) || "{}"), [habit.id]: 1 })); } catch {}
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (uid) Promise.resolve(window.Habits?.setTrailAsked?.(uid, habit.id)).catch(() => {});
}

/* ---------- asking ---------- */
// A habit day was completed. True when he asks; `quiz` then runs after a no.
function offerTrailInvite(habit, dateKey, note, quiz) {
  const today = _rpTodayKeyLocal();
  if (_ti || dateKey > today || dateKey < _rpAddDays(today, -1) || !trailInviteFits(habit) || _tiAsked(habit)) return false;
  setTimeout(() => {                                             // the check mark lands first
    if (!document.getElementById('habitsPage')?.classList.contains('active')) return;
    _tiOpen(habit, 1, { dateKey, note, quiz });
  }, 650);
  return true;
}
// The button on the habit's card.
function openTrailInvite(habitId) {
  const habit = _habitItems.find(h => h.id === habitId);
  if (habit && !_ti) _tiOpen(habit, 2, {});
}

const TI_SAY = {
  1: { h: "Want to do something cool with your Bible reading habit?", no: "No thanks", yes: "Show me" },
  2: { h: "Let’s walk it together!", p: "Tell me where you are and I’ll turn your reading into a trail. It’s quick, and your streak stays.", no: "Not now", yes: "Let’s go" }
};
function _tiOpen(habit, step, opts) {
  if (_ti) return;
  const el = document.createElement('div');
  el.className = 'ti';
  el.tabIndex = -1;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="ti-say"></div>
    <div class="ti-shade"></div>
    <div class="ti-guide" aria-hidden="true">${['crouch', 'jump', 'land', 'cheer'].map(p => `<img class="p-${p}" src="${_rptSrc('guide-' + p)}" alt="">`).join('')}</div>
    <div class="ti-btns"></div>`;
  _ti = { el, habit, step, ...opts, guide: el.querySelector('.ti-guide'), shade: el.querySelector('.ti-shade'), x: 0, busy: true };
  el.addEventListener('click', e => { if (_ti && !_ti.busy && _ti.step < 3 && !e.target.closest('button')) _tiHop(0, 0, 380, 40); });   // tap him: a happy hop
  document.body.append(el);
  void el.offsetWidth;
  el.classList.add('is-in');
  el.focus({ preventScroll: true });
  _tiEnter(step);
}
async function _tiEnter(step) {
  const t = _ti;
  if (_rptStill()) _tiPose('cheer');
  else {
    // Ready before he moves: no blank guide on a slow phone.
    await Promise.race([Promise.all([...t.guide.children].map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 900))]);
    if (_ti !== t) return;
    const off = -(t.guide.offsetLeft + t.guide.offsetWidth + 20);
    _tiPut(off, 0);
    t.guide.classList.add('is-on');
    await _tiHop(off, off * .46, 420, 62);
    await _tiHop(off * .46, 0, 420, 62);
  }
  if (_ti !== t) return;
  t.guide.classList.add('is-on');
  _tiSay(step);
}
function _tiPose(p) { if (_ti) _ti.guide.dataset.pose = p; }
function _tiPut(x, y, sx = 1, sy = 1, air = 0) {
  const t = _ti;
  if (!t) return;
  t.x = x;
  t.guide.style.transform = `translate3d(${x}px, ${-y}px, 0) scale(${sx}, ${sy})`;
  t.shade.style.transform = `translate3d(${x}px, 0, 0) scale(${1 - .35 * air})`;
  t.shade.style.opacity = 1 - .55 * air;
}
// One hop: crouch, jump, land. `up` ends it higher (onto the sheet).
function _tiHop(from, to, ms, height, up = 0) {
  const t = _ti;
  if (!t || t.hop) return Promise.resolve();
  if (_rptStill()) { _tiPut(to, up); return Promise.resolve(); }
  return t.hop = new Promise(done => {
    let t0 = 0;
    const step = now => {
      if (_ti !== t) { done(); return; }
      t0 = t0 || now;
      const s = now - t0, f = Math.max(0, Math.min(1, (s - 90) / ms)), end = s - 90 - ms;
      if (s < 90) { _tiPose('crouch'); const k = s / 90; _tiPut(from, 0, 1 + .07 * k, 1 - .1 * k); }
      else if (f < 1) { const air = Math.sin(Math.PI * f); _tiPose('jump'); _tiPut(from + (to - from) * f, up * f + height * air, 1 - .03 * air, 1 + .05 * air, up ? 1 : air); }
      else if (end < 170) { const k = Math.sin(Math.PI * Math.min(1, end / 170)); _tiPose('land'); _tiPut(to, up, 1 + .1 * k, 1 - .13 * k); }
      else { _tiPose('cheer'); _tiPut(to, up); t.hop = null; done(); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
function _tiSay(step) {
  const t = _ti, s = TI_SAY[step];
  t.step = step;
  t.busy = false;
  t.el.setAttribute('aria-label', s.h);
  t.el.querySelector('.ti-say').innerHTML = `<div class="ti-bubble"><h3>${s.h}</h3>${s.p ? `<p>${s.p}</p>` : ""}<svg width="46" height="34" viewBox="0 0 46 34" aria-hidden="true"><path d="M0 0H42C32 6 20 18 8 33C10 20 8 9 0 0Z"/></svg></div>`;
  t.el.querySelector('.ti-btns').innerHTML = `<button type="button" class="ti-no" onclick="tiNo()">${s.no}</button><button type="button" class="ti-yes" onclick="tiYes()">${s.yes}</button>`;
  void t.el.offsetWidth;
  t.el.classList.add('is-talking');
}
async function tiYes() {
  const t = _ti;
  if (!t || t.busy) return;
  t.busy = true;
  t.el.classList.remove('is-talking');
  if (t.step === 1) {
    await Promise.all([_tiHop(0, 0, 380, 46), new Promise(r => setTimeout(r, 240))]);
    if (_ti === t) _tiSay(2);
  } else _tiForm();
}
// No: the quiz he held back comes as it always did.
function tiNo() {
  const t = _ti;
  if (!t || t.busy) return;
  _tiAnswered(t.habit);
  _tiClose();
  t.quiz?.();
}
// Closed on the form: no answer yet, so he may ask another day.
function tiLeave() { const t = _ti; _tiClose(); t?.quiz?.(); }
function _tiClose(under) {
  const t = _ti;
  if (!t) return;
  _ti = null;
  t.watch?.disconnect();
  if (under && !_rptStill()) { t.el.classList.add('is-under'); setTimeout(() => t.el.remove(), 560); return; }   // the trail grows over it
  t.el.classList.remove('is-in', 'is-talking');
  t.el.classList.add('is-out');
  setTimeout(() => t.el.remove(), 340);
}

/* ---------- the short screen ---------- */
// What the habit already says: "Read John", or a note like "Genesis 13".
function _tiGuess(habit, note) {
  const f = { scope: "whole", books: new Set(), code: "", ch: 0, when: "", date: "" };
  const refs = rpParseReferences(window.BibleQuiz?.refsIn?.(note) || "", 2), last = refs[refs.length - 1];
  const named = rpParseReferences(window.BibleQuiz?.bookIn?.(habit.name) || "", 2)[0], n = habit.name || "";
  if (named) { f.scope = "custom"; f.books.add(named.code); }
  else if (/\bgospels?\b/i.test(n)) f.scope = "gospels";
  else if (/\bnew\s+testament\b/i.test(n)) f.scope = "nt";
  else if (/\bold\s+testament\b/i.test(n)) f.scope = "ot";
  else if (last && RP_BOOK_BY_CODE[last.code].t === "NT") f.scope = "nt";
  if (last && _tiCodes(f).includes(last.code)) { f.code = last.code; f.ch = last.to; }
  return f;
}
function _tiCfg(f) { return { scope: f.scope, customMode: "browse", browseBooks: f.books, typeText: "", refs: 2, order: "straight", timeframe: f.when, customDate: f.date }; }
function _tiCodes(f) { return [...new Set(rpSegments(_tiCfg(f)).map(s => s.code))]; }
// Finish choices that suit how much is left.
function _tiWhens(left) {
  const month = _rpKeyOf(_rpAddMonths(_rpStartOfDay(new Date()), 1));
  const one = { id: "m1", label: "One month", timeframe: "custom", date: month }, three = { id: "m3", label: "3 months", timeframe: "m3" },
    six = { id: "m6", label: "6 months", timeframe: "m6" }, year = { id: "y1", label: "One year", timeframe: "y1" };
  const week = { id: "w1", label: "One week", timeframe: "custom", date: _rpAddDays(_rpTodayKeyLocal(), 7) };
  return left <= 7 ? [week, one] : left <= 60 ? [one, three] : left <= 300 ? [three, six] : [six, year];
}
// The plan these answers make: what's read is behind him, and the rest starts
// today, or tomorrow when today's habit is already checked off.
function _tiPlan(f, habit, when) {
  const cfg = { ..._tiCfg(f), timeframe: when.timeframe, customDate: when.date || "" };
  let flat = rpFlatChapters(rpSegments(cfg), "straight");
  let read = f.code ? flat.findIndex(c => c.code === f.code && c.ch === f.ch) + 1 : 0;
  const today = _rpTodayKeyLocal(), done = habit.entries?.[today]?.status === "success";
  const start = done ? _rpAddDays(today, 1) : today, end = rpEndDate(cfg);
  const wd = _rpWd(_habitPlanDays(habit));                       // readings only on the habit's own days
  const days = end ? _rpDaysIn(start, _rpKeyOf(end), wd) : 0, left = flat.length - read;
  if (!flat.length) return { bad: "Pick a book first" };
  if (!left) return { bad: "You finished it! Pick what’s next" };
  if (days < 1) return { bad: "Pick a day to finish by", left };
  const verses = left < days;
  if (verses) { read = _rpVerseFlat(flat.slice(0, read)).length; flat = _rpVerseFlat(flat); }
  const anchor = _rpAnchor(start, read, flat.length, days, wd);
  return { cfg, flat, read, left, verses, anchor, start, today, done, end: _rpKeyOf(end), pace: _rpPaceText(anchor, flat), next: flat.slice(read, _rpDayStart(anchor, flat, 1)) };
}
function _tiForm() {
  const t = _ti;
  t.step = 3;
  t.f = _tiGuess(t.habit, t.note);
  t.el.setAttribute('aria-label', 'Where are you now?');
  const sheet = t.sheet = document.createElement('div');
  sheet.className = 'ti-sheet';
  sheet.innerHTML = `<div class="ti-panel">
      <div class="ti-head"><h3>Where are you now?</h3><button type="button" class="ti-x" onclick="tiLeave()" aria-label="Close"><span class="material-symbols-outlined">close</span></button></div>
      <span class="ti-l">I’m reading</span><div class="ti-chips" id="tiScope"></div><div class="ti-books" id="tiBooks" hidden></div>
      <span class="ti-l">Last chapter I finished</span><div class="ti-sel" id="tiAt"></div>
      <span class="ti-l">I’d like to finish in</span><div class="ti-chips ti-when" id="tiWhen"></div>
      <p class="ti-next" id="tiNext" role="status"></p>
      <button type="button" class="ti-yes" id="tiGo" onclick="tiStart()"></button>
    </div>`;
  t.el.append(sheet);
  _tiDraw();
  const g = t.guide, tall = g.offsetHeight, wide = g.offsetWidth;
  const fit = () => {                                            // he stands on the sheet, as big as the room above it allows
    const room = t.el.clientHeight - sheet.offsetHeight - (parseFloat(getComputedStyle(t.el).paddingTop) || 0) - 8;
    t.el.style.setProperty('--ti-fit', Math.max(0, Math.min(1, room / tall)).toFixed(3));
    t.el.classList.toggle('no-room', room < 74);
  };
  fit();
  t.watch = new ResizeObserver(fit);
  t.watch.observe(sheet);
  void sheet.offsetWidth;
  t.el.classList.add('is-form');
  const size = +t.el.style.getPropertyValue('--ti-fit'), x = t.el.clientWidth - wide * size - 26 - g.offsetLeft, up = sheet.offsetHeight - parseFloat(getComputedStyle(g).bottom) - 5;
  _tiHop(0, x, 560, 60, up).then(() => {
    if (_ti !== t) return;
    sheet.prepend(g);                                            // from here he moves with it
    g.style.transform = '';
    g.classList.add('on-sheet');
    t.busy = false;
  });
}
function _tiDraw() {
  const t = _ti, f = t.f, codes = _tiCodes(f), $ = id => document.getElementById(id);
  if (!codes.includes(f.code)) { f.code = ""; f.ch = 0; }
  const chip = (on, label, fn, sub) => `<button type="button" class="${on ? "on" : ""}" aria-pressed="${!!on}" onclick="${fn}">${label}${sub ? `<small>${sub}</small>` : ""}</button>`;
  $('tiScope').innerHTML = [["whole", "Whole Bible"], ["ot", "Old Testament"], ["nt", "New Testament"], ["gospels", "Gospels"], ["custom", "Pick books"]]
    .map(([id, label]) => chip(f.scope === id, label, `tiScope('${id}')`)).join("");
  const books = $('tiBooks');
  books.hidden = f.scope !== "custom";
  if (!books.hidden) {
    if (!books.children.length) {
      books.innerHTML = RP_BOOKS.map(b => `<button type="button" data-code="${b.code}" onclick="tiBook('${b.code}')">${b.name}</button>`).join("");
      books.scrollTop = 0;
      const first = f.books.size && books.querySelector(`[data-code="${[...f.books][0]}"]`);
      if (first) books.scrollTop = first.offsetTop - books.offsetTop - 50;
    }
    [...books.children].forEach(b => { const on = f.books.has(b.dataset.code); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  }
  const opt = (v, label, on) => `<option value="${v}"${on ? " selected" : ""}>${label}</option>`, down = '<span class="material-symbols-outlined">expand_more</span>';
  $('tiAt').innerHTML = `<label><select aria-label="Book" onchange="tiAt(this.value)">${opt("", "Just starting", !f.code)}${codes.map(c => opt(c, RP_BOOK_BY_CODE[c].name, c === f.code)).join("")}</select>${down}</label>`
    + (f.code ? `<label class="n"><select aria-label="Chapter" onchange="tiAt('${f.code}', +this.value)">${Array.from({ length: RP_BOOK_BY_CODE[f.code].ch }, (_, i) => opt(i + 1, i + 1, i + 1 === f.ch)).join("")}</select>${down}</label>` : "");
  const all = rpFlatChapters(rpSegments(_tiCfg(f)), "straight");
  const left = all.length - (f.code ? all.findIndex(c => c.code === f.code && c.ch === f.ch) + 1 : 0);
  const whens = _tiWhens(left), own = { id: "own", label: "My own date", timeframe: "custom", date: f.date };
  if (f.when !== "own" && !whens.some(w => w.id === f.when)) f.when = whens[left <= 60 ? 0 : 1].id;
  t.when = [...whens, own].find(w => w.id === f.when);
  const pace = w => { const p = _tiPlan(f, t.habit, w); return p.pace ? `${p.pace} a day` : ""; };
  $('tiWhen').innerHTML = whens.map(w => chip(f.when === w.id, w.label, `tiWhen('${w.id}')`, pace(w))).join("")
    + `<label class="${f.when === "own" ? "on" : ""}">${f.date ? _rptDate(f.date, true) : "My own date"}<small>${f.date ? pace(own) || "Pick another day" : "Pick a day"}</small><input type="date" aria-label="My own date" min="${_rpAddDays(_rpTodayKeyLocal(), 1)}" value="${f.date}" onchange="tiWhen('own', this.value)"></label>`;
  const p = t.plan = _tiPlan(f, t.habit, t.when), go = $('tiGo');
  $('tiNext').textContent = p.bad ? "" : `Next stone: ${rpFmtReading(p.next)}` + (p.anchor.wd ? `. Readings on ${_habitPlanLabel(t.habit).replace(/^Week/, "week")}.` : "");
  go.disabled = !!p.bad;
  go.innerHTML = p.bad ? p.bad : '<span class="material-symbols-outlined">flag</span>Start my trail';
}
function tiScope(id) { if (!_ti) return; _ti.f.scope = id; _tiDraw(); }
function tiBook(code) { const b = _ti?.f.books; if (!b) return; if (!b.delete(code)) b.add(code); _tiDraw(); }
function tiAt(code, ch) { if (!_ti) return; Object.assign(_ti.f, { code, ch: code ? ch || 1 : 0 }); _tiDraw(); }
function tiWhen(id, date) { if (!_ti || (id === "own" && !date)) return; _ti.f.when = id; if (id === "own") _ti.f.date = date; _tiDraw(); }

/* ---------- the trail begins ---------- */
function tiStart() {
  const t = _ti, p = t?.plan;
  if (!p || p.bad || t.busy) return;
  t.busy = true;
  const habit = t.habit, now = Date.now(), total = p.flat.length;
  const log = {};                                                // the days already kept count here too
  Object.entries(habit.entries || {}).forEach(([d, e]) => { if (e?.status === "success" && d <= p.today && d > _rpAddDays(p.today, -400)) log[d] = true; });
  const plan = {
    id: "rp_" + now.toString(36) + Math.random().toString(36).slice(2, 6),
    name: habit.name, scope: p.cfg.scope, customMode: "browse", browseBooks: [...p.cfg.browseBooks], typeText: "", refs: 2,
    split: "", verses: p.verses, timeframe: p.cfg.timeframe, customDate: p.cfg.customDate, order: "straight",
    reminderOn: false, reminderTime: "08:00", scopeLabel: rpScopeLabel(p.cfg), total,
    perDay: p.anchor.perDay, days: Math.max(1, _rpDayCount(p.anchor, total)), startDate: p.today, endDate: p.end, targetDate: p.end,
    habitId: habit.id, ownHabit: true, partners: [...(habit.accountabilityUids || habit.shareUids || [])], createdAt: now, updatedAt: now,
    mixHint: p.verses ? 1 : p.anchor.perDay, mixDays: p.verses ? 0 : p.anchor.days || 0,
    read: p.read, log, session: null, anchor: p.anchor, calendarSeeded: true,
    // Everything read before the trail is one stone behind him.
    history: p.read ? [{ date: _rpAddDays(p.today, -1), start: 0, end: p.read, sofar: true }] : []
  };
  const plans = rpLoadPlans();
  plans.forEach(x => { if (x.habitId === habit.id) { delete x.habitId; delete x.ownHabit; } });   // its finished trail
  plans.push(plan);
  rpPersistPlans(plans);
  rpSetActivePlan(plan.id, true);
  _tiAnswered(habit);
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (uid) _rpSeedHabitCalendar(plan, uid, habit.id).then(ok => { if (!ok) _showStudyToast("Couldn't add the readings to your habit calendar"); });
  if (p.read) _rptSetSeen(plan.id, 0);                           // he hops off that stone as the trail opens
  _rpOpenFromHabit(habit.id, document.getElementById('tiGo'));
  _tiClose(true);
  _rpRefreshSurfaces();
  renderHabits();
  if (t.quiz) _tiQuizAfter(t, plan, p);
}
// The quiz he held back, once the guide has walked: on the passage in the note,
// or on the chapter they just said they finished.
async function _tiQuizAfter(t, plan, p) {
  const refs = window.BibleQuiz?.refsIn?.(t.note) || (t.f.code ? rpFmtReading([rpFlatChapters([{ code: t.f.code, from: t.f.ch, to: t.f.ch }], "straight")[0]]) : "");
  if (!refs) return;
  await new Promise(r => setTimeout(r, 900));
  await rptSettled();
  if (_rpTodayShowing() && rpActivePlan()?.id === plan.id) window.BibleQuiz?.maybeOfferHabitQuiz?.({ habitId: t.habit.id, dateKey: t.dateKey, refs, kicker: "Your trail is ready", now: true });
}
