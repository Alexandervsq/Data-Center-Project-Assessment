/* Project Technology Simulation — the meters of ISO/IEC 30134 in the 3D model (site v4.9, 2026-12).
   For every meter of DCKPI.meters(): its place on the campus, the camera stop that shows it, the equipment it reads and one
   sentence on what the reading is for. Also the KPI tiles with the letters of their formula, the side panel, and a weather
   station on the roof. The host (sim3d.js) draws the letters, moves the camera and handles the clicks in the model.
   Public: window.DC3DKpi = { points, values, panel }. */
(function (g) {
  'use strict';
  var TC = g.TC, Q = g.DCKPI, SITE = g.DC3DSite, GE = g.DC3DGeo;
  if (!TC || !TC.lib || !Q || !SITE || !GE) return;
  var L = TC.lib, te = L.te, F = L.F, LM = GE.LM;

  /* s: camera stops, a: label anchors, both in order of preference; up: label above the stop's target (m); d: camera distance
     when no stop fits; k: equipment that keeps its colour; w: flows shown at full strength; n: short name; t: sentence */
  var AT = {
    grid: { s: 'meter gis grid', up: 1.1, k: 'sub mvsg cable', w: 'pln mvring', n: ['PLN supply', 'PLN进线'],
      t: ['All electricity from PLN enters here. It is the largest part of the total energy in PUE.', 'PLN供电全部由此进入，是PUE总能耗中最大的一部分。'] },
    gen: { s: 'gen', up: 2.2, k: 'gen ldb', n: ['Generators', '发电机'],
      t: ['Electricity the generators make in tests and outages also counts in the total energy.', '发电机在试验及停电时所发电量同样计入总能耗。'] },
    pv: { k: 'bldg', n: ['Solar output', '光伏输出'], d: 30,
      t: ['Solar electricity counts in the total energy, and as renewable energy in REF.', '光伏电量计入总能耗，并作为可再生能源计入REF。'] },
    bess: { a: 'bess', d: 24, k: 'bess', w: 'bess', n: ['Battery storage', '储能'],
      t: ['Charging and discharging are both metered. Over a year the difference is the loss of the storage.', '充电和放电均需计量，全年差值即储能损耗。'] },
    ups: { s: 'ups', up: 1, k: 'ups batt', w: 'lvups bus', n: ['UPS output', 'UPS输出'],
      t: ['The UPS supplies protected AC to the IT distribution. For category 1, use only the IT share of its output. Downstream electrical losses remain included.', 'UPS向IT配电系统提供受保护的交流电。类别1取UPS输出中供给IT的部分，含下游配电损耗。'] },
    dist: { k: 'busway pdu cable', w: 'bus',
      t: ['The end feed measures energy entering a row. Breaker taps supply the racks. For category 2, verify the outgoing IT circuits. An upstream reading alone includes busway losses.', '始端箱测量进入该列的电量，带断路器的插接箱向机柜供电。类别2需核实IT出线计量点，单看始端表会计入母线损耗。'],
      alt: ['The floor PDU supplies protected branches to the racks. Category 2 uses the IT outputs, excluding unrelated loads and upstream losses.', '列头配电柜经带保护的支路为机柜供电。类别2统计IT出线，不含无关负荷及上游损耗。'] },
    rpdu: { k: 'rack gpurack rackdoor rackopen pdu busway', w: 'bus',
      t: ['Rack PDU outlets feed the server power supplies. For category 3, sum the kWh delivered to the IT inputs on every feed. Check for non-IT loads and strip losses.', '机架PDU插座连接服务器电源。类别3汇总各路送达IT输入端的电量，核对非IT负荷与配电条损耗。'],
      alt: ['AC feeds enter the rack power shelves. Rectifiers supply a DC busbar, then the compute and switch trays. For category 3, verify the IT input boundary before using shelf telemetry.', '交流电进入机架电源架，经整流送到直流母排，再供计算与交换托盘。类别3采用电源架遥测前须核实IT设备输入边界。'] },
    cool: { s: 'chiller reject coil', up: 1.3, k: 'chiller pump cwp tower crah cdu dry', w: 'chw cw refr', n: ['Cooling electricity', '制冷用电'],
      t: ['Electricity of chillers, pumps, towers, air units and CDUs. CER divides the heat removed by this energy.', '冷机、水泵、冷却塔、空调末端及CDU的用电。CER为排出热量除以该电量。'] },
    heat: { s: 'pumps exchange coil', up: 1.2, o: 'pump', k: 'pipes pump cdu crah tcs manifold', w: 'chw fw tcs', n: ['Heat removed', '排出热量'],
      t: ['Flow and two temperatures give the heat taken out of the halls, for CER.', '由流量及供回温度得出从机房排出的热量，用于CER。'] },
    water: { a: 'makeup fire', s: 'pump', d: 22, k: 'makeup fire wtreat', w: 'mkp', n: ['Water intake', '总进水'],
      t: ['All water that enters the site. WUE divides it by the IT energy.', '进入场区的全部用水。WUE为该水量除以IT电量。'] },
    makeup: { s: 'reject', up: 3, k: 'tower wtreat makeup dry cwp', w: 'cw mkp plume', n: ['Make-up and blowdown', '补水及排污'],
      t: ['Evaporation and blowdown are most of the water use of the site.', '蒸发与排污占场区用水的大部分。'], t2: ['Closed water loops need little water. This meter shows a leak early.', '闭式水环路用水很少，该表可及早发现泄漏。'] },
    reuse: { a: 'wtreat fire', d: 22, k: 'wtreat makeup', n: ['Reused water', '回用水'],
      t: ['Water passed on for reuse outside the site. WUE category 2 deducts it.', '外送场外回用的水量，WUE类别2将其扣除。'] },
    erf: { a: 'phe pipes', s: 'pumps exchange', d: 20, k: 'phe pipes pump', n: ['Heat to a neighbour', '外送热量'],
      t: ['Heat given to a neighbour is metered where it leaves the site, for ERF.', '外送热量在离开场区处计量，用于ERF。'] },
    fuel: { a: 'fuel', d: 22, k: 'fuel gen', n: ['Generator fuel', '发电机燃油'],
      t: ['The diesel burnt gives the generator emissions in CUE category 2.', '柴油消耗量给出CUE类别2中的发电机排放。'] },
    refr: { a: 'chiller crah', s: 'chiller coil', d: 18, k: 'chiller crah', w: 'refr', n: ['Refrigerant top-ups', '冷媒加注'],
      t: ['Each top-up is weighed. The leaks count in CUE category 2.', '每次加注均称重记录，泄漏量计入CUE类别2。'] },
    wx: { d: 17, k: 'office', n: ['Weather station', '气象站'],
      t: ['Outdoor temperature and humidity explain a good or a bad month. Guarantee tests are corrected with them.', '室外温湿度用于解释各月指标的高低，并用于修正保证值试验。'] }
  };
  /* view modes in which the target of a stop is visible: 1 exterior, 2 inside, 4 floors */
  var INDOOR = { pumps: 1, chiller: 1, ups: 1, ports: 1, hall: 1, coil: 1, exchange: 1 };

  function set(s) { var o = {}; (s || '').split(' ').forEach(function (k) { if (k) o[k] = 1; }); return o; }
  function stopAt(S, ids, B, LV) {
    var a = (ids || '').split(' '), i, l;
    for (i = 0; i < a.length; i++) {
      l = S.meta.stops.filter(function (o) { return o.id === a[i] && (o.mod < 0 || o.mod === B); });
      if (l.length) return l.sort(function (x, y) { return Math.abs(x.f - LV) - Math.abs(y.f - LV); })[0];
    }
    return null;
  }
  function anchorAt(S, kinds, B) {
    var a = (kinds || '').split(' '), i, l;
    for (i = 0; i < a.length; i++) {
      l = (S.anch[a[i]] || []).filter(function (o) { return o.mod < 0 || o.mod === B; });
      if (l.length) return l.slice().sort(function (x, y) { return y.pri - x.pri; })[0];
    }
    return null;
  }
  function flat(a, b) { return Math.hypot(a[0] - b[0], a[2] - b[2]); }
  /* top of the piece of equipment of a kind nearest to a stop, if it is close by */
  function top(S, kind, B, near) {
    var best = null, m = 6;
    S.picks.forEach(function (p) { if (p.k !== GE.KI[kind] || !(p.mod < 0 || p.mod === B)) return;
      var q = [(p.b[0] + p.b[3]) / 2, p.b[4] + .1, (p.b[2] + p.b[5]) / 2], d = flat(q, near) + Math.abs(p.b[1] - near[1]) * .5; if (d < m) { m = d; best = q; } });
    return best;
  }
  /* top of a neighbouring piece of equipment, so that two points on the same plant do not share one place */
  function second(S, kinds, B, LV, near) {
    var a = kinds.split(' '), i, l;
    for (i = 0; i < a.length; i++) {
      l = S.picks.filter(function (p) { return p.k === GE.KI[a[i]] && (p.mod < 0 || p.mod === B) && (p.b[4] - p.b[1]) > .8; });
      if (!l.length) continue;
      if (l.some(function (p) { return p.f === LV; })) l = l.filter(function (p) { return p.f === LV; });
      l = l.map(function (p) { return { p: [(p.b[0] + p.b[3]) / 2, p.b[4], (p.b[2] + p.b[5]) / 2], f: p.f, m: p.m }; }).sort(function (x, y) { return flat(x.p, near) - flat(y.p, near); });
      return l.filter(function (q) { return flat(q.p, near) > 3; })[0] || l[0];
    }
    return null;
  }

  /* turn a camera until no tank, tower or other large equipment stands between it and the label */
  var SOLID = set('tes tower chiller gen fuel sub mvsg tx ldb bess ups makeup wtreat dry phe');
  function free(S, p, cam, B) {
    var best = 0, bn = 1e9;
    [0, .5, -.5, 1, -1, 1.6, -1.6, 2.2, -2.2, 3.1].forEach(function (a) {
      if (!bn) return;
      var yaw = cam.yaw + a, h = cam.d * Math.cos(cam.pit), n = 0, e = [cam.t[0] + h * Math.sin(yaw), cam.t[1] + cam.d * Math.sin(cam.pit), cam.t[2] + h * Math.cos(yaw)];
      S.picks.forEach(function (q) {
        if (!SOLID[GE.KIND[q.k]] || !(q.mod < 0 || q.mod === B) || (cam.f >= 0 && q.f > cam.f)) return;
        var t0 = .04, t1 = 1;
        for (var i = 0; i < 3; i++) { var d = (e[i] - p[i]) || 1e-6, u = (q.b[i] - p[i]) / d, w = (q.b[i + 3] - p[i]) / d; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); }
        if (t1 > t0) n++;
      });
      if (n < bn) { bn = n; best = a; }
    });
    return best ? { t: cam.t, d: cam.d, yaw: cam.yaw + best, pit: cam.pit, f: cam.f, fov: cam.fov } : cam;
  }

  function points(S, c, B, LV, selected) {
    var R=c.R, wx=S.meta.wx, out=[], views=S.meterViews||{}, keys=Object.keys(views);
    var at=views[selected]||views[B+'-'+LV]||views[keys.find(function(key){return views[key].b===B;})]||views[keys[0]];
    var calc=Q.compute(R);
    Q.meters(R).forEach(function (r) {
      var q = AT[r.id]; if (!q) return;
      if(at&&at[r.id]&&(r.id==='dist'||r.id==='rpdu')){
        var d=at[r.id], distribution=r.id==='dist';
        out.push({id:r.id,pt:r.pt,n:r.n,dev:r.dev,it:r.use==='it',name:distribution&&at.bus?['Busway end feeds','母线始端箱']:r.name,
          text:(distribution?!at.bus:at.shelf)?q.alt:q.t, p:d.p,f:at.f,m:LM.int,cam:d.cam,
          roof:false,k:set(q.k),w:set(q.w),location:at,views:views,calc:calc});
        return;
      }
      var st = stopAt(S, q.s, B, LV), an = anchorAt(S, q.a, B), p, f = 0, m = LM.site, cam;
      if (r.id === 'wx') { if (!wx) return; p = [wx[0], wx[1] + 3.3, wx[2]]; f = wx[3]; }
      else if (r.id === 'pv') { if (!wx) return; p = [wx[0], wx[1] + .9, wx[2] - 5]; f = wx[3]; }
      else if (r.id === 'refr') { an = second(S, q.a, B, LV, st ? st.t : [0, 0, 0]) || an; if (!an) return; p = an.p; f = an.f; m = an.m; }
      else if (an) { p = an.p; f = an.f; m = an.m; }
      else if (st) { p = [st.t[0], Math.max(.6, st.t[1] + Math.min(q.up || 0, st.d * .075)), st.t[2]]; f = Math.max(0, st.f); m = INDOOR[st.id] ? LM.int : LM.site;
        if (q.o) p = top(S, q.o, B, st.t) || p; }
      else return;
      /* the camera stop, if it looks at this place; else a view around the label */
      cam = st && flat(st.t, p) < st.d * .55 ? st : { t: [p[0], Math.max(.8, p[1] - 1.4), p[2]], d: q.d || 20, yaw: .64, pit: .5, f: f && m === LM.int ? f : -1 };
      cam = free(S, p, cam, B);
      out.push({ calc:calc, id: r.id, pt: r.pt, n: r.n, dev: r.dev, it: r.use === 'it', name: r.id === 'dist' ? r.name : q.n,
        text: r.id === 'makeup' && !(R.me.ctN || R.me.iecN) ? q.t2 : q.t, p: p, f: f, m: m, cam: cam, roof: p[1] > S.meta.BH + .4, k: set(q.k), w: set(q.w) });
    });
    return out;
  }

  /* KPI tiles: value, formula in the letters of the points, letters it needs */
  function values(c) {
    var k = Q.compute(c.R), X = { 1: 'C', 2: 'D', 3: 'E' }[k.cat], out = [
      { id: 'PUE', v: F(k.pue, 2), f: ['(A + B) ÷ ' + X, '（A + B）÷ ' + X], l: 'AB' + X, t: ['Total energy divided by the IT energy.', '总能耗除以IT电量。'] },
      { id: 'CER', v: F(k.cer, 2), f: ['G ÷ F', 'G ÷ F'], l: 'FG', t: ['Heat removed divided by the electricity used to remove it.', '排出热量除以制冷用电。'] },
      { id: 'WUE_1', v: F(k.wue1, 2), u: 'm³/MWh', f: ['H ÷ ' + X, 'H ÷ ' + X], l: 'H' + X, t: ['Water taken in divided by the IT energy.', '进水量除以IT电量。'] },
      { id: 'CUE_1', v: F(k.cue1, 2), u: 'kg CO₂/kWh', f: ['A × grid factor ÷ ' + X, 'A × 电网因子 ÷ ' + X], l: 'A' + X, t: ['CO₂ of the grid electricity divided by the IT energy.', '电网用电的CO₂排放除以IT电量。'] },
      { id: 'CUE_2', v: F(k.cue2, 2), u: 'kg CO₂e/kWh', f: ['(A × grid factor + K) ÷ ' + X, '（A × 电网因子 + K）÷ ' + X], l: 'AK' + X, t: ['Adds generator fuel and refrigerant leaks.', '另计发电机燃油及冷媒泄漏。'] },
      { id: 'REF', v: F(k.ref, 2), f: ['renewable energy ÷ (A + B)', '可再生能源 ÷（A + B）'], l: 'AB', t: ['Metered solar and certificates divided by the total energy.', '实测光伏电量与绿证之和除以总能耗。'] }
    ];
    if (k.erf > 0) out.push({ id: 'ERF', v: F(k.erf, 2), f: ['J ÷ (A + B)', 'J ÷（A + B）'], l: 'ABJ', t: ['Heat used outside the site divided by the total energy.', '场外利用热量除以总能耗。'] });
    out.load = k.load;
    return out;
  }

  function meterDetail(p){
    var a=p.location, k=p.calc, cat={ups:1,dist:2,rpdu:3}[p.id], out='';
    if(a){
      var label=te(['Building, floor and rack','楼栋、楼层与机柜']);
      out+='<select class="tc3-meter-place" data-kpi-level aria-label="'+label+'">'+Object.keys(p.views).map(function(key){
        var loc=p.views[key],slot=loc.slot;
        return '<option value="'+key+'"'+(key===a.key?' selected':'')+'>B'+(loc.b+1)+' · F'+(loc.f+1)+' · '+te(['Row ','列 '])+slot.row+' · '+te(slot.hd?['HD','高密']:['Standard','标准'])+'</option>';
      }).join('')+'</select>';
      var ident=te(a.feeds===2?['A + B','A + B']:['A only','仅A路']);
      if(p.id==='dist'){
        out+='<b>'+ident+' · '+(a.bus?F(a.amps)+' A '+te(['busway','母线']):te(['floor PDU','列头柜']))+'</b>';
      }else{
        out+='<b>'+ident+' · '+te(a.type)+'</b>';
      }
    }
    out+='<span>'+te(p.text)+'</span>';
    if(cat){
      out+='<nav class="tc3-meter-steps" aria-label="'+te(['Power path','供电路径'])+'">'+['ups','dist','rpdu'].map(function(id,i){
        var name=['C · UPS',te(['D · Row','D · 列配电']),te(['E · Rack','E · 机柜'])][i];
        return id===p.id?'<strong aria-current="step">'+name+'</strong>':'<button type="button" data-kp3="'+id+'">'+name+'</button>';
      }).join(' → ')+'</nav>';
      out+='<small>'+te(['Category '+cat+' · modelled site IT energy','类别'+cat+' · 全场IT电量估算'])+'<br><b>'+F(k.eitBy[cat])+' '+te(['MWh/year','MWh/年'])+'</b> · '+te(['Use one boundary. Never sum C, D and E.','只采用一个边界，C、D、E不可相加。'])+'</small>';
    }
    out+='<small>'+te(['Site allowance','全场预估'])+' · '+F(p.n)+' × '+te(p.dev)+'</small>';
    if(a&&p.id==='dist'&&a.bus)out+='<a class="tc3-meter-ref" href="https://starlinepower.com/products/critical-power-monitor/end-feed-metering" target="_blank" rel="noopener">Starline · '+te(['End feed monitoring','始端监测'])+' ↗</a>';
    if(a&&p.id==='rpdu'&&a.shelf&&a.gb)out+='<a class="tc3-meter-ref" href="https://docs.nvidia.com/dgx/dgxgb200-user-guide/hardware.html" target="_blank" rel="noopener">NVIDIA · DGX GB ↗</a>';
    if(a&&p.id==='rpdu')out+='<button type="button" class="tc3-meter-open" data-kp3a="rack">'+te(['Follow power inside this rack','查看此柜内部供电'])+' →</button>';
    return '<div class="tc3-in-t">'+out+'</div>';
  }

  /* side panel; st = { id, kpi, pts, vals } */
  function panel(st, nb) {
    var kv = st.vals.filter(function (v) { return v.id === st.kpi; })[0];
    return '<div class="tc3-in-h"><b>' + te(['Meters for the KPIs', '指标测点']) + '<small>ISO/IEC 30134</small></b><button type="button" data-kp3a="close" title="' + te(['Close', '关闭']) + '" aria-label="' + te(['Close', '关闭']) + '">×</button></div>' +
      '<div class="tc3-kv" role="group" aria-label="KPI">' + st.vals.map(function (v) {
        return '<button type="button" data-kp3k="' + v.id + '" aria-pressed="' + (v.id === st.kpi) + '"><span>' + Q.sub(v.id) + '</span><b>' + v.v + '</b></button>'; }).join('') + '</div>' +
      (kv ? '<div class="tc3-kf"><b>' + Q.sub(kv.id) + ' = ' + te(kv.f) + '</b><span>' + te(kv.t) + (kv.u ? ' ' + te(['Unit: ', '单位：']) + kv.u + '.' : '') + '</span></div>' :
        '<p class="tc3-in-i">' + te(['Design estimates at ' + F(st.vals.load) + ' % IT load. Choose a KPI to see its meters, or a meter to go there.', 'IT负载' + F(st.vals.load) + '%时的设计估算。选择指标可查看所用测点，选择测点可前往其位置。']) + '</p>') +
      '<ol class="tc3-in-s tc3-ks">' + st.pts.map(function (p) {
        var on = p.id === st.id, off = kv && kv.l.indexOf(p.pt) < 0;
        return '<li><button type="button" data-kp3="' + p.id + '" aria-expanded="' + on + '" class="' + (on ? 'on' : '') + (p.it ? ' it' : '') + (off ? ' off' : '') + '"><i>' + p.pt + '</i><span>' + te(p.name) + (p.it ? ' <u>' + te(['IT energy', 'IT电量']) + '</u>' : '') + '</span><em>× ' + F(p.n) + '</em></button>' +
          (on ? meterDetail(p) : '') + '</li>'; }).join('') + '</ol>' +
      (nb > 1 ? '<p class="tc3-in-i">' + te(['Select D or E to change buildings and floors. Quantities cover the entire site.', '选择D或E可切换楼栋与楼层，数量按全场统计。']) + '</p>' : '') +
      '<button type="button" class="tc3-in-b" data-kp3a="open">' + te(['Values and calculation', '数值与计算']) + ' →</button>';
  }

  /* ================================================================ weather station (point L): mast, radiation shield, wind sensors, logger */
  function weather(S) {
    var e = (S.anch.earth || [])[0], b = (S.anch.bldg || [])[0]; if (!e || !b) return;
    var y = e.p[1] - 4.25, x = e.p[0] + 1.9, z = Math.max(e.p[2] + 2.5, b.p[2] - 11.2), f = e.f, m0 = S.mod;   /* roof strip behind the stair head */
    var W = [238, 241, 246], G = [118, 126, 142];
    function o(c, x2) { var r = { c: c, L: 'roof', k: 'office', f: f, seg: 10, fg: GE.NOEDGE }; for (var i in x2) r[i] = x2[i]; return r; }
    S.mod = 0;
    S.box(x - .35, y, z - .35, x + .35, y + .16, z + .35, o([150, 154, 164]));
    S.cyl(x, y + .16, z, .05, 3.04, o(G));
    S.box(x - .75, y + 2.62, z - .03, x + .75, y + 2.68, z + .03, o(G));
    for (var i = 0; i < 5; i++) S.cyl(x - .7, y + 2.12 + i * .1, z, .17, .06, o(W));   /* louvred shield of the temperature and humidity sensor */
    S.cyl(x + .7, y + 2.68, z, .02, .32, o(G)); S.fan(x + .7, y + 3.03, z, .24, 3, { k: 'office', f: f, L: 'roof', s: 2 });   /* wind speed */
    S.box(x - .3, y + 3.24, z - .012, x + .34, y + 3.38, z + .012, o([224, 92, 60]));   /* wind vane */
    S.box(x - .2, y + 1.1, z + .05, x + .2, y + 1.66, z + .27, o(W));
    S.pick([x - .95, y, z - .4, x + .98, y + 3.45, z + .4], 'office', f, 'roof');
    S.picks[S.picks.length - 1].tip = ['Weather station — outdoor temperature and humidity, needed to compare months and to correct guarantee tests', '气象站 — 测量室外温度及湿度，用于比较各月指标并修正保证值试验'];
    S.mod = m0;
    S.meta.wx = [x, y, z, f];
  }
  var build0 = SITE.build;
  SITE.build = function (c, pl) { var S = build0.apply(SITE, arguments); try { weather(S); } catch (er) { console.error(er); } return S; };

  /* "Show the meters in the 3D model" in the KPI topic (tc-kpi.js) */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-kpi3d]'); if (!b || !g.DC3D || !g.DC3D.kpi) return;
    TC.close();
    if (TC.state.view === '2d') { TC.state.view = '3d'; TC.render(); }
    g.DC3D.kpi(true);
    var h = document.querySelector('.tc3'); if (h) { var r = h.getBoundingClientRect(); g.scrollTo({ top: Math.max(0, r.top + g.pageYOffset - 130), behavior: 'smooth' }); }
  });

  g.DC3DKpi = { points: points, values: values, panel: panel };
})(window);
