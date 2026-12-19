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
  var NAME = { sub: ['PLN substation', 'PLN变电站'], cable: ['Cable routes', '电缆路由'], mvsg: ['MV switchgear', '中压开关柜'], tx: ['Transformers', '变压器'], lv: ['LV switchboards + ATS', '低压配电柜+ATS'],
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
  var FOV = 30 * PI / 180, AR = 1860 / 840, CAM = { t: [0, 0, 0], d: 200, yaw: .62, pit: .56 }, GOAL = null, HOMEV = null, DMIN = 1.25, DMAX = 5000;
  var PANEL_OPEN=false;
  var MODE = 2, MODE_SET = false, EXP = 0, EXP_T = 0, EXP_FULL = 10, TIME = 0, FLOWS = true;
  var CARD = 'DC', CTX = null, AIRK = 'crah', PIDS = {}, HOTS = {}, CHG = {}, UNITNO = {}, FLOWK = null, STEP = null, HOVER = null;
  var ST4 = new Float32Array(NK * 4), GST = new Float32Array(NG * 4), LIT = null, LITD = {};
  var SUN = mm.norm([-.64,.82,.47]), SHV = null, SHOT = 0;
  var PMAX = 24000, PAB = new ArrayBuffer(PMAX * 20), PF = new Float32Array(PAB), PU = new Uint8Array(PAB);
  var SW3 = 1860, SH3 = 840, SCALE = 0, LBL = false, ROT = false, ON = false, INVIEW = true, STILL = false, LITE = false, ACTIVE = false;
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
    var e = eye(cm), V = mm.lookAt(e, cm.t, [0, 1, 0]), n = Math.max(.25, cm.d * .015), fa = cm.d * 9 + 3000;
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
  // A separate sample section keeps an understandable order even on an eight-building site.
  var ZONE='overview', SLABEL=true, NIGHT=0, NIGHT_T=0, PLAY=null;
  var CHAPTERS=[
    ['overview','Overview','总览'],['power','Power','供电'],['it','IT & fibre','IT与光纤'],
    ['cool','Cooling','制冷'],['fire','Fire','消防']
  ];
  function sectionZone(z){
    if(/^(sub|gen|ups)$/.test(z))return 'power';
    if(/^(mmr|noc|hall)$/.test(z))return 'it';
    if(/^(tower|chiller|cdu|crah|dry)$/.test(z))return 'cool';
    if(z==='sprk')return 'fire';
    return z;
  }
  function sectionCamera(z){
    var a=SCN.section.views[z]||SCN.section.views.overview;
    var dist=Math.max(a[3]/AR,a[4])/(2*Math.tan(FOV/2));
    return {t:a.slice(0,3),d:dist,yaw:a[5],pit:a[6]};
  }
  function sectionNarrative(){
    if(!SCN||!PLAN||MODE!==8)return '';
    if(ZONE==='overview')return t(['Typical section · choose a floor for the full campus layout','典型剖面 · 选择楼层查看全园区布局']);
    var G=PLAN.G, cp=G.me.cp||{}, s=cp.chws||14,ret=s+(cp.chwDT||8),air=G.air,
        v=G.el.lvV+' V',kv=SCN.meta.kv,feed=kv+' kV'+(G.el.hv.ibt?' → 150 kV':'')+(kv>20?' → 20 kV':'');
    var hyd=air==='WCCH'||air==='ACCH';
    var routes={
      power:[feed+' → '+v+' → UPS → A / B → racks',feed+' → '+v+' → UPS → A/B母线 → 机柜'],
      sub:[feed+' → '+v+' • protection, metering and voltage conversion',feed+' → '+v+' • 保护、计量及变压'],
      gen:['Standby · fuel → engine → alternator → transfer switch during utility loss','备用 · 市电失电时燃油 → 发动机 → 交流发电机 → 转换开关'],
      ups:[v+' AC → rectifier → DC link & battery → inverter → IT bus',v+' 交流 → 整流器 → 直流母线与电池 → 逆变器 → IT母线'],
      it:['Carrier fibre ⇄ meet-me room ⇄ core switch ⇄ server NIC','运营商光纤 ⇄ 互联室 ⇄ 核心交换机 ⇄ 服务器网卡'],
      mmr:['Wired fibre · purple IN / pink OUT · patch panel ⇄ core switch','光纤布线 · 紫色输入 / 粉色输出 · 配线架 ⇄ 核心交换机'],
      hall:['Select a cabinet to inspect the installed platform and tray layout.','点选机柜查看所选服务器平台与托盘布置。'],
      noc:SCN.section.levels===1?['Local monitoring · use Control room to enter the operations wing','本地监控 · 选择监控中心进入运维楼']:['Control room · equipment sensors → BMS / EPMS → operator consoles','监控中心 · 设备传感器 → BMS/EPMS → 操作员控制台'],
      cool:hyd?['Chilled water · '+s+' °C supply → coil → '+ret+' °C return → evaporator','冷冻水 · '+s+' °C供水 → 盘管 → '+ret+' °C回水 → 蒸发器']:
        air==='DX'?['Refrigerant · compressor → outdoor condenser → expansion valve → indoor coil','制冷剂 · 压缩机 → 室外冷凝器 → 膨胀阀 → 室内盘管']:
        ['Recirculated hall air and outside air exchange heat in separate channels.','机房循环空气与外界空气经独立通道换热。'],
      crah:['Cool air → server intakes → hot aisle → air handler','冷风 → 服务器进风口 → 热通道 → 空气处理机'],
      cdu:G.cool.tech==='IMM'?['Heat passes from the dielectric fluid to facility water through a separate loop.','介电液体通过独立回路向设施水传热。']:
        ['CDU · cold plates → warm coolant → plate exchanger → cold plates','CDU · 冷板 → 温冷却液 → 板式换热器 → 冷板'],
      chiller:['Water · '+ret+' °C in → '+s+' °C out · heat passes into the refrigerant','冷冻水 · '+ret+' °C进 → '+s+' °C出 · 热量传给制冷剂'],
      tower:air==='WCCH'?['Condenser water · warm to towers → heat to air → cool to condenser','冷却水 · 温水进塔 → 向空气散热 → 冷水回冷凝器']:
        ['Condenser · fans move air across the coil to reject heat outdoors.','冷凝器 · 风机驱动气流通过盘管，热量排至室外。'],
      dry:['Facility circuit · warm water → dry cooler → pump → CDU','设施回路 · 温水 → 干冷器 → 泵 → CDU'],
      fire:['Standby · tank → pump → valve station → sprinkler riser','备用 · 消防水池 → 消防泵 → 阀组 → 喷淋立管'],
      sprk:['Double interlock example · detection and pressure loss release the preaction valve.','双联锁示例 · 火灾探测与管道失压共同开启预作用阀。']
    };
    return t(routes[!hyd&&(ZONE==='chiller'||ZONE==='tower')?'cool':ZONE]||['','']);
  }
  function sectionUI(){
    if(!HOST)return;
    HOST.classList.toggle('section',MODE===8);
    HOST.classList.toggle('at-night',!!NIGHT_T);
    var el=HOST.querySelector('.tc3-chapters');
    if(MODE!==8){el.innerHTML='';if(!TOUR)HOST.querySelector('.tc3-route').textContent='';return;}
    HOST.querySelector('.tc3-route').textContent=sectionNarrative();
    el.innerHTML=CHAPTERS.map(function(q){
      return '<button type="button" data-zone="'+q[0]+'" aria-pressed="'+(q[0]===sectionZone(ZONE))+'">'+te(q.slice(1))+'</button>';
    }).join('')+'<button type="button" data-zone="play" aria-pressed="'+!!PLAY+'">'+
      (PLAY?'Ⅱ '+te(['Pause','暂停']):'▶ '+te(['Tour','导览']))+'</button>';
  }
  function sectionFocus(z,automatic){
    if(!SCN||!SCN.section||MODE!==8)return;
    if(!automatic)stopPlay();
    if(!SCN.section.views[z])z='overview';
    ZONE=z; if(ROT){ROT=false;toolbar();}LAB_SIG='';TAGSIG='';HOVER=null;
    flyTo(sectionCamera(z));sectionUI();kick();
  }
  function stopPlay(){
    if(!PLAY)return;
    PLAY=null;sectionUI();
  }
  function togglePlay(){
    if(PLAY){stopPlay();GOAL=null;return;}
    TC.stopFlow();
    var v=['power','sub','gen','ups','it','mmr','noc','hall','crah'];
    if(PLAN.G.liq)v.push('cdu','dry');
    v.push('cool','chiller','tower','fire','sprk','overview');
    PLAY={queue:v,time:0};sectionFocus(v.shift(),true);
  }
  function processZone(keys){
    var target={grid:'sub',tx:'power',mvsg:'power',lv:'ups',ups:'ups',battu:'ups',gen:'gen',cable:'power',
      o1:'ups',o2:'gen',o3:'power',o4:'power',o5:'gen',o6:'power',fuel:'power',fuelsys:'power',
      mmr:'mmr',hall:'hall',airack:'hall',gpu:'hall',aipow:'it',bwy:'hall',rpdu:'hall',
      chiller:'chiller',cw:'tower',chwp:'chiller',tower:'tower',makeup:'tower',cwp:'cool',wtreat:'cool',wue:'cool',
      dry:'dry',fws:'cool',chw:'cool',pipes:'cool',crac:'cool',iec:'cool',coolEff:'cool',trim:'cool',
      crah:'crah',resair:'crah',air:'it',aisle:'hall',cdu:'cdu',manifold:'it',coolant:'it',
      firepump:'fire',firezone:'fire',preact:'sprk',vesda:'it',agent:'it',fap:'it',monzone:'noc',
      noc:'noc',bms:'noc',epms:'noc',dcim:'noc',f1:'hall',f2:'it',f3:'it',f4:'sprk',f5:'hall',f6:'noc'};
    var matches=keys.map(function(k){return target[k];}).filter(Boolean);
    if(!matches.length)return 'overview';
    if(keys.indexOf('f5')>=0)return 'hall';
    if(keys.indexOf('o3')>=0||keys.indexOf('o4')>=0)return 'power';
    if(keys.length>1&&keys.indexOf('mmr')>=0)return 'it';
    if(matches.length===1)return matches[0];
    var zone=sectionZone(matches[0]);
    return matches.every(function(k){return sectionZone(k)===zone;})?zone:'overview';
  }
  function lensBox() {
    var ks = FOCUS[CARD], list = [];
    if (ks && SCN) SCN.picks.forEach(function (pk) { if (pk.m===8 || pk.mod > 0 || ks.indexOf(KIND[pk.k]) < 0) return; list.push(pk.b); });
    return boxOf(list) || (CARD === 'FSM' ? SCN.meta.fence : SCN.meta.core);
  }
  function home(now) {
    var lb = lensBox(), wide = (lb[3] - lb[0]) / Math.max(1, lb[5] - lb[2]), v = fitView(lb, wide > 2 ? .38 : .64, .55, .9);
    if (CARD==='DC' && MODE===1 && SCN.meta.nb===1) {
      var p=SCN.meta.stops.find(function(s){return s.id==='front';});
      if(p)v={t:p.t.slice(),d:p.d*1.55,yaw:p.yaw,pit:.49};
    }
    stopPlay();
    if(MODE===8 && SCN.section){
      ZONE=({PWR:'power',CHW:'cool',DLC:'it',FSM:'fire'})[CARD]||'overview';
      v=sectionCamera(ZONE);LAB_SIG='';sectionUI();
    }
    HOMEV = v; if (now) { CAM = { t: v.t.slice(), d: v.d, yaw: v.yaw, pit: v.pit }; GOAL = null; } else GOAL = v; kick();
  }
  function planView() { stopPlay(); GOAL = fitView(MODE===8?[-43,0,-10,42,17,15]:SCN.meta.fence, 0, 1.5, .94); kick(); }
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
    }else if(MODE!==8 && span>Math.max(7,from.d*.79)){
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
    var arc=MODE===8 ? .015*Math.sin(t*PI) : Math.min(.38,Math.hypot(a.t[0]-b.t[0],a.t[2]-b.t[2])/35)*Math.sin(t*PI);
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
    var pulse = .55 + .45 * Math.sin(TIME * 3.2);
    for (var i = 0; i < NK; i++) {
      var k = KIND[i]; if (!k) { ST4[i * 4] = 0; ST4[i * 4 + 1] = 0; ST4[i * 4 + 2] = 0; ST4[i * 4 + 3] = 0; continue; }
      var key = keyOf(k), ctx = CONTEXT[k] || (RACKOPEN && k==='tray') || TOUR, dim = ctx || key ? 0 : .78, hi = 0;
      if (!ctx && FLOWK) { var on = key && FLOWK.indexOf(key) >= 0; dim = on ? 0 : Math.max(dim, .6); hi = on ? .3 + .35 * pulse : 0; }
      if (HOVER && key === HOVER) hi = Math.max(hi, .7);
      if(MODE===8)dim=0;
      ST4[i * 4] = dim; ST4[i * 4 + 1] = hi; ST4[i * 4 + 2] = key && CHG[key] ? .55 + .4 * pulse : 0; ST4[i * 4 + 3] = (k === 'rackopen' && !RACKOPEN) || (k === 'rackdoor' && RACKOPEN) || (k==='tray' && (!RACKOPEN || (!TRAYOUT&&PULL===0))) ? 1 : 0;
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
    if(keys.join(',')==='preact,firepump')sc={fireW:1};
    if(keys.indexOf('f1')>=0||keys.indexOf('f2')>=0)sc={vesda:1,smoke:1};
    if(keys.indexOf('f3')>=0||keys.indexOf('f4')>=0)sc={alarm:1,mon:1};
    if (keys.indexOf('f5')>=0) sc = keys.indexOf('agent')>=0 ? {agent:1} : {fireW:1,spray:1};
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
    SCN.groups.forEach(function (gp, i) {
      var on = 0, dir = 1;
      if (FLOWS) {
        var v=LIT && LIT[i];
        var outage=FLOWK && (FLOWK.join(',')==='gen,fuel'||FLOWK.some(function(k){return /^o[1-5]$/.test(k);}));
        var isolated=outage && /^(pln|mvring|txlv|lvups|bus|bess)$/.test(gp.name);
        // Keep operating services moving behind the focus. Standby and emergency
        // circuits are animated only in an explicit demonstration.
        if(v){on=Math.min(1,Math.abs(v));dir=v<0?-1:1;}
        else if(gp.idle && !isolated){
          if(RACKOPEN)on=.33;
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
  function particles(VP) {
    NP = 0; if (!SCN || !FLOWS) { RD.particles(PAB, 0); return; }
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
      if (e.type === 'stream') {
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
      } else if (e.type === 'spray') {
        e.heads.forEach(function (hd, hi) {
          for (k = 0; k < e.n; k++) {
            var ph3 = (k / e.n + T * 1.1 + h1(hi * 3.3)) % 1, a3 = h1(hi * 7 + k) * TAU, rr = ph3 * 1.4;
            put(hd[0] + Math.cos(a3) * rr, hd[1] - ph3 * (hd[1] - e.floor) + oy, hd[2] + Math.sin(a3) * rr, e.c, e.a * on * (1 - ph3 * .5), e.size);
          }
        });
      } else if (e.type === 'walker') {
        var pa2 = e.paths[0], ph4 = (T * e.spd / pa2.len) % 1; along(pa2, ph4 * pa2.len, TMP);
        put(TMP[0], TMP[1] + 1 + oy, TMP[2], e.c, 255 * on, e.size); put(TMP[0], TMP[1] + 1 + oy, TMP[2], [255, 255, 255], 90 * on, e.size * 2.4);
      }
    });
    RD.particles(PAB, NP);
  }

  /* ================================================================ drawing */
  var ROOFOFF = false, ROOFK = ['tower', 'dry', 'chiller', 'crah', 'cdu', 'fws', 'tes', 'chwp', 'cwp', 'wue', 'trim', 'makeup', 'wtreat', 'earth', 'resair'];
  function maskFn(Ly) {
    if(MODE===8)return Ly==='section';
    if(Ly==='casework')return RACKOPEN;
    if(Ly==='nocLid')return MODE===1 || (MODE===2 && eye(CAM)[1]<3.98);
    if(Ly==='hallLid')return MODE===2 && CUT!==255 && eye(CAM)[1]<(CUT+1)*SCN.meta.H-.32;
    return ((LMODE[Ly] || 7) & MODE) !== 0 && !(Ly === 'roof' && ROOFOFF); }
  /* in the Inside view the rooftop plant would hide the top floor when you zoom in on it: it steps aside unless the step is about it */
  function roofRule() { var need = FLOWK && FLOWK.some(function (k) { return ROOFK.indexOf(k) >= 0; }); ROOFOFF = MODE === 2 && !!SCN && (TOUR ? TOUR !== 'reject' : (CUT!==255 || !need && CAM.d < SCN.meta.BH * 3 + 45)); }
  function shadowView() {
    var R = cl(CAM.d * .9, 30, 1600), c = [CAM.t[0], 0, CAM.t[2]], far = R * 2 + 400, e = [c[0] + SUN[0] * (R + 200), SUN[1] * (R + 200), c[2] + SUN[2] * (R + 200)];
    return { R: R, c: c, LVP: mm.mul4(mm.ortho(-R, R, -R, R, 1, far), mm.lookAt(e, c, [0, 1, 0])), far: far };
  }
  function draw() {
    var VP = matVP(CAM), e = eye(CAM), w = CV.width, h = CV.height;
    roofRule(); kindStates(); groupStates();
    var sv = SHV, R = cl(CAM.d * .9, 30, 1600), moved = !sv || Math.hypot(sv.c[0] - CAM.t[0], sv.c[2] - CAM.t[2]) > sv.R * .12 || Math.abs(sv.R - R) > sv.R * .15 || sv.exp !== EXP || sv.mode !== MODE || sv.scn !== SCN;
    var F0 = { cut: CUT, VP: VP, E: e, X: EXP, S: ST4, G: GST, T: TIME, sun: SUN, mask: maskFn };
    var covered=maskFn('nocLid')+'-'+maskFn('hallLid');
    if(!sv||sv.covered!==covered||sv.cut!==CUT)moved=true;
    if (moved && !LITE) { SHV = shadowView(); SHV.covered=covered;SHV.cut=CUT;SHV.exp = EXP; SHV.mode = MODE; SHV.scn = SCN; F0.LVP = SHV.LVP; RD.shadow(F0); }
    var shOn = !LITE && !!SHV;
    var hz = Math.min(3, Math.tan(CAM.pit) / Math.tan((CAM.fov||FOV) / 2));
    particles(VP); actorsFrame();
    RD.draw({ cabinet:cabinetFrame(), night:NIGHT, section:MODE===8, yaw: CAM.yaw, cut: CUT, w: w, h: h, VP: VP, E: e, X: EXP, S: ST4, G: GST, T: TIME, sun: SUN, mask: maskFn, LVP: shOn ? SHV.LVP : null, shOn: shOn, shB: shOn ? Math.max(.046,SHV.R*.00112) / SHV.far : 0,
      fog: MODE===8?[CAM.d+14,CAM.d+164]:[CAM.d * 1.8 + 150, CAM.d * 8 + 1600], fogC: [.264-.262*NIGHT,.448-.444*NIGHT,.513-.503*NIGHT], skyTop: [.321,.622,.861], skyHor: [.861,.932,.966], horizon: hz,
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
    grid:['Utility intake','市电进线','pln mvring','PLN incoming supply → protected intake → 20 kV feeders','PLN进线 → 进线保护 → 20 kV馈线'],
    gis:['GIS bay','GIS间隔','pln','Disconnector • circuit breaker • current transformer • busbars','隔离开关 • 断路器 • 电流互感器 • 母线'],
    mv:['MV switchroom','中压开关室','mvring','Incoming board → outgoing 20 kV cable trenches → building transformers','进线柜 → 20 kV出线电缆沟 → 楼栋变压器'],
    tx:['Transformer','配电变压器','mvring txlv','20 kV primary → transformer → 400 V secondary → LV board','20 kV一次侧 → 变压器 → 400 V二次侧 → 低压柜'],
    gen:['Standby generation','备用发电','','Standby • fuel tank → generator → transfer switch on utility loss','备用 • 市电中断时油罐 → 发电机 → 转换开关'],
    ups:['UPS room','UPS室','txlv lvups bus','LV board → UPS → protected output to the hall','低压柜 → UPS → 受保护的机房电源'],
    ports:['Rack power','机柜供电','bus','Amber A / blue B • overhead taps → power cords → rack','金色A路 / 蓝色B路 • 母线插接箱 → 电缆 → 机柜'],
    floor:['Floor overview','楼层概览','','Operating services on this floor • select equipment to follow its connections','本层运行系统 • 选择设备查看连接路径'],
    hall:['Data hall','数据机房','','Rack rows, overhead services and inspection routes','机柜排、顶部管线与巡检通道'],
    inspection:['Technician rounds','机房巡检','','Routine inspection • compare cabinet indicators with the maintenance checklist','日常巡检 • 对照维护清单检查机柜指示灯'],
    aisle:['Cold aisle','冷通道','air','Blue intake → servers → warm exhaust → contained hot aisle','蓝色冷风 → 服务器 → 热排风 → 封闭热通道'],
    coil:['Air handler','空气处理机','chw air refr','Warm air → cooling coil → cool supply air • heat leaves in the return fluid','热风 → 冷却盘管 → 冷风 • 回流介质带走热量'],
    pumps:['Water pumps','水泵','chw cw','Evaporator → pump → supply header → air handlers','蒸发器 → 水泵 → 供水总管 → 空气处理机'],
    chiller:['Chiller plant','冷站','chw cw refr','Evaporator → refrigerant cycle → condenser • blue cool / coral warm','蒸发器 → 制冷剂循环 → 冷凝器 • 蓝冷 / 橙热'],
    reject:['Heat rejection','室外散热','cw plume fw warm chw refr air','Heat from the facility passes to outdoor air','设施热量传给室外空气'],
    exchange:['CDU plate exchanger','CDU板式换热器','fw tcs','* Example temperatures • heat crosses plates from IT coolant to facility water. Fluids stay separate.','* 示例温度 • 热量经板片从设备冷却液传至设施水，两侧流体隔离。'],
    mmr:['Fibre & MMR','光纤与互联室','fibre fibre2','Purple IN / pink OUT • carrier fibre ⇄ patch panel ⇄ core switch','紫色入 / 粉色出 • 运营商光纤 ⇄ 配线架 ⇄ 核心交换机'],
    switch:['Server network','服务器网络','fibre fibre2','Cable tray ⇄ hall switch ⇄ rack switch ⇄ server network port','线缆桥架 ⇄ 机房交换机 ⇄ 柜顶交换机 ⇄ 服务器网口'],
    pump:['Fire pump house','消防泵房','','Standby • tank → pump suction → discharge header → ring main','备用 • 消防水池 → 泵吸入口 → 出水总管 → 环网'],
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
      else if(k==='exchange'){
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
  }
  function clearTour(){
    stopPlay(); STEP_ORIGIN=null; GOAL=null; TOUR=null; CUT=255; SHV=null; FLOWK=null; LIT=null; LAB_SIG=''; TAGSIG='';
    RACKOPEN=false;RETURN_VIEW=null;PULL=DOOR=0; HOST.classList.remove("inspecting"); HOST.querySelector('.tc3-rack').hidden=true; tourUI();
  }
  function visit(id,overview) {
    if(!SCN)return;
    TC.stopFlow(); clearTour();
    if(!id){setMode(MODE_SET?MODE:8);home();return;}
    var fromSection=MODE===8;
    var stops=SCN.meta.stops;
    function find(key){return stops.find(function(o){return o.id===key&&(o.mod<0||o.mod===BUILD)&&(o.f<0||o.f===LEVEL||key==='mmr'||key==='noc');});}
    var p=find(id)||(id==='exchange'&&stops.find(function(o){return o.id===id;}))||find('hall')||stops.find(function(o){return o.mod===BUILD && o.f===LEVEL && /^(staging|store|control|workshop|office)$/.test(o.id);})||find('front');
    if(!p)return;
    TOUR=p.id; ROT=false; CUT=p.f<0?255:p.f;
    if(p.f>=0)LEVEL=p.f;
    if(p.mod>=0)BUILD=p.mod;else if(TOUR==='noc')BUILD=0;
    LIT={};var groups=STOPS[TOUR][2].split(' ');
    SCN.groups.forEach(function(q,i){if(q.idle&&groups.indexOf(q.name)>=0)LIT[i]=1;});
    EXP=0; setMode(TOUR==='front'||TOUR==='gate'?1:2);
    if(fromSection)CAM=fitView(SCN.meta.fence,.55,.71,.89);
    flyTo(p,overview||fromSection||id==='floor');
    tourUI();kick();
  }
  function guideClick(action) {
    if(action==='rack'){chooseCabinet();return;}
    var sel=HOST.querySelector('[data-tour="view"]'), i=sel.selectedIndex, n=sel.options.length-1;
    visit(sel.options[action==='next'?i%n+1:(i<=1?n:i-1)].value);
  }
  function build() {
    HOST = document.createElement('div'); HOST.className = 'tc3 tc-abs';
    HOST.innerHTML = '<div class="tc3-tags"></div><div class="tc3-labs"></div><div class="tc3-rack" hidden></div><div class="tc3-tb"></div><div class="tc3-tr"></div><div class="tc3-step" hidden></div><div class="tc3-lay"></div><div class="tc3-cap"></div><div class="tc3-hint"></div><div class="tc3-chapters"></div><div class="tc3-guide"></div><div class="tc3-route" aria-live="polite"></div><div class="tc3-msg" hidden></div>';
    HOST.insertBefore(CV, HOST.firstChild);
    CV.setAttribute('role', 'img');
    HOST.addEventListener('change',function(ev){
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
      var jump=ev.target.closest('[data-jump]');if(jump){ev.stopPropagation();visit(jump.getAttribute('data-jump'));return;}
      var z=ev.target.closest('[data-zone]');
      if(z){
        ev.stopPropagation();var to=z.getAttribute('data-zone');
        if(to==='play')togglePlay();
        else{TC.stopFlow();sectionFocus(to);}
        return;
      }
      var lb = ev.target.closest('[data-k3]'); if (lb) { ev.stopPropagation(); go(lb.getAttribute('data-k3')); return; }
      var b = ev.target.closest('button'); if (!b || !HOST.contains(b)) return; ev.stopPropagation();
      if(b.hasAttribute('data-tour-go')){ guideClick(b.getAttribute('data-tour-go')); return; }
      if ((TOUR||RACKOPEN) && (b.hasAttribute('data-m3') || /^(reset|top)$/.test(b.getAttribute('data-c3')))) {TC.stopFlow();clearTour();home();}
      if (b.hasAttribute('data-m3')) { setMode(+b.getAttribute('data-m3'), true); return; }
      var tg = b.getAttribute('data-t3'); if(tg==='night')NIGHT_T=1-NIGHT_T;else if (tg==='lab'){if(MODE===8||TOUR==='floor')SLABEL=!SLABEL;else LBL=!LBL;} else if(tg==='rot'){stopPlay();ROT=!ROT;} else if (tg === 'flow') FLOWS = !FLOWS;
      var c3 = b.getAttribute('data-c3');
      if(c3==='tray'){
        var tray=g.DC3DRack.info.tray;
        if(TRAYOUT)openRack(true);
        else {
          TRAYOUT=true;SHV=null;
          var side=g.DC3DRack.info.side;
          flyTo({t:[tray[0]-.33*side,tray[1]+.03+g.DC3DRack.info.f*EXP_T,tray[2]],d:1.68,yaw:-1.21+(side<0?PI:0),pit:.8});
          b.textContent=t(['Return tray','收回托盘']);
        }
      }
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
    sectionUI();
    HOST.querySelector('.tc3-tb').innerHTML = '<span class="tc3-seg" role="group" aria-label="' + te(['View', '视图']) + '">' + [[8,['Cutaway','剖面']], [1, ['Exterior', '外观']], [2, ['Inside', '内部']], [4, ['Floors', '分层']]].map(function (b) {
      return '<button type="button" data-m3="' + b[0] + '" aria-pressed="' + (MODE === b[0]) + '"' + (MODE === b[0] ? ' class="on"' : '') + '>' + te(b[1]) + '</button>'; }).join('') + '</span>' +
      tog('flow', FLOWS, ['Flows', '流程动画']) + tog('lab', MODE===8||TOUR==='floor'?SLABEL:LBL, ['Labels', '标注']) + tog('night', !!NIGHT_T, ['Night','夜景']) + tog('rot', ROT, ['Orbit', '自动旋转']);
    HOST.querySelector('.tc3-tr').innerHTML = (SCN && SCN.meta.rack ? [['rack', IC.rack, RACKOPEN ? ['Close the rack', '关闭机柜'] : ['Look inside a rack', '查看机柜内部']]] : []).concat([['info', IC.info, ['About this model', '关于本模型']], ['reset', IC.reset, ['Reset view', '复位视角']], ['top', IC.plan, ['Plan view', '俯视图']], ['in', IC.zin, ['Zoom in', '放大']], ['out', IC.zout, ['Zoom out', '缩小']]]).map(function (b) {
      return '<button type="button" data-c3="' + b[0] + '" title="' + te(b[2]) + '" aria-label="' + te(b[2]) + '">' + b[1] + '</button>'; }).join('');
    HOST.querySelector('.tc3-hint').textContent = t(TOUCHY ? ['Swipe sideways to turn · pinch to zoom · tap equipment for its panel', '左右滑动旋转 · 双指缩放 · 点按设备打开面板'] :
      ['Drag to turn · right-drag to pan · Ctrl + scroll to zoom · click equipment for its panel', '拖动旋转 · 右键拖动平移 · Ctrl+滚轮缩放 · 点击设备打开面板']);
    CV.setAttribute('aria-label', t(['3D model of the facility; equipment opens its panel when clicked', '设施三维模型；点击设备打开其面板']));
    layoutBadge(); stepBadge();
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
    if(MODE===8&&!PREV)h='<b>'+te(CTX.ckey==='A12'?['JC2 study · illustrative section','JC2 研究 · 系统剖面示意']:['Illustrative section','系统剖面示意'])+'</b><span>'+esc(bldgs(PLAN.b)+' × '+storeys(PLAN.n))+'</span>'+openB(['Layout','布局']);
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
      '<div class="more">' + (MODE===8||CARD === 'DC' ? '' : '<span>' + te(['This slide\'s systems are in colour, the rest of the facility is greyed.', '本页系统以彩色显示，设施其余部分为灰色。']) + '</span>') +
      '<span>' + te(['Concept model. Equipment routes and room plans are illustrative. Use A12 to explore a study based on PDG JC2 in Bekasi.', '概念模型，设备走线与房间布置为示意。选择A12查看以勿加泗PDG JC2为参考的方案。']) + '</span>' +
      '<span>' + te(['Moving pulses show the flows: power, water, air, data, people and signals; a process step lights its own.', '流动的光点表示各类流程：电力、水、空气、数据、人员与信号；流程步骤点亮其对应部分。']) + '</span></div>';
  }
  function setMode(m, user) {
    var cross=(m===8)!==(MODE===8);stopPlay();
    if (user && SCN && (m === 4) !== (MODE === 4)) {
      var dy = SCN.meta.nf * EXP_FULL * .5 * (m === 4 ? 1 : -1), base = GOAL && GOAL.t ? GOAL : CAM;
      GOAL = { t: [base.t[0], Math.max(0, base.t[1] + dy), base.t[2]], d: base.d * (m === 4 ? 1.15 : 1 / 1.15), yaw: base.yaw, pit: base.pit };
    }
    if (user) {MODE_SET=true;CUT=255;SHV=null;} MODE = m; EXP_T = m === 4 ? EXP_FULL : 0; LAB_SIG = ''; HOVER = null;
    if(cross){EXP=EXP_T;SHV=null;TAGSIG='';if(user||m===8)home(true);}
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
      if (pk.f>CUT || !(pk.m & MODE) || ST4[pk.k * 4 + 3] > .5) return;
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
    if(hit && hit.slot){CV.classList.add('hov');showText(ev,cabinetName(hit.slot)+' · '+t(['Click to inspect','点击查看']));return;}
    if (!key && hit && hit.tip) { if (HOVER) { HOVER = null; kick(); } CV.classList.remove('hov'); showText(ev, hit.tip); return; }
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
  function clickAt(p) { var hit = pickAt(p); if (!hit) return; if(hit.slot){if(RACKOPEN&&g.DC3DRack.info.slot===hit.slot)openRack(false);else chooseCabinet(hit.slot);return;}if(MODE===8&&/^(rack|gpurack)$/.test(KIND[hit.k])){chooseCabinet();return;} if(KIND[hit.k]==='rackopen'){openRack(false);toolbar();kick();return;} var key = keyOf(KIND[hit.k]); if (key) go(key); }
  function go(key) { hideTip(); HOVER = null; if (key.indexOf('/') > 0) { var q = key.split('/'); TC.route([q[0], q[1]]); TC.render(); return; } TC.open(key); }
  /* labels: one per panel of the slide, at the best anchor visible in this view */
  function bestAnchor(kind) { var list = SCN.anch[kind], best = null; if (!list) return null; list.forEach(function (a) { if ((a.m & MODE) && !(ROOFOFF && a.p[1] > SCN.meta.BH - .5 && a.m === 7) && (!best || a.pri > best.pri)) best = a; }); return best; }
  function labelList() {
    if(TOUR==='floor'){
      var used={},out=[];
      SCN.meta.stops.forEach(function(q){
        if(q.mod!==BUILD||q.f!==LEVEL||!/^(hall|store|workshop|control|staging|office|ups|mmr|exchange)$/.test(q.id)||used[q.id])return;
        used[q.id]=true;out.push({key:'',kind:'room',nm:STOPS[q.id].slice(0,2),stop:q.id,a:{f:q.f,p:q.t}});
      });
      return out;
    }
    if(MODE===8 && SCN.section){
      var zone=sectionZone(ZONE);
      return SCN.section.labels.filter(function(a){return zone==='overview'?a.primary:a.zone===zone;})
        .map(function(a){return {a:a,key:keyOf(a.k)||'',kind:a.k,nm:a.nm};});
    }
    var seen = {}, out = [], only = Object.keys(HOTS).length > 0;
    LABEL_ORDER.forEach(function (kind) { var key = keyOf(kind); if (!key || seen[key] || (only && !HOTS[key] && !UNITNO[key]) || (FLOWK && FLOWK.indexOf(key) < 0)) return; var a = bestAnchor(kind); if (!a) return; seen[key] = 1; out.push({ key: key, kind: kind, a: a }); });
    return out;
  }
  function labels() {
    var box = HOST.querySelector('.tc3-labs'), sig = [LBL, SLABEL, ZONE, MODE, CARD, lang(), SIG, Object.keys(HOTS).length, RACKOPEN].join('|');
    if (sig === LAB_SIG) return; LAB_SIG = sig;
    LABS = (MODE===8?SLABEL:TOUR==='floor'?SLABEL:LBL) && SCN && !RACKOPEN && (!TOUR||TOUR==='floor') ? labelList() : [];
    box.innerHTML = LABS.map(function (l, i) {
      var no = UNITNO[l.key] || '', c = SYS[SYS_OF[l.kind] || 'o'], nm = l.nm?t(l.nm):nameOf(l.key, l.kind, true); l.no = no;
      if(l.stop)return '<div class="tc3-lab"><i class="tc3-ln"></i><button type="button" data-jump="'+l.stop+'" class="tc3-bx"><span>'+esc(nm)+'</span></button></div>';
      if(l.nm){
        var z=({sub:'sub',mda:'mmr',ups:'ups',gen:'gen',rack:'hall',gpurack:'hall',mmr:'mmr',noc:'noc',tower:'tower',crah:'crah',chiller:'chiller',pump:'chiller',sprk:'sprk',dry:'dry',cdu:'cdu'})[l.kind]||l.a.zone;
        return '<div class="tc3-lab"><i class="tc3-ln"></i><button type="button" data-zone="'+z+'" class="tc3-bx"><span>'+esc(nm)+'</span></button></div>';
      }
      return '<div class="tc3-lab" data-k3="' + esc(l.key) + '" data-i="' + i + '"><i class="tc3-ln"></i><span class="tc3-bx" title="' + esc(nm) + '"><b style="background:' + c + '">' + esc(no || '•') + '</b><span>' + esc(nm) + '</span></span></div>';
    }).join('');
    LABS.forEach(function (l, i) { l.el = box.children[i]; l.w = 0; });
  }
  function placeLabels(VP) {
    if (!LABS.length) { LABRC = []; return; }
    var placed = LABRC = [], k = 1 / Math.max(.2, SCALE), lift0 = (MODE===8?15:22) * k;
    ['.tc3-tb', '.tc3-tr', '.tc3-cap', '.tc3-hint', '.tc3-lay', '.tc3-step', '.tc3-guide', '.tc3-route', '.tc3-chapters'].forEach(function (s) { var u = HOST.querySelector(s); if (u && u.offsetWidth && !u.hidden) placed.push([u.offsetLeft, u.offsetTop - CV.offsetTop, u.offsetLeft + u.offsetWidth, u.offsetTop + u.offsetHeight - CV.offsetTop]); });
    var pts = LABS.map(function (l) { var a = l.a, v = mm.xf(VP, [a.p[0], a.p[1] + (a.f||0) * EXP, a.p[2]]); return { l: l, v: v }; });
    pts.sort(function (a, b) { return a.v[3] - b.v[3]; });
    pts.forEach(function (q) {
      var l = q.l, v = q.v, el = l.el;
      if (v[3] <= .1) { el.style.display = 'none'; return; }
      var x = (v[0] / v[3] + 1) / 2 * SW3, y = (1 - v[1] / v[3]) / 2 * SH3;
      if (x < -40 || x > SW3 + 40 || y < 30 || y > SH3 + 20) { el.style.display = 'none'; return; }
      el.style.display = '';
      if (!l.w) { var bx = el.lastChild; el.classList.remove('mini'); l.w = bx.offsetWidth; l.h = bx.offsetHeight; el.classList.add('mini'); l.wm = bx.offsetWidth; el.classList.remove('mini'); }
      var r = null, lift = lift0, dx = 0, mini = false, c, tries;
      function fits(c2) { return c2[1] >= 4 && c2[0] >= 4 && c2[2] <= SW3 - 4 && !placed.some(function (o) { return c2[0] < o[2] + 5 && c2[2] > o[0] - 5 && c2[1] < o[3] + 3 && c2[3] > o[1] - 3; }); }
      if(l.nm){
        for(tries=0;tries<4&&!r;tries++){lift=lift0+tries*(l.h+3); dx=12*k-l.w/2;c=[x-l.w/2,y-lift-l.h,x+l.w/2,y-lift];if(fits(c))r=c;}
        if(!r){el.style.display='none';return;}
      }
      for (tries = 0; tries < 12 && !r; tries++) { lift = lift0 + Math.floor(tries / 2) * (l.h + 5); dx = tries % 2 ? -(l.w - 24 * k) : 0; c = [x - 12 * k + dx, y - lift - l.h, x - 12 * k + dx + l.w, y - lift]; if (fits(c)) r = c; }
      for (tries = 0; tries < 7 && !r && l.no; tries++) { lift = lift0 * (.6 + tries * .7); dx = 0; mini = true; c = [x - 12 * k, y - lift - l.h, x - 12 * k + l.wm, y - lift]; if (fits(c)) r = c; }
      if (!r) { el.style.display = 'none'; return; }
      placed.push(r); el.classList.toggle('mini', mini);
      el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; el.style.setProperty('--l', lift.toFixed(1) + 'px'); el.style.setProperty('--dx', dx.toFixed(1) + 'px');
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
    if (Math.abs(s - SCALE) > .002) { SCALE = s; HOST.style.setProperty('--fz', ((r.width < 700 ? 11.5 : 12.5) / s).toFixed(2) + 'px'); HOST.classList.toggle('sm', r.width < 560); HOST.classList.toggle('narrow',r.width<1090);HOST.classList.toggle('tight',r.width<765); LABS.forEach(function (l) { l.w = 0; }); }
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
    if(PLAY&&!GOAL&&!PANEL_OPEN){PLAY.time+=dt;moving=true;if(PLAY.time>=5.8){if(!PLAY.queue.length)stopPlay();else{PLAY.time=0;sectionFocus(PLAY.queue.shift(),true);}}}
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
    if (ts - LASTDRAW >= gap) { if (resize()) { labels(); var VP = draw(); placeLabels(VP); tagsFrame(VP); } LASTDRAW = ts; DIRTY = false; }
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
    if(MODE===8||!LIT||GOAL&&GOAL.legs){if(TAGL.length)box.innerHTML='';TAGL=[];TAGSIG='';return;}
    var sig = !RACKOPEN && FLOWS && SCN && SCN.tags ? Object.keys(LIT).join(',') + '|' + lang() + '|' + SIG : '';
    if (sig !== TAGSIG) {
      TAGSIG = sig; TAGL = [];
      if (!sig) { box.innerHTML = ''; return; }
      var list = SCN.tags.filter(function (q) { return LIT[q.gr] && q.f<=CUT && (!TOUR || q.mod<0 || q.mod===BUILD); })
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
    if(!RACKOPEN||!g.DC3DRack.info)return null;
    var I=g.DC3DRack.info,b=I.box,off=I.f*EXP,east=I.side<0;
    var a=DOOR*DOOR*(3-2*DOOR);
    return {min:[b[0]-.034,b[1]+off-.002,b[2]-.0001],max:[b[3]+.034,b[4]+off+.002,b[5]+.0001],
      hinge:[b[east?3:0],b[east?5:2],(1-a)*105*PI/180,0],pull:I.side*.704*(1-PULL*PULL*(3-2*PULL))};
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
    slot=slot||list[0]||SCN.cabinets.find(function(q){return q.mod===BUILD;})||SCN.cabinets[0];
    if(!RACKOPEN){
      TC.stopFlow();
      var prev={tour:TOUR,zone:ZONE,mode:MODE,build:BUILD,level:LEVEL,cut:CUT,
        view:{t:CAM.t.slice(),d:CAM.d,pit:CAM.pit,yaw:CAM.yaw,fov:CAM.fov||FOV}};
      clearTour();RETURN_VIEW=prev;
    }
    BUILD=slot.mod;LEVEL=slot.f;
    var info=g.DC3DRack.select(SCN,slot);RD.updateCabinet(info.buffers);
    DOOR=STILL?1:0;PULL=0;
    openRack(true);
  }
  function restoreCabinetView(){
    var prev=RETURN_VIEW;RETURN_VIEW=null;DOOR=PULL=0;
    if(!prev){CUT=255;home();return;}
    LEVEL=prev.level;BUILD=prev.build;CUT=prev.cut;ZONE=prev.zone;
    setMode(prev.mode);
    if(prev.tour)visit(prev.tour);
    else{
      if(prev.mode===8){CAM=sectionCamera('overview');ZONE=prev.zone;sectionUI();}
      flyTo(prev.view);tourUI();
    }
  }
  function openRack(on) {
    if (!SCN || !SCN.meta.rack) return;
    TRAYOUT=false; RACKOPEN = !!on; SHV=null; HOST.classList.toggle("inspecting",RACKOPEN); var card = HOST.querySelector('.tc3-rack');
    if (RACKOPEN) {
      var b = SCN.meta.rack, f = (g.DC3DRack && g.DC3DRack.info && g.DC3DRack.info.f) || 0;
      if(MODE===8){setMode(2);CAM=fitView(SCN.meta.fence,.55,.71,.89);}else if (MODE === 1) setMode(2);
      EXP=EXP_T; CUT=f; ROT=false;
      var side=g.DC3DRack.info.side;
      flyTo({t:[(side>0?b[0]:b[3])+.056*side,(b[1]+b[4])/2+f*EXP_T,(b[2]+b[5])/2],d:1.714,yaw:-PI/2*side+.063,pit:.045,fov:2*Math.atan((b[4]-b[1]+.51)/3.428)});
      var I = g.DC3DRack && g.DC3DRack.info, P = I && I.plat, cb = I && I.cab;
      var rows=sameFloor();
      var picker='<label>'+te(['Cabinet location','机柜位置'])+'<select data-cabinet>'+rows.map(function(q){return '<option value="'+q.index+'"'+(I.slot===q?' selected':'')+'>'+esc(cabinetName(q)+(q.hd?' • HD':''))+'</option>';}).join('')+'</select></label>';
      card.innerHTML = picker+'<b>' + esc(P ? t([P.en, P.zh]) : t(['Server rack', '服务器机柜'])) + '</b>' +
        (P ? '<span>' + esc([P.vendor, F(P.kw) + ' kW ' + t(['design', '设计']) + (P.kwPeak ? ' | ' + F(P.kwPeak) + ' kW ' + t(['peak', '峰值']) : ''), P.kg ? F(P.kg) + ' kg' : '', P.u ? P.u + 'U' : '', P.gpu ? P.gpu + ' GPU' : '', { DLC: t(['direct liquid cooling', '冷板液冷']), AIR: t(['air cooled', '风冷']), RDHX: t(['air + rear-door cooling', '风冷+背板换热']), IMM: t(['immersion', '浸没']) }[P.cool] || ''].filter(Boolean).join(' · ')) + '</span>' : '') +
        '<ul>' + (I ? I.mods.map(function (m2) { return '<li><b>' + m2.n + ' ×</b> ' + esc(t(m2.t)) + (m2.u > 1 ? ' (' + m2.u + 'U)' : '') + '</li>'; }).join('') : '') + '</ul>' +
        (cb ? '<span>' + te(['Cabinet: ', '机柜：']) + esc(t([cb.en, cb.zh])) + '</span>' : '') + (P && P.note ? '<i>' + esc(t(P.note)) + '</i>' : '') +
        '<span class="src">' + te(['Illustrative fit-out • ', '示意配置 • ']) + (I ? I.u+'/'+I.uMax+'U' : '') + (P && /^https:\/\//.test(P.src)?' · <a target="_blank" rel="noopener" href="'+esc(P.src)+'">'+te(['Reference','资料来源'])+' ↗</a>':'') + '</span>' +
        (I && I.tray?'<button type="button" data-c3="tray">'+te(['Pull out a tray • illustrative','拉出托盘 • 示意'])+'</button>':'') +
        '<button type="button" data-c3="rack">' + te(['Close the rack', '关闭机柜']) + '</button>';
      card.hidden = false;
    } else {card.hidden=true;restoreCabinetView();}
    LAB_SIG = ''; toolbar(); kick();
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
    return JSON.stringify([p.hdPlat,p.stdPlat,p.cabinet,p.rackU,p.raised,me.cp,me.model&&me.model.cws,p.floors, p.rackW, p.rackD, p.prefab, p.battery, p.siteArea, p.phases, p.type, cap.racks, cap.hdR, cap.stdR, cap.itMW, el.rowsHd, el.rowsStd, el.rowHd, el.rowStd, el.genTotal, el.genSize, el.txTotal, el.txSize,
      el.upsTotal, el.tanks, el.tankSize, el.bess && el.bess.containers, hv.kv, hv.circ, hv.ht && hv.ht.total, hv.ibt && hv.ibt.total, hv.mv && hv.mv.boards, sp.halls, sp.gfa, sp.elecRoom, sp.mechRoom, sp.siteNeed, sp.floorLoad,
      R.cool && R.cool.tech, R.cool && R.cool.airTech, me.chN, me.chR, me.chSize, me.ctN, me.ctR, me.dcN, me.dcR, me.cduN, me.cduR, me.cracN, me.cracR, me.iecN, me.iecR, me.term && [me.term.id, me.term.n, me.term.r], me.tesM3, me.pumps, R.fs && R.fs.gasZones]);
  }
  var STEL = null, LASTCARD = null;
  function rebuild(ctx) {
    var t0 = performance.now();
    PLAN = LY.designPlan(ctx, PREV); SCN = SITE.build(ctx, PLAN); RD.upload(SCN); SHV = null; RACKOPEN = false; TAGSIG = '';
    var rc0 = HOST && HOST.querySelector('.tc3-rack'); if (rc0) rc0.hidden = true;
    EXP_FULL = Math.max(SCN.meta.H * 1.35, 10);
    if (g.DC3D_DEBUG) console.log('3D build', Math.round(performance.now() - t0) + ' ms', SCN.nv + ' vertices');
  }
  function attach(stEl, ctx, card, view) {
    if (view !== '3d' || !ok()) { if (HOST && HOST.parentNode) HOST.parentNode.removeChild(HOST); if (stEl) stEl.classList.remove('tc-3don'); hideTip(); return; }
    if (!HOST) build();
    STEL = stEl; stEl.classList.add('tc-3don'); stEl.appendChild(HOST);
    var wasInspecting=!!TOUR||RACKOPEN;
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
    if ((newCard||wasInspecting) && !MODE_SET) MODE = SCN.section?8:2;
    BUILD=0;LEVEL=SCN.meta.nf-1;clearTour();
    EXP_T = MODE === 4 ? EXP_FULL : 0;
    var moved = rebuilt && oldFence && SCN.meta.fence.some(function (v, i) { return Math.abs(v - oldFence[i]) > Math.max(6, Math.abs(oldFence[i]) * .12); });
    if (newCard || !HOMEV || rebuilt || wasInspecting) home(true); else if (moved) home(false);
    FLOWK = null; LIT = null; STEP = null; LAB_SIG = ''; toolbar(); caption(); kick();
    LASTCARD = card;
  }
  function motion(on, still, lite, panel) { PANEL_OPEN=!!panel; ON = !!on; STILL = !!still; LITE = !!lite; if (!ON) { hideTip(); HOVER = null; } kick(); }
  // Route a process step through the selected building. A common utility or
  // ground-floor room may be on another level. Keep the user's starting point.
  var STEP_ORIGIN=null;
  function stepStop(keys,origin){
    var ids={grid:'grid',mvsg:'mv',cable:'mv',tx:'tx',lv:'ups',ups:'ups',battu:'ups',gen:'gen',fuel:'gen',fuelsys:'gen',
      o1:'ups',o2:'gen',o3:'gen',o4:'ups',o5:'gen',o6:'grid',bwy:'ports',rpdu:'ports',aipow:'ports',hall:'hall',airack:'hall',gpu:'hall',
      mmr:'mmr',crah:'coil',air:'aisle',crac:'coil',iec:'coil',aisle:'aisle',resair:'coil',rdhx:'coil',
      chwp:'pumps',pipes:'pumps',cwp:'pumps',chiller:'chiller',tower:'reject',dry:'reject',fws:'reject',makeup:'reject',
      cdu:'exchange',manifold:'exchange',coolant:'exchange',firezone:'heads',vesda:'heads',preact:'valve',agent:'heads',
      fap:'noc',monzone:'noc',bms:'noc',dcim:'noc',epms:'noc',firepump:'pump',secsite:'gate',access:'gate'};
    var order=(keys||[]).map(function(k){return ids[k];}).filter(Boolean);
    if(keys&&keys.indexOf('f5')>=0)order.unshift('heads');
    if(keys&&keys.indexOf('firepump')>=0)order.unshift('pump');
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
    if(RACKOPEN && k && HOST){clearTour();toolbar();}
    STEP = k && info ? info : null; stepBadge();
    if (String(k) === String(FLOWK)) return;
    if(TOUR && SCN){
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
    if(FLOWK && SCN && MODE===8){sectionFocus(processZone(FLOWK));return;}
    if (FLOWK && SCN && !DRAG) {   /* frame the equipment and flows of the step; open the building when they are inside */
      var list = [], inside = false, outside = false;
      SCN.picks.forEach(function (pk) {
        if(pk.m===8)return;
        var key = keyOf(KIND[pk.k]); if (!key || FLOWK.indexOf(key) < 0 || (pk.mod>=0 && pk.mod!==BUILD) || CONTEXT[KIND[pk.k]]) return;
        list.push(pk.b); if (pk.m & 1) outside = true; else inside = true;
      });
      if (LIT) SCN.paths.forEach(function (pa) {
        if (pa.L==='section'|| !LIT[pa.gr] || (pa.mod>=0 && pa.mod!==BUILD)) return; if (pa.L === 'int') inside = true;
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
  g.DC3D = { ok: ok, attach: attach, motion: motion, flow: flow, preview: preview, kick: function () { if (HOST && HOST.isConnected) kick(); }, icon: IC.cube,
    view: function (v) { if (v) { CAM = { t: (v.t || CAM.t).slice(), d: v.d || CAM.d, yaw: v.yaw != null ? v.yaw : CAM.yaw, pit: v.pit != null ? v.pit : CAM.pit }; GOAL = null; kick(); } return CAM; },
    mode: function (m) { setMode(m, true); },
    lit: function (keys) { var L2 = litFor(keys); return L2 ? SCN.groups.filter(function (gp, i) { return L2[i]; }).map(function (gp) { return gp.name; }) : []; },
    find: function (kind) { if (!SCN) return null; var l = []; SCN.picks.forEach(function (pk) { if (pk.m!==8 && KIND[pk.k] === kind && pk.mod <= 0) l.push(pk.b); }); return boxOf(l); }, step: function (keys) { flow(keys, keys ? { t: ['Test', 'Test'], i: 0, n: 1 } : null); }, rack: function (on) { if(on)chooseCabinet();else openRack(false); },
    state: function () { return { building:BUILD,level:LEVEL,particles:NP,time:TIME,cabinet:RACKOPEN&&g.DC3DRack.info?g.DC3DRack.info.slot:null,door:DOOR,pull:PULL,zone:ZONE,night:NIGHT,playing:!!PLAY, flying:!!(GOAL&&GOAL.legs),tour:TOUR, cut:CUT, cam: CAM, mode: MODE, card: CARD, meta: SCN && SCN.meta, counts: SCN && SCN.n, nv: SCN && SCN.nv, study: STUDY, plan: PLAN && { n: PLAN.n, b: PLAN.b, L: PLAN.L, W: PLAN.W }, groups: SCN && SCN.groups.map(function (gp, i) { return gp.name + ':' + GST[i * 4].toFixed(2); }), paths: SCN && SCN.paths.reduce(function (o, pa) { if(pa.L==='section')return o; var nm = SCN.groups[pa.gr] ? SCN.groups[pa.gr].name : pa.gr; o[nm] = o[nm] || {}; o[nm][pa.mod || 0] = (o[nm][pa.mod || 0] || 0) + 1; return o; }, {}) }; } };
})(window);
