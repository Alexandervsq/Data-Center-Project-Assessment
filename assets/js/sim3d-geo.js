/* Project Technology Simulation — 3D geometry kit (site v3.5, 2026-12).
   Scene: vertex buffers per layer (site, ext, ghost, int, roof) and type (main, fan, tube), the pick boxes, label anchors,
   counts, flow groups and particle emitters. Shapes write metre coordinates for every face (u across, v up from the foot), so
   the renderer can draw outlines and surface detail without textures. Equipment models: rack rows, containment, busways,
   trays, fan walls, CRAH and CRAC units, CDUs, chillers, pumps, cooling towers, dry coolers, gensets, transformers, switchgear,
   UPS and battery line-ups, BESS containers, tanks, pylons, trees, cars, lamps, people.
   Public: window.DC3DGeo = { Scene, KIND, KI, C, M, rng, cl, part, … }. */
(function (g) {
  'use strict';
  var PI = Math.PI, TAU = 2 * PI;
  function cl(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mul(c, k) { return [cl(Math.round(c[0] * k), 0, 255), cl(Math.round(c[1] * k), 0, 255), cl(Math.round(c[2] * k), 0, 255)]; }
  function mix(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
  function rng(s) { return function () { s = s + 0x6D2B79F5 | 0; var x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
  function part(T, n, b) { return Math.floor(T * (b + 1) / n) - Math.floor(T * b / n); }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

  /* colours (sRGB) */
  var C = (function (o) { Object.keys(o).forEach(function (k) { o[k] = Array.isArray(o[k]) ? o[k].map(rgb) : rgb(o[k]); }); return o; })({
    land: '#C7D1B9', lawn: '#9FC184', lawn2: '#B3CE97', soil: '#C9BFA6', pave: '#D2D5DB', yard: '#C9CCD3', road: '#6F7482', kerb: '#DADDE3', mark: '#F3F3EE', park: '#8C93A2',
    wall: '#E8EBF1', wall2: '#DCE0E8', plinth: '#AEB5C4', brand: '#3F3CBB', brand2: '#0EA5C6', roof: '#CDD2DB', parapet: '#E1E4EB', core: '#D3D7E1', louvre: '#8C93A8',
    glass: '#86AECF', glassD: '#4E6E8E', win: '#5D7FA0', door: '#6F778C',
    ghost: '#A8C1E0', slab: '#D7DAE3', hallF: '#E7E9F0', cold: '#CFE6F0', elecF: '#EFE6D2', galF: '#D9ECF3', corF: '#E1E3EA', partW: '#EEF0F5',
    rack: '#262A40', rackHd: '#191830', rackT: '#3B3F58', hot: '#EE8E83', contF: '#AEB4C2', busA: '#E39B1B', busB: '#3F8FD0', tray: '#F2C230', basket: '#9DA3B5', light: '#FFFFFF',
    fanwall: '#D5E3EA', fanD: '#2D3448', coilC: '#7FB7C9', crac: '#E3DCF5', cdu: '#0B7F99', cduF: '#E5F3F7', manS: '#0EA5C6', manR: '#E5806E',
    ups: '#EEF0F6', upsD: '#1F2A44', batt: '#3A3F57', lv: '#D7DBE6', mv: '#C9CFDD', pdu: '#E8EAF1',
    gen: '#E3C77B', genD: '#5B6074', stack: '#4A4F60', skid: '#4A4F60', tx: '#B9C0CF', txF: '#8F98AC', fuel: '#E9DAB8', bund: '#BEC3CE', steel: '#7C849A', steelL: '#A9B0C0',
    tower: '#DCECF2', towerD: '#93B9C7', ring: '#0EA5C6', blade: '#1E3E4C', dry: '#D3E5EC', chill: '#0EA5C6', chillD: '#0A6F87', pump: '#0B7F99', motor: '#3A4E6A',
    tes: '#F1F5F8', tesB: '#0EA5C6', pipeS: '#2FA4D8', pipeR: '#E0806E', pipeC: '#4A6FD0', pipeF: '#1E8FC0', pipeFR: '#E08A5A', pipeG: '#9AA3B5',
    sub: '#D8DCE6', subR: '#4F5B7A', ptx: '#8A93A7', wire: '#3F4559', ins: '#C79A5A', bess: '#EFF2F6', bessS: '#16A34A',
    fence: '#6E758A', mesh: '#98A0B3', guard: '#E6E8F0', barrier: '#E5534B', cam: '#4F566E', fire: '#D9433B', fireL: '#F1D2CD', agent: '#E5534B', vesda: '#E5534B',
    trunk: '#7A5B42', leaf: ['#5E9E4E', '#6FAE59', '#4F8F45', '#7DB866', '#88BF6E'], car: ['#5D6280', '#C9CDD8', '#3F3CBB', '#E9EBF2', '#8A90A6', '#B0302A', '#2E6F8E', '#202433'],
    noc: '#1D2140', screen: '#2E6FB8', desk: '#D9DCE6', mmr: '#3B1D7A', fibre: '#7C3AED', earth: '#8A6A2C', water: '#5A8FB3', person: '#3F4766', skin: '#C99A7A', lamp: '#FFF6D8'
  });
  /* material ids (renderer FS_MAIN) */
  var M = { plain: 0, wall: 1, clad: 2, louvre: 3, glass: 4, rack: 5, grille: 6, fins: 7, grass: 8, asphalt: 9, gravel: 10, tiles: 11, perf: 12, tray: 13, pave: 14, roof: 15,
    insul: 16, screen: 17, contain: 18, cubicle: 19, batt: 20, gen: 21, cont: 22, leaf: 23, tank: 24, conc: 25, steel: 26, glow: 27, mesh: 28, winband: 29, mark: 30, tower: 31, water: 32, block: 33, coil: 34, rear: 44 };
  var NOEDGE = 1, NOAO = 2;

  /* object kinds: every slide maps them to its own panels */
  var KIND = ['site', 'road', 'tree', 'car', 'bldg', 'core', 'slab', 'office', 'hallfloor',
    'sub', 'cable', 'mvsg', 'tx', 'lv', 'gen', 'fuel', 'ldb', 'bess', 'ups', 'batt', 'busway', 'earth', 'pdu',
    'rack', 'gpurack', 'aisle', 'crah', 'cdu', 'manifold', 'tcs',
    'tower', 'chiller', 'pump', 'cwp', 'tes', 'dry', 'pipes', 'makeup', 'wtreat', 'phe',
    'mmr', 'fibre', 'fence', 'gate', 'cctv', 'mantrap', 'noc', 'fire', 'agent', 'vesda', 'sprk', 'access', 'leak', 'people', 'lamp',
    'rackdoor', 'rackopen', 'room', 'mda', 'fap', 'hydrant','tray'];
  var KI = {}; KIND.forEach(function (k, i) { KI[k] = i; });
  var LM = { site: 7, roof: 7, ext: 1, ghost: 6, int: 6, span: 7, casework: 6 };   /* layer → view modes: 1 exterior, 2 inside, 4 floors (span: flows between storeys) */

  /* ------------------------------------------------------------------ buffers */
  function Buf(type, L, tr) {
    this.type = type; this.L = L; this.tr = tr; this.s = type === 'main' ? 40 : 32; this.cap = 2048; this.n = 0; this.ni = 0;
    this.ab = new ArrayBuffer(this.cap * this.s); this.f = new Float32Array(this.ab); this.i8 = new Int8Array(this.ab); this.u8 = new Uint8Array(this.ab); this.ix = new Uint32Array(4096);
  }
  Buf.prototype.need = function (nv, ni) {
    if (this.n + nv > this.cap) {
      var c = this.cap; while (this.n + nv > c) c *= 2;
      var ab = new ArrayBuffer(c * this.s); new Uint8Array(ab).set(new Uint8Array(this.ab, 0, this.n * this.s));
      this.ab = ab; this.f = new Float32Array(ab); this.i8 = new Int8Array(ab); this.u8 = new Uint8Array(ab); this.cap = c;
    }
    if (this.ni + ni > this.ix.length) { var c2 = this.ix.length; while (this.ni + ni > c2) c2 *= 2; var ix = new Uint32Array(c2); ix.set(this.ix.subarray(0, this.ni)); this.ix = ix; }
  };
  /* main vertex: position, normal, colour + alpha (0–255), u, v, U−u, V−v, kind, floor, material, flags */
  Buf.prototype.v = function (x, y, z, n, c, a, u, v, du, dv, k, fl, m, fg) {
    var i = this.n++, o = i * 10, b = i * 40, f = this.f, i8 = this.i8, u8 = this.u8;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; i8[b + 12] = n[0] * 127; i8[b + 13] = n[1] * 127; i8[b + 14] = n[2] * 127; i8[b + 15] = 0;
    u8[b + 16] = c[0]; u8[b + 17] = c[1]; u8[b + 18] = c[2]; u8[b + 19] = a;
    f[o + 5] = u; f[o + 6] = v; f[o + 7] = du; f[o + 8] = dv;
    u8[b + 36] = k; u8[b + 37] = fl; u8[b + 38] = m; u8[b + 39] = fg;
    return i;
  };
  /* tube vertex: position, normal, colour, distance along the path, kind, floor, group */
  Buf.prototype.t = function (x, y, z, n, c, a, d, k, fl, gr, ar) {
    var i = this.n++, o = i * 8, b = i * 32, f = this.f, i8 = this.i8, u8 = this.u8;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; i8[b + 12] = n[0] * 127; i8[b + 13] = n[1] * 127; i8[b + 14] = n[2] * 127; i8[b + 15] = 0;
    u8[b + 16] = c[0]; u8[b + 17] = c[1]; u8[b + 18] = c[2]; u8[b + 19] = a; f[o + 5] = d;
    u8[b + 24] = k; u8[b + 25] = fl; u8[b + 26] = gr; u8[b + 27] = 0; f[o + 7] = ar || 0;
    return i;
  };
  /* fan blade vertex: centre, offset in the fan plane, colour, kind, floor, axis, speed */
  Buf.prototype.fn = function (cx, cy, cz, ox, oy, c, k, fl, ax, sp) {
    var i = this.n++, o = i * 8, b = i * 32, f = this.f, u8 = this.u8;
    f[o] = cx; f[o + 1] = cy; f[o + 2] = cz; f[o + 3] = ox; f[o + 4] = oy;
    u8[b + 20] = c[0]; u8[b + 21] = c[1]; u8[b + 22] = c[2]; u8[b + 23] = 255; u8[b + 24] = k; u8[b + 25] = fl; u8[b + 26] = ax; u8[b + 27] = sp;
    return i;
  };
  Buf.prototype.tri = function (a, b, c) { this.ix[this.ni++] = a; this.ix[this.ni++] = b; this.ix[this.ni++] = c; };

  /* ------------------------------------------------------------------ scene */
  function Scene() { this.ch = {}; this.picks = []; this.anch = {}; this.n = {}; this.bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; this.groups = []; this.gid = {}; this.emit = []; this.meta = {}; this.mod = -1; this.paths = []; this.nv = 0; }
  Scene.prototype.buf = function (type, L, tr) { var key = type + '|' + L + '|' + (tr ? 1 : 0) + (this.split && this.mod>=0 ?'|'+this.mod:''); return this.ch[key] || (this.ch[key] = new Buf(type, L, tr)); };
  Scene.prototype.grow = function (x0, y0, z0, x1, y1, z1) { var b = this.bb; if (x0 < b[0]) b[0] = x0; if (y0 < b[1]) b[1] = y0; if (z0 < b[2]) b[2] = z0; if (x1 > b[3]) b[3] = x1; if (y1 > b[4]) b[4] = y1; if (z1 > b[5]) b[5] = z1; };
  Scene.prototype.pick = function (b, k, f, L) { this.picks.push({ b: b, k: KI[k], f: f || 0, L: L || 'site', m: LM[L || 'site'], mod: this.mod }); };
  Scene.prototype.anchor = function (k, p, f, L, pri) { (this.anch[k] = this.anch[k] || []).push({ p: p, f: f || 0, m: LM[L || 'site'], pri: pri || 0, mod: this.mod }); };
  Scene.prototype.count = function (k, n) { this.n[k] = (this.n[k] || 0) + (n == null ? 1 : n); };
  /* flow groups: tags = panel keys that light the group, kind = what flows (colour, speed), sc = role in a scenario */
  Scene.prototype.group = function (name, o) {
    if (this.gid[name] != null) return this.gid[name];
    if (this.groups.length >= 119) return this.groups.length - 1;
    var id = this.groups.length; this.groups.push({ name: name, tags: o.tags || [], kind: o.kind || 'mv', sc: o.sc || null, spd: o.spd || 3, per: o.per || 8, pl: o.pl || .3, mod: this.mod, f: o.f || 0, show: o.show || null });
    this.gid[name] = id; return id;
  };
  function opt(S, o) {
    var a = o.a == null ? 1 : o.a, L = o.L || 'site';
    return { B: S.buf('main', L, a < .999), A: Math.round(a * 255), k: KI[o.k || 'site'] || 0, f: o.f || 0, L: L, m: o.m || 0, fg: o.fg || 0 };
  }
  function quad(B, P, n, c, A, W, H, k, f, m, fg) {
    B.need(4, 6);
    var i = B.v(P[0][0], P[0][1], P[0][2], n, c, A, 0, 0, W, H, k, f, m, fg);
    B.v(P[1][0], P[1][1], P[1][2], n, c, A, W, 0, 0, H, k, f, m, fg);
    B.v(P[2][0], P[2][1], P[2][2], n, c, A, W, H, 0, 0, k, f, m, fg);
    B.v(P[3][0], P[3][1], P[3][2], n, c, A, 0, H, W, 0, k, f, m, fg);
    B.tri(i, i + 1, i + 2); B.tri(i, i + 2, i + 3);
  }
  /* box: o = { c, t (top colour), a, k, f, L, m (sides), mt (top), fg, s (faces: 1 top 2 bottom 4 +z 8 −z 16 +x 32 −x), pick, cs (+z colour), mz (+z material) } */
  Scene.prototype.box = function (x0, y0, z0, x1, y1, z1, o) {
    if (x1 < x0) { var tx = x0; x0 = x1; x1 = tx; } if (y1 < y0) { var ty = y0; y0 = y1; y1 = ty; } if (z1 < z0) { var tz = z0; z0 = z1; z1 = tz; }
    var q = opt(this, o), B = q.B, c = o.c || C.wall, ct = o.t || c, w = x1 - x0, h = y1 - y0, d = z1 - z0, s = o.s == null ? 61 : o.s, m = q.m, mt = o.mt == null ? m : o.mt, fg = q.fg;
    var cz = o.cs || c, mz = o.mz == null ? m : o.mz;
    if (s & 1) quad(B, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], ct, q.A, w, d, q.k, q.f, mt, fg);
    if (s & 2) quad(B, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], c, q.A, w, d, q.k, q.f, m, fg);
    if (s & 4) quad(B, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], cz, q.A, w, h, q.k, q.f, mz, fg);
    if (s & 8) quad(B, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], o.cn || c, q.A, w, h, q.k, q.f, o.mn == null ? m : o.mn, fg);
    if (s & 16) quad(B, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], o.ce || c, q.A, d, h, q.k, q.f, o.me == null ? m : o.me, fg);
    if (s & 32) quad(B, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], o.cw || c, q.A, d, h, q.k, q.f, o.mw == null ? m : o.mw, fg);
    if (o.pick) this.pick([x0, y0, z0, x1, y1, z1], o.k, q.f, q.L);
    if (q.L === 'site') this.grow(x0, y0, z0, x1, y1, z1);
  };
  /* flat rectangle on a plane: ax 'y' (horizontal at y), 'x' (facing ±x at x), 'z' (facing ±z at z) */
  Scene.prototype.rect = function (ax, c0, a0, b0, a1, b1, o) {
    var q = opt(this, o), B = q.B, c = o.c || C.wall, sg = o.sg || 1;
    if (ax === 'y') quad(B, [[a0, c0, b1], [a1, c0, b1], [a1, c0, b0], [a0, c0, b0]], [0, 1, 0], c, q.A, a1 - a0, b1 - b0, q.k, q.f, q.m, q.fg);
    else if (ax === 'z') quad(B, [[a0, b0, c0], [a1, b0, c0], [a1, b1, c0], [a0, b1, c0]], [0, 0, sg], c, q.A, a1 - a0, b1 - b0, q.k, q.f, q.m, q.fg);
    else quad(B, [[c0, b0, a0], [c0, b0, a1], [c0, b1, a1], [c0, b1, a0]], [sg, 0, 0], c, q.A, a1 - a0, b1 - b0, q.k, q.f, q.m, q.fg);
    if (o.pick) this.pick(ax === 'y' ? [a0, c0 - .05, b0, a1, c0 + .05, b1] : (ax === 'z' ? [a0, b0, c0 - .1, a1, b1, c0 + .1] : [c0 - .1, b0, a0, c0 + .1, b1, a1]), o.k, q.f, q.L);
  };
  /* vertical cylinder (smooth); o.cap false = open top */
  Scene.prototype.cyl = function (cx, y0, cz, r, h, o) {
    var q = opt(this, o), B = q.B, seg = o.seg || 16, c = o.c || C.steel, ct = o.t || c, y1 = y0 + h, i, m = q.m, fg = q.fg;
    B.need(seg * 4 + seg + 2, seg * 9);
    for (i = 0; i < seg; i++) {
      var a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, n0 = [Math.cos(a0), 0, Math.sin(a0)], n1 = [Math.cos(a1), 0, Math.sin(a1)], u0 = 50 + r * a0, u1 = 50 + r * a1;
      var j = B.v(cx + n0[0] * r, y0, cz + n0[2] * r, n0, c, q.A, u0, 0, 50, h, q.k, q.f, m, fg);
      B.v(cx + n1[0] * r, y0, cz + n1[2] * r, n1, c, q.A, u1, 0, 50, h, q.k, q.f, m, fg);
      B.v(cx + n1[0] * r, y1, cz + n1[2] * r, n1, c, q.A, u1, h, 50, 0, q.k, q.f, m, fg);
      B.v(cx + n0[0] * r, y1, cz + n0[2] * r, n0, c, q.A, u0, h, 50, 0, q.k, q.f, m, fg);
      B.tri(j, j + 1, j + 2); B.tri(j, j + 2, j + 3);
    }
    if (o.cap !== false) {
      var mt = o.mt == null ? 0 : o.mt, ce = B.v(cx, y1, cz, [0, 1, 0], ct, q.A, 50, 50, 50, 50, q.k, q.f, mt, fg | NOEDGE), rs = [];
      for (i = 0; i < seg; i++) { var a = i / seg * TAU; rs.push(B.v(cx + Math.cos(a) * r, y1, cz + Math.sin(a) * r, [0, 1, 0], ct, q.A, 50, 50, 50, 50, q.k, q.f, mt, fg | NOEDGE)); }
      for (i = 0; i < seg; i++) B.tri(ce, rs[i], rs[(i + 1) % seg]);
    }
    if (o.pick) this.pick([cx - r, y0, cz - r, cx + r, y1, cz + r], o.k, q.f, q.L);
    if (q.L === 'site') this.grow(cx - r, y0, cz - r, cx + r, y1, cz + r);
  };
  /* horizontal cylinder along 'x' (centre line at y = cy, z = cw) or 'z' (x = cw); closed ends */
  Scene.prototype.cylH = function (ax, s0, s1, cw, cy, r, o) {
    var q = opt(this, o), B = q.B, seg = o.seg || 14, c = o.c || C.steel, ce = o.e || c, i, m = q.m, fg = q.fg | NOAO, len = s1 - s0;
    function P(s, a) { var w = Math.cos(a) * r, y = Math.sin(a) * r; return ax === 'x' ? [s, cy + y, cw + w] : [cw + w, cy + y, s]; }
    function N(a) { var w = Math.cos(a), y = Math.sin(a); return ax === 'x' ? [0, y, w] : [w, y, 0]; }
    B.need(seg * 4 + 2 * (seg + 1), seg * 12);
    for (i = 0; i < seg; i++) {
      var a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, p00 = P(s0, a0), p01 = P(s0, a1), p10 = P(s1, a0), p11 = P(s1, a1);
      var j = B.v(p00[0], p00[1], p00[2], N(a0), c, q.A, 50, 0, 50, len, q.k, q.f, m, fg);
      B.v(p10[0], p10[1], p10[2], N(a0), c, q.A, 50, len, 50, 0, q.k, q.f, m, fg);
      B.v(p11[0], p11[1], p11[2], N(a1), c, q.A, 50, len, 50, 0, q.k, q.f, m, fg);
      B.v(p01[0], p01[1], p01[2], N(a1), c, q.A, 50, 0, 50, len, q.k, q.f, m, fg);
      B.tri(j, j + 1, j + 2); B.tri(j, j + 2, j + 3);
    }
    [[s0, -1], [s1, 1]].forEach(function (e) {
      var nn = ax === 'x' ? [e[1], 0, 0] : [0, 0, e[1]], cc = ax === 'x' ? [e[0], cy, cw] : [cw, cy, e[0]];
      var c0 = B.v(cc[0], cc[1], cc[2], nn, ce, q.A, 50, 50, 50, 50, q.k, q.f, 0, fg | NOEDGE), rs = [];
      for (var k = 0; k < seg; k++) { var p = P(e[0], k / seg * TAU); rs.push(B.v(p[0], p[1], p[2], nn, ce, q.A, 50, 50, 50, 50, q.k, q.f, 0, fg | NOEDGE)); }
      for (k = 0; k < seg; k++) B.tri(c0, rs[k], rs[(k + 1) % seg]);
    });
    var bb = ax === 'x' ? [s0, cy - r, cw - r, s1, cy + r, cw + r] : [cw - r, cy - r, s0, cw + r, cy + r, s1];
    if (o.pick) this.pick(bb, o.k, q.f, q.L);
    if (q.L === 'site') this.grow(bb[0], bb[1], bb[2], bb[3], bb[4], bb[5]);
  };
  /* disc facing an axis: 'y' up, 'z' (o.sg ±1), 'x' */
  Scene.prototype.disc = function (cx, cy, cz, r, ax, o) {
    var q = opt(this, o), B = q.B, seg = o.seg || 16, c = o.c || C.steel, sg = o.sg || 1, n = ax === 'y' ? [0, sg, 0] : (ax === 'z' ? [0, 0, sg] : [sg, 0, 0]);
    B.need(seg + 1, seg * 3);
    var c0 = B.v(cx, cy, cz, n, c, q.A, 50, 50, 50, 50, q.k, q.f, q.m, q.fg | NOEDGE), rs = [];
    for (var i = 0; i < seg; i++) { var a = i / seg * TAU, u = Math.cos(a) * r, v = Math.sin(a) * r, p = ax === 'y' ? [cx + u, cy, cz + v] : (ax === 'z' ? [cx + u, cy + v, cz] : [cx, cy + v, cz + u]);
      rs.push(B.v(p[0], p[1], p[2], n, c, q.A, 50, 50, 50, 50, q.k, q.f, q.m, q.fg | NOEDGE)); }
    for (i = 0; i < seg; i++) B.tri(c0, rs[i], rs[(i + 1) % seg]);
  };
  Scene.prototype.cone = function (cx, y0, cz, r, h, o) {
    var q = opt(this, o), B = q.B, seg = o.seg || 14, c = o.c || C.steel;
    B.need(seg * 3, seg * 3);
    for (var i = 0; i < seg; i++) {
      var a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, am = (a0 + a1) / 2, n = norm([Math.cos(am) * h, r, Math.sin(am) * h]);
      var j = B.v(cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r, n, c, q.A, 50, 0, 50, 50, q.k, q.f, q.m, q.fg | NOEDGE);
      B.v(cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r, n, c, q.A, 50, 0, 50, 50, q.k, q.f, q.m, q.fg | NOEDGE);
      B.v(cx, y0 + h, cz, n, c, q.A, 50, 1, 50, 50, q.k, q.f, q.m, q.fg | NOEDGE);
      B.tri(j, j + 1, j + 2);
    }
  };
  var ICO = (function () {
    var a = (1 + Math.sqrt(5)) / 2, v = [[-1, a, 0], [1, a, 0], [-1, -a, 0], [1, -a, 0], [0, -1, a], [0, 1, a], [0, -1, -a], [0, 1, -a], [a, 0, -1], [a, 0, 1], [-a, 0, -1], [-a, 0, 1]].map(norm);
    var f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    /* one subdivision: 80 faces, smooth normals */
    var V = v.slice(), F = [], mid = {};
    function m(i, j) { var k = i < j ? i + '_' + j : j + '_' + i; if (mid[k] == null) { mid[k] = V.length; V.push(norm([(V[i][0] + V[j][0]) / 2, (V[i][1] + V[j][1]) / 2, (V[i][2] + V[j][2]) / 2])); } return mid[k]; }
    f.forEach(function (t) { var a1 = m(t[0], t[1]), b1 = m(t[1], t[2]), c1 = m(t[2], t[0]); F.push([t[0], a1, c1], [t[1], b1, a1], [t[2], c1, b1], [a1, b1, c1]); });
    return { v: V, f: F };
  })();
  /* blob: a softened sphere (tree crowns, shrubs, clouds of air); sy squashes it vertically */
  Scene.prototype.blob = function (cx, cy, cz, r, sy, o, rnd) {
    var q = opt(this, o), B = q.B, c = o.c || C.leaf[0], base = B.n, jit = o.jit || 0;
    B.need(ICO.v.length, ICO.f.length * 3);
    ICO.v.forEach(function (v, i) { var rr = r * (1 + (rnd ? (rnd() - .5) * jit : 0)); B.v(cx + v[0] * rr, cy + v[1] * rr * sy, cz + v[2] * rr, v, c, q.A, 50, 50 + v[1] * 2, 50, 50, q.k, q.f, q.m, q.fg | NOEDGE | NOAO); });
    ICO.f.forEach(function (t) { B.tri(base + t[0], base + t[1], base + t[2]); });
  };
  /* pipe along a polyline (smooth rings, mitred at the joints) */
  function distinct(pts){
    return pts.filter(function(p,i){var q=pts[i-1];return !i||p[0]!==q[0]||p[1]!==q[1]||p[2]!==q[2];});
  }
  // Quadratic elbows with shared tangents. Adjacent bends cannot consume a whole run.
  function elbows(pts,r,n) {
    pts=distinct(pts);
    if(pts.length<3)return pts;
    var result=[pts[0]];
    for(var i=1;i<pts.length-1;i++){
      var a=pts[i-1],b=pts[i],c=pts[i+1];
      var v=a.map(function(t,j){return t-b[j];}),w=c.map(function(t,j){return t-b[j];});
      var p=Math.hypot.apply(null,v),q=Math.hypot.apply(null,w),h=Math.min(r,p*.39,q*.39);
      if(h<.0001 || Math.abs(v[0]*w[0]+v[1]*w[1]+v[2]*w[2])>p*q*.992){result.push(b);continue;}
      for(var j=0;j<=n;j++){
        var u=j/n;
        result.push(b.map(function(t,k){return t+h*((1-u)*(1-u)*v[k]/p+u*u*w[k]/q);}));
      }
    }
    result.push(pts[pts.length-1]);return result;
  }
  Scene.prototype.pipe = function (pts, r, o) {
    pts=distinct(pts);
    if (pts.length < 2) return;
    var q = opt(this, o), B = q.B, seg = o.seg || 8, c = o.c || C.pipeG, len = 0, rings = [], i, k;
    for (i = 0; i < pts.length; i++) {
      var dPrev = i > 0 ? norm([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]]) : null;
      var dNext = i < pts.length - 1 ? norm([pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]]) : null;
      var d = dPrev && dNext ? norm([dPrev[0] + dNext[0], dPrev[1] + dNext[1], dPrev[2] + dNext[2]]) : (dPrev || dNext);
      // Transport the prior cross-section through bends to prevent twisted or pinched pipes.
      if(Math.hypot(d[0],d[1],d[2])<.01)d=dNext||dPrev;
      var prev=rings[i-1], up=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];
      var s1=prev?cross(d,prev.s2):cross(d,up);
      if(Math.hypot(s1[0],s1[1],s1[2])<.01)s1=prev?prev.s1:cross(d,up);
      s1=norm(s1);
      var s2=cross(s1,d);
      if (i > 0) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
      rings.push({ p: pts[i], s1: s1, s2: s2, l: len });
    }
    B.need(rings.length * (seg + 1), (rings.length - 1) * seg * 6);
    var idx = [];
    rings.forEach(function (rg) {
      var row = [];
      for (k = 0; k <= seg; k++) {
        var a = k / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), n = [rg.s1[0] * ca + rg.s2[0] * sa, rg.s1[1] * ca + rg.s2[1] * sa, rg.s1[2] * ca + rg.s2[2] * sa];
        row.push(B.v(rg.p[0] + n[0] * r, rg.p[1] + n[1] * r, rg.p[2] + n[2] * r, n, c, q.A, 50, rg.l, 50, len - rg.l, q.k, q.f, q.m, q.fg | NOAO));
      }
      idx.push(row);
    });
    for (i = 0; i < idx.length - 1; i++) for (k = 0; k < seg; k++) { B.tri(idx[i][k], idx[i + 1][k], idx[i + 1][k + 1]); B.tri(idx[i][k], idx[i + 1][k + 1], idx[i][k + 1]); }
    if (o.pick) { var bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; pts.forEach(function (p) { for (var j = 0; j < 3; j++) { bb[j] = Math.min(bb[j], p[j] - r); bb[j + 3] = Math.max(bb[j + 3], p[j] + r); } }); this.pick(bb, o.k, q.f, q.L); }
  };
  /* a flow: a tube along a path in a flow group (pulses run along it when the group is on) */
  Scene.prototype.flow = function (gr, pts, r, col, o) {
    pts=distinct(pts);
    if (pts.length < 2 || gr == null) return;
    o = o || {};
    var L = o.L || 'site', B = this.buf('tube', L, true), seg = o.seg || 6, k = KI[o.k || 'site'] || 0, f = o.f || 0, len = 0, rings = [], i, j;
    for (i = 0; i < pts.length; i++) {
      var dPrev = i > 0 ? norm([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]]) : null;
      var dNext = i < pts.length - 1 ? norm([pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]]) : null;
      var d = dPrev && dNext ? norm([dPrev[0] + dNext[0], dPrev[1] + dNext[1], dPrev[2] + dNext[2]]) : (dPrev || dNext);
      // Transport the prior cross-section through bends to prevent twisted or pinched pipes.
      if(Math.hypot(d[0],d[1],d[2])<.01)d=dNext||dPrev;
      var prev=rings[i-1], up=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];
      var s1=prev?cross(d,prev.s2):cross(d,up);
      if(Math.hypot(s1[0],s1[1],s1[2])<.01)s1=prev?prev.s1:cross(d,up);
      s1=norm(s1);
      var s2=cross(s1,d);
      if (i > 0) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
      rings.push({ p: pts[i], s1: s1, s2: s2, l: len });
    }
    B.need(rings.length * (seg + 1), (rings.length - 1) * seg * 6);
    var rows = [];
    rings.forEach(function (rg) {
      var row = [];
      for (j = 0; j <= seg; j++) {
        var a = j / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), n = [rg.s1[0] * ca + rg.s2[0] * sa, rg.s1[1] * ca + rg.s2[1] * sa, rg.s1[2] * ca + rg.s2[2] * sa];
        row.push(B.t(rg.p[0] + n[0] * r, rg.p[1] + n[1] * r, rg.p[2] + n[2] * r, n, col, o.a == null ? 235 : o.a, rg.l, k, f, gr, j / seg));
        if(o.rackFlow)B.u8[(B.n-1)*32+27]=o.rackFlow;
      }
      rows.push(row);
    });
    for (i = 0; i < rows.length - 1; i++) for (j = 0; j < seg; j++) { B.tri(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1]); B.tri(rows[i][j], rows[i + 1][j + 1], rows[i][j + 1]); }
    this.paths.push({ gr: gr, pts: pts, len: len, f: f, L: L, mod: this.mod });
    return len;
  };
  /* fan blades turning about an axis (0 up, 1 +z, 2 −z, 3 +x, 4 −x) */
  Scene.prototype.fan = function (cx, cy, cz, r, nb, o) {
    var L = o.L || 'site', B = this.buf('fan', L, false), k = KI[o.k || 'site'] || 0, f = o.f || 0, ax = o.ax || 0, sp = cl(Math.round(128 + (o.s || 3) * 20 * (o.rev ? -1 : 1)), 1, 254), c = o.c || C.blade, a0 = o.a0 || 0;
    // Curved, pitched blade profile with three radial strips. The shader rotates
    // the complete rotor about the fixed bearing. The front guard stays stationary.
    B.need(nb*8,nb*18);
    for(var b=0;b<nb;b++){
      var base=a0+b/nb*TAU,prev;
      for(var j=0;j<4;j++){
        var t=j/3,rad=r*(.17+.82*t),angle=base+.49*t*t;
        var half=(.36-.16*t)*Math.min(1,6/nb);
        var l=angle-half,h=angle+half;
        var left=B.fn(cx,cy,cz,rad*Math.cos(l),rad*Math.sin(l),c,k,f,ax,sp);
        B.fn(cx,cy,cz,rad*Math.cos(h),rad*Math.sin(h),mul(c,.65+.21*t),k,f,ax,sp);
        if(j){B.tri(prev,left,left+1);B.tri(prev,left+1,prev+1);}
        prev=left;
      }
    }
  };
  /* particles: emitters animated by the host (sim3d.js) */
  Scene.prototype.emitter = function (e) { e.mod = this.mod; this.emit.push(e); return e; };

  /* ------------------------------------------------------------------ equipment models (x along the long side unless noted) */
  var EQ = {};
  /* a row of racks along z from za, n racks of width rw, depth rd (x0 → x0 + rd), front facing −x ('w') or +x ('e') */
  EQ.rackRow = function (S, x0, y, za, n, rw, rd, rh, o) {
    var face = o.face || 'w', col = o.hd ? C.rackHd : C.rack, k = o.hd ? 'gpurack' : 'rack', zb = za + n * rw, x1 = x0 + rd, f = o.f || 0, L = o.L || 'int';
    var fm = face === 'w' ? { mw: M.rack, me: M.rear } : { me: M.rack, mw: M.rear };
    S.box(x0, y, za, x1, y + rh, zb, { c: col, t: C.rackT, m: M.plain, mw: fm.mw, me: fm.me, cw: face === 'w' ? col : mul(col, 1.08), ce: face === 'e' ? col : mul(col, 1.08), k: k, f: f, L: L, pick: 1, fg:4 });
    var slots=S.cabinets||(S.cabinets=[]),row={start:slots.length,n:n,w:rw,z:za},rowNo=(S.rackRows||0)+1;
    S.rackRows=rowNo;
    S.picks[S.picks.length-1].row=row;
    for(var j=0;j<n;j++)slots.push({index:slots.length,mod:S.mod,f:f,face:face,hd:!!o.hd,row:rowNo,number:j+1,x:x0,z:za+j*rw,y:y});
    // Solid hinges, recessed pulls and asset strips break the row into serviceable doors.
    for(var i=0;i<n;i++) {
      var xx=face==='w'?x0-.016:x1, zz=za+i*rw;
      S.box(xx,y+.86,zz+.053,xx+.016,y+1.24,zz+.082,{c:C.steel,k:k,L:L,f:f,m:M.steel,fg:4});
      S.box(xx,y+rh-.15,zz+.092,xx+.016,y+rh-.118,zz+.25,{c:i%4?C.steelL:C.busA,k:k,L:L,f:f,fg:NOEDGE|4});
    }
    /* plinth line and top cable entry */
    S.box(x0 + .05, y + rh, za + .05, x1 - .05, y + rh + .06, zb - .05, { c: C.rackT, k: k, f: f, L: L, fg: NOEDGE });
    return zb;
  };
  /* busway: a thin box along z with tap-off boxes */
  EQ.busway = function (S, x, y, za, zb, col, o) {
    var f = o.f || 0, L = o.L || 'int';
    S.box(x - .07, y, za, x + .07, y + .14, zb, { c: col, k: 'busway', f: f, L: L, m: M.steel, pick: 1 });
    for (var z = za + .5; z < zb - .3; z += (o.step || 1.2)) S.box(x - .12, y - .22, z, x + .12, y, z + .3, { c: mul(col, .85), k: 'busway', f: f, L: L, fg: NOEDGE });
  };
  /* cable tray (ladder) along z at height y */
  EQ.tray = function (S, x, y, za, zb, w, col, o) {
    S.box(x - w / 2, y, za, x + w / 2, y + .1, zb, { c: col, k: o.k || 'fibre', f: o.f || 0, L: o.L || 'int', m: M.tray, mt: M.tray, s: 1 + 4 + 8 + 16 + 32 });
  };
  /* fan wall module facing +z (into the hall) at z = zf; units of width uw */
  EQ.fanWall = function (S, x0, y, z0, uw, h, d, o) {
    var f = o.f || 0, L = o.L || 'int', z1 = z0 + d;
    S.box(x0, y, z0, x0 + uw, y + h, z1, { c: C.fanwall, k: 'crah', f: f, L: L, m: M.clad, mz: M.grille, cs: mix(C.fanwall, C.fanD, .25), pick: 1 });
    S.box(x0 + .1, y + .1, z0 - .02, x0 + uw - .1, y + h - .1, z0, { c: C.coilC, k: 'crah', f: f, L: L, m: M.coil, s: 8 });
    var nx = Math.max(1, Math.round(uw / 1.15)), ny = Math.max(2, Math.round(h / 1.15)), r = Math.min(uw / nx, h / ny) * .4;
    for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) {
      var cx = x0 + (i + .5) * uw / nx, cy = y + (j + .5) * h / ny;
      // All four parts share a centre in the XY plane. z1 is the discharge face, not an elevation.
      S.disc(cx, cy, z1 + .014, r * 1.13, 'z', { c: C.steel, k: 'crah', f: f, L: L, m: M.steel, seg: 16 });
      S.disc(cx, cy, z1 + .026, r * 1.05, 'z', { c: C.fanD, k: 'crah', f: f, L: L, seg: 16 });
      if (o.fans) S.fan(cx, cy, z1 + .045, r * .96, 5, { k: 'crah', f: f, L: L, ax: 1, s: 4.5, a0: (i * 7 + j * 3) % 6, c: [166, 183, 194] });
      S.rect('z',z1+.079,cx-r*1.07,cy-r*1.07,cx+r*1.07,cy+r*1.07,{c:C.steelL,k:'crah',f:f,L:L,m:45,fg:NOEDGE});
      S.disc(cx, cy, z1 + .061, r * .22, 'z', { c: C.steelL, k: 'crah', f: f, L: L, m: M.steel, seg: 9 });
    }
  };
  /* perimeter CRAH (chilled water) or CRAC (DX) unit, front facing −z */
  EQ.crah = function (S, x0, y, z0, w, d, h, o) {
    var f = o.f || 0, L = o.L || 'int', c = o.dx ? C.crac : C.fanwall;
    S.box(x0, y, z0, x0 + w, y + h, z0 + d, { c: c, k: 'crah', f: f, L: L, m: M.clad, mn: M.grille, mt: M.grille, pick: 1 });
    S.box(x0 + .15, y + h * .55, z0 - .02, x0 + w - .15, y + h * .62, z0, { c: C.screen, k: 'crah', f: f, L: L, m: M.screen, s: 8, fg: NOEDGE });
  };
  /* in-row cooler: a rack-sized unit inside the row */
  EQ.inrow = function (S, x0, y, za, rd, h, o) {
    S.box(x0, y, za, x0 + rd, y + h, za + .3, { c: C.fanwall, k: 'crah', f: o.f || 0, L: o.L || 'int', m: M.grille, pick: 1 });
  };
  /* coolant distribution unit */
  EQ.cdu = function (S, x0, y, z0, o) {
    var f = o.f || 0, L = o.L || 'int', w = o.w || 1.2, d = o.d || 1.2, h = 2.2;
    S.box(x0, y, z0, x0 + w, y + h, z0 + d, { c: C.cduF, k: 'cdu', f: f, L: L, m: M.cubicle, mt: M.grille, pick: 1 });
    S.box(x0 + .1, y + h - .45, z0 - .02, x0 + w - .1, y + h - .15, z0, { c: C.cdu, k: 'cdu', f: f, L: L, s: 8, fg: NOEDGE });
    S.box(x0 + w * .3, y + 1.3, z0 - .02, x0 + w * .7, y + 1.6, z0, { c: C.screen, k: 'cdu', f: f, L: L, m: M.screen, s: 8, fg: NOEDGE });
  };
  /* electrical line-up along x: n cubicles of width cw (one box with seams) */
  EQ.lineup = function (S, x0, y, z0, n, cw, d, h, kind, col, o) {
    var f = o.f || 0, L = o.L || 'int', mat = kind === 'batt' ? M.batt : M.cubicle, x1 = x0 + n * cw;
    S.box(x0, y, z0, x1, y + h, z0 + d, { c: col, t: mul(col, .92), k: kind, f: f, L: L, m: M.plain, mn: mat, mz: o.both ? mat : M.plain, pick: 1 });
    if (kind === 'ups') for (var i = 0; i < n; i += 3) S.box(x0 + i * cw + .1, y + 1.55, z0 - .02, x0 + i * cw + .5, y + 1.8, z0, { c: C.screen, k: kind, f: f, L: L, m: M.screen, s: 8, fg: NOEDGE });
    S.box(x0 - .02, y + h, z0, x1 + .02, y + h + .08, z0 + d, { c: mul(col, .7), k: kind, f: f, L: L, fg: NOEDGE });
    return x1;
  };
  /* water-cooled chiller (barrels + compressor + panel) along x */
  EQ.chiller = function (S, x, y, z, l, w, h, o) {
    var f = o.f || 0, L = o.L || 'int', r = w * .24;
    S.box(x, y, z, x + l, y + .3, z + w, { c: C.skid, k: 'chiller', f: f, L: L, m: M.steel });
    S.cylH('x', x + .4, x + l - .4, z + w * .28, y + .3 + r + .05, r, { c: C.chill, e: C.chillD, k: 'chiller', f: f, L: L, m: M.tank, pick: 1, seg: 14 });
    S.cylH('x', x + .4, x + l - .4, z + w * .72, y + .3 + r + .05, r, { c: C.chill, e: C.chillD, k: 'chiller', f: f, L: L, m: M.tank, pick: 1, seg: 14 });
    S.cyl(x + l * .5, y + .3 + 2 * r, z + w * .5, w * .22, h - .3 - 2 * r, { c: C.chillD, k: 'chiller', f: f, L: L, seg: 12, pick: 1 });
    S.box(x + l - 1, y + .3, z - .4, x + l - .2, y + 1.9, z - .05, { c: C.lv, k: 'chiller', f: f, L: L, m: M.cubicle });
  };
  /* end-suction pump on a skid; motor along x */
  EQ.pump = function (S, x, y, z, o) {
    var f = o.f || 0, L = o.L || 'int', k = o.k || 'pump', col = o.col || C.pump;
    S.box(x, y, z, x + 1.7, y + .2, z + .9, { c: C.skid, k: k, f: f, L: L, m: M.steel });
    S.cylH('x', x + .15, x + .95, z + .45, y + .62, .3, { c: C.motor, k: k, f: f, L: L, seg: 12, pick: 1 });
    S.cyl(x + 1.25, y + .2, z + .45, .34, .62, { c: col, k: k, f: f, L: L, seg: 12, pick: 1 });
  };
  /* cooling tower cell (counter-flow), w × d, fan stack on top */
  EQ.tower = function (S, x, y, z, w, d, o) {
    var f = o.f || 0, L = o.L || 'site', h = 4.6;
    S.box(x, y, z, x + w, y + .6, z + d, { c: C.towerD, k: 'tower', f: f, L: L, m: M.conc });
    S.box(x + .1, y + .6, z + .1, x + w - .1, y + h, z + d - .1, { c: C.tower, k: 'tower', f: f, L: L, m: M.tower, mt: M.grille, pick: 1 });
    var cx = x + w / 2, cz = z + d / 2, r = Math.min(w, d) * .4;
    S.cyl(cx, y + h, cz, r, 1.7, { c: C.ring, k: 'tower', f: f, L: L, seg: 20, cap: false, m: M.clad });
    S.disc(cx, y + h + .55, cz, r * .98, 'y', { c: C.blade, k: 'tower', f: f, L: L, seg: 20 });
    if (o.fans !== false) S.fan(cx, y + h + .7, cz, r * .92, 6, { k: 'tower', f: f, L: L, s: 2.4, a0: o.a0 || 0, c: [52, 84, 98] });
    // Fan guards, steel posts, a service ladder and safety rails.
    var bar={c:C.steel,k:'tower',f:f,L:L,m:M.steel,seg:5};
    S.cyl(cx,y+h+1.68,cz,r+.04,.12,Object.assign({},bar,{cap:false,seg:24}));
    for(var i=0;i<4;i++){
      var dx=Math.sin(i*Math.PI/4)*r, dz=Math.cos(i*Math.PI/4)*r;
      S.pipe([[cx-dx,y+h+1.75,cz-dz],[cx+dx,y+h+1.75,cz+dz]],.04,bar);
    }
    [x+.23,x+w-.23].forEach(function(xu){
      S.pipe([[xu,y+.15,z+d-.1],[xu,y+h+1,z+d-.1],[xu,y+h+1,z+.1],[xu,y+.15,z+.1]],.065,bar);
    });
    S.pipe([[x+.25,y+h+1,z+d-.1],[x+w-.25,y+h+1,z+d-.1]],.057,bar);
    for(var j=0;j<2;j++)S.cyl(x+.85+j*.59,y,z+d+.14,.046,h+1,bar);
    for(var j=0;j<15;j++)S.cylH('x',x+.85,x+1.44,z+d+.14,y+.2+j*.33,.036,bar);
    return [cx, y + h + 1.7, cz, r];
  };
  /* dry cooler / air-cooled condenser or chiller: coil sides (V-type), fans on top */
  EQ.dryCooler = function (S, x, y, z, w, d, o) {
    var f = o.f || 0, L = o.L || 'site', k = o.k || 'dry', h = o.h || 2.4, col = o.col || C.dry;
    S.box(x, y, z, x + w, y + .4, z + d, { c: C.steelL, k: k, f: f, L: L, m: M.steel });
    S.box(x, y + .4, z, x + w, y + h, z + d, { c: col, k: k, f: f, L: L, m: M.coil, mt: M.grille, mw: M.clad, me: M.clad, pick: 1 });
    var nf = Math.max(1, Math.round(w / 2.3)), nz = d > 2 ? 2 : 1, r = Math.min(w / nf, d / nz) * .42, out = [];
    for (var a = 0; a < nf; a++) for (var b = 0; b < nz; b++) {
      var fx = x + (a + .5) * w / nf, fz = z + (b + .5) * d / nz;
      S.cyl(fx, y + h, fz, r, .35, { c: C.ring, k: k, f: f, L: L, seg: 14, cap: false, m: M.clad });
      S.disc(fx, y + h + .05, fz, r * .97, 'y', { c: C.blade, k: k, f: f, L: L, seg: 14 });
      if (o.fans !== false) S.fan(fx, y + h + .2, fz, r * .9, 5, { k: k, f: f, L: L, s: 3.6, a0: (a * 1.3 + b) % 6, c: [60, 70, 88] });
      S.rect('y',y+h+.354,fx-r,fz-r,fx+r,fz+r,{c:C.steel,k:k,f:f,L:L,m:45,fg:NOEDGE});
      out.push([fx, y + h + .35, fz, r]);
    }
    return out;
  };
  /* containerised genset along z: radiator end at za (north), exhaust stack with silencer, fuel day tank base */
  EQ.genset = function (S, x0, z0, x1, z1, hgt, o) {
    var L = 'site', w = x1 - x0;
    S.box(x0 - .1, 0, z0 - .1, x1 + .1, .35, z1 + .1, { c: C.fuel, k: 'gen', L: L, m: M.steel });   /* day tank base */
    S.box(x0, .35, z0 + 1.8, x1, .35 + hgt, z1, { c: C.gen, k: 'gen', L: L, m: M.gen, mt: M.roof, pick: 1 });
    S.box(x0, .35, z0, x1, .35 + hgt, z0 + 1.8, { c: C.genD, k: 'gen', L: L, m: M.louvre, mt: M.grille, pick: 1 });
    S.box(x0 + .2, .35 + hgt, z0 + .2, x1 - .2, .35 + hgt + .05, z0 + 1.6, { c: mul(C.genD, .7), k: 'gen', L: L, m: M.grille, fg: NOEDGE });
    var sx = (x0 + x1) / 2, sz = z0 + 3.2;
    S.cylH('z', sz - 1, sz + 1, sx, .35 + hgt + .45, .38, { c: C.steelL, k: 'gen', L: L, m: M.steel, seg: 12 });
    S.cyl(sx, .35 + hgt, sz + .8, .22, 2.6, { c: C.stack, k: 'gen', L: L, seg: 10, pick: 1 });
    return [sx, .35 + hgt + 2.6, sz + .8];
  };
  /* MV/LV transformer in a louvred enclosure (cast resin) or oil-filled with radiators */
  EQ.txKiosk = function (S, x0, z0, s, o) {
    S.box(x0 - .25, 0, z0 - .25, x0 + s + .25, .25, z0 + s + .25, { c: C.pave, k: 'tx', m: M.conc, fg: NOEDGE });
    S.box(x0, .25, z0, x0 + s, 3, z0 + s, { c: C.tx, k: 'tx', m: M.louvre, mt: M.roof, pick: 1 });
    S.box(x0 - .08, 3, z0 - .08, x0 + s + .08, 3.12, z0 + s + .08, { c: C.subR, k: 'tx', fg: NOEDGE });
  };
  EQ.txOil = function (S, x0, z0, l, w, h, o) {
    var k = o.k || 'sub';
    S.box(x0 - .6, 0, z0 - .6, x0 + l + 3.2, .3, z0 + w + .6, { c: C.pave, k: k, m: M.conc, fg: NOEDGE });
    S.box(x0, .3, z0, x0 + l, .3 + h, z0 + w, { c: C.ptx, k: k, m: M.steel, pick: 1 });
    S.box(x0 + l + .2, .8, z0 + .3, x0 + l + 2.4, h - .1, z0 + w - .3, { c: C.txF, k: k, m: M.fins, mt: M.fins });
    S.cylH('z', z0 + .5, z0 + w - .5, x0 + 1.2, h + 1.2, .5, { c: C.ptx, k: k, seg: 10 });
    for (var b = 0; b < 3; b++) S.cyl(x0 + 2.4 + b * (l - 3) / 2, .3 + h, z0 + w / 2, .14, o.big ? 3.4 : 2.4, { c: C.ins, k: k, seg: 8, m: M.insul });
  };
  /* BESS container with its HVAC unit */
  EQ.bess = function (S, x0, z0, o) {
    S.box(x0, 0, z0, x0 + 12.2, 2.9, z0 + 2.44, { c: C.bess, k: 'bess', m: M.cont, mt: M.roof, pick: 1 });
    S.box(x0 + .2, 2.2, z0 + 2.44, x0 + 12, 2.45, z0 + 2.48, { c: C.bessS, k: 'bess', fg: NOEDGE });
    S.box(x0 + 12.2, .4, z0 + .4, x0 + 12.9, 2.4, z0 + 2, { c: C.fanwall, k: 'bess', m: M.grille });
  };
  // Forked broadleaf crowns with clustered outer leaves and a shaded lower canopy.
  EQ.tree = function(S,x,z,seed,sc){
    var rnd=rng(Math.ceil(seed()*1000000)),k=sc||1,r=(1.78+1.48*rnd())*k,h=(1.78+1.42*rnd())*k;
    var col=C.leaf[Math.floor(rnd()*C.leaf.length)],phase=rnd()*TAU;
    var trunk={c:mul(C.trunk,.76),k:'tree',seg:7,fg:NOEDGE},leaf={k:'tree',m:M.leaf,jit:.45};
    var n=5+Math.floor(rnd()*3),dx=.31*k*(rnd()-.5),dz=.29*k*(rnd()-.5);
    S.pipe([[x,-.16,z],[x+dx,h*.68,z+dz],[x,h+r*.78,z]],.144*k,trunk);
    for(var i=0;i<n;i++){
      var a=phase+TAU*i/n,d=r*(.44+rnd()*.39),px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;
      var y=h+r*(.51+rnd()*.59),mx=(x+px)*.5,mz=(z+pz)*.5;
      S.pipe([[x+dx,h*(.57+i/n*.36),z+dz],[mx,h+.29*r,mz],[px,y,pz]],k*.062,trunk);
      leaf.c=mul(col,.83+rnd()*.27);
      S.blob(px,y,pz,r*(.408+rnd()*.292),.84+rnd()*.35,leaf,rnd);
      if(i%2===0){
        leaf.c=mul(col,.93+.29*rnd());
        S.blob(mx+.24*r*Math.sin(a),y+.436*r,mz,r*.526,1.13,leaf,rnd);
      }
    }
    leaf.c=mix(col,[212,213,131],.1);
    S.blob(x,h+r*1.44,z,r*.612,.964,leaf,rnd);
  };
  EQ.car = function(S,x,z,ang,col){
    // Reuse the moving car mesh and its ground contact shadow at parking bays.
    (S.parked||(S.parked=[])).push({type:'car',pts:[[x,.02,z],[x,.02,z]],mode:'still',spd:0,col:col,yaw:ang,ph:0,L:'site',f:0});
  };
  EQ.lamp = function (S, x, z, h, o) {
    S.cyl(x, 0, z, .07, h, { c: C.steel, k: 'lamp', seg: 6, fg: NOEDGE });
    S.box(x - .1, h - .05, z - .1, x + (o && o.arm || .9), h + .08, z + .1, { c: C.steel, k: 'lamp', fg: NOEDGE });
    S.box(x + (o && o.arm || .9) - .35, h - .1, z - .15, x + (o && o.arm || .9), h - .02, z + .15, { c: C.lamp, k: 'lamp', m: M.glow, fg: NOEDGE });
  };
  EQ.person = function (S, x, z, col, o) {
    var L = o && o.L || 'site', f = o && o.f || 0, y = o && o.y || 0;
    function shape(c){return {c:c,k:'people',L:L,f:f,seg:8,fg:NOEDGE};}
    var seated=o&&o.seated, denim=shape(rgb('#2C3142'));
    (S.staff||(S.staff=[])).push({type:seated?'operator':'person',pts:[[x,y,z],[x,y,z]],mode:'still',spd:0,col:col||C.person,L:L,f:f,yaw:Math.PI});
    if(seated){
      S.cyl(x,y,z,.046,.48,denim);
      S.box(x-.227,y+.415,z-.21,x+.227,y+.479,z+.2,denim);
      S.box(x-.208,y+.49,z+.162,x+.208,y+.996,z+.223,denim);
      for(var i=0;i<5;i++){
        var theta=i*TAU/5, xx=x+.296*Math.sin(theta), zz=z+.296*Math.cos(theta);
        S.pipe([[x,y+.113,z],[xx,y+.067,zz]],.019,denim);
        S.cyl(xx,y+.012,zz,.033,.057,denim);
      }
    }
  };
  /* lattice transmission tower; returns the six conductor attachment points */
  EQ.pylon = function (S, x, z, h, w0, o) {
    var k = o.k || 'sub', segs = Math.max(5, Math.round(h / 5)), pts = [], bw = .14;
    function cn(y, i) { var w = w0 * (1 - .72 * y / h) / 2, sx = i === 0 || i === 3 ? -1 : 1, sz = i < 2 ? -1 : 1; return [x + sx * w, y, z + sz * w]; }
    for (var s = 0; s < segs; s++) {
      var ya = h * s / segs, yb = h * (s + 1) / segs;
      for (var i = 0; i < 4; i++) { var j = (i + 1) % 4; S.pipe([cn(ya, i), cn(yb, i)], bw, { c: C.steel, k: k, seg: 4 }); S.pipe([cn(ya, i), cn(yb, j)], bw * .55, { c: C.steelL, k: k, seg: 4 }); }
    }
    [.66, .8, .94].forEach(function (fy, ai) {
      var y = h * fy, arm = w0 * (1.15 - ai * .12);
      S.pipe([[x, y, z - arm], [x, y, z + arm]], bw * 1.2, { c: C.steel, k: k, seg: 4 });
      [-1, 1].forEach(function (sd) { S.pipe([[x, y, z + sd * arm], [x, y - 2.2, z + sd * arm]], .09, { c: C.ins, k: k, seg: 6, m: M.insul }); pts.push([x, y - 2.2, z + sd * arm]); });
    });
    S.pick([x - w0 / 2, 0, z - w0 * 1.15, x + w0 / 2, h, z + w0 * 1.15], k, 0, 'site');
    return pts;
  };
  /* sagging conductor between two points */
  EQ.wire = function (S, a, b, sag, o) {
    var pts = []; for (var i = 0; i <= 14; i++) { var s = i / 14; pts.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s - sag * 4 * s * (1 - s), a[2] + (b[2] - a[2]) * s]); }
    S.pipe(pts, o.r || .05, { c: C.wire, k: o.k || 'sub', seg: 4, fg: NOEDGE });
    return pts;
  };

  /* box turned about the vertical axis through (cx, cz) by yaw (open cabinet doors, vehicles, angled furniture) */
  Scene.prototype.boxY = function (cx, y0, cz, w, h, d, yaw, o) {
    var q = opt(this, o), B = q.B, c = o.c || C.wall, ct = o.t || c, cs = Math.cos(yaw), sn = Math.sin(yaw), hw = w / 2, hd = d / 2, m = q.m, fg = q.fg;
    function P(x, y, z) { return [cx + x * cs + z * sn, y, cz - x * sn + z * cs]; }
    function N(x, z) { return [x * cs + z * sn, 0, -x * sn + z * cs]; }
    var y1 = y0 + h;
    quad(B, [P(-hw, y1, hd), P(hw, y1, hd), P(hw, y1, -hd), P(-hw, y1, -hd)], [0, 1, 0], ct, q.A, w, d, q.k, q.f, o.mt == null ? m : o.mt, fg);
    quad(B, [P(-hw, y0, hd), P(hw, y0, hd), P(hw, y1, hd), P(-hw, y1, hd)], N(0, 1), o.cs || c, q.A, w, h, q.k, q.f, o.mz == null ? m : o.mz, fg);
    quad(B, [P(hw, y0, -hd), P(-hw, y0, -hd), P(-hw, y1, -hd), P(hw, y1, -hd)], N(0, -1), c, q.A, w, h, q.k, q.f, o.mn == null ? m : o.mn, fg);
    quad(B, [P(hw, y0, hd), P(hw, y0, -hd), P(hw, y1, -hd), P(hw, y1, hd)], N(1, 0), c, q.A, d, h, q.k, q.f, m, fg);
    quad(B, [P(-hw, y0, -hd), P(-hw, y0, hd), P(-hw, y1, hd), P(-hw, y1, -hd)], N(-1, 0), c, q.A, d, h, q.k, q.f, m, fg);
  };
  /* label tags along flows: shown while their group is lit (value tags: 20 kV out, chilled water 14 °C, carrier fibre in …) */
  Scene.prototype.tag = function (gr, p, txt, o) { if (gr == null) return; (this.tags = this.tags || []).push({ gr: gr, p: p, t: txt, f: (o && o.f) || 0, L: (o && o.L) || 'site', mod: this.mod, c: o && o.c }); };

  /* ------------------------------------------------------------------ actor meshes (instanced: people, workers, cars, trucks, birds) */
  function AM() { this.v = []; this.ix = []; }
  AM.prototype.box = function (x0, y0, z0, x1, y1, z1, c, fl) {
    var me = this, F2 = [[[0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]], [[0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]],
      [[0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]], [[0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]],
      [[1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]], [[-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]]];
    F2.forEach(function (fc) { var b = me.v.length; fc[1].forEach(function (p) { me.v.push({ p: p, n: fc[0], c: c, f: fl || 0 }); }); me.ix.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  };
  AM.prototype.tri = function (a, b, c, col, fl) { var i = this.v.length, n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])); [a, b, c].forEach(function (p) { this.v.push({ p: p, n: n, c: col, f: fl || 0 }); }, this); this.ix.push(i, i + 1, i + 2, i, i + 2, i + 1); };
  AM.prototype.pack = function () {
    var n = this.v.length, ab = new ArrayBuffer(n * 24), f = new Float32Array(ab), i8 = new Int8Array(ab), u8 = new Uint8Array(ab);
    this.v.forEach(function (q, i) { var o = i * 6, b = i * 24; f[o] = q.p[0]; f[o + 1] = q.p[1]; f[o + 2] = q.p[2]; i8[b + 12] = q.n[0] * 127; i8[b + 13] = q.n[1] * 127; i8[b + 14] = q.n[2] * 127;
      if (q.c) { u8[b + 16] = q.c[0]; u8[b + 17] = q.c[1]; u8[b + 18] = q.c[2]; u8[b + 19] = 255; } f[o + 5] = q.f; });
    return { v: ab, n: n, ix: new Uint16Array(this.ix) };
  };
  var GLS=rgb('#37506A'),TYRE=rgb('#1E2026'),WHITE=rgb('#E6E8E6'),CHROME=rgb('#9BA6AC'),
      RUBBER=rgb('#121A21'),TINT=rgb('#212F3A'),REAR=rgb('#BF3029'),AMBER=rgb('#F9AF46');
  // Vehicles point down local +Z. Axles, hubs and spoke faces share the same wheel centre.
  function wheel(a,s,z,r,x){
    var n=20,dx=r*.34;
    function ring(x1,r1,x2,r2,c){
      var base=a.v.length;
      for(var i=0;i<n;i++){
        var t=TAU*i/n,si=Math.sin(t),cs=Math.cos(t),u=base+i*2,v=base+(i+1)%n*2;
        var norm0=norm([s*(r1-r2),Math.abs(x2-x1)*cs,Math.abs(x2-x1)*si]);
        a.v.push({p:[x1*s,r+r1*cs,z+r1*si],n:norm0,c:c,f:0},{p:[x2*s,r+r2*cs,z+r2*si],n:norm0,c:c,f:0});
        a.ix.push(u,v,u+1,u+1,v,v+1);
      }
    }
    ring(x-dx,r*.78,x-dx*.67,r,TYRE); ring(x-dx*.67,r,x+dx*.71,r,TYRE);
    ring(x+dx*.71,r,x+dx,r*.91,RUBBER);ring(x+dx,r*.91,x+dx,r*.648,TYRE);
    ring(x+dx,r*.648,x+dx+.008,r*.558,CHROME);ring(x+dx,r*.559,x+dx,0,TINT);
    ring(x+dx+.016,r*.296,x+dx+.016,0,CHROME);
    for(var j=0;j<6;j++){
      var t=TAU*j/6,pt=function(t,r1){return [(x+dx+.011)*s,r+Math.cos(t)*r*r1,z+Math.sin(t)*r*r1];};
      a.tri(pt(t,.144),pt(t-.192,.59),pt(t+.141,.59),CHROME);
    }
  }
  function tyreShade(a,x,z){
    var n=28,base=a.v.length;
    a.v.push({p:[0,.036,0],n:[0,1,0],c:RUBBER,f:8});
    for(var i=0;i<n;i++){
      var t=TAU*i/n,xx=Math.sin(t),zz=Math.cos(t);
      a.v.push({p:[x*Math.sign(xx)*Math.pow(Math.abs(xx),.48),.036,z*Math.sign(zz)*Math.pow(Math.abs(zz),.48)],n:[0,1,0],c:RUBBER,f:9});
      a.ix.push(base,base+i+1,base+(i+1)%n+1);
    }
  }
  function bodyPanel(a,p,q,r,s,c,f){
    a.tri(p,q,r,c,f);a.tri(r,s,p,c,f);
  }
  // Longitudinal sections of a hatchback, with a raked windscreen and shoulder.
  function car(){
    var a=new AM();tyreShade(a,1.34,2.64);
    var hull=[[-2.15,.74,.88],[-1.97,.91,.97],[-1.45,.936,.99],[.71,.938,.94],[1.69,.92,.82],[2.083,.85,.738],[2.213,.693,.704]];
    function p(i,k,s){
      var q=hull[i],w=q[1],y=q[2];
      return [[s*w*.913,.235,q[0]],[s*w,.398,q[0]],[s*w,y-.108,q[0]],[s*w*.93,y,q[0]],[0,y+.045,q[0]]][k];
    }
    a.box(-.79,.22,-1.97,.79,.59,2.117,RUBBER);
    [-1,1].forEach(function(s){
      for(var i=0;i<hull.length-1;i++)for(var j=0;j<4;j++){
        bodyPanel(a,p(i,j,s),p(i,j+1,s),p(i+1,j+1,s),p(i+1,j,s),j===0?TINT:null);
      }
      bodyPanel(a,[.832*s,.968,-1.79],[.702*s,1.469,-1.15],[.703*s,1.47,.477],[.86*s,.94,1.24],TINT,6);
      bodyPanel(a,[.88*s,.94,-.214],[.719*s,1.483,-.214],[.711*s,1.488,-.079],[.875*s,.94,-.079],RUBBER);
      bodyPanel(a,[.862*s,.94,1.251],[.713*s,1.493,.479],[.701*s,1.498,.393],[.859*s,.94,1.132],null);
      bodyPanel(a,[.872*s,.94,-1.86],[.724*s,1.493,-1.13],[.711*s,1.49,-.919],[.856*s,.94,-1.49],null);
      for(var j=0;j<2;j++)a.box(s*.941,.786,-1.14+j*1.126,s*.962,.825,-.92+j*1.126,CHROME);
      a.box(s*.922,.411,-.189,s*.942,.951,-.177,TINT);
      a.box(s*.811,.961,.821,s*1.064,1.076,.984,TINT);
      a.box(s*.484,.557,2.07,s*.838,.72,2.175,WHITE,7);
      a.box(s*.681,.59,-2.146,s*.819,.826,-1.93,REAR,7);
      wheel(a,s,-1.417,.322,.879);wheel(a,s,1.423,.322,.879);
    });
    bodyPanel(a,[-.827,.94,1.223],[.827,.94,1.223],[.686,1.47,.464],[-.686,1.47,.464],GLS,6);
    bodyPanel(a,[-.823,.966,-1.79],[-.691,1.482,-1.14],[.691,1.482,-1.14],[.823,.966,-1.79],GLS,6);
    a.box(-.704,1.458,-1.14,.704,1.52,.47,null);
    a.box(-.72,.351,-2.144,.72,.933,-2.04,null);
    a.box(-.699,.348,2.112,.699,.697,2.218,null);
    a.box(-.452,.45,2.218,.452,.627,2.239,RUBBER);
    a.box(-.22,.427,2.24,.22,.526,2.255,WHITE);
    a.box(-.22,.412,-2.163,.22,.529,-2.141,WHITE);
    return a.pack();
  }
  function truck(){
    var a=new AM();tyreShade(a,1.64,5.07);
    a.box(-1.04,.546,-4.506,1.04,1.127,4.63,RUBBER);
    a.box(-1.171,.716,2.6,1.171,2.94,4.618,null);
    a.box(-1.042,1.84,4.616,1.042,2.73,4.635,GLS,6);
    a.box(-1.233,.724,4.57,1.233,.947,4.672,CHROME);
    a.box(-.896,.965,4.598,.896,1.714,4.661,RUBBER);
    for(var j=0;j<7;j++)a.box(-.882,1.018+j*.096,4.668,.882,1.043+j*.096,4.686,CHROME);
    a.box(-1.233,1.11,-4.6,1.233,3.767,2.412,WHITE);
    a.box(-1.251,1.05,-4.609,1.251,1.166,2.42,CHROME);
    a.box(-1.25,3.741,-4.611,1.25,3.828,2.424,CHROME);
    [-1,1].forEach(function(s){
      bodyPanel(a,[1.04*s,2.93,2.71],[1.04*s,3.677,2.71],[1.04*s,2.93,4.27],[1.04*s,2.94,4.27],null);
      a.box(s*1.174,1.807,3.125,s*1.196,2.711,4.494,TINT,6);
      a.box(s*1.17,1.44,3.091,s*1.205,1.514,3.336,RUBBER);
      a.box(s*1.067,1.96,4.264,s*1.4,2.011,4.33,RUBBER);
      a.box(s*1.335,1.953,4.221,s*1.51,2.433,4.331,TINT);
      a.box(s*.92,1.013,4.62,s*1.16,1.25,4.68,WHITE,7);
      a.box(s*.895,1.016,-4.681,s*1.143,1.216,-4.6,REAR,7);
      a.box(s*1.23,1.481,-4.52,s*1.253,1.565,2.359,AMBER);
      a.box(s*1.23,2.06,-4.52,s*1.25,2.346,2.359,null);
      a.box(s*1.04,.48,-1.201,s*1.17,.884,2.114,CHROME);
      for(var j=0;j<26;j++)a.box(s*1.233,1.146,-4.561+j*.274,s*1.246,3.743,-4.528+j*.274,[197,205,209]);
      for(var j=0;j<6;j++)a.box(s*1.252,1.187,-4.432+j*1.329,s*1.276,1.256,-4.21+j*1.329,AMBER,7);
      a.box(s*.682,1.123,-4.642,s*.723,3.679,-4.59,CHROME);
      wheel(a,s,-3.43,.478,1.066);wheel(a,s,-2.253,.478,1.066);wheel(a,s,3.619,.478,1.066);
    });
    bodyPanel(a,[-1.04,2.934,4.25],[1.04,2.934,4.25],[1.04,3.676,2.71],[-1.04,3.676,2.71],null);
    return a.pack();
  }
  function bird() {
    var a = new AM(), c = rgb('#3B3F4A');
    a.box(-.05, -.04, -.18, .05, .04, .16, c, 0); a.tri([-.04, 0, -.06], [-.42, .02, .02], [-.04, 0, .08], c, 3); a.tri([.04, 0, -.06], [.04, 0, .08], [.42, .02, .02], c, 4);
    return a.pack();
  }
  var ACT = function () { return { person: g.DC3DStaff(AM,'person'), worker: g.DC3DStaff(AM,'worker'), operator: g.DC3DStaff(AM,'operator'), inspector: g.DC3DStaff(AM,'inspector'), car: car(), truck: truck(), bird: bird() }; };

  g.DC3DGeo = { elbows: elbows, Scene: Scene, KIND: KIND, KI: KI, LM: LM, C: C, M: M, EQ: EQ, NOEDGE: NOEDGE, NOAO: NOAO, rng: rng, cl: cl, part: part, mul: mul, mix: mix, rgb: rgb, norm: norm, cross: cross, ACT: ACT };
})(window);
