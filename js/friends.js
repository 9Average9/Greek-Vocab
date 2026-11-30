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
  ["commFriendsBadge", "friendsReqTabBadge", "homeFriendsBadge"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = count > 0 ? String(count) : "";
    el.classList.toggle("hidden", count === 0);
  });
}

function showFriendsModal() {
  if (_isDesktopStudyShell()) return;
  const user = window.Auth?.getCurrentUser();
  if (!user) {
    if (!_authReady) {
      // Firebase auth still initializing — show modal with loading placeholder
      document.getElementById("friendsModal")?.classList.add("open");
      const activePane = document.querySelector(".friends-tab-pane.active");
      if (activePane) activePane.innerHTML = '<div class="fr-loading">Loading...</div>';
      return;
    }
    showAuthModal?.();
    return;
  }
  document.getElementById("friendsModal")?.classList.add("open");
  switchFriendsTab(_friendsTab);
}

function hideFriendsModal() {
  document.getElementById("friendsModal")?.classList.remove("open");
}

function friendsOverlayClick(e) {
  if (e.target.id === "friendsModal") hideFriendsModal();
}

function switchFriendsTab(tab) {
  _friendsTab = tab;
  document.querySelectorAll(".friends-tab-btn").forEach(b =>
    b.classList.toggle("active", b.dataset.tab === tab)
  );
  document.querySelectorAll(".friends-tab-pane").forEach(p =>
    p.classList.toggle("active", p.dataset.tab === tab)
  );
  const sw = document.getElementById("friendsSearchWrap");
  if (sw) sw.style.display = tab === "find" ? "" : "none";
  if (tab === "friends")  renderFriendsList();
  if (tab === "find")     renderFindFriends(_browseSearch);
  if (tab === "requests") {
    // Mark friend request notifs as read so the What's Going On dot clears
    _notifItems = _notifItems.map(n => n.type === 'friend_request' ? { ...n, read: true } : n);
    _updateNotifBadge();
    renderFriendRequests();
  }
}

function _frCardHTML(u, status) {
  const name = _frEsc(u.displayName || u.username || "User");
  const rank = _frRank(u.xp);
  let actions = "";
  if (status === "friend") {
    actions = `<button class="fr-action-btn fr-remove" onclick="event.stopPropagation();removeFriendAction('${u.uid}')">Remove</button>`;
  } else if (status === "outgoing") {
    actions = `<button class="fr-action-btn fr-pending" onclick="event.stopPropagation();cancelRequestAction('${u.uid}')">Pending ×</button>`;
  } else if (status === "incoming") {
    actions = `<button class="fr-action-btn fr-accept" data-accept-uid="${u.uid}" onclick="event.stopPropagation();acceptRequestAction('${u.uid}')">Accept</button>
               <button class="fr-action-btn fr-decline" onclick="event.stopPropagation();declineRequestAction('${u.uid}')">Decline</button>`;
  } else {
    actions = `<button class="fr-action-btn fr-add" onclick="event.stopPropagation();sendRequestAction('${u.uid}')"><span class="material-symbols-outlined">person_add</span></button>`;
  }
  return `<div class="fr-card" onclick="showFriendSheet('${u.uid}')">
    <div class="fr-card-avatar">${_renderAvatar(_frAvatarValue(u))}</div>
    <div class="fr-card-info"><span class="fr-card-name">${name}</span><span class="fr-card-rank">${rank}</span></div>
    <div class="fr-card-actions">${actions}</div>
  </div>`;
}

async function renderFriendsList() {
  const el = document.getElementById("friendsListEl");
  if (!el) return;
  if (!friendsList.length) {
    el.innerHTML = `<div class="fr-empty"><span class="material-symbols-outlined">group_off</span><p>No friends yet</p><p class="fr-empty-sub">Tap Find to discover people</p></div>`;
    return;
  }
  el.innerHTML = `<div class="fr-loading">Loading...</div>`;
  try {
    const users = (await Promise.all(friendsList.map(uid => window.Friends?.getUser(uid))))
      .filter(Boolean)
      .sort((a, b) => (a.displayName || a.username || '').localeCompare(b.displayName || b.username || ''));
    el.innerHTML = users.map(u => _frCardHTML(u, "friend")).join("") || `<div class="fr-empty"><p>Couldn't load friends</p></div>`;
  } catch {
    el.innerHTML = `<div class="fr-empty"><p>Couldn't load — <button class="lb-retry-btn" onclick="renderFriendsList()">Retry</button></p></div>`;
  }
}

async function renderFindFriends(q = "") {
  const el = document.getElementById("findFriendsList");
  if (!el) return;
  el.innerHTML = `<div class="fr-loading">Loading...</div>`;
  const me = window.Auth?.getCurrentUser();
  if (!me) return;
  try {
    const users = q.trim()
      ? await (window.Friends?.searchUsers(q.trim(), me.uid) || Promise.resolve([]))
      : await (window.Friends?.getAllUsers(me.uid) || Promise.resolve([]));
    const visible = users.filter(u => !friendsList.includes(u.uid));
    if (!visible.length) {
      el.innerHTML = `<div class="fr-empty"><span class="material-symbols-outlined">search_off</span><p>No users found</p></div>`;
      return;
    }
    el.innerHTML = visible.map(u => _frCardHTML(u, _frStatus(u.uid))).join("");
  } catch {
    el.innerHTML = `<div class="fr-empty"><p>Couldn't load — <button class="lb-retry-btn" onclick="renderFindFriends('${q}')">Retry</button></p></div>`;
  }
}

async function renderFriendRequests() {
  const inEl  = document.getElementById("requestsInList");
  const outEl = document.getElementById("requestsOutList");
  const outLabel = document.getElementById("frOutgoingLabel");
  if (!inEl || !outEl) return;

  if (!friendRequestsIn.length) {
    inEl.innerHTML = `<div class="fr-empty-sm">No incoming requests</div>`;
  } else {
    inEl.innerHTML = `<div class="fr-loading">Loading...</div>`;
    try {
      const users = (await Promise.all(friendRequestsIn.map(uid => window.Friends?.getUser(uid)))).filter(Boolean);
      inEl.innerHTML = users.map(u => _frCardHTML(u, "incoming")).join("");
    } catch { inEl.innerHTML = `<div class="fr-empty-sm">Couldn't load — <button class="lb-retry-btn" onclick="renderFriendRequests()">Retry</button></div>`; }
  }

  if (outLabel) outLabel.style.display = friendRequestsOut.length ? "" : "none";
  if (!friendRequestsOut.length) {
    outEl.innerHTML = "";
  } else {
    outEl.innerHTML = `<div class="fr-loading">Loading...</div>`;
    try {
      const users = (await Promise.all(friendRequestsOut.map(uid => window.Friends?.getUser(uid)))).filter(Boolean);
      outEl.innerHTML = users.map(u => _frCardHTML(u, "outgoing")).join("");
    } catch { outEl.innerHTML = `<div class="fr-empty-sm">Couldn't load</div>`; }
  }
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
    actHTML = `<button class="fr-sheet-btn fr-sheet-encourage" onclick="sendEncouragementToFriend('${uid}', '${friendName.replace(/'/g, "\\'")}')"><span class="material-symbols-outlined">notifications_active</span> Encourage to Study</button>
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
  if (_friendsTab === "find")     renderFindFriends(_browseSearch);
  if (_friendsTab === "requests") renderFriendRequests();
  const myName = localStorage.getItem("authDisplayName") || "Someone";
  const ok = await window.Friends.sendRequest(me.uid, uid, myName);
  if (!ok) {
    // Rollback on failure
    friendRequestsOut = friendRequestsOut.filter(id => id !== uid);
    updateFriendsBadge();
    if (_friendsTab === "find")     renderFindFriends(_browseSearch);
    if (_friendsTab === "requests") renderFriendRequests();
  }
}

async function cancelRequestAction(uid) {
  const me = window.Auth?.getCurrentUser();
  if (!me) return;
  if (await window.Friends.cancelRequest(me.uid, uid)) {
    friendRequestsOut = friendRequestsOut.filter(id => id !== uid);
    updateFriendsBadge();
    if (_friendsTab === "find")     renderFindFriends(_browseSearch);
    if (_friendsTab === "requests") renderFriendRequests();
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
  if (_friendsTab === "friends")  renderFriendsList();
  if (_friendsTab === "requests") renderFriendRequests();
  if (_friendsTab === "find")     renderFindFriends(_browseSearch);
  const myName = localStorage.getItem("authDisplayName") || "Someone";
  _syncFriendRequestNotifs();
  const ok = await window.Friends.acceptRequest(me.uid, uid, myName);
  if (ok) {
    _notifItems = _notifItems.filter(n => n.id !== 'fr_' + uid);
    _updateNotifBadge();
  } else {
    // Rollback on failure
    friendRequestsIn = [...new Set([...friendRequestsIn, uid])];
    friendsList = friendsList.filter(id => id !== uid);
    updateFriendsBadge();
    _syncFriendRequestNotifs();
    if (_friendsTab === "friends")  renderFriendsList();
    if (_friendsTab === "requests") renderFriendRequests();
    if (_friendsTab === "find")     renderFindFriends(_browseSearch);
  }
}

async function declineRequestAction(uid) {
  const me = window.Auth?.getCurrentUser();
  if (!me) return;
  if (await window.Friends.declineRequest(me.uid, uid)) {
    friendRequestsIn = friendRequestsIn.filter(id => id !== uid);
    _notifItems = _notifItems.filter(n => n.id !== 'fr_' + uid);
    updateFriendsBadge();
    _syncFriendRequestNotifs();
    renderFriendRequests();
  }
}

async function removeFriendAction(uid) {
  const me = window.Auth?.getCurrentUser();
  if (!me) return;
  if (await window.Friends.removeFriend(me.uid, uid)) {
    friendsList = friendsList.filter(id => id !== uid);
    updateFriendsBadge();
    if (_friendsTab === "friends") renderFriendsList();
    if (_friendsTab === "find")    renderFindFriends(_browseSearch);
  }
}

let _frSearchTimer = null;
function onFriendsSearch(val) {
  _browseSearch = val;
  clearTimeout(_frSearchTimer);
  _frSearchTimer = setTimeout(() => renderFindFriends(val), 380);
}
