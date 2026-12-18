/* Project Technology Simulation — the systems of the campus in 3D (site v3.5, 2026-12), called by sim3d-site.js.
   substation(X)  PLN connection: a 20 kV switching kiosk with ring main units and metering, or a GIS substation (line gantry,
                  surge arresters, voltage transformers, GIS bays inside the hall, SF6 bus ducts, oil-filled HV/MV transformers
                  with radiators and fans on oil pits between firewalls, neutral earthing resistors, a control & relay building,
                  lightning masts); the customer MV switchroom with its two switchgear sections; BESS with PCS skids.
   firePlant(X)   fire pump house (electric, diesel and jockey pumps, controllers, headers) and the fire-water tanks.
   incoming(X)    PLN lines: lattice towers and conductors to the gantry, or the 20 kV overhead line on concrete poles with a
                  cable-riser pole and the underground circuits to the kiosk.
   systems(X)     in every building and on every floor: power from the transformer yard to LV, UPS, batteries and the busways;
                  generators and fuel; chilled-water headers, risers, gallery mains and branches with valves; condenser water to
                  the towers; facility water and the liquid technology loop; heat-exchanger cutaways (coil, CDU, chiller) with
                  their temperatures; the fibre network (carriers → entrance rooms → MDA → hall switches → top-of-rack); fire
                  protection (ring main, hydrants, risers, pre-action valve stations, sprinkler mains, aspirating detection, clean
                  agent, fire alarm panel); security route; monitoring signals; tags that name inputs and outputs; particles.
   Public: window.DC3DSys. */
(function (g) {
  'use strict';
  var GE = g.DC3DGeo; if (!GE) return;
  var C = GE.C, M = GE.M, EQ = GE.EQ, NOEDGE = GE.NOEDGE, NOAO = GE.NOAO, cl = GE.cl, part = GE.part, mul = GE.mul, mix = GE.mix, rgb = GE.rgb;
  var RED = rgb('#C62828'), REDL = rgb('#E57373'), SF6 = rgb('#B7BDC9'), PORC = rgb('#8B5E3C'), GRN = rgb('#2E8B57'), ORG = rgb('#E07A2F'), PUR = rgb('#7C3AED');
  function T(en, zh) { return [en, zh]; }
  function F1(v, d) { return (Math.round(v * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toLocaleString('en-US'); }
  /* a building with a cutaway: walls and roof for the Exterior view, a ghost shell and the room inside for the Inside view */
  function shell(S, x0, z0, x1, z1, h, o) {
    var w = { c: o.c || C.wall, L: 'ext', k: o.k, m: o.m || M.wall };
    S.box(x0, 0, z0, x1, h, z0 + .25, w); S.box(x0, 0, z1 - .25, x1, h, z1, w); S.box(x0, 0, z0 + .25, x0 + .25, h, z1 - .25, w); S.box(x1 - .25, 0, z0 + .25, x1, h, z1 - .25, w);
    S.box(x0 - .15, h, z0 - .15, x1 + .15, h + .35, z1 + .15, { c: o.t || C.roof, L: 'ext', k: o.k, m: M.conc, mt: M.roof });
    S.box(x0, 0, z0, x1, h, z1, { c: C.ghost, a: .1, L: 'ghost', k: o.k, s: 1 + 4 + 8 + 16 + 32 });
    S.box(x0 + .25, 0, z0 + .25, x1 - .25, .12, z1 - .25, { c: C.slab, L: 'int', k: o.k, m: M.conc, s: 1 });
    S.pick([x0, 0, z0, x1, h + .35, z1], o.k, 0, 'site');
  }
  function louvres(S, x, z0, z1, y0, y1, sx, k) { for (var z = z0 + 1; z + 2.2 < z1; z += 3.2) S.box(x, y0, z, x + sx * .1, y1, z + 2.2, { c: C.louvre, L: 'ext', k: k, m: M.louvre }); }
  /* switchgear line-up along z facing +x or −x */
  function swgRow(S, x, z0, n, face, h, d, k, col) {
    var w = .8, o = { c: col || C.mv, L: 'int', k: k, m: M.plain, pick: 1 };
    if (face > 0) { o.me = M.cubicle; } else { o.mw = M.cubicle; }
    S.box(x, .12, z0, x + d, .12 + h, z0 + n * w, o);
    for (var i = 0; i < n; i += 2) S.box(face > 0 ? x + d : x - .02, .12 + h * .62, z0 + i * w + .2, face > 0 ? x + d + .02 : x, .12 + h * .72, z0 + i * w + .55, { c: C.screen, L: 'int', k: k, m: M.screen, fg: NOEDGE });
    return z0 + n * w;
  }

  /* ================================================================ substation, kiosk, MV switchroom, BESS */
  function substation(X) {
    var S = X.S, el = X.el, hv = X.hv || {}, m0 = X.m0, pl = X.pl, GR = X.GR, FC = X.FC, i;
    var kv = hv.kv || 20, gis = kv > 20, circ = hv.circ || 2, mvB = (hv.mv && hv.mv.boards) || 2;
    var nHT = gis && hv.ht ? (hv.ht.total || ((hv.ht.n || 1) + (hv.ht.r || 0))) : 0, nIBT = hv.ibt ? (hv.ibt.total || 2) : 0;
    var gx1 = -16, gz0 = m0.z - pl.Dy + 2, feeds = [], gantry = null, mvW = 11, mvL = cl(8 + 2.6 * mvB, 12, 46), mvx0, mvz0, kx0 = 0, kz0 = 0, out = { kv: kv, gis: gis, circ: circ };
    var gP = GR('pln'), gMV = GR('mvring');
    if (!gis) {
      /* PLN switching kiosk (gardu hubung): ring main units for the incoming circuits, the PLN metering cubicle */
      kx0 = gx1 - 16 - mvW; kz0 = gz0 + 2;
      shell(S, kx0, kz0, kx0 + 5, kz0 + 8.5, 3.6, { k: 'sub', t: C.subR });
      louvres(S, kx0 - .02, kz0, kz0 + 8.5, .4, 2.6, -1, 'sub');
      for (i = 0; i < 2 + circ; i++) { var rz = kz0 + .8 + i * 1.3; S.box(kx0 + 2.6, .12, rz, kx0 + 3.6, 1.8, rz + 1.1, { c: C.mv, L: 'int', k: 'sub', m: M.plain, mw: M.cubicle, pick: 1 }); S.box(kx0 + 2.58, 1.2, rz + .3, kx0 + 2.6, 1.45, rz + .8, { c: C.screen, L: 'int', k: 'sub', m: M.screen, fg: NOEDGE }); }
      S.box(kx0 + .6, .12, kz0 + 6.4, kx0 + 1.6, 2, kz0 + 7.8, { c: C.lv, L: 'int', k: 'sub', mz: M.cubicle, pick: 1 });
      S.anchor('sub', [kx0 + 2.5, 3.6, kz0 + 4.2], 0, 'site', 3);
      for (i = 0; i < circ; i++) feeds.push(kz0 + 1.4 + i * (5.6 / Math.max(1, circ - 1 || 1)));
      mvx0 = kx0 + 8; mvz0 = kz0;
      S.tag(gP, [kx0 + 2.5, 4.4, kz0 + 4.2], T('PLN switching kiosk — 20 kV in, metering', 'PLN开闭所——20 kV进线、计量'));
      out.kiosk = [kx0, kz0];
    } else {
      /* GIS substation: yard, line gantry with arresters and voltage transformers, GIS hall with its bays, transformers, control building */
      var nT2 = nHT + nIBT, sz0 = gz0, sx1 = gx1, gisL = cl(14 + 3.2 * (circ + nT2 + 1), 20, 70), sx0 = sx1 - 72, sz1 = sz0 + Math.max(gisL + 16, nT2 * 13 + 18);
      S.box(sx0, 0, sz0, sx1, .05, sz1, { c: C.yard, L: 'site', k: 'sub', m: M.gravel, s: 1, fg: NOEDGE });
      var so = { c: C.mesh, a: .5, L: 'site', k: 'sub', m: M.mesh, fg: NOEDGE };
      S.box(sx0, 0, sz0, sx1, 2.6, sz0 + .05, so); S.box(sx0, 0, sz1 - .05, sx1, 2.6, sz1, so); S.box(sx0, 0, sz0, sx0 + .05, 2.6, sz1, so); S.box(sx1 - .05, 0, sz0, sx1, 2.6, sz1, so);
      var gxa = sx0 + 18, gH = 11;
      shell(S, gxa, sz0 + 6, gxa + 15, sz0 + 6 + gisL, gH, { k: 'sub', t: C.subR });
      for (i = 0; i * 4.5 + 8 < gisL; i++) S.box(gxa + 15.02, 7, sz0 + 8 + i * 4.5, gxa + 15.12, 9.4, sz0 + 10.6 + i * 4.5, { c: C.glass, L: 'ext', k: 'sub', m: M.glass });
      /* GIS bays: breaker tank, disconnector and earthing modules, double busbar along the hall, local control cubicle */
      var nBay = circ + nT2 + 1, yb1 = 3.8, yb2 = 4.8;
      S.cylH('z', sz0 + 7, sz0 + 5 + gisL, gxa + 4, yb1, .32, { c: SF6, L: 'int', k: 'sub', m: M.steel, seg: 12 });
      S.cylH('z', sz0 + 7, sz0 + 5 + gisL, gxa + 4, yb2, .32, { c: SF6, L: 'int', k: 'sub', m: M.steel, seg: 12 });
      for (i = 0; i < nBay; i++) {
        var bz = sz0 + 8 + i * (gisL - 4) / nBay;
        S.cyl(gxa + 6.2, .12, bz, .55, 3.4, { c: SF6, L: 'int', k: 'sub', m: M.steel, seg: 14, pick: 1 });
        S.cylH('x', gxa + 4, gxa + 6.2, bz, yb1, .26, { c: SF6, L: 'int', k: 'sub', m: M.steel, seg: 10 }); S.cylH('x', gxa + 4, gxa + 6.2, bz, yb2, .26, { c: SF6, L: 'int', k: 'sub', m: M.steel, seg: 10 });
        S.cylH('x', gxa + 6.2, gxa + 10.5, bz, 2.6, .26, { c: SF6, L: 'int', k: 'sub', m: M.steel, seg: 10 });
        S.box(gxa + 8, .12, bz - .9, gxa + 8.8, 2.1, bz - .2, { c: C.lv, L: 'int', k: 'sub', mw: M.cubicle });
      }
      S.box(gxa + .4, gH - 1.4, sz0 + 6.3, gxa + .8, gH - 1, sz0 + 5.7 + gisL, { c: C.steel, L: 'int', k: 'sub', m: M.steel }); S.box(gxa + 14.2, gH - 1.4, sz0 + 6.3, gxa + 14.6, gH - 1, sz0 + 5.7 + gisL, { c: C.steel, L: 'int', k: 'sub', m: M.steel });
      S.box(gxa + .4, gH - 1.6, sz0 + 6 + gisL * .4, gxa + 14.6, gH - 1.2, sz0 + 6.8 + gisL * .4, { c: rgb('#E0A526'), L: 'int', k: 'sub', m: M.steel });
      S.anchor('sub', [gxa + 7.5, gH, sz0 + 6 + gisL / 2], 0, 'site', 3);
      /* line entry: gantry portal, strain insulators, surge arresters and capacitor voltage transformers per circuit */
      gantry = [sx0 + 6, sz0 + 8, sz0 + 8 + Math.max(12, gisL - 4)];
      [gantry[1], gantry[2]].forEach(function (z) { S.box(gantry[0] - .35, 0, z - .35, gantry[0] + .35, 17, z + .35, { c: C.steel, L: 'site', k: 'sub', m: M.steel }); });
      S.box(gantry[0] - .4, 16.2, gantry[1], gantry[0] + .4, 17, gantry[2], { c: C.steel, L: 'site', k: 'sub', m: M.steel });
      for (i = 0; i < 6; i++) { var gzz = gantry[1] + (gantry[2] - gantry[1]) * (i + .5) / 6; S.pipe([[gantry[0], 16.2, gzz], [gantry[0], 14.8, gzz]], .1, { c: PORC, k: 'sub', m: M.insul, seg: 6 }); }
      for (var cc = 0; cc < Math.min(circ, 4); cc++) for (var ph = 0; ph < 3; ph++) {
        var az = gantry[1] + 1.5 + cc * 3.6 + ph * 1.1, sax = sx0 + 10, cvx = sx0 + 13;
        S.box(sax - .2, 0, az - .2, sax + .2, 2.4, az + .2, { c: C.steel, L: 'site', k: 'sub', m: M.steel }); S.cyl(sax, 2.4, az, .14, 2.2, { c: PORC, L: 'site', k: 'sub', m: M.insul, seg: 10 });
        S.box(cvx - .2, 0, az - .2, cvx + .2, 2.4, az + .2, { c: C.steel, L: 'site', k: 'sub', m: M.steel }); S.cyl(cvx, 2.4, az, .24, 2.6, { c: PORC, L: 'site', k: 'sub', m: M.insul, seg: 10 }); S.cyl(cvx, 5, az, .3, .5, { c: C.steelL, L: 'site', k: 'sub', seg: 10 });
        S.cyl(gxa - .6, 6, az, .18, 3.2, { c: PORC, L: 'site', k: 'sub', m: M.insul, seg: 10 });
      }
      /* HV/MV (and interbus) transformers on oil pits between firewalls; SF6 bus ducts from the GIS hall; NER and fans */
      var txs = [];
      for (i = 0; i < nT2; i++) {
        var bg = i < nIBT, tz = sz0 + 6 + i * 13, tx0 = gxa + 24, tl = bg ? 8.5 : 7, tw = bg ? 5.8 : 4.8, th = bg ? 5.4 : 4.6;
        S.box(tx0 - 1.2, 0, tz - 1.2, tx0 + tl + 4, .18, tz + tw + 1.2, { c: rgb('#9A9488'), L: 'site', k: 'sub', m: M.gravel, s: 1, fg: NOEDGE });
        EQ.txOil(S, tx0, tz, tl, tw, th, { k: 'sub', big: bg });
        for (var fn = 0; fn < 3; fn++) S.disc(tx0 + tl + 2.45, 1.6 + fn * 1.2, tz + tw / 2, .45, 'x', { c: C.fanD, k: 'sub', sg: 1, seg: 12 });
        S.box(tx0 + 1.5, 0, tz + tw + .4, tx0 + 2.7, 1.6, tz + tw + 1, { c: C.lv, L: 'site', k: 'sub', mz: M.grille });
        if (i < nT2 - 1) S.box(tx0 - .8, 0, tz + tw + 2.6, tx0 + tl + 3.4, th + 2.2, tz + tw + 3, { c: C.bund, L: 'site', k: 'sub', m: M.conc });
        S.cylH('x', gxa + 15, tx0 + 2.4, tz + tw / 2, 6.4, .3, { c: SF6, L: 'site', k: 'sub', m: M.steel, seg: 10 });
        txs.push([tx0 + tl / 2, th + .3, tz + tw / 2, bg]);
      }
      /* control & relay building with protection panels and the station batteries */
      var cbx = sx1 - 16, cbz = sz1 - 12;
      shell(S, cbx, cbz, cbx + 13, cbz + 9, 4.2, { k: 'sub' });
      for (i = 0; i < 2; i++) S.box(cbx + 1.4, .12, cbz + 1.5 + i * 3.4, cbx + 10.6, 2.2, cbz + 2.3 + i * 3.4, { c: C.lv, L: 'int', k: 'sub', m: M.plain, mz: M.cubicle, mn: M.cubicle });
      S.box(cbx + 11.2, .12, cbz + 1, cbx + 12.5, 1.6, cbz + 7.8, { c: C.batt, L: 'int', k: 'sub', mw: M.batt });
      /* lightning masts and floodlights */
      [[sx0 + 2, sz0 + 2], [sx1 - 2, sz0 + 2], [sx0 + 2, sz1 - 2], [sx1 - 2, sz1 - 2]].forEach(function (q) { S.cyl(q[0], 0, q[1], .22, 24, { c: C.steel, k: 'sub', seg: 8, m: M.steel }); S.cone(q[0], 24, q[1], .12, 2.4, { c: C.steel, k: 'sub', seg: 6 }); });
      mvx0 = sx0 + 2; mvz0 = sz1 + 6;
      out.txs = txs; out.gxa = gxa; out.gisL = gisL; out.sx0 = sx0; out.sz0 = sz0; out.sx1 = sx1; out.sz1 = sz1;
      S.tag(gP, [gxa + 7.5, gH + 1.5, sz0 + 6 + gisL / 2], T('GIS: ' + kv + ' kV busbars and breakers', 'GIS：' + kv + ' kV母线与断路器'));
      if (txs[0]) S.tag(gP, [txs[0][0], txs[0][1] + 3, txs[0][2]], T(kv + ' kV in → 20 kV out (' + (nT2) + ' transformers)', kv + ' kV进 → 20 kV出（' + nT2 + '台主变）'));
      /* flows inside the substation: GIS → bus ducts → transformers → MV cables to the switchroom */
      txs.forEach(function (q, ix) { if (ix > 5) return; S.flow(gP, [[gxa + 6.2, 2.6, q[2]], [gxa + 15, 6.4, q[2]], [q[0] - 2, 6.4, q[2]], [q[0], q[1], q[2]]], .2, FC.hv, { L: 'site', k: 'sub' });
        S.flow(gMV, [[q[0] + 2, q[1] - 1, q[2]], [q[0] + 2, .35, q[2]], [q[0] + 2, .35, mvz0 - 2], [mvx0 + mvW / 2, .35, mvz0 - 2], [mvx0 + mvW / 2, .8, mvz0 + 1]], .18, FC.mv, { L: 'site', k: 'cable' }); });
    }
    /* customer MV switchroom: section A and section B facing each other across the aisle, cable trench below */
    shell(S, mvx0, mvz0, mvx0 + mvW, mvz0 + mvL, 5, { k: 'mvsg', t: C.subR });
    louvres(S, mvx0 + mvW + .02, mvz0, mvz0 + mvL, 2.4, 4.2, 1, 'mvsg');
    var nCub = Math.max(5, Math.floor((mvL - 2) / .8));
    swgRow(S, mvx0 + 1, mvz0 + 1, nCub, 1, 2.3, 1.6, 'mvsg'); swgRow(S, mvx0 + mvW - 2.6, mvz0 + 1, nCub, -1, 2.3, 1.6, 'mvsg');
    S.box(mvx0 + 3, .02, mvz0 + .6, mvx0 + mvW - 3, .14, mvz0 + mvL - .6, { c: rgb('#5A6070'), L: 'int', k: 'mvsg', m: M.grille, s: 1 });
    S.anchor('mvsg', [mvx0 + mvW / 2, 5, mvz0 + mvL / 2], 0, 'site', 3);
    S.tag(gMV, [mvx0 + mvW / 2, 6, mvz0 + mvL / 2], T('MV switchroom: 20 kV sections A | B', '中压开关室：20 kV A|B段'));
    if (!gis) S.flow(gP, [[kx0 + 3, .5, kz0 + 4.2], [kx0 + 5, .35, kz0 + 4.2], [mvx0, .35, kz0 + 4.2], [mvx0 + 1.8, 1.2, kz0 + 4.2]], .22, FC.hv, { L: 'site', k: 'sub' });
    /* buried 20 kV routes from the switchroom to every transformer yard: cable trench covers and the flows */
    X.cableTo.forEach(function (q, ix) {
      var sx = mvx0 + mvW, sz = mvz0 + 2 + (ix % 14) * .9, ex = q[0], ez = q[1];
      S.box(sx, 0, sz - .45, ex + .45, .06, sz + .45, { c: C.pave, L: 'site', k: 'cable', m: M.pave, pick: 1, s: 1, fg: NOEDGE });
      S.box(ex - .45, 0, Math.min(sz, ez), ex + .45, .06, Math.max(sz, ez), { c: C.pave, L: 'site', k: 'cable', m: M.pave, pick: 1, s: 1, fg: NOEDGE });
      S.flow(gMV, [[mvx0 + mvW - 2, 1.2, sz], [sx, .3, sz], [ex, .3, sz], [ex, .3, ez]], .22, FC.mv, { L: 'site', k: 'cable' });
      S.tag(gMV, [ex, 1.4, ez - 1], T('20 kV in → building ' + (ix + 1) + ' transformers', '20 kV进 → ' + (ix + 1) + '号楼变压器'));
      if (!ix) { S.anchor('cable', [(sx + ex) / 2, .1, sz], 0, 'site', 0); S.tag(gMV, [sx + 3, 1.4, sz], T('20 kV feeders out', '20 kV馈线出')); }
    });
    /* BESS: battery containers, power conversion skids and the step-up transformer to the MV switchroom */
    var bzz0 = mvz0 + mvL + 4;
    if (el.bess && el.bess.containers) {
      var gB = GR('bess'), bp = [];
      for (i = 0; i < el.bess.containers; i++) { var bxx = mvx0 - 4 + (i % 3) * 13.4, bzz = bzz0 + Math.floor(i / 3) * 6.4; EQ.bess(S, bxx, bzz, {}); S.box(bxx, 0, bzz + 2.9, bxx + 3, 2.2, bzz + 4.4, { c: C.lv, k: 'bess', mz: M.grille, pick: 1 }); bp.push([bxx + 1.5, 1.2, bzz + 3.6]); }
      S.anchor('bess', [mvx0 + 2, 2.9, bzz0 + 1.2], 0, 'site', 2); S.count('bess', el.bess.containers);
      bp.slice(0, 6).forEach(function (q) { S.flow(gB, [[q[0], q[1], q[2]], [q[0], .3, q[2] + 1.4], [mvx0 + mvW / 2, .3, q[2] + 1.4], [mvx0 + mvW / 2, .3, mvz0 + mvL + .5], [mvx0 + mvW / 2, 1.5, mvz0 + mvL - .6]], .15, FC.batt, { L: 'site', k: 'bess' }); });
      S.tag(gB, [bp[0][0], 3.6, bp[0][2]], T('BESS ⇄ 20 kV: absorbs GPU load swings, shaves peaks', '储能⇄20 kV：吸收GPU负荷波动、削峰'));
    }
    out.feeds = feeds; out.gantry = gantry; out.kx0 = kx0; out.kz0 = kz0; out.mvx0 = mvx0; out.mvz0 = mvz0; out.mvW = mvW; out.mvL = mvL;
    return out;
  }

  /* ================================================================ fire pump house and tanks */
  function firePlant(X) {
    var S = X.S, b0 = S.bb.slice(), fpx = b0[3] + 12, fpz = X.m0.z - X.pl.Dy + 4, i;
    shell(S, fpx, fpz, fpx + 10, fpz + 9, 4.6, { k: 'fire', c: C.fireL, t: C.fire, m: M.block });
    /* duty electric pump, diesel pump with its engine, jockey pump, controllers, suction and discharge headers */
    [[fpx + 1.2, 'e'], [fpx + 4.2, 'd'], [fpx + 7.4, 'j']].forEach(function (q) {
      var x = q[0], big = q[1] !== 'j';
      S.box(x, .12, fpz + 3, x + (big ? 2.4 : 1.2), .35, fpz + 4.2, { c: C.skid, L: 'int', k: 'fire', m: M.steel });
      S.cylH('x', x + .2, x + (big ? 1.1 : .6), fpz + 3.6, .9, big ? .42 : .22, { c: RED, L: 'int', k: 'fire', seg: 12, pick: 1 });
      if (q[1] === 'd') S.box(x + 1.2, .35, fpz + 3.05, x + 2.4, 1.5, fpz + 4.15, { c: C.genD, L: 'int', k: 'fire', m: M.gen });
      else S.cylH('x', x + (big ? 1.1 : .6), x + (big ? 2.2 : 1.1), fpz + 3.6, .9, big ? .3 : .16, { c: C.motor, L: 'int', k: 'fire', seg: 12 });
      S.box(x, .12, fpz + 7.4, x + .9, 2, fpz + 8.4, { c: RED, L: 'int', k: 'fire', mz: M.cubicle, mn: M.cubicle });
    });
    S.pipe([[fpx + .8, .9, fpz + 1.2], [fpx + 9.2, .9, fpz + 1.2]], .2, { c: RED, L: 'int', k: 'fire' });
    S.pipe([[fpx + .8, 2.6, fpz + 5.6], [fpx + 9.2, 2.6, fpz + 5.6], [fpx + 10.4, 2.6, fpz + 5.6]], .2, { c: RED, L: 'site', k: 'fire' });
    for (i = 0; i < 3; i++) S.pipe([[fpx + 1.6 + i * 3, .9, fpz + 3.6], [fpx + 1.6 + i * 3, 2.6, fpz + 3.6], [fpx + 1.6 + i * 3, 2.6, fpz + 5.6]], .12, { c: RED, L: 'int', k: 'fire' });
    S.box(fpx + 10, 1.6, fpz + 6.6, fpx + 10.4, 2.4, fpz + 8, { c: RED, L: 'site', k: 'fire', m: M.steel });   /* test header with hose valves */
    [0, 1].forEach(function (a3) { var tx = fpx + 15.5 + a3 * 9.5; S.cyl(tx, 0, fpz + 4.5, 4.2, 8.4, { c: C.fire, t: C.fireL, L: 'site', k: 'fire', m: M.tank, pick: 1, seg: 26 }); S.pipe([[tx - 4.2, .9, fpz + 4.5], [fpx + 10, .9, fpz + 4.5], [fpx + 10, .9, fpz + 1.2]], .22, { c: RED, k: 'fire' }); });
    S.anchor('fire', [fpx + 5, 4.6, fpz + 4.5], 0, 'site', 3);
    return { fpx: fpx, fpz: fpz, out: [fpx + 10.4, 2.6, fpz + 5.6] };
  }

  /* ================================================================ PLN lines into the site */
  function incoming(X) {
    var S = X.S, sub = X.sub, st = X.site, GR = X.GR, FC = X.FC, gP = GR('pln'), i;
    if (sub.gis) {
      var kv = sub.kv, th2 = kv >= 500 ? 54 : (kv >= 150 ? 42 : 32), zt = (sub.gantry[1] + sub.gantry[2]) / 2, xs = [st.fx0 - 30, st.fx0 - 120, st.fx0 - 210], tw = [];
      xs.forEach(function (x) { tw.push(EQ.pylon(S, x, zt, th2, 8.5, { k: 'sub' })); });
      var gpts = []; for (i = 0; i < 6; i++) gpts.push([sub.gantry[0], 15.2, sub.gantry[1] + (sub.gantry[2] - sub.gantry[1]) * (i + .5) / 6]);
      tw[0].forEach(function (a5, ix) {
        var w0 = EQ.wire(S, tw[2][ix], tw[1][ix], 6, { k: 'sub' }), w1 = EQ.wire(S, tw[1][ix], a5, 5.5, { k: 'sub' }), w2 = EQ.wire(S, a5, gpts[ix % 6], 3.2, { k: 'sub' });
        if (ix % 2 === 0) S.flow(gP, w0.concat(w1.slice(1), w2.slice(1)), .16, FC.hv, { L: 'site', k: 'sub' });
      });
      S.flow(gP, [[sub.gantry[0], 15, zt], [sub.gantry[0] + 5, 7, zt], [sub.gxa - .6, 7, zt], [sub.gxa + 2, 4, zt], [sub.gxa + 6.2, 3, zt]], .24, FC.hv, { L: 'site', k: 'sub' });
      S.tag(gP, [xs[1], th2 + 3, zt], T('PLN ' + kv + ' kV transmission line — power in', 'PLN ' + kv + ' kV输电线——电力输入'));
    } else {
      /* PLN 20 kV overhead distribution on concrete poles along the public road, a cable-riser pole per circuit, underground to the kiosk */
      var zr = st.fz1 + 31.5, x0 = st.fx0 - 90, x1 = st.fx1 + 90, poles = [];
      for (var x = x0; x <= x1; x += 45) {
        S.cyl(x, 0, zr, .2, 12, { c: rgb('#B9B4A8'), k: 'sub', seg: 8, m: M.conc }); S.box(x - .1, 11, zr - 1.4, x + .1, 11.2, zr + 1.4, { c: C.steel, k: 'sub', fg: NOEDGE });
        [-1.2, 0, 1.2].forEach(function (dz) { S.cyl(x, 11.2, zr + dz, .06, .35, { c: PORC, k: 'sub', seg: 6, m: M.insul }); });
        poles.push(x);
      }
      for (i = 0; i < poles.length - 1; i++) [-1.2, 0, 1.2].forEach(function (dz) { EQ.wire(S, [poles[i], 11.5, zr + dz], [poles[i + 1], 11.5, zr + dz], .9, { k: 'sub', r: .03 }); });
      var line = []; poles.forEach(function (px) { line.push([px, 11.5, zr]); });
      S.flow(gP, line, .12, FC.hv, { L: 'site', k: 'sub' });
      sub.feeds.forEach(function (fz, ix) {
        var tx = st.fx0 - 28 - ix * 6;
        S.cyl(tx, 0, zr - 3, .24, 12, { c: rgb('#B9B4A8'), k: 'sub', seg: 8, m: M.conc, pick: 1 });
        S.cyl(tx + .5, 6, zr - 3, .12, 5, { c: C.cable, k: 'sub', seg: 6 });
        for (var a = 0; a < 3; a++) S.cyl(tx - .6 + a * .6, 10.2, zr - 3, .09, .8, { c: PORC, k: 'sub', seg: 6, m: M.insul });
        S.box(tx - .4, 0, fz - .4, tx + .4, .06, zr - 3, { c: C.pave, k: 'sub', m: M.pave, s: 1, fg: NOEDGE });
        S.box(tx - .4, 0, fz - .4, sub.kx0, .06, fz + .4, { c: C.pave, k: 'sub', m: M.pave, s: 1, fg: NOEDGE });
        S.flow(gP, [[tx, 11.5, zr], [tx, 11.5, zr - 3], [tx + .5, 10, zr - 3], [tx + .5, .3, zr - 3], [tx, .3, zr - 3.5], [tx, .3, fz], [sub.kx0, .3, fz], [sub.kx0 + 1.5, 1, fz]], .2, FC.hv, { L: 'site', k: 'sub' });
        if (!ix) S.tag(gP, [tx, 13.5, zr - 3], T('Cable-riser pole: overhead 20 kV → underground', '电缆终端杆：20 kV架空转地下'));
      });
      S.tag(gP, [(x0 + x1) / 2, 13.5, zr], T('PLN 20 kV overhead line — power in', 'PLN 20 kV架空线——电力输入'));
    }
  }

  /* ================================================================ every system in every building */
  function systems(X) {
    var S = X.S, GR = X.GR, FC = X.FC, G = X.G, pl = X.pl, me = X.me, el = X.el, R = X.R, H = X.H, BH = X.BH, BL = X.BL, BW = X.BW, CORE = X.CORE, nf = X.nf, rh = X.rh, rd = X.rd, unit = X.unit, liq = X.liq, air = X.air, i, f;
    var cp = me.cp || { chws: 14, chwDT: 8, airDT: 12, twAppr: 4 }, model = me.model || {}, wb = (R.L && R.L.wb) || 28, cws = model.cws || (wb + (cp.twAppr || 4));
    var tS = F1(cp.chws, 0), tR = F1(cp.chws + cp.chwDT, 0), aS = 24, aR = F1(24 + cp.airDT, 0);
    var gTx = GR('txlv'), gLU = GR('lvups'), gBus = GR('bus'), gUB = GR('upsbat'), gGen = GR('gen'), gFuel = GR('fuel'), gCHW = GR('chw'), gCW = GR('cw'), gFW = GR('fw'), gTCS = GR('tcs');
    var gTES = GR('tes'), gPHE = GR('phe'), gMKP = GR('mkp'), gFib = GR('fibre'), gFib2 = GR('fibre2'), gSec = GR('sec'), gV = GR('vesda'), gFW2 = GR('fireW'), gAg = GR('agent'), gSp = GR('spray'), gSm = GR('smoke');
    var gMon = GR('mon'), gAl = GR('alarm'), gAir = GR('air'), gPl = GR('plume'), gWm = GR('warm'), gEx = GR('exhaust'), gRf = GR('refr');
    var IN = function (fl) { return { L: 'int', f: fl }; }, SP = { L: 'span', f: 0 };
    function o2(b, k) { return { L: b.L, f: b.f, k: k }; }
    var st = X.site, fp = X.fp, ofc = X.ofc, OFC = X.OFC, nocP = [OFC.noc[0], 3.6, OFC.noc[2]];
    /* ---------------------------------------------------------------- fire ring main and hydrants round the buildings */
    var rx0 = st.rx0 + 2, rx1 = st.rx1 - 2, rz0 = st.rz0 + 2, rz1 = st.rz1 - 2, ring = [[rx0, .3, rz0], [rx1, .3, rz0], [rx1, .3, rz1], [rx0, .3, rz1], [rx0, .3, rz0]];
    S.pipe([fp.out, [fp.out[0] + 2, .3, fp.out[2]], [rx1, .3, fp.out[2]], [rx1, .3, rz0]], .16, { c: RED, k: 'fire', fg: NOEDGE });
    S.pipe(ring, .16, { c: RED, k: 'fire', fg: NOEDGE });
    S.flow(gFW2, [fp.out, [fp.out[0] + 2, .3, fp.out[2]], [rx1, .3, fp.out[2]], [rx1, .3, rz0], [rx0, .3, rz0], [rx0, .3, rz1]], .22, FC.fire, { L: 'site', k: 'fire' });
    S.tag(gFW2, [fp.out[0], 4.6, fp.out[2]], T('Fire pumps → ring main ≈ 7–10 bar', '消防泵 → 环网约7–10 bar'));
    var per = 0, hyd = 0;
    for (i = 0; i < 4; i++) { var a = ring[i], b = ring[i + 1], len = Math.hypot(b[0] - a[0], b[2] - a[2]); for (var s = 25; s < len; s += 55) { var hx = a[0] + (b[0] - a[0]) * s / len, hz = a[2] + (b[2] - a[2]) * s / len; S.cyl(hx, 0, hz, .17, .85, { c: RED, k: 'hydrant', seg: 10, pick: 1 }); S.cyl(hx, .85, hz, .2, .12, { c: rgb('#B71C1C'), k: 'hydrant', seg: 10 }); hyd++; } }
    S.count('hydrant', hyd);
    /* ---------------------------------------------------------------- carriers and the campus fibre backbone */
    var m0 = X.MODS[0], er0 = m0.fl[0].net.er, mda0 = m0.fl[0].net.mda;
    var cabA = [st.fx0 + 22, st.fz1 + 31], cabB = [st.fx1 + 26, (st.fz0 + st.fz1) / 2];
    [cabA, cabB].forEach(function (q, ix) {
      S.box(q[0] - .7, 0, q[1] - .35, q[0] + .7, 1.6, q[1] + .35, { c: rgb('#5B4BA8'), k: 'fibre', m: M.cubicle, pick: 1 });
      for (var hh = 0; hh < 4; hh++) S.box(q[0] + (ix ? 0 : -18 + hh * 12) - .5, 0, q[1] + (ix ? -18 + hh * 12 : 2) - .5, q[0] + (ix ? 0 : -18 + hh * 12) + .5, .12, q[1] + (ix ? -18 + hh * 12 : 2) + .5, { c: C.conc || C.slab, k: 'fibre', m: M.conc, fg: NOEDGE });
    });
    var routeA = [[cabA[0], .5, cabA[1]], [cabA[0], .25, st.fz1 + 4], [cabA[0], .25, X.m0.z + BW + 3], [er0[0][0], .25, X.m0.z + BW + 3], [er0[0][0], .25, X.m0.z + BW - .6], [er0[0][0], er0[0][1], er0[0][2]]];
    var erB = er0[1] || er0[0], routeB = [[cabB[0], .5, cabB[1]], [st.fx1 - 4, .25, cabB[1]], [st.fx1 - 4, .25, X.m0.z - 2], [erB[0], .25, X.m0.z - 2], [erB[0], .25, X.m0.z + BW - .6], [erB[0], erB[1], erB[2]]];
    [routeA, routeB].forEach(function (r, ix) {
      S.pipe(r.map(function (q) { return [q[0], Math.max(.12, q[1] - .1), q[2]]; }).slice(0, -1), .09, { c: PUR, k: 'fibre', seg: 6, fg: NOEDGE });
      S.flow(gFib, r, .14, FC.data, { L: 'span', k: 'fibre' }); S.flow(gFib2, r.slice().reverse(), .1, mix(FC.data, [255, 255, 255], .35), { L: 'span', k: 'fibre' });
      S.tag(gFib, [r[0][0], 2.4, r[0][2]], ix ? T('Carrier B — diverse fibre route (input/output)', '运营商B——异路由光缆（输入/输出）') : T('Carrier A — single-mode fibre in duct (input/output)', '运营商A——管道单模光缆（输入/输出）'));
    });
    S.tag(gFib, [er0[0][0], er0[0][1] + 1.2, er0[0][2]], T('Entrance room A: carriers meet here', '进线间A：运营商在此交汇'));
    if (mda0) { S.flow(gFib, [er0[0], [er0[0][0], er0[0][1] + .4, er0[0][2] + .4], [mda0[0], mda0[1] + .4, er0[0][2] + .4], mda0], .1, FC.data, { L: 'int', f: 0, k: 'fibre' }); if (erB !== er0[0]) S.flow(gFib, [erB, [erB[0], erB[1] + .4, erB[2] + .4], [mda0[0], mda0[1] + .4, erB[2] + .4], mda0], .1, FC.data, { L: 'int', f: 0, k: 'fibre' }); S.tag(gFib, [mda0[0], mda0[1] + 1.4, mda0[2]], T('MDA: core routers & switches', 'MDA：核心路由器与交换机')); }
    /* campus backbone to the other buildings */
    X.MODS.slice(1).forEach(function (info) { var e = info.fl[0].net.er[0]; if (!e || !mda0) return; S.flow(gFib, [mda0, [mda0[0], .25, X.m0.z + BW + 2], [e[0], .25, X.m0.z + BW + 2 < info.m.z ? info.m.z - 3 : info.m.z + BW + 2], [e[0], .25, info.m.z + BW + 2], [e[0], .25, info.m.z + BW - .6], e], .1, FC.data, { L: 'span', k: 'fibre' }); });

    /* ---------------------------------------------------------------- per building */
    X.MODS.forEach(function (info, bi) {
      var m = info.m, x0 = m.x, z0 = m.z, x1 = x0 + BL, z1 = z0 + BW, Y = info.yard, A0 = info.an, full = bi === 0, few = !full && X.big; S.mod = bi;
      var coreX = x0 + CORE + .6;
      /* fire riser in the west core, sprinkler main along the corridor and into every hall; pre-action valve stations; call points */
      var rzF = info.fl[0].zS + .9;
      S.pipe([[coreX, .2, rzF], [coreX, BH - .4, rzF]], .11, { c: RED, L: 'int', k: 'sprk' });
      S.pipe([[x0 - .3, .3, rz0 > z0 - 1 ? z0 + BW + 1 : z0 + BW + 1], [coreX, .3, z0 + BW + 1], [coreX, .3, rzF]], .12, { c: RED, L: 'site', k: 'sprk' });
      S.box(x0 + CORE + 2.2, .9, z1 + .12, x0 + CORE + 2.8, 1.5, z1 + .35, { c: RED, L: 'ext', k: 'hydrant', pick: 1 });   /* fire-brigade inlet */
      S.flow(gFW2, [[rx0, .3, z1 + 1], [coreX, .3, z1 + 1], [coreX, .3, rzF], [coreX, BH - .6, rzF]], .16, FC.fire, o2(SP, 'sprk'));
      for (f = 0; f < nf; f++) {
        var FL = info.fl[f], yF = FL.yF, yM = f * H + H - .55, eA = FL.eA || {};
        S.box(coreX + .5, yF, rzF - .3, coreX + 1.3, yF + 1.7, rzF + .3, { c: RED, L: 'int', k: 'sprk', f: f, m: M.steel, pick: 1 });
        S.pipe([[coreX, yM, rzF], [x1 - CORE - .6, yM, rzF]], .08, { c: RED, L: 'int', k: 'sprk', f: f });
        for (var cp2 = x0 + CORE + 6; cp2 < x1 - CORE; cp2 += 18) S.box(cp2, yF + 1.3, FL.zS + .02, cp2 + .25, yF + 1.6, FL.zS + .12, { c: RED, L: 'int', k: 'fap', f: f, fg: NOEDGE });
        if (full && f === X.fTop) { S.tag(gFW2, [coreX + .9, yF + 2.4, rzF], T('Pre-action valve station', '预作用阀组')); S.anchor('sprk', [coreX + .9, yF + 1.7, rzF], f, 'int', 3); }
        FL.halls.forEach(function (hi, hix) {
          var cx = (hi.hx0 + hi.hx1) / 2, yS = hi.yC - .25, zIn = hi.hz1 - 1;
          S.pipe([[cx, yM, rzF], [cx, yM, zIn], [cx, yS, zIn], [hi.hx0 + 1, yS, zIn], [hi.hx1 - 1, yS, zIn]], .07, { c: RED, L: 'int', k: 'sprk', f: f });
          if (full && hix < 2 || (!few && hix < 1)) S.flow(gFW2, [[coreX, yM, rzF], [cx, yM, rzF], [cx, yM, zIn], [cx, yS, zIn], [hi.hx0 + 1, yS, zIn]], .08, FC.fire, o2(IN(f), 'sprk'));
          /* aspirating detector of the hall, sampling pipes along the cold aisles */
          var vx = hi.hx0 + .8, vz = hi.hz1 - .12;
          if (hix || f !== 0 || true) S.box(vx - .35, hi.y + 1.1, vz - .1, vx + .35, hi.y + 1.8, vz, { c: C.vesda, L: 'int', k: 'vesda', f: f, pick: 1 });
          if (full || hix === 0) hi.pods.slice(0, full ? 4 : 2).forEach(function (pd) { var xv = pd.px - G.COLD / 2 - .45; S.flow(gV, [[xv, hi.yC - .2, pd.zA + .5], [xv, hi.yC - .2, vz - .5], [vx, hi.yC - .2, vz - .5], [vx, hi.y + 1.8, vz - .2]], .05, FC.vesda, o2(IN(f), 'vesda')); });
          /* the alarm signal of the hall detector to the fire alarm panel and on to the NOC */
          if (hix === 0 && (full || f === X.fTop)) {
            var p0 = [vx, hi.y + 1.5 + f * 0, vz], mid = [(vx + OFC.fap[0]) / 2, BH + 10, (vz + OFC.fap[2]) / 2], pts = [];
            for (var s2 = 0; s2 <= 12; s2++) { var t3 = s2 / 12, u3 = 1 - t3; pts.push([u3 * u3 * p0[0] + 2 * u3 * t3 * mid[0] + t3 * t3 * OFC.fap[0], u3 * u3 * (p0[1]) + 2 * u3 * t3 * mid[1] + t3 * t3 * OFC.fap[1], u3 * u3 * p0[2] + 2 * u3 * t3 * mid[2] + t3 * t3 * OFC.fap[2]]); }
            S.flow(gAl, pts, .07, FC.fire, { L: 'span', k: 'fap' });
          }
        });
        /* clean agent: cylinders in the corridor, discharge pipe over the electrical rooms with nozzles */
        if (X.fs.gasZones && eA.y != null) {
          var gx = x1 - CORE - 10, ya = f * H + H - .7, zA = (eA.za + eA.zb) / 2;
          S.pipe([[gx + 1.4, yF + 1.6, FL.zS + 1], [gx + 1.4, ya, FL.zS + 1], [gx + 1.4, ya, zA], [x0 + CORE + 2, ya, zA]], .06, { c: rgb('#9AA0B0'), L: 'int', k: 'agent', f: f });
          for (var nz = x0 + CORE + 4; nz < x1 - CORE - 4; nz += 8) S.cyl(nz, ya - .25, zA, .07, .25, { c: C.steel, L: 'int', k: 'agent', f: f, seg: 6 });
          if (full && f === X.fTop) S.flow(gAg, [[gx + 1.4, yF + 1.6, FL.zS + 1], [gx + 1.4, ya, FL.zS + 1], [gx + 1.4, ya, zA], [x0 + CORE + 2, ya, zA]], .08, rgb('#E2E8F0'), o2(IN(f), 'agent'));
        }
      }
      /* ---------------------------------------------------------------- power: transformer yard → LV (every floor), LV → UPS → batteries; UPS → busways */
      var lvRise = x0 + 2.2;
      Y.tx.slice(0, full ? 6 : 2).forEach(function (q, ix) {
        for (f = 0; f < (full ? nf : 1); f++) {
          var e = info.fl[f].eA || {}, lx = e.lv ? (e.lv[0] + e.lv[1]) / 2 : x0 + CORE + 4, lz = e.lv ? e.lv[2] - .4 : z0 + 2, yO = f * H + Math.min(H - .6, 3.4) - .2, ff = full ? f : X.fTop;
          if (!full) { e = info.fl[X.fTop].eA || {}; lx = e.lv ? (e.lv[0] + e.lv[1]) / 2 : lx; lz = e.lv ? e.lv[2] - .4 : lz; yO = X.fTop * H + Math.min(H - .6, 3.4) - .2; }
          S.flow(gTx, [[q[0], 1.4, q[1]], [q[0], 1.4, z0 - .4], [q[0], yO, z0 - .4], [q[0], yO, lz], [lx + (ix - 2) * .4, yO, lz], [lx + (ix - 2) * .4, (full ? f : X.fTop) * H + 2.4, lz + .4]], .14, FC.lv, o2(SP, 'tx'));
          if (!ix && f === 0) S.tag(gTx, [q[0], 4.2, q[1]], T('20 kV in → 400 V out', '20 kV进 → 400 V出'));
        }
      });
      for (f = 0; f < nf; f++) {
        if (!full && f !== X.fTop) continue;
        var E = info.fl[f].eA || {}, yO2 = f * H + Math.min(H - .6, 3.4) - .2, yT = f * H;
        if (!E.lv || !E.ups) continue;
        var lvX = (E.lv[0] + E.lv[1]) / 2, lvZ = E.lv[2] - .4, upsX = (E.ups[0] + E.ups[1]) / 2, upsZ = E.ups[2] - .4;
        S.flow(gLU, [[lvX, yT + 2.4, lvZ + .4], [lvX, yO2, lvZ], [upsX, yO2, upsZ], [upsX, yT + 2.2, upsZ + .4]], .14, FC.lv, o2(IN(f), 'lv'));
        if (E.batt) { var bX = (E.batt[0] + E.batt[1]) / 2, bZ = E.batt[2] - .4; S.flow(gUB, [[upsX, yT + 2.2, upsZ + .4], [upsX + .3, yO2 - .3, upsZ], [bX, yO2 - .3, bZ], [bX, yT + 2.1, bZ + .4]], .13, FC.batt, o2(IN(f), 'ups')); if (full && f === X.fTop) S.tag(gUB, [bX, yT + 3, bZ], T('Batteries ⇄ UPS: charge / discharge', '电池⇄UPS：充电/放电')); }
        if (full && f === X.fTop) { S.tag(gLU, [lvX, yT + 3.2, lvZ], T('LV board + ATS: 400 V (PLN or generators)', '低压柜+ATS：400 V（市电或发电机）')); S.tag(gBus, [upsX, yT + 3.2, upsZ], T('UPS out: A and B paths → busways', 'UPS输出：A、B两路 → 母线')); }
        info.fl[f].halls.slice(0, full ? 4 : 1).forEach(function (hi, hix) {
          hi.pods.slice(0, full ? 6 : 3).forEach(function (pd) {
            var yB = hi.y + rh + 1.12, FLf = info.fl[f];
            S.flow(gBus, [[upsX, yO2, upsZ], [upsX, yO2, FLf.zN + .4], [pd.px + .25, yO2, FLf.zN + .4], [pd.px + .25, yB + .2, pd.za - .2], [pd.px + .25, yB + .2, pd.zA]], .09, FC.busA, o2(IN(f), 'busway'));
            var zBs = X.Ds ? FLf.zH + .4 : FLf.zN + .6;
            S.flow(gBus, [[upsX + 1, yO2, X.Ds ? FLf.zS - .6 : upsZ], [upsX + 1, yO2, zBs], [pd.px + rd - .25, yO2, zBs], [pd.px + rd - .25, yB + .45, X.Ds ? pd.zA + .2 : pd.za - .2], [pd.px + rd - .25, yB + .45, X.Ds ? pd.za : pd.zA]], .09, FC.busB, o2(IN(f), 'busway'));
          });
          if (full && hix === 0 && f === X.fTop && hi.pods[0]) S.tag(gBus, [hi.pods[0].px, hi.y + rh + 1.9, hi.pods[0].zA], T('Busway A + B → rack PDUs → servers', 'A+B母线 → 机柜PDU → 服务器'));
        });
      }
      /* generators → ATS on the LV boards; fuel from the bulk tanks to the gensets */
      var eTop = info.fl[X.fTop].eA || {}, lvXt = eTop.lv ? (eTop.lv[0] + eTop.lv[1]) / 2 : x0 + CORE + 4, lvZt = eTop.lv ? eTop.lv[2] - .4 : z0 + 2, yOt = X.fTop * H + Math.min(H - .6, 3.4) - .2;
      Y.gen.slice(0, full ? 8 : 3).forEach(function (q, ix) {
        S.flow(gGen, [[q.x, 1.4, q.z], [q.x, 1.4, Y.zg + 1], [q.x + .6, 1.4, Y.zg + 1], [q.x + .6, 1.4, z0 - .4], [q.x + .6, yOt, z0 - .4], [lvXt + 1.5, yOt, lvZt], [lvXt + 1.5, X.fTop * H + 2.4, lvZt + .4]], .14, FC.gen, o2(SP, 'gen'));
        if (full && !ix) S.tag(gGen, [q.x, 6.2, q.z], T('Generator out: 400 V → ATS', '发电机输出：400 V → ATS'));
      });
      if (Y.tanks.length && Y.gen.length) Y.gen.slice(0, full ? 8 : 3).forEach(function (q, ix) { if (ix % 2) return; S.flow(gFuel, [[Y.tanks[0][0], .3, Y.fz0 - .3], [Y.tanks[0][0], .3, Y.zg + 1.8], [q.x + .9, .3, Y.zg + 1.8], [q.x + .9, .3, q.z]], .1, FC.fuel, { L: 'site', k: 'fuel' }); if (full && !ix) S.tag(gFuel, [Y.tanks[0][0], 3.4, Y.tanks[0][2]], T('Diesel: bulk tanks → day tanks', '柴油：储罐 → 日用油箱')); });
      Y.gen.slice(0, full ? 6 : 2).forEach(function (q) { S.emitter({ type: 'plume', gr: gEx, p: q.st, r: .25, n: 10, rise: 3.4, life: 3.6, size: 1.4, c: [92, 96, 108], a: 120, L: 'site', f: 0 }); });

      /* ---------------------------------------------------------------- cooling water: headers, risers, gallery mains, branches, valves */
      var srcX = A0.hx != null ? A0.hx : x1 + 2, srcY = A0.yS != null ? A0.yS : 3, rX = x1 - 1.2, wallU = unit === 'fanwall';
      if ((air === 'WCCH' || air === 'ACCH') && !(liq && air === 'ACCH') && unit !== 'iec') {   /* liquid designs: the residual air still goes through chilled water when the plant is water-cooled */
        if (A0.hx == null) { var ac0 = info.roof.items.filter(function (it) { return it.k === 'achill'; })[0] || info.east.items.filter(function (it) { return it.k === 'achill'; })[0]; if (ac0) { srcX = ac0.x + ac0.w / 2; srcY = ac0.y + .8; } }
        var zr0 = wallU ? info.fl[0].zG - .6 : info.fl[0].zH - 1.7;
        /* risers: supply and return, insulated, the full height of the building */
        S.pipe([[rX, .3, zr0], [rX, BH - .3, zr0]], .22, { c: C.pipeS, L: 'int', k: 'pipes', m: M.insul }); S.pipe([[rX - .6, .3, zr0 - .5], [rX - .6, BH - .3, zr0 - .5]], .22, { c: C.pipeR, L: 'int', k: 'pipes', m: M.insul });
        if (A0.hx != null) { S.pipe([[srcX, srcY, zr0], [rX, srcY, zr0]], .22, { c: C.pipeS, L: 'int', k: 'pipes', m: M.insul }); S.pipe([[srcX + .9, srcY + .6, zr0 - .5], [rX - .6, srcY + .6, zr0 - .5]], .22, { c: C.pipeR, L: 'int', k: 'pipes', m: M.insul }); }
        for (f = 0; f < nf; f++) {
          var FLc = info.fl[f], zr = wallU ? FLc.zG - .6 : FLc.zH - 1.7, yG = wallU ? f * H + Math.min(H - .8, 4.4) : f * H + H - 1.2, uu = [];
          FLc.halls.forEach(function (hi) { uu = uu.concat(hi.units); });
          if (!uu.length) continue;
          var xa = Math.min.apply(null, uu.map(function (u) { return u[0]; })), xb = rX;
          S.pipe([[rX, yG, zr], [xa, yG, zr]], .14, { c: C.pipeS, L: 'int', k: 'pipes', f: 0, m: M.insul }); S.pipe([[rX - .6, yG + .45, zr - .5], [xa, yG + .45, zr - .5]], .14, { c: C.pipeR, L: 'int', k: 'pipes', f: 0, m: M.insul });
          uu.forEach(function (u, ui) {
            var zz = wallU ? u[2] - 1.2 : u[2] + .4;
            S.pipe([[u[0], yG, zr], [u[0], yG, zz], [u[0], u[1] + .4, zz]], .05, { c: C.pipeS, L: 'int', k: 'pipes', f: 0 }); S.pipe([[u[0] + .35, yG + .45, zr - .5], [u[0] + .35, yG + .45, zz], [u[0] + .35, u[1] + .7, zz]], .05, { c: C.pipeR, L: 'int', k: 'pipes', f: 0 });
            S.box(u[0] - .12, yG - .12, zr + .25, u[0] + .12, yG + .12, zr + .45, { c: C.steel, L: 'int', k: 'pipes', fg: NOEDGE });
            if (full || ui < 2) {
              S.flow(gCHW, [[u[0], yG, zr], [u[0], yG, zz], [u[0], u[1], zz]], .07, FC.chws, o2({ L: 'int', f: 0 }, 'crah'));
              S.flow(gCHW, [[u[0] + .35, u[1] + .3, zz], [u[0] + .35, yG + .45, zz], [u[0] + .35, yG + .45, zr - .5]], .07, FC.chwr, o2({ L: 'int', f: 0 }, 'crah'));
            }
          });
          if (full || f === X.fTop) {
            S.flow(gCHW, [[srcX, srcY, z0 + BW / 2], [srcX, srcY, zr0], [rX, srcY, zr0], [rX, yG, zr], [xa, yG, zr]], .2, FC.chws, o2(SP, 'pipes'));
            S.flow(gCHW, [[xa, yG + .45, zr - .5], [rX - .6, yG + .45, zr - .5], [rX - .6, srcY + .6, zr0 - .5], [srcX + .9, srcY + .6, zr0 - .5], [srcX + .9, srcY + .6, z0 + BW / 2]], .2, FC.chwr, o2(SP, 'pipes'));
          }
          if (full && f === X.fTop) { S.tag(gCHW, [xa + 3, yG + 1.4, zr], T('Chilled water supply ' + tS + ' °C →', '冷冻水供水' + tS + ' °C →')); S.tag(gCHW, [rX - 4, yG + 1.9, zr - .5], T('← return ' + tR + ' °C to the chillers', '← 回水' + tR + ' °C至冷机')); }
        }
        /* plant annex: chillers' evaporators on the CHW headers, condensers on the CW headers; towers; thermal storage; economiser */
        if (A0.hx != null) {
          A0.ch.forEach(function (q, ix) {
            var cx = q[0] + pl.chL / 2, cz = q[1];
            S.pipe([[cx - 1, .9, cz + pl.chW * .28], [cx - 1, srcY, cz + pl.chW * .28], [srcX, srcY, cz + pl.chW * .28]], .1, { c: C.pipeS, L: 'int', k: 'chiller' });
            S.pipe([[cx + 1, .9, cz + pl.chW * .28], [cx + 1, srcY + .6, cz + pl.chW * .28], [srcX + .9, srcY + .6, cz + pl.chW * .28]], .1, { c: C.pipeR, L: 'int', k: 'chiller' });
            if (pl.wcc) { S.pipe([[cx - 1, .9, cz + pl.chW * .72], [cx - 1, pl.CUPH - .6, cz + pl.chW * .72]], .1, { c: C.pipeC, L: 'int', k: 'cwp' }); S.pipe([[cx + 1, .9, cz + pl.chW * .72], [cx + 1, pl.CUPH - .3, cz + pl.chW * .72]], .1, { c: rgb('#E08A5A'), L: 'int', k: 'cwp' }); }
          });
          var tw = info.roof.items.filter(function (it) { return it.k === 'tower'; });
          if (pl.wcc && tw.length && A0.ch[0]) {
            var ch0 = A0.ch[0], ty = (full ? 1 : 1);
            tw.slice(0, full ? tw.length : 2).forEach(function (t0, ti) {
              var tx1 = t0.x + t0.w / 2, tz1 = t0.z + t0.d / 2, zc = ch0[1] + pl.chW + .2 + (ti % 3) * .1;
              S.pipe([[x1 + .6, BH + .9, zc], [tx1, BH + .9, zc], [tx1, BH + .9, tz1]], .12, { c: C.pipeC, L: 'roof', k: 'tower', f: nf });
              if (ti < (full ? 3 : 1)) {
                S.flow(gCW, [[ch0[0] + pl.chL / 2, 1.2, ch0[1] + pl.chW], [x1 + .6, 1.2, ch0[1] + pl.chW], [x1 + .6, BH + 1.2, ch0[1] + pl.chW], [tx1, BH + 1.2, ch0[1] + pl.chW], [tx1, BH + 1.2, tz1], [tx1, BH + 2.4, tz1]], .22, FC.cws, o2(SP, 'tower'));
                S.flow(gCW, [[tx1 + 1.2, BH + .9, tz1], [tx1 + 1.2, BH + .9, ch0[1] + pl.chW + .7], [x1 + 1.3, BH + .9, ch0[1] + pl.chW + .7], [x1 + 1.3, .9, ch0[1] + pl.chW + .7], [ch0[0] + pl.chL / 2, .9, ch0[1] + pl.chW + .7]], .22, FC.cwr, o2(SP, 'tower'));
              }
            });
            S.pipe([[x1 + .6, 1.2, ch0[1] + pl.chW], [x1 + .6, BH + .9, ch0[1] + pl.chW]], .2, { c: C.pipeC, L: 'site', k: 'cwp', m: M.insul }); S.pipe([[x1 + 1.3, .9, ch0[1] + pl.chW + .7], [x1 + 1.3, BH + .9, ch0[1] + pl.chW + .7]], .2, { c: rgb('#E08A5A'), L: 'site', k: 'cwp', m: M.insul });
            if (full) { S.tag(gCW, [x1 + 1, BH + 3, ch0[1] + pl.chW], T('Condenser water ' + F1(cws + 5.5, 1) + ' °C → towers', '冷却水' + F1(cws + 5.5, 1) + ' °C → 冷却塔')); S.tag(gCW, [tw[0].x + tw[0].w / 2, BH + 7.5, tw[0].z], T('Towers return ' + F1(cws, 1) + ' °C (wet-bulb ' + F1(wb, 1) + ' °C)', '冷却塔出水' + F1(cws, 1) + ' °C（湿球' + F1(wb, 1) + ' °C）')); }
            tw.slice(0, full ? 12 : 3).forEach(function (t0) { if (t0.top) S.emitter({ type: 'plume', gr: gPl, p: [t0.top[0], t0.top[1], t0.top[2]], r: t0.top[3], n: 14, rise: 2.6, life: 5, size: 2.2, c: [242, 246, 250], a: 110, L: 'roof', f: nf }); });
          }
          if (info.east.tes) { var te = info.east.tes; S.pipe([[te[0], 1.2, te[1]], [A0.x1 + .5, 1.2, te[1]]], .2, { c: C.pipeS, L: 'site', k: 'tes', m: M.insul }); S.flow(gTES, [[te[0], 1.2, te[1]], [A0.x1 + .5, 1.2, te[1]], [A0.x1 - .5, srcY, te[1]], [srcX, srcY, te[1]]], .2, FC.chws, { L: 'site', f: 0, k: 'tes' }); if (full) S.tag(gTES, [te[0], pl.tesH + 2, te[1]], T('Stored chilled water carries the load while chillers restart', '蓄冷水在冷机重启期间承担负荷')); }
          if (pl.wcc) S.flow(gPHE, [[A0.x0 + 2, 2.4, z0 + BW - 3], [A0.x0 + 2, srcY, z0 + BW - 3], [srcX, srcY, z0 + BW - 3]], .14, FC.chws, { L: 'int', f: 0, k: 'phe' });
          if (info.east.mkp && pl.wcc && tw.length) { var mk = info.east.mkp, tw2 = tw[0]; S.pipe([[mk[0], 3.8, mk[1]], [mk[0], BH + .8, mk[1]], [tw2.x + tw2.w, BH + .8, mk[1]], [tw2.x + tw2.w, BH + .8, tw2.z + tw2.d / 2]], .08, { c: C.pipeG, L: 'site', k: 'makeup' }); S.flow(gMKP, [[mk[0], 3.8, mk[1]], [mk[0], BH + .8, mk[1]], [tw2.x + tw2.w, BH + .8, mk[1]], [tw2.x + tw2.w, BH + .8, tw2.z + tw2.d / 2]], .1, FC.mkp, o2(SP, 'makeup')); }
        }
      }
      /* liquid cooling: facility water from the dry coolers down a riser to every floor's CDUs; technology loop to the racks */
      if (liq) {
        var dcs = info.roof.items.filter(function (it) { return it.k === 'dry'; }).concat(info.east.items.filter(function (it) { return it.k === 'dry'; })), dc = dcs[0], fx = x1 - 2.4;
        for (f = 0; f < nf; f++) {
          var FLd = info.fl[f], cd = []; FLd.halls.forEach(function (hi) { cd = cd.concat(hi.cdus); });
          if (!cd.length) continue;
          var zc2 = FLd.halls[0].hz1 - (G.PER || 0) - .4, yF2 = f * H + H - 1.2, xmin = Math.min.apply(null, cd.map(function (q) { return q[0]; }));
          S.pipe([[fx, yF2, zc2], [xmin, yF2, zc2]], .13, { c: C.pipeF, L: 'int', k: 'pipes', m: M.insul }); S.pipe([[fx - .6, yF2 + .45, zc2 - .45], [xmin, yF2 + .45, zc2 - .45]], .13, { c: C.pipeFR, L: 'int', k: 'pipes', m: M.insul });
          cd.forEach(function (q) { S.pipe([[q[0], yF2, zc2], [q[0], q[1] + .2, zc2]], .045, { c: C.pipeF, L: 'int', k: 'cdu' }); S.pipe([[q[0] + .3, yF2 + .45, zc2 - .45], [q[0] + .3, q[1] + .2, zc2 - .45]], .045, { c: C.pipeFR, L: 'int', k: 'cdu' }); });
          if (dc && (full || f === X.fTop)) {
            S.flow(gFW, [[dc.x + dc.w / 2, dc.y + .8, dc.z + dc.d / 2], [fx, dc.y + .8, dc.z + dc.d / 2], [fx, yF2, dc.z + dc.d / 2], [fx, yF2, zc2], [xmin, yF2, zc2]], .18, FC.fws, o2(SP, 'dry'));
            S.flow(gFW, [[xmin, yF2 + .45, zc2 - .45], [fx - .6, yF2 + .45, zc2 - .45], [fx - .6, dc.y + 1.3, zc2 - .45], [fx - .6, dc.y + 1.3, dc.z + dc.d / 2 + .6], [dc.x + dc.w / 2, dc.y + 1.3, dc.z + dc.d / 2 + .6]], .18, FC.fwr, o2(SP, 'dry'));
            if (full && f === X.fTop) { S.tag(gFW, [xmin + 3, yF2 + 1.4, zc2], T('Facility water 32 °C → CDUs', '设施水32 °C → CDU')); S.tag(gFW, [dc.x + dc.w / 2, dc.y + 3.6, dc.z], T('Dry coolers: 42 °C water out to air, no evaporation', '干冷器：42 °C水向空气散热、不耗水')); }
          }
          FLd.halls.slice(0, full ? 4 : 1).forEach(function (hi, hix) {
            hi.pods.slice(0, full ? 6 : 2).forEach(function (pd, ix) {
              if (!hi.cdus.length) return;
              var c0 = hi.cdus[ix % hi.cdus.length], yM = hi.y + rh + .45, xm = pd.px + rd * .5;
              S.flow(gTCS, [[c0[0], c0[1], c0[2]], [c0[0], yM + .4, c0[2]], [xm - .12, yM + .4, c0[2]], [xm - .12, yM, pd.zA], [xm - .12, yM, pd.za]], .07, FC.tcs, o2(IN(f), 'manifold'));
              S.flow(gTCS, [[xm + .12, yM + .02, pd.za], [xm + .12, yM + .02, pd.zA], [xm + .12, yM + .6, c0[2] + .3], [c0[0] + .3, yM + .6, c0[2] + .3], [c0[0] + .3, c0[1], c0[2] + .3]], .07, FC.tcr, o2(IN(f), 'manifold'));
            });
            if (full && hix === 0 && f === X.fTop && hi.pods[0]) { S.tag(gTCS, [hi.pods[0].px, hi.y + rh + 1.4, hi.pods[0].za], T('Coolant 35 °C → cold plates → 45 °C back to the CDU', '冷却液35 °C → 冷板 → 45 °C回CDU')); }
          });
        }
        dcs.slice(0, full ? 12 : 3).forEach(function (it) { (it.fans || []).slice(0, 2).forEach(function (fq) { S.emitter({ type: 'plume', gr: gWm, p: [fq[0], fq[1], fq[2]], r: fq[3], n: 5, rise: 3.2, life: 2.2, size: 1, c: [246, 160, 120], a: 90, L: it.y > 1 ? 'roof' : 'site', f: it.y > 1 ? nf : 0 }); }); });
        /* residual air on air-cooled trim chillers */
        if (air === 'ACCH') {
          var ach = info.roof.items.concat(info.east ? info.east.items : []).filter(function (it) { return it.k === 'achill'; })[0], FLt = info.fl[X.fTop], uu2 = []; FLt.halls.forEach(function (hi) { uu2 = uu2.concat(hi.units); });
          if (ach && uu2.length) { var zr2 = wallU ? FLt.zG - .6 : FLt.zH - 1.7, yG2 = X.fTop * H + Math.min(H - .8, 4.4);
            S.flow(gCHW, [[ach.x + ach.w / 2, ach.y + .8, ach.z + ach.d / 2], [x1 - 2.6, ach.y + .8, ach.z + ach.d / 2], [x1 - 2.6, yG2, zr2], [uu2[0][0], yG2, zr2]], .16, FC.chws, o2(SP, 'pipes'));
            S.flow(gCHW, [[uu2[0][0], yG2 + .5, zr2 - .4], [x1 - 3.2, yG2 + .5, zr2 - .4], [x1 - 3.2, ach.y + 1.3, ach.z + ach.d / 2 + .6], [ach.x + ach.w / 2, ach.y + 1.3, ach.z + ach.d / 2 + .6]], .16, FC.chwr, o2(SP, 'pipes')); }
        }
      }
      if (!liq && air === 'ACCH') info.roof.items.filter(function (it) { return it.k === 'achill'; }).slice(0, full ? 8 : 2).forEach(function (it) { (it.fans || []).slice(0, 2).forEach(function (fq) { S.emitter({ type: 'plume', gr: gWm, p: [fq[0], fq[1], fq[2]], r: fq[3], n: 5, rise: 3.2, life: 2.2, size: 1, c: [246, 160, 120], a: 90, L: 'roof', f: nf }); }); });

      /* ---------------------------------------------------------------- fibre inside: entrance room → MDA → riser → hall switches → trays over the rows */
      var mda = info.fl[0].net.mda, fr = x0 + CORE + .3;
      if (mda) for (f = 0; f < nf; f++) {
        var FLn = info.fl[f], yt = f * H + H - .9, zt = FLn.zS + 1.6;
        S.pipe([[fr, .5, zt], [fr, BH - .5, zt]], .06, { c: C.tray, L: 'int', k: 'fibre' });
        FLn.net.hda.forEach(function (hd, hix) {
          var hi = hd[3], pd = hi.pods[0];
          S.box(fr, yt - .05, zt - .25, hd[0], yt + .05, zt + .25, { c: C.tray, L: 'int', k: 'fibre', f: f, m: M.tray, s: 1 + 4 + 8 });
          if ((full && hix < 3) || (!full && hix < 1 && f === X.fTop)) S.flow(gFib, [[mda[0], mda[1], mda[2]], [fr, .5 + .4, zt], [fr, yt, zt], [hd[0], yt, zt], [hd[0], hd[1], hd[2]], pd ? [pd.px - G.COLD / 2, hi.y + rh + 1.85, hd[2]] : hd, pd ? [pd.px - G.COLD / 2, hi.y + rh + 1.85, pd.za] : hd], .08, FC.data, { L: 'span', k: 'fibre' });
          if (full && hix === 0 && f === X.fTop) { S.tag(gFib, [hd[0], hd[1] + 1, hd[2]], T('Hall switches (HDA)', '机房交换机（HDA）')); if (pd) S.tag(gFib, [pd.px, hi.y + rh + 2.6, pd.za + 1], T('Fibre trays → top-of-rack switches → servers', '光纤桥架 → 机柜顶部交换机 → 服务器')); }
        });
      }
      /* ---------------------------------------------------------------- monitoring: each building's BMS / EPMS to the NOC */
      [[x0 + BL / 2, BH + 2, z0 + BW / 2], [x0 + BL / 2, 3, z0 - 6]].slice(0, full ? 2 : 1).forEach(function (q) {
        var mid = [(q[0] + nocP[0]) / 2, Math.max(q[1], nocP[1]) + 14, (q[2] + nocP[2]) / 2], pts = [];
        for (var s3 = 0; s3 <= 16; s3++) { var t4 = s3 / 16, u4 = 1 - t4; pts.push([u4 * u4 * q[0] + 2 * u4 * t4 * mid[0] + t4 * t4 * nocP[0], u4 * u4 * q[1] + 2 * u4 * t4 * mid[1] + t4 * t4 * nocP[1], u4 * u4 * q[2] + 2 * u4 * t4 * mid[2] + t4 * t4 * nocP[2]]); }
        S.flow(gMon, pts, .08, FC.sig, { L: 'site', f: 0, k: 'noc' });
      });
      /* ---------------------------------------------------------------- air through the halls of this building */
      info.fl[X.fTop].halls.slice(0, full ? 2 : 1).forEach(function (hi, hix) { airStreams(X, hi, hix ? 5 : (full ? 8 : 4), gAir); });
    });
    S.mod = -1;
    S.tag(gMon, [nocP[0], 6, nocP[2]], T('NOC: BMS, EPMS, DCIM and fire alarms, 24/7', 'NOC：BMS、EPMS、DCIM与火警，7×24'));
    S.tag(gAl, [OFC.fap[0], 3.2, OFC.fap[2]], T('Fire alarm control panel: detection → release', '火灾报警控制器：探测 → 释放'));
    /* plumes from the other parts of the campus, monitoring of the MV room and fire pumps */
    [[X.sub.mvx0 + X.sub.mvW / 2, 5.5, X.sub.mvz0 + X.sub.mvL / 2], [fp.fpx + 5, 4.8, fp.fpz + 4.5]].forEach(function (q) {
      var mid = [(q[0] + nocP[0]) / 2, Math.max(q[1], nocP[1]) + 14, (q[2] + nocP[2]) / 2], pts = [];
      for (var s4 = 0; s4 <= 16; s4++) { var t5 = s4 / 16, u5 = 1 - t5; pts.push([u5 * u5 * q[0] + 2 * u5 * t5 * mid[0] + t5 * t5 * nocP[0], u5 * u5 * q[1] + 2 * u5 * t5 * mid[1] + t5 * t5 * nocP[1], u5 * u5 * q[2] + 2 * u5 * t5 * mid[2] + t5 * t5 * nocP[2]]); }
      S.flow(gMon, pts, .08, FC.sig, { L: 'site', f: 0, k: 'noc' });
    });
    /* ---------------------------------------------------------------- the showcase hall: heat-exchanger cutaways, smoke, gas, sprinklers, security route */
    showcase(X, { gCHW: gCHW, gFW: gFW, gTCS: gTCS, gRf: gRf, gAir: gAir, gSm: gSm, gAg: gAg, gSp: gSp, gSec: gSec, tS: tS, tR: tR, aS: aS, aR: aR, cws: cws });
  }
  /* air streams: supply → cold aisle → through the racks → contained hot aisle → ceiling → back to the units */
  function airStreams(X, hi, per, gAir) {
    var S = X.S, G = X.G, rd = X.rd, unit = X.unit, paths = [], yLo = hi.y + .9, yC = hi.yC - .6, src = unit === 'fanwall' ? 'wall' : (unit === 'inrow' ? 'row' : 'floor');
    hi.pods.forEach(function (pd) {
      var xc = pd.px - G.COLD / 2, xhc = (pd.xh0 + pd.xh1) / 2;
      for (var k3 = 0; k3 < 3; k3++) {
        var zf = pd.za + (k3 + .5) * (pd.zA - pd.za) / 3, yr = hi.y + .6 + k3 * .5;
        [[xc, pd.px + rd * .5, 1], [pd.xh1 + rd + G.COLD / 2, pd.xh1 + rd * .5, -1]].forEach(function (sd, six) {
          if (six && !pd.nB) return;
          var xa = sd[0], xr = sd[1], pts;
          if (src === 'wall') pts = [[xa, yLo, hi.hz0 - .2], [xa, yLo, zf - 1.2], [xa + .3 * sd[2], yr, zf], [xr, yr, zf], [xhc, yr + .2, zf], [xhc, yC, zf], [xhc, yC, hi.hz0 - 1.4], [xhc, hi.y + 1.2, hi.hz0 - 1.9]];
          else if (src === 'floor') pts = [[xa, hi.y - .25, hi.hz1 - 1.5], [xa, hi.y - .25, zf], [xa, yr, zf], [xr, yr, zf], [xhc, yr + .2, zf], [xhc, yC, zf], [xhc, yC, hi.hz1 - 1.2], [xhc, hi.y + 2, hi.hz1 - .9]];
          else pts = [[xa, yr, zf - .8], [xr, yr, zf], [xhc, yr + .2, zf], [xhc, yr + .2, zf + .8], [xa, yr, zf + .8]];
          paths.push({ pts: pts, hi: src === 'row' ? 1 : 3 });
        });
      }
    });
    S.emitter({ type: 'stream', gr: gAir, f: hi.f, L: 'int', paths: paths, per: per, spd: X.liq ? 1.6 : 2.4, size: .32, c0: X.AIRC, c1: X.AIRH, a: 150 });
  }
  /* heat-exchanger cutaways and the fire sequence in the showcase hall; the visitor's route through the security layers */
  function showcase(X, o) {
    var S = X.S, G = X.G, m0 = X.m0, info = X.MODS[0], FL = info.fl[X.fTop], hi = FL.halls[0], A0 = info.an, pl = X.pl, rd = X.rd, rh = X.rh, H = X.H;
    S.mod = 0;
    if (hi) {
      var tag = function (gr, p, en, zh) { S.tag(gr, p, T(en, zh), { L: 'int', f: X.fTop }); };
      /* fan wall coil: hot air in from the gallery, through the coil, cold air out; water warms from supply to return in the coil */
      if (X.unit === 'fanwall' && hi.units[0] && !X.liq) {
        var u = hi.units[0], cx = u[0], cy = u[1], cz = u[2] - .75, pts = [];
        for (var i = 0; i < 7; i++) { pts.push([cx - 1.1, cy - 1.4 + i * .45, cz + (i % 2 ? .25 : -.25)]); pts.push([cx + 1.1, cy - 1.4 + i * .45, cz + (i % 2 ? .25 : -.25)]); }
        S.flow(o.gCHW, pts.slice(0, 7), .045, X.FC.chws, { L: 'int', f: X.fTop, k: 'crah' }); S.flow(o.gCHW, pts.slice(6), .045, X.FC.chwr, { L: 'int', f: X.fTop, k: 'crah' });
        var ap = []; for (var j = 0; j < 5; j++) { var xx = cx - 1 + j * .5; ap.push({ pts: [[xx, cy - .4 + j * .2, cz - 2.6], [xx, cy - .4 + j * .2, cz - .3], [xx, cy - .4 + j * .2, cz + .3], [xx, cy - .6, cz + 2.4]], hi: 2 }); }
        S.emitter({ type: 'stream', gr: o.gCHW, f: X.fTop, L: 'int', paths: ap, per: 6, spd: 1.8, size: .3, c0: X.AIRH, c1: X.AIRC, a: 170 });
        tag(o.gCHW, [cx, cy + 2.4, cz], 'Coil: return air ' + o.aR + ' °C → supply ' + o.aS + ' °C; water ' + o.tS + ' → ' + o.tR + ' °C', '盘管：回风' + o.aR + ' °C → 送风' + o.aS + ' °C；水' + o.tS + ' → ' + o.tR + ' °C');
      }
      /* CDU: the plate heat exchanger between the facility water and the technology coolant */
      if (X.liq && hi.cdus[0]) {
        var c0 = hi.cdus[0];
        S.box(c0[0] - .5, c0[1] + .1, c0[2] - .5, c0[0] + .5, c0[1] + 1.1, c0[2] + .5, { c: C.cduF, a: .35, L: 'int', k: 'cdu', f: X.fTop, m: M.contain });
        S.box(c0[0] - .3, c0[1] + .2, c0[2] - .2, c0[0] + .3, c0[1] + .9, c0[2] + .2, { c: C.dry, L: 'int', k: 'cdu', f: X.fTop, m: M.fins });
        S.flow(o.gFW, [[c0[0] - .25, c0[1] + 1.6, c0[2] - .1], [c0[0] - .25, c0[1] + .3, c0[2] - .1], [c0[0] + .25, c0[1] + .3, c0[2] - .1], [c0[0] + .25, c0[1] + 1.6, c0[2] - .1]], .04, X.FC.fws, { L: 'int', f: X.fTop, k: 'cdu' });
        S.flow(o.gTCS, [[c0[0] + .25, c0[1] + 1.6, c0[2] + .1], [c0[0] + .25, c0[1] + .3, c0[2] + .1], [c0[0] - .25, c0[1] + .3, c0[2] + .1], [c0[0] - .25, c0[1] + 1.6, c0[2] + .1]], .04, X.FC.tcs, { L: 'int', f: X.fTop, k: 'cdu' });
        tag(o.gTCS, [c0[0], c0[1] + 2.6, c0[2]], 'CDU heat exchanger: coolant 45 → 35 °C, facility water 32 → 42 °C', 'CDU换热器：冷却液45 → 35 °C，设施水32 → 42 °C');
      }
      /* smoke at a rack, clean agent filling the hall, sprinkler water from the heads */
      var pd0 = hi.pods[0];
      if (pd0) {
        S.emitter({ type: 'plume', gr: o.gSm, p: [pd0.px + rd * .5, hi.y + rh + .1, (pd0.za + pd0.zA) / 2], r: .3, n: 24, rise: .8, life: 6, size: .9, c: [120, 124, 136], a: 120, L: 'int', f: X.fTop, cap: hi.yC - .2 });
        S.emitter({ type: 'cloud', gr: o.gAg, f: X.fTop, L: 'int', box: [hi.hx0 + .5, hi.y + .2, hi.hz0 + .5, hi.hx1 - .5, hi.yC - .3, hi.hz1 - .5], n: 260, size: 1.4, c: [236, 236, 248], a: 70 });
        var heads = []; hi.pods.slice(0, 6).forEach(function (pd) { for (var zz = pd.za; zz < pd.zA; zz += 3) heads.push([pd.px - G.COLD / 2 + .45, hi.yC - .3, zz]); });
        S.emitter({ type: 'spray', gr: o.gSp, f: X.fTop, L: 'int', heads: heads.slice(0, 40), n: 6, size: .22, c: [80, 160, 230], a: 200, floor: hi.y });
        tag(o.gSm, [pd0.px, hi.yC + .4, pd0.za], 'Smoke drawn into the sampling pipes → detector', '烟雾被吸入采样管 → 探测器');
        tag(o.gAg, [(hi.hx0 + hi.hx1) / 2, hi.yC + .4, (hi.hz0 + hi.hz1) / 2], 'Clean agent floods the room in ≤ 10 s', '洁净气体≤10 s内充满房间');
        tag(o.gSp, [(hi.hx0 + hi.hx1) / 2, hi.yC + .4, hi.hz1 - 2], 'Pre-action: water only after detection and a sprinkler opens', '预作用：探测确认且喷头开启后才放水');
      }
    }
    /* chiller cutaway: evaporator and condenser shells see-through, refrigerant between them */
    if (A0 && A0.ch && A0.ch[0] && pl.wcc) {
      var q = A0.ch[0], x = q[0], z = q[1], l = pl.chL, w = pl.chW, r = w * .24, yb = .15 + .3 + r + .05;
      S.flow(o.gCHW, [[x + .3, yb, z + w * .28], [x + l - .3, yb, z + w * .28]], r * .55, rgb('#2A9FD8'), { L: 'int', f: 0, k: 'chiller', a: 140 });
      S.flow(o.gCHW, [[x + l - .3, yb, z + w * .72], [x + .3, yb, z + w * .72]], r * .55, rgb('#4A6FD0'), { L: 'int', f: 0, k: 'chiller', a: 140 });
      S.flow(o.gRf, [[x + l * .3, yb + r, z + w * .28], [x + l * .5, pl.chH, z + w * .5], [x + l * .7, yb + r, z + w * .72], [x + l * .5, yb - r * .3, z + w * .5], [x + l * .3, yb + r, z + w * .28]], .07, PUR, { L: 'int', f: 0, k: 'chiller' });
      S.tag(o.gCHW, [x + l / 2, pl.chH + 1.6, z + w / 2], T('Chiller: evaporator ' + o.tR + ' → ' + o.tS + ' °C, condenser ' + F1(o.cws, 1) + ' → ' + F1(o.cws + 5.5, 1) + ' °C', '冷机：蒸发器' + o.tR + ' → ' + o.tS + ' °C，冷凝器' + F1(o.cws, 1) + ' → ' + F1(o.cws + 5.5, 1) + ' °C'), { L: 'int', f: 0 });
    }
    /* security: a visitor from the gate through the security layers to a rack (the person is animated by sim3d-life.js) */
    var st = X.site, ofc = X.ofc, F0 = FL, BW = X.BW, BL = X.BL, CORE = X.CORE, yT = X.fTop * H;
    var lx2 = ofc[4] + 4, oz1b = ofc[3] - 4, oz0b = ofc[1], dX = m0.x + CORE + 2.3, zCor = (F0.zS + m0.z + BW) / 2, coreX = m0.x + CORE / 2 + .4;
    var sec = [[st.gateX, .4, st.fz1 + 8], [st.gateX, .4, st.fz1 - 6], [st.gateX, .4, st.pz0 - 2], [lx2, .4, st.pz0 - 2], [lx2, .4, oz1b + 2.5], [lx2, .4, oz1b - 1.5], [lx2, .4, oz0b + 1.4], [dX, .4, oz0b + 1.4], [dX, .4, m0.z + BW - 1.8], [coreX, .4, m0.z + BW - 1.8], [coreX, .4, m0.z + BW - 6.5], [coreX, yT + .4, m0.z + BW - 6.5], [coreX, yT + .4, zCor]];
    if (hi) sec.push([hi.hx0 + 1.6, yT + .4, zCor], [hi.hx0 + 1.6, yT + .4, hi.hz1 - .6], [hi.pods[0].px - G.COLD / 2, yT + .4, hi.hz1 - .6], [hi.pods[0].px - G.COLD / 2, yT + .4, (hi.pods[0].za + hi.pods[0].zA) / 2]);
    S.flow(o.gSec, sec, .12, X.FC.sec, { L: 'span', f: 0, k: 'access' });
    X.secPath = sec;
    S.tag(o.gSec, [st.gateX, 3, st.fz1], T('L1–L2: fence and gate — badge and vehicle check', 'L1–L2：围栏与大门——证件与车辆检查'));
    S.tag(o.gSec, [lx2, 3.4, oz1b - 1.5], T('L3–L4: lobby and mantrap — one person per badge', 'L3–L4：大堂与防尾随门——一卡一人'));
    if (hi) S.tag(o.gSec, [hi.hx0 + 1.6, yT + 3, hi.hz1 - .6], T('L5–L7: hall door, cage, rack lock', 'L5–L7：机房门、笼位、机柜锁'), { L: 'int', f: X.fTop });
    S.mod = -1;
  }

  g.DC3DSys = { substation: substation, firePlant: firePlant, incoming: incoming, systems: systems };
})(window);
