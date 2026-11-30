// Startup: start-up helpers, the notification prompt after sign-up, and push reminders.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

function closeSettingsMenu() { closeYouSheet(); showNavPage('profile'); }
function openNewsFromProfile() {
  const modal = document.getElementById("updateModal");
  const title = document.getElementById("updateModalTitle");
  const notes = document.getElementById("updateModalNotes");

  if (!modal || !title || !notes) return;

  title.textContent = "What’s New";
  notes.innerHTML = UPDATE_NOTES_HTML;

  localStorage.setItem("lastSeenAppVersion", APP_VERSION);
  localStorage.setItem("hasUnreadUpdate", "false");

  const badge = document.getElementById("profileNewsBadge");
  if (badge) badge.classList.add("hidden");

  updateProfileAttention();
  _appOpenModalWithAnim(modal, 'app-modal-slide-in-right', 420);
}




function isInstalledAppMode() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function formatSessionLength(milliseconds) {
  const minutes = Math.max(1, Math.round(milliseconds / 60000));

  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  }

  const hours = Math.floor(minutes / 60);
  const leftoverMinutes = minutes % 60;

  if (leftoverMinutes === 0) {
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }

  return `${hours} hour${hours === 1 ? "" : "s"} and ${leftoverMinutes} minute${leftoverMinutes === 1 ? "" : "s"}`;
}


function openInstallModalFromProfile() {
  showInstallAppModal();
}

function showProfileFocus() {
  const overlay = document.getElementById("profileFocusOverlay");
  const profileBtn = document.getElementById("profileButton");

  overlay?.classList.remove("hidden");
  profileBtn?.classList.add("profile-pulse");
}

function hideProfileFocus() {
  const overlay = document.getElementById("profileFocusOverlay");
  const profileBtn = document.getElementById("profileButton");

  overlay?.classList.add("hidden");
  profileBtn?.classList.remove("profile-pulse");
}

function completeProfileFocusIfProfileMade() {
  if (profileData?.isCreated === true) {
    hideProfileFocus();
    localStorage.setItem("hasSeenProfileFocus", "true");
  }
}





// ── Notification permission prompt (shown after sign-up) ─────────────────────

function closeNotifPrompt() {
  document.getElementById("notifPromptModal")?.classList.remove("open");
  if (_deferWelcomeUntilNotificationPromptCloses) {
    _deferWelcomeUntilNotificationPromptCloses = false;
    setTimeout(maybeShowHomeIntroModal, 250);
  }
}

function syncNotificationPermissionUI(permission = (typeof Notification !== "undefined" ? Notification.permission : "default")) {
  const granted = permission === "granted";
  if (granted) closeNotifPrompt();
  document.getElementById("reminderNotifWarning")?.classList.toggle("hidden", granted);
  updateReminderButtonUI();
}

async function enableNotificationsFromPrompt() {
  const btn = document.getElementById("notifPromptModal")?.querySelector(".notif-prompt-enable-btn");
  const inlineBtn = document.querySelector(".reminder-notif-enable-btn");
  if (inlineBtn) inlineBtn.disabled = true;
  if (btn) { btn.disabled = true; btn.textContent = "Enabling…"; }
  try {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      const user = window.Auth?.getCurrentUser();
      if (user) await window.FCM?.registerToken(user.uid).catch(() => {});
    }
    syncNotificationPermissionUI(permission);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "Enable Notifications"; }
    if (inlineBtn) inlineBtn.disabled = false;
  }
}

// ── FCM Reminders ────────────────────────────────────────────────────────────

function updateReminderButtonUI() {
  const btn  = document.getElementById("profileNotificationBtn");
  const text = document.getElementById("profileNotificationBtnText");
  const icon = btn?.querySelector(".material-symbols-outlined");
  if (!btn || !text) return;

  const enabled = localStorage.getItem("reminderEnabled") === "true";
  text.textContent = enabled ? "Reminders On" : "Set Reminders";
  if (icon) icon.textContent = enabled ? "alarm_on" : "alarm";
  btn.classList.toggle("notifications-enabled", enabled);
}

function openReminderModal() {
  const modal = document.getElementById("reminderModal");
  if (!modal) return;

  const savedTime = localStorage.getItem("reminderTime") || "08:00";
  const savedFreq = localStorage.getItem("reminderFrequency") || "daily";
  const input = document.getElementById("reminderTimeInput");
  if (input) input.value = savedTime;
  const radios = modal.querySelectorAll("input[name='reminderFreq']");
  radios.forEach(r => { r.checked = r.value === savedFreq; });

  const disableBtn = document.getElementById("disableReminderBtn");
  if (disableBtn) disableBtn.style.display = localStorage.getItem("reminderEnabled") === "true" ? "block" : "none";

  const notifWarning = document.getElementById("reminderNotifWarning");
  if (notifWarning) {
    const granted = typeof Notification !== "undefined" && Notification.permission === "granted";
    notifWarning.classList.toggle("hidden", granted);
  }

  modal.classList.add("open");
}

function closeReminderModal(event) {
  if (event && event.target?.id !== "reminderModal") return;
  document.getElementById("reminderModal")?.classList.remove("open");
}

function closeReminderModalDirect() {
  document.getElementById("reminderModal")?.classList.remove("open");
}

async function saveReminderSettings() {
  const user = window.Auth?.getCurrentUser();
  if (!user) {
    alert("Sign in to set reminders.");
    return;
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    alert("Please allow notifications in your browser or device settings to enable reminders.");
    return;
  }
  syncNotificationPermissionUI(permission);

  const timeInput = document.getElementById("reminderTimeInput");
  const freqRadio = document.querySelector("input[name='reminderFreq']:checked");
  const time = timeInput?.value || "08:00";
  const frequency = freqRadio?.value || "daily";
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  let token;
  try {
    token = await window.FCM?.registerToken(user.uid);
  } catch (e) {
    alert("Could not register for notifications:\n\n" + (e?.message || String(e)));
    return;
  }
  if (!token) {
    alert("No notification token returned. Try closing and reopening the app, then try again.");
    return;
  }

  const saved = await window.FCM?.saveReminder(user.uid, { time, frequency, timezone });
  if (!saved) {
    alert("Could not save reminder. Please try again.");
    return;
  }

  localStorage.setItem("reminderEnabled", "true");
  localStorage.setItem("reminderTime", time);
  localStorage.setItem("reminderFrequency", frequency);

  closeReminderModalDirect();
  updateReminderButtonUI();
  alert(`Reminder set for ${time} (${frequency})!`);
}

async function disableReminders() {
  const user = window.Auth?.getCurrentUser();
  if (!user) return;
  if (!confirm("Disable Greek study reminders?")) return;

  const token = localStorage.getItem("fcmToken");
  if (token) await window.FCM?.removeToken(user.uid, token);
  await window.FCM?.disableReminder(user.uid);

  localStorage.setItem("reminderEnabled", "false");
  localStorage.removeItem("reminderTime");
  localStorage.removeItem("reminderFrequency");

  closeReminderModalDirect();
  updateReminderButtonUI();
  alert("Reminders disabled.");
}
