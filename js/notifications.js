// Notifications: the inbox (everything friends send you), its badge on Home and
// on the app icon, push taps, and opening the app at the right place.
//
// Where notifications come from
//   • encouragements/{uid}/messages: one document per notification. Friends'
//     apps write them; the Cloud Function onEncouragementCreated sends the push.
//   • users/{uid}.friendRequestsIn: incoming friend requests. Their message
//     documents are only the push, so the list here comes from this array.
//
// What shows
//   • only notifications sent after INBOX_SINCE_MS. Everything older was cleared
//     away (and is deleted from the account as it turns up). Newer ones stay
//     until dismissed; answered requests stay too, showing the answer.
//
// What counts toward the number (Home button, Alerts tab and app icon)
//   • friend requests, study invites and join requests until they're answered,
//   • every other notification until the inbox is opened (it's then marked read).
// The Cloud Function counts the same way for the number on the app icon
// (inboxBadgeCount in functions/index.js); keep the two in step.

let _notifItems = [];          // what the inbox shows, newest first
let _inboxMsgs = [];           // raw message documents from the listener
let _inboxHidden = new Set();  // message ids removed here but not yet gone from the listener
let _inboxPurged = new Set();  // old message ids already sent for deletion
let _inboxSeen = null;         // message ids seen this session (null = first batch pending)
let _unsubInbox = null;

// 2026-12-05 18:07 UTC: the inbox starts fresh from here. Same value in
// functions/index.js.
const INBOX_SINCE_MS = 1796494020000;

// Kinds that wait for an answer: they stay counted until answered.
const INBOX_NEEDS_REPLY = new Set(['studyInvite', 'studyCollabRequest']);
// Kinds never shown: the retired group calendar and study sessions.
const INBOX_HIDDEN_TYPES = /^(studySession|event[A-Z].*)$/;

function _inboxEsc(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function _inboxMsgMs(m) {
  if (m?.createdAt?.toMillis) return m.createdAt.toMillis();
  if (m?.createdAt?.seconds) return m.createdAt.seconds * 1000;
  return Number(m?.createdAtMs) || Date.now();
}


function _inboxAgo(ms) {
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  if (s < 86400) return Math.floor(s / 3600) + 'h';
  if (s < 86400 * 7) return Math.floor(s / 86400) + 'd';
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// ── Building the list ─────────────────────────────────────────────────────────

function _inboxShown(m) {
  return !!m.type && !INBOX_HIDDEN_TYPES.test(m.type) && !_inboxHidden.has(m.id) && _inboxMsgMs(m) >= INBOX_SINCE_MS;
}

function _inboxRebuild() {
  const pending = new Set((typeof friendRequestsIn !== 'undefined' && friendRequestsIn) || []);
  const friends = new Set((typeof friendsList !== 'undefined' && friendsList) || []);
  const seenRequests = new Set();
  const items = [];
  for (const m of _inboxMsgs) {               // newest first
    if (!_inboxShown(m)) continue;
    const n = { ...m, msgId: m.id, ms: _inboxMsgMs(m), needsReply: false };
    if (m.type === 'friendRequest' && m.test) {
      // From the test tool: waiting until answered, and never touches friends.
      n.needsReply = !m.answered; n.read = !!m.answered;
    } else if (m.type === 'friendRequest') {
      // The newest request from each person; its state comes from the account.
      if (seenRequests.has(m.fromUid)) continue;
      seenRequests.add(m.fromUid);
      if (pending.has(m.fromUid)) { n.needsReply = true; n.read = false; }
      else if (friends.has(m.fromUid)) { n.answered = 'accepted'; n.read = true; }
      else continue;                          // declined or withdrawn
      n.requesterUid = m.fromUid; n.requesterName = m.fromName;
    } else if (INBOX_NEEDS_REPLY.has(m.type)) {
      n.needsReply = !m.answered;
      n.read = !!m.answered;
    } else {
      n.read = m.read === true;
    }
    items.push(n);
  }
  _notifItems = items;
}

function _inboxUnreadCount() {
  return _notifItems.filter(n => n.needsReply || !n.read).length;
}

// Re-derive the list from its sources and repaint whatever shows it.
function _inboxRefresh() {
  _inboxRebuild();
  _updateNotifBadge();
  if (document.getElementById('notifPanel')?.classList.contains('open') && _inboxTab === 'alerts') _renderInbox();
}

function _syncPwaNotificationBadge(unread) {
  const count = Math.max(0, Number(unread) || 0);
  try {
    if (count > 0 && navigator.setAppBadge) navigator.setAppBadge(count).catch(() => {});
    else if (count === 0 && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
  } catch {}
}

function _updateNotifBadge() {
  const unread = _inboxUnreadCount();
  const badge = document.getElementById('notifBadge');
  if (badge) {
    badge.textContent = unread > 99 ? '99+' : String(unread || '');
    badge.classList.toggle('hidden', unread === 0);
  }
  const tabCount = document.getElementById('ibAlertsCount');
  if (tabCount) {
    tabCount.textContent = unread > 99 ? '99+' : String(unread || '');
    tabCount.classList.toggle('hidden', unread === 0);
  }
  _syncPwaNotificationBadge(unread);
}

// Kept for callers in friends.js: friend requests changed.
function _syncFriendRequestNotifs() { _inboxRefresh(); }

// ── Live listener ─────────────────────────────────────────────────────────────

function _inboxStart(uid) {
  _unsubInbox?.();
  _inboxSeen = null;
  _inboxMsgs = [];
  _inboxHidden = new Set();
  _unsubInbox = window.Studies?.listenEncouragements?.(uid, msgs => {
    const first = _inboxSeen === null;
    if (first) _inboxSeen = new Set();
    const fresh = msgs.filter(m => m.id && !_inboxSeen.has(m.id));
    msgs.forEach(m => m.id && _inboxSeen.add(m.id));
    _inboxMsgs = msgs;
    // Older than the fresh start: delete them from the account.
    const old = msgs.filter(m => m.id && _inboxMsgMs(m) < INBOX_SINCE_MS && !_inboxPurged.has(m.id));
    if (old.length) {
      old.forEach(m => _inboxPurged.add(m.id));
      window.Studies?.deleteMsgs?.(uid, old.map(m => m.id));
    }
    // A collaborator was approved: their study list needs the new study.
    if (fresh.some(m => m.type === 'studyCollabApproved') && typeof _loadMyStudies === 'function') _loadMyStudies();
    _inboxRefresh();
    if (!first) fresh.filter(m => m.read !== true && _inboxShown(m)).forEach(_inboxToast);
  }) || null;
}

function _inboxStop() {
  _unsubInbox?.();
  _unsubInbox = null;
  _inboxMsgs = [];
  _inboxSeen = null;
  _inboxRefresh();
}

// ── What each kind says and offers ────────────────────────────────────────────

// "today", "yesterday", "on Tuesday" or "on Nov 30" for a habit day.
function _inboxWhen(dateKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || ''))) return 'today';
  const d = new Date(`${dateKey}T00:00:00`);
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const days = Math.round((t - d) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return 'on ' + d.toLocaleDateString(undefined, { weekday: 'long' });
  return 'on ' + d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// { icon, tone, text (HTML), actions: [{ label, act, primary, done }] }
function _inboxView(n) {
  const name = `<b>${_inboxEsc(n.fromName || 'Someone')}</b>`;
  const q = s => `“${_inboxEsc(s)}”`;
  const study = q(n.studyName || 'a study');
  const habit = q(n.habitName || 'a habit');
  switch (n.type) {
    case 'friendRequest':
      if (n.answered === 'accepted') return { icon: 'how_to_reg', tone: 'friend', text: `You and ${name} are now friends`,
        actions: [{ label: 'View profile', act: 'profile' }] };
      return { icon: 'person_add', tone: 'friend', text: `${name} wants to be your friend`,
        actions: [{ label: 'Accept', act: 'accept-friend', primary: true }, { label: 'Decline', act: 'decline-friend' }] };
    case 'friendAccepted':
      return { icon: 'how_to_reg', tone: 'friend', text: `${name} accepted your friend request`,
        actions: [{ label: 'View profile', act: 'profile' }] };
    case 'studyInvite':
      if (n.answered === 'joined') return { icon: 'group_add', tone: 'study', text: `You joined ${name}’s study ${study}`,
        actions: [{ label: 'Open study', act: 'open-study' }] };
      if (n.answered === 'declined') return { icon: 'group_add', tone: 'study', text: `You declined ${name}’s invite to ${study}`, actions: [] };
      return { icon: 'group_add', tone: 'study', text: `${name} invited you to join the study ${study}`,
        actions: [{ label: 'Join', act: 'join-study', primary: true }, { label: 'Decline', act: 'decline-study' }] };
    case 'studyCollabRequest':
      if (n.answered === 'approved') return { icon: 'group_add', tone: 'study', text: `You let ${name} join your study ${study}`, actions: [] };
      if (n.answered === 'denied') return { icon: 'group_add', tone: 'study', text: `You turned down ${name}’s request to join ${study}`, actions: [] };
      return { icon: 'group_add', tone: 'study', text: `${name} wants to join your study ${study}`,
        actions: [{ label: 'Approve', act: 'approve-collab', primary: true }, { label: 'Deny', act: 'deny-collab' }] };
    case 'studyCollabApproved':
      return { icon: 'handshake', tone: 'study', text: `${name} approved your request to join ${study}`,
        actions: [{ label: 'Open study', act: 'open-study', primary: true }] };
    case 'habitAccountabilityAdded':
      return { icon: 'diversity_3', tone: 'habit', text: `${name} added you as an accountability partner for ${habit}`,
        actions: [{ label: 'See their habits', act: 'friend-habits' }] };
    case 'habitCompleted': {
      const sent = _inboxEncouraged(n);
      return { icon: 'task_alt', tone: 'habit', text: `${name} completed ${habit} ${_inboxWhen(n.date)}`,
        actions: [{ label: sent ? 'Cheered ✓' : 'Cheer them on', act: 'cheer', primary: !sent, done: sent }] };
    }
    case 'habitSkipped': {
      const sent = _inboxEncouraged(n);
      return { icon: 'event_busy', tone: 'habit', text: `${name} took a planned rest from ${habit} ${_inboxWhen(n.date)}`,
        actions: [{ label: sent ? 'Encouraged ✓' : 'Encourage', act: 'cheer', primary: !sent, done: sent }] };
    }
    case 'habitEncouragement':
      if (n.reason === 'completed') return { icon: 'celebration', tone: 'habit', text: `${name} is cheering you on for completing ${q(n.habitName || 'your habit')}`,
        actions: [{ label: 'See habits', act: 'habits' }] };
      if (n.reason === 'encourage') return { icon: 'volunteer_activism', tone: 'habit', text: `${name} is encouraging you to keep going with ${q(n.habitName || 'your habit')}`,
        actions: [{ label: 'See habits', act: 'habits' }] };
      return { icon: 'volunteer_activism', tone: 'habit', text: `${name} cheered you on for ${q(n.habitName || 'your habit')}`,
        actions: [{ label: 'See habits', act: 'habits' }] };
    case 'trailCheer':
      return { icon: 'hiking', tone: 'habit', text: `${name} cheered you on from the trail${n.planName ? ` in ${q(n.planName)}` : ''}!`,
        actions: [{ label: 'See the trail', act: 'trail' }] };
    case 'trailNews': {
      const first = String(n.fromName || '').trim().split(/\s+/)[0] || 'them', text = _inboxEsc(n.text || `${first} has news from the trail`);
      return { icon: { done: 'flag', side: 'diversity_3' }[n.kind] || 'hiking', tone: 'habit', text: text.replace(_inboxEsc(first), m => `<b>${m}</b>`),
        actions: [{ label: n.kind === 'done' ? `Celebrate with ${first}` : `Go see ${first}`, act: 'trail-friend', primary: true }] };
    }
    case 'encouragement':
      return { icon: 'favorite', tone: 'friend', text: `${name} is encouraging you to keep studying`,
        actions: [{ label: n.sentBack ? 'Sent back ✓' : 'Encourage back', act: 'encourage-back', primary: !n.sentBack, done: !!n.sentBack }] };
    case 'communityPost':
      return { icon: 'forum', tone: 'post', text: `${name} shared a post with you`, actions: [] };
    case 'postReaction':
      return { icon: 'add_reaction', tone: 'post', text: `${name} reacted ${_inboxEsc(n.emoji || '')} to ${q(n.postTitle || 'your post')}`, actions: [] };
    case 'postComment':
      return { icon: 'chat_bubble', tone: 'post', text: `${name} commented on ${q(n.postTitle || 'your post')}`, actions: [] };
    case 'postPrayer':
      return { icon: 'self_improvement', tone: 'post', text: `${name} prayed for your post ${q(n.postTitle || 'your prayer post')}`, actions: [] };
    case 'mercyPostedTagged':
      return { icon: 'auto_awesome', tone: 'post', text: `${name} posted a Praise about you`, actions: [] };
    case 'mercyComment':
      return { icon: 'chat_bubble', tone: 'post', text: `${name} commented on ${q(n.postTitle || 'your Praise')}`, actions: [] };
    default:
      return { icon: 'notifications', tone: 'friend', text: `${name} sent you a notification`, actions: [] };
  }
}

function _inboxDateKey(n) {
  if (n.date) return n.date;
  const d = new Date(n.ms || Date.now());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function _inboxEncouraged(n) {
  if (n.cheered) return true;
  try { return localStorage.getItem(`habitEncourage:${_inboxDateKey(n)}:${n.fromUid}:${n.habitId}`) === 'sent'; } catch { return false; }
}

// A letter avatar in a steady color per person, with a small tag for the kind.
const INBOX_AVATAR_HUES = [221, 262, 330, 160, 32, 192, 12, 280];
function _inboxAvatarHTML(n, v) {
  const name = String(n.fromName || '').trim();
  const letter = _inboxEsc((name.match(/\p{L}|\p{N}/u) || ['?'])[0].toUpperCase());
  let h = 0;
  for (const ch of String(n.fromUid || name)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  const hue = INBOX_AVATAR_HUES[h % INBOX_AVATAR_HUES.length];
  return `<div class="notif-icon nb-icon nb-av" style="--nb-h:${hue}" aria-hidden="true">${letter}<span class="nb-tag"><span class="material-symbols-outlined">${v.icon}</span></span></div>`;
}

function _inboxItemHTML(n) {
  const v = _inboxView(n);
  const unread = n.needsReply || !n.read || _inboxNewIds.has(n.id);
  const actions = v.actions.map(a =>
    `<button type="button" class="nb-act${a.primary ? ' primary' : ''}${a.done ? ' done' : ''}" data-act="${a.act}"${a.done ? ' disabled' : ''}>${_inboxEsc(a.label)}</button>`
  ).join('');
  const dismissAct = !n.needsReply ? 'dismiss' : n.type === 'friendRequest' ? 'decline-friend' : n.type === 'studyInvite' ? 'decline-study' : 'deny-collab';
  return `<div class="notif-item nb-item nb-${v.tone}${unread ? ' unread' : ''}" data-id="${_inboxEsc(n.id)}">
    ${_inboxAvatarHTML(n, v)}
    <div class="notif-body">
      <div class="nb-text">${v.text}</div>
      <div class="nb-time">${_inboxAgo(n.ms)}</div>
      ${actions ? `<div class="notif-fr-actions nb-acts">${actions}</div>` : ''}
    </div>
    <button type="button" class="notif-x-btn" data-act="${dismissAct}" aria-label="Dismiss"><span class="material-symbols-outlined">close</span></button>
  </div>`;
}

// ── Panel ─────────────────────────────────────────────────────────────────────

let _inboxTab = 'alerts';
let _inboxNewIds = new Set();   // ids that were unread when the inbox opened

// Open the inbox on a tab: 'alerts' (default), 'friends' or 'find'.
function openNotifications(tab) {
  const panel = document.getElementById('notifPanel');
  if (!panel) return;
  const wasOpen = panel.classList.contains('open');
  if (!wasOpen) {
    _inboxRebuild();
    _inboxNewIds = new Set(_notifItems.filter(n => n.needsReply || !n.read).map(n => n.id));
    panel.classList.add('open');
    document.documentElement.classList.add('ib-open');
  }
  inboxTab(typeof tab === 'string' ? tab : (wasOpen ? _inboxTab : 'alerts'));
  _inboxMarkSeen();
}

function closeNotifications() {
  const panel = document.getElementById('notifPanel');
  if (!panel?.classList.contains('open')) return;
  panel.classList.remove('open');
  document.documentElement.classList.remove('ib-open');
  document.activeElement?.blur?.();
}

function inboxTab(tab) {
  if (!['alerts', 'friends', 'find'].includes(tab)) tab = 'alerts';
  _inboxTab = tab;
  const panel = document.getElementById('notifPanel');
  if (!panel) return;
  panel.querySelectorAll('.ib-seg [data-ib]').forEach(b => {
    const on = b.dataset.ib === tab;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  panel.querySelectorAll('.ib-pane').forEach(p => p.classList.toggle('on', p.dataset.ib === tab));
  const body = document.getElementById('ibBody');
  if (body) body.scrollTop = 0;
  if (tab === 'alerts') { _renderInbox(); return; }
  const signedIn = !!window.Auth?.getCurrentUser();
  if (!signedIn && typeof _authReady !== 'undefined' && _authReady) {
    const el = document.getElementById(tab === 'find' ? 'findFriendsList' : 'friendsListEl');
    if (el) el.innerHTML = '<div class="fr-empty"><span class="material-symbols-outlined">login</span><p>Sign in to add friends</p></div>';
    return;
  }
  if (typeof switchFriendsTab === 'function') switchFriendsTab(tab);
}

// Back-compat name: older code loads the list this way.
async function _loadNotifications() { _inboxRefresh(); _renderInbox(); }

function _renderInbox() {
  const listEl = document.getElementById('notifList');
  if (!listEl) return;
  _renderNotifPermissionBanner();
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) { listEl.innerHTML = '<p class="notif-empty">Sign in to see notifications.</p>'; return; }
  _inboxRebuild();
  if (!_notifItems.length) {
    listEl.innerHTML = '<div class="notif-empty nb-empty"><span class="material-symbols-outlined">notifications</span><p>You’re all caught up.</p><small>Friend requests, study invites and cheers from friends show up here.</small></div>';
    return;
  }
  const fresh = _notifItems.filter(n => _inboxNewIds.has(n.id) || n.needsReply);
  const earlier = _notifItems.filter(n => !(_inboxNewIds.has(n.id) || n.needsReply));
  listEl.innerHTML =
    (fresh.length ? `<p class="ib-lbl">New</p><div class="nb-group">${fresh.map(_inboxItemHTML).join('')}</div>` : '') +
    (earlier.length ? `<p class="ib-lbl">${fresh.length ? 'Earlier' : 'Recent'}</p><div class="nb-group">${earlier.map(_inboxItemHTML).join('')}</div>` : '');
  if (!listEl._nbBound) {
    listEl._nbBound = true;
    listEl.addEventListener('click', _inboxOnClick);
  }
}

// Opening the inbox marks everything that doesn't need a reply as read, here
// and on the server (so the app-icon number the next push sets is right too).
function _inboxMarkSeen() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const toMark = _inboxMsgs.filter(m => _inboxShown(m) && !INBOX_NEEDS_REPLY.has(m.type) && m.read !== true);
  toMark.forEach(m => { m.read = true; });
  if (toMark.length) window.Studies?.markMsgsRead?.(uid, toMark.map(m => m.id));
  // Retired calendar messages are cleared away whenever the inbox opens.
  const stale = _inboxMsgs.filter(m => INBOX_HIDDEN_TYPES.test(m.type || '') && !_inboxPurged.has(m.id));
  if (stale.length) {
    stale.forEach(m => _inboxPurged.add(m.id));
    window.Studies?.deleteMsgs?.(uid, stale.map(m => m.id));
  }
  setTimeout(_inboxRefresh, 0);
}

// A request was answered: it stays in the inbox, showing the answer.
function _inboxAnswer(n, answered) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!n?.msgId) return;
  const m = _inboxMsgs.find(x => x.id === n.msgId);
  if (m) { m.answered = answered; m.read = true; }
  if (uid) window.Studies?.answerMsg?.(uid, n.msgId, answered);
  _inboxRefresh();
}

async function _inboxRemove(n) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!n) return;
  if (n.msgId) {
    _inboxHidden.add(n.msgId);
    if (uid) window.Studies?.deleteMsg?.(uid, n.msgId);
  }
  _inboxRefresh();
  if (document.getElementById('notifPanel')?.classList.contains('open')) _renderInbox();
}

// Mark every message matching a test as read (e.g. "approved into this
// study" once that study is opened). They stay in the inbox.
function _inboxMarkReadWhere(test) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  const hits = _inboxMsgs.filter(m => m.read !== true && test(m));
  if (!hits.length) return;
  hits.forEach(m => { m.read = true; });
  if (uid) window.Studies?.markMsgsRead?.(uid, hits.map(m => m.id));
  _inboxRefresh();
}

async function _inboxOnClick(e) {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const row = btn.closest('.nb-item');
  const n = _notifItems.find(x => x.id === row?.dataset.id);
  if (!n) return;
  e.stopPropagation();
  const act = btn.dataset.act;
  const busy = () => { btn.disabled = true; row.classList.add('nb-busy'); };
  const leave = () => { row.classList.add('nb-leaving'); };
  // Remember on the message itself, so it shows the same on every device.
  const note = fields => {
    const m = _inboxMsgs.find(x => x.id === n.msgId);
    if (m) Object.assign(m, fields);
    const uid = window.Auth?.getCurrentUser()?.uid;
    if (uid && n.msgId) window.Studies?.updateMsg?.(uid, n.msgId, fields);
  };
  if (n.test && act !== 'dismiss') {
    // Test notifications: the buttons show their result but change nothing.
    const answers = { 'accept-friend': 'accepted', 'join-study': 'joined', 'decline-study': 'declined', 'approve-collab': 'approved', 'deny-collab': 'denied' };
    if (act === 'decline-friend') { leave(); setTimeout(() => _inboxRemove(n), 180); }
    else if (answers[act]) _inboxAnswer(n, answers[act]);
    else if (act === 'cheer') note({ cheered: true });
    else if (act === 'encourage-back') note({ sentBack: true });
    _showStudyToast('Test only, nothing was sent or changed');
    _inboxRefresh(); _renderInbox();
    return;
  }
  switch (act) {
    case 'accept-friend':
      // It stays, as "You and … are now friends".
      busy();
      await acceptRequestAction(n.fromUid);
      _inboxRefresh(); _renderInbox();
      return;
    case 'decline-friend':
      busy(); leave();
      await declineRequestAction(n.fromUid);
      _inboxRemove(n);
      return;
    case 'profile':
      showFriendSheet?.(n.fromUid);
      return;
    case 'friend-habits':
      if (typeof showFriendHabitsModal === 'function') showFriendHabitsModal(n.fromUid);
      return;
    case 'join-study':
      busy(); await notifJoinStudy(n.studyId, n.id); return;
    case 'decline-study':
      busy(); await notifDenyStudyInvite(n.studyId, n.id); return;
    case 'approve-collab':
      busy(); await notifApproveCollab(n.studyId, n.fromUid, n.fromName, n.id); return;
    case 'deny-collab':
      busy(); await notifDenyCollab(n.studyId, n.fromUid, n.id); return;
    case 'open-study':
      closeNotifications();
      if (typeof openStudySandbox === 'function') openStudySandbox(n.studyId);
      return;
    case 'trail':
      closeNotifications();
      openReadingPlanPage('today');
      return;
    case 'trail-friend':
      closeNotifications();
      tfVisit(n.fromUid);
      return;
    case 'habits':
      closeNotifications();
      showNavPage('habits');
      return;
    case 'cheer': {
      // Sends them a notification: "… is cheering you on for completing …"
      // (or, for a planned rest day, "… is encouraging you to keep going …").
      const me = window.Auth?.getCurrentUser();
      if (!me || !n.fromUid || !n.habitId) return;
      busy();
      const dateKey = _inboxDateKey(n);
      const reason = n.type === 'habitCompleted' ? 'completed' : 'encourage';
      const res = await window.Habits?.encourage?.(me.uid, n.fromUid, n.habitId, n.habitName || 'habit', dateKey, reason);
      if (res?.ok || res?.reason === 'alreadySent') {
        try { localStorage.setItem(`habitEncourage:${dateKey}:${n.fromUid}:${n.habitId}`, 'sent'); } catch {}
        note({ cheered: true });
        _showStudyToast(reason === 'completed' ? `You cheered ${n.fromName || 'your friend'} on` : `Encouragement sent to ${n.fromName || 'your friend'}`);
      } else {
        _showStudyToast('Could not send. Try again.');
      }
      _inboxRefresh(); _renderInbox();
      return;
    }
    case 'encourage-back': {
      busy();
      const ok = await _sendEncouragement(n.fromUid);
      if (ok) {
        note({ sentBack: true });
        _showStudyToast(`Encouragement sent to ${n.fromName || 'your friend'}`);
      } else {
        _showStudyToast('Could not send. Try again.');
      }
      _inboxRefresh(); _renderInbox();
      return;
    }
    case 'dismiss':
      leave();
      setTimeout(() => _inboxRemove(n), 180);
      return;
  }
}

// ── Permission ────────────────────────────────────────────────────────────────

function _notifPermissionState() {
  if (typeof Notification === 'undefined' || !('serviceWorker' in navigator)) return 'unsupported';
  return Notification.permission; // granted | denied | default
}

function _isStandaloneApp() {
  return window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
}

// A banner at the top of the inbox when pushes are off on this phone.
function _renderNotifPermissionBanner() {
  const panel = document.getElementById('notifPanel');
  const listEl = document.getElementById('notifList');
  if (!panel || !listEl) return;
  let el = document.getElementById('notifPermBanner');
  const state = _notifPermissionState();
  const signedIn = !!window.Auth?.getCurrentUser();
  let html = '';
  if (signedIn && state === 'default') {
    html = `<span class="material-symbols-outlined">notifications_active</span><div><b>Turn on notifications</b><small>Get a ping when a friend sends you something.</small></div><button type="button" onclick="rhemaAskNotificationPermission(true)">Turn on</button>`;
  } else if (signedIn && state === 'denied') {
    html = `<span class="material-symbols-outlined">notifications_off</span><div><b>Notifications are off</b><small>Turn them on for Rhēma in your phone’s Settings → Notifications.</small></div>`;
  } else if (signedIn && state === 'unsupported' && /iPhone|iPad/.test(navigator.userAgent) && !_isStandaloneApp()) {
    html = `<span class="material-symbols-outlined">install_mobile</span><div><b>Add Rhēma to your Home Screen</b><small>iPhone only sends notifications to apps added to the Home Screen.</small></div>`;
  }
  if (!html) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'notifPermBanner';
    el.className = 'nb-perm';
    listEl.parentNode.insertBefore(el, listEl);
  }
  el.innerHTML = html;
}

// Ask for permission. Call it straight from a tap (iPhone only shows the
// prompt during one). Registers this phone for pushes once allowed.
function rhemaAskNotificationPermission(fromBanner) {
  if (_notifPermissionState() !== 'default') return Promise.resolve(_notifPermissionState());
  let p;
  try { p = Notification.requestPermission(); } catch { p = Promise.resolve('denied'); }
  return Promise.resolve(p).then(async permission => {
    if (permission === 'granted') {
      const uid = window.Auth?.getCurrentUser()?.uid;
      if (uid) { try { await window.FCM?.registerToken(uid); } catch {} }
    }
    if (typeof syncNotificationPermissionUI === 'function') syncNotificationPermissionUI(permission);
    if (fromBanner) _renderNotifPermissionBanner();
    return permission;
  });
}

// ── Toasts and pushes while the app is open ──────────────────────────────────

// The toast says the same as the inbox row.
function _inboxToastText(m) {
  const el = document.createElement('div');
  el.innerHTML = _inboxView({ ...m, needsReply: true }).text;
  return el.textContent;
}

function _inboxToast(m) {
  _showStudyToast(_inboxToastText(m), () => openNotifications());
}

// Pushes that arrive while the app is open: inbox messages already show as a
// toast from the listener, so only the others get a banner here.
function initFCMForeground() {
  window.FCM?.listenForeground(payload => {
    const title = payload.notification?.title || 'Rhēma';
    const body  = payload.notification?.body  || '';
    const data  = payload.data || {};
    if (data.badge != null) _updateNotifBadge();
    if (data.open === 'interp') {
      const sel = { book: data.book, chapter: +data.chapter, startVerse: +data.startVerse, endVerse: +data.endVerse };
      if (typeof _rhemaInterpAnnounce === 'function') _rhemaInterpAnnounce(sel, data.ref);
      return;
    }
    if (data.msgId) return; // the inbox listener shows it
    if (Notification.permission !== 'granted') return;
    const opts = { body, icon: './assets/icons/rhema-icon-192.png', data };
    if (navigator.serviceWorker?.controller) {
      navigator.serviceWorker.ready.then(reg => reg.showNotification(title, opts)).catch(() => {});
    } else {
      try { new Notification(title, opts); } catch {}
    }
  });
}

async function _sendEncouragement(uid) {
  const me = window.Auth?.getCurrentUser();
  if (!me || !uid) return false;
  const myName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'A friend';
  return !!(await window.FCM?.sendEncouragement(me.uid, myName, uid));
}

// From a friend's profile sheet.
async function sendEncouragementToFriend(uid, displayName) {
  const ok = await _sendEncouragement(uid);
  _showStudyToast(ok ? `Encouragement sent to ${displayName || 'your friend'}` : 'Could not send encouragement. Try again.');
}

// ── Opening the app at the right place ───────────────────────────────────────
// Used when the app starts from a push (?open=…) and when a push is tapped
// while the app is already running (the service worker posts the same query).

function rhemaOpenFromParams(params, delay = 0) {
  const open = params.get('open');
  if (!open) return;
  const run = async () => {
    if (open === 'inbox' || open === 'notifications') {
      openNotifications();
    } else if (open === 'friends') {
      openNotifications(params.get('tab') === 'find' ? 'find' : 'friends');
    } else if (open === 'study') {
      const studyId = params.get('studyId');
      if (studyId && typeof openStudySandbox === 'function') {
        _inboxMarkReadWhere(m => m.type === 'studyCollabApproved' && m.studyId === studyId);
        openStudySandbox(studyId);
      } else openNotifications();
    } else if (open === 'habits') {
      closeNotifications();
      showNavPage('habits');
    } else if (open === 'mercies') {
      // Praises is retired; its old pushes open the inbox instead.
      openNotifications();
    } else if (open === 'reading-plan') {
      const plan = rpActivePlan();
      const st = plan ? _rpPlanStatus(plan) : null;
      if (st && st.next && st.next.date <= st.today) rpStartReading();
      else openReadingPlanPage(plan ? 'today' : undefined);
    } else if (open === 'interp') {
      const sel = { book: params.get('b'), chapter: params.get('c'), startVerse: params.get('s'), endVerse: params.get('e') || params.get('s') };
      rhemaOpenInterpretationsAt(sel);
    }
  };
  setTimeout(() => { run().catch(e => console.warn('open from notification', e)); }, delay);
}

// Called once at startup (app.js): pushes tapped while the app runs, and a
// fresh badge whenever the app comes back to the front.
function initNotificationRouting() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', e => {
      const msg = e.data || {};
      if (msg.type === 'rhema-open' && !_guestMode) rhemaOpenFromParams(new URLSearchParams(msg.query || ''), 150);
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') _updateNotifBadge();
  });
}

// ── Test notifications (You → Test notifications) ─────────────────────────────
// Hidden until unlocked (tap the version line in About Rhēma 7 times). Every test
// goes only to your own account, from "Test Friend", through the real path, so
// the banner, the Inbox row and the app-icon number all show as they would.
const NOTIF_TESTS = [
  { group: 'Friends', items: [
    { id: 'friendRequest',  icon: 'person_add', label: 'Friend request', sample: 'Sent you a friend request' },
    { id: 'friendAccepted', icon: 'how_to_reg', label: 'Request accepted', sample: 'Accepted your friend request' },
    { id: 'encouragement',  icon: 'notifications_active', label: 'Encourage to study', sample: 'Is encouraging you to keep studying' },
  ]},
  { group: 'Habits', items: [
    { id: 'habitCompleted', icon: 'task_alt', label: 'Friend finished a habit', sample: 'Completed “Bible reading” today', extra: () => ({ habitId: 'test-habit', habitName: 'Bible reading', date: _notifTestDay(), sentOn: _notifTestDay() }) },
    { id: 'habitCheer', type: 'habitEncouragement', icon: 'celebration', label: 'Cheer', sample: 'Is cheering you on for completing “Bible reading”', extra: () => ({ habitId: 'test-habit', habitName: 'Bible reading', reason: 'completed' }) },
    { id: 'habitEncourage', type: 'habitEncouragement', icon: 'volunteer_activism', label: 'Keep going', sample: 'Is encouraging you to keep going with “Bible reading”', extra: () => ({ habitId: 'test-habit', habitName: 'Bible reading', reason: 'encourage' }) },
    { id: 'habitAccountabilityAdded', icon: 'group', label: 'Accountability partner', sample: 'Added you as an accountability partner for “Bible reading”', extra: () => ({ habitId: 'test-habit', habitName: 'Bible reading' }) },
    { id: 'trailCheer', icon: 'hiking', label: 'Cheer on the trail', sample: 'Cheered you on from the trail!', extra: () => ({ planName: 'Bible in a Year' }) },
    { id: 'trailCaught', type: 'trailNews', icon: 'hiking', label: 'Friend caught up', sample: 'Caught up to you in your Bible reading!', extra: () => ({ kind: 'caught', title: 'Test Friend', body: 'Caught up to you in your Bible reading! You’re both 60% through 🙌', text: 'Look who’s here! Test caught up to you in your Bible reading. You’re both 60% through. 🙌' }) },
    { id: 'trailSide', type: 'trailNews', icon: 'diversity_3', label: '30 days side by side', sample: 'You two have read the Bible side by side for 30 days!', extra: () => ({ kind: 'side', title: 'Test Friend', body: 'You two have read the Bible side by side for 30 days! 👣', text: '30 days side by side! You and Test have been reading the Bible together all this time. 👣' }) },
    { id: 'trailDone', type: 'trailNews', icon: 'flag', label: 'Friend finished a plan', sample: 'Made it to the top!', extra: () => ({ kind: 'done', title: 'Test Friend', body: 'Made it to the top! They finished Bible in a Year 🎉', text: 'Test made it to the top! They finished Bible in a Year. 🎉' }) },
    { id: 'habitSkipped', icon: 'bedtime', label: 'Planned rest', sample: 'Inbox only, no push', extra: () => ({ habitId: 'test-habit', habitName: 'Bible reading', date: _notifTestDay() }) },
  ]},
  { group: 'Studies', items: [
    { id: 'studyInvite', icon: 'group_add', label: 'Study invite', sample: 'Invited you to the study “Romans 8”', extra: () => ({ studyId: 'test-study', studyName: 'Romans 8' }) },
    { id: 'studyCollabRequest', icon: 'person_add', label: 'Join request', sample: 'Wants to join your study “Romans 8”', extra: () => ({ studyId: 'test-study', studyName: 'Romans 8' }) },
    { id: 'studyCollabApproved', icon: 'check_circle', label: 'Request approved', sample: 'Approved your request to join “Romans 8”', extra: () => ({ studyId: 'test-study', studyName: 'Romans 8' }) },
  ]},
  { group: 'Community', items: [
    { id: 'communityPost', icon: 'forum', label: 'New post', sample: 'Shared a prayer post with you', extra: () => ({ postKind: 'prayer', postTitle: 'Test prayer' }) },
    { id: 'postReaction', icon: 'favorite', label: 'Reaction', sample: 'Reacted ❤️ to “Test prayer”', extra: () => ({ emoji: '❤️', postTitle: 'Test prayer' }) },
    { id: 'postComment', icon: 'chat_bubble', label: 'Comment', sample: 'Commented on “Test prayer”', extra: () => ({ postTitle: 'Test prayer' }) },
    { id: 'postPrayer', icon: 'volunteer_activism', label: 'Prayed for you', sample: 'Prayed for your post “Test prayer”', extra: () => ({ postTitle: 'Test prayer' }) },
    { id: 'mercyPostedTagged', icon: 'auto_awesome', label: 'Praise about you', sample: 'Posted a Praise about you', extra: () => ({ postTitle: 'Test praise' }) },
    { id: 'mercyComment', icon: 'chat', label: 'Praise comment', sample: 'Commented on “Test praise”', extra: () => ({ postTitle: 'Test praise' }) },
  ]},
  { group: 'Reminders · push only', items: [
    { id: 'studyReminder', push: true, icon: 'alarm', label: 'Study reminder', sample: 'Take a few minutes to study today' },
    { id: 'habitReminder', push: true, icon: 'repeat', label: 'Habit reminder', sample: 'Bible reading · a reminder message' },
    { id: 'readingPlan', push: true, icon: 'auto_stories', label: 'Reading plan', sample: 'Today’s reading: John 3' },
    { id: 'interpretations', push: true, icon: 'lightbulb', label: 'Interpretations ready', sample: 'Romans 8:1 · Your interpretations are ready' },
  ]},
];

function _notifTestDay() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function notifTestToolsOn() {
  try { return localStorage.getItem('rhemaTestTools') === '1'; } catch { return false; }
}

function _notifTestSyncRow() {
  const row = document.getElementById('youRowTest');
  if (row) row.hidden = !notifTestToolsOn();
}

// 7 taps on the version line in About Rhēma turns the tool on (or off).
let _notifTestTaps = 0, _notifTestTapTimer = null;
function notifTestVersionTap() {
  _notifTestTaps++;
  clearTimeout(_notifTestTapTimer);
  _notifTestTapTimer = setTimeout(() => { _notifTestTaps = 0; }, 1500);
  if (_notifTestTaps < 7) return;
  _notifTestTaps = 0;
  const on = !notifTestToolsOn();
  try { localStorage.setItem('rhemaTestTools', on ? '1' : '0'); } catch {}
  _notifTestSyncRow();
  _showStudyToast(on ? 'Test notifications added to You' : 'Test notifications hidden');
}

function notifTestDelayOn() {
  try { return localStorage.getItem('rhemaTestDelay') !== '0'; } catch { return true; }
}
function notifTestSetDelay(on) {
  try { localStorage.setItem('rhemaTestDelay', on ? '1' : '0'); } catch {}
}

function renderNotifTests() {
  const el = document.getElementById('youTestList');
  if (!el) return;
  const delay = document.getElementById('notifTestDelay');
  if (delay) delay.checked = notifTestDelayOn();
  el.innerHTML = NOTIF_TESTS.map(g => `<p class="you-lbl">${_inboxEsc(g.group)}</p><div class="you-card you-rows">${
    g.items.map(t => `<button class="you-row nt-row" type="button" data-test="${t.id}" onclick="notifTestSend('${t.id}', this)"><span class="you-ic"><span class="material-symbols-outlined">${t.icon}</span></span><span class="you-rt"><b>${_inboxEsc(t.label)}</b><small>${_inboxEsc(t.sample)}</small></span><span class="nt-send"><span class="material-symbols-outlined">send</span></span></button>`).join('')
  }</div>`).join('');
}

async function notifTestSend(id, btn) {
  const me = window.Auth?.getCurrentUser();
  if (!me) { _showStudyToast('Sign in first'); return; }
  const t = NOTIF_TESTS.flatMap(g => g.items).find(x => x.id === id);
  if (!t || btn?.classList.contains('nt-busy')) return;
  const delaySec = notifTestDelayOn() ? 8 : 0;
  const mark = (icon, cls) => {
    if (!btn) return;
    btn.classList.remove('nt-busy', 'nt-ok', 'nt-bad');
    if (cls) btn.classList.add(cls);
    btn.querySelector('.nt-send').innerHTML = `<span class="material-symbols-outlined">${icon}</span>`;
  };
  mark('hourglass_top', 'nt-busy');
  // The server does the waiting, so it still arrives if you leave the app.
  if (delaySec) _showStudyToast(t.id === 'habitSkipped'
    ? 'Arrives in your Inbox in about 8 seconds (no push for this one)'
    : 'Arrives in about 8 seconds. Lock your phone or leave the app now.');
  const res = t.push
    ? await window.FCM?.sendTestPush?.(t.id, delaySec)
    : await window.FCM?.sendInboxTest?.(t.type || t.id, t.extra ? t.extra() : {}, delaySec);
  if (!res) { mark('error', 'nt-bad'); _showStudyToast('Could not send. Try again.'); return; }
  if (t.push && !res.sent) { mark('error', 'nt-bad'); _showStudyToast('No phone is set up for notifications on this account yet'); return; }
  mark('check_circle', 'nt-ok');
  if (!delaySec) _showStudyToast(t.id === 'habitSkipped' ? 'Sent to your Inbox (no push for this one)' : 'Sent');
  setTimeout(() => mark('send'), 6000);
}

async function notifTestClear() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  const ids = _inboxMsgs.filter(m => m.test).map(m => m.id);
  if (!uid || !ids.length) { _showStudyToast('No test notifications to delete'); return; }
  ids.forEach(id => _inboxHidden.add(id));
  await window.Studies?.deleteMsgs?.(uid, ids);
  _inboxRefresh();
  _showStudyToast(`Deleted ${ids.length} test notification${ids.length === 1 ? '' : 's'}`);
}
