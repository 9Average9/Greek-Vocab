/* Friends on the trail. Each friend's guide stands on your trail as far up as
   they are through their own plan, in a robe of their profile color. What
   friends can see is one small doc (users/{uid}/friendTrail/me) with where each
   plan is, never the plans themselves; "Keep me hidden" empties it.
   js/reading-trail.js draws the trail, js/guide-robe.js paints the robes. */

const TF_SENT_KEY = "tf_sent_v1", TF_HIDE_KEY = "tf_hidden_v1", TF_SEEN_KEY = "tf_friends_v1", TF_CHEER_KEY = "tf_cheers_v1", TF_WAIT_KEY = "tf_hide_waiting_v1", TF_NEWS_KEY = "tf_news_v1";
function _tfRead(key) { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; } }
function _tfWrite(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} }
function _tfUid() { return (typeof _guestMode !== "undefined" && _guestMode) ? "" : window.Auth?.getCurrentUser?.()?.uid || ""; }

/* ---------- what friends see of you ---------- */
function _tfPlanShare(p) {
  const st = _rpPlanStatus(p), a = p.anchor, wd = a.wd, log = p.log || {};
  const days = (p.history || []).filter(h => !h.sofar).map(h => h.date), start = _rpKeyOf(new Date(p.createdAt || Date.now()));
  const out = {
    id: p.id, name: String(p.name || "Reading plan").slice(0, 60), done: st.done,
    n: a.idx < st.total ? Math.round(_rpDayCount(a, st.total) * st.total / (st.total - a.idx)) : 1,    // readings in all of it
    size: p.verses ? new Set(st.flat.map(x => x.code + x.ch)).size : st.total,
    f: st.total ? Math.round(st.read / st.total * 1e4) / 1e4 : 0,
    at: days.reduce((m, d) => d > m ? d : m, start)
  };
  if (p.id === _rpActiveId()) out.cur = true;                    // the one your trail shows
  if (st.next) {
    const to = Math.min(st.total, Math.max(st.next.end + 1, _rpDayStart(a, st.flat, st.next.j + 2)));
    out.now = rpFmtReading(st.next.chapters);
    if (st.next.end < st.total) out.next = rpFmtReading(st.flat.slice(st.next.end, to));
    out.streak = _rpStreak(p);
    if (out.streak) {                                            // the last day it still counts without another reading
      let d = log[st.today] ? _rpAddDays(st.today, 1) : st.today;
      for (let i = 0; i < 7 && !_rpReadsOn(wd, d); i++) d = _rpAddDays(d, 1);
      out.to = d;
    }
  }
  return out;
}
function tfShareData() {
  if (tfHidden()) return { hidden: true, plans: [] };
  const plans = rpLoadPlans().filter(p => p.anchor).map(p => { try { return _tfPlanShare(p); } catch { return null; } }).filter(Boolean);
  return { hidden: false, plans: plans.sort((a, b) => a.at < b.at ? 1 : a.at > b.at ? -1 : b.size - a.size).slice(0, 6) };
}
function tfHidden() { return _tfRead(TF_HIDE_KEY) === true; }
// Hidden on one phone is hidden on all of them: ask the account before the
// first save, and don't share anything until it has answered.
let _tfMine = null;
function _tfAskMine(uid) {
  if (_tfMine?.uid === uid) return _tfMine.p;
  const p = Promise.resolve(window.Friends?.getTrail?.(uid)).then(d => {
    if (d === undefined) throw new Error("no answer");
    if (d && !_tfRead(TF_WAIT_KEY)) _tfWrite(TF_HIDE_KEY, d.hidden === true);
    _tfSyncSwitch();
    return d ? "shared" : "new";
  }).catch(() => { _tfMine = null; return false; });
  _tfMine = { uid, p };
  return p;
}
let _tfTimer = 0;
function tfShareSoon(ms = 2500) { clearTimeout(_tfTimer); _tfTimer = setTimeout(tfShare, ms); }
async function tfShare() {
  const uid = _tfUid();
  if (!uid || window.RHEMA_MV_SLOT || !window.Friends?.saveTrail) return false;
  const mine = await _tfAskMine(uid);
  if (!mine) return false;
  if (mine === "new" && !trailTourSeen()) return true;           // nobody is shown before the guide has told them (js/trail-tour.js)
  tfNewsSync();
  const data = tfShareData(), key = uid + JSON.stringify(data), sent = _tfRead(TF_SENT_KEY);
  if (sent === key) return true;
  if (!data.plans.length && !data.hidden && !String(sent || "").startsWith(uid)) return true;    // nothing to show yet
  const ok = await window.Friends.saveTrail(uid, data);
  if (ok) { _tfWrite(TF_SENT_KEY, key); localStorage.removeItem(TF_WAIT_KEY); }
  return !!ok;
}
// Offline, the choice is kept and sent once there's a connection.
async function tfSetHidden(on) {
  _tfWrite(TF_HIDE_KEY, !!on); _tfWrite(TF_WAIT_KEY, true);
  _tfSyncSwitch();
  clearTimeout(_tfTimer);
  const ok = await tfShare();
  if (!ok && _tfUid()) { _showStudyToast("You’re offline. This will change as soon as you’re back online"); tfShareSoon(30000); }
  return ok;
}
// The evening news about friends (functions/trail-news.js): where you are, and
// whether you want it. Asked once, then only when something changed.
async function tfNewsSync(off) {
  const uid = _tfUid(), tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  if (!uid || !window.Friends?.trailNews) return false;
  const c = _tfRead(TF_NEWS_KEY), was = c?.uid === uid ? c : null;
  if (off === undefined) { if (was && !was.wait && was.tz === tz) return true; if (was?.wait) off = was.off; }
  else _tfWrite(TF_NEWS_KEY, { uid, tz, off, wait: true });
  _tfSyncSwitch();
  const got = await window.Friends.trailNews(uid, { tz, off });
  if (!got) return false;
  const now = _tfRead(TF_NEWS_KEY);
  if (off === undefined || now?.off === off) _tfWrite(TF_NEWS_KEY, { uid, ...got });
  _tfSyncSwitch();
  return true;
}
function _tfSyncSwitch() {
  const a = document.getElementById("tfShareToggle"), b = document.getElementById("tfNewsToggle");
  if (a) a.checked = !tfHidden();
  if (b) b.checked = _tfRead(TF_NEWS_KEY)?.off !== true;
}

/* ---------- what you see of friends ---------- */
let _tf = { uid: "", at: 0, list: [], busy: null };               // [{ uid, name, color, plans }]
const _tfPick = {};                                              // the plan you tapped under "Also reading"
function _tfHave() {
  const uid = _tfUid();
  if (_tf.uid !== uid) { const c = _tfRead(TF_SEEN_KEY); _tf = { uid, at: 0, list: uid && c?.uid === uid && Array.isArray(c.list) ? c.list : [], busy: null }; }
  return _tf;
}
// Ask how friends are doing, at most every few minutes. True when it changed.
function tfLoad(force) {
  const have = _tfHave(), ids = typeof friendsList !== "undefined" && Array.isArray(friendsList) ? friendsList.slice(0, 60) : [];
  if (!have.uid || !window.Friends?.getTrail) return Promise.resolve(false);
  if (have.busy) return have.busy;
  if (!force && Date.now() - have.at < 4 * 60000) return Promise.resolve(false);
  return have.busy = (async () => {
    const got = await Promise.all(ids.map(async uid => {
      const old = have.list.find(x => x.uid === uid);
      try {
        const d = await window.Friends.getTrail(uid);
        if (d === undefined) return old;                         // no signal: what was there stays
        if (!d || d.hidden || !d.plans?.length) return null;
        const u = await window.Friends.getUser(uid);
        return u ? { uid, name: String(u.displayName || u.username || "Friend").trim(), color: guideHex(u.color), plans: d.plans } : old;
      } catch { return old; }
    }));
    if (_tf !== have) return false;
    const list = got.filter(Boolean), changed = JSON.stringify(list) !== JSON.stringify(have.list);
    have.list = list; have.at = Date.now(); have.busy = null;
    _tfWrite(TF_SEEN_KEY, { uid: have.uid, list });
    return changed;
  })().catch(() => { have.busy = null; return false; });
}
// The longest plan they're reading. One left alone for two weeks waits behind
// the others; after a month away their guide goes home.
function _tfMain(f) {
  const today = _rpTodayKeyLocal(), ago = p => _rpDayDiff(p.at, today), big = (a, b) => b.size - a.size || (a.at < b.at ? 1 : -1);
  const open = f.plans.filter(p => !p.done), fresh = open.filter(p => ago(p) <= 14).sort(big);
  return fresh[0] || f.plans.filter(p => p.done && ago(p) <= 30).sort((a, b) => a.at < b.at ? 1 : -1)[0] || open.filter(p => ago(p) <= 30).sort(big)[0] || null;
}
function tfFriends() {
  const today = _rpTodayKeyLocal(), out = [];
  _tfHave().list.forEach(f => {
    if (typeof friendsList !== "undefined" && friendsList.length && !friendsList.includes(f.uid)) return;
    const main = _tfMain(f);
    if (!main) return;
    const plan = f.plans.find(p => p.id === _tfPick[f.uid]) || main;
    out.push({ ...f, plan, also: f.plans.filter(p => p !== plan && (!p.done || p === main) && _rpDayDiff(p.at, today) <= 30), first: f.name.split(/\s+/)[0], streak: plan.streak && plan.to >= today ? plan.streak : 0 });
  });
  const n = {};
  out.forEach(f => { n[f.first] = (n[f.first] || 0) + 1; });
  out.forEach(f => { f.tag = n[f.first] > 1 ? f.name : f.first; });
  return out.sort((a, b) => b.plan.f - a.plan.f);
}
// As far up your trail as they are up theirs.
function _tfStone(f, stones) {
  const total = stones[stones.length - 1].end, i = Math.floor(f * total + 1e-6);
  if (f >= 1 || i >= total) return stones.length;
  const k = stones.findIndex(s => i >= s.start && i < s.end);
  return k < 0 ? stones.length : k;
}

/* ---------- drawing them ---------- */
// Height next to the standing guide, so every pose is the same man.
const TF_POSES = {
  cheer: ["trail-cheer", 1, 263 / 347], land: ["trail-land", .88, 238 / 306], lean: ["lean", .98, 300 / 429], thumbs: ["thumbs", .82, 300 / 317],
  inspect: ["inspect", .84, 300 / 326], think: ["think", .86, 300 / 336], body: ["body", .78, 480 / 371], nap: ["nap-sleep", .84, 157 / 168]
};
function _tfRand(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function _tfInk(hex) {
  const l = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4));
  return .2126 * l[0] + .7152 * l[1] + .0722 * l[2] > .42 ? "#231a33" : "#fff";
}
// Pictures with data-pic (a robe picture) and data-c (a color), shown once painted.
function _tfDress(root) {
  root.querySelectorAll("img[data-pic]").forEach(im => guideRobe(im.dataset.pic, im.dataset.c).catch(() => guideRobeSrc(im.dataset.pic)).then(u => { im.src = u; im.classList.add("in"); }));
  root.querySelectorAll("i[data-pic]").forEach(e => guideRobe(e.dataset.pic, e.dataset.c).catch(() => guideRobeSrc(e.dataset.pic)).then(u => { e.style.backgroundImage = `url("${u}")`; e.classList.add("in"); }));
}
function _tfFace(f) { return `<span class="tf-face" style="--c:${f.color}"><img data-pic="trail-cheer" data-c="${f.color}" alt=""></span>`; }
// Who stands where around each stone. A few on the same one hang out: everyone
// in a different pose, picked at random each day, one of them asleep.
function _tfGroups(friends, stones, me) {
  const by = new Map();
  friends.forEach(f => { const i = _tfStone(f.plan.f, stones); by.has(i) ? by.get(i).push(f) : by.set(i, [f]); });
  return [...by].map(([i, fs]) => {
    const mine = i === me, rnd = _tfRand(_rpTodayKeyLocal() + fs.map(f => f.uid).sort().join()), mix = a => { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
    if (fs.length === 1 && !mine) return { i, mine, who: [{ f: fs[0], pose: mix(["cheer", "land", "lean"])[0], slot: 0 }], more: [] };
    const room = mine ? 3 : 4, group = mix(fs.slice()), who = group.slice(0, room), more = group.slice(who.length);
    const poses = mix(["lean", "land", "inspect", "think", "thumbs", "body", "cheer"]).slice(0, who.length);
    if (who.length + (mine ? 1 : 0) >= 3 || rnd() < .4) poses[poses.length - 1] = "nap";
    return { i, mine, who: who.map((f, k) => ({ f, pose: poses[k], slot: mine ? k + 1 : k })), more };
  });
}
// Around a stone, in phone units: on it, beside it away from the label, then
// in front along the road. x points away from the label.
const TF_SLOTS = [[0, 4], [56, 4], [0, 84], [66, 82], [66, 122]];         // the last is for "+2"
function _tfLayer(host, trail, friends, o) {
  host.querySelector(":scope > .tf-folk")?.remove();
  if (!friends.length) return null;
  const el = document.createElement("div"), u = trail.u, W = o.right - o.left, n = trail.stones.length;
  el.className = "tf-folk";
  _tfGroups(friends, trail.stones, o.me).forEach(g => {
    if (o.near && (g.i < o.near[0] || g.i > o.near[1])) return;
    const p = trail.at(g.i), side = g.i >= n ? 1 : p.x < o.width / 2 ? -1 : 1;
    const put = slot => { const [dx, dy] = TF_SLOTS[slot]; return { x: Math.max(o.left + 27 * u, Math.min(o.left + W - 27 * u, p.x + dx * side * u + (g.i >= n && !slot ? -26 * u : 0))), y: p.y + dy * u }; };
    g.who.forEach(w => {
      const [pic, k, ar] = TF_POSES[w.pose], h = o.size * k, at = put(w.slot), b = document.createElement("button");
      b.type = "button"; b.className = `tf-one is-${w.pose}`; b.dataset.uid = w.f.uid;
      b.style.cssText = `left:${at.x}px;top:${at.y}px;--c:${w.f.color};--ink:${_tfInk(w.f.color)};--h:${h}px;--w:${h * ar}px;z-index:${10 + Math.round(at.y - p.y + 40)}`;
      b.setAttribute("aria-label", `${w.f.name}, ${Math.floor(w.f.plan.f * 100)}% through ${w.f.plan.name}`);
      b.innerHTML = `<span class="tf-shade"></span><span class="tf-fig">${w.pose === "nap" ? `<span class="tf-nap"><i data-pic="${pic}" data-c="${w.f.color}"></i></span>` : `<img data-pic="${pic}" data-c="${w.f.color}" alt="">`}</span><span class="tf-name">${_rpEsc(w.f.tag)}</span>`;
      b.onclick = e => { e.stopPropagation(); o.tap(w.f.uid); };
      el.append(b);
    });
    if (g.more.length) {
      const at = put(4), b = document.createElement("button");
      b.type = "button"; b.className = "tf-more"; b.textContent = `+${g.more.length}`;
      b.style.cssText = `left:${at.x}px;top:${at.y - 14 * u}px;z-index:180`;
      b.setAttribute("aria-label", `${g.more.length} more friends here`);
      b.onclick = e => { e.stopPropagation(); _tfList(o.view(), g.who.map(w => w.f).concat(g.more)); };
      el.append(b);
    }
  });
  host.append(el);
  _tfDress(el);
  return el;
}
function _tfRow(friends, max) {
  if (!friends.length) return null;
  const el = document.createElement("div"), show = friends.length > max ? friends.slice(0, max) : friends;
  el.className = "tf-row";
  el.setAttribute("aria-label", "Friends on the trail");
  el.innerHTML = show.map(f => `<button type="button" data-uid="${_rpEsc(f.uid)}" aria-label="Go to ${_rpEsc(f.name)}">${_tfFace(f)}</button>`).join("") + (friends.length > max ? `<button type="button" class="n" aria-label="All friends on the trail">+${friends.length - max}</button>` : "");
  _tfDress(el);
  return el;
}
// Today's screen: friends within a few stones, and everyone's faces under the streak.
function tfToday() {
  const s = _rptScene, top = document.getElementById("rpTodayTop");
  if (!s?.trail || !top) return;
  const friends = tfFriends(), t = s.trail, W = s.host.clientWidth, me = s.cur;
  const sig = JSON.stringify([friends, s.sig]);
  if (s.tf !== sig || !(s.front.querySelector(":scope > .tf-folk") || !friends.length)) {
    s.tf = sig;
    _tfLayer(s.front, t, friends, { me, near: [Math.min(s.from, me) - 2, me + 3], size: 74 * t.u, width: t.o.width, left: t.o.left, right: t.o.right, tap: uid => tfCard(uid), view: () => document.getElementById("rpTodayView") });
  }
  top.querySelector(".tf-row")?.remove();
  const row = _tfRow(friends, 4);
  if (row) {
    top.append(row);
    row.onclick = e => { const b = e.target.closest("button"); if (b) b.dataset.uid ? tfGo(b.dataset.uid) : openRpTrail(s.id); };
  }
  _tfFresh();
}
// The whole trail: everyone, with their faces above the parts of the trail.
function tfWhole(w = _rptWhole) {
  if (!w?.trail) return;
  const friends = tfFriends(), t = w.trail;
  _tfLayer(w.sc.querySelector(".rpt-front"), t, friends, { me: t.cur, size: 68 * t.u, width: w.W, left: 0, right: w.W, tap: uid => tfCard(uid), view: () => w.v });
  w.v.querySelector(".tf-row")?.remove();
  const row = _tfRow(friends, 60);
  if (row) {
    w.v.querySelector(".rpt-rail").before(row);
    row.onclick = e => { const b = e.target.closest("button"); if (b) tfGo(b.dataset.uid); };
  }
  _tfFresh();
}
function _tfFresh() {
  tfLoad().then(changed => {
    if (!changed) return;
    if (_rptWhole) tfWhole();
    if (_rpTodayShowing()) tfToday();
  });
}

/* ---------- a friend's card ---------- */
function _tfView() { return _rptWhole ? _rptWhole.v : document.getElementById("rpTodayView"); }
// The trail takes you to them.
async function tfGo(uid) {
  if (!_rptWhole) { openRpTrail(_rptScene?.id); await new Promise(r => setTimeout(r, _rptStill() ? 30 : 520)); }
  const w = _rptWhole, f = tfFriends().find(x => x.uid === uid);
  if (!w || !f) return;
  tfCard(uid);
  const el = w.sc.querySelector(`.tf-one[data-uid="${CSS.escape(uid)}"]`), y = el ? parseFloat(el.style.top) : w.trail.at(_tfStone(f.plan.f, w.trail.stones)).y;
  const card = w.v.querySelector(".tf-sheet .tf-card"), room = w.H - (card?.offsetHeight || 300);
  w.sc.scrollTo({ top: Math.max(0, y - Math.max(170, room * .72)), behavior: _rptStill() ? "auto" : "smooth" });
}
function tfClose() {
  const s = document.querySelector("#readingPlanPage .tf-sheet:not(.is-out)");
  if (!s) return;
  s.classList.add("is-out");
  const sc = _rptWhole?.sc;
  setTimeout(() => { s.remove(); if (sc && !document.querySelector("#readingPlanPage .tf-sheet")) sc.style.paddingBottom = ""; }, 240);
}
function _tfSheet(view, html, label) {
  view.querySelectorAll(".tf-sheet").forEach(s => s.remove());
  const el = document.createElement("div");
  el.className = "tf-sheet";
  el.innerHTML = `<div class="tf-card" role="dialog" aria-label="${_rpEsc(label)}">${html}</div>`;
  el.onclick = e => { if (e.target === el) tfClose(); };
  view.append(el);
  const card = el.firstElementChild;
  if (_rptWhole?.v === view) _rptWhole.sc.style.paddingBottom = `${card.offsetHeight}px`;    // the lowest stones can clear the card too
  let y0 = null;                                                 // drag it down to close
  card.addEventListener("touchstart", e => { y0 = card.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  card.addEventListener("touchmove", e => { if (y0 !== null) card.style.transform = `translate3d(0,${Math.max(0, e.touches[0].clientY - y0)}px,0)`; }, { passive: true });
  card.addEventListener("touchend", e => { if (y0 === null) return; const d = e.changedTouches[0].clientY - y0; y0 = null; card.style.transform = ""; if (d > 70) tfClose(); });
  void el.offsetWidth;
  el.classList.add("is-in");
  _tfDress(el);
  return el;
}
function tfCard(uid) {
  const f = tfFriends().find(x => x.uid === uid), view = _tfView();
  if (!f || !view) return;
  const p = f.plan, name = _rpEsc(f.first), pct = p.done ? 100 : Math.floor(p.f * 100);
  const facts = p.done ? `<p class="tf-top"><span class="material-symbols-outlined">flag</span>${name} made it to the top!</p>`
    : `<div class="tf-facts"><span><i>Now reading</i><b>${_rpEsc(p.now || "")}</b></span><span><i>Up next</i><b>${_rpEsc(p.next || "The finish!")}</b></span></div>`;
  const streak = f.streak ? `<span class="tf-streak"><span class="material-symbols-outlined">local_fire_department</span>${f.streak}-day streak</span>` : "";
  const also = f.also.length ? `<div class="tf-also"><i>Also reading</i>${f.also.slice(0, 3).map(a => `<button type="button" onclick="tfOther('${_rpEsc(uid)}', '${_rpEsc(a.id)}')">${_rpEsc(a.name)}, ${a.done ? 100 : Math.floor(a.f * 100)}%</button>`).join("")}</div>` : "";
  const el = _tfSheet(view, `<div class="tf-head">${_tfFace(f)}<div><strong>${_rpEsc(f.name)}</strong><small>${_rpEsc(p.name)}</small></div><b class="tf-pct">${pct}%</b></div>
    <span class="tf-bar"><i style="width:${pct}%"></i></span>${facts}${streak}${also}<div class="tf-go"></div>`, f.name);
  el.dataset.uid = uid;
  el.style.setProperty("--c", f.color);
  _tfCheerBtn(el, f);
}
function _tfList(view, friends) {
  const el = _tfSheet(view, `<div class="tf-lhead"><strong>Hanging out here</strong></div><div class="tf-list">${friends.map(f => `<button type="button" data-uid="${_rpEsc(f.uid)}">${_tfFace(f)}<span><b>${_rpEsc(f.name)}</b><small>${_rpEsc(f.plan.name)}</small></span><span class="material-symbols-outlined">chevron_right</span></button>`).join("")}</div>`, "Friends here");
  el.querySelector(".tf-list").onclick = e => { const b = e.target.closest("button"); if (b) tfCard(b.dataset.uid); };
}
// "Also reading": their guide hops over to that plan's spot.
async function tfOther(uid, planId) {
  _tfPick[uid] = planId;
  if (_rptWhole) { tfWhole(); await tfGo(uid); } else { tfToday(); tfCard(uid); }
  _tfHop(uid);
}

/* ---------- from a notification ---------- */
// Straight to the friend it was about, with a little party around them.
async function tfVisit(uid) {
  if (!rpActivePlan()) { openReadingPlanPage(); return; }
  openReadingPlanPage("today");
  await Promise.all([Promise.race([tfLoad(true), new Promise(r => setTimeout(r, 2500))]), rptSettled()]);
  if (!_rpTodayShowing()) return;
  if (!tfFriends().some(f => f.uid === uid)) { tfToday(); return; }
  await tfGo(uid);
  await new Promise(r => setTimeout(r, _rptStill() ? 0 : 450));
  const them = document.querySelector(`#rpTrailView .tf-one[data-uid="${CSS.escape(uid)}"]`);
  if (!them) return;
  _tfHop(uid);
  [0, 260, 560].forEach(ms => setTimeout(() => them.isConnected && _ttBurst(them), ms));
}

/* ---------- cheering ---------- */
function _tfCheered(uid) { const c = _tfRead(TF_CHEER_KEY); return c?.day === _rpTodayKeyLocal() && c.to?.includes(_tfUid() + uid); }
function _tfCheerBtn(sheet, f) {
  const done = _tfCheered(f.uid), name = _rpEsc(f.first);
  sheet.querySelector(".tf-go").innerHTML = done
    ? `<p class="tf-sent"><span class="material-symbols-outlined">favorite</span>You cheered ${name} on today</p>`
    : `<button type="button" class="rp-btn rp-btn-primary" onclick="tfCheer('${_rpEsc(f.uid)}')"><span class="material-symbols-outlined">celebration</span>Cheer ${name} on</button>`;
}
function _tfHop(uid) {
  document.querySelectorAll(`#readingPlanPage .tf-one[data-uid="${CSS.escape(uid)}"] .tf-fig`).forEach(e => {
    if (!_rptStill()) e.animate?.([0, -22, 0, -13, 0].map(y => ({ transform: `translate3d(0,${y}px,0)` })), { duration: 800, easing: "ease-in-out" });
  });
}
function _tfHearts(uid) {
  if (_rptStill()) return;
  document.querySelectorAll(`#readingPlanPage .tf-one[data-uid="${CSS.escape(uid)}"], #readingPlanPage .tf-sheet[data-uid="${CSS.escape(uid)}"] .tf-face`).forEach(host => {
    for (let i = 0; i < 9; i++) {
      const s = document.createElement("span");
      s.className = "tf-heart";
      s.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="#fff" stroke-width="1.6" d="${i % 3 ? "M12 21C5 15.600 2 12.500 2 8.600A5.600 5.600 0 0 1 12 5.200 5.600 5.600 0 0 1 22 8.600C22 12.500 19 15.600 12 21z" : "M12 2l3 6.600 7.200.700-5.400 4.800 1.600 7.100L12 17.400 5.600 21.200l1.600-7.100L1.800 9.300 9 8.600z"}"/></svg>`;
      s.style.cssText = `--x:${(i - 4) * 13}px;--y:${-66 - i * 37 % 46}px;--r:${(i % 2 ? 1 : -1) * 18}deg;animation-delay:${i * 45}ms;color:${["#ff5c8a", "#ffc83d", "#ff8a4c"][i % 3]}`;
      host.append(s);
      setTimeout(() => s.remove(), 1700);
    }
  });
}
// One a day for each friend.
async function tfCheer(uid) {
  const me = _tfUid(), f = tfFriends().find(x => x.uid === uid), day = _rpTodayKeyLocal();
  if (!f || !me || _tfCheered(uid)) return;
  const keep = on => {
    const c = _tfRead(TF_CHEER_KEY), to = (c?.day === day ? c.to : []).filter(x => x !== me + uid);
    _tfWrite(TF_CHEER_KEY, { day, to: on ? [...to, me + uid] : to });
    const s = document.querySelector("#readingPlanPage .tf-sheet:not(.is-out)");
    if (s?.dataset.uid === uid) _tfCheerBtn(s, f);
  };
  keep(true);
  _tfHop(uid); _tfHearts(uid);
  const name = (typeof profileData === "object" && profileData?.displayName) || localStorage.getItem("authUsername") || "A friend";
  const ok = await window.FCM?.sendPushNotification?.(uid, "trailCheer", name, me, { planName: f.plan.name }, `trailCheer_${me}_${day}`);
  if (ok === false) { keep(false); _showStudyToast("Your cheer didn’t go through. Try again in a moment"); }
}
