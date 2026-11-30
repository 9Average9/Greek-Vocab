// Studies: the community study board and collaboration notifications.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Community Study Board ─────────────────────────────────────────────────────

async function _loadStudyBoard(force = false) {
  if (!friendsList.length) { _renderStudyBoard([]); return; }
  if (!force && _studyBoardStudies.length && Date.now() - _studyBoardLastLoad < 60_000) {
    _renderStudyBoard(_studyBoardStudies); return;
  }
  _studyBoardStudies = await window.Studies?.getFriends(friendsList) || [];
  _studyBoardLastLoad = Date.now();
  _renderStudyBoard(_studyBoardStudies);
}

function _renderStudyBoard(studies) {
  const list = document.getElementById('studyBoardList');
  if (!list) return;
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!studies.length) {
    list.innerHTML = '<p class="study-board-empty">Your friends haven\'t created any studies yet.</p>';
    return;
  }
  list.innerHTML = studies.map(s => {
    const members = (s.collaboratorUids || []).length;
    const isCollab = uid && s.collaboratorUids?.includes(uid);
    return `<div class="study-board-card" style="--study-color:${s.color}" onclick="openStudyBoardSheet('${s.id}')">
      <span class="sbc-icon material-symbols-outlined">${s.icon}</span>
      <div class="sbc-info">
        <span class="sbc-name">${s.name}</span>
        <span class="sbc-meta">${s.creatorName}${members > 1 ? ` · ${members} members` : ''}</span>
      </div>
      ${isCollab ? '<span class="sbc-collab-badge">Collaborator</span>' : ''}
      <span class="material-symbols-outlined sbc-chev">chevron_right</span>
    </div>`;
  }).join('');
}

function openStudyBoardSheet(studyId) {
  const s = _studyBoardStudies.find(x => x.id === studyId);
  if (!s) return;
  _studyBoardSheetId = studyId;
  const uid = window.Auth?.getCurrentUser()?.uid;
  const isPending = uid && s.pendingCollaboratorUids?.includes(uid);
  const isCollab  = uid && s.collaboratorUids?.includes(uid);

  const iconEl     = document.getElementById('sbsIcon');
  const titleEl    = document.getElementById('sbsTitle');
  const creatorEl  = document.getElementById('sbsCreator');
  const dateEl     = document.getElementById('sbsDate');
  const descEl     = document.getElementById('sbsDesc');
  const membersBtn = document.getElementById('sbsMembersBtn');
  const membersLbl = document.getElementById('sbsMembersLabel');
  const collabBtn  = document.getElementById('sbsCollabBtn');

  if (iconEl)    { iconEl.textContent = s.icon; iconEl.style.color = s.color; }
  if (titleEl)   titleEl.textContent = s.name;
  if (creatorEl) creatorEl.textContent = `by ${s.creatorName}`;

  if (dateEl) {
    const ts = s.createdAt?.toDate?.();
    dateEl.textContent = ts ? `Created ${new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(ts)}` : '';
  }

  if (descEl) {
    descEl.textContent = s.description || '';
    descEl.style.display = s.description ? '' : 'none';
  }

  const memberCount = (s.collaboratorUids || []).length;
  if (membersBtn && membersLbl) {
    if (memberCount > 1) {
      membersLbl.textContent = `See Members (${memberCount})`;
      membersBtn.style.display = 'flex';
    } else {
      membersBtn.style.display = 'none';
    }
  }

  if (collabBtn) {
    if (isCollab)  { collabBtn.textContent = 'Open Study'; collabBtn.onclick = () => { closeStudyBoardSheet(); _openCollabStudy(studyId); }; }
    else if (isPending) { collabBtn.textContent = 'Request Pending'; collabBtn.disabled = true; }
    else { collabBtn.textContent = 'Request to Collaborate'; collabBtn.disabled = false; collabBtn.onclick = requestStudyCollab; }
  }
  document.getElementById('studyBoardSheet')?.classList.add('open');
}

function closeStudySessionSheet() {
  const sheet = document.getElementById('studySessionSheet');
  if (sheet) sheet.classList.remove('open');
}

function closeStudyBoardSheet() {
  document.getElementById('studyBoardSheet')?.classList.remove('open');
  _studyBoardSheetId = null;
}

async function openStudyMembersModal() {
  const s = _studyMembersModalStudy();
  if (!s) return;
  _studyMembersInviteOpen = false;
  const list = document.getElementById('studyMembersList');
  const inviteSection = document.getElementById('studyMembersInviteSection');
  const inviteList = document.getElementById('studyMembersInviteList');
  if (!list) return;
  if (inviteList) {
    inviteList.classList.add('hidden');
    inviteList.innerHTML = '';
  }
  if (inviteSection) {
    const uid = window.Auth?.getCurrentUser()?.uid;
    inviteSection.style.display = uid && s.collaboratorUids?.includes(uid) ? '' : 'none';
  }

  const renderRows = (rows) => {
    list.innerHTML = rows.map(r => `
      <div class="study-member-row">
        <span class="material-symbols-outlined">person</span>
        <span>${r.name}</span>
        ${r.isCreator ? '<span class="study-member-creator-tag">Creator</span>' : ''}
      </div>`).join('');
  };

  // Show immediately with known creator
  renderRows([{ name: s.creatorName || 'Creator', isCreator: true }]);
  document.getElementById('studyMembersModal')?.classList.add('open');

  // Fetch names for all collaborators except creator in parallel
  const collabUids = (s.collaboratorUids || []).filter(uid => uid !== s.creatorUid);
  if (!collabUids.length) return;

  const fetched = await window.Studies?.getMemberNames?.(collabUids) || [];
  const allRows = [{ name: s.creatorName || 'Creator', isCreator: true },
    ...fetched.map(m => ({ name: m.name, isCreator: false }))];
  renderRows(allRows);
}

function closeStudyMembersModal() {
  document.getElementById('studyMembersModal')?.classList.remove('open');
  document.getElementById('studyMembersInviteList')?.classList.add('hidden');
  _studyMembersInviteOpen = false;
}

function _studyMembersModalStudy() {
  // When a study sandbox is open, that is the study the user is acting on — prefer
  // it over any stale community-board selection (_studyBoardSheetId is not cleared
  // when a sandbox opens), so invites always target the study currently open.
  if (document.body.classList.contains('sandbox-open') && _activeSandboxStudy) {
    return _activeSandboxStudy;
  }
  return _studyBoardSheetId
    ? _studyBoardStudies.find(x => x.id === _studyBoardSheetId)
    : _activeSandboxStudy;
}

async function toggleStudyMembersInviteList() {
  const list = document.getElementById('studyMembersInviteList');
  if (!list) return;
  _studyMembersInviteOpen = !_studyMembersInviteOpen;
  list.classList.toggle('hidden', !_studyMembersInviteOpen);
  if (_studyMembersInviteOpen) await _renderStudyMembersInviteList();
}

async function _renderStudyMembersInviteList() {
  const list = document.getElementById('studyMembersInviteList');
  const study = _studyMembersModalStudy();
  if (!list || !study) return;
  const blocked = new Set([
    ...(study.collaboratorUids || []),
    ...(study.pendingCollaboratorUids || [])
  ]);
  const candidates = (friendsList || []).filter(uid => !blocked.has(uid));
  if (!candidates.length) {
    list.innerHTML = '<p class="ss-hint" style="margin:0;padding:4px 0">No available friends to invite.</p>';
    return;
  }
  list.innerHTML = '<p class="ss-hint" style="margin:0;padding:4px 0">Loading friends...</p>';
  try {
    const users = await Promise.all(candidates.map(uid => window.Friends?.getUser(uid).catch(() => null)));
    list.innerHTML = users.filter(Boolean).map(u => {
      const uid = u.uid || u.id;
      const name = u.displayName || u.username || 'Friend';
      return `<button class="study-invite-friend-btn" data-uid="${uid}" onclick="inviteStudyMember('${uid}')">
        <span class="study-invite-friend-name">${name}</span>
        <span class="material-symbols-outlined study-invite-friend-check">add_circle</span>
      </button>`;
    }).join('') || '<p class="ss-hint" style="margin:0">No available friends to invite.</p>';
  } catch {
    list.innerHTML = '<p class="ss-hint" style="margin:0">Could not load friends.</p>';
  }
}

async function inviteStudyMember(uid) {
  const study = _studyMembersModalStudy();
  if (!study) return;
  const btn = document.querySelector(`#studyMembersInviteList .study-invite-friend-btn[data-uid="${uid}"]`);
  if (btn) { btn.classList.add('invited'); btn.disabled = true; }
  const myName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Someone';
  const ok = await window.Studies?.inviteCollab(study.id, study.name, uid, myName);
  if (ok) {
    study.pendingCollaboratorUids = [...new Set([...(study.pendingCollaboratorUids || []), uid])];
    if (_activeSandboxStudy?.id === study.id) _activeSandboxStudy = study;
    if (btn) {
      btn.querySelector('.study-invite-friend-check').textContent = 'check_circle';
      btn.querySelector('.study-invite-friend-name').textContent += ' invited';
    }
    _showStudyToast('Invite sent.');
  } else {
    if (btn) { btn.classList.remove('invited'); btn.disabled = false; }
    _showStudyToast('Could not send invite.');
  }
}

function openStudiesInfoModal() {
  document.getElementById('studiesInfoModal')?.classList.add('open');
}

function closeStudiesInfoModal() {
  document.getElementById('studiesInfoModal')?.classList.remove('open');
}

async function requestStudyCollab() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid || !_studyBoardSheetId) return;
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Someone';
  const btn = document.getElementById('sbsCollabBtn');
  if (btn) { btn.textContent = 'Sending…'; btn.disabled = true; }
  const ok = await window.Studies?.requestCollab(_studyBoardSheetId, uid, displayName);
  if (btn) { btn.textContent = ok ? 'Request Sent!' : 'Error — Try Again'; btn.disabled = ok; }
}

async function copyFriendStudy() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid || !_studyBoardSheetId) return;
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
  const btn = document.querySelector('#studyBoardSheet .study-session-btn[style*="22c55e"]');
  if (btn) { btn.textContent = 'Copying…'; btn.disabled = true; }
  const study = await window.Studies?.copy(_studyBoardSheetId, uid, displayName);
  if (btn) { btn.textContent = study ? 'Copied!' : 'Error'; btn.disabled = true; }
  if (study) {
    _myStudies = [study, ..._myStudies.filter(s => s.id !== study.id)];
    _renderHomeStudies();
    closeStudyBoardSheet();
    openStudySandbox(study.id, study);
  }
}

async function _openCollabStudy(studyId) {
  // Load the collab study into _myStudies if not already there
  if (!_myStudies.find(s => s.id === studyId)) await _loadMyStudies();
  const study = _myStudies.find(s => s.id === studyId);
  if (study) openStudySandbox(study.id);
}

// ── Collab notifications ──────────────────────────────────────────────────────

let _encSeenIds = null; // null = first batch not yet processed

function _startEncouragementListener(uid) {
  _unsubEncouragements?.();
  _encSeenIds = null;
  _unsubEncouragements = window.Studies?.listenEncouragements?.(uid, msgs => {
    _mergeStudyNotificationMessages(msgs);
    _updateNotifBadge();
  });
}

function _mergeStudyNotificationMessages(msgs = []) {
  const upsert = (id, item) => {
    const existing = _notifItems.find(n => n.id === id);
    if (existing) Object.assign(existing, item, { read: existing.read || item.read });
    else _notifItems.push(item);
  };

  // Track which message IDs we've already seen so we can detect truly new arrivals.
  const isFirstBatch = _encSeenIds === null;
  if (isFirstBatch) _encSeenIds = new Set();

  const newMsgs = msgs.filter(m => m.id && !_encSeenIds.has(m.id));
  msgs.forEach(m => { if (m.id) _encSeenIds.add(m.id); });

  msgs.filter(m => m.type === 'studyCollabRequest' && !m._read).forEach(m => {
    upsert('collab_' + m.id, {
      id: 'collab_' + m.id, type: 'collab_request',
      requesterUid: m.fromUid, requesterName: m.fromName || 'Someone',
      studyId: m.studyId, studyName: m.studyName || '', msgId: m.id, read: false
    });
  });

  msgs.filter(m => m.type === 'studyInvite' && !m._read).forEach(m => {
    upsert('invite_' + m.id, {
      id: 'invite_' + m.id, type: 'study_invite',
      fromName: m.fromName || 'Someone', fromUid: m.fromUid,
      studyId: m.studyId, studyName: m.studyName || '', msgId: m.id, read: false
    });
  });

  msgs.filter(m => m.type === 'studyCollabApproved' && !m._read).forEach(m => {
    upsert('collab_approved_' + m.id, {
      id: 'collab_approved_' + m.id, type: 'collab_approved',
      fromName: m.fromName || 'Someone', studyId: m.studyId,
      studyName: m.studyName || '', msgId: m.id, read: false
    });
    if (!_myStudies.find(s => s.id === m.studyId)) _loadMyStudies();
  });

  msgs.filter(m => m.type === 'habitEncouragement' && !m._read).forEach(m => {
    upsert('habit_encourage_' + m.id, {
      id: 'habit_encourage_' + m.id, type: 'habit_encouragement',
      fromName: m.fromName || 'Someone',
      habitName: m.habitName || 'habit',
      msgId: m.id,
      read: false
    });
  });

  msgs.filter(m => m.type === 'eventInvite' && !m._read).forEach(m => {
    upsert('evtinvite_' + m.id, {
      id: 'evtinvite_' + m.id, type: 'event_invite',
      fromName: m.fromName || 'Someone', fromUid: m.fromUid,
      eventId: m.eventId, eventTitle: m.eventTitle || 'an event',
      date: m.date, time: m.time, msgId: m.id, read: false
    });
  });

  msgs.filter(m => m.type === 'eventUpdate' && !m._read).forEach(m => {
    upsert('evtupdate_' + m.id, {
      id: 'evtupdate_' + m.id, type: 'event_update',
      fromName: m.fromName || 'Someone',
      eventId: m.eventId, eventTitle: m.eventTitle || 'an event',
      date: m.date, time: m.time, msgId: m.id, read: false
    });
  });

  msgs.filter(m => m.type === 'eventReminder' && !m._read).forEach(m => {
    upsert('evtremind_' + m.id, {
      id: 'evtremind_' + m.id, type: 'event_reminder',
      fromName: m.fromName || 'Rhēma',
      eventId: m.eventId, eventTitle: m.eventTitle || 'an event',
      date: m.date, time: m.time, reminderKey: m.reminderKey, msgId: m.id, read: false
    });
  });

  msgs.filter(m => m.type === 'eventAccepted' && !m._read).forEach(m => {
    upsert('evtaccepted_' + m.id, {
      id: 'evtaccepted_' + m.id, type: 'event_accepted',
      fromName: m.fromName || 'Someone',
      eventId: m.eventId, eventTitle: m.eventTitle || 'your event', msgId: m.id, read: false
    });
  });

  msgs.filter(m => m.type === 'eventDeclined' && !m._read).forEach(m => {
    upsert('evtdeclined_' + m.id, {
      id: 'evtdeclined_' + m.id, type: 'event_declined',
      fromName: m.fromName || 'Someone',
      eventId: m.eventId, eventTitle: m.eventTitle || 'your event', msgId: m.id, read: false
    });
  });

  msgs.filter(m => m.type === 'eventCancelled' && !m._read).forEach(m => {
    upsert('evtcancelled_' + m.id, {
      id: 'evtcancelled_' + m.id, type: 'event_cancelled',
      fromName: m.fromName || 'Someone',
      eventId: m.eventId, eventTitle: m.eventTitle || 'an event', msgId: m.id, read: false
    });
  });

  // Show an in-app toast for any genuinely new (post-initial-load) unread messages.
  if (!isFirstBatch) {
    newMsgs.filter(m => !m._read).forEach(m => {
      const name = m.fromName || 'Someone';
      let text;
      if (m.type === 'studyInvite')           text = `${name} invited you to "${m.studyName || 'a study'}"`;
      else if (m.type === 'studyCollabRequest')  text = `${name} wants to collaborate on "${m.studyName || 'your study'}"`;
      else if (m.type === 'studyCollabApproved') text = `${name} approved your collaboration request`;
      else if (m.type === 'habitEncouragement')  text = `${name} encouraged you on ${m.habitName || 'your habit'}!`;
      else if (m.type === 'eventInvite')         text = `${name} invited you to "${m.eventTitle || 'an event'}"`;
      else if (m.type === 'eventUpdate')         text = `${name} updated "${m.eventTitle || 'an event'}"`;
      else if (m.type === 'eventReminder')       text = `Reminder: "${m.eventTitle || 'an event'}" is coming up!`;
      else if (m.type === 'eventAccepted')       text = `${name} is coming to your event!`;
      else if (m.type === 'eventDeclined')       text = `${name} declined "${m.eventTitle || 'your event'}"`;
      else if (m.type === 'eventCancelled')      text = `${name} canceled "${m.eventTitle || 'an event'}"`;
      if (text) _showStudyToast(text);
    });
  }
}

async function notifApproveCollab(studyId, requesterUid, requesterName, itemId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const item = _notifItems.find(n => n.id === itemId);
  await window.Studies?.approveCollab(studyId, requesterUid, requesterName);
  if (item?.msgId) await window.Studies?.deleteMsg(uid, item.msgId);
  _notifItems = _notifItems.filter(n => n.id !== itemId);
  _updateNotifBadge();
  await _loadMyStudies();
  _loadNotifications();
}

async function notifDenyCollab(studyId, requesterUid, itemId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  const item = _notifItems.find(n => n.id === itemId);
  await window.Studies?.denyCollab(studyId, requesterUid);
  if (uid && item?.msgId) await window.Studies?.deleteMsg(uid, item.msgId);
  _notifItems = _notifItems.filter(n => n.id !== itemId);
  _updateNotifBadge();
  _loadNotifications();
}

async function notifJoinStudy(studyId, itemId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const item = _notifItems.find(n => n.id === itemId);
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
  const ok = await window.Studies?.selfApproveInvite(studyId, uid, displayName);
  if (ok) {
    if (item?.msgId) await window.Studies?.deleteMsg(uid, item.msgId);
    _notifItems = _notifItems.filter(n => n.id !== itemId);
    _updateNotifBadge();
    _loadNotifications();
    await _loadMyStudies();
    const study = _myStudies.find(s => s.id === studyId);
    if (study) openStudySandbox(studyId, study);
  } else {
    _showStudyToast('Could not join study. It may have been deleted.');
  }
}

async function notifDenyStudyInvite(studyId, itemId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const item = _notifItems.find(n => n.id === itemId);
  await window.Studies?.denyCollab(studyId, uid);
  if (item?.msgId) await window.Studies?.deleteMsg(uid, item.msgId);
  _notifItems = _notifItems.filter(n => n.id !== itemId);
  _updateNotifBadge();
  _loadNotifications();
}

// ─────────────────────────────────────────────────────────────────────────────

function showBottomNav() {
  document.getElementById('bottomNav')?.classList.remove('hidden');
}
function hideBottomNav() {
  document.getElementById('bottomNav')?.classList.add('hidden');
}
function setNavActive(page) {
  document.querySelectorAll('.bn-item').forEach(b =>
    b.classList.toggle('active', b.dataset.page === page));
  document.querySelectorAll('.desktop-nav-btn[data-nav]').forEach(b =>
    b.classList.toggle('active', b.dataset.nav === page));
  window._bnBubbleSync?.();
}
