/* Project Technology Simulation — life on the campus (site v3.5, 2026-12): the surroundings and the people and vehicles of a
   normal operating day. environment(X): neighbouring factories and warehouses of the industrial estate, an irrigation canal,
   street trees. actors(X): guards patrolling the fence and at the gate, a visitor escorted through the security layers to a rack,
   technicians inspecting racks, switchboards, chillers and generators in every building, operators in the office, traffic on
   the public road, a car arriving and parking, a fuel truck at the tanks, birds circling over the trees. The host (sim3d.js)
   moves them every frame and draws them instanced (sim3d-gl.js). Public: window.DC3DLife = { environment, actors }. */
(function (g) {
  'use strict';
  var GE = g.DC3DGeo; if (!GE) return;
  var C = GE.C, M = GE.M, EQ = GE.EQ, rgb = GE.rgb, NOEDGE = GE.NOEDGE;
  var NAVY = rgb('#21669E'), VIS = rgb('#F97316'), TEAL = rgb('#0D9F94'), OCHRE = rgb('#CB8322'), BLUE = rgb('#278FCD');
  function environment(X) {
    var S = X.S, st = X.site, rnd = X.rnd, i;
    /* industrial estate: neighbouring factories and warehouses beyond the fence, the estate road, an irrigation canal */
    var nx0 = st.fx0, nx1 = st.fx1, zN = st.fz0 - 60;
    S.box(nx0 - 120, 0, zN + 26, nx1 + 120, .05, zN + 36, { c: C.road, k: 'road', m: M.asphalt, s: 1, fg: NOEDGE });
    S.box(nx0 - 120, -.2, zN + 40, nx1 + 120, -.05, zN + 47, { c: C.water, k: 'site', m: M.water, s: 1, fg: NOEDGE });
    var cols = [rgb('#C9CED6'), rgb('#D8D2C4'), rgb('#B9C2CC'), rgb('#E2DED4')];
    for (var x = nx0 - 100; x < nx1 + 60; x += 70 + rnd() * 40) {
      var w = 40 + rnd() * 30, d = 30 + rnd() * 25, h = 8 + rnd() * 6, z1 = zN + 20, c = cols[Math.floor(rnd() * cols.length)];
      S.box(x, 0, z1 - d, x + w, h, z1, { c: c, k: 'site', m: M.clad, mt: M.roof, fg: 0 });
      S.box(x + 2, h, z1 - d + 2, x + w - 2, h + 1.6, z1 - 2, { c: GE.mul(c, .92), k: 'site', m: M.clad, fg: 0 });
      for (var a = 0; a < 3; a++) S.box(x + 4 + a * (w - 8) / 3, 0, z1 - .2, x + 4 + a * (w - 8) / 3 + 4, 4.5, z1, { c: C.louvre, k: 'site', m: M.cont, fg: NOEDGE });
    }
    /* street trees along the public road */
    for (i = st.fx0 - 70; i < st.fx1 + 70; i += 14) EQ.tree(S, i, st.fz1 + 36 + (rnd() - .5) * 2, rnd, .9);
  }
  /* actors: { type, pts, spd, mode ('loop' | 'ping' | 'still'), hold (s at both ends of a ping), col, f, L, sc, ph } */
  function actors(X) {
    var S = X.S, st = X.site, A = [], H = X.H, BL = X.BL, BW = X.BW, CORE = X.CORE, G = X.G, rnd = X.rnd;
    function add(o) { o.sc = o.sc || 1; o.f = o.f || 0; o.L = o.L || 'site'; o.ph = rnd() * 6; A.push(o); }
    (S.staff||[]).forEach(add);
    /* guards: patrol inside the fence; one at the gate */
    var g0 = 4, fr = [[st.fx0 + g0, .02, st.fz0 + g0], [st.fx1 - g0, .02, st.fz0 + g0], [st.fx1 - g0, .02, st.fz1 - g0], [st.fx0 + g0, .02, st.fz1 - g0], [st.fx0 + g0, .02, st.fz0 + g0]];
    add({ type: 'person', pts: fr, spd: 1.3, mode: 'loop', col: NAVY });
    add({ type: 'person', pts: fr.slice().reverse(), spd: 1.2, mode: 'loop', col: NAVY, t0: .5 });
    add({ type: 'person', pts: [[st.gateX + 4.5, .02, st.fz1 - 3], [st.gateX + 4.5, .02, st.fz1 - 6.5]], spd: .5, mode: 'ping', hold: 6, col: NAVY });
    /* the visitor and the escort along the security route */
    if (X.secPath) { add({ type: 'person', pts: X.secPath, spd: 1.35, mode: 'ping', hold: 8, col: TEAL, L: 'span', g: 'sec' }); add({ type: 'person', pts: X.secPath.map(function (q) { return [q[0] + .8, q[1], q[2] + .5]; }), spd: 1.35, mode: 'ping', hold: 8, col: NAVY, L: 'span', g: 'sec' }); }
    /* technicians in every building: corridor rounds, a rack inspection, switchboards, chillers, generators */
    X.MODS.forEach(function (info, bi) {
      var m = info.m, x0 = m.x, z0 = m.z, x1 = x0 + BL, FL = info.fl[X.fTop], yT = X.fTop * H + .15, zc = (FL.zS + z0 + BW) / 2;
      add({ type: 'worker', pts: [[x0 + CORE + 1, yT, zc], [x1 - CORE - 1, yT, zc]], spd: 1.1, mode: 'ping', hold: 3, col: VIS, f: X.fTop, L: 'int' });
      info.fl.forEach(function(fl, level){
        if(level===X.fTop || !fl.halls.length)return;
        var hall=fl.halls[0], pod=hall.pods[0], x=pod.px-G.COLD/2;
        if(hall.pods.length===1) return;
        add({type:'worker',pts:[[x,hall.y,pod.za-.9],[x,hall.y,pod.zA+.55]],spd:.74,mode:'ping',hold:6,col:BLUE,f:level,L:'int'});
      });
      var hi = FL.halls[0];
      if (hi && hi.pods.length>1) { var pd = hi.pods[0], xa = pd.px - G.COLD / 2; add({ type: 'worker', pts: [[hi.hx0 + 1.6, yT, hi.hz1 - .8], [xa, yT, hi.hz1 - .8], [xa, yT, (pd.za + pd.zA) / 2]], spd: .9, mode: 'ping', hold: 9, col: bi ? VIS : BLUE, f: X.fTop, L: 'int' }); }
      var eA = FL.eA || {};
      if (eA.ups) add({ type: 'worker', pts: [[eA.ups[0], yT, eA.ups[2] - 1.2], [eA.ups[1], yT, eA.ups[2] - 1.2]], spd: .8, mode: 'ping', hold: 5, col: VIS, f: X.fTop, L: 'int' });
      if (bi < 3 && info.yard.gen.length) { var gA = info.yard.gen[0], gB = info.yard.gen[Math.min(info.yard.gen.length - 1, 6)]; add({ type: 'worker', pts: [[gA.x, .02, info.yard.zg + 1.6], [gB.x, .02, info.yard.zg + 1.6]], spd: .9, mode: 'ping', hold: 4, col: VIS }); }
      if (bi < 2 && info.an && info.an.ch && info.an.ch.length > 1) { var c0 = info.an.ch[0], c1 = info.an.ch[info.an.ch.length - 1]; add({ type: 'worker', pts: [[c0[0] - .6, .17, c0[1] - .8], [c1[0] - .6, .17, c1[1] - .8]], spd: .7, mode: 'ping', hold: 6, col: VIS, L: 'int' }); }
    });
    /* operators in the office, a cleaner on the forecourt */
    var o = X.ofc; add({ type: 'person', pts: [[o[0] + 1.35, .37, o[1] + 6.22], [o[0] + 11.48, .37, o[1] + 6.22]], spd: 1, mode: 'ping', hold: 5, col: OCHRE });
    add({ type: 'person', pts: [[o[0] + 1, .02, o[3] + 1.5], [o[2], .02, o[3] + 1.5]], spd: .6, mode: 'ping', hold: 4, col: rgb('#0E7490') });
    /* traffic on the public road, a car arriving and parking, the fuel truck */
    var zA = st.fz1 + 20, zB = st.fz1 + 25, xL = st.fx0 - 140, xR = st.fx1 + 140, cars = [rgb('#B0302A'), rgb('#E9EBF2'), rgb('#202433'), rgb('#3F3CBB'), rgb('#8A90A6'), rgb('#2E6F8E')];
    for (var i = 0; i < 5; i++) { add({ type: 'car', pts: [[xL, 0, zA], [xR, 0, zA]], spd: 9 + rnd() * 5, mode: 'loop', col: cars[i % cars.length], t0: i / 5 }); add({ type: 'car', pts: [[xR, 0, zB], [xL, 0, zB]], spd: 8 + rnd() * 5, mode: 'loop', col: cars[(i + 2) % cars.length], t0: i / 5 + .1 }); }
    add({ type: 'truck', pts: [[xR, 0, zB], [xL, 0, zB]], spd: 7, mode: 'loop', col: rgb('#1F6FB2'), t0: .35 });
    var pk = [st.pkx0 + 6, 0, st.pz0 + 3];
    add({ type: 'car', pts: [[xL + 40, 0, zA], [st.gateX - 1.6, 0, zA], [st.gateX - 1.6, 0, st.fz1 - 5], [st.gateX - 1.6, 0, st.pz0 - 1.5], [pk[0], 0, st.pz0 - 1.5], [pk[0], 0, pk[2]]], spd: 5, mode: 'ping', hold: 14, col: rgb('#C9CDD8') });
    var Y = X.MODS[0].yard;
    if (Y.tanks.length) add({ type: 'truck', pts: [[Y.tanks[0][0] + 6, 0, Y.fz0 - 4], [Y.tanks[0][0] + 6, 0, Y.fz0 - 4.01]], spd: .01, mode: 'still', col: rgb('#C2410C'), yaw: Math.PI / 2 });
    /* birds circling over the trees */
    var tr = X.trees || [];
    for (var fl = 0; fl < 2; fl++) {
      var c = tr.length ? tr[Math.floor(rnd() * tr.length)] : [st.fx0, st.fz0], R = 30 + rnd() * 25, yb = 26 + rnd() * 12;
      for (var b = 0; b < 7; b++) add({ type: 'bird', circle: [c[0], yb + (b % 3) * 1.6, c[1], R + (b % 2) * 4], spd: .18 + fl * .04, t0: b * .05 + fl * .5, col: [60, 64, 74], sc: 1.4 });
    }
    // Role colours are instanced, so observers, operators and maintenance
    // crews remain distinguishable even when the camera is in the aisle.
    var crews={person:[TEAL,BLUE,OCHRE,NAVY],operator:[BLUE,TEAL,rgb('#2978C4')],
      worker:[VIS,rgb('#D2E346'),rgb('#F1A71C')],inspector:[rgb('#F67C21')]};
    A.forEach(function(a,i) {
      if(crews[a.type])a.col=crews[a.type][i%crews[a.type].length];
      if(a.type==='person'||a.type==='worker') a.sc=[.986,1.025,.955,1.01,.967][i%5];
    });
    S.actors = A.concat(S.parked||[]);
  }
  g.DC3DLife = { environment: environment, actors: actors };
})(window);
