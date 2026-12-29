/* Data Center Project Assessment — connected design model.
 * Shared by the Project Technology Simulation (assets/js/techcard.js) and the knowledge-document generators
 * (0. Source Scripts), so the website, the deck and the specification describe the same links.
 * A design change set { engineKey: value } is applied to a design-basis input before the proposal layer and the engine run,
 * so every connected system follows its rules. Pure functions, no DOM; runs in the browser and in Node. */
(function (g) {
  'use strict';
  var DB = g.DCDB, E = g.DCEngine, P = g.DCPropose;
  function F(x, d) { return isFinite(x) ? E.fmt(x, d || 0) : '–'; }
  /* connected design: the basis input + the user's design changes go through the proposal layer and the engine together,
     so every system follows its rules. '__auto__' returns a proposal key to its rule when the basis itself fixed it. */
  function applyChg(input, chg) {
    input.ov = input.ov || {};
    Object.keys(chg || {}).forEach(function (k) {
      var v = chg[k];
      if (v === '__auto__') { delete input[k]; input.ov[k] = false; return; }
      if (k === 'itMW') { input.sizing = 'mw'; input.itMW = v; return; }
      if (k === 'racks') { input.sizing = 'racks'; input.racks = v; return; }
      input[k] = v;
      if (P.AUTO.indexOf(k) >= 0) input.ov[k] = true;
    });
    return input;
  }
  /* results compared before / after a change (grouped by system) */
  function usd(v) { return v >= 1e9 ? 'USD ' + F(v / 1e9, 2) + ' B' : (v >= 1e6 ? 'USD ' + F(v / 1e6, 1) + ' M' : 'USD ' + F(v / 1e3, 0) + ' k'); }
  var MG = { P: ['Power path', '供电路径'], W: ['White space & IT', '白区与IT'], C: ['Cooling', '制冷'], F: ['Fire | security | monitoring', '消防·安防·监控'], B: ['Building, cost & schedule', '建筑、投资与工期'] };
  function metrics(x) {
    var R = x.R, p = x.p, el = R.el, hv = el.hv, me = R.me, sp = R.sp, c = R.cap, fs = R.fs, M = [], kp = g.DCKPI ? g.DCKPI.compute(R) : null;   /* ISO/IEC 30134 (assets/js/kpi.js) */
    function m(g, id, l, v) { M.push({ g: g, id: id, l: l, v: v }); }
    m('P', 'md', ['Maximum demand', '最大需量'], F(el.mva, 1) + ' MVA | ' + F(el.demandKW) + ' kW');
    m('P', 'conn', ['PLN connection', 'PLN接入'], [hv.name + ' | ' + hv.circ + ' circuit(s)', hv.name + ' | ' + hv.circ + '回进线']);
    m('P', 'gis', ['HV substation', '高压变电站'], hv.gis ? hv.name + ' GIS (Ur ' + hv.ur + ' kV) | ' + hv.ik + ' kA | ' + F(hv.busA) + ' A' : ['none (20 kV supply)', '无（20 kV供电）']);
    m('P', 'pcc', ['Fault level at the connection point | Isc/IL', '接入点短路水平 | Isc/IL'], F(hv.pccIk, 1) + ' kA | ' + F(hv.ssc) + ' MVA | ' + F(R.gimp ? R.gimp.scr : 0));
    m('P', 'ibt', ['EHV/HV transformers', '超高压/高压联络变压器'], hv.ibt ? hv.ibt.total + ' × ' + hv.ibt.mva + ' MVA ' + hv.ibt.ratio : '–');
    m('P', 'ht', ['HV/MV transformers', '高压/中压主变压器'], hv.ht ? hv.ht.total + ' × ' + hv.ht.mva + ' MVA ' + hv.ht.ratio + ' | uk ' + hv.ht.uk + ' %' : '–');
    m('P', 'mv', ['20 kV switchgear', '20 kV开关柜'], hv.mv.boards + ' × ' + F(hv.mv.busA) + ' A | ' + hv.mv.ik + ' kA');
    m('P', 'tx', ['MV/LV transformers', '中/低压变压器'], el.txTotal + ' × ' + F(el.txSize) + ' kVA (' + el.txLabel + (el.txSU ? ' | ' + el.txSU.k + ' GPU SU / block' : '') + ')');
    m('P', 'lv', ['LV main breaker | fault level', '低压主断路器 | 短路水平'], F(el.lv.acb) + ' A | ' + el.lv.icw + ' kA');
    m('P', 'gen', ['Generators', '发电机'], el.genTotal + ' × ' + F(el.genSize) + ' kWe (' + el.genLabel + ') | ' + (el.genV === 'MV' ? '20 kV' : (el.lvV || 400) + ' V'));
    m('P', 'fuel', ['Fuel storage', '燃油储存'], F(el.fuelL / 1000) + ' m³ | ' + el.tanks + ' × ' + el.tankSize + ' m³ | ' + p.fuelH + ' h');
    m('P', 'ups', ['UPS', 'UPS'], el.upsTotal + ' × ' + F(el.upsSize) + ' kW (' + el.upsLabel + ')');
    m('P', 'batt', ['Batteries', '蓄电池'], F(el.battKWh) + ' kWh | ' + p.upsMin + ' min | ' + (p.battery === 'LI' ? 'LFP' : 'VRLA'));
    m('P', 'bess', ['BESS', '储能'], el.bess ? F(el.bess.mw, 1) + ' MW / ' + F(el.bess.mwh, 1) + ' MWh' : '–');
    m('P', 'pq', ['Grid impact: harmonic TDD | AI voltage step', '电网影响：谐波TDD | AI电压阶跃'], R.gimp ? F(R.gimp.tdd, 1) + ' % / ' + F(R.gimp.tddLimit, 1) + ' % | ' + F(R.gimp.dvAi, 2) + ' %' + (R.gimp.ahf ? ' | AHF' : '') : '–');
    m('P', 'tar', ['PLN tariff', 'PLN电价'], 'Rp ' + F(p.tariffIDR, 1) + '/kWh | ' + (p.ov && p.ov.tariffIDR ? 'Input' : DB.tariffName ? DB.tariffName(el.hv.kv, el.mva) : DB.tariffBasis(el.hv.kv, el.mva).id));
    m('W', 'it', ['IT load', 'IT负载'], F(c.itMW, 2) + ' MW');
    m('W', 'racks', ['Racks (standard + high-density)', '机柜（标准+高密度）'], F(c.racks) + ' (' + F(c.stdR) + ' + ' + F(c.hdR) + ')');
    m('W', 'dens', ['Rack density average / maximum', '机柜密度 平均/最大'], F(c.avgDens, 1) + ' / ' + F(c.maxDens, 0) + ' kW');
    m('W', 'rows', ['Rows | IT distribution', '列数 | IT配电'], el.rows + ' | ' + (el.useBusway ? el.busways + ' × ' + el.bwA + ' A' + (el.bwHdA && el.bwHdA !== el.bwA ? ' / ' + el.bwHdA + ' A' : '') : el.pdus + ' PDU'));
    m('W', 'rpdu', ['Rack PDUs', '机柜PDU'], F(el.rpdus));
    m('W', 'ws', ['White space | halls', '白区 | 机房'], F(sp.ws) + ' m² | ' + sp.halls);
    m('C', 'pue', ['PUE annual / design day', 'PUE 年均/设计日'], F(R.eff.pue, 2) + ' / ' + F(R.eff.puePeak, 2));
    if (kp) m('C', 'kpue', ['PUE as metered (ISO/IEC 30134-2)', '计量PUE（ISO/IEC 30134-2）'], [F(kp.pue, 2) + ' | category ' + kp.cat + ' | ' + kp.load + ' % load', F(kp.pue, 2) + ' | 类别' + kp.cat + ' | 负载' + kp.load + '%']);
    if (kp) m('C', 'cer', ['Cooling efficiency ratio (CER)', '制冷效率比（CER）'], F(kp.cer, 2));
    m('C', 'cool', ['Cooling system', '制冷系统'], [R.cool.obj.en, R.cool.obj.zh]);
    m('C', 'cop', ['Chiller COP | free cooling', '冷机COP | 自然冷却'], me.model && me.model.cop ? F(me.model.cop, 2) + ' | ' + F(me.model.free * 100) + ' %' : '–');
    m('C', 'ch', ['Chillers', '冷水机组'], me.chN ? (me.chN + me.chR) + ' × ' + F(me.chSize) + ' kW | ' + F(me.chwLoad) + ' kW' : '–');
    m('C', 'ct', ['Cooling towers', '冷却塔'], me.ctN ? (me.ctN + me.ctR) + ' | ' + F(me.rejKW) + ' kW' : '–');
    m('C', 'tes', ['Thermal storage', '蓄冷'], me.tesM3 ? F(me.tesM3) + ' m³ | ' + F(me.tesS / 60) + ' min' : '–');
    m('C', 'term', ['Air terminals', '末端空调'], me.term ? (me.term.n + me.term.r) + ' × ' + (me.term.cap || me.term.size) + ' kW' : (me.cracN ? (me.cracN + me.cracR) + ' × ' + me.cracSize + ' kW' : (me.iecN ? (me.iecN + me.iecR) + ' × 400 kW' : '–')));
    m('C', 'cdu', ['CDUs | dry coolers', 'CDU | 干冷器'], me.cduN ? (me.cduN + me.cduR) + ' × ' + F(me.cduSize) + ' kW | ' + (me.dcN + me.dcR) : '–');
    m('C', 'water', ['WUE | make-up water', 'WUE | 补水量'], F(R.eff.wue, 2) + ' L/kWh | ' + F(me.waterDay) + ' m³/d');
    if (kp) m('C', 'wuek', ['WUE₁ | WUE₂ | WUE₃ (ISO/IEC 30134-9)', 'WUE₁ | WUE₂ | WUE₃（ISO/IEC 30134-9）'], F(kp.wue1, 2) + ' | ' + F(kp.wue2, 2) + ' | ' + (kp.wue3 === null ? '–' : F(kp.wue3, 2)) + ' m³/MWh');
    m('F', 'gas', ['Hall gas allowance | HFC-227ea', '机房气体估算 | 七氟丙烷'], fs.gasZones ? fs.gasZones + ' | ' + F(fs.agentKg) + ' kg' : ['pre-action sprinklers', '预作用喷淋']);
    m('F', 'asd', ['ASD allowance', '吸气探测器估算'], F(fs.asd));
    m('F', 'cams', ['Cameras | access doors', '摄像机 | 门禁'], F(fs.cams) + ' | ' + F(fs.readers));
    m('F', 'pts', ['BMS points | EPMS meters', 'BMS点 | EPMS电表'], F(fs.bmsPts) + ' | ' + F(fs.meters));
    m('B', 'gfa', ['GFA | storeys', '建筑面积 | 层数'], F(sp.gfa) + ' m² | ' + p.floors);
    m('B', 'site', ['Site area | floor load', '用地 | 楼面荷载'], F(sp.siteNeed / 1e4, 2) + ' ha | ' + sp.floorLoad + ' kN/m²');
    m('B', 'capex', ['CAPEX (facility, PLN connection, contingency)', '投资（设施、PLN接入、不可预见）'], usd(R.capex.facility + R.capex.utility + R.capex.cont));
    m('B', 'util', ['PLN connection cost', 'PLN接入投资'], usd(R.capex.utility));
    m('B', 'en', ['Energy cost per year', '年电费'], usd(R.opex.energy));
    if (kp) m('B', 'cue', ['Carbon (CUE₁ | CUE₂)', '碳排放（CUE₁ | CUE₂）'], F(kp.cue1, 2) + ' | ' + F(kp.cue2, 2) + ' kg CO₂e/kWh');
    if (kp) m('B', 'ref', ['Renewable | reused energy (REF | ERF)', '可再生 | 再利用能源（REF | ERF）'], F(kp.ref, 2) + ' | ' + F(kp.erf, 2));
    m('B', 'sch', ['Programme to ready-for-service', '至投产工期'], [R.sched.total + ' months', R.sched.total + '个月']);
    return M;
  }
  /* design parameters (each one is editable in a calculator of the simulation and listed in the knowledge documents): value now, rule value (AUTO), options or range */
  var DG = { S: ['Site & load', '场地与负载'], W: ['IT & white space', 'IT与白区'], P: ['Power path', '供电路径'], C: ['Cooling', '制冷'], B: ['Building', '建筑'], $: ['Energy & commercial', '能源与商务'], K: ['Performance KPIs', '性能指标'] };
  var CAT_O = [[1, ['1 | UPS output', '1 | UPS输出端']], [2, ['2 | PDU or busway output', '2 | PDU或母线输出端']], [3, ['3 | Rack PDU', '3 | 机架PDU']]];
  var VFD_O = [[35, ['6-pulse with DC choke ≈ 35 %', '6脉波+直流电抗器 约35%']], [10, ['18-pulse ≈ 10 %', '18脉波 约10%']], [5, ['Active front end ≈ 5 %', '有源前端 约5%']]];
  /* UPS / IT rectifier front end — THDi at full load (Deltamas study: ideal 12-pulse library model 14 % exceeds the limits; IGBT active front ends < 5 %) */
  var UPS_O = [[3, ['IGBT active front end ≈ 3 % (< 5 %)', 'IGBT有源前端约3%（<5%）']], [8, ['12-pulse with passive filter ≈ 8 %', '12脉波+无源滤波约8%']], [14, ['12-pulse ≈ 14 % (study library model)', '12脉波约14%（研究库模型）']], [30, ['6-pulse ≈ 30 %', '6脉波约30%']]];
  function kOpts(list, unit) { return list.map(function (v) { return [v, F(v) + ' ' + unit]; }); }
  function designParams(x) {
    var R = x.R, p = x.p, pr = x.prop || {}, el = R.el, hv = el.hv, me = R.me, c = R.cap, K = E.K, yn = [[true, ['Yes', '是']], [false, ['No', '否']]];
    var plats = DB.platforms.map(function (q) { return [q.id, [q.en + ' | ' + q.kw + ' kW', q.zh + ' | ' + q.kw + ' kW']]; });
    var kvO = E.KV.map(function (o) { var a = hv.opts.filter(function (z) { return z.kv === o.kv; })[0] || {}; return [o.kv, [o.en + (a.rule ? ' — recommended' : (o.intl ? '' : (a.avail === 3 ? ' — planned' : (a.avail ? '' : ' — not in this grid')))), o.zh + (a.rule ? '——建议' : (o.intl ? '' : (a.avail === 3 ? '——规划中' : (a.avail ? '' : '——本电网无'))))]]; });
    return [
      { g: 'S', k: 'loc', l: ['Location (PLN system, climate, land)', '地点（PLN电网、气候、地价）'], o: DB.idLocs.map(function (L) { return [L.id, [L.en + ' | ' + L.provEn, L.zh + ' | ' + L.provZh]]; }), v: p.loc },
      { g: 'S', k: 'itMW', l: ['IT load', 'IT负载'], u: 'MW', min: 0.05, max: 3000, st: 0.05, v: c.itMW },
      { g: 'S', k: 'tier', l: ['Resilience (Uptime Tier)', '韧性等级（Uptime Tier）'], o: [[1, 'Tier I'], [2, 'Tier II'], [3, 'Tier III'], [4, 'Tier IV']], v: p.tier, r: pr.tier },
      { g: 'W', k: 'stdPlat', l: ['Standard IT platform', '标准IT平台'], o: plats, v: p.stdPlat, r: pr.stdPlat },
      { g: 'W', k: 'dens', l: ['Standard rack design load', '标准机柜设计功率'], u: 'kW', min: 1, max: 80, st: 0.5, v: c.sd, r: pr.dens },
      { g: 'W', k: 'hdPlat', l: ['High-density IT platform', '高密度IT平台'], o: plats, v: p.hdPlat, r: pr.hdPlat },
      { g: 'W', k: 'hdShare', l: ['High-density share of racks', '高密度机柜占比'], u: '%', min: 0, max: 100, st: 1, v: p.hdShare, r: pr.hdShare },
      { g: 'W', k: 'hdDens', l: ['High-density rack design load', '高密度机柜设计功率'], u: 'kW', min: 5, max: 400, st: 1, v: p.hdDens, r: pr.hdDens },
      { g: 'W', k: 'rackRow', l: ['Racks per row', '每列机柜数'], u: '', min: 4, max: 40, st: 1, v: el.rackRow, r: (p.rackW || 600) >= 800 ? 16 : 20 },
      { g: 'P', k: 'hvKV', l: ['PLN connection voltage', 'PLN接入电压'], o: kvO, v: hv.kv, r: hv.rule },
      { g: 'P', k: 'pkPUE', l: ['Design-day PUE (peak cooling)', '设计日PUE（峰值制冷）'], u: '', min: 1.03, max: 2.5, st: 0.01, v: +R.eff.puePeak.toFixed(2), r: +R.eff.pueRule.toFixed(2) },
      { g: 'P', k: 'mdKVA', l: ['Maximum demand', '最大需量'], u: 'kVA', min: 10, max: 5000000, st: 10, v: Math.round(el.demandKVA), r: Math.round(el.demandRule) },
      { g: 'P', k: 'ikPCC', l: ['Fault level at the connection point', '接入点短路电流'], u: 'kA', min: 5, max: 80, st: 0.5, v: hv.pccIk, r: hv.pccRule },
      { g: 'P', k: 'hvKm', l: ['HV connection cable route length', '高压接入电缆路径长度'], u: 'km', min: 0, max: 60, st: 0.1, v: R.gimp ? R.gimp.km : 5, r: hv.kv <= 150 ? 5 : 1, off: hv.kv <= 20 },
      { g: 'P', k: 'htMVA', l: ['HV/MV transformer rating', '高压/中压主变容量'], u: 'MVA', min: 10, max: 500, st: 1, v: hv.ht ? hv.ht.mva : 60, r: hv.ht ? hv.ht.rule : null, off: !hv.ht },
      { g: 'P', k: 'htUk', l: ['HV/MV transformer impedance', '主变短路阻抗'], u: '%', min: 6, max: 30, st: 0.5, v: hv.ht ? hv.ht.uk : 12.5, r: hv.ht ? hv.ht.ukRule : null, off: !hv.ht },
      { g: 'P', k: 'lvV', l: ['LV system voltage', '低压系统电压'], o: [[400, ['230/400 V — IEC 60038 / SNI standard', '230/400 V——IEC 60038/SNI标准']], [415, ['240/415 V', '240/415 V']], [480, ['277/480 V — 4,000 kVA units', '277/480 V——4,000 kVA单台']], [690, ['400/690 V — mechanical; IT via 690/400 V', '400/690 V——机械负荷；IT经690/400 V']]], v: el.lvV || 400, r: 400 },
      { g: 'P', k: 'txKVA', l: ['MV/LV transformer rating (20 kV / LV)', '中/低压变压器容量（20 kV/低压）'], u: 'kVA', min: 100, max: 6300, st: 5, v: el.txSize, r: el.txRule },
      { g: 'P', k: 'txArch', l: ['MV/LV redundancy configuration', '中/低压变压器冗余配置'], o: [['N1', ['N+1 — one reserve transformer per block', 'N+1——每个模块一台备用变压器']], ['DR', ['3N/2 — any two of three carry the load', '3N/2——三台中任意两台可带全部负荷']], ['2N', ['2N — A / B', '2N——A/B']]], v: el.txArch, r: p.tier >= 4 ? '2N' : 'N1' },
      { g: 'P', k: 'txSU', l: ['MV/LV blocks aligned with GPU scalable units', '中/低压模块与GPU可扩展单元对齐'], o: [['SU', ['aligned — each block carries whole SUs', '对齐——每个模块承载整数个可扩展单元']], ['OFF', ['not aligned — fewest transformers', '不对齐——变压器台数最少']]], v: el.txSU ? 'SU' : 'OFF', r: el.txSURule ? 'SU' : 'OFF', off: !el.txSUOk },
      { g: 'P', k: 'chV', l: ['Chiller supply voltage', '冷机供电电压'], o: [['LV', ['chillers on the LV system', '冷机接低压系统']], ['MV', ['6.6 kV chillers via 20/6.6 kV transformers', '经20/6.6 kV变压器的6.6 kV冷机']]], v: el.chV, r: el.chVRule, off: !(el.chKWe > 0) },
      { g: 'P', k: 'txLoad', l: ['Transformer loading limit', '变压器负载率上限'], u: '%', min: 50, max: 100, st: 1, v: Math.round(el.txLoad * 100), r: K.TX_LOAD * 100 },
      { g: 'P', k: 'genKW', l: ['Generator rating (continuous)', '发电机容量（持续功率）'], o: kOpts([300, 500, 800, 1000, 1250, 1500, 2000, 2500, 3000, 3500], 'kWe'), v: el.genSize, r: el.genRule },
      { g: 'P', k: 'genV', l: ['Generator voltage', '发电机电压'], o: [['LV', ['LV sets with ATS', '低压机组+ATS']], ['MV', ['20 kV paralleled plant', '20 kV并机电站']]], v: el.genV, r: el.demandKW > 6000 ? 'MV' : 'LV' },
      { g: 'P', k: 'fuelH', l: ['Fuel autonomy', '燃油自持时间'], u: 'h', min: 4, max: 120, st: 1, v: p.fuelH, r: pr.fuelH },
      { g: 'P', k: 'upsKW', l: ['UPS system rating', 'UPS单系统容量'], o: kOpts([300, 500, 800, 1000, 1200, 1500, 1600], 'kW'), v: el.upsSize, r: el.upsRule },
      { g: 'P', k: 'battery', l: ['Battery chemistry', '电池类型'], o: [['LI', ['Li-ion LFP', '磷酸铁锂']], ['VRLA', ['VRLA', '阀控铅酸']]], v: p.battery, r: pr.battery },
      { g: 'P', k: 'upsMin', l: ['UPS autonomy', 'UPS后备时间'], u: 'min', min: 1, max: 30, st: 1, v: p.upsMin, r: pr.upsMin },
      { g: 'P', k: 'eco', l: ['UPS eco-mode', 'UPS节能模式'], o: yn, v: !!p.eco, r: pr.eco },
      { g: 'P', k: 'bessOn', l: ['Battery energy storage (BESS)', '电池储能（BESS）'], o: yn, v: !!p.bessOn, r: pr.bessOn },
      { g: 'P', k: 'bessSh', l: ['BESS power share of IT', '储能功率占IT比例'], u: '%', min: 1, max: 60, st: 1, v: el.bess ? Math.round(el.bess.mw / c.itMW * 100) : 10, off: !p.bessOn },
      { g: 'P', k: 'bessH', l: ['BESS duration', '储能时长'], u: 'h', min: 0.5, max: 6, st: 0.5, v: p.bessH, r: pr.bessH, off: !p.bessOn },
      { g: 'P', k: 'upsThd', l: ['UPS / IT front end (current distortion)', 'UPS/IT整流方式（电流畸变）'], o: UPS_O, v: R.gimp ? R.gimp.ut : 3, r: 3 },
      { g: 'P', k: 'vfdThd', l: ['Drive front end (current distortion)', '变频驱动整流方式（电流畸变）'], o: VFD_O, v: R.gimp ? R.gimp.vt : 35, r: 35 },
      { g: 'P', k: 'ahf', l: ['Active harmonic filters on drives', '驱动负荷有源滤波器'], o: yn, v: !!(R.gimp && R.gimp.ahf), r: R.gimp ? R.gimp.ahfAuto : null },
      { g: 'P', k: 'aiSwing', l: ['AI load swing (share of AI load)', 'AI负荷波动（占AI负荷）'], u: '%', min: 0, max: 100, st: 5, v: R.gimp ? R.gimp.swing : 0, r: R.gimp && R.gimp.aiKW > 0 ? 50 : 0, off: !(R.gimp && R.gimp.aiKW > 0) },
      { g: 'C', k: 'cooling', l: ['Cooling system', '制冷系统'], o: DB.cooling.map(function (q) { return [q.id, [q.en, q.zh]]; }), v: p.cooling, r: pr.cooling },
      { g: 'C', k: 'chKW', l: ['Chiller size', '冷机单机容量'], o: kOpts([500, 1000, 1407, 2461, 3517], 'kW'), v: me.chSize || 1407, r: me.chRule, off: !me.chN },
      { g: 'C', k: 'chwDT', l: ['Chilled-water ΔT', '冷冻水温差'], u: 'K', min: 4, max: 14, st: 0.5, v: me.chwDT || K.CHW_DT, r: K.CHW_DT, off: !me.chN },
      { g: 'C', k: 'chws', l: ['Chilled-water supply temperature', '冷冻水供水温度'], u: '°C', min: 6, max: 24, st: 0.5, v: me.cp ? me.cp.chws : E.COOLDEF.chws, r: E.COOLDEF.chws, off: !me.chN },
      { g: 'C', k: 'airDT', l: ['Server air temperature rise', '服务器空气温升'], u: 'K', min: 6, max: 20, st: 1, v: me.cp ? me.cp.airDT : E.COOLDEF.airDT, r: E.COOLDEF.airDT },
      { g: 'C', k: 'twAppr', l: ['Cooling-tower approach', '冷却塔逼近度'], u: 'K', min: 2, max: 8, st: 0.5, v: me.cp ? me.cp.twAppr : E.COOLDEF.twAppr, r: E.COOLDEF.twAppr, off: !me.ctN },
      { g: 'C', k: 'tesS', l: ['Thermal-storage ride-through', '蓄冷后备时间'], u: 's', min: 60, max: 1800, st: 30, v: me.tesS || 600, r: p.tier >= 4 ? 900 : (p.tier >= 3 ? 600 : 300), off: !me.chN },
      { g: 'C', k: 'cduKW', l: ['CDU capacity', 'CDU容量'], o: kOpts([400, 800, 1000, 1500, 2000, 2500], 'kW'), v: me.cduSize || 800, r: me.cduRule, off: !me.cduN },
      { g: 'C', k: 'liqSh', l: ['Share of high-density rack heat to liquid', '高密度机柜热量液冷占比'], u: '%', min: 50, max: 100, st: 1, v: Math.round((p.liqSh > 0 ? p.liqSh / 100 : (R.hdP.liq || 0.8)) * 100), r: Math.round((R.hdP.liq || 0.8) * 100), off: R.cool.tech !== 'DLC' || !c.hdR },
      { g: 'C', k: 'coc', l: ['Cooling-tower cycles of concentration', '冷却塔浓缩倍数'], u: '', min: 2, max: 10, st: 0.5, v: p.coc > 1 ? p.coc : 5, r: 5, off: !(me.ctN || R.cool.airTech === 'IEC' || R.cool.liquidKW > 0) },
      { g: 'B', k: 'floors', l: ['Storeys', '层数'], u: '', min: 1, max: 8, st: 1, v: p.floors, r: pr.floors },
      { g: 'B', k: 'raised', l: ['Raised floor', '架空地板'], o: [['YES', ['Yes', '是']], ['NO', ['No', '否']]], v: R.sp.raised ? 'YES' : 'NO', r: pr.raised },
      { g: 'B', k: 'kdb', l: ['Site coverage (KDB)', '建筑密度（KDB）'], u: '%', min: 20, max: 90, st: 5, v: p.kdb, r: pr.kdb },
      { g: '$', k: 'tariffIDR', l: ['PLN tariff', 'PLN电价'], u: 'Rp/kWh', min: 500, max: 3000, st: 0.01, v: p.tariffIDR, r: pr.tariffIDR },
      { g: '$', k: 'targetOcc', l: ['Average utilisation', '平均利用率'], u: '%', min: 10, max: 100, st: 5, v: p.targetOcc, r: pr.targetOcc },
      { g: '$', k: 'renewable', l: ['Renewable energy share', '可再生能源占比'], u: '%', min: 0, max: 100, st: 5, v: p.renewable, r: pr.renewable },
      { g: 'K', k: 'pueCat', l: ['IT energy is read at (PUE category)', 'IT电量计量位置（PUE类别）'], o: CAT_O, v: p.pueCat, r: pr.pueCat },
      { g: 'K', k: 'gridEF', l: ['Grid emissions', '电网排放因子'], u: 'kg CO₂e/kWh', min: 0.05, max: 1.5, st: 0.01, v: p.gridEF, r: pr.gridEF },
      { g: 'K', k: 'pvKWp', l: ['On-site solar', '现场光伏'], u: 'kWp', min: 0, max: 50000, st: 100, v: p.pvKWp, r: pr.pvKWp },
      { g: 'K', k: 'erfPct', l: ['Heat reused off site', '场外再利用热量'], u: '%', min: 0, max: 60, st: 1, v: p.erfPct, r: pr.erfPct },
      { g: 'K', k: 'waterReuse', l: ['Water reused off site', '外送回用水'], u: '%', min: 0, max: 95, st: 5, v: p.waterReuse, r: pr.waterReuse },
      { g: 'K', k: 'ewif', l: ['Water used by the power plants', '发电用水系数'], u: 'm³/MWh', min: 0, max: 10, st: 0.1, v: p.ewif, r: pr.ewif }
    ];
  }

  /* what each design parameter drives — listed in the knowledge documents */
  var DRIVES = {
    loc: ['PLN system and available voltages, tariff, climate (PUE, WUE, cooling choice), seismic and flood design, land, water and staff costs', 'PLN电网及可用电压、电价、气候（PUE、WUE、制冷选择）、抗震及防洪设计、地价、水价及人工成本'],
    itMW: ['Racks, rows and white space; every power-chain rating (connection → transformers → switchgear → generators → UPS); cooling plant; fire zones, cameras, BMS points; building, site, CAPEX, OPEX and programme', '机柜、列数及白区；整个供电链额定值（接入→变压器→开关设备→发电机→UPS）；制冷站；消防分区、摄像机、BMS点位；建筑、用地、投资、运营成本及工期'],
    tier: ['Redundancy of transformers, generators, UPS, chillers and terminals; fuel and UPS autonomy; thermal storage; electrical losses (PUE); CAPEX factor; security layers', '变压器、发电机、UPS、冷机及末端冗余；燃油及UPS后备时间；蓄冷；电气损耗（PUE）；投资系数；安防层级'],
    stdPlat: ['Standard rack design load, cabinet size and weight, liquid share, floor load', '标准机柜设计功率、机柜尺寸及重量、液冷占比、楼面荷载'],
    dens: ['Number of racks, average density, cooling choice, row length, busway and rack PDUs, white space', '机柜数量、平均密度、制冷选择、列长度、母线及机柜PDU、白区'],
    hdPlat: ['High-density rack load, liquid share, CDUs, power shelves vs rack PDUs, floor load', '高密度机柜功率、液冷占比、CDU、电源架或机柜PDU、楼面荷载'],
    hdShare: ['Rack mix, average and maximum density, liquid heat, cooling choice, CDUs', '机柜构成、平均及最大密度、液冷热量、制冷选择、CDU'],
    hdDens: ['High-density rows and busway rating, liquid heat, CDUs, floor load', '高密度列及母线额定、液冷热量、CDU、楼面荷载'],
    rackRow: ['Rows, busway rating (A + B), containment pods', '列数、母线额定（A+B）、通道封闭单元'],
    hvKV: ['Circuits, GIS rating and busbar scheme, interbus and HV/MV transformers, 20 kV switchgear, tariff class, connection cost, lead time, substation area', '进线回路、GIS额定及接线、联络及高/中压变压器、20 kV开关柜、电价类别、接入投资、工期、变电站用地'],
    pkPUE: ['Maximum demand → connection, transformers, generators, fuel', '最大需量→接入、变压器、发电机、燃油'],
    mdKVA: ['Connection voltage, transformers, switchgear, generators, fuel, tariff class', '接入电压、变压器、开关设备、发电机、燃油、电价类别'],
    htUk: ['20 kV fault level and board rating (25 / 31.5 / 40 kA), voltage regulation, MV generator paralleling', '20 kV短路电流及开关柜额定（25/31.5/40 kA）、电压调整率、中压发电机并网'],
    htMVA: ['Number of HV/MV transformers, 20 kV board sections (≤ 3,150 A each; 265 MVA split-winding units have three), impedance, 20 kV boards and their current and fault rating, neutral earthing resistors', '高/中压主变台数、20 kV母线段数（每段≤3,150 A；265 MVA分裂绕组主变三段）、阻抗、20 kV开关柜段数及其电流与短路额定、中性点接地电阻'],
    ikPCC: ['GIS short-time rating, 20 kV fault level and board rating, short-circuit ratio, harmonic limits and voltage steps (grid impact)', 'GIS短时耐受电流、20 kV短路电流及开关柜额定、短路比、谐波限值及电压阶跃（电网影响）'],
    upsThd: ['Harmonic current of the UPS / IT load → TDD and voltage distortion at the connection point, AFE UPS or input filters (Deltamas study: 12-pulse sources exceed the limits)', 'UPS/IT负荷谐波电流→接入点TDD及电压畸变、有源前端UPS或输入滤波器（德尔塔马斯研究：12脉波谐波源超限）'],
    hvKm: ['Charging power of the HV cables, power factor at light load and shunt reactor, harmonic resonance order, 87L charging current', '高压电缆充电功率、轻载功率因数及并联电抗器、谐波谐振次数、87L充电电流'],
    vfdThd: ['Harmonic current of the chiller, pump and fan drives → TDD at the connection point, need for active filters (BOQ), voltage distortion', '冷机、水泵及风机变频驱动的谐波电流→接入点TDD、是否需要有源滤波器（清单）、电压畸变'],
    ahf: ['Harmonic current at the connection point (Grid Code TDD), active filters in the BOQ', '接入点谐波电流（电网规范TDD）、清单中的有源滤波器'],
    aiSwing: ['Voltage steps at the connection point, BESS / power-smoothing need, grid impact risks', '接入点电压阶跃、储能/功率平滑需求、电网影响风险'],
    chws: ['Chiller COP and free-cooling hours → cooling energy → PUE, maximum demand and every power-chain rating', '冷机COP及自然冷却时数→制冷能耗→PUE、最大需量及整条供电链额定'],
    airDT: ['Airflow, fan power and the number of fan walls / CRAH units → PUE and maximum demand', '风量、风机功率及风墙/精密空调台数→PUE及最大需量'],
    twAppr: ['Condenser-water temperature → chiller COP and tower fan power → PUE and maximum demand', '冷却水温度→冷机COP及冷却塔风机功率→PUE及最大需量'],
    txKVA: ['Number of MV/LV transformers, impedance, LV main breaker and fault level, LV line-ups, meters, transformer losses (annual PUE)', '中/低压变压器台数、阻抗、低压主断路器及短路水平、低压配电柜组数、电表、变压器损耗（年均PUE）'],
    txLoad: ['Number of MV/LV transformers', '中/低压变压器台数'],
    chV: ['Load on the LV system → number of MV/LV transformers, ACBs and LV feeders; 20/6.6 kV transformers and a 6.6 kV chiller switchboard; chiller motors and starters', '低压系统负荷→中/低压变压器、框架断路器及低压馈线数量；20/6.6 kV变压器及6.6 kV冷机配电；冷机电机及启动方式'],
    lvV: ['Largest economic MV/LV unit (400 / 415 V: 3,150 kVA; 480 V: 4,000 kVA; 690 V: 5,000 kVA), number of transformers and LV switchboards, LV main breaker and busbar current, fault level, busway currents; 690 V adds 690/400 V transformers in the IT path', '最大经济中/低压单台容量（400/415 V：3,150 kVA；480 V：4,000 kVA；690 V：5,000 kVA）、变压器及低压配电柜数量、低压主断路器及母线电流、短路水平、母线槽电流；690 V时IT路径增加690/400 V变压器'],
    txSU: ['MV/LV blocks of the AI hall sized for whole GPU scalable units (vendor reference architecture, e.g. 8 NVL72 racks per SU): blocks, transformers, UPS and generator blocks, GPU racks per block', 'AI机房的中/低压模块按整数个GPU可扩展单元（厂商参考架构，如每单元8个NVL72机柜）配置：模块数、变压器、UPS及发电机模块、每模块GPU机柜数'],
    txArch: ['Number of MV/LV transformers and LV line-ups, their normal and failure loading, transformer losses, LV room and yard area', '中/低压变压器及低压配电柜组数、正常及故障负载率、变压器损耗、低压配电室及场地面积'],
    genKW: ['Number of generators, paralleling, yard area', '发电机台数、并机、场地面积'],
    genV: ['20 kV generator incomers or LV ATS, MV switchgear panels', '20 kV发电机进线或低压ATS、中压开关柜面数'],
    fuelH: ['Fuel volume, tanks, refuelling, water storage', '燃油量、储罐、补油、储水'],
    upsKW: ['Number of UPS systems, module loading and losses (PUE, maximum demand), battery energy, meters', 'UPS台数、模块负载率及损耗（PUE、最大需量）、电池能量、电表'],
    battery: ['UPS autonomy rule, battery room criteria (NFPA 855 / IEC 62485-2), electrical room area', 'UPS后备时间规则、电池室要求（NFPA 855/IEC 62485-2）、电气房间面积'],
    upsMin: ['Battery energy', '电池能量'],
    eco: ['Electrical losses → PUE → demand and energy cost', '电气损耗→PUE→需量及电费'],
    bessOn: ['BESS power and energy, containers, yard, CAPEX, peak-shaving saving', '储能功率及能量、集装箱、场地、投资、削峰收益'],
    bessSh: ['BESS power, containers, CAPEX', '储能功率、集装箱、投资'],
    bessH: ['BESS energy, containers, CAPEX', '储能能量、集装箱、投资'],
    cooling: ['PUE and design-day PUE → maximum demand and the whole power chain; chillers, towers, dry coolers, CDUs; WUE and water; mechanical rooms; CAPEX factor', 'PUE及设计日PUE→最大需量及整个供电链；冷机、冷却塔、干冷器、CDU；WUE及用水；暖通机房；投资系数'],
    chKW: ['Number of chillers, cooling towers and pumps', '冷机、冷却塔及水泵台数'],
    chwDT: ['Chilled-water flow, header size, thermal-storage volume', '冷冻水流量、主干管管径、蓄冷容积'],
    tesS: ['Thermal-storage volume and tanks', '蓄冷容积及储罐'],
    cduKW: ['Number of CDUs and standby units', 'CDU及备用台数'],
    liqSh: ['Liquid / air heat split → CDUs, dry coolers, chillers, PUE', '液冷/风冷热量分配→CDU、干冷器、冷机、PUE'],
    coc: ['Make-up and blowdown water, WUE, water storage and cost', '补水及排污量、WUE、储水及水费'],
    floors: ['Footprint, site area, lifts', '占地面积、用地、货梯'],
    raised: ['Clear height, floor construction, air distribution', '净高、楼面构造、气流组织'],
    kdb: ['Land needed', '所需用地'],
    tariffIDR: ['Energy cost, OPEX, IRR', '电费、运营成本、IRR'],
    targetOcc: ['Annual energy, water, OPEX, revenue', '年能耗、用水、运营成本、收入'],
    renewable: ['REC cost, Scope-2 emissions, REF', '绿证成本、范围二排放、REF'],
    pueCat: ['PUE, CUE and WUE as metered, the IT energy meters and the guaranteed PUE', '计量PUE、CUE及WUE、IT电量表计及PUE保证值'],
    gridEF: ['CUE, Scope-2 emissions', 'CUE、范围二排放'],
    pvKWp: ['Grid electricity, certificates, REF, CUE, solar meters', '电网电量、绿证、REF、CUE、光伏电表'],
    erfPct: ['ERF, ERE, heat meter at the boundary', 'ERF、ERE、边界处热量表'],
    waterReuse: ['WUE₂, water meter at the boundary', 'WUE₂、边界处水表'],
    ewif: ['WUE₃', 'WUE₃']
  };

  function resolve(input, chg) { return P.resolve(applyChg(JSON.parse(JSON.stringify(input)), chg || {})); }
  g.DCConnect = { VFD_O: VFD_O, UPS_O: UPS_O, applyChg: applyChg, resolve: resolve, metrics: metrics, params: designParams, MG: MG, DG: DG, DRIVES: DRIVES, usd: usd };
})(typeof window !== 'undefined' ? window : globalThis);
