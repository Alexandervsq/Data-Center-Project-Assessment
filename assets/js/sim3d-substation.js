/* Project Technology Simulation — the PLN connection substation in 3D, by voltage (site v4.3, 2026-12). Called through
   DC3DSys.substation / DC3DSys.incoming.
   20 kV       PLN switching substation (Gardu Hubung): incoming load-break cubicles for each PLN feeder, the sealed revenue
               metering cubicle with its CT/VT, the outgoing breaker to the customer; underground cables to the MV switchroom.
   70–275 kV   Line gantries with strain insulators, line traps on the CVTs where carrier is used, surge arresters, SF6/air
               bushings and gas-insulated links into an indoor GIS (single bus at 70 kV, double bus with coupler above):
               bus and line disconnectors, breakers with their drives, CTs, VTs, local control cubicles, overhead crane.
               Oil-filled transformers with radiators, conservator, tap changer and marshalling box on gravel oil pits
               between fire walls, neutral earthing resistors. Control building with relay & control, AC/DC, battery,
               telecom and 20 kV rooms; station transformers, diesel house, pump house and water tank, guard post.
   500 kV      (and 275 kV breaker-and-a-half) diameters of three breakers between bus A and bus B, line and transformer
               take-offs with fast earthing switches, interbus banks of single-phase units with a spare, a 150 kV GIS for the
               campus transformers, a two-storey control block, hazardous-waste store — after the reviewed 500 kV design.
   Proportions from DCStation.kit(kv). Every major part carries a hover description. Public: window.DC3DSub. */
(function (g) {
  'use strict';
  var GE = g.DC3DGeo; if (!GE) return;
  var C = GE.C, M = GE.M, EQ = GE.EQ, NOEDGE = GE.NOEDGE, cl = GE.cl, rgb = GE.rgb;
  var SF6 = rgb('#B7BDC9'), PORC = rgb('#8B5E3C'), COMP = rgb('#6F7887'), CONC = rgb('#C9C4B8'), FWALL = rgb('#BFB8AB'),
      YEL = rgb('#E0A526'), DRV = rgb('#4A5266'), GRN = rgb('#1FAE6B'), AMB = rgb('#F3AB29'), RED = rgb('#CE3331'),
      TRAP = rgb('#55606F'), GRAV = rgb('#9A9488'), WASTE = rgb('#E0B321'), TANKW = rgb('#E9EDF2');
  function T(en, zh) { return [en, zh]; }
  function kitOf(kv) { var D = g.DCStation; return (D && D.kit(kv)) || { bay: 1.8, hallW: 14, hallH: 10.5, gantry: 15, ph: 3.3, sa: 1.9, cvt: 2.6, lt: 1, cond: 2, tower: 40 }; }
  function op(c, L, m, k, x) { var r = { c: c, L: L || 'site', k: k || 'sub', m: m || 0 }; if (x) for (var q in x) r[q] = x[q]; return r; }
  function tip(S, b, txt, L, k) { S.pick(b, k || 'sub', 0, L || 'site'); S.picks[S.picks.length - 1].tip = txt; }
  function shell(S, x0, z0, x1, z1, h, o) {
    var w = { c: o.c || C.wall, L: 'ext', k: o.k, m: o.m || M.wall };
    S.box(x0, 0, z0, x1, h, z0 + .25, w); S.box(x0, 0, z1 - .25, x1, h, z1, w); S.box(x0, 0, z0 + .25, x0 + .25, h, z1 - .25, w); S.box(x1 - .25, 0, z0 + .25, x1, h, z1 - .25, w);
    S.box(x0 - .15, h, z0 - .15, x1 + .15, h + .35, z1 + .15, { c: o.t || C.roof, L: 'ext', k: o.k, m: M.conc, mt: M.roof });
    S.box(x0, 0, z0, x1, h, z1, { c: C.ghost, a: .1, L: 'ghost', k: o.k, s: 1 + 4 + 8 + 16 + 32 });
    S.box(x0 + .25, 0, z0 + .25, x1 - .25, .12, z1 - .25, { c: C.slab, L: 'int', k: o.k, m: M.conc, s: 1 });
    tip(S, [x0, 0, z0, x1, h + .35, z1], o.tip || T('Building', '建筑'), 'ext', o.k);
  }
  function louvres(S, x, z0, z1, y0, y1, sx, k) { for (var z = z0 + 1; z + 2.2 < z1; z += 3.2) S.box(Math.min(x, x + sx * .1), y0, z, Math.max(x, x + sx * .1), y1, z + 2.2, { c: C.louvre, L: 'ext', k: k, m: M.louvre }); }
  function cubicles(S, x, y, z0, n, face, h, d, k, col, w) {   /* a line-up along z facing +x or −x; status lamps on the doors */
    w = w || .8; var o = { c: col || C.mv, L: 'int', k: k, m: M.plain }; if (face > 0) o.me = M.cubicle; else o.mw = M.cubicle;
    S.box(x, y, z0, x + d, y + h, z0 + n * w, o);
    for (var i = 0; i < n; i++) {
      var fx = face > 0 ? x + d : x - .02;
      S.box(fx, y + h * .66, z0 + i * w + .18, fx + .02, y + h * .76, z0 + i * w + .5, { c: C.screen, L: 'int', k: k, m: M.screen, fg: NOEDGE });
      S.box(fx, y + h * .58, z0 + i * w + .2, fx + .025, y + h * .61, z0 + i * w + .26, { c: i % 3 ? GRN : AMB, L: 'int', k: k, m: M.glow, fg: NOEDGE });
    }
    return z0 + n * w;
  }
  function plinth(S, x, z, w, d, h) { S.box(x - w / 2, 0, z - d / 2, x + w / 2, h || .3, z + d / 2, op(CONC, 'site', M.conc, 'sub', { fg: NOEDGE })); }
  function post(S, x, z, h, w) { S.box(x - w / 2, .3, z - w / 2, x + w / 2, h, z + w / 2, op(C.steel, 'site', M.steel)); }
  function column(S, x, y, z, r, h, c) { S.cyl(x, y, z, r, h, op(c || PORC, 'site', M.insul, 'sub', { seg: 10 })); }
  function ring(S, x, y, z, r) { S.cyl(x, y, z, r, .07, op(C.steelL, 'site', M.steel, 'sub', { seg: 14, fg: NOEDGE })); }
  function arrester(S, x, z, H, kv, sup) {
    plinth(S, x, z, 1.1, 1.1); post(S, x, z, sup, .34); column(S, x, sup, z, kv >= 275 ? .22 : .16, H);
    if (kv >= 275) ring(S, x, sup + H - .25, z, .85);
    S.box(x + .2, 1.1, z - .12, x + .42, 1.42, z + .12, op(C.lv, 'site', M.cubicle));   /* surge counter */
    return [x, sup + H, z];
  }
  function cvt(S, x, z, H, kv, sup, trap) {
    plinth(S, x, z, 1.4, 1.4); post(S, x, z, sup - .9, .5);
    S.box(x - .45, sup - .9, z - .45, x + .45, sup, z + .45, op(C.ptx, 'site', M.steel));   /* electromagnetic unit */
    column(S, x, sup, z, kv >= 275 ? .3 : .22, H);
    var top = sup + H;
    if (trap) { var lh = kv >= 275 ? 1.7 : 1.2, lr = kv >= 275 ? .85 : .6; S.cyl(x, top, z, lr, lh, op(TRAP, 'site', M.coil, 'sub', { seg: 16 })); ring(S, x, top, z, lr + .12); ring(S, x, top + lh, z, lr + .12); top += lh; }
    else if (kv >= 275) ring(S, x, top - .2, z, .8);
    return [x, top, z];
  }
  function postIns(S, x, z, H, sup) { plinth(S, x, z, .9, .9); post(S, x, z, sup, .3); column(S, x, sup, z, .14, H); return [x, sup + H, z]; }
  function bushing(S, x, z, H, kv) {
    S.cyl(x, 0, z, kv >= 275 ? .6 : .45, 1.6, op(SF6, 'site', M.steel, 'sub', { seg: 12 }));
    column(S, x, 1.6, z, kv >= 275 ? .3 : .2, H, COMP); ring(S, x, 1.6 + H - .25, z, kv >= 275 ? .8 : .5);
    return [x, 1.6 + H, z];
  }
  function gantry(S, x, zs, H) {
    zs.forEach(function (z) {
      plinth(S, x, z, 2.2, 2.2, .4);
      [[-.6, -.6], [.6, -.6], [.6, .6], [-.6, .6]].forEach(function (q) { S.pipe([[x + q[0], .4, z + q[1]], [x + q[0] * .45, H, z + q[1] * .45]], .09, op(C.steel, 'site', M.steel, 'sub', { seg: 4 })); });
      for (var y = 1.4; y < H - 1.6; y += 2.6) { S.pipe([[x - .55, y, z - .55], [x + .5, y + 1.3, z + .5]], .045, op(C.steelL, 'site', M.steel, 'sub', { seg: 4, fg: NOEDGE })); S.pipe([[x + .55, y + 1.3, z - .5], [x - .5, y + 2.6, z + .5]], .045, op(C.steelL, 'site', M.steel, 'sub', { seg: 4, fg: NOEDGE })); }
      S.pipe([[x, H, z], [x, H + 3.2, z]], .11, op(C.steel, 'site', M.steel, 'sub', { seg: 4 }));
    });
    S.box(x - .55, H - 1, zs[0], x + .55, H, zs[zs.length - 1], op(C.steel, 'site', M.steel));
    for (var i = 1; i < zs.length; i++) EQ.wire(S, [x, H + 3.2, zs[i - 1]], [x, H + 3.2, zs[i]], .5, { k: 'sub', r: .03 });   /* shield wires between the peaks */
    tip(S, [x - 1.2, 0, zs[0] - 1, x + 1.2, H + 3.2, zs[zs.length - 1] + 1], T('Line gantry — overhead conductors end on strain insulators; shield wires on the peaks', '进线构架 — 架空导线经耐张绝缘子串终端；顶部为避雷线'));
  }
  function crane(S, x0, z0, W, L, H) {
    S.box(x0 + .5, H - 1.6, z0 + .4, x0 + .9, H - 1.2, z0 + L - .4, op(C.steel, 'int', M.steel)); S.box(x0 + W - .9, H - 1.6, z0 + .4, x0 + W - .5, H - 1.2, z0 + L - .4, op(C.steel, 'int', M.steel));
    var cz = z0 + L * .3; S.box(x0 + .5, H - 1.95, cz, x0 + W - .5, H - 1.3, cz + .9, op(YEL, 'int', M.steel)); S.box(x0 + W / 2 - .55, H - 2.7, cz, x0 + W / 2 + .55, H - 1.95, cz + .9, op(DRV, 'int', M.steel));
    S.pipe([[x0 + W / 2, H - 2.7, cz + .45], [x0 + W / 2, H - 4.8, cz + .45]], .03, op(C.wire, 'int', 0, 'sub', { seg: 4, fg: NOEDGE }));
  }
  function gisHall(S, x0, z0, W, L, H, kv, door) {
    shell(S, x0, z0, x0 + W, z0 + L, H, { k: 'sub', t: C.subR, tip: T(kv + ' kV GIS hall — sealed SF6 switchgear, overhead crane for maintenance', kv + ' kV GIS室 — SF6密封开关设备，检修用桥式起重机') });
    for (var z = z0 + 3; z + 3.5 < z0 + L; z += 6.5) { S.box(x0 + W + .02, H * .64, z, x0 + W + .12, H * .84, z + 3.2, op(C.glass, 'ext', M.glass)); S.box(x0 - .12, H * .64, z, x0 - .02, H * .84, z + 3.2, op(C.glass, 'ext', M.glass)); }
    if (door) S.box(x0 + W * .3, 0, z0 + L + .02, x0 + W * .7, H * .62, z0 + L + .14, op(C.door, 'ext', M.louvre));
    crane(S, x0, z0, W, L, H);
  }
  function lcc(S, x, z, face) {   /* local control cubicle: mimic diagram, position lamps, gas density relays */
    S.box(x - .35, .12, z - .45, x + .35, 2.1, z + .45, op(C.lv, 'int', 0, 'sub', face > 0 ? { me: M.cubicle } : { mw: M.cubicle }));
    var fx = face > 0 ? x + .36 : x - .38;
    S.box(fx, 1.3, z - .3, fx + .02, 1.7, z + .3, op(C.screen, 'int', M.screen, 'sub', { fg: NOEDGE }));
    for (var j = 0; j < 3; j++) S.box(fx, 1.05, z - .25 + j * .18, fx + .025, 1.13, z - .17 + j * .18, op(j ? GRN : AMB, 'int', M.glow, 'sub', { fg: NOEDGE }));
  }
  /* one GIS bay on a single or double bus: bus disconnectors, breaker with drive, CT, line disconnector/earthing switch, VT */
  function gisBay(S, xb, z, s, kv, nBus, role) {
    var rB = kv >= 230 ? .3 : (kv >= 150 ? .24 : .2), rC = kv >= 230 ? .62 : (kv >= 150 ? .5 : .4), hC = kv >= 230 ? 3.6 : (kv >= 150 ? 3.1 : 2.5), y0 = 1.5, cx = xb + s * 2.4;
    for (var b = 0; b < nBus; b++) { var yb = 2.6 + b * 1; S.cyl(xb + s * (.6 + b * .5), y0, z, rB, yb - y0, op(SF6, 'int', M.steel, 'sub', { seg: 10 })); S.cylH('x', Math.min(xb + s * (.6 + b * .5), cx), Math.max(xb + s * (.6 + b * .5), cx), z, y0, rB, op(SF6, 'int', M.steel, 'sub', { seg: 10 })); S.box(xb + s * (.6 + b * .5) - .15, y0 + .35, z - rB - .3, xb + s * (.6 + b * .5) + .15, y0 + .7, z - rB, op(DRV, 'int', M.steel)); }
    S.cyl(cx, .12, z, rC, hC, op(SF6, 'int', M.steel, 'sub', { seg: 16 }));
    S.box(cx - .4, .12, z + rC, cx + .4, 1.9, z + rC + .55, op(DRV, 'int', M.steel));
    S.box(cx - .18, 1.2, z + rC + .55, cx + .18, 1.5, z + rC + .57, op(YEL, 'int', M.glow, 'sub', { fg: NOEDGE }));
    S.cylH('x', Math.min(cx, xb + s * 5.6), Math.max(cx, xb + s * 5.6), z, y0, rB, op(SF6, 'int', M.steel, 'sub', { seg: 10 }));
    S.cylH('x', Math.min(xb + s * 3.3, xb + s * 3.7), Math.max(xb + s * 3.3, xb + s * 3.7), z, y0, rB * 1.75, op(SF6, 'int', M.steel, 'sub', { seg: 14 }));
    S.cyl(xb + s * 4.4, y0, z, rB * 1.2, .8, op(SF6, 'int', M.steel, 'sub', { seg: 10 }));
    S.box(xb + s * 4.4 - .15, y0 + .4, z - rB * 1.2 - .32, xb + s * 4.4 + .15, y0 + .72, z - rB * 1.2, op(DRV, 'int', M.steel));
    if (role === 'line') S.cyl(xb + s * 5, .2, z, rB * 1.3, y0 - .2, op(SF6, 'int', M.steel, 'sub', { seg: 10 }));
    lcc(S, xb + s * 3.2, z - 1.15, s);
    tip(S, [Math.min(xb, xb + s * 5.8), 0, z - .8, Math.max(xb, xb + s * 5.8), hC + .3, z + .9], role === 'line' ? T('Line bay — bus disconnectors, SF6 breaker with spring drive, CT, line disconnector/earthing switch, VT', '线路间隔 — 母线隔离开关、带弹簧机构的SF6断路器、CT、线路隔离/接地开关、VT') :
      role === 'coupler' ? T('Bus coupler — connects bus 1 and bus 2 for transfer and maintenance', '母联间隔 — 连接I、II母线，用于倒闸及检修') : T('Transformer bay — breaker, CT and disconnectors feeding the transformer', '主变间隔 — 向变压器供电的断路器、CT及隔离开关'), 'int');
  }
  /* breaker-and-a-half diameter across the hall: bus A — CB — take-off 1 — CB — take-off 2 — CB — bus B */
  function diameter(S, x0, W, z, kv, k1, k2, top) {
    var r = kv >= 500 ? .62 : .5, rt = kv >= 500 ? .34 : .28, y = 2, hC = kv >= 500 ? 4.2 : 3.6, xs = [x0 + 4.2, x0 + W / 2, x0 + W - 4.2], n1 = x0 + W * .32, n2 = x0 + W * .68;
    S.cylH('x', x0 + 1.6, x0 + W - 1.6, z, y, rt, op(SF6, 'int', M.steel, 'sub', { seg: 12 }));
    [x0 + 1.6, x0 + W - 1.6].forEach(function (xb) { S.cyl(xb, y, z, rt, 1.3, op(SF6, 'int', M.steel, 'sub', { seg: 10 })); });
    xs.forEach(function (x, i) {
      S.cyl(x, .12, z, r, hC, op(SF6, 'int', M.steel, 'sub', { seg: 16 }));
      S.box(x - .45, .12, z + r, x + .45, 2.2, z + r + .65, op(DRV, 'int', M.steel)); S.box(x - .2, 1.4, z + r + .65, x + .2, 1.75, z + r + .67, op(YEL, 'int', M.glow, 'sub', { fg: NOEDGE }));
      [-1.25, 1.25].forEach(function (dx) { S.cylH('x', x + dx - .35, x + dx + .35, z, y, rt * 1.8, op(SF6, 'int', M.steel, 'sub', { seg: 14 })); });   /* CTs either side */
      lcc(S, x, z - 2.1, 1);
      tip(S, [x - 1.8, 0, z - r - .3, x + 1.8, hC + .3, z + r + .8], [T('Breaker CB-A — bus A side of the diameter; its breaker-failure protection trips the neighbours', '断路器CB-A — 串的A母线侧；其失灵保护跳开相邻断路器'), T('Centre breaker CB-AB — shared by both take-offs of the diameter', '中间断路器CB-AB — 串内两回出线共用'), T('Breaker CB-B — bus B side of the diameter', '断路器CB-B — 串的B母线侧')][i], 'int');
    });
    [[n1, k1], [n2, k2]].forEach(function (q) {
      S.cyl(q[0], y, z, rt, top - y, op(SF6, 'int', M.steel, 'sub', { seg: 10 }));
      S.cyl(q[0], y + .6, z - .7, rt * .9, .9, op(SF6, 'int', M.steel, 'sub', { seg: 10 }));   /* disconnector / earthing module */
      if (q[1] === 'line') { S.cyl(q[0] + .9, y + 2.8, z, rt * 1.2, 1, op(SF6, 'int', M.steel, 'sub', { seg: 10 })); S.box(q[0] + .6, y + 3.9, z - .25, q[0] + 1.2, y + 4.3, z + .25, op(RED, 'int', M.steel)); }
    });
    return { n1: n1, n2: n2, y: top };
  }
  /* oil-filled transformer on a gravel oil pit: tank, radiators with fans, conservator, tap changer, marshalling box, bushings */
  function txUnit(S, x, z, L, W, H, o) {
    S.box(x - 1.4, 0, z - 1.4, x + L + 3.4, .25, z + W + 1.4, op(GRAV, 'site', M.gravel, 'sub', { fg: NOEDGE }));
    [[x - 1.7, z - 1.7, x + L + 3.7, z - 1.4], [x - 1.7, z + W + 1.4, x + L + 3.7, z + W + 1.7], [x - 1.7, z - 1.4, x - 1.4, z + W + 1.4], [x + L + 3.4, z - 1.4, x + L + 3.7, z + W + 1.4]].forEach(function (b) { S.box(b[0], 0, b[1], b[2], .45, b[3], op(CONC, 'site', M.conc, 'sub', { fg: NOEDGE })); });
    S.box(x - .2, .25, z + W * .2, x + L + .2, .45, z + W * .8, op(C.steel, 'site', M.steel));
    S.box(x, .45, z, x + L, .45 + H, z + W, op(C.ptx, 'site', M.steel));
    for (var i = 1; i < 5; i++) { S.box(x + i * L / 5 - .06, .45, z - .08, x + i * L / 5 + .06, .45 + H, z, op(C.ptx, 'site', M.steel, 'sub', { fg: NOEDGE })); S.box(x + i * L / 5 - .06, .45, z + W, x + i * L / 5 + .06, .45 + H, z + W + .08, op(C.ptx, 'site', M.steel, 'sub', { fg: NOEDGE })); }
    S.box(x + L + .25, .9, z + .3, x + L + 2.7, H, z + W - .3, op(C.txF, 'site', M.fins, 'sub', { mt: M.fins }));
    for (var f = 0; f < Math.max(2, Math.floor(W / 1.5)); f++) S.disc(x + L + 2.72, 1.5, z + .9 + f * (W - 1.8) / Math.max(1, Math.floor(W / 1.5) - 1), .42, 'x', op(C.fanD, 'site', 0, 'sub', { seg: 12 }));
    var cr = W > 5 ? .62 : .48, cy = .45 + H + 1.3, czc = z + W + cr * .4;   /* conservator on brackets along the rear edge */
    S.cylH('x', x + L * .18, x + L * .72, czc, cy, cr, op(C.ptx, 'site', M.steel, 'sub', { seg: 12 }));
    [.25, .62].forEach(function (f) { S.box(x + L * f - .08, .45 + H - .4, czc - .08, x + L * f + .08, cy - cr + .05, czc + .08, op(C.steel, 'site', M.steel)); });
    S.pipe([[x + L * .45, cy - cr, czc], [x + L * .45, .45 + H + .3, z + W - .4], [x + L * .45, .45 + H + .05, z + W - .9]], .06, op(C.steel, 'site', M.steel, 'sub', { seg: 6 }));   /* Buchholz relay pipe */
    S.box(x + L * .45 - .12, .45 + H + .2, z + W - .55, x + L * .45 + .12, .45 + H + .45, z + W - .25, op(DRV, 'site', M.steel));
    S.box(x + L * .28, .45, z - .7, x + L * .52, .45 + H * .82, z, op(C.ptx, 'site', M.steel));   /* on-load tap changer */
    S.box(x + L * .66, .6, z + W, x + L * .86, 2.3, z + W + .55, op(C.lv, 'site', 0, 'sub', { mz: M.cubicle }));   /* marshalling box */
    var bush = [];
    (o.hv || []).forEach(function (b) { var bx = x + b[0], bz = z + b[1]; S.cyl(bx, .45 + H, bz, b[3] || .2, b[2], op(b[4] || COMP, 'site', M.insul, 'sub', { seg: 10 })); if (b[2] > 3) ring(S, bx, .45 + H + b[2] - .2, bz, b[3] * 2.6); bush.push([bx, .45 + H + b[2], bz]); });
    tip(S, [x - 1.4, 0, z - 1.4, x + L + 3.4, .45 + H + 2, z + W + 1.4], o.tip);
    return bush;
  }
  function fireWall(S, x0, x1, z, h) { S.box(x0, 0, z - .15, x1, h, z + .15, op(FWALL, 'site', M.conc)); tip(S, [x0, 0, z - .4, x1, h, z + .4], T('Fire wall — stops a transformer fire spreading to the next unit', '防火墙 — 阻止变压器火灾蔓延至相邻设备')); }
  function smallTx(S, x, z, label) {
    S.box(x - .6, 0, z - .6, x + 2.8, .2, z + 2.4, op(GRAV, 'site', M.gravel, 'sub', { fg: NOEDGE }));
    S.box(x, .2, z, x + 1.6, 2, z + 1.8, op(C.ptx, 'site', M.steel)); S.box(x + 1.7, .4, z + .2, x + 2.3, 1.8, z + 1.6, op(C.txF, 'site', M.fins));
    for (var b = 0; b < 3; b++) S.cyl(x + .4 + b * .4, 2, z + .9, .06, .5, op(PORC, 'site', M.insul, 'sub', { seg: 6 }));
    tip(S, [x - .6, 0, z - .6, x + 2.8, 2.6, z + 2.4], label);
  }
  function smallHouse(S, x0, z0, w, d, h, c, label) { shell(S, x0, z0, x0 + w, z0 + d, h, { k: 'sub', c: c, tip: label }); }
  function pole(S, x, z, h, lamp) { S.cyl(x, 0, z, .12, h, op(C.steel, 'site', M.steel, 'sub', { seg: 6 })); if (lamp) S.box(x - .4, h, z - .2, x + .4, h + .25, z + .2, op(C.lamp, 'site', M.glow, 'sub', { fg: NOEDGE })); else S.box(x - .15, h - .5, z - .25, x + .15, h - .2, z + .25, op(C.cam, 'site', 0)); }

  /* ================================================================ build */
  function build(X) {
    var S = X.S, el = X.el, hv = X.hv || {}, m0 = X.m0, pl = X.pl, GR = X.GR, FC = X.FC, i;
    var kv = hv.kv || 20, gis = kv > 20, circ = hv.circ || 2, mvB = (hv.mv && hv.mv.boards) || 2;
    var gP = GR('pln'), gMV = GR('mvring'), gz0 = m0.z - pl.Dy + 2, gx1 = -16;
    var mvW = 11, mvL = cl(8 + 2.6 * mvB, 12, 46), mvx0, mvz0, kx0 = 0, kz0 = 0;
    var out = { kv: kv, gis: gis, circ: circ, detailed: true, stops: [], feeds: [], lines: [], txs: [] };
    if (!gis) {
      /* PLN switching substation (Gardu Hubung) beside the public road: PLN incoming load-break cubicles, the sealed metering
         cubicle and the outgoing breaker to the customer; battery box for the breaker trip; customer cable to the MV room */
      var nIn = Math.max(2, circ), gw = 6.2, gd = 2.4 + (nIn + 3) * .8;
      kx0 = gx1 - 16 - mvW; kz0 = gz0 + 2;
      shell(S, kx0, kz0, kx0 + gw, kz0 + gd, 3.8, { k: 'sub', t: C.subR, m: M.block, tip: T('PLN switching substation (Gardu Hubung) — PLN feeders in, revenue metering, outgoing breaker to the customer', 'PLN开闭所（Gardu Hubung）— PLN馈线进线、结算计量、至用户出线断路器') });
      louvres(S, kx0 - .02, kz0, kz0 + gd, .4, 2.8, -1, 'sub');
      S.box(kx0 + gw + .02, 2.9, kz0 + 1, kx0 + gw + .12, 3.5, kz0 + 3.6, op(C.brand2, 'ext', M.glow));   /* PLN sign */
      var cz = kz0 + 1.2, roles = [];
      for (i = 0; i < nIn; i++) roles.push(['in', T('Incoming cubicle ' + (i + 1) + ' — PLN 20 kV feeder, load-break switch and earthing switch', (i + 1) + '号进线柜 — PLN 20 kV馈线，负荷开关及接地开关')]);
      roles.push(['vt', T('VT & arrester cubicle — busbar voltage and surge protection', 'PT及避雷器柜 — 母线电压测量及过电压保护')]);
      roles.push(['met', T('Revenue metering cubicle — CT and VT feeding the sealed PLN kWh meter', '结算计量柜 — CT及PT接入加封的PLN电度表')]);
      roles.push(['out', T('Outgoing cubicle — vacuum breaker with overcurrent and earth-fault relay to the customer', '出线柜 — 带过流及接地保护的真空断路器，至用户')]);
      roles.forEach(function (r2, ix) {
        var zz = cz + ix * .8, col = r2[0] === 'met' ? rgb('#D9D2BF') : (r2[0] === 'out' ? rgb('#C3CBDA') : C.mv);
        cubicles(S, kx0 + 3.6, .12, zz, 1, -1, 2.1, 1.1, 'sub', col, .78);
        if (r2[0] === 'met') { S.box(kx0 + 3.56, 1.25, zz + .15, kx0 + 3.6, 1.7, zz + .62, op(rgb('#EDEFF3'), 'int', M.screen, 'sub', { fg: NOEDGE })); }
        tip(S, [kx0 + 3.5, 0, zz, kx0 + 4.8, 2.3, zz + .78], r2[1], 'int');
      });
      S.box(kx0 + .6, .12, kz0 + gd - 1.6, kx0 + 1.4, 1.3, kz0 + gd - .6, op(C.batt, 'int', M.batt));
      tip(S, [kx0 + .5, 0, kz0 + gd - 1.7, kx0 + 1.5, 1.4, kz0 + gd - .5], T('Trip battery & charger — keeps the breaker able to open on loss of supply', '跳闸蓄电池及充电器 — 失电时保证断路器可分闸'), 'int');
      S.anchor('sub', [kx0 + gw / 2, 3.8, kz0 + gd / 2], 0, 'site', 3);
      for (i = 0; i < nIn; i++) out.feeds.push(kz0 + 1.2 + i * .8 + .4);
      mvx0 = kx0 + 8; mvz0 = kz0;
      S.tag(gP, [kx0 + gw / 2, 4.8, kz0 + gd / 2], T('PLN 20 kV in → Gardu Hubung: metering → outgoing breaker', 'PLN 20 kV进 → 开闭所：计量 → 出线断路器'));
      S.flow(gP, [[kx0 + 4.2, 1.6, cz + .4], [kx0 + 4.2, 1.6, cz + (nIn + 2.5) * .8], [kx0 + 4.2, .3, cz + (nIn + 2.5) * .8], [kx0 + gw + .5, .3, cz + (nIn + 2.5) * .8], [mvx0 - .4, .3, kz0 + 4.2], [mvx0 + 1.8, 1.2, kz0 + 4.2]], .2, FC.hv, { L: 'site', k: 'sub' });
      out.kiosk = [kx0, kz0];
      out.stops.push(['grid', [kx0 + gw / 2, 1.6, kz0 + gd / 2], 22, .56, .62], ['breaker', [kx0 + 3.6, 1.2, kz0 + gd / 2], 8, -1.2, .4], ['meter', [kx0 + 3.6, 1.4, cz + (nIn + 1.4) * .8], 5, -1.3, .28]);
    } else {
      var K = kitOf(kv), D = hv.bays || {}, diam = D.diam || 0, oneHalf = diam > 0, dbl = /Double|双母线/.test(hv.scheme && hv.scheme[0]) || (!oneHalf && kv >= 150);
      var nLine = D.lineBays || circ, ibtN = hv.ibt ? (hv.ibt.total || 2) : 0, htN = hv.ht ? (hv.ht.total || ((hv.ht.n || 1) + (hv.ht.r || 0))) : 0, big = kv >= 275, ehv = kv >= 500;
      var gH = K.gantry, ph = K.ph, hW = K.hallW, hH = K.hallH, bayG = 3 * ph + 3, pitch = oneHalf ? (ehv ? 12 : 10) : K.bay + .9;
      var nPos = oneHalf ? diam : nLine + (ibtN || htN) + (dbl ? 1 : 0), gisL = oneHalf ? diam * pitch + 10 : Math.max(18, nPos * pitch + 9);
      /* widths west → east: gantry and line equipment, main GIS hall, interbus banks and 150 kV GIS, main transformers */
      var lineZone = ehv ? 30 : (big ? 24 : 18), ibtL = ehv ? 6.5 : 7.5, ibtW = ehv ? 4.2 : 5.2, ibtH = ehv ? 5.2 : 4.6;
      var htL = (hv.ht && hv.ht.mva > 100) ? 7.5 : 6.2, htW = (hv.ht && hv.ht.mva > 100) ? 4.6 : 3.8, htH = (hv.ht && hv.ht.mva > 100) ? 4.6 : 4;
      var wTot = 8 + lineZone + hW + 12 + (ibtN ? ibtL + 4 + 14 + 14 + 12 : 0) + htL + 4 + 10;
      var sx1 = gx1, sx0 = sx1 - wTot, sz0 = gz0, xg = sx0 + 8, gxa = xg + lineZone, hz0 = sz0 + 10;
      var unitsPer = ehv ? 3 : 1, nU = ibtN * unitsPer + (ehv && ibtN ? 1 : 0), ibtX = gxa + hW + 12, ibtPitch = ehv ? 10 : 13;
      var gis2x = ibtX + ibtL + 4 + 14, hW2 = 14, nPos2 = ibtN + htN + 1, gisL2 = Math.max(18, nPos2 * 2.7 + 9);
      var htX = ibtN ? gis2x + hW2 + 12 : gxa + hW + 12, htPitch = htW + 8;
      var lineZ0 = sz0 + 6, linesEnd = lineZ0 + nLine * bayG;
      var zEq = Math.max(hz0 + gisL, linesEnd, ibtN ? sz0 + 8 + nU * ibtPitch : 0, ibtN ? hz0 + gisL2 : 0, sz0 + 8 + htN * htPitch);
      var cbz = zEq + 12, cbL = big ? 36 : 24, cbW = big ? 16 : 12, cbStorey = big ? 2 : 1, sz1 = cbz + cbW + 22;
      /* yard: gravel, inner fence, internal roads */
      S.box(sx0, 0, sz0, sx1, .05, sz1, op(C.yard, 'site', M.gravel, 'sub', { s: 1, fg: NOEDGE }));
      var so = op(C.mesh, 'site', M.mesh, 'sub', { a: .5, fg: NOEDGE });
      S.box(sx0, 0, sz0, sx1, 2.4, sz0 + .05, so); S.box(sx0, 0, sz1 - .05, sx1 - 12, 2.4, sz1, so); S.box(sx0, 0, sz0, sx0 + .05, 2.4, sz1, so); S.box(sx1 - .05, 0, sz0, sx1, 2.4, sz1, so);
      S.box(sx1 - 12, 0, sz1 - .1, sx1 - 4, 2.2, sz1, op(C.steel, 'site', M.steel, 'sub', { a: .8 }));   /* sliding gate */
      tip(S, [sx0, 0, sz0, sx1, 2.4, sz1], T('Substation yard — gravel surface over the earthing grid, inner fence, delivery roads', '变电站区 — 接地网上方铺设卵石，内围栏，运输道路'));
      S.box(sx0 + 4, .05, sz1 - 9, sx1 - 2, .09, sz1 - 4, op(C.road, 'site', M.asphalt, 'sub', { s: 1, fg: NOEDGE }));
      S.box(htX - 5, .05, sz0 + 3, htX - 1, .09, sz1 - 9, op(C.road, 'site', M.asphalt, 'sub', { s: 1, fg: NOEDGE }));
      if (ibtN) S.box(ibtX - 5, .05, sz0 + 3, ibtX - 1, .09, sz1 - 9, op(C.road, 'site', M.asphalt, 'sub', { s: 1, fg: NOEDGE }));
      /* line entries: gantry bays, line traps on the CVTs, arresters, SF6/air bushings, gas-insulated links into the hall */
      var gz = []; for (i = 0; i <= nLine; i++) gz.push(lineZ0 + i * bayG);
      gantry(S, xg, gz, gH);
      var xC = xg + (ehv ? 6 : 4), xA = xg + (ehv ? 11 : 7.5), xB = xg + (ehv ? 17 : 11.5), sup = ehv ? 3.2 : (big ? 2.8 : 2.4), gilY = ehv ? 5 : (big ? 4.4 : 3.8);
      for (var ln = 0; ln < nLine; ln++) {
        var zl = lineZ0 + (ln + .5) * bayG, att = [], ent = [];
        for (var p = 0; p < 3; p++) {
          var zp = zl + (p - 1) * ph;
          S.pipe([[xg - .5, gH - .9, zp], [xg - 2.6, gH - 1.2, zp]], ehv ? .14 : .1, op(PORC, 'site', M.insul, 'sub', { seg: 6 }));   /* strain insulator string */
          att.push([xg - 2.6, gH - 1.2, zp]);
          var c1 = cvt(S, xC, zp, K.cvt, kv, sup, K.lt && p !== 1), a1 = arrester(S, xA, zp, K.sa, kv, sup), b1 = bushing(S, xB, zp, ehv ? 6.4 : (big ? 4.4 : 3), kv);
          S.pipe([[xg, gH - 1.2, zp], [c1[0], c1[1] + .2, zp], [a1[0], a1[1] + .1, zp], [b1[0], b1[1], zp]], ehv ? .05 : .035, op(C.wire, 'site', 0, 'sub', { seg: 4, fg: NOEDGE }));
          ent.push(b1);
        }
        tip(S, [xC - .9, 0, zl - ph - .9, xC + .9, sup + K.cvt + 1.8, zl + ph + .9], K.lt ? T('CVTs with line traps — voltage for protection and metering; the CVT couples the carrier signal, the trap keeps it on the line', '带阻波器的CVT — 为保护及计量提供电压；CVT耦合载波信号，阻波器将其限制在线路上') : T('Capacitor voltage transformers — line voltage for protection, synchronising and metering', '电容式电压互感器 — 为保护、同期及计量提供线路电压'));
        tip(S, [xA - .7, 0, zl - ph - .7, xA + .7, sup + K.sa + .4, zl + ph + .7], T('Surge arresters — divert lightning and switching surges to earth', '避雷器 — 将雷电及操作过电压泄放入地'));
        tip(S, [xB - .8, 0, zl - ph - .8, xB + .8, 1.6 + (ehv ? 6.4 : 3) + .4, zl + ph + .8], T('SF6/air bushings — the overhead line enters the gas-insulated link to the GIS', 'SF6/空气套管 — 架空线进入通往GIS的气体绝缘线路'));
        out.lines.push({ z: zl, att: att, ent: ent });
      }
      out.gantry = [xg, gz[0], gz[gz.length - 1]];
      /* main GIS hall */
      gisHall(S, gxa, hz0, hW, gisL, hH, kv, true);
      var xb = gxa + hW / 2, take = [];   /* take-off points: {x, y, z, side, role} */
      if (oneHalf) {
        var rb = ehv ? .5 : .4;
        [gxa + 1.6, gxa + hW - 1.6].forEach(function (x, bi) { S.cylH('z', hz0 + 2, hz0 + gisL - 2, x, 3.3, rb, op(SF6, 'int', M.steel, 'sub', { seg: 14 })); tip(S, [x - .8, 2.4, hz0 + 2, x + .8, 4.2, hz0 + gisL - 2], bi ? T('Bus B — the second main busbar of the breaker-and-a-half arrangement', 'B母线 — 一个半断路器接线的第二条主母线') : T('Bus A — main busbar; a fault here is cleared without losing any circuit', 'A母线 — 主母线；母线故障切除时不会失去任何回路'), 'int'); });
        /* lines take the west take-off of each diameter, transformers the east one; extra circuits fill the remaining slots */
        var r1 = [], r2 = [], Lc = nLine, Tc = ibtN || htN, d2;
        for (d2 = 0; d2 < diam; d2++) { r1[d2] = 'spare'; r2[d2] = 'spare'; }
        for (d2 = 0; d2 < diam && Lc > 0; d2++, Lc--) r1[d2] = 'line';
        for (d2 = 0; d2 < diam && Tc > 0; d2++) if (r2[d2] === 'spare') { r2[d2] = 'tx'; Tc--; }
        for (d2 = diam - 1; d2 >= 0 && Lc > 0; d2--) if (r2[d2] === 'spare') { r2[d2] = 'line'; Lc--; }
        for (d2 = diam - 1; d2 >= 0 && Tc > 0; d2--) if (r1[d2] === 'spare') { r1[d2] = 'tx'; Tc--; }
        for (d2 = 0; d2 < diam; d2++) {
          var zd = hz0 + 6 + d2 * pitch, dd = diameter(S, gxa, hW, zd, kv, r1[d2], r2[d2], gilY);
          take.push({ x: dd.n1, y: dd.y, z: zd, role: r1[d2] }, { x: dd.n2, y: dd.y, z: zd, role: r2[d2] });
        }
      } else {
        var nb = dbl ? 2 : 1;
        for (var bb = 0; bb < nb; bb++) S.cylH('z', hz0 + 2, hz0 + gisL - 2, xb, 2.6 + bb, kv >= 150 ? .3 : .24, op(SF6, 'int', M.steel, 'sub', { seg: 12 }));
        tip(S, [xb - .6, 2, hz0 + 2, xb + .6, 2.6 + nb, hz0 + gisL - 2], dbl ? T('Double busbar — each circuit can run on bus 1 or bus 2', '双母线 — 各回路可运行于I母或II母') : T('Single busbar — all bays meet on one bus', '单母线 — 所有间隔汇集于一条母线'), 'int');
        var zz2 = hz0 + 5;
        for (i = 0; i < nLine; i++, zz2 += pitch) { gisBay(S, xb, zz2, -1, kv, nb, 'line'); take.push({ x: xb - 5.6, y: 1.5, z: zz2, role: 'line' }); }
        if (dbl) { gisBay(S, xb, zz2, 1, kv, nb, 'coupler'); zz2 += pitch; }
        for (i = 0; i < (ibtN || htN); i++, zz2 += pitch) { gisBay(S, xb, zz2, 1, kv, nb, 'tx'); take.push({ x: xb + 5.6, y: 1.5, z: zz2, role: 'tx' }); }
      }
      S.anchor('sub', [gxa + hW / 2, hH, hz0 + gisL / 2], 0, 'site', 3);
      /* gas-insulated links: line take-offs → west wall → bushings; transformer take-offs → east wall */
      var lineTakes = take.filter(function (q) { return q.role === 'line'; }), txTakes = take.filter(function (q) { return q.role === 'tx'; });
      out.lines.forEach(function (L2, ix) {
        var tk = lineTakes[ix] || lineTakes[lineTakes.length - 1]; if (!tk) return;
        var xw = gxa - 3 - ix * .9, route = [[xB + 1, gilY, L2.z], [xw, gilY, L2.z]];
        if (Math.abs(L2.z - tk.z) > .05) route.push([xw, gilY, tk.z]);
        route.push([gxa - .6, gilY, tk.z]);
        if (Math.abs(tk.y - gilY) > .05) route.push([gxa - .6, tk.y, tk.z]);
        route.push([tk.x, tk.y, tk.z]);
        S.pipe(route, ehv ? .34 : .26, op(SF6, 'site', M.steel, 'sub', { seg: 10 }));
        L2.ent.forEach(function (b3) { S.pipe([[b3[0], 1.6, b3[2]], [b3[0] + .6, gilY, b3[2]], [xB + 1, gilY, b3[2]]].concat(Math.abs(b3[2] - L2.z) > .05 ? [[xB + 1, gilY, L2.z]] : []), ehv ? .24 : .18, op(SF6, 'site', M.steel, 'sub', { seg: 8 })); });
        for (var s2 = 1; s2 < 3; s2++) { var sx = route[0][0] + (route[1][0] - route[0][0]) * s2 / 3; S.box(sx - .25, 0, L2.z - .25, sx + .25, gilY - (ehv ? .34 : .26), L2.z + .25, op(CONC, 'site', M.conc)); }
        L2.path = [L2.ent[1], [L2.ent[1][0] + .6, gilY, L2.z]].concat(route);
        if (!ix) tip(S, [Math.min(xw, xB) - .5, 0, Math.min(L2.z, tk.z) - .5, gxa, gilY + .5, Math.max(L2.z, tk.z) + .5], T('Gas-insulated line (GIL) — SF6-filled tube carrying the circuit from the bushings into the GIS hall', '气体绝缘线路（GIL）— 充SF6管道，将回路由套管引入GIS室'));
      });
      /* transformers: interbus banks (single-phase units with a spare at 500 kV) → 150 kV GIS → main transformers; or main transformers directly */
      var stopT = null, stopI = null, stopB = null;
      function bankFeed(tk, bx, bz, hv1) {
        if (!tk) return;
        var pts = [[tk.x, tk.y, tk.z], [gxa + hW + .6, tk.y, tk.z]];
        if (Math.abs(tk.y - gilY) > .05) pts.push([gxa + hW + .6, gilY, tk.z]);
        pts.push([gxa + hW + 4, gilY, tk.z]); if (Math.abs(bz - tk.z) > .05) pts.push([gxa + hW + 4, gilY, bz]);
        pts.push([bx, gilY, bz], [bx, hv1, bz]);
        S.pipe(pts.slice(0, pts.length - 1), ehv ? .32 : .26, op(SF6, 'site', M.steel, 'sub', { seg: 10 })); S.flow(gP, pts, .3, FC.hv, { L: 'site', k: 'sub' }); return pts;
      }
      if (ibtN) {
        for (var u = 0; u < nU; u++) {
          var uz = sz0 + 8 + u * ibtPitch, spare = ehv && u === nU - 1, bank = Math.floor(u / unitsPer), ph1 = u % unitsPer;
          var hvH = ehv ? 6.5 : 4.4, bus2 = txUnit(S, ibtX, uz, ibtL, ibtW, ibtH, { hv: [[1.2, ibtW / 2, hvH, .34], [ibtL * .55, ibtW / 2, 2.6, .22], [ibtL - 1, ibtW / 2, 1.2, .14, PORC]],
            tip: spare ? T('Spare single-phase unit — replaces a failed phase within days instead of months', '备用单相变压器 — 故障时数日内替换，而非数月') : (ehv ? T('Interbus bank ' + (bank + 1) + ', phase ' + 'RST'.charAt(ph1) + ' — single-phase ' + kv + '/150 kV unit; HV bushing on the left, 150 kV and tertiary on the right', (bank + 1) + '号联络变压器组' + 'RST'.charAt(ph1) + '相 — 单相' + kv + '/150 kV变压器；左侧高压套管，右侧150 kV及第三绕组套管') : T('Interbus transformer ' + (bank + 1) + ' — ' + kv + '/150 kV', (bank + 1) + '号联络变压器 — ' + kv + '/150 kV')) });
          if (u < nU - 1) fireWall(S, ibtX - 1.7, ibtX + ibtL + 3.7, uz + ibtW + (ibtPitch - ibtW) / 2, ibtH + (ehv ? 4 : 2.5));
          arrester(S, ibtX - 1, uz + ibtW / 2 - 1.2, K.sa * .8, kv, 1.4);
          if (!spare && ph1 === 1) {
            bankFeed(txTakes[bank], bus2[0][0], bus2[0][2], bus2[0][1]);
            var o150 = [[bus2[1][0], bus2[1][1], bus2[1][2]], [ibtX + ibtL + 1, bus2[1][1], uz + ibtW / 2], [ibtX + ibtL + 1, .3, uz + ibtW / 2], [gis2x - 1, .3, uz + ibtW / 2], [gis2x - 1, .3, hz0 + 5 + bank * 2.7], [gis2x + 2, 1.5, hz0 + 5 + bank * 2.7]];
            S.flow(gP, o150, .26, FC.hv, { L: 'site', k: 'cable' });
            if (!bank) { S.tag(gP, [bus2[0][0], bus2[0][1] + 1.5, bus2[0][2]], T(kv + ' kV IN → interbus bank → 150 kV OUT', kv + ' kV输入 → 联络变压器组 → 150 kV输出')); stopI = [ibtX + ibtL / 2, 3, uz], stopB = [ibtX + ibtL / 2, 2, uz + ibtW + (ibtPitch - ibtW) / 2]; }
          }
        }
        S.box(ibtX + ibtL + 4.5, 0, sz0 + 6, ibtX + ibtL + 7.5, .8, sz0 + 9, op(rgb('#5E6676'), 'site', M.steel));
        tip(S, [ibtX + ibtL + 4.5, 0, sz0 + 6, ibtX + ibtL + 7.5, .8, sz0 + 9], T('Oil tank — collects spilled oil drained from every oil pit', '事故油罐 — 收集各油坑排出的泄漏油'));
        /* 150 kV GIS for the campus transformers */
        gisHall(S, gis2x, hz0, hW2, gisL2, 9, 150, true);
        var xb2 = gis2x + hW2 / 2;
        for (var b4 = 0; b4 < 2; b4++) S.cylH('z', hz0 + 2, hz0 + gisL2 - 2, xb2, 2.6 + b4, .28, op(SF6, 'int', M.steel, 'sub', { seg: 12 }));
        var z5 = hz0 + 5;
        for (i = 0; i < ibtN; i++, z5 += 2.7) gisBay(S, xb2, z5, -1, 150, 2, 'tx');
        gisBay(S, xb2, z5, 1, 150, 2, 'coupler'); z5 += 2.7;
        var take2 = []; for (i = 0; i < htN; i++, z5 += 2.7) { gisBay(S, xb2, z5, 1, 150, 2, 'tx'); take2.push({ x: xb2 + 5.6, y: 1.5, z: z5 }); }
        txTakes = take2;
      }
      for (var h3 = 0; h3 < htN; h3++) {
        var tz = sz0 + 8 + h3 * htPitch, hvB = kv >= 150 || ibtN ? 2.8 : 2.1;
        var bu = txUnit(S, htX, tz, htL, htW, htH, { hv: [[1, htW * .25, hvB, .17], [1, htW * .5, hvB, .17], [1, htW * .75, hvB, .17], [htL - .8, htW * .3, 1, .1, PORC], [htL - .8, htW * .5, 1, .1, PORC], [htL - .8, htW * .7, 1, .1, PORC]],
          tip: T('Main transformer ' + (h3 + 1) + ' — ' + ((hv.ht && hv.ht.ratio) || '150/20 kV') + ' ' + ((hv.ht && hv.ht.mva) || '') + ' MVA, on-load tap changer, ONAN/ONAF cooling', (h3 + 1) + '号主变 — ' + ((hv.ht && hv.ht.ratio) || '150/20 kV') + ' ' + ((hv.ht && hv.ht.mva) || '') + ' MVA，有载调压，ONAN/ONAF冷却') });
        if (h3 < htN - 1) fireWall(S, htX - 1.7, htX + htL + 3.7, tz + htW + (htPitch - htW) / 2, htH + 2.2);
        S.box(htX + htL + 4, 0, tz + .2, htX + htL + 5.4, 1.8, tz + 1.4, op(C.lv, 'site', M.grille));
        tip(S, [htX + htL + 4, 0, tz + .2, htX + htL + 5.4, 1.8, tz + 1.4], T('Neutral earthing resistor (NGR) — limits 20 kV earth-fault current', '中性点接地电阻（NGR）— 限制20 kV接地故障电流'));
        var tk2 = txTakes[h3];
        if (tk2) {
          var yd = Math.max(4.6, tk2.y), pts2 = [[tk2.x, tk2.y, tk2.z]];
          if (yd - tk2.y > .05) pts2.push([tk2.x + .6, yd, tk2.z]);
          pts2.push([htX - 2, yd, tk2.z]); if (Math.abs(tz + htW / 2 - tk2.z) > .05) pts2.push([htX - 2, yd, tz + htW / 2]);
          pts2.push([bu[1][0], yd, bu[1][2]], [bu[1][0], bu[1][1], bu[1][2]]);
          S.pipe(pts2.slice(0, pts2.length - 1), .24, op(SF6, 'site', M.steel, 'sub', { seg: 10 })); S.flow(gP, pts2, .26, FC.hv, { L: 'site', k: 'sub' });
        }
        out.txs.push([htX + htL / 2, htH + .6, tz + htW / 2, false, bu[4]]);
        if (!h3) { stopT = [htX + htL / 2, 2.5, tz + htW / 2]; S.tag(gP, [htX + htL / 2, htH + 3.4, tz + htW / 2], T((ibtN ? 150 : kv) + ' kV IN → 20 kV OUT', (ibtN ? 150 : kv) + ' kV输入 → 20 kV输出')); }
      }
      out.hallKV = kv; out.gxa = gxa; out.gisL = gisL; out.sx0 = sx0; out.sz0 = sz0; out.sx1 = sx1; out.sz1 = sz1;
      S.tag(gP, [gxa + hW / 2, hH + 1.5, hz0 + gisL / 2], oneHalf ? T('GIS ' + kv + ' kV: ' + diam + ' breaker-and-a-half diameters between bus A and bus B', 'GIS ' + kv + ' kV：A、B母线间' + diam + '个一个半断路器串') : T('GIS ' + kv + ' kV: ' + (dbl ? 'double busbar' : 'single busbar') + ', ' + nPos + ' bays', 'GIS ' + kv + ' kV：' + (dbl ? '双母线' : '单母线') + '，' + nPos + '个间隔'));
      /* control building: relay & control, AC/DC, batteries, telecom, 20 kV station service */
      var cbx = gxa, h1 = 4.2, cbH = cbStorey * h1;
      shell(S, cbx, cbz, cbx + cbL, cbz + cbW, cbH, { k: 'sub', tip: T('Control building — relay & control room, AC/DC room, batteries, telecom room' + (big ? ', 20 kV room' : ''), '控制楼 — 继电保护及控制室、交直流室、蓄电池、通信室' + (big ? '、20 kV室' : '')) });
      for (var wz = cbx + 2; wz + 2.4 < cbx + cbL; wz += 3.6) for (var st = 0; st < cbStorey; st++) S.box(wz, st * h1 + 1.2, cbz + cbW + .02, wz + 2.2, st * h1 + 2.8, cbz + cbW + .12, op(C.glass, 'ext', M.glass));
      var yR = cbStorey > 1 ? h1 : 0;
      if (cbStorey > 1) { S.box(cbx + .25, h1 - .25, cbz + .25, cbx + cbL - .25, h1, cbz + cbW - .25, op(C.slab, 'int', M.conc, 'sub', { a: .45 })); }
      var part2 = function (x) { S.box(x - .1, yR, cbz + .25, x + .1, yR + 3.4, cbz + cbW - .25, op(C.partW, 'int', M.wall, 'sub', { a: .5 })); };
      var rx1 = cbx + cbL * .5, rx2 = cbx + cbL * .72, rx3 = cbx + cbL * .86; part2(rx1); part2(rx2); part2(rx3);
      var rows = big ? 3 : 2, perRow = Math.max(4, Math.floor((rx1 - cbx - 2.5) / .8));
      for (var rr = 0; rr < rows; rr++) { var zr = cbz + 2 + rr * ((cbW - 4) / rows); S.box(cbx + 1.4, yR + .12, zr, rx1 - 1, yR + 2.3, zr + .6, op(C.lv, 'int', M.plain, 'sub', { mz: M.cubicle, mn: M.cubicle })); for (var q2 = 0; q2 < perRow; q2 += 2) S.box(cbx + 1.6 + q2 * .8, yR + 1.5, zr + .6, cbx + 2.1 + q2 * .8, yR + 1.8, zr + .62, op(C.screen, 'int', M.screen, 'sub', { fg: NOEDGE })); }
      S.box(cbx + 2, yR + .12, cbz + cbW - 2.2, cbx + 6, yR + .85, cbz + cbW - 1.4, op(C.desk, 'int', 0)); for (q2 = 0; q2 < 3; q2++) S.box(cbx + 2.4 + q2 * 1.2, yR + .85, cbz + cbW - 2, cbx + 3.3 + q2 * 1.2, yR + 1.45, cbz + cbW - 1.95, op(C.noc, 'int', M.screen, 'sub', { fg: NOEDGE }));
      tip(S, [cbx, yR, cbz, rx1, yR + 3.4, cbz + cbW], T('Relay & control room — protection panels per bay (line differential, distance, breaker failure, busbar, transformer), bay controllers, operator HMI', '继电保护及控制室 — 各间隔保护屏（线路差动、距离、失灵、母线、主变）、间隔控制器、操作员人机界面'), 'int');
      for (q2 = 0; q2 < 4; q2++) S.box(rx1 + .6 + (q2 % 2) * 1.6, yR + .12, cbz + 1.2 + Math.floor(q2 / 2) * 3, rx1 + 1.4 + (q2 % 2) * 1.6, yR + 2.1, cbz + 2.8 + Math.floor(q2 / 2) * 3, op(C.lv, 'int', 0, 'sub', { me: M.cubicle }));
      S.box(rx1 + .6, yR + .12, cbz + cbW - 3.4, rx2 - .6, yR + 1.6, cbz + cbW - 1.2, op(C.batt, 'int', M.batt));
      tip(S, [rx1, yR, cbz, rx2, yR + 3.4, cbz + cbW], T('AC/DC room — 110 V and 48 V chargers and DC boards (A and B), 400/230 V boards, UPS; battery racks for 8 hours', '交直流室 — 110 V及48 V充电机和直流屏（A、B）、400/230 V配电盘、UPS；8小时蓄电池组'), 'int');
      for (q2 = 0; q2 < 4; q2++) S.box(rx2 + .5 + q2 * .9, yR + .12, cbz + 1.5, rx2 + 1.1 + q2 * .9, yR + 2.1, cbz + 2.5, op(C.rack, 'int', M.rack));
      tip(S, [rx2, yR, cbz, rx3, yR + 3.4, cbz + cbW], T('Telecom room — fibre patch panel, SDH multiplexers, teleprotection, carrier terminals, routers to PLN dispatch', '通信室 — 光纤配线架、SDH复用设备、远方保护装置、载波机、至PLN调度路由器'), 'int');
      cubicles(S, rx3 + .5, .12, cbz + 1.5, Math.max(4, Math.floor((cbW - 3) / .8)), 1, 2.1, 1.1, 'sub', C.mv);
      tip(S, [rx3, 0, cbz, cbx + cbL, 3.4, cbz + cbW], T('20 kV station-service room — incomer, VT cubicle and breakers feeding the station transformers', '20 kV站用电室 — 进线柜、PT柜及向站用变供电的断路器'), 'int');
      S.flow(GR('mon'), [[cbx + 4, yR + 2.6, cbz + cbW / 2], [gxa - 2, yR + 2.6 > 3 ? 3 : 2.6, cbz - 2], [gxa + hW / 2, .4, hz0 + gisL]], .08, FC.sig || FC.hv, { L: 'site', k: 'sub' });
      /* station service, standby diesel, pump house and water tank, guard post, hazardous-waste store, lighting, CCTV */
      var ax = cbx + cbL + 6, az = cbz + 1;
      smallTx(S, ax, az, T('Station transformer 1 — 20/0.4 kV for the substation auxiliaries', '1号站用变 — 20/0.4 kV站用电'));
      smallTx(S, ax, az + 4.5, T('Station transformer 2 — the second independent auxiliary supply', '2号站用变 — 第二路独立站用电源'));
      smallHouse(S, ax + 5.5, az, 7, 6, 3.6, rgb('#E6E1D3'), T('Diesel generator house — backs the essential 400/230 V section through a transfer switch', '柴油发电机房 — 经切换开关为400/230 V重要负荷段备用'));
      if (EQ.genset) EQ.genset(S, ax + 6.6, az + 1.6, ax + 11.4, az + 4.4, 2.2, {});
      S.cyl(ax + 11.5, 3.6, az + 1, .18, 2.6, op(C.stack || C.steel, 'site', M.steel, 'sub', { seg: 8 }));
      var px0 = sx0 + 10, pz0 = cbz;
      S.cyl(px0 + 5, 0, pz0 + 5, 4.2, 5.4, op(TANKW, 'site', M.tank, 'sub', { seg: 24 }));
      tip(S, [px0 + .8, 0, pz0 + .8, px0 + 9.2, 5.4, pz0 + 9.2], T('Water tank — fire-fighting and service water', '水池 — 消防及生活用水'));
      smallHouse(S, px0 + 11, pz0 + 1, 6, 5, 3.4, rgb('#E8E2D6'), T('Pump house — fire and service water pumps', '水泵房 — 消防及生活水泵'));
      smallHouse(S, sx0 + 4, sz1 - 18, 5, 4, 3, WASTE, T('Hazardous-waste store — used oil, batteries and SF6 cylinders kept until licensed disposal', '危废库 — 废油、废电池及SF6气瓶在合规处置前存放'));
      smallHouse(S, sx1 - 10, sz1 - 16, 4, 4, 3, C.guard, T('Guard post — gate control and visitor log', '门卫室 — 大门管理及访客登记'));
      for (var lp = sx0 + 12; lp < sx1 - 6; lp += 34) { pole(S, lp, sz0 + 2.5, 10, true); pole(S, lp, sz1 - 2.5, 10, true); }
      [[sx0 + 2, sz0 + 2], [sx1 - 2, sz0 + 2], [sx0 + 2, sz1 - 2], [sx1 - 2, sz1 - 2]].forEach(function (q) { pole(S, q[0], q[1], 6, false); });
      if (!ehv) [[sx0 + 4, sz0 + 4], [sx1 - 4, sz0 + 4], [sx0 + 4, zEq], [sx1 - 4, zEq]].forEach(function (q) { S.cyl(q[0], 0, q[1], .22, gH + 9, op(C.steel, 'site', M.steel, 'sub', { seg: 8 })); S.cone(q[0], gH + 9, q[1], .12, 2.4, op(C.steel, 'site', 0)); });
      tip(S, [sx0, 0, sz1 - 4, sx0 + 12, 3, sz1], T('Earthing grid — buried copper mesh with rods and test pits keeps step and touch voltages safe (IEEE 80)', '接地网 — 埋地铜网及接地极、测试井，保证跨步及接触电压安全（IEEE 80）'));
      mvx0 = sx0 + 2; mvz0 = sz1 + 6;
      /* camera stops */
      var zl0 = out.lines[0] ? out.lines[0].z : lineZ0 + bayG / 2;
      out.stops.push(['grid', [xg + 8, gH * .45, zl0], Math.max(42, gH * 2.4), .95, .42]);
      out.stops.push(['gis', [gxa + hW / 2, 2.4, hz0 + pitch * 1.5 + 3], oneHalf ? 26 : 17, 2.5, .5]);
      if (oneHalf) out.stops.push(['diameter', [gxa + hW / 2, 2.2, hz0 + 6], 20, 2.8, .62]);
      if (stopI) out.stops.push(['interbus', stopI, 34, .72, .4]);
      if (stopT) out.stops.push(['primary', stopT, 24, .7, .42]);
      if (stopB || stopT) out.stops.push(['bund', stopB || [stopT[0], 1.5, stopT[2] + htPitch / 2], 18, .9, .5]);
      out.stops.push(['relay', [cbx + cbL * .3, yR + 1.4, cbz + cbW / 2], 20, .7, .78]);
      out.stops.push(['auxiliary', [ax + 6, 1.8, az + 4], 24, .8, .52]);
      out.stops.push(['earthing', [sx0 + 30, 0, sz1 - 20], 70, .55, .58]);
      out.txs.forEach(function (q) { q.length = 4; });
    }
    /* customer MV switchroom: section A and section B facing each other across the aisle, cable trench below */
    shell(S, mvx0, mvz0, mvx0 + mvW, mvz0 + mvL, 5, { k: 'mvsg', t: C.subR, tip: T('Customer 20 kV switchroom — sections A | B, incomers, bus couplers and feeders to every building', '用户20 kV开关室 — A|B段、进线、母联及至各楼栋馈线') });
    louvres(S, mvx0 + mvW + .02, mvz0, mvz0 + mvL, 2.4, 4.2, 1, 'mvsg');
    var nCub = Math.max(5, Math.floor((mvL - 2) / .8));
    cubicles(S, mvx0 + 1, .12, mvz0 + 1, nCub, 1, 2.3, 1.6, 'mvsg'); cubicles(S, mvx0 + mvW - 2.6, .12, mvz0 + 1, nCub, -1, 2.3, 1.6, 'mvsg');
    S.box(mvx0 + 3, .02, mvz0 + .6, mvx0 + mvW - 3, .14, mvz0 + mvL - .6, { c: rgb('#5A6070'), L: 'int', k: 'mvsg', m: M.grille, s: 1 });
    S.anchor('mvsg', [mvx0 + mvW / 2, 5, mvz0 + mvL / 2], 0, 'site', 3);
    S.tag(gMV, [mvx0 + mvW / 2, 6, mvz0 + mvL / 2], T('MV switchroom: 20 kV sections A | B', '中压开关室：20 kV A|B段'));
    if (gis) out.txs.forEach(function (q) { S.flow(gMV, [[q[0] + 2, q[1] - 1, q[2]], [q[0] + 2, .35, q[2]], [q[0] + 2, .35, mvz0 - 2], [mvx0 + mvW / 2, .35, mvz0 - 2], [mvx0 + mvW / 2, .8, mvz0 + 1]], .18, FC.mv, { L: 'site', k: 'cable' }); });
    /* buried 20 kV routes from the switchroom to every transformer yard */
    X.cableTo.forEach(function (q, ix) {
      var sx = mvx0 + mvW, sz = mvz0 + 2 + (ix % 14) * .9, ex = q[0], ez = q[1];
      S.box(sx, 0, sz - .45, ex + .45, .06, sz + .45, { c: C.pave, L: 'site', k: 'cable', m: M.pave, pick: 1, s: 1, fg: NOEDGE });
      S.box(ex - .45, 0, Math.min(sz, ez), ex + .45, .06, Math.max(sz, ez), { c: C.pave, L: 'site', k: 'cable', m: M.pave, pick: 1, s: 1, fg: NOEDGE });
      S.flow(gMV, [[mvx0 + mvW - 2, 1.2, sz], [sx, .3, sz], [ex, .3, sz], [ex, .3, ez]], .22, FC.mv, { L: 'site', k: 'cable' });
      S.tag(gMV, [ex, 1.4, ez - 1], T('20 kV in → building ' + (ix + 1) + ' transformers', '20 kV进 → ' + (ix + 1) + '号楼变压器'));
      if (!ix) { S.anchor('cable', [(sx + ex) / 2, .1, sz], 0, 'site', 0); S.tag(gMV, [sx + 3, 1.4, sz], T('20 kV feeders out', '20 kV馈线出')); }
    });
    /* BESS: battery containers, power conversion skids, connection to the MV switchroom */
    var bzz0 = mvz0 + mvL + 4;
    if (el.bess && el.bess.containers) {
      var gB = GR('bess'), bp = [];
      for (i = 0; i < el.bess.containers; i++) { var bxx = mvx0 - 4 + (i % 3) * 13.4, bzz = bzz0 + Math.floor(i / 3) * 6.4; EQ.bess(S, bxx, bzz, {}); S.box(bxx, 0, bzz + 2.9, bxx + 3, 2.2, bzz + 4.4, { c: C.lv, k: 'bess', mz: M.grille, pick: 1 }); bp.push([bxx + 1.5, 1.2, bzz + 3.6]); }
      S.anchor('bess', [mvx0 + 2, 2.9, bzz0 + 1.2], 0, 'site', 2); S.count('bess', el.bess.containers);
      bp.slice(0, 6).forEach(function (q) { S.flow(gB, [[q[0], q[1], q[2]], [q[0], .3, q[2] + 1.4], [mvx0 + mvW / 2, .3, q[2] + 1.4], [mvx0 + mvW / 2, .3, mvz0 + mvL + .5], [mvx0 + mvW / 2, 1.5, mvz0 + mvL - .6]], .15, FC.batt, { L: 'site', k: 'bess' }); });
      S.tag(gB, [bp[0][0], 3.6, bp[0][2]], T('BESS ⇄ 20 kV: absorbs GPU load swings, shaves peaks', '储能⇄20 kV：吸收GPU负荷波动、削峰'));
    }
    out.kx0 = kx0; out.kz0 = kz0; out.mvx0 = mvx0; out.mvz0 = mvz0; out.mvW = mvW; out.mvL = mvL;
    if (!out.gantry) out.gantry = null;
    return out;
  }

  /* ================================================================ PLN lines into the GIS substation: double-circuit towers, bundled conductors, OPGW */
  function incoming(X) {
    var S = X.S, sub = X.sub, GR = X.GR, FC = X.FC, gP = GR('pln'), kv = sub.kv, K = kitOf(kv), lines = sub.lines || [];
    if (!lines.length) return false;
    var th = K.tower, w0 = Math.max(5.5, K.ph * 1.55), nb = K.cond, sep = kv >= 500 ? .45 : .4, routes = Math.ceil(lines.length / 2);
    for (var r = 0; r < routes; r++) {
      var la = lines[2 * r], lb = lines[2 * r + 1] || null, zt = lb ? (la.z + lb.z) / 2 : la.z;
      var xs = [sub.sx0 - 34, sub.sx0 - 124, sub.sx0 - 214], tw = xs.map(function (x) { return EQ.pylon(S, x, zt, th, w0, { k: 'sub' }); });
      [la, lb].forEach(function (L2, side) {
        if (!L2) return;
        for (var p = 0; p < 3; p++) {
          var idx = (2 - p) * 2 + (side ? 1 : 0), a0 = tw[2][idx], a1 = tw[1][idx], a2 = tw[0][idx], gpt = L2.att[p], flowPts = null;
          for (var c = 0; c < nb; c++) {
            var oy = nb > 1 ? ((c & 1) ? sep : -sep) * (nb > 2 ? 1 : 1) : 0, oz = nb > 2 ? (c < 2 ? -sep : sep) : 0;
            if (nb === 2) { oy = 0; oz = c ? sep : -sep; }
            var off = function (q) { return [q[0], q[1] + oy, q[2] + oz]; };
            var w1 = EQ.wire(S, off(a0), off(a1), th * .09, { k: 'sub', r: .028 }), w2 = EQ.wire(S, off(a1), off(a2), th * .09, { k: 'sub', r: .028 }), w3 = EQ.wire(S, off(a2), off(gpt), 2.2, { k: 'sub', r: .028 });
            if (!c) flowPts = w1.concat(w2.slice(1), w3.slice(1));
          }
          if (p === 1) S.flow(gP, flowPts.concat(L2.path || []), .16, FC.hv, { L: 'site', k: 'sub' });
        }
      });
      for (var e = 0; e < 2; e++) EQ.wire(S, [xs[2], th + .2, zt + (e ? 1.2 : -1.2)], [xs[1], th + .2, zt + (e ? 1.2 : -1.2)], th * .07, { k: 'sub', r: .03 }), EQ.wire(S, [xs[1], th + .2, zt + (e ? 1.2 : -1.2)], [xs[0], th + .2, zt + (e ? 1.2 : -1.2)], th * .07, { k: 'sub', r: .03 }), EQ.wire(S, [xs[0], th + .2, zt + (e ? 1.2 : -1.2)], [sub.gantry[0], K.gantry + 3.2, la.z + (e ? K.ph : -K.ph)], 1.5, { k: 'sub', r: .03 });
    }
    S.tag(gP, [sub.sx0 - 124, th + 4, lines[0].z], T('PLN ' + kv + ' kV overhead lines — power in (' + (nb > 2 ? 'quad' : nb > 1 ? 'twin' : 'single') + ' conductors, fibre in the earth wire)', 'PLN ' + kv + ' kV架空线 — 电力输入（' + (nb > 2 ? '四分裂' : nb > 1 ? '双分裂' : '单') + '导线，地线内含光纤）'));
    return true;
  }
  g.DC3DSub = { build: build, incoming: incoming };
})(window);
