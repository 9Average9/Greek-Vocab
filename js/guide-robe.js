/* The guide's robe wears a profile color: yours everywhere in the app, a
   friend's on the trail. Each picture has a small mask of just his robe
   (assets/mascot/robe, made by scripts/build-guide-robes.py); the robe is
   painted once per color and kept. Pictures on the page are swapped by one
   watcher, so nothing that shows the guide needs to know about it. */

// How light the brown robe is in each picture, so its shading carries over.
const GUIDE_ROBES = {
  body: .293, cheer: .271, inspect: .301, lean: .287, ouch: .277, peek: .273, skeptic: .279, summon: .286, think: .282, thumbs: .26, wow: .283,
  'trail-cheer': .345, 'trail-crouch': .338, 'trail-jump': .326, 'trail-land': .334, 'nap-sleep': .306, 'nap-wake': .31, 'nap-drowse': .317, habit: .336, picker: .343
};
const GUIDE_GOLD = '#d4a93a';                                     // the color you have until you pick one
const GUIDE_PIC = 'img[src*="mascot/guide-"],img[src*="trail/guide-"],img[src*="habit-header"],img[src*="book-picker-hero"],img[src^="blob:"]';

function guideHex(c) { return /^#[0-9a-f]{6}$/i.test(c || '') ? c.toLowerCase() : GUIDE_GOLD; }
function guideColor() { return guideHex(typeof profileData === 'object' && profileData ? profileData.color : ''); }
function guideRobeKey(src) {
  const m = /(mascot|trail)\/guide-([a-z-]+)\.webp/.exec(src || '');
  const k = m ? (m[1] === 'trail' ? 'trail-' : '') + m[2] : /habit-header\.webp/.test(src) ? 'habit' : /book-picker-hero\.webp/.test(src) ? 'picker' : '';
  return GUIDE_ROBES[k] ? k : '';
}
const _robeFrom = {};                                             // the address the page uses, so nothing downloads twice
function guideRobeSrc(key) {
  return _robeFrom[key] || (key === 'habit' ? 'assets/icons/habit-header.webp' : key === 'picker' ? 'assets/reader/book-picker-hero.webp'
    : key.startsWith('trail-') ? `assets/trail/guide-${key.slice(6)}.webp?v=1` : `assets/mascot/guide-${key}.webp${key.startsWith('nap-') ? '?v=1' : ''}`);
}

/* ---------- painting ---------- */
function _robeHsl(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), a = Math.max(r, g, b), z = Math.min(r, g, b), l = (a + z) / 2, d = a - z;
  if (!d) return [0, 0, l];
  return [(a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6, d / (1 - Math.abs(2 * l - 1)), l];
}
// Every shade of a robe in this color, from its darkest fold to its brightest.
function _robeShades(hex, base) {
  const [h, s0, l0] = _robeHsl(hex), t = Math.min(.74, Math.max(.2, l0 * .94)), s = s0 * (s0 > .12 ? .95 : 1), out = new Uint8ClampedArray(256 * 3);
  const part = (p, q, x) => { x = (x + 1) % 1; return x < 1 / 6 ? p + (q - p) * 6 * x : x < .5 ? q : x < 2 / 3 ? p + (q - p) * (2 / 3 - x) * 6 : p; };
  for (let i = 0; i < 256; i++) {
    const l = i / 255, n = l < base ? t * l / base : Math.min(.93, t + (l - base) * .95), q = n < .5 ? n * (1 + s) : n + s - n * s, p = 2 * n - q;
    out[i * 3] = part(p, q, h + 1 / 3) * 255; out[i * 3 + 1] = part(p, q, h) * 255; out[i * 3 + 2] = part(p, q, h - 1 / 3) * 255;
  }
  return out;
}
const _robeParts = new Map();
function _robeLoad(key) {
  let p = _robeParts.get(key);
  if (!p) {
    const one = src => { const im = new Image(); im.src = src; return im.decode().then(() => im); };
    p = Promise.all([one(guideRobeSrc(key)), one(`assets/mascot/robe/${key}.webp?v=1`)]).then(([im, mask]) => {
      const w = im.naturalWidth, h = im.naturalHeight, cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      g.drawImage(mask, 0, 0, w, h);
      const m = g.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h);
      for (let i = 0; i < on.length; i++) on[i] = m[i * 4] < 6 ? 0 : m[i * 4];
      g.clearRect(0, 0, w, h); g.drawImage(im, 0, 0);
      return { w, h, on, pic: g.getImageData(0, 0, w, h) };
    });
    p.catch(() => _robeParts.delete(key));
    _robeParts.set(key, p);
  }
  return p;
}
// Paint one picture in this color onto a canvas.
async function guideRobePaint(cv, key, hex) {
  const { w, h, on, pic } = await _robeLoad(key);
  const to = _robeShades(guideHex(hex), GUIDE_ROBES[key]), g = cv.getContext('2d'), out = new ImageData(new Uint8ClampedArray(pic.data), w, h), d = out.data;
  for (let i = 0, j = 0; i < on.length; i++, j += 4) {
    if (!on[i]) continue;
    const k = on[i] / 255, r = d[j], gr = d[j + 1], b = d[j + 2], l = ((Math.max(r, gr, b) + Math.min(r, gr, b)) >> 1) * 3;
    d[j] = r + (to[l] - r) * k; d[j + 1] = gr + (to[l + 1] - gr) * k; d[j + 2] = b + (to[l + 2] - b) * k;
  }
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  g.putImageData(out, 0, 0);
}
const _robeDone = new Map(), _robeBusy = new Map();
let _robeLine = Promise.resolve();
// The picture in this color, as an address an <img> can show. One at a time,
// with room for a tap in between.
function guideRobe(key, hex) {
  const id = key + guideHex(hex);
  if (_robeDone.has(id)) return Promise.resolve(_robeDone.get(id));
  let p = _robeBusy.get(id);
  if (!p) {
    p = _robeLine.then(async () => {
      const cv = document.createElement('canvas');
      await guideRobePaint(cv, key, hex);
      const blob = await new Promise(r => cv.toBlob(r, key === 'picker' ? 'image/jpeg' : 'image/webp', .92));   // JPEG can't be see-through: only for a picture with no clear parts
      if (key === 'habit' || key === 'picker') _robeParts.delete(key);   // large, and only ever needed once a color
      cv.width = cv.height = 0;
      const url = URL.createObjectURL(blob);
      _robeDone.set(id, url);
      return url;
    });
    _robeBusy.set(id, p);
    p.catch(() => {}).then(() => _robeBusy.delete(id));
    _robeLine = p.catch(() => {}).then(() => new Promise(r => setTimeout(r, 0)));
  }
  return p;
}

/* ---------- every guide on the page ---------- */
// data-robe on a picture: a friend's color, or "off" to leave him in brown.
function _robeDress(img) {
  const src = img.getAttribute('src') || '', was = img._robe;
  const key = src.startsWith('blob:') ? (was?.url === src ? was.key : '') : guideRobeKey(src);
  if (!key || img.dataset.robe === 'off') return;
  if (!src.startsWith('blob:')) _robeFrom[key] = src;
  const hex = guideHex(img.dataset.robe || guideColor()), url = _robeDone.get(key + hex);
  if (url === src) return;
  const wear = u => { img._robe = { key, url: u }; img.src = u; };
  if (url) { wear(url); return; }
  guideRobe(key, hex).then(u => { if (img.getAttribute('src') === src && guideHex(img.dataset.robe || guideColor()) === hex) wear(u); }, () => {});
}
function _robeAll(root) { root.querySelectorAll(GUIDE_PIC).forEach(_robeDress); }
function guideRobeStart() {
  if (typeof MutationObserver === 'undefined' || !document.querySelectorAll || guideRobeStart.on) return;
  guideRobeStart.on = true;
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'attributes') { if (m.target.matches(GUIDE_PIC)) _robeDress(m.target); continue; }
      for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches(GUIDE_PIC)) _robeDress(n); else if (n.firstElementChild) _robeAll(n); }
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'data-robe'] });
  document.querySelectorAll(GUIDE_PIC).forEach(i => { if (i.loading !== 'lazy') _robeDress(i); });
  setTimeout(guideRobeRefresh, 2500, true);                              // the ones out of sight, once the app has settled
}
let _robeNapFor = '';
// Your color changed (or the app just opened): dress every guide again.
function guideRobeRefresh(all) {
  const hex = guideColor();
  if (!guideRobeStart.on || (_robeNapFor === hex && !all)) return;
  _robeAll(document);
  if (_robeNapFor === hex) return;
  _robeNapFor = hex;
  // The napping guide in Rhēma is drawn from CSS.
  ['nap-sleep', 'nap-wake', 'nap-drowse'].forEach(k => guideRobe(k, hex).then(u => { if (guideColor() === hex) document.documentElement.style.setProperty(`--robe-${k}`, `url("${u}")`); }, () => { _robeNapFor = ''; }));
}
