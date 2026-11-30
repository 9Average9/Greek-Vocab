// Leaderboard: the boards, joining them, and the Scholar Test.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Leaderboard ───────────────────────────────────────────────────────────────

function openLeaderboard() {
  showNavPage('community');
}

function closeLbIntro() {
  document.getElementById("lbIntroModal").classList.remove("open");
  showLbModal();
}

let _lbUnsub = null;
let _lbActiveTab = "xp";

function showLbModal() {
  showNavPage('community');
}

function closeLbModal() {
  document.getElementById("lbModal")?.classList.remove("open");
  if (_lbUnsub) { _lbUnsub(); _lbUnsub = null; }
  showNavPage('home');
}

function lbOverlayClick(e) {
  if (e.target === document.getElementById("lbModal")) closeLbModal();
}

function showLbTab(tab) {
  _lbActiveTab = tab;
  document.querySelectorAll(".lb-tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  document.querySelectorAll(".lb-tab-pane").forEach(p => p.classList.toggle("active", p.dataset.tab === tab));
  if (_lbUnsub) { _lbUnsub(); _lbUnsub = null; }
  if (tab !== "posts" && _communityPostsUnsub) { _communityPostsUnsub(); _communityPostsUnsub = null; }
  if (tab === "xp")              _renderXPBoard();
  else if (tab === "scholar")    _renderScholarBoard();
  else if (tab === "studies")    _loadStudyBoard();
  else if (tab === "posts")      _startCommunityPosts();
}

function _lbEscape(str) {
  return String(str).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

function _renderAvatar(avatarValue) {
  if (avatarValue && avatarValue.startsWith("https://")) {
    return `<img src="${avatarValue}" alt="avatar" class="avatar-photo-img">`;
  }
  const icon = (avatarValue && /^[a-z_]+$/.test(avatarValue)) ? avatarValue : "person";
  return `<span class="material-symbols-outlined">${icon}</span>`;
}

function _currentProfileAvatarValue() {
  return localStorage.getItem("profilePicType") === "photo"
    ? (localStorage.getItem("profilePicRemoteURL") || "person")
    : (localStorage.getItem("profilePicValue") || "person");
}

function _lbAvatarHtml(entry) {
  return `<span class="lb-avatar">${_renderAvatar(entry.avatar)}</span>`;
}

function _rankBadgeHtml(rank) {
  const labels = ["1st", "2nd", "3rd"];
  const cls = ["lb-rank-gold", "lb-rank-silver", "lb-rank-bronze"];
  if (rank <= 3) return `<span class="lb-rank-badge ${cls[rank-1]}">${labels[rank-1]}</span>`;
  return `<span class="lb-rank-num">#${rank}</span>`;
}

let _lbEntryCache = {};

function _renderLbEntries(listEl, entries, field, myUid) {
  if (!entries.length) {
    listEl.innerHTML = '<p class="lb-empty">No entries yet — be the first!</p>';
    return;
  }
  entries.forEach(e => { _lbEntryCache[e.id] = e; });
  listEl.innerHTML = entries.map((e, i) => {
    const rank = i + 1;
    const isMe = e.id === myUid;
    const val = field === "xp"
      ? `${(e.xp || 0).toLocaleString()} XP`
      : field === "bestScore"
      ? `${e.bestScore || 0} correct`
      : `${e.streak || 0} day streak`;
    return `<div class="lb-entry${rank <= 3 ? " lb-top-" + rank : ""}${isMe ? " lb-me" : ""}" onclick="showLbUserInfo('${_lbEscape(e.id)}')">
      ${_rankBadgeHtml(rank)}
      ${_lbAvatarHtml(e)}
      <span class="lb-name">${_lbEscape(e.name)}</span>
      <span class="lb-value">${val}</span>
    </div>`;
  }).join("");
}

function _renderXPBoard() {
  const podiumEl = document.getElementById("lbPodiumXP");
  const listEl   = document.getElementById("lbListXP");
  const joinEl   = document.getElementById("lbJoinXP");
  const uid = window.LB?.getUserId();
  podiumEl.innerHTML = '<p class="lb-loading">Loading…</p>';
  listEl.innerHTML = "";

  if (!window.LB) { podiumEl.innerHTML = '<p class="lb-empty">Connecting…</p>'; return; }

  const t = setTimeout(() => {
    if (podiumEl.querySelector(".lb-loading"))
      podiumEl.innerHTML = '<p class="lb-empty">Couldn\'t load — <button class="lb-retry-btn" onclick="_renderXPBoard()">Retry</button></p>';
  }, 8000);

  _lbUnsub = window.LB.listenBoard("xp_board", "xp", (entries, err) => {
    clearTimeout(t);
    if (err) { podiumEl.innerHTML = '<p class="lb-empty">Couldn\'t load — <button class="lb-retry-btn" onclick="_renderXPBoard()">Retry</button></p>'; return; }
    _renderPodiumBoard(podiumEl, listEl, entries, "xp", uid);
    updateProfileBadges();
  });

  joinEl.innerHTML = "";
}

function _renderScholarBoard() {
  const podiumEl = document.getElementById("lbPodiumScholar");
  const listEl   = document.getElementById("lbListScholar");
  const joinEl   = document.getElementById("lbJoinScholar");
  const uid = window.LB?.getUserId();
  podiumEl.innerHTML = '<p class="lb-loading">Loading…</p>';
  listEl.innerHTML = "";

  if (!window.LB) { podiumEl.innerHTML = '<p class="lb-empty">Connecting…</p>'; return; }

  window.LB.getBoard("scholar_board", "bestScore").then(entries => {
    _renderPodiumBoard(podiumEl, listEl, entries, "bestScore", uid);
    updateProfileBadges();
  }).catch(() => {
    podiumEl.innerHTML = '<p class="lb-empty">Couldn\'t load — <button class="lb-retry-btn" onclick="_renderScholarBoard()">Retry</button></p>';
  });

  if (window.LB.isScholarJoined()) {
    const best = localStorage.getItem("lbScholarBest") || "0";
    joinEl.innerHTML = `<p class="lb-joined-note"><span class="material-symbols-outlined">star</span> Your best: <strong>${best} correct</strong></p>
      <button class="lb-join-btn lb-retake-btn" onclick="startScholarTest()">📖 Retake Scholar Test</button>`;
  } else {
    joinEl.innerHTML = `<button class="lb-join-btn" onclick="promptJoinScholar()">Join Scholar Board</button>`;
  }
}

function _renderPodiumBoard(podiumEl, listEl, entries, field, myUid) {
  if (!entries.length) {
    podiumEl.innerHTML = '<p class="lb-empty">No entries yet — be the first!</p>';
    listEl.innerHTML = "";
    return;
  }
  entries.forEach(e => { _lbEntryCache[e.id] = e; });

  const valStr = e => field === "xp"
    ? `${(e.xp || 0).toLocaleString()} XP`
    : `${e.bestScore || 0} correct`;

  // Podium order: 2nd left, 1st center, 3rd right
  const top = entries.slice(0, 3);
  const order = [top[1], top[0], top[2]].filter(Boolean);
  const ranks = top[1] ? [2, 1, 3] : top[0] ? [1, 3] : [1];

  podiumEl.innerHTML = `<div class="lb-podium">${order.map((e, i) => {
    const rank = ranks[i];
    const isMe = e.id === myUid;
    return `<div class="lb-pod-card lb-pod-${rank === 1 ? "first" : rank === 2 ? "second" : "third"}${isMe ? " lb-pod-me" : ""}" onclick="showLbUserInfo('${_lbEscape(e.id)}')">
      ${rank === 1 ? `<span class="lb-pod-crown material-symbols-outlined">emoji_events</span>` : ""}
      <div class="lb-pod-rank">${rank}</div>
      <div class="lb-pod-avatar">${_renderAvatar(e.avatar)}</div>
      <div class="lb-pod-name">${_lbEscape(e.name || "User")}</div>
      <div class="lb-pod-score">${valStr(e)}</div>
    </div>`;
  }).join("")}</div>`;

  const rest = entries.slice(3);
  listEl.innerHTML = rest.map((e, i) => {
    const isMe = e.id === myUid;
    return `<div class="lb-row${isMe ? " lb-row-me" : ""}" onclick="showLbUserInfo('${_lbEscape(e.id)}')">
      <span class="lb-row-rank">#${i + 4}</span>
      <span class="lb-row-avatar">${_renderAvatar(e.avatar)}</span>
      <span class="lb-row-name">${_lbEscape(e.name || "User")}</span>
      <span class="lb-row-score">${valStr(e)}</span>
    </div>`;
  }).join("");
}

// ── Opt-in flows ──────────────────────────────────────────────────────────────

let _lbNameTarget = null;

function promptJoinXP() { _lbNameTarget = "xp"; _showLbConfirmModal("Join the Global XP Board"); }
function promptJoinScholar() { _lbNameTarget = "scholar"; _showLbConfirmModal("Join the Scholar Board"); }

function _showLbConfirmModal(title) {
  const displayName = localStorage.getItem("authDisplayName") || "You";
  document.getElementById("lbConfirmTitle").textContent = title;
  document.getElementById("lbConfirmMsg").textContent = `You'll appear as "${displayName}" on the leaderboard.`;
  document.getElementById("lbConfirmModal").classList.add("open");
}

function closeLbConfirmModal() {
  document.getElementById("lbConfirmModal").classList.remove("open");
}

async function confirmLbJoin() {
  closeLbConfirmModal();
  const btn = document.getElementById("lbConfirmJoinBtn");
  if (btn) { btn.disabled = true; btn.textContent = "Joining…"; }

  try {
    if (_lbNameTarget === "xp") {
      await window.LB.joinXPBoard(profileData?.xp || 0);
      syncUserData();
      _renderXPBoard();
    } else if (_lbNameTarget === "scholar") {
      window.LB.joinScholarBoard();
      syncUserData();
      startScholarTest();
      return;
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "Join →"; }
  }
  updateProfileBadges();
}

// ── Scholar Test ───────────────────────────────────────────────────────────────

let _scholarTimer = null;
let _scholarSecondsLeft = 180;
let _scholarScore = 0;
let _scholarPool = [];
let _scholarIdx = 0;

function startScholarTest() {
  document.getElementById("lbModal").classList.remove("open");
  _scholarPool = [...VOCAB].sort(() => Math.random() - 0.5);
  _scholarIdx = 0;
  _scholarScore = 0;
  _scholarSecondsLeft = 180;
  document.getElementById("scholarScore").textContent = "0";
  document.getElementById("lbScholarModal").classList.add("open");
  _renderScholarCard();
  _startScholarTimer();
}

function _renderScholarCard() {
  if (_scholarIdx >= _scholarPool.length) { _endScholarTest(); return; }
  const word = _scholarPool[_scholarIdx];
  document.getElementById("scholarGreekWord").textContent = word.greek;
  document.getElementById("scholarScore").textContent = _scholarScore;
  const input = document.getElementById("scholarAnswerInput");
  const feedback = document.getElementById("scholarFeedback");
  input.value = "";
  input.disabled = false;
  input.className = "scholar-answer-input";
  feedback.textContent = "";
  feedback.className = "scholar-feedback";
  document.querySelectorAll(".lb-scholar-btns button").forEach(b => { b.disabled = false; });
  setTimeout(() => input.focus(), 50);
}

function _checkAnswer(userAnswer, word) {
  const cleaned = userAnswer.trim().toLowerCase();
  if (!cleaned) return false;
  return word.meaning.split(",").map(m => m.trim().toLowerCase()).some(m => m === cleaned);
}

function submitScholarAnswer() {
  const input = document.getElementById("scholarAnswerInput");
  const feedback = document.getElementById("scholarFeedback");
  const word = _scholarPool[_scholarIdx];
  if (!word || input.disabled) return;

  const correct = _checkAnswer(input.value, word);
  input.disabled = true;
  document.querySelectorAll(".lb-scholar-btns button").forEach(b => { b.disabled = true; });

  if (correct) {
    _scholarScore++;
    document.getElementById("scholarScore").textContent = _scholarScore;
    input.className = "scholar-answer-input scholar-input-correct";
    feedback.textContent = "✓ Correct!";
    feedback.className = "scholar-feedback scholar-feedback-correct";
  } else {
    input.className = "scholar-answer-input scholar-input-wrong";
    const meanings = word.meaning.split(",")[0].trim();
    feedback.textContent = `✗  "${meanings}"`;
    feedback.className = "scholar-feedback scholar-feedback-wrong";
  }

  setTimeout(() => { _scholarIdx++; _renderScholarCard(); }, correct ? 600 : 900);
}

function skipScholarCard() {
  document.getElementById("scholarAnswerInput").disabled = true;
  document.querySelectorAll(".lb-scholar-btns button").forEach(b => { b.disabled = true; });
  setTimeout(() => { _scholarIdx++; _renderScholarCard(); }, 150);
}

function _startScholarTimer() {
  if (_scholarTimer) clearInterval(_scholarTimer);
  _updateScholarTimerDisplay();
  _scholarTimer = setInterval(() => {
    _scholarSecondsLeft--;
    _updateScholarTimerDisplay();
    if (_scholarSecondsLeft <= 0) _endScholarTest();
  }, 1000);
}

function _updateScholarTimerDisplay() {
  const m = Math.floor(_scholarSecondsLeft / 60);
  const s = _scholarSecondsLeft % 60;
  const el = document.getElementById("scholarTimer");
  el.textContent = `${m}:${s.toString().padStart(2, "0")}`;
  el.classList.toggle("scholar-timer-warning", _scholarSecondsLeft <= 30);
}

function cancelScholarTest() {
  if (!confirm("Quit the Scholar test? Your score won't be submitted.")) return;
  if (_scholarTimer) { clearInterval(_scholarTimer); _scholarTimer = null; }
  document.getElementById("lbScholarModal").classList.remove("open");
  document.getElementById("lbModal").classList.add("open");
  showLbTab("scholar");
}

async function _endScholarTest() {
  if (_scholarTimer) { clearInterval(_scholarTimer); _scholarTimer = null; }
  document.getElementById("lbScholarModal").classList.remove("open");

  const prev = parseInt(localStorage.getItem("lbScholarBest") || "0");
  const isNewBest = _scholarScore > prev;

  if (window.LB?.isScholarJoined()) {
    await window.LB.submitScholarScore(_scholarScore);
  }

  const best = Math.max(prev, _scholarScore);
  const msg = isNewBest
    ? `New personal best! 🎉 You got ${_scholarScore} correct.`
    : `You got ${_scholarScore} correct.\nYour best: ${best}`;
  alert(msg);

  document.getElementById("lbModal").classList.add("open");
  showLbTab("scholar");
}
