/* Project Technology Simulation — 3D model of the facility (site v3.5, 2026-12).
   Host of the 3D view on the five slides: builds the campus of the design basis (sim3d-site.js) from the layout plan
   (layout.js), draws it with the WebGL 2 renderer (sim3d-gl.js), and runs every process of the slide in 3D: power from PLN to
   the racks, the outage sequence (batteries, generators, transfer, recharge, diesel, return), chilled and condenser water,
   facility water and the liquid technology loop, air streams through the halls, plumes and exhaust, fibre, the visitor's way
   through the security layers, aspirating detection, smoke, clean agent, sprinklers, fire water and monitoring signals.
   Each slide is a lens on the same model: its systems keep their colours, the rest is greyed; a process step lights its
   flows and equipment and moves the camera there. Hover shows values, click opens the panel. The layout badge compares the
   design's buildings and storeys with the layout study and can preview the recommended layout before it is applied.
   Rendering stops while the slide is hidden, scrolled away or covered by a panel.
   Public API: window.DC3D = { ok, attach, motion, flow, kick, preview, icon, state }. */
(function (g) {
  'use strict';
  var TC = g.TC, GL3 = g.DC3DGL, GE = g.DC3DGeo, SITE = g.DC3DSite, LY = g.DCLayout;
  if (!TC || !TC.lib || !GL3 || !GE || !SITE || !LY) return;
  var L = TC.lib, t = L.t, F = L.F, te = L.te, esc = L.e;
  var PI = Math.PI, TAU = 2 * PI, mm = GL3.m, KIND = GE.KIND, KI = GE.KI, LMODE = GE.LM, NK = GL3.NK, NG = GL3.NG;
  function cl(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function h1(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* ================================================================ lenses: object kinds → panels of each slide */
  var CONTEXT = { site: 1, road: 1, tree: 1, car: 1, people: 1, lamp: 1 };
  var LENS = {
    DC: { sub: 'grid', cable: 'grid', mvsg: 'mvsg', tx: 'tx', lv: 'lv', gen: 'gen', ldb: 'gen', fuel: 'fuel', bess: 'PWR/bess', ups: 'ups', batt: 'ups', busway: 'hall', earth: 'bldg', pdu: 'hall',
      rack: 'hall', gpurack: 'hall', aisle: 'hall', hallfloor: 'hall', crah: '@air', cdu: 'cdu', manifold: 'cdu', tcs: 'cdu',
      tower: 'tower', makeup: 'tower', wtreat: 'tower', chiller: 'chiller', phe: 'chiller', pump: 'chwp', cwp: 'chwp', pipes: 'chwp', tes: 'tes', dry: 'dry',
      mmr: 'mmr', fibre: 'mmr', fence: 'secsite', gate: 'secsite', cctv: 'secsite', mantrap: 'secsite', access: 'secsite', noc: 'monzone', fire: 'firezone', agent: 'firezone', vesda: 'firezone', sprk: 'firezone',
      bldg: 'bldg', core: 'bldg', slab: 'bldg', office: 'ops', mda: 'mmr', fap: 'firezone', hydrant: 'firezone', rackdoor: 'hall', rackopen: 'hall' },
    PWR: { sub: 'grid', cable: 'cable', mvsg: 'mvsg', tx: 'tx', lv: 'lv', gen: 'gen', fuel: 'fuelsys', ldb: 'ldb', bess: 'bess', ups: 'ups', batt: 'battu', busway: 'bwy', pdu: 'rpdu', rack: 'rpdu', gpurack: 'rpdu', earth: 'earth', noc: 'epms' },
    CHW: { tower: 'tower', cwp: 'cwp', chiller: 'chiller', phe: 'phe', tes: 'tes', pump: 'chwp', pipes: 'pipes', crah: 'crah', aisle: 'aisle', rack: 'air', makeup: 'makeup', wtreat: 'wtreat', noc: 'bms' },
    DLC: { gpurack: 'airack', rackdoor: 'airack', rackopen: 'airack', manifold: 'manifold', tcs: 'manifold', cdu: 'cdu', busway: 'aipow', ups: 'aipow', bess: 'bess', pump: 'fws', pipes: 'fws', dry: 'dry', chiller: 'trim', crah: 'resair', hallfloor: 'floor' },
    FSM: { fence: 'fence', gate: 'gate', mantrap: 'mantrap', access: 'access', cctv: 'cctv', noc: 'noc', fire: 'firepump', hydrant: 'firepump', agent: 'agent', vesda: 'vesda', sprk: 'preact', fap: 'fap', batt: 'liion', hallfloor: 'access' }
  };
  var FOCUS = { PWR: ['sub', 'mvsg', 'tx', 'gen', 'fuel', 'bess', 'ups'], CHW: ['tower', 'chiller', 'tes', 'pump', 'crah'], DLC: ['gpurack', 'cdu', 'dry', 'manifold'] };
  var SYS = { p: '#E39B1B', c: '#0EA5C6', i: '#3F3CBB', s: '#E5534B', o: '#5D6280' };
  var SYS_OF = { sub: 'p', cable: 'p', mvsg: 'p', tx: 'p', lv: 'p', gen: 'p', fuel: 'p', ldb: 'p', bess: 'p', ups: 'p', batt: 'p', busway: 'p', earth: 'p', pdu: 'p',
    rack: 'i', gpurack: 'i', aisle: 'i', hallfloor: 'i', mmr: 'i', fibre: 'i', crah: 'c', cdu: 'c', manifold: 'c', tcs: 'c', tower: 'c', chiller: 'c', pump: 'c', cwp: 'c', tes: 'c', dry: 'c', pipes: 'c', makeup: 'c', wtreat: 'c', phe: 'c',
    fence: 's', gate: 's', cctv: 's', mantrap: 's', access: 's', noc: 's', fire: 's', agent: 's', vesda: 's', sprk: 's', fap: 's', hydrant: 's', mda: 'i', rackdoor: 'i', rackopen: 'i' };
  var NAME = { sub: ['Utility intake', '电网接入'], cable: ['Cable routes', '电缆路由'], mvsg: ['MV switchgear', '中压开关柜'], tx: ['Transformers', '变压器'], lv: ['LV switchboards + ATS', '低压配电柜+ATS'],
    gen: ['Generators', '发电机'], fuel: ['Fuel tanks', '储油罐'], ldb: ['Load-bank connection', '负载箱接口'], bess: ['BESS', '储能系统'], ups: ['UPS', 'UPS'], batt: ['Batteries', '电池'], busway: ['Busway A + B', 'A+B母线'], pdu: ['Rack power', '机柜配电'],
    earth: ['Lightning protection', '防雷接闪'], rack: ['IT racks', 'IT机柜'], gpurack: ['High-density / AI racks', '高密度/AI机柜'], aisle: ['Contained hot aisles', '封闭热通道'], crah: ['Air-side cooling units', '空气侧末端'],
    cdu: ['CDUs', 'CDU'], manifold: ['Liquid manifolds', '液冷歧管'], tcs: ['Technology cooling loop', '技术冷却回路'], tower: ['Cooling towers', '冷却塔'], chiller: ['Chillers', '冷水机组'], pump: ['Chilled-water pumps', '冷冻水泵'], cwp: ['Condenser-water pumps', '冷却水泵'],
    tes: ['Thermal storage tank', '蓄冷罐'], dry: ['Dry coolers', '干冷器'], pipes: ['Water headers & risers', '水管干管与立管'], makeup: ['Make-up water tanks', '补水箱'], wtreat: ['Water treatment', '水处理'], phe: ['Plate heat exchangers', '板式换热器'],
    mmr: ['Meet-me rooms & fibre entry', '接入间与光纤入口'], fibre: ['Fibre trays', '光纤桥架'], fence: ['Perimeter fence', '周界围栏'], gate: ['Gatehouse & barriers', '门卫室与道闸'], cctv: ['CCTV cameras', '视频监控'], mantrap: ['Entrance mantrap', '入口防尾随门'], access: ['Access control', '门禁'],
    noc: ['NOC', '运营中心'], fire: ['Fire pumps & water tanks', '消防泵与水池'], agent: ['Clean-agent cylinders', '洁净气体钢瓶'], vesda: ['Aspirating smoke detection', '吸气式烟雾探测'], sprk: ['Pre-action sprinklers', '预作用喷淋'],
    bldg: ['Data center building', '数据中心建筑'], core: ['Stair & lift cores', '楼梯电梯核心筒'], slab: ['Floor slab', '楼板'], hallfloor: ['Data hall', '数据机房'], office: ['Office, lobby & NOC', '办公、大堂与NOC'],
    mda: ['Main distribution area (core network)', '主配线区MDA（核心网络）'], fap: ['Fire alarm control panel', '火灾报警控制器'], hydrant: ['Hydrants & fire-brigade inlets', '消火栓与消防接合器'], rackdoor: ['Rack (open it to look inside)', '机柜（可打开查看内部）'], rackopen: ['Open rack: servers, switches, power shelves', '打开的机柜：服务器、交换机、电源架'] };
  var UNIT = { gen: ['generators', '台发电机'], tx: ['transformers', '台变压器'], rack: ['racks', '个机柜'], gpurack: ['high-density racks', '个高密度机柜'], tower: ['tower cells', '格冷却塔'], dry: ['dry coolers', '台干冷器'],
    chiller: ['chillers', '台冷机'], crah: ['units', '台'], cdu: ['CDUs', '台CDU'], ups: ['UPS modules', '台UPS'], batt: ['battery cabinet groups', '组电池柜'], lv: ['LV line-ups', '组低压柜'], fuel: ['tanks', '个储罐'],
    bess: ['containers', '个集装箱'], pump: ['pumps', '台水泵'], cwp: ['pumps', '台水泵'], cctv: ['camera poles', '根摄像机杆'], aisle: ['contained aisles', '条封闭通道'], hallfloor: ['data halls', '个数据机房'], hydrant: ['hydrants', '个消火栓'] };
  var LABEL_ORDER = ['sub', 'mvsg', 'tx', 'gen', 'fuel', 'bess', 'lv', 'ups', 'gpurack', 'rack', 'hallfloor', 'crah', 'cdu', 'tower', 'dry', 'chiller', 'pump', 'cwp', 'tes',
    'mmr', 'mda', 'fence', 'gate', 'cctv', 'mantrap', 'noc', 'fap', 'fire', 'hydrant', 'agent', 'vesda', 'bldg', 'office', 'ldb', 'batt', 'aisle', 'busway', 'manifold', 'phe', 'pipes', 'makeup', 'wtreat', 'earth', 'cable', 'core', 'access', 'sprk'];

  /* ================================================================ state */
  var CV = null, RD = null, HOST = null, OK = null, SCN = null, SIG = '', DSIG = '', STUDY = null, PREV = null, PLAN = null;
  var FOV = 30 * PI / 180, AR = 1860 / 840, CAM = { t: [0, 0, 0], d: 200, yaw: .62, pit: .56 }, GOAL = null, HOMEV = null, DMIN = .26, DMAX = 5000;
  var PANEL_OPEN=false;
  var MODE = 2, MODE_SET = false, EXP = 0, EXP_T = 0, EXP_FULL = 10, TIME = 0, FLOWS = true;
  var CARD = 'DC', CTX = null, AIRK = 'crah', PIDS = {}, HOTS = {}, CHG = {}, UNITNO = {}, FLOWK = null, STEP = null, HOVER = null;
  var ST4 = new Float32Array(NK * 4), GST = new Float32Array(NG * 4), LIT = null, LITD = {};
  var SUN = mm.norm([-.64,.82,.47]), SHV = null, SHOT = 0;
  var PMAX = 24000, PAB = new ArrayBuffer(PMAX * 20), PF = new Float32Array(PAB), PU = new Uint8Array(PAB);
  var SW3 = 1860, SH3 = 840, SCALE = 0, LBL = true, ROT = false, ON = false, INVIEW = true, STILL = false, LITE = false, ACTIVE = false;
  var RUN = false, LASTT = 0, LASTDRAW = 0, DIRTY = true, LABS = [], LAB_SIG = '', MSG_T = null, GON = 0;
  var TOUCHY = !!(g.matchMedia && g.matchMedia('(pointer: coarse)').matches);
  var IC = {
    reset: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/></svg>',
    plan: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/></svg>',
    zin: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>', zout: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
    cube: '<svg viewBox="0 0 24 24"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
    lay: '<svg viewBox="0 0 24 24"><path d="M3 20h18M5 20V9l5-3v14M10 20V4l9 4v12"/><path d="M13 10h3M13 13h3M13 16h3"/></svg>'
  };

  /* ================================================================ renderer and camera */
  function ok() {
    if (OK !== null) return OK;
    try {
      CV = document.createElement('canvas'); CV.className = 'tc3-cv'; CV.tabIndex = 0;
      RD = GL3.create(CV); OK = !!RD;
      if (RD) { regActors(); }
      if (RD) RD.onRestore = function () { SHV = null; regActors(); kick(); };
    } catch (er) { console.error(er); OK = false; }
    return OK;
  }
  function eye(cm) { var cp = Math.cos(cm.pit); return [cm.t[0] + cm.d * cp * Math.sin(cm.yaw), cm.t[1] + cm.d * Math.sin(cm.pit), cm.t[2] + cm.d * cp * Math.cos(cm.yaw)]; }
  function matVP(cm) {
    var e = eye(cm), V = mm.lookAt(e, cm.t, [0, 1, 0]), n = Math.max(cm.d<2?.025:.145, cm.d * .015), fa = cm.d * 9 + 3000;
    if((TOUR==='windings'||TOUR==='oil')&&cm.d<17)n=Math.max(n,cm.d-3.279);
    if(TOUR==='exchange' && cm.d<5.8)n=Math.max(n,cm.d-1.37);
    if(RACKOPEN&&SHELF==='back'&&cm.d<2.5)n=Math.max(n,cm.d-.6);
    return mm.mul4(mm.persp(cm.fov||FOV, AR, n, fa), V);
  }
  function fitView(b, yaw, pit, pad) {
    var cm = { t: [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2 * .6, (b[2] + b[5]) / 2], d: Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) * 1.3 + 6, yaw: yaw, pit: pit };
    for (var it = 0; it < 9; it++) {
      var VP = matVP(cm), x0 = 9, x1 = -9, y0 = 9, y1 = -9, behind = false;
      for (var q = 0; q < 8; q++) {
        var v = mm.xf(VP, [q & 1 ? b[3] : b[0], q & 2 ? b[4] : b[1], q & 4 ? b[5] : b[2]]); if (v[3] <= .01) { behind = true; break; }
        var nx = v[0] / v[3], ny = v[1] / v[3]; if (nx < x0) x0 = nx; if (nx > x1) x1 = nx; if (ny < y0) y0 = ny; if (ny > y1) y1 = ny;
      }
      if (behind) { cm.d = cl(cm.d * 2, DMIN, DMAX); continue; }
      var hh = cm.d * Math.tan(FOV / 2), hw = hh * AR, cy = Math.cos(cm.yaw), sy = Math.sin(cm.yaw), mx = (x0 + x1) / 2 * hw, my = (y0 + y1) / 2 * hh / Math.max(.35, Math.sin(cm.pit));
      cm.t = [cm.t[0] + cy * mx - sy * my, cm.t[1], cm.t[2] - sy * mx - cy * my];
      cm.d = cl(cm.d * Math.max(.3, Math.max(x1 - x0, y1 - y0) / 2 / (pad || .9)), DMIN, DMAX);
    }
    return cm;
  }
  function clampCam() { CAM.d = cl(CAM.d, DMIN, DMAX); CAM.pit = cl(CAM.pit, .05, 1.53); if (SCN) { var f = SCN.meta.fence, m = 80; CAM.t[0] = cl(CAM.t[0], f[0] - m, f[3] + m); CAM.t[2] = cl(CAM.t[2], f[2] - m, f[5] + m); CAM.t[1] = cl(CAM.t[1], 0, 90); } }
  function boxOf(list) { var b = null; list.forEach(function (x) { if (!b) b = x.slice(); else { b[0] = Math.min(b[0], x[0]); b[1] = Math.min(b[1], x[1]); b[2] = Math.min(b[2], x[2]); b[3] = Math.max(b[3], x[3]); b[4] = Math.max(b[4], x[4]); b[5] = Math.max(b[5], x[5]); } }); return b; }
  var SLABEL=true, NIGHT=0, NIGHT_T=0, PLAY=null, MENU=false;
  var LAYERS=g.DCFlowLayers.create();
  // Optional isolation on the Rack coolant layer. Only heat crosses the plate pack.
  var FIRE='normal';
  function fireZone(){return SCN&&SCN.fire&&SCN.fire.levels[BUILD+'-'+LEVEL];}
  function fireStep(keys){
    if(!keys||!SCN||!SCN.fire)return '';
    var has=function(k){return keys.indexOf(k)>=0;};
    if(has('f5'))return has('agent')?'gas':'trip';
    if(has('fMcp'))return 'manual';
    if(has('fYard'))return 'hydrant';
    if(has('fHose'))return 'hose';
    if(has('fWarn'))return 'warn';
    if(has('f1')||has('f2'))return 'alert';
    if(has('f3')||has('f4'))return 'panel';
    return '';
  }
  function fireRoute(mode){
    if(mode==='panel')return ['fireRoom','zoneMap'];
    var route=g.DC3DFire.describe(mode||FIRE,fireZone()).route.slice(),room=route.indexOf('fireRoom');
    if(room<0)route.push('fireRoom','zoneMap');else route.splice(room+1,0,'zoneMap');
    return route.filter(function(id){
      return SCN.meta.stops.some(function(q){return q.id===id&&(q.mod<0||q.mod===BUILD)&&(q.f<0||q.f===LEVEL);});
    });
  }
  function fireUI(pane){
    var zone=fireZone(),mod=g.DC3DFire,opts=mod.options(zone);
    if(opts.indexOf(FIRE)<0)FIRE='normal';
    var step=fireStep(FLOWK),mode=step||FIRE,drill=mod.describe(mode,zone),labels={
      zoneMap:['Zone map','分区图'],heads:['Heads','喷头'],sample:['ASD','吸气'],fireRoom:['Control room','消防控制室'],callPoint:['Call point','手报'],
      yardHydrant:['Hydrant','消火栓'],ringMain:['Main','环网'],pump:['Pumps','水泵'],valve:['Valve','阀组'],
      hose:['Hose valve','消火栓阀'],bottles:['Cylinders','钢瓶'],nozzle:['Nozzle','喷嘴'],gasPanel:['Release panel','灭火控制器']
    };
    var note=step==='panel'?['Alarm status reaches the fire control room.','火警状态送至消防控制室。']:drill.note;
    var sel='<select data-fire aria-label="'+te(['Fire protection example','消防示例'])+'">'+
      (mode==='panel'?'<option value="panel" selected disabled>'+te(['Panel status','控制器状态'])+'</option>':'')+
      opts.map(function(id){return '<option value="'+id+'"'+(id===mode?' selected':'')+'>'+te(mod.describe(id,zone).label)+'</option>';}).join('')+'</select>';
    pane.innerHTML='<div class="tc3-circuit-f"><b>'+(mode==='hydrant'?te(['Yard','室外']):te(['Zone','分区'])+' B'+(BUILD+1)+' F'+(LEVEL+1))+'</b>'+sel+
      (mode!=='normal'?'<button type="button" data-fire-reset>'+te(['Reset','复位'])+'</button>':'')+'</div>'+
      '<p aria-live="polite">'+te(note)+'</p>'+
      '<div class="tc3-circuit-j">'+fireRoute(mode).map(function(id){
        return '<button type="button" data-jump="'+id+'" aria-pressed="'+(id===TOUR)+'">'+te(labels[id])+'</button>';
      }).join('')+'</div>';
  }
  function illuminateFire(mode){
    g.DC3DFire.describe(mode,fireZone()).groups.forEach(function(name){
      if(SCN.gid[name]!=null)LIT[SCN.gid[name]]=1;
    });
  }
  function fireDemo(id){
    stopPlay();TC.stopFlow();
    FIRE=g.DC3DFire.options(fireZone()).indexOf(id)>=0?id:'normal';
    if(TOUR!=='zoneMap'&&TOUR!=='annunciator'&&FIRE!=='normal'&&fireRoute().length)visit(fireRoute()[0]);
    FLOWK=null;LIT={};LAB_SIG=TAGSIG='';
    illuminateFire(FIRE);layerUI();kick();
    var s=HOST.querySelector('[data-fire]');if(s)s.focus({preventScroll:true});
  }

  var LOOP='both';
  function coolingRoute(){
    if(hasDoor())return ['chiller','pumps','manifold','hall'];
    if(LOOP==='fw')return ['drybank','waterPump','exchange'];
    if(LOOP==='tcs')return ['exchange','distribution','manifold'];
    return g.DCFlowLayers.byId.liquid.route;
  }
  function circuitUI(single){
    var pane=HOST.querySelector('.tc3-circuit');
    var fire=single&&single.id==='fire'&&!RACKOPEN&&!INSIDE&&!KPI&&!!SCN.fire;
    pane.classList.toggle('tc3-fire',!!fire);
    var on=fire||single&&single.id==='liquid'&&!INSIDE&&!KPI&&!RACKOPEN&&!hasDoor()&&SCN.gid.fw!=null;
    pane.hidden=!on;HOST.classList.toggle('with-circuit',!!on);
    if(fire){fireUI(pane);return;}
    if(!on){pane.innerHTML='';return;}
    function filter(id,name){
      return '<button type="button" data-loop="'+id+'" aria-pressed="'+(LOOP===id)+'">'+te(name)+'</button>';
    }
    function jump(id,name){
      if(!SCN.meta.stops.some(function(p){return p.id===id&&(p.mod<0||p.mod===BUILD)&&(p.f<0||p.f===LEVEL);}))return '';
      return '<button type="button" data-jump="'+id+'" aria-pressed="'+(TOUR===id)+'">'+te(name)+'</button>';
    }
    function path(color,v,name){
      return '<span><i style="--c:'+color+'"></i>'+v+'° '+te(name)+'</span>';
    }
    var warning=SCN.meta.coolingIssues&&SCN.meta.coolingIssues.length;
    var db=CTX&&CTX.R&&CTX.R.L&&+CTX.R.L.db;
    var note=warning?['Check equipment coverage before sizing.','选型前请检查设备覆盖范围。']:
      db>25&&LOOP!=='tcs'?['Example °C · Check trim cooling at '+db+' °C outdoors.','温度示例 °C · 室外'+db+' °C时应校核补冷。']:['Example °C · Only heat crosses the plates.','温度示例 °C · 两侧仅通过板片换热。'];
    pane.innerHTML='<div class="tc3-circuit-f">'+filter('both',['Both loops','双回路'])+filter('fw',['Facility water','设施水'])+filter('tcs',['Rack loop','机柜回路'])+'</div>'+
      (LOOP==='tcs'?'':'<div>'+path('#48b9f6',32,['to CDU','至CDU'])+path('#ffab56',42,['to dry cooler','至干冷器'])+'</div>')+
      (LOOP==='fw'?'':'<div>'+path('#2be2ce',35,['to racks','至机柜'])+path('#ff817f',45,['to CDU','至CDU'])+'</div>')+
      '<small>'+te(note)+'</small>'+
      '<div class="tc3-circuit-j">'+(LOOP==='tcs'?'':jump('drybank',['Coolers','干冷器'])+jump('waterPump',['Pump','水泵']))+jump('exchange',['CDU','CDU'])+
      (LOOP==='fw'?'':jump('distribution',['Headers','总管'])+jump('manifold',['Rack ports','机柜接口']))+'</div>';
  }
  function layerUI(){
    if(!HOST||!SCN)return;
    var list=LAYERS.list(), sel=LAYERS.selected(), single=sel.length===1?g.DCFlowLayers.byId[sel[0]]:null;
    var all=sel.length===list.length, off=!sel.length, custom=!single&&!all&&!off;
    var opt='<option value="all">'+te(['All flows','全部流程'])+'</option>'+
      list.map(function(l){return '<option value="'+l.id+'">'+te(l.label)+'</option>';}).join('')+
      (custom?'<option value="custom">'+te(['Custom','自定义'])+' · '+sel.length+'</option>':'')+
      '<option value="none">'+te(['Hide flows','隐藏流程'])+'</option>'+
      (g.DC3DKpi?'<option value="kpi">'+te(['KPI meters','KPI测点'])+'</option>':'');
    var dock=HOST.querySelector('.tc3-layers');
    dock.innerHTML=(g.DC3DInside?'<button type="button" data-in3a="menu" class="tc3-inbtn2">'+te(['How it works','运行原理'])+' ▾</button>':'')+'<button type="button" data-layer-act="menu" aria-expanded="'+MENU+'">'+te(['Combine','组合'])+'</button>'+
      '<button type="button" data-layer-act="play" aria-pressed="'+!!PLAY+'"'+(off?' disabled':'')+'>'+
      (PLAY?'Ⅱ '+te(['Pause','暂停']):'▶ '+te(['Follow','跟随']))+'</button>';
    if(!INSIDE){
      var pick='<select data-layer-preset aria-label="'+te(['Show process','显示流程'])+'">'+opt+'</select>';
      dock.insertAdjacentHTML('afterbegin',pick);
      dock.querySelector('select').value=KPI?'kpi':all?'all':off?'none':single?single.id:'custom';
      if(!RACKOPEN&&single&&['network','liquid','power','air','heat','control'].indexOf(single.id)>=0&&SCN.meta.rack){
        dock.insertAdjacentHTML('beforeend','<button type="button" data-rack-trace>'+te(single.id==='liquid'?(hasDoor()?['Rear coil','后门盘管']:['Inside rack','机柜内部']):['Rack','机柜'])+' →</button>');
      }
    }
    dock.style.setProperty('--mark',single?single.color:off?'#8f9fa9':'#89e4d2');
    /* site v4.3: the process chooser in plain sight. Click: only this process. Ctrl, ⌘ or Shift: add or remove it. */
    var proc=HOST.querySelector('.tc3-proc');
    if(proc)proc.innerHTML='<span class="tc3-proc-h">'+te(['Show process','显示流程'])+'</span>'+
      '<button type="button" data-proc="all" aria-pressed="'+(all&&!KPI)+'">'+te(['All','全部'])+'</button>'+
      list.map(function(l){return '<button type="button" data-proc="'+l.id+'" aria-pressed="'+(!all&&sel.indexOf(l.id)>=0)+'" style="--c:'+l.color+'" title="'+te(l.hint)+'"><i></i>'+te(l.label)+'</button>';}).join('')+
      '<button type="button" data-proc="none" aria-pressed="'+off+'">'+te(['Off','关闭'])+'</button>'+
      (g.DC3DKpi?'<button type="button" data-proc="kpi" class="tc3-kchip" aria-pressed="'+!!KPI+'" title="'+te(['Where the meters of ISO/IEC 30134 sit','ISO/IEC 30134各测点的位置'])+'"><i></i>'+te(['KPI meters','KPI测点'])+'</button>':'');
    var pane=HOST.querySelector('.tc3-layer-list');
    pane.hidden=!MENU;
    if(MENU){
      pane.innerHTML='<div class="tc3-layer-h"><b>'+te(['Process flows','流程图层'])+'</b>'+
        '<button type="button" data-layer-set="all">'+te(['All','全选'])+'</button>'+
        '<button type="button" data-layer-set="none">'+te(['None','清空'])+'</button>'+
        '<button type="button" data-layer-act="menu" aria-label="'+te(['Close','关闭'])+'">×</button></div>'+
        list.map(function(l){return '<div><label><input type="checkbox" data-layer="'+l.id+'"'+
          (sel.indexOf(l.id)>=0?' checked':'')+'><i style="background:'+l.color+'"></i>'+te(l.label)+'</label>'+
          '<button type="button" data-layer-set="'+l.id+'" aria-label="'+te(['Only '+l.label[0],'仅显示'+l.label[1]])+'">'+te(['Only','单独'])+'</button></div>';}).join('')+
        '<small>'+te(['Combine layers or choose Only. Standby circuits run during their demonstration steps.','勾选叠加显示，或选择单独显示。备用回路仅在相应演示步骤中运行。'])+'</small>';
    }
    var btn=HOST.querySelector('[data-t3="flow"]');
    if(btn){
      btn.classList.toggle('on',!off);
      btn.setAttribute('aria-expanded',String(MENU));
      btn.textContent=t(['Flows','流程'])+' · '+(all?t(['All','全选']):off?t(['Off','关闭']):sel.length)+' ▾';
    }
    HOST.classList.toggle('at-night',!!NIGHT_T);
    var hint=HOST.querySelector('.tc3-layer-hint');
    hint.textContent=single?t(single.id==='liquid'&&hasDoor()?['Water cools server exhaust at the rear door. See the coil inside the rack.','水在机柜后门冷却服务器排风。打开机柜查看盘管。']:single.hint):'';
    circuitUI(single);
    hint.style.borderColor=single?single.color:'transparent';
  }
  function showLayers(id,toggle){
    stopPlay();
    if(FIRE!=='normal'){FIRE='normal';LIT=null;}
    LOOP='both';
    if(id==='kpi'){kpiMode(!KPI);return;}
    if(KPI)kpiMode(false);
    if(toggle)LAYERS.toggle(id);
    else if(id!=='custom'){
      LAYERS.set(id==='all'?null:id==='none'?[]:[id]);
      MENU=false;
    }
    FLOWS=!!LAYERS.selected().length;
    TAGSIG=LAB_SIG='';
    layerUI();if(RACKOPEN)rackGuide();kick();
    if(!toggle&&!MENU){var b=HOST.querySelector('[data-proc="'+id+'"]');if(b&&b.offsetWidth)b.focus({preventScroll:true});}
    if(toggle){var focus=HOST.querySelector('[data-layer="'+id+'"]');if(focus)focus.focus({preventScroll:true});}
  }
  function stopPlay(){if(PLAY){PLAY=null;layerUI();}}
  function followNext(){
    if(!PLAY)return;
    var run=PLAY, q=run.queue.shift();
    if(!q){stopPlay();return;}
    // Camera navigation resets manual tours. Restore only this explicit sequence.
    PLAY=null;visit(q);run.time=0;PLAY=run;layerUI();
  }
  function togglePlay(){
    if(PLAY){stopPlay();return;}
    var seq=[],sel=LAYERS.selected();
    sel.forEach(function(k){
      (k==='liquid'?coolingRoute():k==='fire'?fireRoute():g.DCFlowLayers.byId[k].route).forEach(function(id){
        if(seq.indexOf(id)<0&&SCN.meta.stops.some(function(s){return s.id===id&&(s.mod===BUILD||s.mod<0||id==='noc')&&(s.f<0||s.f===LEVEL||id==='mmr'||id==='noc');}))seq.push(id);
      });
    });
    MENU=false;
    if(seq.length){PLAY={queue:seq,time:0};followNext();}
  }
  function lensBox() {
    var ks = FOCUS[CARD], list = [];
    if (ks && SCN) SCN.picks.forEach(function (pk) { if (pk.mod > 0 || ks.indexOf(KIND[pk.k]) < 0) return; list.push(pk.b); });
    return boxOf(list) || (CARD === 'FSM' ? SCN.meta.fence : SCN.meta.core);
  }
  function home(now) {
    var lb = lensBox(), wide = (lb[3] - lb[0]) / Math.max(1, lb[5] - lb[2]), v = fitView(lb, wide > 2 ? .38 : .64, .55, .9);
    if (CARD==='DC' && MODE===2) {
      // Centre on the active buildings, leaving the fence and parking to the
      // campus flight and plan view. Keep every building in a multi-hall layout.
      var site=SCN.meta;
      v=fitView(site.nb===1?site.show:site.core,.32,.65,.86);
    }
    if (CARD==='DC' && MODE===1 && SCN.meta.nb===1) {
      var p=SCN.meta.stops.find(function(s){return s.id==='front';});
      if(p)v={t:p.t.slice(),d:p.d*1.55,yaw:p.yaw,pit:.49};
    }
    stopPlay();
    HOMEV = v; if (now) { CAM = { t: v.t.slice(), d: v.d, yaw: v.yaw, pit: v.pit }; GOAL = null; } else GOAL = v; kick();
  }
  function planView() { stopPlay(); GOAL = fitView(SCN.meta.fence, 0, 1.5, .94); kick(); }
  function angTo(a, b) { var d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; }

  /* Inspection flights use the same cancellable goal as dragging, zoom and reset.
     Pull back to locate the building, then close in on the chosen level and equipment. */
  function flyTo(target,overview){
    var from={t:CAM.t.slice(),d:CAM.d,yaw:CAM.yaw,pit:CAM.pit,fov:CAM.fov||FOV};
    var to={t:target.t.slice(),d:target.d,yaw:target.yaw,pit:target.pit,fov:target.fov||(target.id==='noc'?46*PI/180:FOV)};
    if(STILL){CAM=to;GOAL=null;return;}
    var legs=[],total=0;
    function add(end,duration){
      total+=duration;
      legs.push({a:from,b:end,duration:duration,until:total});
      from=end;
    }
    var span=Math.hypot(to.t[0]-from.t[0],to.t[1]-from.t[1],to.t[2]-from.t[2]);
    if(overview){
      var wide=fitView(SCN.meta.fence,.55,.71,.89);
      add(wide,CAM.d<wide.d*.65?.89:.6);
      add(wide,.18);
    }else if(span>Math.max(7,from.d*.79)){
      add({t:from.t.map(function(x,i){return (x+to.t[i])*.5;}),d:Math.max(span*1.55,from.d,to.d),
        yaw:from.yaw+angTo(from.yaw,to.yaw)*.5,pit:.92},.72);
    }
    add(to,overview?1.68:cl(.61+.21*Math.abs(Math.log(from.d/to.d)),.72,1.54));
    GOAL={t:to.t,d:to.d,yaw:to.yaw,pit:to.pit,legs:legs,time:0,duration:total};
    kick();
  }
  function flyFrame(dt) {
    var g=GOAL;
    g.time+=dt;
    if(STILL||g.time>=g.duration){CAM=g.legs[g.legs.length-1].b;GOAL=null;TAGSIG='';return;}
    var leg=g.legs.find(function(l){return l.until>g.time;}), a=leg.a,b=leg.b;
    var u=cl(1-(leg.until-g.time)/leg.duration,0,1),t=u*u*(3-2*u);
    // Keep the selected object in frame as distance falls, even on very large campuses.
    var d=a.d*Math.pow(b.d/a.d,t), w=t;
    if(Math.abs(a.d-b.d)>.01)w=(d-a.d)/(b.d-a.d);
    var arc=Math.min(.38,Math.hypot(a.t[0]-b.t[0],a.t[2]-b.t[2])/35)*Math.sin(t*PI);
    CAM={t:a.t.map(function(x,i){return x+(b.t[i]-x)*w;}),d:d,yaw:a.yaw+angTo(a.yaw,b.yaw)*t,
      fov:(a.fov||FOV)+((b.fov||FOV)-(a.fov||FOV))*t,pit:Math.min(1.38,a.pit+(b.pit-a.pit)*t+arc)};
  }

  /* ================================================================ states: kinds (greyed / highlighted / changed) and flow groups */
  function keyOf(kind) {
    var m = LENS[CARD] || LENS.DC, v = m[kind]; if (!v) return null;
    if (v === '@air') v = AIRK;
    if (v.indexOf('/') > 0) return CARD === 'DC' ? v : null;
    return PIDS[v] ? v : null;
  }
  function kindStates() {
    var pulse = .55 + .45 * Math.sin(TIME * 3.2), LK = null;
    var detailed=RACKOPEN||meterCabinet();
    if (KPI) LK = KPI.k;
    else if (LAYERS.filtered() && !FLOWK && !TOUR && !RACKOPEN) { LK = {}; LAYERS.selected().forEach(function (id) { (g.DCFlowLayers.byId[id].kinds || []).forEach(function (k) { LK[k] = 1; }); }); }
    for (var i = 0; i < NK; i++) {
      var k = KIND[i]; if (!k) { ST4[i * 4] = 0; ST4[i * 4 + 1] = 0; ST4[i * 4 + 2] = 0; ST4[i * 4 + 3] = 0; continue; }
      if (INSIDE) { ST4[i * 4] = 0; ST4[i * 4 + 1] = HOVER && keyOf(k) === HOVER ? .45 : 0; ST4[i * 4 + 2] = 0; ST4[i * 4 + 3] = 0; continue; }
      var key = keyOf(k), ctx = CONTEXT[k] || (RACKOPEN && k==='tray') || TOUR, dim = ctx || key || KPI ? 0 : .78, hi = 0;
      if (!ctx && FLOWK) { var on = key && FLOWK.indexOf(key) >= 0; dim = on ? 0 : Math.max(dim, .6); hi = on ? .3 + .35 * pulse : 0; }
      else if (!ctx && LK) { dim = LK[k] ? 0 : Math.max(dim, .62); hi = LK[k] ? .1 : 0; }
      if (HOVER && key === HOVER) hi = Math.max(hi, .7);
      ST4[i * 4] = dim; ST4[i * 4 + 1] = hi; ST4[i * 4 + 2] = key && CHG[key] && !TOUR && !detailed ? .19 + .14 * pulse : 0; ST4[i * 4 + 3] = (k === 'rackopen' && !detailed) || (k === 'rackdoor' && detailed) || (k==='tray' && (!detailed || (!TRAYOUT&&PULL===0))) ? 1 : 0;
    }
  }
  /* which flow groups a process step lights: groups carrying every key of the step, else those carrying the most keys;
     outage (o1–o6) and fire (f1–f6) steps follow their sequence */
  var SCEN = {
    o1: { upsbat: -1, bus: 1 }, o2: { upsbat: -1, bus: 1, exhaust: 1, fuel: 1 }, o3: { gen: 1, fuel: 1, lvups: 1, bus: 1, exhaust: 1 },
    o4: { gen: 1, fuel: 1, lvups: 1, bus: 1, upsbat: 1, exhaust: 1 }, o5: { gen: 1, fuel: 1, lvups: 1, bus: 1, exhaust: 1 }, o6: { pln: 1, mvring: 1, txlv: 1, lvups: 1, bus: 1 }
  };
  var STEPX = { 'crac':['refr','air'], 'preact,f5':['fireW','spray'], 'chiller,chwp': ['cw', 'refr'], 'mmr,secsite,firezone,monzone': ['fibre', 'fibre2', 'sec', 'mon'], 'airack': ['air'], 'flowT': ['tcs', 'fw'], 'trim,resair': ['air'], 'coolEff': ['chw', 'cw'] };
  function litFor(keys) {
    var out = {}; if (!SCN || !keys) return null;
    var sc = null; keys.forEach(function (k) { if (SCEN[k]) sc = SCEN[k]; });
    if(keys.length===1 && keys[0]==='firezone')sc={vesda:1};
    if(keys.join(',')==='gen,fuel')sc=SCEN.o5;
    var drill=fireStep(keys);
    if(keys.join(',')==='preact,firepump')sc={vesda:1};
    if(drill){
      sc={};
      (drill==='panel'?['alarm','sense']:g.DC3DFire.describe(drill,fireZone()).groups).forEach(function(id){sc[id]=1;});
    }
    if (sc) { SCN.groups.forEach(function (gp, i) { if (sc[gp.name] != null) out[i] = sc[gp.name]; }); return out; }
    var best = 0, score = SCN.groups.map(function (gp) { var s = 0; keys.forEach(function (k) { if (gp.tags.indexOf(k) >= 0) s++; }); if (s > best) best = s; return s; });
    var full = score.some(function (s) { return s === keys.length; });
    score.forEach(function (s, i) { if (s && (full ? s === keys.length : s === best)) out[i] = 1; });
    var ex = STEPX[keys.join(',')]; if (ex) SCN.groups.forEach(function (gp, i) { if (ex.indexOf(gp.name) >= 0) out[i] = 1; });
    // Generic equipment tags must never start a discharge, fire or grid failure.
    SCN.groups.forEach(function(gp,i){if(!gp.idle)delete out[i];});
    return out;
  }
  function inLens(gp) { for (var i = 0; i < gp.tags.length; i++) if (PIDS[gp.tags[i]]) return true; return false; }
  function groupStates() {
    if (!SCN) return; GON = 0;
    var single=onlyFlow(),door=single==='liquid'&&hasDoor();
    SCN.groups.forEach(function (gp, i) {
      var on = 0, dir = 1;
      if (INSIDE) { var lv = LIT && LIT[i]; on = lv ? 1 : (gp.idle ? (LIT ? .26 : .7) : 0); GST[i * 4] = on; GST[i * 4 + 1] = gp.spd; GST[i * 4 + 2] = gp.per; GST[i * 4 + 3] = gp.pl; if (on > 0) GON++; return; }
      var visible=LAYERS.allows(gp.name)||(door&&gp.name==='chw');
      if(gp.name==='solar'&&NIGHT_T)visible=false;
      if(single==='liquid'&&!door&&!KPI){
        if((LOOP==='fw'&&!RACKOPEN&&gp.name==='tcs')||((LOOP==='tcs'||RACKOPEN)&&gp.name==='fw'))visible=false;
      }
      if (FLOWS && visible) {
        var v=LIT && LIT[i];
        var outage=FLOWK && (FLOWK.join(',')==='gen,fuel'||FLOWK.some(function(k){return /^o[1-5]$/.test(k);}));
        var isolated=outage && /^(pln|mvring|txlv|solar|lvups|bus|bess)$/.test(gp.name);
        // Keep operating services moving behind the focus. Standby and emergency
        // circuits are animated only in an explicit demonstration.
        if(v){on=Math.min(1,Math.abs(v));dir=v<0?-1:1;}
        else if(gp.idle && !isolated){
          if(LAYERS.filtered())on=.93;
          else if(RACKOPEN)on=.33;
          else if(TOUR || LIT)on=TOUR && !STOPS[TOUR][2] ? .68:.36;
          else if(inLens(gp)) on=CARD==='DC' ? (MODE===1 ? .46 : .67):.72;
          else on=.34;
        }
      }
      GST[i * 4] = on; GST[i * 4 + 1] = gp.spd * dir; GST[i * 4 + 2] = gp.per; GST[i * 4 + 3] = gp.pl;
      if (on > 0) GON++;
    });
  }

  /* ================================================================ particles */
  function prep(e) {
    if (e.ready) return; e.ready = true;
    (e.paths || []).forEach(function (pa) { var cum = [0], s = 0; for (var i = 1; i < pa.pts.length; i++) { s += Math.hypot(pa.pts[i][0] - pa.pts[i - 1][0], pa.pts[i][1] - pa.pts[i - 1][1], pa.pts[i][2] - pa.pts[i - 1][2]); cum.push(s); } pa.cum = cum; pa.len = s || 1; pa.hot = pa.hi != null ? cum[Math.min(pa.hi, cum.length - 1)] / pa.len : .5; });
  }
  function along(pa, s, out) {
    var c = pa.cum, i = 1; while (i < c.length - 1 && c[i] < s) i++;
    var a = pa.pts[i - 1], b = pa.pts[i], f = (s - c[i - 1]) / Math.max(1e-6, c[i] - c[i - 1]); f = cl(f, 0, 1);
    out[0] = a[0] + (b[0] - a[0]) * f; out[1] = a[1] + (b[1] - a[1]) * f; out[2] = a[2] + (b[2] - a[2]) * f;
  }
  var NP = 0, TMP = [0, 0, 0];
  function put(x, y, z, c, a, s) {
    if (NP >= PMAX) return; var o = NP * 5, b = NP * 20; PF[o] = x; PF[o + 1] = y; PF[o + 2] = z; PU[b + 12] = c[0]; PU[b + 13] = c[1]; PU[b + 14] = c[2]; PU[b + 15] = cl(Math.round(a), 0, 255); PF[o + 4] = s; NP++;
  }
  // Air is shown with a moving wave along the actual route. Temperature colour,
  // spacing and travel speed are explanatory, never calculated air velocity or CFD.
  var WAVE=new Float32Array(4096*10), NW=0, W0=[0,0,0], W1=[0,0,0], WINDCOUNT=[0,0,0];
  function gusts(e,seed,on,oy,dx,VP){
    prep(e);
    var scale=e.size, tint=e.c0[0]>e.c0[2]?1:0, end=e.c1[0]>e.c1[2]?1:0;
    var spaced=scale*(e.method?(LITE?3.82:3.14):(LITE?2.55:2.15)), speed=e.spd*.76;
    var alpha=Math.min(1,on*1.18)*(RACKOPEN&&!e.rack?.34:1);
    for(var j=0;j<e.paths.length;j++){
      var p=e.paths[j], len=p.len;
      var count=Math.max(1,Math.min(Math.ceil(len/spaced),e.per||16)),width=Math.min(.72*len/count,scale);
      var phase=h1(j*13.52+seed*2.15);
      for(var k=0;k<count;k++){
        var f=(k/count+TIME*speed/len+phase)%1;
        // Short branches (including fins) always retain an arrow when paused.
        if(STILL&&count===1)f=.5;
        var u=f*len, b=Math.min(len,u+width*.5), a=Math.max(0,u-width*.5);
        along(p,a,W0);along(p,b,W1);
        var x=W0[0]+dx,y=W0[1]+oy,z=W0[2],y1=W1[1]+oy;
        if(e.duct){
          var m=SCN.meta,limit=CUT<255?(CUT+1)*m.H:(ROOFOFF?m.BH:Infinity);
          if(Math.max(W0[1],W1[1])>limit)continue;
          y=W0[1]+cl(Math.floor((W0[1]+.08)/m.H),0,m.nf-1)*EXP;
          y1=W1[1]+cl(Math.floor((W1[1]+.08)/m.H),0,m.nf-1)*EXP;
        }
        var w=VP[3]*x+VP[7]*y+VP[11]*z+VP[15],pad=width*5;
        if(w < -pad||Math.abs(VP[0]*x+VP[4]*y+VP[8]*z+VP[12])>w+pad||
           Math.abs(VP[1]*x+VP[5]*y+VP[9]*z+VP[13])>w+pad)continue;
        if(NW*10===WAVE.length){var buf=new Float32Array(WAVE.length*2);buf.set(WAVE);WAVE=buf;}
        var q=NW*10,heat=tint+(end-tint)*cl(.5+(f-p.hot)*9,0,1);
        WAVE[q]=x;WAVE[q+1]=y;WAVE[q+2]=z;WAVE[q+3]=W1[0]+dx;WAVE[q+4]=y1;WAVE[q+5]=W1[2];
        WAVE[q+6]=heat;WAVE[q+7]=alpha*Math.min(1,Math.sin(PI*f)*count*3.4)*(e.method&&p.side&&p.cell%2?.8:1);
        WAVE[q+8]=.39*Math.sin(3.3*TIME+TAU*phase+k);WAVE[q+9]=0;
        NW++;WINDCOUNT[heat<.5?0:1]++;if(e.rack)WINDCOUNT[2]++;
      }
    }
  }
  function particles(VP) {
    NW=0;WINDCOUNT.fill(0);
    NP = 0; if (!SCN || !FLOWS) { RD.particles(PAB, 0);RD.wind(WAVE,0);return; }
    var lite = LITE ? .5 : 1;
    SCN.emit.forEach(function (e, ei) {
      var on = GST[e.gr * 4]; if (e.f>CUT || !(on > .01) || !maskFn(e.L)) { e.wasOn = false; return; }
      if (!e.wasOn) { e.wasOn = true; e.t0 = TIME; }
      // Skip only off-screen plumes. Later buildings must receive particles as well.
      if(e.type==='plume'){
        var ep=mm.xf(VP,e.p);
        if(ep[3]<-12||Math.abs(ep[0])>Math.abs(ep[3])+24||Math.abs(ep[1])>Math.abs(ep[3])+37)return;
      }
      prep(e); var oy = (e.f || 0) * EXP, T = TIME, i, k;
      if(e.type==='wind'){gusts(e,ei,on,oy,0,VP);}
      else if (e.type === 'stream') {
        e.paths.forEach(function (pa, pi) {
          var n = Math.max(2, Math.round(e.per * lite));
          for (k = 0; k < n; k++) {
            var ph = (k / n + T * e.spd / pa.len + h1(pi * 7.3 + ei)) % 1, s = ph * pa.len; along(pa, s, TMP);
            var hot = cl((ph - pa.hot + .04) / .08, 0, 1), c = [e.c0[0] + (e.c1[0] - e.c0[0]) * hot, e.c0[1] + (e.c1[1] - e.c0[1]) * hot, e.c0[2] + (e.c1[2] - e.c0[2]) * hot];
            put(TMP[0], TMP[1] + oy, TMP[2], c, e.a * on * Math.min(1, Math.sin(ph * PI) * 3), e.size);
          }
        });
      } else if (e.type === 'plume') {
        var n2 = Math.max(3, Math.round(e.n * lite));
        for (k = 0; k < n2; k++) {
          var r1 = h1(k * 3.1 + ei), r2 = h1(k * 5.7 + ei * 2), life = e.life * (.8 + .4 * r1), ph2 = ((T + r2 * life) % life) / life, sp = e.r * (.5 + ph2 * 1.6);
          var x = e.p[0] + Math.cos(r1 * TAU) * sp * r2, z = e.p[2] + Math.sin(r1 * TAU) * sp * r2, y = e.p[1] + ph2 * e.rise * life;
          if (e.cap && y > e.cap) { var over = y - e.cap; y = e.cap; x += Math.cos(r2 * TAU) * over * 2.5; z += Math.sin(r2 * TAU) * over * 2.5; }
          put(x, y + oy, z, e.c, e.a * on * (1 - ph2) * Math.min(1, ph2 * 6), e.size * (.6 + ph2 * 1.4));
        }
      } else if (e.type === 'cloud') {
        var b = e.box, n3 = Math.round(e.n * lite), grow = Math.max(.05, Math.min(1, (T - e.t0) / 4));

        for (k = 0; k < n3; k++) {
          var fx = h1(k * 1.7 + 3), fy = h1(k * 2.9 + 5), fz = h1(k * 4.3 + 7), wob = Math.sin(T * .6 + k) * .3;
          var cx = (b[0] + b[3]) / 2, cz = (b[2] + b[5]) / 2;
          var px = cx + (b[0] + fx * (b[3] - b[0]) - cx) * grow + wob, pz = cz + (b[2] + fz * (b[5] - b[2]) - cz) * grow, py = b[4] - (b[4] - b[1]) * fy * grow;
          put(px, py + oy, pz, e.c, e.a * on * grow, e.size);
        }
      } else if(e.type==='agentTrace'){
        // Short violet tracers show the nozzle outlets.
        for(k=0;k<e.n;k++){
          var angle=k%10*TAU/10,u=(h1(k*1.82)+T*1.42)%1,radius=.093+.747*u;
          put(e.p[0]+Math.sin(angle)*radius,e.p[1]+oy+.027-.147*u*u,e.p[2]+Math.cos(angle)*radius,e.c,223*on*(1-u),.043+.061*u);
        }
      } else if (e.type === 'spray') {
        e.heads.forEach(function (hd, hi) {
          for (k = 0; k < e.n; k++) {
            // Schematic spray deflects radially and falls, with a range of launch angles.
            var ph3=(h1(k*3.919)+T*(.96+.36*h1(k*2.613)))%1,a3=h1(hi*7+k)*TAU;
            var rr=.044+ph3*(1.05+2.96*h1(k*7.812)),fall=ph3*(.19+.81*ph3);
            put(hd[0]+Math.cos(a3)*rr,hd[1]-fall*(hd[1]-e.floor)+oy,hd[2]+Math.sin(a3)*rr,e.c,e.a*on*(1-ph3*.7),e.size*(.48+.94*h1(k*2.158)));
          }
        });
      } else if (e.type === 'walker') {
        var pa2 = e.paths[0], ph4 = (T * e.spd / pa2.len) % 1; along(pa2, ph4 * pa2.len, TMP);
        put(TMP[0], TMP[1] + 1 + oy, TMP[2], e.c, 255 * on, e.size); put(TMP[0], TMP[1] + 1 + oy, TMP[2], [255, 255, 255], 90 * on, e.size * 2.4);
      }
    });
    var cabinet=cabinetFrame();
    if(cabinet){
      var I=g.DC3DRack.info;
      I.model.wind.forEach(function(e,i){
        var on=GST[e.gr*4];
        if(on>.01)gusts(e,i,on,I.f*EXP,e.tray?cabinet.pull:0,VP);
      });
    }
    RD.wind(WAVE,NW);
    RD.particles(PAB, NP);
  }

  /* ================================================================ drawing */
  var ROOFOFF = false, ROOFK = ['tower', 'dry', 'chiller', 'crah', 'cdu', 'fws', 'tes', 'chwp', 'cwp', 'wue', 'trim', 'makeup', 'wtreat', 'earth', 'resair'];
  function roomVisit(){
    if(!SCN||!SCN.stationRooms||MODE!==2)return null;
    if(KPI&&KPI.id==='grid'&&SCN.revenue)return SCN.stationRooms.find(function(room){return room.id===SCN.revenue.room;})||null;
    if(!TOUR)return null;
    var id=({meter:'intakeMV',termination:'intakeMV',breaker:'intakeMV',drive:'gisHall',gis:'gisHall',diameter:'gisHall'})[TOUR]||TOUR;
    return SCN.stationRooms.find(function(room){return room.id===id;})||null;
  }
  // Keep rooms closed by default, including the campus Inside and Floors views.
  // When the viewer orbits out of a focused room, clear only the face between
  // the viewer and the selected bay. Adjacent building envelopes stay intact.
  var OPEN_SIDES={};
  function stationVisibility(e){
    OPEN_SIDES={};
    var room=roomVisit();if(!room)return '';
    var box=room.b,ly=room.sides;
    if(GOAL&&GOAL.legs&&GOAL.time<GOAL.duration*.72)return '';
    if(e[0]<box[0]+.31)OPEN_SIDES[ly.W]=true;
    if(e[0]>box[3]-.31)OPEN_SIDES[ly.E]=true;
    if(e[2]<box[2]+.36)OPEN_SIDES[ly.N]=true;
    if(e[2]>box[5]-.39)OPEN_SIDES[ly.S]=true;
    if(e[1]>box[4]-.11)OPEN_SIDES[ly.T]=true;
    return Object.keys(OPEN_SIDES).join('.');
  }
  function maskFn(Ly) {
    if(Ly==='plantRoom')return !!(MODE===2&&KPI&&KPI.q&&KPI.q.instrument&&KPI.q.instrument.details.plant);
    if(Ly==='utilityMain')return !INSIDE&&(KPI?KPI.q&&['water','makeup','reuse'].indexOf(KPI.id)>=0:onlyFlow()==='water'||!!(LIT&&LIT[SCN.gid.mkp]));
    if(Ly==='fireMain')return !INSIDE&&!KPI&&(TOUR==='ringMain'||onlyFlow()==='fire'||!!fireStep(FLOWK));
    if(Ly==='pumpLid')return MODE===2&&TOUR==='pump'&&eye(CAM)[1]<4.23;
    if(Ly&&Ly.slice(0,8)==='fireZone')return Ly==='fireZone'+BUILD+'-'+LEVEL;
    if(Ly==='plantDeck')return MODE===2&&!ROOFOFF&&CUT===255&&!!TOUR;
    if(Ly==='relayLid')return MODE===2&&(TOUR==='relay'||!!(KPI&&KPI.id==='grid'&&SCN.revenue&&SCN.revenue.room==='relay'));
    if(Ly==='earthView')return MODE===2&&TOUR==='earthing';
    if(Ly==='txCore'||Ly==='txSkin'){
      var exposed=MODE===2&&(TOUR==='windings'||TOUR==='oil');
      return Ly==='txCore'?exposed:!exposed;
    }
    if(Ly&&Ly.slice(0,2)==='sg')return !OPEN_SIDES[Ly];
    if(Ly==='casework')return RACKOPEN||meterCabinet();
    if(Ly==='nocLid')return MODE===1 || (MODE===2 && eye(CAM)[1]<3.98);
    if(Ly==='hallLid')return MODE===2 && CUT!==255 && eye(CAM)[1]<(CUT+1)*SCN.meta.H-.32;
    return ((LMODE[Ly] || 7) & MODE) !== 0 && !(Ly === 'roof' && ROOFOFF); }
  /* in the Inside view the rooftop plant would hide the top floor when you zoom in on it: it steps aside unless the step is about it */
  function roofRule() {
    var need=KPI||FLOWK&&FLOWK.some(function(k){return ROOFK.indexOf(k)>=0;});
    ROOFOFF=MODE===2&&!!SCN&&!INSIDE&&(TOUR?['reject','drybank','waterPump'].indexOf(TOUR)<0:
      CUT!==255||!need&&(!FLOWK||CAM.d<SCN.meta.BH*3+45));
  }
  function shadowView() {
    var R = cl(CAM.d * .9, 30, 1600), c = [CAM.t[0], 0, CAM.t[2]], far = R * 2 + 400, e = [c[0] + SUN[0] * (R + 200), SUN[1] * (R + 200), c[2] + SUN[2] * (R + 200)];
    return { R: R, c: c, LVP: mm.mul4(mm.ortho(-R, R, -R, R, 1, far), mm.lookAt(e, c, [0, 1, 0])), far: far };
  }
  function draw() {
    var VP = matVP(CAM), e = eye(CAM), w = CV.width, h = CV.height;
    roofRule(); kindStates(); groupStates();
    var sv = SHV, R = cl(CAM.d * .9, 30, 1600), moved = !sv || Math.hypot(sv.c[0] - CAM.t[0], sv.c[2] - CAM.t[2]) > sv.R * .12 || Math.abs(sv.R - R) > sv.R * .15 || sv.exp !== EXP || sv.mode !== MODE || sv.scn !== SCN;
    var F0 = { cut: CUT, VP: VP, E: e, X: EXP, S: ST4, G: GST, T: TIME, sun: SUN, mask: maskFn };
    var covered=ROOFOFF+'-'+maskFn('nocLid')+'-'+maskFn('hallLid')+'-'+stationVisibility(e)+'-'+maskFn('txCore')+'-'+maskFn('relayLid')+'-'+maskFn('fireMain')+'-'+maskFn('pumpLid')+'-'+maskFn('utilityMain')+'-'+maskFn('plantRoom');
    if(!sv||sv.covered!==covered||sv.cut!==CUT)moved=true;
    if (moved && !LITE) { SHV = shadowView(); SHV.covered=covered;SHV.cut=CUT;SHV.exp = EXP; SHV.mode = MODE; SHV.scn = SCN; F0.LVP = SHV.LVP; RD.shadow(F0); }
    var shOn = !LITE && !!SHV;
    var hz = Math.min(3, Math.tan(CAM.pit) / Math.tan((CAM.fov||FOV) / 2));
    if(SCN.fire&&Math.hypot(e[0]-SCN.fire.facp[0],e[2]-SCN.fire.facp[2])<85)
      g.DC3DFire.indicate(RD,SCN.fire,BUILD,LEVEL,fireStep(FLOWK)||FIRE,lang());
    particles(VP); actorsFrame();
    RD.draw({ cabinet:cabinetFrame(), night:NIGHT, yaw: CAM.yaw, cut: CUT, w: w, h: h, VP: VP, E: e, X: EXP, S: ST4, G: GST, T: TIME, sun: SUN, mask: maskFn, LVP: shOn ? SHV.LVP : null, shOn: shOn, shB: shOn ? Math.max(.046,SHV.R*.00112) / SHV.far : 0,
      fog: [CAM.d * 1.8 + 150, CAM.d * 8 + 1600], fogC: [.264-.262*NIGHT,.448-.444*NIGHT,.513-.503*NIGHT], skyTop: [.321,.622,.861], skyHor: [.861,.932,.966], horizon: hz,
      amb: [[.42,.493,.59],[.186,.197,.214]], flows: GON > 0, glow: cl(CAM.d*.0011,.014,.38), px: h / (2 * Math.tan((CAM.fov||FOV) / 2)) });
    return VP;
  }

  /* ================================================================ host, toolbar, caption, labels */
  // A tour uses the same scene and flow groups as the process steps. It never changes the design.
  var TOUR=null, CUT=255, BUILD=0, LEVEL=0;
  // name, name (zh), groups, plain-language route, route (zh)
  var STOPS={
    front:['Building exterior','建筑外观','','Service access, façade screens and rooftop plant','服务出入口、立面遮阳与屋面设备'],
    gate:['Gate & grounds','入口和场地','sec','Guard post → vehicle check → staff entrance','门卫 → 车辆检查 → 员工入口'],
    grid:['Utility intake','市电进线','pln mvring','Utility supply → protected intake → 20 kV feeders','市电进线 → 进线保护 → 20 kV馈线'],
    termination:['Cable terminations','电缆终端','pln','Three insulated cable terminations → incoming switch → busbar. Protective earth remains separate.','三相电缆终端 → 进线开关 → 母线。保护接地独立。'],
    terminal:['Line gantry','进线构架','pln','Shield wire above • phase conductors terminate on strain strings and continue through jumpers','顶部避雷线 • 相导线由耐张绝缘子串固定，经跳线接至进线设备'],
    cableBay:['230 kV cable entrance','230 kV电缆进线','pln','Cable trench → three sealing ends → GIS. Sheath bonds run separately to the link box.','电缆沟 → 三相终端 → GIS。金属护层单独连接至接地箱。'],
    linegear:['Line equipment','进线设备','pln','Instrument transformers sense voltage. Arresters divert surges to earth. Bushings bring power to the GIS.','互感器测量电压，避雷器将过电压引向大地，电能经套管进入GIS。'],
    drive:['Breaker drive','断路器机构','pln mon','Current transformer → protection relay → trip coil. The trace shows power in normal operation.','电流互感器 → 保护继电器 → 跳闸线圈。动态路线表示正常运行时的功率传递。'],
    intakeMV:['Indoor 20 kV intake','户内20 kV进线室','pln','Indoor air-insulated example • cable termination, switchgear compartments, metering and outgoing protection.','户内空气绝缘示例 • 电缆终端、开关柜隔室、计量与出线保护。'],
    gisHall:['Inside GIS hall','进入GIS大厅','pln','Indoor GIS example • enclosed bus ducts cross the wall. The crane serves the switchgear bays.','户内GIS示例 • 封闭母线穿墙连接，桥式起重机用于间隔检修。'],
    gis150:['150 kV GIS hall','150 kV GIS大厅','pln','Interbus transformers feed this second indoor GIS. Outgoing bays supply the 150/20 kV transformers.','联络变压器接入第二座户内GIS。出线间隔向150/20 kV变压器供电。'],
    gis:['GIS bay','GIS间隔','pln','Disconnector • circuit breaker • current transformer • busbars','隔离开关 • 断路器 • 电流互感器 • 母线'],
    diameter:['Breaker-and-a-half diameter','一个半断路器串','pln','Bus A → breaker → line ‖ centre breaker ‖ transformer → breaker → bus B','A母线 → 断路器 → 线路 ‖ 中间断路器 ‖ 变压器 → 断路器 → B母线'],
    interbus:['Interbus transformers','联络变压器','pln','EHV in → interbus bank → 150 kV out • fire walls separate the units','超高压输入 → 联络变压器 → 150 kV输出 • 设备之间设防火墙'],
    primary:['Main transformer','主变压器','pln mvring','HV bushings → windings in oil → 20 kV out • radiators and fans carry the heat away','高压套管 → 油中绕组 → 20 kV输出 • 散热器及风扇散热'],
    windings:['Core & windings','铁芯与绕组','pln mvring warm','AC in the outer coil induces voltage in the inner coil via the core. The centre coil is partly exposed.','外绕组的交流电通过铁芯在内绕组感应出电压，中间相局部剖开展示。'],
    oil:['Oil cooling','变压器油冷却','warm','Oil takes heat from the coils to the radiator. Air removes the heat. Cooled oil returns below.','热油从绕组流至散热器，经空气冷却后从下部回流。'],
    bund:['Oil pit & fire wall','事故油池及防火墙','','Gravel pit drains spilled oil to the oil tank • the wall reduces exposure','卵石油坑将漏油导入事故油罐 • 防火墙降低蔓延风险'],
    relay:['Relay & control room','继保控制室','mon txlv','Bay relays → control network → station HMI and grid dispatch','间隔保护装置 → 控制网络 → 站控人机界面与电网调度'],
    auxiliary:['Station service','站用电','mvring txlv','20 kV incomer → station transformers → 400/230 V boards • diesel standby','20 kV进线 → 站用变 → 400/230 V配电 • 柴油备用'],
    earthing:['Yard & earthing','站区与接地','','Copper overlay shows the buried earth grid and test pits. No normal load current.','铜色叠加显示地下接地网与测试井，正常时不承载负荷电流。'],
    breaker:['PLN switching substation','PLN开闭所','pln','PLN feeders in → load-break cubicles → metering → outgoing breaker','PLN馈线进 → 负荷开关柜 → 计量 → 出线断路器'],
    meter:['Revenue metering','结算计量','pln','CT and VT → sealed PLN kWh meter','CT与PT → 加封的PLN电度表'],
    mv:['Customer switchroom','用户开关室','mvring','Indoor 20 kV board → feeder protection → outgoing cables in trenches → building transformers','户内20 kV开关柜 → 馈线保护 → 电缆沟出线 → 楼栋变压器'],
    tx:['Transformer','配电变压器','mvring txlv','20 kV primary → transformer → 400 V secondary → LV board','20 kV一次侧 → 变压器 → 400 V二次侧 → 低压柜'],
    gen:['Standby generation','备用发电','','Standby • fuel tank → generator → transfer switch on utility loss','备用 • 市电中断时油罐 → 发电机 → 转换开关'],
    ups:['UPS room','UPS室','txlv lvups bus','LV board → UPS → protected output to the hall','低压柜 → UPS → 受保护的机房电源'],
    ports:['Rack power','机柜供电','bus','Amber A / blue B • overhead taps → power cords → rack','金色A路 / 蓝色B路 • 母线插接箱 → 电缆 → 机柜'],
    floor:['Floor overview','楼层概览','','Operating services on this floor • select equipment to follow its connections','本层运行系统 • 选择设备查看连接路径'],
    hall:['Data hall','数据机房','','Rack rows, overhead services and inspection routes','机柜排、顶部管线与巡检通道'],
    inspection:['Technician rounds','机房巡检','','Routine inspection • compare cabinet indicators with the maintenance checklist','日常巡检 • 对照维护清单检查机柜指示灯'],
    supply:['Air supply','冷风送风','air','Blue waves show cool air leaving the supply side. Arrow spacing and speed are illustrative.','蓝色波纹表示冷风送出。箭头间距和速度为示意。'],
    aisle:['Cold aisle','冷通道','air','Supply air enters the fronts of the racks. Open a tray to see the fans and components.','冷风从机柜正面进入。可打开托盘查看风扇与元件。'],
    hotAisle:['Server exhaust','服务器排风','returnAir','Air picks up heat from equipment and exits through the rack rear.','气流吸收设备热量后从机柜后部排出。'],
    airReturn:['Return air','回风','returnAir','Orange waves follow the return path to the cooling unit. Heat passes to a separate cooling medium.','橙色波纹示意回风流向制冷设备。热量传给独立的冷却介质。'],
    coil:['Air handler','空气处理机','chw air returnAir refr','Warm air → cooling coil → cool supply air • heat leaves in the return fluid','热风 → 冷却盘管 → 冷风 • 回流介质带走热量'],
    pumps:['Water pumps','水泵','chw cw','Evaporator → pump → supply header → air handlers','蒸发器 → 水泵 → 供水总管 → 空气处理机'],
    chiller:['Chiller plant','冷站','chw cw refr','Evaporator → refrigerant cycle → condenser • blue cool / coral warm','蒸发器 → 制冷剂循环 → 冷凝器 • 蓝冷 / 橙热'],
    drybank:['Dry cooler bank','干冷器组','fw warm','Warm water enters the high port. Fans move air across sealed coils. Cooled water leaves the low port.','温水从高位口流入，风机使室外空气掠过密闭盘管，冷却后的水从低位口流出。'],
    waterPump:['Facility water pump','设施水循环泵','fw','The pump sends cooled water to the CDUs. A separate pipe carries warmed water back to the coils.','循环泵将冷水送往CDU。升温后的水通过独立回水管返回干冷器。'],
    distribution:['CDU headers','CDU供回液总管','fw tcs','CDUs connect in parallel. The supply header feeds the rows. A parallel header collects the warm returns.','CDU并联接入供回液总管。供液总管向各列供液，另一根总管收集温回液。'],
    reject:['Heat rejection','室外散热','cw plume fw warm chw refr air','Heat from the facility passes to outdoor air','设施热量传给室外空气'],
    manifold:['Rack headers','机柜分集水器','tcs rdhx','Each pair feeds one rack and returns warmed fluid. Open the rack to follow the branch.','成对的管道向单个机柜供液并回收温回液。打开机柜可查看内部支路。'],
    exchange:['CDU plate exchanger','CDU板式换热器','fw tcs','* Example temperatures • heat crosses plates from IT coolant to facility water. Fluids stay separate.','* 示例温度 • 热量经板片从设备冷却液传至设施水，两侧流体隔离。'],
    mmr:['Fibre & MMR','光纤与互联室','fibre fibre2','Purple IN / pink OUT • carrier fibre ⇄ patch panel ⇄ core switch','紫色入 / 粉色出 • 运营商光纤 ⇄ 配线架 ⇄ 核心交换机'],
    switch:['Server network','服务器网络','fibre fibre2','Cable tray ⇄ hall switch ⇄ rack switch ⇄ server network port','线缆桥架 ⇄ 机房交换机 ⇄ 柜顶交换机 ⇄ 服务器网口'],
    fireRoom:['Fire control room','消防控制室','alarm','Dedicated entrance-level room • alarm panel, pump and smoke-control status, telephone and response plans','首层独立消防控制室 • 报警控制器、水泵与防排烟状态、消防电话及预案'],
    annunciator:['Alarm & status panels','报警与状态显示','alarm','Alarm location and system status • a separate link sends indications to the NOC','报警位置与系统状态 • 独立链路将状态转发到NOC'],
    zoneMap:['Fire zone map','消防分区图','alarm','Simulated panel • select a zone and example to check the warning, pump, valve and agent indications','模拟显示屏 • 选择分区和情景，查看警报、水泵、阀组和气体灭火状态'],
    callPoint:['Manual call point','手动报警按钮','mcp notice','Manual fire alarm by the exit • the horn and beacon warn occupants','出口旁手动报警 • 声光警报器通知人员'],
    sample:['Air sampling detector','吸气式感烟探测器','vesda','Sample port → pipe network → aspirator and sensor → fire alarm panel','采样孔 → 采样管网 → 吸气探测器 → 火灾报警控制器'],
    hose:['Standpipe & hose valve','立管与消火栓阀','hoseWater','A wet riser feeds the landing outlet independently of the preaction valve','湿式立管独立向楼层消火栓供水，不经过预作用阀'],
    ringMain:['Fire water ring main','消防给水环网','fireW','Buried pipes projected at grade • one route illustrates demand. Actual flow can split.','埋管投影至地表 • 示意一条供水路线，实际水流可分流。'],
    yardHydrant:['Yard hydrant','室外消火栓','yardWater','Buried main → hydrant → hose • the fire brigade inlet is a separate connection','埋地环网 → 消火栓 → 水带 • 消防水泵接合器另设'],
    pump:['Fire pump house','消防泵房','fireW','Storage → suction header → duty pump → discharge header • diesel backup and pressure maintenance','消防水池 → 吸水总管 → 主泵 → 出水总管 • 柴油备用泵与稳压泵'],
    gasPanel:['Agent release panel','气体灭火控制器','release','Dedicated release controls • the manual fire alarm is a separate device','独立喷放控制 • 手动火灾报警装置单独设置'],
    bottles:['Agent cylinder bank','洁净气体钢瓶组','agent','Storage → flexible connector → manifold → protected room • quantities illustrative','储瓶 → 高压软管 → 汇流管 → 防护区 • 数量为示意'],
    nozzle:['Agent discharge nozzle','气体喷嘴','agent','Violet marks the gas path in one example zone. Check voids, obstructions and enclosure leakage.','紫色显示单个示例防护区的灭火剂通路。校核夹层、遮挡和防护区泄漏。'],
    valve:['Pre-action valve','预作用阀','vesda mon','Double interlock example • detection and loss of supervisory pressure release the valve','双联锁示例 • 火灾探测及管网失压共同触发阀组'],
    heads:['Smoke & sprinklers','感烟与喷头','vesda','Sample air → detector • separate water branches serve heat-operated sprinklers','采样空气 → 探测器 • 独立配水支管连接感温喷头'],
    noc:['Control room','监控中心','mon','Building 1 • indoor operations wing • BMS, EPMS and DCIM monitoring','1号楼室内运维区一层 • BMS、EPMS和DCIM通过地板下线缆监控设备'],
    office:['Office','办公室','','Administration and technical support','行政与技术支持'],
    control:['Local control','楼层监控室','','Operator desks and display wall','操作台和监控屏幕墙'],
    workshop:['Workshop','维修间','','Repair benches and tools','维修台及工具'],
    staging:['Staging room','备机准备间','','Equipment unpacking and commissioning','设备开箱与调试'],
    store:['Stores','库房','','Spares and inventory','备件与库存']
  };
  function tourUI() {
    if(!HOST || !SCN)return;
    var el=HOST.querySelector('.tc3-guide'), stops=SCN.meta.stops;
    function dropdown(k,title,options,cur) {
      return '<select data-tour="'+k+'" aria-label="'+te(title)+'">'+options.map(function(o){
        return '<option value="'+o[0]+'"'+(o[0]===cur?' selected':'')+'>'+esc(o[1])+'</option>';
      }).join('')+'</select>';
    }
    var levels=[['',t(['Choose floor','选择楼层'])]], list=[['',t(['Explore in 3D','三维漫游'])]];
    for(var b=0;b<SCN.meta.nb;b++)for(var f=SCN.meta.nf-1;f>=0;f--)
      levels.push([b+'-'+f,t(['B'+(b+1)+' • Floor '+(f+1),(b+1)+'号楼 • '+(f+1)+'层'])]);
    Object.keys(STOPS).forEach(function(k){
      if(stops.some(function(o){return o.id===k && (o.mod<0 || o.mod===BUILD) && (o.f<0 || o.f===LEVEL || k==='mmr'||k==='noc');}))
        list.push([k,t(STOPS[k].slice(0,2))]);
      else if(k==='exchange'||k==='manifold'){
        var at=stops.find(function(o){return o.id===k;});
        if(at)list.push([k,t(STOPS[k].slice(0,2))+' · B'+(at.mod+1)+' F'+(at.f+1)]);
      }
    });
    el.innerHTML=dropdown('view',['Equipment close-ups','设备特写'],list,TOUR||'')+
      (levels.length>2?dropdown('level',['Building and floor','楼栋和楼层'],levels,TOUR&&CUT!==255?BUILD+'-'+LEVEL:''):'')+
      '<button type="button" data-tour-go="back" aria-label="'+te(['Previous view','上一视角'])+'">‹</button>'+
      '<button type="button" data-tour-go="next" aria-label="'+te(['Next view','下一视角'])+'">›</button>'+
      '<button type="button" data-tour-go="rack">'+te(['Open rack','打开机柜'])+'</button>';
    HOST.classList.toggle('touring',!!TOUR);
    HOST.querySelector('.tc3-route').textContent=TOUR?t(STOPS[TOUR].slice(3)).replace('400 V',PLAN.G.el.lvV+' V'):'';
    if(TOUR==='ports'){
      var path=PLAN.G.el.useBusway?['UPS → busway → protected tap → rack input','UPS → 母线 → 带保护插接箱 → 机柜输入']:['UPS → floor PDU → branch circuit → rack input','UPS → 列头柜 → 分支回路 → 机柜输入'];
      HOST.querySelector('.tc3-route').textContent=t(path);
    }
  }
  function clearTour(){
    if(KPI){KPI=null;kpiPanel();layerUI();}
    stopPlay(); STEP_ORIGIN=null; GOAL=null; TOUR=null; CUT=255; SHV=null; FLOWK=null; LIT=null; LAB_SIG=''; TAGSIG='';
    SHELF='front';TRAYOUT=false;RACKOPEN=false;RETURN_VIEW=null;PULL=DOOR=0; HOST.classList.remove("inspecting"); HOST.querySelector('.tc3-rack').hidden=true; tourUI();
  }
  function visit(id,overview) {
    if(!SCN)return;
    TC.stopFlow(); clearTour();
    if(!id){FIRE='normal';setMode(MODE_SET?MODE:2);home();return;}
    var stops=SCN.meta.stops;
    function find(key){return stops.find(function(o){return o.id===key&&(o.mod<0||o.mod===BUILD)&&(o.f<0||o.f===LEVEL||key==='mmr'||key==='noc');});}
    if(!STOPS[id])return;
    var p=find(id)||((id==='exchange'||id==='manifold')&&stops.find(function(o){return o.id===id;}))||find('hall')||stops.find(function(o){return o.mod===BUILD && o.f===LEVEL && /^(staging|store|control|workshop|office)$/.test(o.id);})||find('front');
    if(!p)return;
    TOUR=p.id; ROT=false; CUT=p.f<0?255:p.f;
    if(p.f>=0)LEVEL=p.f;
    if(p.mod>=0)BUILD=p.mod;else if(TOUR==='noc')BUILD=0;
    LIT={};var groups=STOPS[TOUR][2].split(' ');
    if(onlyFlow()==='fire'){
      if(g.DC3DFire.options(fireZone()).indexOf(FIRE)<0)FIRE='normal';
      illuminateFire(FIRE);
    }
    SCN.groups.forEach(function(q,i){if(q.idle&&groups.indexOf(q.name)>=0)LIT[i]=1;});
    EXP=0; setMode(TOUR==='front'||TOUR==='gate'?1:2);
    flyTo(p,overview||id==='floor');
    tourUI();kick();
  }
  function guideClick(action) {
    if(action==='rack'){chooseCabinet();return;}
    var sel=HOST.querySelector('[data-tour="view"]'), i=sel.selectedIndex, n=sel.options.length-1;
    visit(sel.options[action==='next'?i%n+1:(i<=1?n:i-1)].value);
  }
  function build() {
    HOST = document.createElement('div'); HOST.className = 'tc3 tc-abs';
    HOST.innerHTML = '<div class="tc3-pins" aria-hidden="true"></div><div class="tc3-tags"></div><div class="tc3-labs"></div><div class="tc3-rack" hidden></div><div class="tc3-tb"></div><div class="tc3-tr"></div><div class="tc3-step" hidden></div><div class="tc3-lay"></div><div class="tc3-cap"></div><div class="tc3-hint"></div><div class="tc3-layers"></div><div class="tc3-proc" role="group"></div><div class="tc3-layer-hint"></div><div class="tc3-circuit" role="group" hidden></div><div class="tc3-in" hidden></div><div class="tc3-in tc3-kpi" hidden></div><div class="tc3-inmenu" hidden></div><div class="tc3-layer-list" role="group" hidden></div><div class="tc3-guide"></div><div class="tc3-route" aria-live="polite"></div><div class="tc3-msg" hidden></div>';
    HOST.insertBefore(CV, HOST.firstChild);
    CV.setAttribute('role', 'img');
    HOST.addEventListener('keydown',function(ev){
      if(MENU&&ev.key==='Escape'){ev.stopPropagation();MENU=false;layerUI();HOST.querySelector('[data-t3=flow]').focus({preventScroll:true});}
      else if(KPI&&ev.key==='Escape'){ev.stopPropagation();kpiMode(false);}
    });
    HOST.addEventListener('pointerdown',function(ev){
      if(MENU&&!ev.target.closest('.tc3-layer-list,.tc3-layers,[data-t3=flow]')){MENU=false;layerUI();}
    });
    HOST.addEventListener('change',function(ev){
      if(ev.target.hasAttribute('data-kpi-unit')&&KPI&&KPI.q){
        var unit=KPI.q.placements[+ev.target.value];if(!unit)return;
        if(BUILD!==unit.b||unit.L==='int'&&LEVEL!==unit.f)METER_LOC='';
        BUILD=unit.b;if(unit.L==='int')LEVEL=unit.f;
        kpiGo(KPI.id,KPI.kpi,true);
        var field=HOST.querySelector('[data-kpi-unit]');if(field)field.focus({preventScroll:true});
        return;
      }
      if(ev.target.hasAttribute('data-kpi-level')&&KPI){
        var loc=SCN.meterViews[ev.target.value];if(!loc)return;
        BUILD=loc.b; LEVEL=loc.f; METER_LOC=loc.key;
        kpiGo(KPI.id,KPI.kpi,true);
        var sel=HOST.querySelector('[data-kpi-level]');if(sel)sel.focus({preventScroll:true});
        return;
      }
      if(ev.target.hasAttribute('data-fire')){fireDemo(ev.target.value);return;}
      if(ev.target.hasAttribute('data-layer-preset')){showLayers(ev.target.value);return;}
      if(ev.target.hasAttribute('data-layer')){showLayers(ev.target.dataset.layer,true);return;}
      if(ev.target.hasAttribute('data-cabinet')){chooseCabinet(SCN.cabinets[+ev.target.value]);return;}
      var k=ev.target.getAttribute('data-tour');
      if(k==='level'){
        if(!ev.target.value){visit('');return;}
        var pair=ev.target.value.split('-');BUILD=+pair[0]; LEVEL=+pair[1];
        var local=TOUR!=='mmr'&&SCN.meta.stops.some(function(s){return s.mod===BUILD && s.f===LEVEL && s.id===TOUR;});
        visit(local?TOUR:'floor',true);
      } else if(k==='view') visit(ev.target.value);
    });
    HOST.addEventListener('click', function (ev) {
      if(ev.target.closest('[data-fire-reset]')){ev.stopPropagation();fireDemo('normal');return;}
      var loop=ev.target.closest('[data-loop]');
      if(loop){
        ev.stopPropagation();stopPlay();LOOP=loop.dataset.loop;
        TAGSIG=LAB_SIG='';layerUI();kick();
        var focus=HOST.querySelector('[data-loop="'+LOOP+'"]');if(focus)focus.focus({preventScroll:true});
        return;
      }
      var rb=ev.target.closest('[data-rack-view],[data-rack-flow],[data-rack-trace]');
      if(rb){
        ev.stopPropagation();
        if(rb.hasAttribute('data-rack-view'))rackView(rb.dataset.rackView);
        else if(rb.hasAttribute('data-rack-flow')){
          showLayers(rb.dataset.rackFlow);
          rackView(g.DC3DRack.info.model.tech==='RDHX'?'back':g.DC3DRack.info.tray?'tray':'back');
        }else rackTrace();
        return;
      }
      var kb=ev.target.closest('[data-kp3],[data-kp3k],[data-kp3a]');
      if(kb&&KPI){
        ev.stopPropagation();
        var ki=kb.getAttribute('data-kp3'),kk=kb.getAttribute('data-kp3k');
        if(ki)kpiGo(ki===KPI.id?null:ki,KPI.kpi);
        else if(kk)kpiGo(null,kk===KPI.kpi?null:kk);
        else if(kb.getAttribute('data-kp3a')==='open')TC.open('kpi');
        else if(kb.dataset.kp3a==='rack'&&KPI.q&&KPI.q.location){
          var slot=KPI.q.location.slot;
          chooseCabinet(slot);showLayers('power');rackView('back');
        }
        else kpiMode(false);
        return;
      }
      var jump=ev.target.closest('[data-jump]');if(jump){ev.stopPropagation();visit(jump.getAttribute('data-jump'));return;}
      var inb=ev.target.closest('[data-in3],[data-in3a],[data-in3s]');
      if(inb){
        ev.stopPropagation();
        if(inb.hasAttribute('data-in3'))enterInside(inb.getAttribute('data-in3'));
        else if(inb.hasAttribute('data-in3s')){stopInPlay();insideStep(+inb.getAttribute('data-in3s'));}
        else{var ia=inb.getAttribute('data-in3a');
          if(ia==='back')exitInside();else if(ia==='prev'){stopInPlay();insideStep(INSIDE.step-1);}else if(ia==='next'){stopInPlay();insideStep(INSIDE.step+1);}else if(ia==='play')inPlay();
          else if(ia==='menu'){INMENU=!INMENU;insideMenu();}}
        return;
      }
      var pc=ev.target.closest('[data-proc]');
      if(pc){
        ev.stopPropagation();var pid=pc.dataset.proc,cur=LAYERS.selected(),full=cur.length===LAYERS.list().length;
        if(pid==='all'||pid==='none')showLayers(pid);
        else if(ev.ctrlKey||ev.metaKey||ev.shiftKey){if(full)showLayers(pid);else showLayers(pid,true);}
        else showLayers(pid);
        return;
      }
      var act=ev.target.closest('[data-layer-act],[data-layer-set]');
      if(act){
        ev.stopPropagation();
        if(act.hasAttribute('data-layer-set'))showLayers(act.dataset.layerSet);
        else if(act.dataset.layerAct==='menu'){
          MENU=!MENU;layerUI();
          var mb=HOST.querySelector(MENU?'[data-layer]':'[data-layer-act="menu"]');if(mb)mb.focus({preventScroll:true});
        }else togglePlay();
        return;
      }
      var lb = ev.target.closest('[data-k3]'); if (lb) { ev.stopPropagation(); go(lb.getAttribute('data-k3')); return; }
      var b = ev.target.closest('button'); if (!b || !HOST.contains(b)) return; ev.stopPropagation();
      if(b.hasAttribute('data-tour-go')){ guideClick(b.getAttribute('data-tour-go')); return; }
      if ((TOUR||RACKOPEN) && (b.hasAttribute('data-m3') || /^(reset|top)$/.test(b.getAttribute('data-c3')))) {TC.stopFlow();FIRE='normal';clearTour();home();}
      if (b.hasAttribute('data-m3')) { setMode(+b.getAttribute('data-m3'), true); return; }
      var tg = b.getAttribute('data-t3'); if(tg==='night')NIGHT_T=1-NIGHT_T;else if (tg==='lab'){if(TOUR==='floor')SLABEL=!SLABEL;else LBL=!LBL;} else if(tg==='rot'){stopPlay();ROT=!ROT;} else if(tg==='flow'){MENU=!MENU;layerUI();if(MENU)HOST.querySelector('[data-layer]').focus({preventScroll:true});return;}
      var c3 = b.getAttribute('data-c3');
      if(c3==='tray'){rackView(TRAYOUT?'front':'tray');return;}
      if(KPI&&c3==='reset'){kpiGo(null,KPI.kpi);return;}
      if (c3 === 'reset') home(); else if (c3 === 'top') planView(); else if (c3 === 'in') zoomBy(-.4); else if (c3 === 'out') zoomBy(.4);
      else if (c3 === 'info') HOST.classList.toggle('cap-on');
      else if (c3 === 'rack') { if(RACKOPEN)openRack(false); else guideClick('rack'); }
      var ly = b.getAttribute('data-l3');
      if (ly === 'prev' && STUDY) preview({ n: STUDY.best.n, b: STUDY.best.b });
      else if (ly === 'back') preview(null);
      else if (ly === 'open') openStudy();
      else if (ly === 'apply' && PREV && TC.commit) { var n = PREV.n; preview(null, true); TC.commit('floors', n); return; }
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
  function hasStudy() { return TC.cards.some(function (c) { return c.id === 'DC' && c.layoutPanel; }); }
  function openStudy() { if (!hasStudy()) return; if (CARD === 'DC') TC.open('layout'); else { TC.route(['DC', 'layout']); TC.render(); } }
  function toolbar() {
    if (!HOST) return;
    HOST.querySelector('.tc3-tb').innerHTML = '<span class="tc3-seg" role="group" aria-label="' + te(['View', '视图']) + '">' + [[1, ['Exterior', '外观']], [2, ['Inside', '内部']], [4, ['Floors', '分层']]].map(function (b) {
      return '<button type="button" data-m3="' + b[0] + '" aria-pressed="' + (MODE === b[0]) + '"' + (MODE === b[0] ? ' class="on"' : '') + '>' + te(b[1]) + '</button>'; }).join('') + '</span>' +
      '<button type="button" data-t3="flow" class="tc3-tg"></button>' + tog('lab', TOUR==='floor'?SLABEL:LBL, ['Labels', '标注']) + tog('night', !!NIGHT_T, ['Night','夜景']) + tog('rot', ROT, ['Orbit', '自动旋转']) +
      (g.DC3DInside ? '<button type="button" data-in3a="menu" class="tc3-inbtn' + (INSIDE ? ' on' : '') + '" aria-expanded="' + INMENU + '"><span class="l">' + te(['How it works inside', '内部如何运行']) + '</span><span class="s">' + te(['How it works', '运行原理']) + '</span> ▾</button>' : '');
    HOST.querySelector('.tc3-tr').innerHTML = (SCN && SCN.meta.rack ? [['rack', IC.rack, RACKOPEN ? ['Close the rack', '关闭机柜'] : ['Look inside a rack', '查看机柜内部']]] : []).concat([['info', IC.info, ['About this model', '关于本模型']], ['reset', IC.reset, ['Reset view', '复位视角']], ['top', IC.plan, ['Plan view', '俯视图']], ['in', IC.zin, ['Zoom in', '放大']], ['out', IC.zout, ['Zoom out', '缩小']]]).map(function (b) {
      return '<button type="button" data-c3="' + b[0] + '" title="' + te(b[2]) + '" aria-label="' + te(b[2]) + '">' + b[1] + '</button>'; }).join('');
    HOST.querySelector('.tc3-hint').textContent = t(TOUCHY ? ['Swipe sideways to turn · pinch to zoom · tap equipment for its panel', '左右滑动旋转 · 双指缩放 · 点按设备打开面板'] :
      ['Drag to turn · right-drag to pan · Ctrl + scroll to zoom · click equipment for its panel', '拖动旋转 · 右键拖动平移 · Ctrl+滚轮缩放 · 点击设备打开面板']);
    CV.setAttribute('aria-label', t(['3D model of the facility; equipment opens its panel when clicked', '设施三维模型；点击设备打开其面板']));
    layerUI();layoutBadge(); stepBadge();
  }
  function tog(k, on, lab) { return '<button type="button" class="tc3-tg' + (on ? ' on' : '') + '" data-t3="' + k + '" aria-pressed="' + on + '">' + te(lab) + '</button>'; }
  function lang() { return g.I18N ? g.I18N.lang() : 'en'; }
  function storeys(n) { return n + ' ' + t(n > 1 ? ['storeys', '层'] : ['storey', '层']); }
  function bldgs(b) { return b + ' ' + t(b > 1 ? ['buildings', '栋'] : ['building', '栋']); }
  function layoutBadge() {
    var el = HOST && HOST.querySelector('.tc3-lay'); if (!el) return;
    if (!STUDY || !PLAN) { el.innerHTML = ''; return; }
    var d = STUDY.design, b = STUDY.best, cur = '<b>' + IC.lay + esc(bldgs(PLAN.b) + ' × ' + storeys(PLAN.n)) + '</b>', h;
    if (PREV) h = '<span class="pv">' + te(['Preview — not applied', '预览——未应用']) + '</span>' + cur + '<button type="button" data-l3="apply" class="pri">' + te(['Apply to the design', '应用到设计']) + '</button><button type="button" data-l3="back">' + te(['Back to the design', '返回设计']) + '</button>' + openB(['Layout study', '布局研究']);
    else if (d && b && (b.n !== d.n || b.b !== d.b)) {
      var dh = (d.site - b.site) / 1e4;
      h = cur + '<span>' + te(['Layout study: ', '布局研究：']) + '<b>' + esc(bldgs(b.b) + ' × ' + storeys(b.n)) + '</b>' + (dh > .05 ? te([' saves ' + F(dh, 1) + ' ha', '，节省' + F(dh, 1) + '公顷']) : '') + '</span><button type="button" data-l3="prev" class="pri">' + te(['Preview', '预览']) + '</button>' + openB(['Details', '详情']);
    } else h = cur + '<span class="okk">✓ ' + te(['matches the layout study', '与布局研究一致']) + '</span>' + openB(['Layout study', '布局研究']);
    el.innerHTML = h;
  }
  function openB(lab) { return hasStudy() ? '<button type="button" data-l3="open">' + te(lab) + '</button>' : ''; }
  function stepBadge() {
    var el = HOST && HOST.querySelector('.tc3-step'); if (!el) return;
    if (!STEP) { el.hidden = true; return; }
    el.hidden = false; el.innerHTML = '<b>' + (STEP.i + 1) + ' / ' + STEP.n + '</b> ' + te(STEP.t);
  }
  function caption() {
    var S = SCN, Mt = S.meta, n = S.n, R = CTX.R, el = R.el || {}, it = [];
    function add(v, w) { if (v) it.push(F(v) + ' ' + t(w)); }
    it.push(bldgs(Mt.nb) + ' × ' + storeys(Mt.nf));
    it.push(F(Mt.halls) + ' ' + t(['data halls', '个数据机房']) + (Mt.rooms ? t([' + ' + Mt.rooms + ' support rooms', ' + ' + Mt.rooms + '个辅助房间']) : ''));
    add(R.cap.racks, ['racks', '个机柜']); add(el.genTotal, ['generators', '台发电机']); add(el.txTotal, ['transformers', '台变压器']);
    add(n.tower, ['tower cells', '格冷却塔']); add(n.chiller, ['chillers', '台冷机']); add(n.dry, ['dry coolers', '台干冷器']); add(n.cdu, ['CDUs', '台CDU']); add(n.bess, ['BESS containers', '个储能集装箱']);
    var lg = [['p', ['Power', '供电']], ['c', ['Cooling', '制冷']], ['i', ['IT & network', 'IT与网络']], ['s', ['Safety & security', '消防安防']]].map(function (q) { return '<i style="--c:' + SYS[q[0]] + '">' + te(q[1]) + '</i>'; }).join('');
    HOST.querySelector('.tc3-cap').innerHTML = '<div class="l1"><b>' + te(PREV ? ['Layout preview', '布局预览'] : ['3D model of this design', '本设计三维模型']) + '</b> ' + esc(it.join(' · ')) + '</div><em>' + lg + '</em>' +
      '<div class="more">' + (CARD === 'DC' ? '' : '<span>' + te(['This slide\'s systems are in colour, the rest of the facility is greyed.', '本页系统以彩色显示，设施其余部分为灰色。']) + '</span>') +
      '<span>' + te(['Concept model. Equipment routes and room plans are illustrative. Use A12 to explore a study based on PDG JC2 in Bekasi.', '概念模型，设备走线与房间布置为示意。选择A12查看以勿加泗PDG JC2为参考的方案。']) + '</span>' +
      '<span>' + te(['Moving pulses show the flows: power, water, air, data, people and signals; a process step lights its own.', '流动的光点表示各类流程：电力、水、空气、数据、人员与信号；流程步骤点亮其对应部分。']) + '</span></div>';
  }
  function setMode(m, user) {
    if([1,2,4].indexOf(m)<0)m=2;stopPlay();
    if (user && SCN && (m === 4) !== (MODE === 4)) {
      var dy = SCN.meta.nf * EXP_FULL * .5 * (m === 4 ? 1 : -1), base = GOAL && GOAL.t ? GOAL : CAM;
      GOAL = { t: [base.t[0], Math.max(0, base.t[1] + dy), base.t[2]], d: base.d * (m === 4 ? 1.15 : 1 / 1.15), yaw: base.yaw, pit: base.pit };
    }
    if (user) {MODE_SET=true;CUT=255;SHV=null;} MODE = m; EXP_T = m === 4 ? EXP_FULL : 0; LAB_SIG = ''; HOVER = null;
    toolbar();if(SCN&&CTX)caption();kick();
  }
  function zoomBy(dz) { stopPlay(); GOAL = null; CAM.d = cl(CAM.d * Math.exp(dz), DMIN, DMAX); kick(); }
  function msg(m) { var el = HOST && HOST.querySelector('.tc3-msg'); if (!el) return; el.textContent = t(m); el.hidden = false; clearTimeout(MSG_T); MSG_T = setTimeout(function () { el.hidden = true; }, 1800); }

  /* ================================================================ pointer, wheel, keys, picking */
  function local(ev) {
    var r = CV.getBoundingClientRect(), x = (ev.clientX - r.left) / (r.width || 1), y = (ev.clientY - r.top) / (r.height || 1);
    return HOST.parentNode.classList.contains('tc-rotated') ? [y * SW3, (1 - x) * SH3] : [x * SW3, y * SH3];
  }
  var PTR = {}, DRAG = null;
  function ids() { return Object.keys(PTR); }
  function down(ev) {
    if (ev.pointerType === 'mouse' && ev.button > 2) return;
    try { CV.focus({ preventScroll: true }); } catch (x) { }
    stopPlay(); ACTIVE = true; PTR[ev.pointerId] = local(ev); try { CV.setPointerCapture(ev.pointerId); } catch (x) { }
    var I = ids();
    if (I.length === 1) DRAG = { t: Date.now(), moved: 0, pan: ev.button === 2 || ev.button === 1 || ev.shiftKey };
    else if (I.length === 2) DRAG = { t: 0, moved: 99, pinch: Math.hypot(PTR[I[0]][0] - PTR[I[1]][0], PTR[I[0]][1] - PTR[I[1]][1]), mid: [(PTR[I[0]][0] + PTR[I[1]][0]) / 2, (PTR[I[0]][1] + PTR[I[1]][1]) / 2] };
    GOAL = null; hideTip(); CV.classList.add('drag');
  }
  function panBy(dx, dy) { var k = CAM.d * .0016, cy = Math.cos(CAM.yaw), sy = Math.sin(CAM.yaw); CAM.t[0] += -cy * dx * k - sy * dy * k; CAM.t[2] += sy * dx * k - cy * dy * k; clampCam(); }
  function move(ev) {
    var p = local(ev);
    if (PTR[ev.pointerId] && DRAG) {
      var prev = PTR[ev.pointerId], I = ids(); PTR[ev.pointerId] = p;
      if (I.length >= 2 && DRAG.pinch) {
        var a = PTR[I[0]], b = PTR[I[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        CAM.d = cl(CAM.d * DRAG.pinch / Math.max(1, d), DMIN, DMAX); DRAG.pinch = d; panBy(m[0] - DRAG.mid[0], m[1] - DRAG.mid[1]); DRAG.mid = m;
      } else {
        var dx = p[0] - prev[0], dy = p[1] - prev[1]; DRAG.moved += Math.abs(dx) + Math.abs(dy);
        if (DRAG.pan || ev.shiftKey) panBy(dx, dy); else { CAM.yaw -= dx * .0055; CAM.pit = cl(CAM.pit + dy * .0045, .05, 1.53); }
      }
      kick(); return;
    }
    if (ev.pointerType !== 'touch') hoverAt(p, ev);
  }
  function up(ev) {
    var had = PTR[ev.pointerId]; delete PTR[ev.pointerId]; try { CV.releasePointerCapture(ev.pointerId); } catch (x) { }
    var I = ids();
    if (!I.length) { CV.classList.remove('drag'); if (DRAG && had && ev.type === 'pointerup' && DRAG.moved < 7 && Date.now() - DRAG.t < 700) clickAt(local(ev)); DRAG = null; }
    else if (I.length === 1) DRAG = { t: 0, moved: 99, pan: false };
    kick();
  }
  function wheel(ev) {
    var focus = !!(HOST.closest && HOST.closest('.tc-focus'));
    if (!(ev.ctrlKey || ev.metaKey || ACTIVE || focus)) { msg(['Hold Ctrl (⌘ on Mac) and scroll to zoom, or click the model first', '按住Ctrl（Mac为⌘）滚动缩放，或先点击模型']); return; }
    ev.preventDefault(); zoomBy((ev.deltaY * (ev.deltaMode === 1 ? 16 : 1)) * .0014);
  }
  function key(ev) {
    var k = ev.key, h = true;
    if (k === 'ArrowLeft') CAM.yaw += .12; else if (k === 'ArrowRight') CAM.yaw -= .12; else if (k === 'ArrowUp') CAM.pit = cl(CAM.pit + .08, .05, 1.53); else if (k === 'ArrowDown') CAM.pit = cl(CAM.pit - .08, .05, 1.53);
    else if (k === '+' || k === '=') zoomBy(-.25); else if (k === '-' || k === '_') zoomBy(.25); else if (k === '0' || k === 'Home') home(); else h = false;
    if (h) { stopPlay();ev.preventDefault(); ev.stopPropagation(); if(k!=='0' && k!=='Home')GOAL = null; kick(); }
  }
  function ray(p) {
    var e = eye(CAM), f = mm.norm(mm.sub3(CAM.t, e)), r = mm.norm(mm.cross(f, [0, 1, 0])), u = mm.cross(r, f), tn = Math.tan((CAM.fov||FOV) / 2), nx = p[0] / SW3 * 2 - 1, ny = 1 - p[1] / SH3 * 2;
    return { o: e, d: mm.norm([f[0] + (r[0] * nx * AR + u[0] * ny) * tn, f[1] + (r[1] * nx * AR + u[1] * ny) * tn, f[2] + (r[2] * nx * AR + u[2] * ny) * tn]) };
  }
  function pickAt(p) {
    if (!SCN) return null;
    var R = ray(p), o = R.o, iv = [1 / R.d[0], 1 / R.d[1], 1 / R.d[2]], best = null, bt = 1e9;
    SCN.picks.forEach(function (pk) {
      if (pk.f>CUT || (pk.L&&!maskFn(pk.L)) || !(pk.m & MODE) || ST4[pk.k * 4 + 3] > .5) return;
      var b = pk.b, oy = pk.f * EXP, t1, t2, tn, tx;
      t1 = (b[0] - o[0]) * iv[0]; t2 = (b[3] - o[0]) * iv[0]; tn = Math.min(t1, t2); tx = Math.max(t1, t2);
      t1 = (b[1] + oy - o[1]) * iv[1]; t2 = (b[4] + oy - o[1]) * iv[1]; tn = Math.max(tn, Math.min(t1, t2)); tx = Math.min(tx, Math.max(t1, t2));
      t1 = (b[2] - o[2]) * iv[2]; t2 = (b[5] - o[2]) * iv[2]; tn = Math.max(tn, Math.min(t1, t2)); tx = Math.min(tx, Math.max(t1, t2));
      if (tx >= Math.max(tn, 0) && tn < bt) { bt = tn; best = pk; }
    });
    if(best&&best.row){var row=best.row;var at=cl(Math.floor((o[2]+bt*R.d[2]-row.z)/row.w),0,row.n-1);return Object.assign({slot:SCN.cabinets[row.start+at]},best);}
    return best;
  }
  var HT = 0;
  function hoverAt(p, ev) {
    var now = Date.now(); if (now - HT < 30) return; HT = now;
    var hit = pickAt(p), key = hit ? keyOf(KIND[hit.k]) : null;
    if(hit&&hit.entry&&roomVisit()?.id!==hit.entry){CV.classList.add('hov');showText(ev,STOPS[hit.entry].slice(0,2).map(function(x,i){return x+(i?' — 点击进入室内':' — Click to enter the room');}));return;}
    if(hit && hit.slot){CV.classList.add('hov');showText(ev,cabinetName(hit.slot)+' · '+t(['Click to inspect','点击查看']));return;}
    if (hit && hit.tip) { if (key !== HOVER) { HOVER = key; kick(); } CV.classList.toggle('hov', !!key); showText(ev, hit.tip); return; }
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
  function clickAt(p) { var hit = pickAt(p); if (!hit) return; if(hit.entry&&roomVisit()?.id!==hit.entry){hideTip();visit(hit.entry);return;}if(hit.slot){if(RACKOPEN&&g.DC3DRack.info.slot===hit.slot)openRack(false);else chooseCabinet(hit.slot);return;}if(KIND[hit.k]==='rackopen'){openRack(false);toolbar();kick();return;} var key = keyOf(KIND[hit.k]); if (key) go(key); }
  function go(key) { hideTip(); HOVER = null; if (key.indexOf('/') > 0) { var q = key.split('/'); TC.route([q[0], q[1]]); TC.render(); return; } TC.open(key); }
  /* labels: one per panel of the slide, at the best anchor visible in this view */
  function bestAnchor(kind) { var list = SCN.anch[kind], best = null; if (!list) return null; list.forEach(function (a) { if ((a.m & MODE) && !(ROOFOFF && a.p[1] > SCN.meta.BH - .5 && a.m === 7) && (!best || a.pri > best.pri)) best = a; }); return best; }
  function labelList() {
    if(KPI){
      var kv=KPI.kpi&&KPI.vals.find(function(v){return v.id===KPI.kpi;});
      return KPI.pts.filter(function(q){return (q.m&MODE)&&q.f<=CUT&&(q.id===KPI.id||(!KPI.q||!KPI.q.cam.local)&&(!kv||g.DC3DKpi.usedBy(kv,q))&&
          (!KPI.q||Math.hypot(q.p[0]-KPI.q.p[0],q.p[1]-KPI.q.p[1],q.p[2]-KPI.q.p[2])<KPI.q.cam.d*.42));})   /* close to a meter only its neighbours are named */
        .map(function(q){return {key:'',kind:'kpi',nm:q.name,kp:q.id,no:q.pt,it:q.it,on:q.id===KPI.id,a:{f:q.f,p:q.p}};});
    }
    if(TOUR==='floor'){
      var used={},out=[];
      SCN.meta.stops.forEach(function(q){
        if(q.mod!==BUILD||q.f!==LEVEL||!/^(hall|store|workshop|control|staging|office|ups|mmr|exchange)$/.test(q.id)||used[q.id])return;
        used[q.id]=true;out.push({key:'',kind:'room',nm:STOPS[q.id].slice(0,2),stop:q.id,a:{f:q.f,p:q.t}});
      });
      return out;
    }
    if(!FLOWK && (CARD==='DC'||LAYERS.filtered())){
      var single=LAYERS.selected(), ids=single.length===1?(single[0]==='liquid'?coolingRoute():g.DCFlowLayers.byId[single[0]].route):
        (MODE===1?['gate','grid','front','gen','reject']:['grid','hall','noc','chiller','gen','exchange']);
      var guides=[];
      ids.forEach(function(id){
        var q=SCN.meta.stops.find(function(s){return s.id===id && (s.mod<0||s.mod===BUILD||s.id==='noc') && (s.f<0||s.f===LEVEL||s.id==='mmr'||s.id==='noc');});
        if(!q||!STOPS[id]||id==='distribution'&&SCN.meta.stops.some(function(v){return v.id==='exchange'&&v.mod===BUILD&&v.f===LEVEL;})||ROOFOFF&&q.t[1]>=SCN.meta.BH&&/^(drybank|waterPump|reject)$/.test(id))return;
        var label=id==='grid'?[SCN.meta.kv+' kV intake',SCN.meta.kv+' kV进线']:STOPS[id].slice(0,2);
        guides.push({key:'',kind:'room',nm:label,stop:id,a:{f:q.f,p:q.t}});
      });
      return guides;
    }
    var seen = {}, out = [], only = Object.keys(HOTS).length > 0;
    LABEL_ORDER.forEach(function (kind) { var key = keyOf(kind); if (!key || seen[key] || (only && !HOTS[key] && !UNITNO[key]) || (FLOWK && FLOWK.indexOf(key) < 0)) return; var a = bestAnchor(kind); if (!a) return; seen[key] = 1; out.push({ key: key, kind: kind, a: a }); });
    return out;
  }
  function labels() {
    var box = HOST.querySelector('.tc3-labs'), sig = [LBL, SLABEL, ROOFOFF, LOOP, TOUR, MODE, CARD, lang(), SIG, Object.keys(HOTS).length, RACKOPEN, KPI ? [KPI.id, KPI.kpi, KPI.it, CUT] : ''].join('|');
    if (sig === LAB_SIG) return; LAB_SIG = sig;
    LABS = (KPI||(TOUR==='floor'?SLABEL:LBL)) && SCN && !RACKOPEN && !INSIDE && (!TOUR||TOUR==='floor') ? labelList() : [];
    box.innerHTML = LABS.map(function (l, i) {
      var no = UNITNO[l.key] || '', c = SYS[SYS_OF[l.kind] || 'o'], nm = l.nm?t(l.nm):nameOf(l.key, l.kind, true); l.no = l.kp ? l.no : no;
      if(l.kp)return '<div class="tc3-lab tc3-kl'+(l.it?' it':'')+(l.on?' on':'')+'"><i class="tc3-ln"></i><button type="button" data-kp3="'+l.kp+'" class="tc3-bx" title="'+esc(nm)+'"><b>'+l.no+'</b><span>'+esc(nm)+'</span></button></div>';
      if(l.stop)return '<div class="tc3-lab"><i class="tc3-ln"></i><button type="button" data-jump="'+l.stop+'" class="tc3-bx"><span>'+esc(nm)+'</span></button></div>';
      return '<div class="tc3-lab" data-k3="' + esc(l.key) + '" data-i="' + i + '"><i class="tc3-ln"></i><span class="tc3-bx" title="' + esc(nm) + '"><b style="background:' + c + '">' + esc(no || '•') + '</b><span>' + esc(nm) + '</span></span></div>';
    }).join('');
    LABS.forEach(function (l, i) { l.el = box.children[i]; l.w = 0; });
  }
  function placeLabels(VP) {
    if (!LABS.length&&!LIT) { LABRC = []; return; }
    var placed = LABRC = [], k = 1 / Math.max(.2, SCALE), lift0 = 22 * k;
    ['.tc3-tb', '.tc3-tr', '.tc3-proc', '.tc3-cap', '.tc3-hint', '.tc3-lay', '.tc3-step', '.tc3-guide', '.tc3-route', '.tc3-layers', '.tc3-layer-hint', '.tc3-circuit', '.tc3-layer-list', '.tc3-kpi'].forEach(function (s) { var u = HOST.querySelector(s); if (u && u.offsetWidth && !u.hidden) placed.push([u.offsetLeft, u.offsetTop - CV.offsetTop, u.offsetLeft + u.offsetWidth, u.offsetTop + u.offsetHeight - CV.offsetTop]); });
    var pts = LABS.map(function (l) { var a = l.a, v = mm.xf(VP, [a.p[0], a.p[1] + (a.f||0) * EXP, a.p[2]]); return { l: l, v: v }; });
    pts.sort(function (a, b) { return (b.l.on ? 1 : 0) - (a.l.on ? 1 : 0) || a.v[3] - b.v[3]; });
    if (KPI) pts.forEach(function (q) { q.y = q.v[3] > .1 ? -q.v[1] / q.v[3] : 9; }), pts.sort(function (a, b) { return (b.l.on ? 1 : 0) - (a.l.on ? 1 : 0) || a.y - b.y; });   /* letters stand above their points: the highest has the least room */
    function fits(c, me, near) { var e = near ? 0 : 5; return c[1] >= 4 && c[0] >= 4 && c[2] <= SW3 - 4 && !placed.some(function (o) { return o !== me && c[0] < o[2] + e && c[2] > o[0] - e && c[1] < o[3] + 3 && c[3] > o[1] - 3; }); }
    pts.forEach(function (q) {
      var l = q.l, v = q.v, el = l.el;
      if (v[3] <= .1) { el.style.display = 'none'; return; }
      var x = (v[0] / v[3] + 1) / 2 * SW3, y = (1 - v[1] / v[3]) / 2 * SH3;
      if (x < -40 || x > SW3 + 40 || y < 30 || y > SH3 + 20) { el.style.display = 'none'; return; }
      el.style.display = '';
      if (!l.w) { var bx = el.lastChild; el.classList.remove('mini'); l.w = bx.offsetWidth; l.h = bx.offsetHeight; el.classList.add('mini'); l.wm = bx.offsetWidth; el.classList.remove('mini'); }
      var r = null, lift = lift0, dx = 0, mini = false, c, tries;
      if(l.nm&&!l.kp){
        for(tries=0;tries<4&&!r;tries++){lift=lift0+tries*(l.h+3); dx=12*k-l.w/2;c=[x-l.w/2,y-lift-l.h,x+l.w/2,y-lift];if(fits(c))r=c;}
        if(!r){el.style.display='none';return;}
      }
      for (tries = 0; tries < 12 && !r && !(l.kp && !l.on); tries++) { lift = lift0 + Math.floor(tries / 2) * (l.h + 5); dx = tries % 2 ? -(l.w - 24 * k) : 0; c = [x - 12 * k + dx, y - lift - l.h, x - 12 * k + dx + l.w, y - lift]; if (fits(c)) r = c; }
      for (tries = 0; tries < 7 && !r && l.no && !l.kp; tries++) { lift = lift0 * (.6 + tries * .7); dx = 0; mini = true; c = [x - 12 * k, y - lift - l.h, x - 12 * k + l.wm, y - lift]; if (fits(c)) r = c; }
      if (l.kp && !r) { mini = true;   /* a meter: its letter on top of the line, else directly left or right of it, else on the point itself */
        for (tries = 0; tries < 55 && !r; tries++) { var up = tries < 18 ? tries : (tries - 18) >> 1; lift = lift0 * (up === 1 ? .3 : .6 + Math.max(0, up - 1) * .35); dx = tries < 18 ? 0 : tries % 2 ? 12 * k : 12 * k - l.wm; if (tries === 54) { lift = -l.h / 2; dx = 12 * k - l.wm / 2; } c = [x - 12 * k + dx, y - lift - l.h, x - 12 * k + dx + l.wm, y - lift]; if (fits(c, null, true)) r = c; }
      }
      if (!r) { el.style.display = 'none'; return; }
      placed.push(r); el.classList.toggle('mini', mini); if (l.kp && mini) { q.r = r; q.x = x - 12 * k; q.dx = dx; }
      el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; el.style.setProperty('--l', lift.toFixed(1) + 'px'); el.style.setProperty('--dx', dx.toFixed(1) + 'px');
    });
    /* meters: every one has its letter by now. Write out the names that have room beside the letter */
    if (KPI && !HOST.classList.contains('sm')) pts.forEach(function (q) {
      var l = q.l, r = q.r; if (!r) return;
      [q.dx, 24 * k - l.w].some(function (dx) {
        var c = [q.x + dx, r[1], q.x + dx + l.w, r[3]]; if (!fits(c, r)) return false;
        r[0] = c[0]; r[2] = c[2]; l.el.classList.remove('mini'); l.el.style.setProperty('--dx', dx.toFixed(1) + 'px'); return true;
      });
    });
  }
  function resize() {
    var r = CV.getBoundingClientRect(); if (!r.width) return false;
    if (HOST.parentNode.classList.contains('tc-rotated')) r = {width:r.height,height:r.width};
    var dpr = Math.min(g.devicePixelRatio || 1, LITE ? 1.25 : 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr), sc = Math.min(1, Math.sqrt((LITE ? 1.6e6 : 3.2e6) / Math.max(1, w * h)));
    w = Math.max(64, Math.round(w * sc)); h = Math.max(32, Math.round(h * sc));
    if (CV.width !== w || CV.height !== h) { CV.width = w; CV.height = h; }
    var s = r.width / SW3;
    /* overlay text in screen pixels whatever the slide scale: 12.5 px (11.5 px on small screens) */
    if (Math.abs(s - SCALE) > .002) { var sheet = HOST.classList.contains('tight'); SCALE = s; HOST.style.setProperty('--fz', ((r.width < 700 ? 11.5 : 12.5) / s).toFixed(2) + 'px'); HOST.classList.toggle('sm', r.width < 560); HOST.classList.toggle('narrow',r.width<1090);HOST.classList.toggle('tight',r.width<765); LABS.forEach(function (l) { l.w = 0; });
      if (KPI && sheet !== HOST.classList.contains('tight')) kpiGo(KPI.id, KPI.kpi); }   /* the meter panel moved: beside the model or below it */
    return true;
  }
  function want() { return !!(RD && !RD.lost && HOST && HOST.isConnected && ON && INVIEW && !document.hidden && SCN); }
  function kick() { DIRTY = true; if (!RUN && want()) { RUN = true; LASTT = 0; g.requestAnimationFrame(frame); } }
  function step(dt) {
    var moving = false;
    if(RACKOPEN){
      if(DOOR<1&&(STILL||!GOAL||!GOAL.legs||GOAL.time>GOAL.duration*.66)){DOOR=STILL?1:cl(DOOR+dt*1.38,0,1);moving=true;}
      if(PULL!==(TRAYOUT?1:0)){PULL=STILL?(TRAYOUT?1:0):cl(PULL+dt*1.53*(TRAYOUT?1:-1),0,1);moving=true;}
    }
    if(NIGHT!==NIGHT_T){NIGHT=STILL?NIGHT_T:cl(NIGHT+dt*1.55*(NIGHT_T?1:-1),0,1);moving=true;}
    if(PLAY&&!GOAL&&!PANEL_OPEN){PLAY.time+=dt;moving=true;if(PLAY.time>=5.8){followNext();}}
    if (GOAL && GOAL.legs) {flyFrame(dt);moving=true;}
    else if (GOAL) {
      var k = STILL ? 1 : 1 - Math.exp(-dt * 7), dy = angTo(CAM.yaw, GOAL.yaw);
      for (var i = 0; i < 3; i++) CAM.t[i] += (GOAL.t[i] - CAM.t[i]) * k;
      CAM.fov=(CAM.fov||FOV)+((GOAL.fov||FOV)-(CAM.fov||FOV))*k;
      CAM.d += (GOAL.d - CAM.d) * k; CAM.yaw += dy * k; CAM.pit += (GOAL.pit - CAM.pit) * k;
      if (Math.abs(GOAL.d - CAM.d) < GOAL.d * .004 && Math.abs(dy) < .002 && Math.abs(GOAL.pit - CAM.pit) < .002 && Math.hypot(GOAL.t[0] - CAM.t[0], GOAL.t[2] - CAM.t[2]) < .05) GOAL = null;
      moving = true;
    }
    if (ROT && !DRAG&&!PANEL_OPEN) { CAM.yaw += dt * .1; moving = true; }
    if (Math.abs(EXP - EXP_T) > .02) { EXP += (EXP_T - EXP) * (1 - Math.exp(-dt * 6)); moving = true; } else EXP = EXP_T;
    if (!STILL) TIME += dt;
    return moving;
  }
  function frame(ts) {
    if (!want()) { RUN = false; return; }
    var dt = LASTT ? Math.min(.3, (ts - LASTT) / 1000) : .016; LASTT = ts;
    var moving = step(dt), busy = moving || !!DRAG || DIRTY, anim = !STILL, gap = busy ? 0 : (PANEL_OPEN?80:LITE ? 50 : 33);
    if (ts - LASTDRAW >= gap) { if (resize()) { labels(); var VP = draw(); placeLabels(VP); tagsFrame(VP);pinFrame(VP); } LASTDRAW = ts; DIRTY = false; }
    if (!busy && !anim) { RUN = false; return; }
    g.requestAnimationFrame(frame);
  }

  /* ================================================================ people, vehicles, birds (sim3d-life.js), moved every frame */
  var TRAYOUT=false, RACKOPEN = false, ATYPES = ['person', 'worker', 'operator', 'inspector', 'car', 'truck', 'bird'], AAB = {}, TAGSIG = '', TAGL = [], LABRC = [];
  IC.rack = '<svg viewBox="0 0 24 24"><rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M8.5 7h7M8.5 10h7M8.5 13h7M8.5 16h7"/><circle cx="9.5" cy="7" r=".4"/></svg>';
  function regActors() { try { var A = GE.ACT(); ATYPES.forEach(function (k) { RD.actMesh(k, A[k]); AAB[k] = new ArrayBuffer(32 * 128); }); } catch (er) { console.error(er); } }
  function prepA(a) { if (a.cum || !a.pts) return; var c = [0], s = 0; for (var i = 1; i < a.pts.length; i++) { s += Math.hypot(a.pts[i][0] - a.pts[i - 1][0], a.pts[i][1] - a.pts[i - 1][1], a.pts[i][2] - a.pts[i - 1][2]); c.push(s); } a.cum = c; a.len = s || .01; }
  function actorsFrame() {
    if (!SCN || !SCN.actors || !RD.act) return;
    var lists = {}; ATYPES.forEach(function (k) { lists[k] = []; });
    SCN.actors.forEach(function (a, ai) {
      if (a.f>CUT || !maskFn(a.L) || !lists[a.type]) return;
      var x, y, z, yaw, ph = 0, motion=0;
      if (a.circle) { var c = a.circle, an = TIME * a.spd + (a.t0 || 0) * 6.283; x = c[0] + Math.cos(an) * c[3]; z = c[2] + Math.sin(an) * c[3]; y = c[1] + Math.sin(an * 2.3 + ai) * 1.2; yaw = Math.atan2(-Math.sin(an), Math.cos(an)); ph = TIME * 10 + ai; }
      else {
        prepA(a);
        var len = a.len, v = Math.max(.01, a.spd), s = 0, dir = 1, mv = true;
        if (a.mode === 'still') mv = false;
        else if (a.mode === 'loop') s = (((TIME * v) + (a.t0 || 0) * len) % len + len) % len;
        else { var tm = len / v, hold = a.hold || 0, cyc = 2 * tm + 2 * hold, tt = ((TIME + (a.t0 || 0) * cyc) % cyc + cyc) % cyc;
          if (tt < tm) s = tt * v; else if (tt < tm + hold) { s = len; mv = false; } else if (tt < 2 * tm + hold) { s = len - (tt - tm - hold) * v; dir = -1; } else { s = 0; mv = false; dir = -1; } }
        var cu = a.cum, i = 1; while (i < cu.length - 1 && cu[i] < s) i++;
        var p0 = a.pts[i - 1], p1 = a.pts[i], fr = cl((s - cu[i - 1]) / Math.max(1e-6, cu[i] - cu[i - 1]), 0, 1);
        x = p0[0] + (p1[0] - p0[0]) * fr; y = p0[1] + (p1[1] - p0[1]) * fr; z = p0[2] + (p1[2] - p0[2]) * fr;
        var dx = (p1[0] - p0[0]) * dir, dz = (p1[2] - p0[2]) * dir; yaw = a.yaw != null ? a.yaw : (Math.abs(dx) + Math.abs(dz) > 1e-6 ? Math.atan2(dx, dz) : (a.lastYaw || 0)); if(a.type==='person'||a.type==='worker'){
          if(!mv)yaw+=.78*Math.sin(TIME*.75+a.ph);
          if(a.lastYaw!=null) {
            var angle=yaw-a.lastYaw,dt=Math.max(0,Math.min(.35,TIME-a.lastTime));
            yaw=a.lastYaw+Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*7));
          }
          motion=mv?Math.min(1,v*.43+.47):0;
          ph=TIME*v*5.19/Math.max(.36,motion)+a.ph;
        }
        a.lastYaw=yaw; a.lastTime=TIME;
      }
      if(!a.circle && a.type!=='truck' && a.type!=='car'){
        // The discharge view represents a vacated enclosure, not a safe exposure demonstration.
        if(!INSIDE&&fireZone()&&fireZone().agent&&GST[SCN.gid.agent*4]>0){
          var hazard=fireZone().halls[0].bounds;
          if(x>=hazard[0]&&x<=hazard[3]&&z>=hazard[2]&&z<=hazard[5]&&y>=hazard[1]-.09&&y<=hazard[4])return;
        }
        var eyePos=eye(CAM), offset=[x-eyePos[0],y+.91+(a.f||0)*EXP-eyePos[1],z-eyePos[2]];
        var forward=mm.norm(mm.sub3(CAM.t,eyePos)), dist=mm.dot(offset,forward);
        if(dist< -1.2 || Math.hypot(offset[0],offset[1],offset[2])>1.46*dist+2) return;
      }
      lists[a.type].push([x, y + (a.f || 0) * EXP, z, yaw, a.col, a.sc || 1, ph, motion]);
    });
    ATYPES.forEach(function (k) {
      var L2 = lists[k], n = L2.length; if (!AAB[k] || AAB[k].byteLength < n * 32) AAB[k] = new ArrayBuffer(Math.max(32 * 128, n * 64));
      var f = new Float32Array(AAB[k]), u = new Uint8Array(AAB[k]);
      L2.forEach(function (q, i) { var o = i * 8, b = i * 32; f[o] = q[0]; f[o + 1] = q[1]; f[o + 2] = q[2]; f[o + 3] = q[3]; u[b + 16] = q[4][0]; u[b + 17] = q[4][1]; u[b + 18] = q[4][2]; u[b + 19] = 255; f[o + 5] = q[5]; f[o + 6] = q[6]; f[o + 7] = q[7]; });
      RD.actors(k, AAB[k], n);
    });
  }
  /* tags along the lit flows: what goes in and what comes out at each piece of equipment */
  function tagsFrame(VP) {
    var box = HOST.querySelector('.tc3-tags'); if (!box) return;
    if(!LIT||KPI&&KPI.q&&KPI.q.cam.local||TOUR==='zoneMap'||TOUR==='annunciator'||GOAL&&GOAL.legs){if(TAGL.length)box.innerHTML='';TAGL=[];TAGSIG='';return;}
    var sig = !RACKOPEN && FLOWS && SCN && SCN.tags ? Object.keys(LIT).join(',') + '|' + TOUR + '|' + lang() + '|' + SIG : '';
    if (sig !== TAGSIG) {
      TAGSIG = sig; TAGL = [];
      if (!sig) { box.innerHTML = ''; return; }
      var current=roomVisit();
      var list = SCN.tags.filter(function (q) {
        if(SCN.stationRooms){
          var room=SCN.stationRooms.find(function(o){
            var p=q.p,b=o.b;return p[0]>=b[0]&&p[0]<=b[3]&&p[1]<=b[4]&&p[2]>=b[2]&&p[2]<=b[5];
          });
          if((room||current)&&(room||null)!==current)return false;
        }
        return maskFn(q.L) && LIT[q.gr] && GST[q.gr*4]>0 && q.f<=CUT && (!TOUR || q.mod<0 || q.mod===BUILD); })
        .sort(function(a,b){function distance(o){return Math.hypot(o.p[0]-CAM.t[0],o.p[1]-CAM.t[1],o.p[2]-CAM.t[2]);}return distance(a)-distance(b);}).slice(0,TOUR?5:22);
      box.innerHTML = list.map(function (q) { return '<span class="tc3-tag">' + te(q.t) + '</span>'; }).join('');
      TAGL = list.map(function (q, i) { return { q: q, el: box.children[i] }; });
    }
    if (!TAGL.length) return;
    var placed = LABRC.slice(), k = 1 / Math.max(.2, SCALE);
    TAGL.map(function (o) { var v = mm.xf(VP, [o.q.p[0], o.q.p[1] + o.q.f * EXP, o.q.p[2]]); return { o: o, v: v }; }).sort(function (a, b) { return a.v[3] - b.v[3]; }).forEach(function (r) {
      var el = r.o.el, v = r.v;
      if (v[3] <= .1 || (TOUR && v[3] > CAM.d*1.65) || !maskFn(r.o.q.L)) { el.style.display = 'none'; return; }
      var x = (v[0] / v[3] + 1) / 2 * SW3, y = (1 - v[1] / v[3]) / 2 * SH3;
      if (x < 0 || x > SW3 || y < 40 || y > SH3 - 20) { el.style.display = 'none'; return; }
      el.style.display = ''; var w = el.offsetWidth || 200 * k, h = el.offsetHeight || 24 * k, rc = [x - w / 2, y + 10 * k, x + w / 2, y + 10 * k + h];
      if (placed.some(function (q) { return rc[0] < q[2] + 4 && rc[2] > q[0] - 4 && rc[1] < q[3] + 3 && rc[3] > q[1] - 3; })) { el.style.display = 'none'; return; }
      placed.push(rc); el.style.transform = 'translate(' + rc[0].toFixed(1) + 'px,' + rc[1].toFixed(1) + 'px)';
    });
  }
  /* the rack you can open: door swings out, the modules show; the camera stands in the cold aisle in front of it; the data card lists the platform */
  var RETURN_VIEW=null, DOOR=0, PULL=0;
  function cabinetFrame(){
    if((!RACKOPEN&&!meterCabinet())||!g.DC3DRack.info)return null;
    var I=g.DC3DRack.info,b=I.box,off=I.f*EXP,east=I.side<0;
    var a=DOOR*DOOR*(3-2*DOOR);
    return {min:[b[0]-.034,b[1]+off-.002,b[2]-.0001],max:[b[3]+.034,b[4]+off+.002,b[5]+.0001],
      hinge:[b[east?3:0],b[east?5:2],(1-a)*105*PI/180,PULL],show:PULL,pull:I.side*I.model.stroke*(1-PULL*PULL*(3-2*PULL))};
  }
  function cabinetName(q){
    return 'B'+(q.mod+1)+' · '+t(['Floor ','楼层 '])+(q.f+1)+' · '+t(['Row ','列 '])+q.row+' · '+t(['Rack ','机柜 '])+q.number;
  }
  function sameFloor(){return SCN.cabinets.filter(function(q){return q.mod===BUILD && q.f===LEVEL;});}
  function chooseCabinet(slot){
    if(!SCN||!SCN.cabinets||!SCN.cabinets.length)return;
    var list=sameFloor();
    if(!slot&&!list.length&&TOUR&&CUT!==255){
      msg(['No IT cabinets on this floor. Choose a data hall floor.','此楼层无机柜，请选择设有数据机房的楼层。']);return;
    }
    slot=slot||(onlyFlow()==='liquid'&&list.find(function(q){return q.hd;}))||list[0]||SCN.cabinets.find(function(q){return q.mod===BUILD;})||SCN.cabinets[0];
    if(!RACKOPEN){
      TC.stopFlow();
      var prev={kpi:KPI&&[KPI.id,KPI.kpi],tour:TOUR,mode:MODE,build:BUILD,level:LEVEL,cut:CUT,
        view:{t:CAM.t.slice(),d:CAM.d,pit:CAM.pit,yaw:CAM.yaw,fov:CAM.fov||FOV}};
      FIRE='normal';clearTour();RETURN_VIEW=prev;
    }
    BUILD=slot.mod;LEVEL=slot.f;
    var info=g.DC3DRack.select(SCN,slot);RD.updateCabinet(info.buffers);
    DOOR=STILL?1:0;PULL=0;
    openRack(true);
  }
  function restoreCabinetView(){
    var prev=RETURN_VIEW;RETURN_VIEW=null;DOOR=PULL=0;
    if(!prev){CUT=255;home();return;}
    LEVEL=prev.level;BUILD=prev.build;CUT=prev.cut;
    setMode(prev.mode);
    if(prev.kpi){kpiMode(true,prev.kpi[0],prev.kpi[1]);return;}
    if(prev.tour)visit(prev.tour);
    else{
      flyTo(prev.view);tourUI();
    }
  }
  /* In-place cabinet inspection. The service position illustrates the internal path.
     No actions are sent to equipment and the assessment is untouched. */
  var SHELF='front',PINS=[];
  function hasDoor(){return !!(SCN&&SCN.meta.rearDoor);}
  function onlyFlow(){var s=LAYERS.selected();return s.length===1?s[0]:'';}
  function rackTrace(){
    if(LOOP==='fw')LOOP='both';
    INMENU=false;insideMenu();
    var slot=sameFloor().find(function(q){return q.hd;})||SCN.cabinets.find(function(q){return q.mod===BUILD&&q.hd;})||SCN.cabinets.find(function(q){return q.hd;});
    if(!RACKOPEN||onlyFlow()==='liquid'&&!g.DC3DRack.info.hd)chooseCabinet(onlyFlow()==='liquid'?slot:null);
    if(!RACKOPEN)return;
    var I=g.DC3DRack.info;
    rackView(onlyFlow()==='liquid'&&I.model.tech==='RDHX'?'back':I.tray?'tray':'back');
  }
  function rackView(id){
    var I=g.DC3DRack.info;
    if(!RACKOPEN||!I)return;
    if(id==='front'){openRack(true);return;}
    if(!I.tray&&(id==='tray'||id==='plate'))return;
    var b=I.box,s=I.side,d=I.model,m=d.marks,cs=id==='plate'?m.fin:id==='ports'?m.inQD||m.feedA:null;
    SHELF=id;TRAYOUT=id==='tray'||id==='plate';
    ROT=false;SHV=null;
    if(STILL)PULL=TRAYOUT?1:0;
    var p=cs?cs.p.slice():TRAYOUT?I.tray.slice():[b[s>0?3:0]-.02*s,(b[1]+b[4])*.5,(b[2]+b[5])*.5];
    p[1]+=I.f*EXP_T;
    var v={t:p,d:1.48,yaw:PI*.5*s-.055,pit:.032,fov:1.44};
    if(id==='tray'){
      p[0]-=.304*s;p[1]+=.048;
      v.d=1.7;v.yaw=-1.34+(s<0?PI:0);v.pit=1.01;v.fov=.55;
    }else if(id==='plate'){
      v.d=.54;v.yaw=-1.31+(s<0?PI:0);v.pit=.98;v.fov=Math.max(.37,Math.min(.55,(d.focus[3]+.10)*1.92));
    }else if(id==='ports'){
      v.d=.69;v.yaw=PI*.5*s-.29;v.pit=.19;v.fov=.76;
    }else if(id==='back'){v.d=1.06;v.fov=2*Math.atan((b[4]-b[1]+.73)/2.12);}
    flyTo(v);rackGuide();kick();
  }
  function rackGuide(){
    if(!RACKOPEN)return;
    var I=g.DC3DRack.info,d=I.model,M=d.marks,sel=onlyFlow(),wet=d.tech==='DLC',hx=d.tech==='RDHX',imm=d.tech==='IMM';
    var face=SHELF, tray=face==='tray'||face==='plate',title,copy,marks=[],card=HOST.querySelector('.tc3-rack'),panel=card.querySelector('.tc3-reading');
    if(!panel)return;
    function pin(id,en,zh,color){if(M[id])marks.push({id:id,t:[en,zh],c:color||'#b8e5ee'});}
    var inC='#49edce',outC='#ff8c91',net='#ccadff',power='#ffd27b';
    if(face==='front'){
      title=['Installed cabinet','在用机柜'];
      copy=wet?['Liquid enters at the rear. Each compute tray takes a branch. Inspect the connectors or pull out a tray to follow it to the chips.','冷却液由机柜背面进入，各计算托盘并联取液。查看接头或拉出托盘，沿管路追踪至芯片。']:
        hx?['Fans cool the chips. A water coil behind the servers removes heat from the outgoing air. Choose Rear to see the coil.','风扇为芯片散热。机柜背面的水盘管从排风吸热。选择背面查看盘管。']:
        imm?['Dielectric fluid surrounds compatible electronics and carries heat to an isolated exchanger.','绝缘液包围兼容电子元件，并将热量带至隔离式换热器。']:
        ['Front intake → fans → heat sinks and memory → rear exhaust. Open a tray to inspect the board.','前部进风 → 风扇 → 散热片与内存 → 后部排风。拉出托盘查看主板。'];
    }else if(!tray){
      if(sel==='network'){
        title=['Server link','服务器链路'];copy=['From the meet-me room the wired route passes the distribution switches and rack switch. A receive port accepts frames. A transmit port sends traffic back.','有线链路从互联室经汇聚交换机和机柜交换机连接服务器，接收端口接收帧，发送端口向上游回传。'];
        pin('rx','Receive','接收',net);pin('tx','Transmit','发送','#ffacd0');
      }else if(sel==='power'||!wet&&!hx&&!imm){
        title=['Power distribution','配电'];
        copy=d.feeds===1?(d.shelf?['A single AC feed supplies the rectifier shelf and DC busbar.','单路交流输入供给整流电源架与直流母排。']:['A single rack PDU supplies the server power supplies.','单路机架PDU向服务器电源供电。']):d.shelf?['A and B feed the power shelves. Rectifiers convert AC to DC. A vertical busbar supplies the compute and switch trays, then board regulators supply each chip.','A、B路向电源架供电。整流器将交流变成直流，经垂直母排送至计算与交换托盘，再由板上稳压器为芯片供电。']:
          ['The A and B strips feed separate power supplies. The server converts AC to DC and regulates the board voltage. Network ports remain on separate wired links.','A、B配电条分别接入独立电源。电源将交流转为直流，主板再稳压。网口使用独立有线链路。'];
        pin('feedA','Feed A','A路',power);pin('feedB','Feed B','B路','#82bcff');pin('dcbar','DC bus','直流母排',power);
      }else if(hx){
        title=['Rear-door heat exchanger','后门换热器'];
        copy=['Chilled water feeds finned tubes. Server exhaust crosses the fins and transfers heat to the water. Cooler air leaves the door and warmer water returns to the plant.','冷水流入翅片管。热排风掠过翅片，将热量传给水。空气降温后从后门排出，升温后的水返回冷站。'];
        pin('inlet','Water supply','冷水供水',inC);pin('coil','Finned coil','翅片盘管');pin('return','Warm return','温水回水',outC);
      }else if(imm){
        title=['Dielectric circuit','绝缘液回路'];copy=['The fluid absorbs heat directly from submerged parts. The exchanger transfers that heat to facility water across a solid boundary.','绝缘液直接吸收浸没部件的热量。通过换热器壁面将热量传给设施水。'];
      }else if(face==='ports'){
        title=['Dry-break couplings','自封式快接'];
        copy=['Two couplings serve each branch. The supply connection feeds a tray distributor. The return fitting collects warmed liquid. Isolation valves close when disconnected.','每条支路设一对接头。供液接头连接托盘分配器，回液接头汇集温液。接头断开时自封阀关闭。'];
        pin('inQD','Supply coupling','供液快接',inC);pin('outQD','Return coupling','回液快接',outC);
      }else{
        title=['Rack manifolds','机柜分集水器'];
        copy=['The CDU pump supplies the cool header. Parallel branches feed the trays. The warm header collects the returns for the CDU plate exchanger. A sensor cable monitors for leaks.','CDU泵向分水器供液。多条支路并联进入托盘，经集水器返回CDU板式换热器。底部感测线监测漏液。'];
        pin('inlet','Supply ↓','供液 ↓',inC);pin('inQD','Quick disconnect','快接');pin('return','Return ↑','回液 ↑',outC);pin('leak','Leak sensor','漏液检测','#b4e494');
      }
    }else if(face==='plate'){
      title=wet?['Heat transfer at the chip','芯片换热']:imm?['Immersed processor','浸没式处理器']:['Air-cooled heat sink','风冷散热器'];
      copy=wet?['Heat crosses the chip lid and thermal interface into the copper base. Coolant spreads into parallel channels, picks up heat from the fins and rejoins the outlet plenum. The electronics stay dry.','热量经芯片顶盖和导热界面传入铜底板。冷却液分流到并联微通道，从翅片吸热后汇入出口腔，电子元件保持干燥。']:
        imm?['The dielectric fluid takes up heat from the processor heat spreader and returns through the primary exchanger.','绝缘液吸收处理器均热板的热量，返回一次侧换热器。']:
        ['The processor transfers heat through a thermal interface to a metal base. Fins spread that heat over a larger area. Air between the fins carries it towards the rear.','处理器经导热界面将热量传至金属底座。翅片增加散热面积，流经翅片间的空气将热量带往机柜后部。'];
      if(wet){pin('plenumIn','Inlet','入口',inC);pin('channels','Flow channels','流道');pin('plenumOut','Outlet','出口',outC);}else pin('fin',imm?'Fluid bath':'Cooling fins',imm?'浸没槽':'散热片');
    }else if(sel==='power'){
      title=['Power on the board','板上供电'];copy=['The tray connector feeds voltage regulators. The regulators supply the processor and memory rails. Pulses represent delivered energy, not AC waveform or electron motion.','托盘电源接口接入稳压器。稳压器为处理器及内存电源轨供电。脉冲表示能量传送，不能表示交流波形或电子运动。'];
      pin('power','Voltage regulators','稳压器',power);pin('gpu','GPU','GPU');pin('cpu','CPU','CPU');
    }else if(sel==='network'){
      title=['Wired data path','有线数据通路'];copy=['Violet shows incoming data from the rack switch to the NIC and host. Pink traces the return. The internal bus carries data electrically. The external link may use fibre or copper.','紫色表示从机柜交换机经网卡进入主机的数据，粉色表示回程。板内总线使用电信号，外部链路可用光纤或铜缆。'];
      pin('nic','NIC • RX / TX','网卡 • 收发',net);pin('cpu','Host','主机');
    }else if(sel==='control'){
      title=['Telemetry','设备监测'];copy=['Board sensors report temperature and health through the management controller. Monitoring software aggregates alarms for the control room.','板载传感器经管理控制器上报温度及运行状态。监控软件汇总报警并送至监控室。'];
      pin('cpu','CPU sensor','CPU传感器','#b4e494');pin('nic','Management link','管理链路','#b4e494');
    }else if(wet&&sel!=='air'&&sel!=='heat'){
      title=['Direct-to-chip cooling','芯片冷板液冷'];
      copy=['Teal branches supply the CPU and GPU cold plates. Heat passes through metal to the liquid. Coral branches collect the warmer coolant and carry it back to the rack. Fans cool the remaining air-cooled parts.','青绿色支路向CPU和GPU冷板供液。热量经金属壁传给液体，珊瑚红色支路汇集温液并返回机柜。其余风冷部件由风扇散热。'];
      pin('branchIn','Supply','供液',inC);pin('cpu','CPU','CPU');pin('gpu','GPU','GPU');pin('branchOut','Return','回液',outC);
    }else{
      title=imm?['Immersion cooling','浸没冷却']:['Air through the tray','托盘气流'];
      copy=imm?['The circulating dielectric fluid surrounds the electronics and removes heat from their surfaces.','循环绝缘液包围电子元件并从其表面带走热量。']:
        wet?['The fans move air past storage, networking and other air-cooled components. The CPUs and GPUs have a separate liquid circuit.','风扇推动空气流经存储、网络及其他风冷部件。CPU和GPU使用独立冷却液回路。']:
        hx?['Air crosses the heat sinks and memory. The rear-door coil picks up exhaust heat. The water stays in the door.','空气流经散热片及内存，后门盘管吸收热排风的热量。水只在后门内流动。']:
        ['Fans draw in cool air. It picks up heat at the fins and memory before leaving through the rear into the return aisle.','风扇吸入冷空气，从散热片和内存吸热，经机柜后部排入回风通道。'];
      if(!imm)pin('fan','Fan bank','风扇组',inC);pin(wet?'nic':'cpu',wet?'Network card':'CPU',wet?'网卡':'CPU');pin('memory','Memory','内存',outC);
    }
    var list=[['front',['Rack','机柜']],['back',[hx?'Rear coil':'Rear',hx?'后门盘管':'背面']]];
    if(wet)list.push(['ports',['Couplings','快接']]);
    if(I.tray)list.push(['tray',['Tray','托盘']],['plate',[wet?'Cold plate':imm?'Bath':'Fins',wet?'冷板':imm?'浸没槽':'翅片']]);
    var key=wet||hx||imm?'liquid':'air',off=!LAYERS.selected().length;
    var local=g.DCFlowLayers.byId[sel],relevant=local&&local.groups.some(function(id){return d.circuits[id];});
    panel.innerHTML='<div class="tc3-tabs">'+list.map(function(q){
      return '<button type="button" data-rack-view="'+q[0]+'" aria-pressed="'+(face===q[0])+'">'+te(q[1])+'</button>';
    }).join('')+'</div><strong>'+te(title)+'</strong><p>'+te(copy)+'</p>'+
      (marks.length?'<ol>'+marks.map(function(q,i){return '<li><i style="--dot:'+q.c+'">'+(i+1)+'</i>'+te(q.t)+'</li>';}).join('')+'</ol>':'')+
      ((off||local&&!relevant)?'<small>'+te(off?['Process overlays are off.','流程叠加已关闭。']:['This process is outside the selected rack.','所选流程位于此机柜之外。'])+'</small>':'')+
      (sel!==key?'<button type="button" data-rack-flow="'+key+'">'+te(wet?['Trace coolant','追踪冷却液']:hx?['Trace coil water','追踪盘管水流']:imm?['Trace bath fluid','追踪绝缘液']:['Trace air','追踪气流'])+' →</button>':'')+
      (wet&&sel==='liquid'&&SCN.meta.stops.some(function(o){return o.id==='exchange';})?'<button type="button" data-jump="exchange">'+te(['Follow return to CDU','跟随回液至CDU'])+' →</button>':'')+
      (tray?'<small>'+te(['Explanatory tray position. Routing and channel sizes are illustrative. Disconnect services before removal.','托盘位置及流道尺寸用于原理展示。拆卸前须断开各连接。'])+'</small>':'');
    var specs=card.querySelector('details');if(specs&&face!=='front')specs.open=false;
    var btn=card.querySelector('[data-c3=tray]');if(btn)btn.textContent=te(tray?['Return tray','收回托盘']:['Pull out tray','拉出托盘']);
    var pins=HOST.querySelector('.tc3-pins');
    pins.innerHTML=marks.map(function(q,i){return '<span style="--dot:'+q.c+'" title="'+te(q.t)+'">'+(i+1)+'</span>';}).join('');
    PINS=marks.map(function(q,i){return {a:M[q.id],el:pins.children[i]};});
    card.scrollTop=0;
  }
  function pinFrame(VP){
    if(!PINS.length)return;
    var I=g.DC3DRack.info,placed=[],view=RACKOPEN&&cabinetFrame();
    PINS.forEach(function(o){
      var pt=o.a.p,e=o.el;
      if(!view||GOAL||o.a.tray&&PULL<.9){e.hidden=true;return;}
      var v=mm.xf(VP,[pt[0]+(o.a.tray?view.pull:0),pt[1]+I.f*EXP,pt[2]]);
      var x=(v[0]/v[3]+1)*.5*SW3,y=(1-v[1]/v[3])*.5*SH3;
      e.hidden=v[3]<.05||x<14||y<43||x>SW3-14||y>SH3-14;
      if(e.hidden)return;
      var dy=0;while(placed.some(function(p){return Math.hypot(x-p[0],y+dy-p[1])<23;}))dy-=24;
      placed.push([x,y+dy]);
      e.style.transform='translate('+x.toFixed(1)+'px,'+(y+dy).toFixed(1)+'px) translate(-50%,-50%)';
    });
  }
  function openRack(on) {
    if (!SCN || !SCN.meta.rack) return;
    SHELF='front';TRAYOUT=false; RACKOPEN = !!on;if(STILL)PULL=0; SHV=null; HOST.classList.toggle("inspecting",RACKOPEN); var card = HOST.querySelector('.tc3-rack');
    if (RACKOPEN) {
      var b = SCN.meta.rack, f = (g.DC3DRack && g.DC3DRack.info && g.DC3DRack.info.f) || 0;
      if (MODE === 1) setMode(2);
      EXP=EXP_T; CUT=f; ROT=false;
      var side=g.DC3DRack.info.side;
      flyTo({t:[(side>0?b[0]:b[3])+.056*side,(b[1]+b[4])/2+f*EXP_T,(b[2]+b[5])/2],d:1.714,yaw:-PI/2*side+.063,pit:.045,fov:2*Math.atan((b[4]-b[1]+.51)/3.428)});
      renderRack(card);
    } else {card.hidden=true;restoreCabinetView();}
    LAB_SIG = ''; toolbar(); kick();
  }
  function renderRack(card) {
    var expanded=card.querySelector('details[open]'),scroll=card.scrollTop;
    var I = g.DC3DRack && g.DC3DRack.info, P = I && I.plat, cb = I && I.cab;
    var rows=sameFloor();
    var picker='<label>'+te(['Cabinet location','机柜位置'])+'<select data-cabinet>'+rows.map(function(q){return '<option value="'+q.index+'"'+(I.slot===q?' selected':'')+'>'+esc(cabinetName(q)+(q.hd?' • HD':''))+'</option>';}).join('')+'</select></label>';
    card.innerHTML = '<button class="tc3-dismiss" type="button" data-c3="rack" aria-label="'+te(['Close rack','关闭机柜'])+'">×</button>'+picker+'<b>' + esc(P ? t([P.en, P.zh]) : t(['Server rack', '服务器机柜'])) + '</b>' +
      '<div class="tc3-reading" aria-live="polite"></div><details><summary>'+te(['Equipment & sources','设备与资料'])+'</summary>'+
      (P ? '<span>' + esc([P.vendor, F(P.kw) + ' kW ' + t(['design', '设计']) + (P.kwPeak ? ' | ' + F(P.kwPeak) + ' kW ' + t(['peak', '峰值']) : ''), P.kg ? F(P.kg) + ' kg' : '', P.u ? P.u + 'U' : '', P.gpu ? P.gpu + ' GPU' : '', { DLC: t(['direct liquid cooling', '冷板液冷']), AIR: t(['air cooled', '风冷']), RDHX: t(['air + rear-door cooling', '风冷+背板换热']), IMM: t(['immersion', '浸没']) }[P.cool] || ''].filter(Boolean).join(' · ')) + '</span>' : '') +
      '<ul>' + (I ? I.mods.map(function (m2) { return '<li><b>' + m2.n + ' ×</b> ' + esc(t(m2.t)) + (m2.u > 1 ? ' (' + m2.u + 'U)' : '') + '</li>'; }).join('') : '') + '</ul>' +
      (cb ? '<span>' + te(['Cabinet: ', '机柜：']) + esc(t([cb.en, cb.zh])) + '</span>' : '') + (P && P.note ? '<i>' + esc(t(P.note)) + '</i>' : '') +
      '<span class="src">' + te(['Illustrative fit-out • ', '示意配置 • ']) + (I ? I.u+'/'+I.uMax+'U' : '') + (P && /^https:\/\//.test(P.src)?' · <a target="_blank" rel="noopener" href="'+esc(P.src)+'">'+te(['Reference','资料来源'])+' ↗</a>':'') + '</span>' +
      '</details><div class="tc3-actions">'+
      (I && I.tray?'<button type="button" data-c3="tray">'+te(['Pull out a tray • illustrative','拉出托盘 • 示意'])+'</button>':'') +
      '<button type="button" data-c3="rack">' + te(['Close rack', '关闭机柜']) + '</button></div>';
    var sources=card.querySelector('details');
    if(I.model.tech==='DLC'||I.model.tech==='RDHX')sources.insertAdjacentHTML('beforeend',
      '<span class="src">'+(I.model.gb?'<a href="https://docs.nvidia.com/dgx/dgxgb200-user-guide/hardware.html" target="_blank" rel="noopener">NVIDIA DGX GB ↗</a> · ':'')+
      (I.model.tech==='RDHX'?'<a href="https://www.vertiv.com/4afad1/globalassets/shared/dcd-user-manual-sl-11522_dcd_passive.pdf" target="_blank" rel="noopener">Vertiv DCD ↗</a>':
      '<a href="https://www.opencompute.org/documents/ocp-acs-liquid-cooling-cold-plate-requirements-pdf" target="_blank" rel="noopener">OCP ACS ↗</a> · <a href="https://www.vertiv.com/4aa4d5/globalassets/shared/vertiv-coolchip-cdu-600-operation-and-maintenance-guide-sl-07626.pdf#page=15" target="_blank" rel="noopener">Vertiv CDU ↗</a>')+'</span>');
    rackGuide();
    card.hidden = false;
    if(expanded)sources.open=true;
    card.scrollTop=scroll;
  }
  /* ================================================================ inside views (sim3d-inside.js, site v4.3)
     The campus scene is swapped for a small scene at real scale that explains one system step by step. The campus, its
     camera and view mode are kept and restored exactly on the way back. */
  var INSIDE = null, INMENU = false, INPLAY = null;
  function insideViews() { var L2 = g.DC3DInside ? g.DC3DInside.list : []; return L2.filter(function (v) { return v.cards.indexOf(CARD) >= 0; }).concat(L2.filter(function (v) { return v.cards.indexOf(CARD) < 0; })); }
  function insideMenu() {
    var m = HOST && HOST.querySelector('.tc3-inmenu'); if (!m) return;
    m.hidden = !INMENU; if (!INMENU) return;
    var mine = insideViews().filter(function (v) { return v.cards.indexOf(CARD) >= 0; });
    m.innerHTML = '<b>' + te(['How it works inside', '内部如何运行']) + '</b><small>' + te(['Step-by-step views at real scale', '按真实尺寸分步讲解']) + '</small>' +
      (!INSIDE&&SCN.meta.rack?'<button type="button" data-rack-trace>'+te(['Inspect the installed rack','检查本项目机柜'])+' →</button>':'')+
      insideViews().map(function (v) { return '<button type="button" data-in3="' + v.id + '"' + (INSIDE && INSIDE.id === v.id ? ' class="on"' : '') + '>' + te(v.name) + (mine.indexOf(v) >= 0 ? ' <i>' + te(['this slide', '本页']) + '</i>' : '') + '</button>'; }).join('');
  }
  function enterInside(id) {
    if (!g.DC3DInside || !SCN || !RD) return;
    var info = null; try { info = g.DC3DInside.build(id, CTX); } catch (er) { console.error(er); }
    if (!info) return;
    if (RACKOPEN) openRack(false);
    FIRE='normal';if (TOUR || KPI) clearTour();
    stopPlay(); if (TC.stopFlow) TC.stopFlow(); stopInPlay();
    if (!INSIDE) INSIDE = { campus: { SCN: SCN, CAM: { t: CAM.t.slice(), d: CAM.d, yaw: CAM.yaw, pit: CAM.pit, fov: CAM.fov }, MODE: MODE, CUT: CUT, EXP_T: EXP_T, ROT: ROT } };
    INSIDE.id = id; INSIDE.info = info; INSIDE.step = -1;
    SCN = info.S; RD.upload(SCN); SHV = null; TAGSIG = ''; LAB_SIG = ''; FLOWS = true; FLOWK = null; STEP = null; LIT = null; CUT = 255; EXP = EXP_T = 0; MODE = 2; ROT = false; INMENU = false;
    HOST.classList.add('insideview'); insideMenu();
    insideStep(-1, true); toolbar(); kick();
  }
  function exitInside(quiet) {
    if (!INSIDE) return; var c = INSIDE.campus; INSIDE = null; stopInPlay();
    SCN = c.SCN; RD.upload(SCN); SHV = null; TAGSIG = ''; LAB_SIG = ''; LIT = null; MODE = c.MODE; CUT = c.CUT; EXP_T = c.EXP_T; ROT = c.ROT;
    LAYERS.available(SCN); FLOWS = !!LAYERS.selected().length;
    HOST.classList.remove('insideview'); var p = HOST.querySelector('.tc3-in'); if (p) p.hidden = true; INMENU = false; insideMenu();
    if (quiet) { CAM = { t: c.CAM.t.slice(), d: c.CAM.d, yaw: c.CAM.yaw, pit: c.CAM.pit, fov: c.CAM.fov }; GOAL = null; } else GOAL = { t: c.CAM.t.slice(), d: c.CAM.d, yaw: c.CAM.yaw, pit: c.CAM.pit };
    toolbar(); kick();
  }
  function insideStep(i, now) {
    if (!INSIDE) return; var info = INSIDE.info, st = info.steps; i = Math.max(-1, Math.min(st.length - 1, i)); INSIDE.step = i;
    LIT = null;
    if (i >= 0) { var names = st[i][2]; LIT = {}; SCN.groups.forEach(function (gp, gi) { if (names.indexOf(gp.name) >= 0) LIT[gi] = 1; }); }
    TAGSIG = '';
    var v = i >= 0 ? st[i][3] : info.cam, goal = { t: v.t.slice(), d: v.d, yaw: v.yaw, pit: v.pit };
    if (now) { CAM = goal; GOAL = null; } else GOAL = goal;
    insidePanel(); kick();
  }
  function stopInPlay() { if (INPLAY) { clearTimeout(INPLAY); INPLAY = null; } }
  function inPlay() {
    if (INPLAY) { stopInPlay(); insidePanel(); return; }
    function next() { if (!INSIDE) { INPLAY = null; return; } var n = INSIDE.step + 1; if (n >= INSIDE.info.steps.length) { INPLAY = null; insidePanel(); return; } insideStep(n); INPLAY = setTimeout(next, STILL ? 5200 : 7000); }
    INPLAY = 1; next();
  }
  function insidePanel() {
    var p = HOST && HOST.querySelector('.tc3-in'); if (!p || !INSIDE) return;
    var info = INSIDE.info, st = info.steps, i = INSIDE.step, cur = i >= 0 ? st[i] : null;
    p.hidden = false;
    p.innerHTML = '<div class="tc3-in-h"><b>' + te(info.title) + '</b><button type="button" data-in3a="back" title="' + te(['Back to the campus', '返回园区']) + '">×</button></div>' +
      '<p class="tc3-in-i">' + te(info.intro) + '</p>' +
      '<ol class="tc3-in-s">' + st.map(function (s, k) { return '<li><button type="button" data-in3s="' + k + '"' + (k === i ? ' class="on" aria-current="step"' : '') + '><i>' + (k + 1) + '</i>' + te(s[0]) + '</button></li>'; }).join('') + '</ol>' +
      (cur ? '<div class="tc3-in-t"><b>' + (i + 1) + ' / ' + st.length + ' · ' + te(cur[0]) + '</b><span>' + te(cur[1]) + '</span></div>' : '<div class="tc3-in-t"><span>' + te(['Choose a step, or press Play. Hover over any part for what it does.', '选择步骤或按“播放”。将鼠标移到任意部件上可查看其作用。']) + '</span></div>') +
      '<div class="tc3-in-n"><button type="button" data-in3a="prev"' + (i <= 0 ? ' disabled' : '') + '>‹ ' + te(['Previous', '上一步']) + '</button><button type="button" data-in3a="play" class="pri">' + (INPLAY ? 'Ⅱ ' + te(['Pause', '暂停']) : '▶ ' + te(['Play', '播放'])) + '</button><button type="button" data-in3a="next"' + (i >= st.length - 1 ? ' disabled' : '') + '>' + te(['Next', '下一步']) + ' ›</button></div>' +
      (info.facts && info.facts.length ? '<ul class="tc3-in-f">' + info.facts.map(function (f) { return '<li>' + te(f) + '</li>'; }).join('') + '</ul>' : '') +
      '<button type="button" class="tc3-in-b" data-in3a="back">← ' + te(['Back to the campus', '返回园区']) + '</button>';
  }
  /* ================================================================ meters of ISO/IEC 30134 (sim3d-kpi.js, site v4.9)
     A mode of the campus view: every meter carries its letter; a KPI tile shows the meters of its formula, a meter moves the
     camera to its place. KPI = { id: chosen meter, kpi: chosen tile, pts, vals, k: kinds that keep their colour, it } */
  var KPI = null, METER_LOC = '';
  function meterCabinet(){return !!(KPI&&KPI.q&&KPI.q.id==='rpdu'&&KPI.q.location);}
  function kpiState(id, kpi) {
    var K = { id: null, kpi: null, pts: g.DC3DKpi.points(SCN, CTX, BUILD, LEVEL, METER_LOC), vals: g.DC3DKpi.values(CTX), k: null }, kv, q;
    K.it = (K.pts.find(function (p) { return p.it; }) || {}).id;
    kv = K.vals.find(function (v) { return v.id === kpi; }); q = K.pts.find(function (p) { return p.id === id; });
    if (kv) K.kpi = kv.id; if (q) { K.id = q.id; if (kv && !g.DC3DKpi.usedBy(kv,q)) K.kpi = null; }
    if (q) K.k = q.k; else if (kv) { K.k = {}; K.pts.forEach(function (p) { if (g.DC3DKpi.usedBy(kv,p)) for (var x in p.k) K.k[x] = 1; }); }
    K.q = q || null; return K;
  }
  /* the part of the picture that the buttons and the panel leave free: [x0, y0, x1, y1] in canvas units. The panel stands beside
     the model, on tablets and phones it is a sheet below it */
  function kpiFree() {
    var r = [0, 0, SW3, SH3], p = HOST.querySelector('.tc3-kpi');
    function top(u) { return u.offsetTop - CV.offsetTop; }
    ['.tc3-tb', '.tc3-tr', '.tc3-proc', '.tc3-layers'].forEach(function (s) {
      var u = HOST.querySelector(s); if (!u || !u.offsetWidth) return;
      if (top(u) < SH3 * .4) r[1] = Math.max(r[1], top(u) + u.offsetHeight); else r[3] = Math.min(r[3], top(u));
    });
    if (p.offsetWidth > SW3 * .6) r[3] = Math.min(r[3], top(p)); else r[2] = p.offsetLeft;
    r[3] = Math.max(r[3], r[1] + SH3 * .25); return r;
  }
  /* one meter: its camera stop, aimed so that the meter stands in the middle of the free part (36 px for the letter above it) */
  function kpiCam(v) {
    var r = kpiFree(), space = Math.max(.2, (r[3]-r[1])/SH3);
    var fov = v.local && space<.70 ? 2*Math.atan(Math.tan(v.fov/2)*Math.min(2.25,.72/space)) : v.fov;
    var w = v.d * 2 * Math.tan((fov || FOV) / 2), s = w * AR * (.5 - (r[0] + r[2]) / 2 / SW3), u = w * (.5 - (r[1] + (space<.65?8:36) / Math.max(.2, SCALE) + r[3]) / 2 / SH3), sp = Math.sin(v.pit), sy = Math.sin(v.yaw), cy = Math.cos(v.yaw);
    var t=[v.t[0]+cy*s+sp*sy*u,v.t[1]-Math.cos(v.pit)*u,v.t[2]-sy*s+sp*cy*u];
    // Aim into the free viewport without moving a validated aisle eye through a partition.
    var e=eye(v),dx=e[0]-t[0],dy=e[1]-t[1],dz=e[2]-t[2],d=Math.hypot(dx,dy,dz);
    return {t:t,d:d,yaw:Math.atan2(dx,dz),pit:Math.asin(dy/d),fov:fov};
  }
  /* all meters: seen from the side of the reset view, as close as the free part allows with every meter inside it. A campus of
     several buildings has its meters in one of them, so the camera may come much closer there */
  function kpiAll(v) {
    var r = kpiFree(), k = 1 / Math.max(.2, SCALE), e = HOST.classList.contains('sm') ? 0 : .06, sy = Math.sin(v.yaw), cy = Math.cos(v.yaw), i, b, c = { t: v.t.slice(), d: v.d, yaw: v.yaw, pit: v.pit }, near = v.d * (SCN.meta.nb > 1 ? .2 : .68);
    function move(dx, dy) { var w = c.d * 2 * Math.tan(FOV / 2) / SH3, a = -dx * w, e = dy * w / Math.max(.35, Math.sin(v.pit)); c.t = [c.t[0] + cy * a - sy * e, c.t[1], c.t[2] - sy * a - cy * e]; }
    function box() {
      var VP = matVP(c); b = [1e9, 1e9, -1e9, -1e9];
      KPI.pts.forEach(function (q) { var p = mm.xf(VP, q.p), x = (p[0] / p[3] + 1) / 2 * SW3, y = (1 - p[1] / p[3]) / 2 * SH3; b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; });
    }
    r = [r[0] + 14 * k + (r[2] - r[0]) * e, r[1] + 44 * k + (r[3] - r[1]) * e, r[2] - 14 * k - (r[2] - r[0]) * e, r[3] - 8 * k - (r[3] - r[1]) * e];   /* 44 px at the top for the letters */
    for (i = 0; i < 12; i++) {
      box(); c.d = cl(c.d * Math.max((b[2] - b[0]) / (r[2] - r[0]), (b[3] - b[1]) / (r[3] - r[1])), near, DMAX);
      box(); move((r[0] + r[2] - b[0] - b[2]) / 2, (r[1] + r[3] - b[1] - b[3]) / 2);
    }
    return c;
  }
  function kpiApply() {   /* floors, flows and texts of the present choice; the camera is left alone */
    var q = KPI.q; CUT = q && q.cam.f >= 0 ? q.cam.f : 255; SHV = null; LIT = null; TAGSIG = LAB_SIG = '';
    if (q) { LIT = {}; SCN.groups.forEach(function (gp, i) { if (gp.idle && q.w[gp.name]) LIT[i] = 1; }); }
    if(q&&q.location){
      var at=q.location;BUILD=at.b;LEVEL=at.f;METER_LOC=at.key;
      if(meterCabinet()){
        var rack=g.DC3DRack.select(SCN,at.slot,true);
        RD.updateCabinet(rack.buffers);
      }
    }
    kpiPanel();
  }
  function kpiGo(id, kpi, overview) {
    INMENU=false;insideMenu();hideTip();
    KPI = kpiState(id, kpi); kpiApply(); ROT = false;
    var q = KPI.q; setMode(q && q.roof ? 1 : 2);
    if (q) flyTo(kpiCam(q.cam),overview); else { home(); GOAL = kpiAll(HOMEV); }
    kick();
  }
  function kpiMode(on, id, kpi) {
    if (!g.DC3DKpi || !SCN || !HOST || (!on && !KPI)) return;
    if (!on) { clearTour(); setMode(2); home(); return; }
    if (INSIDE) exitInside(true);
    if (RACKOPEN) { RETURN_VIEW = null; RACKOPEN = false; }
    TC.stopFlow(); FIRE='normal';clearTour(); if(METER_LOC.split('-').slice(0,2).join('-')!==BUILD+'-'+LEVEL)METER_LOC=''; MENU = false; LAYERS.set(null); FLOWS = true;
    kpiGo(id, kpi);
  }
  function kpiPanel() {
    var p = HOST && HOST.querySelector('.tc3-kpi'); if (!p) return;
    HOST.classList.toggle('kpiview', !!KPI); p.hidden = !KPI; if (!KPI) { p.innerHTML = ''; return; }
    var a = document.activeElement, top = p.scrollTop, sel = '';
    if (a && p.contains(a)) ['data-kp3', 'data-kp3k', 'data-kp3a'].forEach(function (n) { if (a.hasAttribute(n)) sel = '[' + n + '="' + a.getAttribute(n) + '"]'; });
    p.innerHTML = g.DC3DKpi.panel(KPI, SCN.meta.nb); p.scrollTop = top;
    var li = p.querySelector('.tc3-ks button.on');
    if(li){
      li=li.parentNode;
      var head=p.querySelector('.tc3-in-h').offsetHeight;
      p.scrollTop=Math.min(Math.max(p.scrollTop,li.offsetTop+li.offsetHeight+10-p.clientHeight),Math.max(0,li.offsetTop-head-14));
    }else if(!KPI.kpi)p.scrollTop=0;
    if (sel && (a = p.querySelector(sel))) a.focus({ preventScroll: true });
  }
  function showText(ev, txt) {
    var o = tipEl(); if (!o || !o.t) return;
    var id = 'k3:tip:' + t(txt); if (o.t.__k !== id) { o.t.__k = id; o.t.innerHTML = '<b>' + esc(t(txt).split(' — ')[0]) + '</b>' + (t(txt).indexOf(' — ') > 0 ? '<span>' + esc(t(txt).split(' — ').slice(1).join(' — ')) + '</span>' : ''); }
    var wr = o.w.getBoundingClientRect(); o.t.hidden = false;
    var x = ev.clientX - wr.left + 18, y = ev.clientY - wr.top + 18; if (x + o.t.offsetWidth > wr.width - 8) x = ev.clientX - wr.left - o.t.offsetWidth - 14;
    o.t.style.left = Math.max(6, x) + 'px'; o.t.style.top = Math.max(6, y) + 'px';
  }

  /* ================================================================ API */
  function sigOf(c) {
    var R = c.R, el = R.el || {}, me = R.me || {}, cap = R.cap || {}, sp = R.sp || {}, hv = el.hv || {}, p = c.p || {};
    return JSON.stringify([p.tier,p.waterReuse,p.erfPct,p.pvKWp,p.hdPlat,p.stdPlat,p.cabinet,p.rackU,p.raised,me.cp,me.model&&me.model.cws,p.floors, p.rackW, p.rackD, p.prefab, p.battery, p.siteArea, p.phases, p.type, cap.racks, cap.hdR, cap.stdR, cap.itMW, el.useBusway,el.feedsPerRack,el.bwA,el.bwHdA,el.rowsHd, el.rowsStd, el.rowHd, el.rowStd, el.genTotal, el.genSize, el.txTotal, el.txSize,
      el.upsTotal, el.tanks, el.tankSize, el.bess && el.bess.containers, hv.kv, hv.circ, hv.ht && hv.ht.total, hv.ibt && hv.ibt.total, hv.mv && hv.mv.boards, sp.halls, sp.gfa, sp.elecRoom, sp.mechRoom, sp.siteNeed, sp.floorLoad,
      R.cool && R.cool.tech, R.cool && R.cool.airTech, me.chN, me.chR, me.chSize, me.ctN, me.ctR, me.dcN, me.dcR, me.cduN, me.cduR, me.cracN, me.cracR, me.iecN, me.iecR, me.term && [me.term.id, me.term.n, me.term.r], me.tesM3, me.pumps, R.fs && R.fs.gasZones]);
  }
  var STEL = null, LASTCARD = null;
  function rebuild(ctx) {
    var t0 = performance.now();
    FIRE='normal';LOOP='both';PLAN = LY.designPlan(ctx, PREV); SCN = SITE.build(ctx, PLAN); LAYERS.available(SCN); FLOWS=!!LAYERS.selected().length; RD.upload(SCN); SHV = null; RACKOPEN = false; TAGSIG = '';
    var rc0 = HOST && HOST.querySelector('.tc3-rack'); if (rc0) rc0.hidden = true;
    EXP_FULL = Math.max(SCN.meta.H * 1.35, 10);
    if (g.DC3D_DEBUG) console.log('3D build', Math.round(performance.now() - t0) + ' ms', SCN.nv + ' vertices');
  }
  function attach(stEl, ctx, card, view) {
    if (view !== '3d' || !ok()) { if (HOST && HOST.parentNode) HOST.parentNode.removeChild(HOST); if (stEl) stEl.classList.remove('tc-3don'); hideTip(); return; }
    if (!HOST) build();
    if (INSIDE) {   /* stay in the inside view when the same slide re-renders; leave it on a new slide or a changed design */
      if (card.id === CARD && sigOf(ctx) === DSIG) { STEL = stEl; stEl.classList.add('tc-3don'); stEl.appendChild(HOST); CTX = ctx; LASTCARD = card; TAGSIG = ''; toolbar(); insidePanel(); insideMenu(); kick(); return; }
      exitInside(true);
    }
    STEL = stEl; stEl.classList.add('tc-3don'); stEl.appendChild(HOST);
    var sameBasis=CTX&&CTX.key===ctx.key&&CTX.ckey===ctx.ckey,wasInspecting=!!TOUR||RACKOPEN;
    var air = ctx.R.cool && ctx.R.cool.airTech, newCard = card.id !== CARD || !SCN;
    AIRK = air === 'DX' ? 'crac' : (air === 'IEC' ? 'iec' : 'crah'); CARD = card.id; CTX = ctx;
    PIDS = {}; (TC.panelIds() || []).forEach(function (id) { PIDS[id] = 1; });
    HOTS = {}; CHG = {};
    Array.prototype.forEach.call(stEl.querySelectorAll('.tc-pfd .tc-hot[data-tco]'), function (h) { var k = h.getAttribute('data-tco'); if (!HOTS[k]) HOTS[k] = { n: h.getAttribute('aria-label') || '', d: h.getAttribute('data-tip') || '' }; if (h.classList.contains('tc-chg')) CHG[k] = 1; });
    UNITNO = {}; (card.units || []).forEach(function (u) { if (u && u.id && !UNITNO[u.id]) UNITNO[u.id] = u.no; });
    var sig = sigOf(ctx), rebuilt = false, oldFence = SCN && SCN.meta.fence;
    if (sig !== DSIG) { DSIG = sig; PREV = null; try { STUDY = LY.study(ctx); } catch (er) { console.error(er); STUDY = null; } }
    var full = sig + '|' + JSON.stringify(PREV);
    if (full !== SIG || !SCN) {
      try { rebuild(ctx); SIG = full; rebuilt = true; } catch (er) { console.error(er); SCN = null; }
      if (!SCN) { attach(stEl, ctx, card, '2d'); return; }
    }
    // Translating or redrawing the same card must not move the camera or
    // terminate a selected exercise, pulled tray, process step or inspection flight.
    if(!newCard&&!rebuilt&&sameBasis&&(wasInspecting||KPI||FLOWK)){
      LASTCARD=card;LAB_SIG=TAGSIG='';hideTip();
      if(RACKOPEN)renderRack(HOST.querySelector('.tc3-rack'));
      if(KPI){KPI=kpiState(KPI.id,KPI.kpi);kpiApply();}
      tourUI();toolbar();caption();insideMenu();kick();return;
    }
    if ((newCard||wasInspecting) && !MODE_SET) MODE = 2;
    var kp0 = KPI && !newCard ? KPI : null;
    FIRE='normal';METER_LOC='';BUILD=0;LEVEL=SCN.meta.nf-1;clearTour();
    EXP_T = MODE === 4 ? EXP_FULL : 0;
    var moved = rebuilt && oldFence && SCN.meta.fence.some(function (v, i) { return Math.abs(v - oldFence[i]) > Math.max(6, Math.abs(oldFence[i]) * .12); });
    if (newCard || !HOMEV || rebuilt || wasInspecting) home(true); else if (moved) home(false);
    FLOWK = null; LIT = null; STEP = null; LAB_SIG = ''; toolbar(); caption(); kick();
    LASTCARD = card;
    if (kp0) { if (rebuilt) kpiGo(kp0.id, kp0.kpi); else { KPI = kpiState(kp0.id, kp0.kpi); kpiApply(); layerUI(); } }   /* same slide, new language or value: keep the meters on screen */
  }
  function motion(on, still, lite, panel) { PANEL_OPEN=!!panel; ON = !!on; STILL = !!still; LITE = !!lite; if (!ON) { hideTip(); HOVER = null; } kick(); }
  // Route a process step through the selected building. A common utility or
  // ground-floor room may be on another level. Keep the user's starting point.
  var STEP_ORIGIN=null;
  function stepStop(keys,origin){
    var ids={grid:'grid',mvsg:'mv',cable:'mv',tx:'tx',lv:'ups',ups:'ups',battu:'ups',gen:'gen',fuel:'gen',fuelsys:'gen',
      o1:'ups',o2:'gen',o3:'gen',o4:'ups',o5:'gen',o6:'grid',bwy:'ports',rpdu:'ports',aipow:'ports',hall:'hall',airack:'hall',gpu:'hall',
      mmr:'mmr',crah:'coil',air:'aisle',crac:'coil',iec:'coil',aisle:'aisle',resair:'coil',rdhx:'coil',
      chwp:'pumps',pipes:'pumps',cwp:'pumps',chiller:'chiller',tower:'reject',dry:'drybank',fws:'waterPump',makeup:'reject',
      cdu:'exchange',manifold:'manifold',coolant:'exchange',firezone:'heads',vesda:'heads',preact:'valve',agent:'bottles',fMcp:'callPoint',fYard:'yardHydrant',fHose:'hose',fWarn:'gasPanel',
      fap:'fireRoom',monzone:'noc',bms:'noc',dcim:'noc',epms:'noc',firepump:'pump',secsite:'gate',access:'gate'};
    var order=(keys||[]).map(function(k){return ids[k];}).filter(Boolean);
    if(keys&&keys.indexOf('f5')>=0)order.unshift(keys.indexOf('agent')>=0?'bottles':'heads');
    if(keys&&keys.indexOf('firepump')>=0)order.unshift('pump');
    var exercise=fireStep(keys);
    if(exercise==='manual')order.unshift('callPoint');
    else if(exercise==='hydrant')order.unshift('yardHydrant');
    else if(exercise==='hose')order.unshift('hose');
    else if(exercise==='warn')order.unshift('gasPanel');
    if(keys&&keys.join(',')==='hall,ups')order.unshift('ports');
    order.push(origin.id);
    for(var i=0;i<order.length;i++){
      var key=order[i], stop=SCN.meta.stops.find(function(o){return o.id===key &&
        (o.mod<0||o.mod===origin.mod||key==='noc') && (o.f<0||o.f===origin.f||key==='mmr'||key==='noc');});
      if(stop)return stop;
    }
  }
  function flow(keys, info) {
    var k = keys && keys.length ? keys.slice() : null;
    if (INSIDE && k) exitInside(true);
    if((RACKOPEN || KPI) && k && HOST){clearTour();toolbar();}
    STEP = k && info ? info : null; stepBadge();
    if (String(k) === String(FLOWK)) return;
    if(k)FIRE='normal';
    if(!TOUR&&k&&fireStep(k)&&SCN&&SCN.fire){
      var dest=stepStop(k,{id:'floor',mod:BUILD,f:LEVEL});
      if(dest){TOUR=dest.id;STEP_ORIGIN={id:'',mod:BUILD,f:LEVEL};}
    }
    if(!k&&STEP_ORIGIN&&!STEP_ORIGIN.id){STEP_ORIGIN=null;TOUR=null;tourUI();}
    if(TOUR && SCN){
      if(k)stopPlay();
      if(k && !STEP_ORIGIN)STEP_ORIGIN={id:TOUR,mod:BUILD,f:LEVEL};
      if(STEP_ORIGIN){
        var origin=STEP_ORIGIN, focus=stepStop(k,origin);
        if(!k)STEP_ORIGIN=null;
        if(focus){
          TOUR=focus.id;BUILD=focus.mod<0?origin.mod:focus.mod;LEVEL=focus.f<0?origin.f:focus.f;
          CUT=focus.f<0?255:focus.f; SHV=null; LAB_SIG=TAGSIG='';
          FLOWK=k;LIT=litFor(k);
          if(!k){var use=STOPS[TOUR][2].split(' ');LIT={};SCN.groups.forEach(function(q,i){if(q.idle&&use.indexOf(q.name)>=0)LIT[i]=1;});}
          setMode(TOUR==='front'||TOUR==='gate'?1:2);
          flyTo(focus);tourUI();kick();return;
        }
      }
    }
    if(CUT!==255){CUT=255;SHV=null;}
    if (!k && FLOWK && SCN) home();
    FLOWK = k; LIT = litFor(k); LAB_SIG = '';
    if(HOST&&onlyFlow()==='fire')layerUI();
    if (FLOWK && SCN && !DRAG) {   /* frame the equipment and flows of the step; open the building when they are inside */
      var list = [], inside = false, outside = false;
      SCN.picks.forEach(function (pk) {
        var key = keyOf(KIND[pk.k]); if (!key || FLOWK.indexOf(key) < 0 || (pk.mod>=0 && pk.mod!==BUILD) || CONTEXT[KIND[pk.k]]) return;
        list.push(pk.b); if (pk.m & 1) outside = true; else inside = true;
      });
      if (LIT) SCN.paths.forEach(function (pa) {
        if (!LIT[pa.gr] || (pa.mod>=0 && pa.mod!==BUILD)) return; if (pa.L === 'int') inside = true;
        var b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; pa.pts.forEach(function (q) { for (var j = 0; j < 3; j++) { b[j] = Math.min(b[j], q[j]); b[j + 3] = Math.max(b[j + 3], q[j]); } }); list.push(b);
      });
      if (inside && MODE === 1) setMode(2);
      var b = boxOf(list), HK = ['hall', 'crah', 'crac', 'iec', 'cdu', 'aisle', 'air', 'airack', 'gpu', 'manifold', 'coolant', 'leak', 'rpdu', 'bwy', 'aipow', 'vesda', 'agent', 'preact', 'f1', 'f2', 'f5', 'access', 'resair', 'rdhx', 'floor'];
      var hs = false, OUTK = ['firepump', 'gen', 'fuel', 'fuelsys', 'chiller', 'tower', 'dry', 'grid', 'mvsg', 'tx', 'bess', 'tes', 'phe', 'trim', 'fws', 'chwp', 'liion'];
      if (SCN.meta.hall && FLOWK.some(function (k2) { return HK.indexOf(k2) >= 0; }) && !FLOWK.some(function (k2) { return OUTK.indexOf(k2) >= 0; })) { var mh = SCN.meta.hall; b = [mh[0] - 1, mh[1], mh[2] - 1, Math.min(mh[3], mh[0] + 20) + 1, mh[4] - 1, Math.min(mh[5], mh[2] + 22)]; inside = true; hs = true; if (MODE === 1) setMode(2); }
      if (FLOWK.length===1 && ['firezone','monzone','mmr'].indexOf(FLOWK[0])>=0) {
        var target={firezone:'heads',monzone:'noc',mmr:'mmr'}[FLOWK[0]];
        var local=SCN.meta.stops.find(function(q){return q.id===target && (q.mod<0 || q.mod===BUILD || target==='noc') && (target!=='heads'||q.f===SCN.meta.fTop);});
        if(local){
          CUT=local.f; SHV=null; setMode(2); flyTo({t:local.t.slice(),d:local.d*(target==='noc'?1:1.45),yaw:local.yaw,pit:local.pit});
          kick();return;
        }
      }
      if (b) { var hallStep = hs; var v = fitView(b, CAM.yaw, hallStep ? .62 : cl(CAM.pit, .42, .95), .66); v.d = hallStep ? cl(v.d, 18, 34) : Math.max(v.d, 26); GOAL = v; }
    }
    kick();
  }
  function preview(opt, quiet) {
    PREV = opt && opt.n ? { n: opt.n, b: opt.b } : null;
    if (PREV && STUDY && STUDY.design && PREV.n === STUDY.design.n && PREV.b === STUDY.design.b) PREV = null;
    if (!CTX || !STEL || !LASTCARD) return;
    if (quiet) return;
    attach(STEL, CTX, LASTCARD, '3d'); home(false);
  }
  g.addEventListener('resize', function () { setTimeout(kick, 180); });
  g.DC3D = { kpi: function (on, id, kpi) { if (on != null) kpiMode(on, id, kpi); return KPI ? { id: KPI.id, kpi: KPI.kpi, pts: KPI.pts } : null; },
    ok: ok, attach: attach, motion: motion, flow: flow, preview: preview, kick: function () { if (HOST && HOST.isConnected) kick(); }, icon: IC.cube,
    view: function (v) { if (v) { CAM = { t: (v.t || CAM.t).slice(), d: v.d || CAM.d, yaw: v.yaw != null ? v.yaw : CAM.yaw, pit: v.pit != null ? v.pit : CAM.pit }; GOAL = null; kick(); } return CAM; },
    inspectFire: function () {
      if (INSIDE) exitInside(true);
      if (!SCN || !SCN.fire) return;
      if (RACKOPEN) openRack(false);
      showLayers('fire');
      visit('fireRoom');
    },
    inspectStation: function (insideHall) {
      if (INSIDE) exitInside(true);
      if (!SCN) return;
      showLayers('power');
      visit(insideHall===true?(SCN.meta.kv===20?'intakeMV':'gisHall'):'grid',insideHall!==true);
    },
    mode: function (m) { setMode(m, true); },
    inside: function (id, step) { if (id) { if (!INSIDE || INSIDE.id !== id) enterInside(id); if (step != null) insideStep(step, true); } else exitInside(true); return INSIDE ? { id: INSIDE.id, step: INSIDE.step, steps: INSIDE.info.steps.length, nv: SCN.nv } : null; },
    lit: function (keys) { var L2 = litFor(keys); return L2 ? SCN.groups.filter(function (gp, i) { return L2[i]; }).map(function (gp) { return gp.name; }) : []; },
    find: function (kind) { if (!SCN) return null; var l = []; SCN.picks.forEach(function (pk) { if (KIND[pk.k] === kind && pk.mod <= 0) l.push(pk.b); }); return boxOf(l); }, step: function (keys) { flow(keys, keys ? { t: ['Test', 'Test'], i: 0, n: 1 } : null); }, rack: function (on) { if(on)chooseCabinet();else openRack(false); },
    state: function () { return { building:BUILD,level:LEVEL,stationRoom:roomVisit()?.id||null,openWalls:Object.keys(OPEN_SIDES),particles:NP+NW,wind:{cold:WINDCOUNT[0],warm:WINDCOUNT[1],rack:WINDCOUNT[2]},time:TIME,rackView:RACKOPEN?SHELF:null,cabinet:RACKOPEN&&g.DC3DRack.info?g.DC3DRack.info.slot:null,door:DOOR,pull:PULL,zone:TOUR||'campus',flowFilter:LAYERS.selected(),coolantLoop:LOOP,fireMode:FIRE,fireSelection:fireZone()&&[BUILD,LEVEL,!!fireZone().head,!!fireZone().agent],roofVisible:!ROOFOFF,night:NIGHT,playing:!!PLAY, flying:!!(GOAL&&GOAL.legs),tour:TOUR, cut:CUT, cam: CAM, mode: MODE, card: CARD, meta: SCN && SCN.meta, counts: SCN && SCN.n, nv: SCN && SCN.nv, study: STUDY, plan: PLAN && { n: PLAN.n, b: PLAN.b, L: PLAN.L, W: PLAN.W }, groups: SCN && SCN.groups.map(function (gp, i) { return gp.name + ':' + GST[i * 4].toFixed(2); }), paths: SCN && SCN.paths.reduce(function (o, pa) {  var nm = SCN.groups[pa.gr] ? SCN.groups[pa.gr].name : pa.gr; o[nm] = o[nm] || {}; o[nm][pa.mod || 0] = (o[nm][pa.mod || 0] || 0) + 1; return o; }, {}) }; } };
})(window);
