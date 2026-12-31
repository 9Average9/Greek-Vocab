/* The guide's trail news: a one-time show when friends come to the trail, and
   an invitation to read the Bible together this year. He shows off his robe in
   your color, walks a stretch of Bible reading trail, a friend hops in, you
   cheer them, and he tells you friends can see you too (it's on for everyone),
   with a button to stay hidden. It plays on a small practice trail of its own,
   so nothing in it touches your plan and no cheer is really sent.
   Uses js/reading-trail.js, js/trail-friends.js and js/guide-robe.js. */

const TT_KEY = "trailTourSeenV2";
let _tt = null;                                                  // the open show
function trailTourSeen() { try { return localStorage.getItem(TT_KEY) === "1"; } catch { return true; } }
// The days people are wishing each other a happy new year.
function _ttNewYear(d = new Date()) { return (d.getMonth() === 11 && d.getDate() >= 29) || (d.getMonth() === 0 && d.getDate() <= 20); }

/* ---------- when ---------- */
// It opens on New Year's Day, by the phone's own clock.
function trailTourOpen(now = new Date()) { return now >= new Date(2027, 0, 1); }
// Soon after opening the app, with nothing else on screen and any earlier news
// already seen on another day; otherwise the next time.
function trailTourWait() {
  if (window.top !== window || window.RHEMA_MV_SLOT || document.documentElement.classList.contains("mv-embed") || trailTourSeen() || !trailTourOpen()) return;
  const news = window.RhemaGuideNews;
  if (!news?.seen?.()) return;
  let tries = 0, calm = 0;
  const look = () => {
    if (_tt || trailTourSeen()) return;
    calm = _tfUid() && news.clear() && !document.querySelector(".ch-overlay, .modal-overlay.open, .modal.open:not(#rhemaModal), .ti, .you-sheet.in, #bibleQuizPage:not(.bq-hidden)") ? calm + 1 : 0;
    if (calm >= 3) openTrailTour(); else if (++tries < 100) setTimeout(look, 400);
  };
  setTimeout(look, 1500);
}

/* ---------- the show ---------- */
function openTrailTour() {
  if (_tt) return;
  const el = document.createElement("div");
  el.className = "tt";
  el.tabIndex = -1;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", "Read the Bible together: news from your guide");
  el.innerHTML = `<div class="tt-land"></div>
    <div class="tt-eve"><img class="tt-hills" src="${_rptSrc("summit")}" alt=""><canvas class="tt-sky"></canvas><img class="tt-clouds" src="${_rptSrc("clouds")}" alt="">
      <div class="tt-him"><img class="tt-old" data-robe="off" src="${_rptSrc("guide-cheer")}" alt=""><img class="tt-new" src="${_rptSrc("guide-cheer")}" alt=""></div></div>
    ${_ttNewYear() && !_rptStill() ? '<span class="tt-hint">Tap the sky!</span>' : ""}
    <button type="button" class="tt-skip" onclick="ttSkip()">Skip</button>
    <div class="tt-card" aria-live="polite"></div>`;
  document.body.append(el);
  _tt = { el, step: 0, busy: false, friend: { uid: "", name: "Sam", first: "Sam", color: "#14b8a6", pretend: true } };
  // A real friend's name and color, when there is one.
  const ids = typeof friendsList !== "undefined" ? friendsList.slice(0, 6) : [], t = _tt;
  t.friends = ids.length;
  Promise.all(ids.map(u => Promise.resolve(window.Friends?.getUser?.(u)).catch(() => null))).then(us => {
    const u = us.filter(x => x?.displayName).sort((a, b) => (b.color && guideHex(b.color) !== GUIDE_GOLD ? 1 : 0) - (a.color && guideHex(a.color) !== GUIDE_GOLD ? 1 : 0))[0];
    if (u && _tt === t && t.step < 3) t.friend = { uid: u.uid, name: String(u.displayName).trim(), first: String(u.displayName).trim().split(/\s+/)[0], color: guideHex(u.color) };
  });
  void el.offsetWidth;
  el.classList.add("is-in");
  el.focus({ preventScroll: true });
  _ttSparks();
  _ttStep(1);
}
function _ttSay(html, next) {
  const card = _tt.el.querySelector(".tt-card");
  card.innerHTML = `<div class="tt-in">${html}${next ? `<button type="button" class="tt-go" onclick="ttNext()">${next}</button>` : ""}</div>`;
  _tt.el.style.setProperty("--card", `${card.offsetHeight}px`);
  _tfDress(card);
  _ttSettle();
}
// Keep him in sight above the card, whatever its height.
function _ttSettle() {
  const t = _tt, road = t.road;
  if (!road || road.at === undefined || t.busy) return;
  const land = t.el.querySelector(".tt-land");
  land.classList.add("is-settling");
  clearTimeout(t.settle);
  t.settle = setTimeout(() => land.classList.remove("is-settling"), 380);
  road.go(road.at);
}
const _ttHead = (h, p, kick) => `${kick ? `<span class="tt-kick">${kick}</span>` : ""}<h2>${h}</h2>${p ? `<p>${p}</p>` : ""}`;
function ttNext() { if (_tt && !_tt.busy) _ttStep(_tt.step + 1); }
// Skipping goes straight to the one question that needs an answer.
function ttSkip() { if (_tt && _tt.step < 6) { _tt.busy = false; _ttStep(6); } }
async function _ttStep(n) {
  const t = _tt, f = t.friend, name = _rpEsc(f.first);
  t.step = n;
  t.el.dataset.step = n;
  if (n === 1) _ttSay(_ttHead("Notice anything new about me?", "I’ve got something for your Bible reading, too.", _ttNewYear() ? "Happy New Year!" : "Hey, big news!"), "Hmm, let me see…");
  else if (n === 2) {                                            // a spin, and the robe is yours
    t.busy = true;
    const him = t.el.querySelector(".tt-him");
    await Promise.race([guideRobe("trail-cheer", guideColor()).catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
    if (_tt !== t || t.step !== 2) return;
    if (!_rptStill()) him.animate?.([{ transform: "none" }, { transform: "translateY(4%) scale(1.06, .9)", offset: .14 }, { transform: "translateY(-17%) rotate(-8deg) scale(.1, 1.06)", offset: .42 }, { transform: "translateY(-17%) rotate(8deg)", offset: .62 }, { transform: "translateY(3%) scale(1.07, .92)", offset: .86 }, { transform: "none" }], { duration: 900, easing: "ease-in-out" });
    setTimeout(() => { if (_tt === t) { t.el.classList.add("is-yours"); _ttBurst(him); } }, _rptStill() ? 0 : 400);
    _ttSay(`${_ttHead("I’m wearing your color!", "You’ll see me in it all over Rhēma. Like a different one? Try it on me.")}<div class="tt-colors">${PC_COLORS.map(([c, l]) => `<button type="button" style="--c:${c}" class="${c === guideColor() ? "on" : ""}" aria-label="${l}" onclick="ttColor('${c}')"></button>`).join("")}</div>`, "Looks great!");
    t.busy = false;
  } else if (n === 3) {
    _ttLand();
    _ttSay(_ttHead("Your Bible reading trail", "Pick what to read: the whole Bible, or just one book. Each day’s reading is a stone. Finish it and I hop to the next, all the way up to the summit."), "Let’s keep going");
    if (!_rptStill()) await new Promise(r => setTimeout(r, 700));
    if (_tt === t && t.step === 3) t.road.go(3);
  } else if (n === 4) {
    if (t.road.at !== 3) t.road.go(3);
    t.busy = true;
    _ttSay(_ttHead(f.pretend ? "And you can bring friends!" : "Look who’s coming!", "&nbsp;<br>&nbsp;"));
    await _ttArrive();
    if (_tt !== t || t.step !== 4) return;
    _ttSay(_ttHead(f.pretend ? "Say this is your friend Sam" : `It’s ${name}!`, `Now you can read the Bible with your friends. When ${name} is halfway through a Bible reading plan, you’ll see ${name} halfway up your trail, even if you’re in different books.`), `Say hi to ${name}`);
    t.busy = false;
    _ttSettle();
  } else if (n === 5) _ttFriendCard();
  else if (n === 6) {
    if (!t.road) _ttLand();
    if (t.road.at < 3) t.road.go(3);
    t.el.querySelector(".tt-one")?.classList.remove("is-calling");
    _ttSay(`${_ttHead("Let’s read the Bible together this year", "Friends can see you on their trails, and that can encourage them to keep reading. Only your friends see this:")}<ul class="tt-list"><li><span class="material-symbols-outlined">hiking</span>How far along your reading is</li><li><span class="material-symbols-outlined">menu_book</span>What you’re reading and what’s next</li><li><span class="material-symbols-outlined">local_fire_department</span>Your streak</li></ul>
      <button type="button" class="tt-go" onclick="ttShow(true)">Count me in!</button><button type="button" class="tt-no" onclick="ttShow(false)">Keep me hidden</button><small>Change it anytime: You, then Account.</small>`);
  }
}
function ttColor(c) {
  if (!_tt) return;
  setProfileColor(c);
  _tt.el.querySelectorAll(".tt-colors button").forEach(b => b.classList.toggle("on", b.style.getPropertyValue("--c") === c));
  const him = _tt.el.querySelector(".tt-him");
  if (!_rptStill()) him.animate?.([{ transform: "none" }, { transform: "translateY(-7%) scale(.97, 1.04)" }, { transform: "scale(1.04, .95)" }, { transform: "none" }], { duration: 420, easing: "ease-out" });
}

/* ---------- the practice trail ---------- */
function _ttLand() {
  const t = _tt, host = t.el.querySelector(".tt-land");
  if (t.road) return;
  const road = rptQuizStrip("LUK", 7, host.clientWidth), go = road.go;
  road.go = to => { if (to !== road.at) host.classList.remove("is-settling"); road.at = to; go(to); };
  t.road = road;
  host.append(road.node);
  road.trail.show(-1e6, 1e6); road.trail.show = () => {};        // it's short: all of it, down behind the card
  t.el.classList.add("on-land");
  road.go(1);
}
// The friend hops in from the side, onto the stone above.
async function _ttArrive() {
  const t = _tt, f = t.friend, road = t.road, u = road.trail.u, W = t.el.clientWidth, p = road.trail.at(4), h = 80 * u, b = document.createElement("button");
  await guideRobe("trail-jump", f.color).catch(() => {});
  if (_tt !== t || t.step !== 4) return;
  t.el.querySelector(".tt-folk")?.remove();
  const folk = document.createElement("div");
  folk.className = "tf-folk tt-folk";
  b.type = "button"; b.className = "tf-one tt-one";
  b.style.cssText = `left:${p.x}px;top:${p.y + 4 * u}px;--c:${f.color};--ink:${_tfInk(f.color)};--h:${h}px;--w:${h * 263 / 347}px`;
  b.setAttribute("aria-label", `Say hi to ${f.first}`);
  b.innerHTML = `<span class="tf-shade"></span><span class="tf-fig"><img data-pic="trail-cheer" data-c="${f.color}" alt=""><img class="j" data-pic="trail-jump" data-c="${f.color}" alt=""></span><span class="tf-name">${_rpEsc(f.first)}</span>`;
  b.onclick = () => { if (_tt?.step === 4) ttNext(); };
  folk.append(b);
  road.front.append(folk);
  _tfDress(folk);
  if (_rptStill()) { b.classList.add("is-calling"); return; }
  const fig = b.querySelector(".tf-fig"), from = p.x < W / 2 ? -p.x - 60 : W - p.x + 60, hops = 3, ms = 430;
  await new Promise(done => {
    const t0 = performance.now(), end = setTimeout(done, hops * ms + 1500);
    const step = now => {
      const k = Math.max(0, (now - t0) / ms);
      if (_tt !== t || !b.isConnected) { clearTimeout(end); done(); return; }
      if (k >= hops) { b.style.translate = ""; fig.style.transform = ""; b.classList.remove("is-up"); clearTimeout(end); done(); return; }
      const i = Math.floor(k), a = _rptSeg(k % 1, .16, .9), way = (i + _rptEase.io(a)) / hops;
      b.classList.toggle("is-up", a > 0 && a < 1);
      b.style.translate = `${from * (1 - way)}px ${(1 - way) * 26 * u}px`;
      fig.style.transform = `translate3d(0,${-Math.sin(a * Math.PI) * 34 * u}px,0) scaleX(${from > 0 ? -1 : 1})`;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  if (_tt !== t) return;
  b.classList.add("is-calling"); _ttBurst(b);
  _ttFive(b);
}
// They're happy to see each other: both guides jump at once.
function _ttFive(b) {
  if (_rptStill()) return;
  const jump = [0, -24, 0, -13, 0].map(y => ({ transform: `translate3d(0,${y}px,0)` })), how = { duration: 820, easing: "ease-in-out" };
  b.querySelector(".tf-fig").animate?.(jump, how);
  _tt.road.node.querySelector(".rpt-actor img")?.parentElement.animate?.(jump, how);
}
function _ttFriendCard() {
  const t = _tt, f = t.friend, name = _rpEsc(f.first);
  t.el.querySelector(".tt-one")?.classList.remove("is-calling");
  _ttSay(`<div class="tt-friend" style="--c:${f.color}"><div class="tf-head">${_tfFace(f)}<div><strong>${_rpEsc(f.name)}</strong><small>Just for practice</small></div><b class="tf-pct">50%</b></div><span class="tf-bar"><i style="width:50%"></i></span>
    <div class="tf-facts"><span><i>Now reading</i><b>Luke 5–6</b></span><span><i>Up next</i><b>Luke 7–8</b></span></div></div>
    <p class="tt-tip">Tap a friend to see where they are in the Bible, and cheer them on.</p><button type="button" class="tt-go" onclick="ttCheer()"><span class="material-symbols-outlined">celebration</span>Cheer ${name} on</button>`);
}
function ttCheer() {
  const t = _tt, b = t?.el.querySelector(".tt-one");
  if (!t || t.step !== 5) return;
  if (b) { _ttBurst(b); if (!_rptStill()) b.querySelector(".tf-fig").animate?.([0, -26, 0, -15, 0].map(y => ({ transform: `translate3d(0,${y}px,0)` })), { duration: 850, easing: "ease-in-out" }); }
  t.road?.cheer();
  _ttSay(_ttHead("That can make someone’s day!", `Some days it’s hard to keep reading. On the real trail, ${_rpEsc(t.friend.first)} would get a note that you’re cheering. You can cheer each friend once a day.`), "I love it");
}

/* ---------- the answer ---------- */
function ttShow(on) {
  const t = _tt;
  if (!t || t.step !== 6) return;
  try { localStorage.setItem(TT_KEY, "1"); } catch {}
  tfSetHidden(!on);
  t.step = 7;
  t.el.dataset.step = 7;
  const plan = !!rpActivePlan() && !_rpPlanStatus(_rpNormalizePlan(rpActivePlan())).done, hid = on ? "" : "You’re hidden. ";
  if (on) { [0, 240, 520].forEach((ms, i) => setTimeout(() => _tt === t && _ttBurst([...t.el.querySelectorAll(".rpt-actor, .tt-one"), t.el][i % 2] || t.el), ms)); t.road?.cheer(); }
  if (!plan) _ttSay(`${_ttHead("Start your Bible reading", `${hid}Pick what you’d like to read this year. Even a chapter a day counts! I’ll meet you at the first stone.`)}<button type="button" class="tt-go" onclick="ttDone('new')"><span class="material-symbols-outlined">flag</span>Start my trail</button><button type="button" class="tt-no" onclick="ttDone('')">Maybe later</button>`);
  else if (!t.friends) _ttSay(`${_ttHead("Who will you read with this year?", `${hid}Ask a friend to read the Bible with you, and cheer each other on all the way up.`)}<button type="button" class="tt-go" onclick="ttDone('friend')"><span class="material-symbols-outlined">person_add</span>Add a friend</button><button type="button" class="tt-no" onclick="ttDone('trail')">See my trail</button>`);
  else _ttSay(`${_ttHead("See you on the trail!", `${hid}Read a little today, then cheer on a friend. They’ll show up as soon as they’ve heard the news too.`)}<button type="button" class="tt-go" onclick="ttDone('trail')"><span class="material-symbols-outlined">hiking</span>See my trail</button><button type="button" class="tt-no" onclick="ttDone('')">Maybe later</button>`);
}
function ttDone(where) {
  const t = _tt;
  if (!t) return;
  _tt = null;
  t.el.classList.remove("is-in");
  setTimeout(() => t.el.remove(), 380);
  if (where && document.getElementById("rhemaModal")?.classList.contains("open")) closeRhema();
  if (where === "new") openReadingPlanPage("new");
  else if (where === "trail") openReadingPlanPage("today");
  else if (where === "friend") openNotifications("find");
}

/* ---------- sparkle ---------- */
function _ttBurst(at) {
  if (_rptStill()) return;
  const s = document.createElement("span");
  s.className = "tt-burst";
  s.innerHTML = Array.from({ length: 16 }, (_, i) => `<i style="--a:${i * 22.5}deg;--d:${70 + i * 37 % 52}px;--k:${["#ffd451", "#ff7aa8", "#7cc4ff", "#fff"][i % 4]}"></i>`).join("");
  at.append(s);
  setTimeout(() => s.remove(), 1100);
}
// Fireworks over the hills (stars that only twinkle outside the new year). The
// new year's number goes up in lights, and a tap on the sky sets one off.
function _ttYearDots(W) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), w = Math.min(W * .74, 340), h = w * .42, d = new Date(), out = [];
  c.width = w; c.height = h;
  g.font = `900 ${h * .92}px Inter, system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(String(d.getFullYear() + (d.getMonth() === 11 ? 1 : 0)), w / 2, h / 2, w);
  const px = g.getImageData(0, 0, c.width, c.height).data, gap = 7;
  for (let y = 2; y < c.height; y += gap) for (let x = 2; x < c.width; x += gap) if (px[(y * c.width + x) * 4 + 3] > 120) out.push([x - w / 2, y - h / 2]);
  return out;
}
function _ttSparks() {
  const t = _tt, cv = t.el.querySelector(".tt-sky"), g = cv.getContext("2d");
  if (!g || _rptStill()) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, party = _ttNewYear();
  cv.width = W * dpr; cv.height = H * dpr;
  let next = 0, k = 0, year = 0;
  const dots = party ? _ttYearDots(W) : [];
  t.el.querySelector(".tt-eve").addEventListener("pointerdown", e => {
    const r = cv.getBoundingClientRect();
    t.el.querySelector(".tt-hint")?.classList.add("is-done");
    if (e.target.closest(".tt-him")) { t.el.querySelector(".tt-him").animate?.([0, -30, 0, -14, 0].map(y => ({ transform: `translateY(${y}px)` })), { duration: 700, easing: "ease-in-out" }); }
    if (live.length < 14) live.push({ t0: performance.now(), x: e.clientX - r.left, y: e.clientY - r.top, c: hue[++k % 5], n: 30, r: 76 });
  });
  const live = [], hue = ["#ffd451", "#ff8fb4", "#8fd0ff", "#c6a6ff", "#9df0c0"];
  const draw = now => {
    if (_tt !== t || t.el.classList.contains("on-land") || !cv.isConnected) return;
    if (now > next) { next = now + (party ? 620 : 1500); k++; live.push({ t0: now, x: W * (.12 + (k * 37 % 77) / 100), y: H * (.13 + (k * 23 % 30) / 100), c: hue[k % 5], n: party ? 26 : 5, r: party ? 58 + k * 13 % 34 : 13 }); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    for (let i = live.length - 1; i >= 0; i--) {
      const b = live[i], p = (now - b.t0) / 1500;
      if (p >= 1) { live.splice(i, 1); continue; }
      const d = b.r * _rptEase.out(p);
      g.globalAlpha = Math.pow(1 - p, 1.4); g.fillStyle = g.strokeStyle = b.c; g.lineWidth = 2; g.lineCap = "round";
      for (let j = 0; j < b.n; j++) {
        const a = j / b.n * 6.283, q = d * (j % 2 ? 1 : .66), x = b.x + Math.cos(a) * q, y = b.y + Math.sin(a) * q + 22 * p * p;
        g.beginPath(); g.moveTo(b.x + Math.cos(a) * q * .82, b.y + Math.sin(a) * q * .82 + 18 * p * p); g.lineTo(x, y); g.stroke();
      }
    }
    // The year: sparks fly out from the middle, hang there twinkling, and fall.
    if (dots.length) {
      year ||= now + 900;
      const p = (now - year) / 5200;
      if (p >= 1.25) year = now;
      else if (p > 0 && p < 1) {
        const out = _rptEase.out(Math.min(1, p / .17)), fall = Math.max(0, (p - .74) / .26);
        dots.forEach(([x, y], i) => {
          g.globalAlpha = (1 - fall) * (.68 + .32 * Math.sin(now / 130 + i * 2.4));
          g.fillStyle = i % 9 ? "#ffe08a" : "#fff";
          g.beginPath(); g.arc(W / 2 + x * out, H * .2 + y * out + fall * fall * (46 + i * 13 % 40), 2.1, 0, 6.283); g.fill();
        });
      }
    }
    g.globalAlpha = 1;
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
