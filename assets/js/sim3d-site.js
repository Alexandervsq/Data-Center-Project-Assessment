/* Project Technology Simulation — the campus in 3D (site v3.5, 2026-12), built from the layout plan (assets/js/layout.js).
   Data-hall buildings with their storeys: precast façades with louvres to the electrical rooms, ribbon windows to the corridor,
   cores with goods lifts, roof plant behind screens; inside, data halls with rack rows, hot-aisle containment, busways A | B,
   fibre trays, lighting, sprinkler and aspirating-detection pipes, fan walls or CRAH / CRAC units, CDUs and technology-loop
   piping for liquid-cooled racks; electrical rooms with LV switchboards, UPS and battery line-ups; a plant annex with chillers,
   pumps and headers; transformer and generator yards, the fuel farm, thermal storage, the PLN connection (switching kiosk or
   GIS substation with incoming lines), MV switchroom, BESS, fire water, the office with the NOC, roads, parking, fence, gate,
   cameras, lamps and trees.
   Every process of the five slides is recorded as flow groups (power, cooling water, air, liquid, data, security, fire,
   monitoring) with the panel keys that light them, plus particle emitters (air streams, plumes, exhaust, smoke, gas, water).
   Public: window.DC3DSite.build(ctx, plan) → Scene. */
(function (g) {
  'use strict';
  var GE = g.DC3DGeo; if (!GE) return;
  var Scene = GE.Scene, C = GE.C, M = GE.M, EQ = GE.EQ, NOEDGE = GE.NOEDGE, NOAO = GE.NOAO, cl = GE.cl, part = GE.part, mul = GE.mul, mix = GE.mix, rgb = GE.rgb;
  var PI = Math.PI;
  /* flow colours */
  var FC = { hv: '#F4A62A', mv: '#E39B1B', lv: '#F2C14E', gen: '#E0762B', ups: '#F0B429', busA: '#E39B1B', busB: '#3F8FD0', batt: '#22C55E', fuel: '#8A5A22',
    chws: '#1FA5DA', chwr: '#E8806E', cws: '#4A6FD0', cwr: '#D9776A', fws: '#1E8FC0', fwr: '#E08A5A', tcs: '#22B8D8', tcr: '#E86B5E', mkp: '#3FA7E0',
    data: '#8745ED', txData: '#E94DA8', sec: '#22C55E', vesda: '#F43F5E', fire: '#DC2626', sig: '#6366F1' };
  Object.keys(FC).forEach(function (k) { FC[k] = rgb(FC[k]); });
  var AIRC = rgb('#4CC3EA'), AIRH = rgb('#F2836F');
  /* groups: tags = panel keys of all slides that light them; idle = shown without a step on slides that use them */
  var GROUPS = {
    pln: { tags: ['grid', 'o6'], kind: 'hv', spd: 9, per: 14, pl: .35 },
    mvring: { tags: ['mvsg', 'cable', 'o6'], kind: 'mv', spd: 7, per: 10 },
    txlv: { tags: ['tx', 'lv', 'o6'], kind: 'lv', spd: 5, per: 6 },
    lvups: { tags: ['lv', 'ups', 'o3', 'o4', 'o6'], kind: 'lv', spd: 4, per: 5 },
    gen: { tags: ['gen', 'fuel', 'o2', 'o3', 'o4', 'o5', 'ldb'], kind: 'gen', spd: 5, per: 6, idle: false },
    fuel: { tags: ['fuel', 'fuelsys', 'gen', 'o5'], kind: 'fuel', spd: 1.4, per: 3, idle: false },
    upsbat: { tags: ['ups', 'battu', 'o1', 'o4', 'liion'], kind: 'batt', spd: 2.5, per: 3, idle: false },
    bus: { tags: ['hall', 'ups', 'bwy', 'rpdu', 'aipow', 'o1', 'o3'], kind: 'busA', spd: 3, per: 4 },
    bess: { tags: ['bess', 'harm'], kind: 'batt', spd: 3, per: 5 },
    chw: { tags: ['chwp', 'pipes', 'crah', 'chiller', 'vfd', 'chw', 'tes', 'trim', 'resair', 'instr'], kind: 'chws', spd: 2.2, per: 4 },
    cw: { tags: ['tower', 'cwp', 'chiller', 'wue'], kind: 'cws', spd: 2.2, per: 4 },
    tes: { tags: ['tes'], kind: 'chws', spd: 1.2, per: 3 },
    phe: { tags: ['phe'], kind: 'chws', spd: 1.6, per: 3 },
    mkp: { tags: ['makeup', 'wtreat', 'wue'], kind: 'mkp', spd: 1.2, per: 2.5 },
    air: { tags: ['hall', 'air', 'aisle', 'crah', 'crac', 'iec', 'resair', 'rdhx'], kind: 'air' },
    fw: { tags: ['dry', 'fws', 'cdu'], kind: 'fws', spd: 2, per: 4 },
    tcs: { tags: ['cdu', 'manifold', 'coolant', 'gpu', 'airack', 'leak', 'hall'], kind: 'tcs', spd: 1.4, per: 2 },
    fibre: { tags: ['mmr', 'dcim'], kind: 'data', spd: 8, per: 6 },
    sec: { tags: ['secsite', 'gate', 'mantrap', 'access', 'fence', 'cctv'], kind: 'sec', spd: 1.4, per: 4 },
    vesda: { tags: ['vesda', 'f1', 'f2', 'firezone'], kind: 'vesda', spd: 1.2, per: 2 },
    fireW: { tags: ['firepump', 'preact', 'firezone'], kind: 'fire', spd: 3, per: 4, idle: false },
    agent: { tags: ['agent', 'f5'], kind: 'gas', idle: false },
    spray: { tags: ['preact', 'f5'], kind: 'water', idle: false },
    smoke: { tags: ['f1', 'f2', 'vesda'], kind: 'smoke', idle: false },
    mon: { tags: ['noc', 'bms', 'epms', 'dcim', 'monzone', 'f3', 'f4', 'f6', 'fap', 'instr'], kind: 'sig', spd: 6, per: 5 },
    plume: { tags: ['tower', 'chiller', 'wue'], kind: 'plume' },
    warm: { tags: ['dry', 'fws', 'cdu', 'chiller', 'wue', 'trim'], kind: 'warm' },
    exhaust: { tags: ['gen', 'fuel', 'o2', 'o3', 'o5'], kind: 'exhaust', idle: false },
    fibre2: { tags: ['mmr', 'dcim'], kind: 'data', spd: 8, per: 6 },
    alarm: { tags: ['fap', 'f3', 'f4', 'vesda', 'firezone', 'monzone'], kind: 'alarm', spd: 7, per: 4, idle: false },
    refr: { tags: ['chiller', 'coolEff', 'instr', 'chw'], kind: 'refr', spd: 1.6, per: 2 }
  };
  function grp(S, name, extra) { var d = GROUPS[name]; var o = {}; Object.keys(d).forEach(function (k) { o[k] = d[k]; }); if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; }); o.idle = d.idle !== false; var id = S.group(name, o); S.groups[id].idle = o.idle; return id; }

  function build(c, pl) {
    var G = pl.G, R = G.R, p = G.p, el = G.el, me = G.me, cap = G.cap, sp = G.sp, hv = el.hv || {}, fs = R.fs || {};
    var S = new Scene(), rnd = GE.rng(20261218), i, a;
    var nf = pl.n, nb = pl.b, H = pl.H, BH = pl.BH, BL = pl.L, BW = pl.W, CORE = pl.CORE, WT = pl.WT, Dn = pl.Dn, Ds = pl.Ds, Dc = pl.Dc;
    var GAL = G.GAL, hallX = G.hallX, hallZ = G.hallZ, hpf = pl.hpf, rw = G.rw, rd = G.rd, rh = G.rh, air = G.air, liq = G.liq, unit = G.unit;
    var big = nb > 4 || (cap.racks || 0) > 3500;
    var upsT = el.upsTotal || 0, bpu = p.battery === 'LI' ? 2 : 3, txT = el.txTotal || 0;
    var rows = G.rows, perHall = G.perHall;
    /* halls fill from the top floor of the first building down (the busiest floor is the one in view) */
    var hc = 0, empty = 0, show = null;
    pl.mods.forEach(function (m) { m.hall = []; var left = m.halls; for (var f = nf - 1; f >= 0; f--) { m.hall[f] = []; for (var s = 0; s < hpf; s++) { m.hall[f][s] = left-- > 0 ? hc++ : -1; if (m.hall[f][s] < 0) empty++; } } });
    var m0 = pl.mods[0], fTop = nf - 1;
    var grpCache = {}, rackSlot = null;
    function GR(name, extra) { if (grpCache[name] == null) grpCache[name] = grp(S, name, extra); return grpCache[name]; }

    /* ============================================================ building */
    function facade(m, f) {
      var x0 = m.x, z0 = m.z, x1 = x0 + BL, z1 = z0 + BW, y0 = f * H, y1 = y0 + H, o = { c: C.wall, L: 'ext', k: 'bldg', f: f, m: M.wall }, x, k;
      S.box(x0, y0, z0, x1, y1, z0 + .3, o); S.box(x0, y0, z1 - .3, x1, y1, z1, o);
      S.box(x0, y0, z0 + .3, x0 + .3, y1, z1 - .3, o); S.box(x1 - .3, y0, z0 + .3, x1, y1, z1 - .3, o);
      /* pilasters every 7.5 m on the long façades */
      for (x = x0 + CORE; x < x1 - CORE + .1; x += 7.5) { S.box(x - .22, y0, z0 - .18, x + .22, y1, z0, { c: C.wall2, L: 'ext', k: 'bldg', f: f, m: M.conc }); S.box(x - .22, y0, z1, x + .22, y1, z1 + .18, { c: C.wall2, L: 'ext', k: 'bldg', f: f, m: M.conc }); }
      /* louvre banks to the electrical rooms (north) and, with a B band, south */
      for (x = x0 + CORE + .6; x + 5.6 < x1 - CORE; x += 7.5) {
        S.box(x, y0 + 1.4, z0 - .14, x + 5.6, y0 + Math.min(H - 1.2, 5.2), z0 - .02, { c: C.louvre, L: 'ext', k: 'bldg', f: f, m: M.louvre, fg: 0 });
      }
      /* ribbon window to the corridor (south) and stair windows in the cores */
      S.box(x0 + CORE + .4, y0 + 1.3, z1 + .02, x1 - CORE - .4, y0 + 3.2, z1 + .12, { c: C.glass, L: 'ext', k: 'bldg', f: f, m: M.glass });
      [x0 - .12, x1 + .02].forEach(function (xx) { S.box(xx, y0 + .8, z1 - 7.4, xx + .1, y1 - .7, z1 - 5.8, { c: C.glass, L: 'ext', k: 'bldg', f: f, m: M.glass }); });
      if (f === 0) {
        S.box(x0 - .1, 0, z0 - .1, x1 + .1, .9, z1 + .1, { c: C.plinth, L: 'ext', k: 'bldg', f: 0, m: M.conc, s: 4 + 8 + 16 + 32 });
        /* doors: staff entrance (south-west) and fire exits */
        S.box(x0 + CORE + 1.2, .9, z1 + .1, x0 + CORE + 3.4, 3.2, z1 + .2, { c: C.door, L: 'ext', k: 'bldg', f: 0, m: M.clad });
      }
      if (f === nf - 1) S.box(x0 - .12, y1 - 1.1, z0 - .12, x1 + .12, y1 - .5, z1 + .12, { c: C.brand, L: 'ext', k: 'bldg', f: f, s: 4 + 8 + 16 + 32, fg: NOEDGE });
      S.pick([x0, y0, z0, x1, y1, z1], 'bldg', f, 'ext');
    }
    function ghostFloor(m, f) {
      var x0 = m.x, z0 = m.z, y0 = f * H;
      S.box(x0, y0, z0, x0 + BL, y0 + H, z0 + BW, { c: C.ghost, a: .1, L: 'ghost', k: 'bldg', f: f, s: 4 + 8 + 16 + 32 });
    }
    /* electrical band: LV room | UPS room | battery room along x, line-ups in rows across the depth */
    function eband(m, f, za, zb, side, det) {
      var key = m.b * nf + f, upsF = part(upsT, nb * nf, key), lvF = part(txT, nb * nf, key);
      var nU = Ds ? (side === 'A' ? Math.ceil(upsF / 2) : Math.floor(upsF / 2)) : upsF, nL = Ds ? (side === 'A' ? Math.ceil(lvF / 2) : Math.floor(lvF / 2)) : lvF;
      var x0 = m.x + CORE + .8, x1 = m.x + BL - CORE - .8, len = x1 - x0, xU = x0 + len * .3, xB = xU + len * .36, y = f * H + .15, ph = f * H + Math.min(H - .4, 3.4), out = {};
      if (!nU && !nL) return out;
      var po = { c: C.partW, L: 'int', k: 'slab', f: f, m: M.block };
      S.box(xU - .1, y, za, xU + .1, ph, zb, po); S.box(xB - .1, y, za, xB + .1, ph, zb, po);
      function rowsOf(xa, xb, n, cw, d, h, kind, col) {
        if (n <= 0) return null;
        var per = Math.max(1, Math.floor((xb - xa - .6) / cw)), lines = Math.ceil(n / per), gap = Math.max(1.4, Math.min(2.6, (zb - za - .8) / Math.max(1, lines) - d)), first = null;
        for (var r = 0, left = n; r < lines && left > 0; r++) {
          var k = Math.min(per, left), z = za + .6 + r * (d + gap); if (z + d > zb - .3) z = zb - .3 - d - (lines - 1 - r) * .05;
          var x = xa + .4, xe = EQ.lineup(S, x, y, z, k, cw, d, h, kind, col, { f: f, both: det > 1 });
          if (!first) first = [x, xe, z, d];
          left -= k;
        }
        S.anchor(kind, [xa + .4 + Math.min(per, n) * cw / 2, y + h, za + .6 + d / 2], f, 'int', f + (m.b ? 0 : 5));
        return first;
      }
      out.lv = rowsOf(x0, xU - .3, nL * 6, .8, .8, 2.2, 'lv', C.lv);
      out.ups = rowsOf(xU + .3, xB - .3, nU * 3, .87, 1, 2, 'ups', C.ups);
      out.batt = rowsOf(xB + .3, x1, nU * bpu * 3, .6, .8, 2, 'batt', C.batt);
      S.count('lv', nL); S.count('ups', nU); S.count('batt', nU * bpu);
      out.y = y; out.za = za; out.zb = zb; out.xU = xU; out.xB = xB;
      return out;
    }
    /* hall slots without IT on this floor become the support rooms every data center needs (no idle space) */
    var SUPT = ['staging', 'office', 'store', 'control', 'workshop'], supN = 0, ROOMS = [];
    var SUPNAME = { staging: ['Staging & build room — new IT is unpacked, assembled and burnt in before it goes to a hall', '上架准备间——新IT设备在进入机房前于此拆箱、组装与老化测试'],
      office: ['Offices & meeting room for the site team', '现场团队办公室与会议室'], store: ['Spares store — critical spares for UPS, CRAH, switchgear, filters', '备件库——UPS、精密空调、开关柜、滤网等关键备件'],
      control: ['Building control room — BMS, EPMS and security consoles of this building', '楼宇控制室——本栋BMS、EPMS与安防控制台'], workshop: ['Engineering workshop & tool store', '工程维修间与工具库'] };
    function support(m, f, s, x0, x1, z0, z1, y) {
      var type = SUPT[(supN++ + m.b) % SUPT.length], w = x1 - x0, d = z1 - z0, a, b;
      S.box(x0 + .1, y - .04, z0 + .1, x1 - .1, y, z1 - .1, { c: rgb('#E9E6DF'), L: 'int', k: 'room', f: f, m: M.tiles, s: 1, fg: NOEDGE });
      var dk = { c: rgb('#D9DCE6'), L: 'int', k: 'room', f: f, m: M.plain }, st = { c: C.steelL, L: 'int', k: 'room', f: f, m: M.steel }, scr = { c: C.screen, L: 'int', k: 'room', f: f, m: M.screen, fg: NOEDGE };
      if (type === 'staging' || type === 'workshop') {
        for (a = 0; a < Math.max(1, Math.floor(w / 6)); a++) {
          var bx = x0 + 1.4 + a * 6; S.box(bx, y, z0 + 1.4, bx + 3, y + .9, z0 + 2.2, dk); S.box(bx + .2, y + .9, z0 + 1.5, bx + .7, y + 1.25, z0 + 1.6, scr);
          EQ.person(S, bx + 1.5, z0 + 2.9, rgb(type === 'staging' ? '#2F6FA8' : '#C2410C'), { L: 'int', f: f, y: y });
          for (b = 0; b < (type === 'staging' ? 2 : 1); b++) { var rx = bx + .4 + b * 1.3, rz = z0 + 4; S.box(rx, y + .12, rz, rx + .6, y + 2.12, rz + 1.1, { c: C.rack, L: 'int', k: 'room', f: f, m: M.rack, mt: M.plain }); S.box(rx + .05, y, rz + .05, rx + .55, y + .12, rz + 1.05, st); }
          if (type === 'workshop') S.box(bx + 3.4, y, z0 + .3, bx + 4.6, y + 1.9, z0 + .9, { c: rgb('#C0392B'), L: 'int', k: 'room', f: f, m: M.cubicle });
        }
        for (a = 0; a < Math.max(2, Math.floor(w / 3)); a++) S.box(x0 + 1 + a * 2.6, y, z1 - 2.6, x0 + 2.2 + a * 2.6, y + .7 + (a % 3) * .35, z1 - 1.4, { c: rgb('#C8A06B'), L: 'int', k: 'room', f: f, m: M.cont });
      } else if (type === 'store') {
        for (a = 0; a < Math.max(1, Math.floor((d - 3) / 2.4)); a++) for (b = 0; b < Math.max(1, Math.floor((w - 2) / 3.2)); b++) {
          var sx = x0 + 1 + b * 3.2, sz = z0 + 1.5 + a * 2.4; S.box(sx, y, sz, sx + 2.6, y + 2.4, sz + .7, { c: C.steelL, L: 'int', k: 'room', f: f, m: M.grille, mt: M.plain });
          for (var sh = 0; sh < 3; sh++) S.box(sx + .1, y + .2 + sh * .78, sz + .05, sx + 2.5, y + .55 + sh * .78, sz + .65, { c: [190, 160, 110], L: 'int', k: 'room', f: f, m: M.cont, fg: NOEDGE });
        }
      } else {   /* office or control room: desks with screens facing a wall of monitors */
        var nD = Math.max(1, Math.floor((w - 2) / 3)), rowsD = Math.max(1, Math.floor((d - 4) / 3.2));
        if (type === 'control') S.box(x0 + 1, y + .6, z0 + .4, x1 - 1, y + 2.8, z0 + .55, { c: C.screen, L: 'int', k: 'room', f: f, m: M.screen });
        for (a = 0; a < rowsD; a++) for (b = 0; b < nD; b++) {
          var ex = x0 + 1.2 + b * 3, ez = z0 + 2.4 + a * 3.2; S.box(ex, y, ez, ex + 2.2, y + .75, ez + .9, dk); S.box(ex + .5, y + .75, ez + .1, ex + 1.5, y + 1.3, ez + .16, scr);
          if ((a + b) % 2 === 0) EQ.person(S, ex + 1.1, ez + 1.5, rgb(type === 'control' ? '#1F2A44' : '#6B7280'), { L: 'int', f: f, y: y });
        }
        if (type === 'office') { S.box(x1 - 6, y, z1 - 4, x1 - 1.5, y + .75, z1 - 2, dk); S.box(x0 + .5, y, z1 - 5, x1 - .5, y + 2.6, z1 - 4.9, { c: C.glass, a: .45, L: 'int', k: 'room', f: f, m: M.glass }); }
      }
      S.pick([x0, y, z0, x1, y + 2.6, z1], 'room', f, 'int'); S.picks[S.picks.length - 1].tip = SUPNAME[type];
      ROOMS.push({ type: type, m: m.b, f: f, box: [x0, y, z0, x1, y + 2.6, z1] });
    }
    /* one data hall: rows, containment, overhead services, air-side units, CDUs; air streams in the showcase hall */
    function hall(m, f, s, h, det) {
      var hx0 = m.x + CORE + s * (hallX + WT), hx1 = hx0 + hallX, hz0 = m.z + Dn + GAL, hz1 = hz0 + hallZ, y = f * H + .15, yC = f * H + H - (nf === 1 ? 1.6 : .9);
      var raised = G.raised, list = h < 0 ? [] : rows.slice(Math.floor(h * rows.length / G.halls), Math.floor((h + 1) * rows.length / G.halls)), hd = list.some(function (r) { return r.hd; });
      S.box(hx0, y - .05, hz0, hx1, y, hz1, { c: h < 0 ? C.slab : C.hallF, L: 'int', k: 'hallfloor', f: f, m: h < 0 ? M.conc : (raised ? M.tiles : M.conc), pick: 1, s: 1, fg: NOEDGE });
      if (!list.length) { support(m, f, s, hx0, hx1, hz0 - GAL, hz1, y); return null; }
      S.anchor('hallfloor', [(hx0 + hx1) / 2, y, (hz0 + hz1) / 2], f, 'int', m.b ? 0 : 3);
      var za = hz0 + G.ENDA, zmax = za, pods = [], q;
      for (q = 0; q * 2 < list.length; q++) {
        var px = hx0 + .6 + G.COLD + q * G.pitch, A = list[2 * q], B = list[2 * q + 1], nA = A.n, nB = B ? B.n : 0, zA = za + nA * rw, zB = za + nB * rw, zM = Math.max(zA, zB);
        /* cold aisle (perforated tiles on a raised floor) */
        S.box(px - G.COLD + .05, y, za - .6, px - .05, y + .015, zM + .6, { c: C.cold, L: 'int', k: 'hallfloor', f: f, m: raised ? M.perf : M.conc, s: 1, fg: NOEDGE });
        if (!rackSlot && m.b === 0 && f === fTop && q === 0 && nA > 0) { rackSlot = { x: px, z: za, y: y, f: f, hd: A.hd }; if (nA > 1) EQ.rackRow(S, px, y, za + rw, nA - 1, rw, rd, rh, { face: 'w', hd: A.hd, f: f }); }
        else EQ.rackRow(S, px, y, za, nA, rw, rd, rh, { face: 'w', hd: A.hd, f: f });
        if (B) EQ.rackRow(S, px + rd + G.HOT, y, za, nB, rw, rd, rh, { face: 'e', hd: B.hd, f: f });
        S.count(A.hd ? 'gpurack' : 'rack', nA); if (B) S.count(B.hd ? 'gpurack' : 'rack', nB); S.count('rows', B ? 2 : 1);
        if (!q) { S.anchor(A.hd ? 'gpurack' : 'rack', [px + rd / 2, y + rh, (za + zA) / 2], f, 'int', m.b ? 0 : 4); S.anchor('rack', [px + rd / 2, y + rh, (za + zA) / 2], f, 'int', 0); }
        var xh0 = px + rd, xh1 = px + rd + G.HOT, zc = za + Math.min(nA, nB || nA) * rw;
        if (B) {   /* contained hot aisle: roof panels and end doors */
          S.box(xh0, y + rh, za, xh1, y + rh + .08, zc, { c: C.hot, a: .55, L: 'int', k: 'aisle', f: f, m: M.contain, pick: 1 });
          S.box(xh0, y, za - .04, xh1, y + rh, za, { c: C.hot, a: .4, L: 'int', k: 'aisle', f: f, m: M.contain });
          S.box(xh0, y, zc, xh1, y + rh, zc + .04, { c: C.hot, a: .4, L: 'int', k: 'aisle', f: f, m: M.contain });
          if (det > 1) S.box(xh0, y + rh + .08, za, xh1, y + rh + .9, zc, { c: C.hot, a: .22, L: 'int', k: 'aisle', f: f, m: M.contain, s: 4 + 8 + 16 + 32 });
          S.count('aisle'); if (!q) S.anchor('aisle', [(xh0 + xh1) / 2, y + rh + .9, za + 1], f, 'int', m.b ? 0 : 3);
        }
        /* overhead: busway A over the rows' cold side, busway B over the hot side; fibre tray over the cold aisle */
        if (det > 0) {
          var yB = y + rh + 1.05;
          EQ.busway(S, px + .25, yB, za, zA, C.busA, { f: f, step: det > 1 ? 1.2 : 99 }); EQ.busway(S, px + rd - .25, yB + .25, za, zA, C.busB, { f: f, step: det > 1 ? 1.2 : 99 });
          if (B) { EQ.busway(S, px + rd + G.HOT + .25, yB + .25, za, zB, C.busB, { f: f, step: det > 1 ? 1.2 : 99 }); EQ.busway(S, px + rd + G.HOT + rd - .25, yB, za, zB, C.busA, { f: f, step: det > 1 ? 1.2 : 99 }); }
          if (!q) S.anchor('busway', [px + .25, yB + .14, za + .4], f, 'int', m.b ? 0 : 2);
          EQ.tray(S, px - G.COLD / 2, yB + .7, za - .6, zM + .4, .5, C.tray, { f: f, k: 'fibre' });
          if (det > 0) {
            S.box(px - G.COLD / 2 - .1, yC - .05, za - .6, px - G.COLD / 2 + .1, yC, zM + .4, { c: C.light, L: 'int', k: 'hallfloor', f: f, m: M.glow, fg: NOEDGE });
            S.pipe([[px - G.COLD / 2 + .45, yC - .25, za - .8], [px - G.COLD / 2 + .45, yC - .25, zM + .6]], .04, { c: C.fire, L: 'int', k: 'sprk', f: f, seg: 5 });
            S.pipe([[px - G.COLD / 2 - .45, yC - .2, za - .8], [px - G.COLD / 2 - .45, yC - .2, zM + .6]], .03, { c: C.vesda, L: 'int', k: 'vesda', f: f, seg: 5 });
          }
        }
        if (liq && (A.hd || (B && B.hd)) && det > 0) {   /* technology-loop supply and return over the rows, drops into the racks */
          var yT = y + rh + .45;
          S.pipe([[px + rd * .5 - .12, yT, za], [px + rd * .5 - .12, yT, zA]], .06, { c: C.manS, L: 'int', k: 'manifold', f: f, seg: 6, pick: 1 });
          S.pipe([[px + rd * .5 + .12, yT + .02, za], [px + rd * .5 + .12, yT + .02, zA]], .06, { c: C.manR, L: 'int', k: 'manifold', f: f, seg: 6 });
          if (B && B.hd) { S.pipe([[xh1 + rd * .5 - .12, yT, za], [xh1 + rd * .5 - .12, yT, zB]], .06, { c: C.manS, L: 'int', k: 'manifold', f: f, seg: 6 }); S.pipe([[xh1 + rd * .5 + .12, yT + .02, za], [xh1 + rd * .5 + .12, yT + .02, zB]], .06, { c: C.manR, L: 'int', k: 'manifold', f: f, seg: 6 }); }
          if (!q) S.anchor('manifold', [px + rd * .5, yT + .1, (za + zA) / 2], f, 'int', m.b ? 0 : 2);
        }
        pods.push({ px: px, xh0: xh0, xh1: xh1, za: za, zA: zA, zB: zB, nA: nA, nB: nB, hdA: A.hd, hdB: B && B.hd });
        if (zM > zmax) zmax = zM;
      }
      /* air-side units */
      var units = part(G.unitsT, G.halls, h), info = { hx0: hx0, hx1: hx1, hz0: hz0, hz1: hz1, y: y, yC: yC, pods: pods, zmax: zmax, units: [], cdus: [], f: f };
      if (unit === 'fanwall' && units) {
        S.box(hx0, y - .05, hz0 - GAL, hx1, y, hz0, { c: C.galF, L: 'int', k: 'crah', f: f, m: M.conc, s: 1, fg: NOEDGE });
        var pw = (hallX - 1) / units, uw = Math.min(2.8, pw - .2), uh = Math.min(3.6, H - 1.6);
        for (a = 0; a < units; a++) {
          var ux = hx0 + .5 + a * pw + (pw - uw) / 2;
          EQ.fanWall(S, ux, y, hz0 - 1.35, uw, uh, 1.2, { f: f, fans: det > 1 && !m.b });
          info.units.push([ux + uw / 2, y + uh / 2, hz0 - .1]);
          if (!a) S.anchor('crah', [ux + uw / 2, y + uh, hz0 - .7], f, 'int', m.b ? 0 : 3);
        }
        S.count('crah', units);
      } else if ((unit === 'crah' || unit === 'crac') && units) {
        var pz1 = hz1 - .3, pz0 = pz1 - .95, pw2 = (hallX - 1) / units, w2 = Math.min(2.5, pw2 - .3);
        for (a = 0; a < units; a++) {
          var ux2 = hx0 + .5 + a * pw2 + (pw2 - w2) / 2;
          EQ.crah(S, ux2, y, pz0, w2, .95, 2.1, { f: f, dx: unit === 'crac' });
          info.units.push([ux2 + w2 / 2, y + 1, pz0]);
          if (!a) S.anchor('crah', [ux2 + w2 / 2, y + 2.1, (pz0 + pz1) / 2], f, 'int', m.b ? 0 : 3);
        }
        S.count('crah', units);
      } else if (unit === 'inrow' && units) {
        var perPod = Math.max(1, Math.ceil(units / Math.max(1, pods.length)));
        pods.forEach(function (pd, ix) { for (var u = 0; u < perPod && info.units.length < units; u++) { var zz = pd.za + (u + .5) * (pd.zA - pd.za) / perPod; EQ.inrow(S, pd.px, y, zz, rd, rh, { f: f }); info.units.push([pd.px, y + 1, zz]); } });
        if (info.units.length) S.anchor('crah', [pods[0].px + rd / 2, y + rh, pods[0].za + 1], f, 'int', m.b ? 0 : 3);
        S.count('crah', info.units.length);
      }
      if (liq && hd && G.cduT && G.hdHalls) {   /* CDUs at the far end of the rows */
        var nC = part(G.cduT, G.hdHalls, G.hallHd.slice(0, h).filter(Boolean).length), per = Math.max(1, Math.floor((hallX - 1.2) / 1.5));
        var cz0 = hz1 - G.PER - G.CDUZ + .5;
        for (a = 0; a < nC; a++) {
          var cx = hx0 + .8 + (a % per) * 1.5, cz = cz0 + Math.floor(a / per) * 1.4; if (cz + 1.2 > hz1 - .2) cz = hz1 - 1.4;
          EQ.cdu(S, cx, y, cz, { f: f }); info.cdus.push([cx + .6, y + 2.2, cz + .6]);
          if (!a) S.anchor('cdu', [cx + .6, y + 2.2, cz + .6], f, 'int', m.b ? 0 : 3);
        }
        S.count('cdu', nC);
      }
      return info;
    }
    function interior(m, f, det) {
      var x0 = m.x, z0 = m.z, x1 = x0 + BL, z1 = z0 + BW, y = f * H, yF = y + .15, s;
      var zN = z0 + Dn, zG = zN + GAL, zH = zG + hallZ, zS = zH + Ds;
      S.box(x0 + .3, y - (f ? .45 : 0), z0 + .3, x1 - .3, yF, z1 - .3, { c: C.slab, L: 'int', k: 'slab', f: f, m: M.conc, pick: 1 });
      function tint(xa, za, xb, zb, col) { if (zb - za > .2 && xb - xa > .2) S.box(xa, yF, za, xb, yF + .02, zb, { c: col, L: 'int', k: 'slab', f: f, s: 1, fg: NOEDGE }); }
      tint(x0 + CORE, z0 + .3, x1 - CORE, zN, C.elecF); if (Ds) tint(x0 + CORE, zH, x1 - CORE, zS, C.elecF); tint(x0 + .3, zS, x1 - .3, z1 - .3, C.corF);
      /* cores: stair, goods lift and risers */
      [x0 + .3, x1 - CORE].forEach(function (xa, ix) {
        S.box(xa, yF, Math.max(z0 + .3, z1 - 11), xa + CORE - .3, y + H - .3, z1 - .3, { c: C.core, L: 'int', k: 'core', f: f, m: M.conc, pick: 1 });
        S.box(xa + (ix ? .4 : CORE - 1.6), yF, z1 - 11.02, xa + (ix ? 1.6 : CORE - .4), yF + 2.6, z1 - 11, { c: C.upsD, L: 'int', k: 'core', f: f, fg: NOEDGE, s: 8 });
      });
      if (f === fTop) S.anchor('core', [x0 + CORE / 2, y + H - .3, z1 - 5], f, 'int', m.b ? 0 : 1);
      var po = { c: C.partW, L: 'int', k: 'slab', f: f, m: M.block }, ph = yF + Math.min(H - .5, 3.2);
      S.box(x0 + CORE, yF, zN - .1, x1 - CORE, ph, zN + .1, po);
      if (GAL) S.box(x0 + CORE, yF, zG - .05, x1 - CORE, yF + .9, zG + .05, po);
      if (Ds) S.box(x0 + CORE, yF, zH - .1, x1 - CORE, ph, zH + .1, po);
      S.box(x0 + CORE, yF, zS - .1, x1 - CORE, ph, zS + .1, po);
      for (s = 1; s < hpf; s++) { var xw = x0 + CORE + s * (hallX + WT) - WT; S.box(xw, yF, zG, xw + WT, ph, zH, po); }
      var halls = [];
      for (s = 0; s < hpf; s++) { var inf = hall(m, f, s, m.hall[f][s], det); if (inf) halls.push(inf); }
      var eA = eband(m, f, z0 + .3, zN - .1, 'A', det), eB = Ds ? eband(m, f, zH + .1, zS - .1, 'B', det) : null;
      var net = { er: [], hda: [] };
      if (f === 0) {   /* entrance rooms A and B (carrier fibre, meet-me) at both ends, the main distribution area (core network) between them */
        [x0 + CORE + .6, x1 - CORE - 6.2].forEach(function (xa, ix) {
          S.box(xa, yF, zS + .5, xa + 5.6, ph, zS + .7, po); S.box(xa + (ix ? 0 : 5.5), yF, zS + .5, xa + (ix ? .1 : 5.6), ph, z1 - .4, po);
          for (var r2 = 0; r2 < 3; r2++) S.box(xa + .7 + r2 * 1.5, yF, zS + 1.4, xa + 1.3 + r2 * 1.5, yF + 2.1, zS + 2.5, { c: C.mmr, L: 'int', k: 'mmr', f: 0, pick: 1, m: r2 === 1 ? 36 : M.rack });
          S.box(xa + .4, yF, z1 - 1.1, xa + 5, yF + 2.2, z1 - .5, { c: C.rack, L: 'int', k: 'mmr', f: 0, m: 36, pick: 1 });   /* optical distribution frame */
          if (!ix) S.anchor('mmr', [xa + 2.8, yF + 2.1, zS + 2], 0, 'int', m.b ? 0 : 4);
          net.er.push([xa + 2.8, yF + 2.4, zS + 2]);
        });
        if (x1 - x0 - 2 * CORE > 30) {
          var mx0 = (x0 + x1) / 2 - 6;
          S.box(mx0, yF, zS + .5, mx0 + .1, ph, z1 - .4, po); S.box(mx0 + 12, yF, zS + .5, mx0 + 12.1, ph, z1 - .4, po);
          for (var r3 = 0; r3 < 6; r3++) S.box(mx0 + 1 + r3 * 1.7, yF, zS + 1.2, mx0 + 1.6 + r3 * 1.7, yF + 2.2, zS + 2.4, { c: C.rack, L: 'int', k: 'mda', f: 0, m: r3 % 2 ? 36 : M.rack, pick: 1 });
          S.anchor('mda', [mx0 + 6, yF + 2.2, zS + 1.8], 0, 'int', m.b ? 0 : 3); net.mda = [mx0 + 6, yF + 2.4, zS + 1.8];
        } else net.mda = net.er[0];
      }
      /* horizontal distribution racks (hall switches) at the entry of every hall */
      halls.forEach(function (hi) {
        var hx = hi.hx0 + .15, hz = hi.hz1 - 1.6 - (G.PER || 0);
        S.box(hx, hi.y, hz, hx + .6, hi.y + 2.2, hz + 1.2, { c: C.rack, L: 'int', k: 'mda', f: f, m: 36, pick: 1 });
        net.hda.push([hx + .3, hi.y + 2.3, hz + .6, hi]);
      });
      if (fs.gasZones && det > 0) {   /* clean-agent cylinder bank in the corridor */
        var gx = x1 - CORE - 10, gz = zS + .6;
        for (var a2 = 0; a2 < 8; a2++) S.cyl(gx + a2 * .38, yF, gz + .4, .15, 1.6, { c: C.agent, L: 'int', k: 'agent', f: f, seg: 8 });
        S.pick([gx - .2, yF, gz + .2, gx + 3, yF + 1.6, gz + .6], 'agent', f, 'int'); S.anchor('agent', [gx + 1.4, yF + 1.6, gz + .4], f, 'int', m.b ? 0 : 2);
      }
      /* fire alarm panel and VESDA detector next to the corridor door of the first hall */
      if (det > 1 && halls.length) { var h0 = halls[0]; S.box(h0.hx0 + .4, yF + 1.1, h0.hz1 - .12, h0.hx0 + 1.1, yF + 1.8, h0.hz1 - .02, { c: C.vesda, L: 'int', k: 'vesda', f: f, pick: 1 }); S.anchor('vesda', [h0.hx0 + .8, yF + 1.8, h0.hz1 - .1], f, 'int', m.b ? 0 : 2); }
      return { halls: halls, eA: eA, eB: eB, zN: zN, zG: zG, zH: zH, zS: zS, yF: yF, net: net, f: f };
    }
    /* ============================================================ roof, annex, yards */
    function roof(m, det) {
      var x0 = m.x, z0 = m.z, x1 = x0 + BL, z1 = z0 + BW, y = BH, f = nf, out = { items: [] };
      S.box(x0, y, z0, x1, y + .45, z1, { c: C.roof, L: 'ext', k: 'bldg', f: f, m: M.conc, mt: M.gravel, pick: 1 });
      var po = { c: C.parapet, L: 'ext', k: 'bldg', f: f, m: M.conc };
      S.box(x0, y + .45, z0, x1, y + 1.5, z0 + .3, po); S.box(x0, y + .45, z1 - .3, x1, y + 1.5, z1, po); S.box(x0, y + .45, z0 + .3, x0 + .3, y + 1.5, z1 - .3, po); S.box(x1 - .3, y + .45, z0 + .3, x1, y + 1.5, z1 - .3, po);
      S.box(x0, y, z0, x1, y + .45, z1, { c: C.ghost, a: .08, L: 'ghost', k: 'bldg', f: f, s: 1 });
      [x0 + .3, x1 - CORE].forEach(function (xa) { S.box(xa, y + .45, Math.max(z0 + .3, z1 - 11), xa + CORE - .3, y + 4, z1 - .3, { c: C.core, L: 'roof', k: 'core', f: f, m: M.wall, pick: 1 }); });
      [[x0 + .5, z0 + .5], [x1 - .5, z0 + .5], [x1 - .5, z1 - .5], [x0 + .5, z1 - .5]].forEach(function (q, ix) {
        S.cyl(q[0], y + 1.5, q[1], .05, 3.2, { c: C.earth, L: 'roof', k: 'earth', f: f, seg: 6, fg: NOEDGE });
        S.pick([q[0] - .5, y + 1.5, q[1] - .5, q[0] + .5, y + 4.7, q[1] + .5], 'earth', f, 'roof'); if (!ix && !m.b) S.anchor('earth', [q[0], y + 4.7, q[1]], f, 'roof', 0);
      });
      if (!m.b) { S.anchor('bldg', [x0 + 2, y + 1.5, z1 - 2], 0, 'ext', 2); S.anchor('bldg', [x0 + 1, y, z1 - 1], f, 'ghost', 2); }
      var pk = pl.roofPk[m.b], ox = x0 + CORE + 1.5, oz = z0 + 2;
      if (pk.at.length) {   /* plant screen around the rooftop plant */
        var mx = 0, mz = 0; pk.at.forEach(function (q) { mx = Math.max(mx, q.x + q.it.w); mz = Math.max(mz, q.z + q.it.d); });
        var sx0 = ox - .8, sz0 = oz - .8, sx1 = ox + mx + .8, sz1 = oz + mz + .8, sy = y + .45, so = { c: C.louvre, L: 'roof', k: 'bldg', f: f, m: M.louvre };
        S.box(sx0, sy, sz0, sx1, sy + 2.6, sz0 + .12, so); S.box(sx0, sy, sz1 - .12, sx1, sy + 2.6, sz1, so); S.box(sx0, sy, sz0, sx0 + .12, sy + 2.6, sz1, so); S.box(sx1 - .12, sy, sz0, sx1, sy + 2.6, sz1, so);
      }
      pk.at.forEach(function (q, ix) { out.items.push(equip(q.it, ox + q.x, y + .45, oz + q.z, f, 'roof', det, m, ix)); });
      return out;
    }
    function equip(it, x, y, z, f, Ly, det, m, ix) {
      var fans = det > 1 || (!big && det > 0), res = { k: it.k, x: x, y: y, z: z, w: it.w, d: it.d };
      if (it.k === 'tower') {
        res.top = EQ.tower(S, x, y, z, it.w, it.d, { f: f, L: Ly, fans: fans, a0: rnd() * 6 }); S.count('tower');
        if (!m.b) S.anchor('tower', [x + it.w / 2, y + 6.3, z + it.d / 2], f, Ly, 3);
      } else if (it.k === 'dry' || it.k === 'achill' || it.k === 'cond') {
        var kk = it.k === 'dry' ? 'dry' : (it.k === 'achill' ? 'chiller' : 'crah');
        res.fans = EQ.dryCooler(S, x, y, z, it.w, it.d, { f: f, L: Ly, k: kk, h: it.k === 'cond' ? 1.3 : 2.4, col: it.k === 'cond' ? C.crac : C.dry, fans: fans });
        S.count(kk); if (!m.b) S.anchor(kk, [x + it.w / 2, y + 2.8, z + it.d / 2], f, Ly, it.k === 'cond' ? 0 : 3);
      } else if (it.k === 'iec') {
        S.box(x, y, z, x + it.w, y + 3.2, z + it.d, { c: C.fanwall, L: Ly, k: 'crah', f: f, m: M.clad, mt: M.grille, pick: 1 });
        for (var k2 = 0; k2 < 2; k2++) { S.disc(x + it.w * (.27 + .46 * k2), y + 3.22, z + it.d / 2, it.d * .38, 'y', { c: C.blade, L: Ly, k: 'crah', f: f, seg: 12 }); if (fans) S.fan(x + it.w * (.27 + .46 * k2), y + 3.3, z + it.d / 2, it.d * .36, 5, { k: 'crah', f: f, L: Ly, s: 3 }); }
        S.count('crah'); if (!m.b) S.anchor('crah', [x + it.w / 2, y + 3.2, z + it.d / 2], f, Ly, 0);
      }
      return res;
    }
    function annex(m, det) {   /* central plant: chillers, pumps, heat exchangers, headers */
      var x0 = m.x + BL, z0 = m.z, x1 = x0 + pl.cupW, z1 = z0 + BW, hH = pl.CUPH, out = { ch: [], pm: [] };
      if (!pl.cupW) return out;
      var o = { c: C.wall, L: 'ext', k: 'bldg', m: M.clad };
      S.box(x0, 0, z0, x1, hH, z0 + .3, o); S.box(x0, 0, z1 - .3, x1, hH, z1, o); S.box(x1 - .3, 0, z0 + .3, x1, hH, z1 - .3, o);
      S.box(x0, hH, z0, x1, hH + .4, z1, { c: C.roof, L: 'ext', k: 'bldg', m: M.conc, mt: M.roof });
      for (var zz = z0 + 2; zz + 4 < z1; zz += 6) S.box(x1 + .02, 1.5, zz, x1 + .14, hH - 1.5, zz + 4, { c: C.louvre, L: 'ext', k: 'bldg', m: M.louvre });
      S.box(x0, 0, z0, x1, hH, z1, { c: C.ghost, a: .1, L: 'ghost', k: 'bldg', s: 1 + 4 + 8 + 16 });
      S.box(x0 + .3, 0, z0 + .3, x1 - .3, .15, z1 - .3, { c: C.slab, L: 'int', k: 'slab', m: M.conc, s: 1 });
      S.pick([x0, 0, z0, x1, hH + .4, z1], 'bldg', 0, 'ext');
      var nCh = pl.wcc ? part(Math.round((me.chN || 0) + (me.chR || 0)), nb, m.b) : 0, colW = 2 * pl.chL + 2.8;
      for (var a2 = 0; a2 < nCh; a2++) {
        var col = a2 % (2 * pl.chCols), rr = Math.floor(a2 / (2 * pl.chCols)), cx = x0 + 1.2 + Math.floor(col / 2) * colW + (col % 2) * (pl.chL + 1.2), cz = z0 + 1.8 + rr * (pl.chW + 1.8);
        if (cz + pl.chW > z1 - 1) cz = z1 - 1 - pl.chW;
        EQ.chiller(S, cx, .15, cz, pl.chL, pl.chW, pl.chH, {}); out.ch.push([cx, cz]);
        if (!m.b && !a2) S.anchor('chiller', [cx + pl.chL / 2, .15 + pl.chH, cz + pl.chW / 2], 0, 'int', 4);
      }
      S.count('chiller', nCh);
      var nPm = part(pl.pmT, nb, m.b), half = pl.wcc ? Math.ceil(nPm / 2) : nPm, per = Math.max(1, Math.floor((BW - 3) / 1.9)), pmx = x1 - 2.4;
      for (a2 = 0; a2 < nPm; a2++) {
        var k = a2 < half ? 'pump' : 'cwp', px = pmx - Math.floor(a2 / per) * 2.3, pz = z0 + 1.5 + (a2 % per) * 1.9;
        EQ.pump(S, px, .15, pz, { k: k, col: k === 'cwp' ? C.pipeC : C.pump }); out.pm.push([px, pz, k]);
        if (!m.b && (a2 === 0 || a2 === half)) S.anchor(k, [px + .9, 1.1, pz + .45], 0, 'int', 3);
      }
      S.count('pump', Math.min(nPm, half)); S.count('cwp', Math.max(0, nPm - half));
      /* supply and return headers along the annex at high level */
      var hx = x0 + .8, yS = hH - 1.6, yR = hH - 1;
      S.pipe([[hx, yS, z0 + .8], [hx, yS, z1 - .8]], .3, { c: C.pipeS, L: 'int', k: 'pipes', m: M.insul, seg: 10, pick: 1 });
      S.pipe([[hx + .9, yR, z0 + .8], [hx + .9, yR, z1 - .8]], .3, { c: C.pipeR, L: 'int', k: 'pipes', m: M.insul, seg: 10 });
      if (!m.b) S.anchor('pipes', [hx, yS + .3, z0 + BW / 2], 0, 'int', 2);
      if (pl.wcc && nCh) { var pz2 = z1 - 3.4; S.box(x0 + 1.4, .15, pz2, x0 + 2.6, 2.4, pz2 + 1.1, { c: C.dry, L: 'int', k: 'phe', m: M.fins, pick: 1 }); S.box(x0 + 3.2, .15, pz2, x0 + 4.4, 2.4, pz2 + 1.1, { c: C.dry, L: 'int', k: 'phe', m: M.fins, pick: 1 }); if (!m.b) S.anchor('phe', [x0 + 2, 2.4, pz2 + .5], 0, 'int', 1); }
      out.hx = hx; out.yS = yS; out.yR = yR; out.x0 = x0; out.x1 = x1;
      return out;
    }
    function yard(m, det) {   /* transformer bays along the north wall, generator rows beyond, load bank, fuel farm */
      var x0 = m.x, z0 = m.z, x1 = x0 + BL, out = { tx: [], gen: [], tanks: [] };
      var nT = part(txT, nb, m.b), nG = part(el.genTotal || 0, nb, m.b), nK = part(el.tanks || 0, nb, m.b);
      S.box(x0 - 1, 0, z0 - pl.Dy + 1, x1 + 1, .04, z0, { c: C.yard, L: 'site', k: 'site', m: M.pave, s: 1, fg: NOEDGE });
      for (a = 0; a < nT; a++) {
        var r = Math.floor(a / pl.tPer), tx0 = x0 + 1 + (a % pl.tPer) * pl.tP, tz1 = z0 - 1.6 - r * (pl.ts + 1.6), tz0 = tz1 - pl.ts;
        EQ.txKiosk(S, tx0, tz0, pl.ts, {}); out.tx.push([tx0 + pl.ts / 2, (tz0 + tz1) / 2]);
        if (a === Math.floor(Math.min(nT, pl.tPer) / 2)) S.anchor('tx', [tx0 + pl.ts / 2, 3.1, (tz0 + tz1) / 2], 0, 'site', m.b ? 0 : 3);
      }
      S.count('tx', nT);
      var zg = z0 - 1.6 - (nT ? pl.tRows * (pl.ts + 1.6) : 0) - 2;
      for (a = 0; a < nG; a++) {
        var rg = Math.floor(a / pl.gPer), gx0 = x0 + 1 + (a % pl.gPer) * pl.gP, gz1 = zg - rg * (pl.gL + 3);
        var st = EQ.genset(S, gx0, gz1 - pl.gL, gx0 + pl.gW, gz1, pl.gHt, {}); out.gen.push({ x: gx0 + pl.gW / 2, z: gz1 - pl.gL / 2, st: st });
        if (a === Math.floor(Math.min(nG, pl.gPer) / 2)) S.anchor('gen', [gx0 + pl.gW / 2, .35 + pl.gHt + 2.6, gz1 - pl.gL + 2.4], 0, 'site', m.b ? 0 : 3);
      }
      S.count('gen', nG); out.zg = zg;
      if (!m.b && nG) { var lx = x0 + 1 + Math.min(nG, pl.gPer) * pl.gP + 1.2; S.box(lx, 0, zg - 6.2, lx + 2.4, 2.6, zg, { c: C.genD, t: C.gen, L: 'site', k: 'ldb', m: M.grille, pick: 1 }); S.anchor('ldb', [lx + 1.2, 2.6, zg - 3], 0, 'site', 0); }
      if (nK) {
        var fx0 = x1 + 3, fz1 = z0 - 3, fz0 = fz1 - pl.tkL - 2, fx1 = fx0 + nK * (pl.tkD + 1.6) + 1;
        S.box(fx0, 0, fz0, fx1, .05, fz1, { c: C.pave, L: 'site', k: 'fuel', m: M.conc, s: 1, fg: NOEDGE });
        var bo = { c: C.bund, L: 'site', k: 'fuel', m: M.conc };
        S.box(fx0, 0, fz0, fx1, .9, fz0 + .25, bo); S.box(fx0, 0, fz1 - .25, fx1, .9, fz1, bo); S.box(fx0, 0, fz0, fx0 + .25, .9, fz1, bo); S.box(fx1 - .25, 0, fz0, fx1, .9, fz1, bo);
        for (a = 0; a < nK; a++) {
          var cx = fx0 + 1 + pl.tkD / 2 + .3 + a * (pl.tkD + 1.6);
          S.box(cx - pl.tkD * .35, 0, fz0 + 2, cx + pl.tkD * .35, .5, fz0 + 2.6, { c: C.bund, L: 'site', k: 'fuel', fg: NOEDGE }); S.box(cx - pl.tkD * .35, 0, fz1 - 2.6, cx + pl.tkD * .35, .5, fz1 - 2, { c: C.bund, L: 'site', k: 'fuel', fg: NOEDGE });
          S.cylH('z', fz0 + 1, fz1 - 1, cx, .5 + pl.tkD / 2, pl.tkD / 2, { c: C.fuel, L: 'site', k: 'fuel', m: M.tank, pick: 1, seg: big ? 10 : 16 });
          out.tanks.push([cx, .5 + pl.tkD, (fz0 + fz1) / 2]);
          if (!a) S.anchor('fuel', [cx, .5 + pl.tkD, (fz0 + fz1) / 2], 0, 'site', m.b ? 0 : 2);
        }
        S.count('fuel', nK); out.fz0 = fz0; out.fz1 = fz1; out.fx0 = fx0;
      }
      return out;
    }
    function east(m, det, an) {   /* thermal storage, make-up water, cooling yard for plant that does not fit the roof */
      var x0 = m.x + BL + pl.cupW, z0 = m.z, z1 = z0 + BW, out = { items: [] };
      if (pl.tesD) {
        var tx = x0 + 2 + pl.tesD / 2, tz = z0 + pl.tesD / 2 + 2;
        S.cyl(tx, 0, tz, pl.tesD / 2, pl.tesH, { c: C.tes, L: 'site', k: 'tes', m: M.tank, pick: 1, seg: 28 });
        [.33, .66].forEach(function (fh) { S.cyl(tx, pl.tesH * fh, tz, pl.tesD / 2 + .05, .35, { c: C.tesB, L: 'site', k: 'tes', seg: 28, cap: false, fg: NOEDGE }); });
        S.cone(tx, pl.tesH, tz, pl.tesD / 2 + .04, Math.max(.6, pl.tesD * .12), { c: C.tes, L: 'site', k: 'tes', seg: 28 });
        S.pipe([[tx + pl.tesD / 2 + .3, 0, tz], [tx + pl.tesD / 2 + .3, pl.tesH + .5, tz]], .05, { c: C.steel, L: 'site', k: 'tes', seg: 4 });
        if (!m.b) S.anchor('tes', [tx, pl.tesH + pl.tesD * .12, tz], 0, 'site', 3);
        S.count('tes'); out.tes = [tx, tz];
      }
      if (pl.mkp) {
        var mx = x0 + 2, mz = z0 + (pl.tesD ? pl.tesD + 4 : 2);
        S.cyl(mx + 1.6, 0, mz + 1.6, 1.5, 3.8, { c: C.dry, L: 'site', k: 'makeup', m: M.tank, pick: 1, seg: 16 }); S.cyl(mx + 1.6, 0, mz + 5, 1.5, 3.8, { c: C.dry, L: 'site', k: 'makeup', m: M.tank, pick: 1, seg: 16 });
        S.box(mx, 0, mz + 7.4, mx + 3.2, 2, mz + 9.4, { c: C.fanwall, L: 'site', k: 'wtreat', m: M.cubicle, pick: 1 });
        if (!m.b) { S.anchor('makeup', [mx + 1.6, 3.8, mz + 1.6], 0, 'site', 0); S.anchor('wtreat', [mx + 1.6, 2, mz + 8.4], 0, 'site', 0); }
        out.mkp = [mx + 1.6, mz + 1.6];
      }
      var pk = pl.roofPk[m.b];
      if (pk.over.length) {
        var yx = x0 + (pl.tesD ? pl.tesD + 4 : 2) + (pl.mkp ? 6 : 0) + 1, pk2 = (function () { var r2 = []; var x = 0, z = 0, rowD = 0, prev = null, w = pl.yardW - 3; pk.over.forEach(function (it) { var gx = it.k === 'tower' ? .6 : 1.4; if ((prev && prev.k !== it.k && x > 0) || (x > 0 && x + it.w > w)) { z += rowD + 2.4; x = 0; rowD = 0; } prev = it; r2.push({ x: x, z: z, it: it }); x += it.w + gx; if (it.d > rowD) rowD = it.d; }); return r2; })();
        S.box(yx - 1, 0, z0, yx + pl.yardW - 2, .05, z1, { c: C.pave, L: 'site', k: 'site', m: M.pave, s: 1, fg: NOEDGE });
        pk2.forEach(function (q, ix) { out.items.push(equip(q.it, yx + q.x, .05, z0 + q.z, 0, 'site', det, m, ix)); });
      }
      return out;
    }
    /* ============================================================ modules */
    var cableTo = [], officeBox = null, M0 = null, maxX = -1e9, MODS = [], OFC = {};
    pl.mods.forEach(function (m) {
      S.mod = m.b;
      var det = m.b === 0 ? 2 : (big ? 1 : 2), info = { m: m, fl: [] };
      for (var f = 0; f < nf; f++) { facade(m, f); ghostFloor(m, f); info.fl[f] = interior(m, f, det); }
      info.roof = roof(m, det); info.yard = yard(m, det); info.an = annex(m, det); info.east = east(m, det, info.an);
      if (!m.b) M0 = info; MODS.push(info);
      cableTo.push([m.x + BL / 2, m.z - 1.6 - (pl.tRows ? pl.tRows * (pl.ts + 1.6) : 0) + .6, m]);
      S.grow(m.x - 1, 0, m.z - pl.Dy, m.x + BL + pl.eastW, BH + 6, m.z + BW + (m.b ? 4 : pl.FRONT));
      S.pick([m.x, 0, m.z, m.x + BL, BH + .45, m.z + BW], 'bldg', 0, 'ext');
      maxX = Math.max(maxX, m.x + BL + pl.eastW);
    });
    S.mod = -1;
    /* office, lobby and NOC in front of the first building */
    (function office() {
      var m = m0, ox0 = m.x + CORE + 2, ow = cl(BL * .38, 18, 46), ox1 = ox0 + ow, oz0 = m.z + BW + .5, oz1 = oz0 + 13, oh = 4.2, nfl = cap.itMW >= 50 ? 3 : 2;
      for (var f2 = 0; f2 < nfl; f2++) {
        var y0 = f2 * oh;
        S.box(ox0, y0, oz0, ox1, y0 + .35, oz1, { c: C.pave, L: f2 ? 'ext' : 'site', k: 'office', m: M.conc, pick: 1 });
        S.box(ox0 + .3, y0 + .35, oz0 + .3, ox1 - .3, y0 + oh, oz1 - .3, { c: C.glass, a: .5, L: 'ext', k: 'office', m: M.glass });
      }
      S.box(ox0 - .3, nfl * oh, oz0 - .3, ox1 + .3, nfl * oh + .6, oz1 + .3, { c: C.parapet, L: 'ext', k: 'office', m: M.conc, pick: 1 });
      S.box(ox0 - .35, nfl * oh + .1, oz1 + .25, ox1 + .35, nfl * oh + .5, oz1 + .38, { c: C.brand, L: 'ext', k: 'office', fg: NOEDGE });
      S.pick([ox0, 0, oz0, ox1, nfl * oh, oz1], 'office', 0, 'site');
      var ex = ox0 + ow * .55;
      S.box(ex, oh - .45, oz1, ex + 8, oh - .15, oz1 + 3.6, { c: C.brand, L: 'site', k: 'office', pick: 1 });
      [ex + .3, ex + 7.5].forEach(function (cx) { S.box(cx, 0, oz1 + 3.1, cx + .25, oh - .45, oz1 + 3.35, { c: C.steel, L: 'site', k: 'office', fg: NOEDGE }); });
      S.box(ex + 3, .35, oz1 - 2.6, ex + 5, 2.6, oz1 - .5, { c: C.glass, a: .65, L: 'site', k: 'mantrap', m: M.glass, pick: 1 });
      S.anchor('mantrap', [ex + 4, 2.6, oz1 - 1.5], 0, 'site', 2);
      S.box(ox0 + 1.5, .35, oz0 + .7, ox0 + 11, 3.3, oz0 + 1, { c: C.noc, L: 'site', k: 'noc', pick: 1 });
      S.box(ox0 + 1.7, .9, oz0 + 1.01, ox0 + 10.8, 3.1, oz0 + 1.04, { c: C.screen, L: 'site', k: 'noc', m: M.screen, fg: NOEDGE });
      for (var d2 = 0; d2 < 3; d2++) S.box(ox0 + 2 + d2 * 3, 1.062, oz0 + 3.4, ox0 + 4.4 + d2 * 3, 1.1, oz0 + 4.2, { c: C.desk, L: 'site', k: 'noc', pick: 1 });
      for (d2 = 0; d2 < 3; d2++) EQ.person(S, ox0 + 3.2 + d2 * 3, oz0 + 4.62, null, { y: .35, seated: true });
      S.anchor('noc', [ox0 + 6, 3.3, oz0 + 1], 0, 'site', 3); S.anchor('office', [ox0 + ow / 2, nfl * oh + .6, oz0 + 6], 0, 'site', 1);
      /* fire control room by the entrance: fire alarm control panel (FACP) and the security desk */
      S.box(ex - 6, .35, oz1 - 4.2, ex - 5.3, 2.2, oz1 - 2.6, { c: C.fire, L: 'site', k: 'fap', m: M.cubicle, pick: 1 }); S.box(ex - 4.6, .35, oz1 - 4.2, ex - 1, 1.1, oz1 - 3.3, { c: C.desk, L: 'site', k: 'fap' });
      S.anchor('fap', [ex - 5.6, 2.2, oz1 - 3.4], 0, 'site', 2); EQ.person(S, ex - 2.8, oz1 - 2.4, rgb('#22314F'), { y: .35 }); OFC.fap = [ex - 5.6, 1.6, oz1 - 3.4]; OFC.noc = [ox0 + 6, 2, oz0 + .89];
      EQ.person(S, ex + 1.5, oz1 + 5, rgb('#2F3A5C')); EQ.person(S, ex + 6.5, oz1 + 6.2, rgb('#5D6280'));
      /* loading dock with roller doors, canopy and a delivery truck */
      var dx = m.x + BL - CORE - 9;
      if (dx > ox1 + 3) {
        for (var dd = 0; dd < 2; dd++) S.box(dx + dd * 4.6, 0, m.z + BW + .02, dx + dd * 4.6 + 3.8, 4.4, m.z + BW + .12, { c: C.louvre, L: 'ext', k: 'bldg', m: M.cont });
        S.box(dx - 1, 5.2, m.z + BW, dx + 9.6, 5.5, m.z + BW + 4, { c: C.parapet, L: 'site', k: 'bldg', m: M.conc });
        S.box(dx + .4, .5, m.z + BW + 5.5, dx + 3, 3.6, m.z + BW + 13, { c: C.wall, L: 'site', k: 'car', m: M.cont });
        S.box(dx + .4, .5, m.z + BW + 13.2, dx + 3, 2.9, m.z + BW + 15.6, { c: C.brand2, L: 'site', k: 'car', m: M.plain });
      }
      officeBox = [ox0, oz0, ox1, oz1 + 4, ex];
    })();

    /* ============================================================ systems: PLN connection and substation, fire plant (assets/js/sim3d-sys.js) */
    var SYS = g.DC3DSys, X = { S: S, c: c, pl: pl, G: G, R: R, p: p, el: el, me: me, cap: cap, sp: sp, hv: hv, fs: fs, rnd: rnd, GR: GR, FC: FC, AIRC: AIRC, AIRH: AIRH, EQ: EQ, C: C, M: M,
      MODS: MODS, M0: M0, m0: m0, nf: nf, nb: nb, H: H, BH: BH, BL: BL, BW: BW, CORE: CORE, Dn: Dn, Ds: Ds, Dc: Dc, GAL: GAL, rw: rw, rd: rd, rh: rh, air: air, liq: liq, unit: unit, fTop: fTop,
      cableTo: cableTo, ofc: officeBox, OFC: OFC, ROOMS: ROOMS, maxX: maxX, big: big, rackSlot: rackSlot };
    var sub = SYS.substation(X), gis = sub.gis, kx0 = sub.kx0, feeds = sub.feeds; X.sub = sub;
    X.fp = SYS.firePlant(X);

    /* ============================================================ roads, parking, fence, gate, cameras, lamps, trees */
    var bb = S.bb.slice(), RW = 7.5, rx0 = bb[0] - 5, rz0 = bb[2] - 5, rx1 = bb[3] + 5, rz1 = bb[5] + 5;
    function road(x0, z0, x1, z1) {
      S.box(x0, 0, z0, x1, .05, z1, { c: C.road, L: 'site', k: 'road', m: M.asphalt, s: 1, fg: NOEDGE });
      var ax = x1 - x0 > z1 - z0, L2 = ax ? x1 - x0 : z1 - z0;
      for (var t2 = 2; t2 + 3 < L2 - 2; t2 += 6) { if (ax) S.box(x0 + t2, .05, (z0 + z1) / 2 - .08, x0 + t2 + 3, .07, (z0 + z1) / 2 + .08, { c: C.mark, L: 'site', k: 'road', m: M.mark, s: 1, fg: NOEDGE }); else S.box((x0 + x1) / 2 - .08, .05, z0 + t2, (x0 + x1) / 2 + .08, .07, z0 + t2 + 3, { c: C.mark, L: 'site', k: 'road', m: M.mark, s: 1, fg: NOEDGE }); }
    }
    road(rx0 - RW, rz0 - RW, rx1 + RW, rz0); road(rx0 - RW, rz1, rx1 + RW, rz1 + RW); road(rx0 - RW, rz0, rx0, rz1); road(rx1, rz0, rx1 + RW, rz1);
    for (i = 1; i < pl.cols && nb > 1; i++) { var gxr = pl.mods[i].x - pl.GAP / 2 - RW / 2; road(gxr, rz0, gxr + RW, rz1); }
    for (i = 1; i * pl.cols < nb; i++) { var gzr = pl.mods[i * pl.cols].z - pl.Dy - pl.GAP / 2 - RW / 2; road(rx0, gzr, rx1, gzr + RW); }
    var ofc = officeBox, pz0 = rz1 + RW + 3, nSt = cl(Math.round(12 + (cap.itMW || 5) / 3), 14, 48), stW = 2.6, pw = Math.ceil(nSt / 2) * stW, pkx0 = ofc[0] - 2, pz1 = pz0 + 17, gateX = pkx0 + pw + 14;
    S.box(pkx0, 0, pz0, pkx0 + pw + 2, .04, pz1, { c: C.park, L: 'site', k: 'road', m: M.asphalt, s: 1, fg: NOEDGE });
    for (i = 0; i <= Math.ceil(nSt / 2); i++) { S.box(pkx0 + 1 + i * stW - .06, .04, pz0 + .5, pkx0 + 1 + i * stW + .06, .06, pz0 + 5.5, { c: C.mark, L: 'site', k: 'road', m: M.mark, s: 1, fg: NOEDGE }); S.box(pkx0 + 1 + i * stW - .06, .04, pz1 - 5.5, pkx0 + 1 + i * stW + .06, .06, pz1 - .5, { c: C.mark, L: 'site', k: 'road', m: M.mark, s: 1, fg: NOEDGE }); }
    for (i = 0; i < nSt; i++) { if (rnd() < .28) continue; var cxp = pkx0 + 1 + (i % Math.ceil(nSt / 2) + .5) * stW, czp = i < nSt / 2 ? pz0 + 3 : pz1 - 3; EQ.car(S, cxp, czp, 0, C.car[Math.floor(rnd() * C.car.length)]); }
    /* motorbike parking under a shelter, as on every Indonesian site */
    var mbx = pkx0 + pw + 3.5, mbz = pz0 + 1;
    S.box(mbx, 2.6, mbz, mbx + 7, 2.8, mbz + 15, { c: C.parapet, L: 'site', k: 'road', m: M.roof });
    [[mbx + .1, mbz + .1], [mbx + 6.8, mbz + .1], [mbx + .1, mbz + 14.8], [mbx + 6.8, mbz + 14.8]].forEach(function (q) { S.box(q[0], 0, q[1], q[0] + .1, 2.6, q[1] + .1, { c: C.steel, L: 'site', k: 'road', fg: NOEDGE }); });
    for (i = 0; i < 18; i++) { if (rnd() < .25) continue; var bxm = mbx + 1 + (i % 2) * 3.6, bzm = mbz + .8 + Math.floor(i / 2) * 1.55, mc = C.car[Math.floor(rnd() * C.car.length)]; S.box(bxm, .25, bzm, bxm + 1.9, .85, bzm + .35, { c: mc, L: 'site', k: 'car', fg: NOEDGE }); S.box(bxm + .3, .85, bzm + .05, bxm + 1, 1.05, bzm + .3, { c: C.fanD, L: 'site', k: 'car', fg: NOEDGE }); }
    var fx0 = rx0 - RW - 14, fz0 = rz0 - RW - 14, fx1 = rx1 + RW + 14, fz1 = Math.max(rz1 + RW + 14, pz1 + 10);
    if (!gis) fx0 = Math.min(fx0, kx0 - 34);
    /* the fence encloses at least the land of the assessment (KDB rule), or the available site */
    var need = Math.max(num(sp.siteNeed), num(p.siteArea)), area = (fx1 - fx0) * (fz1 - fz0);
    if (need > area * 1.04) { var add = Math.min(900, (need - area) / (fz1 - fz0)); fx1 += add; }
    road(gateX - RW / 2, rz1 + RW, gateX + RW / 2, fz1 + 16);
    var gr = Math.max(fx1 - fx0, fz1 - fz0) * 1.7 + 400;
    S.box((fx0 + fx1) / 2 - gr, -.6, (fz0 + fz1) / 2 - gr, (fx0 + fx1) / 2 + gr, -.03, (fz0 + fz1) / 2 + gr, { c: C.land, L: 'site', k: 'site', m: M.grass, s: 1, fg: NOEDGE });
    S.box(fx0, -.03, fz0, fx1, .005, fz1, { c: C.lawn, L: 'site', k: 'site', m: M.grass, s: 1, fg: NOEDGE });
    road(fx0 - 80, fz1 + 16, fx1 + 80, fz1 + 29);
    /* fence: posts, mesh, top wire; gap for the gate */
    var FH = 2.7, ko = { c: C.fence, L: 'site', k: 'fence', m: M.steel, fg: NOEDGE };
    function fenceRun(x0, z0, x1, z1) {
      var d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(d / 3.5));
      for (var a4 = 0; a4 <= n; a4++) { var x = x0 + (x1 - x0) * a4 / n, z = z0 + (z1 - z0) * a4 / n; S.box(x - .05, 0, z - .05, x + .05, FH + .3, z + .05, ko); }
      if (Math.abs(z1 - z0) < .01) S.box(x0, .1, z0 - .01, x1, FH, z0 + .01, { c: C.mesh, a: .9, L: 'site', k: 'fence', m: M.mesh, fg: NOEDGE });
      else S.box(x0 - .01, .1, z0, x0 + .01, FH, z1, { c: C.mesh, a: .9, L: 'site', k: 'fence', m: M.mesh, fg: NOEDGE });
      S.pipe([[x0, FH + .25, z0], [x1, FH + .25, z1]], .03, { c: C.steelL, k: 'fence', fg: NOEDGE, seg: 4 });
      S.pick([Math.min(x0, x1) - .3, 0, Math.min(z0, z1) - .3, Math.max(x0, x1) + .3, FH, Math.max(z0, z1) + .3], 'fence', 0, 'site');
    }
    fenceRun(fx0, fz0, fx1, fz0); fenceRun(fx1, fz0, fx1, fz1); fenceRun(fx0, fz0, fx0, fz1); fenceRun(fx0, fz1, gateX - 7, fz1); fenceRun(gateX + 7, fz1, fx1, fz1);
    S.anchor('fence', [fx0 + (gateX - fx0) * .4, FH, fz1], 0, 'site', 3);
    /* gate: sliding gate, barrier arms, road blockers, guardhouse, bollards, a sign */
    S.box(gateX - 7, 0, fz1 - .1, gateX - 5.4, 2.5, fz1 + .1, { c: C.fence, L: 'site', k: 'gate', m: M.steel, pick: 1 });
    [-1, 1].forEach(function (sd) {
      var bx = gateX + sd * 3.4, zb = fz1 - 3;
      S.box(bx - .28, 0, zb - .28, bx + .28, 1.1, zb + .28, { c: C.guard, L: 'site', k: 'gate', m: M.clad });
      for (var sg = 0; sg < 4; sg++) S.box(sd > 0 ? bx - .8 * (sg + 1) : bx + .8 * sg, .95, zb - .06, sd > 0 ? bx - .8 * sg : bx + .8 * (sg + 1), 1.06, zb + .06, { c: sg % 2 ? C.mark : C.barrier, L: 'site', k: 'gate', fg: NOEDGE });
      S.box(gateX + sd * 1.7 - 1.4, 0, fz1 + 2.2, gateX + sd * 1.7 + 1.4, .35, fz1 + 2.9, { c: rgb('#3B3F52'), L: 'site', k: 'gate', m: M.steel });
    });
    S.pick([gateX - 3.6, 0, fz1 - 3.6, gateX + 3.6, 1.2, fz1 - 2.4], 'gate', 0, 'site');
    var ghx = gateX + 7.5, ghz = fz1 - 9.5;
    S.box(ghx, 0, ghz, ghx + 4.2, 3.2, ghz + 6.2, { c: C.guard, L: 'site', k: 'gate', m: M.wall, pick: 1 });
    S.box(ghx - .5, 3.2, ghz - .5, ghx + 4.7, 3.5, ghz + 6.7, { c: C.brand, L: 'site', k: 'gate', fg: NOEDGE });
    S.box(ghx - .08, 1.1, ghz + 1, ghx, 2.6, ghz + 5.2, { c: C.glass, L: 'site', k: 'gate', m: M.glass });
    S.anchor('gate', [ghx + 2.1, 3.5, ghz + 3], 0, 'site', 3);
    [-5.8, -4.6, 4.6, 5.8].forEach(function (dx) { S.cyl(gateX + dx, 0, fz1 + 1.3, .15, .95, { c: C.cam, L: 'site', k: 'gate', seg: 8 }); });
    S.box(gateX - 13, 0, fz1 + 3.5, gateX - 12.6, 3.4, fz1 + 3.9, { c: C.steel, L: 'site', k: 'gate', fg: NOEDGE }); S.box(gateX - 15.5, 2, fz1 + 3.45, gateX - 10.1, 3.6, fz1 + 3.55, { c: C.brand, L: 'site', k: 'gate', fg: NOEDGE });
    /* cameras on poles: fence corners and runs, the gate, building corners */
    var cams = [[fx0 + 1.5, fz0 + 1.5], [fx1 - 1.5, fz0 + 1.5], [fx1 - 1.5, fz1 - 1.5], [fx0 + 1.5, fz1 - 1.5], [gateX - 8, fz1 - 1.5], [gateX + 8.5, fz1 - 1.5]], st = Math.max(48, (fx1 - fx0 + fz1 - fz0) / 18);
    for (var xc = fx0 + st; xc < fx1 - st / 2; xc += st) { cams.push([xc, fz0 + 1.5]); if (Math.abs(xc - gateX) > 12) cams.push([xc, fz1 - 1.5]); }
    for (var zc = fz0 + st; zc < fz1 - st / 2; zc += st) { cams.push([fx0 + 1.5, zc]); cams.push([fx1 - 1.5, zc]); }
    pl.mods.forEach(function (m) { cams.push([m.x - 1.8, m.z + BW + 1.8], [m.x + BL + 1.8, m.z - 1.8]); });
    cams.forEach(function (q, ix) {
      S.cyl(q[0], 0, q[1], .1, 6, { c: C.cam, L: 'site', k: 'cctv', seg: 6, fg: NOEDGE });
      S.box(q[0] - .1, 5.6, q[1] - .12, q[0] + .6, 5.92, q[1] + .12, { c: C.mark, L: 'site', k: 'cctv', m: M.clad });
      S.pick([q[0] - .7, 0, q[1] - .7, q[0] + .9, 6.3, q[1] + .7], 'cctv', 0, 'site');
      if (ix === 3) S.anchor('cctv', [q[0], 6, q[1]], 0, 'site', 3);
    });
    S.count('cctv', cams.length);
    var lsp = cl((fx1 - fx0) / 14, 24, 40);
    for (var xl = rx0 + 8; xl < rx1 - 4; xl += lsp) { EQ.lamp(S, xl, rz1 + RW + 1, 7, { arm: -1 }); EQ.lamp(S, xl, rz0 - RW - 1, 7, { arm: 1 }); }
    X.site = { fx0: fx0, fz0: fz0, fx1: fx1, fz1: fz1, gateX: gateX, pz0: pz0, pz1: pz1, rx0: rx0, rz0: rz0, rx1: rx1, rz1: rz1, RW: RW, pkx0: pkx0, pw: pw, FH: FH, ghx: ghx, ghz: ghz, cams: cams, mbx: mbx, mbz: mbz };
    SYS.incoming(X);
    /* trees between the ring road and the fence; shrubs by the office */
    var tsp = cl((fx1 - fx0 + fz1 - fz0) / 60, 9, 16), trs = [];
    for (var xt = fx0 + 6; xt < fx1 - 5; xt += tsp) { trs.push([xt, fz0 + 6]); if ((xt < pkx0 - 4 || xt > mbx + 10) && Math.abs(xt - gateX) > 14) trs.push([xt, fz1 - 6]); }
    for (var zt2 = fz0 + 6 + tsp; zt2 < fz1 - 6; zt2 += tsp) { trs.push([fx1 - 6, zt2]); if (gis || zt2 > (feeds[feeds.length - 1] || 0) + 7 || zt2 < (feeds[0] || 0) - 7) trs.push([fx0 + 6, zt2]); }
    if (trs.length > 900) trs = trs.filter(function (q, ix) { return ix % 2 === 0; });
    trs.forEach(function (q) { EQ.tree(S, q[0] + (rnd() - .5) * 2, q[1] + (rnd() - .5) * 2, rnd, 1); });
    for (i = 0; i < 8; i++) S.blob(ofc[0] + 2 + i * 3.2, .6, ofc[3] + 3.5, 1.1, .7, { c: C.leaf[i % C.leaf.length], k: 'tree', m: M.leaf, jit: .2 }, rnd);
    X.trees = trs;
    if (g.DC3DLife) g.DC3DLife.environment(X);

    /* ============================================================ every process in 3D, in every building: pipes, cables, fibre, fire mains, flows, tags, particles */
    SYS.systems(X);
    g.DCDetail.build(X);
    if (g.DC3DRack) g.DC3DRack.build(X);
    if (g.DC3DLife) g.DC3DLife.actors(X);

    var F0 = M0.fl[fTop], hiS = F0.halls[0];
    S.meta = { nb: nb, nf: nf, halls: G.halls, empty: empty, H: H, BH: BH, plan: pl, kv: sub.kv, gis: gis, big: big, fTop: fTop, rooms: ROOMS.length, stops: S.stops,
      fence: [fx0, 0, fz0, fx1, Math.max(BH + 6, 12), fz1],
      core: [bb[0] - 6, 0, bb[2] - 6, bb[3] + 6, Math.max(BH + 4, 10), pz1],
      show: [m0.x - 2, 0, m0.z - pl.Dy, m0.x + BL + pl.eastW, BH + 4, m0.z + BW + 18],
      hall: hiS ? [hiS.hx0, hiS.y, hiS.hz0 - GAL, hiS.hx1, hiS.yC + 1, hiS.hz1] : null, siteArea: (fx1 - fx0) * (fz1 - fz0), rack: X.rack || null };
    S.count('hallfloor', G.halls);
    var nv = 0; Object.keys(S.ch).forEach(function (k) { nv += S.ch[k].n; }); S.nv = nv;
    return S;
  }
  function num(v, d) { v = +v; return isFinite(v) ? v : (d || 0); }

  g.DC3DSite = { build: build, GROUPS: GROUPS, FC: FC };
})(window);
