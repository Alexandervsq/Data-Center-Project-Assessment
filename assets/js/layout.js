/* Building layout study (site v3.5, 2026-12): how many data-hall buildings and how many storeys a design needs.
 * One planner serves the study and the 3D model of the simulation:
 *   geom(c)        hall geometry of the design: racks → rows → pods → halls, the air-side units, the plant items
 *   plan(c, n, b)  the plan of one data-hall building for n storeys when the design is split into b buildings:
 *                  length × depth, halls per floor, electrical bands A | B, mechanical gallery, cores, the plant annex,
 *                  the rooftop plant (what does not fit goes to a cooling yard), transformer and generator yards, fuel
 *   study(c)       for 1 … the highest sensible number of storeys, the fewest buildings that keep every building within
 *                  the size limits of its facility type; land, site works, structure, roofs, lifts, risers, per-building
 *                  and external cabling costs; a recommendation with its reasons.
 * Land uses the formula of the assessment engine (footprint ÷ KDB, or (footprint + yards + substation) × 1.6) so the
 * study and the assessment show the same hectares; cost differences are indicative (planning accuracy ±25–30 %).
 * Public API: window.DCLayout = { geom, plan, study, maxStoreys, LIM }. */
(function (g) {
  'use strict';
  function cl(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function num(v, d) { v = +v; return isFinite(v) ? v : (d || 0); }
  function part(T, n, b) { return Math.floor(T * (b + 1) / n) - Math.floor(T * b / n); }

  /* size limits of one data-hall building by facility type: IT MW, footprint (m²), storeys */
  var LIM = {
    AI: { mw: 160, fp: 42000, n: 3 }, HYPER: { mw: 64, fp: 42000, n: 4 }, WHOLE: { mw: 48, fp: 25000, n: 4 },
    COLO: { mw: 30, fp: 15000, n: 6 }, GOV: { mw: 20, fp: 12000, n: 4 }, ENT: { mw: 10, fp: 8000, n: 4 },
    EDGE: { mw: 12, fp: 8000, n: 2 }, MOD: { mw: 10, fp: 8000, n: 2 }
  };
  var LMAX = 260;   /* longest building side, m: movement joints, escape distances, busway and pipe runs */
  function lim(type) { return LIM[type] || LIM.COLO; }
  function maxStoreys(c) {
    var sp = c.R.sp || {}, L0 = c.R.L || {}, load = sp.floorLoad || 15;
    var byLoad = load >= 25 ? 3 : (load >= 20 ? 4 : (num(L0.land) >= 1000 ? 8 : 6)), m = Math.min(lim(c.p.type).n, byLoad);
    if (L0.seis === 'high') m -= 1;
    return cl(m, 1, 8);
  }

  /* ------------------------------------------------------------------ hall geometry of the design */
  function geom(c) {
    var R = c.R, p = c.p || {}, el = R.el || {}, me = R.me || {}, cap = R.cap || {}, sp = R.sp || {}, cool = R.cool || {};
    var air = cool.airTech, liq = cool.tech === 'DLC' || cool.tech === 'IMM', halls = Math.max(1, Math.round(sp.halls || 1));
    var rw = cl(num(p.rackW, 600) / 1000, .5, 1), rd = cl(num(p.rackD, 1200) / 1000, .9, 1.4);
    var hdR = Math.max(0, Math.round(num(cap.hdR))), stdR = Math.max(0, Math.round(cap.stdR != null ? num(cap.stdR) : num(cap.racks) - hdR)), rows = [];
    function spread(tot, n, hd) { for (var a = 0; a < n; a++) { var m = part(tot, n, a); if (m > 0) rows.push({ n: m, hd: hd }); } }
    if (hdR) spread(hdR, Math.max(1, Math.round(el.rowsHd || Math.ceil(hdR / (el.rowHd || 10)))), true);
    if (stdR) spread(stdR, Math.max(1, Math.round(el.rowsStd || Math.ceil(stdR / (el.rowStd || 20)))), false);
    if (!rows.length) rows.push({ n: 10, hd: false });
    halls = Math.min(halls, rows.length);
    var perHall = Math.ceil(rows.length / halls), maxN = 1; rows.forEach(function (r) { if (r.n > maxN) maxN = r.n; });
    var term = me.term || null;
    var unit = air === 'DX' ? 'crac' : (air === 'IEC' ? 'iec' : (term && term.id === 'ME-10' ? 'inrow' : (term && term.id === 'ME-07' ? 'crah' : 'fanwall')));
    var raised = !!sp.raised, HOT = 1.2, COLD = 1.8, ENDA = 2.4;
    var GAL = unit === 'fanwall' ? 3.8 : 0, PER = unit === 'crah' || unit === 'crac' ? 2.2 : 0, CDUZ = liq && hdR ? 3 : 0;
    var pitch = 2 * rd + HOT + COLD, pods = Math.max(1, Math.ceil(perHall / 2));
    var hallX = pods * pitch + COLD + 1.2, hallZ = maxN * rw + 2 * ENDA + PER + CDUZ;
    var hallHd = [], hdHalls = 0;
    for (var i = 0; i < halls; i++) { var hd = rows.slice(Math.floor(i * rows.length / halls), Math.floor((i + 1) * rows.length / halls)).some(function (r) { return r.hd; }); hallHd.push(hd); if (hd) hdHalls++; }
    var unitsT = air === 'DX' ? num(me.cracN) + num(me.cracR) : (air === 'IEC' ? num(me.iecN) + num(me.iecR) : (term ? num(term.n) + num(term.r) : 0));
    return { R: R, p: p, el: el, me: me, cap: cap, sp: sp, cool: cool, air: air, liq: liq, halls: halls, rows: rows, perHall: perHall, maxN: maxN, rw: rw, rd: rd, rh: Math.max(2, .18 + cl(num(p.rackU, 48), 36, 54) * .04445),
      unit: unit, raised: raised, HOT: HOT, COLD: COLD, ENDA: ENDA, GAL: GAL, PER: PER, CDUZ: CDUZ, pitch: pitch, pods: pods, hallX: hallX, hallZ: hallZ,
      hallHd: hallHd, hdHalls: hdHalls, unitsT: unitsT, cduT: num(me.cduN) + num(me.cduR), hdR: hdR, stdR: stdR };
  }
  function floorH(n, G) { return n === 1 ? 9 : (G.liq ? 7.2 : (G.raised ? 6.4 : 6.8)); }

  /* rooftop plant of one building; each type starts a new row, what does not fit goes to the cooling yard */
  function roofItems(G, b, nb) {
    var me = G.me, it = [], chS = me.chSize || 1000;
    function add(n, w, d, k) { for (var a = 0; a < n; a++) it.push({ w: w, d: d, k: k }); }
    var ctT = num(me.ctN) + num(me.ctR), dcT = num(me.dcN) + num(me.dcR), chT = num(me.chN) + num(me.chR);
    if (G.air === 'WCCH' && ctT) add(part(ctT, nb, b), 7, 7, 'tower');
    if (G.air === 'ACCH' && chT) add(part(chT, nb, b), cl(3 + chS / 300, 4.5, 12), 2.4, 'achill');
    if (dcT) add(part(dcT, nb, b), 12, 2.4, 'dry');
    if (G.air === 'DX') add(part(G.unitsT, nb, b), 2.6, 1.3, 'cond');
    if (G.air === 'IEC') add(part(G.unitsT, nb, b), 8, 3, 'iec');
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

  /* ------------------------------------------------------------------ the plan for n storeys and b buildings */
  function plan(c, n, b, G) {
    G = G || geom(c);
    var sp = G.sp, el = G.el, me = G.me, p = G.p, cap = G.cap, i;
    n = cl(Math.round(n || 1), 1, 8); b = cl(Math.round(b || 1), 1, G.halls);
    var hb = []; for (i = 0; i < b; i++) hb.push(part(G.halls, b, i));
    var hmax = Math.max.apply(null, hb), hpf = Math.max(1, Math.ceil(hmax / n)), H = floorH(n, G), BH = n * H;
    var CORE = hpf * G.hallX < 40 ? 5 : 7.5, WT = .3, L = hpf * G.hallX + (hpf - 1) * WT + 2 * CORE;
    var eF = num(sp.elecRoom) / (b * n), De = cl(eF / Math.max(10, L - 2 * CORE), 5, 160);
    var Dn = De >= 14 ? De / 2 : De, Ds = De >= 14 ? De / 2 : 0, Dc = 4.2, W = Dn + G.GAL + G.hallZ + Ds + Dc;
    /* plant annex: water-cooled chillers in pairs, pump bank, heat exchangers */
    var chT = num(me.chN) + num(me.chR), wcc = G.air === 'WCCH' && chT > 0, pmT = num(me.pumps), chS = me.chSize || 1000;
    var chL = cl(3.6 + chS / 900, 4.2, 8), chW = cl(1.5 + chS / 2600, 1.8, 3.2), chH = cl(1.9 + chS / 3500, 2.1, 3.2);
    var nChB = wcc ? Math.ceil(chT / b) : 0, chCols = 1, cupW = 0, CUPH = Math.min(Math.max(BH, 7.5), 9);
    if (wcc) { while (Math.ceil(nChB / (2 * chCols)) * (chW + 1.6) + 4.5 > W && chCols < 6) chCols++; cupW = chCols * (2 * chL + 2.8) + 1.6 + 3.6; }
    else if (pmT) cupW = 8;
    /* thermal storage and make-up water next to the annex */
    var tesV = num(me.tesM3) / b, tesD = tesV > 0 ? cl(Math.cbrt(4 * tesV / (Math.PI * 1.4)), 3, 14) : 0, tesH = tesV > 0 ? cl(tesV / (Math.PI * tesD * tesD / 4), 3, 22) : 0;
    var ctT = num(me.ctN) + num(me.ctR), mkp = G.air === 'WCCH' && ctT > 0;
    /* rooftop plant of the building that carries the most; the cooling yard takes the rest */
    var roofW = L - 2 * CORE - 3, roofD = W - 4, roofPk = [], yardW = 0, roofAll = 0, roofOn = 0;
    for (i = 0; i < b; i++) {
      var items = roofItems(G, i, b), pk = pack(items, roofW, roofD); roofPk.push(pk);
      roofAll += items.length; roofOn += pk.at.length;
      if (pk.over.length) { for (var yw = 12; yw < 600; yw += 6) if (!pack(pk.over, yw, W).over.length) break; yardW = Math.max(yardW, yw + 3); }
    }
    /* yards north of the building: transformer bays along the wall, then the generator rows */
    var gMax = Math.ceil(num(el.genTotal) / b), gs = num(el.genSize, 2000) / 1000;
    var gL = cl(6 + 3 * gs, 6.5, 14), gW = cl(2.2 + .3 * gs, 2.3, 3.2), gHt = cl(2.4 + .45 * gs, 2.6, 4), gP = gW + 1.8;
    var gPer = Math.max(1, Math.floor((L - 2) / gP)), gRows = gMax ? Math.ceil(gMax / gPer) : 0;
    var tMax = Math.ceil(num(el.txTotal) / b), ts = cl(2.4 + num(el.txSize, 2500) / 3200, 2.6, 3.6), tP = ts + 1.4;
    var tPer = Math.max(1, Math.floor((L - 2) / tP)), tRows = tMax ? Math.ceil(tMax / tPer) : 0;
    var tkMax = Math.ceil(num(el.tanks) / b), tk = el.tankSize || 50, tkD = cl(1.6 + tk / 60, 2, 4), tkL = cl(tk / (Math.PI * tkD * tkD / 4), 4, 18);
    var Dy = (tRows ? tRows * (ts + 1.6) + 2 : 0) + (gRows ? gRows * (gL + 3) : 0) + 3;
    var fuelW = tkMax ? tkMax * (tkD + 1.6) + 3 : 0;
    var eastW = Math.max(cupW + (tesD ? tesD + 4 : 0) + (mkp ? 6 : 0) + yardW, fuelW);
    /* campus grid of building modules */
    var cols = b <= 3 ? b : (b === 4 ? 2 : (b <= 9 ? 3 : 4)), GAP = 18, FRONT = 16;
    var mW = L + eastW + 2, mD = Dy + W + FRONT, mods = [];
    for (i = 0; i < b; i++) mods.push({ b: i, halls: hb[i], x: (i % cols) * (mW + GAP), z: Math.floor(i / cols) * (mD + GAP) + Dy });
    var rowsN = Math.ceil(b / cols), spanX = cols * mW + (cols - 1) * GAP, spanZ = rowsN * mD + (rowsN - 1) * GAP;
    /* external MV routes: substation west of the campus to every transformer yard (A + B circuits of 20 kV, ≈ 12 MVA each) */
    var cableLen = 0; mods.forEach(function (m) { cableLen += 40 + m.x + L / 2 + Math.abs(m.z - Dy - 10); });
    var mwB = num(cap.itMW) / b, circuits = Math.max(2, 2 * Math.ceil(mwB * 1.35 / 12));
    return { n: n, b: b, hb: hb, hpf: hpf, H: H, BH: BH, CORE: CORE, WT: WT, L: L, W: W, Dn: Dn, Ds: Ds, Dc: Dc, De: De,
      wcc: wcc, nChB: nChB, chCols: chCols, chL: chL, chW: chW, chH: chH, cupW: cupW, CUPH: CUPH, pmT: pmT,
      tesD: tesD, tesH: tesH, mkp: mkp, roofW: roofW, roofD: roofD, roofPk: roofPk, yardW: yardW, roofFit: roofAll ? roofOn / roofAll : 1,
      gMax: gMax, gL: gL, gW: gW, gHt: gHt, gP: gP, gPer: gPer, gRows: gRows, tMax: tMax, ts: ts, tP: tP, tPer: tPer, tRows: tRows,
      tkMax: tkMax, tkD: tkD, tkL: tkL, Dy: Dy, fuelW: fuelW, eastW: eastW, cols: cols, GAP: GAP, FRONT: FRONT, mW: mW, mD: mD, mods: mods,
      spanX: spanX, spanZ: spanZ, cableLen: cableLen, circuits: circuits, mwB: mwB,
      fp: L * W, maxRun: L + (n - 1) * H };
  }

  /* ------------------------------------------------------------------ the study */
  var COST = { works: 45, roof: 90, lift: 3e5, bldg: 1.8e6, cable: 260 };   /* USD per m² site | per m² roof | per goods lift | per building | per circuit-metre */
  function buildingsFor(c, n, G) {
    var p = G.p, lm = lim(p.type), itMW = num(G.cap.itMW, 1), phases = Math.max(1, Math.round(num(p.phases, 1)));
    var b = cl(Math.max(Math.ceil(itMW / lm.mw - 1e-9), Math.ceil(phases / 3)), 1, G.halls), pl = plan(c, n, b, G);
    while (b < G.halls && (pl.L > LMAX || pl.fp > lm.fp)) { b++; pl = plan(c, n, b, G); }
    return pl;
  }
  function study(c) {
    var G = geom(c), R = G.R, p = G.p, sp = G.sp, L0 = R.L || {}, itMW = num(G.cap.itMW, 1);
    var land = num(L0.land, 150), kdb = cl(num(p.kdb, 60), 20, 90) / 100, F = num(R.capex && R.capex.facility, itMW * 1e7);
    var cs = F * (G.liq ? .15 : .18), load = sp.floorLoad || 15, kL = load >= 25 ? .16 : (load >= 20 ? .13 : .10);
    var sF = L0.seis === 'high' ? 1.35 : (L0.seis === 'med' ? 1.15 : 1), lm = lim(p.type), mx = maxStoreys(c), nd = cl(Math.round(num(p.floors, 1)), 1, 8);
    var opts = [];
    for (var n = 1; n <= Math.max(mx, nd); n++) {
      var pl = buildingsFor(c, n, G), b = pl.b, fp = num(sp.gfa) / n, site = Math.max(fp / kdb, (fp + num(sp.yard) + num(sp.subst)) * 1.6);
      var lifts = n > 1 ? b * ((pl.fp < 3000 ? 1 : 2) + Math.floor((n - 1) / 2)) : 0;
      var k = { land: site * land, works: site * COST.works, struct: cs * kL * (n - 1) / n * sF, roof: fp * COST.roof, lifts: lifts * COST.lift,
        risers: F * .62 * .004 * (n - 1), bldg: b * COST.bldg, cable: pl.cableLen * pl.circuits * COST.cable };
      var total = 0; Object.keys(k).forEach(function (x) { total += k[x]; });
      var flags = [];
      if (n > mx) flags.push('storeys');
      if (num(p.siteArea) > 0 && site > p.siteArea) flags.push('site');
      if (pl.L > LMAX) flags.push('long');
      if (pl.fp > lm.fp) flags.push('big');
      opts.push({ n: n, b: b, pl: pl, site: site, fp: fp, k: k, total: total, flags: flags, ok: !flags.length, mwB: itMW / b, lifts: lifts, design: n === nd });
    }
    var ok = opts.filter(function (o) { return o.ok; }); if (!ok.length) ok = opts.slice();
    var min = Math.min.apply(null, ok.map(function (o) { return o.total; }));
    opts.forEach(function (o) { o.d = o.total - min; o.dp = o.d / F; });
    /* differences under 1.5 % of the facility cost are a tie at planning accuracy. Then the compact option wins for colocation,
       wholesale, hyperscale, government and enterprise buildings (land kept for expansion); AI campuses take the fewest
       buildings (one GPU cluster per building, shorter fabric runs), then the lower building (1.5 t racks, liquid piping);
       prefabricated edge sites stay low */
    var tie = .015 * F, band = ok.filter(function (o) { return o.d <= tie; });
    var rule = ['COLO', 'WHOLE', 'HYPER', 'GOV', 'ENT'].indexOf(p.type) >= 0 ? 'compact' : (p.type === 'AI' ? 'cluster' : 'low'), compact = rule === 'compact';
    var best = band.slice().sort(function (a, b) {
      if (rule === 'compact') return a.site - b.site || a.total - b.total;
      if (rule === 'cluster') return a.b - b.b || a.n - b.n || a.total - b.total;
      return a.n - b.n || a.total - b.total;
    })[0] || ok[0];
    var cheapest = ok.filter(function (o) { return o.total === min; })[0];
    var leastLand = ok.slice().sort(function (a, b) { return a.site - b.site; })[0];
    var design = opts.filter(function (o) { return o.design; })[0];
    best.best = true;
    return { opts: opts, best: best, cheapest: cheapest, leastLand: leastLand, design: design, mx: mx, lim: lm, LMAX: LMAX, F: F, land: land, tie: tie, compact: compact, rule: rule,
      load: load, seis: L0.seis || 'med', kdb: kdb, G: G, spare: num(p.siteArea) > 0 && design ? Math.max(0, p.siteArea - design.site) : 0 };
  }
  /* the plan the 3D model draws for the design (its storeys; preview: any n | b) */
  function designPlan(c, opt) {
    var G = geom(c), n = opt && opt.n ? opt.n : cl(Math.round(num(c.p.floors, 1)), 1, 8);
    var pl = opt && opt.b ? plan(c, n, opt.b, G) : buildingsFor(c, n, G);
    pl.G = G; return pl;
  }

  g.DCLayout = { geom: geom, plan: plan, study: study, designPlan: designPlan, maxStoreys: maxStoreys, LIM: LIM, LMAX: LMAX, floorH: floorH };
})(window);
