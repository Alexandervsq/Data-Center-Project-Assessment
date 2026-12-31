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
  var GE = g.DC3DGeo, SG=g.DCSwitchgear, P=g.DCPlant; if (!GE) return;
  var C = GE.C, M = GE.M, EQ = GE.EQ, NOEDGE = GE.NOEDGE, cl = GE.cl, rgb = GE.rgb;
  var SF6 = rgb('#B7BDC9'), PORC = rgb('#8B5E3C'), COMP = rgb('#6F7887'), CONC = rgb('#C9C4B8'), FWALL = rgb('#BFB8AB'),
      YEL = rgb('#E0A526'), DRV = rgb('#4A5266'), GRN = rgb('#1FAE6B'), AMB = rgb('#F3AB29'), RED = rgb('#CE3331'),
      TRAP = rgb('#55606F'), GRAV = rgb('#9A9488'), WASTE = rgb('#E0B321'), TANKW = rgb('#E9EDF2');
  function T(en, zh) { return [en, zh]; }
  function kitOf(kv) { var D = g.DCStation; return (D && D.kit(kv)) || { bay: 1.8, hallW: 14, hallH: 10.5, gantry: 15, ph: 3.3, sa: 1.9, cvt: 2.6, lt: 1, cond: 2, tower: 40 }; }
  function op(c, L, m, k, x) { var r = { c: c, L: L || 'site', k: k || 'sub', m: m || 0 }; if (x) for (var q in x) r[q] = x[q]; return r; }
  function tip(S, b, txt, L, k) { S.pick(b, k || 'sub', 0, L || 'site'); S.picks[S.picks.length - 1].tip = txt; }
  // Keep substation enclosures in both campus modes. The five faces of a room
  // are independent so orbiting one bay cannot uncover other buildings.
  function shell(S,x0,z0,x1,z1,h,o){
    var rooms=S.stationRooms||(S.stationRooms=[]),key='sg'+rooms.length;
    var id=o.entry||'', k=o.k, col=o.c||C.wall, skin=o.m||M.clad;
    var room={id:id,key:key,b:[x0,0,z0,x1,h,z1],kv:o.kv||0,title:o.tip,ports:[],sides:{}};
    rooms.push(room);
    function face(side,b,c,m){
      var layer=key+side;room.sides[side]=layer;
      var a=op(c,layer,m,k);if(side==='T')a.mt=M.roof;
      S.box(b[0],b[1],b[2],b[3],b[4],b[5],a);
      tip(S,b,o.tip,layer,k);
      var pk=S.picks[S.picks.length-1];pk.m=7;pk.entry=id;
    }
    face('N',[x0,0,z0,x1,h,z0+.25],col,skin);
    face('S',[x0,0,z1-.25,x1,h,z1],col,skin);
    face('W',[x0,0,z0+.25,x0+.25,h,z1-.25],col,skin);
    face('E',[x1-.25,0,z0+.25,x1,h,z1-.25],col,skin);
    face('T',[x0-.15,h,z0-.15,x1+.15,h+.35,z1+.15],o.t||C.roof,M.conc);
    S.box(x0+.25,0,z0+.25,x1-.25,.12,z1-.25,op(C.slab,'int',M.conc,k,{s:1}));
    // The switchgear board and the external protection room have separate access.
    if(id){
      var accent=rgb('#2e5864'),L=room.sides.N;
      S.box(x0-.03,h-.41,z0-.06,x1+.03,h-.15,z0,op(accent,L,M.steel,k));
      S.box(x0+.17,0,z0-.075,x0+1.36,2.26,z0,op(C.door,L,M.steel,k));
      S.box(x0+.38,1.32,z0-.095,x0+1.15,1.94,z0-.07,op(C.glass,L,M.glass,k));
      S.box(x0+1.142,.912,z0-.147,x0+1.174,1.17,z0-.097,op(C.steelL,L,M.steel,k));
      S.box(x0+.42,2.29,z0-.124,x0+1.11,2.39,z0-.062,op(C.lamp,L,M.glow,k));
      S.box(x0+.143,.028,z0-.62,x0+1.4,.117,z0,op(CONC,L,M.conc,k));
    }
    return room;
  }
  function louvres(S, x, z0, z1, y0, y1, sx, k,L) { for (var z = z0 + 1; z + 2.2 < z1; z += 3.2) S.box(Math.min(x, x + sx * .1), y0, z, Math.max(x, x + sx * .1), y1, z + 2.2, { c: C.louvre, L: L||'ext', k: k, m: M.louvre }); }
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
  function post(S,x,z,h,w){SG.pedestal(S,x,z,h,w);}
  function column(S,x,y,z,r,h,c){
    P.porcelain(S,x,y,z,r,h,c||PORC);
    for(var i=1;i<Math.ceil(h/2.36);i++)P.collar(S,x,y+h*i/Math.ceil(h/2.36),z,'y',r*.79,'site',0);
  }
  function ring(S,x,y,z,r){SG.grading(S,x,y,z,r);}
  function arrester(S, x, z, H, kv, sup) {
    plinth(S, x, z, 1.1, 1.1); post(S, x, z, sup, .34); column(S, x, sup, z, kv >= 275 ? .22 : .16, H);
    if (kv >= 275) ring(S, x, sup + H - .25, z, .85);
    S.box(x+.16,1.07,z-.136,x+.425,1.417,z+.132,op(C.lv,'site',M.steel));
    P.sign(S,x+.43,1.258,z,.191,.188,16,101,'site');
    S.pipe([[x+.126,sup,z],[x+.32,sup-.09,z],[x+.32,1.365,z],[x+.32,.496,z],[x+.457,.105,z+.412]],.017,op(C.steel,'site',M.steel));
    return [x, sup + H, z];
  }
  function cvt(S, x, z, H, kv, sup, trap) {
    plinth(S, x, z, 1.4, 1.4); post(S, x, z, sup - .9, .5);
    S.box(x - .45, sup - .9, z - .45, x + .45, sup, z + .45, op(C.ptx, 'site', M.steel));   /* electromagnetic unit */
    column(S, x, sup, z, kv >= 275 ? .3 : .22, H);
    var top = sup + H;
    S.box(x+.35,sup-.801,z-.216,x+.55,sup-.262,z+.216,op(DRV,'site',M.steel));
    P.sign(S,x+.557,sup-.54,z,.266,.307,16,100,'site');
    S.pipe([[x+.461,sup-.45,z],[x+.258,sup-.993,z],[x+.284,.437,z],[x+.549,.11,z+.324]],.028,op(C.wire,'site',M.steel));
    if(trap){
      var lh=kv>=275?1.7:1.2,lr=kv>=275?.85:.6;
      S.cyl(x,top,z,lr,lh,op(TRAP,'site',M.coil,'sub',{seg:20}));
      for(var j=0;j<12;j++){
        var a=j*Math.PI/6,u=x+lr*Math.cos(a),w=z+lr*Math.sin(a);
        P.rod(S,[u,top,z+(w-z)],[u,top+lh,w],.029,op(C.steelL,'site',M.steel));
        P.rod(S,[x,top+lh,z],[u,top+lh,w],.032,op(C.steelL,'site',M.steel));
      }
      for(var j=0;j<5;j++)P.hoop(S,x,top+j*lh/4,z,'y',lr+.021,.027,op(C.steelL,'site',M.steel),16);
      S.cyl(x,top+lh,z,.105,.2,op(C.steel,'site',M.steel));
      top+=lh+.142;
    }
    else if (kv >= 275) ring(S, x, top - .2, z, .8);
    return [x, top, z];
  }
  function postIns(S, x, z, H, sup) { plinth(S, x, z, .9, .9); post(S, x, z, sup, .3); column(S, x, sup, z, .14, H); return [x, sup + H, z]; }
  function bushing(S, x, z, H, kv) {
    var r=kv>=275?.6:.45;
    plinth(S,x,z,2*r+.52,2*r+.52);
    S.cyl(x,.3,z,r,1.3,op(SF6,'site',M.steel,'sub',{seg:16}));
    P.collar(S,x,.428,z,'y',r,'site',10);P.collar(S,x,1.494,z,'y',r,'site',10);
    P.turn(S,x,1.594,z,'y',[[0,r],[.143,r*.83],[.291,r*.48]],P.style(C.steelL),16);
    P.sign(S,x,1.025,z+r+.016,.22,.235,4,101,'site');
    column(S, x, 1.6, z, kv >= 275 ? .3 : .2, H, COMP); ring(S, x, 1.6 + H - .25, z, kv >= 275 ? .8 : .5);
    return [x, 1.6 + H, z];
  }
  function gantry(S, x, zs, H) {
    SG.gantry(S,x,zs,H);
    tip(S, [x - 1.2, 0, zs[0] - 1, x + 1.2, H + 3.2, zs[zs.length - 1] + 1], T('Line gantry — overhead conductors end on strain insulators; shield wires on the peaks', '进线构架 — 架空导线经耐张绝缘子串终端；顶部为避雷线'));
  }
  function crane(S, x0, z0, W, L, H) {
    S.box(x0 + .5, H - 1.6, z0 + .4, x0 + .9, H - 1.2, z0 + L - .4, op(C.steel, 'int', M.steel)); S.box(x0 + W - .9, H - 1.6, z0 + .4, x0 + W - .5, H - 1.2, z0 + L - .4, op(C.steel, 'int', M.steel));
    var cz = z0 + L * .3; S.box(x0 + .5, H - 1.95, cz, x0 + W - .5, H - 1.3, cz + .9, op(YEL, 'int', M.steel)); S.box(x0 + W / 2 - .55, H - 2.7, cz, x0 + W / 2 + .55, H - 1.95, cz + .9, op(DRV, 'int', M.steel));
    S.pipe([[x0 + W / 2, H - 2.7, cz + .45], [x0 + W / 2, H - 4.8, cz + .45]], .03, op(C.wire, 'int', 0, 'sub', { seg: 4, fg: NOEDGE }));
  }
  function gisHall(S, x0, z0, W, L, H, kv, door, entry) {
    var room=shell(S, x0, z0, x0 + W, z0 + L, H, { entry:entry||'gisHall',kv:kv,k: 'sub', t: C.subR, tip: T(kv + ' kV indoor GIS — enter the hall to inspect the bays and bridge crane', kv + ' kV户内GIS — 点击进入大厅查看间隔与桥式起重机') });
    for (var z = z0 + 3; z + 3.5 < z0 + L; z += 6.5) { S.box(x0 + W + .02, H * .64, z, x0 + W + .12, H * .84, z + 3.2, op(C.glass,room.sides.E,M.glass)); S.box(x0 - .12, H * .64, z, x0 - .02, H * .84, z + 3.2, op(C.glass,room.sides.W,M.glass)); }
    if (door) S.box(x0 + W * .3, 0, z0 + L + .02, x0 + W * .7, H * .62, z0 + L + .14, op(C.door,room.sides.S,M.louvre));
    SG.hall(S,x0,z0,W,L,H,false,'sub',room);
    SG.bridge(S,x0,z0+L*.3,W,H);
    P.sign(S,x0+W*.5,H*.782,z0-.092,Math.min(W*.32,3.1),.95,8,({70:120,150:118,230:121,275:122,500:119})[kv],room.sides.N);
    crane(S, x0, z0, W, L, H);
  }
  var gisBay=SG.smaller,diameter=SG.diameter;
  /* oil-filled transformer on a gravel oil pit: tank, radiators with fans, conservator, tap changer, marshalling box, bushings */
  function txUnit(S, x, z, L, W, H, o) {
    S.box(x - 1.4, 0, z - 1.4, x + L + 3.4, .25, z + W + 1.4, op(GRAV, 'site', M.gravel, 'sub', { fg: NOEDGE }));
    [[x - 1.7, z - 1.7, x + L + 3.7, z - 1.4], [x - 1.7, z + W + 1.4, x + L + 3.7, z + W + 1.7], [x - 1.7, z - 1.4, x - 1.4, z + W + 1.4], [x + L + 3.4, z - 1.4, x + L + 3.7, z + W + 1.4]].forEach(function (b) { S.box(b[0], 0, b[1], b[2], .45, b[3], op(CONC, 'site', M.conc, 'sub', { fg: NOEDGE })); });
    S.box(x - .2, .25, z + W * .2, x + L + .2, .45, z + W * .8, op(C.steel, 'site', M.steel));
    var skin=o.expose?'txSkin':'site';
    S.box(x, .45, z, x + L, .45 + H, z + W, op(C.ptx, skin, M.steel));
    for (var i = 1; i < 5; i++) { S.box(x + i * L / 5 - .06, .45, z - .08, x + i * L / 5 + .06, .45 + H, z, op(C.ptx, skin, M.steel, 'sub', { fg: NOEDGE })); S.box(x + i * L / 5 - .06, .45, z + W, x + i * L / 5 + .06, .45 + H, z + W + .08, op(C.ptx, skin, M.steel, 'sub', { fg: NOEDGE })); }
    var cr = W > 5 ? .62 : .48, cy = .45 + H + 1.3, czc = z + W + cr * .4;   /* conservator on brackets along the rear edge */
    S.cylH('x', x + L * .18, x + L * .72, czc, cy, cr, op(C.ptx, 'site', M.steel, 'sub', { seg: 12 }));
    [.25, .62].forEach(function (f) { S.box(x + L * f - .08, .45 + H - .4, czc - .08, x + L * f + .08, cy - cr + .05, czc + .08, op(C.steel, 'site', M.steel)); });
    S.pipe([[x + L * .45, cy - cr, czc], [x + L * .45, .45 + H + .3, z + W - .4], [x + L * .45, .45 + H + .05, z + W - .9]], .06, op(C.steel, 'site', M.steel, 'sub', { seg: 6 }));   /* Buchholz relay pipe */
    S.box(x + L * .45 - .12, .45 + H + .2, z + W - .55, x + L * .45 + .12, .45 + H + .45, z + W - .25, op(DRV, 'site', M.steel));
    S.box(x + L * .28, .45, z - .7, x + L * .52, .45 + H * .82, z, op(C.ptx, skin, M.steel));   /* on-load tap changer */
    S.box(x + L * .66, .6, z + W, x + L * .86, 2.3, z + W + .55, op(C.lv, skin, 0, 'sub', { mz: M.cubicle }));   /* marshalling box */
    var bush = [];
    (o.hv || []).forEach(function (b) { var bx = x + b[0], bz = z + b[1]; column(S,bx,.45+H,bz,b[3]||.2,b[2],b[4]||COMP);P.collar(S,bx,.61+H,bz,'y',(b[3]||.2)*1.105,'site',6); if (b[2] > 3) ring(S, bx, .45 + H + b[2] - .2, bz, b[3] * 2.6); bush.push([bx, .45 + H + b[2], bz]); });
    tip(S, [x - 1.4, 0, z - 1.4, x + L + 3.4, .45 + H + 2, z + W + 1.4], o.tip);
    SG.transformer(S,x,z,L,W,H,cr,cy,czc,o.expose);
    return bush;
  }
  function fireWall(S, x0, x1, z, h) { S.box(x0, 0, z - .15, x1, h, z + .15, op(FWALL, 'site', M.conc)); tip(S, [x0, 0, z - .4, x1, h, z + .4], T('Fire wall • limits exposure of adjacent transformers', '防火墙 • 限制相邻变压器受到的热辐射')); }
  function smallTx(S, x, z, label) {
    S.box(x - .6, 0, z - .6, x + 2.8, .2, z + 2.4, op(GRAV, 'site', M.gravel, 'sub', { fg: NOEDGE }));
    S.box(x, .2, z, x + 1.6, 2, z + 1.8, op(C.ptx, 'site', M.steel)); S.box(x + 1.7, .4, z + .2, x + 2.3, 1.8, z + 1.6, op(C.txF, 'site', M.fins));
    // Insulated terminations are fitted by the auxiliary plant model.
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
      var nIn = Math.max(1, circ), gw = 6.2, gd = 2.4 + (nIn + 3) * .8;
      kx0 = gx1 - 16 - mvW; kz0 = gz0 + 2;
      var airRoom=shell(S, kx0, kz0, kx0 + gw, kz0 + gd, 3.8, {entry:'intakeMV',kv:20,k: 'sub', t: C.subR, m: M.block, tip: T('PLN switching substation (Gardu Hubung) — PLN feeders in, revenue metering, outgoing breaker to the customer', 'PLN开闭所（Gardu Hubung）— PLN馈线进线、结算计量、至用户出线断路器') });
      louvres(S, kx0 - .02, kz0, kz0 + gd, .4, 2.8, -1, 'sub',airRoom.sides.W);
      S.box(kx0 + gw + .02, 2.9, kz0 + 1, kx0 + gw + .12, 3.5, kz0 + 3.6, op(C.brand2,airRoom.sides.E,M.glow));   /* PLN sign */
      var cz = kz0 + 1.2, roles = [];
      for (i = 0; i < nIn; i++) roles.push(['in', T('Incoming cubicle ' + (i + 1) + ' — PLN 20 kV feeder, load-break switch and earthing switch', (i + 1) + '号进线柜 — PLN 20 kV馈线，负荷开关及接地开关')]);
      roles.push(['vt', T('VT & arrester cubicle — busbar voltage and surge protection', 'PT及避雷器柜 — 母线电压测量及过电压保护')]);
      roles.push(['met', T('Revenue metering cubicle — CT and VT feeding the sealed PLN kWh meter', '结算计量柜 — CT及PT接入加封的PLN电度表')]);
      roles.push(['out', T('Outgoing cubicle — vacuum breaker with overcurrent and earth-fault relay to the customer', '出线柜 — 带过流及接地保护的真空断路器，至用户')]);
      roles.forEach(function (r2, ix) {
        var zz = cz + ix * .8, col = r2[0] === 'met' ? rgb('#D9D2BF') : (r2[0] === 'out' ? rgb('#C3CBDA') : C.mv);
        SG.kiosk(S,kx0+3.6,zz,r2[0],ix,roles.length);
        tip(S, [kx0 + 3.5, 0, zz, kx0 + 4.8, 2.3, zz + .78], r2[1], 'int');
      });
      S.box(kx0 + .6, .12, kz0 + gd - 1.6, kx0 + 1.4, 1.3, kz0 + gd - .6, op(C.batt, 'int', M.batt));
      tip(S, [kx0 + .5, 0, kz0 + gd - 1.7, kx0 + 1.5, 1.4, kz0 + gd - .5], T('Trip battery & charger — keeps the breaker able to open on loss of supply', '跳闸蓄电池及充电器 — 失电时保证断路器可分闸'), 'int');
      S.anchor('sub', [kx0 + gw / 2, 3.8, kz0 + gd / 2], 0, 'site', 3);
      for (i = 0; i < nIn; i++) out.feeds.push(kz0 + 1.2 + i * .8 + .4);
      mvx0 = kx0 + 8; mvz0 = kz0;
      S.tag(gP, [kx0 + gw / 2, 4.8, kz0 + gd / 2], T('PLN 20 kV in → Gardu Hubung: metering → outgoing breaker', 'PLN 20 kV进 → 开闭所：计量 → 出线断路器'));
      S.grow(kx0,0,kz0,kx0+gw,3.8,kz0+gd);
      SG.hall(S,kx0,kz0,gw,gd,3.8,true,'sub',airRoom);
      var endZ=cz+(nIn+2.5)*.8;
      var circuit=[[kx0+4.407,1.862,cz+.4],[kx0+4.407,1.862,endZ]];
      SG.trace(S,circuit,.052);
      SG.trace(S,[[kx0+3.887,.138,endZ],[kx0+4.229,.138,endZ],[kx0+gw+.519,.122,endZ],[kx0+gw+.519,.122,mvz0+1.39],[mvx0+2.26,.143,mvz0+1.39]],.062,'site');
      SG.trench(S,[kx0+gw,.09,endZ],[kx0+gw+.519,.09,endZ]);
      SG.trench(S,[kx0+gw+.519,.09,endZ],[kx0+gw+.519,.09,mvz0+1.39]);
      SG.trench(S,[kx0+gw+.519,.09,mvz0+1.39],[mvx0,.09,mvz0+1.39]);
      out.kiosk=[kx0,kz0];
      out.stops.push(['grid',[kx0+4.7,1.59,kz0+gd*.41],Math.max(17,gd*1.72),-2.49,.389,48],
        ['intakeMV',[kx0+3.61,1.28,kz0+gd*.57],3.02,-2.18,.129,67],
        ['breaker',[kx0+3.647,1.128,endZ-.15],3.061,-1.799,.084],
        ['meter',[kx0+3.59,1.259,endZ-.81],2.952,-1.637,.053],
        ['termination',[kx0+3.91,.941,cz+.421],3.147,-1.474,.098]);
    } else {
      var K = kitOf(kv), D = hv.bays || {}, diam = D.diam || 0, oneHalf = diam > 0, dbl = /Double|双母线/.test(hv.scheme && hv.scheme[0]);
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
      if(kv!==230)gantry(S, xg, gz, gH);
      var xC = xg + (ehv ? 6 : 4), xA = xg + (ehv ? 11 : 7.5), xB = xg + (ehv ? 17 : 11.5), sup = ehv ? 3.2 : (big ? 2.8 : 2.4), gilY = ehv ? 5 : (big ? 4.4 : 3.8);
      for (var ln = 0; ln < nLine; ln++) {
        var zl = lineZ0 + (ln + .5) * bayG, att = [], ent = [],jumpers=[];
        if(kv===230){out.lines.push({z:hz0+5+ln*pitch,cable:true});continue;}
        for (var p = 0; p < 3; p++) {
          var zp = zl + (p - 1) * ph;
          var clamp=SG.termination(S,xg,gH-1.19,zp,ehv?.178:.129,p,kv);
          att.push(clamp);
          var c1 = cvt(S, xC, zp, K.cvt, kv, sup, K.lt && p !== 1), a1 = arrester(S, xA, zp, K.sa, kv, sup), b1 = bushing(S, xB, zp, ehv ? 6.4 : (big ? 4.4 : 3), kv);
          // CVT and arrester are shunt taps. An optional carrier trap is in series with its line.
          var sagH=Math.max(c1[1]+.692,b1[1]+.786),tapA=[xA,Math.max(a1[1]+.723,b1[1]+.527),zp];
          var branch=K.lt&&p!==1?c1:[xC,sagH,zp];
          var jumper=[clamp,[clamp[0]+.537,clamp[1]-1.46,zp],[xg-.24,gH-4.24,zp],[xg+1.39,gH-4.59,zp],branch];
          if(!K.lt||p===1)S.pipe([c1,branch],.034,op(C.wire,'site',M.steel));
          else{
            var lower=[xC+.624,c1[1]-(big?1.82:1.33),zp];
            S.pipe([lower,[xC,lower[1],zp]],.04,op(C.wire,'site',M.steel));
            jumper.push([xC+.954,c1[1]-.501,zp],[xC+.952,lower[1],zp],lower);
          }
          jumper.push(tapA,b1);
          S.pipe([a1,tapA],.033,op(C.wire,'site',M.steel));
          S.pipe(jumper,ehv?.054:.038,op(C.wire,'site',M.steel,'sub',{seg:6,fg:NOEDGE}));
          jumpers.push(jumper);
          P.sign(S,xB,1.329,zp+(big?.607:.46),.169,.173,4,106+p,'site');
          ent.push(b1);
        }
        tip(S, [xC - .9, 0, zl - ph - .9, xC + .9, sup + K.cvt + 1.8, zl + ph + .9], K.lt ? T('CVTs with line traps — voltage for protection and metering; the CVT couples the carrier signal, the trap keeps it on the line', '带阻波器的CVT — 为保护及计量提供电压；CVT耦合载波信号，阻波器将其限制在线路上') : T('Capacitor voltage transformers — line voltage for protection, synchronising and metering', '电容式电压互感器 — 为保护、同期及计量提供线路电压'));
        tip(S, [xA - .7, 0, zl - ph - .7, xA + .7, sup + K.sa + .4, zl + ph + .7], T('Surge arresters — divert lightning and switching surges to earth', '避雷器 — 将雷电及操作过电压泄放入地'));
        tip(S, [xB - .8, 0, zl - ph - .8, xB + .8, 1.6 + (ehv ? 6.4 : 3) + .4, zl + ph + .8], T('SF6/air bushings — the overhead line enters the gas-insulated link to the GIS', 'SF6/空气套管 — 架空线进入通往GIS的气体绝缘线路'));
        out.lines.push({ z: zl, att:att,ent:ent,jumpers:jumpers });
      }
      if(kv!==230)out.gantry = [xg, gz[0], gz[gz.length - 1]];
      /* main GIS hall */
      gisHall(S, gxa, hz0, hW, gisL, hH, kv, true);
      var xb = gxa + hW / 2, take = [];   /* take-off points: {x, y, z, side, role} */
      if (oneHalf) {
        var rb = ehv ? .5 : .4;
        for(var side=-1;side<=1;side+=2)for(var phase=-1;phase<=1;phase++){
          var limb=(side<0?gxa+1.96:gxa+hW-1.96)+phase*1.12;
          SG.rails(S,limb,hz0+1.64,hz0+gisL-2,3.3,rb,side<0?126:127);
        }
        /* lines take the west take-off of each diameter, transformers the east one; extra circuits fill the remaining slots */
        var r1 = [], r2 = [], Lc = nLine, Tc = ibtN || htN, d2;
        for (d2 = 0; d2 < diam; d2++) { r1[d2] = 'spare'; r2[d2] = 'spare'; }
        for (d2 = 0; d2 < diam && Lc > 0; d2++, Lc--) r1[d2] = 'line';
        for (d2 = 0; d2 < diam && Tc > 0; d2++) if (r2[d2] === 'spare') { r2[d2] = 'tx'; Tc--; }
        for (d2 = diam - 1; d2 >= 0 && Lc > 0; d2--) if (r2[d2] === 'spare') { r2[d2] = 'line'; Lc--; }
        for (d2 = diam - 1; d2 >= 0 && Tc > 0; d2--) if (r1[d2] === 'spare') { r1[d2] = 'tx'; Tc--; }
        for (d2 = 0; d2 < diam; d2++) {
          var zd = hz0 + 6 + d2 * pitch, dd = diameter(S,gxa,hW,zd,kv,r1[d2],r2[d2],gilY,d2===0);
          take.push({ x:dd.n1,gap:dd.gap,y:dd.y, z: zd, role: r1[d2] }, { x:dd.n2,gap:dd.gap,y:dd.y, z: zd, role: r2[d2] });
        }
      } else {
        var nb = dbl ? 2 : 1;
        for(var bb=0;bb<nb;bb++)SG.rails(S,xb,hz0+2,hz0+gisL-2,2.6+bb,kv>=150?.3:.24,126+bb,bb?'upper':'lower');
        tip(S, [xb - .6, 2, hz0 + 2, xb + .6, 2.6 + nb, hz0 + gisL - 2], dbl ? T('Double busbar — each circuit can run on bus 1 or bus 2', '双母线 — 各回路可运行于I母或II母') : T('Single busbar — all bays meet on one bus', '单母线 — 所有间隔汇集于一条母线'), 'int');
        var zz2 = hz0 + 5;
        for (i = 0; i < nLine; i++, zz2 += pitch) { gisBay(S, xb, zz2, -1, kv, nb, 'line', !i); take.push({ x: xb - 5.6, y: 1.5, z: zz2, role: 'line' }); }
        if (dbl) { gisBay(S, xb, zz2, 1, kv, nb, 'coupler'); zz2 += pitch; }
        for (i = 0; i < (ibtN || htN); i++, zz2 += pitch) { gisBay(S, xb, zz2, 1, kv, nb, 'tx',!i); take.push({ x: xb + 5.6, y: 1.5, z: zz2, role: 'tx' }); }
      }
      S.anchor('sub', [gxa + hW / 2, hH, hz0 + gisL / 2], 0, 'site', 3);
      /* gas-insulated links: line take-offs → west wall → bushings; transformer take-offs → east wall */
      var lineTakes = take.filter(function (q) { return q.role === 'line'; }), txTakes = take.filter(function (q) { return q.role === 'tx'; });
      if(!oneHalf&&lineTakes.length&&txTakes.length){
        SG.trunk(S,xb,lineTakes[0].z,txTakes[txTakes.length-1].z,2.6,kv>=150?.3:.24);
      }
      if(oneHalf&&nLine&&diam>1){
        for(var side=-1;side<=1;side+=2)SG.trunk(S,side<0?gxa+1.96:gxa+hW-1.96,hz0+6,hz0+6+pitch*(diam-1),3.3,rb);
      }
      out.lines.forEach(function(L2,ix){
        var tk=lineTakes[ix];
        if(!tk)return;
        if(L2.cable){
          L2.z=tk.z;
          SG.cableBay(S,sx0,gxa,tk.z,tk,!ix);
          return;
        }
        L2.legs=[];
        // Separate phase routes into the three EHV poles. The compact GIS uses a common enclosure.
        var xw=gxa-2.4-ix*1.09,wide=tk.gap||0;
        L2.ent.forEach(function(b,ph){
          var off=ph-1,joinZ=tk.z+wide*off,rG=wide?.259:.169;
          var mx=xw+off*.731,ht=gilY+off*.77;
          var ps=[[b[0],1.29,b[2]],[b[0]+1.13,1.29,b[2]],[b[0]+1.13,ht,b[2]],[mx,ht,b[2]]];
          if(Math.abs(joinZ-b[2])>.009)ps.push([mx,ht,joinZ]);
          ps.push([gxa-.874,ht,joinZ]);
          if(Math.abs(tk.y-ht)>.012)ps.push([gxa-.874,tk.y,joinZ]);
          ps.push([tk.x,tk.y,joinZ]);
          SG.gib(S,ps,rG,'site',!ix&&ph===1);
          if(wide||ph===1){
            var fd=ps.map(function(a){return [a[0],a[1]+rG*.92,a[2]+rG*.621];});
            fd[0]=[b[0]+.469,1.367,b[2]];
            fd.unshift([b[0]+(big?.613:.48),1.724,b[2]],[b[0]+(big?.403:.278),b[1]-.454,b[2]]);
            fd.unshift(b);
            if(wide)fd.push([tk.x,tk.y,joinZ+.349]);
            else fd.push([tk.x,tk.y,joinZ+(kv>=230?.336:.267)]);
            L2.legs[ph]=fd;
          }
        });
        if(!ix){
          tip(S,[Math.min(xw,xB)-.5,.11,Math.min(L2.z,tk.z)-.5,gxa,gilY+.89,Math.max(L2.z,tk.z)+.5],T('Gas-insulated bus • a conductor inside an earthed metal enclosure. Arrows on the surface show power transfer.','气体绝缘母线 • 导体封装于接地金属外壳内，外部箭头指示功率传递。'));
          S.tag(gP,[xB+1,gilY+1.42,L2.z],T('IN → gas-insulated bus','输入 → 气体绝缘母线'));
        }
      });
      /* transformers: interbus banks (single-phase units with a spare at 500 kV) → 150 kV GIS → main transformers; or main transformers directly */
      var stopT = null, stopI = null, stopB = null;
      function bankFeed(tk,bx,bz,hv1,ph){
        if(!tk)return;
        var srcX=tk.x,leadZ=tk.z+(tk.gap||0)*ph,v=gilY+ph*.801;
        var mx=gxa+hW+2.6+ph*.972,stX=bx-4.63,rz=ehv?.296:.249;
        var ps=[[srcX,tk.y,leadZ],[gxa+hW+.64,tk.y,leadZ]];
        if(Math.abs(tk.y-v)>.017)ps.push([gxa+hW+.64,v,leadZ]);
        ps.push([mx,v,leadZ],[mx,v,bz],[stX,v,bz]);
        SG.gib(S,ps,rz,'site',!ph);
        var hh=hv1-.089;
        S.cyl(stX,v-.315,bz,.429,.716,op(SF6,'site',M.steel));
        SG.pedestal(S,stX,bz,v-.306,.401);
        plinth(S,stX,bz,1.377,1.377);
        column(S,stX,v+.39,bz,.266,hh-v-.39,COMP);ring(S,stX,hh-.18,bz,.653);
        var wire=EQ.wire(S,[stX,hh,bz],[bx,hv1,bz],.389,{k:'sub',r:.039});
        var pts=ps.map(function(p){return [p[0],p[1]+rz*.94,p[2]+rz*.69];});
        pts.push([stX-.385,v+.45,bz],[stX-.321,hh-.182,bz]);
        if(!ph)S.flow(gP,pts.concat(wire),.081,FC.hv,{L:'site',k:'sub'});
      }
      if (ibtN) {
        for (var u = 0; u < nU; u++) {
          var uz = sz0 + 8 + u * ibtPitch, spare = ehv && u === nU - 1, bank = Math.floor(u / unitsPer), ph1 = u % unitsPer;
          var hvH = ehv ? 6.5 : 4.4, bus2 = txUnit(S, ibtX, uz, ibtL, ibtW, ibtH, { hv: [[1.2, ibtW / 2, hvH, .34], [ibtL * .55, ibtW / 2, 2.6, .22], [ibtL - 1, ibtW / 2, 1.2, .14, PORC]],
            tip: spare ? T('Spare single-phase transformer • isolated, awaiting deployment', '备用单相变压器 • 隔离待用') : (ehv ? T('Interbus bank ' + (bank + 1) + ', phase ' + 'RST'.charAt(ph1) + ' — single-phase ' + kv + '/150 kV unit; HV bushing on the left, 150 kV and tertiary on the right', (bank + 1) + '号联络变压器组' + 'RST'.charAt(ph1) + '相 — 单相' + kv + '/150 kV变压器；左侧高压套管，右侧150 kV及第三绕组套管') : T('Interbus transformer ' + (bank + 1) + ' — ' + kv + '/150 kV', (bank + 1) + '号联络变压器 — ' + kv + '/150 kV')) });
          if (u < nU - 1) fireWall(S, ibtX - 1.7, ibtX + ibtL + 3.7, uz + ibtW + (ibtPitch - ibtW) / 2, ibtH + (ehv ? 4 : 2.5));
          var sa=arrester(S,ibtX-1,uz+ibtW/2-1.2,K.sa*.8,kv,1.4);
          if(!spare)EQ.wire(S,sa,bus2[0],.37,{k:'sub',r:.033});
          if(!spare){
            var phaseOffset=unitsPer===1?0:ph1-1;
            bankFeed(txTakes[bank],bus2[0][0],bus2[0][2],bus2[0][1],phaseOffset);
            var ux=ibtX+ibtL+4.472,vy=bus2[1][1],vz=bus2[1][2],end=hz0+5+bank*2.7;
            var b2=EQ.wire(S,bus2[1],[ux,vy,vz],.46,{k:'sub',r:.037});
            plinth(S,ux,vz,1.07,1.07);
            SG.pedestal(S,ux,vz,vy-3.062,.357);
            column(S,ux,vy-3.062,vz,.22,3.062,COMP);
            var o150=b2.concat([[ux+.359,vy-3.09,vz],[ux+.359,.138,vz],[gis2x-1,.138,vz],[gis2x-1,.138,end],[gis2x+1.4,.138,end],[gis2x+1.4,1.502,end]]);
            S.pipe([[ux,vy,vz],[ux+.359,vy-3.09,vz],[ux+.359,.118,vz]],.062,op(leadColor(),'site',M.steel));
            function leadColor(){return rgb('#495967');}
            if(!phaseOffset){
              SG.trench(S,[ux,.105,vz],[gis2x-1,.105,vz]);
              SG.trench(S,[gis2x-1,.105,vz],[gis2x-1,.105,end]);
              S.flow(gP,o150,.069,FC.hv,{L:'site',k:'cable'});
              if(!bank){
                S.tag(gP,[bus2[0][0],bus2[0][1]+1.5,bus2[0][2]],T(kv+' kV IN → interbus bank → 150 kV OUT',kv+' kV输入 → 联络变压器组 → 150 kV输出'));
                stopI=[ibtX+ibtL/2,3,uz+ibtW*.5];stopB=[ibtX+ibtL/2,2,uz+ibtW+(ibtPitch-ibtW)/2];
              }
            }
          }
        }
        S.box(ibtX + ibtL + 4.5, 0, sz0 + 6, ibtX + ibtL + 7.5, .8, sz0 + 9, op(rgb('#5E6676'), 'site', M.steel));
        tip(S, [ibtX + ibtL + 4.5, 0, sz0 + 6, ibtX + ibtL + 7.5, .8, sz0 + 9], T('Oil tank — collects spilled oil drained from every oil pit', '事故油罐 — 收集各油坑排出的泄漏油'));
        /* 150 kV GIS for the campus transformers */
        gisHall(S, gis2x, hz0, hW2, gisL2, 9, 150, true,'gis150');
        out.stops.push(['gis150',[gis2x+6.47,2.7,hz0+7.5],8.22,2.421,.194,66]);
        var xb2 = gis2x + hW2 / 2;
        for(var b4=0;b4<2;b4++)SG.rails(S,xb2,hz0+2,hz0+gisL2-2,2.6+b4,.28,126+b4,b4?'upper':'lower');
        SG.trunk(S,xb2,hz0+5,hz0+5+2.7*(nPos2-1),2.6,.28);
        var z5 = hz0 + 5;
        for (i = 0; i < ibtN; i++, z5 += 2.7) gisBay(S,xb2,z5,-1,150,2,'line',!i);
        gisBay(S, xb2, z5, 1, 150, 2, 'coupler'); z5 += 2.7;
        var take2 = []; for (i = 0; i < htN; i++, z5 += 2.7) { gisBay(S, xb2, z5, 1, 150, 2, 'tx'); take2.push({ x: xb2 + 5.6, y: 1.5, z: z5 }); }
        txTakes = take2;
      }
      for (var h3 = 0; h3 < htN; h3++) {
        var tz = sz0 + 8 + h3 * htPitch, hvB = kv >= 150 || ibtN ? 2.8 : 2.1;
        var bu = txUnit(S, htX, tz, htL, htW, htH, { expose: !h3, hv: [[1, htW * .25, hvB, .17], [1, htW * .5, hvB, .17], [1, htW * .75, hvB, .17], [htL - .8, htW * .3, 1, .1, PORC], [htL - .8, htW * .5, 1, .1, PORC], [htL - .8, htW * .7, 1, .1, PORC]],
          tip: T('Main transformer ' + (h3 + 1) + ' — ' + ((hv.ht && hv.ht.ratio) || '150/20 kV') + ' ' + ((hv.ht && hv.ht.mva) || '') + ' MVA, on-load tap changer, ONAN/ONAF cooling', (h3 + 1) + '号主变 — ' + ((hv.ht && hv.ht.ratio) || '150/20 kV') + ' ' + ((hv.ht && hv.ht.mva) || '') + ' MVA，有载调压，ONAN/ONAF冷却') });
        if(!h3){
          GR('warm');
          SG.activePart(S,htX,tz,htL,htW,htH,bu,ibtN?150:kv);
          out.stops.push(['windings',[htX+htL*.55,htH*.529+.352,tz+htW*.5],htH*2.929,.153,.146],
            ['oil',[htX+htL+.389,htH*.52+.551,tz+htW*.5],htH*2.993,.477,.206]);
        }
        if (h3 < htN - 1) fireWall(S, htX - 1.7, htX + htL + 3.7, tz + htW + (htPitch - htW) / 2, htH + 2.2);
        S.box(htX + htL + 4, 0, tz + .2, htX + htL + 5.4, 1.8, tz + 1.4, op(C.lv, 'site', M.grille));
        tip(S, [htX + htL + 4, 0, tz + .2, htX + htL + 5.4, 1.8, tz + 1.4], T('Neutral earthing resistor (NGR) — limits 20 kV earth-fault current', '中性点接地电阻（NGR）— 限制20 kV接地故障电流'));
        var tk2 = txTakes[h3];
        if (tk2) {
          var yd=4.89,txZ=tk2.z,bx0=tk2.x+.422,lead=htX-2.432,bridge=htX-6-h3*.872;
          var ps=[[tk2.x,tk2.y,txZ],[bx0,tk2.y,txZ],[bx0,yd,txZ],[bridge,yd,txZ]];
          if(Math.abs(txZ-bu[1][2])>.017)ps.push([bridge,yd,bu[1][2]]);
          ps.push([lead,yd,bu[1][2]]);
          SG.gib(S,ps,.218,'site',!h3);
          var runs=ps.map(function(a){return [a[0],a[1]+.191,a[2]+.17];});
          for(var pi=0;pi<3;pi++){
            var zp=bu[pi][2],by=bu[pi][1];
            plinth(S,lead,zp,.78,.82);
            SG.pedestal(S,lead,zp,yd-.228,.279);
            S.cyl(lead,yd-.243,zp,.271,.526,op(SF6,'site',M.steel));
            if(pi!==1)S.cylH('z',Math.min(zp,bu[1][2]),Math.max(zp,bu[1][2]),lead,yd,.189,op(SF6,'site',M.steel));
            column(S,lead,yd+.28,zp,.159,by-yd-.28,COMP);
            var jumper=EQ.wire(S,[lead,by,zp],bu[pi],.38,{k:'sub',r:.027});
            if(pi===1)S.flow(gP,runs.concat([[lead-.21,yd+.36,zp],[lead-.174,by-.09,zp]],jumper),.074,FC.hv,{L:'site',k:'sub'});
            var low=bu[pi+3],term=[htX+htL+3.29,low[1],low[2]];
            EQ.wire(S,low,term,.397,{k:'sub',r:.025});
            S.pipe([term,[term[0],.114,term[2]]],.043,op(C.wire,'site',M.steel));
            column(S,term[0],term[1]-1.129,term[2],.116,1.133,COMP);
            SG.pedestal(S,term[0],term[2],term[1]-1.135,.205);
          }
        }
        out.txs.push([htX + htL / 2, htH + .6, tz + htW / 2, false, bu[4]]);
        if (!h3) { stopT = [htX + htL / 2, 2.5, tz + htW / 2]; S.tag(gP, [htX + htL / 2, htH + 3.4, tz + htW / 2], T((ibtN ? 150 : kv) + ' kV IN → 20 kV OUT', (ibtN ? 150 : kv) + ' kV输入 → 20 kV输出')); }
      }
      out.hallKV = kv; out.gxa = gxa; out.gisL = gisL; out.sx0 = sx0; out.sz0 = sz0; out.sx1 = sx1; out.sz1 = sz1;
      S.tag(gP, [gxa + hW / 2, hH + 1.5, hz0 + gisL / 2], oneHalf ? T('GIS ' + kv + ' kV: ' + diam + ' breaker-and-a-half diameters between bus A and bus B', 'GIS ' + kv + ' kV：A、B母线间' + diam + '个一个半断路器串') : T('GIS ' + kv + ' kV: ' + (dbl ? 'double busbar' : 'single busbar') + ', ' + nPos + ' bays', 'GIS ' + kv + ' kV：' + (dbl ? '双母线' : '单母线') + '，' + nPos + '个间隔'));
      /* control building: relay & control, AC/DC, batteries, telecom, 20 kV station service */
      var cbx = gxa, h1 = 4.2, cbH = cbStorey * h1;
      var control=shell(S, cbx, cbz, cbx + cbL, cbz + cbW, cbH, {entry:'relay',k: 'sub', tip: T('Control building — relay & control room, AC/DC room, batteries, telecom room' + (big ? ', 20 kV room' : ''), '控制楼 — 继电保护及控制室、交直流室、蓄电池、通信室' + (big ? '、20 kV室' : '')) });
      for (var wz = cbx + 2; wz + 2.4 < cbx + cbL; wz += 3.6) for (var st = 0; st < cbStorey; st++) S.box(wz, st * h1 + 1.2, cbz + cbW + .02, wz + 2.2, st * h1 + 2.8, cbz + cbW + .12, op(C.glass, control.sides.S, M.glass));
      var yR = cbStorey > 1 ? h1 : 0;
      if (cbStorey > 1) { S.box(cbx + .25, h1 - .25, cbz + .25, cbx + cbL - .25, h1, cbz + cbW - .25, op(C.slab, 'int', M.conc, 'sub', { a: .45 })); }
      var part2 = function (x) { S.box(x - .1, yR, cbz + .25, x + .1, yR + 3.4, cbz + cbW - .25, op(C.partW, 'int', M.wall, 'sub', { a: .5 })); };
      var rx1 = cbx + cbL * .5, rx2 = cbx + cbL * .72, rx3 = cbx + cbL * .86; part2(rx1); part2(rx2); part2(rx3);
      var rows = big ? 3 : 2, perRow = Math.max(4, Math.floor((rx1 - cbx - 2.5) / .8));
      GR('mon'); GR('txlv');
      var relayV=SG.relayRoom(S,cbx,yR,cbz,rx1-cbx,cbW,rows,perRow),q2;
      tip(S, [cbx, yR, cbz, rx1, yR + 3.4, cbz + cbW], T('Relay & control room — protection panels per bay (line differential, distance, breaker failure, busbar, transformer), bay controllers, operator HMI', '继电保护及控制室 — 各间隔保护屏（线路差动、距离、失灵、母线、主变）、间隔控制器、操作员人机界面'), 'int');
      for (q2 = 0; q2 < 4; q2++) S.box(rx1 + .6 + (q2 % 2) * 1.6, yR + .12, cbz + 1.2 + Math.floor(q2 / 2) * 3, rx1 + 1.4 + (q2 % 2) * 1.6, yR + 2.1, cbz + 2.8 + Math.floor(q2 / 2) * 3, op(C.lv, 'int', 0, 'sub', { me: M.cubicle }));
      S.box(rx1 + .6, yR + .12, cbz + cbW - 3.4, rx2 - .6, yR + 1.6, cbz + cbW - 1.2, op(C.batt, 'int', M.batt));
      tip(S, [rx1, yR, cbz, rx2, yR + 3.4, cbz + cbW], T('AC/DC room — 110 V and 48 V chargers and DC boards (A and B), 400/230 V boards, UPS; battery racks sized for the required autonomy', '交直流室 — 110 V及48 V充电机和直流屏（A、B）、400/230 V配电盘、UPS；按备用时间要求配置蓄电池组'), 'int');
      for (q2 = 0; q2 < Math.floor((rx3-rx2-.7)/.83); q2++) S.box(rx2 + .5 + q2 * .9, yR + .12, cbz + 1.5, rx2 + 1.1 + q2 * .9, yR + 2.1, cbz + 2.5, op(C.rack, 'int', M.rack));
      tip(S, [rx2, yR, cbz, rx3, yR + 3.4, cbz + cbW], T('Telecom room — fibre patch panel, SDH multiplexers, teleprotection, carrier terminals, routers to grid dispatch', '通信室 — 光纤配线架、SDH复用设备、远方保护装置、载波机、至电网调度路由器'), 'int');
      cubicles(S, rx3 + .5, .12, cbz + 1.5, Math.max(4, Math.floor((cbW - 3) / .8)), 1, 2.1, 1.1, 'sub', C.mv);
      tip(S, [rx3, 0, cbz, cbx + cbL, 3.4, cbz + cbW], T('20 kV station-service room — incomer, VT cubicle and breakers feeding the station transformers', '20 kV站用电室 — 进线柜、PT柜及向站用变供电的断路器'), 'int');
      var fibre=[[cbx+4,yR+2.6,cbz+cbW/2],[cbx+4,yR+.232,cbz+cbW/2],[cbx+4,.13,cbz-.87],[gxa+1.26,.13,cbz-.87],[gxa+1.26,.153,hz0+gisL-1.85],[gxa+1.26,.165,hz0+5.14]];
      S.pipe(fibre,.045,op(C.cable,'site',M.steel));
      S.flow(GR('mon'),fibre,.067,FC.sig,{L:'site',k:'sub'});
      SG.trench(S,fibre[3],fibre[4],.419,'mon');
      /* station service, standby diesel, pump house and water tank, guard post, hazardous-waste store, lighting, CCTV */
      var ax = cbx + cbL + 6, az = cbz + 1;
      smallTx(S, ax, az, T('Station transformer 1 — 20/0.4 kV for the substation auxiliaries', '1号站用变 — 20/0.4 kV站用电'));
      smallTx(S, ax, az + 4.5, T('Station transformer 2 — the second independent auxiliary supply', '2号站用变 — 第二路独立站用电源'));
      smallHouse(S, ax + 5.5, az, 7, 6, 3.6, rgb('#E6E1D3'), T('Diesel generator house — backs the essential 400/230 V section through a transfer switch', '柴油发电机房 — 经切换开关为400/230 V重要负荷段备用'));
      EQ.genset(S, ax + 7.65, az + .498, ax + 10.25, az + 5.513, 2.2, {});
      SG.auxiliaries(S,ax,az,rx3+1.14,rx1+2.546,yR);
      SG.earthGrid(S,sx0,sz0,sx1,sz1);
      var px0 = sx0 + 10, pz0 = cbz;
      S.cyl(px0 + 5, 0, pz0 + 5, 4.2, 5.4, op(TANKW, 'site', M.tank, 'sub', { seg: 24 }));
      tip(S, [px0 + .8, 0, pz0 + .8, px0 + 9.2, 5.4, pz0 + 9.2], T('Water tank — fire-fighting and service water', '水池 — 消防及生活用水'));
      smallHouse(S, px0 + 11, pz0 + 1, 6, 5, 3.4, rgb('#E8E2D6'), T('Pump house — fire and service water pumps', '水泵房 — 消防及生活水泵'));
      smallHouse(S, sx0 + 4, sz1 - 18, 5, 4, 3, WASTE, T('Hazardous-waste store — used oil, batteries and SF6 cylinders kept until licensed disposal', '危废库 — 废油、废电池及SF6气瓶在合规处置前存放'));
      smallHouse(S, sx1 - 10, sz1 - 16, 4, 4, 3, C.guard, T('Guard post — gate control and visitor log', '门卫室 — 大门管理及访客登记'));
      for (var lp = sx0 + 12; lp < sx1 - 6; lp += 34) { pole(S, lp, sz0 + 2.5, 10, true); pole(S, lp, sz1 - 2.5, 10, true); }
      [[sx0 + 2, sz0 + 2], [sx1 - 2, sz0 + 2], [sx0 + 2, sz1 - 2], [sx1 - 2, sz1 - 2]].forEach(function (q) { pole(S, q[0], q[1], 6, false); });
      if (!ehv) [[sx0 + 4, sz0 + 4], [sx1 - 4, sz0 + 4], [sx0 + 4, zEq], [sx1 - 4, zEq]].forEach(function (q) { S.cyl(q[0], 0, q[1], .22, gH + 9, op(C.steel, 'site', M.steel, 'sub', { seg: 8 })); S.cone(q[0], gH + 9, q[1], .12, 2.4, op(C.steel, 'site', 0)); });
      tip(S, [sx0, 0, sz1 - 4, sx0 + 12, 3, sz1], T('Earthing grid — buried copper mesh with rods and test pits is illustrative. Verify touch and step potentials using site soil and fault data.', '接地网 — 埋地铜网及接地极、测试井，仅为示意。须按土壤和故障数据校核跨步及接触电压。'));
      mvx0 = sx0 + 2; mvz0 = sz1 + 6;
      /* camera stops */
      var zl0 = out.lines[0] ? out.lines[0].z : lineZ0 + bayG / 2;
      if(kv===230){
        out.stops.push(['grid',[gxa-4,1.76,zl0],22,-.68,.42],
          ['cableBay',[gxa-4.676,1.707,zl0],10.712,-1.207,.294]);
      }else{
      out.stops.push(['grid',[xg+5,gH*.387,zl0],Math.max(35,gH*2.36),-.96,.31]);
      out.stops.push(['linegear',[(xC+xB)*.5,sup+K.cvt*.46,zl0],ehv?28:18,-.395,.233]);
      out.stops.push(['terminal',[xg-2.71,gH-1.26,zl0],ehv?15:10,-.864,.184]);
      }
      // Near the personnel door, looking down the maintenance aisle into the enclosed bay.
      out.stops.push(['gisHall',[xb-.61,oneHalf?3.87:2.9,hz0+(oneHalf?10.65:7.5)],oneHalf?11.52:8.22,oneHalf?2.85:2.421,oneHalf?.51:.194,66]);
      out.stops.push(['gis',[xb,2.46,hz0+6.18],oneHalf?7.46:5.75,-2.55,oneHalf?.66:.251,64]);
      out.stops.push(['drive',[oneHalf?xb:xb-2.414,1.435,hz0+(oneHalf?6:5)],oneHalf?(kv===500?2.6:2.21):Math.min(2.45,pitch-.54),.158,.118,68]);
      if(oneHalf)out.stops.push(['diameter',[xb,2.54,hz0+6],Math.min(hH-3.65,11.4),.012,1.21,62]);
      if (stopI) out.stops.push(['interbus', stopI, 34, 2.272, .492]);
      if (stopT) out.stops.push(['primary', stopT, 23.6, 2.306, .418]);
      if (stopB || stopT) out.stops.push(['bund', stopB || [stopT[0], 1.5, stopT[2] + htPitch / 2], 18, .9, .5]);
      out.stops.push(['relay'].concat(relayV));
      out.stops.push(['auxiliary', [ax+3.98,1.766,az+3.2],20.335,.293,.411]);
      out.stops.push(['earthing', [sx0 + 30, 0, sz1 - 20], 70, .55, .58]);
    }
    /* customer MV switchroom: section A and section B facing each other across the aisle, cable trench below */
    var distribution=shell(S, mvx0, mvz0, mvx0 + mvW, mvz0 + mvL, 5, {entry:'mv',kv:20,k: 'mvsg', t: C.subR, tip: T('Customer 20 kV switchroom — sections A | B, incomers, bus couplers and feeders to every building', '用户20 kV开关室 — A|B段、进线、母联及至各楼栋馈线') });
    louvres(S, mvx0 + mvW + .02, mvz0, mvz0 + mvL, 2.4, 4.2, 1, 'mvsg',distribution.sides.E);
    var nCub = Math.max(5, Math.floor((mvL - 2) / .8));
    cubicles(S, mvx0 + 1, .12, mvz0 + 1, nCub, 1, 2.3, 1.6, 'mvsg'); cubicles(S, mvx0 + mvW - 2.6, .12, mvz0 + 1, nCub, -1, 2.3, 1.6, 'mvsg');
    S.grow(mvx0,0,mvz0,mvx0+mvW,5,mvz0+mvL);
    SG.hall(S,mvx0,mvz0,mvW,mvL,5,true,'mvsg',distribution);
    SG.customer(S,mvx0,mvz0,nCub);
    S.box(mvx0+3,.02,mvz0+.6,mvx0+mvW-3,.14,mvz0+mvL-.6,{c:rgb('#5A6070'),L:'int',k:'mvsg',m:M.grille,s:1,fg:NOEDGE});
    S.anchor('mvsg', [mvx0 + mvW / 2, 5, mvz0 + mvL / 2], 0, 'site', 3);
    S.tag(gMV, [mvx0 + mvW / 2, 6, mvz0 + mvL / 2], T('MV switchroom: 20 kV sections A | B', '中压开关室：20 kV A|B段'));
    if(gis)out.txs.forEach(function(q,i){
      var a=q[4],x=a[0]+4.09,z=a[2],u=mvx0+2.26,v=mvz0+1.39,off=.49*i;
      var path=EQ.wire(S,a,[x,a[1],z],.397,{k:'sub',r:.025}).concat([[x+.107,a[1]-1.15,z],[x+.107,.136,z],[x+.107,.136,mvz0-2-off],[u,.136,mvz0-2-off],[u,.136,v],[u,2.494,v]]);
      S.flow(gMV,path,.064,FC.mv,{L:'site',k:'cable'});
      SG.trench(S,[x+.107,0,z],[x+.107,0,mvz0-2-off],.587);
      SG.trench(S,[x+.107,0,mvz0-2-off],[u,0,mvz0-2-off],.587);
    });
    /* buried 20 kV routes from the switchroom to every transformer yard */
    X.cableTo.forEach(function (q, ix) {
      var sx = mvx0 + mvW, sz = mvz0 + 1.4 + (1+ix%(nCub-1))*.8, ex = q[0], ez = q[1];
      S.box(sx, 0, sz - .45, ex + .45, .06, sz + .45, { c: C.pave, L: 'site', k: 'cable', m: M.pave, pick: 1, s: 1, fg: NOEDGE });
      S.box(ex - .45, 0, Math.min(sz, ez), ex + .45, .06, Math.max(sz, ez), { c: C.pave, L: 'site', k: 'cable', m: M.pave, pick: 1, s: 1, fg: NOEDGE });
      var route=[[mvx0+8.74,2.495,sz],[mvx0+8.74,.154,sz],[sx,.132,sz],[ex,.132,sz],[ex,.132,ez]];
      SG.trench(S,route[2],route[3]);SG.trench(S,route[3],route[4]);
      S.flow(gMV,route,.079,FC.mv,{L:'site',k:'cable'});
      S.tag(gMV, [ex, 1.4, ez - 1], T('20 kV in → building ' + (ix + 1) + ' transformers', '20 kV进 → ' + (ix + 1) + '号楼变压器'));
      if (!ix) { S.anchor('cable', [(sx + ex) / 2, .1, sz], 0, 'site', 0); S.tag(gMV, [sx + 3, 1.4, sz], T('20 kV feeders out', '20 kV馈线出')); }
    });
    /* BESS: battery containers, power conversion skids, connection to the MV switchroom */
    var bzz0 = mvz0 + mvL + 4;
    if (el.bess && el.bess.containers) {
      var gB = GR('bess'), bp = [];
      for (i = 0; i < el.bess.containers; i++) { var bxx = mvx0 - 4 + (i % 3) * 13.4, bzz = bzz0 + Math.floor(i / 3) * 6.4; EQ.bess(S, bxx, bzz, {}); S.box(bxx, 0, bzz + 2.9, bxx + 3, 2.2, bzz + 4.4, { c: C.lv, k: 'bess', mz: M.grille, pick: 1 }); bp.push([bxx + 1.5, 1.2, bzz + 3.6]); }
      out.pcs=[bp[0][0],1.435,bzz0+4.4];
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
    if(!sub.gis){SG.overhead20(X);return true;}
    if(kv===230)return true;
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
          if(p===1){
            S.flow(gP,flowPts.concat(L2.jumpers[p]),.111,FC.hv,{L:'site',k:'sub'});
            if(L2.legs&&L2.legs[p])S.flow(gP,L2.legs[p],.088,FC.hv,{L:'site',k:'sub'});
          }
        }
      });
      for (var e = 0; e < 2; e++) EQ.wire(S, [xs[2], th + .2, zt + (e ? 1.2 : -1.2)], [xs[1], th + .2, zt + (e ? 1.2 : -1.2)], th * .07, { k: 'sub', r: .03 }), EQ.wire(S, [xs[1], th + .2, zt + (e ? 1.2 : -1.2)], [xs[0], th + .2, zt + (e ? 1.2 : -1.2)], th * .07, { k: 'sub', r: .03 }), EQ.wire(S, [xs[0], th + .2, zt + (e ? 1.2 : -1.2)], [sub.gantry[0], K.gantry + 3.2, la.z + (e ? K.ph : -K.ph)], 1.5, { k: 'sub', r: .03 });
    }
    S.tag(gP, [sub.sx0 - 124, th + 4, lines[0].z], T((kv===230?'':'PLN ') + kv + ' kV overhead lines — power in (' + (nb > 2 ? 'quad' : nb > 1 ? 'twin' : 'single') + ' conductors, fibre in the earth wire)', (kv===230?'':'PLN ') + kv + ' kV架空线 — 电力输入（' + (nb > 2 ? '四分裂' : nb > 1 ? '双分裂' : '单') + '导线，地线内含光纤）'));
    return true;
  }
  g.DC3DSub = { build: build, incoming: incoming };
})(window);
