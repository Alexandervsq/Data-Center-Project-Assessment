/* Project Technology Simulation: 3D model of the facility (site v3.4, 2026-12).
   A dependency-free WebGL view that builds a typical data-center campus from the design basis of the slide: data-hall building(s)
   with their storeys, electrical rooms (LV, UPS, batteries), transformer and generator yards, fuel farm, PLN substation or switching
   kiosk, BESS, cooling plant (towers, chillers, dry coolers, storage tank, pumps), security perimeter, NOC and landscaping.
   The massing follows typical Indonesian projects: multi-storey colocation buildings in Jakarta, two-building hyperscale campuses
   such as PDG JC3 (Bekasi, dual PLN feeds) and low-rise high-density AI halls such as EDGNEX by DAMAC (Jakarta). Every count and
   size comes from the assessment engine; the drawing itself is indicative.
   Each slide is a lens on the same model: its own systems keep their colours, the rest is greyed; clicking equipment opens its
   panel, the process-flow steps light their equipment and move the camera. Rendering stops while the slide is hidden, scrolled away
   or covered by a panel. Public API: window.DC3D = { ok, attach, motion, flow }. */
(function (g) {
  'use strict';
  var TC = g.TC; if (!TC || !TC.lib) return;
  var L = TC.lib, t = L.t, F = L.F, te = L.te, esc = L.e;
  var PI = Math.PI, TAU = 2 * PI;

  /* ================================================================ helpers */
  function cl(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mul(c, k) { return [cl(Math.round(c[0] * k), 0, 255), cl(Math.round(c[1] * k), 0, 255), cl(Math.round(c[2] * k), 0, 255)]; }
  function rgba(c, a) { return [c[0], c[1], c[2], a]; }
  function rng(s) { return function () { s = s + 0x6D2B79F5 | 0; var x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
  function part(T, n, b) { return Math.floor(T * (b + 1) / n) - Math.floor(T * b / n); }   /* share b of T spread over n */
  function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  var C = (function (o) { Object.keys(o).forEach(function (k) { o[k] = Array.isArray(o[k]) ? o[k].map(rgb) : rgb(o[k]); }); return o; })({
    land: '#E1E6DC', lawn: '#C9DEBB', pave: '#D8DBE2', yard: '#CBCFD8', road: '#848A9A', mark: '#F2F3F7', park: '#979DAB', cable: '#D9C08A',
    wall: '#EDEFF5', wallE: '#A9B0C4', plinth: '#B3B9CA', brand: '#3F3CBB', roof: '#D5D9E2', parapet: '#E3E6EE', core: '#CDD2DE', louvre: '#7B8297', louvreL: '#A9AFC0', win: '#6E92B5', glass: '#9CC6E6',
    ghost: '#A8C1E0', ghostE: '#4F65A0', slab: '#E0E3EB', hallF: '#EEF0F7', elecF: '#F6ECD6', galF: '#D6EFF7', corF: '#E4E6ED', cold: '#C2E8F4', part: '#F3F4F9', partE: '#A3AABE',
    rack: '#2B2E46', rackHd: '#1A1833', seam: '#5C6182', led: '#22D3EE', ledHd: '#A3E635', hot: '#E5534B', busA: '#E39B1B', busB: '#3F8FD0',
    fanwall: '#D6EEF6', fanD: '#0B6F88', crac: '#E4DCFA', cdu: '#0B7F99', manS: '#0EA5C6', manR: '#E5806E',
    ups: '#F2F3F9', upsT: '#E39B1B', batt: '#383C56', lv: '#E4E7F0', lvT: '#E39B1B', mv: '#D2D7E5',
    gen: '#EBC26A', genR: '#5B6074', stack: '#4A4F62', skid: '#4A4F62', tx: '#CBD0DC', txT: '#E39B1B', fuel: '#F0DCB2', bund: '#BCC1CE',
    tower: '#DCEFF5', towerL: '#8FC0D0', ring: '#0EA5C6', blade: '#16404F', dry: '#CFE8F0', coil: '#7DB9CB', chill: '#0EA5C6', chillD: '#0A6F87', pump: '#0B7F99', tes: '#F3F8FB', tesB: '#0EA5C6', pipeS: '#0EA5C6', pipeR: '#86D7E8',
    sub: '#DCE0EA', subR: '#4F5B7A', ptx: '#8A92A6', fin: '#6F778C', steel: '#7C849A', wire: '#4B5166', bess: '#F2F4F8', bessS: '#16A34A',
    fence: '#6E758A', mesh: '#8F96AA', guard: '#E6E8F0', barrier: '#E5534B', cam: '#5D6280', fire: '#D9433B', fireL: '#F2D3CF', agent: '#E5534B',
    trunk: '#8A6A4C', leaf: ['#72B05E', '#5FA055', '#86BF6C', '#69A85B'], car: ['#5D6280', '#C9CDD8', '#3F3CBB', '#E9EBF2', '#8A90A6', '#B0302A', '#2E6F8E'],
    noc: '#1D2140', nocS: '#38BDF8', desk: '#D9DCE6', mmr: '#3B1D7A', fibre: '#7C3AED', earth: '#8A6A2C', sh: '#1E2240'
  });

  /* object kinds: each slide maps them to its own panels ('@air' = the air-side unit of the design, 'CARD/panel' = another slide) */
  var KIND = ['site', 'road', 'tree', 'car', 'bldg', 'core', 'slab', 'office', 'hallfloor',
    'sub', 'cable', 'mvsg', 'tx', 'lv', 'gen', 'fuel', 'ldb', 'bess', 'ups', 'batt', 'busway', 'earth',
    'rack', 'gpurack', 'aisle', 'crah', 'cdu', 'manifold',
    'tower', 'chiller', 'pump', 'cwp', 'tes', 'dry', 'pipes', 'makeup', 'wtreat', 'phe',
    'mmr', 'fence', 'gate', 'cctv', 'mantrap', 'noc', 'fire', 'agent'];
  var KI = {}; KIND.forEach(function (k, i) { KI[k] = i; });
  var NG = KIND.length, CONTEXT = { site: 1, road: 1, tree: 1, car: 1 };
  var LENS = {
    DC: { sub: 'grid', cable: 'grid', mvsg: 'mvsg', tx: 'tx', lv: 'lv', gen: 'gen', ldb: 'gen', fuel: 'fuel', bess: 'PWR/bess', ups: 'ups', batt: 'ups', busway: 'hall', earth: 'bldg',
      rack: 'hall', gpurack: 'hall', aisle: 'hall', hallfloor: 'hall', crah: '@air', cdu: 'cdu', manifold: 'cdu',
      tower: 'tower', makeup: 'tower', wtreat: 'tower', chiller: 'chiller', phe: 'chiller', pump: 'chwp', cwp: 'chwp', pipes: 'chwp', tes: 'tes', dry: 'dry',
      mmr: 'mmr', fence: 'secsite', gate: 'secsite', cctv: 'secsite', mantrap: 'secsite', noc: 'monzone', fire: 'firezone', agent: 'firezone', bldg: 'bldg', core: 'bldg', slab: 'bldg', office: 'ops' },
    PWR: { sub: 'grid', cable: 'cable', mvsg: 'mvsg', tx: 'tx', lv: 'lv', gen: 'gen', fuel: 'fuelsys', ldb: 'ldb', bess: 'bess', ups: 'ups', batt: 'battu', busway: 'bwy', rack: 'rpdu', gpurack: 'rpdu', earth: 'earth', noc: 'epms' },
    CHW: { tower: 'tower', cwp: 'cwp', chiller: 'chiller', phe: 'phe', tes: 'tes', pump: 'chwp', pipes: 'pipes', crah: 'crah', aisle: 'aisle', rack: 'air', makeup: 'makeup', wtreat: 'wtreat', noc: 'bms' },
    DLC: { gpurack: 'airack', manifold: 'manifold', cdu: 'cdu', busway: 'aipow', ups: 'aipow', bess: 'bess', pump: 'fws', pipes: 'fws', dry: 'dry', chiller: 'trim', crah: 'resair', hallfloor: 'floor' },
    FSM: { fence: 'fence', gate: 'gate', mantrap: 'mantrap', cctv: 'cctv', noc: 'noc', fire: 'firepump', agent: 'agent', batt: 'liion', hallfloor: 'vesda' }
  };
  var FOCUS = { PWR: ['sub', 'mvsg', 'tx', 'gen', 'fuel', 'bess', 'ups'], CHW: ['tower', 'chiller', 'tes', 'pump', 'crah'], DLC: ['gpurack', 'cdu', 'dry', 'manifold'] };
  var SYS = { p: '#E39B1B', c: '#0EA5C6', i: '#3F3CBB', s: '#E5534B', o: '#5D6280' };
  var SYS_OF = { sub: 'p', cable: 'p', mvsg: 'p', tx: 'p', lv: 'p', gen: 'p', fuel: 'p', ldb: 'p', bess: 'p', ups: 'p', batt: 'p', busway: 'p', earth: 'p',
    rack: 'i', gpurack: 'i', aisle: 'i', hallfloor: 'i', mmr: 'i', crah: 'c', cdu: 'c', manifold: 'c', tower: 'c', chiller: 'c', pump: 'c', cwp: 'c', tes: 'c', dry: 'c', pipes: 'c', makeup: 'c', wtreat: 'c', phe: 'c',
    fence: 's', gate: 's', cctv: 's', mantrap: 's', noc: 's', fire: 's', agent: 's' };
  var NAME = { sub: ['PLN substation', 'PLN变电站'], cable: ['Cable routes', '电缆路由'], mvsg: ['MV switchgear', '中压开关柜'], tx: ['Transformers', '变压器'], lv: ['LV switchboards + ATS', '低压配电柜+ATS'],
    gen: ['Generators', '发电机'], fuel: ['Fuel tanks', '储油罐'], ldb: ['Load-bank connection', '负载箱接口'], bess: ['BESS', '储能系统'], ups: ['UPS', 'UPS'], batt: ['Batteries', '电池'], busway: ['Busway A + B', 'A+B母线'],
    earth: ['Lightning protection', '防雷接闪'], rack: ['IT racks', 'IT机柜'], gpurack: ['High-density / AI racks', '高密度/AI机柜'], aisle: ['Contained hot aisles', '封闭热通道'], crah: ['Air-side cooling units', '空气侧末端'],
    cdu: ['CDUs', 'CDU'], manifold: ['Liquid manifolds', '液冷歧管'], tower: ['Cooling towers', '冷却塔'], chiller: ['Chillers', '冷水机组'], pump: ['Chilled-water pumps', '冷冻水泵'], cwp: ['Condenser-water pumps', '冷却水泵'],
    tes: ['Thermal storage tank', '蓄冷罐'], dry: ['Dry coolers', '干冷器'], pipes: ['Water risers', '水管立管'], makeup: ['Make-up water tanks', '补水箱'], wtreat: ['Water treatment', '水处理'], phe: ['Plate heat exchangers', '板式换热器'],
    mmr: ['Meet-me rooms & fibre entry', '接入间与光纤入口'], fence: ['Perimeter fence', '周界围栏'], gate: ['Gatehouse & barriers', '门卫室与道闸'], cctv: ['CCTV cameras', '视频监控'], mantrap: ['Entrance mantrap', '入口防尾随门'],
    noc: ['NOC', '运营中心'], fire: ['Fire pumps & water tanks', '消防泵与水池'], agent: ['Clean-agent cylinders', '洁净气体钢瓶'], bldg: ['Data center building', '数据中心建筑'], core: ['Stair & lift cores', '楼梯电梯核心筒'],
    slab: ['Floor slab', '楼板'], hallfloor: ['Data hall', '数据机房'], office: ['Office, lobby & NOC', '办公、大堂与NOC'] };
  var UNIT = { gen: ['generators', '台发电机'], tx: ['transformers', '台变压器'], rack: ['racks', '个机柜'], gpurack: ['high-density racks', '个高密度机柜'], tower: ['tower cells', '格冷却塔'], dry: ['dry coolers', '台干冷器'],
    chiller: ['chillers', '台冷机'], crah: ['units', '台'], cdu: ['CDUs', '台CDU'], ups: ['UPS modules', '台UPS'], batt: ['battery cabinet groups', '组电池柜'], lv: ['LV line-ups', '组低压柜'], fuel: ['tanks', '个储罐'],
    bess: ['containers', '个集装箱'], pump: ['pumps', '台水泵'], cwp: ['pumps', '台水泵'], cctv: ['camera poles', '根摄像机杆'], aisle: ['contained aisles', '条封闭通道'], hallfloor: ['data halls', '个数据机房'] };
  var LABEL_ORDER = ['sub', 'mvsg', 'tx', 'gen', 'fuel', 'bess', 'lv', 'ups', 'rack', 'gpurack', 'hallfloor', 'crah', 'cdu', 'tower', 'dry', 'chiller', 'pump', 'cwp', 'tes',
    'mmr', 'fence', 'gate', 'cctv', 'mantrap', 'noc', 'fire', 'agent', 'bldg', 'office', 'ldb', 'batt', 'aisle', 'busway', 'manifold', 'phe', 'pipes', 'makeup', 'wtreat', 'earth', 'cable', 'core'];

  /* ================================================================ geometry */
  var LM = { site: 7, roof: 7, ext: 1, ghost: 6, int: 6 };   /* layer → view modes that show it: 1 exterior, 2 inside, 4 floors */
  function Mesh() { this.ch = []; this.k = null; this.lp = []; this.lc = []; this.lg = []; }
  Mesh.prototype.poly = function (v, n, c, k, f) {
    if (!this.k || this.k.n + v.length > 65000) { this.k = { p: [], q: [], c: [], g: [], i: [], n: 0 }; this.ch.push(this.k); }
    var K = this.k, b = K.n, j;
    for (j = 0; j < v.length; j++) { K.p.push(v[j][0], v[j][1], v[j][2]); K.q.push(n[0], n[1], n[2]); K.c.push(c[0], c[1], c[2], c[3]); K.g.push(k, f); }
    for (j = 1; j < v.length - 1; j++) K.i.push(b, b + j, b + j + 1);
    K.n += v.length;
  };
  Mesh.prototype.line = function (a, b, c, k, f) { this.lp.push(a[0], a[1], a[2], b[0], b[1], b[2]); this.lc.push(c[0], c[1], c[2], c[3], c[0], c[1], c[2], c[3]); this.lg.push(k, f, k, f); };
  function Scene() { this.M = {}; this.picks = []; this.anch = {}; this.sh = []; this.fans = []; this.n = {}; this.box = [1e9, 1e9, -1e9, -1e9]; this.mod = -1; this.hmax = 0; }
  Scene.prototype.mesh = function (L, tr) { var id = L + (tr ? '~' : ''); return this.M[id] || (this.M[id] = new Mesh()); };
  Scene.prototype.grow = function (x0, z0, x1, z1, y1) { var b = this.box; if (x0 < b[0]) b[0] = x0; if (z0 < b[1]) b[1] = z0; if (x1 > b[2]) b[2] = x1; if (z1 > b[3]) b[3] = z1; if (y1 > this.hmax) this.hmax = y1; };
  Scene.prototype.pick = function (b, k, f, L) { this.picks.push({ b: b, k: KI[k], f: f || 0, m: LM[L || 'site'], mod: this.mod }); };
  Scene.prototype.anchor = function (k, p, f, L, pri) { (this.anch[k] = this.anch[k] || []).push({ p: p, f: f || 0, m: LM[L || 'site'], pri: pri || 0 }); };
  Scene.prototype.count = function (k, n) { this.n[k] = (this.n[k] || 0) + (n == null ? 1 : n); };
  Scene.prototype.fan = function (x, y, z, r, nb, o) { this.fans.push({ p: [x, y, z], r: r, nb: nb, k: KI[o.k], f: o.f || 0, s: o.s || 3, a0: o.a0 || 0, c: o.c || C.blade }); };
  var SUN = norm([-0.5, 1, 0.42]);
  Scene.prototype.shadow = function (pts) { this.sh.push(hull(pts.map(function (p) { var s = p[1] / SUN[1]; return [p[0] - SUN[0] * s, p[2] - SUN[2] * s]; }))); };
  function hull(P) {
    P = P.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [], i;
    for (i = 0; i < P.length; i++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], P[i]) <= 0) lo.pop(); lo.push(P[i]); }
    for (i = P.length - 1; i >= 0; i--) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], P[i]) <= 0) up.pop(); up.push(P[i]); }
    up.pop(); lo.pop(); return lo.concat(up);
  }
  function Q(S, o) { var A = o.a == null ? 255 : Math.round(o.a * 255), Ly = o.L || 'site'; return { k: KI[o.k || 'site'], f: o.f || 0, A: A, L: Ly, M: S.mesh(Ly, A < 255) }; }
  function ecol(o, A) { return rgba(o.e || mul(o.c, .6), A < 255 ? Math.min(255, A * 2 + 90) : 255); }
  /* box; o: { c, top, a, e (edge colour | false), k (kind), f (floor), L (layer), pick, sh (casts a shadow), bot } */
  function box(S, x0, y0, z0, x1, y1, z1, o) {
    var q = Q(S, o), M = q.M, c = rgba(o.c, q.A), ct = o.top ? rgba(o.top, q.A) : c, k = q.k, f = q.f;
    M.poly([[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [0, 1, 0], ct, k, f);
    if (o.bot) M.poly([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], c, k, f);
    M.poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], c, k, f);
    M.poly([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], c, k, f);
    M.poly([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], c, k, f);
    M.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], c, k, f);
    if (o.e !== false) {
      var E = ecol(o, q.A), P = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
      [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (s) { M.line(P[s[0]], P[s[1]], E, k, f); });
    }
    if (o.pick) S.pick([x0, y0, z0, x1, y1, z1], o.k, f, q.L);
    if (o.sh) S.shadow([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]);
    if (q.L === 'site') S.grow(x0, z0, x1, z1, y1);
  }
  function ringBox(S, x0, z0, x1, z1, y0, y1, th, o) {
    box(S, x0, y0, z0, x1, y1, z0 + th, o); box(S, x0, y0, z1 - th, x1, y1, z1, o);
    box(S, x0, y0, z0 + th, x0 + th, y1, z1 - th, o); box(S, x1 - th, y0, z0 + th, x1, y1, z1 - th, o);
  }
  function ring(cx, cz, r, seg) { var p = []; for (var i = 0; i < seg; i++) { var a = i / seg * TAU; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return p; }
  /* vertical cylinder */
  function cyl(S, cx, y0, cz, r, h, o) {
    var q = Q(S, o), M = q.M, seg = o.seg || 16, c = rgba(o.c, q.A), ct = o.top ? rgba(o.top, q.A) : c, Rg = ring(cx, cz, r, seg), y1 = y0 + h, i;
    for (i = 0; i < seg; i++) { var p = Rg[i], n = Rg[(i + 1) % seg], a = (i + .5) / seg * TAU; M.poly([[p[0], y0, p[1]], [n[0], y0, n[1]], [n[0], y1, n[1]], [p[0], y1, p[1]]], [Math.cos(a), 0, Math.sin(a)], c, q.k, q.f); }
    if (o.cap !== false) M.poly(Rg.map(function (p) { return [p[0], y1, p[1]]; }), [0, 1, 0], ct, q.k, q.f);
    if (o.e !== false) { var E = ecol(o, q.A); for (i = 0; i < seg; i++) { p = Rg[i]; n = Rg[(i + 1) % seg]; M.line([p[0], y1, p[1]], [n[0], y1, n[1]], E, q.k, q.f); if (o.be !== false) M.line([p[0], y0, p[1]], [n[0], y0, n[1]], E, q.k, q.f); } }
    if (o.pick) S.pick([cx - r, y0, cz - r, cx + r, y1, cz + r], o.k, q.f, q.L);
    if (o.sh) { var pts = []; Rg.forEach(function (p) { pts.push([p[0], y0, p[1]], [p[0], y1, p[1]]); }); S.shadow(pts); }
    if (q.L === 'site') S.grow(cx - r, cz - r, cx + r, cz + r, y1);
  }
  /* horizontal cylinder along x (centre line y = cy, z = cw) or along z (centre line x = cw, y = cy) */
  function cylH(S, ax, u0, u1, cw, cy, r, o) {
    var q = Q(S, o), M = q.M, seg = o.seg || 14, c = rgba(o.c, q.A), ce = o.end ? rgba(o.end, q.A) : c, Rg = [], i;
    for (i = 0; i < seg; i++) { var a = i / seg * TAU; Rg.push([Math.cos(a) * r, Math.sin(a) * r]); }
    function P(u, w, y) { return ax === 'x' ? [u, cy + y, cw + w] : [cw + w, cy + y, u]; }
    for (i = 0; i < seg; i++) { var p = Rg[i], n = Rg[(i + 1) % seg], am = (i + .5) / seg * TAU, nw = Math.cos(am), ny = Math.sin(am);
      M.poly([P(u0, p[0], p[1]), P(u1, p[0], p[1]), P(u1, n[0], n[1]), P(u0, n[0], n[1])], ax === 'x' ? [0, ny, nw] : [nw, ny, 0], c, q.k, q.f); }
    M.poly(Rg.map(function (p) { return P(u0, p[0], p[1]); }), ax === 'x' ? [-1, 0, 0] : [0, 0, -1], ce, q.k, q.f);
    M.poly(Rg.map(function (p) { return P(u1, p[0], p[1]); }), ax === 'x' ? [1, 0, 0] : [0, 0, 1], ce, q.k, q.f);
    if (o.e !== false) { var E = ecol(o, q.A); for (i = 0; i < seg; i++) { p = Rg[i]; n = Rg[(i + 1) % seg]; M.line(P(u0, p[0], p[1]), P(u0, n[0], n[1]), E, q.k, q.f); M.line(P(u1, p[0], p[1]), P(u1, n[0], n[1]), E, q.k, q.f); }
      M.line(P(u0, 0, r), P(u1, 0, r), E, q.k, q.f); M.line(P(u0, r, 0), P(u1, r, 0), E, q.k, q.f); M.line(P(u0, -r, 0), P(u1, -r, 0), E, q.k, q.f); }
    var bb = ax === 'x' ? [u0, cy - r, cw - r, u1, cy + r, cw + r] : [cw - r, cy - r, u0, cw + r, cy + r, u1];
    if (o.pick) S.pick(bb, o.k, q.f, q.L);
    if (o.sh) { var pts = []; Rg.forEach(function (p) { pts.push(P(u0, p[0], p[1]), P(u1, p[0], p[1])); }); S.shadow(pts); }
    if (q.L === 'site') S.grow(bb[0], bb[2], bb[3], bb[5], bb[4]);
  }
  /* flat disc facing an axis ('x', 'y' or 'z'; o.s = ±1 for the normal) */
  function disc(S, cx, cy, cz, r, ax, o) {
    var q = Q(S, o), seg = o.seg || 12, pts = [], s = o.s || 1;
    for (var i = 0; i < seg; i++) { var a = i / seg * TAU, u = Math.cos(a) * r, v = Math.sin(a) * r; pts.push(ax === 'y' ? [cx + u, cy, cz + v] : (ax === 'x' ? [cx, cy + v, cz + u] : [cx + u, cy + v, cz])); }
    q.M.poly(pts, ax === 'y' ? [0, 1, 0] : (ax === 'x' ? [s, 0, 0] : [0, 0, s]), rgba(o.c, q.A), q.k, q.f);
  }
  function cone(S, cx, y0, cz, r, h, o) {
    var q = Q(S, o), seg = o.seg || 16, Rg = ring(cx, cz, r, seg), c = rgba(o.c, q.A);
    for (var i = 0; i < seg; i++) { var p = Rg[i], n = Rg[(i + 1) % seg], a = (i + .5) / seg * TAU; q.M.poly([[p[0], y0, p[1]], [n[0], y0, n[1]], [cx, y0 + h, cz]], norm([Math.cos(a) * h, r, Math.sin(a) * h]), c, q.k, q.f); }
  }
  var ICO = (function () {
    var a = (1 + Math.sqrt(5)) / 2, v = [[-1, a, 0], [1, a, 0], [-1, -a, 0], [1, -a, 0], [0, -1, a], [0, 1, a], [0, -1, -a], [0, 1, -a], [a, 0, -1], [a, 0, 1], [-a, 0, -1], [-a, 0, 1]].map(norm);
    return { v: v, f: [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]] };
  })();
  function blob(S, cx, cy, cz, r, sy, o) {
    var q = Q(S, o), c = rgba(o.c, q.A);
    ICO.f.forEach(function (fc) {
      var P = fc.map(function (i) { var v = ICO.v[i]; return [cx + v[0] * r, cy + v[1] * r * sy, cz + v[2] * r]; });
      var n = norm(cross(sub3(P[1], P[0]), sub3(P[2], P[0]))), m = [(P[0][0] + P[1][0] + P[2][0]) / 3 - cx, (P[0][1] + P[1][1] + P[2][1]) / 3 - cy, (P[0][2] + P[1][2] + P[2][2]) / 3 - cz];
      if (dot(n, m) < 0) n = [-n[0], -n[1], -n[2]];
      q.M.poly(P, n, c, q.k, q.f);
    });
    if (o.sh) { var pts = []; ring(cx, cz, r, 8).forEach(function (p) { pts.push([p[0], cy, p[1]]); }); pts.push([cx, cy + r * sy, cz]); S.shadow(pts); }
  }
  function line(S, Ly, a, b, c, k, f) { S.mesh(Ly, c[3] < 255).line(a, b, c, KI[k || 'site'], f || 0); }
  function dash(S, Ly, a, b, len, gap, c, k) {
    var d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.floor(d / (len + gap)));
    for (var i = 0; i < n; i++) { var s0 = i * (len + gap) / d, s1 = Math.min(1, s0 + len / d); line(S, Ly, [a[0] + (b[0] - a[0]) * s0, a[1] + (b[1] - a[1]) * s0, a[2] + (b[2] - a[2]) * s0], [a[0] + (b[0] - a[0]) * s1, a[1] + (b[1] - a[1]) * s1, a[2] + (b[2] - a[2]) * s1], c, k); }
  }
  function pylon(S, x, z, h, w0, o) {   /* lattice transmission tower (lines) with three cross-arms; returns the conductor points */
    var M = S.mesh('site', false), k = KI[o.k], E = rgba(o.c, 255), segs = Math.max(5, Math.round(h / 4.5)), pts = [];
    function cn(y, i) { var w = w0 * (1 - .72 * y / h) / 2, sx = i === 0 || i === 3 ? -1 : 1, sz = i < 2 ? -1 : 1; return [x + sx * w, y, z + sz * w]; }
    for (var s = 0; s < segs; s++) { var ya = h * s / segs, yb = h * (s + 1) / segs;
      for (var i = 0; i < 4; i++) { var j = (i + 1) % 4; M.line(cn(ya, i), cn(yb, i), E, k, 0); M.line(cn(ya, i), cn(yb, j), E, k, 0); M.line(cn(ya, j), cn(yb, i), E, k, 0); M.line(cn(yb, i), cn(yb, j), E, k, 0); } }
    [.66, .8, .94].forEach(function (fy, ai) { var y = h * fy, arm = w0 * (1.15 - ai * .12);
      M.line([x, y, z - arm], [x, y, z + arm], E, k, 0); M.line([x, y - 1.6, z - w0 * .3], [x, y, z - arm], E, k, 0); M.line([x, y - 1.6, z + w0 * .3], [x, y, z + arm], E, k, 0);
      [-1, 1].forEach(function (sd) { var tip = [x, y, z + sd * arm]; M.line(tip, [x, y - 2.2, z + sd * arm], E, k, 0); pts.push([x, y - 2.2, z + sd * arm]); }); });
    S.pick([x - w0 / 2, 0, z - w0 * 1.15, x + w0 / 2, h, z + w0 * 1.15], o.k, 0, 'site');
    return pts;
  }
  function wire(S, a, b, sag, c, k) { var prev = a; for (var i = 1; i <= 12; i++) { var s = i / 12, p = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s - sag * 4 * s * (1 - s), a[2] + (b[2] - a[2]) * s]; line(S, 'site', prev, p, c, k); prev = p; } }

  /* ================================================================ the campus, from the design basis */
  function campus(c) {
    var R = c.R, p = c.p || {}, el = R.el || {}, me = R.me || {}, cap = R.cap || {}, sp = R.sp || {}, hv = el.hv || {}, fs = R.fs || {}, cool = R.cool || {};
    var S = new Scene(), rnd = rng(20261217), i;
    var air = cool.airTech, liq = cool.tech === 'DLC' || cool.tech === 'IMM';
    var nf = cl(Math.round(p.floors || 1), 1, 8), halls = Math.max(1, Math.round(sp.halls || 1));
    var nb = cl(Math.ceil((sp.footprint || 2000) / 15000), 1, 12), prefab = !!p.prefab;
    var H = nf === 1 ? 8.5 : 6.5, BH = nf * H;
    /* racks → rows → halls; halls fill from the top floor of the first building down, so the high-density rows are in view */
    var rw = cl((p.rackW || 600) / 1000, .5, 1), rdp = cl((p.rackD || 1200) / 1000, .9, 1.4), rh = 2.25;
    var hdR = Math.max(0, Math.round(cap.hdR || 0)), stdR = Math.max(0, Math.round(cap.stdR != null ? cap.stdR : (cap.racks || 0) - hdR)), rows = [];
    function spread(tot, n, hd) { for (var a = 0; a < n; a++) { var m = part(tot, n, a); if (m > 0) rows.push({ n: m, hd: hd }); } }
    if (hdR) spread(hdR, Math.max(1, Math.round(el.rowsHd || Math.ceil(hdR / (el.rowHd || 10)))), true);
    if (stdR) spread(stdR, Math.max(1, Math.round(el.rowsStd || Math.ceil(stdR / (el.rowStd || 20)))), false);
    if (!rows.length) rows.push({ n: 10, hd: false });
    var perHall = Math.ceil(rows.length / halls), maxN = 1; rows.forEach(function (r) { if (r.n > maxN) maxN = r.n; });
    var hallHd = []; for (i = 0; i < halls; i++) hallHd.push(rows.slice(i * perHall, (i + 1) * perHall).some(function (r) { return r.hd; }));
    var nHdHalls = hallHd.filter(Boolean).length;
    var term = me.term || null, fanwall = air !== 'DX' && air !== 'IEC' && (!term || !term.id || term.id === 'ME-08'), perim = !fanwall && air !== 'IEC';
    var unitsT = air === 'DX' ? (me.cracN || 0) + (me.cracR || 0) : (air === 'IEC' ? (me.iecN || 0) + (me.iecR || 0) : (term ? (term.n || 0) + (term.r || 0) : 0));
    var cduT = (me.cduN || 0) + (me.cduR || 0);
    var HOT = 1.2, COLD = 1.8, ENDA = 2.4, GAL = fanwall ? 3.4 : 0, PER = perim ? 1.8 : 0;
    var pitch = 2 * rdp + HOT + COLD, pods = Math.max(1, Math.ceil(perHall / 2));
    var hallX = pods * pitch + COLD + 1.2, hallZ = maxN * rw + 2 * ENDA + PER;
    var hb = []; for (i = 0; i < nb; i++) hb.push(part(halls, nb, i));
    var hpf = Math.max(1, Math.ceil(Math.max.apply(null, hb) / nf));
    var CORE = hallX * hpf < 40 ? 4.5 : 7, WT = .3, W = hpf * hallX + (hpf - 1) * WT + 2 * CORE;
    var De = cl((sp.elecRoom || 0) / (nb * nf) / W, 6, Math.max(8, 2.2 * hallZ));
    var Dn = De >= 14 ? De / 2 : De, Ds = De >= 14 ? De / 2 : 0, Dc = 5, D = Dn + GAL + hallZ + Ds + Dc;
    var lod = nb > 4 || (cap.racks || 0) > 4500 ? 0 : 1;
    /* plant counts */
    var ctT = (me.ctN || 0) + (me.ctR || 0), dcT = (me.dcN || 0) + (me.dcR || 0), chT = (me.chN || 0) + (me.chR || 0), chS = me.chSize || 1000;
    var wcc = air === 'WCCH' && chT > 0, cupW, CUPH = 7.5;
    var chL = cl(3.6 + chS / 900, 4.2, 8), chW = cl(1.5 + chS / 2600, 1.8, 3.2), chH = cl(1.9 + chS / 3500, 2.1, 3.2);
    var pmT = me.pumps || 0; cupW = wcc ? 2 * chL + 4.4 + 3.6 : (pmT ? 8 : 0);
    var tesV = (me.tesM3 || 0) / nb, tesD = tesV > 0 ? cl(Math.cbrt(4 * tesV / (PI * 1.4)), 3, 14) : 0, tesH = tesV > 0 ? cl(tesV / (PI * tesD * tesD / 4), 3, 22) : 0;
    var mkp = air === 'WCCH' && ctT > 0;
    var upsT = el.upsTotal || 0, bpu = p.battery === 'LI' ? 2 : 3;
    /* rooftop plant: each type starts a new row; what does not fit goes to a cooling yard east of the plant room */
    function roofList(b) {
      var it = [];
      function add(n, w, d, k) { for (var a = 0; a < n; a++) it.push({ w: w, d: d, k: k }); }
      if (air === 'WCCH' && ctT) add(part(ctT, nb, b), 7, 7, 'tower');
      if (air === 'ACCH' && chT) add(part(chT, nb, b), cl(3 + chS / 300, 4.5, 12), 2.4, 'achill');
      if (dcT) add(part(dcT, nb, b), 12, 2.4, 'dry');
      if (air === 'DX') add(part(unitsT, nb, b), 2.6, 1.3, 'cond');
      if (air === 'IEC') add(part(unitsT, nb, b), 8, 3, 'iec');
      return it;
    }
    function pack(items, w, d) {
      var at = [], over = [], x = 0, z = 0, rowD = 0, prev = null;
      items.forEach(function (it) {
        var gx = it.k === 'tower' ? .6 : 1.4;
        if ((prev && prev.k !== it.k && x > 0) || (x > 0 && x + it.w > w)) { z += rowD + 2.4; x = 0; rowD = 0; }
        prev = it;
        if (z + it.d > d || it.w > w) { over.push(it); return; }
        at.push({ x: x, z: z, it: it }); x += it.w + gx; if (it.d > rowD) rowD = it.d;
      });
      return { at: at, over: over };
    }
    var roofW = W - 2 * CORE - 3, roofD = D - 4, yardW = 0;
    for (i = 0; i < nb; i++) { var ov = pack(roofList(i), roofW, roofD).over; if (ov.length) { for (var yw = 12; yw < 400; yw += 6) if (!pack(ov, yw, D).over.length) break; yardW = Math.max(yardW, yw + 3); } }
    /* yard north of the building: transformer bays along the wall, then the generator rows */
    var gMax = Math.ceil((el.genTotal || 0) / nb), gs = (el.genSize || 2000) / 1000;
    var gL = cl(6 + 3 * gs, 6.5, 14), gW = cl(2.2 + .3 * gs, 2.3, 3.2), gHt = cl(2.4 + .45 * gs, 2.6, 4), gP = gW + 1.8;
    var gPer = Math.max(1, Math.floor((W - 2) / gP)), gRows = Math.ceil(gMax / gPer); if (gRows > 3) { gRows = 3; gPer = Math.ceil(gMax / 3); }
    var tMax = Math.ceil((el.txTotal || 0) / nb), ts = cl(2.4 + (el.txSize || 2500) / 3200, 2.6, 3.6), tP = ts + 1.2;
    var tPer = Math.max(1, Math.floor((W - 2) / tP)), tRows = Math.ceil(tMax / tPer); if (tRows > 2) { tRows = 2; tPer = Math.ceil(tMax / 2); }
    var tkMax = Math.ceil((el.tanks || 0) / nb), tk = el.tankSize || 50, tkD = cl(1.6 + tk / 60, 2, 4), tkL = cl(tk / (PI * tkD * tkD / 4), 4, 18);
    var Dy = (tMax ? tRows * (ts + 1.4) + 2 : 0) + (gMax ? gRows * (gL + 3) : 0) + 3;
    var fuelW = tkMax ? tkMax * (tkD + 1.6) + 3 : 0;
    var eastW = Math.max(cupW + (tesD ? tesD + 4 : 0) + (mkp ? 6 : 0) + yardW, fuelW);
    var cols = nb <= 3 ? nb : (nb === 4 ? 2 : (nb <= 9 ? 3 : 4)), GAP = 16, mW = W + eastW + 2, mD = Dy + D + 14, mods = [];
    for (i = 0; i < nb; i++) mods.push({ b: i, x: (i % cols) * (mW + GAP), z: Math.floor(i / cols) * (mD + GAP) + Dy });
    var hc = 0, empty = 0;
    mods.forEach(function (m) { m.hall = []; var left = hb[m.b]; for (var f = nf - 1; f >= 0; f--) { m.hall[f] = []; for (var s = 0; s < hpf; s++) { m.hall[f][s] = left-- > 0 ? hc++ : -1; if (m.hall[f][s] < 0) empty++; } } });

    /* ---------------------------------------------------------- building */
    function facade(x0, z0, x1, z1, f) {
      var y0 = f * H, y1 = y0 + H, M = S.mesh('ext', false), E = rgba(C.wallE, 255), kb = KI.bldg, x, z, st = prefab ? 2.4 : 3;
      ringBox(S, x0, z0, x1, z1, y0, y1, .3, { c: C.wall, L: 'ext', k: 'bldg', f: f, pick: 1, e: C.wallE });
      for (x = x0 + st; x < x1 - .5; x += st) { M.line([x, y0, z0 - .03], [x, y1, z0 - .03], E, kb, f); M.line([x, y0, z1 + .03], [x, y1, z1 + .03], E, kb, f); }
      for (z = z0 + st; z < z1 - .5; z += st) { M.line([x0 - .03, y0, z], [x0 - .03, y1, z], E, kb, f); M.line([x1 + .03, y0, z], [x1 + .03, y1, z], E, kb, f); }
      M.line([x0 - .03, y0, z1 + .03], [x1 + .03, y0, z1 + .03], E, kb, f); M.line([x0 - .03, y0, z0 - .03], [x1 + .03, y0, z0 - .03], E, kb, f);
      for (x = x0 + CORE + 1; x + 4.5 < x1 - CORE; x += 7.5) {   /* louvres to the electrical rooms (north) */
        box(S, x, y0 + 1.6, z0 - .1, x + 4.5, y0 + 4.4, z0 - .02, { c: C.louvre, L: 'ext', k: 'bldg', f: f, e: false });
        for (var yy = y0 + 1.95; yy < y0 + 4.3; yy += .4) M.line([x, yy, z0 - .12], [x + 4.5, yy, z0 - .12], rgba(C.louvreL, 255), kb, f);
      }
      box(S, x0 + CORE + .6, y0 + 1.5, z1 + .02, x1 - CORE - .6, y0 + 3.1, z1 + .09, { c: C.win, L: 'ext', k: 'bldg', f: f, e: mul(C.win, .7) });   /* corridor windows (south) */
      for (x = x0 + CORE + 2.1; x < x1 - CORE - .6; x += 1.5) M.line([x, y0 + 1.5, z1 + .11], [x, y0 + 3.1, z1 + .11], rgba(mul(C.win, .62), 255), kb, f);
      box(S, x0 - .09, y0 + .8, z1 - 7, x0 - .02, y1 - .6, z1 - 5.6, { c: C.win, L: 'ext', k: 'bldg', f: f, e: false });   /* stair windows */
      box(S, x1 + .02, y0 + .8, z1 - 7, x1 + .09, y1 - .6, z1 - 5.6, { c: C.win, L: 'ext', k: 'bldg', f: f, e: false });
      if (f === 0) ringBox(S, x0 - .08, z0 - .08, x1 + .08, z1 + .08, 0, .9, .12, { c: C.plinth, L: 'ext', k: 'bldg', f: 0, e: false });
      if (f === nf - 1) ringBox(S, x0 - .09, z0 - .09, x1 + .09, z1 + .09, y1 - 1.05, y1 - .55, .12, { c: C.brand, L: 'ext', k: 'bldg', f: f, e: false });
    }
    function ghostFloor(x0, z0, x1, z1, f) {
      var y0 = f * H, y1 = y0 + H, M = S.mesh('ghost', true), cg = rgba(C.ghost, 30), E = rgba(C.ghostE, 150), kb = KI.bldg, P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], a;
      M.poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], cg, kb, f); M.poly([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], cg, kb, f);
      M.poly([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], cg, kb, f); M.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], cg, kb, f);
      for (a = 0; a < 4; a++) { var p0 = P[a], p1 = P[(a + 1) % 4]; M.line([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], E, kb, f); M.line([p0[0], y1, p0[1]], [p1[0], y1, p1[1]], E, kb, f); M.line([p0[0], y0, p0[1]], [p0[0], y1, p0[1]], E, kb, f); }
    }
    function lineup(xa, xb, za, zb, n, w, d, h, k, col, top, f) {
      if (n <= 0 || xb - xa < w) return;
      var per = Math.max(1, Math.floor((xb - xa + .6) / (w + .6))), lines = Math.ceil(n / per), gap = Math.min(2.6, (zb - za - .8) / Math.max(1, lines)), y = f * H + .17, M = S.mesh('int', false), E = rgba(mul(col, .62), 255);
      for (var a = 0; a < n; a++) {
        var r = Math.floor(a / per), x = xa + (a % per) * (w + .6), z = Math.min(za + .5 + r * gap, zb - .2 - d);
        box(S, x, y, z, x + w, y + h, z + d, { c: col, top: top || null, L: 'int', k: k, f: f, pick: 1 });
        if (lod) for (var s = .6; s < w - .1; s += .6) M.line([x + s, y, z - .01], [x + s, y + h, z - .01], E, KI[k], f);
        if (!a) S.anchor(k, [x + w / 2, y + h, z + d / 2], f, 'int', f);
      }
      S.count(k, n);
    }
    function eband(x0, x1, za, zb, f, side, b) {
      var upsF = part(upsT, nb * nf, b * nf + f), lvF = part(el.txTotal || 0, nb * nf, b * nf + f);
      var nU = Ds ? (side === 'A' ? Math.ceil(upsF / 2) : Math.floor(upsF / 2)) : upsF, nL = Ds ? (side === 'A' ? Math.ceil(lvF / 2) : Math.floor(lvF / 2)) : lvF;
      if (!nU && !nL) return;
      var xa = x0 + CORE + 1, xb = x1 - CORE - 1, len = xb - xa, xU = xa + len * .32, xB = xU + len * .34, ph = f * H + .17 + 2.8, po = { c: C.part, L: 'int', k: 'slab', f: f, e: C.partE };
      box(S, xU - .1, f * H + .17, za, xU + .1, ph, zb, po); box(S, xB - .1, f * H + .17, za, xB + .1, ph, zb, po);
      lineup(xa + .4, xU - .5, za, zb, nL, 4.8, .8, 2.2, 'lv', C.lv, C.lvT, f);
      lineup(xU + .5, xB - .5, za, zb, nU, 2.6, 1, 2, 'ups', C.ups, C.upsT, f);
      lineup(xB + .5, xb - .4, za, zb, nU * bpu, 1.8, .8, 2, 'batt', C.batt, null, f);
    }
    function row(xa, za, r, f, face) {
      var y = f * H + .17, xb = xa + rdp, zb = za + r.n * rw, kd = r.hd ? 'gpurack' : 'rack', col = r.hd ? C.rackHd : C.rack, M = S.mesh('int', false), E = rgba(C.seam, 255), k = KI[kd];
      box(S, xa, y, za, xb, y + rh, zb, { c: col, L: 'int', k: kd, f: f, e: mul(col, 2.1), pick: 1 });
      if (lod) for (var a = 1; a < r.n; a++) { var z = za + a * rw; M.line([xa - .01, y, z], [xa - .01, y + rh, z], E, k, f); M.line([xb + .01, y, z], [xb + .01, y + rh, z], E, k, f); M.line([xa, y + rh + .01, z], [xb, y + rh + .01, z], E, k, f); }
      var fx = face === 'w' ? xa - .03 : xb + .01;
      box(S, fx, y + 1.3, za + .08, fx + .02, y + 1.37, zb - .08, { c: r.hd ? C.ledHd : C.led, L: 'int', k: kd, f: f, e: false });
      box(S, xa + .18, y + rh + .62, za, xa + .32, y + rh + .74, zb, { c: C.busA, L: 'int', k: 'busway', f: f, e: false, pick: 1 });
      box(S, xb - .32, y + rh + .62, za, xb - .18, y + rh + .74, zb, { c: C.busB, L: 'int', k: 'busway', f: f, e: false, pick: 1 });
      if (r.hd && liq) {   /* rack manifolds on the hot side: supply and return */
        var bx = face === 'w' ? xb - .16 : xa + .02;
        box(S, bx, y + rh + .06, za, bx + .14, y + rh + .18, zb, { c: C.manS, L: 'int', k: 'manifold', f: f, e: false, pick: 1 });
        box(S, bx, y + rh + .24, za, bx + .14, y + rh + .36, zb, { c: C.manR, L: 'int', k: 'manifold', f: f, e: false, pick: 1 });
        S.anchor('manifold', [bx, y + rh + .36, (za + zb) / 2], f, 'int', f);
      }
      S.count(kd, r.n); S.count('rows');
      S.anchor(kd, [(xa + xb) / 2, y + rh, (za + zb) / 2], f, 'int', f);
      S.anchor('busway', [xa + .25, y + rh + .74, za + .3], f, 'int', f);
    }
    function hall(m, f, s, h) {
      var hx0 = m.x + CORE + s * (hallX + WT), hx1 = hx0 + hallX, hz0 = m.z + Dn + GAL, hz1 = hz0 + hallZ, y = f * H + .17, M = S.mesh('int', false), a;
      box(S, hx0, y - .03, hz0, hx1, y, hz1, { c: h < 0 ? C.slab : C.hallF, L: 'int', k: 'hallfloor', f: f, e: false, pick: 1 });
      var list = h < 0 ? [] : rows.slice(h * perHall, (h + 1) * perHall);
      if (!list.length) {   /* shell space for a later phase */
        var dc = rgba(C.partE, 255); dash(S, 'int', [hx0 + 1, y + .05, hz0 + 1], [hx1 - 1, y + .05, hz0 + 1], 1.2, .8, dc, 'hallfloor'); dash(S, 'int', [hx0 + 1, y + .05, hz1 - 1], [hx1 - 1, y + .05, hz1 - 1], 1.2, .8, dc, 'hallfloor');
        dash(S, 'int', [hx0 + 1, y + .05, hz0 + 1], [hx0 + 1, y + .05, hz1 - 1], 1.2, .8, dc, 'hallfloor'); dash(S, 'int', [hx1 - 1, y + .05, hz0 + 1], [hx1 - 1, y + .05, hz1 - 1], 1.2, .8, dc, 'hallfloor');
        return;
      }
      S.anchor('hallfloor', [(hx0 + hx1) / 2, y, (hz0 + hz1) / 2], f, 'int', f);
      var za = hz0 + ENDA, zmax = za, hdPods = 0;
      for (var q = 0; q * 2 < list.length; q++) {
        var px = hx0 + .6 + COLD + q * pitch, A = list[2 * q], B = list[2 * q + 1], zb = za + Math.max(A.n, B ? B.n : 0) * rw;
        box(S, px - COLD + .1, y, za - .6, px - .1, y + .02, zb + .6, { c: C.cold, L: 'int', k: 'hallfloor', f: f, e: false });
        row(px, za, A, f, 'w'); if (B) row(px + rdp + HOT, za, B, f, 'e');
        if (B) { box(S, px + rdp, y, za, px + rdp + HOT, y + rh + .35, za + Math.min(A.n, B.n) * rw, { c: C.hot, a: .24, L: 'int', k: 'aisle', f: f, e: C.hot, pick: 1 }); S.count('aisle'); S.anchor('aisle', [px + rdp + HOT / 2, y + rh + .35, za + 1], f, 'int', f); }
        if (A.hd || (B && B.hd)) hdPods++;
        if (zb > zmax) zmax = zb;
      }
      var lastX = hx0 + .6 + COLD + Math.ceil(list.length / 2) * pitch - COLD;
      if (lastX + COLD < hx1) box(S, lastX + .1, y, za - .6, Math.min(hx1 - .2, lastX + COLD - .1), y + .02, zmax + .6, { c: C.cold, L: 'int', k: 'hallfloor', f: f, e: false });
      var uH = part(unitsT, halls, h);
      if (fanwall && uH) {   /* fan walls in the gallery, blowing into the cold aisles */
        var gz0 = hz0 - GAL + .5, gz1 = gz0 + 1.1, pw = (hallX - 1.2) / uH, uw = Math.min(2.8, pw - .25);
        box(S, hx0, y - .03, hz0 - GAL, hx1, y, hz0, { c: C.galF, L: 'int', k: 'crah', f: f, e: false });
        for (a = 0; a < uH; a++) {
          var ux = hx0 + .6 + a * pw + (pw - uw) / 2, fr = Math.min(uw / 4.6, .5);
          box(S, ux, y, gz0, ux + uw, y + 3.7, gz1, { c: C.fanwall, L: 'int', k: 'crah', f: f, pick: 1 });
          for (var rr = 0; rr < 3; rr++) for (var cc = 0; cc < 2; cc++) disc(S, ux + uw * (.27 + .46 * cc), y + .75 + rr * 1.1, gz1 + .02, fr, 'z', { c: C.fanD, L: 'int', k: 'crah', f: f, seg: lod ? 10 : 6 });
          if (!a) S.anchor('crah', [ux + uw / 2, y + 3.7, (gz0 + gz1) / 2], f, 'int', f);
        }
        S.count('crah', uH);
      } else if (perim && uH) {   /* CRAH or DX CRAC units along the hall wall */
        var pz1 = hz1 - .35, pz0 = pz1 - .95, pw2 = (hallX - 1.2) / uH, w2 = Math.min(2.5, pw2 - .3);
        for (a = 0; a < uH; a++) {
          var ux2 = hx0 + .6 + a * pw2 + (pw2 - w2) / 2;
          box(S, ux2, y, pz0, ux2 + w2, y + 2.1, pz1, { c: air === 'DX' ? C.crac : C.fanwall, L: 'int', k: 'crah', f: f, pick: 1 });
          M.line([ux2 + .2, y + 2.11, pz0 + .3], [ux2 + w2 - .2, y + 2.11, pz0 + .3], rgba(C.fanD, 255), KI.crah, f);
          if (!a) S.anchor('crah', [ux2 + w2 / 2, y + 2.1, (pz0 + pz1) / 2], f, 'int', f);
        }
        S.count('crah', uH);
      }
      if (liq && hallHd[h] && cduT && nHdHalls) {   /* CDUs in the end aisle of the high-density pods */
        var nC = part(cduT, nHdHalls, hallHd.slice(0, h).filter(Boolean).length), per = Math.max(1, Math.floor((hallX - 1.2) / 1.6));
        for (a = 0; a < nC; a++) {
          var cx = hx0 + .8 + (a % per) * 1.6, cz = zmax + .5 + Math.floor(a / per) * 1.4;
          if (cz + 1 > hz1 - PER - .2) cz = hz1 - PER - 1.2;
          box(S, cx, y, cz, cx + 1.2, y + 2.2, cz + 1, { c: C.cdu, L: 'int', k: 'cdu', f: f, pick: 1 });
          if (!a) S.anchor('cdu', [cx + .6, y + 2.2, cz + .5], f, 'int', f);
        }
        S.count('cdu', nC);
      }
    }
    function interior(m, f) {
      var x0 = m.x, z0 = m.z, x1 = x0 + W, z1 = z0 + D, y = f * H, yF = y + .14, s;
      var zN = z0 + Dn, zG = zN + GAL, zH = zG + hallZ, zS = zH + Ds;
      box(S, x0 + .3, y - (f ? .4 : 0), z0 + .3, x1 - .3, yF, z1 - .3, { c: C.slab, L: 'int', k: 'slab', f: f, e: mul(C.slab, .72), pick: 1 });
      function tint(xa, za, xb, zb, col) { if (zb - za > .2 && xb - xa > .2) box(S, xa, yF, za, xb, yF + .03, zb, { c: col, L: 'int', k: 'slab', f: f, e: false }); }
      tint(x0 + CORE, z0 + .3, x1 - CORE, zN, C.elecF); if (Ds) tint(x0 + CORE, zH, x1 - CORE, zS, C.elecF); tint(x0 + .3, zS, x1 - .3, z1 - .3, C.corF);
      [x0 + .3, x1 - CORE].forEach(function (xa) { box(S, xa, yF, Math.max(z0 + .3, z1 - 11), xa + CORE - .3, y + H - .4, z1 - .3, { c: C.core, L: 'int', k: 'core', f: f, pick: 1 }); });
      S.anchor('core', [x0 + CORE / 2, y + H - .4, z1 - 5], f, 'int', f);
      var po = { c: C.part, L: 'int', k: 'slab', f: f, e: C.partE }, ph = yF + 2.8;
      box(S, x0 + CORE, yF, zN - .1, x1 - CORE, ph, zN + .1, po);
      if (Ds) box(S, x0 + CORE, yF, zH - .1, x1 - CORE, ph, zH + .1, po);
      box(S, x0 + CORE, yF, zS - .1, x1 - CORE, ph, zS + .1, po);
      for (s = 1; s < hpf; s++) { var xw = x0 + CORE + s * (hallX + WT) - WT; box(S, xw, yF, zG, xw + WT, ph, zH, po); }
      for (s = 0; s < hpf; s++) hall(m, f, s, m.hall[f][s]);
      eband(x0, x1, z0 + .3, zN, f, 'A', m.b); if (Ds) eband(x0, x1, zH, zS, f, 'B', m.b);
      if (f === 0) {   /* meet-me rooms at both ends of the corridor */
        [x0 + CORE + .6, x1 - CORE - 5.6].forEach(function (xa, ix) {
          box(S, xa, yF, zS + .5, xa + 5, ph, zS + .7, po);
          for (var a = 0; a < 3; a++) box(S, xa + .6 + a * 1.4, yF, zS + 1.4, xa + 1.2 + a * 1.4, yF + 2.1, zS + 2.5, { c: C.mmr, L: 'int', k: 'mmr', f: 0, pick: 1, e: mul(C.mmr, 1.8) });
          if (!ix) S.anchor('mmr', [xa + 2.5, yF + 2.1, zS + 2], 0, 'int', 2);
        });
      }
      if (fs.gasZones) {   /* clean-agent cylinder bank next to the corridor */
        var gx = x1 - CORE - 9, gz = zS + .6;
        for (var a2 = 0; a2 < 6; a2++) cyl(S, gx + a2 * .4, yF, gz + .4, .15, 1.6, { c: C.agent, L: 'int', k: 'agent', f: f, seg: 8, e: false });
        S.pick([gx - .2, yF, gz + .2, gx + 2.3, yF + 1.6, gz + .6], 'agent', f, 'int'); S.anchor('agent', [gx + 1, yF + 1.6, gz + .4], f, 'int', f);
      }
    }
    function equip(it, x, y, z, f, Ly) {
      var w = it.w, d = it.d, M = S.mesh(Ly, false), a, b;
      if (it.k === 'tower') {
        box(S, x, y, z, x + w, y + 4.4, z + d, { c: C.tower, L: Ly, k: 'tower', f: f, pick: 1, sh: Ly === 'site' });
        for (var yy = y + .5; yy < y + 2.7; yy += .36) { var E = rgba(C.towerL, 255); M.line([x - .02, yy, z], [x - .02, yy, z + d], E, KI.tower, f); M.line([x + w + .02, yy, z], [x + w + .02, yy, z + d], E, KI.tower, f); M.line([x, yy, z - .02], [x + w, yy, z - .02], E, KI.tower, f); M.line([x, yy, z + d + .02], [x + w, yy, z + d + .02], E, KI.tower, f); }
        cyl(S, x + w / 2, y + 4.4, z + d / 2, w * .4, 1.6, { c: C.ring, L: Ly, k: 'tower', f: f, seg: 20, cap: false, pick: 1 });
        disc(S, x + w / 2, y + 5.1, z + d / 2, w * .39, 'y', { c: C.blade, L: Ly, k: 'tower', f: f, seg: 20 });
        if (lod) S.fan(x + w / 2, y + 5.3, z + d / 2, w * .36, 6, { k: 'tower', f: f, s: 2.2, a0: rnd() * TAU, c: mul(C.ring, .55) });
        S.count('tower'); S.anchor('tower', [x + w / 2, y + 6, z + d / 2], f, Ly, 1);
      } else if (it.k === 'dry' || it.k === 'achill' || it.k === 'cond') {
        var hh = it.k === 'cond' ? 1.3 : 2.3, kk = it.k === 'dry' ? 'dry' : (it.k === 'achill' ? 'chiller' : 'crah');
        box(S, x, y, z, x + w, y + hh, z + d, { c: it.k === 'cond' ? C.crac : C.dry, L: Ly, k: kk, f: f, pick: 1, sh: Ly === 'site' });
        for (a = .5; a < w; a += .5) { M.line([x + a, y + .25, z - .02], [x + a, y + hh - .2, z - .02], rgba(C.coil, 255), KI[kk], f); M.line([x + a, y + .25, z + d + .02], [x + a, y + hh - .2, z + d + .02], rgba(C.coil, 255), KI[kk], f); }
        var nfx = Math.max(1, Math.round(w / 2.4)), nfz = d > 2 ? 2 : 1, fr = Math.min(w / nfx, d / nfz) * .42;
        for (a = 0; a < nfx; a++) for (b = 0; b < nfz; b++) {
          var fx = x + (a + .5) * w / nfx, fz = z + (b + .5) * d / nfz;
          if (lod) { cyl(S, fx, y + hh, fz, fr, .3, { c: C.ring, L: Ly, k: kk, f: f, seg: 12, cap: false, be: false }); disc(S, fx, y + hh + .02, fz, fr * .96, 'y', { c: C.blade, L: Ly, k: kk, f: f, seg: 12 }); S.fan(fx, y + hh + .2, fz, fr * .9, 3, { k: kk, f: f, s: 3.2, a0: rnd() * TAU, c: mul(C.ring, .5) }); }
          else disc(S, fx, y + hh + .02, fz, fr, 'y', { c: C.chillD, L: Ly, k: kk, f: f, seg: 6 });
        }
        if (it.k === 'achill') box(S, x + w - .9, y, z - .25, x + w - .1, y + 1.7, z + .05, { c: C.chillD, L: Ly, k: kk, f: f });
        S.count(kk); S.anchor(kk, [x + w / 2, y + hh + .3, z + d / 2], f, Ly, it.k === 'cond' ? 0 : 1);
      } else if (it.k === 'iec') {
        box(S, x, y, z, x + w, y + 3.2, z + d, { c: C.fanwall, L: Ly, k: 'crah', f: f, pick: 1, sh: Ly === 'site' });
        for (a = 0; a < 2; a++) { disc(S, x + w * (.27 + .46 * a), y + 3.22, z + d / 2, d * .38, 'y', { c: C.blade, L: Ly, k: 'crah', f: f, seg: 12 }); if (lod) S.fan(x + w * (.27 + .46 * a), y + 3.3, z + d / 2, d * .36, 3, { k: 'crah', f: f, s: 3, a0: rnd() * TAU, c: mul(C.ring, .5) }); }
        S.count('crah'); S.anchor('crah', [x + w / 2, y + 3.2, z + d / 2], f, Ly, 0);
      }
    }
    function roof(m) {
      var x0 = m.x, z0 = m.z, x1 = x0 + W, z1 = z0 + D, y = BH, f = nf, M = S.mesh('ghost', true), E = rgba(C.ghostE, 150), kb = KI.bldg;
      box(S, x0, y, z0, x1, y + .45, z1, { c: C.roof, L: 'ext', k: 'bldg', f: f, pick: 1, e: C.wallE });
      ringBox(S, x0, z0, x1, z1, y + .45, y + 1.7, .3, { c: C.parapet, L: 'ext', k: 'bldg', f: f, e: C.wallE });
      M.poly([[x0, y + .45, z0], [x1, y + .45, z0], [x1, y + .45, z1], [x0, y + .45, z1]], [0, 1, 0], rgba(C.ghost, 20), kb, f);
      [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]].forEach(function (s) { M.line([s[0], y + .45, s[1]], [s[2], y + .45, s[3]], E, kb, f); });
      [x0 + .3, x1 - CORE].forEach(function (xa) { box(S, xa, y + .45, Math.max(z0 + .3, z1 - 11), xa + CORE - .3, y + 4, z1 - .3, { c: C.core, L: 'roof', k: 'core', f: f, pick: 1 }); });
      [[x0 + .5, z0 + .5], [x1 - .5, z0 + .5], [x1 - .5, z1 - .5], [x0 + .5, z1 - .5]].forEach(function (q, ix) {
        cyl(S, q[0], y + 1.7, q[1], .06, 3.2, { c: C.earth, L: 'roof', k: 'earth', f: f, seg: 6, e: false });
        S.pick([q[0] - .5, y + 1.7, q[1] - .5, q[0] + .5, y + 4.9, q[1] + .5], 'earth', f, 'roof'); if (!ix && !m.b) S.anchor('earth', [q[0], y + 4.9, q[1]], f, 'roof', 0);
      });
      if (!m.b) { S.anchor('bldg', [x0 + 2, y + 1.7, z1 - 2], 0, 'ext', 1); S.anchor('bldg', [x0 + 1, y, z1 - 1], f, 'ghost', 1); S.anchor('core', [x0 + CORE / 2, y + 4, z1 - 5], f, 'roof', 9); }
      var pk = pack(roofList(m.b), roofW, roofD), ox = x0 + CORE + 1.5, oz = z0 + 2;
      pk.at.forEach(function (a) { equip(a.it, ox + a.x, y + .45, oz + a.z, f, 'roof'); });
      m.over = pk.over;
    }
    function genset(x0, z0, x1, z1, first) {   /* enclosure along z: radiator and exhaust stack at the north end */
      var M = S.mesh('site', false), kg = KI.gen, E = rgba(mul(C.gen, .55), 255);
      box(S, x0 + .1, 0, z0 + .1, x1 - .1, .35, z1 - .1, { c: C.skid, L: 'site', k: 'gen', e: false });
      box(S, x0, .35, z0 + 1.6, x1, .35 + gHt, z1, { c: C.gen, L: 'site', k: 'gen', pick: 1, sh: 1 });
      box(S, x0, .35, z0, x1, .35 + gHt, z0 + 1.6, { c: C.genR, L: 'site', k: 'gen', pick: 1, sh: 1 });
      for (var yy = .7; yy < gHt; yy += .3) M.line([x0 + .15, yy, z0 - .02], [x1 - .15, yy, z0 - .02], rgba(mul(C.genR, 1.5), 255), kg, 0);
      for (var zz = z0 + 3.2; zz < z1 - .8; zz += 2.4) { M.line([x0 - .02, .6, zz], [x0 - .02, gHt + .1, zz], E, kg, 0); M.line([x1 + .02, .6, zz], [x1 + .02, gHt + .1, zz], E, kg, 0); }
      cyl(S, (x0 + x1) / 2, .35 + gHt, z0 + 2.4, .26, 2.4, { c: C.stack, L: 'site', k: 'gen', seg: 10, pick: 1 });
      if (first) S.anchor('gen', [(x0 + x1) / 2, .35 + gHt + 2.4, z0 + 2.4], 0, 'site', 1);
    }
    function yard(m) {
      var x0 = m.x, z0 = m.z, x1 = x0 + W, a, n;
      var nT = part(el.txTotal || 0, nb, m.b), nG = part(el.genTotal || 0, nb, m.b), nK = part(el.tanks || 0, nb, m.b);
      var zy0 = z0 - Dy + 1;
      box(S, x0 - 1, 0, zy0, x1 + 1, .04, z0, { c: C.yard, L: 'site', k: 'site', e: false });
      for (a = 0; a < nT; a++) {   /* transformer bays along the north wall */
        var r = Math.floor(a / tPer), tx0 = x0 + 1 + (a % tPer) * tP, tz1 = z0 - 1.2 - r * (ts + 1.4), tz0 = tz1 - ts;
        box(S, tx0 - .2, 0, tz0 - .2, tx0 + ts + .2, .25, tz1 + .2, { c: C.pave, L: 'site', k: 'tx', e: false });
        box(S, tx0, .25, tz0, tx0 + ts, 3.05, tz1, { c: C.tx, top: C.txT, L: 'site', k: 'tx', pick: 1, sh: 1 });
        if (lod) for (var yy = .8; yy < 2.8; yy += .35) line(S, 'site', [tx0 + .3, yy, tz0 - .02], [tx0 + ts - .3, yy, tz0 - .02], rgba(mul(C.tx, .62), 255), 'tx');
        if (!m.b && a === Math.floor(Math.min(nT, tPer) / 2)) S.anchor('tx', [tx0 + ts / 2, 3.05, (tz0 + tz1) / 2], 0, 'site', 1);
      }
      S.count('tx', nT);
      var zg = z0 - 1.2 - (nT ? tRows * (ts + 1.4) : 0) - 2, mid = Math.floor(Math.min(nG, gPer) / 2);
      for (a = 0; a < nG; a++) { r = Math.floor(a / gPer); var gx0 = x0 + 1 + (a % gPer) * gP, gz1 = zg - r * (gL + 3); genset(gx0, gz1 - gL, gx0 + gW, gz1, !m.b && a === mid); }
      S.count('gen', nG);
      if (!m.b && nG) { var lx = x0 + 1 + Math.min(nG, gPer) * gP + 1; box(S, lx, 0, zg - 6.2, lx + 2.4, 2.6, zg, { c: C.genR, top: C.gen, L: 'site', k: 'ldb', pick: 1, sh: 1 }); S.anchor('ldb', [lx + 1.2, 2.6, zg - 3], 0, 'site', 0); }
      if (nK) {   /* bunded fuel farm, north of the plant room */
        var fx0 = x1 + 3, fz1 = z0 - 3, fz0 = fz1 - tkL - 2, fx1 = fx0 + nK * (tkD + 1.6) + 1;
        box(S, fx0, 0, fz0, fx1, .05, fz1, { c: C.pave, L: 'site', k: 'fuel', e: false });
        ringBox(S, fx0, fz0, fx1, fz1, 0, .9, .25, { c: C.bund, L: 'site', k: 'fuel' });
        for (a = 0; a < nK; a++) {
          var cx = fx0 + 1 + tkD / 2 + .3 + a * (tkD + 1.6);
          box(S, cx - tkD * .35, 0, fz0 + 2, cx + tkD * .35, .5, fz0 + 2.6, { c: C.bund, L: 'site', k: 'fuel', e: false }); box(S, cx - tkD * .35, 0, fz1 - 2.6, cx + tkD * .35, .5, fz1 - 2, { c: C.bund, L: 'site', k: 'fuel', e: false });
          cylH(S, 'z', fz0 + 1, fz1 - 1, cx, .5 + tkD / 2, tkD / 2, { c: C.fuel, L: 'site', k: 'fuel', pick: 1, sh: 1, seg: lod ? 16 : 10 });
          if (!m.b && !a) S.anchor('fuel', [cx, .5 + tkD, (fz0 + fz1) / 2], 0, 'site', 1);
        }
        S.count('fuel', nK);
      }
      cableTo.push([x0 + W / 2, z0 - 1.2 - (nT ? tRows * (ts + 1.4) : 0) - .8]);
    }
    function east(m) {   /* central plant room, storage tank, make-up water, risers, overflow cooling yard */
      var x0 = m.x + W, z0 = m.z, z1 = z0 + D, a;
      if (cupW) {
        var x1 = x0 + cupW, nCh = wcc ? part(chT, nb, m.b) : 0, nPm = part(pmT, nb, m.b), czMax = z0;
        ringBox(S, x0, z0, x1, z1, 0, CUPH, .3, { c: C.wall, L: 'ext', k: 'bldg', pick: 1, e: C.wallE });
        box(S, x0, CUPH, z0, x1, CUPH + .4, z1, { c: C.roof, L: 'ext', k: 'bldg', pick: 1, e: C.wallE });
        for (var zz = z0 + 2; zz + 4 < z1; zz += 6) box(S, x1 + .02, 1.5, zz, x1 + .1, 5.2, zz + 4, { c: C.louvre, L: 'ext', k: 'bldg', e: false });
        ghostFloorBox(x0, z0, x1, z1, CUPH);
        box(S, x0 + .3, 0, z0 + .3, x1 - .3, .15, z1 - .3, { c: C.slab, L: 'int', k: 'slab', e: false });
        for (a = 0; a < nCh; a++) {   /* water-cooled chillers in two rows */
          var col = a % 2, rr = Math.floor(a / 2), cx = x0 + 1.5 + col * (chL + 1.4), cz = z0 + 1.6 + rr * (chW + 1.6);
          if (cz + chW > z1 - 1) cz = z1 - 1 - chW;
          chiller(cx, cz, !m.b && !a); if (cz + chW > czMax) czMax = cz + chW;
        }
        S.count('chiller', nCh);
        var pmx = x1 - 2.4, per = Math.max(1, Math.floor((D - 3) / 1.9)), half = wcc ? Math.ceil(nPm / 2) : nPm;
        for (a = 0; a < nPm; a++) {
          var k = a < half ? 'pump' : 'cwp', px = pmx - Math.floor(a / per) * 2.2, pz = z0 + 1.5 + (a % per) * 1.9;
          box(S, px, .15, pz, px + 1.6, .4, pz + .9, { c: C.skid, L: 'int', k: k, e: false });
          cylH(S, 'x', px + .1, px + .9, pz + .45, .75, .3, { c: C.pump, L: 'int', k: k, pick: 1, seg: 10 });
          cyl(S, px + 1.2, .4, pz + .45, .36, .55, { c: k === 'cwp' ? C.chillD : C.chill, L: 'int', k: k, seg: 10 });
          if (!m.b && (a === 0 || a === half)) S.anchor(k, [px + .8, 1.1, pz + .45], 0, 'int', 1);
        }
        S.count('pump', Math.min(nPm, half)); S.count('cwp', Math.max(0, nPm - half));
        if (wcc && czMax < z1 - 4) { box(S, x0 + 1.5, .15, z1 - 3.2, x0 + 3.9, 2.4, z1 - 2.2, { c: C.dry, L: 'int', k: 'phe', pick: 1 }); box(S, x0 + 4.5, .15, z1 - 3.2, x0 + 6.9, 2.4, z1 - 2.2, { c: C.dry, L: 'int', k: 'phe', pick: 1 }); if (!m.b) S.anchor('phe', [x0 + 2.7, 2.4, z1 - 2.7], 0, 'int', 0); }
        if (!m.b) S.anchor('bldg', [x0 + cupW / 2, CUPH + .4, z0 + D / 2], 0, 'ext', 0);
      }
      /* water risers on the east wall up to the rooftop plant */
      if ((air === 'WCCH' && ctT) || dcT || (air === 'ACCH' && chT)) {
        var ry = cupW ? CUPH + .4 : 0;
        cyl(S, x0 + .7, ry, z0 + 1.6, .32, BH + 1.4 - ry, { c: C.pipeS, L: 'site', k: 'pipes', seg: 10, pick: 1 });
        cyl(S, x0 + .7, ry, z0 + 2.6, .32, BH + 1.4 - ry, { c: C.pipeR, L: 'site', k: 'pipes', seg: 10, pick: 1 });
        if (!m.b) S.anchor('pipes', [x0 + .7, BH + 1.4, z0 + 2.1], 0, 'site', 0);
      }
      var tx = x0 + cupW + 2 + tesD / 2;
      if (tesD) {   /* stratified chilled-water storage tank */
        var tz = z0 + tesD / 2 + 2;
        cyl(S, tx, 0, tz, tesD / 2, tesH, { c: C.tes, L: 'site', k: 'tes', pick: 1, sh: 1, seg: 24 });
        [.33, .66].forEach(function (fh) { cyl(S, tx, tesH * fh, tz, tesD / 2 + .06, .35, { c: C.tesB, L: 'site', k: 'tes', seg: 24, e: false }); });
        cone(S, tx, tesH, tz, tesD / 2 + .05, Math.max(.6, tesD * .12), { c: C.tes, L: 'site', k: 'tes', seg: 24 });
        line(S, 'site', [tx + tesD / 2 + .12, 0, tz], [tx + tesD / 2 + .12, tesH, tz], rgba(C.steel, 255), 'tes');
        if (!m.b) S.anchor('tes', [tx, tesH + tesD * .12, tz], 0, 'site', 1);
        S.count('tes');
      }
      if (mkp) {   /* make-up water tanks and treatment skid for the towers */
        var mx = x0 + cupW + 2 + (tesD ? 0 : 0), mz = z0 + (tesD ? tesD + 4 : 2);
        cyl(S, mx + 1.6, 0, mz + 1.6, 1.5, 3.8, { c: C.dry, L: 'site', k: 'makeup', pick: 1, sh: 1, seg: 14 }); cyl(S, mx + 1.6, 0, mz + 5, 1.5, 3.8, { c: C.dry, L: 'site', k: 'makeup', pick: 1, sh: 1, seg: 14 });
        box(S, mx, 0, mz + 7.4, mx + 3.2, 2, mz + 9.4, { c: C.fanwall, L: 'site', k: 'wtreat', pick: 1, sh: 1 });
        if (!m.b) { S.anchor('makeup', [mx + 1.6, 3.8, mz + 1.6], 0, 'site', 0); S.anchor('wtreat', [mx + 1.6, 2, mz + 8.4], 0, 'site', 0); }
      }
      if (m.over && m.over.length) {   /* rooftop plant that did not fit: ground-level cooling yard */
        var yx = x0 + cupW + (tesD ? tesD + 4 : 2) + (mkp ? 6 : 0) + 1, pk = pack(m.over, yardW - 3, D);
        box(S, yx - 1, 0, z0, yx + yardW - 2, .05, z1, { c: C.pave, L: 'site', k: 'site', e: false });
        pk.at.forEach(function (q) { equip(q.it, yx + q.x, .05, z0 + q.z, 0, 'site'); });
      }
    }
    function ghostFloorBox(x0, z0, x1, z1, h) {
      var M = S.mesh('ghost', true), cg = rgba(C.ghost, 30), E = rgba(C.ghostE, 150), kb = KI.bldg, P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      for (var a = 0; a < 4; a++) { var p0 = P[a], p1 = P[(a + 1) % 4], n = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][a];
        M.poly([[p0[0], 0, p0[1]], [p1[0], 0, p1[1]], [p1[0], h, p1[1]], [p0[0], h, p0[1]]], n, cg, kb, 0);
        M.line([p0[0], 0, p0[1]], [p1[0], 0, p1[1]], E, kb, 0); M.line([p0[0], h, p0[1]], [p1[0], h, p1[1]], E, kb, 0); M.line([p0[0], 0, p0[1]], [p0[0], h, p0[1]], E, kb, 0); }
      M.poly([[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], [0, 1, 0], rgba(C.ghost, 20), kb, 0);
    }
    function chiller(x, z, first) {
      var y = .15, l = chL, w = chW, r = w * .24;
      box(S, x, y, z, x + l, y + .3, z + w, { c: C.skid, L: 'int', k: 'chiller', e: false });
      cylH(S, 'x', x + .4, x + l - .4, z + w * .28, y + .3 + r + .05, r, { c: C.chill, end: C.chillD, L: 'int', k: 'chiller', pick: 1, seg: 12 });
      cylH(S, 'x', x + .4, x + l - .4, z + w * .72, y + .3 + r + .05, r, { c: C.chill, end: C.chillD, L: 'int', k: 'chiller', pick: 1, seg: 12 });
      box(S, x + l * .3, y + .3 + 2 * r, z + w * .22, x + l * .7, y + chH, z + w * .78, { c: C.chillD, L: 'int', k: 'chiller', pick: 1 });
      box(S, x + l - .9, y + .3, z - .35, x + l - .15, y + 1.9, z - .05, { c: C.fanwall, L: 'int', k: 'chiller' });
      if (first) S.anchor('chiller', [x + l / 2, y + chH, z + w / 2], 0, 'int', 2);
    }
    function office(m) {   /* front-of-house: lobby, offices and the NOC behind a glass façade */
      var ox0 = m.x + CORE + 2, ow = cl(W * .42, 16, 42), ox1 = ox0 + ow, oz0 = m.z + D, oz1 = oz0 + 12, oh = 4.2, a, M = S.mesh('site', false);
      for (var f2 = 0; f2 < 2; f2++) {
        var y0 = f2 * oh;
        box(S, ox0, y0, oz0, ox1, y0 + .3, oz1, { c: C.pave, L: 'site', k: 'office', e: mul(C.pave, .7), pick: 1 });
        box(S, ox0 + .25, y0 + .3, oz0 + .2, ox1 - .25, y0 + oh, oz1 - .25, { c: C.glass, a: .36, L: 'site', k: 'office', e: mul(C.win, .55) });
        for (var xx = ox0 + 1.6; xx < ox1 - .3; xx += 1.6) M.line([xx, y0 + .3, oz1 - .22], [xx, y0 + oh, oz1 - .22], rgba(mul(C.win, .55), 255), KI.office, 0);
      }
      box(S, ox0 - .3, 2 * oh, oz0 - .3, ox1 + .3, 2 * oh + .5, oz1 + .3, { c: C.parapet, L: 'site', k: 'office', pick: 1, sh: 1, e: C.wallE });
      box(S, ox0 - .35, 2 * oh + .1, oz1 + .25, ox1 + .35, 2 * oh + .45, oz1 + .35, { c: C.brand, L: 'site', k: 'office', e: false });
      S.pick([ox0, 0, oz0, ox1, 2 * oh, oz1], 'office', 0, 'site');
      var ex = ox0 + ow * .55;
      box(S, ex, oh - .45, oz1, ex + 8, oh - .15, oz1 + 3.6, { c: C.brand, L: 'site', k: 'office', pick: 1 });
      [ex + .3, ex + 7.5].forEach(function (cx) { box(S, cx, 0, oz1 + 3.1, cx + .25, oh - .45, oz1 + 3.35, { c: C.wallE, L: 'site', k: 'office', e: false }); });
      box(S, ex + 3, .3, oz1 - 2.4, ex + 5, 2.5, oz1 - .5, { c: C.cam, a: .7, L: 'site', k: 'mantrap', pick: 1, e: C.noc });
      S.anchor('mantrap', [ex + 4, 2.5, oz1 - 1.4], 0, 'site', 0);
      box(S, ox0 + 1.5, .3, oz0 + .6, ox0 + 10.5, 3.2, oz0 + .9, { c: C.noc, L: 'site', k: 'noc', pick: 1 });   /* NOC video wall */
      for (a = 0; a < 6; a++) box(S, ox0 + 1.8 + (a % 3) * 2.9, 1 + Math.floor(a / 3) * 1.05, oz0 + .91, ox0 + 4.5 + (a % 3) * 2.9, 1.9 + Math.floor(a / 3) * 1.05, oz0 + .93, { c: C.nocS, L: 'site', k: 'noc', e: false });
      for (a = 0; a < 3; a++) box(S, ox0 + 2 + a * 2.8, .3, oz0 + 3.2, ox0 + 4.2 + a * 2.8, 1.05, oz0 + 4, { c: C.desk, L: 'site', k: 'noc', pick: 1 });
      S.anchor('noc', [ox0 + 6, 3.2, oz0 + 1], 0, 'site', 1); S.anchor('office', [ox0 + ow / 2, 2 * oh + .5, oz0 + 6], 0, 'site', 0);
      /* loading dock with roller door and canopy */
      var dx = m.x + W - CORE - 7.5;
      if (dx > ox1 + 2) {
        box(S, dx, 0, m.z + D + .02, dx + 4.5, 4.6, m.z + D + .1, { c: C.louvre, L: 'ext', k: 'bldg', e: mul(C.louvre, .7) });
        box(S, dx - 1, 5.2, m.z + D, dx + 5.5, 5.5, m.z + D + 3.6, { c: C.parapet, L: 'site', k: 'bldg', e: C.wallE });
      }
      officeBox = [ox0, oz0, ox1, oz1];
    }
    var cableTo = [], officeBox = null;
    mods.forEach(function (m) {
      S.mod = m.b;
      var x0 = m.x, z0 = m.z, x1 = x0 + W, z1 = z0 + D;
      for (var f = 0; f < nf; f++) { facade(x0, z0, x1, z1, f); ghostFloor(x0, z0, x1, z1, f); interior(m, f); }
      roof(m); yard(m); east(m); if (!m.b) office(m);
      S.grow(x0, z0 - Dy, x1 + eastW, z1 + (m.b ? 2 : 16), BH);
      S.shadow([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [x0, BH + 1.7, z0], [x1, BH + 1.7, z0], [x1, BH + 1.7, z1], [x0, BH + 1.7, z1]]);
      if (cupW) S.shadow([[x1, 0, z0], [x1 + cupW, 0, z0], [x1 + cupW, 0, z1], [x1, 0, z1], [x1, CUPH + .4, z0], [x1 + cupW, CUPH + .4, z0], [x1 + cupW, CUPH + .4, z1], [x1, CUPH + .4, z1]]);
      S.pick([x0, 0, z0, x1, BH + .45, z1], 'bldg', 0, 'ext');
    });
    S.mod = -1;
    /* ---------------------------------------------------------- PLN connection, MV switchroom, BESS, fire water */
    var kv = hv.kv || 20, gis = kv > 20, circ = hv.circ || 2, mvB = (hv.mv && hv.mv.boards) || 2;
    var nHT = gis && hv.ht ? (hv.ht.total || ((hv.ht.n || 1) + (hv.ht.r || 0))) : 0, nIBT = hv.ibt ? (hv.ibt.total || 2) : 0;
    var gx1 = -14, gz0 = mods[0].z - Dy + 2, feeds = [], gantry = null;
    var mvW = 9, mvL = cl(6 + 2.4 * mvB, 9, 40), mvx0, mvz0;
    if (!gis) {   /* PLN 20 kV switching kiosk at the boundary and the customer MV switchroom */
      var kx0 = gx1 - 12 - mvW, kz0 = gz0 + 2;
      box(S, kx0, 0, kz0, kx0 + 4.2, 3.4, kz0 + 7.5, { c: C.sub, top: C.subR, L: 'site', k: 'sub', pick: 1, sh: 1 });
      for (i = 0; i < 3; i++) box(S, kx0 - .06, .3, kz0 + .6 + i * 2.3, kx0 - .01, 2.6, kz0 + 2.4 + i * 2.3, { c: C.louvre, L: 'site', k: 'sub', e: false });
      S.anchor('sub', [kx0 + 2.1, 3.4, kz0 + 3.7], 0, 'site', 1);
      for (i = 0; i < circ; i++) feeds.push(kz0 + 1.2 + i * (5 / Math.max(1, circ - 1 || 1)));
      mvx0 = kx0 + 7; mvz0 = kz0;
    } else {   /* high-voltage substation: GIS hall, HV/MV transformers with firewalls, gantry for the incoming lines */
      var nT2 = nHT + nIBT, sz0 = gz0, sx1 = gx1, gisL = cl(10 + 3.2 * (circ + nT2), 16, 60), sx0 = sx1 - 54, sz1 = sz0 + Math.max(gisL + 8, nT2 * 11 + 10);
      box(S, sx0, 0, sz0, sx1, .06, sz1, { c: C.yard, L: 'site', k: 'sub', e: false });
      ringBox(S, sx0, sz0, sx1, sz1, 0, 2.4, .08, { c: C.mesh, a: .35, L: 'site', k: 'sub', e: C.fence });
      var gxa = sx0 + 12;
      box(S, gxa, 0, sz0 + 4, gxa + 13, 10, sz0 + 4 + gisL, { c: C.sub, top: C.subR, L: 'site', k: 'sub', pick: 1, sh: 1 });
      for (i = 0; i * 4 + 6 < gisL; i++) box(S, gxa + 13.02, 6.5, sz0 + 6 + i * 4, gxa + 13.08, 8.5, sz0 + 8.6 + i * 4, { c: C.win, L: 'site', k: 'sub', e: false });
      S.anchor('sub', [gxa + 6.5, 10, sz0 + 4 + gisL / 2], 0, 'site', 1);
      for (i = 0; i < nT2; i++) {
        var big = i < nIBT, tz = sz0 + 4 + i * 11, tx0 = gxa + 18, tl = big ? 8 : 6.5, tw = big ? 5.5 : 4.5, th = big ? 5.2 : 4.4;
        box(S, tx0 - .6, 0, tz - .6, tx0 + tl + 3, .3, tz + tw + .6, { c: C.pave, L: 'site', k: 'sub', e: false });
        box(S, tx0, .3, tz, tx0 + tl, .3 + th, tz + tw, { c: C.ptx, L: 'site', k: 'sub', pick: 1, sh: 1 });
        for (var fn = 0; fn < 6; fn++) box(S, tx0 + tl + .2, .8, tz + .4 + fn * (tw - .8) / 5.5, tx0 + tl + 2.2, th - .2, tz + .55 + fn * (tw - .8) / 5.5, { c: C.fin, L: 'site', k: 'sub', e: false });
        cylH(S, 'z', tz + .5, tz + tw - .5, tx0 + 1.2, th + 1.4, .55, { c: C.ptx, L: 'site', k: 'sub', seg: 10 });
        for (var bu = 0; bu < 3; bu++) cyl(S, tx0 + 2.6 + bu * 1.3, .3 + th, tz + tw / 2, .14, big ? 3.6 : 2.6, { c: C.sub, L: 'site', k: 'sub', seg: 8, e: false });
        if (i < nT2 - 1) box(S, tx0 - .4, 0, tz + tw + 2.2, tx0 + tl + 2.6, th + 2, tz + tw + 2.5, { c: C.bund, L: 'site', k: 'sub' });
      }
      gantry = [sx0 + 4, sz0 + 6, sz0 + 6 + Math.max(10, gisL - 4)];
      [gantry[1], gantry[2]].forEach(function (z) { box(S, gantry[0] - .25, 0, z - .25, gantry[0] + .25, 15, z + .25, { c: C.steel, L: 'site', k: 'sub' }); });
      box(S, gantry[0] - .3, 14.4, gantry[1], gantry[0] + .3, 15, gantry[2], { c: C.steel, L: 'site', k: 'sub' });
      mvx0 = sx0 + 2; mvz0 = sz1 + 4;
    }
    box(S, mvx0, 0, mvz0, mvx0 + mvW, 4.8, mvz0 + mvL, { c: C.mv, top: C.subR, L: 'site', k: 'mvsg', pick: 1, sh: 1 });
    for (i = 0; i * 3.2 + 2.6 < mvL; i++) box(S, mvx0 + mvW + .01, 2.6, mvz0 + 1 + i * 3.2, mvx0 + mvW + .07, 4, mvz0 + 3 + i * 3.2, { c: C.louvre, L: 'site', k: 'mvsg', e: false });
    S.anchor('mvsg', [mvx0 + mvW / 2, 4.8, mvz0 + mvL / 2], 0, 'site', 1);
    /* cable routes from the MV switchroom to each transformer yard */
    cableTo.forEach(function (q, ix) {
      var sx = mvx0 + mvW, sz = mvz0 + 2 + ix * .9, ex = q[0], ez = q[1] - ix * .9;
      box(S, sx, 0, sz - .45, ex + .45, .07, sz + .45, { c: C.cable, L: 'site', k: 'cable', pick: 1, e: false });
      box(S, ex - .45, 0, Math.min(sz, ez), ex + .45, .07, Math.max(sz, ez), { c: C.cable, L: 'site', k: 'cable', pick: 1, e: false });
      if (!ix) S.anchor('cable', [(sx + ex) / 2, .07, sz], 0, 'site', 0);
    });
    var bz = mvz0 + mvL + 4;
    if (el.bess && el.bess.containers) {   /* BESS containers next to the MV switchroom */
      for (i = 0; i < el.bess.containers; i++) {
        var bxx = mvx0 - 4 + (i % 3) * 13.2, bzz = bz + Math.floor(i / 3) * 4.6;
        box(S, bxx, 0, bzz, bxx + 12.2, 2.9, bzz + 2.44, { c: C.bess, L: 'site', k: 'bess', pick: 1, sh: 1 });
        box(S, bxx + .2, 2.1, bzz + 2.45, bxx + 12, 2.35, bzz + 2.5, { c: C.bessS, L: 'site', k: 'bess', e: false });
        box(S, bxx + 12.2, .4, bzz + .4, bxx + 12.9, 2.4, bzz + 2, { c: C.fanwall, L: 'site', k: 'bess' });
      }
      S.anchor('bess', [mvx0 + 2, 2.9, bz + 1.2], 0, 'site', 0); S.count('bess', el.bess.containers);
    }
    /* fire pump house and water tanks east of the buildings */
    var b0 = S.box.slice(), fx = b0[2] + 8, fz = mods[0].z - Dy + 4;
    box(S, fx, 0, fz, fx + 6, 4.2, fz + 8, { c: C.fireL, top: C.fire, L: 'site', k: 'fire', pick: 1, sh: 1 });
    [0, 1].forEach(function (a) { cyl(S, fx + 10.5 + a * 8.6, 0, fz + 4, 3.8, 7.5, { c: C.fire, top: C.fireL, L: 'site', k: 'fire', pick: 1, sh: 1, seg: 20 }); });
    S.anchor('fire', [fx + 3, 4.2, fz + 4], 0, 'site', 1);

    /* ---------------------------------------------------------- roads, parking, fence, gate, CCTV, trees, fibre, PLN lines */
    var bb = S.box.slice(), RW = 7, rx0 = bb[0] - 4, rz0 = bb[1] - 4, rx1 = bb[2] + 4, rz1 = bb[3] + 4;
    function road(x0, z0, x1, z1) { box(S, x0, 0, z0, x1, .05, z1, { c: C.road, L: 'site', k: 'road', e: false }); var ax = x1 - x0 > z1 - z0; if (ax) dash(S, 'site', [x0 + 2, .06, (z0 + z1) / 2], [x1 - 2, .06, (z0 + z1) / 2], 3, 3, rgba(C.mark, 255), 'road'); else dash(S, 'site', [(x0 + x1) / 2, .06, z0 + 2], [(x0 + x1) / 2, .06, z1 - 2], 3, 3, rgba(C.mark, 255), 'road'); }
    road(rx0 - RW, rz0 - RW, rx1 + RW, rz0); road(rx0 - RW, rz1, rx1 + RW, rz1 + RW); road(rx0 - RW, rz0, rx0, rz1); road(rx1, rz0, rx1 + RW, rz1);
    for (i = 1; i < cols && nb > 1; i++) { var gxr = mods[i].x - GAP / 2 - RW / 2; road(gxr, rz0, gxr + RW, rz1); }
    for (i = 1; i * cols < nb; i++) { var gzr = mods[i * cols].z - Dy - GAP / 2 - RW / 2; road(rx0, gzr, rx1, gzr + RW); }
    var ofc = officeBox || [mods[0].x, mods[0].z + D, mods[0].x + 20, mods[0].z + D + 12];
    var pz0 = rz1 + RW + 3, nSt = cl(Math.round(10 + (cap.itMW || 5) / 2), 12, 40), stW = 2.6, pw = Math.ceil(nSt / 2) * stW, pkx0 = ofc[0] - 2, pz1 = pz0 + 16, gateX = pkx0 + pw + 2 + 10;
    box(S, pkx0, 0, pz0, pkx0 + pw + 2, .04, pz1, { c: C.park, L: 'site', k: 'road', e: false });
    for (i = 0; i <= Math.ceil(nSt / 2); i++) { line(S, 'site', [pkx0 + 1 + i * stW, .06, pz0 + .5], [pkx0 + 1 + i * stW, .06, pz0 + 5.5], rgba(C.mark, 255), 'road'); line(S, 'site', [pkx0 + 1 + i * stW, .06, pz1 - 5.5], [pkx0 + 1 + i * stW, .06, pz1 - .5], rgba(C.mark, 255), 'road'); }
    for (i = 0; i < nSt; i++) { if (rnd() < .3) continue; var cxp = pkx0 + 1 + (i % Math.ceil(nSt / 2) + .5) * stW, czp = i < nSt / 2 ? pz0 + 3 : pz1 - 3, cc = C.car[Math.floor(rnd() * C.car.length)];
      box(S, cxp - .9, .15, czp - 2.2, cxp + .9, .95, czp + 2.2, { c: cc, L: 'site', k: 'car', e: mul(cc, .6) }); box(S, cxp - .8, .95, czp - 1.1, cxp + .8, 1.5, czp + 1, { c: mul(cc, .8), L: 'site', k: 'car', e: false }); }
    var fx0 = rx0 - RW - 12, fz0 = rz0 - RW - 12, fx1 = rx1 + RW + 12, fz1 = Math.max(rz1 + RW + 12, pz1 + 8);
    if (!gis) fx0 = Math.min(fx0, mvx0 - 30);
    var area = (fx1 - fx0) * (fz1 - fz0); if ((p.siteArea || 0) > area * 1.05) fx1 += Math.min(260, (p.siteArea - area) / (fz1 - fz0));
    road(gateX - RW / 2, rz1 + RW, gateX + RW / 2, fz1 + 14);
    /* ground */
    var gr = Math.max(fx1 - fx0, fz1 - fz0) * 1.6 + 300;
    box(S, (fx0 + fx1) / 2 - gr, -.6, (fz0 + fz1) / 2 - gr, (fx0 + fx1) / 2 + gr, -.02, (fz0 + fz1) / 2 + gr, { c: C.land, L: 'site', k: 'site', e: false });
    box(S, fx0, -.02, fz0, fx1, .01, fz1, { c: C.lawn, L: 'site', k: 'site', e: false });
    road(fx0 - 60, fz1 + 14, fx1 + 60, fz1 + 26);   /* public road in front of the site */
    /* fence with posts, mesh and a gap for the gate */
    var FH = 2.6, FM = S.mesh('site', false), FC = rgba(C.fence, 255), kf = KI.fence;
    function fenceRun(x0, z0, x1, z1) {
      var d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(d / 3));
      for (var a = 0; a <= n; a++) { var x = x0 + (x1 - x0) * a / n, z = z0 + (z1 - z0) * a / n; FM.line([x, 0, z], [x, FH, z], FC, kf, 0); }
      FM.line([x0, FH, z0], [x1, FH, z1], FC, kf, 0); FM.line([x0, FH - .25, z0], [x1, FH - .25, z1], FC, kf, 0); FM.line([x0, .1, z0], [x1, .1, z1], FC, kf, 0);
      S.mesh('site', true).poly([[x0, .1, z0], [x1, .1, z1], [x1, FH, z1], [x0, FH, z0]], norm([z1 - z0, 0, x0 - x1]), rgba(C.mesh, 46), kf, 0);
      S.pick([Math.min(x0, x1) - .3, 0, Math.min(z0, z1) - .3, Math.max(x0, x1) + .3, FH, Math.max(z0, z1) + .3], 'fence', 0, 'site');
    }
    fenceRun(fx0, fz0, fx1, fz0); fenceRun(fx1, fz0, fx1, fz1); fenceRun(fx0, fz0, fx0, fz1);
    fenceRun(fx0, fz1, gateX - 6, fz1); fenceRun(gateX + 6, fz1, fx1, fz1);
    S.anchor('fence', [fx0 + (gateX - fx0) * .4, FH, fz1], 0, 'site', 1);
    /* gate: sliding gate, barrier arms, guardhouse, bollards */
    box(S, gateX - 6, 0, fz1 - .1, gateX - 4.6, 2.4, fz1 + .1, { c: C.fence, L: 'site', k: 'gate', pick: 1 });
    [-1, 1].forEach(function (sd) {
      var bx = gateX + sd * 3.2, zb = fz1 - 3 + (sd > 0 ? 0 : 0);
      box(S, bx - .25, 0, zb - .25, bx + .25, 1.1, zb + .25, { c: C.guard, L: 'site', k: 'gate' });
      for (var sgm = 0; sgm < 4; sgm++) box(S, sd > 0 ? bx - .8 * (sgm + 1) : bx + .8 * sgm, .95, zb - .06, sd > 0 ? bx - .8 * sgm : bx + .8 * (sgm + 1), 1.05, zb + .06, { c: sgm % 2 ? C.mark : C.barrier, L: 'site', k: 'gate', e: false });
    });
    S.pick([gateX - 3.5, 0, fz1 - 3.5, gateX + 3.5, 1.2, fz1 - 2.5], 'gate', 0, 'site');
    var ghx = gateX + 6.5, ghz = fz1 - 9;
    box(S, ghx, 0, ghz, ghx + 4, 3.2, ghz + 6, { c: C.guard, L: 'site', k: 'gate', pick: 1, sh: 1 });
    box(S, ghx - .5, 3.2, ghz - .5, ghx + 4.5, 3.5, ghz + 6.5, { c: C.brand, L: 'site', k: 'gate', e: false });
    box(S, ghx - .05, 1.1, ghz + 1, ghx + .02, 2.6, ghz + 5, { c: C.win, L: 'site', k: 'gate', e: false });
    S.anchor('gate', [ghx + 2, 3.5, ghz + 3], 0, 'site', 1);
    [-5.6, -4.5, 4.5, 5.6].forEach(function (dx) { cyl(S, gateX + dx, 0, fz1 + 1.2, .14, .9, { c: C.cam, L: 'site', k: 'gate', seg: 8, e: false }); });
    /* CCTV poles: fence corners, along the fence, the gate and the building corners */
    var cams = [[fx0 + 1, fz0 + 1], [fx1 - 1, fz0 + 1], [fx1 - 1, fz1 - 1], [fx0 + 1, fz1 - 1], [gateX - 7, fz1 - 1], [gateX + 7.5, fz1 - 1]], st = Math.max(45, (fx1 - fx0 + fz1 - fz0) / 18);
    for (var xc = fx0 + st; xc < fx1 - st / 2; xc += st) { cams.push([xc, fz0 + 1]); if (Math.abs(xc - gateX) > 10) cams.push([xc, fz1 - 1]); }
    for (var zc = fz0 + st; zc < fz1 - st / 2; zc += st) { cams.push([fx0 + 1, zc]); cams.push([fx1 - 1, zc]); }
    mods.slice(0, 3).forEach(function (m) { cams.push([m.x - 1.5, m.z + D + 1.5], [m.x + W + 1.5, m.z - 1.5]); });
    cams.forEach(function (q, ix) {
      cyl(S, q[0], 0, q[1], .12, 6, { c: C.cam, L: 'site', k: 'cctv', seg: 6, e: false });
      box(S, q[0] - .1, 5.6, q[1] - .1, q[0] + .55, 5.95, q[1] + .1, { c: C.mark, L: 'site', k: 'cctv', e: mul(C.cam, .9) });
      S.pick([q[0] - .6, 0, q[1] - .6, q[0] + .8, 6.2, q[1] + .6], 'cctv', 0, 'site');
      if (ix === 3) S.anchor('cctv', [q[0], 6, q[1]], 0, 'site', 1);
    });
    S.count('cctv', cams.length);
    /* fibre: two manholes on opposite sides, duct routes to the meet-me rooms */
    var m0 = mods[0], fib = rgba(C.fibre, 255), mh = [[fx0 + 6, fz1 - 6, m0.x + CORE + 3, m0.z + D], [fx1 - 6, fz0 + 6, m0.x + W - CORE - 3, m0.z]];
    mh.forEach(function (q, ix) {
      box(S, q[0] - .6, 0, q[1] - .6, q[0] + .6, .18, q[1] + .6, { c: C.mmr, L: 'site', k: 'mmr', pick: 1 });
      dash(S, 'site', [q[0], .1, q[1]], [q[2], .1, q[1]], 2, 1.5, fib, 'mmr'); dash(S, 'site', [q[2], .1, q[1]], [q[2], .1, q[3]], 2, 1.5, fib, 'mmr');
      if (!ix) S.anchor('mmr', [q[0], .2, q[1]], 0, 'site', 0);
    });
    /* PLN incoming: buried 20 kV feeders, or overhead lines on lattice towers to the gantry */
    if (!gis) {
      feeds.forEach(function (z) { box(S, fx0 - 30, 0, z - .35, kx0, .07, z + .35, { c: C.cable, L: 'site', k: 'sub', pick: 1, e: false }); });
      box(S, kx0 + 4.2, 0, kz0 + 3.3, mvx0, .07, kz0 + 4.1, { c: C.cable, L: 'site', k: 'cable', pick: 1, e: false });
    }
    else {
      var th2 = kv >= 500 ? 52 : (kv >= 150 ? 40 : 30), zt = (gantry[1] + gantry[2]) / 2, t1 = pylon(S, fx0 - 26, zt, th2, 8, { c: C.steel, k: 'sub' }), t2 = pylon(S, fx0 - 100, zt, th2, 8, { c: C.steel, k: 'sub' });
      var gpts = [], wc = rgba(C.wire, 255);
      for (i = 0; i < 6; i++) gpts.push([gantry[0], 14.2, gantry[1] + (gantry[2] - gantry[1]) * (i + .5) / 6]);
      t1.forEach(function (a, ix) { wire(S, t2[ix], a, 5, wc, 'sub'); wire(S, a, gpts[ix % 6], 3, wc, 'sub'); });
    }
    /* trees between the ring road and the fence */
    var tr = [], tsp = cl((fx1 - fx0 + fz1 - fz0) / 60, 9, 16);
    for (var xt = fx0 + 5; xt < fx1 - 4; xt += tsp) { tr.push([xt, fz0 + 5]); if (xt < pkx0 - 4 || xt > pkx0 + pw + 6) if (Math.abs(xt - gateX) > 12) tr.push([xt, fz1 - 5]); }
    for (var zt2 = fz0 + 5 + tsp; zt2 < fz1 - 5; zt2 += tsp) { tr.push([fx1 - 5, zt2]); if (gis || zt2 > (feeds[feeds.length - 1] || 0) + 6 || zt2 < (feeds[0] || 0) - 6) tr.push([fx0 + 5, zt2]); }
    tr.forEach(function (q) {
      var r = 2 + rnd() * 1.3, x = q[0] + (rnd() - .5) * 2, z = q[1] + (rnd() - .5) * 2, hgt = 2 + rnd() * 1.2;
      cyl(S, x, 0, z, .22, hgt + .6, { c: C.trunk, L: 'site', k: 'tree', seg: 6, e: false, cap: false });
      blob(S, x, hgt + r * .7, z, r, .86, { c: C.leaf[Math.floor(rnd() * C.leaf.length)], L: 'site', k: 'tree', sh: 1 });
    });
    S.meta = { nb: nb, nf: nf, halls: halls, empty: empty, H: H, BH: BH, fence: [fx0, 0, fz0, fx1, Math.max(BH + 6, 12), fz1], core: [bb[0] - 6, 0, bb[1] - 6, bb[2] + 6, Math.max(BH + 4, 10), pz1], kv: kv, gis: gis, lod: lod, prefab: prefab };
    S.count('hallfloor', halls);
    return S;
  }

  /* ================================================================ renderer (WebGL 1, no library) */
  var GL = null, CV = null, HOST = null, OK = null, LOST = false, PRG = null, PRF = null, BGB = null;
  var BUF = { tri: [], lin: [], fan: null, sh: null }, SCN = null, SIG = '';
  var VSM = 'attribute vec3 aP;attribute vec3 aN;attribute vec4 aC;attribute vec2 aG;uniform mat4 uVP;uniform float uX;uniform vec4 uS[' + NG + '];uniform vec3 uE;' +
    'varying vec4 vC;varying vec3 vN;varying vec3 vS;varying float vD;' +
    'void main(){vec3 p=aP;p.y+=aG.y*uX;vec4 s=uS[int(aG.x+.5)];vC=aC;vN=aN;vS=s.xyz;vD=distance(p,uE);gl_Position=uVP*vec4(p,1.);}';
  var VSF = 'attribute vec3 aP;attribute vec3 aO;attribute vec4 aC;attribute vec3 aG;uniform mat4 uVP;uniform float uX;uniform vec4 uS[' + NG + '];uniform vec3 uE;uniform float uT;' +
    'varying vec4 vC;varying vec3 vN;varying vec3 vS;varying float vD;' +
    'void main(){float a=uT*(aG.z-128.)/20.;float c=cos(a),s=sin(a);vec3 p=aP+vec3(aO.x*c-aO.z*s,aO.y,aO.x*s+aO.z*c);p.y+=aG.y*uX;' +
    'vec4 st=uS[int(aG.x+.5)];vC=aC;vN=vec3(0.,1.,0.);vS=st.xyz;vD=distance(p,uE);gl_Position=uVP*vec4(p,1.);}';
  var FS = 'precision mediump float;uniform vec3 uL;uniform float uLit;uniform vec3 uFC;uniform vec2 uF;uniform float uA;' +
    'varying vec4 vC;varying vec3 vN;varying vec3 vS;varying float vD;' +
    'void main(){vec3 c=vC.rgb;if(uLit>.5){vec3 n=normalize(vN);float d=max(dot(n,uL),0.);c*=.55+.17*(.5+.5*n.y)+.36*d;}' +
    'c=mix(c,vec3(.87,.88,.92),vS.x*.74);c=mix(c,vec3(1.,.7,.18),vS.y*.42);c=mix(c,vec3(.98,.62,.12),vS.z*.3);' +
    'c=mix(c,uFC,clamp((vD-uF.x)/(uF.y-uF.x),0.,1.)*.82);gl_FragColor=vec4(c,vC.a*(1.-.55*vS.x)*uA);}';
  function shader(type, src) { var s = GL.createShader(type); GL.shaderSource(s, src); GL.compileShader(s); if (!GL.getShaderParameter(s, GL.COMPILE_STATUS)) throw new Error(GL.getShaderInfoLog(s)); return s; }
  function program(vs, attrs) {
    var p = GL.createProgram(); GL.attachShader(p, shader(GL.VERTEX_SHADER, vs)); GL.attachShader(p, shader(GL.FRAGMENT_SHADER, FS));
    attrs.forEach(function (a, i) { GL.bindAttribLocation(p, i, a); }); GL.linkProgram(p);
    if (!GL.getProgramParameter(p, GL.LINK_STATUS)) throw new Error(GL.getProgramInfoLog(p));
    var u = {}; ['uVP', 'uX', 'uS', 'uE', 'uT', 'uL', 'uLit', 'uFC', 'uF', 'uA'].forEach(function (n) { u[n] = GL.getUniformLocation(p, n === 'uS' ? 'uS[0]' : n); });
    return { p: p, u: u };
  }
  function setup() {
    PRG = program(VSM, ['aP', 'aN', 'aC', 'aG']); PRF = program(VSF, ['aP', 'aO', 'aC', 'aG']);
    var top = [214, 226, 240], bot = [240, 243, 238], v = [[-1, 1, top], [1, 1, top], [1, -1, bot], [-1, -1, bot]], ab = new ArrayBuffer(6 * 24), f = new Float32Array(ab), u8 = new Uint8Array(ab);
    [0, 1, 2, 0, 2, 3].forEach(function (ix, j) { var q = v[ix]; f[j * 6] = q[0]; f[j * 6 + 1] = q[1]; f[j * 6 + 2] = .99999; u8[j * 24 + 13] = 127; u8[j * 24 + 16] = q[2][0]; u8[j * 24 + 17] = q[2][1]; u8[j * 24 + 18] = q[2][2]; u8[j * 24 + 19] = 255; });
    BGB = vbuf(ab);
  }
  function ok() {
    if (OK !== null) return OK;
    try {
      CV = document.createElement('canvas'); CV.className = 'tc3-cv'; CV.tabIndex = 0;
      var at = { antialias: true, alpha: false, stencil: true, depth: true, premultipliedAlpha: true, preserveDrawingBuffer: false };
      GL = CV.getContext('webgl', at) || CV.getContext('experimental-webgl', at);
      if (!GL) return (OK = false);
      setup();
      CV.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); LOST = true; }, false);
      CV.addEventListener('webglcontextrestored', function () { LOST = false; try { setup(); BUF = { tri: [], lin: [], fan: null, sh: null }; if (SCN) upload(SCN); } catch (er) { console.error(er); } kick(); }, false);
      OK = true;
    } catch (er) { console.error(er); GL = null; OK = false; }
    return OK;
  }
  function vbuf(ab) { var b = GL.createBuffer(); GL.bindBuffer(GL.ARRAY_BUFFER, b); GL.bufferData(GL.ARRAY_BUFFER, ab, GL.STATIC_DRAW); return b; }
  function ibuf(a) { var b = GL.createBuffer(); GL.bindBuffer(GL.ELEMENT_ARRAY_BUFFER, b); GL.bufferData(GL.ELEMENT_ARRAY_BUFFER, new Uint16Array(a), GL.STATIC_DRAW); return b; }
  function packV(p, q, c, gg) {
    var n = p.length / 3, ab = new ArrayBuffer(n * 24), f = new Float32Array(ab), i8 = new Int8Array(ab), u8 = new Uint8Array(ab);
    for (var i = 0; i < n; i++) {
      var o = i * 6, b = i * 24;
      f[o] = p[i * 3]; f[o + 1] = p[i * 3 + 1]; f[o + 2] = p[i * 3 + 2];
      if (q) { i8[b + 12] = Math.round(q[i * 3] * 127); i8[b + 13] = Math.round(q[i * 3 + 1] * 127); i8[b + 14] = Math.round(q[i * 3 + 2] * 127); } else i8[b + 13] = 127;
      u8[b + 16] = c[i * 4]; u8[b + 17] = c[i * 4 + 1]; u8[b + 18] = c[i * 4 + 2]; u8[b + 19] = c[i * 4 + 3]; u8[b + 20] = gg[i * 2]; u8[b + 21] = gg[i * 2 + 1];
    }
    return ab;
  }
  function free() {
    BUF.tri.forEach(function (b) { GL.deleteBuffer(b.vb); GL.deleteBuffer(b.ib); }); BUF.lin.forEach(function (b) { GL.deleteBuffer(b.vb); });
    if (BUF.fan) GL.deleteBuffer(BUF.fan.vb); if (BUF.sh) GL.deleteBuffer(BUF.sh.vb);
  }
  function upload(S) {
    if (BUF.tri.length || BUF.lin.length) free();
    BUF = { tri: [], lin: [], fan: null, sh: null };
    Object.keys(S.M).forEach(function (id) {
      var M = S.M[id], tr = id.slice(-1) === '~', Ly = tr ? id.slice(0, -1) : id;
      M.ch.forEach(function (k) { if (k.n) BUF.tri.push({ L: Ly, tr: tr, vb: vbuf(packV(k.p, k.q, k.c, k.g)), ib: ibuf(k.i), n: k.i.length }); });
      if (M.lp.length) BUF.lin.push({ L: Ly, tr: tr || M.lc.some(function (v, j) { return j % 4 === 3 && v < 255; }), vb: vbuf(packV(M.lp, null, M.lc, M.lg)), n: M.lp.length / 3 });
    });
    var sp = [], sc = [], sg = [], y = .08;
    S.sh.forEach(function (poly) { for (var j = 1; j < poly.length - 1; j++) [poly[0], poly[j], poly[j + 1]].forEach(function (q) { sp.push(q[0], y, q[1]); sc.push(C.sh[0], C.sh[1], C.sh[2], 255); sg.push(0, 0); }); });
    if (sp.length) BUF.sh = { vb: vbuf(packV(sp, null, sc, sg)), n: sp.length / 3 };
    if (S.fans.length) {
      var nv = 0; S.fans.forEach(function (fn) { nv += fn.nb * 6; });
      var ab = new ArrayBuffer(nv * 32), f = new Float32Array(ab), u8 = new Uint8Array(ab), v = 0;
      S.fans.forEach(function (fn, fi) {
        var spd = cl(Math.round(128 + fn.s * 20 * (fi % 3 ? 1 : -1)), 1, 254);
        for (var b = 0; b < fn.nb; b++) {
          var a = fn.a0 + b / fn.nb * TAU, dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx, r = fn.r;
          var P = [[dx * .16 * r + px * .07 * r, dz * .16 * r + pz * .07 * r], [dx * r + px * .22 * r, dz * r + pz * .22 * r], [dx * r - px * .1 * r, dz * r - pz * .1 * r], [dx * .16 * r - px * .07 * r, dz * .16 * r - pz * .07 * r]];
          [0, 1, 2, 0, 2, 3].forEach(function (ix) {
            var o = v * 8, bb = v * 32; f[o] = fn.p[0]; f[o + 1] = fn.p[1]; f[o + 2] = fn.p[2]; f[o + 3] = P[ix][0]; f[o + 4] = 0; f[o + 5] = P[ix][1];
            u8[bb + 24] = fn.c[0]; u8[bb + 25] = fn.c[1]; u8[bb + 26] = fn.c[2]; u8[bb + 27] = 255; u8[bb + 28] = fn.k; u8[bb + 29] = fn.f; u8[bb + 30] = spd; v++;
          });
        }
      });
      BUF.fan = { vb: vbuf(ab), n: nv };
    }
  }
  function bindMain(vb) {
    GL.bindBuffer(GL.ARRAY_BUFFER, vb);
    GL.vertexAttribPointer(0, 3, GL.FLOAT, false, 24, 0); GL.vertexAttribPointer(1, 3, GL.BYTE, true, 24, 12);
    GL.vertexAttribPointer(2, 4, GL.UNSIGNED_BYTE, true, 24, 16); GL.vertexAttribPointer(3, 2, GL.UNSIGNED_BYTE, false, 24, 20);
  }
  function bindFan(vb) {
    GL.bindBuffer(GL.ARRAY_BUFFER, vb);
    GL.vertexAttribPointer(0, 3, GL.FLOAT, false, 32, 0); GL.vertexAttribPointer(1, 3, GL.FLOAT, false, 32, 12);
    GL.vertexAttribPointer(2, 4, GL.UNSIGNED_BYTE, true, 32, 24); GL.vertexAttribPointer(3, 3, GL.UNSIGNED_BYTE, false, 32, 28);
  }

  /* camera */
  var FOV = 30 * PI / 180, CAM = { t: [0, 0, 0], d: 200, yaw: .62, pit: .56 }, GOAL = null, HOMEV = null, DMIN = 6, DMAX = 4000, AR = 1860 / 840;
  var MODE = 2, MODE_SET = false, EXP = 0, EXP_T = 0, EXP_FULL = 10, TIME = 0;
  function eye(cm) { var cp = Math.cos(cm.pit); return [cm.t[0] + cm.d * cp * Math.sin(cm.yaw), cm.t[1] + cm.d * Math.sin(cm.pit), cm.t[2] + cm.d * cp * Math.cos(cm.yaw)]; }
  function matVP(cm) {
    var e = eye(cm), z = norm(sub3(e, cm.t)), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    var V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
    var n = Math.max(.5, cm.d * .02), fa = cm.d * 8 + 2000, f1 = 1 / Math.tan(FOV / 2), nf = 1 / (n - fa);
    var P = [f1 / AR, 0, 0, 0, 0, f1, 0, 0, 0, 0, (fa + n) * nf, -1, 0, 0, 2 * fa * n * nf, 0], o = new Array(16);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += P[k * 4 + j] * V[i * 4 + k]; o[i * 4 + j] = s; }
    return o;
  }
  function xf(M, p) { return [M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14], M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]]; }
  function fitView(b, yaw, pit, pad) {
    var c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2 * .6, (b[2] + b[5]) / 2], cm = { t: c, d: Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) * 1.3 + 6, yaw: yaw, pit: pit };
    /* scale to the box and centre its picture: the target slides across the ground, so the orbit keeps its pivot */
    for (var it = 0; it < 9; it++) {
      var VP = matVP(cm), x0 = 9, x1 = -9, y0 = 9, y1 = -9, behind = false;
      for (var q = 0; q < 8; q++) {
        var v = xf(VP, [q & 1 ? b[3] : b[0], q & 2 ? b[4] : b[1], q & 4 ? b[5] : b[2]]); if (v[3] <= .01) { behind = true; break; }
        var nx = v[0] / v[3], ny = v[1] / v[3]; if (nx < x0) x0 = nx; if (nx > x1) x1 = nx; if (ny < y0) y0 = ny; if (ny > y1) y1 = ny;
      }
      if (behind) { cm.d = cl(cm.d * 2, DMIN, DMAX); continue; }
      var hh = cm.d * Math.tan(FOV / 2), hw = hh * AR, cy = Math.cos(cm.yaw), sy = Math.sin(cm.yaw), mx = (x0 + x1) / 2 * hw, my = (y0 + y1) / 2 * hh / Math.max(.35, Math.sin(cm.pit));
      cm.t = [cm.t[0] + cy * mx - sy * my, cm.t[1], cm.t[2] - sy * mx - cy * my];
      cm.d = cl(cm.d * Math.max(.3, Math.max(x1 - x0, y1 - y0) / 2 / (pad || .9)), DMIN, DMAX);
    }
    return cm;
  }
  function clampCam() { CAM.d = cl(CAM.d, DMIN, DMAX); CAM.pit = cl(CAM.pit, .06, 1.53); if (SCN) { var f = SCN.meta.fence, m = 60; CAM.t[0] = cl(CAM.t[0], f[0] - m, f[3] + m); CAM.t[2] = cl(CAM.t[2], f[2] - m, f[5] + m); CAM.t[1] = cl(CAM.t[1], 0, 80); } }
  function lensBox() {
    var ks = FOCUS[CARD], b = null;
    if (ks && SCN) SCN.picks.forEach(function (pk) { if (pk.mod > 0 || ks.indexOf(KIND[pk.k]) < 0) return; var x = pk.b; if (!b) b = x.slice(); else { b[0] = Math.min(b[0], x[0]); b[1] = Math.min(b[1], x[1]); b[2] = Math.min(b[2], x[2]); b[3] = Math.max(b[3], x[3]); b[4] = Math.max(b[4], x[4]); b[5] = Math.max(b[5], x[5]); } });
    return b || (CARD === 'FSM' ? SCN.meta.fence : SCN.meta.core);
  }
  function home(now) { var lb = lensBox(), wide = (lb[3] - lb[0]) / Math.max(1, lb[5] - lb[2]), v = fitView(lb, wide > 2 ? .34 : .62, .56, .9); HOMEV = v; if (now) { CAM = { t: v.t.slice(), d: v.d, yaw: v.yaw, pit: v.pit }; GOAL = null; } else GOAL = v; kick(); }
  function planView() { var v = fitView(SCN.meta.fence, 0, 1.5, .94); GOAL = v; kick(); }
  function angTo(a, b) { var d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; }

  /* view state for each group: x = greyed, y = highlighted, z = changed (amber) */
  var CARD = 'DC', CTX = null, AIRK = 'crah', PIDS = {}, HOTS = {}, CHG = {}, UNITNO = {}, FLOWK = null, HOVER = null, ST4 = new Float32Array(NG * 4);
  function keyOf(kind) {
    var m = LENS[CARD] || LENS.DC, v = m[kind]; if (!v) return null;
    if (v === '@air') v = AIRK;
    if (v.indexOf('/') > 0) return CARD === 'DC' ? v : null;
    return PIDS[v] ? v : null;
  }
  function states() {
    var pulse = .55 + .45 * Math.sin(TIME * 3.2);
    for (var i = 0; i < NG; i++) {
      var k = KIND[i], key = keyOf(k), ctx = CONTEXT[k], dim = ctx || key ? 0 : .78, hi = 0;
      if (!ctx && FLOWK) { var on = key && FLOWK.indexOf(key) >= 0; dim = on ? 0 : Math.max(dim, .62); hi = on ? .35 + .4 * pulse : 0; }
      if (HOVER && key === HOVER) hi = Math.max(hi, .75);
      ST4[i * 4] = dim; ST4[i * 4 + 1] = hi; ST4[i * 4 + 2] = key && CHG[key] ? .6 + .4 * pulse : 0; ST4[i * 4 + 3] = 0;
    }
  }
  function common(P, VP, e) {
    GL.uniformMatrix4fv(P.u.uVP, false, new Float32Array(VP)); GL.uniform1f(P.u.uX, EXP); GL.uniform4fv(P.u.uS, ST4); GL.uniform3fv(P.u.uE, e);
    GL.uniform3fv(P.u.uL, SUN); GL.uniform3fv(P.u.uFC, [.9, .93, .96]); GL.uniform2fv(P.u.uF, [CAM.d * 1.5, CAM.d * 6 + 400]); GL.uniform1f(P.u.uA, 1);
  }
  function draw() {
    var VP = matVP(CAM), e = eye(CAM), mode = MODE;
    function vis(Ly) { return (LM[Ly] & mode) !== 0; }
    GL.viewport(0, 0, CV.width, CV.height);
    GL.clearColor(.9, .93, .96, 1); GL.clearStencil(0); GL.clear(GL.COLOR_BUFFER_BIT | GL.DEPTH_BUFFER_BIT | GL.STENCIL_BUFFER_BIT);
    states();
    GL.useProgram(PRG.p); [0, 1, 2, 3].forEach(function (a) { GL.enableVertexAttribArray(a); });
    common(PRG, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], [0, 0, 0]); GL.uniform2fv(PRG.u.uF, [1e8, 1e9]); GL.uniform1f(PRG.u.uLit, 0);
    GL.disable(GL.DEPTH_TEST); GL.depthMask(false); bindMain(BGB); GL.drawArrays(GL.TRIANGLES, 0, 6);
    common(PRG, VP, e);
    GL.enable(GL.DEPTH_TEST); GL.depthFunc(GL.LEQUAL); GL.depthMask(true); GL.disable(GL.BLEND);
    GL.uniform1f(PRG.u.uLit, 1); GL.enable(GL.POLYGON_OFFSET_FILL); GL.polygonOffset(1, 1);
    BUF.tri.forEach(function (b) { if (!b.tr && vis(b.L)) { bindMain(b.vb); GL.bindBuffer(GL.ELEMENT_ARRAY_BUFFER, b.ib); GL.drawElements(GL.TRIANGLES, b.n, GL.UNSIGNED_SHORT, 0); } });
    GL.disable(GL.POLYGON_OFFSET_FILL);
    GL.uniform1f(PRG.u.uLit, 0);
    BUF.lin.forEach(function (b) { if (!b.tr && vis(b.L)) { bindMain(b.vb); GL.drawArrays(GL.LINES, 0, b.n); } });
    if (BUF.fan) { GL.useProgram(PRF.p); common(PRF, VP, e); GL.uniform1f(PRF.u.uT, TIME); GL.uniform1f(PRF.u.uLit, 0); bindFan(BUF.fan.vb); GL.drawArrays(GL.TRIANGLES, 0, BUF.fan.n); GL.useProgram(PRG.p); }
    GL.enable(GL.BLEND); GL.blendFunc(GL.SRC_ALPHA, GL.ONE_MINUS_SRC_ALPHA); GL.depthMask(false);
    if (BUF.sh) {   /* shadows: each pixel darkened once (stencil) */
      GL.enable(GL.STENCIL_TEST); GL.stencilFunc(GL.EQUAL, 0, 255); GL.stencilOp(GL.KEEP, GL.KEEP, GL.INCR);
      GL.enable(GL.POLYGON_OFFSET_FILL); GL.polygonOffset(-1, -2); GL.uniform1f(PRG.u.uA, .16);
      bindMain(BUF.sh.vb); GL.drawArrays(GL.TRIANGLES, 0, BUF.sh.n);
      GL.disable(GL.POLYGON_OFFSET_FILL); GL.disable(GL.STENCIL_TEST); GL.uniform1f(PRG.u.uA, 1);
    }
    ['int', 'site', 'roof', 'ext', 'ghost'].forEach(function (Ly) {
      if (!vis(Ly)) return;
      GL.uniform1f(PRG.u.uLit, 1);
      BUF.tri.forEach(function (b) { if (b.tr && b.L === Ly) { bindMain(b.vb); GL.bindBuffer(GL.ELEMENT_ARRAY_BUFFER, b.ib); GL.drawElements(GL.TRIANGLES, b.n, GL.UNSIGNED_SHORT, 0); } });
      GL.uniform1f(PRG.u.uLit, 0);
      BUF.lin.forEach(function (b) { if (b.tr && b.L === Ly) { bindMain(b.vb); GL.drawArrays(GL.LINES, 0, b.n); } });
    });
    GL.depthMask(true); GL.disable(GL.BLEND);
    return VP;
  }

  /* ================================================================ host, labels, interaction */
  var SW3 = 1860, SH3 = 840, SCALE = 0, LBL = true, ROT = false, ON = false, INVIEW = true, STILL = false, LITE = false, ACTIVE = false;
  var RUN = false, LASTT = 0, LASTDRAW = 0, DIRTY = true, LABS = [], LAB_SIG = '', MSG_T = null;
  var IC = {
    reset: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/></svg>',
    plan: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/></svg>',
    zin: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>', zout: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
    cube: '<svg viewBox="0 0 24 24"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg>'
  };
  function build() {
    HOST = document.createElement('div'); HOST.className = 'tc3 tc-abs';
    HOST.innerHTML = '<div class="tc3-labs"></div><div class="tc3-tb"></div><div class="tc3-tr"></div><div class="tc3-cap"></div><div class="tc3-hint"></div><div class="tc3-msg" hidden></div>';
    HOST.insertBefore(CV, HOST.firstChild);
    CV.setAttribute('role', 'img');
    HOST.addEventListener('click', function (ev) {
      var lb = ev.target.closest('[data-k3]'); if (lb) { ev.stopPropagation(); go(lb.getAttribute('data-k3')); return; }
      var b = ev.target.closest('button'); if (!b || !HOST.contains(b)) return; ev.stopPropagation();
      if (b.hasAttribute('data-m3')) { setMode(+b.getAttribute('data-m3'), true); return; }
      var tg = b.getAttribute('data-t3'); if (tg === 'lab') LBL = !LBL; else if (tg === 'rot') ROT = !ROT;
      var c3 = b.getAttribute('data-c3');
      if (c3 === 'reset') home(); else if (c3 === 'top') planView(); else if (c3 === 'in') zoomBy(-.4); else if (c3 === 'out') zoomBy(.4);
      LAB_SIG = ''; toolbar(); kick();
    });
    HOST.addEventListener('pointermove', function (ev) { if (ev.target !== CV) hideTip(); });
    HOST.addEventListener('pointerover', function (ev) { var lb = ev.target.closest && ev.target.closest('[data-k3]'); if (lb && HOVER !== lb.getAttribute('data-k3')) { HOVER = lb.getAttribute('data-k3'); kick(); } });
    HOST.addEventListener('pointerout', function (ev) { var lb = ev.target.closest && ev.target.closest('[data-k3]'); if (lb && !(ev.relatedTarget && lb.contains(ev.relatedTarget))) { HOVER = null; kick(); } });
    CV.addEventListener('pointerdown', down); CV.addEventListener('pointermove', move); CV.addEventListener('pointerup', up); CV.addEventListener('pointercancel', up);
    CV.addEventListener('pointerleave', function () { ACTIVE = false; if (!DRAG) { HOVER = null; hideTip(); kick(); } });
    CV.addEventListener('wheel', wheel, { passive: false });
    CV.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    CV.addEventListener('keydown', key);
    if (g.IntersectionObserver) try { new IntersectionObserver(function (en) { INVIEW = en[en.length - 1].isIntersecting; if (INVIEW) kick(); }).observe(HOST); } catch (x) { }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  }
  function toolbar() {
    if (!HOST) return;
    HOST.querySelector('.tc3-tb').innerHTML = '<span class="tc3-seg" role="group" aria-label="' + te(['View', '视图']) + '">' + [[1, ['Exterior', '外观']], [2, ['Inside', '内部']], [4, ['Floors', '分层']]].map(function (b) {
      return '<button type="button" data-m3="' + b[0] + '" aria-pressed="' + (MODE === b[0]) + '"' + (MODE === b[0] ? ' class="on"' : '') + '>' + te(b[1]) + '</button>'; }).join('') + '</span>' +
      '<button type="button" class="tc3-tg' + (LBL ? ' on' : '') + '" data-t3="lab" aria-pressed="' + LBL + '">' + te(['Labels', '标注']) + '</button>' +
      '<button type="button" class="tc3-tg' + (ROT ? ' on' : '') + '" data-t3="rot" aria-pressed="' + ROT + '">' + te(['Auto-rotate', '自动旋转']) + '</button>';
    HOST.querySelector('.tc3-tr').innerHTML = [['reset', IC.reset, ['Reset view', '复位视角']], ['top', IC.plan, ['Plan view', '俯视图']], ['in', IC.zin, ['Zoom in', '放大']], ['out', IC.zout, ['Zoom out', '缩小']]].map(function (b) {
      return '<button type="button" data-c3="' + b[0] + '" title="' + te(b[2]) + '" aria-label="' + te(b[2]) + '">' + b[1] + '</button>'; }).join('');
    HOST.querySelector('.tc3-hint').textContent = t(TOUCHY ? ['Swipe sideways to turn · pinch to zoom · tap equipment for its panel', '左右滑动旋转 · 双指缩放 · 点按设备打开面板'] :
      ['Drag to turn · right-drag or Shift to pan · Ctrl + scroll to zoom · click equipment for its panel', '拖动旋转 · 右键或Shift平移 · Ctrl+滚轮缩放 · 点击设备打开面板']);
    CV.setAttribute('aria-label', t(['3D model of the facility; equipment opens its panel when clicked', '设施三维模型；点击设备打开其面板']));
  }
  var TOUCHY = !!(g.matchMedia && g.matchMedia('(pointer: coarse)').matches);
  function caption() {
    var S = SCN, M = S.meta, n = S.n, R = CTX.R, el = R.el || {}, me = R.me || {}, it = [];
    function add(v, w) { if (v) it.push(F(v) + ' ' + t(w)); }
    add(M.nb, M.nb > 1 ? ['buildings', '栋建筑'] : ['building', '栋建筑']); add(M.nf, M.nf > 1 ? ['storeys', '层'] : ['storey', '层']);
    it.push(F(M.halls) + ' ' + t(['data halls', '个数据机房']) + (M.empty ? t([' (+' + M.empty + ' for later phases)', '（另' + M.empty + '个预留）']) : ''));
    add(R.cap.racks, ['racks', '个机柜']); add(el.genTotal, ['generators', '台发电机']); add(el.txTotal, ['transformers', '台变压器']);
    add(n.tower, ['tower cells', '格冷却塔']); add(n.chiller, ['chillers', '台冷机']); add(n.dry, ['dry coolers', '台干冷器']); add(n.cdu, ['CDUs', '台CDU']); add(n.bess, ['BESS containers', '个储能集装箱']);
    var lensNote = CARD === 'DC' ? '' : '<span>' + te(['This slide\'s systems are in colour, the rest of the facility is greyed.', '本页系统以彩色显示，设施其余部分为灰色。']) + '</span>';
    var lg = [['p', ['Power', '供电']], ['c', ['Cooling', '制冷']], ['i', ['IT & network', 'IT与网络']], ['s', ['Safety & security', '消防安防']]].map(function (q) { return '<i style="--c:' + SYS[q[0]] + '">' + te(q[1]) + '</i>'; }).join('');
    HOST.querySelector('.tc3-cap').innerHTML = '<b>' + te(['3D model of this design', '本设计三维模型']) + '</b> ' + esc(it.join(' · ')) + lensNote +
      '<span>' + te(['Indicative massing in the style of typical campuses — multi-storey colocation in Jakarta, two-building hyperscale campuses such as PDG JC3 Bekasi (dual PLN feeds), high-density AI halls such as EDGNEX by DAMAC Jakarta. Counts and sizes follow the design basis.',
        '体量为示意，参照典型园区——雅加达多层托管数据中心、PDG JC3勿加泗等两栋式超大规模园区（PLN双回路供电）、DAMAC旗下EDGNEX雅加达等高密度AI机房；数量与规格随设计基准变化。']) + '</span><em>' + lg + '</em>';
  }
  function setMode(m, user) {
    if (user && SCN && (m === 4) !== (MODE === 4)) {   /* the exploded floors need more height: lift the view with them, and back */
      var dy = SCN.meta.nf * EXP_FULL * .5 * (m === 4 ? 1 : -1), base = GOAL || CAM;
      GOAL = { t: [base.t[0], Math.max(0, base.t[1] + dy), base.t[2]], d: base.d * (m === 4 ? 1.15 : 1 / 1.15), yaw: base.yaw, pit: base.pit };
    }
    if (user) MODE_SET = true; MODE = m; EXP_T = m === 4 ? EXP_FULL : 0; LAB_SIG = ''; HOVER = null; toolbar(); kick();
  }
  function zoomBy(dz) { GOAL = null; CAM.d = cl(CAM.d * Math.exp(dz), DMIN, DMAX); kick(); }
  function msg(m) {
    var el = HOST && HOST.querySelector('.tc3-msg'); if (!el) return;
    el.textContent = t(m); el.hidden = false; clearTimeout(MSG_T); MSG_T = setTimeout(function () { el.hidden = true; }, 1800);
  }
  function local(ev) { var r = HOST.getBoundingClientRect(); return [(ev.clientX - r.left) * SW3 / (r.width || 1), (ev.clientY - r.top) * SH3 / (r.height || 1)]; }
  var PTR = {}, DRAG = null;
  function ids() { return Object.keys(PTR); }
  function down(ev) {
    if (ev.pointerType === 'mouse' && ev.button > 2) return;
    try { CV.focus({ preventScroll: true }); } catch (x) { }
    ACTIVE = true; PTR[ev.pointerId] = local(ev); try { CV.setPointerCapture(ev.pointerId); } catch (x) { }
    var I = ids();
    if (I.length === 1) DRAG = { t: Date.now(), moved: 0, pan: ev.button === 2 || ev.button === 1 || ev.shiftKey };
    else if (I.length === 2) DRAG = { t: 0, moved: 99, pinch: Math.hypot(PTR[I[0]][0] - PTR[I[1]][0], PTR[I[0]][1] - PTR[I[1]][1]), mid: [(PTR[I[0]][0] + PTR[I[1]][0]) / 2, (PTR[I[0]][1] + PTR[I[1]][1]) / 2] };
    GOAL = null; hideTip(); CV.classList.add('drag');
  }
  function panBy(dx, dy) {
    var k = CAM.d * .0016, cy = Math.cos(CAM.yaw), sy = Math.sin(CAM.yaw);
    CAM.t[0] += -cy * dx * k - sy * dy * k; CAM.t[2] += sy * dx * k - cy * dy * k; clampCam();
  }
  function move(ev) {
    var p = local(ev);
    if (PTR[ev.pointerId] && DRAG) {
      var prev = PTR[ev.pointerId], I = ids(); PTR[ev.pointerId] = p;
      if (I.length >= 2 && DRAG.pinch) {
        var a = PTR[I[0]], b = PTR[I[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        CAM.d = cl(CAM.d * DRAG.pinch / Math.max(1, d), DMIN, DMAX); DRAG.pinch = d; panBy(m[0] - DRAG.mid[0], m[1] - DRAG.mid[1]); DRAG.mid = m;
      } else {
        var dx = p[0] - prev[0], dy = p[1] - prev[1]; DRAG.moved += Math.abs(dx) + Math.abs(dy);
        if (DRAG.pan || ev.shiftKey) panBy(dx, dy); else { CAM.yaw -= dx * .0055; CAM.pit = cl(CAM.pit + dy * .0045, .06, 1.53); }
      }
      kick(); return;
    }
    if (ev.pointerType !== 'touch') hoverAt(p, ev);
  }
  function up(ev) {
    var had = PTR[ev.pointerId]; delete PTR[ev.pointerId]; try { CV.releasePointerCapture(ev.pointerId); } catch (x) { }
    var I = ids();
    if (!I.length) {
      CV.classList.remove('drag');
      if (DRAG && had && ev.type === 'pointerup' && DRAG.moved < 7 && Date.now() - DRAG.t < 700) clickAt(local(ev));
      DRAG = null;
    } else if (I.length === 1) DRAG = { t: 0, moved: 99, pan: false };
    kick();
  }
  function wheel(ev) {
    var focus = !!(HOST.closest && HOST.closest('.tc-focus'));
    if (!(ev.ctrlKey || ev.metaKey || ACTIVE || focus)) { msg(['Hold Ctrl (⌘ on Mac) and scroll to zoom, or click the model first', '按住Ctrl（Mac为⌘）滚动缩放，或先点击模型']); return; }
    ev.preventDefault(); zoomBy((ev.deltaY * (ev.deltaMode === 1 ? 16 : 1)) * .0014);
  }
  function key(ev) {
    var k = ev.key, h = true;
    if (k === 'ArrowLeft') CAM.yaw += .12; else if (k === 'ArrowRight') CAM.yaw -= .12; else if (k === 'ArrowUp') CAM.pit = cl(CAM.pit + .08, .06, 1.53); else if (k === 'ArrowDown') CAM.pit = cl(CAM.pit - .08, .06, 1.53);
    else if (k === '+' || k === '=') zoomBy(-.25); else if (k === '-' || k === '_') zoomBy(.25); else if (k === '0' || k === 'Home') home(); else h = false;
    if (h) { ev.preventDefault(); ev.stopPropagation(); GOAL = null; kick(); }
  }
  function ray(p) {
    var e = eye(CAM), f = norm(sub3(CAM.t, e)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), tn = Math.tan(FOV / 2), nx = p[0] / SW3 * 2 - 1, ny = 1 - p[1] / SH3 * 2;
    return { o: e, d: norm([f[0] + (r[0] * nx * AR + u[0] * ny) * tn, f[1] + (r[1] * nx * AR + u[1] * ny) * tn, f[2] + (r[2] * nx * AR + u[2] * ny) * tn]) };
  }
  function pickAt(p) {
    if (!SCN) return null;
    var R = ray(p), o = R.o, iv = [1 / R.d[0], 1 / R.d[1], 1 / R.d[2]], best = null, bt = 1e9;
    SCN.picks.forEach(function (pk) {
      if (!(pk.m & MODE)) return;
      var b = pk.b, oy = pk.f * EXP, t1, t2, tn, tx;
      t1 = (b[0] - o[0]) * iv[0]; t2 = (b[3] - o[0]) * iv[0]; tn = Math.min(t1, t2); tx = Math.max(t1, t2);
      t1 = (b[1] + oy - o[1]) * iv[1]; t2 = (b[4] + oy - o[1]) * iv[1]; tn = Math.max(tn, Math.min(t1, t2)); tx = Math.min(tx, Math.max(t1, t2));
      t1 = (b[2] - o[2]) * iv[2]; t2 = (b[5] - o[2]) * iv[2]; tn = Math.max(tn, Math.min(t1, t2)); tx = Math.min(tx, Math.max(t1, t2));
      if (tx >= Math.max(tn, 0) && tn < bt) { bt = tn; best = pk; }
    });
    return best;
  }
  var HT = 0;
  function hoverAt(p, ev) {
    var now = Date.now(); if (now - HT < 30) return; HT = now;
    var hit = pickAt(p), key = hit ? keyOf(KIND[hit.k]) : null;
    if (key !== HOVER) { HOVER = key; kick(); }
    CV.classList.toggle('hov', !!key);
    if (key) showTip(ev, hit, key); else hideTip();
  }
  function tipEl() { var w = HOST && HOST.closest('.tc-wrap'); return w ? { w: w, t: w.querySelector('.tc-tip') } : null; }
  function nameOf(key, kind, lab) { var h = HOTS[key]; return h && h.n ? h.n : t((lab && NAME[key]) || NAME[kind] || [key, key]); }
  function showTip(ev, hit, key) {
    var o = tipEl(); if (!o || !o.t) return;
    var kind = KIND[hit.k], h = HOTS[key] || {}, n = SCN.n[kind], un = UNIT[kind], id = 'k3:' + key + ':' + kind + ':' + MODE;
    if (o.t.__k !== id) {
      o.t.__k = id;
      o.t.innerHTML = '<b>' + esc(nameOf(key, kind)) + '</b>' + (h.d ? '<span>' + esc(h.d) + '</span>' : '') + (n && un ? '<span>' + te(['In the model: ', '模型中：']) + esc(F(n) + (lang() === 'zh' ? '' : ' ') + t(un)) + '</span>' : '') +
        '<i>' + te(key.indexOf('/') > 0 ? ['Click: opens it on the Critical Power Chain slide', '点击：在关键供电页中打开'] : ['Click for the full panel', '点击打开完整面板']) + '</i>';
    }
    var wr = o.w.getBoundingClientRect(); o.t.hidden = false;
    var x = ev.clientX - wr.left + 18, y = ev.clientY - wr.top + 18, tw = o.t.offsetWidth, th = o.t.offsetHeight;
    if (x + tw > wr.width - 8) x = ev.clientX - wr.left - tw - 14; if (y + th > wr.height - 8) y = ev.clientY - wr.top - th - 12;
    o.t.style.left = Math.max(6, x) + 'px'; o.t.style.top = Math.max(6, y) + 'px';
  }
  function hideTip() { var o = tipEl(); if (o && o.t && String(o.t.__k || '').indexOf('k3:') === 0) { o.t.hidden = true; o.t.__k = null; } if (CV) CV.classList.remove('hov'); }
  function lang() { return g.I18N ? g.I18N.lang() : 'en'; }
  function clickAt(p) { var hit = pickAt(p); if (!hit) return; var key = keyOf(KIND[hit.k]); if (key) go(key); }
  function go(key) {
    hideTip(); HOVER = null;
    if (key.indexOf('/') > 0) { var q = key.split('/'); TC.route([q[0], q[1]]); TC.render(); return; }
    TC.open(key);
  }
  /* labels: one per panel of the slide, at a representative piece of equipment visible in the current view */
  function bestAnchor(kind) {
    var list = SCN.anch[kind], best = null; if (!list) return null;
    list.forEach(function (a) { if ((a.m & MODE) && (!best || a.pri > best.pri)) best = a; });
    return best;
  }
  function labelList() {
    var seen = {}, out = [];
    var only = Object.keys(HOTS).length > 0;   /* label what the slide's drawing labels; everything else still answers hover and click */
    LABEL_ORDER.forEach(function (kind) { var key = keyOf(kind); if (!key || seen[key] || (only && !HOTS[key] && !UNITNO[key])) return; var a = bestAnchor(kind); if (!a) return; seen[key] = 1; out.push({ key: key, kind: kind, a: a }); });
    return out;
  }
  function labels() {
    var box = HOST.querySelector('.tc3-labs');
    var sig = [LBL, MODE, CARD, lang(), SIG, Object.keys(HOTS).length].join('|');
    if (sig === LAB_SIG) return; LAB_SIG = sig;
    LABS = LBL && SCN ? labelList() : [];
    box.innerHTML = LABS.map(function (l, i) {
      var no = UNITNO[l.key] || '', c = SYS[SYS_OF[l.kind] || 'o'];
      var nm = nameOf(l.key, l.kind, true); l.no = no;
      return '<div class="tc3-lab" data-k3="' + esc(l.key) + '" data-i="' + i + '"><i class="tc3-ln"></i><span class="tc3-bx" title="' + esc(nm) + '"><b style="background:' + c + '">' + esc(no || '•') + '</b><span>' + esc(nm) + '</span></span></div>';
    }).join('');
    LABS.forEach(function (l, i) { l.el = box.children[i]; l.w = 0; });
  }
  function placeLabels(VP) {
    if (!LABS.length) return;
    var placed = [], k = Math.max(1, 11.5 / Math.max(.2, SCALE) / 14), lift0 = 26 * k;
    ['.tc3-tb', '.tc3-tr', '.tc3-cap', '.tc3-hint'].forEach(function (s) { var u = HOST.querySelector(s); if (u && u.offsetWidth) placed.push([u.offsetLeft, u.offsetTop, u.offsetLeft + u.offsetWidth, u.offsetTop + u.offsetHeight]); });
    var pts = LABS.map(function (l) { var a = l.a, v = xf(VP, [a.p[0], a.p[1] + a.f * EXP, a.p[2]]); return { l: l, v: v }; });
    pts.sort(function (a, b) { return a.v[3] - b.v[3]; });
    pts.forEach(function (q) {
      var l = q.l, v = q.v, el = l.el;
      if (v[3] <= .1) { el.style.display = 'none'; return; }
      var x = (v[0] / v[3] + 1) / 2 * SW3, y = (1 - v[1] / v[3]) / 2 * SH3;
      if (x < -40 || x > SW3 + 40 || y < 30 || y > SH3 + 20) { el.style.display = 'none'; return; }
      el.style.display = '';
      if (!l.w) { var bx = el.lastChild; el.classList.remove('mini'); l.w = bx.offsetWidth; l.h = bx.offsetHeight; el.classList.add('mini'); l.wm = bx.offsetWidth; el.classList.remove('mini'); }
      /* the full label to the right of its leader, else to the left, one row higher each time; where none fits, its number alone */
      var r = null, lift = lift0, dx = 0, mini = false;
      function fits(c) { return c[1] >= 4 && c[0] >= 4 && c[2] <= SW3 - 4 && !placed.some(function (o) { return c[0] < o[2] + 5 && c[2] > o[0] - 5 && c[1] < o[3] + 3 && c[3] > o[1] - 3; }); }
      for (var tries = 0; tries < 12 && !r; tries++) {
        lift = lift0 + Math.floor(tries / 2) * (l.h + 5); dx = tries % 2 ? -(l.w - 24 * k) : 0;
        var c = [x - 12 * k + dx, y - lift - l.h, x - 12 * k + dx + l.w, y - lift];
        if (fits(c)) r = c;
      }
      for (tries = 0; tries < 7 && !r && l.no; tries++) {
        lift = lift0 * (.6 + tries * .7); dx = 0; mini = true;
        c = [x - 12 * k, y - lift - l.h, x - 12 * k + l.wm, y - lift];
        if (fits(c)) r = c;
      }
      if (!r) { el.style.display = 'none'; return; }
      placed.push(r); el.classList.toggle('mini', mini);
      el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; el.style.setProperty('--l', lift.toFixed(1) + 'px'); el.style.setProperty('--dx', dx.toFixed(1) + 'px');
    });
  }
  function resize() {
    var r = HOST.getBoundingClientRect(); if (!r.width) return false;
    var dpr = Math.min(g.devicePixelRatio || 1, LITE ? 1.5 : 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr), sc = Math.min(1, Math.sqrt(2.6e6 / Math.max(1, w * h)));
    w = Math.max(64, Math.round(w * sc)); h = Math.max(32, Math.round(h * sc));
    if (CV.width !== w || CV.height !== h) { CV.width = w; CV.height = h; }
    var s = r.width / SW3;
    if (Math.abs(s - SCALE) > .002) { SCALE = s; HOST.style.setProperty('--fz', Math.max(14, 11.5 / s).toFixed(1) + 'px'); HOST.classList.toggle('sm', s < .34); LABS.forEach(function (l) { l.w = 0; }); }
    return true;
  }
  function want() { return !!(GL && !LOST && HOST && HOST.isConnected && ON && INVIEW && !document.hidden && SCN); }
  function kick() { DIRTY = true; if (!RUN && want()) { RUN = true; LASTT = 0; g.requestAnimationFrame(frame); } }
  function step(dt) {
    var moving = false;
    if (GOAL) {
      var k = 1 - Math.exp(-dt * 5.5), dy = angTo(CAM.yaw, GOAL.yaw);
      for (var i = 0; i < 3; i++) CAM.t[i] += (GOAL.t[i] - CAM.t[i]) * k;
      CAM.d += (GOAL.d - CAM.d) * k; CAM.yaw += dy * k; CAM.pit += (GOAL.pit - CAM.pit) * k;
      if (Math.abs(GOAL.d - CAM.d) < GOAL.d * .004 && Math.abs(dy) < .002 && Math.abs(GOAL.pit - CAM.pit) < .002 && Math.hypot(GOAL.t[0] - CAM.t[0], GOAL.t[2] - CAM.t[2]) < .05) GOAL = null;
      moving = true;
    }
    if (ROT && !DRAG) { CAM.yaw += dt * .12; moving = true; }
    if (Math.abs(EXP - EXP_T) > .02) { EXP += (EXP_T - EXP) * (1 - Math.exp(-dt * 6)); moving = true; } else EXP = EXP_T;
    if (!STILL) TIME += dt;
    return moving;
  }
  function frame(ts) {
    if (!want()) { RUN = false; return; }
    var dt = LASTT ? Math.min(.05, (ts - LASTT) / 1000) : .016; LASTT = ts;
    var moving = step(dt), busy = moving || !!DRAG || DIRTY, anim = !STILL && (SCN.fans.length || FLOWK || Object.keys(CHG).length), gap = busy ? 0 : (LITE ? 66 : 33);
    if (ts - LASTDRAW >= gap) { if (resize()) { labels(); var VP = draw(); placeLabels(VP); } LASTDRAW = ts; DIRTY = false; }
    if (!busy && !anim) { RUN = false; return; }
    g.requestAnimationFrame(frame);
  }

  /* ================================================================ API */
  function sigOf(c) {
    var R = c.R, el = R.el || {}, me = R.me || {}, cap = R.cap || {}, sp = R.sp || {}, hv = el.hv || {}, p = c.p || {};
    return JSON.stringify([p.floors, p.rackW, p.rackD, p.prefab, p.battery, p.siteArea, cap.racks, cap.hdR, cap.stdR, cap.itMW, el.rows, el.rowsHd, el.rowsStd, el.rowHd, el.rowStd, el.genTotal, el.genSize, el.txTotal, el.txSize,
      el.upsTotal, el.tanks, el.tankSize, el.bess && el.bess.containers, hv.kv, hv.circ, hv.ht && hv.ht.total, hv.ibt && hv.ibt.total, hv.mv && hv.mv.boards, sp.halls, sp.footprint, sp.elecRoom,
      R.cool && R.cool.tech, R.cool && R.cool.airTech, me.chN, me.chR, me.chSize, me.ctN, me.ctR, me.dcN, me.dcR, me.cduN, me.cduR, me.cracN, me.cracR, me.iecN, me.iecR, me.term && [me.term.id, me.term.n, me.term.r], me.tesM3, me.pumps, R.fs && R.fs.gasZones]);
  }
  function attach(stEl, ctx, card, view) {
    if (view !== '3d' || !ok()) { if (HOST && HOST.parentNode) HOST.parentNode.removeChild(HOST); if (stEl) stEl.classList.remove('tc-3don'); hideTip(); return; }
    if (!HOST) build();
    stEl.classList.add('tc-3don'); stEl.appendChild(HOST);
    var air = ctx.R.cool && ctx.R.cool.airTech, newCard = card.id !== CARD || !SCN;
    AIRK = air === 'DX' ? 'crac' : (air === 'IEC' ? 'iec' : 'crah'); CARD = card.id; CTX = ctx;
    PIDS = {}; (TC.panelIds() || []).forEach(function (id) { PIDS[id] = 1; });
    HOTS = {}; CHG = {};
    Array.prototype.forEach.call(stEl.querySelectorAll('.tc-pfd .tc-hot[data-tco]'), function (h) { var k = h.getAttribute('data-tco'); if (!HOTS[k]) HOTS[k] = { n: h.getAttribute('aria-label') || '', d: h.getAttribute('data-tip') || '' }; if (h.classList.contains('tc-chg')) CHG[k] = 1; });
    UNITNO = {}; (card.units || []).forEach(function (u) { if (u && u.id && !UNITNO[u.id]) UNITNO[u.id] = u.no; });
    var sig = sigOf(ctx), rebuilt = false, oldFence = SCN && SCN.meta.fence;
    if (sig !== SIG || !SCN) {
      try { SCN = campus(ctx); upload(SCN); SIG = sig; rebuilt = true; } catch (er) { console.error(er); }
      if (!SCN) { attach(stEl, ctx, card, '2d'); return; }
      EXP_FULL = Math.max(SCN.meta.H * 1.35, 10);
    }
    if (newCard && !MODE_SET) MODE = card.id === 'FSM' ? 1 : 2;
    EXP_T = MODE === 4 ? EXP_FULL : 0;
    var moved = rebuilt && oldFence && SCN.meta.fence.some(function (v, i) { return Math.abs(v - oldFence[i]) > Math.max(6, Math.abs(oldFence[i]) * .12); });
    if (newCard || !HOMEV) home(true); else if (moved) home(false);
    FLOWK = null; LAB_SIG = ''; toolbar(); caption(); kick();
  }
  function motion(on, still, lite) { ON = !!on; STILL = !!still; LITE = !!lite; if (!ON) { hideTip(); HOVER = null; } kick(); }
  function flow(keys) {
    var k = keys && keys.length ? keys.slice() : null;
    if (String(k) === String(FLOWK)) return;
    FLOWK = k;
    if (FLOWK && SCN && !DRAG) {   /* move the camera to the equipment of the step; open the building when it is inside */
      var b = null, inside = true, any = false;
      SCN.picks.forEach(function (pk) {
        var key = keyOf(KIND[pk.k]); if (!key || FLOWK.indexOf(key) < 0 || pk.mod > 0 || CONTEXT[KIND[pk.k]]) return;
        any = true; if (pk.m & 1) inside = false;
        var x = pk.b; if (!b) b = x.slice(); else { b[0] = Math.min(b[0], x[0]); b[1] = Math.min(b[1], x[1]); b[2] = Math.min(b[2], x[2]); b[3] = Math.max(b[3], x[3]); b[4] = Math.max(b[4], x[4]); b[5] = Math.max(b[5], x[5]); }
      });
      if (any && inside && MODE === 1) setMode(2);
      if (b) { var v = fitView(b, CAM.yaw, cl(CAM.pit, .45, .9), .62); v.d = Math.max(v.d, 30); GOAL = v; }
    }
    kick();
  }
  g.addEventListener('resize', function () { setTimeout(kick, 180); });
  g.DC3D = { ok: ok, attach: attach, motion: motion, flow: flow, kick: function () { if (HOST && HOST.isConnected) kick(); }, icon: IC.cube,
    state: function () { return { cam: CAM, mode: MODE, card: CARD, meta: SCN && SCN.meta, counts: SCN && SCN.n }; } };
})(window);
