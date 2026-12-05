// Notifications: the inbox (everything friends send you), its badge on Home and
// on the app icon, push taps, and opening the app at the right place.
//
// Where notifications come from
//   • encouragements/{uid}/messages: one document per notification. Friends'
//     apps write them; the Cloud Function onEncouragementCreated sends the push.
//   • users/{uid}.friendRequestsIn: incoming friend requests. Their message
//     documents are only the push, so the list here comes from this array.
//
// What counts toward the badge
//   • every incoming friend request, study invite and join request until it is
//     answered (they need a reply), and
//   • every other message until the inbox is opened (it is then marked read).
// The Cloud Function counts the same way for the badge on the app icon.

let _notifItems = [];          // what the inbox shows, newest first
let _inboxMsgs = [];           // raw message documents from the listener
let _inboxHidden = new Set();  // message ids removed here but not yet gone from the listener
let _inboxNames = {};          // uid -> display name, for friend requests
let _inboxSeen = null;         // message ids seen this session (null = first batch pending)
let _unsubInbox = null;

// Messages written before read flags existed have none; treat those as read so
// an update doesn't light up a badge for old news.
const INBOX_READ_FLAG_SINCE = Date.UTC(2026, 11, 5);

// Kinds that wait for an answer: they stay counted until answered.
const INBOX_NEEDS_REPLY = new Set(['studyInvite', 'studyCollabRequest']);
// Kinds never shown: the friend-request push (the array is the list), the
// retired group calendar, and retired study sessions.
const INBOX_HIDDEN_TYPES = /^(friendRequest|studySession|event[A-Z].*)$/;

function _inboxEsc(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function _inboxMsgMs(m) {
  if (m?.createdAt?.toMillis) return m.createdAt.toMillis();
  if (m?.createdAt?.seconds) return m.createdAt.seconds * 1000;
  return Number(m?.createdAtMs) || Date.now();
}

function _inboxIsRead(m) {
  if (m.read === true) return true;
  if (m.read === false) return false;
  return _inboxMsgMs(m) < INBOX_READ_FLAG_SINCE;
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

function _inboxRebuild() {
  const reqs = (typeof friendRequestsIn !== 'undefined' ? friendRequestsIn : []) || [];
  const friendItems = reqs.map(uid => ({
    id: 'fr_' + uid, type: 'friendRequest', fromUid: uid, synthetic: true,
    fromName: _inboxNames[uid] || 'Someone', needsReply: true, read: false, ms: Infinity
  }));
  const msgItems = _inboxMsgs
    .filter(m => m.type && !INBOX_HIDDEN_TYPES.test(m.type) && !_inboxHidden.has(m.id))
    .map(m => ({
      ...m, msgId: m.id, ms: _inboxMsgMs(m),
      needsReply: INBOX_NEEDS_REPLY.has(m.type),
      read: INBOX_NEEDS_REPLY.has(m.type) ? false : _inboxIsRead(m)
    }));
  _notifItems = [...friendItems, ...msgItems];
  // Old code paths still filter _notifItems by these ids; keep the shape.
  _notifItems.forEach(n => { if (n.type === 'friendRequest') { n.requesterUid = n.fromUid; n.requesterName = n.fromName; } });
  reqs.filter(uid => !_inboxNames[uid]).forEach(uid => {
    _inboxNames[uid] = 'Someone';
    window.Friends?.getUser?.(uid).then(u => {
      _inboxNames[uid] = u?.displayName || u?.username || 'Someone';
      _inboxRefresh();
    }).catch(() => {});
  });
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
    // A collaborator was approved: their study list needs the new study.
    if (fresh.some(m => m.type === 'studyCollabApproved') && typeof _loadMyStudies === 'function') _loadMyStudies();
    _inboxRefresh();
    if (!first) fresh.filter(m => !_inboxIsRead(m) && !INBOX_HIDDEN_TYPES.test(m.type || '')).forEach(_inboxToast);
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

// { icon, tone, text (HTML), actions: [{ label, act, primary }] }
function _inboxView(n) {
  const name = `<b>${_inboxEsc(n.fromName || 'Someone')}</b>`;
  const q = s => `“${_inboxEsc(s)}”`;
  switch (n.type) {
    case 'friendRequest':
      return { icon: 'person_add', tone: 'friend', text: `${name} wants to be your friend`,
        actions: [{ label: 'Accept', act: 'accept-friend', primary: true }, { label: 'Decline', act: 'decline-friend' }] };
    case 'friendAccepted':
      return { icon: 'how_to_reg', tone: 'friend', text: `${name} accepted your friend request`,
        actions: [{ label: 'View profile', act: 'profile', primary: true }] };
    case 'studyInvite':
      return { icon: 'group_add', tone: 'study', text: `${name} invited you to join ${q(n.studyName || 'a study')}`,
        actions: [{ label: 'Join', act: 'join-study', primary: true }, { label: 'Decline', act: 'decline-study' }] };
    case 'studyCollabRequest':
      return { icon: 'group_add', tone: 'study', text: `${name} wants to join your study ${q(n.studyName || '')}`.replace(' “”', ''),
        actions: [{ label: 'Approve', act: 'approve-collab', primary: true }, { label: 'Deny', act: 'deny-collab' }] };
    case 'studyCollabApproved':
      return { icon: 'handshake', tone: 'study', text: `${name} let you into ${q(n.studyName || 'a study')}`,
        actions: [{ label: 'Open study', act: 'open-study', primary: true }] };
    case 'habitAccountabilityAdded':
      return { icon: 'diversity_3', tone: 'habit', text: `${name} added you as an accountability partner for ${q(n.habitName || 'a habit')}`,
        actions: [{ label: 'See habits', act: 'habits', primary: true }] };
    case 'habitCompleted':
      return { icon: 'task_alt', tone: 'habit', text: `${name} finished ${q(n.habitName || 'a habit')} today`,
        actions: [{ label: _inboxEncouraged(n) ? 'Cheered' : 'Cheer them on', act: 'cheer', primary: true, done: _inboxEncouraged(n) }] };
    case 'habitSkipped':
      return { icon: 'event_busy', tone: 'habit', text: `${name} missed ${q(n.habitName || 'a habit')} today`,
        actions: [{ label: _inboxEncouraged(n) ? 'Encouraged' : 'Encourage', act: 'cheer', primary: true, done: _inboxEncouraged(n) }] };
    case 'habitEncouragement':
      return { icon: 'volunteer_activism', tone: 'habit', text: `${name} cheered you on for ${q(n.habitName || 'your habit')}`,
        actions: [{ label: 'See habits', act: 'habits', primary: true }] };
    case 'encouragement':
      return { icon: 'favorite', tone: 'friend', text: `${name} is encouraging you to keep studying`,
        actions: [{ label: n.sentBack ? 'Sent' : 'Encourage back', act: 'encourage-back', primary: true, done: !!n.sentBack }] };
    case 'communityPost':
      return { icon: 'forum', tone: 'post', text: `${name} shared a post with you`, actions: [] };
    case 'postReaction':
      return { icon: 'add_reaction', tone: 'post', text: `${name} reacted ${_inboxEsc(n.emoji || '')} to ${q(n.postTitle || 'your post')}`, actions: [] };
    case 'postComment':
      return { icon: 'chat_bubble', tone: 'post', text: `${name} commented on ${q(n.postTitle || 'your post')}`, actions: [] };
    case 'postPrayer':
      return { icon: 'self_improvement', tone: 'post', text: `${name} prayed for ${q(n.postTitle || 'your prayer post')}`, actions: [] };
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
  const dismissAct = n.type === 'friendRequest' ? 'decline-friend' : n.type === 'studyInvite' ? 'decline-study' : n.type === 'studyCollabRequest' ? 'deny-collab' : 'dismiss';
  return `<div class="notif-item nb-item nb-${v.tone}${unread ? ' unread' : ''}" data-id="${_inboxEsc(n.id)}">
    ${_inboxAvatarHTML(n, v)}
    <div class="notif-body">
      <div class="nb-text">${v.text}</div>
      ${n.synthetic ? '<div class="nb-time">Friend request</div>' : `<div class="nb-time">${_inboxAgo(n.ms)}</div>`}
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
// and on the server (so the app-icon badge the next push sets is right too).
function _inboxMarkSeen() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const toMark = _inboxMsgs.filter(m => m.type && !INBOX_HIDDEN_TYPES.test(m.type) && !INBOX_NEEDS_REPLY.has(m.type) && m.read !== true && !_inboxIsReadLegacy(m));
  toMark.forEach(m => { m.read = true; });
  // Retired calendar messages are cleared away whenever the inbox opens.
  const stale = _inboxMsgs.filter(m => /^event[A-Z]/.test(m.type || '') || m.type === 'studySession');
  if (toMark.length) window.Studies?.markMsgsRead?.(uid, toMark.map(m => m.id));
  stale.forEach(m => window.Studies?.deleteMsg?.(uid, m.id));
  // Friend-request pushes are represented by the request itself.
  _inboxMsgs.filter(m => m.type === 'friendRequest' && m.read !== true).forEach(m => {
    m.read = true;
    window.Studies?.markMsgsRead?.(uid, [m.id]);
  });
  setTimeout(_inboxRefresh, 0);
}
function _inboxIsReadLegacy(m) { return m.read === undefined && _inboxMsgMs(m) < INBOX_READ_FLAG_SINCE; }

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

// Remove every message matching a test (e.g. "approved into this study").
function _inboxRemoveWhere(test) {
  _inboxMsgs.filter(test).forEach(m => _inboxRemove({ msgId: m.id }));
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
  switch (act) {
    case 'accept-friend':
      busy(); leave();
      await acceptRequestAction(n.fromUid);
      _inboxRefresh(); _renderInbox();
      return;
    case 'decline-friend':
      busy(); leave();
      await declineRequestAction(n.fromUid);
      _inboxRefresh(); _renderInbox();
      return;
    case 'profile':
      showFriendSheet?.(n.fromUid);
      return;
    case 'join-study':
      busy(); await notifJoinStudy(n.studyId, n.id); return;
    case 'decline-study':
      busy(); leave(); await notifDenyStudyInvite(n.studyId, n.id); return;
    case 'approve-collab':
      busy(); leave(); await notifApproveCollab(n.studyId, n.fromUid, n.fromName, n.id); return;
    case 'deny-collab':
      busy(); leave(); await notifDenyCollab(n.studyId, n.fromUid, n.id); return;
    case 'open-study': {
      closeNotifications();
      _inboxRemove(n);
      if (typeof openStudySandbox === 'function') openStudySandbox(n.studyId);
      return;
    }
    case 'habits':
      closeNotifications();
      showNavPage('habits');
      return;
    case 'cheer': {
      const me = window.Auth?.getCurrentUser();
      if (!me || !n.fromUid || !n.habitId) return;
      busy();
      const dateKey = _inboxDateKey(n);
      const res = await window.Habits?.encourage?.(me.uid, n.fromUid, n.habitId, n.habitName || 'habit', dateKey);
      if (res?.ok || res?.reason === 'alreadySent') {
        try { localStorage.setItem(`habitEncourage:${dateKey}:${n.fromUid}:${n.habitId}`, 'sent'); } catch {}
        _showStudyToast(`Sent to ${n.fromName || 'your friend'}`);
      } else {
        _showStudyToast('Could not send. Try again.');
      }
      _renderInbox();
      return;
    }
    case 'encourage-back': {
      busy();
      const ok = await _sendEncouragement(n.fromUid);
      if (ok) {
        const m = _inboxMsgs.find(x => x.id === n.msgId);
        if (m) m.sentBack = true;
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

function _inboxToastText(m) {
  const name = m.fromName || 'Someone';
  switch (m.type) {
    case 'friendAccepted': return `${name} accepted your friend request`;
    case 'studyInvite': return `${name} invited you to “${m.studyName || 'a study'}”`;
    case 'studyCollabRequest': return `${name} wants to join “${m.studyName || 'your study'}”`;
    case 'studyCollabApproved': return `${name} let you into “${m.studyName || 'a study'}”`;
    case 'habitAccountabilityAdded': return `${name} added you as a habit partner`;
    case 'habitCompleted': return `${name} finished “${m.habitName || 'a habit'}”`;
    case 'habitSkipped': return `${name} missed “${m.habitName || 'a habit'}” today`;
    case 'habitEncouragement': return `${name} cheered you on for “${m.habitName || 'your habit'}”`;
    case 'encouragement': return `${name} is encouraging you to keep studying`;
    default: return `${name} sent you a notification`;
  }
}

function _inboxToast(m) {
  _showStudyToast(_inboxToastText(m));
  const el = document.getElementById('studyToast');
  if (el && !el._nbTap) {
    el._nbTap = true;
    el.style.pointerEvents = 'auto';
    el.addEventListener('click', () => { el.style.opacity = '0'; openNotifications(); });
  }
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
        _inboxRemoveWhere(m => m.type === 'studyCollabApproved' && m.studyId === studyId);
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
