// Device backup: keeps device-only data in the account so a new install can restore it.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Device backup ───────────────────────────────────────────────────────────
// Most progress already syncs to the account. These would otherwise live only
// on this phone: where you were reading and the reader's settings, which tours
// and notes you've already seen, saved sermons and sermon notes, memorization
// passages, Bible quiz history. They're copied to the account
// (users/{uid}/deviceBackup), so a fresh install (adding the app to the Home
// Screen again) gets them back right after sign-in. A restore only fills in
// what this install doesn't have yet; it never overwrites anything.
const DEVICE_BACKUP_KEYS = new Set([
  // Reader
  'rhemaLastPos', 'rhemaReaderTypography', 'rhemaEnglishVersion', 'rhemaReaderVersion', 'rhemaTextMode',
  'rhemaOTLayer', 'rhemaRefHistory', 'rhemaCompareExtras', 'rhemaOccEnglish', 'rhemaIlDetails',
  'rhemaChapterSnap', 'rhemaWsDepth', 'rhemaXlLook', 'rhemaMultiView', 'journeyLook', 'journeyCardCollapsed',
  // Look and reminders
  'primaryColor', 'secondaryColor', 'fontColor', 'reminderEnabled', 'reminderTime', 'reminderFrequency',
  // Your own things
  'savedSermons', 'rhemaSermonNotes.v1', 'sermonWorkshopDraft', 'memorizationSavedPassages',
  'memorizationLastPassage', 'discipleBibleQuiz.v1', 'rhemaActiveChallenge', 'rhemaSavedMeanings', 'testScores',
  // Seen once
  'installPromptDismissed', 'calSyncPromptSeen', 'rhemaWsTourDone', 'rhemaSavedMeaningsMoved'
]);
const DEVICE_BACKUP_READER = new Set(['rhemaLastPos', 'rhemaEnglishVersion', 'rhemaReaderVersion', 'rhemaTextMode', 'rhemaOTLayer', 'rhemaChapterSnap', 'rhemaRefHistory']);
const DEVICE_BACKUP_PREFIXES = ['memorizationXPAwarded:', 'vs_struct_', 'openedUnlocked_', 'quizHint_', 'verbQuizHint_'];
// Tours, intros and one-time notes already seen ("…CoachSeenV3537", "guideBigNewsV3627", "hasSeen…").
const DEVICE_BACKUP_FLAG = /^(?:[A-Za-z]+SeenV\d+|guide[A-Z][A-Za-z]*V\d+|hasSeen[A-Za-z]+|hasOpened[A-Za-z]+|[A-Za-z]+PromptDismissed|praiseRemindersRetiredV\d+)$/;
const DEVICE_BACKUP_MAX = 700 * 1024;   // per value (an account doc holds up to 1 MB)
function _deviceBackupWanted(k) {
  return DEVICE_BACKUP_KEYS.has(k) || DEVICE_BACKUP_FLAG.test(k) || DEVICE_BACKUP_PREFIXES.some(p => k.startsWith(p));
}
let _devBackupUid = null, _devBackupTimer = null, _devBackupInterval = null;
const _devBackupSent = new Map();   // key -> value the account already has
async function _deviceBackupStart() {
  if (window.RHEMA_MV_SLOT) return;
  const uid = window.Auth?.getCurrentUser?.()?.uid;
  if (!uid || !window.Auth?.loadDeviceBackup) return;
  if (_devBackupUid === uid) return;
  _devBackupUid = null;
  _devBackupSent.clear();
  let cloud;
  // The guide's one-time screens wait for this, so a restored "already seen" counts.
  window.__devBackupLoading = true;
  try { cloud = await window.Auth.loadDeviceBackup(uid); } catch (e) { console.warn('device backup', e); return; }
  finally { window.__devBackupLoading = false; }
  if (window.Auth?.getCurrentUser?.()?.uid !== uid) return;
  const restored = [];
  // A brand-new install writes its own defaults on launch (Genesis 1, MSB);
  // the first time it signs in, the reading spot and version from the account win.
  let firstHere = false;
  try { firstHere = localStorage.getItem('rhemaInstallEra') === 'fresh' && !localStorage.getItem('devBackupRestoredV1'); } catch {}
  for (const [k, v] of Object.entries(cloud || {})) {
    if (!_deviceBackupWanted(k) || typeof v !== 'string') continue;
    _devBackupSent.set(k, v);
    let mine = null;
    try { mine = localStorage.getItem(k); } catch {}
    if (mine === null || (firstHere && DEVICE_BACKUP_READER.has(k) && mine !== v)) {
      try { localStorage.setItem(k, v); restored.push(k); } catch {}
    }
  }
  try { localStorage.setItem('devBackupRestoredV1', '1'); } catch {}
  _devBackupUid = uid;
  if (restored.length) _deviceBackupApply(restored);
  _deviceBackupSoon(2000);
  clearInterval(_devBackupInterval);
  _devBackupInterval = setInterval(() => _deviceBackupSoon(0), 3 * 60 * 1000);
}
// Restored values that were already read at startup: read them again.
function _deviceBackupApply(keys) {
  const has = k => keys.includes(k);
  try {
    if (has('rhemaSermonNotes.v1')) window._sermonNotesReload?.();
    if (has('discipleBibleQuiz.v1')) window._bibleQuizReload?.();
    if (has('savedSermons') && typeof _loadSavedSermons === 'function') _loadSavedSermons();
    if (has('rhemaTextMode')) _rhemaTextMode = localStorage.getItem('rhemaTextMode') === 'critical' ? 'critical' : 'majority';
    if (has('rhemaEnglishVersion')) _rhemaEnglishMode = localStorage.getItem('rhemaEnglishVersion') === 'BSB' ? 'BSB' : 'MSB';
    if (has('rhemaLastPos')) {
      // Back to where they were reading: the reader if it's open, Home's card either way.
      if (document.getElementById('rhemaModal')?.classList.contains('open')) resumeRhema();
      if (typeof populateHomeScreen === 'function') populateHomeScreen();
    }
  } catch (e) { console.warn('device backup apply', e); }
}
function _deviceBackupSoon(ms = 1500) {
  clearTimeout(_devBackupTimer);
  _devBackupTimer = setTimeout(() => { _deviceBackupFlush(); }, ms);
}
// Sends whatever changed since the account last heard. Resolves true when the
// account is up to date.
async function _deviceBackupFlush() {
  const uid = _devBackupUid;
  if (!uid || window.Auth?.getCurrentUser?.()?.uid !== uid || !window.Auth?.saveDeviceBackup) return false;
  const now = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !_deviceBackupWanted(k)) continue;
      const v = localStorage.getItem(k);
      if (v != null && v.length <= DEVICE_BACKUP_MAX) now[k] = v;
    }
  } catch { return false; }
  const changes = {};
  for (const [k, v] of Object.entries(now)) if (_devBackupSent.get(k) !== v) changes[k] = v;
  // Removed here (a deleted sermon list, a cleared challenge): remove there too.
  for (const k of _devBackupSent.keys()) if (!(k in now) && DEVICE_BACKUP_KEYS.has(k)) {
    let gone = false;
    try { gone = localStorage.getItem(k) === null; } catch {}
    if (gone) changes[k] = null;
  }
  if (!Object.keys(changes).length) return true;
  const ok = await window.Auth.saveDeviceBackup(uid, changes);
  if (ok) for (const [k, v] of Object.entries(changes)) v == null ? _devBackupSent.delete(k) : _devBackupSent.set(k, v);
  return ok;
}
