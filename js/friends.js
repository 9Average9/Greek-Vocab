// Friends: friend lists, requests and friend sheets.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

function _frRank(xp) {
  let title = FRIEND_RANKS[0].title;
  for (const r of FRIEND_RANKS) { if ((xp || 0) >= r.xp) title = r.title; }
  return title;
}

function _frEsc(str) {
  return String(str || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function _frAvatarValue(u) {
  return u?.avatar || "school";
}

function _frStatus(uid) {
  if (friendsList.includes(uid))       return "friend";
  if (friendRequestsOut.includes(uid)) return "outgoing";
  if (friendRequestsIn.includes(uid))  return "incoming";
  return "none";
}

function updateFriendsBadge() {
  const count = (friendRequestsIn || []).length;
  ["commFriendsBadge", "friendsReqTabBadge"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = count > 0 ? String(count) : "";
    el.classList.toggle("hidden", count === 0);
  });
}

// Friends live in the Inbox now (its Friends and Find tabs). These names stay
// for the older buttons and links that open them.
function showFriendsModal(tab) {
  if (_isDesktopStudyShell()) return;
  const user = window.Auth?.getCurrentUser();
  if (!user && _authReady) { showAuthModal?.(); return; }
  openNotifications(tab === "find" ? "find" : "friends");
}

function hideFriendsModal() { closeNotifications(); }

function switchFriendsTab(tab) {
  if (tab === "requests") tab = "friends";
  _friendsTab = tab === "find" ? "find" : "friends";
  if (!window.Auth?.getCurrentUser()) {
    const pane = document.querySelector(`#notifPanel .ib-pane[data-ib="${_friendsTab}"] .fr-list:last-of-type`);
    if (pane) pane.innerHTML = '<div class="fr-loading">Loading...</div>';
    return;
  }
  _frRerender();
}

// Repaint whichever friends tab is showing.
function _frRerender() {
  if (!document.getElementById("notifPanel")?.classList.contains("open")) return;
  if (typeof _inboxTab !== "undefined" && _inboxTab === "alerts") return;
  if (_friendsTab === "find") renderFindFriends(_browseSearch);
  else { renderFriendRequests(); renderFriendsList(); }
}

function _frLocalDay(offset = 0) {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// A short line under a friend's name: when they last studied, else their rank.
function _frSubline(u) {
  const last = String(u.lastStudyDate || "").slice(0, 10);
  if (last && last === _frLocalDay(0)) return "Studied today";
  if (last && last === _frLocalDay(-1)) return "Studied yesterday";
  return _frRank(u.xp);
}

// A streak only counts while it's current. Newer apps save the moment it
// ends (streakUntilMs, right in any time zone); older ones only the last
// study date, checked against today and yesterday here.
function _frStreak(u) {
  if (Number(u.streakUntilMs) > 0) return Date.now() < Number(u.streakUntilMs) ? (Number(u.streak) || 0) : 0;
  const last = String(u.lastStudyDate || "").slice(0, 10);
  const live = last === _frLocalDay(0) || last === _frLocalDay(-1);
  return live ? (Number(u.streak) || 0) : 0;
}

function _frCardHTML(u, status) {
  const name = _frEsc(u.displayName || u.username || "User");
  const uid = _frEsc(u.uid);
  let actions = "";
  if (status === "friend") {
    const st = _frStreak(u);
    actions = `<span class="fr-streak${st ? "" : " off"}" aria-label="${st}-day streak"><span class="material-symbols-outlined">local_fire_department</span>${st}</span>`;
  } else if (status === "outgoing") {
    actions = `<button class="fr-action-btn fr-pending" onclick="event.stopPropagation();cancelRequestAction('${uid}')">Pending ×</button>`;
  } else if (status === "incoming") {
    actions = `<button class="fr-action-btn fr-accept" data-accept-uid="${uid}" onclick="event.stopPropagation();acceptRequestAction('${uid}')">Accept</button>
               <button class="fr-action-btn fr-decline" aria-label="Decline" onclick="event.stopPropagation();declineRequestAction('${uid}')"><span class="material-symbols-outlined">close</span></button>`;
  } else {
    actions = `<button class="fr-action-btn fr-add" onclick="event.stopPropagation();sendRequestAction('${uid}')"><span class="material-symbols-outlined">person_add</span>Add</button>`;
  }
  return `<div class="fr-card" data-name="${name.toLowerCase()}" onclick="showFriendSheet('${uid}')">
    <div class="fr-card-avatar">${_renderAvatar(_frAvatarValue(u))}</div>
    <div class="fr-card-info"><span class="fr-card-name">${name}</span><span class="fr-card-rank">${_frEsc(_frSubline(u))}</span></div>
    <div class="fr-card-actions">${actions}</div>
  </div>`;
}

function _frSetLabel(id, text, show = true) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.hidden = !show;
}

async function renderFriendsList() {
  const el = document.getElementById("friendsListEl");
  if (!el) return;
  _frSetLabel("ibFriendsLbl", friendsList.length ? `Friends · ${friendsList.length}` : "Friends");
  if (!friendsList.length) {
    el.innerHTML = `<div class="fr-empty"><span class="material-symbols-outlined">group</span><p>No friends yet</p><p class="fr-empty-sub">Find people in the Find tab, or share your link.</p></div>`;
    return;
  }
  if (!el.querySelector(".fr-card")) el.innerHTML = `<div class="fr-loading">Loading...</div>`;
  try {
    const users = (await Promise.all(friendsList.map(uid => window.Friends?.getUser(uid))))
      .filter(Boolean)
      .sort((a, b) => (_frStreak(b) - _frStreak(a)) || (a.displayName || a.username || '').localeCompare(b.displayName || b.username || ''));
    el.innerHTML = users.map(u => _frCardHTML(u, "friend")).join("") || `<div class="fr-empty"><p>Couldn't load friends</p></div>`;
    inboxFilterFriends(document.getElementById("ibFriendFilter")?.value || "");
  } catch {
    el.innerHTML = `<div class="fr-empty"><p>Couldn't load — <button class="lb-retry-btn" onclick="renderFriendsList()">Retry</button></p></div>`;
  }
}

// Narrow the Friends tab to names containing the typed text.
function inboxFilterFriends(q) {
  const needle = String(q || "").trim().toLowerCase();
  document.querySelectorAll("#friendsListEl .fr-card, #requestsInList .fr-card, #requestsOutList .fr-card").forEach(c => {
    c.hidden = !!needle && !(c.dataset.name || "").includes(needle);
  });
}

let _frFindSeq = 0;
async function renderFindFriends(q = "") {
  const el = document.getElementById("findFriendsList");
  if (!el) return;
  const seq = ++_frFindSeq;
  el.innerHTML = `<div class="fr-loading">Loading...</div>`;
  const me = window.Auth?.getCurrentUser();
  if (!me) return;
  _frSetLabel("ibFindLbl", q.trim() ? "Results" : "People on Rhēma");
  try {
    const users = q.trim()
      ? await (window.Friends?.searchUsers(q.trim(), me.uid) || Promise.resolve([]))
      : await (window.Friends?.getAllUsers(me.uid) || Promise.resolve([]));
    if (seq !== _frFindSeq) return;
    const visible = users.filter(u => !friendsList.includes(u.uid));
    if (!visible.length) {
      el.innerHTML = `<div class="fr-empty"><span class="material-symbols-outlined">search_off</span><p>No one found</p><p class="fr-empty-sub">Names match from the start and are case-sensitive.</p></div>`;
      return;
    }
    el.innerHTML = visible.map(u => _frCardHTML(u, _frStatus(u.uid))).join("");
  } catch {
    if (seq !== _frFindSeq) return;
    el.innerHTML = `<div class="fr-empty"><p>Couldn't load — <button class="lb-retry-btn" onclick="renderFindFriends(_browseSearch)">Retry</button></p></div>`;
  }
}

async function renderFriendRequests() {
  const inEl  = document.getElementById("requestsInList");
  const outEl = document.getElementById("requestsOutList");
  if (!inEl || !outEl) return;

  _frSetLabel("ibReqLbl", `Requests · ${friendRequestsIn.length}`, friendRequestsIn.length > 0);
  if (!friendRequestsIn.length) {
    inEl.innerHTML = "";
  } else {
    if (!inEl.querySelector(".fr-card")) inEl.innerHTML = `<div class="fr-loading">Loading...</div>`;
    try {
      const users = (await Promise.all(friendRequestsIn.map(uid => window.Friends?.getUser(uid)))).filter(Boolean);
      inEl.innerHTML = users.map(u => _frCardHTML(u, "incoming")).join("");
    } catch { inEl.innerHTML = `<div class="fr-empty-sm">Couldn't load — <button class="lb-retry-btn" onclick="renderFriendRequests()">Retry</button></div>`; }
  }

  _frSetLabel("frOutgoingLabel", `Sent · ${friendRequestsOut.length}`, friendRequestsOut.length > 0);
  if (!friendRequestsOut.length) {
    outEl.innerHTML = "";
  } else {
    if (!outEl.querySelector(".fr-card")) outEl.innerHTML = `<div class="fr-loading">Loading...</div>`;
    try {
      const users = (await Promise.all(friendRequestsOut.map(uid => window.Friends?.getUser(uid)))).filter(Boolean);
      outEl.innerHTML = users.map(u => _frCardHTML(u, "outgoing")).join("");
    } catch { outEl.innerHTML = `<div class="fr-empty-sm">Couldn't load</div>`; }
  }
  inboxFilterFriends(document.getElementById("ibFriendFilter")?.value || "");
}

// Share a link to the app so a friend can join and find you.
async function inboxShareInvite() {
  const url = "https://9average9.github.io/Greek-Vocab/";
  const name = localStorage.getItem("authDisplayName") || "";
  const text = name
    ? `Study the Bible with me on Rhēma. Add me as a friend: ${name}`
    : "Study the Bible with me on Rhēma.";
  try {
    if (navigator.share) { await navigator.share({ title: "Rhēma", text, url }); return; }
  } catch (e) { if (e?.name === "AbortError") return; }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    _showStudyToast?.("Link copied");
  } catch { _showStudyToast?.(url); }
}

// Friend profile sheet: who they are, their numbers, and (for friends) a
// dropdown of their habits with this week's days and a Cheer / Encourage button.
function _fpSheetBody() { return document.getElementById("friendSheetBody"); }

function _fpAvatarHTML(u) {
  const av = _frAvatarValue(u);
  if (av && String(av).startsWith("https://")) return `<div class="fp-av"><img src="${_frEsc(av)}" alt=""></div>`;
  const name = String(u.displayName || u.username || "").trim();
  const letter = _frEsc((name.match(/\p{L}|\p{N}/u) || ["?"])[0].toUpperCase());
  const hues = typeof INBOX_AVATAR_HUES !== "undefined" ? INBOX_AVATAR_HUES : [215];
  let h = 0;
  for (const ch of String(u.uid || name)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return `<div class="fp-av" style="--fp-h:${hues[h % hues.length]}">${letter}</div>`;
}

function _fpStudiedPill(u) {
  const last = String(u.lastStudyDate || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(last)) return "";
  if (last >= _frLocalDay(0)) return `<span class="fp-pill g"><span class="material-symbols-outlined">check_circle</span>Studied today</span>`;
  if (last === _frLocalDay(-1)) return `<span class="fp-pill"><span class="material-symbols-outlined">history</span>Studied yesterday</span>`;
  const d = new Date(`${last}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `<span class="fp-pill"><span class="material-symbols-outlined">history</span>Last studied ${d}</span>`;
}

function _fpRankHTML(xp) {
  const ranks = typeof PROFILE_RANKS !== "undefined" ? PROFILE_RANKS : FRIEND_RANKS;
  xp = Number(xp) || 0;
  let i = 0;
  ranks.forEach((r, k) => { if (xp >= r.xp) i = k; });
  const cur = ranks[i], next = ranks[i + 1];
  const pct = next ? Math.max(3, Math.min(100, Math.round((xp - cur.xp) / (next.xp - cur.xp) * 100))) : 100;
  const sub = next ? `${(next.xp - xp).toLocaleString()} XP to ${_frEsc(next.title)}` : "Top rank";
  return `<div class="fp-card fp-rank"><div class="fp-rank-top">${_frEsc(cur.title)}<small>${sub}</small></div><div class="fp-bar"><i style="width:${pct}%"></i></div></div>`;
}

function _fpHabitRowHTML(uid, h) {
  const today = _habitTodayKey();
  const days = _habitLastSevenDays(h);
  const cells = days.map(d => `<i class="${d.status}${d.date === today ? " today" : ""}" title="${_frEsc(d.date)}"></i>`).join("");
  const streak = _habitCurrentStreak(h.entries || {}, h);
  const doneToday = _habitEntryStatus(h.entries, today) === "success";
  const sent = _habitEncouragedToday(uid, h.id || "");
  const btn = sent
    ? `<button type="button" class="fp-mini sent" disabled><span class="material-symbols-outlined">check_circle</span><span>Sent</span></button>`
    : `<button type="button" class="fp-mini${doneToday ? " p" : ""}" onclick="sendFriendHabitEncouragement(event,'${_frEsc(uid)}','${_frEsc(h.id || "")}')"><span>${doneToday ? "Cheer" : "Encourage"}</span></button>`;
  return `<div class="fp-hb" style="--rc:${_habitCardColor(h)}">
    <span class="fp-ri"><span class="material-symbols-outlined">${_frEsc(h.icon || "menu_book")}</span></span>
    <div class="mid"><b>${_frEsc(h.name || "Habit")}</b><div class="fp-wk" aria-label="This week">${cells}</div></div>
    <span class="fp-st" title="Current streak"><span class="material-symbols-outlined">local_fire_department</span>${streak}</span>
    ${btn}
  </div>`;
}

function _fpHabitsHTML(uid, habits, firstName) {
  if (!habits.length) {
    return `<div class="fp-card fp-habits"><button type="button" class="fp-hb-head" disabled style="--rc:#16a34a">
      <span class="fp-ri"><span class="material-symbols-outlined">task_alt</span></span>
      <span class="t"><b>No habits yet</b><small>${_frEsc(firstName)} hasn't started a habit.</small></span></button></div>`;
  }
  const today = _habitTodayKey();
  const month = today.slice(0, 7);
  const plannedToday = habits.filter(h => _habitPlannedOn(h, today));
  const doneToday = plannedToday.filter(h => _habitEntryStatus(h.entries, today) === "success").length;
  const checkins = habits.reduce((n, h) =>
    n + Object.entries(_habitStatusByDate(h.entries || {})).filter(([k, s]) => k.startsWith(month) && s === "success").length, 0);
  const parts = [];
  if (plannedToday.length) parts.push(`${doneToday} of ${plannedToday.length} done today`);
  else parts.push("Rest day today");
  parts.push(`${checkins} check-in${checkins === 1 ? "" : "s"} this month`);
  return `<div class="fp-card fp-habits" id="fpHabits">
    <button type="button" class="fp-hb-head" style="--rc:#16a34a" aria-expanded="false" onclick="fpToggleHabits(this)">
      <span class="fp-ri"><span class="material-symbols-outlined">task_alt</span></span>
      <span class="t"><b>${habits.length} habit${habits.length === 1 ? "" : "s"}</b><small>${parts.join(" · ")}</small></span>
      <span class="fp-chev"><span class="material-symbols-outlined">expand_more</span></span>
    </button>
    <div class="fp-hb-list">${habits.map(h => _fpHabitRowHTML(uid, h)).join("")}
      <button type="button" class="fp-all" onclick="showFriendHabitsModal('${_frEsc(uid)}')">See full habit cards</button>
    </div>
  </div>`;
}

function fpToggleHabits(btn) {
  const card = btn.closest(".fp-habits");
  const open = card.classList.toggle("open");
  btn.setAttribute("aria-expanded", open ? "true" : "false");
}

function _fpActionsHTML(uid, status, friendName) {
  const id = _frEsc(uid);
  if (status === "friend") {
    return `<button class="fp-btn" onclick="sendEncouragementToFriend('${id}', this.dataset.name)" data-name="${_frEsc(friendName)}"><span class="material-symbols-outlined">notifications_active</span><span>Encourage to study</span></button>
      <button class="fp-link red" onclick="if(confirm('Remove this friend?')){removeFriendAction('${id}');closeFriendSheet()}">Remove friend</button>`;
  }
  if (status === "outgoing") {
    return `<button class="fp-btn muted" disabled><span class="material-symbols-outlined">schedule</span><span>Request sent</span></button>
      <button class="fp-link" onclick="cancelRequestAction('${id}');closeFriendSheet()">Cancel request</button>`;
  }
  if (status === "incoming") {
    return `<button class="fp-btn green" onclick="acceptRequestAction('${id}');closeFriendSheet()"><span class="material-symbols-outlined">check</span><span>Accept request</span></button>
      <button class="fp-link" onclick="declineRequestAction('${id}');closeFriendSheet()">Decline</button>`;
  }
  return `<button class="fp-btn" onclick="sendRequestAction('${id}');closeFriendSheet()"><span class="material-symbols-outlined">person_add</span><span>Add friend</span></button>`;
}

async function showFriendSheet(uid) {
  _currentFriendSheetUid = uid;
  const sheet = document.getElementById("friendProfileSheet");
  const body = _fpSheetBody();
  if (!sheet || !body) return;
  const accent = getComputedStyle(sheet).getPropertyValue("--secondary-color").trim();
  if (typeof _habitInk === "function" && accent) sheet.style.setProperty("--fp-ink", _habitInk(accent));
  body.innerHTML = `<div class="fp-load">Loading…</div>`;
  body.scrollTop = 0;
  sheet.classList.add("open");

  const status = _frStatus(uid);
  let u, habits = null;
  try {
    [u, habits] = await Promise.all([
      window.Friends?.getUser(uid),
      status === "friend" ? (window.Habits?.getFriendHabits?.(uid) || Promise.resolve([])).catch(() => null) : Promise.resolve(null)
    ]);
  } catch { u = null; }
  if (_currentFriendSheetUid !== uid) return;
  if (!u) {
    body.innerHTML = `<div class="fp-load">Couldn't load this profile.<br><button class="lb-retry-btn" onclick="showFriendSheet('${_frEsc(uid)}')">Retry</button></div>`;
    return;
  }
  if (habits && typeof _friendsHabitsCache !== "undefined") _friendsHabitsCache[uid] = { profile: u, habits };

  const name = u.displayName || u.username || "User";
  const firstName = name.split(/\s+/)[0];
  const rank = _frRank(u.xp);
  const handle = u.username && u.username !== u.displayName ? `@${_frEsc(u.username)} · ` : "";
  const joined = u.joinDate ? new Date(u.joinDate) : null;
  const joinedPill = joined && !isNaN(joined)
    ? `<span class="fp-pill"><span class="material-symbols-outlined">calendar_today</span>Joined ${joined.toLocaleDateString("en-US", { month: "short", year: "numeric" })}</span>` : "";
  const streak = _frStreak(u);
  const secs = Number(u.totalStudySeconds) || 0;
  const timeStr = secs >= 3600 ? `${Math.floor(secs / 3600)}h ${Math.floor((secs % 3600) / 60)}m` : `${Math.floor(secs / 60)}m`;
  const lessons = Object.values(u.completedLessons || {}).filter(Boolean).length
                + Object.values(u.completedAdvancedLessons || {}).filter(Boolean).length;
  const known = (u.knownWords || []).length;
  const tests = u.testsCompleted != null ? Number(u.testsCompleted) || 0 : (u.greekVocabStats?.tests?.length || 0);
  const habitCount = habits ? habits.length : null;

  const row = (c, icon, label, val) =>
    `<div class="fp-row" style="--rc:${c}"><span class="fp-ri"><span class="material-symbols-outlined">${icon}</span></span><span class="t">${label}</span><b>${val}</b></div>`;

  body.innerHTML = `
    <div class="fp-head">
      ${_fpAvatarHTML(u)}
      <p class="fp-name">${_frEsc(name)}</p>
      <p class="fp-sub">${handle}${_frEsc(rank)}</p>
      <div class="fp-pills">${_fpStudiedPill(u)}${joinedPill}</div>
    </div>
    <div class="fp-hero">
      <div class="fp-h"><span class="material-symbols-outlined" style="color:#ea7a12 !important">local_fire_department</span><b>${streak}</b><small>day streak</small></div>
      <div class="fp-h"><span class="material-symbols-outlined" style="color:#eab308 !important">bolt</span><b>${(Number(u.xp) || 0).toLocaleString()}</b><small>XP</small></div>
      <div class="fp-h"><span class="material-symbols-outlined" style="color:#16a34a !important">task_alt</span><b>${habitCount == null ? "—" : habitCount}</b><small>habit${habitCount === 1 ? "" : "s"}</small></div>
    </div>
    ${_fpRankHTML(u.xp)}
    ${status === "friend"
      ? `<div class="fp-lbl">Habits</div>${habits ? _fpHabitsHTML(uid, habits, firstName) : `<div class="fp-card"><div class="fp-row"><span class="t">Couldn't load habits.</span></div></div>`}`
      : ""}
    <div class="fp-lbl">Learning</div>
    <div class="fp-card">
      ${row("#2563eb", "school", "Lessons done", lessons)}
      ${row("#0d9488", "translate", "Known words", known.toLocaleString())}
      ${row("#7c3aed", "quiz", "Tests completed", tests)}
      ${row("#64748b", "schedule", "Time in app", timeStr)}
    </div>
    <div class="fp-acts">${_fpActionsHTML(uid, status, name)}</div>
    ${status !== "friend" ? `<p class="fp-note">Habits show once you're friends.</p>` : ""}`;
}

function closeFriendSheet() {
  document.getElementById("friendProfileSheet")?.classList.remove("open");
  _currentFriendSheetUid = null;
}

async function sendRequestAction(uid) {
  const me = window.Auth?.getCurrentUser();
  if (!me) return;
  // Optimistic update — show Pending immediately
  friendRequestsOut = [...new Set([...friendRequestsOut, uid])];
  updateFriendsBadge();
  _frRerender();
  const myName = localStorage.getItem("authDisplayName") || "Someone";
  const ok = await window.Friends.sendRequest(me.uid, uid, myName);
  if (!ok) {
    // Rollback on failure
    friendRequestsOut = friendRequestsOut.filter(id => id !== uid);
    updateFriendsBadge();
    _frRerender();
  }
}

async function cancelRequestAction(uid) {
  const me = window.Auth?.getCurrentUser();
  if (!me) return;
  if (await window.Friends.cancelRequest(me.uid, uid)) {
    friendRequestsOut = friendRequestsOut.filter(id => id !== uid);
    updateFriendsBadge();
    _frRerender();
  }
}

async function acceptRequestAction(uid) {
  const me = window.Auth?.getCurrentUser();
  if (!me) return;
  // Show "Accepted ✓" on any visible accept buttons for this uid
  document.querySelectorAll(`[data-accept-uid="${uid}"]`).forEach(btn => {
    btn.textContent = "Accepted ✓";
    btn.disabled = true;
    btn.style.opacity = "0.75";
  });
  // Brief delay so user sees the "Accepted" state before card disappears
  await new Promise(r => setTimeout(r, 750));
  // Optimistic update — add to friends instantly
  friendRequestsIn = friendRequestsIn.filter(id => id !== uid);
  friendsList = [...new Set([...friendsList, uid])];
  updateFriendsBadge();
  _frRerender();
  const myName = localStorage.getItem("authDisplayName") || "Someone";
  _syncFriendRequestNotifs();
  const ok = await window.Friends.acceptRequest(me.uid, uid, myName);
  if (ok) {
    _inboxRefresh();
  } else {
    // Rollback on failure
    friendRequestsIn = [...new Set([...friendRequestsIn, uid])];
    friendsList = friendsList.filter(id => id !== uid);
    updateFriendsBadge();
    _syncFriendRequestNotifs();
    _frRerender();
  }
}

async function declineRequestAction(uid) {
  const me = window.Auth?.getCurrentUser();
  if (!me) return;
  if (await window.Friends.declineRequest(me.uid, uid)) {
    friendRequestsIn = friendRequestsIn.filter(id => id !== uid);
    updateFriendsBadge();
    _syncFriendRequestNotifs();
    _frRerender();
  }
}

async function removeFriendAction(uid) {
  const me = window.Auth?.getCurrentUser();
  if (!me) return;
  if (await window.Friends.removeFriend(me.uid, uid)) {
    friendsList = friendsList.filter(id => id !== uid);
    updateFriendsBadge();
    _frRerender();
  }
}

let _frSearchTimer = null;
function onFriendsSearch(val) {
  _browseSearch = val;
  clearTimeout(_frSearchTimer);
  _frSearchTimer = setTimeout(() => renderFindFriends(val), 380);
}
