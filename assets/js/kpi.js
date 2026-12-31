/* KPIs to ISO/IEC 30134 (site v4.6): calculation, measuring points, checks, guarantees, the KPI result page, the knowledge-base
   section and the meter calculator. The facts about the standards are in assets/data/kb-iso30134.js (DCISO).
   "X_Y" in a text prints as X with the subscript Y. Energies are MWh a year at the stabilised IT load (targetOcc).
   Public: window.DCKPI. */
(function (g) {
  'use strict';
  var D = g.DCDB, I = g.DCISO, E = g.DCEngine;
  function L(a, b) { return g.L(a, b); }
  function Lt(a, b) { return g.Lt(a, b); }
  function F(v, d) { return E.fmt(v, d); }
  function num(v, d) { v = parseFloat(v); return isFinite(v) ? v : d; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sub(s) { return g.esc(s).replace(/([A-Za-z])_([A-Za-z0-9]+)/g, '$1<sub>$2</sub>'); }
  function plain(s) { return String(s).replace(/([A-Za-z])_([A-Za-z0-9]+)/g, '$1$2'); }
  function S(p) { return p ? sub(Lt(p[0], p[1])) : ''; }
  function en(v) { return F(v, v > 0 && v < 100 ? 1 : 0); }   /* energy, water and mass figures */
  var SUBN = ['', '₁', '₂', '₃'];

  /* planning assumptions, all stated on the page */
  var A = { pvYield: E.K.PV_YIELD || 1350,        /* kWh per kWp and year, Indonesian rooftop */
            genHours: 8,                           /* full-load hours per generator and year for tests */
            kgKW: 0.25, leakCh: 0.02, leakDx: 0.05, gwpCh: 630, gwpDx: 2088,   /* refrigerant: kg per kW installed, loss a year, GWP of R-513A and R-410A */
            d2: 0.004, d1bus: 0.008, d1pdu: 0.015, d690: 0.012 };              /* losses between the measuring points, share of the IT energy */
  var CATN = { 1: ['UPS output', 'UPS输出端'], 2: ['PDU or busway output', 'PDU或母线输出端'], 3: ['IT equipment input', 'IT设备输入端'] };

  /* ================================================================== calculation from an assessment result */
  function compute(R) {
    var p = R.p, me = R.me, el = R.el, ef = R.eff, it = R.cap.itKW;
    var occ = clamp(num(p.targetOcc, 90), 10, 100) / 100, k = 0.55 + 0.45 / occ;
    var cat = Math.round(num(p.pueCat, 2)); if (cat < 1 || cat > 3) cat = 2;
    var d2 = A.d2, d1 = (el.useBusway ? A.d1bus : A.d1pdu) + (el.lvV === 690 ? A.d690 : 0), dc = [0, d1 + d2, d2, 0];
    var eit3 = it * occ * 8.76, edc = R.opex.energyMWh, eitBy = dc.map(function (d) { return eit3 * (1 + d); }), eit = eitBy[cat];
    var eCool = eit3 * ef.mech * k, eLoss = eit3 * ef.elec * k, eMisc = eit3 * ef.misc * k;
    var heat = eit3 + eLoss + 0.5 * eMisc;
    var mechPk = num(p.pkPUE, 0) > 0 ? Math.max(0.02, p.pkPUE - 1 - ef.elec - ef.misc) : ef.mech * (E.K.PEAK[R.L.cls] || 1.2);
    var kwp = Math.max(0, num(p.pvKWp, 0)), pv = kwp * A.pvYield / 1000, pvUsed = Math.min(pv, edc);
    var ren = clamp(num(p.renewable, 0), 0, 100) / 100, cert = Math.max(0, ren * edc - pvUsed);
    var gef = num(p.gridEF, 0) > 0 ? num(p.gridEF, 0) : (D.idGridEF || I.EF.nat), reg = I.regionEF(R.L.prov);
    var genT = el.genTotal * el.genSize * A.genHours * el.fuelQ * I.EF.diesel / 1000;
    var kwCh = me.chN ? (me.chN + me.chR) * me.chSize : 0, kwDx = me.cracN ? (me.cracN + me.cracR) * me.cracSize : 0;
    var refT = (kwCh * A.kgKW * A.leakCh * A.gwpCh + kwDx * A.kgKW * A.leakDx * A.gwpDx) / 1000;
    var erf = clamp(num(p.erfPct, 0), 0, 60) / 100, wrf = clamp(num(p.waterReuse, 0), 0, 95) / 100, ewif = Math.max(0, num(p.ewif, 0));
    var water = me.waterDay * 365, pue = edc / eit, w1 = water / eit;
    var o = {
      cat: cat, occ: occ, load: Math.round(occ * 100), k: k, d: dc, eit: eit, eit3: eit3, eitBy: eitBy, edc: edc,
      eCool: eCool, eLoss: Math.max(0, eLoss - (eit - eit3)), eLossAll: eLoss, eMisc: eMisc, heat: heat,
      pue: pue, pueBy: eitBy.map(function (e) { return edc / e; }), dcie: 100 / pue,
      at: function (u, c) { return ef.pueAt(u) / (1 + dc[c || cat]); }, pueFull: ef.pue / (1 + dc[cat]),
      pCool: 1 + eCool / eit, pMisc: 1 + eMisc / eit,
      kwp: kwp, pv: pv, pvUsed: pvUsed, cert: cert, ref: edc > 0 ? Math.min(1, (pvUsed + cert) / edc) : 0, ren: ren,
      erf: erf, reuse: erf * edc, ere: (1 - erf) * pue,
      cer: eCool > 0 ? heat / eCool : 0, cpr: (1 + ef.elec + 0.5 * ef.misc) / mechPk, cef: heat > 0 ? eCool / heat : 0,
      gef: gef, reg: reg, gridMWh: Math.max(0, edc - pvUsed), genT: genT, refT: refT, kwCh: kwCh, kwDx: kwDx,
      water: water, wrf: wrf, ewif: ewif, wue1: w1, wue2: w1 * (1 - wrf), wue3: ewif > 0 ? w1 * (1 - wrf) + pue * ewif : null,
      iteu: num(p.iteuSv, 0), itee: num(p.iteeSv, 0),
      year: (R.sched ? R.sched.rfsYear : 2030) + Math.max(1, Math.ceil(num(p.rampYears, 3)))
    };
    o.pLoss = 1 + o.eLoss / eit;
    o.cue1 = o.gridMWh * gef / eit; o.cue1m = Math.max(0, o.gridMWh - cert) * gef / eit; o.cue1r = reg ? o.gridMWh * reg.ef / eit : null;
    o.cue2 = o.cue1 + (genT + refT) / eit; o.cue2m = o.cue1m + (genT + refT) / eit;
    o.aiKW = R.cap.hdR * R.cap.hd * (R.hdP && R.hdP.gpu ? 1 : 0) + R.cap.stdR * R.cap.sd * (R.stdP && R.stdP.gpu ? 1 : 0); o.ai = it > 0 ? o.aiKW / it : 0;
    o.loop = !!(me.chN || me.cduN);                            /* a water loop exists, so heat can be metered in the fluid */
    return o;
  }

  /* ================================================================== the KPI statement: one list for the page, the report, Excel and CSV */
  function statement(R, k) {
    k = k || compute(R);
    var c = k.cat, full = F(R.eff.pue, 2), out = [];
    function add(id, sym, part, name, v, d, unit, calc, note) { out.push({ id: id, sym: sym, part: part, name: name, v: v, d: d, unit: unit, calc: calc, note: note || null }); }
    add('PUE', 'dPUE_' + c, 2, ['Power usage effectiveness at ' + k.load + ' % load', '电能使用效率（' + k.load + '%负载）'], k.pue, 2, '–',
      ['E_DC ' + en(k.edc) + ' ÷ E_IT ' + en(k.eit) + ' MWh', 'E_DC ' + en(k.edc) + ' ÷ E_IT ' + en(k.eit) + ' MWh'],
      ['The other pages show ' + full + '. That is the PUE at full load, modelled at the IT equipment input.', '其他页面所示' + full + '为以IT设备输入端为边界的满负荷PUE估算值。']);
    add('PUEF', 'dPUE_' + c, 2, ['Power usage effectiveness at full load', '电能使用效率（满负荷）'], k.pueFull, 2, '–', ['Same measuring point, 100 % IT load', '计量位置相同，IT负载100%']);
    add('DCIE', 'DCiE', 2, ['Infrastructure efficiency', '基础设施效率'], k.dcie, 1, '%', ['1 ÷ PUE', '1 ÷ PUE']);
    add('CER', 'CER', 7, ['Cooling efficiency ratio over a year', '全年制冷效率比'], k.cer, 2, 'kWh/kWh', ['Heat ' + en(k.heat) + ' ÷ cooling electricity ' + en(k.eCool) + ' MWh', '散热量 ' + en(k.heat) + ' ÷ 制冷用电 ' + en(k.eCool) + ' MWh']);
    add('CPR', 'CPR', 7, ['Cooling performance on the design day', '设计日制冷性能比'], k.cpr, 2, 'kW/kW', ['Full load at the design outdoor conditions', '满负荷，室外设计工况']);
    add('WUE1', 'WUE_1', 9, ['Water usage effectiveness', '水使用效率'], k.wue1, 2, 'm³/MWh', ['Water in ' + en(k.water) + ' m³ ÷ E_IT', '进水 ' + en(k.water) + ' m³ ÷ E_IT'], ['Cooling estimate only. Reconcile all in-scope water at the boundary, including domestic use. 1 m³/MWh = 1 L/kWh.', '仅估算制冷用水。须按边界核对所有计入用水，包括生活用水。1 m³/MWh = 1 L/kWh。']);
    if (k.wrf > 0) add('WUE2', 'WUE_2', 9, ['Water usage effectiveness after reuse', '计入回用后的水使用效率'], k.wue2, 2, 'm³/MWh', [F(k.wrf * 100) + ' % passed on for non-industrial reuse', F(k.wrf * 100) + '%外送作非工业回用']);
    if (k.wue3 !== null) add('WUE3', 'WUE_3', 9, ['Water usage effectiveness with power generation', '计入发电用水的水使用效率'], k.wue3, 2, 'm³/MWh', ['WUE_2 + PUE × EWIF ' + F(k.ewif, 2), 'WUE_2 + PUE × EWIF ' + F(k.ewif, 2)], ['Estimate assumes no rainwater or industrial reuse. Verify the supplier factor and report regional water stress and land use.', '假设无雨水或工业回用。请核实供能方因子并报告当地水资源压力和土地占用。']);
    add('CUE1', 'CUE_1', 8, ['Carbon usage effectiveness, electricity', '碳使用效率（电力）'], k.cue1, 2, 'kg CO₂/kWh', ['Grid electricity ' + en(k.gridMWh) + ' MWh × ' + F(k.gef, 2) + ' ÷ E_IT', '电网电量 ' + en(k.gridMWh) + ' MWh × ' + F(k.gef, 2) + ' ÷ E_IT'],
      [F(k.cue1m, 2) + ' after certificates.' + (k.reg ? ' ' + F(k.cue1r, 2) + ' with the regional factor ' + F(k.reg.ef, 2) + ' (' + k.reg.sys + ').' : ''), '计入绿证后为' + F(k.cue1m, 2) + '。' + (k.reg ? '按区域因子' + F(k.reg.ef, 2) + '（' + k.reg.sys + '）计算为' + F(k.cue1r, 2) + '。' : '')]);
    add('CUE2', 'CUE_2', 8, ['Carbon usage effectiveness, all sources', '碳使用效率（全部排放源）'], k.cue2, 2, 'kg CO₂e/kWh', ['Adds generator tests ' + en(k.genT) + ' t and refrigerant leaks ' + en(k.refT) + ' t CO₂e', '另计发电机试验 ' + en(k.genT) + ' t及冷媒泄漏 ' + en(k.refT) + ' t CO₂e']);
    add('REF', 'REF', 3, ['Renewable energy factor', '可再生能源系数'], k.ref, 2, '–', ['(Solar ' + en(k.pvUsed) + ' + certificates ' + en(k.cert) + ') ÷ E_DC', '（光伏 ' + en(k.pvUsed) + ' + 绿证 ' + en(k.cert) + '）÷ E_DC']);
    add('ERF', 'ERF', 6, ['Energy reuse factor', '能源再利用系数'], k.erf, 2, '–', ['Heat used outside ' + en(k.reuse) + ' MWh ÷ E_DC', '场外利用热量 ' + en(k.reuse) + ' MWh ÷ E_DC'], k.erf > 0 ? ['ERE = (1 − ERF) × PUE = ' + F(k.ere, 2) + '.', 'ERE = (1 − ERF) × PUE = ' + F(k.ere, 2) + '。'] : null);
    add('ITEE', 'ITEE_sv', 4, ['Server energy efficiency', '服务器能效'], k.itee > 0 ? k.itee : null, 1, 'score/kW', ['Benchmark score ÷ kW of the chosen servers', '所选服务器的基准测试得分 ÷ kW']);
    add('ITEU', 'ITEU_sv', 5, ['Server utilization', '服务器利用率'], k.iteu > 0 ? k.iteu : null, 0, '%', ['Average CPU use over a year', '全年平均CPU利用率'], k.ai >= 0.5 ? ['GPU and other accelerator servers are outside this KPI.', 'GPU等加速器服务器不在该指标范围内。'] : null);
    return out;
  }
  function valText(r) { return r.v === null ? Lt('Not measured yet', '尚未测量') : F(r.v, r.d); }
  var UZ = { 'score/kW': '分/kW', 'class': '级', 'years': '年', '%/yr': '%/年' };
  function unitText(u) { return UZ[u] ? Lt(u, UZ[u]) : u; }

  /* how a value is written once twelve months are measured */
  function designation(sym, date, v, unit) { return sym + ' (' + date + ') = ' + v + (unit && unit !== '–' ? ' ' + unit : ''); }

  /* ================================================================== measuring points with the quantities of this project */
  function meters(R, k) {
    k = k || compute(R);
    var el = R.el, me = R.me, p = R.p, halls = R.sp.halls, hv = el.hv || {}, out = [];
    function add(pt, name, dev, n, kpi, ids, use, id) { out.push({ pt: pt, name: name, dev: dev, n: n, kpi: kpi, ids: ids, use: use, id: id }); }   /* id: place in the 3D model (sim3d-kpi.js) */
    var KWH = ['kWh meter, class 0.5S', '电能表，0.5S级'], KWH1 = ['kWh meter, class 1 or better', '电能表，1级或更高'], HEAT = ['heat meter, EN 1434 class 2', '热量表，EN 1434 2级'], WAT = ['pulse water meter, ISO 4064 class 2', '脉冲水表，ISO 4064 2级'];
    add('A', ['Incoming supply', '市电进线'], KWH, hv.circ || el.feeds, 'PUE | CUE | REF', ['MC-02'], 'req', 'grid');
    add('B', ['Generator outputs', '发电机输出'], KWH, el.genTotal, 'PUE | CUE', ['EL-04'], 'req', 'gen');
    if (k.kwp > 0) add('B', ['Solar output', '光伏输出'], KWH, Math.max(1, Math.ceil(k.kwp / 1000)), 'PUE | REF', ['MC-02'], 'req', 'pv');
    if (el.bess) add('B', ['Battery storage, both directions', '储能（双向）'], KWH, Math.max(1, Math.ceil(el.bess.mw / 2.5)), 'PUE', ['EL-23'], 'req', 'bess');
    add('C', ['UPS outputs', 'UPS输出'], KWH1, el.upsTotal, 'PUE_1', ['EL-09'], k.cat === 1 ? 'it' : 'opt', 'ups');
    add('D', el.useBusway ? ['Busway end feeds and output checks', '母线始端箱与出线核查'] : ['PDU outputs', 'PDU输出'], KWH1, el.useBusway ? el.busways : el.pdus, 'PUE_2', [el.useBusway ? 'EL-13' : 'EL-12'], k.cat === 2 ? 'it' : 'opt', 'dist');
    var shelves = (el.rStd && !el.rStd[2] ? R.cap.stdR : 0) + (el.rHd && !el.rHd[2] ? R.cap.hdR : 0);
    var device=shelves?['metered rack groups, confirm every IT input','机架计量组，须核实全部IT输入']:['metered type, class 1','计量型，1级'];
    var rackName=!shelves?['Rack PDUs','机架PDU']:el.rpdus?['Rack PDUs and rack power shelves','机架PDU及机架电源架']:['Rack power shelves','机架电源架'];
    add('E', rackName, device, el.rpdus + shelves, 'PUE_3', el.rpdus ? ['EL-14'] : ['MC-02'], k.cat === 3 ? 'it' : 'opt', 'rpdu');
    var cold = (me.chN ? me.chN + me.chR : 0) + (me.iecN ? me.iecN + me.iecR : 0) + (me.cracN ? Math.ceil((me.cracN + me.cracR) / 10) : 0) + (me.pumps || me.dcN ? 2 : 0) + (me.term || me.cduN ? halls * 2 : 0);
    add('F', ['Cooling supplies: chillers, pumps, towers, air units, CDUs', '制冷配电：冷机、水泵、冷却塔、空调末端、CDU'], KWH1, Math.max(1, cold), 'CER | pPUE', ['MC-02', 'ME-23'], 'req', 'cool');
    if (k.loop) add('G', ['Chilled-water and warm-water loops', '冷冻水及温水环路'], HEAT, (me.chN ? me.chN + me.chR : 0) + (me.cduN ? halls : 0) + (me.chN ? halls : 0), 'CER', ['ME-23'], 'req', 'heat');
    else add('G', ['Supply and return air of the cooling units', '制冷机组送回风'], ['air flow and temperature sensors', '风量及温度传感器'], Math.max(1, (me.cracN ? me.cracN + me.cracR : 0) + (me.iecN ? me.iecN + me.iecR : 0)), 'CER', ['MC-04'], 'opt', 'heat');
    add('H', ['Site water intake', '总进水'], WAT, R.p.tier >= 3 ? 2 : 1, 'WUE', ['ME-19'], 'req', 'water');
    if (me.ctN || me.iecN) add('H', ['Make-up and discharge at wet cooling equipment', '湿式散热设备补水与排污'], WAT, 2 * Math.max(1, Math.ceil(((me.ctN || 0) + (me.ctR || 0) + (me.iecN || 0) + (me.iecR || 0)) / 6)), 'WUE check', ['ME-23'], 'opt', 'makeup');
    else if(me.dcN) add('H', ['Closed loop fill check', '闭式环路补水核查'], WAT, Math.max(1,Math.ceil(((me.dcN||0)+(me.dcR||0))/6)), 'WUE check', ['ME-23'], 'opt', 'makeup');
    if (k.wrf > 0) add('H', ['Water passed on for reuse', '外送回用水'], WAT, 1, 'WUE_2', ['ME-19'], 'req', 'reuse');
    if (k.erf > 0) add('J', ['Heat handed over at the boundary', '边界处外送热量'], HEAT, 1, 'ERF', ['ME-23', 'ME-05'], 'req', 'erf');
    add('K', ['Generator fuel supply', '发电机供油'], ['fuel flow meter', '燃油流量计'], el.tanks, 'CUE_2', ['EL-06'], 'req', 'fuel');
    if(me.chN||me.cracN)add('K', ['Refrigerant log', '冷媒台账'], ['charge and recovery mass log', '加注与回收质量记录'], 1, 'CUE_2', ['ME-23'], 'req', 'refr');
    add('L', ['Weather station: temperature and humidity', '气象站：温度及湿度'], ['± 0.2 K, ± 2 % RH', '±0.2 K，±2% RH'], 1, 'PUE | CER', ['MC-04'], 'req', 'wx');
    return out;
  }
  var USE = { req: ['Required', '必需', 'green'], it: ['IT energy point', 'IT电量测点', 'coral'], opt: ['Useful', '建议', ''] };

  /* ================================================================== checks of the design against the standards */
  function checks(R, k) {
    k = k || compute(R);
    var p = R.p, own = ['COLO', 'WHOLE'].indexOf(p.type) < 0, out = [];
    function add(st, en, zh, part, cl) { out.push({ st: st, t: [en, zh], ref: 'ISO/IEC 30134-' + part + (cl ? ', ' + cl : '') }); }
    if (k.cat === 1) add('act', 'Category 1 is meant for existing sites. Select category 2 or 3 for a new one.', '类别1适用于既有数据中心，新建项目应选类别2或3。', 2, '8.2.1');
    else add('ok', 'Category ' + k.cat + ' suits a new site. IT energy is read at the ' + (k.cat === 2 ? (R.el.useBusway ? 'busway output' : 'PDU output') : 'IT equipment input') + '.', '类别' + k.cat + '适用于新建数据中心，IT电量在' + (k.cat === 2 ? (R.el.useBusway ? '母线输出端' : 'PDU输出端') : 'IT设备输入端') + '计量。', 2, '8.2.1');
    if (k.cat === 2 && own) add('info', 'Category 3 is recommended if the operator controls the power up to the IT socket.', '若运营方管理至IT插座的供电，建议采用类别3。', 2, '8.2.1');
    if (k.pueFull <= 1.15) add(k.cat >= 2 ? 'ok' : 'act', 'A PUE of 1.15 or lower should be measured at category 2 or 3.', 'PUE不高于1.15时应按类别2或3计量。', 2, '8.2.1');
    add('later', 'This study specifies class 1 or better. Verify meter accuracy, ratios and calibration at handover.', '本方案按1级或更高准确度配置，交付时须核对仪表精度、变比与校准。', 2, '6.1.4');
    add('later', 'Meter on-site generation at the output and reconcile imports and exports. Do not add battery discharge a second time.', '现场发电在输出端计量，核对购入及外送量。储能放电不得重复计入。', 2, '6.1.2');
    add('later', 'The first PUE needs twelve months of readings. Until then the value is an iPUE.', '首个PUE须有12个月读数，此前只能报告iPUE。', 2, '6.1.3');
    if (k.cert > 0) add('later', 'Buy and retire certificates for ' + en(k.cert) + ' MWh a year in the name of the site. Keep the statements as proof.', '每年以本数据中心名义购买并注销' + en(k.cert) + ' MWh绿证，并保存注销证明。', 3, '5');
    if (k.kwp > 0) add('later', 'Keep and retire the certificates of the on-site solar. Solar whose certificates are sold does not count.', '现场光伏的绿证须自持并注销，已出售绿证的光伏电量不得计入。', 3, '5');
    if (k.pv > 0 && k.kwp * 0.8 > R.cap.itKW * k.occ * k.pue) add('act', 'At midday the solar output can exceed the site’s own need. Exported electricity does not count in REF.', '正午光伏出力可能超过自用需求，外送电量不得计入REF。', 3, '5');
    if (k.loop) add('later', 'Pair flow and temperature sensors on each counted loop. Count each heat load once and include the corresponding cooling electricity.', '各计量环路配流量计和成对温度传感器。同一热负荷只计一次，同时计入对应制冷用电。', 7);
    else add('act', 'There is no water loop to meter. Measure the air side, or report the pPUE of the cooling instead of the CER.', '无水环路可供计量，应在空气侧测量，或以制冷系统pPUE代替CER报告。', 7);
    add('later', 'For CUE, reconcile generator fuel, purchased energy and refrigerant inventories. A refill alone does not establish the mass emitted.', '核算CUE时核对发电机耗油、外购能源及制冷剂库存。仅凭加注量无法确定排放量。', 8);
    if (k.ewif > 0) add('later', 'WUE category 3 also needs the local water stress level and the land sealed by the site.', 'WUE类别3还须给出当地水资源压力等级及场地硬化面积。', 9, '6.2.2');
    else add('info', 'WUE is given for category ' + (k.wrf > 0 ? '1 and 2' : '1') + '. Category 3 needs the water factor of the electricity supplier.', 'WUE按类别' + (k.wrf > 0 ? '1和2' : '1') + '给出；类别3须取得供电企业的发电用水系数。', 9);
    if (k.erf > 0) add('later', 'Confirm the receiving use and metered heat at the boundary. Keep ERF separate from PUE.', '核实接收用途及边界热计量，ERF与PUE分开报告。', 6);
    else add('info', 'No heat leaves the site for reuse, so ERF is 0.', '无热量外送利用，ERF为0。', 6);
    add('info', 'Follow these values over time for this site only. The standard forbids ranking data centers by PUE.', '上述数值仅用于跟踪本数据中心的变化，标准禁止以PUE对数据中心排名。', 2, '4');
    return out;
  }
  var ST = { ok: ['In the design', '设计已满足', 'green'], act: ['Change needed', '需调整', 'coral'], later: ['In operation', '运行阶段', 'cyan'], info: ['Note', '说明', ''] };

  /* ================================================================== guarantee schedule for the contract */
  function guarantees(R, k) {
    k = k || compute(R);
    var c = k.cat, r = [];
    r.push({ g: ['Efficiency, IT energy read at the ' + CATN[c][0], '能效（IT电量在' + CATN[c][1] + '计量）'] });
    [1, 0.75, 0.5, 0.25].forEach(function (u) { r.push(['dPUE' + SUBN[c] + ' at ' + u * 100 + ' % IT load', 'dPUE' + SUBN[c] + '，IT负载' + u * 100 + '%', '–', '≤ ' + F(k.at(u), 2)]); });
    r.push(['Yearly CER at ' + k.load + ' % IT load', '全年CER，IT负载' + k.load + '%', 'kWh/kWh', '≥ ' + F(k.cer, 2)]);
    r.push(['CPR on the design day at full load', '设计日满负荷CPR', 'kW/kW', '≥ ' + F(k.cpr, 2)]);
    r.push({ g: ['Water and carbon', '用水与碳排放'] });
    r.push(['WUE' + SUBN[1] + ' over a year', '全年WUE' + SUBN[1], 'm³/MWh', '≤ ' + F(k.wue1, 2)]);
    r.push(['Refrigerant loss', '冷媒年泄漏率', '%/yr', '≤ ' + F((k.kwDx > k.kwCh ? A.leakDx : A.leakCh) * 100)]);
    r.push(['Fuel use of the generators at full load', '发电机满负荷油耗', 'L/kWh', '≤ ' + F(R.el.fuelQ, 2)]);
    r.push({ g: ['Metering and records', '计量与记录'] });
    r.push(['Accuracy of the kWh meters at points A and B', 'A、B测点电能表准确度', 'class', '0.5S']);
    r.push(['Accuracy of the kWh meters for IT energy', 'IT电量电能表准确度', 'class', '1']);
    r.push(['Accuracy of the heat meters (EN 1434)', '热量表准确度（EN 1434）', 'class', '2']);
    r.push(['Accuracy of the water meters (ISO 4064)', '水表准确度（ISO 4064）', 'class', '2']);
    r.push(['Reading interval of all meters', '全部表计读数间隔', 'min', '≤ 15']);
    r.push(['Data completeness over 12 months', '12个月数据完整率', '%', '≥ 99']);
    r.push(['Monthly totals kept for', '月度累计值保存年限', 'years', '≥ 10']);
    return r;
  }

  function csvRows(R) {
    var k = compute(R), rows = [];
    rows.push(['ISO/IEC 30134', Lt('KPI statement (design values)', '指标汇总（设计值）')]);
    rows.push([Lt('Symbol', '符号'), Lt('KPI', '指标'), Lt('Value', '数值'), Lt('Unit', '单位'), Lt('Calculation', '计算'), Lt('Note', '说明'), Lt('Standard', '标准')]);
    statement(R, k).forEach(function (r) { rows.push([plain(r.sym), Lt(r.name[0], r.name[1]), valText(r), unitText(r.unit), plain(Lt(r.calc[0], r.calc[1])), r.note ? plain(Lt(r.note[0], r.note[1])) : '', 'ISO/IEC 30134-' + r.part]); });
    rows.push([]); rows.push([Lt('Measuring points', '测点')]);
    rows.push([Lt('Point', '测点'), Lt('Location', '位置'), Lt('Device', '装置'), Lt('Quantity', '数量'), 'KPI', Lt('Use', '用途')]);
    meters(R, k).forEach(function (m) { rows.push([m.pt, Lt(m.name[0], m.name[1]), Lt(m.dev[0], m.dev[1]), m.n, plain(m.kpi), Lt(USE[m.use][0], USE[m.use][1])]); });
    rows.push([]); rows.push([Lt('KPI guarantees', '指标保证值')]);
    rows.push([Lt('No.', '序号'), Lt('Description', '描述'), Lt('Unit', '单位'), Lt('Required', '要求值'), Lt('Guaranteed', '保证值'), Lt('Remarks', '备注')]);
    var n = 0; guarantees(R, k).forEach(function (r) { rows.push(r.g ? ['', Lt(r.g[0], r.g[1])] : [++n, Lt(r[0], r[1]), unitText(r[2]), r[3], '', '']); });
    return rows;
  }

  /* ================================================================== drawing: boundary and measuring points */
  var DW = 926, DH = 416;
  function diagram(cat) {
    return '<div class="tblw">' + diagramSVG(cat).replace('<svg ', '<svg class="diagram" style="min-width:760px" ') + '</div>' +
      '<div class="legend">' + FLOWS.map(function (q) { return '<span><i style="background:' + q[0] + '"></i>' + L(q[1], q[2]) + '</span>'; }).join('') + '</div>';
  }
  var FLOWS = [['#3f3cbb', 'Electricity', '电能'], ['#c2410c', 'Heat', '热量'], ['#0b8fae', 'Water', '水'], ['#5d6280', 'Fuel', '燃油']];
  function diagramSVG(cat) {
    var s = '', INK = '#161936', MUT = '#5d6280', PW = '#3f3cbb', HT = '#c2410c', WT = '#0b8fae';
    function txt(x, y, t, o) { o = o || {}; s += '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.a || 'middle') + '" font-size="' + (o.s || 12) + '" font-weight="' + (o.w || 600) + '" fill="' + (o.c || INK) + '">' + g.esc(t) + '</text>'; }
    function box(x, y, w, h, lines, c, st) { s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="9" fill="' + c + '" stroke="' + st + '" stroke-width="1.5"/>'; lines.forEach(function (t, i) { txt(x + w / 2, y + h / 2 + 4 + (i - (lines.length - 1) / 2) * 15, t); }); }
    function ln(pts, c, end) {
      s += '<polyline points="' + pts.map(function (q) { return q.join(','); }).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="2"/>';
      if (end) { var q = pts[pts.length - 1], dx = { r: -9, l: 9 }[end] || 0, dy = { d: -9, u: 9 }[end] || 0; s += '<polygon points="' + q.join(',') + ' ' + (q[0] + dx + (dy ? 5 : 0)) + ',' + (q[1] + dy + (dx ? 5 : 0)) + ' ' + (q[0] + dx - (dy ? 5 : 0)) + ',' + (q[1] + dy - (dx ? 5 : 0)) + '" fill="' + c + '"/>'; }
    }
    function pt(x, y, l, on) { s += '<circle cx="' + x + '" cy="' + y + '" r="' + (on ? 14 : 11) + '" fill="' + (on ? '#c2410c' : '#17153f') + '" stroke="#fff" stroke-width="2"/><text x="' + x + '" y="' + (y + 4.5) + '" text-anchor="middle" font-size="' + (on ? 14 : 12) + '" font-weight="800" fill="#fff">' + l + '</text>'; }
    var P0 = ['#eef0ff', '#b9b8ef'], C0 = ['#e2f5fa', '#93d3e2'], G0 = ['#fdf1dc', '#e9c883'], N0 = ['#f5f6fc', '#c6cae0'];
    s += '<rect x="130" y="22" width="784" height="322" rx="14" fill="#fff" stroke="#17153f" stroke-width="1.8" stroke-dasharray="7 5"/>';
    txt(146, 42, Lt('Data center boundary', '数据中心边界'), { a: 'start', s: 12, w: 700, c: MUT });
    /* power path */
    ln([[104, 88], [160, 88]], PW, 'r'); ln([[280, 88], [320, 88]], PW, 'r'); ln([[420, 88], [464, 88]], PW, 'r'); ln([[584, 88], [628, 88]], PW, 'r'); ln([[728, 88], [772, 88]], PW, 'r');
    ln([[300, 88], [300, 199], [464, 199]], PW, 'r'); ln([[300, 199], [300, 286], [330, 286]], PW, 'r');
    ln([[220, 172], [220, 116]], PW, 'u'); ln([[104, 199], [160, 199]], MUT, 'r');
    /* heat and water */
    ln([[831, 116], [831, 199], [728, 199]], HT, 'l'); ln([[704, 226], [704, 372]], HT, 'd');
    ln([[520, 372], [520, 226]], WT, 'u'); ln([[612, 226], [612, 372]], WT, 'd');
    box(12, 62, 92, 52, [Lt('PLN grid', 'PLN电网')], G0[0], G0[1]); box(12, 173, 92, 52, [Lt('Fuel', '燃油')], N0[0], N0[1]);
    box(160, 60, 120, 56, [Lt('Switchgear,', '开关设备'), Lt('transformers', '变压器')], P0[0], P0[1]);
    box(320, 60, 100, 56, ['UPS'], P0[0], P0[1]); box(464, 60, 120, 56, [Lt('PDU or busway', 'PDU或母线')], P0[0], P0[1]); box(628, 60, 100, 56, [Lt('Rack PDU', '机架PDU')], P0[0], P0[1]);
    box(772, 60, 118, 56, [Lt('IT equipment', 'IT设备')], '#dcdcfa', PW);
    box(160, 172, 120, 54, [Lt('Generators,', '发电机'), Lt('solar, storage', '光伏、储能')], G0[0], G0[1]);
    box(464, 172, 264, 54, [Lt('Cooling: chillers, pumps,', '制冷：冷机、水泵、'), Lt('towers, air units, CDUs', '冷却塔、空调末端、CDU')], C0[0], C0[1]);
    box(330, 260, 150, 52, [Lt('Lighting, security,', '照明、安防、'), Lt('building systems', '楼宇系统')], N0[0], N0[1]);
    box(464, 372, 104, 36, [Lt('Water supply', '供水')], C0[0], C0[1]); box(576, 372, 84, 36, [Lt('Water out', '排水')], C0[0], C0[1]); box(668, 372, 104, 36, [Lt('Heat user', '用热方')], '#fdeae0', '#efb694');
    pt(130, 88, 'A'); pt(220, 144, 'B'); pt(442, 88, 'C', cat === 1); pt(606, 88, 'D', cat === 2); pt(750, 88, 'E', cat === 3); pt(382, 199, 'F'); pt(780, 199, 'G'); pt(520, 344, 'H'); pt(612, 344, 'H'); pt(704, 344, 'J'); pt(130, 199, 'K');

    if (cat) txt(cat === 1 ? 442 : (cat === 2 ? 606 : 750), 134, Lt('IT energy', 'IT电量'), { s: 11.5, w: 700, c: '#9a3412' });
    return '<svg viewBox="0 0 ' + DW + ' ' + DH + '" role="img" aria-label="' + g.esc(Lt('Measuring points A to K at and inside the data center boundary', '数据中心边界及内部的测点A至K')) + '">' + s + '</svg>';
  }

  /* designed PUE against IT load, one series with the target as a dashed line */
  function loadChart(R, k) {
    var W = 560, H = 244, pl = 44, pr = 16, pt = 18, pb = 44, x0 = 20, x1 = 100;
    var hi = Math.ceil((k.at(0.25) + 0.04) * 5) / 5, lo = 1, i, s = '';
    function X(u) { return pl + (u - x0) / (x1 - x0) * (W - pl - pr); }
    function Y(v) { return pt + (hi - v) / (hi - lo) * (H - pt - pb); }
    var stp = hi - lo > 1.2 ? 0.4 : 0.2;
    for (var v = lo; v <= hi + 1e-6; v += stp) s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e3e5f2"/><text x="' + (pl - 7) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="11" fill="#5d6280">' + F(v, 1) + '</text>';
    [25, 50, 75, 100].forEach(function (u) { s += '<text x="' + X(u) + '" y="' + (H - 25) + '" text-anchor="middle" font-size="11" fill="#5d6280">' + u + ' %</text>'; });
    s += '<text x="' + (pl + (W - pl - pr) / 2) + '" y="' + (H - 9) + '" text-anchor="middle" font-size="11" fill="#5d6280">' + g.esc(Lt('IT load', 'IT负载')) + '</text>';
    var tg = num(R.p.targetPUE, 0);
    if (tg > lo && tg < hi) s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(tg) + '" y2="' + Y(tg) + '" stroke="#5d6280" stroke-width="1.5" stroke-dasharray="5 4"/><text x="' + (pl + 6) + '" y="' + (Y(tg) - 6) + '" font-size="11.5" fill="#161936">' + g.esc(Lt('Target at full load ', '满负荷目标 ') + F(tg, 2)) + '</text>';
    var d = ''; for (i = 25; i <= 100; i += 2.5) d += (d ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(k.at(i / 100)).toFixed(1);
    s += '<path d="' + d + '" fill="none" stroke="#3f3cbb" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    [25, 50, 75, 100].forEach(function (u) { var val = k.at(u / 100), tip = Lt(u + ' % IT load: PUE ', 'IT负载' + u + '%：PUE ') + F(val, 2);
      s += '<g><circle cx="' + X(u) + '" cy="' + Y(val) + '" r="14" fill="transparent"/><circle cx="' + X(u) + '" cy="' + Y(val) + '" r="4.5" fill="#3f3cbb" stroke="#fff" stroke-width="2"/><title>' + g.esc(tip) + '</title></g>';
      s += '<text x="' + (X(u) + (u === 100 ? 2 : 0)) + '" y="' + (Y(val) - 11) + '" text-anchor="' + (u === 100 ? 'end' : 'middle') + '" font-size="12" font-weight="700" fill="#161936">' + F(val, 2) + '</text>'; });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + g.esc(Lt('Designed PUE against IT load', '设计PUE随IT负载的变化')) + '">' + s + '</svg>';
  }

  /* yearly energy balance: bar plus table */
  function parts(k) {
    return [['IT', ['IT equipment', 'IT设备'], k.eit, '#3f3cbb'], ['CO', ['Cooling', '制冷'], k.eCool, '#0b8fae'], ['LO', ['Power losses', '供电损耗'], k.eLoss, '#d98a12'], ['OT', ['Lighting and other', '照明及其他'], k.eMisc, '#c2410c']];
  }
  function balance(k) {
    var ps = parts(k), pp = { CO: k.pCool, LO: k.pLoss, OT: k.pMisc };
    return '<div style="display:flex;gap:2px;height:30px" role="img" aria-label="' + g.esc(ps.map(function (q) { return Lt(q[1][0], q[1][1]) + ' ' + F(q[2] / k.edc * 100) + ' %'; }).join(', ')) + '">' +
      ps.map(function (q, i) { return '<div title="' + g.esc(Lt(q[1][0], q[1][1]) + ': ' + en(q[2]) + ' MWh, ' + F(q[2] / k.edc * 100, 1) + ' %') + '" style="flex:' + (q[2] / k.edc).toFixed(5) + ' 1 0;min-width:3px;background:' + q[3] + ';border-radius:' + (i === 0 ? '5px 0 0 5px' : (i === ps.length - 1 ? '0 5px 5px 0' : '0')) + '"></div>'; }).join('') + '</div>' +
      '<div class="tblw" style="margin-top:10px"><table class="t"><thead><tr><th>' + L('Use', '用途') + '</th><th class="r">MWh/' + L('yr', '年') + '</th><th class="r">%</th><th class="r">pPUE</th></tr></thead><tbody>' +
      ps.map(function (q) { return '<tr><td><i style="display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:7px;background:' + q[3] + '"></i>' + L(q[1][0], q[1][1]) + '</td><td class="r">' + en(q[2]) + '</td><td class="r">' + F(q[2] / k.edc * 100, 1) + '</td><td class="r">' + (pp[q[0]] ? F(pp[q[0]], 3) : '–') + '</td></tr>'; }).join('') +
      '<tr><td><b>' + L('Total', '合计') + '</b></td><td class="r"><b>' + en(k.edc) + '</b></td><td class="r"><b>100</b></td><td class="r"><b>PUE ' + F(k.pue, 2) + '</b></td></tr></tbody></table></div>';
  }

  /* ================================================================== KPI result page of the assessment */
  function chip(t, c) { return '<span class="chip' + (c ? ' ' + c : '') + '">' + t + '</span>'; }
  function part30134(n) { return '<button type="button" class="chip ind" style="cursor:pointer;white-space:nowrap" data-go="know" data-anchor="kpi-p' + n + '">30134-' + n + '</button>'; }
  function ids(list) { return list.filter(function (id) { return E.find(D.equipment, id); }).map(function (id) { return '<button type="button" class="chip" style="cursor:pointer" data-go="equip/' + id + '">' + id + '</button>'; }).join(' '); }

  function page(x, h) {
    var R = x.R, p = x.p, k = compute(R), st = statement(R, k), c = k.cat, tg = num(p.targetPUE, 0);
    var html = '<div class="tiles">' +
      h.tile(F(k.pue, 2), '', 'PUE, category ' + c, 'PUE，类别' + c, L('at ' + k.load + ' % load | full load ', k.load + '%负载 | 满负荷 ') + F(k.pueFull, 2), '#0ea5c6') +
      h.tile(F(k.cer, 2), '', 'Cooling efficiency (CER)', '制冷效率比（CER）', L('design day ', '设计日 ') + F(k.cpr, 2), '#0b7f99') +
      h.tile(F(k.wue1, 2), 'm³/MWh', 'Water (WUE)', '用水（WUE）', en(k.water) + ' m³/' + L('yr', '年'), '#0ea5c6') +
      h.tile(F(k.cue1, 2), 'kg/kWh', 'Carbon (CUE)', '碳排放（CUE）', L('after certificates ', '计入绿证后 ') + F(k.cue1m, 2), '#f0544f') +
      h.tile(F(k.ref, 2), '', 'Renewable factor (REF)', '可再生能源系数（REF）', L('solar ', '光伏 ') + F(k.edc > 0 ? k.pvUsed / k.edc * 100 : 0) + '% | ' + L('certificates ', '绿证 ') + F(k.edc > 0 ? k.cert / k.edc * 100 : 0) + '%', '#16a34a') +
      h.tile(F(k.erf, 2), '', 'Energy reuse (ERF)', '能源再利用（ERF）', L('heat used outside the site', '场外利用热量'), '#7c3aed') + '</div>';

    html += '<div class="card">' + h.ptitle('KPI statement', '指标汇总', '<button class="btn small ghost" data-act="kpicsv">CSV</button>') +
      '<p class="small muted" style="margin-bottom:8px">' + L('Design values for a stabilised IT load of ' + k.load + ' %. Compare against a complete, aligned 12-month meter log. Project inputs do not establish measured performance.', '按稳定期IT负载' + k.load + '%计算的设计值，请用完整同期12个月的表计记录对照，方案输入不能证明实测性能。') + '</p>' +
      '<div class="tblw"><table class="t"><thead><tr><th>' + L('Symbol', '符号') + '</th><th>' + L('KPI', '指标') + '</th><th class="r">' + L('Design value', '设计值') + '</th><th>' + L('Calculation', '计算') + '</th><th>ISO/IEC</th></tr></thead><tbody>' +
      st.map(function (r) { return '<tr><td class="nowrap"><b>' + sub(r.sym) + '</b></td><td>' + L(r.name[0], r.name[1]) + (r.note ? '<div class="small muted">' + S(r.note) + '</div>' : '') + '</td><td class="r nowrap">' + (r.v === null ? '<span class="muted">' + g.esc(valText(r)) + '</span>' : '<b>' + F(r.v, r.d) + '</b>' + (r.unit !== '–' ? ' <span class="small muted">' + g.esc(unitText(r.unit)) + '</span>' : '')) + '</td><td class="small">' + S(r.calc) + '</td><td>' + part30134(r.part) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';

    html += '<div class="card">' + h.ptitle('PUE by measuring category', '各计量类别的PUE') + h.why('pueCat') +
      '<div class="tblw"><table class="t"><thead><tr><th>' + L('Category', '类别') + '</th><th>' + L('IT energy read at', 'IT电量计量位置') + '</th>' + [25, 50, 75, 100].map(function (u) { return '<th class="r">' + u + ' %</th>'; }).join('') + '<th class="r">' + k.load + ' %</th></tr></thead><tbody>' +
      [1, 2, 3].map(function (q) { return '<tr' + (q === c ? ' class="cur"' : '') + '><td><b>' + sub('dPUE_' + q) + '</b></td><td>' + L(CATN[q][0], CATN[q][1]) + '</td>' + [0.25, 0.5, 0.75, 1].map(function (u) { return '<td class="r">' + F(k.at(u, q), 3) + '</td>'; }).join('') + '<td class="r"><b>' + F(k.pueBy[q], 3) + '</b></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="small muted" style="margin-top:6px">' + L('The building is the same in all three rows. A lower category reads the IT energy further upstream, counts cable and PDU losses as IT, and so shows a lower PUE.', '三行对应同一设施。类别越低，计量点越靠上游，会把线路及PDU损耗计入IT能耗，因此PUE数值更低。') + '</div></div>';

    html += '<div class="grid g2"><div class="card">' + h.ptitle('PUE against IT load', 'PUE随IT负载的变化') + loadChart(R, k) +
      '<div class="small muted">' + L('Fixed losses weigh more at low load. Fill the first halls before opening the next ones.', '低负载时固定损耗占比更高，宜先用满已开放机房再启用后续机房。') + (tg > 0 ? ' ' + (k.pueFull <= tg + 0.005 ? L('The design meets the target of ' + F(tg, 2) + ' at full load.', '满负荷时设计值满足目标' + F(tg, 2) + '。') : L('The design misses the target of ' + F(tg, 2) + ' at full load.', '满负荷时设计值未达到目标' + F(tg, 2) + '。')) : '') + '</div></div>' +
      '<div class="card">' + h.ptitle('Where the energy goes in a year', '全年能耗去向') + balance(k) + '</div></div>';

    html += '<div class="card">' + h.ptitle('Measuring points', '测点布置') + diagram(c) +
      '<div class="tblw" style="margin-top:12px"><table class="t"><thead><tr><th>' + L('Point', '测点') + '</th><th>' + L('Location', '位置') + '</th><th>' + L('Device', '装置') + '</th><th class="r">' + L('Quantity', '数量') + '</th><th>KPI</th><th>' + L('Use', '用途') + '</th><th>' + L('Specification', '技术规范') + '</th></tr></thead><tbody>' +
      meters(R, k).map(function (m) { return '<tr' + (m.use === 'it' ? ' class="cur"' : '') + '><td><b>' + m.pt + '</b></td><td>' + L(m.name[0], m.name[1]) + '</td><td class="small">' + L(m.dev[0], m.dev[1]) + '</td><td class="r">' + F(m.n) + '</td><td class="nowrap">' + sub(m.kpi) + '</td><td>' + chip(L(USE[m.use][0], USE[m.use][1]), USE[m.use][2]) + '</td><td>' + ids(m.ids) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';

    html += '<div class="grid g2"><div class="card">' + h.ptitle('Carbon', '碳排放') + h.kv([
      ['Emission factor used', '采用的排放因子', F(k.gef, 2) + ' kg CO₂e/kWh'],
      ['Regional factor', '区域因子', k.reg ? g.esc(k.reg.sys) + ': ' + F(k.reg.ef, 2) : L('not listed for this province', '该省未列出')],
      ['CO₂ from grid electricity', '电网用电排放', en(k.gridMWh * k.gef) + ' t/' + L('yr', '年') + (k.reg ? ' (' + L('regional ', '按区域因子 ') + en(k.gridMWh * k.reg.ef) + ')' : '')],
      ['After certificates', '计入绿证后', en(Math.max(0, k.gridMWh - k.cert) * k.gef) + ' t/' + L('yr', '年')],
      ['Generator tests', '发电机试验', en(k.genT) + ' t/' + L('yr', '年')], ['Refrigerant leaks', '冷媒泄漏', en(k.refT) + ' t CO₂e/' + L('yr', '年')],
      ['Certificates to retire', '需注销绿证', en(k.cert) + ' MWh/' + L('yr', '年')]]) +
      '<div class="small muted" style="margin-top:6px">' + L('Assumes ' + A.genHours + ' full-load hours of tests per generator, ' + (k.kwDx > k.kwCh ? '5' : '2') + ' % refrigerant loss a year and ' + F(A.pvYield) + ' kWh per kWp of solar.', '假设每台发电机每年满负荷试验' + A.genHours + ' h、冷媒年泄漏' + (k.kwDx > k.kwCh ? '5' : '2') + '%、光伏年发电' + F(A.pvYield) + ' kWh/kWp。') +
      ' <a href="' + I.EF.src + '" target="_blank" rel="noopener">' + L('Emission factors: Bank Indonesia, 2026', '排放因子：印尼央行，2026') + '</a></div></div>' +
      '<div class="card">' + h.ptitle('Water, heat reuse and servers', '用水、热回收与服务器') + h.kv([
      ['Water in a year', '年用水量', en(k.water) + ' m³ | WUE' + SUBN[1] + ' ' + F(k.wue1, 2)],
      ['Passed on for reuse', '外送回用', F(k.wrf * 100) + '% | WUE' + SUBN[2] + ' ' + F(k.wue2, 2)],
      ['Water for power generation', '发电用水', k.wue3 === null ? L('supplier’s water factor not entered', '未输入供电企业的用水系数') : 'WUE' + SUBN[3] + ' ' + F(k.wue3, 2)],
      ['Heat leaving the halls', '机房散热量', en(k.heat) + ' MWh/' + L('yr', '年')], ['Heat used outside', '场外利用热量', en(k.reuse) + ' MWh/' + L('yr', '年') + ' | ERF ' + F(k.erf, 2)],
      ['Server utilization (ITEUsv)', '服务器利用率（ITEUsv）', k.iteu > 0 ? F(k.iteu) + '%' : L('not measured yet', '尚未测量')], ['Server efficiency (ITEEsv)', '服务器能效（ITEEsv）', k.itee > 0 ? F(k.itee, 1) + ' ' + L('score/kW', '分/kW') : L('not measured yet', '尚未测量')]]) + '</div></div>';

    html += '<div class="card">' + h.ptitle('Design checks and evidence to collect', '方案核查及所需证据') + checks(R, k).map(function (q) { return '<div class="req"><span style="flex-shrink:0;min-width:108px">' + chip(L(ST[q.st][0], ST[q.st][1]), ST[q.st][2]) + '</span><div>' + S(q.t) + ' <span class="small muted nowrap">' + g.esc(q.ref) + '</span></div></div>'; }).join('') + '</div>';

    var n = 0;
    html += '<div class="card">' + h.ptitle('KPI guarantees for the contract', '合同用指标保证表') + '<div class="tblw"><table class="t"><thead><tr><th>' + L('No.', '序号') + '</th><th>' + L('Description', '描述') + '</th><th>' + L('Unit', '单位') + '</th><th>' + L('Required', '要求值') + '</th><th>' + L('Guaranteed', '保证值') + '</th></tr></thead><tbody>' +
      guarantees(R, k).map(function (r) { if (r.g) return '<tr class="grp"><td colspan="5">' + L(r.g[0], r.g[1]) + '</td></tr>'; n++; return '<tr><td>' + n + '</td><td>' + L(r[0], r[1]) + '</td><td class="nowrap">' + g.esc(unitText(r[2])) + '</td><td class="req-col">' + g.esc(r[3]) + '</td><td class="bid-col"></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="small muted" style="margin-top:6px">' + L('The standards set no limits, so the required values are the design values of this project. Agree the tolerance and the weather correction in the contract, and prove the part loads with load banks.', '标准不规定限值，要求值取自本项目设计值。允差及气象修正方法应在合同中约定，部分负荷性能通过假负载试验验证。') + '</div></div>';

    html += '<div class="card">' + h.ptitle('How to report the first full year', '首个完整年度的报告写法') + '<p class="mono" style="line-height:1.9">' +
      [['PUE' + SUBN[c], '–', F(k.pue, 2)], ['CER', '–', F(k.cer, 2)], ['WUE' + SUBN[1], 'm³/MWh', F(k.wue1, 2)], ['CUE' + SUBN[1], 'kg CO₂/kWh', F(k.cue1, 2)], ['REF', '–', F(k.ref, 2)], ['ERF', '–', F(k.erf, 2)]].map(function (q) { return g.esc(designation(q[0], k.year + '-12-31', q[2], q[1])); }).join('<br>') + '</p>' +
      '<div class="small muted">' + L('The date is the last day of the twelve months. Name the site and its boundary with the values. The numbers above are the design values.', '日期为12个月周期的最后一天，并须注明数据中心及其边界。以上数字为设计值。') + '</div></div>';
    return html + h.eqLinks(['MC-06', 'MC-02', 'MC-03', 'ME-23', 'EL-14', 'EL-13']);
  }

  /* ================================================================== section of the proposal report: pushes blocks of the report's document model.
     sub: 1 marks blocks in which X_Y is printed with a subscript; a table row {g: text} is a group heading */
  function report(x, B, wrap) {
    var R = x.R, p = x.p, k = compute(R), c = k.cat, tg = num(p.targetPUE, 0), at = L0(CATN[c]);
    function L0(q) { return Lt(q[0], q[1]); }
    function add(b) { b.sub = 1; B.push(b); }
    function h2(en, zh) { add({ t: 'h2', text: Lt(en, zh) }); }
    function para(en, zh) { add({ t: 'p', text: Lt(en, zh) }); }
    function table(head, rows, widths, nums) { add({ t: 'table', head: head.map(L0), rows: rows, widths: widths, num: nums || [] }); }
    var st = statement(R, k);
    para('Design values to ISO/IEC 30134 for an IT load of ' + k.load + ' %. IT energy is read at the ' + CATN[c][0] + ' (PUE category ' + c + '). The other sections give the PUE at full load, measured at the IT equipment.',
      '按ISO/IEC 30134计算的设计值，IT负载' + k.load + '%，IT电量在' + CATN[c][1] + '计量（PUE类别' + c + '）。其他章节所示为满负荷且在IT设备输入端计量的PUE。');
    table([['Symbol', '符号'], ['KPI', '指标'], ['Value', '数值'], ['Unit', '单位'], ['Calculation', '计算'], ['Standard', '标准']],
      st.map(function (r) { return [r.sym, L0(r.name), valText(r), r.unit === '–' ? '–' : unitText(r.unit), L0(r.calc), 'ISO/IEC 30134-' + r.part]; }), [10, 24, 13, 13, 24, 16], [2]);
    add({ t: 'bullets', items: st.filter(function (r) { return r.note && r.id !== 'PUE'; }).map(function (r) { return r.sym + Lt(': ', '：') + L0(r.note); }) });
    h2('PUE by measuring category and IT load', '各计量类别及IT负载下的PUE');
    table([['Category', '类别'], ['IT energy read at', 'IT电量计量位置'], ['25 %', '25%'], ['50 %', '50%'], ['75 %', '75%'], ['100 %', '100%'], [k.load + ' %', k.load + '%']],
      [1, 2, 3].map(function (q) { return ['dPUE_' + q + (q === c ? Lt(' (chosen)', '（采用）') : ''), L0(CATN[q])].concat([0.25, 0.5, 0.75, 1].map(function (u) { return F(k.at(u, q), 3); })).concat([F(k.pueBy[q], 3)]); }), [18, 32, 10, 10, 10, 10, 10], [2, 3, 4, 5, 6]);
    B.push({ t: 'chart', svg: wrap(loadChart(R, k)), w: 560, h: 244, cap: Lt('Designed PUE against IT load, ', '设计PUE随IT负载的变化，') + 'dPUE' + SUBN[c] + (tg > 0 ? Lt('; dashed: target ', '；虚线为目标值') + F(tg, 2) : '') });
    h2('Energy in a year', '全年能耗');
    var pp = { CO: k.pCool, LO: k.pLoss, OT: k.pMisc };
    table([['Use', '用途'], ['MWh a year', 'MWh/年'], ['%', '%'], ['pPUE', 'pPUE']], parts(k).map(function (q) { return [L0(q[1]), en(q[2]), F(q[2] / k.edc * 100, 1), pp[q[0]] ? F(pp[q[0]], 3) : '–']; }).concat([[Lt('Total', '合计'), en(k.edc), '100', 'PUE ' + F(k.pue, 2)]]), [40, 22, 16, 22], [1, 2, 3]);
    h2('Measuring points', '测点布置');
    B.push({ t: 'chart', svg: wrap(diagramSVG(c)), w: DW, h: DH, cap: FLOWS.map(function (q, i) { return Lt(['blue', 'orange', 'turquoise', 'grey'][i] + ' = ' + q[1].toLowerCase(), ['蓝色', '橙色', '青色', '灰色'][i] + '为' + q[2]); }).join(Lt(', ', '，')) });
    table([['Point', '测点'], ['Location', '位置'], ['Device', '装置'], ['Quantity', '数量'], ['KPI', '指标'], ['Use', '用途'], ['Specification', '技术规范']],
      meters(R, k).map(function (m) { return [m.pt, L0(m.name), L0(m.dev), F(m.n), m.kpi, Lt(USE[m.use][0], USE[m.use][1]), m.ids.join(', ')]; }), [7, 27, 20, 9, 13, 11, 13], [3]);
    h2('Checks against the standards', '标准符合性检查');
    table([['Status', '状态'], ['Finding', '结论'], ['Reference', '依据']], checks(R, k).map(function (q) { return [Lt(ST[q.st][0], ST[q.st][1]), L0(q.t), q.ref]; }), [16, 60, 24]);
    h2('KPI guarantees for the contract', '合同用指标保证表');
    var n = 0;
    table([['No.', '序号'], ['Description', '描述'], ['Unit', '单位'], ['Required', '要求值'], ['Guaranteed', '保证值']], guarantees(R, k).map(function (r) { if (r.g) return { g: L0(r.g) }; n++; return [String(n), Lt(r[0], r[1]), unitText(r[2]), r[3], '']; }), [7, 45, 14, 16, 18]);
    para('The standards set no limits, so the required values are the design values of this project. Agree the tolerance and the weather correction in the contract, and prove the part loads with load banks. Follow the KPIs of this site over time and do not use them to rank data centers.',
      '标准不规定限值，要求值取自本项目设计值。允差及气象修正方法应在合同中约定，部分负荷性能通过假负载试验验证。各项指标仅用于跟踪本数据中心的变化，不得用于数据中心排名。');
  }

  /* ================================================================== Excel sheet for the monthly meter readings: 36 months, KPIs over the last twelve months by formula */
  function logSheet(wb, x, name) {
    var R = x.R, k = compute(R), c = k.cat, ws = wb.addWorksheet(name, { views: [{ state: 'frozen', xSplit: 1, ySplit: 9 }] }), top = 10, N = 36;
    wb.calcProperties.fullCalcOnLoad=true;
    var IN = [
      ['A', ['Grid electricity, MWh', '电网电量，MWh'], k.gridMWh], ['B', ['Generators, MWh', '发电机电量，MWh'], 0], ['B', ['Solar, MWh', '光伏电量，MWh'], k.pv], ['A', ['Exported, MWh', '外送电量，MWh'], k.pv - k.pvUsed],
      [['', 'C', 'D', 'E'][c], ['IT energy, MWh', 'IT电量，MWh'], k.eit], ['F', ['Cooling electricity, MWh', '制冷用电，MWh'], k.eCool], ['G', ['Heat removed, MWh', '散热量，MWh'], k.heat],
      ['H', ['Water supplied, m³', '进水量，m³'], k.water], ['H', ['External non-industrial reuse, m³', '外送非工业回用水，m³'], k.water * k.wrf], ['J', ['Heat used outside, MWh', '场外利用热量，MWh'], k.reuse],
      ['–', ['Eligible renewable energy, counted once, MWh', '符合条件且仅计一次的可再生能源，MWh'], k.pvUsed + k.cert], ['K', ['Diesel to supply the site, L', '供电用柴油，L'], 0],
      ['K', ['Diesel for tests, L', '试验用柴油，L'], k.genT * 1000 / I.EF.diesel], ['K', ['Other emissions incl. leaks and imported heat, t CO₂e', '其他排放含冷媒泄漏及外购热量，t CO₂e'], k.refT]];
    var HEAD = '2A2785';
    ws.columns = [{ width: 17 }].concat(IN.map(function () { return { width: 14 }; })).concat([{ width: 14 }, { width: 13 }], [1, 2, 3, 4, 5, 6, 7, 8].map(function () { return { width: 11 }; }));
    function put(a, v, f) { var cl = ws.getCell(a); cl.value = v; if (f) Object.assign(cl, f); return cl; }
    put('A1', Lt('Monthly meter log for ISO/IEC 30134 studies', 'ISO/IEC 30134研究用月度计量台账')).font = { bold: true, size: 14, color: { argb: 'FF' + HEAD } };
    put('A2', Lt('Each rolling KPI needs 12 consecutive months of its own readings. Blank means unknown or inconsistent. Row 9 is a design example.', '滚动指标各自需要连续12个月的对应读数，空白表示缺数或数据不一致。第9行为方案示例。'));
    var par = [[Lt('First month', '首月'), new Date(Date.UTC(k.year, 0, 1)), 'yyyy-mm'], [Lt('Grid factor, kg CO₂e/kWh', '电网因子，kg CO₂e/kWh'), k.gef, '0.00'], [Lt('Diesel factor, kg CO₂e/L', '柴油因子，kg CO₂e/L'), I.EF.diesel, '0.000'], [Lt('PUE category', 'PUE类别'), c, '0']];
    par.forEach(function (q, i) { var r = 3 + i; put('A' + r, q[0]).alignment = { wrapText: false }; ws.mergeCells('A' + r + ':B' + r); inCell(put('C' + r, q[1], { numFmt: q[2] })); });
    put('D6', Lt(CATN[c][0], CATN[c][1]));
    function inCell(cl) { cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF7E0' } }; cl.border = { bottom: { style: 'hair', color: { argb: 'FFC6CAE0' } }, right: { style: 'hair', color: { argb: 'FFC6CAE0' } } }; cl.protection = { locked: false }; return cl; }
    function headCell(cl) { cl.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + HEAD } }; cl.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' }; return cl; }
    var OUT = [Lt('Total energy, MWh', '总能耗，MWh'), Lt('PUE of the month (interim)', '单月PUE（阶段性）'), 'PUE' + SUBN[c], 'CER', 'WUE' + SUBN[1] + ', m³/MWh', 'WUE' + SUBN[2] + ', m³/MWh', 'CUE' + SUBN[1] + ', kg/kWh', 'CUE' + SUBN[2] + ', kg/kWh', 'REF', 'ERF'];
    var H = 7; ws.getRow(H).height = 78;
    [Lt('Month', '月份')].concat(IN.map(function (q) { return Lt(q[1][0], q[1][1]); }), OUT).forEach(function (t, i) { headCell(ws.getRow(H).getCell(i + 1)).value = t; });
    var pt = ws.getRow(H + 1); [Lt('Measuring point', '测点')].concat(IN.map(function (q) { return q[0]; }), ['', '']).forEach(function (t, i) { var cl = pt.getCell(i + 1); cl.value = t; cl.font = { italic: true, color: { argb: 'FF5D6280' } }; cl.alignment = { horizontal: i ? 'center' : 'left' }; });
    pt.getCell(IN.length + 4).value = Lt('last 12 months', '最近12个月'); pt.getCell(IN.length + 4).font = { italic: true, color: { argb: 'FF5D6280' } };
    /* column letters: B grid, C generators, D solar, E exported, F IT, G cooling, H heat, I water, J water out, K heat used, L renewable, M diesel, N test diesel, O refrigerant, P total, Q month, R… KPIs */
    var res = [k.edc, k.pue, k.pue, k.cer, k.wue1, k.wue2, k.cue1, k.cue2, k.ref, k.erf];
    function kpis(r, a) { /* sums from row a to row r */
      function s(l) { return a === r ? l + r : 'SUM(' + l + a + ':' + l + r + ')'; }
      return [s('P') + '/' + s('F'), s('H') + '/' + s('G'), s('I') + '/' + s('F'), '(' + s('I') + '-' + s('J') + ')/' + s('F'), '(' + s('B') + '*$C$4+' + s('M') + '*$C$5/1000)/' + s('F'),
              '(' + s('B') + '*$C$4+(' + s('M') + '+' + s('N') + ')*$C$5/1000+' + s('O') + ')/' + s('F'), 'MIN(1,' + s('L') + '/' + s('P') + ')', s('K') + '/' + s('P')];
    }
    function fill(r, formulas, results) { formulas.forEach(function (f, i) { var cl = ws.getRow(r).getCell(IN.length + 2 + i); cl.value = results ? { formula: f, result: results[i] } : { formula: f, result: '' }; cl.numFmt = i ? '0.00' : '#,##0'; if (i > 1) cl.font = { bold: true }; }); }
    var d = H + 2; put('A' + d, Lt('Design year', '设计年')).font = { bold: true };
    IN.forEach(function (q, i) { var cl = ws.getRow(d).getCell(i + 2); cl.value = q[2]; cl.numFmt = '#,##0.00'; });
    fill(d, ['B9+C9+D9-E9', 'P9/F9'].concat(kpis(9, 9)), res);
    ws.getRow(d).eachCell(function (cl) { cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6E7FA' } }; });
    // Each ratio has its own completeness check. Zero is a recorded value. A
    // missing monthly input or an inconsistent balance must never count as zero.
    function validRange(col,a,r){
      var q=col+a+':'+col+r;
      return 'COUNT('+q+')=12'+(col==='AE'?'':',MIN('+q+')>=0');
    }
    function rolling(r,a,f,i){
      var needed=['FP','GH','FI','FIJ','FBM','FBMNO','PL','PK','F'][i];
      var cond=['COUNT(AG'+a+':AG'+r+')=12'];
      needed.split('').forEach(function(l){cond.push(validRange(l,a,r));});
      function sum(l){return 'SUM('+l+a+':'+l+r+')';}
      if(needed.includes('F'))cond.push(sum('F')+'>0');
      if(i===0)cond.push('SUMPRODUCT(--(P'+a+':P'+r+'<F'+a+':F'+r+'))=0');
      if(i===1)cond.push(sum('G')+'>0');
      if(i===3)cond.push(sum('J')+'<='+sum('I'));
      if(i===4||i===5)cond.push('COUNT($C$4:$C$5)=2','MIN($C$4:$C$5)>=0');
      if(i===7)cond.push(sum('K')+'<='+sum('P'));
      if(i===8)cond.push(validRange('AE',a,r),sum('I')+'>='+sum('AB')+'+'+sum('AC')+'+'+sum('J'));
      return 'IFERROR(IF(AND('+cond.join(',')+'),'+f+',""),"")';
    }
    // Retain the original B:Y locations. Z:AF extend the boundary for bought
    // thermal energy, captured rain, industrial reuse and energy production.
    var extra=[
      ['Imported heat or cooling, MWh thermal','外购热或冷量，MWh热量'],
      ['Electricity conversion factor','电力折算系数'],
      ['Rainwater included in I, m³','I列所含雨水，m³'],
      ['Industrial reuse out, m³','外送工业回用量，m³'],
      ['Supplier EWIF, m³/MWh','供能方EWIF，m³/MWh'],
      ['Adjusted consumption, m³','调整后用水量，m³'],
      ['WUE₃ estimate, m³/MWh','WUE₃估算，m³/MWh'],
      ['Month check','月份核查']
    ];
    extra.forEach(function(label,i){
      var col=i+26;
      ws.getColumn(col).width=i===7?16:14;
      headCell(ws.getRow(H).getCell(col)).value=Lt(label[0],label[1]);
      pt.getCell(col).value=['A','–','H','H','–','–',Lt('last 12 months','最近12个月'),'–'][i];
    });
    function validInput(cl){
      cl.dataValidation={type:'decimal',operator:'greaterThanOrEqual',formulae:[0],allowBlank:true,
        showErrorMessage:true,errorTitle:Lt('Invalid reading','无效读数'),error:Lt('Use a non-negative value.','请填写非负数。')};
    }
    function out(col,r,f,dec,initial){
      var cl=ws.getCell(col+r);
      cl.value={formula:f,result:initial==null?'':initial};cl.numFmt=col==='AG'?'"OK"':dec?'0.000':'#,##0.00';
    }
    ['C4','C5'].forEach(function(cell){validInput(ws.getCell(cell));});
    ws.getCell('C6').protection={locked:true};ws.getCell('C6').fill=ws.getCell('A9').fill;
    ws.getCell('C6').dataValidation={type:'whole',operator:'equal',formulae:[c],showErrorMessage:true,
      error:Lt('Change category in the project and export a new log.','请在项目中更改类别并重新导出。')};
    put('D3',Lt('Use actual monthly increments and one consistent IT boundary. Shift the first month with C3.','按月填实际增量，IT边界须一致。首月在C3修改。'));
    put('D4',Lt('Enter 0 for confirmed zero flows, including Z. Enter AA when Z is positive. Enter AB to AD only for WUE₃.','确认无流量须填0，包括Z列。Z大于0时填写AA。仅计算WUE₃时填写AB至AD。'));
    put('D5',Lt('Keep evidence for certificates, external reuse, emissions, EWIF, water stress and land use. Exclude internal circulation.','保留绿证、外送回用、排放、EWIF、水资源压力和土地占用凭证，不计内部循环流量。'));
    for(var i=0;i<N;i++){
      var r=top+i,a=r-11;
      var m=put('A'+r,{formula:i?'EDATE($C$3,'+i+')':'$C$3',result:new Date(Date.UTC(k.year,i,1))});
      m.numFmt='yyyy-mm';m.alignment={horizontal:'left'};
      IN.forEach(function(q,j){
        var cell=inCell(ws.getRow(r).getCell(j+2));cell.numFmt='#,##0.00';validInput(cell);
      });
      ['Z','AA','AB','AC','AD'].forEach(function(col){
        var cell=inCell(ws.getCell(col+r));cell.numFmt='#,##0.000';validInput(cell);
      });
      var formula=function(f){return f.replace(/@/g,String(r));};
      out('AG',r,'IFERROR(IF(AND(ISNUMBER($C$3),DAY($C$3)=1,A'+r+'=EDATE($C$3,'+i+')),1,"!"),"!")',false,1);
      var total=formula('IFERROR(IF(AND(COUNT(B@:E@,Z@)=5,MIN(B@:E@,Z@)>=0,E@<=SUM(B@:D@),OR(Z@=0,AND(ISNUMBER(AA@),AA@>=0))),SUM(B@:D@)-E@+IF(Z@=0,0,Z@*AA@),""),"")');
      var interim=formula('IFERROR(IF(AND(ISNUMBER(P@),ISNUMBER(F@),F@>0,P@>=F@),P@/F@,""),"")');
      fill(r,[total,interim].concat(i<11?[]:kpis(r,a).map(function(f,j){return rolling(r,a,f,j);})));
      out('AE',r,formula('IFERROR(IF(AND(COUNT(I@:J@,AB@:AD@,P@)=6,MIN(I@:J@,AB@:AD@,P@)>=0,I@>=AB@),I@-J@-AB@-AC@+P@*AD@,""),"")'));
      if(i>=11)out('AF',r,rolling(r,a,'SUM(AE'+a+':AE'+r+')/SUM(F'+a+':F'+r+')',8),true);
    }
    ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };
    return ws;
  }

  /* ================================================================== calculator from meter readings (knowledge base) */
  var V0 = { from: '2030-01-01', to: '2030-12-31', cat: 2, grid: 19800000, gen: 60000, exp: 0, th: 0, x: 0.4, it: 14300000, ren: 9900000, reuse: 0, heat: 15900000, cool: 4400000, win: 26500, wout: 0, rain: 0, industrial: 0, ewif: '', ef: 0.79, fuel: 16200, oth: 25 };
  var V = Object.assign({}, V0);
  var FLD = [
    ['from', ['First day', '起始日期'], 'date'], ['to', ['Last day', '截止日期'], 'date'], ['cat', ['PUE category', 'PUE类别'], 'cat'],
    ['grid', ['Electricity from the grid, kWh', '电网电量，kWh']], ['gen', ['Electricity generated on site, kWh', '现场发电量，kWh']], ['exp', ['Electricity exported, metered, kWh', '外送电量（已计量），kWh']],
    ['th', ['Bought chilled water or heat, kWh', '外购冷量或热量，kWh']], ['x', ['Its electricity factor (0.4 if unknown)', '电力折算系数（未知取0.4）']], ['it', ['IT energy, kWh', 'IT电量，kWh']],
    ['ren', ['Eligible renewables counted once, kWh', '符合条件且仅计一次的可再生能源，kWh']], ['reuse', ['Heat used outside the site, kWh', '场外利用热量，kWh']],
    ['heat', ['Heat removed by the cooling, kWh', '制冷系统带走的热量，kWh']], ['cool', ['Electricity for cooling, kWh', '制冷用电量，kWh']],
    ['win', ['All water supplied, including collected rain, m³', '总进水含收集雨水，m³']], ['wout', ['Metered non-industrial reuse outside the site, m³', '场外非工业回用计量，m³']],
    ['ef', ['Grid emission factor, kg CO₂/kWh', '电网排放因子，kg CO₂/kWh']], ['fuel', ['Diesel burned to supply the site, litres', '供电用柴油，L']], ['oth', ['Other emissions including tests, leaks and purchased heat, t CO₂e', '其他排放含试验、泄漏和外购热量，t CO₂e']],
    ['rain', ['WUE₃ · Collected rain in the intake, m³', 'WUE₃ · 进水中的雨水，m³']], ['industrial', ['WUE₃ · Additional external industrial reuse, m³', 'WUE₃ · 另计场外工业回用量，m³']],
    ['ewif', ['WUE₃ · Actual supplier EWIF, m³/MWh (optional)', 'WUE₃ · 供能方实际EWIF，m³/MWh（可选）']]
  ];
  function calendarDay(s) {
    if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;
    var v=Date.parse(s+'T00:00:00Z');
    return Number.isFinite(v)&&new Date(v).toISOString().slice(0,10)===s?v:NaN;
  }
  function calc(v) {
    var t0=calendarDay(v.from),t1=calendarDay(v.to),start=new Date(t0),day=86400000;
    // Inclusive days. The exclusive end of a year starting on Feb 29 is March 1.
    var end=Date.UTC(start.getUTCFullYear()+1,start.getUTCMonth(),start.getUTCDate());
    var valid=Number.isFinite(t0)&&Number.isFinite(t1)&&t1>=t0;
    var days=valid?(t1-t0)/day+1:0,n={},notes=[];
    var o={days:days,full:valid&&t1+day===end,err:null,notes:notes};
    FLD.forEach(function(f){
      if(f[2])return;
      var key=f[0],raw=v[key],num=Number(raw);
      var blank=raw==null||String(raw).trim()==='';
      n[key]=!blank&&Number.isFinite(num)&&num>=0?num:null;
      if(!blank&&n[key]===null&&!o.err)o.err=['Check '+f[1][0]+'. Enter a non-negative reading.','请检查'+f[1][1]+'，须填非负读数。'];
    });
    function have(keys){return keys.split(' ').every(function(k){return n[k]!=null;});}
    if(!valid)o.err=['Enter valid dates in order.','请按先后顺序填写有效日期。'];
    else if(t1>=end)o.err=['Choose up to twelve consecutive months in this calculator.','本计算器每次最多选连续12个月。'];
    else if(![1,2,3].includes(+v.cat))o.err=['Select one IT metering category.','请选择一种IT计量类别。'];
    else if(!have('grid gen exp th it')||n.th>0&&n.x===null)
      o.err=['Complete the energy balance. Use 0 for a confirmed absence of generation, exports or imported heat.','请补全能量平衡。确认无发电、外送或外购热量时填0。'];
    else if(n.it<=0)o.err=['IT energy must be positive.','IT电量须大于0。'];
    else if(n.exp>n.grid+n.gen)o.err=['Export exceeds electrical input in this example. Reconcile storage and the site boundary first.','本例外送电量超过总输入电量，请先核对储能及场区边界。'];
    if(o.err)return o;
    var edc=o.edc=n.grid+n.gen-n.exp+n.th*n.x,it=n.it;
    if(!Number.isFinite(edc)||edc<it){
      o.err=['Site energy is below IT energy or out of range. Check the readings and units.','总能耗低于IT能耗或超出范围，请核查读数与单位。'];return o;
    }
    o.pue=edc/it;o.dcie=100/o.pue;
    o.ref=have('ren')?Math.min(1,n.ren/edc):null;
    if(n.ren>edc)notes.push(['REF stops at 1. Reconcile surplus renewable claims with this site and period.','REF上限为1，请核实本场区同一周期的超额绿电声明。']);
    o.erf=have('reuse')&&n.reuse<=edc?n.reuse/edc:null;
    if(n.reuse>edc)notes.push(['Check the exported heat and the receiving use before reporting ERF.','外送热量超出总能耗，报告ERF前请核查热量和接收用途。']);
    o.ere=o.erf===null?null:(1-o.erf)*o.pue;
    o.cer=n.cool>0&&have('heat')&&n.cool+it<=edc?n.heat/n.cool:null;
    if(n.cool+it>edc)notes.push(['Check for overlapping IT and cooling feeders. Their sum exceeds site energy.','IT与制冷用电之和超过总能耗，请检查供电回路是否重复计量。']);
    o.cue1=have('ef fuel')?(n.grid*n.ef+n.fuel*I.EF.diesel)/it:null;
    o.cue2=o.cue1!==null&&have('oth')?o.cue1+n.oth*1000/it:null;
    o.wue1=have('win')?n.win*1000/it:null;
    o.wue2=have('win wout')&&n.wout<=n.win?(n.win-n.wout)*1000/it:null;
    if(have('win wout')&&n.wout>n.win)notes.push(['Eligible reuse exceeds supply. Check water sources and tank inventories.','可计入的回用量超过进水量，请检查水源和水箱库存变化。']);
    o.wue3=null;
    if(have('ewif win wout rain industrial')){
      var physical=n.win-n.rain-n.wout-n.industrial;
      if(physical>=0)o.wue3=(physical+edc*n.ewif/1000)*1000/it;
      else notes.push(['Review the rainwater and the two reuse streams. Deductions exceed recorded intake.','请核实雨水及两类回用量，扣除量超过总进水。']);
    }
    return o;
  }
  function calcOut() {
    var o=calc(V),c=+V.cat;
    if(o.err)return '<div class="whybox">'+L(o.err[0],o.err[1])+'</div>';
    var pre=o.full?'':'i',date=o.full?V.to:V.from+' – '+V.to,unit='m³/MWh';
    var rows=[[pre+'PUE'+SUBN[c],o.pue,''],['DCiE',o.dcie,'%'],['REF',o.ref,''],['ERF',o.erf,''],
      [pre+'CER',o.cer,''],[pre+'CUE₁',o.cue1,'kg CO₂/kWh'],[pre+'CUE₂',o.cue2,'kg CO₂e/kWh'],
      [pre+'WUE₁',o.wue1,unit],[pre+'WUE₂',o.wue2,unit]];
    if(V.ewif!==''||o.wue3!==null)rows.push([pre+'WUE₃',o.wue3,unit]);
    var head='<p class="small">'+S(['E_DC = '+F(o.edc)+' kWh · '+o.days+' days','E_DC = '+F(o.edc)+' kWh · '+o.days+'天'])+
      ' · <b>'+L(o.full?'12-month calculation':'Interim calculation',o.full?'12个月计算':'阶段性计算')+'</b></p>';
    var alerts=o.notes.map(function(row){return '<p class="whybox">'+S(row)+'</p>';}).join('');
    var table='<div class="tblw"><table class="t"><thead><tr><th>KPI</th><th class="r">'+L('Result','结果')+'</th><th>'+L('Period and units','周期及单位')+'</th></tr></thead><tbody>'+
      rows.map(function(r){
        var value=r[1]===null?null:F(r[1],r[0]==='DCiE'?1:2);
        return '<tr><td><b>'+g.esc(r[0])+'</b></td><td class="r nowrap"><b>'+(value===null?'–':value)+'</b></td><td class="small mono">'+
          (value===null?L('Check inputs','请核对输入'):g.esc(designation(r[0],date,value,r[2])))+'</td></tr>';
      }).join('')+'</tbody></table></div>';
    var note=L('Use coincident readings for the same site boundary. Dates alone cannot prove complete meter records.','采用同一场区边界及同期读数，日期本身不能证明计量记录完整。');
    if(o.wue3!==null)note+=' '+L('The WUE₃ estimate also needs the supplier factor source, regional water stress and land use in the report.','报告WUE₃估算值还须说明供能方因子来源、区域水资源压力及土地占用。');
    if(o.ere!==null)note+=' ERE = '+F(o.ere,2)+'.';
    return head+alerts+table+'<p class="small muted">'+note+'</p>';
  }
  function calcHTML() {
    return '<div class="grid g2"><div><div class="fields" style="padding:0">' + FLD.map(function (f) {
      var id = 'kp-' + f[0], inner;
      if (f[2] === 'cat') inner = '<select id="' + id + '" data-kpi="cat">' + [1, 2, 3].map(function (c) { return '<option value="' + c + '"' + (+V.cat === c ? ' selected' : '') + '>' + c + ' | ' + g.esc(Lt(CATN[c][0], CATN[c][1])) + '</option>'; }).join('') + '</select>';
      else if (f[2] === 'date') inner = '<input type="date" id="' + id + '" data-kpi="' + f[0] + '" value="' + g.esc(V[f[0]]) + '" style="width:100%;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:#fff;font-size:.88rem">';
      else inner = '<input type="number" min="0" step="any" id="' + id + '" data-kpi="' + f[0] + '" value="' + g.esc(V[f[0]]) + '">';
      return '<div class="f"><label for="' + id + '" style="text-transform:none">' + L(f[1][0], f[1][1]) + '</label>' + inner + '</div>'; }).join('') + '</div>' +
      '<div style="margin-top:10px"><button type="button" class="btn small ghost" data-kpireset="1">' + L('Restore the example', '恢复示例') + '</button></div></div><div id="kpiOut" aria-live="polite">' + calcOut() + '</div></div>';
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('input', function (ev) { var t = ev.target; if (!t.dataset || !t.dataset.kpi) return; V[t.dataset.kpi] = t.value; var o = document.getElementById('kpiOut'); if (o) o.innerHTML = calcOut(); });
    document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-kpireset]'); if (!b) return; V = Object.assign({}, V0); FLD.forEach(function (f) { var e = document.getElementById('kp-' + f[0]); if (e) e.value = V[f[0]]; }); var o = document.getElementById('kpiOut'); if (o) o.innerHTML = calcOut(); });
  }

  /* ================================================================== knowledge-base section */
  function ul(list) { return '<ul style="padding-left:20px">' + list.map(function (t) { return '<li>' + S(t) + '</li>'; }).join('') + '</ul>'; }
  function edText(q) { return Lt(q.ed, q.edz || q.ed); }
  function kb() {
    var html = '<p>' + L('The ISO/IEC 30134 series defines how a data center measures its use of energy, water and carbon. Part 1 sets the common rules and Parts 2 to 9 define one KPI each. The series sets no limits, so the target values belong in the contract.', 'ISO/IEC 30134系列规定数据中心如何计量能源、水及碳的使用。第1部分为共同规则，第2至9部分各规定一项指标。该系列不设限值，目标值应在合同中约定。') + '</p>' +
      '<div class="tblw" style="margin-top:10px"><table class="t"><thead><tr><th>' + L('Part', '部分') + '</th><th>KPI</th><th>' + L('Question it answers', '回答的问题') + '</th><th>' + L('Formula', '公式') + '</th><th>' + L('Unit', '单位') + '</th><th>' + L('Best value', '理想值') + '</th><th>' + L('Edition', '版本') + '</th></tr></thead><tbody>' +
      I.parts.map(function (q) { return '<tr><td><b>' + q.n + '</b></td><td><b>' + (q.sym ? sub(q.sym) : '–') + '</b><div class="small muted">' + L(q.en, q.zh) + '</div></td><td class="small">' + S(q.ask) + '</td><td class="nowrap">' + S(q.f) + '</td><td class="nowrap small">' + g.esc(Array.isArray(q.unit) ? Lt(q.unit[0], q.unit[1]) : q.unit) + '</td><td class="small">' + S(q.ideal) + '</td><td class="small">' + g.esc(edText(q)) + (q.st ? '<div class="muted">' + S(q.st) + '</div>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';

    html += '<h4>' + L('Each part in detail', '各部分详解') + '</h4>' + I.parts.map(function (q) {
      function sec(en, zh, list) { return list && list.length ? '<h4>' + L(en, zh) + '</h4>' + ul(list) : ''; }
      return '<details class="stepbox" id="kpi-p' + q.n + '"><summary><span class="n">' + q.n + '</span><span>' + (q.sym ? sub(q.sym) + ' | ' : '') + L(q.en, q.zh) + '</span><span class="tw">›</span></summary><div style="padding:0 16px 14px">' +
        (q.sym ? '<p><b>' + S(q.f) + '</b> <span class="muted">' + g.esc(Array.isArray(q.unit) ? Lt(q.unit[0], q.unit[1]) : (q.unit === '–' ? '' : q.unit)) + '</span></p>' : '') +
        (q.cat ? '<h4>' + L('Categories', '类别') + '</h4><div class="tblw"><table class="t"><tbody>' + q.cat.map(function (c) { return '<tr><td class="nowrap"><b>' + c[0] + '</b> ' + S(c[1]) + '</td><td>' + S(c[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
        sec('What counts', '统计范围', q.count) + sec('How to measure', '计量方法', q.meas) + sec('How to report', '报告要求', q.rep) + (q.ex ? '<p class="mono">' + S(q.ex) + '</p>' : '') +
        (q.der ? '<h4>' + L('Variants', '派生指标') + '</h4><div class="tblw"><table class="t"><tbody>' + q.der.map(function (d) { return '<tr><td class="nowrap"><b>' + sub(d[0]) + '</b></td><td>' + S(d[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
        sec('Limits of use', '使用限制', q.not) + sec('In this website', '本站应用', q.here ? [q.here] : null) +
        '<p class="small muted">' + (q.b === 'f' ? L('Summarised from the full text.', '依据标准全文归纳。') : L('Summarised from the publisher’s preview pages and published guidance. Check the full text before a contract refers to it.', '依据出版方预览页及公开资料归纳，合同引用前请核对标准全文。')) + '</p></div></details>'; }).join('');

    html += '<h4>' + L('Measuring points', '测点布置') + '</h4>' + diagram(0) +
      '<div class="tblw" style="margin-top:10px"><table class="t"><thead><tr><th>KPI</th><th>' + L('Where', '位置') + '</th><th>' + L('Device', '装置') + '</th><th>' + L('Specification', '技术规范') + '</th></tr></thead><tbody>' +
      I.install.map(function (r) { return '<tr><td class="nowrap"><b>' + sub(r[0]) + '</b></td><td>' + S(r[1]) + '</td><td>' + S(r[2]) + '</td><td>' + ids(r[3]) + '</td></tr>'; }).join('') + '</tbody></table></div>';

    html += '<h4>' + L('Rules at a glance', '规则速查') + '</h4><div class="tblw"><table class="t"><thead><tr><th>KPI</th><th>' + L('Rule', '规则') + '</th><th>' + L('Strength', '约束程度') + '</th><th>' + L('Part, clause', '部分、条款') + '</th></tr></thead><tbody>' +
      I.rules.map(function (r) { return '<tr><td class="nowrap"><b>' + sub(r[0]) + '</b></td><td>' + S(r[2]) + '</td><td>' + chip(r[1] ? L('must', '必须') : L('should', '宜'), r[1] ? 'coral' : 'cyan') + '</td><td class="nowrap">30134-' + r[3] + (r[4] !== '–' ? ', ' + g.esc(r[4]) : '') + (r[5] ? '<br>' + g.esc(r[5]) : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';

    html += '<h4>' + L('What changed in the 2026 edition of Part 2 (PUE)', '第2部分（PUE）2026年版的变化') + '</h4><div class="tblw"><table class="t"><thead><tr><th>' + L('Topic', '主题') + '</th><th>2016</th><th>2026</th></tr></thead><tbody>' +
      I.changes.map(function (r) { return '<tr><td><b>' + S(r[0]) + '</b></td><td>' + S(r[1]) + '</td><td>' + S(r[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>';

    html += '<h4 id="k-kpicalc">' + L('Calculate the KPIs from meter readings', '由表计读数计算指标') + '</h4><p class="small muted">' + L('Replace these examples with readings for a common period. Enter 0 for a confirmed zero. Leave unknown readings blank. Use solar and retired certificates only when the site holds the attributes. Enter external reuse once. The calculator runs locally.', '以同一周期读数替换示例。确认零值填0，未知则留空。仅计入本站持有环境权益的光伏及已注销绿证。外送回用量仅计一次。计算在本地进行。') + '</p>' + calcHTML();

    html += '<div class="grid g2" style="margin-top:16px"><div><h4 style="margin-top:0">' + L('Reference: reporting in the European Union', '参考：欧盟报告制度') + '</h4><p class="small">' + L(I.eu.en, I.eu.zh) + ' <a href="' + I.eu.url + '" target="_blank" rel="noopener">' + g.esc(I.eu.c) + ' ↗</a></p><div class="tblw"><table class="t"><tbody>' +
      I.eu.rows.map(function (r) { return '<tr><td><b>' + S(r[0]) + '</b></td><td class="small">' + S(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div><h4 style="margin-top:0">' + L('Related documents of the same committee', '同一委员会的相关文件') + '</h4><div class="tblw"><table class="t"><tbody>' + I.related.map(function (r) { return '<tr><td class="nowrap small">' + g.esc(r.c) + '</td><td class="small">' + S(r.d) + '</td></tr>'; }).join('') + '</tbody></table></div></div></div>' +
      '<p class="small muted" style="margin-top:12px">' + L('These are summaries in our own words. The standards are sold by ISO, IEC and the national bodies, in Indonesia by BSN.', '以上内容为本站自行归纳。标准原文由ISO、IEC及各国标准机构发售，印尼为BSN。') + '</p>';
    return html;
  }

  g.DCKPI = { A: A, CATN: CATN, sub: sub, plain: plain, S: S, compute: compute, statement: statement, valText: valText, unitText: unitText, designation: designation, meters: meters, USE: USE, checks: checks, ST: ST, guarantees: guarantees, csvRows: csvRows, parts: parts,
              diagram: diagram, diagramSVG: diagramSVG, loadChart: loadChart, balance: balance, page: page, report: report, logSheet: logSheet, kb: kb, calc: calc, V0: V0 };
})(window);
