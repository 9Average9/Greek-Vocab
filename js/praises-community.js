// Praises and community: the Praises feed and journal, saved pictures, Praises settings and community posts.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// Mercies
const MERCY_PROMPTS = [
  "What is one good gift you can praise God for today?",
  "What is one ordinary blessing you noticed today?",
  "What truth from Scripture helped you think clearly today?",
  "What is one wise choice you made or want to make today?",
  "What is something God provided that you want to remember?",
  "What is one way you saw someone show kindness today?",
  "What is one lesson from today you want to carry into tomorrow?",
  "What is one reason to praise the Lord today?",
  "What is something you are praying about with trust and wisdom?",
  "What verse, truth, or biblical reminder shaped your day?",
  "Where did you need patience, humility, or wisdom today?",
  "What is one thing you can thank God for even if today was hard?",
  "What responsibility did you try to handle faithfully today?",
  "What is one moment from today worth remembering?",
  "What is something you ate today that you enjoyed?",
  "What conversation from today are you thankful for?",
  "What simple comfort did you receive today?",
  "What part of creation caught your attention today?",
  "What task did you get through that you can thank God for?",
  "What song, verse, or thought helped your heart today?",
  "What small moment made your day lighter?",
  "What is one thing about your home, work, or routine you can praise God for?",
  "What is one answered prayer, large or small, you want to remember?"
];

const MERCY_FRIEND_PROMPTS = [
  "What is one way [friend] has encouraged you?",
  "What is something you appreciate about [friend]?",
  "What is one Christlike quality you see in [friend]?",
  "What is a time [friend] made you smile?",
  "What is one way God has used [friend] to bless your life?",
  "What is one strength you see in [friend]?",
  "What is one memory with [friend] you are thankful for?",
  "What is a verse or truth that reminds you of [friend]?",
  "How has [friend] been faithful, kind, or steady?",
  "What prayer would you write for [friend] this week?"
];

function _mercyPromptToday() {
  return MERCY_PROMPTS[Math.floor(Date.now() / 86400000) % MERCY_PROMPTS.length];
}

function _mercyCleanFriendName(friendName = "") {
  const name = String(friendName || "").trim();
  if (!name || /^tag (one|another) friend/i.test(name)) return "your friend";
  return name;
}

function _mercyFriendPrompt(friendName = "your friend") {
  const prompt = MERCY_FRIEND_PROMPTS[Math.floor(Math.random() * MERCY_FRIEND_PROMPTS.length)];
  return prompt.replaceAll("[friend]", _mercyCleanFriendName(friendName));
}

function _mercyFriendPromptText(promptText, friendName = "your friend") {
  const cleanName = _mercyCleanFriendName(friendName);
  const text = String(promptText || "").trim();
  if (!text || /^Encourage .+ with a praise this week\.$/i.test(text)) return _mercyFriendPrompt(cleanName);
  return text.replaceAll("[friend]", cleanName).replace(/Tag one friend \(optional\)/gi, cleanName);
}

function showMerciesView(view) {
  document.querySelectorAll('[data-mercy-view]').forEach(btn => btn.classList.toggle('active', btn.dataset.mercyView === view));
  document.getElementById('merciesFeedView')?.classList.toggle('active', view === 'feed');
  document.getElementById('merciesJournalView')?.classList.toggle('active', view === 'journal');
  document.querySelector('#merciesPage .mercies-section-head')?.classList.toggle('hidden', view === 'journal');
  if (view === 'journal') startMerciesJournal();
}

function setMerciesFilter(filter) {
  _merciesFilter = filter || 'latest';
  renderMerciesFeed();
}

function startMerciesFeed() {
  const list = document.getElementById('merciesFeedList');
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!list) return;
  showMerciesView('feed');
  refreshPendingMercyFriendEncouragement();
  clearTimeout(_merciesFeedRetryTimer);
  if (!uid) {
    if (!_authReady) {
      // Auth is still resolving — show neutral state and retry quickly
      list.innerHTML = '<p class="study-board-empty">Loading Praises...</p>';
      _merciesFeedRetryTimer = setTimeout(startMerciesFeed, 500);
    } else {
      list.innerHTML = '<div class="mercies-empty"><span class="material-symbols-outlined">account_circle</span><strong>Sign in to see Praises</strong><p>Your feed will load as soon as your account is ready.</p></div>';
    }
    return;
  }
  if (!window.Mercies?.listen) {
    list.innerHTML = '<p class="study-board-empty">Loading Praises...</p>';
    _merciesFeedRetryTimer = setTimeout(startMerciesFeed, 500);
    return;
  }
  if (_merciesUnsub) { renderMerciesFeed(); return; }
  list.innerHTML = '<p class="study-board-empty">Loading Praises...</p>';
  _merciesFeedRetryTimer = setTimeout(() => {
    if (list.textContent?.includes('Loading Praises')) {
      list.innerHTML = '<div class="mercies-empty"><span class="material-symbols-outlined">hourglass_empty</span><strong>Still loading</strong><p>Checking your feed connection...</p></div>';
      if (_merciesUnsub) { _merciesUnsub(); _merciesUnsub = null; }
      setTimeout(startMerciesFeed, 1200);
    }
  }, 5000);
  _merciesUnsub = window.Mercies.listen(uid, friendsList, posts => {
    clearTimeout(_merciesFeedRetryTimer);
    _merciesPosts = posts || [];
    renderMerciesFeed();
  });
}

function renderMerciesFeed() {
  const list = document.getElementById('merciesFeedList');
  if (!list) return;
  const uid = window.Auth?.getCurrentUser()?.uid;
  const filtered = _merciesPosts.filter(post => {
    if (_merciesFilter === 'scripture') return !!post.scripture?.text;
    return true;
  });
  if (_merciesFilter === 'oldest') {
    filtered.sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
  }
  const posts = filtered.slice(0, _merciesVisibleCount);
  document.getElementById('merciesLoadMore')?.classList.toggle('hidden', filtered.length <= _merciesVisibleCount);
  if (!posts.length) {
    list.innerHTML = `<div class="mercies-empty"><span class="material-symbols-outlined">photo_camera</span><strong>No Praises yet</strong><p>Post a photo and remember one ordinary blessing from today.</p><button onclick="openMercyComposer()">Post a Praise</button></div>`;
    return;
  }
  list.innerHTML = posts.map(_mercyCardHtml).join('');
}

function loadMoreMercies() {
  _merciesVisibleCount += 10;
  renderMerciesFeed();
}

function savePendingMercyFriendEncouragement(friendUid, friendName = 'your friend') {
  if (!friendUid) return;
  const pending = {
    friendUid,
    friendName,
    promptText: _mercyFriendPromptText('', friendName),
    createdAtMs: Date.now(),
    expiresAtMs: Date.now() + 24 * 60 * 60 * 1000
  };
  _pendingMercyFriendEncouragement = pending;
  localStorage.setItem('pendingMercyFriendEncouragement', JSON.stringify(pending));
  refreshPendingMercyFriendEncouragement();
}

function syncPendingMercyFriendEncouragement(pending) {
  if (!pending || !pending.friendUid) {
    const local = refreshPendingMercyFriendEncouragement();
    if (!local) document.getElementById('mercyPendingFriendAction')?.classList.add('hidden');
    return;
  }
  const normalized = {
    friendUid: pending.friendUid,
    friendName: pending.friendName || 'your friend',
    friendAvatar: pending.friendAvatar || '',
    promptText: _mercyFriendPromptText(pending.promptText, pending.friendName || 'your friend'),
    createdAtMs: Number(pending.createdAtMs || Date.now()),
    expiresAtMs: Number(pending.expiresAtMs || Date.now() + 24 * 60 * 60 * 1000)
  };
  _pendingMercyFriendEncouragement = normalized;
  localStorage.setItem('pendingMercyFriendEncouragement', JSON.stringify(normalized));
  refreshPendingMercyFriendEncouragement();
}

function _mercyCountdownText(expiresAtMs) {
  const remaining = Math.max(0, Number(expiresAtMs || 0) - Date.now());
  const hours = Math.floor(remaining / 3600000);
  const minutes = Math.ceil((remaining % 3600000) / 60000);
  if (hours >= 1) return `${hours}h ${String(minutes).padStart(2, '0')}m left`;
  return `${Math.max(1, minutes)}m left`;
}

function refreshPendingMercyFriendEncouragement() {
  let pending = _pendingMercyFriendEncouragement;
  if (!pending) {
    try { pending = JSON.parse(localStorage.getItem('pendingMercyFriendEncouragement') || 'null'); }
    catch { pending = null; }
  }
  if (!pending || !pending.friendUid || (pending.expiresAtMs || 0) <= Date.now()) {
    _pendingMercyFriendEncouragement = null;
    localStorage.removeItem('pendingMercyFriendEncouragement');
    document.getElementById('mercyPendingFriendAction')?.classList.add('hidden');
    return null;
  }
  _pendingMercyFriendEncouragement = pending;
  const btn = document.getElementById('mercyPendingFriendAction');
  if (btn) {
    btn.classList.remove('hidden');
    const name = pending.friendName || 'your friend';
    const title = document.getElementById('mercyPendingFriendTitle');
    const sub = document.getElementById('mercyPendingFriendSub');
    if (title) title.textContent = `Encourage ${name}`;
    if (sub) sub.textContent = `Locked to ${name}. Expires in ${_mercyCountdownText(pending.expiresAtMs)}.`;
    // Paint a stored avatar immediately if we have one (first paint), then live-resolve.
    const avEl = document.getElementById('mercyPendingFriendAvatar');
    if (avEl && pending.friendAvatar) avEl.innerHTML = _renderAvatar(pending.friendAvatar);
    // The server may have stored a generic "a friend" if it couldn't read the
    // friend's profile at send time. Re-resolve the real name + photo live from
    // the friend's user doc so the prompt always shows who it actually is.
    _resolveMercyPendingFriend(pending);
  }
  return pending;
}

// Live-resolves a pending friend encouragement's name + avatar from the friend's
// user doc (cached per uid), then patches the prompt UI and the stored name.
const _mercyFriendProfileCache = {};
async function _resolveMercyPendingFriend(pending) {
  const uid = pending?.friendUid;
  if (!uid) return;
  const apply = (prof) => {
    if (!prof) return;
    // Only patch if this pending prompt is still the active one.
    if (_pendingMercyFriendEncouragement?.friendUid !== uid) return;
    const realName = prof.displayName || prof.username || '';
    const av = document.getElementById('mercyPendingFriendAvatar');
    if (av && prof.avatar) av.innerHTML = _renderAvatar(prof.avatar);
    if (realName && realName.toLowerCase() !== 'user') {
      const title = document.getElementById('mercyPendingFriendTitle');
      const sub = document.getElementById('mercyPendingFriendSub');
      if (title) title.textContent = `Encourage ${realName}`;
      if (sub) sub.textContent = `Locked to ${realName}. Expires in ${_mercyCountdownText(pending.expiresAtMs)}.`;
      // Persist the resolved name so the composer + future renders use it too.
      if (_pendingMercyFriendEncouragement && _pendingMercyFriendEncouragement.friendName !== realName) {
        _pendingMercyFriendEncouragement.friendName = realName;
        _pendingMercyFriendEncouragement.friendAvatar = prof.avatar || _pendingMercyFriendEncouragement.friendAvatar;
        try { localStorage.setItem('pendingMercyFriendEncouragement', JSON.stringify(_pendingMercyFriendEncouragement)); } catch {}
      }
    }
  };
  if (_mercyFriendProfileCache[uid]) { apply(_mercyFriendProfileCache[uid]); return; }
  try {
    const prof = await window.Friends?.getUser?.(uid);
    if (prof) { _mercyFriendProfileCache[uid] = prof; apply(prof); }
  } catch {}
}

function openPendingMercyFriendEncouragement() {
  const pending = refreshPendingMercyFriendEncouragement();
  if (!pending) return;
  openMercyComposer({
    friendUid: pending.friendUid,
    friendName: pending.friendName || 'your friend',
    lockedFriend: true,
    promptText: _mercyFriendPromptText(pending.promptText, pending.friendName || 'your friend')
  });
}

function clearPendingMercyFriendEncouragement(friendUid) {
  const pending = refreshPendingMercyFriendEncouragement();
  if (!pending || (friendUid && pending.friendUid !== friendUid)) return;
  _pendingMercyFriendEncouragement = null;
  localStorage.removeItem('pendingMercyFriendEncouragement');
  document.getElementById('mercyPendingFriendAction')?.classList.add('hidden');
  window.Mercies?.clearPendingFriendEncouragement?.(window.Auth?.getCurrentUser()?.uid).catch(() => {});
}

function _mercyCardHtml(post) {
  const reactions = post.reactions || {};
  const uid = window.Auth?.getCurrentUser()?.uid;
  const mine = uid && post.authorUid === uid;
  const scripture = post.scripture?.text ? _mercyScriptureCard(post.scripture, post.scriptureCard) : '';
  const hasPhoto = !!post.imageUrl;
  const hasMedia = hasPhoto || scripture;
  const slideDots = scripture && hasPhoto ? '<div class="mercy-slide-dots"><span></span><span></span></div>' : '';
  const saved = !!uid && (post.journalSavedBy || []).includes(uid);
  const taggedNames = post.taggedFriendNames?.length ? post.taggedFriendNames : (post.taggedFriendName ? [post.taggedFriendName] : []);
  const mediaStyle = post.imageAspectRatio
    ? ` style="--mercy-photo-aspect:${Number(post.imageAspectRatio).toFixed(4)}"`
    : '';
  const reactionEntries = Object.entries(reactions).map(([reactUid, value]) => ({
    uid: reactUid,
    label: typeof value === 'string' ? value : value?.label,
    name: typeof value === 'string' ? 'Friend' : value?.name || 'Friend',
    avatar: typeof value === 'string' ? 'person' : value?.avatar || 'person'
  })).filter(r => r.label);
  return `<article class="mercy-card">
    <div class="mercy-card-top">
      <span class="mercy-avatar">${_renderAvatar(post.authorAvatar || 'person')}</span>
      <div><strong>${_lbEscape(post.authorName || 'Someone')}</strong><small>${_communityPostTime(post)}</small></div>
      <span class="mercy-category">${_lbEscape(post.promptCategory || 'Praise')}</span>
      ${post.scripture?.ref ? `<span class="mercy-category mercy-scripture-chip"><span class="material-symbols-outlined">menu_book</span>${_lbEscape(post.scripture.ref)}</span>` : ''}
    </div>
    ${hasMedia ? `<div class="mercy-media${scripture ? ' has-scripture' : ''}"${mediaStyle}>
      ${hasPhoto ? `<div class="mercy-slide"><img loading="lazy" src="${_lbEscape(post.imageUrl)}" alt="Praise photo" onload="syncMercyImageAspect(this)"></div>` : ''}
      ${scripture}
    </div>` : ''}
    ${slideDots}
    ${post.promptText ? `<div class="mercy-prompt">${_lbEscape(post.promptText || '')}</div>` : ''}
    <p class="mercy-body">${_lbEscape(post.body || '')}</p>
    <div class="mercy-chips">
      ${taggedNames.map(name => `<span><span class="material-symbols-outlined">person_heart</span>${_lbEscape(name)}</span>`).join('')}
    </div>
    ${mine ? `<div class="mercy-owner-actions">
      <button class="mercy-journal-action ${saved ? 'saved' : ''}" onclick="saveMercyToJournal('${post.id}', null, this)"><span class="material-symbols-outlined">${saved ? 'bookmark_added' : 'bookmark'}</span>${saved ? 'Saved' : 'Journal'}</button>
      <button class="mercy-delete-action" onclick="deleteMercyPost('${post.id}')"><span class="material-symbols-outlined">delete</span>Delete</button>
    </div>` : `<div class="mercy-reactions">
      ${['Amen','Thankful','Praying','Encouraged'].map(label => {
        const active = reactions[uid]?.label === label || reactions[uid] === label;
        const count = Object.values(reactions).filter(r => (typeof r === 'string' ? r : r?.label) === label).length;
        return `<button class="${active ? 'active' : ''}" onclick="reactMercyPost('${post.id}','${label}')">${label}${count ? `<small>${count}</small>` : ''}</button>`;
      }).join('')}
    </div>`}
    <div class="mercy-social-row">
      <button class="cp-comment-btn" onclick="openMercyComments('${post.id}')"><span class="material-symbols-outlined">chat_bubble</span><small>${Number(post.commentCount || 0)}</small></button>
      ${_mercyReactionStackHtml(post.id, reactionEntries)}
    </div>
  </article>`;
}

function _mercyReactionStackHtml(postId, entries = []) {
  if (!entries.length) return '';
  const shown = entries.slice(0, 4);
  const extra = entries.length - shown.length;
  return `<button class="cp-reaction-stack mercy-reaction-stack" onclick="openMercyReactions('${postId}')">
    ${shown.map(r => `<span>${_renderAvatar(r.avatar || 'person')}</span>`).join('')}
    ${extra > 0 ? `<em>+${extra}</em>` : ''}
  </button>`;
}

function _mercyScriptureCard(scripture, options = {}) {
  const bg = options.bg || 'theme';
  const font = options.font || 'system';
  const color = options.color || 'var(--font-color)';
  return `<div class="mercy-slide mercy-scripture-card mercy-scripture-${bg} mercy-font-${font}" style="--mercy-scripture-color:${_lbEscape(color)}">
    <span>${_lbEscape(scripture.ref || 'Scripture')}</span>
    <p>${_lbEscape(scripture.text || '')}</p>
  </div>`;
}

function openMercyComposer(prefill = {}) {
  if (!window.Auth?.getCurrentUser()) { alert('Sign in to post a Praise.'); return; }
  _mercyImageBlob = null;
  _mercyImageDataUrl = null;
  _mercyPostWithoutPhoto = false;
  _mercyPhotoAspectRatio = 4 / 3;
  _mercyPromptChoiceMode = 'guided';
  _mercyLockedFriendUid = prefill.lockedFriend ? (prefill.friendUid || null) : null;
  _mercyPromptMode = prefill.friendUid ? 'friend' : 'regular';
  clearMercyPhoto();
  _populateMercyFriendSelect(prefill.friendUid || '', prefill.friendName || '', prefill.promptText || '');
  if (prefill.friendUid && prefill.friendName) {
    const sel = document.getElementById('mercyFriendSelect');
    if (sel && ![...sel.options].some(opt => opt.value === prefill.friendUid)) {
      const opt = document.createElement('option');
      opt.value = prefill.friendUid;
      opt.textContent = prefill.friendName;
      opt.dataset.name = prefill.friendName;
      opt.selected = true;
      sel.appendChild(opt);
    }
    if (sel) sel.value = prefill.friendUid;
  }
  _populateMercyPromptSelect(prefill.promptText);
  populateMercyBooks();
  const friendMode = document.getElementById('mercyFriendEncouragement');
  if (friendMode) friendMode.checked = !!prefill.friendUid;
  const noPhoto = document.getElementById('mercyNoPhoto');
  if (noPhoto) noPhoto.checked = false;
  const extraFriends = document.getElementById('mercyExtraFriends');
  if (extraFriends) extraFriends.innerHTML = '';
  const scriptureToggle = document.getElementById('mercyAttachScripture');
  if (scriptureToggle) scriptureToggle.checked = false;
  document.getElementById('mercyBody').value = '';
  document.getElementById('mercyScriptureRef').value = '';
  document.getElementById('mercyScriptureText').value = '';
  document.getElementById('mercyCustomPrompt').value = '';
  setMercyPromptMode('guided');
  updateMercyLockedFriendUI();
  toggleMercyScripture();
  document.getElementById('mercySaveThis').checked = localStorage.getItem('merciesAutoSave') === 'true';
  toggleMercyNoPhoto();
  document.getElementById('mercyComposerModal')?.classList.add('open');
  requestAnimationFrame(() => {
    const card = document.querySelector('#mercyComposerModal .mercy-composer-card');
    if (card) card.scrollTop = 0;
  });
}

function closeMercyComposer() {
  document.getElementById('mercyComposerModal')?.classList.remove('open');
  _mercyLockedFriendUid = null;
}

function updateMercyLockedFriendUI() {
  const locked = !!_mercyLockedFriendUid;
  const notice = document.getElementById('mercyLockedFriendNotice');
  const picker = document.getElementById('mercyFriendPickerBtn');
  const addBtn = document.getElementById('mercyAddFriendBtn');
  const friendToggle = document.getElementById('mercyFriendEncouragement');
  notice?.classList.toggle('hidden', !locked);
  if (picker) {
    picker.disabled = locked;
    picker.classList.toggle('locked', locked);
  }
  if (addBtn) addBtn.disabled = locked || !!friendToggle?.checked;
  if (friendToggle) {
    friendToggle.checked = locked || friendToggle.checked;
    friendToggle.disabled = locked;
  }
}

function setMercyPromptMode(mode = 'guided') {
  _mercyPromptChoiceMode = ['guided', 'custom', 'none'].includes(mode) ? mode : 'guided';
  document.querySelectorAll('#mercyPromptMode button').forEach(btn => btn.classList.toggle('active', btn.dataset.promptMode === _mercyPromptChoiceMode));
  document.getElementById('mercyPromptSelect')?.classList.toggle('hidden', _mercyPromptChoiceMode !== 'guided');
  document.getElementById('mercyCustomPrompt')?.classList.toggle('hidden', _mercyPromptChoiceMode !== 'custom');
  document.getElementById('mercyFriendEncouragement')?.closest('.mercy-toggle-card')?.classList.toggle('hidden', _mercyPromptChoiceMode !== 'guided');
}

function _currentMercyPromptText() {
  if (_mercyPromptChoiceMode === 'none') return '';
  if (_mercyPromptChoiceMode === 'custom') return document.getElementById('mercyCustomPrompt')?.value.trim() || '';
  return document.getElementById('mercyPromptSelect')?.value || _mercyPromptToday();
}

function _populateMercyPromptSelect(selectedText) {
  const sel = document.getElementById('mercyPromptSelect');
  if (!sel) return;
  const prompts = _mercyPromptMode === 'friend'
    ? MERCY_FRIEND_PROMPTS.map(p => p.replaceAll('[friend]', _mercyCleanFriendName(_selectedMercyFriendName())))
    : MERCY_PROMPTS;
  const defaultPrompt = selectedText || (_mercyPromptMode === 'friend' ? prompts[0] : _mercyPromptToday());
  sel.innerHTML = prompts.map(p => `<option value="${_lbEscape(p)}"${p === defaultPrompt ? ' selected' : ''}>${_lbEscape(p)}</option>`).join('');
}

function _populateMercyFriendSelect(selectedUid = '', selectedName = '', selectedPromptText = '') {
  const sel = document.getElementById('mercyFriendSelect');
  _fillMercyFriendSelect(sel, selectedUid, 'Tag one friend (optional)');
  if (sel && selectedUid && selectedName && ![...sel.options].some(opt => opt.value === selectedUid)) {
    const opt = document.createElement('option');
    opt.value = selectedUid;
    opt.textContent = selectedName;
    opt.dataset.name = selectedName;
    opt.selected = true;
    sel.appendChild(opt);
  }
  setTimeout(() => _populateMercyPromptSelect(selectedPromptText), 150);
}

function addMercyFriendTag(selectedUid = '') {
  const wrap = document.getElementById('mercyExtraFriends');
  if (!wrap || document.getElementById('mercyFriendEncouragement')?.checked) return;
  const row = document.createElement('div');
  row.className = 'mercy-extra-friend-row';
  const selectId = `mercyExtraFriend_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  row.innerHTML = `<select id="${selectId}" class="mercy-extra-friend-select" onchange="updateMercyFriendOptions()" hidden><option value="">Tag another friend</option></select><button class="mercy-picker-button" type="button" onclick="openMercyFriendPicker('${selectId}')"><span>Tag another friend</span><span class="material-symbols-outlined">expand_more</span></button><button type="button" aria-label="Remove friend tag" onclick="this.closest('.mercy-extra-friend-row')?.remove(); updateMercyFriendOptions();"><span class="material-symbols-outlined">close</span></button>`;
  wrap.appendChild(row);
  const sel = row.querySelector('select');
  _fillMercyFriendSelect(sel, selectedUid, 'Tag another friend');
}

function _selectedMercyFriendUids() {
  return [
    document.getElementById('mercyFriendSelect')?.value || '',
    ...[...document.querySelectorAll('.mercy-extra-friend-select')].map(sel => sel.value || '')
  ].filter(Boolean);
}

function _fillMercyFriendSelect(sel, selectedUid = '', placeholder = 'Tag one friend (optional)') {
  if (!sel) return;
  sel.innerHTML = `<option value="">${placeholder}</option>`;
  const selected = new Set(_selectedMercyFriendUids().filter(uid => uid !== selectedUid));
  Promise.all((friendsList || []).map(uid => window.Friends?.getUser(uid).catch(() => null)))
    .then(users => users.filter(Boolean).sort((a, b) => (a.displayName || a.username || '').localeCompare(b.displayName || b.username || '')))
    .then(users => {
      users.forEach(u => {
        const name = u?.displayName || u?.username || 'Friend';
        const opt = document.createElement('option');
        opt.value = u.uid; opt.textContent = name; opt.dataset.name = name;
        opt.disabled = selected.has(u.uid);
        if (u.uid === selectedUid) opt.selected = true;
        sel.appendChild(opt);
      });
      updateMercyFriendPickerButtons();
    }).catch(() => {});
}

function updateMercyFriendOptions() {
  _fillMercyFriendSelect(document.getElementById('mercyFriendSelect'), document.getElementById('mercyFriendSelect')?.value || '', 'Tag one friend (optional)');
  document.querySelectorAll('.mercy-extra-friend-select').forEach(sel => _fillMercyFriendSelect(sel, sel.value || '', 'Tag another friend'));
}

function updateMercyFriendPickerButtons() {
  const mainSel = document.getElementById('mercyFriendSelect');
  const mainBtn = document.getElementById('mercyFriendPickerBtn');
  if (mainSel && mainBtn) {
    const label = mainBtn.querySelector('span');
    if (label) label.textContent = mainSel.value ? (mainSel.selectedOptions?.[0]?.textContent || 'Friend') : 'Tag one friend (optional)';
  }
  document.querySelectorAll('.mercy-extra-friend-row').forEach(row => {
    const sel = row.querySelector('select');
    const btn = row.querySelector('.mercy-picker-button');
    if (sel && btn) {
      const label = btn.querySelector('span');
      if (label) label.textContent = sel.value ? (sel.selectedOptions?.[0]?.textContent || 'Friend') : 'Tag another friend';
    }
  });
}

async function openMercyFriendPicker(selectId) {
  if (_mercyLockedFriendUid && selectId === 'mercyFriendSelect') return;
  _mercyFriendPickerTargetId = selectId;
  const list = document.getElementById('mercyFriendPickerList');
  if (!list) return;
  const selected = new Set(_selectedMercyFriendUids());
  const target = document.getElementById(selectId);
  if (target?.value) selected.delete(target.value);
  list.innerHTML = '<p class="fr-loading">Loading friends...</p>';
  document.getElementById('mercyFriendPickerOverlay')?.classList.remove('hidden');
  const users = (await Promise.all((friendsList || []).map(uid => window.Friends?.getUser(uid).catch(() => null))))
    .filter(Boolean)
    .sort((a, b) => (a.displayName || a.username || '').localeCompare(b.displayName || b.username || ''));
  list.innerHTML = users.length ? users.map(u => {
    const name = _lbEscape(u.displayName || u.username || 'Friend');
    const disabled = selected.has(u.uid);
    const active = target?.value === u.uid;
    return `<button class="mercy-friend-choice${active ? ' selected' : ''}" ${disabled ? 'disabled' : ''} onclick="selectMercyFriend('${selectId}','${u.uid}','${name.replace(/'/g, "\\'")}')">
      <span class="mercy-avatar">${_renderAvatar(_frAvatarValue(u))}</span><span>${name}</span>${active ? '<span class="material-symbols-outlined">check</span>' : ''}
    </button>`;
  }).join('') : '<p class="fr-empty-sm">Add friends to tag them.</p>';
}

function closeMercyFriendPicker() {
  document.getElementById('mercyFriendPickerOverlay')?.classList.add('hidden');
  _mercyFriendPickerTargetId = null;
}

function selectMercyFriend(selectId, uid, name) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  let opt = [...sel.options].find(o => o.value === uid);
  if (!opt) {
    opt = document.createElement('option');
    opt.value = uid; opt.textContent = name; opt.dataset.name = name;
    sel.appendChild(opt);
  }
  sel.value = uid;
  closeMercyFriendPicker();
  onMercyFriendChanged();
}

function _selectedMercyFriendName() {
  const sel = document.getElementById('mercyFriendSelect');
  if (!sel?.value) return '';
  const opt = sel.selectedOptions?.[0];
  return opt?.dataset?.name || opt?.textContent || '';
}

function toggleMercyFriendMode() {
  _mercyPromptMode = document.getElementById('mercyFriendEncouragement')?.checked ? 'friend' : 'regular';
  const friendMode = _mercyPromptMode === 'friend';
  const addBtn = document.getElementById('mercyAddFriendBtn');
  if (addBtn) addBtn.disabled = friendMode || !!_mercyLockedFriendUid;
  if (friendMode || _mercyLockedFriendUid) document.getElementById('mercyExtraFriends')?.replaceChildren();
  _populateMercyPromptSelect();
  updateMercyLockedFriendUI();
}

function onMercyFriendChanged() {
  _populateMercyPromptSelect();
  updateMercyFriendOptions();
}

function onMercyPromptChanged() {}

async function populateMercyBooks() {
  await loadRhemaScripts().catch(() => {});
  const sel = document.getElementById('mercyScriptureBook');
  if (!sel) return;
  const books = window.RhemaEnglishBooks || [];
  sel.innerHTML = books.map(book => `<option value="${book.code}">${_lbEscape(book.name)}</option>`).join('');
  if (books.find(book => book.code === 'PSA')) sel.value = 'PSA';
  updateMercyRefPills();
  populateMercyChapters();
}

function populateMercyChapters() {
  const book = document.getElementById('mercyScriptureBook')?.value;
  const sel = document.getElementById('mercyScriptureChapter');
  const data = window.RhemaMSB?.[book] || {};
  if (!sel) return;
  const chapters = Object.keys(data).map(Number).sort((a, b) => a - b);
  sel.innerHTML = chapters.map(ch => `<option value="${ch}">${ch}</option>`).join('');
  updateMercyRefPills();
  populateMercyVerses();
}

function populateMercyVerses() {
  const book = document.getElementById('mercyScriptureBook')?.value;
  const chapter = document.getElementById('mercyScriptureChapter')?.value;
  const sel = document.getElementById('mercyScriptureVerse');
  const data = window.RhemaMSB?.[book]?.[chapter] || {};
  if (!sel) return;
  const verses = Object.keys(data).map(Number).sort((a, b) => a - b);
  sel.innerHTML = verses.map(v => `<option value="${v}">${v}</option>`).join('');
  updateMercyRefPills();
  updateMercyScriptureFromPicker();
}

function updateMercyScriptureFromPicker() {
  const book = document.getElementById('mercyScriptureBook')?.value;
  const chapter = document.getElementById('mercyScriptureChapter')?.value;
  const verse = document.getElementById('mercyScriptureVerse')?.value;
  const bookName = (window.RhemaEnglishBooks || []).find(b => b.code === book)?.name || book;
  const text = _rhemaEnglishText(book, chapter, verse, 'MSB');
  const ref = document.getElementById('mercyScriptureRef');
  const textEl = document.getElementById('mercyScriptureText');
  if (ref) ref.value = book && chapter && verse ? `${bookName} ${chapter}:${verse}` : '';
  if (textEl) textEl.value = text || '';
  updateMercyRefPills();
  updateMercyScripturePreview();
}

function updateMercyRefPills() {
  const book = document.getElementById('mercyScriptureBook')?.value;
  const chapter = document.getElementById('mercyScriptureChapter')?.value;
  const verse = document.getElementById('mercyScriptureVerse')?.value;
  const bookName = (window.RhemaEnglishBooks || []).find(b => b.code === book)?.name || 'Book';
  const b = document.getElementById('mercyBookPill');
  const c = document.getElementById('mercyChapterPill');
  const v = document.getElementById('mercyVersePill');
  const pillHtml = (icon, text) => `<span class="material-symbols-outlined">${icon}</span><strong>${_lbEscape(text)}</strong><span class="material-symbols-outlined">expand_more</span>`;
  if (b) b.innerHTML = pillHtml('menu_book', bookName);
  if (c) c.innerHTML = pillHtml('format_list_numbered', chapter ? `Chapter ${chapter}` : 'Chapter');
  if (v) v.innerHTML = pillHtml('pin', verse ? `Verse ${verse}` : 'Verse');
}

function openMercyBookPicker() {
  closeMercyPickerSheet();
  const overlay = document.getElementById('mercyBookPickerOverlay');
  const list = document.getElementById('mercyBookList');
  if (!overlay || !list) return;
  const books = window.RhemaEnglishBooks || [];
  const current = document.getElementById('mercyScriptureBook')?.value;
  list.innerHTML = books.map(book => `<div class="rhema-book-row${book.code === current ? ' selected' : ''}" onclick="selectMercyBook('${book.code}')">
    <span class="material-symbols-outlined rhema-book-icon">menu_book</span>
    <span class="rhema-book-name">${_lbEscape(book.name)}</span>
    <span class="material-symbols-outlined rhema-book-check">check</span>
  </div>`).join('');
  const search = document.getElementById('mercyBookSearch');
  if (search) search.value = '';
  overlay.classList.remove('hidden');
}

function openMercyChapterPicker() {
  closeMercyPickerSheet();
  const overlay = document.getElementById('mercyChapterPickerOverlay');
  const grid = document.getElementById('mercyChapterGrid');
  const book = document.getElementById('mercyScriptureBook')?.value;
  const current = document.getElementById('mercyScriptureChapter')?.value;
  if (!overlay || !grid || !book) return;
  const chapters = Object.keys(window.RhemaMSB?.[book] || {}).map(Number).sort((a,b) => a-b);
  grid.innerHTML = chapters.map(ch => `<div class="rhema-num-cell${String(ch) === String(current) ? ' selected' : ''}" onclick="selectMercyChapter('${ch}')">${ch}</div>`).join('');
  overlay.classList.remove('hidden');
}

function openMercyVersePicker() {
  closeMercyPickerSheet();
  const overlay = document.getElementById('mercyVersePickerOverlay');
  const grid = document.getElementById('mercyVerseGrid');
  const book = document.getElementById('mercyScriptureBook')?.value;
  const chapter = document.getElementById('mercyScriptureChapter')?.value;
  const current = document.getElementById('mercyScriptureVerse')?.value;
  if (!overlay || !grid || !book || !chapter) return;
  const verses = Object.keys(window.RhemaMSB?.[book]?.[chapter] || {}).map(Number).sort((a,b) => a-b);
  grid.innerHTML = verses.map(v => `<div class="rhema-num-cell${String(v) === String(current) ? ' selected' : ''}" onclick="selectMercyVerse('${v}')">${v}</div>`).join('');
  overlay.classList.remove('hidden');
}

function closeMercyPickerSheet() {
  ['mercyBookPickerOverlay','mercyChapterPickerOverlay','mercyVersePickerOverlay'].forEach(id => document.getElementById(id)?.classList.add('hidden'));
}

function mercyFilterBooks(query = '') {
  const q = query.toLowerCase().trim();
  document.getElementById('mercyBookList')?.querySelectorAll('.rhema-book-row').forEach(row => {
    const name = row.querySelector('.rhema-book-name')?.textContent?.toLowerCase() || '';
    row.style.display = !q || name.includes(q) ? '' : 'none';
  });
}

function selectMercyBook(code) {
  const sel = document.getElementById('mercyScriptureBook');
  if (sel) sel.value = code;
  closeMercyPickerSheet();
  populateMercyChapters();
}

function selectMercyChapter(chapter) {
  const sel = document.getElementById('mercyScriptureChapter');
  if (sel) sel.value = chapter;
  closeMercyPickerSheet();
  populateMercyVerses();
}

function selectMercyVerse(verse) {
  const sel = document.getElementById('mercyScriptureVerse');
  if (sel) sel.value = verse;
  closeMercyPickerSheet();
  updateMercyScriptureFromPicker();
}

function toggleMercyScripture() {
  const enabled = !!document.getElementById('mercyAttachScripture')?.checked;
  const controls = document.getElementById('mercyScriptureControls');
  controls?.classList.toggle('disabled', !enabled);
  controls?.querySelectorAll('select,input,textarea').forEach(el => {
    el.disabled = !enabled;
  });
  if (enabled && !document.getElementById('mercyScriptureBook')?.options?.length) populateMercyBooks();
  updateMercyScripturePreview();
}

function updateMercyScripturePreview() {
  const preview = document.getElementById('mercyScripturePreview');
  if (!preview) return;
  const enabled = !!document.getElementById('mercyAttachScripture')?.checked;
  const ref = document.getElementById('mercyScriptureRef')?.value || 'Scripture';
  const text = document.getElementById('mercyScriptureText')?.value || 'Select a verse to preview the card.';
  const bg = document.getElementById('mercyScriptureBg')?.value || 'theme';
  const font = document.getElementById('mercyScriptureFont')?.value || 'system';
  const color = document.getElementById('mercyScriptureColor')?.value || '#123532';
  preview.className = `mercy-scripture-preview mercy-scripture-${bg} mercy-font-${font}${enabled ? '' : ' disabled'}`;
  preview.style.setProperty('--mercy-scripture-color', color);
  preview.innerHTML = `<span>${_lbEscape(ref)}</span><p>${_lbEscape(text)}</p>`;
}

async function handleMercyPhotoSelected(input) {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    _mercyOriginalImageFile = file;
    _mercyPostWithoutPhoto = false;
    const noPhoto = document.getElementById('mercyNoPhoto');
    if (noPhoto) noPhoto.checked = false;
    if (_mercyPhotoPreviewUrl) URL.revokeObjectURL(_mercyPhotoPreviewUrl);
    _mercyPhotoPreviewUrl = URL.createObjectURL(file);
    const dims = await getMercyImageDimensions(file).catch(() => null);
    _mercyPhotoAspectRatio = dims?.aspectRatio || 4 / 3;
    document.getElementById('mercyPhotoPreview').src = _mercyPhotoPreviewUrl;
    updateMercyPhotoPreviewAspect();
    document.getElementById('mercyPhotoPreviewWrap')?.classList.remove('hidden');
    document.getElementById('mercyPhotoPicker')?.classList.add('hidden');
    const result = await compressMercyImage(file);
    _mercyImageBlob = result.blob;
    _mercyImageDataUrl = result.dataUrl;
    _mercyPhotoAspectRatio = result.aspectRatio || _mercyPhotoAspectRatio;
    updateMercyPhotoPreviewAspect();
  } catch (e) {
    alert('Could not prepare that photo. Try a different image.');
  }
}

function clearMercyPhoto() {
  _mercyImageBlob = null;
  _mercyImageDataUrl = null;
  _mercyOriginalImageFile = null;
  _mercyPhotoAspectRatio = 4 / 3;
  if (_mercyPhotoPreviewUrl) URL.revokeObjectURL(_mercyPhotoPreviewUrl);
  _mercyPhotoPreviewUrl = null;
  document.getElementById('mercyPhotoPreviewWrap')?.classList.add('hidden');
  document.getElementById('mercyPhotoPicker')?.classList.remove('hidden');
}

function toggleMercyNoPhoto() {
  _mercyPostWithoutPhoto = !!document.getElementById('mercyNoPhoto')?.checked;
  document.getElementById('mercyPhotoPicker')?.classList.toggle('hidden', _mercyPostWithoutPhoto || !!_mercyOriginalImageFile);
  if (_mercyPostWithoutPhoto) clearMercyPhoto();
  document.getElementById('mercyPhotoPicker')?.classList.toggle('hidden', _mercyPostWithoutPhoto);
}

function updateMercyPhotoPreviewAspect() {
  const wrap = document.getElementById('mercyPhotoPreviewWrap');
  if (wrap) wrap.style.setProperty('--mercy-photo-aspect', String(_mercyPhotoAspectRatio || (4 / 3)));
}

function syncMercyImageAspect(img) {
  const media = img?.closest?.('.mercy-media');
  if (!media || !img.naturalWidth || !img.naturalHeight) return;
  media.style.setProperty('--mercy-photo-aspect', String(img.naturalWidth / img.naturalHeight));
}

async function getMercyImageDimensions(file) {
  let url = null;
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      url = URL.createObjectURL(file);
      image.src = url;
    });
    return { width: img.width, height: img.height, aspectRatio: img.width / Math.max(1, img.height) };
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}

async function compressMercyImage(file, options = {}) {
  let url = null;
  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    url = URL.createObjectURL(file);
    image.src = url;
  });
  if (url) URL.revokeObjectURL(url);
  const max = 1600;
  let scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  const type = canvas.toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
  let quality = 0.76;
  let blob = null;
  let dataUrl = '';
  for (let attempt = 0; attempt < 6; attempt++) {
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    blob = await new Promise(resolve => canvas.toBlob(resolve, type, quality));
    if (blob && blob.size <= 360 * 1024) break;
    quality = Math.max(0.52, quality - 0.06);
    scale *= 0.86;
  }
  if (!blob) throw new Error('Praise image compression failed');
  dataUrl = canvas.toDataURL(type, quality);
  return { blob, dataUrl, type, aspectRatio: canvas.width / Math.max(1, canvas.height) };
}

async function submitMercyPost() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const body = document.getElementById('mercyBody')?.value.trim() || '';
  if (!body) { alert('Write a short response first.'); return; }
  const scriptureEnabled = !!document.getElementById('mercyAttachScripture')?.checked;
  const scriptureRef = scriptureEnabled ? (document.getElementById('mercyScriptureRef')?.value.trim() || '') : '';
  const scriptureText = scriptureEnabled ? (document.getElementById('mercyScriptureText')?.value.trim() || '') : '';
  if (scriptureRef && !scriptureText) { alert('Add verse text or remove the Scripture reference.'); return; }
  const friendUid = document.getElementById('mercyFriendSelect')?.value || null;
  const friendName = friendUid ? _selectedMercyFriendName() : null;
  const extraTagged = [...document.querySelectorAll('.mercy-extra-friend-select')]
    .map(sel => ({ uid: sel.value, name: sel.selectedOptions?.[0]?.dataset?.name || sel.selectedOptions?.[0]?.textContent || '' }))
    .filter(f => f.uid);
  const taggedMap = new Map();
  if (friendUid) taggedMap.set(friendUid, friendName);
  extraTagged.forEach(f => taggedMap.set(f.uid, f.name));
  const taggedFriendUids = [...taggedMap.keys()];
  const taggedFriendNames = [...taggedMap.values()].filter(Boolean);
  const btn = document.getElementById('mercySubmitBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Posting...'; }
  try {
    const ready = await waitForMerciesApi();
    if (!ready) {
      alert('Praises is still connecting. Try again in a moment.');
      return;
    }
    const post = {
      body,
      promptText: _currentMercyPromptText(),
      promptCategory: document.getElementById('mercyFriendEncouragement')?.checked ? 'Friend Encouragement' : 'Daily Praise',
      promptMode: _mercyPromptChoiceMode,
      photoMode: _mercyOriginalImageFile ? 'full' : null,
      imageAspectRatio: _mercyOriginalImageFile ? _mercyPhotoAspectRatio : null,
      scripture: scriptureText ? { ref: scriptureRef || 'Scripture', text: scriptureText } : null,
      scriptureCard: scriptureText ? {
        bg: document.getElementById('mercyScriptureBg')?.value || 'theme',
        font: document.getElementById('mercyScriptureFont')?.value || 'system',
        color: document.getElementById('mercyScriptureColor')?.value || '#123532'
      } : null,
      taggedFriendUid: friendUid,
      taggedFriendName: friendName,
      taggedFriendUids,
      taggedFriendNames,
      friendEncouragement: !!document.getElementById('mercyFriendEncouragement')?.checked
    };
    const authorName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Someone';
    const created = await window.Mercies.add(uid, authorName, _currentProfileAvatarValue(), friendsList, _mercyImageBlob, post);
    const id = typeof created === 'string' ? created : created?.id;
    if (!id) { alert('Could not post this Praise right now. Try again.'); return; }
    if (typeof created?.streakDays === 'number') {
      localStorage.setItem('mercyStreakDays', String(created.streakDays));
      localStorage.setItem('mercyLastPostDate', _localDateKey(new Date(created.createdAtMs || Date.now())));
      updatePraiseStreakUI();
    } else {
      markMercyPostedToday();
    }
    if (document.getElementById('mercySaveThis')?.checked) {
      await saveMercyToJournal(id, {
        id,
        ...post,
        authorUid: uid,
        imageUrl: created?.imageUrl || null,
        imagePath: created?.imagePath || null,
        imageDataUrl: _mercyImageDataUrl,
        createdAtMs: created?.createdAtMs || Date.now()
      });
    }
    if (post.friendEncouragement && taggedFriendUids.includes(_pendingMercyFriendEncouragement?.friendUid)) {
      clearPendingMercyFriendEncouragement(_pendingMercyFriendEncouragement.friendUid);
    }
    closeMercyComposer();
  } catch (e) {
    console.warn('submitMercyPost:', e);
    alert('Could not post this Praise right now. Try again.');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Post Praise'; }
  }
}

async function reactMercyPost(postId, label) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  await window.Mercies?.react?.(postId, uid, label);
}

function openMercyComments(postId) {
  _sharedCommentsMode = 'mercy';
  _mercyCommentsPostId = postId;
  const post = _merciesPosts.find(p => p.id === postId);
  const title = document.getElementById('communityCommentsTitle');
  if (title) title.textContent = post?.scripture?.ref || 'Praise Comments';
  const input = document.getElementById('communityCommentInput');
  if (input) input.value = '';
  document.getElementById('communityCommentsModal')?.classList.add('open');
  const list = document.getElementById('communityCommentsList');
  if (list) list.innerHTML = '<p class="study-board-empty">Loading comments...</p>';
  if (_mercyCommentsUnsub) _mercyCommentsUnsub();
  _mercyCommentsUnsub = window.Mercies?.listenComments?.(postId, comments => {
    const el = document.getElementById('communityCommentsList');
    if (!el) return;
    if (!comments.length) {
      el.innerHTML = '<p class="community-comment-empty">No comments yet. Start the conversation.</p>';
      return;
    }
    el.innerHTML = comments.map(c => `<div class="community-comment-row">
      <span class="community-comment-avatar">${_renderAvatar(c.authorAvatar || 'person')}</span>
      <div><strong>${_lbEscape(c.authorName || 'Someone')}</strong><p>${_lbEscape(c.body || '')}</p><small>${_communityPostTime(c)}</small></div>
    </div>`).join('');
  }) || null;
}

function closeMercyComments() {
  document.getElementById('communityCommentsModal')?.classList.remove('open');
  if (_mercyCommentsUnsub) { _mercyCommentsUnsub(); _mercyCommentsUnsub = null; }
  _mercyCommentsPostId = null;
}

async function submitMercyComment() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  const input = document.getElementById('communityCommentInput');
  const text = input?.value.trim() || '';
  if (!uid || !_mercyCommentsPostId || !text) return;
  const btn = document.getElementById('communityCommentSubmit');
  if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
  const ok = await window.Mercies?.addComment?.(_mercyCommentsPostId, uid, text);
  if (btn) { btn.disabled = false; btn.textContent = 'Comment'; }
  if (ok && input) input.value = '';
}

function openMercyReactions(postId) {
  _sharedCommentsMode = 'mercy';
  const post = _merciesPosts.find(p => p.id === postId);
  const people = document.getElementById('communityReactionPeople');
  if (!post || !people) return;
  const entries = Object.values(post.reactions || {}).map(value =>
    typeof value === 'string'
      ? { label: value, name: 'Friend', avatar: 'person' }
      : { label: value?.label, name: value?.name || 'Friend', avatar: value?.avatar || 'person' }
  ).filter(r => r.label);
  people.innerHTML = entries.length
    ? entries.map(r => `<div class="community-reaction-person"><span>${_renderAvatar(r.avatar)}</span><strong>${_lbEscape(r.name)}</strong><em>${_lbEscape(r.label)}</em></div>`).join('')
    : '<p class="community-comment-empty">No reactions yet.</p>';
  document.getElementById('communityReactionsModal')?.classList.add('open');
}

async function deleteMercyPost(postId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid || !postId) return;
  if (!confirm('Delete this Praise from your friends feed?')) return;
  const ok = await window.Mercies?.delete?.(postId, uid);
  if (!ok) { alert('Could not delete this Praise right now.'); return; }
  _merciesPosts = _merciesPosts.filter(post => post.id !== postId);
  renderMerciesFeed();
}

async function deleteMercyJournalEntry(entryId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid || !entryId) return;
  if (!confirm('Delete this saved Praise from your Journal?')) return;
  const ok = await window.Mercies?.deleteJournal?.(uid, entryId);
  if (!ok) { alert('Could not delete this journal entry right now.'); return; }
  await deleteMercyJournalCacheEntry(entryId);
  _merciesJournalEntries = _merciesJournalEntries.filter(entry => entry.id !== entryId && entry.localId !== entryId);
  renderMerciesJournalEntries(_merciesJournalEntries);
}

function markMercyPostedToday() {
  const today = new Date().toISOString().slice(0, 10);
  if (localStorage.getItem('mercyLastPostDate') === today) {
    updatePraiseStreakUI();
    return parseInt(localStorage.getItem('mercyStreakDays') || '1', 10);
  }
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const current = parseInt(localStorage.getItem('mercyStreakDays') || '0', 10);
  const next = localStorage.getItem('mercyLastPostDate') === yesterday ? current + 1 : 1;
  localStorage.setItem('mercyLastPostDate', today);
  localStorage.setItem('mercyStreakDays', String(next));
  updatePraiseStreakUI();
  return next;
}

function mercyDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('MerciesJournalDB', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('entries', { keyPath: 'localId' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveMercyToJournal(postId, postOverride = null, button = null) {
  const post = postOverride || _merciesPosts.find(p => p.id === postId);
  if (!post) return;
  const uid = window.Auth?.getCurrentUser()?.uid;
  const remoteId = uid && window.Mercies?.saveJournal ? await window.Mercies.saveJournal(uid, post) : null;
  if (uid && !post.journalSavedBy?.includes(uid)) {
    post.journalSavedBy = [...(post.journalSavedBy || []), uid];
  }
  const db = await mercyDb();
  const tx = db.transaction('entries', 'readwrite');
  tx.objectStore('entries').put({
    localId: remoteId || post.id || crypto.randomUUID(),
    remotePostId: post.id || post.remotePostId || null,
    date: new Date(post.createdAtMs || Date.now()).toLocaleDateString(),
    createdAtMs: post.createdAtMs || Date.now(),
    promptText: post.promptText,
    promptCategory: post.promptCategory,
    body: post.body,
    imageDataUrl: post.imageDataUrl || post.imageUrl,
    scripture: post.scripture || null,
    scriptureCard: post.scriptureCard || null,
    taggedFriendUid: post.taggedFriendUid || null,
    taggedFriendName: post.taggedFriendName || null,
    taggedFriendUids: post.taggedFriendUids || [],
    taggedFriendNames: post.taggedFriendNames || [],
    friendEncouragement: !!post.friendEncouragement
  });
  await new Promise(resolve => tx.oncomplete = resolve);
  if (button) {
    button.classList.add('saved', 'just-saved');
    button.innerHTML = '<span class="material-symbols-outlined">bookmark_added</span>Saved';
    setTimeout(() => button.classList.remove('just-saved'), 900);
  }
  startMerciesJournal();
}

async function renderMerciesJournal() {
  const list = document.getElementById('merciesJournalList');
  if (!list) return;
  try {
    const db = await mercyDb();
    const tx = db.transaction('entries', 'readonly');
    const req = tx.objectStore('entries').getAll();
    req.onsuccess = () => {
      const entries = (req.result || []).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      renderMerciesJournalEntries(entries);
    };
  } catch {
    list.innerHTML = '<p class="study-board-empty">Praises Journal is not available on this device.</p>';
  }
}

function startMerciesJournal() {
  const list = document.getElementById('merciesJournalList');
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!list) return;
  renderMerciesJournal();
  if (!uid || !window.Mercies?.listenJournal) return;
  if (_merciesJournalUnsub) return;
  _merciesJournalUnsub = window.Mercies.listenJournal(uid, entries => {
    _merciesJournalEntries = entries || [];
    cacheMercyJournalEntries(_merciesJournalEntries);
    if (_merciesJournalEntries.length) renderMerciesJournalEntries(_merciesJournalEntries);
    else renderMerciesJournal();
  });
}

function renderMerciesJournalEntries(entries = []) {
  const list = document.getElementById('merciesJournalList');
  if (!list) return;
  list.innerHTML = entries.length ? entries.map(e => {
    const img = e.imageUrl || e.imageDataUrl || '';
    const tags = e.taggedFriendNames?.length ? e.taggedFriendNames : (e.taggedFriendName ? [e.taggedFriendName] : []);
    const scripture = e.scripture?.text ? _mercyScriptureCard(e.scripture, e.scriptureCard) : '';
    return `<article class="mercy-card mercy-journal-card">
    <div class="mercy-card-top"><div><strong>${_lbEscape(e.date || '')}</strong><small>${_lbEscape(e.promptCategory || 'Praise')}</small></div>${e.scripture?.ref ? `<span class="mercy-category mercy-scripture-chip"><span class="material-symbols-outlined">menu_book</span>${_lbEscape(e.scripture.ref)}</span>` : ''}</div>
    ${(img || scripture) ? `<div class="mercy-media${scripture ? ' has-scripture' : ''}">${img ? `<div class="mercy-slide"><img loading="lazy" src="${_lbEscape(img)}" alt="Saved Praise" onload="syncMercyImageAspect(this)"></div>` : ''}${scripture}</div>${img && scripture ? '<div class="mercy-slide-dots"><span></span><span></span></div>' : ''}` : ''}
    <div class="mercy-prompt">${_lbEscape(e.promptText || '')}</div><p class="mercy-body">${_lbEscape(e.body || '')}</p>
    <div class="mercy-chips">
      ${tags.map(name => `<span><span class="material-symbols-outlined">person_heart</span>${_lbEscape(name)}</span>`).join('')}
      <button onclick="deleteMercyJournalEntry('${e.id || e.localId}')"><span class="material-symbols-outlined">delete</span>Delete</button>
    </div>
  </article>`;
  }).join('') : '<p class="study-board-empty">No saved Praises yet.</p>';
}

async function cacheMercyJournalEntries(entries = []) {
  try {
    const db = await mercyDb();
    const tx = db.transaction('entries', 'readwrite');
    const store = tx.objectStore('entries');
    entries.forEach(entry => store.put({ ...entry, localId: entry.id || entry.localId }));
  } catch {}
}

async function deleteMercyJournalCacheEntry(entryId) {
  try {
    const db = await mercyDb();
    const tx = db.transaction('entries', 'readwrite');
    tx.objectStore('entries').delete(entryId);
    await new Promise(resolve => tx.oncomplete = resolve);
  } catch {}
}

// Turn off praise reminders once per device (Praises is retired from the UX).
function _disablePraiseRemindersOnce(uid) {
  try {
    if (localStorage.getItem('praiseRemindersRetiredV1') === '1') return;
    const wasOn = localStorage.getItem('mercyDailyEnabled') === 'true'
      || localStorage.getItem('mercyFriendReminderEnabled') === 'true';
    localStorage.setItem('mercyDailyEnabled', 'false');
    localStorage.setItem('mercyFriendReminderEnabled', 'false');
    localStorage.setItem('praiseRemindersRetiredV1', '1');
    if (wasOn && uid && window.Mercies?.saveSettings) {
      window.Mercies.saveSettings(uid, {
        dailyEnabled: false, friendEnabled: false,
        dailyTime: '20:00', friendTime: '18:00',
        autoSave: localStorage.getItem('merciesAutoSave') === 'true',
      }).catch(() => {});
    }
  } catch {}
}

// ── Saved Pictures (Profile) ───────────────────────────────────────────────
// A simple gallery of the images kept in the Praises Journal (IndexedDB), with a
// "save to device" action. Kept so a user's saved pictures stay reachable even
// as the Praises feature is retired from the main experience.
let _savedPicsList = [];
function openSavedPicturesModal() {
  const modal = document.getElementById('savedPicturesModal');
  if (!modal) return;
  modal.classList.add('open');
  _renderSavedPictures();
}
function closeSavedPicturesModal(e) {
  if (e && e.target !== document.getElementById('savedPicturesModal')) return;
  document.getElementById('savedPicturesModal')?.classList.remove('open');
}
async function _renderSavedPictures() {
  const grid = document.getElementById('savedPicturesGrid');
  if (!grid) return;
  let entries = [];
  try {
    const db = await mercyDb();
    const tx = db.transaction('entries', 'readonly');
    entries = await new Promise((resolve) => {
      const req = tx.objectStore('entries').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    grid.innerHTML = '<p class="saved-pics-empty">Saved pictures aren’t available on this device.</p>';
    return;
  }
  _savedPicsList = entries
    .map(e => ({ src: e.imageDataUrl || e.imageUrl || '', date: e.date || '', body: e.body || e.promptText || '', ts: e.createdAtMs || 0 }))
    .filter(e => e.src)
    .sort((a, b) => (b.ts || 0) - (a.ts || 0));
  if (!_savedPicsList.length) {
    grid.innerHTML = '<p class="saved-pics-empty">You don’t have any saved pictures.</p>';
    return;
  }
  grid.innerHTML = _savedPicsList.map((e, i) =>
    `<figure class="saved-pic">
      <img loading="lazy" src="${_lbEscape(e.src)}" alt="${_lbEscape(e.body || 'Saved picture')}">
      ${e.date ? `<figcaption>${_lbEscape(e.date)}</figcaption>` : ''}
      <button class="saved-pic-dl" onclick="downloadSavedPicture(${i})" aria-label="Save to device"><span class="material-symbols-outlined">download</span></button>
    </figure>`
  ).join('');
}
async function downloadSavedPicture(i) {
  const item = _savedPicsList[i];
  if (!item || !item.src) return;
  const name = `praise-${String(item.date || '').replace(/[^0-9]/g, '') || Date.now()}.jpg`;
  try {
    const resp = await fetch(item.src);
    const blob = await resp.blob();
    // On iOS the share sheet is the reliable "Save Image" path; use it when files
    // can be shared, otherwise fall back to a direct download.
    const file = new File([blob], name, { type: blob.type || 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch {
    try { window.open(item.src, '_blank'); } catch {}
  }
}

function openMerciesSettings() {
  document.getElementById('mercyDailyEnabled').checked = localStorage.getItem('mercyDailyEnabled') === 'true';
  document.getElementById('mercyDailyTime').value = localStorage.getItem('mercyDailyTime') || '20:00';
  document.getElementById('mercyFriendReminderEnabled').checked = localStorage.getItem('mercyFriendReminderEnabled') === 'true';
  document.getElementById('mercyFriendReminderTime').value = localStorage.getItem('mercyFriendReminderTime') || '18:00';
  document.getElementById('mercyAutoSave').checked = localStorage.getItem('merciesAutoSave') === 'true';
  document.getElementById('merciesSettingsModal')?.classList.add('open');
}

function closeMerciesSettings() {
  document.getElementById('merciesSettingsModal')?.classList.remove('open');
}

function openPraisesInfoModal() {
  document.getElementById('praisesInfoModal')?.classList.add('open');
}

function closePraisesInfoModal(event) {
  if (!event || event.target.id === 'praisesInfoModal') {
    document.getElementById('praisesInfoModal')?.classList.remove('open');
  }
}

async function saveMerciesSettings() {
  const user = window.Auth?.getCurrentUser();
  if (!user) { alert("Sign in to save Praises settings."); return; }
  const settings = {
    dailyEnabled: !!document.getElementById('mercyDailyEnabled')?.checked,
    dailyTime: document.getElementById('mercyDailyTime')?.value || '20:00',
    friendEnabled: !!document.getElementById('mercyFriendReminderEnabled')?.checked,
    friendTime: document.getElementById('mercyFriendReminderTime')?.value || '18:00',
    autoSave: !!document.getElementById('mercyAutoSave')?.checked
  };
  if ((settings.dailyEnabled || settings.friendEnabled) && typeof Notification !== "undefined") {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      alert("Please allow notifications in your browser or device settings to enable Praises reminders.");
      return;
    }
    const token = await window.FCM?.registerToken?.(user?.uid).catch(() => null);
    if (!token) {
      alert("Could not register this device for Praises reminders. Try closing and reopening the app, then save again.");
      return;
    }
    syncNotificationPermissionUI(permission);
  }
  localStorage.setItem('mercyDailyEnabled', String(settings.dailyEnabled));
  localStorage.setItem('mercyDailyTime', settings.dailyTime);
  localStorage.setItem('mercyFriendReminderEnabled', String(settings.friendEnabled));
  localStorage.setItem('mercyFriendReminderTime', settings.friendTime);
  localStorage.setItem('merciesAutoSave', String(settings.autoSave));
  await window.Mercies?.saveSettings?.(user?.uid, settings);
  closeMerciesSettings();
}

// Community Posts
function _startCommunityPosts() {
  const list = document.getElementById('communityPostList');
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!list) return;
  if (!uid) {
    list.innerHTML = '<p class="study-board-empty">Sign in to see posts from friends.</p>';
    return;
  }
  if (!window.CommunityPosts?.listen) {
    list.innerHTML = '<p class="study-board-empty">Loading community posts...</p>';
    setTimeout(() => { if (_lbActiveTab === 'posts') _startCommunityPosts(); }, 500);
    return;
  }
  if (_communityPostsUnsub) {
    _renderCommunityPosts();
    return;
  }
  list.innerHTML = '<p class="study-board-empty">Loading posts...</p>';
  _communityPostsUnsub = window.CommunityPosts?.listen?.(uid, friendsList, posts => {
    _communityPosts = posts || [];
    _renderCommunityPosts();
  }) || null;
}

function _communityKindMeta(kind) {
  return {
    insight: { icon: 'lightbulb', label: 'Insight' },
    question: { icon: 'help', label: 'Question' },
    encouragement: { icon: 'volunteer_activism', label: 'Encouragement' },
    prayer: { icon: 'favorite', label: 'Prayer' }
  }[kind] || { icon: 'forum', label: 'Post' };
}

function _renderCommunityPosts() {
  const list = document.getElementById('communityPostList');
  if (!list) return;
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!_communityPosts.length) {
    list.innerHTML = `<div class="community-post-empty">
      <span class="material-symbols-outlined">forum</span>
      <strong>Start the week&apos;s conversation</strong>
      <p>Share a verse, question, link, prayer, or encouragement. Posts clear after 7 days so the board stays fresh.</p>
      <button onclick="openCommunityPostComposer()">Create the first post</button>
    </div>`;
    return;
  }
  list.innerHTML = _communityPosts.map(post => {
    const meta = _communityKindMeta(post.kind);
    const mine = uid && post.authorUid === uid;
    const reactions = post.reactions || {};
    const reactionEntries = Object.entries(reactions).map(([reactUid, value]) =>
      typeof value === 'string'
        ? { uid: reactUid, emoji: value, name: 'Friend', avatar: 'person' }
        : { uid: reactUid, emoji: value?.emoji, name: value?.name || 'Friend', avatar: value?.avatar || 'person' }
    ).filter(r => r.emoji);
    const daysLeft = Math.max(1, Math.ceil(((post.expiresAtMs || Date.now()) - Date.now()) / 86400000));
    const link = post.linkUrl ? _communityPostLink(post.linkUrl) : '';
    const commentCount = Number(post.commentCount || 0);
    const prayers = Object.keys(post.prayers || {}).length;
    const myPrayer = !!post.prayers?.[uid];
    return `<article class="community-post-card community-post-${post.kind || 'insight'}">
      <div class="cp-top">
        <span class="cp-avatar">${_renderAvatar(post.authorAvatar || 'person')}</span>
        <div class="cp-author">
          <strong>${_lbEscape(post.authorName || 'Someone')}</strong>
          <small>${_communityPostTime(post)} - ${daysLeft}d left</small>
        </div>
        <span class="cp-kind"><span class="material-symbols-outlined">${meta.icon}</span>${meta.label}</span>
      </div>
      <p class="cp-body">${_lbEscape(post.body || '')}</p>
      ${post.question ? `<div class="cp-question"><span class="material-symbols-outlined">question_mark</span>${_lbEscape(post.question)}</div>` : ''}
      ${post.verse ? _communityPostVerseHtml(post.verse) : ''}
      ${link}
      ${post.kind === 'prayer' ? `<button class="cp-prayer-btn${myPrayer ? ' active' : ''}" onclick="prayForCommunityPost('${post.id}')"><span class="material-symbols-outlined">volunteer_activism</span>${myPrayer ? 'You let them know you prayed' : 'Let them know you prayed'}${prayers ? `<small>${prayers}</small>` : ''}</button>` : ''}
      <div class="cp-actions">
        ${['🙏','🔥','❤️','🙌'].map(emoji => {
          const activeVal = reactions[uid];
          const active = (typeof activeVal === 'string' ? activeVal : activeVal?.emoji) === emoji;
          const count = reactionEntries.filter(r => r.emoji === emoji).length;
          return `<button class="${active ? 'active' : ''}" onclick="reactCommunityPost('${post.id}','${emoji}')"><span>${emoji}</span>${count ? `<small>${count}</small>` : ''}</button>`;
        }).join('')}
        <button class="cp-comment-btn" onclick="openCommunityComments('${post.id}')"><span class="material-symbols-outlined">chat_bubble</span><small>${commentCount}</small></button>
        ${mine ? `<button class="cp-delete" onclick="deleteCommunityPost('${post.id}')"><span class="material-symbols-outlined">delete</span></button>` : ''}
      </div>
      ${_communityReactionStackHtml(post.id, reactionEntries)}
    </article>`;
  }).join('');
}

function _communityReactionStackHtml(postId, entries) {
  if (!entries.length) return '';
  const shown = entries.slice(0, 3);
  const extra = entries.length - shown.length;
  return `<button class="cp-reaction-stack" onclick="openCommunityReactions('${postId}')">
    ${shown.map(r => `<span title="${_lbEscape(r.name)}">${_renderAvatar(r.avatar || 'person')}</span>`).join('')}
    ${extra > 0 ? `<em>+${extra}</em>` : ''}
  </button>`;
}

function _communityPostTime(post) {
  const ms = post.createdAtMs || (post.createdAt?.seconds ? post.createdAt.seconds * 1000 : Date.now());
  const diff = Date.now() - ms;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

function _communityPostVerseHtml(verse) {
  return `<div class="cp-verse">
    <div><strong>${_lbEscape(verse.ref || '')}</strong><span>${_lbEscape(verse.version || '')}</span></div>
    <p>${_lbEscape(verse.text || '')}</p>
  </div>`;
}

function _communityPostLink(raw) {
  try {
    const url = new URL(raw);
    if (!['http:', 'https:'].includes(url.protocol)) return '';
    return `<a class="cp-link" href="${_lbEscape(url.href)}" target="_blank" rel="noopener">
      <span class="material-symbols-outlined">link</span>${_lbEscape(url.hostname)}
    </a>`;
  } catch {
    return '';
  }
}

async function openCommunityPostComposer() {
  if (!window.Auth?.getCurrentUser()) {
    alert('Sign in to post with your friends.');
    return;
  }
  _communityPostKind = 'insight';
  _communityPostVerse = null;
  document.querySelectorAll('.cpc-kind').forEach(btn => btn.classList.toggle('active', btn.dataset.kind === 'insight'));
  const body = document.getElementById('communityPostBody');
  const question = document.getElementById('communityPostQuestion');
  const link = document.getElementById('communityPostLink');
  const ref = document.getElementById('communityPostRef');
  const version = document.getElementById('communityPostVersion');
  const alertFriends = document.getElementById('communityPostAlertFriends');
  if (body) body.value = '';
  if (question) question.value = '';
  if (link) link.value = '';
  if (ref) ref.value = '';
  if (version) {
    _populateVersionSelect(version);
    version.value = typeof _rhemaReaderVersion === 'function' ? _rhemaReaderVersion() : _rhemaEnglishVersion();
  }
  if (alertFriends) alertFriends.checked = false;
  document.getElementById('communityPostVersePreview').textContent = 'No verse will be sent unless you type a reference like John 3:16 and preview it.';
  document.getElementById('communityPostComposer')?.classList.add('open');
  await loadRhemaScripts().catch(() => {});
}

function closeCommunityPostComposer() {
  document.getElementById('communityPostComposer')?.classList.remove('open');
}

function selectCommunityPostKind(kind) {
  _communityPostKind = kind || 'insight';
  document.querySelectorAll('.cpc-kind').forEach(btn => btn.classList.toggle('active', btn.dataset.kind === _communityPostKind));
}

function _parseCommunityVerseRef(input) {
  const raw = String(input || '').trim().replace(/\s+/g, ' ');
  const match = raw.match(/^(.+?)\s+(\d+):(\d+)$/);
  if (!match) return null;
  const wanted = match[1].toLowerCase().replace(/\./g, '');
  const books = window.RhemaEnglishBooks || [];
  const aliases = new Map();
  books.forEach(book => {
    aliases.set(book.name.toLowerCase(), book);
    aliases.set(book.name.toLowerCase().slice(0, 3), book);
    aliases.set(book.code.toLowerCase(), book);
  });
  aliases.set('john', books.find(b => b.code === 'JOH'));
  aliases.set('jn', books.find(b => b.code === 'JOH'));
  aliases.set('acts', books.find(b => b.code === 'ACT'));
  aliases.set('act', books.find(b => b.code === 'ACT'));
  const book = aliases.get(wanted);
  if (!book) return null;
  return { book, chapter: match[2], verse: match[3] };
}

async function updateCommunityPostVersePreview() {
  await loadRhemaScripts().catch(() => {});
  await _rhemaLoadDataFile('rhema-bsb.js').catch(() => {});
  const preview = document.getElementById('communityPostVersePreview');
  const refInput = document.getElementById('communityPostRef')?.value || '';
  const version = document.getElementById('communityPostVersion')?.value || 'MSB';
  const parsed = _parseCommunityVerseRef(refInput);
  if (!parsed) {
    _communityPostVerse = null;
    if (preview) preview.textContent = 'Use a reference like John 3:16.';
    return;
  }
  let text;
  const isApiVersion = typeof VS_API_TRANSLATIONS !== 'undefined' && VS_API_TRANSLATIONS.includes(version);
  if (isApiVersion && typeof _vsBookInScope === 'function' && !_vsBookInScope(version, parsed.book.code)) {
    _communityPostVerse = null;
    if (preview) preview.textContent = `${version} covers the ${_vsScopeLabel(version)} only.`;
    return;
  }
  if (isApiVersion) {
    // Block-first fetch: this downloads (and permanently saves) the whole
    // surrounding chapter window, same as the Rhema reader.
    if (preview) preview.textContent = `Loading ${version}…`;
    text = typeof _vsFetchVerse === 'function'
      ? await _vsFetchVerse(version, parsed.book.code, parsed.chapter, parsed.verse).catch(() => null)
      : null;
  } else {
    text = _rhemaEnglishText(parsed.book.code, parsed.chapter, parsed.verse, version);
  }
  if (!text) {
    _communityPostVerse = null;
    if (preview) {
      preview.textContent = isApiVersion && typeof _vsTransLimited === 'function' && _vsTransLimited(version)
        ? `${version} can't load right now (${typeof _vsLimitLabel === 'function' ? _vsLimitLabel(version) : 'monthly'} limit reached) — try MSB or BSB.`
        : `${parsed.book.name} ${parsed.chapter}:${parsed.verse} is not available in ${version}.`;
    }
    return;
  }
  _communityPostVerse = {
    version,
    book: parsed.book.code,
    ref: `${parsed.book.name} ${parsed.chapter}:${parsed.verse}`,
    text
  };
  if (preview) preview.textContent = text;
}

function clearCommunityPostVerse() {
  _communityPostVerse = null;
  const ref = document.getElementById('communityPostRef');
  const preview = document.getElementById('communityPostVersePreview');
  if (ref) ref.value = '';
  if (preview) preview.textContent = 'No verse will be sent unless you type a reference like John 3:16 and preview it.';
}

async function submitCommunityPost() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  const body = document.getElementById('communityPostBody')?.value.trim() || '';
  const question = document.getElementById('communityPostQuestion')?.value.trim() || '';
  const linkUrl = document.getElementById('communityPostLink')?.value.trim() || '';
  if (!body && !question && !_communityPostVerse && !linkUrl) {
    alert('Add a thought, question, verse, or link first.');
    return;
  }
  const btn = document.getElementById('communityPostSubmitBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Posting...'; }
  const displayName = localStorage.getItem('authDisplayName') || localStorage.getItem('authUsername') || 'Someone';
  const avatar = _currentProfileAvatarValue();
  const id = await window.CommunityPosts?.add?.(uid, displayName, avatar, friendsList, {
    kind: _communityPostKind,
    body,
    question,
    linkUrl,
    verse: _communityPostVerse,
    alertFriends: !!document.getElementById('communityPostAlertFriends')?.checked
  });
  if (btn) { btn.disabled = false; btn.textContent = 'Post to Community'; }
  if (!id) {
    alert('Could not post right now. Try again.');
    return;
  }
  closeCommunityPostComposer();
}

async function reactCommunityPost(postId, emoji) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  await window.CommunityPosts?.react?.(postId, uid, emoji);
}

async function prayForCommunityPost(postId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  await window.CommunityPosts?.pray?.(postId, uid);
}

function openCommunityComments(postId) {
  _sharedCommentsMode = 'community';
  _communityCommentsPostId = postId;
  const post = _communityPosts.find(p => p.id === postId);
  const title = document.getElementById('communityCommentsTitle');
  if (title) title.textContent = post?.verse?.ref || _communityKindMeta(post?.kind).label || 'Post Comments';
  const input = document.getElementById('communityCommentInput');
  if (input) input.value = '';
  document.getElementById('communityCommentsModal')?.classList.add('open');
  const list = document.getElementById('communityCommentsList');
  if (list) list.innerHTML = '<p class="study-board-empty">Loading comments...</p>';
  if (_communityCommentsUnsub) _communityCommentsUnsub();
  _communityCommentsUnsub = window.CommunityPosts?.listenComments?.(postId, comments => {
    const el = document.getElementById('communityCommentsList');
    if (!el) return;
    if (!comments.length) {
      el.innerHTML = '<p class="community-comment-empty">No comments yet. Start the conversation.</p>';
      return;
    }
    el.innerHTML = comments.map(c => `<div class="community-comment-row">
      <span class="community-comment-avatar">${_renderAvatar(c.authorAvatar || 'person')}</span>
      <div><strong>${_lbEscape(c.authorName || 'Someone')}</strong><p>${_lbEscape(c.body || '')}</p><small>${_communityPostTime(c)}</small></div>
    </div>`).join('');
  }) || null;
}

function closeCommunityComments() {
  document.getElementById('communityCommentsModal')?.classList.remove('open');
  if (_communityCommentsUnsub) { _communityCommentsUnsub(); _communityCommentsUnsub = null; }
  _communityCommentsPostId = null;
}

function closeSharedPostComments() {
  if (_sharedCommentsMode === 'mercy') closeMercyComments();
  else closeCommunityComments();
}

function submitSharedPostComment() {
  if (_sharedCommentsMode === 'mercy') return submitMercyComment();
  return submitCommunityComment();
}

async function submitCommunityComment() {
  const uid = window.Auth?.getCurrentUser()?.uid;
  const input = document.getElementById('communityCommentInput');
  const text = input?.value.trim() || '';
  if (!uid || !_communityCommentsPostId || !text) return;
  const btn = document.getElementById('communityCommentSubmit');
  if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
  const ok = await window.CommunityPosts?.addComment?.(_communityCommentsPostId, uid, text);
  if (btn) { btn.disabled = false; btn.textContent = 'Comment'; }
  if (ok && input) input.value = '';
}

function openCommunityReactions(postId) {
  _sharedCommentsMode = 'community';
  const post = _communityPosts.find(p => p.id === postId);
  const people = document.getElementById('communityReactionPeople');
  if (!post || !people) return;
  const entries = Object.values(post.reactions || {}).map(value =>
    typeof value === 'string'
      ? { emoji: value, name: 'Friend', avatar: 'person' }
      : { emoji: value?.emoji, name: value?.name || 'Friend', avatar: value?.avatar || 'person' }
  ).filter(r => r.emoji);
  people.innerHTML = entries.length
    ? entries.map(r => `<div class="community-reaction-person"><span>${_renderAvatar(r.avatar)}</span><strong>${_lbEscape(r.name)}</strong><em>${r.emoji}</em></div>`).join('')
    : '<p class="community-comment-empty">No reactions yet.</p>';
  document.getElementById('communityReactionsModal')?.classList.add('open');
}

function closeCommunityReactions() {
  document.getElementById('communityReactionsModal')?.classList.remove('open');
}

function closeSharedPostReactions() {
  document.getElementById('communityReactionsModal')?.classList.remove('open');
}

async function deleteCommunityPost(postId) {
  const uid = window.Auth?.getCurrentUser()?.uid;
  if (!uid) return;
  _communityPosts = _communityPosts.filter(p => p.id !== postId);
  _renderCommunityPosts();
  const ok = await window.CommunityPosts?.delete?.(postId, uid);
  if (!ok) _startCommunityPosts();
}
