// Launch: the progress ring and keeping the layout above the soft keyboard.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Launch progress ring ──────────────────────────────────────────────────
// The emblem's circle doubles as the loading indicator: it draws from the top
// clockwise as the app loads, then completes the full circle once ready.
let _launchRingC = 402.12;   // ring circumference (matches r=64 in the splash SVG)
let _launchProg = 0;         // eased displayed progress 0..1
let _launchTarget = 0;       // value the ring eases toward
let _launchRAF = null;
let _launchFinishing = false;

function _setLaunchRing(p) {
  const ring = document.getElementById('appLaunchRing');
  if (ring) ring.setAttribute('stroke-dashoffset',
    (_launchRingC * (1 - Math.max(0, Math.min(1, p)))).toFixed(2));
}

function _launchTick() {
  _launchProg += (_launchTarget - _launchProg) * 0.05;
  if (_launchTarget - _launchProg < 0.001) _launchProg = _launchTarget;
  _setLaunchRing(_launchProg);
  if (_launchFinishing && _launchProg >= _launchTarget) { _launchRAF = null; return; }
  _launchRAF = requestAnimationFrame(_launchTick);
}

function initLaunchRing() {
  const ring = document.getElementById('appLaunchRing');
  if (!ring) return;
  // The bar traces the rounded square around the icon, starting at the top middle.
  _launchRingC = typeof ring.getTotalLength === 'function' ? ring.getTotalLength() : 2 * Math.PI * (ring.r?.baseVal?.value || 64);
  ring.setAttribute('stroke-dasharray', _launchRingC.toFixed(2));
  _launchProg = 0; _launchFinishing = false;
  _setLaunchRing(0);
  // Creep toward ~90% while loading so it never looks stalled; jump to 100% on ready.
  _launchTarget = 0.9;
  if (!_launchRAF) _launchRAF = requestAnimationFrame(_launchTick);
}

function completeLaunchRing(done) {
  _launchFinishing = true;
  _launchTarget = 1;
  if (!_launchRAF) _launchRAF = requestAnimationFrame(_launchTick);
  let called = false;
  const finish = () => { if (called) return; called = true; _setLaunchRing(1); done && done(); };
  const start = Date.now();
  const check = () => {
    if (_launchProg >= 0.985 || Date.now() - start > 480) finish();
    else requestAnimationFrame(check);
  };
  requestAnimationFrame(check);
  setTimeout(finish, 650); // hard fallback if rAF is throttled (e.g. backgrounded tab)
}

function setAppLaunchText(text) {
  const el = document.getElementById('appLaunchText');
  if (el && text) el.textContent = text;
}

function showAppLaunchScreen(text = 'Opening the Word') {
  const splash = document.getElementById('appLaunchScreen');
  if (!splash) return;
  if (_appLaunchReleased) return;
  setAppLaunchText(text);
  splash.classList.remove('dismissed', 'hidden');
  initLaunchRing();
}

function hideAppLaunchScreen(reason = 'ready') {
  if (_appLaunchReleased) return;
  if (_swUpdateFound) return;
  if (reason === 'timeout' && (!_authReady || !_appInitialDataReady) && Date.now() - _appLaunchStartedAt < 12000) {
    setAppLaunchText('Finishing setup');
    setTimeout(() => hideAppLaunchScreen('timeout'), 500);
    return;
  }
  const splash = document.getElementById('appLaunchScreen');
  if (!splash) return;
  const minVisible = reason === 'timeout' ? 0 : 650;
  const wait = Math.max(0, minVisible - (Date.now() - _appLaunchStartedAt));
  setTimeout(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      _appLaunchReleased = true;
      if (!_appFullyStartedAt) _appFullyStartedAt = Date.now();
      // Finish the ring all the way around, then dismiss.
      completeLaunchRing(() => {
        splash.classList.add('dismissed');
        setTimeout(() => splash.classList.add('hidden'), 380);
      });
    }));
  }, wait);
}

function _isAppInInterruptibleStartupState() {
  // The only moments a reload is invisible to the user: before the launch
  // splash has been released, or while the app is backgrounded (document
  // hidden). We deliberately do NOT treat "sitting on the home screen" as
  // safe — reloading a screen the user is actively looking at is exactly the
  // "random refresh" this guards against.
  return !_appLaunchReleased || document.hidden;
}

function _applyPendingAppUpdateReload() {
  if (!_appUpdateReloadPending) return;
  // Never reload a visible, in-use session. Only apply when the user can't
  // see it happen (startup splash or backgrounded). A pending update that
  // never hits such a moment simply lands on the next cold launch, which
  // (network-first) already boots the newest HTML/CSS/JS.
  if (!_isAppInInterruptibleStartupState()) return;
  _appUpdateReloadPending = false;
  clearInterval(_appUpdateReloadTimer);
  clearTimeout(_appUpdateReloadTimer);
  document.removeEventListener("visibilitychange", _applyPendingAppUpdateReload);
  showAppLaunchScreen('Updating Rhēma');
  setTimeout(() => window.location.reload(), 260);
}

function queueAppUpdateReload() {
  if (_appUpdateReloadPending) return;
  _appUpdateReloadPending = true;
  // Apply immediately only if we're already at an invisible moment (startup or
  // backgrounded). Otherwise wait quietly — we never force a reload while the
  // user is looking at the app. The reload lands the next time the app goes to
  // the background; failing that, on the next cold launch.
  if (_isAppInInterruptibleStartupState()) {
    _applyPendingAppUpdateReload();
    return;
  }
  // The background transition is the moment we're waiting for.
  document.addEventListener("visibilitychange", _applyPendingAppUpdateReload);
}

function isRunningAsInstalledApp() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (window.RHEMA_MV_SLOT) return; // Multi-view windows: the main page handles updates

  // True when the page is already controlled by a service worker at load time,
  // i.e. a returning session rather than the very first install. We only force
  // a reload for genuine *updates*, never on first install.
  const hadController = !!navigator.serviceWorker.controller;
  let reloadingForUpdate = false;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // A newly installed service worker has taken control. We only need to reload
    // for a *mid-session* deploy — one that lands while the app has already been
    // open and interactive for a while, so the running page is now stale. During
    // a normal launch the network-first fetch handler has already booted the
    // newest HTML/CSS/JS, so the SW taking control is just it settling in and a
    // reload would be redundant (and, if forced, would yank the user out mid-use).
    if (!hadController || reloadingForUpdate) return;
    const startedLongAgo = _appFullyStartedAt && (Date.now() - _appFullyStartedAt > 60000);
    if (!startedLongAgo) return; // fresh launch already runs the new code — nothing to apply
    reloadingForUpdate = true;
    queueAppUpdateReload();
  });

  // updateViaCache:"none" keeps the browser from serving service-worker.js from
  // the HTTP cache, so a new deployment is always detected on the next check.
  navigator.serviceWorker.register("./service-worker.js", { updateViaCache: "none" }).then((registration) => {
    registration.addEventListener('updatefound', () => {
      // Only surface the "updating" hint for a real update (a controller already
      // exists), not for the first-ever install.
      // The launch no longer waits on it: the network-first shell already runs
      // the newest code, and the new worker only re-downloads files whose
      // version changed (the Bible data is kept across releases), so holding
      // the splash for it just made every update launch feel slow.
      if (!navigator.serviceWorker.controller || _appLaunchReleased) return;
      setAppLaunchText('Applying the latest update');
    });
    registration.update().catch(() => {});

    // Installed PWAs (especially on iOS) rarely re-check on their own — poll for
    // a new version whenever the app returns to the foreground.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") registration.update().catch(() => {});
    });
  }).catch((error) => {
    console.warn("Service worker registration failed:", error);
  });
}

function isMobileDevice() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function shouldShowInstallModal() {
  const dismissed = localStorage.getItem("installPromptDismissed") === "true";

  return (
    isMobileDevice() &&
    !isRunningAsInstalledApp() &&
    !dismissed
  );
}

function closeInstallAppModal(event) {
  // Do nothing.
  // This prevents the modal from closing when someone accidentally taps outside it.
}

function _installPlatform() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone';
  return 'android';
}
let _installShown = 'android';
function _showInstallPane(which) {
  _installShown = which;
  document.getElementById('installPaneAndroid')?.classList.toggle('hidden', which !== 'android');
  document.getElementById('installPaneIphone')?.classList.toggle('hidden', which !== 'iphone');
  const sw = document.getElementById('installSwitchBtn');
  if (sw) sw.textContent = which === 'android' ? 'On an iPhone instead?' : 'On an Android phone instead?';
}
function switchInstallPlatform() { _showInstallPane(_installShown === 'android' ? 'iphone' : 'android'); }
function toggleInstallVideo() {
  const wrap = document.getElementById('installVideoWrap');
  if (!wrap) return;
  const show = wrap.classList.contains('hidden');
  wrap.classList.toggle('hidden', !show);
  // The 3 MB how-to video downloads only when it's asked for.
  const vid = wrap.querySelector('video');
  if (vid) { try { if (show) { vid.preload = 'auto'; const p = vid.play(); if (p && p.catch) p.catch(() => {}); } else vid.pause(); } catch (e) {} }
}

function showInstallAppModal() {
  const modal = document.getElementById("installAppModal");
  if (!modal) return;
  backToInstallChoices();
  _showInstallPane(_installPlatform());
  modal.classList.add("open");
}

function hideInstallAppModal() {
  const modal = document.getElementById("installAppModal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.querySelector('video')?.pause?.();
}

// Older entry points.
function showInstallSteps(device) { _showInstallPane(device === 'iphone' ? 'iphone' : 'android'); }
function backToInstallChoices() {
  document.getElementById('androidInstallSteps')?.classList.add('hidden');
  document.getElementById('androidInstallDone')?.classList.add('hidden');
  document.getElementById('installVideoWrap')?.classList.add('hidden');
  const btn = document.getElementById('androidInstallBtn');
  if (btn) { btn.classList.remove('hidden'); btn.disabled = false; }
  const label = document.getElementById('androidInstallLabel');
  if (label) label.textContent = 'Install Rhēma';
}

function dismissInstallModalForever() {
  localStorage.setItem("installPromptDismissed", "true");
  hideInstallAppModal();
}

async function triggerAndroidInstall() {
  if (_installPlatform() === 'iphone') { _showInstallPane('iphone'); return; }
  const btn = document.getElementById('androidInstallBtn');
  const label = document.getElementById('androidInstallLabel');
  // The offer can arrive a moment after the page loads: wait briefly for it.
  if (!deferredInstallPrompt) {
    if (btn) btn.disabled = true;
    if (label) label.textContent = 'Getting it ready…';
    await new Promise(res => {
      const t = setTimeout(res, 1800);
      window.addEventListener('rhema:installable', () => { clearTimeout(t); res(); }, { once: true });
    });
    deferredInstallPrompt = deferredInstallPrompt || window.__rhemaInstallEvent;
    if (btn) btn.disabled = false;
    if (label) label.textContent = 'Install Rhēma';
  }
  if (!deferredInstallPrompt) {
    // No one-tap offer here (another browser, or Rhēma is already installed):
    // show the browser's own two steps instead.
    const lead = document.getElementById('androidInstallLead');
    if (lead) lead.textContent = /SamsungBrowser/.test(navigator.userAgent)
      ? 'Samsung Internet adds apps from its menu (☰ at the bottom):'
      : 'Your browser adds apps from its menu. Already installed? Open Rhēma from your Home Screen.';
    document.getElementById('androidInstallSteps')?.classList.remove('hidden');
    btn?.classList.add('hidden');
    return;
  }
  const offer = deferredInstallPrompt;
  deferredInstallPrompt = null;   // each offer can be used once
  window.__rhemaInstallEvent = null;
  try {
    offer.prompt();
    const choice = await offer.userChoice;
    if (choice && choice.outcome === 'accepted') {
      try { localStorage.setItem('installPromptDismissed', 'true'); } catch (e) {}
      btn?.classList.add('hidden');
      document.getElementById('androidInstallDone')?.classList.remove('hidden');
      setTimeout(hideInstallAppModal, 4500);
    }
  } catch (e) {
    document.getElementById('androidInstallSteps')?.classList.remove('hidden');
    btn?.classList.add('hidden');
  }
}

function checkForAppUpdateModal() {
  const lastSeenVersion = localStorage.getItem("lastSeenAppVersion");

  if (lastSeenVersion !== APP_VERSION) {
    localStorage.setItem("hasUnreadUpdate", "true");
  }

  updateProfileAttention();
}

function hideUpdateModal() {
  const modal = document.getElementById("updateModal");
  if (!modal) return;

  modal.classList.remove("open");
  updateProfileAttention();
}

function closeUpdateModal(event) {
  if (event.target.id === "updateModal") {
    hideUpdateModal();
  }
}
