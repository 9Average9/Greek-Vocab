// Account: sign-in state, the sign-in screen, guest mode, connecting an email and setting a password.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Auth state handler ───────────────────────────────────────────────────────

async function restoreUserFromFirestore(user) {
  const data = await window.Auth.loadUserData(user.uid);
  if (!data) return;

  localStorage.setItem("authUsername", data.username || "");
  localStorage.setItem("authDisplayName", data.displayName || "");
  localStorage.setItem("appJoinDate", data.joinDate || new Date().toISOString());

  profileData = {
    displayName: data.displayName || "",
    username: data.username || "",
    color: data.color || "#d4a93a",
    xp: data.xp || 0,
    greekExperience: data.greekExperience || "new",
    isCreated: true
  };
  localStorage.setItem("profileData", JSON.stringify(profileData));

  {
    const local = JSON.parse(localStorage.getItem("completedLessons") || "{}");
    completedLessons = { ...local, ...(data.completedLessons || {}) };
    localStorage.setItem("completedLessons", JSON.stringify(completedLessons));
  }
  {
    const local = JSON.parse(localStorage.getItem("completedAdvancedLessons") || "{}");
    completedAdvancedLessons = { ...local, ...(data.completedAdvancedLessons || {}) };
    localStorage.setItem("completedAdvancedLessons", JSON.stringify(completedAdvancedLessons));
  }
  if (data.knownWords) {
    knownWords = data.knownWords;
    localStorage.setItem("knownWords", JSON.stringify(knownWords));
  }
  if (data.translationProgress) {
    translationProgress = data.translationProgress;
    localStorage.setItem("translationProgress", JSON.stringify(translationProgress));
  }
  if (data.achievements) {
    achievements = data.achievements;
    localStorage.setItem("achievements", JSON.stringify(achievements));
  }
  if (data.totalStudySeconds) {
    totalStudySeconds = data.totalStudySeconds;
    localStorage.setItem("totalStudySeconds", String(data.totalStudySeconds));
  }
  if (typeof data.streak === "number") localStorage.setItem("studyStreakDays", String(data.streak));
  if (data.lastStudyDate) localStorage.setItem("lastStudyDate", data.lastStudyDate);
  if (data.lessonMode) localStorage.setItem("lessonMode", data.lessonMode);
  if (data.practiceToolsUnlocked) {
    practiceToolsUnlocked = true;
    localStorage.setItem("practiceToolsUnlocked", "true");
  }
  if (data.lbXpJoined) localStorage.setItem("lbXpJoined", "true");
  if (data.lbConsJoined) localStorage.setItem("lbConsJoined", "true");
  if (data.lbScholarJoined) localStorage.setItem("lbScholarJoined", "true");
  if (data.lbScholarBest) localStorage.setItem("lbScholarBest", String(data.lbScholarBest));
  if (data.avatar) {
    if (data.avatar.startsWith("https://")) {
      localStorage.setItem("profilePicType", "photo");
      localStorage.setItem("profilePicRemoteURL", data.avatar);
    } else {
      localStorage.setItem("profilePicType", "icon");
      localStorage.setItem("profilePicValue", data.avatar);
    }
  }
  if (data.vocabChapterXP) {
    Object.entries(data.vocabChapterXP).forEach(([k, v]) => {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
    });
  }
  if (data.darkMode != null) localStorage.setItem("darkMode", String(data.darkMode));
  if (data.highContrastMode != null) localStorage.setItem("highContrastMode", String(data.highContrastMode));
  if (data.matchHomeTheme != null) localStorage.setItem("matchHomeTheme", String(data.matchHomeTheme));
  if (data.toolsMatchThemeColor != null) localStorage.setItem("toolsMatchThemeColor", String(data.toolsMatchThemeColor));
  if (data.appTheme) {
    localStorage.setItem("appTheme", data.appTheme);
    applyAppTheme(data.appTheme);
    const toggle = document.getElementById("darkModeToggle");
    if (toggle) toggle.checked = localStorage.getItem("darkMode") === "true" || data.appTheme === "midnight";
  }
  if (data.appSkin) {
    localStorage.setItem("appSkin", data.appSkin);
    applyAppSkin(data.appSkin);
  }
  if (data.threadsProgress) _gtMergeCloudProgress(data.threadsProgress);
  if (data.homeBackdrop) {
    localStorage.setItem("homeBackdrop", data.homeBackdrop);
    applyHomeBackdrop(data.homeBackdrop);
  } else {
    applyHomeBackdrop(localStorage.getItem("homeBackdrop") || "none");
  }
  applyMatchHomeThemeMode();
  applyToolsMatchThemeColorMode();
  if (data.advQuizScores) localStorage.setItem("advQuizScores", JSON.stringify(data.advQuizScores));
  if (data.merciesSettings) {
    localStorage.setItem("mercyDailyEnabled", String(!!data.merciesSettings.dailyEnabled));
    if (data.merciesSettings.dailyTime) localStorage.setItem("mercyDailyTime", data.merciesSettings.dailyTime);
    localStorage.setItem("mercyFriendReminderEnabled", String(!!data.merciesSettings.friendEnabled));
    if (data.merciesSettings.friendTime) localStorage.setItem("mercyFriendReminderTime", data.merciesSettings.friendTime);
    localStorage.setItem("merciesAutoSave", String(!!data.merciesSettings.autoSave));
  }
  if (typeof data.mercyStreakDays === "number") localStorage.setItem("mercyStreakDays", String(data.mercyStreakDays));
  if (data.mercyLastPostDate) localStorage.setItem("mercyLastPostDate", data.mercyLastPostDate);
  updatePraiseStreakUI();
  if (data.answeredKCs) localStorage.setItem("answeredKCs", JSON.stringify(data.answeredKCs));
  if (data.greekPractice && typeof window.mergeGreekPracticeFromCloud === "function") window.mergeGreekPracticeFromCloud(data.greekPractice);
  if (data.openedLessonBlocks) {
    openedLessonBlocks = mergeOpenedBlockMaps(
      JSON.parse(localStorage.getItem("openedLessonBlocks") || "{}"),
      data.openedLessonBlocks
    );
    persistOpenedLessonBlocks();
  }
  if (data.translationXPCount) localStorage.setItem("translationXPCount", String(data.translationXPCount));
  if (data.lessonModePromptDismissed) localStorage.setItem("lessonModePromptDismissed", "true");
  if (data.hasSeenLearnWelcome) localStorage.setItem("hasSeenLearnWelcome", "true");
  if (data.appWelcomeCoachSeenV275) localStorage.setItem("appWelcomeCoachSeenV275", "1");
  if (data.hasSeenHomeIntro) localStorage.setItem("hasSeenHomeIntro", "true");
  if (data.greekVocabStats) {
    localStorage.setItem("greekVocabStats", JSON.stringify(data.greekVocabStats));
    const restoredCount = (data.testsCompleted != null)
      ? data.testsCompleted
      : (data.greekVocabStats.tests || []).length;
    localStorage.setItem("testsCompleted", String(restoredCount));
  }
  if (data.greekParadigmStats) {
    localStorage.setItem("greekParadigmStats", JSON.stringify(data.greekParadigmStats));
  }
  if (typeof loadVerbDataFromSync === "function") loadVerbDataFromSync(data);
  friendsList = data.friends || [];
  friendRequestsIn = data.friendRequestsIn || [];
  friendRequestsOut = data.friendRequestsOut || [];
  updateFriendsBadge();
}

async function syncUserData() {
  const user = window.Auth?.getCurrentUser();
  if (!user) return;
  const savedUsername = localStorage.getItem("authUsername") || "";
  const savedDisplayName = localStorage.getItem("authDisplayName") || "";
  const displayName = profileData.displayName || savedDisplayName;
  if (!savedUsername || !displayName || displayName === "User") return;

  const vocabChapterXP = {};
  Object.keys(localStorage).filter(k => k.startsWith("vocabChapterXP_")).forEach(k => {
    try { vocabChapterXP[k] = JSON.parse(localStorage.getItem(k)); } catch {}
  });

  const data = {
    username: savedUsername,
    displayName,
    joinDate: localStorage.getItem("appJoinDate") || null,
    xp: profileData.xp || 0,
    color: profileData.color || "#d4a93a",
    greekExperience: profileData.greekExperience || "new",
    avatar: localStorage.getItem("profilePicType") === "photo"
      ? (localStorage.getItem("profilePicRemoteURL") || "school")
      : (localStorage.getItem("profilePicValue") || "school"),
    streak: getStreakDays(),
    lastStudyDate: localStorage.getItem("lastStudyDate") || null,
    streakUntilMs: _streakUntilMs(localStorage.getItem("lastStudyDate")),
    totalStudySeconds: totalStudySeconds || 0,
    completedLessons: completedLessons || {},
    completedAdvancedLessons: completedAdvancedLessons || {},
    knownWords: knownWords || [],
    translationProgress: translationProgress || {},
    achievements: achievements || [],
    practiceToolsUnlocked: practiceToolsUnlocked || false,
    lessonMode: getLessonMode(),
    vocabChapterXP,
    lbXpJoined: localStorage.getItem("lbXpJoined") === "true",
    lbConsJoined: localStorage.getItem("lbConsJoined") === "true",
    lbScholarJoined: localStorage.getItem("lbScholarJoined") === "true",
    lbScholarBest: parseInt(localStorage.getItem("lbScholarBest") || "0"),
    lastSeenAppVersion: APP_VERSION,
    darkMode: localStorage.getItem("darkMode") === "true",
    highContrastMode: getHighContrastMode(),
    matchHomeTheme: getMatchHomeThemeMode(),
    toolsMatchThemeColor: getToolsMatchThemeColorMode(),
    appTheme: localStorage.getItem("appTheme") || null,
    appSkin: localStorage.getItem("appSkin") || "classic",
    homeBackdrop: localStorage.getItem("homeBackdrop") || "none",
    threadsProgress: (() => { try { return JSON.parse(localStorage.getItem("threadsProgress") || "{}"); } catch { return {}; } })(),
    advQuizScores: (() => { try { return JSON.parse(localStorage.getItem("advQuizScores") || "{}"); } catch { return {}; } })(),
    answeredKCs: (() => { try { return JSON.parse(localStorage.getItem("answeredKCs") || "{}"); } catch { return {}; } })(),
    openedLessonBlocks: (() => { try { return JSON.parse(localStorage.getItem("openedLessonBlocks") || "{}"); } catch { return {}; } })(),
    translationXPCount: parseInt(localStorage.getItem("translationXPCount") || "0"),
    lessonModePromptDismissed: localStorage.getItem("lessonModePromptDismissed") === "true",
    hasSeenLearnWelcome: localStorage.getItem("hasSeenLearnWelcome") === "true",
    appWelcomeCoachSeenV275: _hasCompletedAppWelcomeCoach(),
    hasSeenHomeIntro: localStorage.getItem("hasSeenHomeIntro") === "true",
    greekVocabStats: (() => { try { return JSON.parse(localStorage.getItem("greekVocabStats") || "null"); } catch { return null; } })(),
    greekParadigmStats: (() => { try { return JSON.parse(localStorage.getItem("greekParadigmStats") || "null"); } catch { return null; } })(),
    testsCompleted: parseInt(localStorage.getItem("testsCompleted") || "0"),
    ...(typeof getVerbSyncData === "function" ? getVerbSyncData() : {}),
    ...(typeof window.getGreekPracticeSyncData === "function" ? window.getGreekPracticeSyncData() : {})
  };

  await window.Auth.syncUserData(user.uid, data);
}

function gatherMigrationData() {
  const profileRaw = JSON.parse(localStorage.getItem("profileData") || "{}");
  const vocabChapterXP = {};
  Object.keys(localStorage).filter(k => k.startsWith("vocabChapterXP_")).forEach(k => {
    try { vocabChapterXP[k] = JSON.parse(localStorage.getItem(k)); } catch {}
  });
  return {
    joinDate: localStorage.getItem("appJoinDate") || null,
    xp: profileRaw.xp || 0,
    color: profileRaw.color || "#d4a93a",
    greekExperience: profileRaw.greekExperience || "new",
    avatar: localStorage.getItem("profilePicType") === "photo"
      ? (localStorage.getItem("profilePicRemoteURL") || "school")
      : (localStorage.getItem("profilePicValue") || "school"),
    streak: parseInt(localStorage.getItem("studyStreakDays") || "0"),
    lastStudyDate: localStorage.getItem("lastStudyDate") || null,
    totalStudySeconds: Number(localStorage.getItem("totalStudySeconds")) || 0,
    completedLessons: JSON.parse(localStorage.getItem("completedLessons") || "{}"),
    completedAdvancedLessons: JSON.parse(localStorage.getItem("completedAdvancedLessons") || "{}"),
    knownWords: JSON.parse(localStorage.getItem("knownWords") || "[]"),
    translationProgress: JSON.parse(localStorage.getItem("translationProgress") || "{}"),
    achievements: JSON.parse(localStorage.getItem("achievements") || "[]"),
    practiceToolsUnlocked: localStorage.getItem("practiceToolsUnlocked") === "true",
    lessonMode: localStorage.getItem("lessonMode") || "basic",
    darkMode: localStorage.getItem("darkMode") === "true",
    highContrastMode: getHighContrastMode(),
    matchHomeTheme: getMatchHomeThemeMode(),
    toolsMatchThemeColor: getToolsMatchThemeColorMode(),
    appTheme: localStorage.getItem("appTheme") || null,
    appSkin: localStorage.getItem("appSkin") || "classic",
    homeBackdrop: localStorage.getItem("homeBackdrop") || "none",
    threadsProgress: (() => { try { return JSON.parse(localStorage.getItem("threadsProgress") || "{}"); } catch { return {}; } })(),
    appWelcomeCoachSeenV275: _hasCompletedAppWelcomeCoach(),
    vocabChapterXP,
    greekParadigmStats: (() => { try { return JSON.parse(localStorage.getItem("greekParadigmStats") || "null"); } catch { return null; } })(),
    lbXpJoined: localStorage.getItem("lbXpJoined") === "true",
    lbConsJoined: localStorage.getItem("lbConsJoined") === "true",
    lbScholarJoined: localStorage.getItem("lbScholarJoined") === "true",
    lbScholarBest: parseInt(localStorage.getItem("lbScholarBest") || "0")
  };
}

// ── Auth modal UI ────────────────────────────────────────────────────────────

function showAuthModal() {
  document.getElementById("authModal")?.classList.add("open");
}

function hideAuthModal() {
  document.getElementById("authModal")?.classList.remove("open");
}

function _hasSignedInUser() {
  return !!window.Auth?.getCurrentUser?.();
}

// ── Guest mode ───────────────────────────────────────────────────────────────
// The sign-up card offers "Continue as guest" to anyone who isn't signed in: it
// skips the account and opens Rhema — and only Rhema. Guests get the reader and
// all of its tools (highlights and notes stay on this device), with no Home,
// Profile, nav, studies or coach tours: the nav and every route out of the
// reader are hidden (body.guest-mode) and refused here. The choice is
// remembered, so reopening the app lands back in the reader; the reader's
// "Sign up" button reopens the account card, and signing in or creating an
// account ends guest mode.
const GUEST_MODE_KEY = "guestMode";

function _setGuestModeUi(on) {
  _guestMode = !!on;
  document.body?.classList.toggle("guest-mode", _guestMode);
  // Keep keyboard focus out of the (covered) home screen behind the reader.
  document.getElementById("homeScreen")?.toggleAttribute("inert", _guestMode);
  document.querySelector(".app-header")?.toggleAttribute("inert", _guestMode);
  if (_guestMode) hideBottomNav();
}

// Re-applies a remembered guest choice at startup. Returns true for a guest.
function _restoreGuestMode() {
  let on = false;
  try { on = localStorage.getItem(GUEST_MODE_KEY) === "1"; } catch {}
  if (on) _setGuestModeUi(true);
  return on;
}

function continueAsGuest() {
  try { localStorage.setItem(GUEST_MODE_KEY, "1"); } catch {}
  _setGuestModeUi(true);
  hideAuthModal();
  _guestEnsureRhema();
}

function _exitGuestMode() {
  try { localStorage.removeItem(GUEST_MODE_KEY); } catch {}
  if (!_guestMode) return;
  _setGuestModeUi(false);
  // The reader stays open through sign-in; keep the nav tucked behind it (a
  // startup pass can un-hide it while CSS was hiding it for the guest).
  if (document.getElementById("rhemaModal")?.classList.contains("open")) hideBottomNav();
}

// A guest never leaves the reader: anything that would navigate elsewhere lands
// back in it instead (returning from a Rhema map handoff if one is open).
function _guestEnsureRhema() {
  hideBottomNav();
  if (_rhemaMapsReturn) { _rhemaReturnFromMaps(); return; }
  if (document.getElementById("rhemaModal")?.classList.contains("open")) return;
  _didBootLanding = true;
  resumeRhema();
}

// The reader's "Sign up" button: the same account card, raised over the reader.
function openGuestAccountPrompt() {
  switchAuthTab("create");
  showAuthModal();
}

function queueAppWelcomeCoachAfterAuth() {
  _welcomeCoachQueuedAfterAuth = true;
  setTimeout(_maybeStartAppWelcomeCoachAfterAuth, 180);
}

function _maybeStartAppWelcomeCoachAfterAuth() {
  if (!_welcomeCoachQueuedAfterAuth) return;
  if (!_authReady || !_hasSignedInUser()) return;
  if (document.getElementById("authModal")?.classList.contains("open")) return;
  _welcomeCoachQueuedAfterAuth = false;
  if (_hasCompletedAppWelcomeCoach()) setTimeout(maybeShowHomeIntroModal, 500);
  else startAppWelcomeCoach();   // runs the first-run follow-ups (no tour)
}

function switchAuthTab(tab) {
  const isCreate = tab === "create";
  // "" falls back to .auth-form's flex column (keeps its field spacing).
  document.getElementById("authCreateForm").style.display = isCreate ? "" : "none";
  document.getElementById("authLoginForm").style.display = isCreate ? "none" : "";
  document.getElementById("authTabCreate").classList.toggle("active", isCreate);
  document.getElementById("authTabLogin").classList.toggle("active", !isCreate);
  document.getElementById("authCreateError").textContent = "";
  document.getElementById("authLoginError").textContent = "";
}

function showDisplayNameInfo(e) {
  e?.stopPropagation();
  document.getElementById("displayNameInfoModal")?.classList.add("open");
}

function closeDisplayNameInfo() {
  document.getElementById("displayNameInfoModal")?.classList.remove("open");
}

async function submitCreateAccount() {
  const username = document.getElementById("authUsername").value.trim();
  const displayName = document.getElementById("authDisplayName").value.trim();
  const password = document.getElementById("authPassword").value;
  const passwordConfirm = document.getElementById("authPasswordConfirm").value;
  const errEl = document.getElementById("authCreateError");
  const btn = document.querySelector("#authCreateForm .auth-submit-btn");

  errEl.textContent = "";

  if (!username || !displayName || !password) {
    errEl.textContent = "Please fill in all fields."; return;
  }
  if (username.length < 3) {
    errEl.textContent = "Username must be at least 3 characters."; return;
  }
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    errEl.textContent = "Username can only contain letters, numbers, and underscores — no email addresses."; return;
  }
  if (displayName.length < 2) {
    errEl.textContent = "Display name must be at least 2 characters."; return;
  }
  if (password.length < 6) {
    errEl.textContent = "Password must be at least 6 characters."; return;
  }
  if (password !== passwordConfirm) {
    errEl.textContent = "Passwords don't match."; return;
  }

  btn.disabled = true;
  btn.textContent = "Checking…";
  // Read before the auth-state handler ends guest mode mid-signup.
  const wasGuest = _guestMode;

  try {
    const usernameTaken = await window.Auth.checkUsernameTaken(username);
    if (usernameTaken) { errEl.textContent = "That username is already taken."; return; }

    const displayNameTaken = await window.Auth.checkDisplayNameTaken(displayName);
    if (displayNameTaken) { errEl.textContent = "That display name is already taken."; return; }

    btn.textContent = "Creating account…";
    const oldAnonymousUid = localStorage.getItem("lbUserId");
    const migration = gatherMigrationData();
    const previousProfileData = { ...(profileData || {}) };
    const previousUsername = localStorage.getItem("authUsername");
    const previousDisplayName = localStorage.getItem("authDisplayName");
    localStorage.setItem("authUsername", username);
    localStorage.setItem("authDisplayName", displayName);
    profileData = {
      ...(profileData || {}),
      displayName,
      username,
      isCreated: true
    };
    localStorage.setItem("profileData", JSON.stringify(profileData));

    try {
      await window.Auth.createAccount(username, password, displayName, migration);
    } catch (e) {
      if (previousUsername == null) localStorage.removeItem("authUsername");
      else localStorage.setItem("authUsername", previousUsername);
      if (previousDisplayName == null) localStorage.removeItem("authDisplayName");
      else localStorage.setItem("authDisplayName", previousDisplayName);
      profileData = previousProfileData;
      localStorage.setItem("profileData", JSON.stringify(profileData));
      throw e;
    }

    localStorage.setItem("authUsername", username);
    localStorage.setItem("authDisplayName", displayName);
    if (!localStorage.getItem("appJoinDate")) {
      localStorage.setItem("appJoinDate", new Date().toISOString());
    }
    // Highlights and notes made as a guest only lived on this device — save them
    // to the new account so they follow the user everywhere.
    if (wasGuest) _rhemaUploadLocalMarks();
    // Don't nag brand-new accounts to connect an email during onboarding — re-prompt later.
    _snoozeConnectEmailPrompt();

    profileData = {
      ...profileData,
      displayName,
      username,
      color: migration.color || "#d4a93a",
      xp: migration.xp || 0,
      greekExperience: migration.greekExperience || "new",
      isCreated: true
    };
    localStorage.setItem("profileData", JSON.stringify(profileData));

    // Delete old anonymous leaderboard entries (random UUID) before creating new ones under Auth UID
    if (oldAnonymousUid) {
      await window.LB.deleteEntriesForId(oldAnonymousUid).catch(() => {});
      localStorage.removeItem("lbUserId");
    }

    // Re-sync leaderboard entries under the new Auth UID if user was already joined
    if (migration.lbXpJoined) await window.LB.joinXPBoard(migration.xp || 0).catch(() => {});
    if (migration.lbConsJoined) await window.LB.joinConsistencyBoard(parseInt(localStorage.getItem("studyStreakDays") || "0")).catch(() => {});
    if (migration.lbScholarJoined) window.LB.joinScholarBoard();
    // Fix race condition: onAuthStateChanged fires before this point so the initial
    // joinXPBoard call may have stored "Anonymous". Re-stamp with the real display name.
    window.LB.refreshLeaderboardName(displayName).catch(() => {});

    hideAuthModal();
    updateProfileUI();
    updatePracticeToolLocks();
    updateLessonCompletionUI();
    queueAppWelcomeCoachAfterAuth();

    // Show the notification prompt only after the first automatic app coach finishes.
    _pendingFirstRunNotificationPrompt = typeof Notification !== "undefined" && Notification.permission === "default";
  } catch (e) {
    errEl.textContent = e.message || "Something went wrong. Please try again.";
  } finally {
    btn.disabled = false;
    btn.textContent = "Create Account";
  }
}

async function submitLogin() {
  // Identifier may be a username (legacy/auto-generated accounts) or a real email
  // address (accounts that have connected one — they sign in with their email now).
  const identifier = document.getElementById("authLoginUsername").value.trim();
  const password = document.getElementById("authLoginPassword").value;
  const errEl = document.getElementById("authLoginError");
  const btn = document.querySelector("#authLoginForm .auth-submit-btn");

  errEl.textContent = "";
  errEl.classList.remove("auth-note-ok");

  if (!identifier || !password) {
    errEl.textContent = "Please enter your username or email and password."; return;
  }

  btn.disabled = true;
  btn.textContent = "Signing in…";

  try {
    await window.Auth.login(identifier, password);
    // If notification permission is still default on this PWA install, prompt after sign-in
    _pendingSignInNotificationPrompt = typeof Notification !== "undefined" && Notification.permission === "default";
    queueAppWelcomeCoachAfterAuth();
    // Auth state change will trigger restoreUserFromFirestore
  } catch (e) {
    const msg = e.code === "auth/invalid-credential" || e.code === "auth/user-not-found" || e.code === "auth/wrong-password"
      ? "Incorrect username/email or password."
      : e.code === "auth/too-many-requests"
      ? "Too many tries. Wait a few minutes, then try again."
      : (e.message || "Sign in failed.");
    errEl.textContent = msg;
    btn.disabled = false;
    btn.textContent = "Sign In";
  }
}

// ── Connect Email / Account Recovery ──────────────────────────────────────────
// Accounts created before email linking use an auto-generated <username>@greek-vocab.app
// address. These users can't recover a forgotten password, so we prompt them to connect a
// real email (dismissible, re-prompted on a later session via the snooze timestamp below).

const CONNECT_EMAIL_SNOOZE_MS = 3 * 24 * 60 * 60 * 1000; // re-prompt after ~3 days

function _connectEmailSnoozed() {
  const until = parseInt(localStorage.getItem("connectEmailSnoozeUntil") || "0", 10);
  return Date.now() < until;
}

function _snoozeConnectEmailPrompt() {
  localStorage.setItem("connectEmailSnoozeUntil", String(Date.now() + CONNECT_EMAIL_SNOOZE_MS));
}

function updateConnectEmailSettingsRow() {
  const sub = document.getElementById("connectEmailSettingsSub");
  if (!sub) return;
  const info = window.Auth?.getAuthEmailInfo?.() || {};
  if (info.signedIn && !info.isAutoGenerated) {
    sub.textContent = `Connected: ${info.email}`;
  } else {
    sub.textContent = "Connect an email to recover your account";
  }
}

function openConnectEmailModal() {
  const info = window.Auth?.getAuthEmailInfo?.() || {};
  if (!info.signedIn) { showAuthModal(); return; }
  if (!info.isAutoGenerated) {
    _showStudyToast(`Your account is already secured with ${info.email}.`);
    return;
  }
  document.getElementById("connectEmailIntro").style.display = "block";
  document.getElementById("connectEmailSuccess").style.display = "none";
  document.getElementById("connectEmailError").textContent = "";
  document.getElementById("connectEmailInput").value = "";
  document.getElementById("connectEmailPassword").value = "";
  document.getElementById("connectEmailModal")?.classList.add("open");
}

function closeConnectEmailModal(e) {
  if (e && e.target !== document.getElementById("connectEmailModal")) return;
  document.getElementById("connectEmailModal")?.classList.remove("open", "over-guide");
}

// "Maybe later" — hide for now and re-prompt in a later session.
function dismissConnectEmailPrompt() {
  _snoozeConnectEmailPrompt();
  document.getElementById("connectEmailModal")?.classList.remove("open", "over-guide");
}

async function submitConnectEmail() {
  const email = document.getElementById("connectEmailInput").value.trim();
  const password = document.getElementById("connectEmailPassword").value;
  const errEl = document.getElementById("connectEmailError");
  const btn = document.querySelector("#connectEmailIntro .auth-submit-btn");

  errEl.textContent = "";
  if (!email || !password) {
    errEl.textContent = "Please enter your email and current password."; return;
  }

  btn.disabled = true;
  btn.textContent = "Sending…";
  try {
    await window.Auth.connectEmail(email, password);
    // Sent successfully — snooze the auto-prompt so we don't re-nag while the user
    // goes to confirm via the verification link, then show next steps.
    _snoozeConnectEmailPrompt();
    document.getElementById("connectEmailSentAddr").textContent = email.toLowerCase();
    document.getElementById("connectEmailIntro").style.display = "none";
    document.getElementById("connectEmailSuccess").style.display = "block";
  } catch (e) {
    const msg = e.code === "auth/invalid-credential" || e.code === "auth/wrong-password"
      ? "That password is incorrect."
      : e.code === "auth/email-already-in-use"
      ? "That email is already connected to another account."
      : e.code === "auth/requires-recent-login"
      ? "For security, please sign out and back in, then try again."
      : (e.message || "Could not connect your email. Please try again.");
    errEl.textContent = msg;
  } finally {
    btn.disabled = false;
    btn.textContent = "Connect Email";
  }
}

// After the confirmation link is opened (in the email app or a browser), this
// device still has the old email until it checks. Check on sign-in and when
// the app comes back to the front; once it matches, say so. If the change
// ended this sign-in, explain and help them sign in again.
let _pendingEmailChecking = false;
async function _checkPendingConnectEmail() {
  let pending = '';
  try { pending = localStorage.getItem('pendingConnectEmail') || ''; } catch {}
  // Arrived from the confirmation email's "Continue" button.
  if (/[?&]emailConnected=1\b/.test(location.search)) {
    try { history.replaceState(null, '', location.pathname); } catch {}
    const info = window.Auth?.getAuthEmailInfo?.() || {};
    if (!pending && info.signedIn) {
      try { await window.Auth.refreshAuthEmail?.(); } catch {}
      const now = window.Auth?.getAuthEmailInfo?.() || {};
      if (now.email && !now.isAutoGenerated) { updateConnectEmailSettingsRow(); _showStudyToast(`Your email is connected: ${now.email}.`); }
      return;
    }
  }
  if (!pending || _pendingEmailChecking || !window.Auth?.refreshAuthEmail || !window.Auth?.getCurrentUser?.()) return;
  _pendingEmailChecking = true;
  try {
    const { email } = await window.Auth.refreshAuthEmail();
    if (email && email.toLowerCase() === pending.toLowerCase()) {
      try { localStorage.removeItem('pendingConnectEmail'); } catch {}
      updateConnectEmailSettingsRow();
      _showStudyToast(`Your email is connected: ${email}. You can sign in with it or your username.`);
    }
  } catch (e) {
    if (/token-expired|user-token|requires-recent-login|user-disabled|invalid-user-token/.test(e?.code || '')) _promptSignInAfterEmailChange(pending);
  } finally { _pendingEmailChecking = false; }
}
function _promptSignInAfterEmailChange(email) {
  showAuthModal();
  try { switchAuthTab('login'); } catch {}
  const id = document.getElementById('authLoginUsername');
  if (id && email && !id.value) id.value = email;
  const note = document.getElementById('authLoginError');
  if (note) { note.classList.add('auth-note-ok'); note.textContent = `Your email ${email ? `(${email}) ` : ''}is connected! Sign in once more with your email or username and your password.`; }
}

// Auto-prompt eligible users (auto-generated email, not recently snoozed) shortly after sign-in.
function maybeShowConnectEmailPrompt() {
  const info = window.Auth?.getAuthEmailInfo?.() || {};
  if (!info.signedIn || !info.isAutoGenerated) return;
  if (_connectEmailSnoozed()) return;
  setTimeout(() => {
    if (document.getElementById("authModal")?.classList.contains("open")) return;
    if (document.getElementById("connectEmailModal")?.classList.contains("open")) return;
    openConnectEmailModal();
  }, 4500);
}

// ── Set a new password while signed in (no current password needed) ────────
let _setPasswordFrom = '';
function openSetPasswordModal(from = '') {
  if (!window.Auth?.getCurrentUser?.()) { showAuthModal(); return; }
  _setPasswordFrom = from;
  const ce = document.getElementById('connectEmailModal');
  if (from === 'connectEmail') ce?.classList.remove('open');
  // Opened over the guide's safety check: stay above it too.
  document.getElementById('setPasswordModal')?.classList.toggle('over-guide', from === 'safety' || (from === 'connectEmail' && !!ce?.classList.contains('over-guide')));
  document.getElementById('setPasswordForm').style.display = '';
  document.getElementById('setPasswordSuccess').style.display = 'none';
  ['setPasswordNew', 'setPasswordConfirm'].forEach(id => { const i = document.getElementById(id); if (i) { i.value = ''; i.type = 'password'; } });
  const show = document.querySelector('#setPasswordModal .set-pw-show input'); if (show) show.checked = false;
  document.getElementById('setPasswordError').textContent = '';
  document.getElementById('setPasswordModal')?.classList.add('open');
  setTimeout(() => document.getElementById('setPasswordNew')?.focus(), 120);
}
function closeSetPasswordModal(e) {
  if (e && e.target !== document.getElementById('setPasswordModal')) return;
  document.getElementById('setPasswordModal')?.classList.remove('open', 'over-guide');
  if (_setPasswordFrom === 'connectEmail') document.getElementById('connectEmailModal')?.classList.add('open');
  _setPasswordFrom = '';
}
let _setPasswordJust = '';
async function submitSetPassword() {
  const pw = document.getElementById('setPasswordNew').value;
  const again = document.getElementById('setPasswordConfirm').value;
  const err = document.getElementById('setPasswordError');
  const btn = document.getElementById('setPasswordBtn');
  err.textContent = '';
  if (pw.length < 6) { err.textContent = 'Use at least 6 characters.'; return; }
  if (pw !== again) { err.textContent = "Those don't match. Type the same password twice."; return; }
  btn.disabled = true; btn.textContent = 'Saving…';
  try {
    await window.Auth.setNewPassword(pw);
    const info = window.Auth?.getAuthEmailInfo?.() || {};
    const name = info.email && !info.isAutoGenerated ? info.email : (String(info.email || '').split('@')[0] || localStorage.getItem('authUsername') || 'your username');
    document.getElementById('setPasswordSignInName').textContent = name;
    document.getElementById('setPasswordForm').style.display = 'none';
    document.getElementById('setPasswordSuccess').style.display = '';
    _setPasswordJust = pw;
    document.getElementById('setPasswordDoneBtn').textContent = _setPasswordFrom === 'connectEmail' ? 'Back to connecting my email' : 'Done';
  } catch (e) {
    err.textContent = e?.message || "Couldn't change your password right now. Try again.";
  } finally {
    btn.disabled = false; btn.textContent = 'Save New Password';
  }
}
function finishSetPassword() {
  const from = _setPasswordFrom, pw = _setPasswordJust;
  _setPasswordJust = '';
  _setPasswordFrom = '';
  document.getElementById('setPasswordModal')?.classList.remove('open', 'over-guide');
  // Back where they came from, with the new password already filled in.
  if (from === 'connectEmail') {
    document.getElementById('connectEmailModal')?.classList.add('open');
    const f = document.getElementById('connectEmailPassword'); if (f && pw) f.value = pw;
  }
  window.dispatchEvent(new CustomEvent('rhema:password-set'));
}

function openForgotPasswordModal() {
  document.getElementById("forgotPasswordError").textContent = "";
  document.getElementById("forgotPasswordSuccess").style.display = "none";
  const prefill = document.getElementById("authLoginUsername")?.value.trim() || "";
  document.getElementById("forgotPasswordEmail").value = prefill.includes("@") ? prefill : "";
  document.getElementById("forgotPasswordModal")?.classList.add("open");
}

function closeForgotPasswordModal(e) {
  if (e && e.target !== document.getElementById("forgotPasswordModal")) return;
  document.getElementById("forgotPasswordModal")?.classList.remove("open");
}

async function submitForgotPassword() {
  const email = document.getElementById("forgotPasswordEmail").value.trim();
  const errEl = document.getElementById("forgotPasswordError");
  const okEl = document.getElementById("forgotPasswordSuccess");
  const btn = document.querySelector("#forgotPasswordModal .auth-submit-btn");

  errEl.textContent = "";
  okEl.style.display = "none";
  if (!email) { errEl.textContent = "Please enter your email address."; return; }

  btn.disabled = true;
  btn.textContent = "Sending…";
  try {
    await window.Auth.sendPasswordReset(email);
    okEl.textContent = "If an account is connected to that email, a reset link is on its way. Check your inbox — and your spam/junk folder if you don't see it shortly.";
    okEl.style.display = "block";
  } catch (e) {
    errEl.textContent = e.message || "Could not send a reset link. Please try again.";
  } finally {
    btn.disabled = false;
    btn.textContent = "Send Reset Link";
  }
}
