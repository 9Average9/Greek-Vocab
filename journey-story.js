/* =========================================================================
   JOURNEY STORY — the simple, one-stop-at-a-time journey map.

   One full-screen 3D map, the guide standing at the current stop, a trail that
   fills in behind him, and three labels at most (here, next, start). The page
   (app.js) draws the card and calls go(i) to move through the story.

   Looks: 'storybook' (parchment), 'lantern' (night, glowing trail) and 'toy'
   (bright, chunky, tall mountains). Names: 'ancient' or 'modern'.

   Public API (window.JourneyStory):
     mount(container, journey, opts) -> Promise
       opts: { pmtilesUrl, terrain, look, names,
               stops:[{point, bubble, by, overview}]  (story order; the trail
               follows it, revisits included),
               padding: () => ({ top, bottom }) }
     go(i, { animate })       -> move to story stop i
     setLook(look) / setNames(names)
     destroy()
========================================================================= */
(function () {
  'use strict';

  var LOOKS = {
    storybook: {
      bg: '#e9d7a8', earth: '#ecdcae', landcover: 0.25, water: '#5fb0c2',
      shadow: '#7a4f22', highlight: '#fff4d2', accent: '#9c6a33', hx: 0.75,
      ex: 1.9, pitch: 50, bearing: -6, pose: 'guide-thumbs',
      halo: { color: '#fff8ec', width: 9, opacity: 0.95 },
      done: { color: '#b5452b', width: 5, dash: [0.2, 1.8] },
      sea: { color: '#b5452b', width: 4, dash: [1.4, 1.4] },
      ahead: { color: '#b5452b', width: 3, opacity: 0.5, dash: [1, 2] }
    },
    lantern: {
      bg: '#20264a', earth: '#262c55', landcover: 0, water: '#0b1230',
      shadow: '#03050d', highlight: '#7783c2', accent: '#3c4580', hx: 0.85,
      ex: 2.0, pitch: 52, bearing: -6, pose: 'guide-wow', glow: true,
      halo: { color: '#ffb52e', width: 16, opacity: 0.55, blur: 10 },
      done: { color: '#fff3c4', width: 3.5 },
      sea: { color: '#fff3c4', width: 3, dash: [1.4, 1.4] },
      ahead: { color: '#ffd56b', width: 2.5, opacity: 0.35, dash: [1, 2] }
    },
    toy: {
      bg: '#c9e39a', earth: '#cfe6a2', landcover: 0.25, water: '#45c2ea',
      shadow: '#4f7a3a', highlight: '#fbffe6', accent: '#7ca85a', hx: 0.9,
      ex: 2.8, pitch: 54, bearing: -6, pose: 'guide-cheer',
      halo: { color: '#2bb3a3', width: 12, opacity: 0.95 },
      done: { color: '#ffffff', width: 6, dash: [1.2, 1] },
      sea: { color: '#ffffff', width: 5, dash: [0.6, 1.2] },
      ahead: { color: '#ffffff', width: 3, opacity: 0.55, dash: [1, 2] }
    }
  };
  // The guide pictures' heights (each is 300 wide), so his size is known
  // before the picture loads.
  var POSE_H = { 'guide-thumbs': 317, 'guide-wow': 276, 'guide-cheer': 261 };
  var LAYERS = ['js-halo', 'js-done-land', 'js-done-sea', 'js-ahead'];
  // Reference detail colors per look: shoreline, rivers, land borders.
  var REF = {
    storybook: { coast: '#3b7f92', river: '#4b9fb5', land: '#8d5b2a', focus: '#b5452b' },
    lantern: { coast: '#8796e0', river: '#6574c8', land: '#ffd56b', focus: '#ffd56b' },
    toy: { coast: '#1680ad', river: '#2aa9dc', land: '#3c7a35', focus: '#ff7a59' }
  };

  var st = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function reduced() {
    try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }
  function hasLL(p) { return p && typeof p.lat === 'number' && typeof p.lon === 'number'; }
  function ll(p) { return [p.lon, p.lat]; }

  // The base map restyled for a look: no roads, borders or labels — just land,
  // water and real elevation shading.
  function styleFor(look) {
    var L = LOOKS[look] || LOOKS.storybook;
    var t = Object.assign({}, st.opts.terrain || {}, { enabled: !!(st.opts.terrain && st.opts.terrain.enabled !== false), exaggeration: L.ex, pitch: L.pitch, bearing: L.bearing, hillshade: true });
    var style = window.BibleMap.buildStyle('ancient', st.opts.pmtilesUrl, t);
    style.layers.forEach(function (l) {
      var id = l.id || '';
      if (/^roads|^boundaries|^buildings|^landuse|^pois|^places|^physical/.test(id) || l.type === 'symbol') {
        l.layout = Object.assign({}, l.layout || {}, { visibility: 'none' });
        return;
      }
      if (id === 'background') l.paint = { 'background-color': L.bg };
      else if (id === 'earth') l.paint = { 'fill-color': L.earth };
      else if (id === 'landcover') l.paint = Object.assign({}, l.paint || {}, { 'fill-opacity': L.landcover });
      else if (/^water/.test(id) && l.type === 'fill') l.paint = { 'fill-color': L.water };
      else if (/^water/.test(id) && l.type === 'line') l.paint = Object.assign({}, l.paint || {}, { 'line-color': L.water });
      else if (l.type === 'hillshade') {
        l.paint = { 'hillshade-shadow-color': L.shadow, 'hillshade-highlight-color': L.highlight, 'hillshade-accent-color': L.accent, 'hillshade-exaggeration': L.hx, 'hillshade-illumination-direction': 315 };
      }
    });
    if (st.opts.reference) {
      var R = REF[look] || REF.storybook;
      var out = [];
      style.layers.forEach(function (l) {
        if (l.id === 'water_river') {
          l.minzoom = 5;
          l.paint = { 'line-color': R.river, 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.8, 8, 1.8, 11, 3.2] };
        }
        // Today's borders, shown with modern names.
        if (l.id === 'boundaries_country') {
          l.layout = Object.assign({}, l.layout || {}, { visibility: st.names === 'modern' ? 'visible' : 'none' });
          l.paint = { 'line-color': R.land, 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.8, 8, 1.6], 'line-opacity': 0.7, 'line-dasharray': [4, 2] };
        }
        out.push(l);
        // A crisp shoreline round every sea and lake.
        if (l.id === 'water') {
          out.push({ id: 'js-coast', type: 'line', source: l.source, 'source-layer': l['source-layer'], filter: l.filter,
            paint: { 'line-color': R.coast, 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.6, 7, 1.3, 11, 2] } });
        }
      });
      style.layers = out;
    }
    return style;
  }

  // The trail follows the story: a leg each time the story moves to a new
  // place (revisits and trips back included). A stop with by:'sea' was
  // reached by ship.
  function legsGeoJSON() {
    var stops = st.opts.stops, pts = st.pts, out = [];
    for (var k = 1; k < stops.length; k++) {
      var a = pts[stops[k - 1].point], b = pts[stops[k].point];
      if (stops[k].point === stops[k - 1].point || !hasLL(a) || !hasLL(b)) continue;
      out.push({ type: 'Feature', properties: { done: k <= st.i, sea: /sea|ship|boat/i.test(stops[k].by || '') },
        geometry: { type: 'LineString', coordinates: [ll(a), ll(b)] } });
    }
    return { type: 'FeatureCollection', features: out };
  }

  function addLayers() {
    var map = st.map, L = LOOKS[st.look] || LOOKS.storybook;
    if (!map.getSource('js-legs')) map.addSource('js-legs', { type: 'geojson', data: legsGeoJSON() });
    var line = function (id, filter, p) {
      if (map.getLayer(id)) map.removeLayer(id);
      var paint = { 'line-color': p.color, 'line-width': p.width, 'line-opacity': p.opacity == null ? 1 : p.opacity };
      if (p.dash) paint['line-dasharray'] = p.dash;
      if (p.blur) paint['line-blur'] = p.blur;
      map.addLayer({ id: id, type: 'line', source: 'js-legs', filter: filter, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: paint });
    };
    var ref = refData();
    if (ref && ref.regions && ref.regions.length && !map.getSource('js-lands')) {
      var R = REF[st.look] || REF.storybook;
      map.addSource('js-lands', { type: 'geojson', data: { type: 'FeatureCollection', features: ref.regions.map(function (r) {
        return { type: 'Feature', properties: { name: r.name }, geometry: { type: 'Polygon', coordinates: [r.ring] } };
      }) } });
      var focus = st.opts.focusLand || '';
      map.addLayer({ id: 'js-lands', type: 'line', source: 'js-lands', layout: { 'line-join': 'round' }, filter: ['!=', ['get', 'name'], focus],
        paint: { 'line-color': R.land, 'line-width': 1.4, 'line-opacity': 0.55, 'line-dasharray': [3, 2] } });
      // The land the reader asked about, picked out.
      if (focus) {
        map.addLayer({ id: 'js-focus-fill', type: 'fill', source: 'js-lands', filter: ['==', ['get', 'name'], focus],
          paint: { 'fill-color': R.focus, 'fill-opacity': 0.14 } });
        map.addLayer({ id: 'js-focus', type: 'line', source: 'js-lands', filter: ['==', ['get', 'name'], focus], layout: { 'line-join': 'round' },
          paint: { 'line-color': R.focus, 'line-width': 2.4, 'line-opacity': 0.9 } });
      }
    }
    if (ref && ref.rivers && Object.keys(ref.rivers).length && !map.getSource('js-rivers')) {
      var feats = [];
      Object.keys(ref.rivers).forEach(function (n) { feats.push({ type: 'Feature', properties: { name: n }, geometry: { type: 'MultiLineString', coordinates: ref.rivers[n] } }); });
      map.addSource('js-rivers', { type: 'geojson', data: { type: 'FeatureCollection', features: feats } });
      map.addLayer({ id: 'js-rivers', type: 'line', source: 'js-rivers', layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': (REF[st.look] || REF.storybook).river, 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 1, 7, 1.8, 10, 3] } });
    }
    line('js-ahead', ['==', ['get', 'done'], false], L.ahead);
    line('js-halo', ['==', ['get', 'done'], true], L.halo);
    line('js-done-land', ['all', ['==', ['get', 'done'], true], ['==', ['get', 'sea'], false]], L.done);
    line('js-done-sea', ['all', ['==', ['get', 'done'], true], ['==', ['get', 'sea'], true]], L.sea);
    applyNames();
  }

  // The reference names and outlines (given as a function, since the river
  // courses may arrive after the map has opened).
  function refData() {
    var r = st && st.opts.reference;
    return typeof r === 'function' ? r() : r;
  }
  // Ancient lands for Bible names; today's borders for modern names.
  function applyNames() {
    var map = st && st.map;
    if (!map || !st.opts.reference) return;
    var modern = st.names === 'modern';
    ['js-lands'].forEach(function (id) { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', modern ? 'none' : 'visible'); });
    if (map.getLayer('boundaries_country')) map.setLayoutProperty('boundaries_country', 'visibility', modern ? 'visible' : 'none');
  }

  function label(p) {
    if (!p) return '';
    var name = st.names === 'modern' ? (p.modern || p.ancient) : (p.ancient || p.modern);
    return String(name || '');
  }

  function clearMarkers() {
    (st.markers || []).forEach(function (m) { try { m.remove(); } catch (e) {} });
    st.markers = [];
  }
  function marker(el, at, anchor, offset) {
    var m = new maplibregl.Marker({ element: el, anchor: anchor || 'center', offset: offset || [0, 0] }).setLngLat(at).addTo(st.map);
    st.markers.push(m);
    return m;
  }
  function div(cls, html) { var d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; return d; }

  // Dots for every place, the three labels, little boats on sea legs.
  function drawMarkers() {
    clearMarkers();
    var pts = st.pts, stops = st.opts.stops, cur = st.curPoint;
    var stop = stops[st.i] || {};
    var visited = {};
    for (var v = 0; v <= st.i; v++) visited[stops[v].point] = true;
    var nextStop = stops.slice(st.i + 1).find(function (s) { return s.point !== cur && !s.overview; });
    var next = nextStop ? nextStop.point : -1;
    pts.forEach(function (p, i) {
      if (!hasLL(p) || i === cur) return;
      marker(div('jst-dot ' + (visited[i] ? 'is-done' : 'is-ahead'), '<b>' + (i + 1) + '</b>'), ll(p));
    });
    for (var k = 1; k < stops.length; k++) {
      var a = pts[stops[k - 1].point], b = pts[stops[k].point];
      if (stops[k].point !== stops[k - 1].point && hasLL(a) && hasLL(b) && /sea|ship|boat/i.test(stops[k].by || '')) {
        marker(div('jst-boat', '⛵'), [(a.lon + b.lon) / 2, (a.lat + b.lat) / 2]);
      }
    }
    var start = stops[0].point;
    // Labels sit beside their dots (the guide stands above his stop and his
    // name flag below it).
    // Labels point toward the middle of the frame, so they never run off an edge.
    var mid = st.frameCenter || (hasLL(pts[cur]) ? ll(pts[cur]) : [0, 0]);
    var side = function (i) { return pts[i].lon > mid[0] ? ['right', [-12, 0]] : ['left', [12, 0]]; };
    if (next >= 0 && hasLL(pts[next])) { var sn = side(next); marker(div('jst-mini', esc(label(pts[next])) + ' · <em>next</em>'), ll(pts[next]), sn[0], sn[1]); }
    if (cur !== start && next !== start && hasLL(pts[start])) { var ss = side(start); marker(div('jst-mini', esc(label(pts[start])) + ' · <em>start</em>'), ll(pts[start]), ss[0], ss[1]); }
    var here = pts[cur];
    if (hasLL(here)) {
      marker(div('jst-flag', esc(label(here))), ll(here), 'top', [0, 10]);
      var L = LOOKS[st.look] || LOOKS.storybook;
      var g = div('jst-guide',
        '<div class="jst-bubble">' + esc(stop.bubble || label(here) + '!') + '</div>' +
        '<img src="assets/mascot/' + L.pose + '.webp" alt="" decoding="async" width="300" height="' + (POSE_H[L.pose] || 300) + '">');
      st.guide = marker(g, ll(here), 'bottom', [0, 4]);
    }
  }

  // Names to find your way by: seas, rivers, mountains, the ancient lands and
  // the well-known towns around the stop. Only what fits is shown, most
  // important first, and never on top of the guide, the stops or each other.
  function clearRefs() {
    (st.refMarkers || []).forEach(function (m) { try { m.remove(); } catch (e) {} });
    st.refMarkers = [];
  }
  function drawRefs() {
    if (!st || !st.map) return;
    clearRefs();
    var ref = refData();
    if (!ref) return;
    var t0 = performance.now();
    var map = st.map, el = map.getContainer(), W = el.clientWidth, H = el.clientHeight;
    var pad = (st.opts.padding && st.opts.padding()) || { top: 0, bottom: 0 };
    var top = st.opts.refTop != null ? st.opts.refTop : Math.max(8, pad.top - 70), bottom = H - Math.max(8, pad.bottom - 30);
    var boxes = [];
    var hit = function (b) { return boxes.some(function (o) { return b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h; }); };
    // Keep clear of the guide, his flag and every stop.
    // (Worked out from where each marker stands, not where it is drawn: a
    // marker added a moment ago may not have moved into place yet.)
    st.markers.forEach(function (m) {
      var e = m.getElement(), w = e.offsetWidth, h = e.offsetHeight;
      // (The guide's bubble can be wider than he is, overhanging both sides.)
      for (var ci = 0; ci < e.children.length; ci++) w = Math.max(w, e.children[ci].offsetWidth);
      if (!w) return;
      var p = map.project(m.getLngLat()), o = m.getOffset(), a = m._anchor || 'center';
      var x = p.x + o.x - w / 2, y = p.y + o.y - h / 2;
      if (/^bottom/.test(a)) y = p.y + o.y - h; else if (/^top/.test(a)) y = p.y + o.y;
      if (/left$/.test(a) || a === 'left') x = p.x + o.x; else if (/right$/.test(a) || a === 'right') x = p.x + o.x - w;
      boxes.push({ x: x - 3, y: y - 3, w: w + 6, h: h + 6 });
    });
    if (st.locatorEl) {
      var lr = st.locatorEl.getBoundingClientRect(), cr = el.getBoundingClientRect();
      boxes.push({ x: lr.left - cr.left - 4, y: lr.top - cr.top - 4, w: lr.width + 8, h: lr.height + 8 });
    }
    var z = map.getZoom();
    var cands = [];
    var modern = st.names === 'modern';
    // Spots across the screen, for naming an area from anywhere inside it
    // (never out on the water).
    var grid = [];
    [0.2, 0.5, 0.8].forEach(function (fx) { [0.25, 0.5, 0.75].forEach(function (fy) {
      var px = [W * fx, top + (bottom - top) * fy];
      var wet = false;
      try { wet = map.queryRenderedFeatures(px, { layers: ['water'] }).length > 0; } catch (e) {}
      if (!wet) grid.push(map.unproject(px));
    }); });
    (ref.features || []).forEach(function (f) {
      if (z < (f.minZoom || 0)) return;
      if (f.ring) {
        var inside = grid.filter(function (g) { return inRing(g.lng, g.lat, f.ring); }).map(function (g) { return [g.lat, g.lng]; });
        f = Object.assign({}, f, { alts: (f.alts || []).concat(inside) });
      }
      cands.push({ f: f, rank: f.rank });
    });
    ((modern ? ref.modernPlaces : ref.places) || []).forEach(function (p) { if (z >= (p.minZoom || 0)) cands.push({ f: p, rank: p.rank }); });
    (modern ? [] : ref.regions || []).forEach(function (r) {
      if (r.cx == null || r.name === st.opts.focusLand) return;   // its flag already names it
      // The middle of the land, or failing that, spots part-way to its edges.
      var alts = [], bb = r.ring.reduce(function (b, q) { return [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])]; }, [1e9, 1e9, -1e9, -1e9]);
      [[0, -0.3], [0, 0.3], [-0.3, 0], [0.3, 0], [-0.25, -0.25], [0.25, 0.25], [-0.25, 0.25], [0.25, -0.25]].forEach(function (o) {
        var lon = r.cx + o[0] * (bb[2] - bb[0]), lat = r.cy + o[1] * (bb[3] - bb[1]);
        if (inRing(lon, lat, r.ring)) alts.push([lat, lon]);
      });
      // Close in, the land may fill the screen with its middle far away: any
      // spot on screen that lies inside it will do.
      grid.forEach(function (g) { if (inRing(g.lng, g.lat, r.ring)) alts.push([g.lat, g.lng]); });
      cands.push({ f: { name: r.name, kind: 'land', lat: r.cy, lon: r.cx, alts: alts }, rank: 3 });
    });
    // Only spots on or near the screen are tried, nearest the middle first
    // (a river is named on the stretch in view, a sea by the coast in view).
    var bb = map.getBounds(), padLon = (bb.getEast() - bb.getWest()) * 0.05, padLat = (bb.getNorth() - bb.getSouth()) * 0.05;
    var inView = function (s) { return s[1] > bb.getWest() - padLon && s[1] < bb.getEast() + padLon && s[0] > bb.getSouth() - padLat && s[0] < bb.getNorth() + padLat; };
    var mid = map.unproject([W / 2, (top + bottom) / 2]), cosLat = Math.cos(mid.lat * Math.PI / 180);
    var near = function (s) { var dx = (s[1] - mid.lng) * cosLat, dy = s[0] - mid.lat; return dx * dx + dy * dy; };
    // On a wide view, names along the way come before names far off to the
    // side of it (the land Paul walks through before a gulf he never sees).
    // (Measured on screen: a tilted map's bounds run off toward the horizon.)
    var route = st.pts.filter(hasLL).map(function (p) { var q = map.project([p.lon, p.lat]); return [q.x, q.y]; });
    var diag = Math.hypot(W, bottom - top);
    var offRoute = function (f) {
      if (!route.length || !diag) return 0;
      var best = Infinity;
      [[f.lat, f.lon]].concat(f.alts || []).forEach(function (s) {
        if (!inView(s)) return;
        var q = map.project([s[1], s[0]]), x = q.x, y = q.y;
        for (var i = 0; i < route.length; i++) {
          var a = route[i], b = route[i + 1] || a, dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
          var t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)) : 0;
          best = Math.min(best, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
        }
      });
      return best === Infinity ? 0 : best / diag;
    };
    cands = cands.filter(function (c) {
      var r = offRoute(c.f);
      // (A town far from the way is no help in finding it.)
      if (c.f.kind === 'town' && r > 0.22 && c.rank > 1) return false;
      c.rank += 6 * Math.max(0, Math.min(1, r) - 0.12);
      return true;
    });
    cands.sort(function (a, b) { return a.rank - b.rank; });
    var used = {};
    var shown = 0, towns = 0, max = st.opts.refMax || 14, maxTowns = st.opts.refTowns || 7;
    cands.forEach(function (c) {
      if (shown >= max) return;
      var f0 = c.f;
      if (f0.kind === 'town' && towns >= maxTowns) return;
      // A stop is named by its own flag, so a town on the route is skipped.
      if (f0.kind === 'town' && st.pts.some(function (p) { return hasLL(p) && Math.abs(p.lat - f0.lat) < 0.02 && Math.abs(p.lon - f0.lon) < 0.02; })) return;
      var spots = [[f0.lat, f0.lon]].concat(f0.alts || []).filter(inView);
      if (spots.length > 1) spots.sort(function (a, b) { return near(a) - near(b); });
      for (var si = 0; si < spots.length && si < 40; si++) if (tryAt(c, f0, spots[si][0], spots[si][1])) return;
    });
    st.refMs = performance.now() - t0;
    function tryAt(c, f0, lat, lon) {
      var f = { name: f0.name, modern: f0.modern, kind: f0.kind, lat: lat, lon: lon };
      var pt = map.project([f.lon, f.lat]);
      var kind = f.kind || 'town';
      var area = kind === 'sea' || kind === 'desert' || kind === 'land';
      // (A sea's or land's name may sit a little off its spot; a town's may not.)
      var slack = area ? 30 : 0;
      if (pt.x < 6 - slack || pt.x > W - 6 + slack || pt.y < top || pt.y > bottom) return false;
      var name = st.names === 'modern' && f.modern ? f.modern : f.name;
      if (used[name]) return false;
      var isDot = kind === 'town' || kind === 'city';
      var big = kind === 'sea' || kind === 'land' || kind === 'desert';
      var w = textWidth(name, kind) + (isDot || kind === 'mountain' ? 14 : 6), h = big ? 17 : 15;
      var b = isDot ? { x: pt.x - 5, y: pt.y - h / 2, w: w, h: h } : { x: pt.x - w / 2, y: pt.y - h / 2, w: w, h: h };
      // A sea's or land's name names the whole area, so it may slide a little
      // to fit on screen and clear its neighbors.
      var shift = 0, lift = 0;
      if (area) {
        var x0 = b.x, y0 = b.y, fit = false;
        var xs = [0, 30, -30, 60, -60], ys = [0, -10, 10, -20, 20];
        for (var xi = 0; xi < xs.length && !fit; xi++) {
          for (var yi = 0; yi < ys.length && !fit; yi++) {
            b.x = Math.max(4, Math.min(W - 4 - w, x0 + xs[xi]));
            b.y = y0 + ys[yi];
            if (b.y >= top - 4 && b.y + h <= bottom && !hit(b)) { fit = true; shift = b.x - x0; lift = ys[yi]; }
          }
        }
        if (!fit) return false;
      }
      c.left = false;
      if (b.x < 2 || b.x + b.w > W - 2 || hit(b)) {
        if (!isDot) return false;
        b = { x: pt.x - w + 5, y: pt.y - h / 2, w: w, h: h };          // try the other side
        if (b.x < 2 || hit(b)) return false;
        c.left = true;
      }
      boxes.push(b);
      var d = div('jst-ref jst-ref-' + kind + (c.left ? ' is-left' : ''),
        (kind === 'mountain' ? '<i>▲</i>' : isDot ? '<i></i>' : '') + '<span>' + esc(name) + '</span>');
      var m = new maplibregl.Marker({ element: d, anchor: isDot ? (c.left ? 'right' : 'left') : 'center', offset: isDot ? (c.left ? [5, 0] : [-5, 0]) : [shift, lift],
        // (Names stay clear even where a hill stands between them and the camera.)
        opacity: '1', opacityWhenCovered: '1' })
        .setLngLat([f.lon, f.lat]).addTo(map);
      st.refMarkers.push(m);
      used[name] = true;
      shown++;
      if (kind === 'town') towns++;
      return true;
    }
  }
  // The locator: a small picture of the whole Bible world in a corner, with
  // the part the map shows framed on it, and a distance scale.
  // Two pictures: the east (Greece to Persia) and the west (Italy to Asia Minor).
  var LOCATORS = {
    east: { bounds: [22, 23.634, 50, 40.752] },
    west: { bounds: [8, 29.883, 36, 45.844] }
  };
  var LOCATOR = { w: 330, h: 240 };
  function drawLocator() {
    if (!st || !st.map || !st.opts.locator) return;
    var map = st.map, el = map.getContainer(), W = el.clientWidth, H = el.clientHeight;
    var o = st.opts.locator, pad = (st.opts.padding && st.opts.padding()) || { top: 0, bottom: 0 };
    var box = st.locatorEl;
    if (!box) {
      box = st.locatorEl = div('jst-locator');
      box.innerHTML = '<div class="jst-loc-map"><img alt="" decoding="async"><svg viewBox="0 0 ' + LOCATOR.w + ' ' + LOCATOR.h + '" preserveAspectRatio="none"><polygon/><circle r="9"/></svg></div><div class="jst-scale"><i></i><span></span></div>';
      el.appendChild(box);
    }
    // Whichever picture holds the view's center furthest from its edges.
    var c0 = map.getCenter();
    var margin = function (k) {
      var B = LOCATORS[k].bounds;
      return Math.min((c0.lng - B[0]) / (B[2] - B[0]), (B[2] - c0.lng) / (B[2] - B[0]), (c0.lat - B[1]) / (B[3] - B[1]), (B[3] - c0.lat) / (B[3] - B[1]));
    };
    var part = margin('east') >= margin('west') ? 'east' : 'west';
    var src = 'assets/maps/locator-' + part + '-' + (LOOKS[st.look] ? st.look : 'storybook') + '.webp';
    var img = box.querySelector('img');
    if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    var pos = typeof o === 'object' ? o : {};
    box.style.cssText = (pos.top != null ? 'top:' + pos.top + 'px;' : 'bottom:' + (pos.bottom != null ? pos.bottom : 8) + 'px;') +
      (pos.right != null ? 'right:' + pos.right + 'px;' : 'left:' + (pos.left != null ? pos.left : 8) + 'px;');
    // The ground the map shows, as it falls on the locator.
    var b = LOCATORS[part].bounds, m0 = merc([b[0], b[3]]), m1 = merc([b[2], b[1]]);
    var toLoc = function (lngLat) {
      var m = merc([lngLat.lng, lngLat.lat]);
      return [(m[0] - m0[0]) / (m1[0] - m0[0]) * LOCATOR.w, (m[1] - m0[1]) / (m1[1] - m0[1]) * LOCATOR.h];
    };
    var top = Math.max(0, (st.opts.refTop != null ? st.opts.refTop : pad.top - 70)), bot = Math.min(H, H - Math.max(0, pad.bottom - 30));
    var corners = [[0, top], [W, top], [W, bot], [0, bot]].map(function (c) { return toLoc(map.unproject(c)); });
    var poly = box.querySelector('polygon'), dot = box.querySelector('circle');
    poly.setAttribute('points', corners.map(function (c) { return c[0].toFixed(1) + ',' + c[1].toFixed(1); }).join(' '));
    var here = st.pts[st.curPoint];
    var mid = hasLL(here) ? toLoc({ lng: here.lon, lat: here.lat }) : null;
    // A view too small to see on the locator shows as a dot instead.
    var span = Math.max(Math.abs(corners[1][0] - corners[0][0]), Math.abs(corners[2][1] - corners[1][1]));
    poly.style.display = span < 14 ? 'none' : '';
    dot.style.display = span < 14 && mid ? '' : 'none';
    if (mid) { dot.setAttribute('cx', mid[0].toFixed(1)); dot.setAttribute('cy', mid[1].toFixed(1)); }
    // Scale: a round number of miles, measured across the middle of the view.
    var y = (top + bot) / 2, a = map.unproject([W / 2 - 40, y]), c2 = map.unproject([W / 2 + 40, y]);
    var miles = haversine(a, c2) / 1609.34 / 80;            // miles per pixel
    var nice = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].filter(function (n) { return n / miles <= 64; }).pop() || 1;
    box.querySelector('.jst-scale i').style.width = Math.round(nice / miles) + 'px';
    box.querySelector('.jst-scale span').textContent = nice + ' mi';
  }
  function haversine(a, b) {
    var R = 6371000, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lng - a.lng) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  // How wide a name will be drawn (matching .jst-ref in journey-story.css).
  var FONTS = {
    sea: ['italic 600 12px Inter, system-ui, sans-serif', 0.04], river: ['italic 600 11.5px Inter, system-ui, sans-serif', 0.02],
    island: ['italic 600 11.5px Inter, system-ui, sans-serif', 0.02], land: ['800 10.5px Inter, system-ui, sans-serif', 0.2, true],
    desert: ['italic 600 10.5px Inter, system-ui, sans-serif', 0.12, true], mountain: ['700 11px Inter, system-ui, sans-serif', 0],
    town: ['700 11.5px Inter, system-ui, sans-serif', 0]
  };
  var measureCtx = null;
  var widths = {};
  function textWidth(name, kind) {
    var key = kind + '|' + name;
    if (widths[key] == null) widths[key] = measure(name, kind);
    return widths[key];
  }
  function measure(name, kind) {
    var f = FONTS[kind] || FONTS.town, t = f[2] ? name.toUpperCase() : name;
    try {
      measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
      measureCtx.font = f[0];
      return Math.ceil(measureCtx.measureText(t).width + t.length * f[1] * parseFloat(f[0].match(/([\d.]+)px/)[1]));
    } catch (e) { return t.length * 7; }
  }
  function inRing(x, y, ring) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  // Frame a set of stops in the space between the top bar and the card. Done
  // with plain Web Mercator math (MapLibre's cameraForBounds misbehaves once a
  // tilted map already carries padding).
  function merc(c) {
    var s = Math.sin(c[1] * Math.PI / 180);
    return [(c[0] + 180) / 360 * 512, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 512];
  }
  function unmerc(p) {
    var n = Math.PI * (1 - 2 * p[1] / 512);
    return [p[0] / 512 * 360 - 180, Math.atan(Math.sinh(n)) * 180 / Math.PI];
  }
  function framePoints(idxs, overview) {
    var cs = idxs.map(function (i) { return st.pts[i]; }).filter(hasLL).map(ll);
    if (!cs.length) return;
    var L = LOOKS[st.look] || LOOKS.storybook;
    var pad = (st.opts.padding && st.opts.padding()) || { top: 140, bottom: 300 };
    var el = st.map.getContainer(), W = el.clientWidth || 390, H = el.clientHeight || 800;
    var side = st.opts.side || 100, top = pad.top + 34;      // room for side labels and the guide's head
    var aw = Math.max(80, W - side * 2), ah = Math.max(80, H - top - pad.bottom);
    var MAXZ = 12.5, GAP = 84;                               // px between neighboring stops
    var fit = function (pts) {
      var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
      var b = { minx: Math.min.apply(null, xs), maxx: Math.max.apply(null, xs), miny: Math.min.apply(null, ys), maxy: Math.max.apply(null, ys) };
      var zw = Math.log2(aw / Math.max(b.maxx - b.minx, 1e-7));
      var zh = Math.log2(ah / Math.max(b.maxy - b.miny, 1e-7)) + (L.pitch > 30 ? 0.45 : 0);
      b.zoom = Math.min(zw, zh, MAXZ) - 0.08;
      return b;
    };
    var ps = cs.map(merc);
    var f = fit(ps);
    // A land asked about: frame all of it.
    var focusRing = st.opts.focusLand && refData() && (refData().regions || []).find(function (r) { return r.name === st.opts.focusLand; });
    if (focusRing && cs.length === 1) f = fit(ps.concat(focusRing.ring.map(merc)));
    // Places close together: if a neighbor would sit almost on top of the
    // current stop, frame just the close ones so the space between them shows.
    if (!overview && ps.length > 1) {
      var here = ps[0];
      var dpx = function (p, z) { return Math.hypot(p[0] - here[0], p[1] - here[1]) * Math.pow(2, z); };
      var near = ps.slice(1).filter(function (p) { return dpx(p, f.zoom) < GAP; });
      if (near.length && near.length < ps.length - 1) f = fit([here].concat(near));
    }
    var zoom = f.zoom;
    if (cs.length === 1) zoom = Math.min(zoom, st.opts.singleZoom || 9.5);
    if (focusRing) zoom = Math.max(4.5, zoom + 0.35);         // the tilt leaves room to spare
    zoom = Math.max(2.5, zoom);
    // Tall mountains read well from far away; up close they'd look like the
    // Alps, so ease the exaggeration as the camera comes in.
    try {
      var ex = zoom > 9 ? Math.max(1.15, L.ex - (zoom - 9) * 0.45) : L.ex;
      var t = st.map.getTerrain && st.map.getTerrain();
      if (t && Math.abs((t.exaggeration || 0) - ex) > 0.05) st.map.setTerrain({ source: t.source, exaggeration: ex });
    } catch (e) {}
    st.frameCenter = unmerc([(f.minx + f.maxx) / 2, (f.miny + f.maxy) / 2]);
    var target = { center: st.frameCenter, zoom: zoom, pitch: L.pitch, bearing: L.bearing,
      padding: { top: top, bottom: pad.bottom, left: side, right: side } };
    if (st.animate && !reduced()) st.map.flyTo(Object.assign(target, { duration: 1700, curve: 1.25, essential: true }));
    else st.map.jumpTo(target);
  }

  // Walk the guide from the last place to this one.
  function walk(fromPt, toPt, done) {
    var A = st.pts[fromPt], B = st.pts[toPt];
    if (!hasLL(A) || !hasLL(B) || reduced() || !st.guide) { done(); return; }
    var a = ll(A), b = ll(B);
    var dur = 1300, t0 = performance.now();
    var el = st.guide.getElement();
    el.classList.add('is-walking');
    var token = st.token;
    function frame(now) {
      if (!st || st.token !== token) return;
      var f = Math.min(1, (now - t0) / dur);
      var e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
      st.guide.setLngLat([a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]);
      if (f < 1) requestAnimationFrame(frame);
      else { el.classList.remove('is-walking'); done(); }
    }
    requestAnimationFrame(frame);
  }

  function go(i, o) {
    if (!st || !st.map) return;
    o = o || {};
    var stops = st.opts.stops;
    i = Math.max(0, Math.min(stops.length - 1, i));
    var prevPoint = st.curPoint, prevI = st.i;
    st.i = i;
    st.curPoint = stops[i].point;
    st.animate = o.animate !== false;
    st.token = (st.token || 0) + 1;
    if (st.animate) clearRefs();                 // they come back once the map settles
    var src = st.map.getSource('js-legs');
    var settle = function () {
      if (!st) return;
      st.guideAt = null;
      if (src) src.setData(legsGeoJSON());
      drawMarkers();
      if (st.opts.reference && !st.map.isMoving()) { drawLocator(); drawRefs(); }
    };
    // Frame the leg just walked (or the whole route at the start and end).
    var s = stops[i];
    if (s.overview) framePoints(st.pts.map(function (_, k) { return k; }), true);
    else {
      // The leg just walked, plus the next stop so "next" stays on screen.
      var idxs = [s.point];
      var pv = stops.slice(0, i).reverse().find(function (x) { return x.point !== s.point; });
      if (pv) idxs.push(pv.point);
      var nx = stops.slice(i + 1).find(function (x) { return x.point !== s.point && !x.overview; });
      if (nx) idxs.push(nx.point);
      framePoints(idxs, false);
    }
    if (st.animate && i === prevI + 1 && st.curPoint !== prevPoint && st.guide) {
      // Keep the old picture while he walks, then redraw at the new stop.
      walk(prevPoint, st.curPoint, settle);
    } else settle();
  }

  function mount(container, journey, opts) {
    destroy();
    if (!window.BibleMap || !window.BibleMap.supported()) return Promise.reject(new Error('WebGL not supported'));
    st = { container: container, journey: journey, opts: opts, look: LOOKS[opts.look] ? opts.look : 'storybook', names: opts.names === 'modern' ? 'modern' : 'ancient',
      pts: journey.points || [], i: 0, curPoint: (opts.stops[0] || {}).point || 0, markers: [], refMarkers: [] };
    var mine = st;
    return window.BibleMap.prepare().then(function () {
      return new Promise(function (resolve, reject) {
        var L = LOOKS[mine.look];
        var map;
        try {
          map = new maplibregl.Map({ container: container, style: styleFor(mine.look), attributionControl: false,
            dragRotate: false, pitchWithRotate: false, touchPitch: false, fadeDuration: 0, maxPitch: 70,
            center: hasLL(mine.pts[0]) ? ll(mine.pts[0]) : [35.2, 31.8], zoom: 6, pitch: L.pitch, bearing: L.bearing });
        } catch (e) { reject(e); return; }
        mine.map = map;
        var timer = setTimeout(function () { reject(new Error('map timed out')); }, 45000);
        map.once('load', function () {
          clearTimeout(timer);
          if (st !== mine) { resolve(); return; }
          addLayers();
          go(0, { animate: false });
          if (mine.opts.reference || mine.opts.locator) map.on('moveend', function () { if (st === mine) { drawLocator(); drawRefs(); } });
          drawLocator();
          drawRefs();
          resolve();
        });
        map.on('error', function (e) {
          if (!map.loaded()) { clearTimeout(timer); reject(e && e.error || new Error('map error')); }
        });
      });
    });
  }

  function setLook(look) {
    if (!st || !st.map || !LOOKS[look] || look === st.look) { if (st) st.look = LOOKS[look] ? look : st.look; return; }
    st.look = look;
    var map = st.map;
    map.setStyle(styleFor(look));
    map.once('style.load', function () {
      if (!st) return;
      addLayers();
      st.animate = false;
      drawMarkers();
      drawLocator();
      drawRefs();
      var L = LOOKS[look];
      map.easeTo({ pitch: L.pitch, bearing: L.bearing, duration: reduced() ? 0 : 600 });
    });
  }
  function setNames(names) {
    if (!st) return;
    st.names = names === 'modern' ? 'modern' : 'ancient';
    if (st.map) { applyNames(); drawMarkers(); drawRefs(); }
  }
  function destroy() {
    if (!st) return;
    clearMarkers();
    clearRefs();
    if (st.locatorEl) st.locatorEl.remove();
    try { if (st.map) st.map.remove(); } catch (e) {}
    st = null;
  }

  // New reference data arrived (the river courses): draw it.
  function refresh() {
    if (!st || !st.map || !st.map.isStyleLoaded()) return;
    addLayers();
    drawRefs();
  }

  window.JourneyStory = { _map: function () { return st && st.map; }, _refMs: function () { return st && st.refMs; }, refresh: refresh, mount: mount, go: go, setLook: setLook, setNames: setNames, destroy: destroy, LOOKS: Object.keys(LOOKS) };
})();
