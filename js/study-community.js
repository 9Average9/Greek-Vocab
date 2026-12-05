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
// The inbox itself lives in js/notifications.js; these answer study invites and
// join requests from it.

function _startEncouragementListener(uid) {
  _inboxStart(uid);
}

async function notifApproveCollab(studyId, requesterUid, requesterName, itemId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const item = _notifItems.find(n => n.id === itemId);
  await window.Studies?.approveCollab(studyId, requesterUid, requesterName);
  _inboxAnswer(item, 'approved');
  await _loadMyStudies();
}

async function notifDenyCollab(studyId, requesterUid, itemId) {
  const item = _notifItems.find(n => n.id === itemId);
  await window.Studies?.denyCollab(studyId, requesterUid);
  _inboxAnswer(item, 'denied');
}

async function notifJoinStudy(studyId, itemId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const item = _notifItems.find(n => n.id === itemId);
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Anonymous';
  const ok = await window.Studies?.selfApproveInvite(studyId, uid, displayName);
  if (ok) {
    _inboxAnswer(item, 'joined');
    closeNotifications();
    await _loadMyStudies();
    const study = _myStudies.find(s => s.id === studyId);
    if (study) openStudySandbox(studyId, study);
  } else {
    _showStudyToast('Could not join study. It may have been deleted.');
    _renderInbox();
  }
}

async function notifDenyStudyInvite(studyId, itemId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const item = _notifItems.find(n => n.id === itemId);
  await window.Studies?.denyCollab(studyId, uid);
  _inboxAnswer(item, 'declined');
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
