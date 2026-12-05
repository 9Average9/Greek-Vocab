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

async function showFriendSheet(uid) {
  _currentFriendSheetUid = uid;
  document.getElementById("friendSheetAvatar").innerHTML = `<span class="material-symbols-outlined">person</span>`;
  document.getElementById("friendSheetName").textContent = "";
  document.getElementById("friendSheetRank").textContent = "";
  document.getElementById("friendSheetStats").innerHTML = `<div class="fr-loading">Loading...</div>`;
  document.getElementById("friendSheetActions").innerHTML = "";
  document.getElementById("friendProfileSheet").classList.add("open");

  let u;
  try { u = await window.Friends?.getUser(uid); } catch { u = null; }
  if (_currentFriendSheetUid !== uid) return;
  if (!u) {
    document.getElementById("friendSheetStats").innerHTML = `<div class="fr-empty-sm">Couldn't load profile — <button class="lb-retry-btn" onclick="showFriendSheet('${uid}')">Retry</button></div>`;
    return;
  }

  document.getElementById("friendSheetAvatar").innerHTML = _renderAvatar(_frAvatarValue(u));
  document.getElementById("friendSheetName").textContent  = u.displayName || u.username || "User";
  document.getElementById("friendSheetRank").textContent  = _frRank(u.xp);

  const joinDate = u.joinDate ? new Date(u.joinDate).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : "—";
  const secs     = Number(u.totalStudySeconds) || 0;
  const timeStr  = secs >= 3600 ? `${Math.floor(secs/3600)}h ${Math.floor((secs%3600)/60)}m` : `${Math.floor(secs/60)}m`;
  const lessons  = Object.values(u.completedLessons || {}).filter(Boolean).length
                 + Object.values(u.completedAdvancedLessons || {}).filter(Boolean).length;
  const known    = (u.knownWords || []).length;

  const testsCount = u.testsCompleted != null
    ? u.testsCompleted
    : (u.greekVocabStats?.tests?.length || 0);
  document.getElementById("friendSheetStats").innerHTML = `
    <div class="fr-sheet-stat"><span class="material-symbols-outlined">bolt</span><div><strong>XP</strong><span>${(u.xp||0).toLocaleString()}</span></div></div>
    <div class="fr-sheet-stat"><span class="material-symbols-outlined">local_fire_department</span><div><strong>Streak</strong><span>${u.streak||0} day${u.streak!==1?"s":""}</span></div></div>
    <div class="fr-sheet-stat"><span class="material-symbols-outlined">menu_book</span><div><strong>Lessons Done</strong><span>${lessons}</span></div></div>
    <div class="fr-sheet-stat"><span class="material-symbols-outlined">translate</span><div><strong>Known Words</strong><span>${known}</span></div></div>
    <div class="fr-sheet-stat"><span class="material-symbols-outlined">quiz</span><div><strong>Tests Completed</strong><span>${testsCount}</span></div></div>
    <div class="fr-sheet-stat"><span class="material-symbols-outlined">schedule</span><div><strong>Time in App</strong><span>${timeStr}</span></div></div>
    <div class="fr-sheet-stat"><span class="material-symbols-outlined">calendar_today</span><div><strong>Member Since</strong><span>${joinDate}</span></div></div>
  `;

  const status = _frStatus(uid);
  const friendName = u.displayName || u.username || "your friend";
  let actHTML = "";
  if (status === "friend") {
    actHTML = `<button class="fr-sheet-btn fr-sheet-encourage" onclick="sendEncouragementToFriend('${uid}', this.dataset.name)" data-name="${_frEsc(friendName)}"><span class="material-symbols-outlined">notifications_active</span> Encourage to Study</button>
               <button class="fr-sheet-btn fr-sheet-remove" onclick="removeFriendAction('${uid}');closeFriendSheet()">Remove Friend</button>`;
  } else if (status === "outgoing") {
    actHTML = `<button class="fr-sheet-btn fr-sheet-pending" disabled>Request Sent</button>
               <button class="fr-sheet-cancel" onclick="cancelRequestAction('${uid}');closeFriendSheet()">Cancel Request</button>`;
  } else if (status === "incoming") {
    actHTML = `<button class="fr-sheet-btn fr-sheet-accept" onclick="acceptRequestAction('${uid}');closeFriendSheet()"><span class="material-symbols-outlined">check</span> Accept Request</button>
               <button class="fr-sheet-cancel" onclick="declineRequestAction('${uid}');closeFriendSheet()">Decline</button>`;
  } else {
    actHTML = `<button class="fr-sheet-btn fr-sheet-add" onclick="sendRequestAction('${uid}');closeFriendSheet()"><span class="material-symbols-outlined">person_add</span> Add Friend</button>`;
  }
  document.getElementById("friendSheetActions").innerHTML = actHTML;
  document.getElementById("friendProfileSheet").classList.add("open");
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
