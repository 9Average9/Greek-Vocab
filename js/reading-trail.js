/* Reading plan trail: a plan drawn as a road through painted lands
   (assets/trail). Each reading is a stone on a bend of the road; the guide
   stands on the one that's next and hops on when it's done. The Today screen
   shows the days around you, the whole trail shows the plan from start to
   finish. js/reading-plan.js owns the plans and dates; this only draws them. */

const RPT_W = 942, RPT_H = 1672;   // size of a painted land
const RPT_SEAM = 150;              // rows where one land blends into the next
const RPT_LANDS = {
  law: { name: "The Law", short: "Law", tone: "#e0ab57", bar: "#e2a548" },
  history: { name: "History", short: "History", tone: "#8f9c38", bar: "#7fa83c" },
  poetry: { name: "Poetry", short: "Poetry", tone: "#6f8f3a", bar: "#a98fd0" },
  major: { name: "Major Prophets", short: "Major Prophets", tone: "#c98a55", bar: "#e08f68" },
  minor: { name: "Minor Prophets", short: "Minor Prophets", tone: "#d79a45", bar: "#dcae3c" },
  gospels: { name: "The Gospels", short: "Gospels", tone: "#9db36a", bar: "#4fa9cf" },
  acts: { name: "Acts & Paul’s Letters", short: "Acts & Paul", tone: "#a5b56e", bar: "#39b3ab" },
  revelation: { name: "Hebrews – Revelation", short: "Revelation", tone: "#c4ab7c", bar: "#3a6fb4" },
  summit: { name: "The summit", short: "Summit", tone: "#d9dcf0", bar: "#9db4e8" }
};
const RPT_GUIDE = { crouch: [235, 301], jump: [232, 315], land: [238, 306], cheer: [263, 347] };
const RPT_SHORT = {
  LEV: "Lev", DEU: "Deut", "1SA": "1 Sam", "2SA": "2 Sam", "1CH": "1 Chr", "2CH": "2 Chr", NEH: "Neh", PSA: "Ps", PRO: "Prov", ECC: "Eccl", SNG: "Song",
  JER: "Jer", LAM: "Lam", EZK: "Ezek", OBA: "Obad", HAB: "Hab", ZEP: "Zeph", ZEC: "Zech", MAT: "Matt", "1CO": "1 Cor", "2CO": "2 Cor", GAL: "Gal", EPH: "Eph",
  PHP: "Phil", COL: "Col", "1TH": "1 Thess", "2TH": "2 Thess", PHM: "Phlm", HEB: "Heb", REV: "Rev"
};
function _rptSrc(name) { return `assets/trail/${name}.webp?v=1`; }
function _rptLandOf(code) {
  const i = RP_CANON_INDEX[code];
  return i < 5 ? "law" : i < 17 ? "history" : i < 22 ? "poetry" : i < 27 ? "major" : i < 39 ? "minor" : i < 43 ? "gospels" : i < 57 ? "acts" : "revelation";
}
function _rptNight() { return !!(document.body?.classList.contains('dark') || document.documentElement.classList.contains('is-dark')); }
function _rptStill() { return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; }
const _rptSmooth = t => t * t * (3 - 2 * t);
const _rptEase = {
  io: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  out: t => 1 - Math.pow(1 - t, 3)
};
const _rptSeg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

/* ---------- pictures ---------- */
const _rptImgs = new Map();
function _rptImg(name) {
  let p = _rptImgs.get(name);
  if (!p) {
    const im = new Image();
    im.src = _rptSrc(name);
    p = im.decode().then(() => im, e => { _rptImgs.delete(name); throw e; });
    _rptImgs.set(name, p);
  }
  return p;
}

/* ---------- the road ---------- */
// Middle and half width of the road on row y of a land.
function _rptRoad(tile, y) {
  const R = RPT_ROADS[tile.land], i = Math.max(0, Math.min(R.c.length - 1.001, y / 8)), k = Math.floor(i), f = i - k;
  const c = R.c[k] * (1 - f) + R.c[k + 1] * f;
  return [tile.flip ? RPT_W - c : c, R.w[k] * (1 - f) + R.w[k + 1] * f];
}
/* Which part of which picture goes where. `stones` each have a land; stones in
   a row with the same land share its pictures (six bends each, every other one
   mirrored). The road always swings left, right, left…, so a picture can be cut
   after any bend and the next one joined on there. Rows count down the page;
   the plan starts at the bottom. opts.lead: empty bends before the first stone,
   opts.pad: before each new land; opts.tall: the whole last climb. */
function _rptLayout(stones, opts = {}) {
  const runs = [];
  stones.forEach((s, i) => {
    const r = runs[runs.length - 1];
    if (r && r.land === s.land && r.leg === s.leg) r.to = i; else runs.push({ land: s.land, leg: s.leg, from: i, to: i });
  });
  const tiles = [];
  let left = true;                 // the side the next bend swings to
  const add = (land, need, slotOf, run, count) => {
    let flip = null;
    for (let at = 0; at < need;) {
      const b = RPT_ROADS[land].b;
      const evenLeft = land !== "summit";   // unmirrored, bend 0 of a land swings left (the summit's: right)
      let f = 0;
      if (flip === null) flip = left !== evenLeft;
      else { flip = !flip; if ((evenLeft !== flip) !== left) f = 1; }
      const n = Math.min(need - at, count - f), t = f + n - 1;
      const tile = { land, flip, f, t, run, slots: [] };
      tile.yB = !tiles.length ? RPT_H : f === 0 ? RPT_H - RPT_SEAM / 2 : (b[f - 1] + b[f]) / 2;
      tile.yT = t >= 5 ? RPT_SEAM / 2 : (b[t] + b[t + 1]) / 2;
      for (let k = 0; k < n; k++) tile.slots.push([slotOf(at + k), b[f + k]]);
      tiles.push(tile);
      at += n;
      if (n % 2) left = !left;
    }
  };
  runs.forEach((r, ri) => {
    const blank = ri ? opts.pad || 0 : opts.lead || 0;
    const m = r.to - r.from + 1;
    add(r.land, blank + m, k => k < blank ? -1 : r.from + k - blank, ri, 6);
  });
  // The summit: its road starts to the right, so it is mirrored to fit.
  const f = opts.tall ? 0 : 2, sb = RPT_ROADS.summit.b;
  const top = { land: "summit", flip: left, f, t: 3, run: -1, slots: [], yT: 0 };
  top.yB = f ? (sb[f - 1] + sb[f]) / 2 : RPT_H - RPT_SEAM / 2;
  tiles.push(top);
  let h = 0;
  for (let i = tiles.length - 1; i >= 0; i--) { tiles[i].top = h; h += tiles[i].yB - tiles[i].yT; }
  const pos = [];
  tiles.forEach(t => t.slots.forEach(([s, y]) => { if (s >= 0) pos[s] = { x: _rptRoad(t, y)[0], y: t.top + y - t.yT }; }));
  pos[stones.length] = { x: _rptRoad(top, 470)[0], y: 474 };   // the flat top
  return { tiles, runs, pos, h };
}
// The road's middle at row y of the whole trail.
function _rptRoadX(L, y) {
  let lo = 0, hi = L.tiles.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (L.tiles[m].top <= y) hi = m; else lo = m + 1; }
  const t = L.tiles[lo], own = _rptRoad(t, y - t.top + t.yT)[0], half = RPT_SEAM / 2;
  const join = (A, B, s) => {      // A below, B above
    const u = _rptSmooth(s / RPT_SEAM);
    return _rptRoad(B, B.yB - half + s)[0] * (1 - u) + _rptRoad(A, A.yT - half + s)[0] * u;
  };
  const up = L.tiles[lo + 1], down = L.tiles[lo - 1];
  if (up && y - t.top < half) return join(t, up, y - t.top + half);
  if (down && down.top - y < half) return join(down, t, y - down.top + half);
  return own;
}
// Points along the road from row a up to row b, with the distance walked.
function _rptWalk(L, a, b) {
  const out = [];
  let d = 0, px, py;
  for (let i = 0, n = Math.max(2, Math.ceil((a - b) / 5)); i <= n; i++) {
    const y = a + (b - a) * i / n, x = _rptRoadX(L, y);
    if (i) d += Math.hypot(x - px, y - py);
    out.push({ x, y, d }); px = x; py = y;
  }
  return out;
}
function _rptAlong(walk, d) {
  let i = 1;
  while (i < walk.length - 1 && walk[i].d < d) i++;
  const a = walk[i - 1], b = walk[i], f = b.d > a.d ? Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d))) : 0;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, a: Math.atan2(b.y - a.y, b.x - a.x) };
}

/* Two lands blend over RPT_SEAM rows. On each row both pictures are nudged
   sideways near the road so their roads run exactly together. */
const _rptSeamCache = new Map();
function _rptSeam(A, B, night) {
  const key = [A.land, A.flip, A.t, B.land, B.flip, B.f, night].join();
  let p = _rptSeamCache.get(key);
  if (!p) {
    p = Promise.all([_rptImg(A.land), _rptImg(B.land)]).then(([ia, ib]) => {
      const N = RPT_SEAM, half = N / 2;
      const rows = (img, t, y) => {
        const c = document.createElement('canvas'); c.width = RPT_W; c.height = N;
        const g = c.getContext('2d', { willReadFrequently: true });
        if (t.flip) { g.translate(RPT_W, 0); g.scale(-1, 1); }
        g.drawImage(img, 0, y, RPT_W, N, 0, 0, RPT_W, N);
        return g.getImageData(0, 0, RPT_W, N).data;
      };
      const ya = Math.round(A.yT - half), yb = Math.round(B.yB - half);
      const da = rows(ia, A, ya), db = rows(ib, B, yb);
      const out = document.createElement('canvas'); out.width = RPT_W; out.height = N;
      const g = out.getContext('2d'), im = g.createImageData(RPT_W, N), o = im.data;
      const pick = (c, w, ct, wt, x) => {
        const d = x - ct, m = Math.abs(d), s = d < 0 ? -1 : 1;
        const e = 1 - _rptSmooth(Math.max(0, Math.min(1, (m - wt) / 230)));
        const src = x * (1 - e) + (c + s * (m <= wt ? m * w / wt : w + m - wt)) * e;
        return Math.max(0, Math.min(RPT_W - 1.001, src));
      };
      for (let s = 0; s < N; s++) {
        const u = _rptSmooth((s + .5) / N), [ca, wa] = _rptRoad(A, ya + s), [cb, wb] = _rptRoad(B, yb + s);
        const ct = cb * (1 - u) + ca * u, wt = wb * (1 - u) + wa * u, row = s * RPT_W;
        for (let x = 0; x < RPT_W; x++) {
          const xa = pick(ca, wa, ct, wt, x), xb = pick(cb, wb, ct, wt, x);
          const ka = xa | 0, fa = xa - ka, kb = xb | 0, fb = xb - kb, i = (row + x) * 4, pa = (row + ka) * 4, pb = (row + kb) * 4;
          for (let c = 0; c < 3; c++) {
            o[i + c] = (db[pb + c] * (1 - fb) + db[pb + 4 + c] * fb) * (1 - u) + (da[pa + c] * (1 - fa) + da[pa + 4 + c] * fa) * u;
          }
          o[i + 3] = 255;
        }
      }
      g.putImageData(im, 0, 0);
      return out;
    });
    p.catch(() => _rptSeamCache.delete(key));
    _rptSeamCache.set(key, p);
    if (_rptSeamCache.size > 24) _rptSeamCache.delete(_rptSeamCache.keys().next().value);
  }
  return p;
}

/* ---------- drawing a trail ----------
   Only the lands near the screen are on the page (see show()). `ground` holds
   the pictures and footprints, `front` the stones and labels. */
class RptTrail {
  constructor(ground, front, stones, cur, o) {
    Object.assign(this, { ground, front, stones, cur, o, z: o.width / RPT_W, on: new Map(), night: _rptNight() });
    this.L = _rptLayout(stones, o);
    this.h = this.L.h * this.z;
    this.u = o.unit;                                     // phone-size unit: 1 on a 393px screen
    ground.replaceChildren(); front.replaceChildren();
  }
  at(i) { const p = this.L.pos[i]; return { x: p.x * this.z, y: p.y * this.z }; }
  // Put the lands between two heights on the page and take the others off.
  show(y0, y1) {
    this.L.tiles.forEach((t, i) => {
      const top = t.top * this.z, bottom = top + (t.yB - t.yT) * this.z;
      const want = bottom > y0 && top < y1, has = this.on.get(i);
      if (want && !has) this.on.set(i, this._tile(t, i));
      else if (!want && has) { has.forEach(e => e.remove()); this.on.delete(i); }
    });
  }
  // Stones and footprints again, after the place on the trail changed.
  setCur(cur) {
    this.cur = cur;
    for (const [i, els] of this.on) {
      els.filter(e => e._stop).forEach(e => e.remove());
      this.on.set(i, [...els.filter(e => !e._stop), ...this._stops(this.L.tiles[i], i)]);
    }
  }
  _tile(t, i) {
    const z = this.z, top = Math.round(t.top * z), bottom = Math.round((t.top + t.yB - t.yT) * z);
    const d = document.createElement('div');
    d.className = 'rpt-tile';
    d.style.cssText = `top:${top}px;height:${bottom - top}px;background:${RPT_LANDS[t.land].tone}`;
    const im = document.createElement('img');
    im.alt = ''; im.decoding = 'async';
    im.style.cssText = `width:${RPT_W * z}px;height:${RPT_H * z}px;top:${-t.yT * z}px;${t.flip ? 'transform:scaleX(-1);' : ''}`;
    im.onload = () => im.classList.add('in');
    im.src = _rptSrc(t.land);
    if (im.complete) im.classList.add('in');
    d.append(im);
    this.ground.append(d);
    const els = [d], up = this.L.tiles[i + 1];
    if (up) {
      const c = document.createElement('canvas');
      c.className = 'rpt-seam';
      c.width = RPT_W; c.height = RPT_SEAM;
      c.style.cssText = `top:${(t.top - RPT_SEAM / 2) * z}px;width:${RPT_W * z}px;height:${RPT_SEAM * z}px`;
      this.ground.append(c);
      els.push(c);
      _rptSeam(t, up, this.night).then(s => { c.getContext('2d').drawImage(s, 0, 0); c.classList.add('in'); }).catch(() => {});
    }
    els.push(...this._stops(t, i));
    return els;
  }
  _stops(t, i) {
    const out = [], add = (host, el) => { el._stop = true; host.append(el); out.push(el); };
    const here = this.L.pos[this.cur];
    const a = t.top + t.yB - t.yT, b = Math.max(t.top, here.y);
    if (a > b) add(this.ground, this.prints(a, b));
    if (this.o.extra) { const e = this.o.extra(this, t, i); if (e) add(this.front, e); }
    t.slots.forEach(([s]) => { if (s >= 0) add(this.front, this._stop(s)); });
    return out;
  }
  _stop(i) {
    const s = this.stones[i], p = this.at(i), w = this.o.stone * this.u * (i === this.cur ? this.o.big || 1 : 1);
    const left = p.x < RPT_W * this.z / 2, gap = w / 2 + 10 * this.u;
    const state = i < this.cur ? 'done' : i === this.cur ? 'now' : 'todo';
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `rpt-stop is-${state} ${left ? 'at-left' : 'at-right'}`;
    el.dataset.i = i;
    el.style.cssText = `left:${p.x}px;top:${p.y}px;--w:${w}px`;
    const l = this.o.label(s, i, state);
    const room = (left ? this.o.right - p.x : p.x - this.o.left) - gap - 8;
    el.innerHTML = `<span class="rpt-shade"></span><span class="rpt-glow"></span>` +
      `<img class="rpt-s0" src="${_rptSrc('stone')}" alt=""><img class="rpt-s1" src="${_rptSrc('gold')}" alt=""><img class="rpt-s2" src="${_rptSrc('done')}" alt="">` +
      (l ? `<span class="rpt-tag${l.hide ? ' off' : ''}${l.cls ? ' ' + l.cls : ''}" style="${left ? 'left' : 'right'}:calc(50% + ${gap}px);max-width:${Math.max(90, room)}px">${l.html}</span>` : '');
    el.setAttribute('aria-label', `${s.title}${s.when ? `, ${s.when}` : ''}${state === 'done' ? ', done' : state === 'now' ? ', next' : ''}`);
    el.onclick = () => this.o.tap?.(s, i, state);
    return el;
  }
  // Footprints from row a up to row b.
  prints(a, b, hidden) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), z = this.z, step = 21, k = 2 * z * .95;
    svg.setAttribute('class', 'rpt-prints');
    svg.setAttribute('width', 10); svg.setAttribute('height', 10);
    const walk = _rptWalk(this.L, a, b), end = walk[walk.length - 1].d;
    let s = '';
    for (let i = 0; i * step < end; i++) {
      const p = _rptAlong(walk, i * step + 6), q = i % 2 ? 1 : -1;
      s += `<g data-y="${p.y.toFixed(1)}" transform="translate(${((p.x - Math.sin(p.a) * 9 * q) * z).toFixed(1)} ${((p.y + Math.cos(p.a) * 7 * q) * z).toFixed(1)}) rotate(${(p.a * 57.3).toFixed()})"${hidden ? ' opacity="0"' : ''}>` +
        `<ellipse cx=".5" cy=".9" rx="${(4.4 * k).toFixed(2)}" ry="${(2.5 * k).toFixed(2)}" fill="#fff3d6" opacity=".7"/><ellipse rx="${(4.2 * k).toFixed(2)}" ry="${(2.3 * k).toFixed(2)}" fill="#8a5a2b" opacity=".62"/></g>`;
    }
    svg.innerHTML = s;
    return svg;
  }
  stopEl(i) { return this.front.querySelector(`.rpt-stop[data-i="${i}"]`); }
}

/* ---------- the guide and the flag ---------- */
function _rptGuideHtml(h) {
  const k = h / RPT_GUIDE.cheer[1];
  return `<span class="rpt-gshade"></span><span class="rpt-gfig">${Object.entries(RPT_GUIDE).map(([p, [w, ph]]) =>
    `<img class="p-${p}" src="${_rptSrc('guide-' + p)}" alt="" style="width:${w * k}px;height:${ph * k}px;margin-left:${-w * k / 2}px">`).join('')}</span>`;
}
// Every flag on screen waves (drawn in thin slices) while the page is showing.
const _rptFlags = new Set();
let _rptFlagTimer = 0;
function _rptWave(cv) {
  _rptImg('flag').then(img => {
    cv._img = img;
    cv.width = 180; cv.height = 212;
    _rptDrawFlag(cv, 0);
    if (_rptStill()) return;
    _rptFlags.add(cv);
    if (!_rptFlagTimer) _rptFlagTimer = setInterval(() => {
      for (const c of _rptFlags) {
        if (!c.isConnected) { _rptFlags.delete(c); continue; }
        if (!document.hidden && c.offsetParent) _rptDrawFlag(c, performance.now() / 1000);
      }
      if (!_rptFlags.size) { clearInterval(_rptFlagTimer); _rptFlagTimer = 0; }
    }, 50);
  }).catch(() => {});
}
function _rptDrawFlag(cv, t) {
  const g = cv.getContext('2d'), k = cv.width / 300, H = cv._img.naturalHeight;
  g.clearRect(0, 0, cv.width, cv.height);
  for (let x = 0; x < 300; x += 2) {
    const a = Math.max(0, (x - 33) / 267);
    g.drawImage(cv._img, x, 0, 2, H, x * k, (17 + (x < 33 ? 0 : Math.sin(t * 3.4 - a * 5) * 14 * a)) * k, 2 * k + .6, H * k);
  }
}
// Little stars bursting out from a point.
function _rptBurst(cv, x, y, n, reach) {
  const dpr = Math.min(3, window.devicePixelRatio || 1), w = cv.offsetWidth, h = cv.offsetHeight, t0 = performance.now(), g = cv.getContext('2d');
  cv.width = w * dpr; cv.height = h * dpr;
  const run = cv._run = {};
  const star = (px, py, r, c, o) => {
    g.globalAlpha = Math.max(0, o); g.fillStyle = c; g.beginPath(); g.moveTo(px, py - r);
    for (const [ax, ay] of [[r, 0], [0, r], [-r, 0], [0, -r]]) g.quadraticCurveTo(px, py, px + ax, py + ay);
    g.fill();
  };
  const frame = now => {
    if (cv._run !== run || !cv.isConnected) return;
    const k = (now - t0) / 1100;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    if (k >= 1) return;
    const e = _rptEase.out(Math.max(0, k));
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + i % 3 * .21, v = reach * (.7 + (i * 41 % 74) / 110);
      star(x + Math.cos(a) * v * e, y + Math.sin(a) * v * .85 * e + reach * .7 * k * k, (i % 3 ? 6 : 10) * (1 - k * .7), ['#ffd451', '#fff7dc', '#6fa2ff'][i % 3], 1 - k * k);
    }
    g.globalAlpha = 1;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* ---------- a plan as stones ---------- */
// One day's reading, short enough for a label.
function _rptShortRef(items, mixed) {
  const parts = _rpParts(items);
  if (parts.length <= 1) return parts.length ? _rpPartLabel(parts[0]) : "";
  if (mixed) return `${_rpPartLabel(parts[0])} +${parts.length - 1} more`;
  const a = parts[0], b = parts[parts.length - 1];
  const at = (p, ch, v) => `${RPT_SHORT[p.code] || p.name} ${ch}${v ? `:${v}` : ""}`;
  return `${at(a, a.first, a.v1)} – ${at(b, b.last, b.v2)}`;
}
function _rptDate(key, long) {
  return _rpStartOfDay(key + "T00:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", ...(long ? { year: "numeric" } : {}) });
}
// "Today", "Tomorrow", "Wednesday" within the week, else "Mar 29".
function _rptDayLabel(key) {
  const n = _rpDayDiff(_rpTodayKeyLocal(), key);
  return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : Math.abs(n) < 7 ? _rpWeekday(key) : _rptDate(key);
}
function _rptMixed(plan) { return plan.order === "fresh" || plan.order === "balanced"; }
// Every reading of the plan in order. A day you read ahead on is one row in the
// schedule but one stone for each reading.
function _rptDays(plan, st) {
  const mixed = _rptMixed(plan), out = [];
  _rpScheduleRows(plan, st).forEach(r => {
    const h = r.done && (plan.history || []).find(x => x.date === r.date && x.start === r.start);
    const cuts = [r.start, ...(h?.cuts || []).filter(c => c > r.start && c < r.end), r.end];
    for (let i = 0; i < cuts.length - 1; i++) out.push({ date: r.date, start: cuts[i], end: cuts[i + 1], done: r.done });
  });
  out.forEach(s => { s.items = st.flat.slice(s.start, s.end); s.code = s.items[0]?.code || "GEN"; s.title = _rptShortRef(s.items, mixed); s.when = _rptDayLabel(s.date); });
  return out;
}
// The land each stone is in: its book's. Mixed plans jump between books every
// day, so they pass through their lands in order instead, evenly spread.
function _rptSetLands(plan, st, stones) {
  if (_rptMixed(plan)) {
    const lands = Object.keys(RPT_LANDS).filter(l => st.flat.some(it => _rptLandOf(it.code) === l));
    const n = Math.min(lands.length, stones.length);
    stones.forEach((s, i) => { s.leg = Math.floor(i * n / stones.length); s.land = lands[s.leg]; });
    return stones;
  }
  let leg = 0;
  stones.forEach((s, i) => {
    s.land = _rptLandOf(s.code);
    if (i && stones[i - 1].land !== s.land) leg++;
    s.leg = leg;
  });
  // A single stone between two longer stretches stays in the land around it.
  if (plan.order === "chronological") {
    const n = {};
    stones.forEach(s => { n[s.leg] = (n[s.leg] || 0) + 1; });
    for (let i = 1; i < stones.length - 1; i++) if (n[stones[i].leg] === 1 && stones[i - 1].land === stones[i + 1].land) { stones[i].land = stones[i - 1].land; }
    leg = 0;
    stones.forEach((s, i) => { if (i && stones[i - 1].land !== s.land) leg++; s.leg = leg; });
  }
  return stones;
}
// The whole trail's stones: a day each for about a month, then a book each,
// or a week (or month) each when there are only a few books or a mix of them.
function _rptChunks(plan, st, days) {
  const weeks = days.length / 7, mixed = _rptMixed(plan);
  const books = st.flat.reduce((n, it, i) => n + (i && st.flat[i - 1].code === it.code ? 0 : 1), 0);
  const how = days.length <= 31 ? "days" : !mixed && (books >= 20 || books >= weeks / 2) ? "books" : weeks <= 60 ? "weeks" : "months";
  let out;
  if (how === "days") out = days.map(d => ({ ...d, sub: d.done ? `Done ${_rptDate(d.date)}` : _rptDate(d.date) }));
  else if (how === "books") {
    out = [];
    st.flat.forEach((it, i) => {
      const b = out[out.length - 1];
      if (b && b.code === it.code) b.end = i + 1; else out.push({ code: it.code, title: it.name, start: i, end: i + 1 });
    });
    const last = i => days.find(d => i >= d.start && i < d.end)?.date || days[days.length - 1].date;
    out.forEach(b => { b.done = b.end <= st.read; b.date = last(b.end - 1); b.sub = `${b.done ? "Done " : ""}${_rptDate(b.date)}`; });
  } else {
    const by = new Map();
    days.forEach((d, i) => { const k = how === "weeks" ? Math.floor(i / 7) : d.date.slice(0, 7); by.has(k) ? by.get(k).push(d) : by.set(k, [d]); });
    out = [...by.values()].map((ds, i) => {
      const a = ds[0], z = ds[ds.length - 1], items = st.flat.slice(a.start, z.end);
      const span = how === "months" ? _rpStartOfDay(a.date + "T00:00:00").toLocaleDateString(undefined, { month: "long", year: "numeric" }) : `Week ${i + 1}`;
      return { code: a.code, start: a.start, end: z.end, date: z.date, done: ds.every(d => d.done), title: mixed ? span : _rptShortRef(items), sub: mixed ? `${_rptDate(a.date)} – ${_rptDate(z.date)}` : `${span} · ${_rptDate(z.date)}` };
    });
  }
  out.forEach(s => { s.when = s.sub; });
  return { how, stones: _rptSetLands(plan, st, out) };
}
function _rptCur(stones) { const i = stones.findIndex(s => !s.done); return i < 0 ? stones.length : i; }

/* ---------- the Today screen's scene ---------- */
const RPT_SEEN_KEY = "rp_trail_seen_v1";
function _rptSeen(planId) { try { const s = JSON.parse(localStorage.getItem(RPT_SEEN_KEY) || "{}"); return s.id === planId ? s.i : null; } catch { return null; } }
function _rptSetSeen(planId, i) { try { localStorage.setItem(RPT_SEEN_KEY, JSON.stringify({ id: planId, i })); } catch {} }

let _rptScene = null;
// Draw (or refresh) the scene for this plan. When readings were finished since
// it was last shown, the guide hops up to where you are now.
function rptRenderScene(host, plan, st) {
  const W = host.clientWidth, H = host.clientHeight;
  if (!W || !H) return false;
  const days = _rptSetLands(plan, st, _rptDays(plan, st)), cur = _rptCur(days);
  const card = document.getElementById('rpTodayCard');
  const cardTop = card ? card.offsetTop : H * .66;
  const sig = JSON.stringify([plan.id, W, H, cardTop, cur, days.length, st.today, _rptNight(), days.slice(Math.max(0, cur - 3), cur + 4).map(d => [d.title, d.date])]);
  if (_rptScene?.sig === sig && _rptScene.host === host && host.querySelector('.rpt-actor')) return false;
  _rptScene?.stop?.();
  const seen = _rptSeen(plan.id);
  let from = seen === null || seen >= cur || seen > days.length ? cur : Math.max(seen, cur - 3);
  if (from < cur && _rptStill()) from = cur;
  _rptSetSeen(plan.id, cur);

  const u = Math.min(1.25, W / 393), width = W * 1.119;           // the land runs a little past the screen's edges
  host.classList.toggle('is-night', _rptNight());
  if (!host.querySelector('.rpt-sky')) {
    host.innerHTML = `<div class="rpt-far"><img class="rpt-sky" src="${_rptSrc('summit')}" alt=""><canvas class="rpt-flag"></canvas><div class="rpt-clouds rpt-cb"><img src="${_rptSrc('clouds')}" alt=""></div></div>
      <div class="rpt-ground"><div class="rpt-move"></div></div>
      <div class="rpt-clouds rpt-cf"><img src="${_rptSrc('clouds')}" alt=""></div>
      <div class="rpt-front"><div class="rpt-move"></div></div>
      <div class="rpt-actors"><div class="rpt-move"><div class="rpt-actor">${_rptGuideHtml(93 * u)}</div></div></div>
      <canvas class="rpt-fx"></canvas>`;
    _rptWave(host.querySelector('.rpt-flag'));
  }
  const top = document.querySelector('#rpTodayView .rpt-pills');
  const pills = top ? top.offsetTop : 74;
  const peak = pills + 84 * u;                                    // the far summit
  const horizon = peak + 52 * u;
  host.style.setProperty('--peak', `${peak}px`);
  host.style.setProperty('--hz', `${horizon}px`);
  host.style.setProperty('--u', u);
  const [ground, front, actors] = host.querySelectorAll('.rpt-move');
  const actor = host.querySelector('.rpt-actor'), fx = host.querySelector('.rpt-fx');
  const ox = (W - width) / 2;
  [ground, front, actors].forEach(e => { e.style.left = `${ox}px`; e.style.width = `${width}px`; });
  const finished = i => i >= days.length;
  const label = (d, i, state) => {
    const today = d.date === st.today;
    const k = state === 'done' ? (today ? "Done today" : _rptDayLabel(d.date)) : _rptDayLabel(d.date);
    return { html: `<i>${_rpEsc(k)}</i><b>${_rpEsc(d.title)}</b>`, cls: state === 'todo' ? 'up' : state === 'done' && today ? 'fresh' : '', hide: state === 'now' && d.date <= st.today };
  };
  const trail = new RptTrail(ground, front, days, from, { width, unit: u, stone: 67, lead: 4, left: -ox, right: W - ox, label, tap: d => rpViewPlan(plan.id, d.start) });
  const flag = document.createElement('canvas');                  // the finish, on the trail itself
  flag.className = 'rpt-flag rpt-goal';
  const goal = trail.at(days.length);
  flag.style.cssText = `left:${goal.x + 6 * u}px;top:${goal.y - 98 * u}px;width:${92 * u}px;height:${108 * u}px`;
  front.append(flag); _rptWave(flag);

  // Where the guide's stone sits: between the horizon and the card.
  const anchor = i => finished(i) ? Math.max(goal.y, pills + 146 * u) : Math.min(cardTop - 74 * u, horizon + (cardTop - horizon) * .56);
  const camOf = i => anchor(i) - trail.at(i).y;
  const spot = i => finished(i) ? { x: goal.x - 26 * u, y: goal.y + 12 * u } : trail.at(i);
  const cam = y => [ground, front, actors].forEach(e => { e.style.transform = `translate3d(0,${y}px,0)`; });
  const stand = (x, y, lift, flip, pose, sy, rot) => {
    actor.style.transform = `translate3d(${x}px,${y + 4 * u}px,0)`;
    actor.dataset.pose = pose;
    actor.firstElementChild.style.transform = `scale(${1 - lift / 130})`;
    actor.lastElementChild.style.transform = `translate3d(0,${-lift}px,0) scale(${(flip ? -1 : 1) * (2 - sy)},${sy}) rotate(${rot}deg)`;
  };
  const rest = i => {
    const p = spot(i);
    trail.setCur(i); host.classList.remove('is-hopping');
    actor.lastElementChild.style.transform = ''; actor.firstElementChild.style.transform = '';
    actor.style.transform = `translate3d(${p.x}px,${p.y + 4 * u}px,0)`; actor.dataset.pose = 'cheer';
    host.classList.toggle('at-goal', finished(i));
    cam(camOf(i));
  };
  const a = -camOf(cur), b = -camOf(from);
  trail.show(Math.min(a, b) - 60, Math.max(a, b) + H + 60);
  rest(from);
  const scene = _rptScene = { sig, host, trail, stop: null, done: Promise.resolve() };
  // Bring it in once the pictures it needs are ready, not piece by piece.
  const need = ['summit', 'clouds', 'stone', 'gold', 'done', 'guide-cheer', ...new Set(trail.L.tiles.filter((t, i) => trail.on.has(i)).map(t => t.land))];
  const ready = Promise.race([Promise.allSettled(need.map(_rptImg)), new Promise(r => setTimeout(r, 2500))]).then(() => host.classList.add('is-in'));
  // Have the next land ready before the road gets there (and offline).
  const ahead = days.slice(cur).find(d => d.land !== days[Math.min(cur, days.length - 1)].land);
  if (ahead) ready.then(() => { new Image().src = _rptSrc(ahead.land); });
  card?.classList.toggle('is-down', from < cur);
  if (from < cur) scene.done = ready.then(() => _rptScene === scene && _rptHop(scene, { host, trail, days, from, cur, u, H, fx, ox, spot, camOf, cam, stand, rest, finished }));
  return from < cur;
}

// The celebration and the walk: the finished stone turns blue, the guide
// cheers, then hops along the road to the next one. A tap skips to the end.
function _rptHop(scene, k) {
  const { host, trail, from, cur, u, fx, ox, spot, camOf, cam, stand, rest, finished } = k;
  const card = document.getElementById('rpTodayCard');
  const z = trail.z, legs = [];
  for (let i = from; i < cur; i++) {
    const a = trail.L.pos[i], b = trail.L.pos[i + 1], walk = _rptWalk(trail.L, a.y, b.y);
    legs.push({ i, walk, len: walk[walk.length - 1].d, to: spot(i + 1), hops: finished(i + 1) ? Math.max(3, Math.round(walk[walk.length - 1].d / 150)) : 3 });
  }
  const each = legs.length > 1 ? .42 : .68, START = .45, CHEER = START + 1.25;
  let at = CHEER;
  legs.forEach(l => { l.t0 = at; at += l.hops * each; l.t1 = at; });
  const END = at;
  host.classList.add('is-hopping');
  return new Promise(done => {
    let t0 = 0, over = false, raf = 0, burst = 0;
    const marked = new Set(), landed = new Set(), prints = new Map();
    const finish = () => {
      if (over) return;
      over = true; cancelAnimationFrame(raf); clearTimeout(guard);
      host.removeEventListener('click', finish, true);
      rest(cur);
      card?.classList.remove('is-down');
      scene.stop = null;
      done();
    };
    const guard = setTimeout(finish, END * 1000 + 4000);           // never leave the card hidden
    scene.stop = finish;
    host.addEventListener('click', finish, true);
    const turn = (i, cls) => trail.stopEl(i)?.classList.add(cls);
    const frame = now => {
      if (over) return;
      if (!host.isConnected) { finish(); return; }
      t0 = t0 || now;
      const t = (now - t0) / 1000;
      if (t >= END + .25) { finish(); return; }
      raf = requestAnimationFrame(frame);
      if (t > START && !marked.has(from)) { marked.add(from); turn(from, 'to-done'); const p = trail.at(from); _rptBurst(fx, p.x + ox, p.y + camOf(from) - 30 * u, 24, 100 * u); }
      const leg = legs.find(l => t < l.t1) || legs[legs.length - 1];
      if (t < CHEER) {
        const p = spot(from), c = t > START + .05 && t < CHEER - .12;
        cam(camOf(from));
        stand(p.x, p.y, c ? Math.abs(Math.sin((t - START - .05) * Math.PI * 1.8)) * 17 * u : 0, false, t > CHEER - .12 ? 'crouch' : 'cheer', 1, 0);
        return;
      }
      const h = _rptSeg(t, leg.t0, leg.t1) * leg.hops, n = Math.min(leg.hops - 1, Math.floor(h)), hf = h >= leg.hops ? 1 : h - n;
      const fly = _rptSeg(hf, .2, .8), way = (n + _rptEase.io(fly)) / leg.hops;
      const g = _rptAlong(leg.walk, leg.len * way);
      let x = g.x * z, y = g.y * z;
      if (finished(leg.i + 1)) { x += (leg.to.x - leg.walk[leg.walk.length - 1].x * z) * way; y += (leg.to.y - leg.walk[leg.walk.length - 1].y * z) * way; }
      const flip = leg.to.x < spot(leg.i).x - 1, squash = hf < .2 ? 1 - Math.sin(hf / .2 * Math.PI) * .07 : hf > .8 ? 1 - Math.sin((hf - .8) / .2 * Math.PI) * .08 : 1;
      stand(x, y, Math.sin(fly * Math.PI) * 40 * u, flip, hf < .2 ? 'crouch' : hf < .8 ? 'jump' : 'land', squash, Math.sin(fly * Math.PI * 2) * -5 * (flip ? -1 : 1));
      cam(camOf(leg.i) + (camOf(leg.i + 1) - camOf(leg.i)) * _rptEase.io(_rptSeg(t, leg.t0 + .08, leg.t1 + .2)));
      if (finished(leg.i + 1)) host.classList.toggle('at-goal', way > .35);
      if (!prints.has(leg.i)) { const s = trail.prints(leg.walk[0].y, leg.walk[leg.walk.length - 1].y, true); s._stop = true; trail.ground.append(s); prints.set(leg.i, [...s.children]); scene.prints = [...(scene.prints || []), s]; }
      prints.get(leg.i).forEach(e => { if (+e.dataset.y * z > y + 16 * u) e.setAttribute('opacity', 1); });
      if (legs.length > 1 && leg.i > from && !marked.has(leg.i)) { marked.add(leg.i); turn(leg.i, 'to-done'); }
      if (leg.i === cur - 1 && t > leg.t1 - .06 && !landed.has(leg.i)) {
        landed.add(leg.i);
        if (finished(cur)) { burst = setInterval(() => host.isConnected && _rptBurst(fx, (.2 + Math.random() * .6) * host.clientWidth, (.25 + Math.random() * .25) * k.H, 26, 120 * u), 700); setTimeout(() => clearInterval(burst), 3000); }
        else turn(cur, 'to-now');
      }
    };
    raf = requestAnimationFrame(frame);
  }).then(() => { (scene.prints || []).forEach(e => e.remove()); });
}
// Settles once the guide has finished moving (at once when it isn't).
function rptSettled() { return _rptScene?.done || Promise.resolve(); }

/* ---------- the whole trail ---------- */
let _rptWhole = null;
function openRpTrail(id) {
  const plan = id ? _rpNormalizePlan(rpGetPlan(id)) : rpActivePlan(), v = document.getElementById('rpTrailView');
  if (!plan || !v) return;
  closeRpPlanView();
  const st = _rpPlanStatus(plan), days = _rptDays(plan, st);
  if (!days.length) return;
  const { how, stones } = _rptChunks(plan, st, days), cur = _rptCur(stones), mixed = _rptMixed(plan);
  v.classList.remove('hidden');
  v.classList.toggle('is-night', _rptNight());
  v.innerHTML = `<div class="rpt-scroll"><div class="rpt-ground"></div><div class="rpt-front"></div></div>
    <div class="rpt-veil"></div>
    <header class="rpt-top"><button class="rpt-round" type="button" onclick="closeRpTrail()" aria-label="Back"><span class="material-symbols-outlined">arrow_back</span></button>
      <div class="rpt-title${(plan.name || "").length > 19 ? " long" : ""}"><strong>${_rpEsc(plan.name || "Reading plan")}</strong><small>${st.read.toLocaleString()} of ${st.total.toLocaleString()} ${_rpUnit(plan)} read</small></div>
      <button class="rpt-round" type="button" onclick="rpViewPlan('${plan.id}')" aria-label="Full schedule"><span class="material-symbols-outlined">calendar_month</span></button></header>
    <button class="rpt-round rpt-here" type="button" aria-label="Back to today"><span class="material-symbols-outlined">my_location</span></button>
    <nav class="rpt-rail" aria-label="Parts of the trail"></nav>`;
  const sc = v.querySelector('.rpt-scroll'), [ground, front] = [v.querySelector('.rpt-ground'), v.querySelector('.rpt-front')];
  const W = sc.clientWidth, H = sc.clientHeight, u = Math.min(1.25, W / 393);
  const label = (s, i, state) => ({ html: `<b>${_rpEsc(s.title)}</b><i>${_rpEsc(state === 'now' ? "You are here" : s.sub)}</i>`, cls: state === 'now' ? 'here' : state === 'done' ? 'fresh' : i === cur + 1 ? 'up' : '' });
  // The name of each land, where its road begins, with clouds drifting off the sides.
  const legOf = r => {
    const a = stones[r.from], b = stones[r.to], items = st.flat.slice(a.start, b.end);
    const first = days.find(d => d.end > a.start)?.date || a.date;
    return { name: mixed ? `Part ${r.leg + 1} of ${trail.L.runs.length}` : RPT_LANDS[r.land].name, dates: `${_rptDate(first)} – ${_rptDate(b.date)}`,
      books: mixed || how !== 'books' ? '' : `${r.to - r.from + 1} book${r.to > r.from ? 's' : ''} · `, n: items.length };
  };
  const extra = (tr, t, i) => {
    if (t.run >= 0 && tr.L.tiles[i - 1]?.run === t.run) return null;
    const el = document.createElement('div'), y = (t.top + t.yB - t.yT) * tr.z;
    if (t.run < 0) {
      const g = tr.at(stones.length);
      el.className = 'rpt-finish'; el.style.top = `${g.y}px`;
      el.innerHTML = `<canvas class="rpt-flag" style="left:${g.x + (cur >= stones.length ? 4 : -18) * u}px;top:${-98 * u}px;width:${92 * u}px;height:${108 * u}px"></canvas><span class="rpt-pill" style="top:${22 * u}px"><span class="material-symbols-outlined">flag</span>${st.done ? "Finished" : `Finish · ${_rpEsc(rpFmtDate(st.finish))}`}</span>`;
      _rptWave(el.firstElementChild);
      return el;
    }
    const l = legOf(tr.L.runs[t.run]);
    el.className = `rpt-leg${i ? '' : ' first'}`;
    el.style.top = `${i ? y - (tr.L.runs[t.run].from === tr.cur + 1 ? 93 : 66) * u : y - 140 * u}px`;
    el.innerHTML = `${i ? `<span class="rpt-bank"><img src="${_rptSrc('clouds')}" alt=""></span>` : ''}<span class="rpt-plate"><strong>${_rpEsc(l.name)}</strong><small>${l.books}${l.n.toLocaleString()} ${_rpUnit(plan)} · ${l.dates}</small></span>`;
    return el;
  };
  const trail = new RptTrail(ground, front, stones, cur, { width: W, unit: u, stone: 52, big: 1.19, lead: 2, pad: 1, tall: stones.length > 20, left: 0, right: W, label, extra, tap: s => rpViewPlan(plan.id, s.done ? s.start : Math.max(s.start, st.next?.start || 0)) });
  ground.style.height = front.style.height = `${trail.h}px`;
  sc.firstElementChild.style.height = `${trail.h}px`;
  const g = cur >= stones.length ? { x: trail.at(cur).x - 26 * u, y: trail.at(cur).y + 10 * u } : trail.at(cur);
  const actor = document.createElement('div');
  actor.className = 'rpt-actor'; actor.dataset.pose = 'cheer';
  actor.innerHTML = _rptGuideHtml(84 * u);
  actor.style.transform = `translate3d(${g.x}px,${g.y + 4 * u}px,0)`;
  const clampTop = y => Math.max(0, Math.min(trail.h - H, y));
  const home = clampTop(trail.at(cur).y - H * .56);
  const runs = trail.L.runs, rail = v.querySelector('.rpt-rail'), hereBtn = v.querySelector('.rpt-here'), veil = v.querySelector('.rpt-veil');
  // Where each land starts and ends on the trail.
  const spans = runs.map((r, ri) => {
    const ts = trail.L.tiles.filter(t => t.run === ri);
    return { top: ts[ts.length - 1].top * trail.z, bottom: (ts[0].top + ts[0].yB - ts[0].yT) * trail.z };
  });
  rail.innerHTML = runs.map((r, ri) => {
    const a = stones[r.from].start, b = stones[r.to].end, f = Math.max(0, Math.min(1, (st.read - a) / (b - a)));
    const name = mixed ? `Part ${ri + 1}` : RPT_LANDS[r.land].short;
    return `<button type="button" data-r="${ri}" aria-label="${_rpEsc(name)}, ${Math.round(f * 100)}% read"><span class="rpt-bar" style="--c:${RPT_LANDS[r.land].bar}"><i style="width:${f * 100}%"></i></span><span class="rpt-rname">${_rpEsc(runs.length === 1 ? `${name} · ${Math.round(f * 100)}%` : name)}</span></button>`;
  }).join('');
  const go = y => sc.scrollTo({ top: clampTop(y), behavior: _rptStill() ? 'auto' : 'smooth' });
  rail.querySelectorAll('button').forEach((b, ri) => { b.onclick = () => go(spans[ri].bottom - H * .78); });
  hereBtn.onclick = () => go(home);
  let on = -1, raf = 0;
  const sync = () => {
    raf = 0;
    const y = sc.scrollTop, mid = y + H * .55;
    trail.show(y - H * .8, y + H * 1.8);
    let r = spans.findIndex(s => mid >= s.top && mid < s.bottom);
    if (r < 0) r = mid < spans[spans.length - 1].top ? spans.length - 1 : 0;
    if (r !== on) { on = r; rail.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === r)); }
    hereBtn.classList.toggle('off', Math.abs(y - home) < H * .3);
    veil.style.opacity = Math.min(1, Math.max(0, (y - 40) / 180));
  };
  sc.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(sync); }, { passive: true });
  sc.scrollTop = home;
  sync();
  front.append(actor);
  _rptWhole = { id: plan.id };
  v.classList.remove('is-out');
  v.classList.add('is-in');
}
function closeRpTrail(now) {
  const v = document.getElementById('rpTrailView');
  _rptWhole = null;
  if (!v || v.classList.contains('hidden')) return;
  const end = () => { if (_rptWhole) return; v.classList.add('hidden'); v.classList.remove('is-in', 'is-out'); v.innerHTML = ''; };
  if (now || _rptStill()) { end(); return; }
  v.classList.add('is-out');
  setTimeout(end, 260);
}
// The screen changed size or turned: draw what's showing again.
let _rptSizeTimer = 0;
function _rptResized() {
  clearTimeout(_rptSizeTimer);
  _rptSizeTimer = setTimeout(() => {
    if (!document.getElementById('readingPlanPage')?.classList.contains('active')) return;
    if (_rptWhole) openRpTrail(_rptWhole.id);
    if (_rpTodayShowing()) rpRenderToday();
  }, 180);
}
