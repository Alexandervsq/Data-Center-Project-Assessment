/* Project Technology Simulation: performance KPIs to ISO/IEC 30134 (site v4.8).
 * One topic ("kpi") and one linked calculator for all five slides. The calculation is assets/js/kpi.js (DCKPI) and the facts
 * about the standards are in assets/data/kb-iso30134.js (DCISO), so the slides, the assessment and the reports agree.
 * Loaded after tc-calc.js and before the slides, because the slides copy the calculator list when they load. */
(function (g) {
  'use strict';
  var X = g.TCX, L = g.TC.lib, Q = g.DCKPI, F = L.F;
  if (!X || !Q) return;
  var CAT = [[1, ['1 | UPS output', '1 | UPS输出端']], [2, ['2 | PDU or busway output', '2 | PDU或母线输出端']], [3, ['3 | IT equipment input', '3 | IT设备输入端']]];
  function m(v) { return F(v, v > 0 && v < 100 ? 1 : 0); }

  /* the KPIs of the design with other inputs. Yearly energy and water follow the IT load by the rules of the engine. */
  function kpis(c, v) {
    var R = c.R, occ = Math.min(1, Math.max(0.1, v.occ / 100)), it = R.cap.itKW;
    return Q.compute(Object.assign({}, R, {
      p: Object.assign({}, R.p, { targetOcc: v.occ, pueCat: v.cat, gridEF: v.ef, renewable: v.ren, pvKWp: v.pv, erfPct: v.reuse, waterReuse: v.wr, ewif: v.ewif }),
      opex: Object.assign({}, R.opex, { energyMWh: it * occ * 8.76 * R.eff.pueAt(occ) }),
      me: Object.assign({}, R.me, { waterDay: it * occ * 24 * R.eff.wue / 1000 })
    }));
  }
  function rule(k) { return function (v, c) { return c.x.prop[k]; }; }
  function now(k, d) { return function (c) { var v = parseFloat(c.p[k]); return isFinite(v) ? v : d; }; }

  X.CALC.kpi = {
    i: [
      ['cat', ['PUE category', 'PUE类别'], '', 1, 3, 1, now('pueCat', 2), CAT],
      ['occ', ['Average IT load', '平均IT负载'], '%', 10, 100, 5, now('targetOcc', 90)],
      ['ef', ['Grid emissions', '电网排放因子'], 'kg CO₂e/kWh', 0.05, 1.5, 0.01, now('gridEF', 0.79)],
      ['ren', ['Renewable electricity', '可再生电力占比'], '%', 0, 100, 5, now('renewable', 0)],
      ['pv', ['On-site solar', '现场光伏'], 'kWp', 0, 50000, 100, now('pvKWp', 0)],
      ['reuse', ['Heat reused off site', '场外再利用热量'], '%', 0, 60, 1, now('erfPct', 0)],
      ['wr', ['Water reused off site', '外送回用水'], '%', 0, 95, 5, now('waterReuse', 0)],
      ['ewif', ['Water used by the power plants', '发电用水系数'], 'm³/MWh', 0, 10, 0.1, now('ewif', 0)]
    ],
    a: {
      cat: { f: rule('pueCat'), b: ['Category 2 for colocation, 3 where the operator controls the power up to the IT socket (ISO/IEC 30134-2:2026, 8.2.1)', '托管类采用类别2；运营方管理至IT插座供电时采用类别3（ISO/IEC 30134-2:2026，8.2.1）'] },
      ef: { f: rule('gridEF'), b: ['National grid factor (Bank Indonesia green guide 2026). Detailed reports use the regional factor', '全国电网因子（印尼央行2026年绿色指南）；详细报告采用区域因子'] }
    },
    b: { cat: { k: 'pueCat' }, occ: { k: 'targetOcc' }, ef: { k: 'gridEF' }, ren: { k: 'renewable' }, pv: { k: 'pvKWp' }, reuse: { k: 'erfPct' }, wr: { k: 'waterReuse' }, ewif: { k: 'ewif' } },
    f: function (v, c) {
      var k = kpis(c, v), n = k.cat, loss = k.d[n], it = F(c.R.cap.itMW, 1) + ' MW × ' + F(v.occ) + ' % × 8,760 h', r = [];
      r.push([['IT energy in a year', '全年IT电量'], loss ? [it + ' + ' + F(loss * 100, 1) + ' % lost after the meter', it + ' + 测点后损耗' + F(loss * 100, 1) + '%'] : it, F(k.eit) + ' MWh']);
      r.push([['Total energy in a year', '全年总能耗'], ['IT ' + F(k.eit) + ' + cooling ' + F(k.eCool) + ' + power losses ' + F(k.eLoss) + ' + other ' + F(k.eMisc), 'IT ' + F(k.eit) + ' + 制冷 ' + F(k.eCool) + ' + 供电损耗 ' + F(k.eLoss) + ' + 其他 ' + F(k.eMisc)], F(k.edc) + ' MWh']);
      r.push(['PUE', [F(k.edc) + ' ÷ ' + F(k.eit) + ' | IT energy read at the ' + Q.CATN[n][0], F(k.edc) + ' ÷ ' + F(k.eit) + ' | IT电量在' + Q.CATN[n][1] + '计量'], F(k.pue, 2)]);
      r.push(['CER', ['heat ' + F(k.heat) + ' ÷ cooling electricity ' + F(k.eCool), '散热量 ' + F(k.heat) + ' ÷ 制冷用电 ' + F(k.eCool)], F(k.cer, 2)]);
      r.push(['WUE₁', [F(k.water) + ' m³ in ÷ ' + F(k.eit), '进水 ' + F(k.water) + ' m³ ÷ ' + F(k.eit)], F(k.wue1, 2) + ' m³/MWh']);
      if (k.wrf > 0) r.push(['WUE₂', F(k.wue1, 2) + ' × (1 − ' + F(v.wr) + ' %)', F(k.wue2, 2) + ' m³/MWh']);
      if (k.wue3 !== null) r.push(['WUE₃', F(k.wue2, 2) + ' + PUE ' + F(k.pue, 2) + ' × ' + F(v.ewif, 1), F(k.wue3, 2) + ' m³/MWh']);
      r.push(['CUE₁', [F(k.gridMWh) + ' MWh from the grid × ' + F(k.gef, 2) + ' ÷ ' + F(k.eit), '电网电量 ' + F(k.gridMWh) + ' MWh × ' + F(k.gef, 2) + ' ÷ ' + F(k.eit)], F(k.cue1, 2) + ' kg CO₂/kWh']);
      r.push(['CUE₂', ['+ generator tests ' + m(k.genT) + ' t + refrigerant leaks ' + m(k.refT) + ' t CO₂e', '+ 发电机试验 ' + m(k.genT) + ' t + 冷媒泄漏 ' + m(k.refT) + ' t CO₂e'], F(k.cue2, 2) + ' kg CO₂e/kWh']);
      r.push(['REF', ['(solar ' + F(k.pvUsed) + ' + certificates ' + F(k.cert) + ') ÷ ' + F(k.edc), '（光伏 ' + F(k.pvUsed) + ' + 绿证 ' + F(k.cert) + '）÷ ' + F(k.edc)], F(k.ref, 2)]);
      r.push(['ERF', ['heat used outside ' + F(k.reuse) + ' ÷ ' + F(k.edc), '场外利用热量 ' + F(k.reuse) + ' ÷ ' + F(k.edc)], F(k.erf, 2)]);
      return r;
    }
  };

  /* KPI values of the design; amber rows changed with the reader's design changes */
  function valueTable(c) {
    var list = Q.statement(c.R), old = c.c0 ? Q.statement(c.c0.R) : [];
    function val(r) { return Q.valText(r) + (r.v !== null && r.unit !== '–' ? ' ' + L.e(Q.unitText(r.unit)) : ''); }
    return L.ptable(['KPI', ['What it shows', '含义'], ['Calculation', '计算'], ['Value', '数值']], list.map(function (r) {
      var o = old.filter(function (z) { return z.id === r.id; })[0], was = o && val(o) !== val(r) ? val(o) : '';
      var row = ['<b>' + Q.sub(r.sym) + '</b><br><span class="tc-src">' + L.te(['Part ' + r.part, '第' + r.part + '部分']) + '</span>', Q.S(r.name), Q.S(r.calc), val(r) + (was ? '<s class="tc-was">' + was + '</s>' : '')];
      row.upd = !!was; return row;
    }));
  }
  function meterTable(c) {
    return L.ptable([['Point', '测点'], ['Place', '位置'], ['Device', '装置'], 'KPI', ['Quantity', '数量']], Q.meters(c.R).map(function (r) {
      var row = ['<b>' + r.pt + '</b>', Q.S(r.name) + (r.use === 'it' ? ' <b>(' + L.te(['IT energy', 'IT电量']) + ')</b>' : ''), Q.S(r.dev), Q.sub(r.kpi), F(r.n)];
      row.cur = r.use === 'it'; return row;
    }));
  }

  X.TH.kpi = {
    id: 'kpi',
    title: ['Performance KPIs to ISO/IEC 30134', '性能指标（ISO/IEC 30134）'],
    body: ['ISO/IEC 30134 says how a data center measures its use of energy, water and carbon. Most of its KPIs divide two quantities that were metered over the same twelve months. The standard sets no limits, so the values to reach belong in the contract.',
      'ISO/IEC 30134规定数据中心如何计量能源、用水和碳排放。多数指标由同一12个月内计量的两个量相除得出。标准不设限值，目标值应写入合同。'],
    formula: ['PUE  = total energy ÷ IT energy\nCER  = heat removed ÷ cooling electricity\nWUE  = water ÷ IT energy\nCUE  = CO₂ from operation ÷ IT energy\nREF  = renewable energy ÷ total energy\nERF  = heat used outside ÷ total energy',
      'PUE  = 总能耗 ÷ IT能耗\nCER  = 排出热量 ÷ 制冷用电\nWUE  = 用水量 ÷ IT能耗\nCUE  = 运行CO₂排放 ÷ IT能耗\nREF  = 可再生能源 ÷ 总能耗\nERF  = 场外利用热量 ÷ 总能耗'],
    ex: function (c) {
      var k = Q.compute(c.R), n = k.cat, at = Q.CATN[n];
      return ['This design at ' + k.load + ' % IT load, with the IT energy read at the ' + at[0] + ' (category ' + n + '): PUE <b>' + F(k.pue, 2) + '</b>, CER <b>' + F(k.cer, 2) + '</b>, WUE <b>' + F(k.wue1, 2) + '</b> m³/MWh and CUE <b>' + F(k.cue1, 2) + '</b> kg CO₂/kWh. The slides show PUE ' + F(c.R.eff.pue, 2) + ', which is the value at full load, read at the IT equipment.',
        '本设计在IT负载' + k.load + '%、IT电量于' + at[1] + '计量（类别' + n + '）时：PUE <b>' + F(k.pue, 2) + '</b>，CER <b>' + F(k.cer, 2) + '</b>，WUE <b>' + F(k.wue1, 2) + '</b> m³/MWh，CUE <b>' + F(k.cue1, 2) + '</b> kg CO₂/kWh。幻灯片所示PUE ' + F(c.R.eff.pue, 2) + '为满负荷且在IT设备输入端计量的数值。'];
    },
    visual: function (c) { return '<h4 style="margin:2px 6px 6px">' + L.te(['PUE of this design at different IT loads', '本设计在不同IT负载下的PUE']) + '</h4>' + Q.loadChart(c.R, Q.compute(c.R)); },
    table: function (c) {
      var k = Q.compute(c.R);
      return '<div><h3>' + L.te(['KPIs of this design', '本设计的指标']) + '</h3>' + valueTable(c) + '</div>' +
        '<div><h3>' + L.te(['Where the meters sit', '测点位置']) + '</h3><p style="margin-bottom:12px">' + L.te(['Each letter is a group of meters. The orange one gives the IT energy.', '每个字母代表一组表计，橙色测点给出IT电量。']) + (g.DC3D && g.DC3D.kpi ? ' <button type="button" class="tc-btn" data-kpi3d>' + L.te(['Show the meters in the 3D model', '在3D模型中查看测点']) + '</button>' : '') + '</p>' +
        '<div class="tc-ill tc-kpid">' + Q.diagramSVG(k.cat) + '</div></div>' +
        '<div><h3>' + L.te(['Meters for this design', '本设计所需表计']) + '</h3>' + meterTable(c) + '</div>';
    },
    rel: function (c) {
      var id = c.card && c.card.id, r = [];
      if (id === 'DC' || id === 'CHW' || id === 'DLC') r.push(['pue', ['PUE', 'PUE']]);
      if (id === 'CHW') r.push(['wue', ['Water use', '用水']]);
      if (id === 'DC' || id === 'CHW') r.push(['instr', ['Instrumentation', '仪表计量']]);
      r.push({ eq: 'MC-06', label: ['KPI metering system: specification & TPG', '指标计量系统：规范及TPG'] });
      r.push({ go: 'know', anchor: 'k-kpi', label: ['Knowledge Base: the nine parts of the standard', '知识库：标准九个部分'] });
      return r;
    }
  };
})(window);
