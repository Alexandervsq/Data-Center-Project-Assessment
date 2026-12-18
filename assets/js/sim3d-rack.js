/* Project Technology Simulation — a cabinet you can open (site v3.5, 2026-12). The rack at the head of the first row of the
   showcase hall is built from the rack and server database (assets/data/kb-racks.js): the platform of the design — rack-scale AI
   system (compute trays, NVLink switch trays, power shelves, liquid manifolds), HGX GPU servers, general-purpose servers,
   storage or network — and its cabinet. Closed it looks like its row; open, the front door swings into the cold aisle and every
   module shows, its status lights blinking. The host (sim3d.js) toggles the two states and shows the data card.
   Public: window.DC3DRack = { build(X), info }. */
(function (g) {
  'use strict';
  var GE = g.DC3DGeo; if (!GE) return;
  var C = GE.C, M = GE.M, rgb = GE.rgb, NOEDGE = GE.NOEDGE, U = .04445;
  function find(list, id) { return (list || []).filter(function (p) { return p.id === id; })[0] || null; }
  var API = { info: null };
  /* the module stack of a platform, bottom to top: [count, U each, kind (server | gpu8 | switch | pshelf | disk | blank | patch), label] */
  function stack(P) {
    if (!P) return [[2, 1, 'switch', T('Top-of-rack switches', '机柜顶部交换机')], [16, 2, 'server', T('2U servers', '2U服务器')], [1, 1, 'patch', T('Patch panel', '配线架')]];
    var cat = P.cat, id = P.id;
    if (id === 'NV-VR') return [[2,3,'pshelf',T('110 kW power shelves','110 kW电源架')],[9,1,'server',T('Vera / Rubin compute trays','Vera / Rubin计算托盘')],[9,1,'switch',T('NVLink 6 switch trays','NVLink 6交换托盘')],[9,1,'server',T('Vera / Rubin compute trays','Vera / Rubin计算托盘')],[2,3,'pshelf',T('110 kW power shelves','110 kW电源架')],[2,1,'switch',T('Management switches','管理交换机')]];
    if (id === 'NV-GB200' || id === 'NV-GB300') return [[4, 1, 'pshelf', T('Power shelves (33 kW each)', '电源架（每个33 kW）')], [8, 1, 'server', T('Compute trays: 2 Grace CPUs + 4 GPUs each', '计算托盘：每个2颗Grace CPU+4颗GPU')],
      [9, 1, 'switch', T('NVLink switch trays (one 72-GPU domain)', 'NVLink交换托盘（72-GPU单一域）')], [10, 1, 'server', T('Compute trays', '计算托盘')], [4, 1, 'pshelf', T('Power shelves', '电源架')], [2, 1, 'switch', T('Management / top-of-rack switches', '管理/机柜顶部交换机')]];
    if (cat === 'AI' && P.spr >= 2) {
      var height = id==='NV-B300A'?10:(id==='NV-H200'?8:4);
      return [[P.spr,height,'gpu8',T('GPU server modules','GPU服务器模块')],[2,1,'switch',T('Top-of-rack switches','机柜顶部交换机')],[1,1,'patch',T('Patch panel','配线架')]];
    }
    if (cat === 'AI') return [[1,32,'gpu8',T('Concept enclosure • internal split unverified','示意机箱 • 内部分布待确认')]];
    if (cat === 'STOR') return [[2, 2, 'server', T('Storage controllers', '存储控制器')], [8, 4, 'disk', T('Drive shelves (4U)', '硬盘扩展柜（4U）')], [2, 1, 'switch', T('Storage switches', '存储交换机')]];
    if (cat === 'NET') return [[6, 2, 'switch', T('Spine / leaf switches', '脊/叶交换机')], [8, 1, 'patch', T('Fibre patch panels', '光纤配线架')], [2, 1, 'switch', T('Management switches', '管理交换机')]];
    return [[18, 2, 'server', T('2U servers', '2U服务器')], [2, 1, 'switch', T('Top-of-rack switches', '机柜顶部交换机')], [1, 1, 'patch', T('Patch panel', '配线架')]];
  }
  function T(en, zh) { return [en, zh]; }
  var MAT = { server: 35, gpu8: 39, switch: 36, pshelf: 37, disk: 40, blank: 38, patch: 36 };
  var COL = { server: rgb('#262B3D'), gpu8: rgb('#1D2133'), switch: rgb('#20242F'), pshelf: rgb('#3A3F4E'), disk: rgb('#2C3144'), blank: rgb('#1A1C24'), patch: rgb('#2E3240') };
  function build(X) {
    var S = X.S, slot = X.rackSlot; if (!slot) return;
    var p = X.p, D = g.DCDB || {}, P = find(D.platforms, slot.hd ? p.hdPlat : p.stdPlat) || find(D.platforms, p.stdPlat), cb = find(D.cabinets, p.cabinet);
    var x0 = slot.x, z0 = slot.z, rw = X.rw, rd = X.rd, rh = X.rh, y = slot.y, f = slot.f, L = 'int', liq = slot.hd && P && P.cool === 'DLC';
    S.mod = 0;
    /* closed: one cabinet like the row */
    S.box(x0, y, z0, x0 + rd, y + rh, z0 + rw, { c: slot.hd ? C.rackHd : C.rack, t: C.rackT, m: M.plain, mw: M.rack, me: M.cubicle, k: 'rackdoor', f: f, L: L, pick: 1 });
    /* open: frame, side panels, roof, the module stack, the door swung into the cold aisle, rear PDUs and liquid manifolds */
    var o = { c: C.rackT, k: 'rackopen', f: f, L: L, m: M.steel };
    S.box(x0 + .03, y, z0, x0 + rd - .03, y + rh, z0 + .025, { c: slot.hd ? C.rackHd : C.rack, k: 'rackopen', f: f, L: L });
    S.box(x0 + .03, y, z0 + rw - .025, x0 + rd - .03, y + rh, z0 + rw, { c: slot.hd ? C.rackHd : C.rack, k: 'rackopen', f: f, L: L });
    S.box(x0, y + rh - .05, z0, x0 + rd, y + rh, z0 + rw, o); S.box(x0, y, z0, x0 + rd, y + .1, z0 + rw, o);
    [[x0 + .04, z0 + .04], [x0 + .04, z0 + rw - .07], [x0 + rd - .07, z0 + .04], [x0 + rd - .07, z0 + rw - .07]].forEach(function (q) { S.box(q[0], y + .1, q[1], q[0] + .03, y + rh - .05, q[1] + .03, o); });
    var yU = y + .12, mods = [], uTot = 0, st = stack(P), uMax=+p.rackU || (P && P.u) || 42, tray=null;
    function detail(x,yy,z,w,h,d,c,m,k){
      S.box(x,yy,z,x+w,yy+h,z+d,{c:c,k:k||'rackopen',f:f,L:L,m:m||M.steel,fg:NOEDGE});
    }
    var metal=rgb('#9CAAB7'), dark=rgb('#202731'), blue=rgb('#337AC2'), teal=rgb('#148371');
    st.forEach(function (s) {
      for (var i = 0; i < s[0]; i++) {
        if(uTot+s[1]>uMax) break;
        var h = s[1] * U - .002, kd = s[2];
        if(!tray && (kd==='server'||kd==='gpu8') && i>=Math.floor(s[0]/2) && s[0]>1) tray=[x0,yU,z0+rw*.5];
        var fascia=kd==='gpu8'||kd==='server';
        detail(x0+.035,yU,z0+.055,.016,.008,rw-.11,metal);
        if(fascia) {
          for(var j=0;j<6;j++) {
            var zD=z0+.09+j*(rw-.18)/6, dw=(rw-.18)/6-.006;
            detail(x0+.024,yU+.009,zD,.026,Math.min(.026,h-.01),dw,j%2?metal:dark,M.grille);
            detail(x0+.021,yU+.013,zD+.004,.004,.008,.01,j%3?rgb('#25ED9A'):blue,M.glow);
            if(h>.12) detail(x0+.031,yU+.055,zD,.02,h-.07,dw,dark,M.mesh);
          }
        }
        if(kd==='switch'||kd==='patch'){
          for(var a=0;a<5;a++){
            var zp=z0+.14+a*.046;
            S.pipe([[x0+.05,yU+.024,zp],[x0-.027-a*.008,yU+.024,zp],[x0-.08,yU-.025,z0+rw-.11],[x0-.05,yU+.03,z0+rw-.062]],.005,{c:a%2?blue:rgb('#EFB633'),k:'rackopen',f:f,L:L,seg:5});
          }
        }
        S.box(x0 + .05, yU, z0 + .05, x0 + rd - .12, yU + h, z0 + rw - .05, { c: COL[kd], t: COL[kd], k: 'rackopen', f: f, L: L, m: M.plain, mw: MAT[kd], fg: NOEDGE });
        if (kd === 'server' || kd === 'gpu8') S.box(x0 + .02, yU + .005, z0 + .06, x0 + .05, yU + Math.min(h, .03), z0 + .12, { c: rgb('#B9BED0'), k: 'rackopen', f: f, L: L, fg: NOEDGE });
        yU += s[1] * U; uTot += s[1];
      }
      if(i) mods.push({ n: i, u: s[1], t: s[3] });
    });
    if(tray) {
      var yb=tray[1],start=z0+.065,depth=rw-.13;
      function board(x,z,w,d,h,c,m,off){detail(x0+x,yb+(off||0),start+z,w,h,d,c,m,'tray');}
      board(-.63,0,.685,depth,.015,metal);
      board(-.61,.014,.63,depth-.028,.009,teal,M.plain,.015);
      board(-.635,.003,.018,depth-.006,.044,dark,M.grille);
      for(var i=0;i<2;i++){
        var z=i?depth-.013:0;
        board(-.626,z,.67,.013,.045,metal);
        for(var j=0;j<2;j++) {
          var u=-.41+.184*j,v=.055+i*(depth-.12)/2;
          board(u,v,.14,.126,.012,dark,M.steel,.024);
          board(u+.01,v+.01,.12,.106,.022,liq?rgb('#CC8048'):metal,M.fins,.036);
          for(var h=0;h<5;h++)board(u+.02*h,v+.133,.016,.008,.013,dark,M.steel,.024);
        }
      }
      for(var k=0;k<6;k++){
        var v0=.032+k*(depth-.06)/6;
        board(-.578,v0,.078,(depth-.07)/6,.039,dark,M.grille,.024);
        board(-.128,v0,.105,.014,.038,k%2?blue:dark,M.steel,.024);
      }
      if(liq)for(var h=0;h<2;h++){
        var zz=start+.1+h*(depth-.12)/2;
        S.pipe([[x0+.04,yb+.08,zz],[x0-.17,yb+.08,zz],[x0-.354,yb+.08,zz],[x0-.354,yb+.056,zz]],.009,{c:h?C.manR:C.manS,k:'tray',f:f,L:L,seg:7});
      }
    }
    if (yU < y + rh - .12) S.box(x0 + .05, yU, z0 + .05, x0 + .07, y + rh - .1, z0 + rw - .05, { c: COL.blank, k: 'rackopen', f: f, L: L, mw: MAT.blank, fg: NOEDGE });
    /* the front door, hinged at the aisle edge and open 105° */
    var th = 105 * Math.PI / 180, d = [-Math.sin(th), 0, Math.cos(th)], cx = x0 + d[0] * rw / 2, cz = z0 + d[2] * rw / 2;
    S.boxY(cx, y + .02, cz, rw, rh - .04, .03, Math.atan2(-d[2], d[0]), { c: slot.hd ? C.rackHd : C.rack, k: 'rackopen', f: f, L: L, m: M.plain, mz: M.rack });
    /* rear: PDUs A (amber) and B (blue), cable bundles; liquid racks: supply and return manifolds with a hose to every tray */
    S.box(x0 + rd - .1, y + .2, z0 + .06, x0 + rd - .05, y + rh - .2, z0 + .11, { c: C.busA, k: 'rackopen', f: f, L: L, fg: NOEDGE });
    S.box(x0 + rd - .1, y + .2, z0 + rw - .11, x0 + rd - .05, y + rh - .2, z0 + rw - .06, { c: C.busB, k: 'rackopen', f: f, L: L, fg: NOEDGE });
    if (liq) {
      S.pipe([[x0 + rd - .2, y + .15, z0 + .22], [x0 + rd - .2, y + rh - .15, z0 + .22]], .028, { c: C.manS, k: 'rackopen', f: f, L: L, seg: 6 });
      S.pipe([[x0 + rd - .2, y + .15, z0 + rw - .22], [x0 + rd - .2, y + rh - .15, z0 + rw - .22]], .028, { c: C.manR, k: 'rackopen', f: f, L: L, seg: 6 });
      for (var yy = y + .3; yy < yU - .05; yy += U * 2) { S.pipe([[x0 + rd - .2, yy, z0 + .22], [x0 + rd - .14, yy, z0 + .3]], .008, { c: C.manS, k: 'rackopen', f: f, L: L, seg: 4 }); S.pipe([[x0 + rd - .2, yy + .02, z0 + rw - .22], [x0 + rd - .14, yy + .02, z0 + rw - .3]], .008, { c: C.manR, k: 'rackopen', f: f, L: L, seg: 4 }); }
    } else S.box(x0 + rd - .18, y + .3, z0 + .25, x0 + rd - .12, y + rh - .3, z0 + rw - .25, { c: rgb('#3B4256'), k: 'rackopen', f: f, L: L, fg: NOEDGE });
    S.pick([x0, y, z0, x0 + rd, y + rh, z0 + rw], 'rackopen', f, L);
    X.rack = [x0, y, z0, x0 + rd, y + rh, z0 + rw];
    API.info = { plat: P, cab: cb, tray:tray, mods: mods, u: uTot, uMax: uMax, hd: slot.hd, box: X.rack, f: f };
    S.mod = -1;
  }
  API.build = build;
  g.DC3DRack = API;
})(window);
