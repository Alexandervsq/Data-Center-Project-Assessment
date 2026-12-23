/* Project Technology Simulation — inside views (site v4.3, 2026-12). Each view is a small 3D scene at real scale that
   explains one system step by step: what flows where, what changes on the way and what each part does. The host (sim3d.js)
   swaps the campus for the view, lights the flows of the current step, moves the camera and shows the step text.
     rack     liquid-cooled AI rack: facility water → CDU plate exchanger → pumps → manifolds → quick disconnects →
              cold plates on GPUs and CPUs → return; residual air, 50 V DC busbar, leak detection
     air      air-cooled hall: fan wall (filters, chilled-water coil, EC fans) → cold aisle → servers → contained hot aisle
     chiller  water-cooled chiller (evaporator, compressor, condenser, expansion valve) and the cooling tower
     power    20 kV breaker → transformer → LV board and transfer switch → UPS → busway → power shelf → GPU; generator
     gis      a GIS bay cut open (busbars, disconnectors, breaker, CT, VT, earthing switches) and the main transformer
     fire     aspirating smoke detection, fire alarm panel, clean agent, pre-action sprinklers
     net      carrier fibre → entrance room → core network → spine → top-of-rack switch → server port
   Numbers come from the design where the engine has them (platform, temperatures, voltages); otherwise typical values are
   labelled as such. Public: window.DC3DInside = { list, build(id, ctx) }. */
(function (g) {
  'use strict';
  var GE = g.DC3DGeo; if (!GE) return;
  var C = GE.C, M = GE.M, rgb = GE.rgb, NOEDGE = GE.NOEDGE;
  var K = { fwS: rgb('#1E8FC0'), fwR: rgb('#E08A5A'), tcS: rgb('#22B8D8'), tcM: rgb('#F0A35A'), tcR: rgb('#E86B5E'), chS: rgb('#1FA5DA'), chR: rgb('#E8806E'), cwS: rgb('#4A6FD0'), cwR: rgb('#D9776A'),
    mv: rgb('#E39B1B'), lv: rgb('#F2C14E'), dc: rgb('#22C55E'), hv: rgb('#F4A62A'), refL: rgb('#3FA7E0'), refV: rgb('#E2725B'), refH: rgb('#F59E0B'), sig: rgb('#6366F1'), data: rgb('#8745ED'), dataO: rgb('#E94DA8'),
    fire: rgb('#DC2626'), oil: rgb('#D9A441'), gas: rgb('#94A3B8'), busA: rgb('#E39B1B'), busB: rgb('#3F8FD0') };
  var INK = rgb('#26303F'), ALU = rgb('#C9D2DA'), CU = rgb('#C47A4A'), CHIP = rgb('#1F2629'), PCB = rgb('#1E6B52'), TILE = rgb('#E3E7EE'), WHITE = rgb('#F3F5F8'), REDP = rgb('#C62828'),
    YEL = rgb('#E0B321'), SF6 = rgb('#B7BDC9'), CORE = rgb('#5B6472'), WIND = rgb('#B8733C'), GLOWO = rgb('#FF8A3D'), RED = rgb('#CE3331');
  var AIRC = rgb('#4CC3EA'), AIRH = rgb('#F2836F');
  function T(en, zh) { return [en, zh]; }
  function num(v, d) { v = +v; return isFinite(v) && v !== 0 ? v : d; }
  function F(v, d) { return (Math.round(v * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toLocaleString('en-US'); }

  /* ---------------------------------------------------------------- shared helpers */
  function kit(S) {
    var o = {};
    o.box = function (x0, y0, z0, x1, y1, z1, c, k, m, x) { var q = { c: c, L: 'site', k: k || 'site', m: m || 0 }; if (x) for (var a in x) q[a] = x[a]; S.box(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), q); };
    o.cyl = function (x, y, z, r, h, c, k, m, seg, a) { S.cyl(x, y, z, r, h, { c: c, L: 'site', k: k || 'site', m: m || 0, seg: seg || 12, a: a == null ? 1 : a }); };
    o.cylH = function (ax, s0, s1, w, y, r, c, k, m, seg, a) { S.cylH(ax, Math.min(s0, s1), Math.max(s0, s1), w, y, r, { c: c, L: 'site', k: k || 'site', m: m || 0, seg: seg || 12, a: a == null ? 1 : a }); };
    o.pipe = function (pts, r, c, k, m) { S.pipe(pts, r, { c: c, L: 'site', k: k || 'pipes', m: m || M.steel, seg: 8 }); };
    o.flow = function (gr, pts, r, c) { S.flow(gr, pts, r, c, { L: 'site', k: 'pipes' }); };
    o.both = function (gr, pts, r, c, pc) { o.pipe(pts, r * .78, pc || c); o.flow(gr, pts, r, c); };
    o.tag = function (gr, p, en, zh) { S.tag(gr, p, [en, zh], { L: 'site' }); };
    o.tip = function (b, en, zh, k) { S.pick(b, k || 'site', 0, 'site'); S.picks[S.picks.length - 1].tip = [en, zh]; };
    o.grp = function (name, spd, per, idle) { var id = S.group(name, { tags: [name], kind: 'in', spd: spd || 1.6, per: per || 3, pl: .32 }); S.groups[id].idle = idle !== false; return id; };
    o.screen = function (x0, y0, z0, x1, y1, z1) { o.box(x0, y0, z0, x1, y1, z1, C.screen, 'site', M.screen, { fg: NOEDGE }); };
    o.led = function (x, y, z, c) { o.box(x - .012, y - .012, z - .004, x + .012, y + .012, z + .004, c, 'site', M.glow, { fg: NOEDGE }); };
    o.floor = function (x0, z0, x1, z1, c, m, a) { o.box(x0, -.04, z0, x1, 0, z1, c || TILE, 'hallfloor', m == null ? M.tiles : m, a ? { a: a, fg: NOEDGE } : { fg: NOEDGE }); };
    o.stream = function (gr, paths, per, spd, size, c0, c1, a) { S.emitter({ type: c0===AIRC||c0===AIRH?'wind':'stream', gr: gr, L: 'site', paths: paths, per: per, spd: spd, size: c0===AIRC||c0===AIRH?size*7:size, c0: c0, c1: c1, a: a || 160 }); };
    o.plume = function (gr, p, r, n, rise, life, size, c, a) { S.emitter({ type: 'plume', gr: gr, L: 'site', p: p, r: r, n: n, rise: rise, life: life, size: size, c: c, a: a || 120 }); };
    o.fan = function (x, y, z, r, ax, s) { S.fan(x, y, z, r, 5, { k: 'crah', L: 'site', ax: ax, s: s || 4, c: [60, 70, 88] }); };
    return o;
  }
  function finish(S, view) {
    var b = S.bb.slice(), pad = 3;
    S.meta = { nb: 1, nf: 1, halls: 0, empty: 0, H: 4, BH: 4, kv: 0, gis: false, big: false, fTop: 0, rooms: 0, roomList: [], stops: [],
      fence: [b[0] - pad, 0, b[2] - pad, b[3] + pad, Math.max(b[4], 3), b[5] + pad], core: [b[0], 0, b[2], b[3], Math.max(b[4], 3), b[5]], show: b, hall: null, siteArea: 0, rack: null, inside: view };
    S.cabinets = []; S.actors = S.actors || []; S.stops = []; S.tags = S.tags || [];
    var nv = 0; Object.keys(S.ch).forEach(function (k) { nv += S.ch[k].n; }); S.nv = nv;
    return S;
  }
  function plat(ctx) {
    var D = g.DCDB || {}, L = D.platforms || [], id = ctx && ctx.p && ctx.p.hdPlat;
    return L.filter(function (p) { return p.id === id; })[0] || L.filter(function (p) { return p.id === 'NV-GB300'; })[0] || { en: 'AI rack', kw: 135, gpu: 72, liq: .9 };
  }

  /* ================================================================ 1 · liquid-cooled AI rack */
  function rack(S, ctx) {
    var o = kit(S), P = plat(ctx), share = num(P.liq, .9), kw = num(P.kw, 135), gpu = num(P.gpu, 72), U = .04445;
    var fS = 32, fR = 42, tS = 35, tR = 45, lpm = Math.round(kw * share * 1000 / (4.0 * 1000 * (tR - tS)) * 60 * 1.03);
    var gFS = o.grp('fwS', 1.2), gFR = o.grp('fwR', 1.2), gTS = o.grp('tcS', 1.1), gTR = o.grp('tcR', 1.1), gHeat = o.grp('heat', 1, 3), gAir = o.grp('air', 1.6), gPw = o.grp('pwr', 4, 5), gLk = o.grp('leak', 4, 4, false);
    o.floor(-3.6, -2.6, 4.8, 3.6);
    o.floor(-.3, -.6, 2.0, 1.6, rgb('#BFD6E6'), M.glass, .35);   /* glass panel: the pipes under the raised floor */
    /* rack frame, side panel cut away, modules from the rack database */
    var x0 = 0, x1 = .6, z0 = 0, z1 = 1.2, H = 2.29;
    [[x0, z0], [x1 - .04, z0], [x0, z1 - .04], [x1 - .04, z1 - .04]].forEach(function (q) { o.box(q[0], .05, q[1], q[0] + .04, H, q[1] + .04, INK, 'gpurack', M.steel); });
    o.box(x0, H - .04, z0, x1, H, z1, INK, 'gpurack', M.steel); o.box(x0, 0, z0, x1, .06, z1, INK, 'gpurack', M.steel);
    o.box(x1 - .01, .06, z0 + .04, x1, H - .04, z1 - .04, rgb('#7C8CA8'), 'gpurack', M.glass, { a: .22, fg: NOEDGE });
    var y = H - .08, stack = [['tor', 2, 36], ['ps', 4, 37], ['ct', 10, 35], ['sw', 9, 36], ['ct', 8, 35], ['ps', 4, 37]], trays = [], first = null;
    stack.forEach(function (s) {
      for (var i = 0; i < s[1]; i++) {
        var hU = s[0] === 'ps' ? 1 : 1, y1 = y, y0 = y - hU * U + .003;
        o.box(x0 + .03, y0, z0 + .14, x1 - .03, y1, z1 - .05, s[0] === 'ps' ? rgb('#3A3F57') : C.rackHd, 'gpurack', 0, { me: s[2], mz: s[2] });
        if (s[0] === 'ct' || s[0] === 'sw') trays.push([y0 + .02, s[0]]);
        if (!first && s[0] === 'ct') first = y0;
        y = y0 - .003;
      }
      y -= .01;
    });
    o.tip([x0, 0, z0, x1, H, z1], 'NVIDIA ' + (P.en || 'AI rack') + ' — ' + gpu + ' GPUs, ' + F(kw) + ' kW design load', 'NVIDIA ' + (P.zh || P.en || 'AI机柜') + ' — ' + gpu + '个GPU，设计负荷' + F(kw) + ' kW', 'gpurack');
    /* rear: supply and return manifolds with a quick disconnect and hose per tray; 50 V DC busbar */
    var mS = [x0 + .13, z0 + .07], mR = [x1 - .13, z0 + .07];
    o.cyl(mS[0], .2, mS[1], .024, 1.95, K.tcS, 'manifold', M.steel); o.cyl(mR[0], .2, mR[1], .024, 1.95, K.tcR, 'manifold', M.steel);
    o.box(x0 + .28, .25, z0 + .03, x0 + .32, 2.12, z0 + .05, CU, 'busway', M.steel);
    trays.forEach(function (t, i) {
      var yy = t[0];
      o.pipe([[mS[0], yy, mS[1]], [mS[0], yy, z0 + .15], [mS[0] + .04, yy, z0 + .15]], .007, K.tcS, 'manifold', 0);
      o.pipe([[mR[0], yy + .012, mR[1]], [mR[0], yy + .012, z0 + .15], [mR[0] - .04, yy + .012, z0 + .15]], .007, K.tcR, 'manifold', 0);
      o.cyl(mS[0], yy - .012, mS[1] + .03, .011, .024, ALU, 'manifold', M.steel); o.cyl(mR[0], yy, mR[1] + .03, .011, .024, ALU, 'manifold', M.steel);
      o.box(x0 + .27, yy - .006, z0 + .05, x0 + .33, yy + .006, z0 + .14, CU, 'busway', M.steel);
    });
    o.tip([x0, .2, z0, x1, 2.2, z0 + .16], 'Rear manifolds — blue supply, red return; a dripless quick disconnect and hose for every tray; copper 50 V DC busbar between them', '背部分水器 — 蓝色供液、红色回液；每个托盘一对无滴漏快插接头及软管；中间为50 V直流铜母排', 'manifold');
    /* in-row CDU, front open: plate exchanger, duty and standby pumps, filter, expansion tank, three-way valve, controller */
    var cx0 = .9, cx1 = 1.5;
    [[cx0, z0], [cx1 - .04, z0], [cx0, z1 - .04], [cx1 - .04, z1 - .04]].forEach(function (q) { o.box(q[0], .05, q[1], q[0] + .04, 2.2, q[1] + .04, C.cdu, 'cdu', M.steel); });
    o.box(cx0, 2.16, z0, cx1, 2.2, z1, C.cdu, 'cdu', M.steel); o.box(cx0, 0, z0, cx1, .06, z1, C.cdu, 'cdu', M.steel);
    o.box(cx0 + .06, .95, z0 + .25, cx0 + .36, 1.75, z0 + .75, C.cduF, 'cdu', M.fins); o.box(cx0 + .05, .95, z0 + .22, cx0 + .37, 1.75, z0 + .25, INK, 'cdu', M.steel); o.box(cx0 + .05, .95, z0 + .75, cx0 + .37, 1.75, z0 + .78, INK, 'cdu', M.steel);
    o.tip([cx0 + .04, .9, z0 + .2, cx0 + .4, 1.8, z0 + .8], 'Plate heat exchanger — thin stainless plates; facility water on one side, IT coolant on the other; they never mix', '板式换热器 — 薄不锈钢板片；一侧设施水、一侧IT冷却液，互不混合', 'cdu');
    [z0 + .3, z0 + .8].forEach(function (pz, i) { o.cylH('x', cx0 + .08, cx0 + .3, pz, .3, .09, rgb('#3A4E6A'), 'cdu', M.steel); o.cyl(cx0 + .38, .18, pz, .1, .22, C.cdu, 'cdu', M.steel); o.led(cx0 + .2, .42, pz, i ? C.lamp : rgb('#1FAE6B')); });
    o.tip([cx0, .1, z0 + .15, cx1, .5, z0 + .95], 'Duty and standby pumps — variable speed; the standby pump takes over automatically', '主用及备用水泵 — 变频；备用泵自动接管', 'cdu');
    o.cyl(cx1 - .14, .55, z0 + .25, .07, .5, ALU, 'cdu', M.steel); o.tip([cx1 - .22, .55, z0 + .17, cx1 - .06, 1.05, z0 + .33], 'Strainer / filter — 25–50 µm, keeps the cold-plate channels clean', '过滤器 — 25–50 µm，保持冷板流道清洁', 'cdu');
    o.cyl(cx1 - .14, 1.2, z0 + .92, .09, .6, WHITE, 'cdu', M.tank); o.tip([cx1 - .24, 1.2, z0 + .82, cx1 - .04, 1.8, z0 + 1.02], 'Expansion tank — absorbs coolant expansion and holds the loop pressure', '膨胀罐 — 吸收冷却液膨胀并保持回路压力', 'cdu');
    o.box(cx1 - .2, 1.86, z0 + .45, cx1 - .08, 1.98, z0 + .6, INK, 'cdu', M.steel); o.cyl(cx1 - .14, 1.98, z0 + .52, .03, .1, YEL, 'cdu', 0);
    o.tip([cx1 - .22, 1.84, z0 + .43, cx1 - .06, 2.1, z0 + .62], 'Three-way valve — mixes return coolant to hold the supply temperature', '三通阀 — 混合回液以稳定供液温度', 'cdu');
    o.screen(cx0 + .1, 1.85, z1 - .02, cx0 + .34, 2.02, z1); o.tip([cx0 + .08, 1.82, z1 - .05, cx0 + .36, 2.05, z1 + .01], 'CDU controller — flow, pressure, temperature and leak alarms to the BMS', 'CDU控制器 — 流量、压力、温度及漏液报警上传BMS', 'cdu');
    o.tip([cx0, 0, z0, cx1, 2.2, z1], 'Coolant distribution unit (in-row CDU)', '冷却液分配单元（列间CDU）', 'cdu');
    /* facility water under the raised floor: from the dry coolers / chillers and back */
    var fy = -.35, fSup = [[4.6, fy, .35], [cx0 + .12, fy, .35], [cx0 + .12, .1, .35], [cx0 + .12, .95, z0 + .35]];
    var fRet = [[cx0 + .3, 1.75, z0 + .65], [cx0 + .3, 1.95, z0 + .65], [cx0 + .48, 1.95, z0 + .65], [cx0 + .48, .1, .65], [cx0 + .48, fy - .12, .65], [4.6, fy - .12, .65]];
    o.both(gFS, fSup, .04, K.fwS, C.pipeF); o.both(gFR, fRet, .04, K.fwR, C.pipeFR);
    o.tag(gFS, [3.6, .25, .35], 'Facility water IN ' + fS + ' °C — from dry coolers or chillers', '设施水进 ' + fS + ' °C — 来自干冷器或冷机');
    o.tag(gFR, [3.6, .05, .9], 'Facility water OUT ' + fR + ' °C — heat leaves the building', '设施水出 ' + fR + ' °C — 热量离开建筑');
    /* IT coolant: CDU → pumps → filter → overhead → supply manifold; return manifold → overhead → exchanger → pumps */
    var tSup = [[cx0 + .3, .95, z0 + .7], [cx0 + .3, .3, z0 + .7], [cx0 + .38, .3, z0 + .8], [cx1 - .14, .55, z0 + .25], [cx1 - .14, 2.45, z0 + .25], [mS[0], 2.45, z0 + .25], [mS[0], 2.45, mS[1]], [mS[0], .2, mS[1]]];
    var tRet = [[mR[0], .25, mR[1]], [mR[0], 2.6, mR[1]], [cx0 + .2, 2.6, mR[1]], [cx0 + .2, 2.6, z0 + .45], [cx0 + .2, 1.75, z0 + .45]];
    o.both(gTS, tSup.slice(3), .035, K.tcS, C.pipeS); o.flow(gTS, tSup.slice(0, 4), .03, K.tcS); o.both(gTR, tRet, .035, K.tcR, C.pipeR);
    o.tag(gTS, [mS[0] + .2, 2.55, z0 + .3], 'IT coolant supply ' + tS + ' °C → rack manifold', 'IT冷却液供液 ' + tS + ' °C → 机柜分水器');
    o.tag(gTR, [mR[0] + .4, 2.72, mR[1]], 'Coolant return ' + tR + ' °C → CDU exchanger', '冷却液回液 ' + tR + ' °C → CDU换热器');
    o.tag(gTS, [cx0 + .2, .55, z1 + .1], '≈ ' + F(lpm) + ' L/min for ' + F(kw * share, 0) + ' kW into liquid (' + Math.round(share * 100) + ' %)', '约 ' + F(lpm) + ' L/min，液冷带走 ' + F(kw * share, 0) + ' kW（' + Math.round(share * 100) + '%）');
    /* a compute tray pulled out onto a service cart, lid off */
    var tx0 = -1.42, tx1 = -.88, tz0 = 1.65, tz1 = 2.45, ty = .92;
    o.box(-1.6, .85, 1.5, -.7, .89, 2.6, ALU, 'site', M.steel); [[-1.58, 1.52], [-.74, 1.52], [-1.58, 2.56], [-.74, 2.56]].forEach(function (q) { o.box(q[0], 0, q[1], q[0] + .04, .85, q[1] + .04, INK, 'site', M.steel); });
    o.box(tx0, ty - .03, tz0, tx1, ty, tz1, INK, 'gpurack', M.steel); o.box(tx0 + .01, ty, tz0 + .01, tx1 - .01, ty + .004, tz1 - .01, PCB, 'gpurack', 0, { fg: NOEDGE });
    [tx0, tx1 - .008].forEach(function (x) { o.box(x, ty, tz0, x + .008, ty + .04, tz1, INK, 'gpurack', M.steel); });
    var mods = [tx0 + .14, tx1 - .14], gz = [tz0 + .2, tz0 + .62], cz = tz0 + .41;
    mods.forEach(function (mx, mi) {
      gz.forEach(function (zz) { o.box(mx - .055, ty + .004, zz - .055, mx + .055, ty + .008, zz + .055, CHIP, 'gpurack', 0, { fg: NOEDGE }); o.box(mx - .05, ty + .008, zz - .05, mx + .05, ty + .028, zz + .05, CU, 'gpurack', M.steel); o.box(mx - .03, ty + .004, zz - .03, mx + .03, ty + .006, zz + .03, GLOWO, 'gpurack', M.glow, { fg: NOEDGE }); });
      o.box(mx - .045, ty + .004, cz - .045, mx + .045, ty + .008, cz + .045, CHIP, 'gpurack', 0, { fg: NOEDGE }); o.box(mx - .04, ty + .008, cz - .04, mx + .04, ty + .024, cz + .04, CU, 'gpurack', M.steel);
      var rx = mx + (mi ? .075 : -.075), yv = ty + .035, sup = [[mx - (mi ? -.01 : .01), yv, tz0 + .03], [rx, yv, tz0 + .03], [rx, yv, gz[0]], [mx, yv, gz[0]]], mid = [[mx, yv, gz[0]], [mx, yv, cz]], mid2 = [[mx, yv, cz], [mx, yv, gz[1]]], ret = [[mx, yv, gz[1]], [mx + (mi ? -.075 : .075), yv, gz[1]], [mx + (mi ? -.075 : .075), yv, tz0 + .03], [mx + (mi ? -.04 : .04), yv, tz0 + .03]];
      o.both(gTS, sup, .007, K.tcS); o.both(gHeat, mid, .007, K.tcM); o.both(gHeat, mid2, .007, K.tcM); o.both(gTR, ret, .007, K.tcR);
      [gz[0], cz, gz[1]].forEach(function (zz) { o.plume(gHeat, [mx, ty + .03, zz], .03, 3, .05, .9, .03, [255, 150, 70], 120); });
    });
    o.tip([tx0, ty - .03, tz0, tx1, ty + .05, tz1], 'Compute tray, lid off — 2 Grace CPUs and 4 GPUs; copper cold plates on every chip, coolant in series GPU → CPU → GPU', '计算托盘（已开盖）— 2个Grace CPU、4个GPU；每个芯片上方为铜冷板，冷却液依次流经GPU → CPU → GPU', 'gpurack');
    o.tag(gHeat, [tx0 + .14, ty + .12, gz[0]], 'Cold plate: ≈ 1.4 kW per GPU into the coolant', '冷板：每个GPU约1.4 kW进入冷却液');
    o.tag(gTS, [tx0 + .27, ty + .1, tz0 + .02], 'Quick disconnects: coolant in / out', '快插接头：冷却液进/出');
    for (var fi = 0; fi < 6; fi++) { var fx = tx0 + .05 + fi * .088; o.box(fx - .035, ty, tz1 - .05, fx + .035, ty + .04, tz1 - .01, INK, 'crah', M.grille); o.fan(fx, ty + .02, tz1 - .005, .017, 1, 6); }
    o.box(tx0 + .03, ty + .004, tz1 - .16, tx0 + .2, ty + .02, tz1 - .07, rgb('#2C3550'), 'gpurack', 0); o.box(tx1 - .2, ty + .004, tz1 - .16, tx1 - .03, ty + .025, tz1 - .07, rgb('#3B4256'), 'gpurack', 0);
    o.tip([tx0, ty, tz1 - .18, tx1, ty + .05, tz1], 'Still air-cooled: network cards, SSDs, memory and voltage regulators — fans at the front blow their heat out of the back', '仍为风冷：网卡、SSD、内存及电压调节器 — 前部风扇将热量吹向后方', 'crah');
    var ap = []; for (var ai = 0; ai < 5; ai++) { var ax = tx0 + .06 + ai * .1; ap.push({ pts: [[ax, ty + .03, tz1 + .25], [ax, ty + .03, tz1], [ax, ty + .03, tz0 + .1], [ax, ty + .05, tz0 - .2]], hi: 2 }); }
    o.stream(gAir, ap, 4, .9, .02, AIRC, AIRH, 140);
    /* residual air leaves the rack rear and returns to the room cooling */
    var rp = []; for (var ri = 0; ri < 6; ri++) { var ry = .4 + ri * .3; rp.push({ pts: [[.3, ry, z1 + .6], [.3, ry, z1], [.3, ry, z0], [.3, ry + .2, -.9], [.3, 2.9, -1.3], [-2.4, 2.9, -1.3], [-2.4, 1.2, -.2]], hi: 2 }); }
    o.stream(gAir, rp, 6, 1.4, .07, AIRC, AIRH, 150);
    o.box(-3.1, 0, -1.2, -2.5, 2.3, .8, C.fanwall, 'crah', M.grille); o.fan(-2.48, 1.1, -.2, .35, 2, 4); o.tip([-3.1, 0, -1.2, -2.5, 2.3, .8], 'Room cooling (fan wall) — takes the residual heat that the fans blow out of the racks', '机房冷却（风墙）— 带走机柜风扇排出的剩余热量', 'crah');
    o.tag(gAir, [.3, 2.7, -.8], 'Residual heat ≈ ' + Math.round((1 - share) * 100) + ' % leaves by air → hot aisle → room cooling', '约' + Math.round((1 - share) * 100) + '%剩余热量经空气 → 热通道 → 机房冷却');
    /* power: overhead busway tap-off → power shelves → 50 V DC busbar → trays */
    o.box(-.6, 2.95, -.25, 2.2, 3.1, -.05, C.busA, 'busway', M.steel); o.box(.22, 2.75, -.25, .42, 2.95, -.05, INK, 'busway', M.steel);
    o.tip([.2, 2.7, -.3, .45, 3.1, 0], 'Busway tap-off box — feeds the power shelves (A and B sides)', '母线插接箱 — 向电源架供电（A、B路）', 'busway');
    o.flow(gPw, [[-.5, 3.02, -.15], [.32, 3.02, -.15], [.32, 2.75, -.15], [.32, 2.4, z0 + .2], [.3, 2.1, z0 + .04], [.3, .3, z0 + .04]], .02, K.lv);
    o.tag(gPw, [.32, 2.85, z0 + .3], 'AC in → power shelves → 50 V DC busbar → every tray', '交流输入 → 电源架 → 50 V直流母排 → 各托盘');
    /* leak detection: drip tray, sensing cable, signal to the BMS */
    o.box(x0 - .02, .06, z0 - .25, x1 + .02, .09, z0 + .02, ALU, 'leak', M.steel);
    o.pipe([[x0 - .1, .02, z0 - .12], [cx1 + .1, .02, z0 - .12], [cx1 + .1, .02, z1 + .1]], .006, YEL, 'leak', 0);
    o.flow(gLk, [[cx1 + .1, .03, z1 + .1], [cx1 - .1, 1.9, z1 + .05], [cx1 + .6, 3.2, z1]], .012, K.sig);
    o.tip([x0 - .12, 0, z0 - .3, cx1 + .15, .1, z1 + .15], 'Drip tray and leak-detection cable — a wet sensor alarms the BMS and the CDU can isolate the rack', '接水盘及漏液检测线缆 — 检测到液体即向BMS报警，CDU可隔离该机柜', 'leak');
    o.tag(gLk, [cx1 + .4, 2.6, z1], 'Leak alarm → BMS; CDU closes the rack valves', '漏液报警 → BMS；CDU关闭机柜阀门');
    var steps = [
      [T('Facility water arrives', '设施水到达'), T('Facility water at about ' + fS + ' °C (ASHRAE class W32) comes from the dry coolers or chillers through pipes under the raised floor into the coolant distribution unit (CDU) beside the racks.', '约' + fS + ' °C的设施水（ASHRAE W32级）由干冷器或冷机经架空地板下管道进入机柜旁的冷却液分配单元（CDU）。'), ['fwS'], { t: [cx0 + .2, .2, .5], d: 3.4, yaw: .95, pit: .35 }],
      [T('Plate heat exchanger', '板式换热器'), T('Inside the CDU the facility water and the IT coolant flow on opposite sides of thin stainless plates. Heat crosses the plates; the two fluids never mix, so the rack loop stays small, clean and controlled.', '在CDU内，设施水与IT冷却液在薄不锈钢板片两侧逆向流动。热量穿过板片传递，两种流体不混合，机柜回路保持小容量、洁净且可控。'), ['fwS', 'fwR', 'tcS', 'tcR'], { t: [cx0 + .25, 1.3, .55], d: 3.2, yaw: .7, pit: .22 }],
      [T('Pumps, filter, expansion tank', '水泵、过滤器、膨胀罐'), T('A duty pump with a standby pump circulates the coolant (water with propylene glycol, e.g. PG25) through a 25–50 µm filter. The expansion tank holds the pressure and a three-way valve keeps the supply at about ' + tS + ' °C.', '主用泵及备用泵循环冷却液（含丙二醇的水，如PG25），经25–50 µm过滤器。膨胀罐保持压力，三通阀使供液温度保持约' + tS + ' °C。'), ['tcS'], { t: [cx0 + .3, .7, .5], d: 2.6, yaw: 1.2, pit: .3 }],
      [T('Supply manifold and quick disconnects', '供液分水器及快插接头'), T('The coolant rises to the rack and down the blue supply manifold at the rear. Every tray connects with a pair of dripless quick disconnects, so a tray can be pulled out without draining the loop.', '冷却液上行至机柜，沿背部蓝色供液分水器向下分配。每个托盘通过一对无滴漏快插接头连接，抽出托盘无需排空回路。'), ['tcS'], { t: [.3, 1.2, z0], d: 2.6, yaw: 3.55, pit: .22 }],
      [T('Cold plates on the chips', '芯片上的冷板'), T('In each compute tray the coolant runs through copper cold plates with fine micro-channels on the GPUs and CPUs. Heat (≈ 1.4 kW per GPU) conducts through a thermal interface into the plate and warms the coolant. ' + gpu + ' GPUs in this rack, ' + F(kw) + ' kW design load.', '每个计算托盘内，冷却液流经GPU与CPU上带微通道的铜冷板。热量（每个GPU约1.4 kW）经导热界面传入冷板，使冷却液升温。本机柜' + gpu + '个GPU，设计负荷' + F(kw) + ' kW。'), ['tcS', 'heat', 'tcR'], { t: [(tx0 + tx1) / 2, ty, (tz0 + tz1) / 2], d: 1.5, yaw: -.35, pit: .95 }],
      [T('Warm coolant returns', '温热冷却液回流'), T('The warmed coolant (about ' + tR + ' °C) leaves each tray through its return disconnect into the red return manifold, then back overhead to the CDU exchanger, where it gives up the heat and starts again.', '升温后的冷却液（约' + tR + ' °C）经回液快插接头汇入红色回液分水器，再经顶部管道回到CDU换热器释放热量，循环往复。'), ['tcR'], { t: [.4, 1.6, z0], d: 3.2, yaw: 3.35, pit: .3 }],
      [T('Residual heat by air', '剩余热量经空气带走'), T('About ' + Math.round((1 - share) * 100) + ' % of the heat (memory, network cards, SSDs, voltage regulators, power shelves) is still carried by air. Tray fans blow it into the hot aisle and the room cooling (fan walls or CRAH units) removes it.', '约' + Math.round((1 - share) * 100) + '%的热量（内存、网卡、SSD、电压调节器、电源架）仍由空气带走。托盘风扇将其吹入热通道，由机房冷却（风墙或精密空调）带走。'), ['air'], { t: [-.6, 1.3, .2], d: 5.2, yaw: -.75, pit: .32 }],
      [T('Power to the trays', '向托盘供电'), T('Overhead busway tap-offs feed the power shelves (A and B sides). The shelves convert AC to 50 V DC on the copper busbar at the rack rear, and every tray clips onto that busbar.', '顶部母线插接箱向电源架供电（A、B路）。电源架将交流变为50 V直流送至机柜背部铜母排，每个托盘直接插接在母排上。'), ['pwr'], { t: [.3, 2.2, .1], d: 3.4, yaw: .55, pit: .25 }],
      [T('Leak detection', '漏液检测'), T('A drip tray and a leak-sensing cable run under the manifolds and the CDU. If liquid is detected the BMS alarms, the CDU can close the valves to the rack, and pressure and flow sensors watch every loop continuously.', '分水器及CDU下方设接水盘与漏液检测线缆。一旦检测到液体，BMS报警，CDU可关闭通往机柜的阀门；压力及流量传感器持续监测各回路。'), ['leak'], { t: [.9, .2, .4], d: 3.4, yaw: 3.7, pit: .55 }],
      [T('Heat leaves the building', '热量离开建筑'), T('Facility water returns at about ' + fR + ' °C to dry coolers or chillers outdoors. With warm water like this most hours need no compressor at all, which is why liquid cooling saves energy.', '设施水以约' + fR + ' °C返回室外干冷器或冷机。在如此高的水温下，大部分时间无需压缩机制冷，这正是液冷节能的原因。'), ['fwR', 'fwS'], { t: [2.6, -.1, .6], d: 5.4, yaw: .7, pit: .42 }]
    ];
    return { title: T('Liquid-cooled AI rack: from facility water to the GPU', '液冷AI机柜：从设施水到GPU'), intro: T('Follow the coolant from the facility water through the CDU, the manifolds and the cold plates on each chip, and see what is still cooled by air.', '跟随冷却液，从设施水经CDU、分水器到每个芯片上的冷板，并了解哪些部件仍靠风冷。'),
      facts: [T('Cooled by liquid: GPUs, CPUs, NVLink switch chips', '液冷：GPU、CPU、NVLink交换芯片'), T('Cooled by air: memory, network cards, SSDs, power shelves', '风冷：内存、网卡、SSD、电源架'), T('Coolant ' + tS + ' → ' + tR + ' °C; facility water ' + fS + ' → ' + fR + ' °C', '冷却液 ' + tS + ' → ' + tR + ' °C；设施水 ' + fS + ' → ' + fR + ' °C'), T('Platform: ' + (P.en || '') + ' · ' + F(kw) + ' kW · ' + Math.round(share * 100) + ' % liquid', '平台：' + (P.zh || P.en || '') + ' · ' + F(kw) + ' kW · 液冷' + Math.round(share * 100) + '%')],
      steps: steps, cam: { t: [.2, 1.1, .8], d: 6.2, yaw: .62, pit: .33 } };
  }

  /* ================================================================ 2 · air-cooled hall: fan wall, cold aisle, servers, hot aisle */
  function air(S, ctx) {
    var o = kit(S), cp = (ctx && ctx.R && ctx.R.me && ctx.R.me.cp) || {}, cS = num(cp.chws, 14), cR = cS + num(cp.chwDT, 8), inl = 24, dT = num(cp.airDT, 12);
    var gC = o.grp('cold', 1.8), gS = o.grp('srv', 1.2), gH = o.grp('hot', 1.6), gW = o.grp('chw', 1.2), gF = o.grp('fans', 3, 3);
    o.floor(-6, -3.4, 6, 4);
    /* two rack rows facing a contained cold aisle */
    var rows = [[-1.2, 1], [1.8, -1]];
    rows.forEach(function (rw) {
      for (var i = 0; i < 4; i++) { var x0 = -1.2 + i * .62, z0 = rw[1] > 0 ? -1.2 : 1.8, z1 = z0 + 1.2; o.box(x0, 0, z0, x0 + .6, 2.2, z1, C.rack, 'rack', 0, rw[1] > 0 ? { mz: 5 } : { mn: 5 }); }
    });
    o.box(-1.25, 2.2, 0, 1.33, 2.25, 1.8, rgb('#CFE6F0'), 'aisle', M.glass, { a: .35 });
    o.box(-1.25, 0, 1.78, -1.2, 2.2, 1.8, rgb('#CFE6F0'), 'aisle', M.glass, { a: .3 }); o.box(1.28, 0, 0, 1.33, 2.2, 1.8, rgb('#CFE6F0'), 'aisle', M.glass, { a: .3 });
    o.tip([-1.25, 0, 0, 1.33, 2.25, 1.8], 'Cold aisle containment — roof and doors keep the cool supply air in front of the servers', '冷通道封闭 — 顶板与门使冷风留在服务器前方', 'aisle');
    o.box(-6, 3.1, -3.4, 6, 3.15, 4, rgb('#DDE2EA'), 'site', M.tiles, { a: .25 });
    o.tip([-6, 3.05, -3.4, 6, 3.2, 4], 'Ceiling return plenum — hot air travels above the ceiling back to the fan walls', '吊顶回风静压箱 — 热风经吊顶上方回到风墙', 'site');
    /* fan wall at the end of the hall: filters, chilled-water coil, EC fans */
    var fx = -4.6;
    o.box(fx - 1.2, 0, -2.6, fx, 3.1, 3.2, C.fanwall, 'crah', M.grille);
    o.box(fx - 1.05, .2, -2.4, fx - .95, 2.9, 3, rgb('#E8E2CF'), 'crah', M.perf); o.tip([fx - 1.1, .2, -2.4, fx - .9, 2.9, 3], 'Filters (MERV 13) — clean the returning air', '过滤器（MERV 13）— 净化回风', 'crah');
    o.box(fx - .8, .2, -2.4, fx - .6, 2.9, 3, C.coilC, 'crah', M.coil); o.tip([fx - .85, .2, -2.4, fx - .55, 2.9, 3], 'Chilled-water coil — copper tubes and aluminium fins; the air gives its heat to the water', '冷冻水盘管 — 铜管铝翅片；空气的热量传给水', 'crah');
    for (var a = 0; a < 3; a++) for (var b = 0; b < 4; b++) { var fz = -1.9 + b * 1.4, fy = .7 + a * .9; o.box(fx - .3, fy - .4, fz - .45, fx - .05, fy + .4, fz + .45, INK, 'crah', M.grille); o.fan(fx + .02, fy, fz, .36, 2, 5); }
    o.tip([fx - .35, .2, -2.4, fx, 2.9, 3], 'EC fans — speed follows the pressure difference between the cold aisle and the room', 'EC风机 — 转速跟随冷通道与机房之间的压差', 'crah');
    o.both(gW, [[fx - .7, -.4, 4], [fx - .7, -.4, -2.2], [fx - .7, .3, -2.2]], .06, K.chS, C.pipeS); o.both(gW, [[fx - .65, 2.95, 2.8], [fx - .65, 3.6, 2.8], [fx - .65, 3.6, 4.2]], .06, K.chR, C.pipeR);
    o.tag(gW, [fx - .7, .2, 3.4], 'Chilled water IN ' + cS + ' °C', '冷冻水进 ' + cS + ' °C'); o.tag(gW, [fx - .65, 3.8, 3.6], 'Chilled water OUT ' + cR + ' °C → chillers', '冷冻水出 ' + cR + ' °C → 冷机');
    /* air paths: fan wall → under/into the cold aisle → through the servers → hot aisle → ceiling → fan wall */
    var cold = [], hot = [], srv = [];
    for (var k = 0; k < 6; k++) { var zz = -1.6 + k * .9, yy = .4 + (k % 3) * .7; cold.push({ pts: [[fx, yy, zz], [-2.2, yy, zz], [-1.6, yy, .9], [-.2 + (k % 3) * .5, yy, .9]], hi: 9 }); }
    for (var s = 0; s < 8; s++) { var xs = -1.0 + (s % 4) * .62, ys = .5 + Math.floor(s / 4) * .9, side = s % 2 ? 1 : -1; srv.push({ pts: [[xs, ys, .9], [xs, ys, side > 0 ? 0 : 1.8], [xs, ys, side > 0 ? -1.2 : 3], [xs, ys + .2, side > 0 ? -2 : 3.6]], hi: 1 }); hot.push({ pts: [[xs, ys + .2, side > 0 ? -2 : 3.6], [xs, 3.4, side > 0 ? -2.3 : 3.8], [fx - 1.1, 3.4, side > 0 ? -2 : 3.6], [fx - 1.1, 2.2, side > 0 ? -1.6 : 3]], hi: 0 }); }
    o.stream(gC, cold, 6, 1.6, .08, AIRC, AIRC, 160); o.stream(gS, srv, 5, 1.1, .07, AIRC, AIRH, 170); o.stream(gH, hot, 6, 1.5, .09, AIRH, AIRH, 150);
    o.tag(gC, [-2.6, 2.4, .9], 'Target inlet ' + inl + ' °C', '目标进风 ' + inl + ' °C');
    o.tag(gS, [0, 2.5, -1.4], 'Servers add heat: ' + inl + ' → ' + (inl + dT) + ' °C', '服务器加热空气：' + inl + ' → ' + (inl + dT) + ' °C');
    o.tag(gH, [0, 3.6, -2.4], 'Hot air ' + (inl + dT) + ' °C → ceiling → fan wall', '热风 ' + (inl + dT) + ' °C → 吊顶 → 风墙');
    /* a 2U server pulled out on a cart: fans, heat sinks, memory, power supplies */
    var sx0 = 2.4, sx1 = 2.85, sz0 = .3, sz1 = 1.0, sy = .95;
    o.box(2.2, .9, .1, 3.1, .94, 1.3, ALU, 'site', M.steel); [[2.2, .1], [3.06, .1], [2.2, 1.26], [3.06, 1.26]].forEach(function (q) { o.box(q[0], 0, q[1], q[0] + .04, .9, q[1] + .04, INK, 'site', M.steel); });
    o.box(sx0, sy - .01, sz0, sx1, sy, sz1, INK, 'rack', M.steel); o.box(sx0 + .01, sy, sz0 + .01, sx1 - .01, sy + .004, sz1 - .01, PCB, 'rack', 0, { fg: NOEDGE });
    [sx0 + .12, sx1 - .12].forEach(function (hx) { o.box(hx - .05, sy + .004, sz0 + .38, hx + .05, sy + .06, sz0 + .5, ALU, 'rack', M.fins); });
    for (var d = 0; d < 8; d++) o.box(sx0 + .03 + d * .05, sy + .004, sz0 + .2, sx0 + .04 + d * .05, sy + .04, sz0 + .33, CHIP, 'rack', 0, { fg: NOEDGE });
    for (var f2 = 0; f2 < 4; f2++) { var fx2 = sx0 + .06 + f2 * .11; o.box(fx2 - .045, sy, sz1 - .09, fx2 + .045, sy + .08, sz1 - .05, INK, 'crah', M.grille); o.fan(fx2, sy + .04, sz1 - .045, .035, 1, 7); }
    o.box(sx0 + .02, sy, sz0, sx0 + .12, sy + .07, sz0 + .2, rgb('#3A3F57'), 'pdu', 0); o.box(sx1 - .12, sy, sz0, sx1 - .02, sy + .07, sz0 + .2, rgb('#3A3F57'), 'pdu', 0);
    o.tip([sx0, sy - .01, sz0, sx1, sy + .08, sz1], '2U server, lid off — front fans pull air over memory and the CPU heat sinks; power supplies at the rear', '2U服务器（已开盖）— 前部风扇抽风流经内存及CPU散热器；后部为电源', 'rack');
    var sp = []; for (var q = 0; q < 4; q++) { var xq = sx0 + .06 + q * .11; sp.push({ pts: [[xq, sy + .04, sz1 + .3], [xq, sy + .04, sz1], [xq, sy + .05, sz0 + .44], [xq, sy + .05, sz0], [xq, sy + .06, sz0 - .3]], hi: 2 }); }
    o.stream(gS, sp, 5, .7, .02, AIRC, AIRH, 160);
    var steps = [
      [T('Fan wall supplies cool air', '风墙送出冷风'), T('This example targets an equipment inlet of ' + inl + ' °C. The fan wall adjusts its delivery to match airflow demand.', '本例设备进风目标为' + inl + ' °C。风墙按风量需求调节送风。'), ['cold', 'fans'], { t: [-2.6, 1.3, .6], d: 7.5, yaw: .9, pit: .28 }],
      [T('Cold aisle containment', '冷通道封闭'), T('Doors and a roof over the cold aisle keep the supply air in front of the servers, reducing mixing of supply and return streams.', '冷通道的门与顶板将送风留在服务器前方，减少送回风混合。'), ['cold'], { t: [0, 1.2, .9], d: 5, yaw: .2, pit: .55 }],
      [T('Through the servers', '流经服务器'), T('Server fans pull the air through the front, across memory, processors and their heat sinks. The air warms by about ' + dT + ' K, to ' + (inl + dT) + ' °C, and leaves at the back.', '服务器风扇从前部吸入空气，流经内存、处理器及散热器。空气升温约' + dT + ' K至' + (inl + dT) + ' °C，从后部排出。'), ['srv'], { t: [(sx0 + sx1) / 2, sy, (sz0 + sz1) / 2], d: 1.6, yaw: .5, pit: .85 }],
      [T('Hot aisle and ceiling return', '热通道与吊顶回风'), T('The warm exhaust rises from the hot aisles into the ceiling plenum and travels back to the fan wall without passing through the cold aisle.', '温热排风由热通道上升进入吊顶静压箱，不经冷通道直接回到风墙。'), ['hot'], { t: [-1, 2.4, -.6], d: 8.5, yaw: -.6, pit: .32 }],
      [T('Filters and the chilled-water coil', '过滤器与冷冻水盘管'), T('The returning air passes the filters and then the coil, where chilled water at ' + cS + ' °C absorbs the heat. The water leaves at about ' + cR + ' °C and the cooled air is pushed back into the hall.', '回风先经过滤器，再经盘管，由' + cS + ' °C的冷冻水吸收热量。水以约' + cR + ' °C流出，冷却后的空气重新送入机房。'), ['chw', 'hot', 'cold'], { t: [fx - .6, 1.5, .5], d: 5.2, yaw: 1.25, pit: .2 }],
      [T('Back to the chillers', '回到冷机'), T('The warmer chilled water returns to the chiller plant, where the refrigeration cycle (see the chiller view) removes the heat again.', '升温后的冷冻水返回冷站，由制冷循环（见冷机视图）再次排除热量。'), ['chw'], { t: [fx - .6, 2.2, 3.2], d: 5, yaw: .6, pit: .35 }]
    ];
    return { title: T('Air-cooled hall: from the fan wall through the servers and back', '风冷机房：从风墙经服务器再回到风墙'), intro: T('This cold-aisle containment example follows air to the chilled-water coil. Blue and orange waves show direction. H1 equipment has a separate recommended inlet range of 18–22 °C.', '本例采用冷通道封闭，蓝色与橙色波纹示意气流至冷冻水盘管的方向。H1类设备的推荐进风温度另为18–22 °C。'),
      facts: [T('Server inlet ' + inl + ' °C (A1–A4 example, recommended 18–27 °C)', '服务器进风 ' + inl + ' °C（A1–A4示例，推荐18–27 °C）'), T('Air warms by ≈ ' + dT + ' K across the servers', '空气经服务器升温约' + dT + ' K'), T('Chilled water ' + cS + ' → ' + cR + ' °C in the coil', '盘管冷冻水 ' + cS + ' → ' + cR + ' °C')],
      steps: steps, cam: { t: [-1.2, 1.4, .4], d: 11, yaw: .7, pit: .38 } };
  }

  /* ================================================================ 3 · chiller (refrigeration cycle) and cooling tower */
  function chiller(S, ctx) {
    var o = kit(S), cp = (ctx && ctx.R && ctx.R.me && ctx.R.me.cp) || {}, cS = num(cp.chws, 14), cR = cS + num(cp.chwDT, 8), wS = 29, wR = 34.5;
    var gE = o.grp('chw', 1.2), gL = o.grp('refL', 1, 3), gV = o.grp('refV', 1.6, 3), gHg = o.grp('refH', 1.6, 3), gCW = o.grp('cw', 1.4), gA = o.grp('air', 1.8), gSpr = o.grp('spray', 2, 3), gMk = o.grp('mkp', 1, 3, false);
    o.floor(-5, -3.5, 9, 4, rgb('#D2D5DB'), M.conc);
    /* chiller: evaporator (lower shell), condenser (upper shell), centrifugal compressor and motor, expansion valve */
    var ex0 = -3.6, ex1 = .2;
    o.cylH('x', ex0, ex1, 0, .8, .45, rgb('#3B82C4'), 'chiller', M.steel, 18); o.cylH('x', ex0, ex1, .05, 1.9, .42, rgb('#C2604A'), 'chiller', M.steel, 18);
    [ex0 - .05, ex1 - .05].forEach(function (x) { o.box(x, .2, -.5, x + .1, 2.4, .55, INK, 'chiller', M.steel); });
    o.tip([ex0, .3, -.5, ex1, 1.3, .5], 'Evaporator — refrigerant boils at low pressure and takes heat from the chilled water', '蒸发器 — 制冷剂在低压下沸腾，吸收冷冻水热量', 'chiller');
    o.tip([ex0, 1.45, -.45, ex1, 2.35, .5], 'Condenser — hot refrigerant gas gives its heat to the condenser water and turns to liquid', '冷凝器 — 高温制冷剂气体将热量传给冷却水并液化', 'chiller');
    o.cylH('x', -2.4, -1.4, 0, 2.75, .38, rgb('#5B6472'), 'chiller', M.steel, 16); o.cylH('x', -1.4, -.6, 0, 2.75, .3, C.motor, 'chiller', M.steel, 14);
    o.tip([-2.5, 2.35, -.45, -.5, 3.15, .45], 'Centrifugal compressor and motor — raises the refrigerant pressure and temperature', '离心式压缩机及电机 — 提高制冷剂压力和温度', 'chiller');
    o.cyl(-3.2, 1.1, .55, .07, .25, YEL, 'chiller', M.steel); o.tip([-3.32, 1, .45, -3.08, 1.45, .65], 'Expansion valve — drops the pressure so the liquid refrigerant flashes cold', '膨胀阀 — 降低压力，使液态制冷剂骤冷', 'chiller');
    o.flow(gV, [[-1.0, .8, 0], [-1.0, 1.25, -.2], [-2.6, 2.75, -.1], [-2.2, 2.75, 0]], .05, K.refL);
    o.flow(gHg, [[-1.6, 2.75, 0], [-1.6, 2.4, .1], [-1.2, 2.05, .1]], .05, K.refH);
    o.flow(gL, [[-3.0, 1.55, .4], [-3.2, 1.45, .55], [-3.2, 1.1, .55], [-3.0, .95, .4]], .04, K.refV);
    o.tag(gV, [-2.0, 3.35, .2], 'Low-pressure vapour → compressor', '低压蒸汽 → 压缩机'); o.tag(gHg, [-.9, 2.5, .6], 'Hot gas → condenser', '高温气体 → 冷凝器'); o.tag(gL, [-3.4, 1.65, .8], 'Liquid → expansion valve → evaporator', '液体 → 膨胀阀 → 蒸发器');
    /* chilled water loop: from the halls (warm) into the evaporator, out (cold) to the halls */
    o.both(gE, [[-4.8, .6, -1.6], [ex0 - .3, .6, -1.6], [ex0 - .3, .7, 0], [ex0 + .1, .7, 0]], .09, K.chR, C.pipeR); o.both(gE, [[ex0 + .1, .95, 0], [ex0 - .5, .95, 0], [ex0 - .5, .95, 1.6], [-4.8, .95, 1.6]], .09, K.chS, C.pipeS);
    o.tag(gE, [-4.4, 1.0, -1.6], 'Chilled water return ' + cR + ' °C (from the halls)', '冷冻水回水 ' + cR + ' °C（来自机房）'); o.tag(gE, [-4.4, 1.3, 1.6], 'Chilled water supply ' + cS + ' °C (to the halls)', '冷冻水供水 ' + cS + ' °C（去机房）');
    o.cyl(-4.2, 0, -1.6, .25, .55, C.pump, 'pump', M.steel); o.tip([-4.45, 0, -1.85, -3.95, .6, -1.35], 'Chilled-water pump — variable speed', '冷冻水泵 — 变频', 'pump');
    /* condenser water: condenser ⇄ cooling tower */
    var tx0 = 3.4, tx1 = 7.4, tz0 = -2.2, tz1 = 1.8, tH = 5.2;
    o.both(gCW, [[ex1 - .1, 2.0, .05], [ex1 + .6, 2.0, .05], [ex1 + .6, tH - .6, .05], [tx0 + .3, tH - .6, .05], [5.4, tH - .6, -.2]], .1, K.cwR, C.pipeR);
    o.both(gCW, [[5.4, .35, 1.4], [5.4, .35, 2.6], [1.4, .35, 2.6], [1.4, 1.8, .5], [ex1 - .1, 1.8, .2]], .1, K.cwS, C.pipeC);
    o.cyl(1.4, 0, 2.6, .25, .55, C.pump, 'cwp', M.steel); o.tip([1.15, 0, 2.35, 1.65, .6, 2.85], 'Condenser-water pump', '冷却水泵', 'cwp');
    o.tag(gCW, [ex1 + .9, tH - .2, .05], 'Condenser water ' + wR + ' °C → tower', '冷却水 ' + wR + ' °C → 冷却塔'); o.tag(gCW, [2.6, .9, 2.6], 'Cooled water ' + wS + ' °C → condenser', '冷却后 ' + wS + ' °C → 冷凝器');
    /* cooling tower cut open: louvres, fill, spray nozzles, drift eliminators, fan, basin, make-up and blowdown */
    o.box(tx0, 0, tz0, tx1, .5, tz1, C.water, 'tower', M.water); o.box(tx0, 0, tz0, tx1, .55, tz0 + .08, C.tower, 'tower', M.conc); o.box(tx0, 0, tz1 - .08, tx1, .55, tz1, C.tower, 'tower', M.conc);
    o.tip([tx0, 0, tz0, tx1, .55, tz1], 'Basin — cooled water collects here before the pump', '集水盘 — 冷却后的水在此汇集，再进入水泵', 'tower');
    [tx0, tx1 - .1].forEach(function (x) { o.box(x, .55, tz0, x + .1, tH, tz1, C.tower, 'tower', M.wall, { a: .4 }); });
    o.box(tx0, tH, tz0, tx1, tH + .15, tz1, C.tower, 'tower', M.wall); o.cyl((tx0 + tx1) / 2, tH + .15, (tz0 + tz1) / 2, 1.5, 1.1, C.tower, 'tower', M.wall, 24);
    o.fan((tx0 + tx1) / 2, tH + .8, (tz0 + tz1) / 2, 1.35, 0, 2.4); o.tip([tx0, tH, tz0, tx1, tH + 1.3, tz1], 'Fan — draws outdoor air up through the fill', '风机 — 抽吸室外空气向上穿过填料', 'tower');
    o.box(tx0 + .2, 1.3, tz0 + .2, tx1 - .2, 3.6, tz1 - .2, rgb('#E7F1F5'), 'tower', M.fins, { a: .75 }); o.tip([tx0 + .2, 1.3, tz0 + .2, tx1 - .2, 3.6, tz1 - .2], 'Fill — thin plastic sheets spread the water into a film so it meets as much air as possible', '填料 — 薄塑料片将水展成水膜，增大与空气的接触面', 'tower');
    o.box(tx0 + .2, 4.3, tz0 + .2, tx1 - .2, 4.5, tz1 - .2, rgb('#B7C3CC'), 'tower', M.louvre); o.tip([tx0 + .2, 4.25, tz0 + .2, tx1 - .2, 4.55, tz1 - .2], 'Drift eliminators — catch droplets before the air leaves', '收水器 — 在空气排出前截留水滴', 'tower');
    for (var n = 0; n < 4; n++) { var nx = tx0 + .7 + n * .9; o.pipe([[nx, 4.0, tz0 + .4], [nx, 4.0, tz1 - .4]], .05, K.cwR, 'tower'); S.emitter({ type: 'spray', gr: gSpr, L: 'site', heads: [[nx, 3.95, tz0 + 1.2], [nx, 3.95, tz1 - 1.2]], n: 18, floor: .55, c: [120, 180, 230], a: 140, size: .06 }); }
    var ap = []; for (var aj = 0; aj < 6; aj++) { var az = tz0 + .4 + aj * .62; ap.push({ pts: [[tx0 - 1.2, .9, az], [tx0 + .3, .9, az], [(tx0 + tx1) / 2, 2.2, az], [(tx0 + tx1) / 2, 4.5, (az + (tz0 + tz1) / 2) / 2], [(tx0 + tx1) / 2, 7.5, (tz0 + tz1) / 2]], hi: 2 }); }
    o.stream(gA, ap, 5, 1.6, .12, AIRC, AIRH, 140);
    o.plume(gA, [(tx0 + tx1) / 2, tH + 1.4, (tz0 + tz1) / 2], 1.2, 14, 1.4, 4, .35, [240, 244, 248], 110);
    o.tag(gA, [(tx0 + tx1) / 2, tH + 3, (tz0 + tz1) / 2], 'Warm, moist air out — about 1 % of the water evaporates and carries the heat', '温湿空气排出 — 约1%的水蒸发并带走热量');
    o.flow(gMk, [[tx1 + 1.5, .7, tz1 - .4], [tx1 - .2, .7, tz1 - .4], [tx1 - .4, .45, tz1 - .4]], .04, K.cwS); o.flow(gMk, [[tx0 + .4, .2, tz1 - .3], [tx0 - .6, .2, tz1 + .6], [tx0 - 1.4, .2, tz1 + .6]], .04, K.gas);
    o.tag(gMk, [tx1 + 1.2, 1.1, tz1 - .4], 'Make-up water replaces evaporation; blowdown limits mineral build-up', '补水补充蒸发损失；排污控制矿物浓缩');
    var steps = [
      [T('Warm chilled water returns', '温热冷冻水回流'), T('Water that has cooled the halls returns at about ' + cR + ' °C and enters the evaporator tubes.', '冷却机房后的冷冻水以约' + cR + ' °C返回，进入蒸发器管束。'), ['chw'], { t: [-3.4, .9, 0], d: 6, yaw: -.7, pit: .32 }],
      [T('Evaporator: refrigerant boils', '蒸发器：制冷剂沸腾'), T('Around the tubes the refrigerant boils at low pressure, taking the heat; the chilled water leaves at about ' + cS + ' °C.', '管外制冷剂在低压下沸腾吸热；冷冻水以约' + cS + ' °C流出。'), ['chw', 'refV'], { t: [-1.7, 1, 0], d: 5, yaw: .35, pit: .25 }],
      [T('Compressor', '压缩机'), T('The compressor squeezes the refrigerant vapour, raising its pressure and temperature so it can reject heat to warmer water.', '压缩机压缩制冷剂蒸汽，提高其压力和温度，使其能向更热的水放热。'), ['refV', 'refH'], { t: [-1.6, 2.6, 0], d: 4, yaw: .5, pit: .3 }],
      [T('Condenser', '冷凝器'), T('The hot gas condenses on the condenser tubes, heating the condenser water from ' + wS + ' to ' + wR + ' °C.', '高温气体在冷凝器管外凝结，将冷却水由' + wS + ' °C加热到' + wR + ' °C。'), ['refH', 'cw'], { t: [-1.2, 1.9, 0], d: 5, yaw: .3, pit: .2 }],
      [T('Expansion valve', '膨胀阀'), T('Liquid refrigerant passes the expansion valve; its pressure drops and it flashes cold, ready to boil again in the evaporator.', '液态制冷剂经膨胀阀降压骤冷，再进入蒸发器沸腾，循环往复。'), ['refL'], { t: [-3.2, 1.3, .5], d: 3, yaw: -.4, pit: .3 }],
      [T('Condenser water to the tower', '冷却水送往冷却塔'), T('The warmed condenser water is pumped to the cooling tower and sprayed over the fill.', '升温的冷却水被泵送至冷却塔，喷淋在填料上。'), ['cw', 'spray'], { t: [4.6, 3.2, 0], d: 9, yaw: .55, pit: .3 }],
      [T('Evaporation carries the heat away', '蒸发带走热量'), T('The fan draws outdoor air up through the falling water. About 1 % of the water evaporates; that evaporation takes the heat out of the remaining water, which falls cooled into the basin.', '风机抽吸室外空气向上穿过下落的水流。约1%的水蒸发，带走剩余水的热量，冷却后的水落入集水盘。'), ['air', 'spray'], { t: [5.4, 3, -.2], d: 10, yaw: .9, pit: .22 }],
      [T('Make-up and blowdown', '补水与排污'), T('Fresh make-up water replaces what evaporates, and a small blowdown keeps dissolved minerals in check; water treatment prevents scale and corrosion.', '补充新鲜水以替代蒸发水量，少量排污控制溶解矿物；水处理防止结垢及腐蚀。'), ['mkp', 'cw'], { t: [6.4, 1, 1.4], d: 7, yaw: .7, pit: .35 }]
    ];
    return { title: T('Chiller and cooling tower: the refrigeration cycle and heat rejection', '冷机与冷却塔：制冷循环与散热'), intro: T('Follow the heat from the chilled water into the refrigerant, out to the condenser water and up into the outdoor air.', '跟随热量从冷冻水进入制冷剂，再到冷却水，最终排入室外空气。'),
      facts: [T('Chilled water ' + cS + ' → ' + cR + ' °C', '冷冻水 ' + cS + ' → ' + cR + ' °C'), T('Condenser water ' + wS + ' → ' + wR + ' °C', '冷却水 ' + wS + ' → ' + wR + ' °C'), T('Cycle: evaporator → compressor → condenser → expansion valve', '循环：蒸发器 → 压缩机 → 冷凝器 → 膨胀阀')],
      steps: steps, cam: { t: [1.8, 2, 0], d: 15, yaw: .62, pit: .32 } };
  }

  /* ================================================================ 4 · power chain from 20 kV to the GPU */
  function power(S, ctx) {
    var o = kit(S), el = (ctx && ctx.R && ctx.R.el) || {}, lvV = num(el.lvV, 400), upsMin = (ctx && ctx.p && ctx.p.upsMin) || 5, li = !ctx || !ctx.p || ctx.p.battery !== 'VRLA';
    var gMV = o.grp('mv', 4, 5), gLV = o.grp('lv', 4, 5), gDC = o.grp('dc', 3, 4, false), gAC = o.grp('ac', 4, 5), gBus = o.grp('bus', 4, 5), gPS = o.grp('dc50', 4, 5), gGen = o.grp('gen', 4, 5, false);
    o.floor(-7, -3.9, 9, 3.4, rgb('#D7DAE3'), M.conc);
    /* 20 kV vacuum-breaker cubicle, side panel open */
    var x = -6.4;
    o.box(x, 0, -.6, x + .8, 2.3, .6, C.mv, 'mvsg', 0, { me: M.cubicle }); o.box(x + .82, 0, -.58, x + .84, 2.3, .58, C.mv, 'mvsg', M.glass, { a: .25 });
    o.box(x + .15, 1.85, -.5, x + .7, 2.2, .5, rgb('#B7854A'), 'mvsg', M.steel); o.box(x + .2, .6, -.3, x + .7, 1.3, .3, rgb('#3A4E6A'), 'mvsg', M.steel); for (var p = 0; p < 3; p++) o.cyl(x + .35 + p * .12, .9, 0, .05, .35, CHIP, 'mvsg', 0);
    o.tip([x, 0, -.6, x + .85, 2.3, .6], '20 kV cubicle — busbars on top, vacuum circuit breaker on a withdrawable truck, CTs and the cable compartment below', '20 kV开关柜 — 顶部母线、手车式真空断路器、下方CT及电缆室', 'mvsg');
    o.flow(gMV, [[x - .8, .4, 0], [x + .4, .4, 0], [x + .4, 2.0, 0], [x + .4, 1.0, 0], [x + 1.4, .2, 0], [-4.2, .2, 0]], .05, K.mv);
    o.tag(gMV, [x + .4, 2.6, 0], '20 kV in — protected by the vacuum breaker', '20 kV进线 — 真空断路器保护');
    /* cast-resin transformer, enclosure removed: core and windings */
    var tx = -4.2;
    o.box(tx, 0, -.8, tx + 1.6, .15, .8, INK, 'tx', M.steel);
    [-.55, 0, .55].forEach(function (dz) { o.box(tx + .65, .15, dz - .12, tx + .95, 2.0, dz + .12, CORE, 'tx', M.steel); o.cyl(tx + .8, .35, dz, .26, 1.4, WIND, 'tx', 0, 16); o.cyl(tx + .8, .3, dz, .2, 1.5, rgb('#7D8A9A'), 'tx', 0, 14); });
    o.box(tx + .5, 1.95, -.85, tx + 1.1, 2.15, .85, CORE, 'tx', M.steel);
    o.tip([tx, 0, -.85, tx + 1.6, 2.2, .85], 'Cast-resin transformer — laminated steel core; high-voltage winding outside, low-voltage winding inside; 20 kV → ' + lvV + ' V', '树脂浇注变压器 — 叠片铁芯；外侧高压绕组、内侧低压绕组；20 kV → ' + lvV + ' V', 'tx');
    o.flow(gLV, [[tx + 1.2, 1.2, 0], [tx + 1.9, 2.3, 0], [-1.8, 2.3, 0], [-1.8, 1.6, 0]], .05, K.lv);
    o.tag(gLV, [tx + 1.2, 2.6, 0], lvV + ' V out', lvV + ' V输出');
    /* LV switchboard with ACB and the transfer switch; generator outside */
    var lx = -2.0;
    o.box(lx, 0, -.6, lx + .9, 2.2, .6, C.lv, 'lv', 0, { me: M.cubicle }); o.box(lx + .2, .9, -.35, lx + .75, 1.4, .35, INK, 'lv', M.steel); o.screen(lx + .91, 1.6, -.2, lx + .93, 1.8, .2);
    o.tip([lx, 0, -.6, lx + .9, 2.2, .6], 'LV main switchboard — air circuit breakers; the transfer switch selects utility or generator', '低压总配电柜 — 框架断路器；转换开关选择市电或发电机', 'lv');
    o.box(lx - .6, 0, -3.4, lx + 2.2, 1.6, -2.2, C.gen, 'gen', M.gen); o.box(lx + 2.2, .2, -3.3, lx + 2.6, 1.5, -2.3, C.txF, 'gen', M.fins); o.cyl(lx - .3, 1.6, -2.8, .1, 1.2, C.stack, 'gen', M.steel);
    o.tip([lx - .6, 0, -3.4, lx + 2.6, 1.6, -2.2], 'Diesel generator — engine, alternator and radiator; starts within about 10 s of a utility failure', '柴油发电机 — 发动机、发电机及散热器；市电中断后约10 s内启动', 'gen');
    o.flow(gGen, [[lx + .4, 1.2, -2.2], [lx + .4, 1.2, -.8], [lx + .45, 1.2, -.6]], .05, K.lv); o.tag(gGen, [lx + .8, 1.9, -2.8], 'Generator → transfer switch (only when the utility fails)', '发电机 → 转换开关（仅市电中断时）');
    o.flow(gLV, [[lx + .45, 1.1, 0], [lx + .95, 1.1, 0], [0, 1.1, 0]], .05, K.lv);
    /* UPS cut open: rectifier, DC link with capacitors, inverter, static bypass; battery cabinet */
    var ux = 0;
    o.box(ux, 0, -.6, ux + 1.6, 2.0, .6, C.ups, 'ups', 0, { me: M.cubicle }); o.box(ux + 1.61, .02, -.58, ux + 1.63, 1.98, .58, C.ups, 'ups', M.glass, { a: .2 });
    o.box(ux + .1, .3, -.45, ux + .5, 1.7, .45, rgb('#3A4E6A'), 'ups', M.steel); o.box(ux + .6, .3, -.45, ux + .95, 1.7, .45, rgb('#2E7D5B'), 'ups', M.steel); o.box(ux + 1.05, .3, -.45, ux + 1.45, 1.7, .45, rgb('#3A4E6A'), 'ups', M.steel);
    for (var c = 0; c < 4; c++) o.cyl(ux + .7 + (c % 2) * .14, 1.0, -.25 + Math.floor(c / 2) * .4, .05, .3, CHIP, 'ups', 0);
    o.box(ux + .1, 1.78, -.45, ux + 1.45, 1.9, .45, YEL, 'ups', M.steel);
    o.tip([ux + .1, .3, -.45, ux + .5, 1.7, .45], 'Rectifier — turns AC into DC and charges the batteries', '整流器 — 将交流变为直流并为蓄电池充电', 'ups');
    o.tip([ux + .6, .3, -.45, ux + .95, 1.7, .45], 'DC link — capacitors and the battery connection hold the energy between the converters', '直流母线 — 电容及蓄电池连接，在两级变换之间储能', 'ups');
    o.tip([ux + 1.05, .3, -.45, ux + 1.45, 1.7, .45], 'Inverter — makes clean, stable AC from DC for the IT load', '逆变器 — 将直流转换为稳定纯净的交流供IT负载', 'ups');
    o.tip([ux + .1, 1.75, -.45, ux + 1.45, 1.95, .45], 'Static bypass — transfers the load to the utility in a few milliseconds if the inverter fails', '静态旁路 — 逆变器故障时数毫秒内将负载切换到市电', 'ups');
    o.box(ux, 0, -1.8, ux + 1.6, 2.0, -1.0, rgb('#3A3F57'), 'batt', M.batt); o.tip([ux, 0, -1.8, ux + 1.6, 2, -1], (li ? 'Lithium-ion (LFP)' : 'VRLA') + ' battery cabinets — ' + upsMin + ' minutes at full load, until the generators take over', (li ? '锂电（磷酸铁锂）' : '铅酸') + '电池柜 — 满载' + upsMin + '分钟，直至发电机接管', 'batt');
    o.flow(gDC, [[ux + .75, 1.0, -.45], [ux + .75, 1.0, -1.0]], .05, K.dc); o.tag(gDC, [ux + .8, 2.3, -1.4], 'Batteries carry the load for ' + upsMin + ' min', '蓄电池供电' + upsMin + '分钟');
    o.flow(gAC, [[ux - .1, 1.1, 0], [ux + .3, 1.1, 0], [ux + .78, 1.1, 0], [ux + 1.25, 1.1, 0], [ux + 1.7, 1.1, 0], [2.2, 1.1, 0], [2.2, 2.7, 0]], .05, K.lv);
    o.tag(gAC, [ux + .8, 2.35, 0], 'AC → DC → AC: the UPS always conditions the power', '交流 → 直流 → 交流：UPS持续调节电能');
    /* overhead busways A and B, tap-off box, rack power shelf, 50 V DC busbar, server board with voltage regulators */
    var bx = 2.2;
    o.box(bx - .2, 2.7, -.35, 7.6, 2.85, -.15, C.busA, 'busway', M.steel); o.box(bx - .2, 2.7, .15, 7.6, 2.85, .35, C.busB, 'busway', M.steel);
    o.tip([bx - .2, 2.65, -.4, 7.6, 2.9, .4], 'Busways A and B — two independent feeds over the rack rows', 'A、B路母线槽 — 机柜列上方两路独立供电', 'busway');
    o.flow(gBus, [[bx, 2.78, -.25], [6.2, 2.78, -.25], [6.2, 2.45, -.25]], .05, K.busA); o.flow(gBus, [[bx, 2.78, .25], [6.4, 2.78, .25], [6.4, 2.45, .25]], .05, K.busB);
    o.box(6.05, 2.3, -.4, 6.55, 2.7, .4, INK, 'busway', M.steel); o.tip([6, 2.25, -.45, 6.6, 2.7, .45], 'Tap-off boxes — breakers that feed each rack from busway A and B', '插接箱 — 从A、B母线为每个机柜供电的断路器', 'busway');
    var rx = 6.0; o.box(rx, 0, -.6, rx + .6, 2.25, .6, C.rackHd, 'gpurack', 0, { me: 35 });
    o.box(rx + .02, 1.7, -.5, rx + .58, 1.9, .5, rgb('#3A3F57'), 'pdu', 0, { me: 37 }); o.tip([rx, 1.65, -.55, rx + .62, 1.95, .55], 'Power shelf — rectifiers convert AC to 50 V DC (≈ 97.5 % efficient)', '电源架 — 整流模块将交流变为50 V直流（效率约97.5%）', 'pdu');
    o.box(rx + .62, .3, -.03, rx + .66, 1.9, .03, CU, 'busway', M.steel); o.flow(gPS, [[rx + .3, 1.8, 0], [rx + .64, 1.8, 0], [rx + .64, .4, 0]], .03, K.dc);
    o.tag(gPS, [rx + .9, 1.4, 0], '50 V DC busbar → every tray', '50 V直流母排 → 各托盘');
    var bxa = 7.3; o.box(bxa, .9, -.5, bxa + .9, .93, .5, PCB, 'gpurack', 0); o.box(bxa + .3, .93, -.15, bxa + .6, .96, .15, CHIP, 'gpurack', 0); o.box(bxa + .32, .96, -.13, bxa + .58, .99, .13, GLOWO, 'gpurack', M.glow);
    for (var v = 0; v < 8; v++) o.box(bxa + .12 + (v % 4) * .05, .93, -.4 + Math.floor(v / 4) * .7, bxa + .15 + (v % 4) * .05, .97, -.36 + Math.floor(v / 4) * .7, INK, 'gpurack', 0);
    o.tip([bxa, .85, -.5, bxa + .9, 1.0, .5], 'Server board — voltage regulators step 50 V DC down to below 1 V at hundreds of amperes for the GPU', '服务器主板 — 电压调节器将50 V直流降至1 V以下、数百安培供GPU使用', 'gpurack');
    o.flow(gPS, [[rx + .64, .95, 0], [bxa + .2, .95, 0], [bxa + .45, .97, 0]], .02, K.dc); o.tag(gPS, [bxa + .45, 1.4, 0], '< 1 V, hundreds of amps → GPU', '<1 V、数百安培 → GPU');
    var steps = [
      [T('20 kV supply and its breaker', '20 kV供电及断路器'), T('Power arrives at 20 kV from the substation. A vacuum circuit breaker on a withdrawable truck protects each feeder; protection relays trip it in milliseconds on a fault.', '电力以20 kV由变电站送来。手车式真空断路器保护每一馈线，故障时保护继电器在毫秒级跳闸。'), ['mv'], { t: [-6, 1.2, 0], d: 4.5, yaw: .55, pit: .3 }],
      [T('Transformer: 20 kV → ' + lvV + ' V', '变压器：20 kV → ' + lvV + ' V'), T('The transformer has a laminated steel core with the high-voltage winding outside and the low-voltage winding inside. The magnetic field links them and steps the voltage down with about 99 % efficiency.', '变压器由叠片铁芯及外侧高压绕组、内侧低压绕组组成。磁场耦合两绕组，以约99%的效率降压。'), ['mv', 'lv'], { t: [-3.4, 1.1, 0], d: 4, yaw: .45, pit: .25 }],
      [T('LV switchboard and transfer switch', '低压配电柜及转换开关'), T('Air circuit breakers distribute the power. The automatic transfer switch connects the generator if the utility fails.', '框架断路器分配电能。市电中断时，自动转换开关接入发电机。'), ['lv'], { t: [-1.4, 1.1, -1.2], d: 6.4, yaw: .75, pit: .34 }],
      [T('UPS: rectifier', 'UPS：整流器'), T('In the UPS the rectifier turns AC into DC and keeps the batteries charged.', 'UPS内的整流器将交流变为直流，并为蓄电池保持充电。'), ['ac'], { t: [.4, 1, 0], d: 3.4, yaw: .9, pit: .2 }],
      [T('UPS: batteries bridge the gap', 'UPS：蓄电池衔接'), T('If the utility fails, the batteries feed the DC link instantly for about ' + upsMin + ' minutes, long enough for the generators to start and take over.', '市电中断时，蓄电池立即向直流母线供电约' + upsMin + '分钟，足以让发电机启动并接管。'), ['dc', 'ac', 'gen'], { t: [.4, 1, -1.2], d: 6, yaw: 2.45, pit: .38 }],
      [T('UPS: inverter and static bypass', 'UPS：逆变器及静态旁路'), T('The inverter makes clean, stable AC from the DC link. If it fails, the static bypass moves the load to the utility within a few milliseconds.', '逆变器由直流母线产生稳定纯净的交流电。逆变器故障时，静态旁路数毫秒内将负载切换至市电。'), ['ac'], { t: [1.2, 1.3, 0], d: 3.4, yaw: .9, pit: .25 }],
      [T('Busways A and B', 'A、B路母线'), T('Two independent busways run over the rack rows. Tap-off boxes with breakers feed every rack from both, so one feed can be maintained while the other carries the load.', '两路独立母线槽敷设于机柜列上方。带断路器的插接箱从两路母线为每个机柜供电，一路检修时另一路承担负载。'), ['bus'], { t: [4.5, 2.6, 0], d: 6, yaw: .5, pit: .3 }],
      [T('Rack power shelf: AC → 50 V DC', '机柜电源架：交流 → 50 V直流'), T('Power shelves convert the AC to 50 V DC on a copper busbar along the rack; every tray connects to it directly.', '电源架将交流转换为沿机柜敷设的50 V直流铜母排供电，每个托盘直接与之连接。'), ['dc50'], { t: [6.4, 1.4, 0], d: 3.4, yaw: .9, pit: .2 }],
      [T('On the board: down to the GPU', '主板上：降压至GPU'), T('Voltage regulators next to the GPU step 50 V down to below 1 V at hundreds of amperes. Every watt that reaches the chip finally becomes heat for the cooling system.', 'GPU旁的电压调节器将50 V降至1 V以下、数百安培。到达芯片的每一瓦电最终都变为热量，由制冷系统带走。'), ['dc50'], { t: [7.7, 1, 0], d: 2.2, yaw: .55, pit: .55 }]
    ];
    return { title: T('Power chain: from 20 kV to the GPU', '供电链：从20 kV到GPU'), intro: T('Follow one feeder from the 20 kV switchboard through the transformer, the UPS and the busways down to the chip, and see what happens when the utility fails.', '跟随一路馈线，从20 kV开关柜经变压器、UPS及母线直到芯片，并了解市电中断时如何应对。'),
      facts: [T('20 kV → ' + lvV + ' V → UPS → busway → 50 V DC → < 1 V', '20 kV → ' + lvV + ' V → UPS → 母线 → 50 V直流 → <1 V'), T('UPS autonomy ' + upsMin + ' min (' + (li ? 'Li-ion' : 'VRLA') + ')', 'UPS后备' + upsMin + '分钟（' + (li ? '锂电' : '铅酸') + '）'), T('Two independent paths A and B to every rack', '每个机柜两路独立供电A、B')],
      steps: steps, cam: { t: [.6, 1.2, .3], d: 16, yaw: .5, pit: .32 } };
  }

  /* ================================================================ 5 · substation: GIS bay cut open and the main transformer */
  function gis(S, ctx) {
    var o = kit(S), hv = (ctx && ctx.R && ctx.R.el && ctx.R.el.hv) || {}, kv = hv.kv > 20 ? (hv.ibt ? 150 : hv.kv) : 150, ratio = (hv.ht && hv.ht.ratio) || '150/20 kV', mva = (hv.ht && hv.ht.mva) || 60;
    var gP = o.grp('hv', 4, 5), gO = o.grp('oil', .7, 3), gS = o.grp('sig', 5, 4, false), gG = o.grp('gas', 3, 4, false), gM = o.grp('mvo', 4, 5);
    o.floor(-6, -3, 10, 3.6, rgb('#D2D5DB'), M.conc);
    /* GIS bay along x: cable sealing end → earthing/line disconnector → CT → breaker → bus disconnectors → busbars */
    var y0 = 1.3, r = .42;
    o.cylH('z', -2.6, 2.6, -5.0, 2.9, .38, SF6, 'sub', M.steel, 16); o.cylH('z', -2.6, 2.6, -5.0, 3.8, .38, SF6, 'sub', M.steel, 16);
    o.tip([-5.4, 2.5, -2.6, -4.6, 4.2, 2.6], 'Double busbar — two sets of three-phase conductors in SF6-filled enclosures', '双母线 — 充SF6外壳内的两组三相导体', 'sub');
    [2.9, 3.8].forEach(function (yb, i) { o.cyl(-4.4 + i * .5, y0, 0, .26, yb - y0, SF6, 'sub', M.steel); o.box(-4.6 + i * .5, y0 + .4, -.62, -4.2 + i * .5, y0 + .8, -.3, rgb('#4A5266'), 'sub', M.steel); });
    o.tip([-4.8, y0, -.7, -3.6, 3.9, .4], 'Bus disconnectors — choose bus 1 or bus 2; motor drives with position indicators', '母线隔离开关 — 选择I母或II母；带位置指示的电动机构', 'sub');
    o.cylH('x', -4.4, -2.6, 0, y0, .3, SF6, 'sub', M.steel);
    o.cylH('x', -2.6, .2, 0, y0, r, SF6, 'sub', M.steel, 18, .32); o.cylH('x', -2.4, -1.7, .001, y0, r * .5, rgb('#8A93A7'), 'sub', M.steel, 14); o.cylH('x', -1.15, -.1, .001, y0, r * .5, rgb('#8A93A7'), 'sub', M.steel, 14); o.cylH('x', -1.7, -1.55, .001, y0, r * .22, CU, 'sub', M.steel, 10); o.cylH('x', -1.3, -1.15, .001, y0, r * .22, CU, 'sub', M.steel, 10);
    o.cylH('x', -1.6, -1.2, .002, y0, r * .62, rgb('#F59E0B'), 'sub', M.glow, 12);
    o.box(-1.8, 0, -.85, -.8, y0 - r, -.35, rgb('#4A5266'), 'sub', M.steel); o.box(-1.4, .5, -.86, -1.2, .8, -.84, YEL, 'sub', M.glow, { fg: NOEDGE });
    o.tip([-2.7, 0, -.9, .3, y0 + r, .5], 'SF6 circuit breaker (cut open) — fixed and moving contacts; the spring drive opens them and a puffer jet of SF6 quenches the arc within about 50 ms', 'SF6断路器（剖视）— 静、动触头；弹簧机构分闸，SF6压气吹弧在约50 ms内灭弧', 'sub');
    o.cylH('x', .2, 1.2, 0, y0, r * 1.25, SF6, 'sub', M.steel, 18, .32); o.cylH('x', .2, 1.2, .001, y0, .07, CU, 'sub', M.steel, 10); for (var ci = 0; ci < 3; ci++) o.cylH('x', .3 + ci * .3, .45 + ci * .3, .003, y0, r * 1.15, rgb('#6E5A3A'), 'sub', M.steel, 16);
    o.tip([.2, y0 - .6, -.6, 1.2, y0 + .6, .6], 'Current transformer — ring cores around the conductor measure current for protection and metering', '电流互感器 — 套在导体上的环形铁芯，为保护和计量测量电流', 'sub');
    o.cylH('x', 1.2, 2.4, 0, y0, .3, SF6, 'sub', M.steel); o.cyl(1.8, y0, 0, .26, .9, SF6, 'sub', M.steel); o.box(1.6, y0 + .7, -.55, 2.0, y0 + 1.0, -.25, RED, 'sub', M.steel);
    o.tip([1.2, y0 - .4, -.6, 2.4, y0 + 1.1, .5], 'Line disconnector and earthing switches — isolate the circuit and earth it before anyone works on it', '线路隔离开关及接地开关 — 检修前隔离并接地', 'sub');
    o.cyl(2.8, 0, 0, .3, y0, SF6, 'sub', M.steel); o.cylH('x', 2.4, 2.8, 0, y0, .3, SF6, 'sub', M.steel); o.tip([2.4, 0, -.4, 3.2, y0 + .4, .4], 'Voltage transformer — measures the line voltage for protection and synchronising', '电压互感器 — 测量线路电压，用于保护及同期', 'sub');
    o.cyl(3.6, 0, 0, .34, y0 + .3, SF6, 'sub', M.steel); o.cylH('x', 2.8, 3.6, 0, y0, .3, SF6, 'sub', M.steel); o.cyl(3.6, -.6, 0, .12, .6, CHIP, 'cable', 0);
    o.tip([3.2, -.6, -.4, 4, y0 + .4, .4], 'Cable sealing end — the high-voltage cable from the line enters the gas-insulated switchgear here', '电缆终端 — 来自线路的高压电缆在此进入GIS', 'sub');
    o.box(-2.4, 0, 1.0, -1.6, 2.0, 1.6, C.lv, 'sub', 0, { mz: M.cubicle }); o.screen(-2.3, 1.3, 1.6, -1.7, 1.7, 1.62); o.led(-2.2, 1.1, 1.61, rgb('#1FAE6B')); o.led(-2.05, 1.1, 1.61, rgb('#F3AB29'));
    o.tip([-2.4, 0, 1, -1.6, 2, 1.65], 'Local control cubicle — mimic diagram, interlocks, gas density alarms; protection relays sit in the control building', '就地控制柜 — 模拟图、联锁、气体密度报警；保护装置位于控制楼', 'sub');
    [-1.2, .7, 1.8].forEach(function (gx2) { o.cyl(gx2, y0 + r, .25, .05, .25, ALU, 'sub', M.steel); o.box(gx2 - .08, y0 + r + .25, .17, gx2 + .08, y0 + r + .4, .33, WHITE, 'sub', 0); });
    o.flow(gS, [[-1.2, y0 + .9, .25], [-1.2, 2.2, 1.2], [-2.0, 2.2, 1.3]], .02, K.sig); o.flow(gG, [[-1.2, y0 + .45, .25], [-1.2, y0 + .9, .25]], .03, K.gas);
    o.tag(gG, [-1.2, y0 + 1.4, .4], 'SF6 density monitor — alarm, then block, before insulation is lost', 'SF6密度监视器 — 在绝缘失效前先报警、后闭锁');
    o.flow(gP, [[3.6, -.5, 0], [3.6, y0, 0], [-2.6, y0, 0], [-4.4, y0, 0], [-4.4, 2.9, 0], [-5.0, 2.9, 0], [-5.0, 2.9, 2.6], [-5.0, 2.9, 3.0]], .07, K.hv);
    o.tag(gP, [3.6, .2, .6], kv + ' kV IN from the line', kv + ' kV由线路进入'); o.tag(gP, [-5, 3.6, 2.6], 'Busbars → transformer bay', '母线 → 主变间隔');
    /* main transformer cut open: core, windings in oil, tap changer, conservator with Buchholz relay, radiators and fans, bushings, NGR */
    var tx0 = 4.2, tx1 = 7.6, tz0 = -1.4, tz1 = 1.4, H = 3.2;
    o.box(tx0, 0, tz0, tx1, .2, tz1, INK, 'tx', M.steel); o.box(tx0, .2, tz0, tx1, H, tz1, rgb('#E4C98A'), 'tx', M.water, { a: .28 });
    o.box(tx0 + .3, .3, -.9, tx0 + .5, 2.9, .9, CORE, 'tx', M.steel); o.box(tx1 - .5, .3, -.9, tx1 - .3, 2.9, .9, CORE, 'tx', M.steel); o.box(tx0 + .3, .3, -.9, tx1 - .3, .5, .9, CORE, 'tx', M.steel); o.box(tx0 + .3, 2.7, -.9, tx1 - .3, 2.9, .9, CORE, 'tx', M.steel);
    [tx0 + 1.1, tx0 + 1.7, tx1 - 1.1].forEach(function (wx) { o.cyl(wx, .55, 0, .42, 2.1, WIND, 'tx', 0, 18); o.cyl(wx, .5, 0, .28, 2.2, rgb('#8C5A2B'), 'tx', 0, 16); o.box(wx - .07, .5, -.07, wx + .07, 2.7, .07, CORE, 'tx', M.steel); });
    o.tip([tx0, 0, tz0, tx1, H, tz1], 'Main transformer ' + ratio + ', ' + mva + ' MVA (cut open) — three-limb laminated core; high- and low-voltage windings in oil', '主变压器 ' + ratio + '，' + mva + ' MVA（剖视）— 三柱式叠片铁芯；油中高、低压绕组', 'tx');
    o.box(tx1 - .2, .2, tz1, tx1 + .3, 2.6, tz1 + .5, rgb('#8A93A7'), 'tx', M.steel); o.tip([tx1 - .25, .2, tz1, tx1 + .35, 2.6, tz1 + .55], 'On-load tap changer — adjusts the turns ratio to hold the 20 kV voltage steady', '有载分接开关 — 调整匝比以稳定20 kV电压', 'tx');
    o.cylH('x', tx0 + .3, tx1 - .6, tz0 - .2, H + 1.0, .4, C.ptx, 'tx', M.steel, 14); o.pipe([[tx0 + 1.8, H + .6, tz0 - .2], [tx0 + 1.8, H + .2, tz0 + .2]], .05, C.steel, 'tx', M.steel); o.box(tx0 + 1.68, H + .25, tz0 - .05, tx0 + 1.92, H + .45, tz0 + .15, RED, 'tx', M.steel);
    o.tip([tx0 + .3, H + .4, tz0 - .7, tx1 - .6, H + 1.5, tz0 + .3], 'Conservator and Buchholz relay — the conservator lets the oil expand; the Buchholz relay trips on gas from an internal fault', '储油柜及瓦斯继电器 — 储油柜容纳油的膨胀；内部故障产生气体时瓦斯继电器跳闸', 'tx');
    for (var rr = 0; rr < 6; rr++) o.box(tx1 + .5, .6, tz0 + .1 + rr * .45, tx1 + 1.6, H - .2, tz0 + .3 + rr * .45, C.txF, 'tx', M.fins);
    [tz0 + .7, tz1 - .7].forEach(function (fz2) { S.fan(tx1 + 1.05, .35, fz2, .3, 5, { k: 'tx', L: 'site', s: 3, c: [60, 70, 88] }); });
    o.tip([tx1 + .5, .3, tz0, tx1 + 1.6, H, tz1], 'Radiators and fans — hot oil rises into them, cools and sinks back (ONAN; fans add ONAF)', '散热器及风扇 — 热油上升进入散热器，冷却后下沉回油箱（ONAN；风扇启动为ONAF）', 'tx');
    for (var b = 0; b < 3; b++) { o.cyl(tx0 + .9 + b * .75, H, tz0 + .5, .11, 1.6, rgb('#6F7887'), 'tx', M.insul); o.cyl(tx0 + .9 + b * .75, H, tz1 - .45, .08, .7, rgb('#8B5E3C'), 'tx', M.insul); }
    o.box(tx1 + 2.0, 0, tz1 - .6, tx1 + 2.8, 1.6, tz1 + .2, C.lv, 'sub', M.grille); o.tip([tx1 + 2, 0, tz1 - .6, tx1 + 2.8, 1.6, tz1 + .2], 'Neutral earthing resistor — limits the 20 kV earth-fault current', '中性点接地电阻 — 限制20 kV接地故障电流', 'sub');
    var op = []; for (var w = 0; w < 3; w++) { var wx2 = tx0 + 1.1 + w * .6; op.push({ pts: [[wx2, .7, 0], [wx2, 2.9, 0], [tx1 + .8, 2.7, .3 - w * .3], [tx1 + 1.3, .8, .3 - w * .3], [wx2, .4, .5]], hi: 2 }); }
    o.stream(gO, op, 6, .45, .06, [235, 120, 60], [240, 200, 90], 160);
    o.tag(gO, [tx1 + 1.1, 3.4, 0], 'Hot oil → radiators → cooled oil back to the windings', '热油 → 散热器 → 冷却后回到绕组');
    o.flow(gP, [[-5.0, 2.9, 3.0], [tx0 + .9, 4.4, 3.0], [tx0 + .9, H + 1.6, tz0 + .5]], .07, K.hv);
    o.flow(gM, [[tx0 + 1.65, H + .7, tz1 - .45], [tx0 + 1.65, H + 1.4, tz1 + 1.2], [tx1 + 4, 1.2, tz1 + 1.2]], .06, K.mv);
    o.tag(gM, [tx1 + 3, 1.8, tz1 + 1.2], '20 kV OUT → MV switchroom', '20 kV输出 → 中压开关室');
    o.flow(gS, [[-2.0, 2.2, 1.3], [-2.0, 3.6, 2.4], [tx0, 3.6, 2.4]], .02, K.sig);
    var steps = [
      [T('Power enters the GIS', '电力进入GIS'), T('The ' + kv + ' kV circuit from the line or cable enters through the sealing end into compartments filled with SF6 gas, which insulates far better than air, so the switchgear is a fraction of the size of an open yard.', kv + ' kV回路由线路或电缆经终端进入充SF6气体的气室。SF6绝缘性能远优于空气，因此GIS的占地仅为敞开式变电站的一小部分。'), ['hv'], { t: [2.6, 1.2, 0], d: 5, yaw: .7, pit: .25 }],
      [T('Isolate and earth for safe work', '隔离并接地以安全检修'), T('Disconnectors open the circuit visibly and earthing switches connect it to earth, so the section is safe before anyone works on it. Interlocks stop wrong operations.', '隔离开关可见地断开回路，接地开关将其接地，确保检修前该段安全。联锁防止误操作。'), ['hv'], { t: [1.8, 1.6, 0], d: 3.6, yaw: .6, pit: .3 }],
      [T('Current transformers', '电流互感器'), T('Ring cores around the conductor reproduce the current at a small value for the protection relays and the revenue meter.', '套在导体上的环形铁芯将电流按比例缩小，供保护装置及结算电表使用。'), ['hv'], { t: [.7, 1.4, 0], d: 3.2, yaw: .5, pit: .3 }],
      [T('The circuit breaker', '断路器'), T('On a trip command from the protection relay, the spring drive pulls the moving contact away; a jet of SF6 quenches the arc at the next current zero. A fault is cleared in about 50–60 ms.', '保护装置发出跳闸命令后，弹簧机构拉开动触头；SF6气流在电流过零时熄灭电弧，约50–60 ms切除故障。'), ['hv', 'sig'], { t: [-1.2, 1.2, 0], d: 3.6, yaw: .45, pit: .25 }],
      [T('Bus disconnectors and busbars', '母线隔离开关及母线'), T('Bus disconnectors connect the bay to bus 1 or bus 2. The busbars carry the power along the GIS to the transformer bays.', '母线隔离开关将间隔接入I母或II母，母线将电力沿GIS送到主变间隔。'), ['hv'], { t: [-4.6, 2.6, .4], d: 4.6, yaw: .8, pit: .3 }],
      [T('Gas monitoring', '气体监视'), T('Each compartment has a temperature-compensated SF6 density monitor. A falling density first alarms, then blocks operation before the insulation is lost.', '每个气室设有温度补偿的SF6密度监视器。密度下降时先报警，在绝缘失效前闭锁操作。'), ['gas', 'sig'], { t: [-1.2, 2, .4], d: 2.8, yaw: .3, pit: .4 }],
      [T('Transformer: ' + ratio, '变压器：' + ratio), T('Inside the tank the high- and low-voltage windings sit on a laminated three-limb core. The tap changer adjusts the ratio so the 20 kV side stays steady as the load and the grid voltage change.', '油箱内高、低压绕组套在三柱叠片铁芯上。分接开关调整变比，使20 kV侧电压随负荷及电网电压变化保持稳定。'), ['hv', 'mvo'], { t: [5.9, 1.8, 0], d: 6, yaw: .55, pit: .3 }],
      [T('Oil cooling', '油冷却'), T('The windings warm the oil, which rises into the radiators, cools and sinks back (ONAN). Fans switch on at higher load (ONAF). Winding and oil temperatures are monitored.', '绕组加热的油上升进入散热器，冷却后下沉回流（ONAN）；负荷较高时风扇启动（ONAF）。绕组及油温持续监测。'), ['oil'], { t: [7.6, 1.6, 0], d: 5, yaw: 1.05, pit: .25 }],
      [T('Protection of the transformer', '主变保护'), T('Differential protection compares currents in and out; the Buchholz relay trips on gas from an internal fault; pressure relief, temperature and the neutral earthing resistor complete the protection.', '差动保护比较流入与流出电流；内部故障产生气体时瓦斯继电器跳闸；压力释放、温度保护及中性点接地电阻共同构成主变保护。'), ['sig', 'mvo'], { t: [5.4, 3.8, -.8], d: 5, yaw: .2, pit: .4 }]
    ];
    return { title: T('Substation bay and transformer: switching and stepping down PLN power', '变电站间隔与主变：开关与降压'), intro: T('Open one GIS bay and the main transformer to see how the incoming power is switched, measured, protected and stepped down to 20 kV.', '打开一个GIS间隔及主变，了解进线电力如何被开关、测量、保护并降压至20 kV。'),
      facts: [T('GIS: SF6 insulation, sealed and compact', 'GIS：SF6绝缘，密封紧凑'), T('Fault cleared in ≈ 50–60 ms', '约50–60 ms切除故障'), T('Transformer ' + ratio + ', ' + mva + ' MVA, ONAN/ONAF', '主变 ' + ratio + '，' + mva + ' MVA，ONAN/ONAF')],
      steps: steps, cam: { t: [1.6, 1.6, .3], d: 15, yaw: .55, pit: .32 } };
  }

  /* ================================================================ 6 · fire detection and suppression */
  function fire(S, ctx) {
    var o = kit(S);
    var gSm = o.grp('smoke', .8, 4), gSg = o.grp('sig', 5, 4, false), gAg = o.grp('agent', 3, 4, false), gW = o.grp('water', 3, 4, false), gSp = o.grp('spray', 2, 3, false);
    o.floor(-5, -3.5, 5, 3.5);
    for (var i = 0; i < 4; i++) { o.box(-2 + i * .62, 0, -.6, -1.4 + i * .62, 2.2, .6, C.rack, 'rack', 0, { mz: 5 }); }
    o.box(-5, 3.2, -3.5, 5, 3.25, 3.5, rgb('#DDE2EA'), 'site', M.tiles, { a: .3 });
    /* aspirating smoke detection: sampling pipe network with holes, detector on the wall */
    var py = 3.0; o.pipe([[-4.2, py, -2.4], [3.8, py, -2.4], [3.8, py, 2.4], [-3.6, py, 2.4]], .025, rgb('#E25555'), 'vesda', 0);
    for (var h = 0; h < 9; h++) { var hx = -3.8 + h * .95; o.cyl(hx, py - .08, -2.4, .02, .08, rgb('#E25555'), 'vesda', 0); o.cyl(hx, py - .08, 2.4, .02, .08, rgb('#E25555'), 'vesda', 0); }
    o.box(-4.9, 1.4, -2.7, -4.7, 2.0, -2.1, WHITE, 'vesda', 0); o.screen(-4.69, 1.7, -2.55, -4.68, 1.9, -2.25); o.pipe([[-4.2, py, -2.4], [-4.8, py, -2.4], [-4.8, 2.0, -2.4]], .025, rgb('#E25555'), 'vesda', 0);
    o.tip([-4.95, 1.35, -2.75, -4.65, 2.05, -2.05], 'Aspirating smoke detector — an aspirator draws air through the pipes, a filter cleans it, a laser chamber counts smoke particles', '吸气式感烟探测器 — 抽气泵经管网吸入空气，过滤后由激光腔检测烟雾颗粒', 'vesda');
    var sp = []; for (var s = 0; s < 5; s++) { var sx = -3.4 + s * 1.6; sp.push({ pts: [[sx, py - .4, -2.4], [sx, py, -2.4], [-4.2, py, -2.4], [-4.8, py, -2.4], [-4.8, 2.0, -2.4]], hi: 9 }); }
    o.stream(gSm, sp, 4, .9, .05, [140, 150, 165], [140, 150, 165], 150);
    o.plume(gSm, [-.8, 2.2, 0], .2, 8, .35, 3, .12, [120, 128, 140], 90);
    o.tag(gSm, [-1.2, 3.5, -2.4], 'Air sampled continuously → detector (alert long before visible smoke)', '持续采样空气 → 探测器（在可见烟雾出现前报警）');
    /* fire alarm panel */
    o.box(4.7, 1.2, -1.2, 4.9, 2.0, -.4, RED, 'fap', 0); o.screen(4.69, 1.55, -1.1, 4.7, 1.85, -.5);
    o.tip([4.65, 1.15, -1.25, 4.95, 2.05, -.35], 'Fire alarm control panel — confirms the alarm with a second detector, sounds alarms, starts the discharge countdown and informs the NOC', '火灾报警控制器 — 以第二个探测器确认报警，发出声光报警，启动喷放倒计时并通知NOC', 'fap');
    o.flow(gSg, [[-4.8, 1.7, -2.4], [-4.8, 2.6, -3.2], [4.8, 2.6, -3.2], [4.8, 1.6, -.8]], .03, K.sig); o.tag(gSg, [0, 2.8, -3.2], 'Alarm → fire panel → NOC; HVAC dampers close', '报警 → 火灾报警控制器 → NOC；空调风阀关闭');
    /* clean agent: cylinders, manifold, discharge pipe, nozzles */
    for (var c = 0; c < 3; c++) { o.cyl(3.2 + c * .4, 0, 2.9, .16, 1.5, RED, 'agent', M.tank, 16); o.cyl(3.2 + c * .4, 1.5, 2.9, .06, .18, ALU, 'agent', M.steel); }
    o.pipe([[3.2, 1.75, 2.9], [4.0, 1.75, 2.9]], .04, ALU, 'agent', M.steel); o.pipe([[3.6, 1.75, 2.9], [3.6, 3.05, 2.9], [3.6, 3.05, 0], [-3, 3.05, 0]], .04, ALU, 'agent', M.steel);
    [-2.2, .2, 2.4].forEach(function (nx) { o.cyl(nx, 2.92, 0, .05, .13, ALU, 'agent', M.steel); });
    o.tip([3, 0, 2.7, 4.2, 1.9, 3.1], 'Clean-agent cylinders (e.g. HFC-227ea or FK-5-1-12) — discharge in about 10 s to a safe design concentration', '洁净气体钢瓶（如HFC-227ea或FK-5-1-12）— 约10 s内喷放至安全设计浓度', 'agent');
    o.flow(gAg, [[3.6, 1.75, 2.9], [3.6, 3.05, 2.9], [3.6, 3.05, 0], [-2.2, 3.05, 0]], .04, K.gas);
    [-2.2, .2, 2.4].forEach(function (nx) { S.emitter({ type: 'cloud', gr: gAg, L: 'site', box: [nx - 1.6, .2, -1.6, nx + 1.6, 3, 1.6], n: 40, c: [230, 234, 240], a: 70, size: .45, t0: 0 }); });
    o.tag(gAg, [.2, 3.3, .3], 'Agent fills the room; safe for people and IT', '气体充满房间；对人员和IT设备安全');
    /* pre-action sprinklers: valve station, dry pipe, heads */
    o.box(-4.7, 0, 1.6, -4.1, 1.8, 2.2, RED, 'sprk', M.steel); o.cyl(-4.4, .2, 1.9, .12, 1.3, RED, 'sprk', M.steel);
    o.tip([-4.75, 0, 1.55, -4.05, 1.85, 2.25], 'Pre-action valve station — opens only when the detection system confirms a fire', '预作用阀组 — 仅在探测系统确认火灾后开启', 'sprk');
    o.pipe([[-4.4, 1.5, 1.9], [-4.4, 3.1, 1.9], [4.4, 3.1, 1.9]], .04, REDP, 'sprk', M.steel);
    [-2.8, -.4, 2.0].forEach(function (hx2) { o.cyl(hx2, 2.95, 1.9, .03, .15, ALU, 'sprk', M.steel); o.cyl(hx2, 2.93, 1.9, .015, .03, rgb('#E25555'), 'sprk', M.glow); });
    o.flow(gW, [[-6, .2, 1.9], [-4.4, .2, 1.9], [-4.4, 3.1, 1.9], [4.4, 3.1, 1.9]], .045, K.fire);
    S.emitter({ type: 'spray', gr: gSp, L: 'site', heads: [[-.4, 2.9, 1.9]], n: 40, floor: 0, c: [130, 190, 240], a: 150, size: .05 });
    o.tag(gW, [-4.6, 3.4, 1.9], 'Fire water from the ring main fills the dry pipe', '环网消防水充入干式管网'); o.tag(gSp, [-.4, 3.5, 1.9], 'Only the head above the fire opens (glass bulb bursts at its rated temperature)', '仅火源上方喷头开启（玻璃泡在额定温度破裂）');
    var steps = [
      [T('Air is sampled continuously', '持续采样空气'), T('An aspirator draws room air through small holes in the red sampling pipes to the detector. Its laser chamber senses smoke particles far below what a person could see or smell.', '抽气泵经红色采样管上的小孔持续吸入机房空气。激光腔检测远低于人眼或嗅觉可察觉水平的烟雾颗粒。'), ['smoke'], { t: [-1.2, 2.4, -1], d: 9, yaw: .35, pit: .35 }],
      [T('Alert, Action, Fire', '预警、行动、火警'), T('Rising smoke levels give staged alarms. The first lets staff find an overheating part; higher levels and a second detector confirm a fire.', '烟雾浓度上升时分级报警。初级报警让人员查找过热部件；更高等级及第二个探测器确认火灾。'), ['smoke', 'sig'], { t: [-4.6, 1.8, -2.2], d: 3.6, yaw: .9, pit: .2 }],
      [T('Fire panel and NOC', '火灾报警控制器与NOC'), T('The fire panel sounds alarms, informs the NOC, closes the HVAC dampers so the agent stays in the room, and starts a short countdown for people to leave.', '火灾报警控制器发出声光报警、通知NOC、关闭空调风阀使气体留在室内，并开始短暂倒计时供人员撤离。'), ['sig'], { t: [3.6, 1.7, -.8], d: 4.6, yaw: 1.3, pit: .2 }],
      [T('Clean agent discharge', '洁净气体喷放'), T('The cylinders release the agent through the nozzles in about 10 seconds. It reaches a concentration that stops the fire without water and without harming people or the IT equipment.', '钢瓶约10 s内经喷嘴喷放，达到灭火浓度；无需用水，对人员及IT设备无害。'), ['agent'], { t: [1, 1.8, 1.2], d: 9, yaw: .6, pit: .3 }],
      [T('Pre-action sprinklers: valve opens', '预作用喷淋：阀门开启'), T('As a back-up, the pre-action valve opens only when detection confirms a fire. Water then fills the dry pipe above the racks.', '作为后备，预作用阀仅在探测确认火灾后开启，水随即充满机柜上方的干式管网。'), ['water'], { t: [-3.4, 2.2, 1.9], d: 5.6, yaw: .5, pit: .3 }],
      [T('Only the hot head opens', '仅高温喷头开启'), T('Each sprinkler head stays shut until its glass bulb bursts at the rated temperature, so water falls only where the fire is.', '每个喷头保持关闭，直至玻璃泡在额定温度破裂，水只喷洒在着火位置。'), ['spray', 'water'], { t: [-.4, 2.3, 1.9], d: 4, yaw: .3, pit: .25 }]
    ];
    return { title: T('Fire detection and suppression', '火灾探测与灭火'), intro: T('See how a data hall finds a fire early and puts it out with a clean agent, with pre-action sprinklers as the back-up.', '了解数据机房如何及早发现火灾，以洁净气体灭火，并以预作用喷淋作为后备。'),
      facts: [T('Aspirating detection: alerts before visible smoke', '吸气式探测：在可见烟雾前报警'), T('Clean agent: about 10 s discharge, no water', '洁净气体：约10 s喷放，无水'), T('Pre-action: water only after confirmation', '预作用：确认火灾后才充水')],
      steps: steps, cam: { t: [0, 1.6, 0], d: 12, yaw: .6, pit: .36 } };
  }

  /* ================================================================ 7 · network from the carrier to the server port */
  function net(S, ctx) {
    var o = kit(S);
    var gIn = o.grp('in', 6, 5), gBk = o.grp('bk', 6, 5), gSp = o.grp('spine', 7, 5), gLf = o.grp('leaf', 7, 5), gOut = o.grp('out', 6, 5), gAi = o.grp('ai', 8, 5);
    o.floor(-8, -3, 8, 3.6, rgb('#D7DAE3'), M.conc);
    /* carriers' ducts and handholes outside the wall */
    o.box(-8, -.02, -2.8, -6.2, .02, 3.4, C.lawn, 'site', M.grass, { a: .45, fg: NOEDGE });
    [-2, 2].forEach(function (hz, i) { o.box(-7.6, 0, hz - .4, -6.8, .08, hz + .4, C.pave, 'fibre', M.pave); o.flow(gIn, [[-8.5, -.4, hz], [-7.2, -.4, hz], [-6.2, -.4, hz], [-5.6, .3, hz * .5], [-5.2, 1.0, hz * .25]], .05, i ? K.dataO : K.data); });
    o.tip([-7.7, 0, -2.5, -6.7, .1, 2.5], 'Carrier handholes and ducts — two carriers on separate, diverse underground routes', '运营商手井及管道 — 两家运营商、两条独立地下路由', 'fibre');
    o.tag(gIn, [-7.2, .6, -2], 'Carrier A fibre IN/OUT', '运营商A光纤 进/出'); o.tag(gIn, [-7.2, .6, 2], 'Carrier B fibre IN/OUT (diverse route)', '运营商B光纤 进/出（异路由）');
    o.box(-6.0, 0, -2.8, -5.8, 3, 3.4, C.wall, 'site', M.wall, { a: .35 });
    /* entrance room / MMR: carrier racks, ODF, cross-connect */
    for (var i = 0; i < 3; i++) o.box(-5.4 + i * .62, 0, -.6, -4.8 + i * .62, 2.1, .6, C.mmr, 'mmr', 0, { mz: 36 });
    o.box(-5.4, 2.1, -.5, -3.6, 2.15, .5, C.tray, 'fibre', M.tray);
    o.tip([-5.4, 0, -.6, -3.55, 2.15, .6], 'Entrance room / meet-me room — carrier equipment, fibre distribution frames (ODF) and cross-connects between carriers and tenants', '进线间/互联室 — 运营商设备、光纤配线架（ODF）及运营商与客户之间的交叉连接', 'mmr');
    /* backbone trays to the core (MDA) */
    o.box(-3.6, 2.4, -.15, 6.6, 2.46, .15, C.tray, 'fibre', M.tray);
    o.flow(gBk, [[-4.5, 2.15, 0], [-4.5, 2.5, 0], [-1.4, 2.5, 0], [-1.4, 2.1, 0]], .04, K.data);
    for (var j = 0; j < 2; j++) o.box(-1.8 + j * .62, 0, -.6, -1.2 + j * .62, 2.1, .6, rgb('#2A2350'), 'mda', 0, { mz: 36 });
    o.tip([-1.85, 0, -.6, -.55, 2.15, .6], 'Core network room (MDA) — routers and core switches that connect the carriers to every hall', '核心网络机房（MDA）— 连接运营商与各机房的路由器及核心交换机', 'mda');
    o.tag(gBk, [-3, 2.8, 0], 'Backbone fibre in overhead trays', '顶部桥架内的主干光纤');
    /* spine switches, leaf / top-of-rack, servers */
    o.box(1.0, 0, -.6, 1.6, 2.1, .6, rgb('#2A2350'), 'mda', 0, { mz: 36 }); o.tip([.95, 0, -.6, 1.65, 2.15, .6], 'Spine switches — every rack switch connects to every spine, so any two servers are two hops apart', '脊交换机 — 每台机柜交换机连接所有脊交换机，任意两台服务器之间仅两跳', 'mda');
    o.flow(gSp, [[-1.2, 2.15, 0], [-1.2, 2.5, 0], [1.3, 2.5, 0], [1.3, 2.1, 0]], .04, K.data);
    for (var r = 0; r < 4; r++) {
      var rx = 3.2 + r * .62;
      o.box(rx, 0, -.6, rx + .6, 2.2, .6, C.rackHd, 'rack', 0, { mz: 35 }); o.box(rx + .02, 2.05, -.55, rx + .58, 2.18, .58, rgb('#2A2350'), 'rack', 0, { mz: 36 });
      o.flow(gLf, [[1.3, 2.5, 0], [rx + .3, 2.5, 0], [rx + .3, 2.12, .5]], .03, K.data);
      o.flow(gOut, [[rx + .3, 2.08, .58], [rx + .3, 1.2, .62], [rx + .1, 1.2, .62]], .02, K.dataO);
    }
    o.tip([3.2, 2.0, -.6, 5.7, 2.2, .6], 'Top-of-rack (leaf) switches — one per rack; short copper or fibre links to each server port', '柜顶（叶）交换机 — 每柜一台；以短铜缆或光纤连接各服务器端口', 'rack');
    o.tag(gLf, [4.4, 2.9, 0], 'Spine → leaf (top of rack) → server ports', '脊 → 叶（柜顶）→ 服务器端口');
    o.box(3.2, 2.7, .9, 5.7, 2.76, 1.2, rgb('#7C3AED'), 'fibre', M.tray); o.flow(gAi, [[3.5, 2.73, 1.05], [5.5, 2.73, 1.05]], .04, rgb('#22C55E'));
    o.tip([3.2, 2.65, .85, 5.7, 2.8, 1.25], 'AI back-end fabric — a separate GPU-to-GPU network (InfiniBand or 800G Ethernet) between the racks', 'AI后端网络 — 机柜之间独立的GPU互联网络（InfiniBand或800G以太网）', 'fibre');
    o.tag(gAi, [4.4, 3.2, 1.05], 'GPU fabric: rack ⇄ rack, separate from the front-end network', 'GPU网络：机柜之间互联，与前端网络分离');
    var steps = [
      [T('Two carriers, two routes', '两家运营商、两条路由'), T('Fibre from at least two carriers arrives in separate underground ducts through separate handholes, so a single excavation cannot cut the site off. It is wired fibre, not Wi-Fi.', '至少两家运营商的光纤经各自独立的地下管道和手井引入，单次开挖不会切断整个站点。这是有线光纤，而不是无线Wi-Fi。'), ['in'], { t: [-6.6, .8, 0], d: 7, yaw: -.95, pit: .4 }],
      [T('Entrance room and meet-me room', '进线间与互联室'), T('Carriers terminate on fibre distribution frames. Cross-connects in the meet-me room link carriers to tenants and to the data center network (TIA-942).', '运营商光纤终接于光纤配线架。互联室内的交叉连接将运营商与客户及数据中心网络相连（TIA-942）。'), ['in', 'bk'], { t: [-4.5, 1.2, 0], d: 4.6, yaw: .5, pit: .3 }],
      [T('Backbone to the core (MDA)', '主干至核心（MDA）'), T('Backbone fibre runs in overhead trays to the core network room, where routers and core switches handle traffic to and from the outside world.', '主干光纤经顶部桥架至核心网络机房，由路由器及核心交换机处理进出外部网络的流量。'), ['bk'], { t: [-2.4, 1.6, 0], d: 5, yaw: .6, pit: .3 }],
      [T('Spine and leaf', '脊叶架构'), T('Spine switches connect to a leaf (top-of-rack) switch in every rack. Any two servers are only two switch hops apart.', '脊交换机连接每个机柜顶部的叶交换机，任意两台服务器之间仅相隔两跳。'), ['spine', 'leaf'], { t: [2.4, 1.8, 0], d: 6, yaw: .5, pit: .3 }],
      [T('Into the server', '进入服务器'), T('Short copper or fibre cables connect the top-of-rack switch to each server network card: data flows in (purple) and out (pink).', '短铜缆或光纤将柜顶交换机连接到每台服务器的网卡：数据流入（紫色）及流出（粉色）。'), ['leaf', 'out'], { t: [4.4, 1.6, .6], d: 4, yaw: .35, pit: .25 }],
      [T('The AI back-end fabric', 'AI后端网络'), T('AI clusters add a separate high-speed network between GPUs in different racks (InfiniBand or 800G Ethernet), so training traffic never competes with user traffic.', 'AI集群在不同机柜的GPU之间另设高速网络（InfiniBand或800G以太网），使训练流量不与用户流量争用带宽。'), ['ai'], { t: [4.4, 2.6, 1], d: 4.4, yaw: .45, pit: .35 }]
    ];
    return { title: T('Network: from the carrier fibre to the server port', '网络：从运营商光纤到服务器端口'), intro: T('Follow the data from the carriers in the street through the entrance room and the core to every rack.', '跟随数据，从街道上的运营商经进线间和核心网络到达每个机柜。'),
      facts: [T('Wired fibre, two diverse carrier routes', '有线光纤，两条异路由运营商线路'), T('Layout per TIA-942: entrance room → MDA → HDA → racks', '按TIA-942布置：进线间 → MDA → HDA → 机柜'), T('Separate AI back-end fabric between GPUs', 'GPU之间独立的AI后端网络')],
      steps: steps, cam: { t: [-1, 1.4, .3], d: 16, yaw: .45, pit: .34 } };
  }

  var LIST = [
    { id: 'rack', b: rack, cards: ['DLC', 'DC'], name: T('Liquid-cooled rack', '液冷机柜') },
    { id: 'air', b: air, cards: ['CHW', 'DC'], name: T('Air path & fan wall', '气流与风墙') },
    { id: 'chiller', b: chiller, cards: ['CHW', 'DC'], name: T('Chiller & cooling tower', '冷机与冷却塔') },
    { id: 'power', b: power, cards: ['PWR', 'DC'], name: T('Power chain to the GPU', '至GPU的供电链') },
    { id: 'gis', b: gis, cards: ['PWR', 'DC'], name: T('Substation bay & transformer', '变电站间隔与主变') },
    { id: 'fire', b: fire, cards: ['FSM', 'DC'], name: T('Fire detection & suppression', '火灾探测与灭火') },
    { id: 'net', b: net, cards: ['FSM', 'DC'], name: T('Network: fibre to the server', '网络：光纤到服务器') }
  ];
  function build(id, ctx) {
    var v = LIST.filter(function (x) { return x.id === id; })[0]; if (!v) return null;
    var S = new GE.Scene(); S.mod = -1; S.tags = [];
    var info = v.b(S, ctx); finish(S, id); info.id = id; info.S = S;
    return info;
  }
  g.DC3DInside = { list: LIST, build: build };
})(window);
