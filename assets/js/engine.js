/* Data Center Project Assessment — calculation engine (v2, Indonesia)
 * Pure functions: assess(resolvedInput) -> result. No DOM access; runs in the browser and in Node.
 * The proposal layer (propose.js) fills every parameter the owner has not set manually,
 * then calls assess(). Coefficients are planning-stage rules of thumb (±25–30%).
 * Text is returned as [en, zh] pairs. Money inside the engine is USD. */
(function (g) {
  'use strict';
  var DB = g.DCDB;

  /* ----------------------------------------------------------- helpers */
  function find(arr, id) { if (!arr) return null; for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ceil(v) { return Math.ceil(v - 1e-9); }
  function pick(list, v) { for (var i = 0; i < list.length; i++) if (list[i] >= v) return list[i]; return list[list.length - 1]; }
  function num(v, d) { v = parseFloat(v); return isFinite(v) ? v : d; }
  function fmt(v, d) {
    if (v === null || v === undefined || !isFinite(v)) return '–';
    return Number(v).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  }

  /* ------------------------------------------------- model coefficients */
  /* annualised mechanical (cooling) energy per unit of IT energy, by climate class */
  var MECH = {
    DX:   { TROP: 0.60, HIGH: 0.50, TDRY: 0.58 },
    ACCH: { TROP: 0.42, HIGH: 0.32, TDRY: 0.40 },
    WCCH: { TROP: 0.30, HIGH: 0.23, TDRY: 0.28 },
    IEC:  { TROP: 0.33, HIGH: 0.20, TDRY: 0.24 }
  };
  /* liquid loops (CDU pumps + warm-water heat rejection), per unit of liquid heat */
  var LIQ = { DLC: { TROP: 0.10, HIGH: 0.07, TDRY: 0.09 }, IMM: { TROP: 0.065, HIGH: 0.05, TDRY: 0.06 } };
  /* water usage effectiveness, L per kWh IT */
  var WUE = {
    DX: { TROP: 0.05, HIGH: 0.05, TDRY: 0.05 }, ACCH: { TROP: 0.05, HIGH: 0.05, TDRY: 0.05 },
    WCCH: { TROP: 1.90, HIGH: 1.50, TDRY: 2.00 }, IEC: { TROP: 1.00, HIGH: 0.60, TDRY: 0.80 },
    LIQ: { TROP: 0.35, HIGH: 0.20, TDRY: 0.35 }
  };
  var PEAK = { TROP: 1.2, HIGH: 1.35, TDRY: 1.3 };
  var ELEC = { 1: 0.060, 2: 0.065, 3: 0.070, 4: 0.085 };
  var TIER_CAPEX = { 1: 0.62, 2: 0.78, 3: 1.0, 4: 1.28 };
  var COOL_CAPEX = { DX: 0.95, ACCH: 0.97, WCCH: 1.0, IEC: 1.03, DLC: 1.08, IMM: 1.10 };
  var ID_CAPEX = 10.5;          /* USD M per MW IT, Tier III, Greater Jakarta, 10–30 MW (shell + MEP) */
  /* sizing constants shared with the technology-card calculators (assets/js/techcard.js reads DCEngine.K) */
  var K = {
    PF: 0.95,              /* facility power factor (kVA = kW / PF) */
    TX_LOAD: 0.85,         /* transformer loading limit */
    GEN_LOAD: 0.95,        /* generator loading limit (continuous rating) */
    UPS_LOAD: 0.9,         /* UPS module loading limit */
    UPS_LOSS: 0.05,        /* UPS losses + battery recharge, share of UPS load */
    FUEL_L_KWH: 0.27,      /* diesel consumption, L per kWh generated */
    BATT_AGE: 1.25,        /* battery end-of-life / ageing factor */
    BATT_EFF: 0.95,        /* inverter / DC efficiency for battery sizing */
    BW_V: 0.4, BW_F: 0.8,  /* busway: 400 V, 80 % loading */
    CHW_DT: 8,             /* chilled-water ΔT (K) used for thermal storage */
    TES_S: 600,            /* thermal storage ride-through (s) */
    CP_W: 4186,            /* water specific heat (J/kg·K) */
    RT_KW: 3.517,          /* 1 refrigeration ton = 3.517 kW */
    REJ: 1.18,             /* heat rejected at towers per kW of chilled-water load (incl. compressor heat) */
    AGENT_KG_M3: 0.592,    /* HFC-227ea at ≈ 7.5 % design concentration, 20 °C (NFPA 2001 flooding factor) */
    ASD_M2: 1500,          /* white space per aspirating detector */
    CDU_N_PER_R: 4,        /* one standby CDU per four duty units */
    PV_YIELD: 1350,        /* rooftop solar in Indonesia, kWh per kWp and year (planning value) */
    DC_KW: 1500, CRAH_KW: 150, FANWALL_KW: 400, INROW_KW: 50, IEC_KW: 400, BESS_MWH_BOX: 5,
    MECH: MECH, LIQ: LIQ, WUE: WUE, PEAK: PEAK, ELEC: ELEC
  };
  var BESS_USD_KWH = 280;       /* installed LFP BESS incl. PCS, indicative 2026 */
  var BREAKDOWN = [
    ['EL', 'Electrical systems', '电气系统', 0.42], ['ME', 'Mechanical / cooling', '暖通/制冷', 0.20],
    ['CS', 'Civil, structural & architectural', '土建、结构与建筑', 0.18], ['FS', 'Fire protection & security', '消防与安防', 0.04],
    ['IT', 'IT infrastructure (racks, containment, cabling)', 'IT基础设施（机柜、封闭、布线）', 0.04], ['MC', 'BMS / EPMS / DCIM', 'BMS/EPMS/DCIM', 0.02],
    ['SW', 'Site works & external', '场地及室外工程', 0.04], ['SF', 'Design, PM, commissioning & fees', '设计、项目管理、调试及费用', 0.06]
  ];

  /* ------------------------------------------------- reference lookups */
  function loc(id) { return find(DB.idLocs, id) || find(DB.idLocs, 'JB-BKS'); }
  function plat(id) { return find(DB.platforms, id) || find(DB.platforms, 'GP-2U'); }
  function climAdj(tech, L) {
    var c = DB.idClimates[L.cls] || DB.idClimates.TROP;
    if (tech === 'DX' || tech === 'ACCH') return 1 + 0.02 * (L.db - c.dbRef);
    return 1 + 0.035 * (L.wb - c.wbRef);
  }
  function mechCoef(tech, L) { return (MECH[tech] || MECH.WCCH)[L.cls] * climAdj(tech, L); }
  function liqCoef(tech, L) { return (LIQ[tech] || LIQ.DLC)[L.cls] * climAdj('LIQ', L); }
  function wueCoef(tech, L) { return (WUE[tech] || WUE.WCCH)[L.cls] * (tech === 'DX' || tech === 'ACCH' ? 1 : climAdj('LIQ', L)); }

  /* ---------------------------------------------------- default input (owner-level) */
  function defaults() {
    return {
      name: 'New Data Center Project', loc: 'JB-BKS', type: 'COLO', crit: 'business', sizing: 'mw', itMW: 10, racks: 1000,
      siteArea: 0, gridMVA: 0, tariffIDR: DB.idTariffs[0].eff, fx: DB.idFx || 17900, startYear: new Date().getFullYear(), ov: {}
    };
  }

  /* ---------------------------------------------------- capacity (shared by matrix & assess) */
  function capacity(p) {
    var share = clamp(num(p.hdShare, 0), 0, 100) / 100;
    var sd = Math.max(0.5, num(p.dens, 10)), hd = share > 0 ? Math.max(sd, num(p.hdDens, 60)) : 0;
    var racks, hdR, stdR, itKW;
    if (p.sizing === 'racks') {
      racks = Math.max(1, Math.round(num(p.racks, 100)));
      hdR = Math.round(racks * share); stdR = racks - hdR; itKW = stdR * sd + hdR * hd;
    } else {
      itKW = Math.max(10, num(p.itMW, 1) * 1000);
      var avg = (1 - share) * sd + share * hd;
      racks = ceil(itKW / avg); hdR = Math.round(racks * share); stdR = racks - hdR;
    }
    return { itKW: itKW, itMW: itKW / 1000, racks: racks, stdR: stdR, hdR: hdR, sd: sd, hd: hd, avgDens: itKW / racks, maxDens: hdR > 0 ? hd : sd, share: share };
  }
  function liquidSplit(cool, cap, sp, hp, lsh) {
    var liq = 0;
    if (cool === 'DLC') liq = cap.hdR * cap.hd * (lsh > 0 ? lsh : (hp.cool === 'DLC' ? hp.liq : 0.8)) + (sp.cool === 'DLC' ? cap.stdR * cap.sd * sp.liq : 0);
    if (cool === 'IMM') liq = (cap.hdR * cap.hd + cap.stdR * cap.sd) * 0.95;
    if ((cool === 'DLC') && liq === 0) liq = cap.itKW * 0.75;
    return Math.min(liq, cap.itKW);
  }
  function airTechFor(cool, itMW, waterScarce) { return (cool === 'DLC' || cool === 'IMM') ? ((waterScarce || itMW < 5) ? 'ACCH' : 'WCCH') : cool; }
  /* equipment-based cooling energy (per design-day-average conditions) — used as a factor on the calibrated MECH coefficients,
     so the benchmark PUE stays unchanged at the default parameters while a change of chilled-water temperature, ΔT, server air ΔT
     or tower approach moves the PUE, the maximum demand and every rating that follows it */
  var COOLDEF = { chws: 14, chwDT: 8, airDT: 12, twAppr: 4 };
  function coolParams(p) {
    function v(k) { var x = num(p[k], 0); return x > 0 ? x : COOLDEF[k]; }
    return { chws: clamp(v('chws'), 6, 26), chwDT: clamp(v('chwDT'), 3, 16), airDT: clamp(v('airDT'), 6, 25), twAppr: clamp(v('twAppr'), 2, 10) };
  }
  function coolModel(tech, c, L, loadKW, airKW) {
    var wbA = L.wb - 3, dbA = L.db - 5, o = { chiller: 0, chwPump: 0, cwPump: 0, towerFan: 0, fans: 0, cop: 0, free: 0, cws: 0, tcond: 0 };
    o.fans = airKW / (1.2 * 1.006 * c.airDT) * 400 / 0.65 / 1000;            /* fan walls / CRAH: airflow × 400 Pa ÷ 0.65 */
    function tot() { o.total = o.chiller + o.chwPump + o.cwPump + o.towerFan + o.fans; return o; }
    if (tech === 'DX') { var te = 273.15 + 6, tc = 273.15 + dbA + 15; o.cop = clamp(0.33 * te / (tc - te), 2, 5); o.chiller = loadKW / o.cop; return tot(); }
    if (tech === 'IEC') { o.chiller = loadKW * 0.12 * (wbA > 22 ? 1.5 : 1); return tot(); }
    var tev = 273.15 + c.chws - 1.5;
    if (tech === 'ACCH') { o.tcond = dbA + 12; o.cop = clamp(0.38 * tev / Math.max(5, 273.15 + o.tcond - tev), 2, 7); }
    else {
      o.cws = wbA + c.twAppr; o.tcond = o.cws + 5.5 + 1.5; o.cop = clamp(0.5 * tev / Math.max(5, 273.15 + o.tcond - tev), 3, 12);
      o.free = clamp((c.chws - 1.5 - (wbA + c.twAppr + 1.5) + 4) / 8, 0, 1);       /* water-side economiser hours (σ ≈ 2 K) */
      o.cwPump = loadKW * K.REJ / (4.186 * 5.5) / 1000 * 200000 / 0.7 / 1000;
      o.towerFan = loadKW * K.REJ * 0.0095 * (4 / c.twAppr);
    }
    o.chiller = loadKW / o.cop * (1 - 0.8 * o.free);
    o.chwPump = loadKW / (4.186 * c.chwDT) / 1000 * 250000 / 0.7 / 1000;
    return tot();
  }
  function pueModel(cool, p, cap, L) {
    var sp = plat(p.stdPlat), hp = plat(p.hdPlat);
    var liquid = liquidSplit(cool, cap, sp, hp, num(p.liqSh, 0) / 100), air = cap.itKW - liquid;
    var airTech = airTechFor(cool, cap.itMW, p.waterScarce);
    var fAir = 1;
    if (air > 0) { var mA = coolModel(airTech, coolParams(p), L, air * 1.08, air).total, mD = coolModel(airTech, COOLDEF, L, air * 1.08, air).total; fAir = mD > 0 ? mA / mD : 1; }
    var mech = (air * mechCoef(airTech, L) * fAir + liquid * (cool === 'IMM' ? liqCoef('IMM', L) : (cool === 'DLC' ? liqCoef('DLC', L) : 0))) / cap.itKW;
    var elec = ELEC[clamp(Math.round(num(p.tier, 3)), 1, 4)] - (p.eco ? 0.025 : 0);
    var misc = cap.itMW >= 30 ? 0.010 : (cap.itMW >= 2 ? 0.015 : 0.02);
    /* overrides of the selected system's overheads (Project Technology Simulation) */
    if (cool === p.cooling) { if (num(p.mechOv, 0) > 0) mech = num(p.mechOv, 0); if (num(p.elecOv, 0) > 0) elec = num(p.elecOv, 0); if (num(p.miscOv, 0) > 0) misc = num(p.miscOv, 0); }
    /* evaporative make-up water scales with the cycles of concentration: CoC ÷ (CoC − 1), reference CoC 5 */
    var coc = num(p.coc, 0), cocF = coc > 1 ? (coc / (coc - 1)) / 1.25 : 1, evap = airTech === 'WCCH' || airTech === 'IEC';
    var wue = (air * wueCoef(airTech, L) * (evap ? cocF : 1) + liquid * wueCoef('LIQ', L) * cocF) / cap.itKW;
    return { liquid: liquid, air: air, airTech: airTech, mech: mech, elec: elec, misc: misc, pue: 1 + mech + elec + misc,
             puePeak: 1 + mech * (PEAK[L.cls] || 1.2) + elec + misc, wue: wue };
  }

  /* ---------------------------------------------------- cooling option evaluation */
  function coolLimit(id, cap, sp, hp) {
    /* effective rack-density limit of a cooling technology given the IT platforms */
    var anyDLC = sp.cool === 'DLC' || (cap.hdR > 0 && hp.cool === 'DLC');
    if (id === 'DLC' || id === 'IMM') return anyDLC ? 1000 : 0;
    var needsLiquid = cap.hdR > 0 && hp.cool === 'DLC';
    if (needsLiquid) return 0;
    var c = find(DB.cooling, id);
    if ((id === 'WCCH' || id === 'ACCH') && cap.hdR > 0 && hp.cool === 'RDHX') return Math.max(c.maxDens, 75);
    return c.maxDens;
  }
  function coolingMatrix(p) {
    var L = loc(p.loc), cap = capacity(p), fx = num(p.fx, 17900), tariff = num(p.tariffIDR, DB.idTariffs[0].eff) / fx;
    var sp0 = plat(p.stdPlat), hp0 = plat(p.hdPlat);
    return DB.cooling.map(function (c) {
      var m = pueModel(c.id, p, cap, L);
      var lim = coolLimit(c.id, cap, sp0, hp0);
      var feasible = cap.maxDens <= lim;
      var energyCost = cap.itKW * 0.85 * 8760 * m.pue * tariff;
      var unitInfo = null;
      if (c.id === 'DX') { var u = (cap.itKW * 1.07) <= 500 ? 50 : 100; unitInfo = { n: ceil(cap.itKW * 1.07 / u), size: u, en: 'DX CRAC units', zh: '直膨精密空调' }; }
      else if (c.id === 'IEC') unitInfo = { n: ceil(cap.itKW * 1.07 / 400), size: 400, en: 'IEC modules', zh: '间接蒸发模块' };
      else if (c.id === 'DLC' || c.id === 'IMM') unitInfo = { n: ceil(Math.max(m.liquid, 1) / (m.liquid >= 3000 ? 1500 : 800)), size: m.liquid >= 3000 ? 1500 : 800, en: 'CDUs', zh: 'CDU' };
      else { var tu = cap.itMW >= 2 ? 400 : 150; unitInfo = { n: ceil(m.air / tu), size: tu, en: tu === 400 ? 'Fan walls' : 'CRAH units', zh: tu === 400 ? '风墙' : '冷冻水精密空调' }; }
      return { id: c.id, en: c.en, zh: c.zh, feasible: feasible, limit: lim, maxDens: c.maxDens, pue: m.pue, wue: m.wue, mech: m.mech, airTech: m.airTech,
               energyCost: energyCost, water: cap.itKW * 0.85 * 24 * m.wue / 1000, capexF: COOL_CAPEX[c.id], units: unitInfo, maxMW: c.maxMW };
    });
  }

  function redundancy(tier, n, kind) {
    if (n <= 0 || tier === 1) return 0;
    if (tier === 4) { if (kind === 'ups' || kind === 'tx' || kind === 'gen') return n; return Math.max(2, ceil(n / 3)); }
    if (kind === 'tx' && tier === 2) return 0;
    if (kind === 'term') return Math.max(1, ceil(n * 0.2));
    if (kind === 'gen' || kind === 'ups') return Math.max(1, ceil(n / 8));
    return Math.max(1, ceil(n / 6));
  }
  /* redundancy notation (Uptime Institute / IEC practice): N, N+1, N+2, 2N, 2N+1, 2(N+1); larger systems are split into blocks with one reserve unit each,
     written "5 × (N+1)" (five blocks, each N+1); terminal units as a percentage (N+20 %). The HV side follows PLN's N-1 planning criterion (RUPTL). */
  /* feasible MV/LV transformer blocks (data halls / LV rooms are built as identical blocks): N1 — uniform blocks of N duty units + 1 reserve (catcher bus with a tie
     to each MSB of the block), N = 2 … 6 chosen for the fewest units (ties: larger N, fewer catcher buses); DR — distributed redundant 3N/2 in groups of three
     (any two carry the group load); 2N — A / B pairs; below Tier III no reserve. Returns duty n, reserve r, total t, blocks b, units per block per and the label. */
  function txBlocks(n, arch, tier) {
    if (n <= 0) return { n: 0, r: 0, t: 0, b: 0, per: 0, lab: 'N' };
    if (arch === '2N') return { n: n, r: n, t: 2 * n, b: n, per: 2, lab: '2N' };
    if (arch === 'DR') { var g3 = ceil(n / 2); return { n: n, r: g3 * 3 - n, t: g3 * 3, b: g3, per: 3, lab: '3N/2' }; }
    if (tier < 3) return { n: n, r: 0, t: n, b: 1, per: n, lab: 'N' };
    if (n === 1) return { n: 1, r: 1, t: 2, b: 1, per: 2, lab: 'N+1' };
    var best = null;
    for (var N = Math.min(6, n); N >= 2; N--) { var B = ceil(n / N), t = B * (N + 1); if (!best || t < best.t) best = { N: N, B: B, t: t }; }
    return { n: n, r: best.t - n, t: best.t, b: best.B, per: best.N + 1, lab: best.B > 1 ? best.B + ' × (' + best.N + '+1)' : 'N+1' };
  }
  /* N+1 blocks sized for whole GPU scalable units (vendor reference architectures, e.g. NVIDIA DGX SuperPOD: 8 NVL72 racks per SU): each block carries k SUs, so no
     SU is split between two blocks (one fault and maintenance domain per block). lvKVA = LV load, aiF = GPU share of the IT load, S = SUs needed (may be fractional),
     sz × ld = usable kVA per duty unit. The non-GPU load is shared by all blocks. Blocks stay uniform (N = 2 … 6 duty + 1 reserve); returns the txBlocks result with su = k. */
  function suBlocks(lvKVA, aiF, S, sz, ld) {
    if (!(S > 0) || !(sz > 0) || !(ld > 0)) return null;
    var nReq = ceil(lvKVA / (sz * ld)), perSU = lvKVA * aiF / S, non = lvKVA * (1 - aiF), best = null;
    for (var k = 1; k <= ceil(S); k++) {
      var B = ceil(S / k), N = ceil((k * perSU + non / B) / (sz * ld));
      if (N < 2 || N > 6) continue;
      var t = B * (N + 1); if (!best || t < best.t || (t === best.t && k > best.k)) best = { k: k, B: B, N: N, t: t };
    }
    if (!best) return null;
    return { n: nReq, r: best.t - nReq, t: best.t, b: best.B, per: best.N + 1, su: best.k, lab: best.B > 1 ? best.B + ' × (' + best.N + '+1)' : 'N+1' };
  }
  function redLabel(n, r, kind) {
    if (!r) return 'N';
    if (kind === 'term' && r > 2 && r < n) return 'N+' + Math.round(r / n * 100) + ' %';
    if (r === n) return '2N'; if (r === n + 1) return '2N+1'; if (r === n + 2) return '2(N+1)';
    if (r === 1) return 'N+1';
    return kind === 'block' || r > 2 ? r + ' × (N+1)' : 'N+2';   /* block systems: a reserve backs only its own block */
  }

  /* ---------------------------------------------------- PLN connection solution
     Voltage levels (IEC 60038 / SPLN 1) with the GIS rated voltage (IEC 62271-1/-203), planning capacity of one circuit,
     practical demand range of a dedicated connection and typical short-time withstand current.
     220 / 230 kV is not a PLN voltage — it is listed as the international equivalent (Vietnam 220 kV; Philippines,
     Thailand, Singapore 230 kV). */
  var KV = [
    { kv: 20, ur: 24, cap: 10, lo: 0, hi: 30, ik: 25, cls: 'TM', en: '20 kV (PLN TM)', zh: '20 kV（PLN中压）' },
    { kv: 70, ur: 72.5, cap: 60, lo: 10, hi: 60, ik: 31.5, cls: 'TT', en: '70 kV (PLN TT)', zh: '70 kV（PLN高压）' },
    { kv: 150, ur: 170, cap: 200, lo: 30, hi: 300, ik: 40, cls: 'TT', en: '150 kV (PLN TT)', zh: '150 kV（PLN高压）' },
    { kv: 230, ur: 245, cap: 400, lo: 100, hi: 600, ik: 50, cls: 'TT', intl: true, en: '220 / 230 kV (international | private grids)', zh: '220/230 kV（国际·私营电网）' },
    { kv: 275, ur: 300, cap: 600, lo: 200, hi: 900, ik: 40, cls: 'TET', en: '275 kV (PLN TET)', zh: '275 kV（PLN超高压）' },
    { kv: 500, ur: 550, cap: 1800, lo: 500, hi: 3000, ik: 50, cls: 'TET', en: '500 kV (PLN TET)', zh: '500 kV（PLN超高压）' }
  ];
  /* transmission voltages by PLN system (planning view — confirm with PLN / RUPTL): 1 in service, 2 limited or legacy, 3 planned,
     4 private (non-PLN) grid — e.g. the 230 kV grid of PT Batamindo Investment Cakrawala in Batam (grid impact study Jan 2026, Stage-1 COD 2027) */
  var KV_GRID = { JAMALI: { 20: 1, 70: 2, 150: 1, 500: 1 }, SUM: { 20: 1, 70: 2, 150: 1, 275: 1, 500: 3 }, BTM: { 20: 1, 150: 1, 230: 4 },
                  KAL: { 20: 1, 70: 2, 150: 1, 275: 2 }, SULSEL: { 20: 1, 70: 2, 150: 1, 275: 1 }, SULUT: { 20: 1, 70: 1, 150: 1 },
                  NUSA: { 20: 1, 70: 2, 150: 2 }, MAL: { 20: 1, 70: 2, 150: 2 } };
  function kvLevel(kv) { for (var i = 0; i < KV.length; i++) if (KV[i].kv === kv) return KV[i]; return KV[2]; }
  function kvRule(mva, gid) {
    var av = KV_GRID[gid] || KV_GRID.JAMALI;
    if (mva <= 30) return 20;
    if (mva <= 300) return 150;
    if (av[500] === 1) return 500;
    if (av[275] && mva <= 900) return 275;
    return av[500] ? 500 : (av[275] ? 275 : 150);
  }
  function kvName(kv) { return kv === 230 ? '220/230 kV' : kv + ' kV'; }
  /* assessment of a voltage level for the demand and the PLN system: std = standard, opt = possible / strategic (with conditions), no = not practical */
  function connAssess(kv, mva, gid, av, hi) {
    var V = kvLevel(kv), a = av[kv] || 0, circ = Math.max(hi ? 2 : 1, ceil(mva / V.cap) + (hi ? 1 : 0));
    function T(c, en, zh) { return { c: c, en: en, zh: zh }; }
    if (kv === 230 && a === 4) return T('opt', 'Private 230 kV grid of PT Batamindo Investment Cakrawala (BIC), Batam: Setokok CFPP 3 × 350 MW, Batamindo and Setokok industrial-park substations with breaker-and-a-half GIS (4,000 A, 50 kA 3 s) and 230/20 kV transformers of 120–220 MVA (grid impact study Jan 2026, Stage-1 COD 2027). Supply, tariff and reliability are agreed with BIC, not PLN; on this isolated 3 × 350 MW system a unit trip needs load shedding.', '巴淡PT Batamindo Investment Cakrawala（BIC）私营230 kV电网：Setokok燃煤电厂3×350 MW，Batamindo及Setokok工业园变电站采用一个半断路器GIS（4,000 A，50 kA 3 s）及120–220 MVA 230/20 kV主变（2026年1月电网影响研究，一期2027年投运）。供电、电价及可靠性与BIC而非PLN约定；该3×350 MW孤立电网在机组跳闸时需切负荷。');
    if (V.intl) return T('no', '220/230 kV is not a PLN voltage (PLN: 70, 150, 275, 500 kV); it is the level of neighbouring grids (Vietnam 220 kV; Philippines, Thailand, Singapore 230 kV) and of private industrial-park grids in Indonesia (e.g. BIC 230 kV, Batam) — on the PLN grid use 150, 275 or 500 kV.', '220/230 kV为国际电压等级（越南220 kV；菲律宾、泰国、新加坡230 kV），非PLN电压——在印尼采用150、275或500 kV。');
    if (!a) return T('no', kvName(kv) + ' is not available in this PLN system.', '本PLN电网无' + kvName(kv) + '电压等级。');
    var pl = a === 3 ? [' Planned in RUPTL — confirm the in-service date with PLN.', '该电压在RUPTL中为规划——须与PLN确认投运时间。'] : (a === 2 ? [' Limited / legacy network — confirm the nearest substation and spare capacity.', '有限/存量网络——须确认最近变电站及可用容量。'] : ['', '']);
    if (kv === 20) return mva <= 30 ? T('std', 'Standard up to 30 MVA (PLN TM, B-3 / I-3 tariff): ' + circ + ' dedicated 20 kV express feeders from PLN substations. A 20 kV distribution supply sees more outages and voltage dips than a 150 kV bay, so the generators start more often.', '30 MVA以内的标准方案（PLN中压，B-3/I-3电价）：由PLN变电站引出' + circ + '路20 kV专用馈线。20 kV配网的停电和电压暂降多于150 kV间隔，发电机启动更频繁。')
      : T('no', 'Above the 30 MVA PLN TM limit — ' + circ + ' feeders would be needed; connect at 150 kV.', '超过PLN中压30 MVA限值——需' + circ + '路馈线；应接入150 kV。');
    if (kv === 70) return mva <= 60 ? T('opt', 'Possible where a 70 kV network exists; PLN is not expanding 70 kV.' + pl[0], '如有70 kV网络可采用；PLN不再扩建70 kV。' + pl[1]) : T('no', 'Above the practical 70 kV range (≤ 60 MVA).', '超出70 kV适用范围（≤60 MVA）。');
    if (kv === 150) {
      if (mva < 30) return T('opt', 'Strategic option below 30 MVA, used by data-center campuses (e.g. STT GDC Jakarta: dedicated 150 kV substation from an 18 MW first building; Microsoft JKT02: 42 MVA at 150 kV): a 150 kV bay is more reliable than 20 kV feeders, leaves room for later phases and gives the I-4 TT tariff once ≥ 30,000 kVA is contracted (the minimum-bill rule is not binding at data-center load factors). Cost: GIS substation, ≈ 24 months of PLN works, ≈ 4,000 m² of land.', '30 MVA以下的战略方案，数据中心园区常用（如STT GDC雅加达园区：首栋18 MW即自建150 kV变电站；微软JKT02：150 kV、42 MVA）：150 kV间隔比20 kV馈线更可靠，便于后续分期，签约≥30,000 kVA即可适用I-4高压电价（数据中心负荷率高，最低电费规则不起作用）。代价：GIS变电站、PLN工程约24个月、用地约4,000 m²。');
      if (mva <= 300) return T('std', 'Standard 30–300 MVA: dedicated GIS substation with 150/20 kV transformers, PLN I-4 TT tariff.' + pl[0], '30–300 MVA的标准方案：自建GIS变电站及150/20 kV主变，PLN I-4高压电价。' + pl[1]);
      return T('opt', 'Above ≈ 300 MVA one 150 kV connection needs ' + circ + ' circuits — split the campus into several 150 kV substations fed from different PLN substations, or connect at EHV where available.' + pl[0], '约300 MVA以上单一150 kV接入需' + circ + '回线路——将园区拆分为由不同PLN变电站供电的多座150 kV变电站，或在具备条件时接入超高压。' + pl[1]);
    }
    if (kv === 275) return mva < 200 ? T('opt', 'Large for less than ≈ 200 MVA — only where PLN directs the connection to a 275 kV substation.' + pl[0], '约200 MVA以下偏大——仅在PLN指定接入275 kV变电站时采用。' + pl[1])
      : (mva <= 900 ? T(a === 1 ? 'std' : 'opt', 'Standard 200–900 MVA in Sumatra, Kalimantan and Sulawesi: GIS with 275/150 kV interbus transformers and a 150 kV campus network.' + pl[0], '苏门答腊、加里曼丹、苏拉威西200–900 MVA的标准方案：GIS及275/150 kV联络变压器，园区150 kV网络。' + pl[1])
        : T('opt', 'Above ≈ 900 MVA: several 275 kV connections, or 500 kV where available.' + pl[0], '约900 MVA以上：多回275 kV接入，或在具备条件时接入500 kV。' + pl[1]));
    return mva < 300 ? T('no', 'A 500 kV GITET is not justified below ≈ 300 MVA — PLN supplies such loads at 150 kV.', '约300 MVA以下不宜建500 kV超高压变电站——PLN以150 kV供电。')
      : T(a === 1 ? 'std' : 'opt', 'Standard from ≈ 300 MVA where a 500 kV line or GITET is near: 500 kV GIS (breaker-and-a-half) with 500/150 kV interbus transformers and a 150 kV campus network; the alternative is several 150 kV connections from different PLN substations.' + pl[0], '约300 MVA起、附近有500 kV线路或超高压变电站时的标准方案：500 kV GIS（一个半断路器）、500/150 kV联络变压器及园区150 kV网络；替代方案为由不同PLN变电站引出的多回150 kV接入。' + pl[1]);
  }
  /* HV/MV transformer ratings: PLN standard 30 / 60 MVA (SPLN T3.007-2:2016); customer substations up to ≈ 250 MVA — data centers CGK-01/02 at Deltamas
     3 × 150 MVA 150/20 kV (grid impact study Aug 2026), BIC Batam 2 × 120 and 4 × 220 MVA 230/20 kV (Jan 2026). Impedance ≥ IEC 60076-5 minimum and, for large
     units, high enough to keep the 20 kV fault level within the switchgear rating: 120 MVA 14.5 %, 150 MVA 20–24 %, 220 MVA 19.8 % in those projects.
     Two-winding units; above ≈ 100 MVA the 20 kV side feeds a board in two sections (each ≤ 2,500 A). */
  var HT_STD = [20, 30, 45, 60, 80, 100, 120, 150, 200, 250, 265];
  /* design impedance of one project = max(typical value for the rating — SPLN 30 MVA 10 %, 60 MVA 12.5 %, IEC 60076-5 minimum 12.5 % above 63 MVA —,
     impedance that keeps the 20 kV fault level ≤ 90 % of the 20 kV switchgear rating with the actual upstream short-circuit power);
     25 kA boards (PLN standard) first, 31.5 / 40 kA boards when 25 kA would need more than ≈ 24 % */
  function htUk(sz, sscUp) {
    var base = sz <= 40 ? 10 : (sz <= 63 ? 12.5 : (sz <= 100 ? 12.5 : 13)), up = sscUp > 0 ? sz / sscUp : 0, uk = base;
    for (var i = 0, RT = sz >= 100 ? [31.5, 40] : [25, 31.5, 40]; i < RT.length; i++) { var req = (sz * 1.05 / (0.8 * RT[i] * 1.732 * 20) - up) * 100; if (req <= 24) { uk = Math.max(base, Math.ceil(req * 2) / 2); break; } }
    return uk;
  }
  /* planning fault level at the connection point (network short-circuit power for power-quality and voltage-step checks); PLN gives the actual value on request (Grid Code CCA1 2) */
  /* three-phase planning values; single-phase faults near solidly earthed substations are ≈ 1.3–1.4 × higher (Deltamas data center 150 kV: 26.5 kA three-phase, 34.1 kA single-phase) */
  function pccIkRule(kv, gid) { return kv === 500 ? 40 : (kv === 275 ? 20 : (kv === 230 ? (gid === 'BTM' ? 12 : 25) : (kv === 150 ? (gid === 'JAMALI' ? 25 : 15) : 10))); }
  function connection(mva, p, L) {
    var gid = L.grid, av = KV_GRID[gid] || {}, rule = kvRule(mva, gid);
    var kv = [20, 70, 150, 230, 275, 500].indexOf(Math.round(num(p.hvKV, 0))) >= 0 ? Math.round(num(p.hvKV, 0)) : rule, V = kvLevel(kv), hi = p.tier >= 3;
    var duty = Math.max(1, ceil(mva / V.cap)), circ = hi ? Math.max(2, duty + 1) : duty;
    var scheme = kv === 20 ? (hi ? ['Single busbar in two sections with bus coupler (two incomers)', '单母线分段+母联（双进线）'] : ['Single busbar', '单母线'])
      : kv <= 150 ? (hi ? ['Double busbar with bus coupler', '双母线+母联'] : ['Single busbar with bus section', '单母线分段'])
      : kv === 500 ? ['Breaker-and-a-half (PLN 500 kV practice)', '一个半断路器接线（PLN 500 kV惯例）'] : (hi ? ['Breaker-and-a-half or double busbar', '一个半断路器或双母线'] : ['Double busbar', '双母线']);
    /* equipment short-time rating (PLN practice) vs the network fault level at the connection point */
    /* switchgear short-time rating ≥ 1.25 × the larger of the three- and single-phase planning fault levels (growth over the asset life) and not below the
       PLN minimum of the level (150 / 275 kV 40 kA, 230 / 500 kV 50 kA); single-phase ≈ 1.3 × three-phase at ≤ 230 kV near solidly earthed transformers
       (Deltamas data center 150 kV: 26.5 / 34.1 kA), ≈ 1.1 × at 275 / 500 kV — e.g. Java–Bali 150 kV → 50 kA as installed at Deltamas, 500 kV → 63 kA */
    var pccRule = pccIkRule(kv, gid), pccIk = num(p.ikPCC, 0) > 0 ? num(p.ikPCC, 0) : pccRule, ssc = 1.732 * kv * pccIk, pccIk1 = Math.round(pccIk * (kv >= 275 ? 11 : 13)) / 10;
    var ik = Math.max(V.ik, pick([25, 31.5, 40, 50, 63, 80], 1.25 * Math.max(pccIk, pccIk1)));
    var sscMax = 1.732 * kv * ik;
    var I = mva * 1000 / (1.732 * kv), busMin = kv === 20 ? 630 : (kv <= 150 ? 2000 : (kv === 500 ? 4000 : 3150));
    var busA = Math.max(busMin, pick([630, 1250, 2000, 2500, 3150, 4000, 5000], I * 1.2));
    /* HV / EHV transformers: PLN N-1 criterion (one unit out) at Tier II–IV, then the RUPTL loading check below adds units — e.g. Deltamas data centers 3 × 150 MVA,
       each 50 % of the load; Uptime Tiers count the generators, not the utility, so the HV/MV units follow PLN's N-1 rather than 2N */
    function red(n) { return p.tier >= 2 ? 1 : 0; }
    var ibt = null, ht = null, ssc150 = sscMax;
    if (kv === 275 || kv === 500) {
      var im = kv === 500 ? 500 : 250, iN = ceil(mva / im); ibt = { mva: im, n: iN, r: red(iN), ratio: kv + '/150 kV', uk: 14 }; ibt.total = ibt.n + ibt.r;
      ssc150 = 1 / (1 / sscMax + (ibt.uk / 100) / (ibt.total * ibt.mva));
    }
    if (kv > 20) {
      var lowHV = ibt ? 150 : kv;
      var htRule = lowHV === 70 ? (mva <= 20 ? 20 : 30) : (lowHV === 230 ? (mva <= 150 ? 60 : 100) : (mva <= 25 ? 30 : (mva <= 150 ? 60 : (mva <= 400 ? 100 : (mva <= 800 ? 150 : 265)))));
      /* 20 kV sections: each section's incomer and busbar ≤ 3,150 A (reference SLD: 265 MVA units → three 3,150 A sections); above 150 MVA two LV windings
         (reference: 265 / 180 / 85 MVA, 150/20/20 kV, YNd11-d11, Ud 21 % / 10.5 %) — each winding has its own earthing transformer and resistor,
         the impedance is taken HV–LV on the winding (half-rating) base and the 20 kV fault level is that of one winding */
      var hm = num(p.htMVA, 0) > 0 ? num(p.htMVA, 0) : htRule, hN = ceil(mva / hm), split = hm > 150, iLV = hm * 1000 / (1.732 * 20);
      var sec = Math.max(split ? 2 : 1, ceil(iLV / 3150 - 0.05)), h1s = ceil(sec / 2), w1 = split ? Math.min(hm, ceil(hm * h1s / sec / 5) * 5) : hm, w2 = split ? hm - w1 : 0, ukB = w1;   /* reference 265 MVA: LV1 180 MVA (two sections), LV2 85 MVA (one section) */
      ht = { mva: hm, rule: htRule, n: hN, r: red(hN), ratio: lowHV + (split ? '/20/20 kV' : '/20 kV'), hv: lowHV, uk: num(p.htUk, 0) > 0 ? clamp(num(p.htUk, 0), 4, 30) : htUk(ukB, ssc150), ukRule: htUk(ukB, ssc150),
             sec: sec, split: split, wind: split ? 2 : 1, w1: w1, w2: w2, vg: split ? 'YNd11-d11' : 'YNd11', onan: Math.round(hm * 0.7), over: hm > 300 };
      if (split) ht.uk2 = Math.max(6, Math.round(ht.uk * w2 / w1 * 2) / 2);   /* same fault level on every section: uk in proportion to the winding rating */
      /* RUPTL 2025–2034 loading criteria: normal ≤ 80 %, any one unit out ≤ 100 % (N-1) — add units until both hold */
      while (p.tier >= 3 && (mva / ((hN + ht.r) * hm) > 0.8 || (hN + ht.r > 1 && mva / ((hN + ht.r - 1) * hm) > 1))) ht.r++;
      ht.total = ht.n + ht.r; ht.lab = ht.r ? 'N-1' : 'N'; ht.load = mva / (ht.total * hm) * 100; ht.loadOut = ht.total > 1 ? mva / ((ht.total - 1) * hm) * 100 : null;
    }
    /* 150 kV link: the EHV substation (GITET) is a separate site whose own 150 kV GIS (interbus transformer incomers, cable feeders) feeds the data-center
       substation over two separate cable routes, one energised and one standby, each carrying the whole demand (reference: each route 2 circuits of 525 MVA
       with 2 × Cu 2,000 mm² per phase); every cable circuit has a feeder bay at the GITET and an incoming bay at the campus GIS */
    var ugc = null; if (ibt) { var i150 = mva * 1000 / (1.732 * 150), cpr = Math.max(1, ceil(i150 / 2300)); ugc = { i: i150, routes: 2, circ: cpr, n: 2 * cpr, perPhase: 2, mm2: 2000, mvaC: mva / cpr }; }
    var n150 = kv > 20 ? (ibt ? ugc.n : circ) + (ht ? ht.total : 0) : 0, sect = kv > 20 && hi && (kv <= 150 || !!ibt) && n150 >= 8;
    if (sect && kv <= 150) scheme = ['Double busbar, sectionalised (2 couplers + 2 bus sections, normally open)', '双母线分段（2台母联+2台分段，常开）'];
    /* 20 kV sections: per HV/MV transformer one section per ≤ 3,150 A (two LV windings above 150 MVA); a 20 kV PLN supply with two incomers (Tier III+) has
       two sections with a bus section, each sized for the whole load; the fault level of the whole transformer winding (+5 % motor / UPS contribution) applies */
    var sb = ht ? ht.mva / ht.sec : mva, boards = ht ? ht.total * ht.sec : (hi ? 2 : 1), mvI = sb * 1000 / (1.732 * 20);
    var sw = ht ? ht.w1 : 0, ik20 = ht ? sw / ((sw / ssc150 + ht.uk / 100) * 1.732 * 20) * 1.05 : 0;
    var mv = { kv: 20, ur: 24, i: mvI, busA: pick([630, 1250, 2000, 2500, 3150, 4000], Math.max(630, mvI * 1.05)), ik: ht ? Math.max(25, pick([25, 31.5, 40, 50], ik20 * 1.25)) : (mva > 10 ? 25 : 20), ikCalc: ik20, boards: boards, ssc150: ssc150, sb: sb };
    mv.gis = mv.busA > 2500;
    var fit = mva > V.hi ? 'over' : (mva < V.lo ? 'under' : 'ok'), asm = connAssess(kv, mva, gid, av, hi);
    var opts = KV.map(function (o) {
      return { kv: o.kv, ur: o.ur, en: o.en, zh: o.zh, lo: o.lo, hi: o.hi, cap: o.cap, intl: !!o.intl, avail: av[o.kv] || 0, fit: mva > o.hi ? 'over' : (mva < o.lo ? 'under' : 'ok'),
               asm: connAssess(o.kv, mva, gid, av, hi), circ: hi ? Math.max(2, ceil(mva / o.cap) + 1) : ceil(mva / o.cap), rule: o.kv === rule, sel: o.kv === kv };
    });
    var lead = kv >= 275 || kv === 230 ? 36 : (kv >= 70 ? 24 : (mva > 2 ? 12 : 6));
    /* bay ratings (IEC 62271-1 preferred currents) and CT primaries (IEC 61869-2), sized as in the reference SLDs: line bays for the N-1 current
       (reference 150 kV: 5,000 A lines, CT 4000/1 A 5P40 / 5P40 / 0.2S), transformer bays ≥ 1.2 × rated current (3,150 A, CT 2000/1 A),
       EHV breaker-and-a-half 4,000 A, 50 kA 1 s with 5-core CTs (TPX / TPY protection, 0.2S metering) */
    var IR = kv === 20 ? [630, 1250, 2000, 2500, 3150, 4000] : [1250, 2000, 2500, 3150, 4000, 5000], CTP = [400, 600, 800, 1000, 1200, 1600, 2000, 2500, 3000, 4000, 5000];
    var iLine = mva * 1000 / (1.732 * kv * Math.max(1, circ - (hi && circ > 1 ? 1 : 0))), lineA = Math.max(busMin, pick(IR, 1.2 * iLine));
    var txMVA = ibt ? ibt.mva : (ht ? ht.mva : 0), iTx = txMVA * 1000 / (1.732 * kv), txBayA = kv > 20 ? Math.max(kv <= 150 ? 2000 : 3150, pick(IR, 1.2 * iTx)) : 0;
    var ehv = kv >= 275, ctCls = ehv ? 'TPY / TPX / 0.2S' : (kv > 20 ? '5P20 / 5P20 / 0.5 / 0.2S' : '5P20 / 0.5 / 0.2S');
    var bays = { lineA: lineA, lineCT: pick(CTP, iLine * 1.1) + '/1 A', txA: txBayA, txCT: kv > 20 ? pick(CTP, iTx * 1.2) + '/1 A' : '', coupA: busA, ctCls: ctCls,
                 lineBays: kv > 230 ? 2 * circ : circ, diam: kv === 500 || (kv === 275 && hi) ? Math.ceil(((kv > 230 ? 2 * circ : circ) + (ibt ? ibt.total : 0)) / 2) : 0, iLine: iLine };
    if (bays.diam && (bays.lineBays + (ibt ? ibt.total : 0)) % 2) bays.spareBays = 1;
    /* dedicated HV cable per circuit, indicative (IEC 60287 study in detailed design): Cu 1,000 mm² ≈ 787 A, Cu 2,000 mm² ≈ 1,150 A per cable (direct buried, one circuit) */
    var hvCable = kv > 20 && kv <= 230 ? (iLine <= 787 ? '1 × Cu 1,000 mm²' : (iLine <= 1150 ? '1 × Cu 2,000 mm²' : Math.ceil(iLine / 1150) + ' × Cu 2,000 mm² per phase')) : (kv > 230 ? 'overhead line, Π connection' : '');
    var cost = kv === 20 ? Math.max(0.3e6, 0.05e6 * mva) : (kv === 70 ? 3e6 + 0.09e6 * mva : (kv === 150 ? Math.max(6e6, 0.12e6 * mva) : (kv === 500 ? 35e6 + 0.07e6 * mva : 15e6 + 0.08e6 * mva)));
    var volt = kv === 20 ? (mva <= 2 ? ['LV/MV service (≤ 20 kV, PLN TM)', '低压/中压供电（≤20 kV，PLN中压）'] : ['MV 20 kV (PLN TM), ' + circ + ' dedicated feeders', '中压20 kV（PLN中压），' + circ + '路专用馈线'])
      : kv === 70 ? ['HV 70 kV (PLN TT) with on-site GIS substation', '高压70 kV（PLN高压），自建GIS变电站']
      : kv === 150 ? ['HV 150 kV (PLN TT) with on-site GIS substation', '高压150 kV（PLN高压），自建GIS变电站']
      : kv === 230 ? (av[230] === 4 ? ['230 kV private grid (BIC, Batam) with on-site GIS substation — not PLN', '230 kV私营电网（BIC，巴淡），自建GIS变电站——非PLN'] : ['220/230 kV GIS substation (international practice, not a PLN voltage)', '220/230 kV GIS变电站（国际做法，非PLN电压等级）'])
      : ['EHV ' + kv + ' kV (PLN TET) GIS substation with ' + kv + '/150 kV transformers', '超高压' + kv + ' kV（PLN超高压）GIS变电站，配' + kv + '/150 kV变压器'];
    return { kv: kv, rule: rule, name: kvName(kv), gisName: kvName(kv) + ' GIS (Ur ' + V.ur + ' kV)', ur: V.ur, cls: V.cls, intl: !!V.intl, lo: V.lo, hi: V.hi, capC: V.cap, gis: kv >= 70, duty: duty, circ: circ, scheme: scheme, bays: bays, hvCable: hvCable, sect: sect, ugc: ugc, ik: ik, busA: busA,
             pccIk: pccIk, pccIk1: pccIk1, pccRule: pccRule, ssc: ssc, ibt: ibt, ht: ht, mv: mv, fit: fit, asm: asm, avail: av[kv] || 0, opts: opts, lead: lead, cost: cost, volt: volt };
  }

  /* PLN grid impact (Grid Code Permen ESDM 20/2020, Lampiran I Jawa-Madura-Bali: CC 3 performance, CC 5.1 connection studies, Appendix 1) */
  /* Grid Code Table 5 (JAMALI): Vn ≤ 66 kV and 66 < Vn ≤ 150 kV as listed; Vn ≥ 150 kV defines only Isc/IL < 20 (2.5 %) and 20–50 (4.0 %) —
     above 50 the stricter IEEE 519-2022 value for > 161 kV (3.75 %) is used */
  var TDD_TBL = { lo: [5, 8, 12, 15, 20], mid: [2.5, 4, 6, 7.5, 10], hi: [2.5, 4, 3.75, 3.75, 3.75] };
  /* PLN's 70 kV system is the Grid Code "66 kV" level (Table 3: maximum 72.5 kV) — Table 4 3.0 / 5.0 % and the Vn ≤ 66 kV TDD row apply;
     230 kV exists only in private grids (BIC Batam), where IEEE 519-2022 > 161 kV applies (1.0 / 1.5 %; TDD 1.5 | 2.5 | 3.75 % for Isc/IL < 25 | 25–50 | ≥ 50) */
  var THDV_LIM = { 20: [3, 5], 70: [3, 5], 150: [1.5, 2.5], 230: [1, 1.5], 275: [1, 1.5], 500: [1, 1.5] };
  function tddLimitOf(kv, scr) {
    if (kv === 230) return scr < 25 ? 1.5 : (scr < 50 ? 2.5 : 3.75);
    var row = scr < 20 ? 0 : (scr < 50 ? 1 : (scr < 100 ? 2 : (scr <= 1000 ? 3 : 4)));
    return (kv <= 70 ? TDD_TBL.lo : (kv <= 150 ? TDD_TBL.mid : TDD_TBL.hi))[row];
  }
  /* dominant harmonic orders of a front end: 6-pulse and active front ends 5th–7th (h ≈ 6), 12- / 18-pulse 11th–13th / 17th–19th (h ≈ 12) — Vh ≈ Ih × h × S / Ssc */
  function hEff(t) { return t >= 8 && t <= 20 ? 12 : 6; }
  /* XLPE single-core HV cable capacitance (µF/km): 150 kV Cu 1,000 mm² 0.231 (Deltamas data-center study, 6.31 A/km); other levels typical */
  var CABLE_C = { 70: 0.21, 150: 0.231, 230: 0.2, 275: 0.19, 500: 0.18 };
  var CLEAR_MS = { 500: 90, 275: 100, 230: 100, 150: 120, 70: 150 };
  var VRANGE = { 500: ['±5 %', '±5%'], 275: ['±5 %', '±5%'], 230: ['±5 %', '±5%'], 150: ['+5 % / −10 %', '+5%/−10%'], 70: ['+5 % / −10 %', '+5%/−10%'], 20: ['+ 5 % / − 10 % (≥ 18 kV; SPLN 1:1995 / 72:1987)', '+5%/−10%（≥18 kV；SPLN 1:1995/72:1987）'] };
  /* Grid Code requirements at the connection point, the connection process and lessons on large data-center loads — shown by the simulation and the knowledge documents */
  var GRID_CODE = {
    limits: [[['Frequency (50 Hz)', '频率（50 Hz）'], ['49.0–51.0 Hz continuous; 47.5–49.0 and 51.0–51.5 Hz ≥ 90 min; 51.5–52.0 Hz ≥ 15 min; 47.0–47.5 Hz ≥ 6 s', '49.0–51.0 Hz连续运行；47.5–49.0及51.0–51.5 Hz≥90 min；51.5–52.0 Hz≥15 min；47.0–47.5 Hz≥6 s']],
      [['Voltage range | maximum voltage (Grid Code Table 3)', '电压范围·最高电压（电网规范表3）'], ['500 / 275 kV ± 5 %; 150 / 66 kV + 5 % / − 10 %; maximum 550 / 300 / 170 / 72.5 kV — the rated voltage (Ur) of the switchgear, hence "150 kV GIS, Ur 170 kV"', '500/275 kV ±5%；150/66 kV +5%/−10%；最高550/300/170/72.5 kV——即开关设备额定电压（Ur），故称“150 kV GIS，Ur 170 kV”']],
      [['Voltage THD (individual / total)', '电压THD（单次/总）'], ['66 kV 3.0 / 5.0 % (PLN 70 kV system = the Grid Code 66 kV level, maximum 72.5 kV); 150 kV 1.5 / 2.5 %; 500 kV 1.0 / 1.5 % — also SPLN D5.004-1:2012; 230 kV private grids: IEEE 519-2022 > 161 kV 1.0 / 1.5 %', '66 kV 3.0/5.0%（PLN 70 kV系统即电网规范66 kV等级，最高72.5 kV）；150 kV 1.5/2.5%；500 kV 1.0/1.5%——亦见SPLN D5.004-1:2012；230 kV私营电网：IEEE 519-2022 >161 kV 1.0/1.5%']],
      [['Current TDD by Isc/IL (< 20 | 20–50 | 50–100 | 100–1,000 | > 1,000)', '电流TDD按Isc/IL（<20·20–50·50–100·100–1,000·>1,000）'], ['≤ 66 kV ' + TDD_TBL.lo.join(' | ') + ' %; 66–150 kV ' + TDD_TBL.mid.join(' | ') + ' %; ≥ 150 kV 2.5 | 4.0 % (Grid Code lists only Isc/IL < 50; above that IEEE 519-2022 > 161 kV: 3.75 %); IL from the contracted power, TDD over 15 min, even harmonics ≤ 25 % of the odd limit, odd individual limits e.g. 66–150 kV at Isc/IL < 20: 2.0 | 1.0 | 0.75 | 0.3 | 0.15 % (h < 11 | 11–17 | 17–23 | 23–35 | ≥ 35) — same table and clearing times in all five system annexes; PLN 70 kV uses the ≤ 66 kV row; 230 kV private grids IEEE 519-2022 > 161 kV 1.5 | 2.5 | 3.75 % (Isc/IL < 25 | 25–50 | ≥ 50)', '≤66 kV ' + TDD_TBL.lo.join('·') + '%；66–150 kV ' + TDD_TBL.mid.join('·') + '%；≥150 kV 2.5·4.0%（电网规范仅列Isc/IL<50；以上按IEEE 519-2022 >161 kV：3.75%）；IL按合同容量计，TDD按15分钟测量，偶次谐波≤相邻奇次限值的25%，奇次单次谐波限值如66–150 kV、Isc/IL<20时2.0·1.0·0.75·0.3·0.15%（h<11·11–17·17–23·23–35·≥35）——五个系统附件的表格及切除时间相同；PLN 70 kV按≤66 kV行；230 kV私营电网按IEEE 519-2022 >161 kV 1.5·2.5·3.75%（Isc/IL<25·25–50·≥50）']],
      [['Flicker | voltage steps | unbalance', '闪变·电压阶跃·不平衡'], ['Pst 0.8 / Plt 0.6 at 66–500 kV (1.0 / 0.8 below 66 kV); steps ≤ 2 % repetitive, ≤ 3 % infrequent, ≤ 5 % motor-start dips; negative sequence ≤ 1 % (2 % short peaks)', '66–500 kV Pst 0.8/Plt 0.6（66 kV以下1.0/0.8）；阶跃重复≤2%、偶发≤3%、电机启动暂降≤5%；负序≤1%（短时峰值2%）']],
      [['Power factor', '功率因数'], ['0.9 lagging – 0.9 leading at the connection point (half-hourly)', '接入点滞后0.9至超前0.9（每半小时）']],
      [['Fault clearing (main protection)', '故障切除（主保护）'], ['500 kV ≤ 90 ms; 275 kV ≤ 100 ms; 150 kV ≤ 120 ms; 66 kV ≤ 150 ms; 20 kV OCR incoming ≤ 1 s, feeders ≤ 0.7 s; resistance-earthed ground-fault relays ≤ 50 % of the resistor time rating', '500 kV≤90 ms；275 kV≤100 ms；150 kV≤120 ms；66 kV≤150 ms；20 kV进线过流≤1 s、馈线≤0.7 s；电阻接地系统接地继电器≤电阻时间额定的50%']],
      [['Metering & telemetry', '计量与遥测'], ['power-quality meter at the connection point, AMR, disturbance recorder; WAMS / PMU for large connections; telecom back-up ≥ 8 h', '接入点电能质量表、AMR、故障录波；大型接入配WAMS/PMU；通信后备≥8 h']]],
    process: [[['1 | Connection request', '1 | 接入申请'], ['to PLN (distribution or transmission unit): load and phases, single-line diagram, site plan, schedule — PLN replies within 30 days', '向PLN（配电或输电单位）提交：负荷及分期、单线图、总图、计划——PLN 30天内答复']],
      [['2 | Grid impact study', '2 | 电网影响研究'], ['by the consumer (consultant) with PLN network data — ≈ 1–2 months at 20 kV, 3–6 months at 70–150 kV, 6–12 months at 275–500 kV', '由用户（咨询方）采用PLN电网数据编制——20 kV约1–2个月，70–150 kV约3–6个月，275–500 kV约6–12个月']],
      [['3 | PLN evaluation', '3 | PLN评估'], ['presentation to the PLN planner and system operator; corrections until accepted', '向PLN规划及调度部门汇报；修改至通过']],
      [['4 | Agreement & works', '4 | 协议与建设'], ['connection agreement (SPJBTL), substation and line works, protection settings, planning and operating data (CC 7)', '接入协议（SPJBTL）、变电站及线路工程、保护定值、规划及运行数据（CC 7）']],
      [['5 | Energisation', '5 | 送电'], ['test documents to PLN Pusertif ≥ 3 months ahead; offline site tests → RLB (Rekomendasi Layak Bertegangan) → energised tests; SLO certificate, phased energisation and power-quality measurement', '试验文件提前≥3个月提交PLN Pusertif；离线现场试验→RLB（可带电建议书）→带电试验；SLO证书、分期送电及电能质量测试']]],
    nerc: [['NERC Incident Review (Jan 2025): ≈ 1,500 MW of voltage-sensitive data-center load transferred to UPS after a 230 kV line fault (July 2024)', 'NERC事件回顾（2025年1月）：一次230 kV线路故障后约1,500 MW电压敏感数据中心负荷转入UPS（2024年7月）'],
      ['NERC Level 2 alert (Sep 2025) and Level 3 Essential Actions (May 2026) on large computational loads: ride-through settings, staged re-transfer, load models for studies', 'NERC二级警示（2025年9月）及三级必要措施（2026年5月）：大型计算负荷的穿越设定、分级回切、研究用负荷模型'],
      ['ERCOT studies loads ≥ 75 MW as large loads; ride-through aligned with PRC-024 / PRC-029 and IEEE 2800 practice', 'ERCOT将≥75 MW负荷按大负荷研究；穿越要求参照PRC-024/PRC-029及IEEE 2800']]
  };
  /* PLN standards cited by the reference documents — what each covers and how far it was verified (Nov 2026): online copies of the SPLN texts were not accessible */
  var PLN_STDS = [
    [['Permen ESDM 20/2020 (Grid Code)', '能矿部长令2020年第20号（电网规范）'], ['Connection studies, voltage range and maximum voltage (Table 3), harmonic voltage / current limits (Tables 4–5), clearing times, power factor, flicker', '接入研究、电压范围及最高电压（表3）、谐波电压/电流限值（表4–5）、切除时间、功率因数、闪变'], ['Verified on the original (all five system annexes); governs at transmission level', '已核对原文（五个系统附件）；输电层面以此为准']],
    [['SPLN T6.001:2013 Tegangan-tegangan standar', 'SPLN T6.001:2013 标准电压'], ['Standard voltages (revision of SPLN 1:1995, aligned with IEC 60038): 150 kV → 170 kV and 66 kV → 72.5 kV highest equipment voltage; normal-system band ≤ 10 % of nominal; 20 kV + 5 % / − 10 % (not below 18 kV — SPLN 1:1995 art. 4, SPLN 72:1987; the Deltamas study applied ± 10 %)', '标准电压（修订SPLN 1:1995，对应IEC 60038）：150 kV→170 kV、66 kV→72.5 kV设备最高电压；正常系统波动≤额定的10%；20 kV +5%/−10%（不低于18 kV——SPLN 1:1995第4条、SPLN 72:1987；德尔塔马斯研究取±10%）'], ['HV values consistent with Grid Code Table 3; 20 kV band from SPLN 1:1995 / 72:1987 as cited in ITPLN theses — the 2013 text itself not accessible', '高压数值与电网规范表3一致；20 kV范围依ITPLN论文所引SPLN 1:1995/72:1987——2013版原文无法获取']],
    [['SPLN D5.004-1:2012 Power quality', 'SPLN D5.004-1:2012 电能质量'], ['Harmonics, flicker and voltage unbalance at customer connection points (LV / MV / HV), current limits by Isc/IL on the IEEE 519 basis; quoted with the Grid Code for the 150 kV limits in the Deltamas study', '用户接入点谐波、闪变及电压不平衡（低/中/高压），电流限值按Isc/IL（IEEE 519体系）；德尔塔马斯研究与电网规范一并引用150 kV限值'], ['Tables as reproduced in an ITPLN thesis (IEEE 519-1992 basis): voltage ≤ 66 kV 3 / 5 %, 66–150 kV 1.5 / 2.5 %, > 150 kV 1.0 / 1.5 %; current ≤ 66 kV TDD 5 | 8 | 12 | 15 | 20 % — identical to the Grid Code tables the engine uses', 'ITPLN论文转载的表格（IEEE 519-1992体系）：电压≤66 kV 3/5%、66–150 kV 1.5/2.5%、>150 kV 1.0/1.5%；电流≤66 kV TDD 5·8·12·15·20%——与引擎采用的电网规范表格一致']],
    [['SPLN T3.007 series (T3.007-2:2016) power transformers', 'SPLN T3.007系列（T3.007-2:2016）电力变压器'], ['PLN transformer specification: tap changers, loss capitalisation (Rp/kW), example for a 60 MVA 150/20 kV unit; cited by the PLN substation specification', 'PLN变压器规范：分接开关、损耗资本化（Rp/kW）、60 MVA 150/20 kV算例；PLN变电站技术规范引用'], ['As quoted in the PLN specification; ratings and impedances in EL-25 follow PLN practice and the reference projects', '按PLN技术规范引用；EL-25的容量及阻抗依据PLN惯例及参考项目']],
    [['SPLN T3.013-1:2024 | T4.001:2021 | T5.002:2021 | T5.012:2020', 'SPLN T3.013-1:2024 | T4.001:2021 | T5.002:2021 | T5.012:2020'], ['On-line monitoring of transformers | fire prevention | transmission-line protection patterns | substation earthing', '变压器在线监测·防火·输电线路保护配置·变电站接地'], ['As quoted in the PLN substation specification (EL-25, EL-27, EL-18)', '按PLN变电站技术规范引用（EL-25、EL-27、EL-18）']],
    [['RUPTL 2025–2034', 'RUPTL 2025–2034'], ['Planning criteria: static N-1, transformer loading 70–80 %, double circuits ≤ 50 % each', '规划准则：静态N-1，主变负载率70–80%，双回线每回≤50%'], ['As quoted in both grid impact studies', '按两份电网影响研究引用']]];
  /* reference grid impact studies reviewed for the knowledge base (CCEPC project files): parameters used as calibration, not as a design basis */
  var REF_STUDIES = [
    { id: 'MADANI', t: ['Data centers CGK-01 / CGK-02, Deltamas (West Java, JAMALI) — draft grid impact study, 12 Aug 2026', '数据中心CGK-01/CGK-02，德尔塔马斯（西爪哇，JAMALI）——电网影响研究草稿，2026年8月12日'], rows: [
      [['Connection', '接入'], ['Dedicated 150 kV underground cables, two circuits each, to PLN 150 kV substations Deltamas (CGK-01) and Margakarya (CGK-02); Cu 1,000 mm² N2XCAS2Y 787 A (1,200 mm² 773 A at river crossings), 0.161 Ω/km, 0.231 µF/km; routes CGK-01 – Deltamas 7.9 / 7.2 km, CGK-02 – Margakarya 2.0 / 2.8 km (short lines), teleprotection on fibre (OPGW)', '专用150 kV电缆，各两回，接入PLN 150 kV德尔塔马斯（CGK-01）及Margakarya（CGK-02）变电站；铜芯1,000 mm² N2XCAS2Y 787 A（过河段1,200 mm² 773 A），0.161 Ω/km，0.231 µF/km；路径CGK-01至德尔塔马斯7.9/7.2 km，CGK-02至Margakarya 2.0/2.8 km（短线路），光纤（OPGW）通道保护'], 'Dedicated 150 kV cables (Cu 1,000 mm² N2XCAS2Y, 787 A, 0.231 µF/km), two circuits each to PLN Deltamas (7.9 / 7.2 km) and Margakarya (2.0 / 2.8 km); fibre teleprotection'],
      [['Demand', '需量'], ['CGK-01 51.0 MW (2026) → 156.6 MW (2027) = 111.8 MW IT + 44.7 MW general; CGK-02 126.3 MW = 90.2 MW IT + 36.1 MW general', 'CGK-01 51.0 MW（2026）→156.6 MW（2027）=IT 111.8 MW+一般负荷44.7 MW；CGK-02 126.3 MW=IT 90.2 MW+一般负荷36.1 MW']],
      [['HV/MV transformers', '主变'], ['3 × 150 MVA 150/20 kV per data center, uk 24 %, YNd11, OLTC 17 positions (± 8 × 1.25 %); loaded 37–42 % in 2027', '每个数据中心3×150 MVA 150/20 kV，uk 24%，YNd11，有载调压17档（±8×1.25%）；2027年负载率37–42%']],
      [['Switchgear', '开关设备'], ['150 kV: Um 170 kV, solidly earthed, BIL 750 kV (switchgear) / 650 kV (transformers), 1-min 325 / 275 kV, 40–50 kA 1 s — installed 50 kA; 20 kV: one bus per transformer, 31.5 kA', '150 kV：Um 170 kV，直接接地，雷电冲击750 kV（开关）/650 kV（变压器），1分钟工频325/275 kV，40–50 kA 1 s——实装50 kA；20 kV：每台主变一段母线，31.5 kA']],
      [['Fault levels', '短路水平'], ['150 kV CGK-01 24.1 → 26.5 kA three-phase, 25.8 → 34.1 kA single-phase; CGK-02 12.1 / 16.8 kA; 20 kV 17.6–19.7 kA three-phase, 2.6 kA single-phase (earth fault limited)', '150 kV CGK-01三相24.1→26.5 kA、单相25.8→34.1 kA；CGK-02 12.1/16.8 kA；20 kV三相17.6–19.7 kA，单相2.6 kA（接地故障受限）']],
      [['Criteria', '准则'], ['JAMALI Grid Code, SPLN T6.001:2013 voltage, RUPTL 2025–2034 static N-1 and transformer loading 70–80 %, IEC 60909, 150 kV fault clearing ≤ 120 ms', 'JAMALI电网规范、SPLN T6.001:2013电压、RUPTL 2025–2034静态N-1及主变负载率70–80%、IEC 60909、150 kV故障切除≤120 ms']],
      [['Harmonics', '谐波'], ['IT load modelled as ideal 12-pulse sources (DIgSILENT library, Ih = 1/h: 11th 9.1 %, 13th 7.7 %, 23rd 4.3 %, 25th 4.0 % … 49th 2.0 % → THDi 14.2 %), not vendor data; limits JAMALI Grid Code and SPLN D5.004-1:2012 (150 kV THDv 2.5 %, individual 1.5 %; TDD 66–150 kV row); results below — current limits exceeded in 2026, voltage and current in 2027 → verify with actual UPS / IT data, filters if still exceeded; AFE / IGBT UPS < 5 % THDi, 6-pulse 25–35 %', 'IT负荷按理想12脉波谐波源建模（DIgSILENT库，Ih=1/h：11次9.1%、13次7.7%、23次4.3%、25次4.0%……49次2.0%→THDi 14.2%），非厂家数据；限值依JAMALI电网规范及SPLN D5.004-1:2012（150 kV THDv 2.5%、单次1.5%；TDD按66–150 kV行）；结果见下——2026年电流超限，2027年电压及电流均超限→须以实际UPS/IT数据复核，仍超限则加装滤波器；有源前端/IGBT UPS THDi<5%，6脉波25–35%'], 'Ideal 12-pulse library sources (THDi 14.2 %), not vendor data: current limits exceeded in 2026, voltage and current in 2027 → vendor data, filters if still exceeded (next slide)'],
      [['Protection', '保护'], ['150 kV cables: main line current differential (87L), remote back-up distance (21), local back-up OCR / GFR (NR PCS-931S / PCS-9611S); communication failure blocks 87L and leaves distance in service (no LCD trip); settings below', '150 kV电缆：主保护线路差动（87L），远后备距离（21），近后备过流/接地（南瑞继保PCS-931S/PCS-9611S）；通信故障时闭锁差动、距离保护保持投入（不误跳）；定值见下'], '87L main, distance (21) remote back-up, OCR / GFR local back-up (NR relays); communication failure blocks 87L only — settings on the next slide'],
      [['Load characteristics', '负荷特性'], ['Load factor 85–99 %, displacement PF 0.99–1.00 (true PF 0.98–0.99), supply ± 5 %, voltage unbalance < 1 %, current unbalance < 5 %; JAMALI 2026 peak ≈ 35,440 MW, stiffness 1,377.6 MW/Hz', '负荷率85–99%，位移功率因数0.99–1.00（真功率因数0.98–0.99），电压±5%，电压不平衡<1%，电流不平衡<5%；JAMALI 2026年峰荷约35,440 MW，刚度1,377.6 MW/Hz']],
      [['Recommendations', '建议'], ['Run the 20 kV buses of different 150/20 kV transformers independently (no coupling) to keep the 20 kV fault level within the 31.5 kA rating; obtain harmonic data from the UPS / IT vendors and repeat the harmonic study; functional tests of protection logic incl. communication failure before commissioning; any change of load, transformer or connection → new study', '不同150/20 kV主变供电的20 kV母线独立运行（不并列），使20 kV短路水平不超过31.5 kA；向UPS/IT厂家获取谐波数据并复算谐波研究；投运前对保护逻辑（含通信故障）进行功能试验；负荷、主变或接入方式变化→重新研究']],
      [['Review notes (CCEPC)', '审查意见（CCEPC）'], ['(1) The 2027 THDi adds the two circuits (12.99 + 13.63 = 26.62 %): distortion ratios of parallel circuits do not add — ≈ 13 % applies per circuit and at the bus. (2) The 49th-harmonic maxima at CGK-02 (source only 2.0 %) show resonance amplification in the model — the filter design needs a frequency scan with the cable and network capacitance. (3) 87L XC1L / XC0L equal 13,780 / 5,511 Ω·km × length, whereas a cable’s capacitive reactance falls with length (13,780 Ω·km ÷ 7.9 km = 1,744 Ω primary) — confirm the relay definition and recalculate; small effect (charging ≈ 50 A vs 500 A pick-up). (4) Zone 3 is set to 1.2 s against 1.6 s in the stated philosophy — confirm coordination with PLN.', '（1）2027年THDi将两回路相加（12.99+13.63=26.62%）：并联回路的畸变率不可相加——每回及母线约13%。（2）CGK-02最大值出现在49次（谐波源仅2.0%），表明模型中存在谐振放大——滤波器设计需结合电缆及网络电容进行频率扫描。（3）87L的XC1L/XC0L取13,780/5,511 Ω·km×长度，而电缆容抗随长度减小（13,780 Ω·km÷7.9 km=1,744 Ω一次值）——须核对继电器定义并重算；影响较小（充电电流约50 A，启动值500 A）。（4）三段时间整定1.2 s，而所述原则为1.6 s——须与PLN确认配合。']]],
      harm: [[['2026 | CGK-01 (51 MW)', '2026 | CGK-01（51 MW）'], ['1.24 % (13th 0.75 %)', '1.24%（13次0.75%）'], ['12.7 % (11th 8.1 %)', '12.7%（11次8.1%）'], ['voltage within 2.5 / 1.5 %; current exceeds', '电压在2.5/1.5%内；电流超限']],
        [['2027 | CGK-01 (156.6 MW)', '2027 | CGK-01（156.6 MW）'], ['3.84 % (11th 2.68 %)', '3.84%（11次2.68%）'], ['13.0 / 13.6 % per circuit (11th 9.9 %)', '每回13.0/13.6%（11次9.9%）'], ['voltage and current exceed', '电压及电流均超限']],
        [['2027 | CGK-02 (126.3 MW)', '2027 | CGK-02（126.3 MW）'], ['5.48 % (49th 4.57 %)', '5.48%（49次4.57%）'], ['20.3 / 16.1 % per circuit (49th 16.3 %)', '每回20.3/16.1%（49次16.3%）'], ['both exceed — resonance near the 49th', '均超限——49次附近谐振']]],
      prot: [[['87L line differential (PCS-931S)', '87L线路差动（PCS-931S）'], ['Pick-up 0.20 A (0.2 In = 500 A at the inferred CT 2500/1), alarm 0.10 A, CT supervision 1.0 A; knee points 0.5 / 2.0 A, slopes 0.5 / 0.7; neutral differential 0.04 s; charging-current compensation; instantaneous', '启动0.20 A（0.2 In，按推算CT 2500/1为500 A），告警0.10 A，CT断线1.0 A；拐点0.5/2.0 A，斜率0.5/0.7；零序差动0.04 s；电容电流补偿；瞬动'], ['Idiff above the line charging current and below the minimum fault; 3I0 30–50 % of the minimum earth fault; slope 1 20–30 % (CT 10 % + relay 5 % + margin 5 %), slope 2 40–80 %', 'Idiff大于线路充电电流且小于最小故障电流；3I0取最小接地故障的30–50%；斜率1 20–30%（CT 10%+继电器5%+裕度5%），斜率2 40–80%']],
        [['21 distance (quadrilateral)', '21距离（四边形）'], ['Z1 / Z2 / Z3 = 1.885 / 4.314 / 8.213 Ω secondary (7.9 km) … 0.477 / 1.985 / 7.291 Ω (2.0 km); 0 / 0.4 / 1.2 s; Z1 = 0.8 × 0.163 Ω/km × length × 2500 / 1364 (CT 2500/1, VT 150 / 0.11 kV); K0 0.697 + j0.210; load encroachment, PSB', 'Z1/Z2/Z3=1.885/4.314/8.213 Ω二次值（7.9 km）……0.477/1.985/7.291 Ω（2.0 km）；0/0.4/1.2 s；Z1=0.8×0.163 Ω/km×长度×2500/1364（CT 2500/1，PT 150/0.11 kV）；K0=0.697+j0.210；负荷侵入闭锁、振荡闭锁'], ['Z1 80 %; Z2 ≥ 1.2 ZL1, ≤ 0.8 (ZL1 + K·ZL2) and ≤ ZL1 + 0.5 XT, 0.4–0.8 s; Z3 to the far-end bus, 1.6 s; R reach ≤ 50 % of the load impedance; PSB 120–130 % of the outer reach', 'Z1 80%；Z2≥1.2 ZL1、≤0.8(ZL1+K·ZL2)且≤ZL1+0.5 XT，0.4–0.8 s；Z3至远端母线，1.6 s；电阻定值≤负荷阻抗50%；振荡闭锁取最外段120–130%']],
        [['OCR 50/51P (PCS-9611S)', '过流50/51P（PCS-9611S）'], ['0.378 A = 944 A = 1.2 × 787 A cable rating; IEC standard inverse, TMS 0.534, 1 s; high-set blocked; harmonic blocking', '0.378 A=944 A=1.2×电缆额定787 A；IEC标准反时限，TMS 0.534，1 s；速断闭锁；谐波闭锁'], ['1.1–1.2 × the lowest-rated equipment, sensitive to the minimum two-phase fault; ≈ 1 s at the maximum local fault', '最低额定设备的1.1–1.2倍，对最小两相故障灵敏；本地最大故障时约1 s']],
        [['GFR 50/51G', '接地50/51G'], ['3I0 0.063 A = 157 A = 20 % of 787 A; IEC standard inverse, TMS 0.755, 1 s; high-set blocked', '3I0 0.063 A=157 A=787 A的20%；IEC标准反时限，TMS 0.755，1 s；速断闭锁'], ['10–30 % of the lowest equipment rating (solidly earthed 150 kV), sensitive to the minimum earth fault; ≈ 1 s at the maximum local earth fault', '最低额定设备的10–30%（150 kV直接接地），对最小接地故障灵敏；本地最大接地故障时约1 s']]] },
    { id: 'BIC', t: ['BIC 230 kV private grid, Batam (Batamindo / Setokok industrial parks) — final grid impact study, 22 Jan 2026', 'BIC 230 kV私营电网，巴淡（Batamindo/Setokok工业园）——电网影响研究终稿，2026年1月22日'], rows: [
      [['System', '系统'], ['Setokok CFPP 3 × 350 MW, PV 160 MWac, BESS 50 MW / 50 MWh; loads 70 MW Batamindo IP + 3 × 200 MW Setokok IP; isolated (not PLN)', 'Setokok燃煤电厂3×350 MW、光伏160 MWac、储能50 MW/50 MWh；负荷Batamindo工业园70 MW+Setokok工业园3×200 MW；孤网（非PLN）']],
      [['230 kV switchgear', '230 kV开关设备'], ['Breaker-and-a-half GIS 4,000 A, 50 kA 3 s; Um 245 kV; BIL 900 kV; transformer SIL 745 kV; 1-min 425 kV', '一个半断路器GIS 4,000 A，50 kA 3 s；Um 245 kV；雷电冲击900 kV；变压器操作冲击745 kV；1分钟工频425 kV']],
      [['230/20 kV transformers', '230/20 kV主变'], ['Batamindo IP 2 × 120 MVA YNynd1, 14.5 %, 20 kV NGR 14 Ω; Setokok IP 4 × 220 MVA YNd11, 19.8 % (three loaded 96 % → run the standby unit)', 'Batamindo工业园2×120 MVA YNynd1，14.5%，20 kV中性点电阻14 Ω；Setokok工业园4×220 MVA YNd11，19.8%（三台负载96%→投运备用机组）']],
      [['Criteria', '准则'], ['Double circuits ≤ 50 % each (N-1), transformers ≤ 80 % (RUPTL 2025–2034); voltage ± 5 % (Sumatra Grid Code); load PF 0.9 lagging – 0.9 leading; IEEE 519-2022; flicker Pst / Plt LV 1.0 / 0.8, MV 0.9 / 0.7, HV-EHV 0.8 / 0.6', '双回线每回≤50%（N-1），主变≤80%（RUPTL 2025–2034）；电压±5%（苏门答腊电网规范）；负荷功率因数滞后0.9至超前0.9；IEEE 519-2022；闪变Pst/Plt低压1.0/0.8、中压0.9/0.7、高压-超高压0.8/0.6']],
      [['Results', '结果'], ['Maximum fault 11.2 kA three-phase / 14.7 kA single-phase (≈ 21.4 kA at Stage 2); clearing ≤ 100 ms, CFCT 600 ms; loss of two units or of the double circuit to Setokok IP collapses the grid; load steps limited to ≈ 54 MW by unit ramp (3 %/min)', '最大短路三相11.2 kA/单相14.7 kA（二期约21.4 kA）；切除≤100 ms，临界切除时间600 ms；失去两台机组或至Setokok工业园双回线将导致电网崩溃；负荷阶跃受机组爬坡（3%/min）限制约54 MW']]] }
  ];
  function fmtN(x) { return (Math.round(x * 10) / 10).toString(); }
  function gridImpact(p, R) {
    var el = R.el, hv = el.hv, cap = R.cap, kv = hv.kv, S = el.mva, ssc = hv.ssc, scr = ssc / Math.max(S, 0.01);
    var tddLimit = tddLimitOf(kv, scr), upsShare = clamp(el.upsLoad / Math.max(el.demandKW, 1), 0, 1), drvShare = 0.8 * Math.max(0, 1 - upsShare - 0.02);   /* ≈ 80 % of the non-UPS load on variable-speed drives */
    /* drive current distortion by front end: 6-pulse with DC choke ≈ 35 %, 18-pulse ≈ 10 %, active front end ≈ 5 %; active filters bring a drive group to ≈ 5 % */
    var vt = num(p.vfdThd, 0) > 0 ? clamp(num(p.vfdThd, 0), 3, 80) : 35;
    /* UPS / IT front end: IGBT active front end ≈ 3 % (< 5 %), 12-pulse with passive filter ≈ 8 %, 12-pulse ≈ 14 % (ideal 1/h spectrum — the DIgSILENT library source of the Deltamas study), 6-pulse 25–35 % */
    var ut = num(p.upsThd, 0) > 0 ? clamp(num(p.upsThd, 0), 2, 40) : 3;
    var tddNo = upsShare * ut + drvShare * vt, tddAhf = upsShare * ut + drvShare * Math.min(vt, 5), ahfAuto = tddNo > tddLimit && vt > 5;
    var ahf = (p.ahf === true || p.ahf === 'YES') ? true : ((p.ahf === false || p.ahf === 'NO') ? false : ahfAuto);
    var tdd = ahf ? tddAhf : tddNo, dv = ahf ? Math.min(vt, 5) : vt, upsFix = tdd > tddLimit && ut > 5, still = tdd > tddLimit, thdLim = THDV_LIM[kv] || [1.5, 2.5];
    /* THDv ≈ S / Ssc × Σ share × THDi × dominant order — calibrated with the Deltamas study (12-pulse sources, THDi 12.7 % at S / Ssc 0.8 % → THDv 1.24 %; 2027 3.84 %) */
    var thdv = (S / ssc) * (upsShare * ut * hEff(ut) + drvShare * dv * hEff(dv));
    /* dedicated HV cables to the PLN substation: charging Qc = U² ω C per km and circuit, parallel resonance with the network h_r ≈ √(Ssc / Qc),
       leading power factor at light load (25 % of the demand, first phase) against the Grid Code 0.9 leading → shunt reactor;
       default route 5 km of cable at 70–150 kV (Deltamas 2.0–7.9 km), 1 km at 230–500 kV (substation next to the PLN line, overhead loop-in) — site-specific input */
    var km = kv > 20 ? (num(p.hvKm, -1) >= 0 ? clamp(num(p.hvKm, 0), 0, 60) : (kv <= 150 ? 5 : 1)) : 0, cC = CABLE_C[kv] || 0.2;
    var qKm = kv > 20 ? kv * kv * 2 * Math.PI * 50 * cC * 1e-6 : 0, icKm = kv > 20 ? kv * 1000 / 1.732 * 2 * Math.PI * 50 * cC * 1e-6 : 0, qc = qKm * km * hv.circ;
    /* orders that carry current: 5th–13th always (6-pulse residuals, active front ends), 23rd–49th with 12-pulse UPS, 17th–25th with unfiltered 6- / 18-pulse drives */
    var hSet = [5, 7, 11, 13].concat(ut >= 8 && ut <= 20 ? [23, 25, 35, 37, 47, 49] : [], dv >= 8 ? [17, 19, 23, 25] : []);
    var hr = qc > 0 ? Math.sqrt(ssc / qc) : 0, hrNear = hr ? hSet.filter(function (h, i) { return hSet.indexOf(h) === i && Math.abs(hr - h) <= 1; }).sort(function (a, b) { return a - b; }) : [];
    var pL = 0.25 * el.demandKW / 1000, qL = pL * 0.14, qNet = qL - qc, pfLight = pL > 0 ? pL / Math.sqrt(pL * pL + qNet * qNet) : 1, reactor = Math.max(0, qc - qL - 0.484 * pL);
    var aiKW = (R.hdP && R.hdP.cat === 'AI') ? cap.hdR * cap.hd : 0, swing = num(p.aiSwing, -1) >= 0 ? num(p.aiSwing, 0) : (aiKW > 0 ? 50 : 0);
    var dvAi = 100 * (aiKW / 1000 * swing / 100 / K.PF) / ssc, lossMW = el.upsLoad / 1000, dvLoss = 100 * S / ssc;
    var llc = lossMW < 75 ? 'std' : (lossMW < 300 ? 'large' : 'vlarge');
    /* reactive balance at the connection point (full load): load Q (UPS active front ends PF ≈ 0.99, drives / fans / pumps ≈ 0.92) + transformer reactive consumption
       uk × Sn × loading² + magnetising (HV/MV 0.4 %, MV/LV 1 % of Sn) − cable charging; capacitor banks restore PF ≥ 0.95 lagging (reference SLD: (10 + 20) Mvar per
       265 MVA, Ud 21 % transformer) */
    var Pm = el.demandKW / 1000, qLoadF = Pm * (upsShare * 0.1425 + (1 - upsShare) * 0.426), htx = hv.ht, ib = hv.ibt;
    var qHT = htx ? htx.total * ((htx.split ? (htx.uk * htx.w1 + (htx.uk2 || htx.uk) * htx.w2) / 100 : htx.uk / 100 * htx.mva) * Math.pow(S / (htx.total * htx.mva), 2) + 0.004 * htx.mva) : 0;
    var qIBT = ib ? ib.total * ib.mva * (ib.uk / 100 * Math.pow(S / (ib.total * ib.mva), 2) + 0.004) : 0;
    var lvS = (el.lvKVA || el.demandKVA) / 1000, qLV = el.txTotal * el.txSize / 1000 * (el.lv.uk / 100 * Math.pow(lvS / Math.max(0.001, el.txTotal * el.txSize / 1000), 2) + 0.01);
    var qFull = qLoadF + qHT + qIBT + qLV - qc;   /* cable charging offsets the lagging demand at full load */
    var qcap0 = Math.max(0, qFull - Pm * 0.3287), capPerTx = htx && qcap0 > 0.5 ? pick([2.5, 5, 7.5, 10, 15, 20, 25, 30, 40], qcap0 / htx.total) : 0;
    var capS1 = capPerTx >= 15 ? pick([2.5, 5, 7.5, 10, 15], capPerTx / 3) : capPerTx, capStepList = capPerTx >= 15 ? [capS1, capPerTx - capS1] : (capPerTx ? [capPerTx] : []);
    var capSteps = capStepList.map(fmtN).join(' + ') + (capPerTx ? ' Mvar' : '');
    var qAfter = qFull - (htx ? capPerTx * htx.total : 0), pfEst = Pm / Math.sqrt(Pm * Pm + Math.pow(Math.max(0, qAfter), 2)), pfRaw = Pm / Math.sqrt(Pm * Pm + qFull * qFull);
    var studies = [
      ['Steady-state power flow (N-0 / N-1): voltages within the Grid Code range, line and transformer loading', '稳态潮流（N-0/N-1）：电压在电网规范范围内，线路及变压器负载'],
      ['Short circuit (IEC 60909): fault level at the connection point vs equipment ratings', '短路（IEC 60909）：接入点短路水平与设备额定值'],
      ['Frequency, transient and small-signal stability with a dynamic model of the UPS / IT load', '频率、暂态及小信号稳定（含UPS/IT负荷动态模型）'],
      ['Power quality: harmonics (THDv, TDD, frequency scan for resonance) with the vendors’ UPS / IT harmonic data, flicker, unbalance, voltage steps', '电能质量：谐波（THDv、TDD、谐振频率扫描，采用厂家UPS/IT谐波数据）、闪变、不平衡、电压阶跃'],
      ['Loading / dispatching: phased energisation, ramping, reserves', '负荷/调度：分期送电、爬坡、备用'],
      ['Protection coordination with PLN (main and back-up, clearing time)', '与PLN的保护配合（主保护、后备保护、切除时间）']];
    if (kv > 20) studies.push(['Insulation coordination (IEC 60071) and substation earthing (IEEE 80)', '绝缘配合（IEC 60071）及变电站接地（IEEE 80）']);
    if (reactor > 0) studies.push(['Reactive power at light load: cable charging ' + Math.round(qc) + ' MVAr → shunt reactor ≈ ' + Math.round(reactor) + ' MVAr to keep 0.9 leading', '轻载无功：电缆充电' + Math.round(qc) + ' MVAr→并联电抗器约' + Math.round(reactor) + ' MVAr以保持超前0.9']);
    if (llc !== 'std' || aiKW > 0) studies.push(['Voltage ride-through and load-loss study (UPS input settings, staged re-transfer); EMT study of AI load oscillations', '电压穿越及失负荷研究（UPS输入设定、分级回切）；AI负荷振荡电磁暂态研究']);
    return { kv: kv, ssc: ssc, pccIk: hv.pccIk, scr: scr, tddLimit: tddLimit, tddNo: tddNo, tddAhf: tddAhf, tdd: tdd, ahf: ahf, ahfAuto: ahfAuto, vt: vt, ut: ut, upsFix: upsFix, still: still, drvShare: drvShare, upsShare: upsShare, thdv: thdv, thdLim: thdLim,
             km: km, circ: hv.circ, cC: cC, qKm: qKm, icKm: icKm, qc: qc, hr: hr, hrNear: hrNear, pL: pL, qL: qL, pfLight: pfLight, lead: qNet < 0, reactor: reactor,
             aiKW: aiKW, swing: swing, dvAi: dvAi, lossMW: lossMW, dvLoss: dvLoss, llc: llc, pfEst: pfEst, pfRaw: pfRaw, qLoadF: qLoadF, qHT: qHT + qIBT, qLV: qLV, qFull: qFull, capPerTx: capPerTx, capSteps: capSteps, capStepList: capStepList, pfReq: '0.9 lagging – 0.9 leading', q: Math.max(0, qAfter),
             clearMs: CLEAR_MS[kv] || null, blk2: 0.02 * ssc, blk3: 0.03 * ssc, vrange: VRANGE[kv] || VRANGE[150], studies: studies, months: kv === 20 ? '1–2' : (kv <= 150 ? '3–6' : '6–12'), reply: 30 };
  }

  /* ============================================================ ASSESS */
  function assess(p) {
    p = Object.assign({}, p);
    var L = loc(p.loc);
    p.tier = clamp(Math.round(num(p.tier, 3)), 1, 4); p.floors = clamp(Math.round(num(p.floors, 2)), 1, 8);
    p.phases = clamp(Math.round(num(p.phases, 1)), 1, 12); p.life = clamp(Math.round(num(p.life, 20)), 5, 40);
    ['fuelH', 'upsMin', 'renewable', 'targetPUE', 'siteArea', 'gridMVA', 'price', 'markup', 'tariffIDR', 'fx', 'landPrice', 'waterPrice', 'capexOverride',
     'wacc', 'tax', 'rampYears', 'targetOcc', 'contingency', 'itCostKW', 'staffCost', 'kdb', 'exitMult', 'bessMW', 'bessH', 'rackW', 'rackD', 'rackU', 'phaseInterval', 'startYear',
     /* engineering overrides (0 = follow the design rule) */
     'pkPUE', 'mdKVA', 'hvKV', 'htMVA', 'htUk', 'lvV', 'txKVA', 'txLoad', 'txUk', 'genKW', 'upsKW', 'tankM3', 'fuelQ', 'battAge', 'rackRow', 'chKW', 'chwDT', 'tesS', 'cduKW', 'bessSh',
     'chws', 'airDT', 'twAppr', 'ikPCC',
     /* ISO/IEC 30134 KPIs (assets/js/kpi.js) */
     'pueCat', 'gridEF', 'pvKWp', 'erfPct', 'waterReuse', 'ewif', 'iteuSv', 'iteeSv']
      .forEach(function (k) { p[k] = num(p[k], 0); });
    if (!(p.gridEF > 0)) p.gridEF = DB.idGridEF || 0.79;
    p.pueCat = p.pueCat ? clamp(Math.round(p.pueCat), 1, 3) : 2;
    if (!p.fx) p.fx = DB.idFx || 17900;
    if (!p.kdb) p.kdb = 60;
    var tariff = p.tariffIDR / p.fx;  /* USD/kWh */
    var sp = plat(p.stdPlat), hp = plat(p.hdPlat);
    var R = { p: p, L: L, grid: DB.idGrids[L.grid], clim: DB.idClimates[L.cls], stdP: sp, hdP: hp, tariffUSD: tariff, risks: [] };

    /* ------------------------------------------------ capacity */
    var cap = capacity(p);
    var size = DB.sizeClasses.filter(function (s) { return cap.itMW <= s.max; })[0];
    var type = find(DB.dcTypes, p.type) || DB.dcTypes[1];
    var tier = DB.tiers[p.tier - 1];
    cap.size = size; cap.type = type; cap.tier = tier; cap.phaseMW = cap.itMW / p.phases;
    cap.gpus = cap.hdR * (hp.gpu || 0) + cap.stdR * (sp.gpu || 0);
    R.cap = cap;
    var itKW = cap.itKW, itMW = cap.itMW, racks = cap.racks, hdR = cap.hdR, stdR = cap.stdR, sd = cap.sd, hd = cap.hd, avgDens = cap.avgDens;

    /* ------------------------------------------------ cooling & efficiency */
    var cool = p.cooling || 'WCCH';
    var coolObj = find(DB.cooling, cool) || DB.cooling[2];
    var m = pueModel(cool, p, cap, L);
    var liquidKW = m.liquid, airKW = m.air, airTech = m.airTech;
    R.cool = { tech: cool, obj: coolObj, airTech: airTech, liquidKW: liquidKW, airKW: airKW, liquidShare: liquidKW / itKW };
    /* UPS losses follow the module loading and the operating mode: a rating other than the rule changes the electrical losses, the PUE and the maximum demand */
    var occF = clamp(num(p.targetOcc, 90), 10, 100) / 100, upsLoad0 = itKW + ((p.tier === 4 || avgDens >= 25) ? 0.06 * airKW : 0) + 0.025 * liquidKW;
    var upsRule0 = upsLoad0 <= 250 ? 300 : (upsLoad0 <= 1000 ? 500 : (upsLoad0 <= 6000 ? 1200 : 1600));
    function upsLossFrac(sz) { var n = ceil(upsLoad0 / (sz * K.UPS_LOAD)), x = clamp(upsLoad0 * occF / ((n + redundancy(p.tier, n, 'ups')) * sz), 0.05, 1); return (0.008 + 0.015 * x + 0.007 * x * x) / x; }
    var dUps = p.upsKW > 0 ? (upsLossFrac(p.upsKW) - upsLossFrac(upsRule0)) * upsLoad0 / itKW * (p.eco ? 0.3 : 1) : 0;
    if (dUps) { m.elec += dUps; m.pue += dUps; m.puePeak += dUps; }
    function pueAt(u) { u = clamp(u, 0.1, 1); return 1 + (m.mech + m.elec + m.misc) * (0.55 + 0.45 / u); }
    var puePk = p.pkPUE > 0 ? p.pkPUE : m.puePeak;
    R.eff = { pue: m.pue, puePeak: puePk, pueRule: m.puePeak, pue50: pueAt(0.5), mech: m.mech, elec: m.elec, misc: m.misc, wue: m.wue, pueAt: pueAt,
              gbGrade: m.pue <= 1.2 ? 1 : (m.pue <= 1.3 ? 2 : (m.pue <= 1.5 ? 3 : 0)) };

    /* ------------------------------------------------ electrical
       Every rating follows its design rule unless an engineering override is set (p.txKVA, p.genKW … > 0). */
    var mechUPS = ((p.tier === 4 || avgDens >= 25) ? 0.06 * airKW : 0) + 0.025 * liquidKW;
    var upsLoad = itKW + mechUPS;
    var demandRule = (itKW * puePk + K.UPS_LOSS * upsLoad + Math.max(50, 0.01 * itKW)) / K.PF;
    var demandKVA = p.mdKVA > 0 ? p.mdKVA : demandRule, demandKW = demandKVA * K.PF, mva = demandKVA / 1000;
    var hv = connection(mva, p, L), volt = hv.volt, vclass = hv.kv >= 70 ? 'TT' : 'TM';
    var feeds = p.tier >= 3 ? 2 : 1;
    var txLoad = p.txLoad > 0 ? p.txLoad / 100 : K.TX_LOAD;
    /* chiller supply voltage: large water-cooled centrifugal chillers (≥ 3,517 kW ≈ 1,000 TR) are commonly MV — 6.6 kV motors with MV drives or soft starters, fed by
       20/6.6 kV transformers (MV chillers are offered up to 13.8 kV; 20 kV motors are uncommon). Their compressors then leave the 400 V system: fewer MV/LV
       transformers, ACBs and LV feeders; pumps, towers and air-side fans stay on LV. Design-day compressor power = chilled-water load ÷ COP at the design wet bulb. */
    var chwE = airTech === 'WCCH' ? airKW + itKW * (m.elec + m.misc * 0.5) : 0, chSzE = p.chKW > 0 ? p.chKW : (chwE >= 20000 ? 3517 : (chwE >= 6000 ? 2461 : 1407));
    var cpE = coolParams(p), tevE = 273.15 + cpE.chws - 1.5, copD = clamp(0.5 * tevE / Math.max(5, 273.15 + L.wb + cpE.twAppr + 7 - tevE), 3, 12), chKWe = chwE / copD;
    var chVRule = chwE > 0 && chSzE >= 3517 ? 'MV' : 'LV', chV = chwE > 0 ? (p.chV === 'LV' || p.chV === 'MV' ? p.chV : chVRule) : 'LV';
    var chMV = chV === 'MV' ? chKWe / 0.95 : 0, lvKVA = Math.max(0.3 * demandKVA, demandKVA - chMV), chTx = null;
    if (chMV > 0) { var cnD = Math.max(1, ceil(chMV / 8000)), csz = pick([2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500, 16000, 20000], chMV / (cnD * 0.8));
      chTx = { kva: csz, n: cnD, r: p.tier >= 4 ? cnD : (p.tier >= 2 ? 1 : 0), kv: 6.6, kva6: chMV }; chTx.total = chTx.n + chTx.r; }
    /* LV system voltage (IEC 60038, IEC 60364): 230/400 V (SNI / PUIL standard), 240/415 V, 277/480 V (IT power supplies accept up to 277 V line-to-neutral) or 400/690 V
       (motor / mechanical boards; the IT path then needs 690/400 V PDU transformers, ≈ 1.2 % of the IT load in losses). The LV load is distributed by each transformer's LV
       switchboard busbar to its feeders (UPS, mechanical, building): the number of units follows the total LV kVA ÷ (unit rating × loading limit), and the unit rating is
       limited by the LV current — the largest economic unit keeps the full-load current within a 5,000 A ACB / busbar frame (IEC 60947-2, IEC 61439-2): 400 / 415 V →
       3,150 kVA, 480 V → 4,000 kVA, 690 V → 5,000 kVA; 6,300 A frames and 100 kA switchboards are the practical limit. Transformers are not paralleled on one LV busbar
       (two 3,150 kVA units at 400 V would exceed 100 kA), which is why redundancy is arranged in blocks with a reserve (catcher) unit. */
    var lvV = [400, 415, 480, 690].indexOf(p.lvV) >= 0 ? p.lvV : 400, txMax = lvV >= 690 ? 5000 : (lvV >= 480 ? 4000 : 3150), txStep = txMax === 3150 ? 2500 : (txMax === 4000 ? 3150 : 4000);
    var TXS = [100, 160, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300].filter(function (q) { return q <= txMax; });
    var txRule = lvKVA / txLoad <= txMax ? pick(TXS, lvKVA / txLoad) : (lvKVA > 40000 ? txMax : txStep);
    var txSize = p.txKVA > 0 ? p.txKVA : txRule;
    /* MV/LV redundancy architecture (txBlocks): N1 = block redundant, uniform blocks of N duty + 1 catcher unit written "10 × (5+1)" (ten blocks of five duty + one reserve);
       DR = distributed redundant 3N/2 (any two of three carry the load, e.g. Schneider Electric reference design RD101: six 2.5 MVA units per 9.36 MW data hall); 2N = A/B pairs */
    var txArch = ['N1', 'DR', '2N'].indexOf(p.txArch) >= 0 ? p.txArch : (p.tier >= 4 ? '2N' : 'N1');
    function txCount(sz, ld, arch) { return txBlocks(ceil(lvKVA / (sz * ld)), arch, p.tier); }
    var txc = txCount(txSize, txLoad, txArch);
    /* GPU scalable units: in an AI-dominant hall (GPU racks ≥ 50 % of the IT load) with vendor SU data the N+1 blocks carry whole SUs (rule; p.txSU 'SU' / 'OFF' overrides) */
    var hsu = cap.hdR > 0 && hp.su && hp.su.racks > 0 ? hp.su : null, aiF = hsu ? Math.min(1, cap.hdR * cap.hd / Math.max(1, cap.itKW)) : 0;
    var suRule = !!(hsu && aiF >= 0.5), suOk = !!(hsu && txArch === 'N1' && p.tier >= 3), suOn = suOk && (p.txSU === 'SU' || (p.txSU !== 'OFF' && suRule)), txSU = null;
    if (suOn) { var sb = suBlocks(lvKVA, aiF, cap.hdR / hsu.racks, txSize, txLoad); if (sb) { txSU = { racks: hsu.racks, gpus: hsu.gpus, S: ceil(cap.hdR / hsu.racks), k: sb.su, base: txc.t, extra: sb.t - txc.t, aiF: aiF }; txc = sb; } }
    var txN = txc.n, txR = txc.r;
    var txAlt = [2500, 3150, 4000].map(function (sz) { return { kva: sz, N1: txCount(sz, txLoad, 'N1').t, DR: txCount(sz, txLoad, 'DR').t, '2N': txCount(sz, txLoad, '2N').t }; });
    var itKVA = (itKW + mechUPS) * (1 + K.UPS_LOSS) / K.PF, txIT = Math.min(txN, ceil(itKVA / (txSize * txLoad)));
    /* LV side of one transformer: full-load current → main ACB (IEC 60947-2), fault level → switchboard rating (IEC 61439-2) */
    var txUk = p.txUk > 0 ? p.txUk : (txSize <= 630 ? 4 : (txSize <= 1250 ? 5 : (txSize <= 2500 ? 6 : 7))), lvI = txSize * 1000 / (1.732 * lvV), lvIk = lvI / (txUk / 100) / 1000;
    var lv = { v: lvV, max: txMax, i: lvI, acb: pick([630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6300], lvI), ik: lvIk, icw: pick([50, 65, 80, 100], lvIk), uk: txUk, over: lvI > 6300 || lvIk > 100, frame: lvI > 5000 ? 6300 : 5000 };
    /* cast-resin transformer losses (no-load ≈ 0.12 %, full-load ≈ 0.9 % of rating): another rating or loading limit changes the annual PUE */
    function txLossKW(sz, ld) { var n = ceil(lvKVA / (sz * ld)), r = redundancy(p.tier, n, 'tx'); if (p.tier === 3 && n === 1) r = 1; var x = lvKVA * occF / ((n + r) * sz); return (n + r) * sz * (0.0012 + 0.009 * x * x); }
    function txRuleAt(ld) { return lvKVA / ld <= txMax ? pick(TXS, lvKVA / ld) : (lvKVA > 40000 ? txMax : txStep); }
    var dTx = (p.txKVA > 0 || p.txLoad > 0 || p.lvV > 0) ? (txLossKW(txSize, txLoad) - txLossKW(txRuleAt(K.TX_LOAD), K.TX_LOAD)) / itKW : 0;
    if (lvV === 690) dTx += 0.012;   /* 690/400 V PDU transformers in the IT path */
    if (dTx) { m.elec += dTx; m.pue += dTx; R.eff.pue = m.pue; R.eff.elec = m.elec; R.eff.pue50 = pueAt(0.5); R.eff.gbGrade = m.pue <= 1.2 ? 1 : (m.pue <= 1.3 ? 2 : (m.pue <= 1.5 ? 3 : 0)); }
    var genRule = demandKW <= 1500 ? pick([300, 500, 800, 1000, 1250, 1500], demandKW / K.GEN_LOAD) : (demandKW <= 12000 ? 2000 : (demandKW <= 60000 ? 2500 : 3000));
    var genSize = p.genKW > 0 ? p.genKW : genRule;
    var genN = ceil(demandKW / (genSize * K.GEN_LOAD)), genR = redundancy(p.tier, genN, 'gen');
    /* generator voltage: LV sets with ATS on small sites, a 20 kV paralleled plant (MV alternators or step-up) above ≈ 6 MW */
    var genV = p.genV === 'LV' || p.genV === 'MV' ? p.genV : (demandKW > 6000 ? 'MV' : 'LV');
    var fuelQ = p.fuelQ > 0 ? p.fuelQ : K.FUEL_L_KWH;
    var fuelLph = demandKW * fuelQ, fuelL = fuelLph * p.fuelH;
    var tankRule = fuelL > 400000 ? 200 : (fuelL > 100000 ? 100 : (fuelL > 20000 ? 50 : 20));
    var tankSize = p.tankM3 > 0 ? p.tankM3 : tankRule;
    var tanks = Math.max(p.tier >= 3 ? 2 : 1, ceil(fuelL / 1000 / tankSize));
    var upsRule = upsLoad <= 250 ? 300 : (upsLoad <= 1000 ? 500 : (upsLoad <= 6000 ? 1200 : 1600));
    var upsSize = p.upsKW > 0 ? p.upsKW : upsRule;
    var upsN = ceil(upsLoad / (upsSize * K.UPS_LOAD)), upsR = redundancy(p.tier, upsN, 'ups'), upsLab = null, upsGrp = 1;
    /* block redundant (Tier III): each transformer block has its own UPS systems with one reserve — B × (N+1) */
    if (txArch === 'N1' && p.tier === 3 && txc.b > 1) { var upb = ceil(upsLoad / txc.b / (upsSize * K.UPS_LOAD)); upsN = txc.b * upb; upsR = txc.b; upsLab = txc.b + ' × (' + upb + '+1)'; upsGrp = txc.b; }
    var battAge = p.battAge > 0 ? p.battAge : K.BATT_AGE;
    var battKWh = (upsN + upsR) * upsSize * (p.upsMin / 60) * battAge / K.BATT_EFF;
    var feedsPerRack = p.tier >= 2 ? 2 : 1;
    var stdW = p.rackW || sp.w || 600, stdD = p.rackD || sp.d || 1200;
    /* rows: racks per row (rule 20, or 16 for 800 mm racks), shortened where the row load would exceed a 2,500 A busway */
    var rackRow = p.rackRow > 0 ? Math.round(p.rackRow) : (stdW >= 800 ? 16 : 20);
    var BWL = [160, 250, 400, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000], bwK = (lvV >= 690 ? K.BW_V : lvV / 1000) * 1.732 * K.BW_F, rowMax = 2500 * bwK;
    var nStd = Math.max(2, Math.min(rackRow, Math.floor(rowMax / Math.max(sd, 0.1)))), nHd = hdR > 0 ? Math.max(2, Math.min(rackRow, Math.floor(rowMax / Math.max(hd, 0.1)))) : 0;
    var rowsStd = stdR > 0 ? ceil(stdR / nStd) : 0, rowsHd = hdR > 0 ? ceil(hdR / nHd) : 0, rows = Math.max(1, rowsStd + rowsHd);
    var useBusway = itKW >= 1000 || avgDens >= 10;
    var bwA = pick(BWL, (stdR > 0 ? nStd * sd : nHd * hd) / bwK), bwHdA = hdR > 0 ? pick(BWL, nHd * hd / bwK) : 0;
    var busways = useBusway ? rows * (feedsPerRack === 2 ? 2 : 1) : 0;
    var pdus = useBusway ? 0 : ceil(itKW / 120) * (feedsPerRack === 2 ? 2 : 1);
    function rpduType(d, pl) {
      if (pl && pl.cat === 'AI' && pl.kw >= 100) return ['Rack power shelves / busbar (OEM-integrated)', '机架电源架/母排（OEM集成）', 0];
      if (pl && pl.id === 'OCP-ORV3') return ['OCP power shelves, 48 V busbar', 'OCP电源架，48 V母排', 0];
      if (d <= 7) return ['1-ph 32 A (7.4 kW)', '单相32 A（7.4 kW）', 1];
      if (d <= 22) return ['3-ph 32 A (22 kW)', '三相32 A（22 kW）', 1];
      if (d <= 43) return ['3-ph 63 A (43 kW)', '三相63 A（43 kW）', 1];
      var k = ceil(d / 43); return [k + ' × 3-ph 63 A per feed', '每路' + k + '条三相63 A', k];
    }
    var rStd = rpduType(sd, sp), rHd = hdR > 0 ? rpduType(hd, hp) : null;
    var rpdus = stdR * feedsPerRack * rStd[2] + (rHd ? hdR * feedsPerRack * rHd[2] : 0);
    var bess = null;
    if (p.bessOn && (p.bessMW > 0 || p.bessSh > 0)) {
      var bmw = p.bessSh > 0 ? Math.max(0.05, itMW * p.bessSh / 100) : p.bessMW, mwh = bmw * Math.max(0.25, p.bessH);
      bess = { mw: bmw, mwh: mwh, h: p.bessH, containers: ceil(mwh / K.BESS_MWH_BOX), area: ceil(mwh / K.BESS_MWH_BOX) * 40, capex: mwh * 1000 * BESS_USD_KWH };
    }
    /* 20 kV distribution: the substation sections feed the MV/LV transformers and MV generators directly while a section carries ≤ 24 such feeders (one
       line-up of ≈ 20 m); on campus scale building 20 kV switchboards — main-tie-main, two 1,250 A incomers from sections of different HV/MV transformers,
       either incomer carrying the whole board — carry whole transformer blocks (≤ 10 transformer feeders, ≤ 20 MVA) with their generators, and the
       substation sections feed the boards (reference 150 kV / 20 kV data-center substation: 3,150 A sections with 6 outgoing feeders each, 18 per transformer) */
    var mvdb = null, nDir = txN + txR + (genV === 'MV' ? genN + genR : 0), kva1 = lvKVA / Math.max(1, txN + txR);
    if (hv.ht && nDir / Math.max(1, hv.mv.boards) > 24) {
      var perB = Math.max(1, txc.per), kB = Math.max(1, Math.floor(Math.min(10 / perB, 20000 / (perB * kva1)))), nB = ceil(txc.b / kB), tpB = Math.min(txN + txR, kB * perB), mvaB = tpB * kva1 / 1000;
      mvdb = { n: nB, blocks: kB, txPer: tpB, genPer: 0, mva: mvaB, feeders: 2 * nB };
    }
    /* generators back each other only on a common bus — an LV block, a building 20 kV board or one 20 kV section (sections of different transformers are not
       paralleled): Tier III groups carry their own reserve, B × (N+1); Tier IV keeps 2N. The generator blocks follow the MV/LV architecture chosen for Tier III:
       2N transformers (A / B) → 2N generators, each side carrying its group; DR (3N/2) with LV generators → one set per LV board of every group of three,
       any two of three carrying the group (3N/2); MV generators on 20 kV boards stay B × (N+1) for N+1 and DR blocks. */
    var genLab = null, genGrp = 1;
    if (p.tier === 3 && genR > 0) {
      var gGrp = genV === 'MV' ? (mvdb ? mvdb.n : Math.max(1, hv.mv.boards)) : (txArch === 'N1' || txArch === 'DR' ? txc.b : 1), gpg;
      if (txArch === '2N') { gpg = ceil(demandKW / Math.max(1, gGrp) / (genSize * K.GEN_LOAD)); genN = Math.max(1, gGrp) * gpg; genR = genN; genLab = gGrp > 1 ? gGrp + ' × 2 × ' + gpg + ' (2N)' : '2N'; genGrp = Math.max(1, gGrp); }
      else if (txArch === 'DR' && genV !== 'MV' && gGrp >= 1) { var hk = ceil(demandKW / gGrp / 2 / (genSize * K.GEN_LOAD)); genN = gGrp * 2 * hk; genR = gGrp * hk; genLab = (gGrp > 1 ? gGrp + ' × ' : '') + '3 × ' + hk + ' (3N/2)'; genGrp = gGrp; }
      else if (gGrp > 1) { gpg = ceil(demandKW / gGrp / (genSize * K.GEN_LOAD)); genN = gGrp * gpg; genR = gGrp; genLab = gGrp + ' × (' + gpg + '+1)'; genGrp = gGrp; }
    }
    if (mvdb) { mvdb.genPer = genV === 'MV' ? ceil((genN + genR) / mvdb.n) : 0; mvdb.busA = pick([1250, 2000, 2500, 3150], Math.max(mvdb.mva, mvdb.genPer * genSize / 800) * 1000 / (1.732 * 20) * 1.05); mvdb.ikGen = mvdb.genPer * genSize / 0.8 / 1000 / (0.15 * 1.732 * 20); mvdb.ik = Math.max(25, pick([25, 31.5, 40, 50], hv.mv.ikCalc + mvdb.ikGen));
      mvdb.panels = 2 + 2 + 2 + mvdb.txPer + mvdb.genPer + 1; }   /* 2 incomers, bus section + riser, 2 bus VT, transformer feeders, generator incomers, 1 spare */
    /* MV generator plant paralleled with the utility (closed-transition transfer): its fault contribution (X"d ≈ 0.15) adds to the 20 kV boards */
    if (genV === 'MV' && !mvdb) { var gpb = ceil((genN + genR) / Math.max(1, hv.mv.boards)), ikGen = gpb * genSize / 0.8 / 1000 / (0.15 * 1.732 * 20); hv.mv.ikGen = ikGen; var ikT = hv.mv.ikCalc + ikGen; if (ikT > hv.mv.ik) hv.mv.ik = pick([25, 31.5, 40, 50, 63], ikT); }
    R.el = { lvV: lvV, txArch: txArch, txAlt: txAlt, txIT: txIT, itKVA: itKVA, lvKVA: lvKVA, chV: chV, chVRule: chVRule, chKWe: chKWe, chMV: chMV, chTx: chTx, chCopD: copD, upsLoad: upsLoad, mechUPS: mechUPS, demandKW: demandKW, demandKVA: demandKVA, demandRule: demandRule, mva: mva, volt: volt, vclass: vclass, feeds: feeds, hv: hv,
             txSize: txSize, txRule: txRule, txLoad: txLoad, txN: txN, txR: txR, txTotal: txN + txR, lv: lv, genSize: genSize, genRule: genRule, genN: genN, genR: genR, genTotal: genN + genR, genV: genV,
             fuelQ: fuelQ, fuelLph: fuelLph, fuelL: fuelL, tankSize: tankSize, tankRule: tankRule, tanks: tanks, upsSize: upsSize, upsRule: upsRule, upsN: upsN, upsR: upsR, upsTotal: upsN + upsR,
             battAge: battAge, battKWh: battKWh, rows: rows, rackRow: rackRow, rowStd: nStd, rowHd: nHd, rowsStd: rowsStd, rowsHd: rowsHd, useBusway: useBusway, bwA: bwA, bwHdA: bwHdA, busways: busways,
             pdus: pdus, rpdus: rpdus, rStd: rStd, rHd: rHd,
             feedsPerRack: feedsPerRack, txLabel: txc.lab, txBlk: { b: txc.b, per: txc.per, su: txc.su || 0 }, txSU: txSU, txSURule: suRule, txSUOk: suOk, genGrp: genGrp, upsGrp: upsGrp, genLabel: genLab || redLabel(genN, genR, 'block'), upsLabel: upsLab || redLabel(upsN, upsR, 'block'),
             gridOK: !(p.gridMVA > 0 && p.gridMVA < mva), bess: bess, mvdb: mvdb };

    /* ------------------------------------------------ mechanical */
    var greyHeat = itKW * (m.elec + m.misc * 0.5);
    var chwLoad = (airTech === 'DX' || airTech === 'IEC' ? 0 : airKW + greyHeat);
    var M = { chwLoad: chwLoad, totalHeat: itKW + greyHeat };
    M.tr = M.totalHeat / K.RT_KW;
    if (airTech === 'DX') { var crac = (airKW + greyHeat) <= 500 ? 50 : 100; M.cracSize = crac; M.cracN = ceil((airKW + greyHeat) / crac); M.cracR = redundancy(p.tier, M.cracN, 'term'); }
    else if (airTech === 'IEC') { M.iecN = ceil((airKW + greyHeat) / 400); M.iecR = redundancy(p.tier, M.iecN, 'plant'); }
    else {
      var chRule = airTech === 'WCCH' ? (chwLoad >= 20000 ? 3517 : (chwLoad >= 6000 ? 2461 : 1407)) : (chwLoad >= 3000 ? 1000 : 500);
      var chSize = p.chKW > 0 ? p.chKW : chRule;
      M.chSize = chSize; M.chRule = chRule; M.chN = Math.max(1, ceil(chwLoad / chSize)); M.chR = redundancy(p.tier, M.chN, 'plant'); M.chLabel = redLabel(M.chN, M.chR);
      if (airTech === 'WCCH') { M.ctN = M.chN; M.ctR = M.chR; M.rejKW = chwLoad * K.REJ; }
      M.pumps = (M.chN + M.chR) * (airTech === 'WCCH' ? 2 : 1);
      /* chilled-water ΔT sets the flow and pipe size; storage covers the chiller restart (5 / 10 / 15 min below Tier III / Tier III / Tier IV) */
      M.chwDT = p.chwDT > 0 ? p.chwDT : K.CHW_DT; M.tesS = p.tesS > 0 ? p.tesS : (p.tier >= 4 ? 900 : (p.tier >= 3 ? 600 : 300));
      M.chwFlow = chwLoad / (4.186 * M.chwDT); M.chwDN = pick([100, 125, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000, 1200], Math.sqrt(4 * M.chwFlow / 1000 / (Math.PI * 2.4)) * 1000);
      M.tesM3 = (p.tier >= 3 || avgDens >= 15) ? chwLoad * M.tesS / (K.CP_W * M.chwDT) : 0;
      var airRackDens = (cool === 'DLC' || cool === 'IMM') ? sd : avgDens, term;
      if (airRackDens > 25) term = { en: 'In-row coolers (50 kW)', zh: '列间空调（50 kW）', size: 50, id: 'ME-10' };
      else if (itMW / Math.max(1, ceil(itMW / 4)) >= 2) term = { en: 'Fan walls (400 kW)', zh: '风墙（400 kW）', size: 400, id: 'ME-08' };
      else term = { en: 'CRAH units (150 kW)', zh: '冷冻水精密空调（150 kW）', size: 150, id: 'ME-07' };
      var termLoad = airKW;
      if (hdR > 0 && hp.cool === 'RDHX' && cool !== 'DLC' && cool !== 'IMM') { M.rdhx = hdR; termLoad = airKW - hdR * hd * 0.6; }
      /* terminal capacity scales with the server air ΔT (fixed airflow per unit) */
      var dtF = clamp(coolParams(p).airDT / COOLDEF.airDT, 0.5, 1.6); term.cap = Math.round(term.size * dtF);
      term.n = ceil(Math.max(termLoad, 1) / term.cap); term.r = redundancy(p.tier, term.n, 'term'); M.term = term;
    }
    if (liquidKW > 0) {
      var cduRule = liquidKW >= 3000 ? 1500 : 800, cduSize = p.cduKW > 0 ? p.cduKW : cduRule;
      M.cduSize = cduSize; M.cduRule = cduRule; M.cduN = ceil(liquidKW / cduSize); M.cduR = Math.max(1, ceil(M.cduN / K.CDU_N_PER_R));
      M.dcN = ceil(liquidKW * 1.05 / K.DC_KW); M.dcR = redundancy(p.tier, M.dcN, 'plant');
      if (cool === 'IMM') M.tanks = ceil(liquidKW / 100);
    }
    M.waterDay = itKW * (num(p.targetOcc, 90) / 100) * 24 * m.wue / 1000;
    M.waterStore = M.waterDay / 24 * Math.max(12, p.fuelH);
    M.cp = coolParams(p); M.model = coolModel(airTech, M.cp, L, chwLoad || (airKW + greyHeat), airKW);
    R.me = M;

    /* ------------------------------------------------ space */
    var stdArea = (stdW / 1000) * (stdD / 1000 + 1.2) * 1.8;
    var hdArea = ((hp.w || 600) / 1000) * ((hp.d || 1200) / 1000 + 1.2) * 1.8 * (hp.id === 'NV-KYBER' ? 1 : 1) + (liquidKW > 0 ? 0.8 : 0);
    var ws = stdR * stdArea + hdR * hdArea;
    var halls = Math.max(ceil(ws / 1500), ceil(itMW / (liquidKW > 0 ? 10 : 4)));
    var tierE = { 1: 0.6, 2: 0.8, 3: 1.0, 4: 1.6 }[p.tier];
    var elecRoom = itMW * (p.battery === 'LI' ? 200 : 280) * tierE + 80 + 60 * ceil(itMW / 10);
    var mechRoom = itMW * ({ DX: 10, ACCH: 30, WCCH: 90, IEC: 80, DLC: 100, IMM: 60 }[cool] || 90) + 40;
    var support = 400 + 40 * itMW;
    var gfa = (ws + elecRoom + mechRoom + support) * 1.15;
    var footprint = gfa / p.floors;
    var yard = (R.el.genTotal * 75) + (R.el.txTotal * 30) + (fuelL / 1000 / 2.5 * 1.5) + (bess ? bess.area : 0);
    if (airTech === 'WCCH') yard += M.rejKW * 0.025;
    if (airTech === 'ACCH') yard += chwLoad * 0.04;
    if (liquidKW > 0) yard += liquidKW * 1.05 * 0.05;
    var subst = hv.kv === 20 ? 150 : (hv.kv === 70 ? 2500 : (hv.kv === 150 ? (mva > 120 ? 8000 : 4000) : (hv.kv === 500 ? 15000 : 10000)));
    var siteNeed = Math.max(footprint / (clamp(p.kdb, 20, 90) / 100), (footprint + yard + subst) * 1.6);
    var raised = p.raised === 'YES' || (p.raised !== 'NO' && avgDens <= 10 && itMW < 30 && liquidKW === 0);
    var heavy = Math.max(hdR > 0 ? (hp.kg || 0) : 0, sp.kg || 0);
    var floorLoad = (heavy >= 1300 || cap.maxDens >= 40) ? 25 : ((heavy >= 1000 || avgDens >= 15) ? 20 : 15);
    R.sp = { stdArea: stdArea, hdArea: hdArea, rackArea: ws / racks, ws: ws, halls: halls, elecRoom: elecRoom, mechRoom: mechRoom, support: support, gfa: gfa,
             footprint: footprint, yard: yard, subst: subst, siteNeed: siteNeed, raised: raised, siteOK: !(p.siteArea > 0 && p.siteArea < siteNeed),
             clearH: raised ? '≥ 4.5 m + 0.6–1.0 m raised floor' : (liquidKW > 0 ? '≥ 6.0 m (overhead busway, trays, liquid piping)' : '≥ 5.5 m (overhead services)'),
             clearHzh: raised ? '≥4.5 m+0.6–1.0 m架空地板' : (liquidKW > 0 ? '≥6.0 m（上走线母线、桥架、液冷管道）' : '≥5.5 m（机电上走线）'),
             floorLoad: floorLoad, heavyRack: heavy };

    /* ------------------------------------------------ fire / security / monitoring */
    var bigHall = p.hallPreaction === true || ((p.type === 'HYPER' || p.type === 'WHOLE' || p.type === 'AI') && itMW >= 20);
    var vol = ws * 4.5;
    R.fs = {
      suppression: bigHall
        ? ['Study basis for halls: aspirating smoke detection and pre-action sprinklers. Verify interlocks with the fire engineer. Size MMR and utility-room agent systems separately.', '机房方案采用吸气式感烟探测与预作用喷淋。联锁须由消防工程师核实。互联室与公用设备间灭火剂另行计算。']
        : ['Clean-agent (FK-5-1-12 / HFC-227ea) or inert-gas (IG-541) total flooding in white space, MMR and electrical rooms, plus pre-action sprinklers where the AHJ requires.', '白区、运营商交汇间及电气室采用洁净气体（全氟己酮/七氟丙烷）或惰性气体（IG-541）全淹没灭火，并按消防主管部门要求增设预作用喷淋。'],
      gasZones: bigHall ? 0 : ceil(ws / 800), agentKg: bigHall ? 0 : vol * K.AGENT_KG_M3, vol: vol,
      asd: ceil(ws / K.ASD_M2) + ceil((elecRoom + mechRoom) / 2000),
      cams: Math.round(60 + 45 * Math.min(itMW, 200) + 15 * Math.max(0, itMW - 200) + 2 * racks / 10), readers: Math.round(30 + 6 * halls + 2 * Math.min(itMW, 200)),
      bmsPts: Math.round(400 + 450 * itMW), meters: Math.round(20 + R.el.txTotal * 12 + R.el.upsTotal * 4 + busways * 2), securityLayers: p.tier >= 3 ? 7 : 5
    };

    /* ------------------------------------------------ staffing */
    var facPosts, secPosts, nocPosts, mgmt;
    if (itMW < 0.5) { facPosts = 0.4; secPosts = 0.2; nocPosts = 0; mgmt = 1; }
    else if (itMW < 2) { facPosts = 1; secPosts = 1; nocPosts = 0; mgmt = 2; }
    else {
      facPosts = { 1: 1, 2: 1, 3: 2, 4: 3 }[p.tier] + Math.floor(itMW / 10); secPosts = (p.tier === 1 ? 1 : 2) + Math.floor(itMW / 20);
      nocPosts = 1 + Math.floor(itMW / 30); mgmt = 3 + itMW / 20 + (type.rev === 'lease' ? 2 : 0);
    }
    var fte = Math.max(2, Math.round((facPosts + secPosts + nocPosts) * 5.2 + mgmt));
    R.staff = { fac: facPosts * 5.2, sec: secPosts * 5.2, noc: nocPosts * 5.2, mgmt: mgmt, fte: fte };

    /* ------------------------------------------------ CAPEX */
    var scaleF = itMW < 1 ? 1.45 : (itMW < 5 ? 1.18 : (itMW < 20 ? 1.05 : (itMW < 50 ? 1.0 : (itMW < 100 ? 0.95 : (itMW < 300 ? 0.9 : 0.87)))));
    var base = p.capexOverride > 0 ? p.capexOverride : ID_CAPEX * (L.capexF || 1);
    var perMW = base * TIER_CAPEX[p.tier] * scaleF * (COOL_CAPEX[cool] || 1) * (p.prefab ? 1.03 : 1);
    var facility = itMW * perMW * 1e6;
    var utility = hv.cost;
    var landArea = p.siteArea > 0 ? p.siteArea : siteNeed;
    var land = landArea * p.landPrice;
    var cont = (facility + utility) * p.contingency / 100;
    var itHW = p.includeIT ? itKW * p.itCostKW : 0;
    var bessCapex = bess ? bess.capex : 0;
    var total = facility + utility + land + cont + itHW + bessCapex;
    var bd = BREAKDOWN.map(function (b) {
      var sh = b[3];
      if (cool === 'DLC' || cool === 'IMM') { if (b[0] === 'ME') sh += 0.04; if (b[0] === 'CS') sh -= 0.03; if (b[0] === 'EL') sh -= 0.01; }
      return { id: b[0], en: b[1], zh: b[2], share: sh, usd: facility * sh };
    });
    R.capex = { perMW: perMW, base: base, scaleF: scaleF, facility: facility, utility: utility, land: land, landArea: landArea, cont: cont,
                itHW: itHW, bess: bessCapex, total: total, breakdown: bd, perKW: (facility + utility + cont) / itKW };

    /* ------------------------------------------------ OPEX (stabilised) */
    var occ = clamp(num(p.targetOcc, 90), 10, 100) / 100;
    var energyMWh = itKW * occ * 8760 * pueAt(occ) / 1000;
    /* the renewable share (REF, ISO/IEC 30134-3) counts on-site solar first; retired certificates cover the rest */
    var pvMWh = Math.min(energyMWh, Math.max(0, p.pvKWp) * K.PV_YIELD / 1000), recMWh = Math.max(0, energyMWh * clamp(p.renewable, 0, 100) / 100 - pvMWh);
    var recUSD = recMWh * (DB.idRec || 35000) / p.fx;
    // Daily time shifting. Price the charging energy including losses. A flat
    // or owner-entered blended price alone provides no defensible WBP spread.
    var bessSave = 0, rate = DB.tariffBasis(hv.kv,mva);
    if (bess && rate.k>1 && !hv.intl && !(p.ov && p.ov.tariffIDR) && Math.abs(p.tariffIDR-rate.eff)<.01) {
      var eta=DB.tariffExample.roundTrip;
      var dailyDelivered=Math.min(bess.mwh,Math.min(bess.mw,energyMWh/8760)*rate.peakHours);
      bessSave=dailyDelivered*1000*365*Math.max(0,rate.lwbp*(rate.k-1/eta))/p.fx;
    }
    var opex = { energy: energyMWh * 1000 * tariff, maint: 0.012 * facility + (bess ? 0.015 * bessCapex : 0), staff: fte * p.staffCost, insurance: 0.0025 * facility,
                 water: M.waterDay * 365 * p.waterPrice, other: 0.0025 * facility, rec: recUSD, bessSave: -bessSave };
    opex.total = opex.energy + opex.maint + opex.staff + opex.insurance + opex.water + opex.other + opex.rec + opex.bessSave;
    opex.energyMWh = energyMWh;
    opex.pvMWh = pvMWh; opex.recMWh = recMWh; opex.ref = energyMWh > 0 ? Math.min(1, (pvMWh + recMWh) / energyMWh) : 0;
    opex.co2t = Math.max(0, energyMWh - pvMWh - recMWh) * p.gridEF;
    R.opex = opex;

    R.gimp = gridImpact(p, R);
    R.sched = schedule(p, itMW, mva, cool, hv.lead);
    R.fin = finance(p, R, itKW, facility + bessCapex, utility, land, cont, itHW, pueAt, opex, tariff);
    R.reqs = requirements(p, R);
    R.risks = risks(p, R);
    R.standards = DB.standards.filter(function (s) { return s.r === 'INT' || s.r === 'ID' || s.r === 'US'; });
    R.boq = boq(p, R);
    R.similar = similar(p, itMW);
    return R;
  }

  /* ---------------------------------------------------------- finance */
  function finance(p, R, itKW, facility, utility, land, cont, itHW, pueAt, op, tariff) {
    /* Timeline aligned with the schedule: phase 1 is Ready-for-Service in year Y1 (≈ programme months / 12);
       land + utility at year 0, phase-1 cost spread over years 0…Y1-1 with rising weights 1:2:…:Y1;
       later phases are built one year before their capacity comes on line.
       Shared campus infrastructure (≈ 25% of facility cost when phased) is built with phase 1.
       The analysis covers p.life operating years after phase-1 RFS. */
    var P = p.phases, Y1 = clamp(Math.round(((R.sched && R.sched.total) || 12) / 12), 1, 6), years = Y1 - 1 + p.life, rows = [];
    var common = P > 1 ? 0.25 : 0, sh1 = common + (1 - common) / P, shN = (1 - common) / P, fcont = facility + cont, capexYear = {}, capYear = {};
    function addCap(y, v) { capexYear[y] = (capexYear[y] || 0) + v; }
    var iv = Math.max(1, Math.round(p.phaseInterval || 1)), wsum = Y1 * (Y1 + 1) / 2;
    addCap(0, utility + land);
    var ph1 = fcont * sh1 + itHW / P;
    for (var j = 0; j < Y1; j++) addCap(j, ph1 * (j + 1) / wsum); /* rising spend: design & deposits early, construction late */
    capYear[Y1] = itKW / P;
    for (var k = 1; k < P; k++) {
      var y = Y1 + k * iv;
      addCap(y - 1, fcont * shN + itHW / P);
      capYear[y] = (capYear[y] || 0) + itKW / P;
    }
    var occT = clamp(num(p.targetOcc, 90), 10, 100) / 100;
    var built = 0, cum = 0, npv = 0, cfs = [], dep = [], pvCost = 0, pvCostXE = 0, pvKWm = 0, pvLeaseAlt = 0, payback = null, r = p.wacc / 100;
    for (var t = 0; t <= years; t++) {
      built += capYear[t] || 0;
      var capex = capexYear[t] || 0;
      if (capex > 0) dep.push({ start: Math.max(t + 1, Y1), amt: (capex - (t === 0 ? land : 0)) / 15 });
      var absorbed = t < Y1 ? 0 : Math.min(1, (t - Y1 + 1) / Math.max(1, p.rampYears)) * occT * itKW;
      var used = Math.min(absorbed, built * occT), util = built > 0 ? used / built : 0;
      var energyMWh = used > 0 ? used * 8760 * pueAt(Math.max(util, 0.1)) / 1000 : 0;
      var energy = energyMWh * 1000 * tariff;
      var bShare = built / itKW;
      var fixed = built <= 0 ? (t === Y1 - 1 ? op.staff * 0.3 : 0) /* pre-opening team */
        : (op.maint + op.insurance + op.other + op.bessSave) * bShare + op.staff * (0.6 + 0.4 * bShare) + op.water * (used / (itKW * occT)) + op.rec * (used / (itKW * occT));
      var opexT = energy + fixed, rev = 0;
      if (p.revModel === 'lease') rev = used * p.price * 12 + energy * (1 + p.markup / 100) * 0.95;
      var ebitda = rev - opexT;
      var depT = dep.reduce(function (s, d) { return s + (t >= d.start && t < d.start + 15 ? d.amt : 0); }, 0);
      var taxT = p.revModel === 'lease' ? Math.max(0, (ebitda - depT) * p.tax / 100) : 0;
      var cf = ebitda - taxT - capex, df = Math.pow(1 + r, -t);
      npv += cf * df; cum += cf;
      if (payback === null && t >= Y1 && cum >= 0) payback = t;
      pvCost += (capex + opexT) * df; pvCostXE += (capex + opexT - energy) * df; pvKWm += used * 12 * df; pvLeaseAlt += (used * p.price * 12 + energy) * df;
      cfs.push(cf);
      rows.push({ t: t, year: p.startYear + t, built: built, used: used, util: util, capex: capex, rev: rev, energy: energy, opex: opexT, ebitda: ebitda, dep: depT, tax: taxT, cf: cf, cum: cum });
    }
    var last = rows[rows.length - 1];
    var tv = p.revModel === 'lease' ? Math.max(0, last.ebitda) * Math.max(0, p.exitMult) : 0;
    var cfsTV = cfs.slice(); cfsTV[cfsTV.length - 1] += tv;
    return { rows: rows, rfsT: Y1, npv: npv, npvTV: npv + tv * Math.pow(1 + r, -years), tv: tv, irr: irr(cfs), irrTV: irr(cfsTV), payback: payback,
             lcoc: pvKWm > 0 ? pvCostXE / pvKWm : 0, lcocAll: pvKWm > 0 ? pvCost / pvKWm : 0, tcoPV: pvCost, leaseAltPV: pvLeaseAlt };
  }
  function irr(cfs) {
    function f(rate) { var s = 0; for (var i = 0; i < cfs.length; i++) s += cfs[i] / Math.pow(1 + rate, i); return s; }
    var lo = -0.95, hi = 1.0, flo = f(lo), fhi = f(hi);
    if (flo * fhi > 0) return null;
    for (var i = 0; i < 200; i++) { var mid = (lo + hi) / 2, fm = f(mid); if (Math.abs(fm) < 1) return mid; if (flo * fm < 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; } }
    return (lo + hi) / 2;
  }

  /* ---------------------------------------------------------- schedule */
  function schedule(p, itMW, mva, cool, lead) {
    var giant = itMW >= 200, big = itMW >= 30, med = itMW >= 5;
    var pre = giant ? 8 : (big ? 6 : (med ? 4 : 3)), permit = giant ? 15 : (big ? 12 : (med ? 9 : 6)), design = giant ? 10 : (big ? 9 : (med ? 7 : 5));
    var proc = giant ? 20 : (big ? 16 : (med ? 12 : 9)), cons = giant ? 22 : (big ? 20 : (med ? 15 : (itMW >= 1 ? 11 : 8)));
    if (p.prefab) cons = Math.round(cons * 0.75);
    var cx = big ? 4 : (med ? 3 : 2), util = lead || (mva > 300 ? 36 : (mva > 30 ? 24 : (mva > 2 ? 12 : 6)));
    var T = [];
    function add(en, zh, s, d, c) { T.push({ en: en, zh: zh, s: s, d: d, c: c }); return s + d; }
    var e1 = add('Feasibility, site selection & land', '可行性研究、选址及土地', 0, pre, 'plan');
    var e2 = add('Concept, schematic & detailed design', '概念、方案及详细设计', e1, design, 'design');
    add('Permits (OSS-RBA, PKKPR, AMDAL/UKL-UPL, PBG)', '许可（OSS-RBA、PKKPR、AMDAL/UKL-UPL、PBG）', e1 - 1, permit, 'permit');
    var uEnd = add('PLN connection agreement & energisation', 'PLN接入协议及送电', e1, util + Math.round(design / 2), 'permit');
    var pS = e1 + Math.round(design * 0.5), pEnd = add('Procurement of long-lead equipment', '长周期设备采购', pS, proc, 'proc');
    var cEnd = add('Construction & MEP installation', '施工及机电安装', e2 - 1, cons, 'build');
    var cxS = Math.max(cEnd - 1, pEnd, uEnd), cxEnd = add('Testing & commissioning (L1–L5)', '测试与调试（L1–L5）', cxS, cx, 'cx');
    add('Ready for Service — Phase 1', '第一期投产', cxEnd, 1, 'rfs');
    return { tasks: T, total: cxEnd + 1, rfsYear: p.startYear + Math.floor((cxEnd + 1) / 12) };
  }

  /* ------------------------------------------------------ requirements */
  function requirements(p, R) {
    var L = [], el = R.el, me = R.me, sp = R.sp, c = R.cap;
    function add(cat, en, zh) { L.push({ cat: cat, en: en, zh: zh }); }
    add('GEN', 'Design IT capacity ' + fmt(c.itMW, 2) + ' MW across ' + fmt(c.racks) + ' racks (avg ' + fmt(c.avgDens, 1) + ' kW/rack), delivered in ' + p.phases + ' phase(s) of ≈ ' + fmt(c.phaseMW, 1) + ' MW.',
        '设计IT容量' + fmt(c.itMW, 2) + ' MW，共' + fmt(c.racks) + '个机柜（平均' + fmt(c.avgDens, 1) + ' kW/柜），分' + p.phases + '期建设，每期约' + fmt(c.phaseMW, 1) + ' MW。');
    add('GEN', 'IT platforms: ' + fmt(c.stdR) + ' standard racks (' + R.stdP.en + ', ' + fmt(c.sd, 1) + ' kW)' + (c.hdR ? ' + ' + fmt(c.hdR) + ' high-density racks (' + R.hdP.en + ', ' + fmt(c.hd, 0) + ' kW).' : '.'),
        'IT平台：' + fmt(c.stdR) + '个标准机柜（' + R.stdP.zh + '，' + fmt(c.sd, 1) + ' kW）' + (c.hdR ? '+' + fmt(c.hdR) + '个高密度机柜（' + R.hdP.zh + '，' + fmt(c.hd, 0) + ' kW）。' : '。'));
    add('GEN', 'Target ' + c.tier.en + ' (≈ TIA-942 ' + c.tier.tia + ', SNI 8799 ' + c.tier.sni + ', EN 50600 ' + c.tier.en50600 + ').',
        '目标等级' + c.tier.zh + '（约对应TIA-942 ' + c.tier.tia + '、SNI 8799 ' + c.tier.sni + '、EN 50600 ' + c.tier.en50600 + '）。');
    var hv = el.hv;
    add('EL', 'PLN supply ≈ ' + fmt(el.mva, 1) + ' MVA maximum demand via ' + el.volt[0] + '; ' + hv.circ + ' incoming circuit(s)' + (p.tier >= 3 ? ' (N-1) from diverse substations.' : '.'),
        'PLN最大需量约' + fmt(el.mva, 1) + ' MVA，' + el.volt[1] + '；' + hv.circ + '回进线' + (p.tier >= 3 ? '（N-1），来自不同变电站。' : '。'));
    if (hv.kv > 20) add('EL', hv.name + ' GIS (Ur ' + hv.ur + ' kV, ' + hv.ik + ' kA, ' + fmt(hv.busA) + ' A, ' + hv.scheme[0].toLowerCase() + ')' + (hv.ibt ? '; ' + hv.ibt.total + ' × ' + hv.ibt.mva + ' MVA ' + hv.ibt.ratio + ' interbus transformers' : '') +
        '; ' + hv.ht.total + ' × ' + hv.ht.mva + ' MVA ' + hv.ht.ratio + ' (' + hv.ht.lab + ')' + ' transformers; ' + hv.mv.boards + ' × 24 kV switchboard(s) ' + fmt(hv.mv.busA) + ' A / ' + hv.mv.ik + ' kA. Substation scope and hand-over per the PLN connection agreement.',
        hv.name + ' GIS（Ur ' + hv.ur + ' kV，' + hv.ik + ' kA，' + fmt(hv.busA) + ' A，' + hv.scheme[1] + '）' + (hv.ibt ? '；' + hv.ibt.total + '台' + hv.ibt.mva + ' MVA ' + hv.ibt.ratio + '联络变压器' : '') +
        '；' + hv.ht.total + '台' + hv.ht.mva + ' MVA ' + hv.ht.ratio + ' (' + hv.ht.lab + ')' + '主变压器；' + hv.mv.boards + '段24 kV开关柜' + fmt(hv.mv.busA) + ' A/' + hv.mv.ik + ' kA。变电站范围及移交按PLN接入协议。');
    var gi = R.gimp;
    if (gi) add('EL', 'PLN connection studies (Grid Code CC 5.1 feasibility / grid impact study, ≈ ' + gi.months + ' months; PLN reply ≤ 30 days): fault level at the connection point ≈ ' + fmt(gi.pccIk, 1) + ' kA (' + fmt(gi.ssc, 0) + ' MVA, Isc/IL ≈ ' + fmt(gi.scr, 0) + '); harmonic current ≤ ' + fmt(gi.tddLimit, 1) + ' % TDD, voltage THD ≤ ' + gi.thdLim[1] + ' %; power factor ' + gi.pfReq + '; voltage steps ≤ 2 % repetitive / 3 % infrequent; flicker Pst ≤ ' + (gi.kv >= 66 ? '0.8' : '1.0') + (gi.clearMs ? '; protection clearing ≤ ' + gi.clearMs + ' ms' : '') + '.',
        'PLN接入研究（电网规范CC 5.1可行性/电网影响研究，约' + gi.months + '个月；PLN 30天内答复）：接入点短路电流约' + fmt(gi.pccIk, 1) + ' kA（' + fmt(gi.ssc, 0) + ' MVA，Isc/IL约' + fmt(gi.scr, 0) + '）；谐波电流TDD≤' + fmt(gi.tddLimit, 1) + '%，电压THD≤' + gi.thdLim[1] + '%；功率因数滞后0.9至超前0.9；电压阶跃重复≤2%、偶发≤3%；闪变Pst≤' + (gi.kv >= 66 ? '0.8' : '1.0') + (gi.clearMs ? '；保护切除≤' + gi.clearMs + ' ms' : '') + '。');
    add('EL', 'Generators: ' + el.genTotal + ' × ' + el.genSize + ' kWe (' + el.genLabel + '), continuous (COP/DCC) rating; on-site fuel ' + p.fuelH + ' h ≈ ' + fmt(el.fuelL / 1000, 0) + ' m³.',
        '发电机：' + el.genTotal + '台×' + el.genSize + ' kWe（' + el.genLabel + '），持续功率；现场储油' + p.fuelH + ' h，约' + fmt(el.fuelL / 1000, 0) + ' m³。');
    add('EL', 'UPS: ' + el.upsTotal + ' × ' + el.upsSize + ' kW (' + el.upsLabel + '), ' + p.upsMin + ' min with ' + (p.battery === 'LI' ? 'Li-ion (LFP)' : 'VRLA') + ' ≈ ' + fmt(el.battKWh, 0) + ' kWh.',
        'UPS：' + el.upsTotal + '台×' + el.upsSize + ' kW（' + el.upsLabel + '），后备' + p.upsMin + ' min，' + (p.battery === 'LI' ? '锂电（LFP）' : '阀控铅酸') + '约' + fmt(el.battKWh, 0) + ' kWh。');
    if (el.bess) add('EL', 'BESS: ' + fmt(el.bess.mw, 1) + ' MW / ' + fmt(el.bess.mwh, 1) + ' MWh LFP (' + el.bess.containers + ' containers) for load smoothing / peak shaving / grid support.',
        '储能：' + fmt(el.bess.mw, 1) + ' MW/' + fmt(el.bess.mwh, 1) + ' MWh磷酸铁锂（' + el.bess.containers + '个集装箱），用于负荷平抑/削峰/电网支撑。');
    add('EL', 'Transformers ' + el.txTotal + ' × ' + el.txSize + ' kVA (' + el.txLabel + '); IT distribution by ' + (el.useBusway ? el.busways + ' busway runs (' + el.bwA + ' A)' : el.pdus + ' floor PDUs') + '; ' + el.feedsPerRack + ' power feed(s) per rack.',
        '变压器' + el.txTotal + '台×' + el.txSize + ' kVA（' + el.txLabel + '）；IT配电采用' + (el.useBusway ? el.busways + '条插接母线（' + el.bwA + ' A）' : el.pdus + '台落地PDU') + '；每柜' + el.feedsPerRack + '路供电。');
    add('ME', 'Cooling: ' + R.cool.obj.en + '; total heat ≈ ' + fmt(me.totalHeat / 1000, 1) + ' MW (' + fmt(me.tr, 0) + ' RT); ' + fmt(R.cool.liquidShare * 100, 0) + '% of IT heat to liquid.',
        '制冷：' + R.cool.obj.zh + '；总散热量约' + fmt(me.totalHeat / 1000, 1) + ' MW（' + fmt(me.tr, 0) + '冷吨）；' + fmt(R.cool.liquidShare * 100, 0) + '%的IT热量由液冷带走。');
    if (me.chN) add('ME', 'Chillers ' + (me.chN + me.chR) + ' × ' + fmt(me.chSize, 0) + ' kW (' + me.chLabel + ')' + (me.ctN ? ', cooling towers ' + (me.ctN + me.ctR) + ' cells' : '') + (me.tesM3 ? ', thermal storage ≈ ' + fmt(me.tesM3, 0) + ' m³' : '') + '.',
        '冷水机组' + (me.chN + me.chR) + '台×' + fmt(me.chSize, 0) + ' kW（' + me.chLabel + '）' + (me.ctN ? '，冷却塔' + (me.ctN + me.ctR) + '格' : '') + (me.tesM3 ? '，蓄冷罐约' + fmt(me.tesM3, 0) + ' m³' : '') + '。');
    if (me.cduN) add('ME', 'Liquid cooling: ' + (me.cduN + me.cduR) + ' × ' + me.cduSize + ' kW CDUs, illustrative TCS 35–45 °C, ' + (me.dcN + me.dcR) + ' dry-cooler / tower units for the warm-water loop.',
        '液冷：' + (me.cduN + me.cduR) + '台×' + me.cduSize + ' kW CDU，TCS 30–40 °C，温水环路配' + (me.dcN + me.dcR) + '台干冷器/冷却塔。');
    add('ME', 'Server inlet 18–27 °C (ASHRAE); estimated annual PUE ' + fmt(R.eff.pue, 2) + ' (design-day ' + fmt(R.eff.puePeak, 2) + '); WUE ≈ ' + fmt(R.eff.wue, 2) + ' L/kWh.',
        '服务器进风18–27 °C（ASHRAE）；预计年均PUE ' + fmt(R.eff.pue, 2) + '（设计日' + fmt(R.eff.puePeak, 2) + '）；WUE约' + fmt(R.eff.wue, 2) + ' L/kWh。');
    add('CS', 'White space ≈ ' + fmt(sp.ws, 0) + ' m² in ' + sp.halls + ' hall(s); GFA ≈ ' + fmt(sp.gfa, 0) + ' m² on ' + p.floors + ' floor(s); site ≈ ' + fmt(sp.siteNeed / 10000, 2) + ' ha.',
        '白区约' + fmt(sp.ws, 0) + ' m²，' + sp.halls + '个机房；总建筑面积约' + fmt(sp.gfa, 0) + ' m²，' + p.floors + '层；用地约' + fmt(sp.siteNeed / 10000, 2) + '公顷。');
    add('CS', 'Floor live load ≥ ' + sp.floorLoad + ' kN/m² (heaviest rack ≈ ' + fmt(sp.heavyRack, 0) + ' kg); clear height ' + sp.clearH + '; seismic design to SNI 1726:2019 (' + p.seismic + ' hazard).',
        '楼面活荷载≥' + sp.floorLoad + ' kN/m²（最重机柜约' + fmt(sp.heavyRack, 0) + ' kg）；净高' + sp.clearHzh + '；按SNI 1726:2019抗震设计（' + ({ low: '低', med: '中', high: '高' }[p.seismic] || p.seismic) + '风险）。');
    add('FS', R.fs.suppression[0], R.fs.suppression[1]);
    add('SC', R.fs.securityLayers + '-layer physical security; ≈ ' + R.fs.cams + ' cameras (≥ 90-day retention), ≈ ' + R.fs.readers + ' access-controlled doors.',
        R.fs.securityLayers + '层物理安防；约' + R.fs.cams + '台摄像机（录像≥90天），约' + R.fs.readers + '个门禁门。');
    add('MC', 'BMS (≈ ' + fmt(R.fs.bmsPts) + ' points), EPMS (≈ ' + R.fs.meters + ' meters), DCIM with PUE, CER, WUE, CUE, REF and ERF dashboards (ISO/IEC 30134).',
        'BMS（约' + fmt(R.fs.bmsPts) + '点）、EPMS（约' + R.fs.meters + '块表计）、DCIM提供PUE、CER、WUE、CUE、REF及ERF仪表盘（ISO/IEC 30134）。');
    add('MC', 'KPI metering for PUE category ' + p.pueCat + ' (ISO/IEC 30134-2:2026): IT energy read at the ' + ['UPS output', el.useBusway ? 'busway output' : 'PDU output', 'rack PDU'][p.pueCat - 1] + ', kWh meters on every incomer and generator, heat and water meters on the cooling plant, monthly totals on a rolling 12 months.',
        '按PUE类别' + p.pueCat + '（ISO/IEC 30134-2:2026）配置指标计量：IT电量在' + ['UPS输出端', el.useBusway ? '母线输出端' : 'PDU输出端', '机架PDU处'][p.pueCat - 1] + '计量，各路进线及发电机装设电能表，制冷系统装设热量表及水表，按滚动12个月逐月累计。');
    add('OPS', 'Operations ≈ ' + R.staff.fte + ' FTE for 24/7 coverage; licensing via OSS-RBA (KBLI 63102), PSE registration, PBG/SLF and environmental approval.',
        '运营约' + R.staff.fte + '人实现7×24覆盖；通过OSS-RBA办理许可（KBLI 63102）、PSE登记、PBG/SLF及环境审批。');
    return L;
  }

  /* ------------------------------------------------------------- risks */
  function risks(p, R) {
    var L = [], c = R.cap, coolObj = R.cool.obj;
    function add(lv, en, zh, men, mzh) { L.push({ lv: lv, en: en, zh: zh, m: [men, mzh] }); }
    var lim = coolLimit(R.cool.tech, c, R.stdP, R.hdP);
    if (c.maxDens > lim && lim > 0) add('H', 'Rack density ' + fmt(c.maxDens, 0) + ' kW exceeds the practical limit of ' + coolObj.en + ' (≈ ' + lim + ' kW/rack).', '机柜密度' + fmt(c.maxDens, 0) + ' kW超出' + coolObj.zh + '的实际上限（约' + lim + ' kW/柜）。', 'Adopt direct liquid cooling or rear-door heat exchangers for high-density racks.', '高密度机柜采用冷板液冷或背板换热。');
    if ((R.cool.tech === 'DLC' || R.cool.tech === 'IMM') && lim === 0) add('H', 'The selected IT platforms are air-cooled — ' + coolObj.en + ' needs liquid-ready servers.', '所选IT平台为风冷——' + coolObj.zh + '需要支持液冷的服务器。', 'Choose cold-plate (DLC-ready) platforms or an air-based cooling system.', '选择支持冷板液冷的平台或风冷系统。');
    if (c.hdR > 0 && R.hdP.cool === 'DLC' && R.cool.tech !== 'DLC' && R.cool.tech !== 'IMM') add('H', R.hdP.en + ' requires direct-to-chip liquid cooling, but the selected cooling is air-based.', R.hdP.zh + '需要冷板液冷，但所选制冷为风冷。', 'Select direct liquid cooling (CDU + warm-water loop).', '选择冷板液冷（CDU+温水环路）。');
    if (R.hdP.provisional && c.hdR > 0) add('M', R.hdP.en + ' specifications are provisional (roadmap product).', R.hdP.zh + '规格为暂定（路线图产品）。', 'Design power/cooling headroom and confirm with the vendor before freezing the BoD.', '预留电力/制冷余量，冻结设计依据前与厂商确认。');
    if (!R.sp.siteOK) add('H', 'Available site (' + fmt(p.siteArea / 10000, 2) + ' ha) is smaller than required (' + fmt(R.sp.siteNeed / 10000, 2) + ' ha).', '可用场地（' + fmt(p.siteArea / 10000, 2) + '公顷）小于需求（' + fmt(R.sp.siteNeed / 10000, 2) + '公顷）。', 'Increase storeys, move plant to roof, reduce phases or acquire adjacent land.', '增加层数、设备上屋面、减少分期或购置相邻土地。');
    if (!R.el.gridOK) add('H', 'PLN capacity offered (' + fmt(p.gridMVA, 1) + ' MVA) is below maximum demand (' + fmt(R.el.mva, 1) + ' MVA).', 'PLN可供容量（' + fmt(p.gridMVA, 1) + ' MVA）低于最大需量（' + fmt(R.el.mva, 1) + ' MVA）。', 'Negotiate staged capacity with PLN, phase the build, or add on-site generation / BESS.', '与PLN协商分期供电、分期建设或增设现场发电/储能。');
    if (p.tier >= 3 && p.fuelH < 12) add('H', 'Fuel autonomy below 12 h does not meet Uptime Tier III/IV.', '燃油自持低于12 h，不满足Uptime Tier III/IV。', 'Increase bulk storage to ≥ 12 h at N load.', '将储油提高至N负荷下≥12 h。');
    if (R.cool.tech === 'IEC' && R.L.cls === 'TROP') add('H', 'Indirect evaporative cooling performs poorly in lowland tropical climates (design wet-bulb ≈ ' + R.L.wb + ' °C).', '间接蒸发冷却在低地热带气候（设计湿球约' + R.L.wb + ' °C）下效果差。', 'Use water-cooled chillers with elevated chilled water, or liquid cooling.', '采用高温冷冻水的水冷冷机或液冷。');
    if (p.waterScarce && (R.cool.airTech === 'WCCH' || R.cool.tech === 'IEC')) add('H', 'Selected cooling uses significant water (WUE ≈ ' + fmt(R.eff.wue, 2) + ' L/kWh) at a water-constrained site.', '所选制冷耗水量大（WUE约' + fmt(R.eff.wue, 2) + ' L/kWh），而场地水源受限。', 'Prefer air-cooled chillers or closed-loop liquid cooling with dry coolers; secure recycled water.', '优先风冷冷机或闭式液冷+干冷器；落实再生水。');
    if (p.targetPUE > 0 && R.eff.pue > p.targetPUE + 0.02) add('M', 'Estimated PUE ' + fmt(R.eff.pue, 2) + ' is above the target ' + fmt(p.targetPUE, 2) + '.', '预计PUE ' + fmt(R.eff.pue, 2) + '高于目标' + fmt(p.targetPUE, 2) + '。', 'Raise supply temperatures, eco-mode UPS, liquid cooling or highland siting.', '提高供水/送风温度、UPS节能模式、液冷或高原选址。');
    if (c.type.id === 'AI') add('M', 'Synchronous GPU load swings (tens of % within seconds) stress UPS, generators and the PLN grid.', 'GPU同步负荷波动（数秒内数十个百分点）冲击UPS、发电机及PLN电网。', R.el.bess ? 'BESS included for smoothing; confirm ramp-rate limits with PLN.' : 'Add BESS / UPS buffering and agree ramp-rate limits with PLN.', R.el.bess ? '已配置储能平抑；与PLN确认爬坡率限值。' : '增设储能/UPS缓冲并与PLN约定爬坡率限值。');
    if (p.battery === 'LI' || R.el.bess) add('M', 'Lithium-ion batteries / BESS introduce thermal-runaway fire risk.', '锂电池/储能存在热失控火灾风险。', 'LFP chemistry, UL 9540A-tested systems, off-gas detection and NFPA 855 separation.', '采用磷酸铁锂、UL 9540A测试系统、逸出气体探测及NFPA 855间距。');
    var hv = R.el.hv, gEn = R.grid ? R.grid.en : '', gZh = R.grid ? R.grid.zh : '';
    if (hv.kv > 20) add('M', 'The ' + hv.name + ' connection needs a dedicated GIS substation' + (hv.ibt ? ' with ' + hv.ibt.ratio + ' interbus transformers' : '') + ' and ≈ ' + hv.lead + ' months of PLN works.', hv.name + '接入需专用GIS变电站' + (hv.ibt ? '及' + hv.ibt.ratio + '联络变压器' : '') + '，PLN工程约需' + hv.lead + '个月。', 'Start the PLN application (SLO, PJBTL) at feasibility; consider phased energisation.', '可研阶段即启动PLN申请（SLO、供电协议）；考虑分期送电。');
    if (hv.asm.c === 'no' && !hv.intl && hv.avail) add('H', hv.name + ': ' + hv.asm.en, hv.name + '：' + hv.asm.zh, 'Use the recommended ' + kvName(hv.rule) + ' connection.', '采用建议的' + kvName(hv.rule) + '接入。');
    else if (hv.asm.c === 'opt' && hv.kv !== hv.rule) add('L', hv.name + ' (instead of the rule ' + kvName(hv.rule) + '): ' + hv.asm.en, hv.name + '（规则值为' + kvName(hv.rule) + '）：' + hv.asm.zh, 'Confirm the choice with PLN in the connection evaluation request.', '在接入评估申请中与PLN确认该方案。');
    else if (hv.asm.c === 'opt' && hv.circ > 3) add('M', hv.asm.en, hv.asm.zh, 'Plan several substations / connection points with PLN (RUPTL).', '与PLN（RUPTL）规划多座变电站/接入点。');
    var gi = R.gimp;
    if (gi) {
      if (gi.tdd > gi.tddLimit) add('M', 'Estimated harmonic current distortion ' + fmt(gi.tdd, 1) + ' % TDD exceeds the Grid Code limit ' + fmt(gi.tddLimit, 1) + ' % at ' + hv.name + ' (Isc/IL ≈ ' + fmt(gi.scr, 0) + ').', '估算谐波电流畸变' + fmt(gi.tdd, 1) + '% TDD超出' + hv.name + '电网规范限值' + fmt(gi.tddLimit, 1) + '%（Isc/IL约' + fmt(gi.scr, 0) + '）。', 'Active harmonic filters on the drive loads (chillers, pumps, fans); confirm in the harmonic study.', '在驱动负荷（冷机、水泵、风机）上加装有源滤波器；以谐波研究确认。');
      if (gi.dvAi > 2) add('H', 'AI load swings (' + fmt(gi.swing, 0) + ' % of ' + fmt(gi.aiKW / 1000, 1) + ' MW) give ≈ ' + fmt(gi.dvAi, 1) + ' % voltage steps — above the 2 % Grid Code limit for repeated steps.', 'AI负荷波动（' + fmt(gi.aiKW / 1000, 1) + ' MW的' + fmt(gi.swing, 0) + '%）造成约' + fmt(gi.dvAi, 1) + '%电压阶跃——超过电网规范2%的重复阶跃限值。', 'BESS / UPS power smoothing, GPU power capping, or a stronger connection point.', '储能/UPS功率平滑、GPU功率封顶或更强的接入点。');
      if (gi.llc !== 'std') add(gi.llc === 'vlarge' ? 'H' : 'M', 'Voltage-sensitive load of ≈ ' + fmt(gi.lossMW, 0) + ' MW could transfer to UPS batteries during one grid fault (NERC 2025–2026 large-load alerts).', '约' + fmt(gi.lossMW, 0) + ' MW的电压敏感负荷可能在一次电网故障中同时转入UPS电池（NERC 2025–2026大负荷警示）。', 'Agree ride-through settings and staged re-transfer with PLN; include it in the grid impact study.', '与PLN约定穿越设定及分级回切；纳入电网影响研究。');
      if (gi.scr < 20) add(gi.scr < 10 ? 'H' : 'M', 'Low short-circuit ratio at ' + hv.name + ' (Isc/IL ≈ ' + fmt(gi.scr, 0) + '): losing the whole load at once would shift the voltage by ≈ ' + fmt(gi.dvLoss, 1) + ' %, and the strictest harmonic limits apply.', hv.name + '短路比偏低（Isc/IL约' + fmt(gi.scr, 0) + '）：全部负荷同时失去将使电压变化约' + fmt(gi.dvLoss, 1) + '%，并适用最严格的谐波限值。', 'Connect at a higher voltage or to a stronger PLN substation; re-transfer the load in blocks ≤ ' + fmt(gi.blk3, 0) + ' MVA; dynamic studies in the grid impact study.', '提高接入电压或接入更强的PLN变电站；负荷分块回切（每块≤' + fmt(gi.blk3, 0) + ' MVA）；在电网影响研究中开展动态研究。');
    }
    if (hv.intl && hv.avail === 4) add('M', 'Connection to the private BIC 230 kV grid (not PLN): supply contract, tariff and reliability are set by the grid owner; the isolated 3 × 350 MW system needs load shedding for a unit trip and its loss of two units can collapse the grid (BIC grid impact study, Jan 2026).', '接入私营BIC 230 kV电网（非PLN）：供电合同、电价及可靠性由电网业主确定；该3×350 MW孤立电网机组跳闸需切负荷，两台机组失去可能导致电网崩溃（BIC电网影响研究，2026年1月）。', 'Agree supply security (reserve, load shedding, ride-through) with BIC; keep generator autonomy and BESS as for a weak grid.', '与BIC约定供电保障（备用、切负荷、穿越）；按弱电网配置发电机自持及储能。');
    else if (hv.intl) add('M', '220/230 kV is not a PLN transmission voltage (PLN uses 150, 275 and 500 kV).', '220/230 kV不是PLN输电电压等级（PLN采用150、275、500 kV）。', 'Applies to sites outside Indonesia; in Indonesia use 150, 275 or 500 kV.', '仅适用于印尼以外站点；印尼境内采用150、275或500 kV。');
    else if (!hv.avail) add('H', hv.name + ' is not available in the ' + gEn + '.', gZh + '无' + hv.name + '电压等级。', 'Use a voltage available in this PLN system (recommended ' + kvName(hv.rule) + ').', '采用该PLN电网现有电压等级（建议' + kvName(hv.rule) + '）。');
    else if (hv.avail === 3) add('M', hv.name + ' in the ' + gEn + ' is planned (RUPTL), not yet in service — timing risk.', gZh + '的' + hv.name + '为规划（RUPTL）尚未投运——存在时间风险。', 'Confirm the RUPTL schedule with PLN; phase the campus or connect early phases at a lower voltage.', '与PLN确认RUPTL进度；园区分期或早期以较低电压接入。');
    else if (hv.avail === 2) add('L', hv.name + ' is limited / legacy in the ' + gEn + '.', gZh + '的' + hv.name + '为有限/存量网络。', 'Confirm available capacity and the nearest substation with PLN.', '与PLN确认可用容量及最近变电站。');
    if (R.grid && R.grid.rel !== 'high') add('M', 'Grid reliability in ' + R.L.provEn + ' (' + R.grid.en + ') is lower than JAMALI.', R.L.provZh + '电网（' + R.grid.zh + '）可靠性低于JAMALI电网。', 'Longer fuel autonomy, generator run-hours budget and BESS for grid support.', '延长燃油自持、预留发电机运行小时并配置储能支撑电网。');
    if (c.itMW >= 5) add('M', 'Long-lead equipment (transformers, generators, MV switchgear) currently 12–24 months.', '长周期设备（变压器、发电机、中压开关柜）交期12–24个月。', 'Early procurement / reservation agreements and framework contracts.', '提前采购/产能预留及框架合同。');
    if (p.seismic === 'high') add('M', 'High seismic hazard at ' + R.L.en + '.', R.L.zh + '地震风险高。', 'Importance factor 1.5, seismic bracing of MEP and racks, base isolation option (SNI 1726:2019).', '重要性系数1.5，机电及机柜抗震支撑，可考虑隔震（SNI 1726:2019）。');
    if (p.flood !== 'low') add(p.flood === 'high' ? 'H' : 'M', 'Flood exposure at ' + R.L.en + '.', R.L.zh + '存在洪水风险。', 'Raise finished floor above the 100-year flood + freeboard, critical plant on upper levels, flood barriers.', '室内地坪高于百年一遇洪水位并留超高，关键设备上置，设防洪挡板。');
    if (p.phases >= 5) add('L', 'Many phases increase stranded capacity and tie-in risk to live systems.', '分期过多会增加搁浅容量及与在运系统接驳的风险。', 'Pre-install shared infrastructure with isolation points.', '预装共用基础设施并设隔离点。');
    if (p.renewable >= 50) add('L', 'RECs alone do not add new renewable capacity (additionality).', '仅靠绿证无法新增可再生能源容量（额外性）。', 'Combine PLN RECs with rooftop solar (PLTS Atap) and long-term PPAs as RUPTL allows.', '结合PLN绿证、屋顶光伏及RUPTL允许的长期购电协议。');
    if (R.fin && p.revModel === 'lease' && R.fin.irrTV !== null && R.fin.irrTV < p.wacc / 100) add('H', 'Project IRR (incl. exit value) ' + fmt(R.fin.irrTV * 100, 1) + '% is below the discount rate ' + p.wacc + '%.', '项目IRR（含终值）' + fmt(R.fin.irrTV * 100, 1) + '%低于折现率' + p.wacc + '%。', 'Review pricing, phasing, CAPEX and ramp-up assumptions.', '复核定价、分期、投资及爬坡假设。');
    if (!L.length) add('L', 'No critical risks identified at this planning level.', '在当前规划深度下未识别关键风险。', 'Validate with site surveys and utility studies.', '通过场地勘察及电网研究进行验证。');
    var order = { H: 0, M: 1, L: 2 };
    return L.sort(function (a, b) { return order[a.lv] - order[b.lv]; });
  }

  /* --------------------------------------------------------------- 20 kV plan (BOQ and single-line diagrams) */
  /* substation 20 kV sections: incomers, bus VT, bus sections (2 panels each), outgoing feeders by type and ≈ 15 % equipped spares; on campus scale the
     transformers and MV generators sit on building 20 kV switchboards (R.el.mvdb) fed by two substation feeders each. Feeder cables indicative (IEC 60502-2 /
     IEC 60949 short-circuit check in detailed design); capacitor feeders rated 1.43 × the step current (IEC 60871-1) */
  /* 20 kV feeder cables: XLPE 12/20 (24) kV single-core Cu in trefoil, buried — current ratings after IEC 60502-2 Annex B (20 °C ground, 1.5 K·m/W, 0.8 m) with a 0.8
     grouping factor; short-circuit withstand S ≥ Ik √t ÷ 143 (IEC 60949 adiabatic, Cu XLPE 90 → 250 °C) with t = 0.5 s (main protection + breaker-failure backup);
     metallic screen ≥ 25 mm² Cu for the 300 A, 10 s earth fault of the 40 Ω neutral resistor. Planning values — confirm with the cable study (laying, ground, grouping). */
  var CBL20 = [[95, 290], [120, 330], [150, 370], [185, 420], [240, 485], [300, 545], [400, 615], [500, 690], [630, 770]];
  function cable20(i, ik) {
    var smin = ik * 1000 * Math.sqrt(0.5) / 143;
    for (var n = 1; n <= 4; n++) for (var j = 0; j < CBL20.length; j++) if (CBL20[j][0] >= smin && CBL20[j][1] * 0.8 * n >= i) return { n: n, s: CBL20[j][0], txt: (n > 1 ? n + ' × ' : '') + '3 × 1C ' + CBL20[j][0] + ' mm² Cu XLPE', i: i, smin: smin };
    return { n: 4, s: 630, txt: '4 × 3 × 1C 630 mm² Cu XLPE', i: i, smin: smin };
  }
  /* From the 20 kV sections to the IT load: what one HV/MV transformer, section, feeder, building board, MV/LV block and transformer carries (IT MW, GPU racks, GPUs, current),
     and the GPU parameters that act on the substation: coincident peak power, synchronised swing, dynamic compensation */
  function gpuDist(R) {
    var el = R.el, c = R.cap, hv = el.hv, mv = hv.mv, ht = hv.ht, hp = R.hdP, gi = R.gimp || {}, db = el.mvdb || null, ai = !!(hp && hp.cat === 'AI' && c.hdR > 0), it = c.itKW / 1000, lvk = el.lvKVA || el.demandKVA;
    function lvl(n) { n = Math.max(1, n); return { n: n, it: it / n, hd: c.hdR / n, gpus: (c.gpus || 0) / n, racks: c.racks / n }; }
    var blk = el.txBlk || { b: 1, per: el.txTotal }, duty = el.txArch === 'N1' && el.txR && blk.per > 1 ? blk.b * (blk.per - 1) : (el.txArch === '2N' ? el.txN : el.txTotal), I20 = function (mva) { return mva * 1000 / (1.732 * 20); };
    var fMVA = db ? db.mva : el.txSize * el.txLoad / 1000, aiKVA = ai ? c.hdR * c.hd / K.PF : 0, share = Math.min(1, aiKVA / Math.max(1, lvk)), peakF = ai && hp.kw > 0 ? (hp.kwPeak || hp.kw) / hp.kw : 1;
    var ldTx = lvk / Math.max(1, duty * el.txSize) * 100, ldPk = ldTx * (1 + share * (peakF - 1));
    return { ai: ai, plat: hp || null, rackKW: c.hd, peakKW: hp ? hp.kwPeak : 0, gpuPerRack: hp ? (hp.gpu || 0) : 0, hdRacks: c.hdR, gpus: c.gpus || 0, ht: ht ? lvl(ht.total) : null, sec: lvl(mv.boards), board: db ? lvl(db.n) : null, blk: lvl(blk.b), tx: lvl(duty),
      fMVA: fMVA, iF: I20(fMVA), iFn: db ? I20(fMVA) / 2 : I20(fMVA), secMVA: el.mva / mv.boards, secI: I20(el.mva / mv.boards), secA: mv.busA, ldTx: ldTx, ldPk: ldPk, share: share, peakF: peakF, swing: gi.swing || 0, swingMW: (gi.aiKW || 0) / 1000 * (gi.swing || 0) / 100, dv: gi.dvAi || 0,
      dyn: ai && (gi.aiKW || 0) > 0.5 * c.itKW && (gi.swing || 0) >= 30, bess: el.bess || null };
  }
  function mvPlan(R) {
    var el = R.el, hv = el.hv, mv = hv.mv, ht = hv.ht, gi = R.gimp || {}, db = el.mvdb || null, F = [];
    var ikC = (ht ? (mv.ikCalc || 0) : (hv.pccIk || mv.ik)) + (mv.ikGen || 0), I20 = function (kva) { return kva / (1.732 * 20); };   /* prospective 20 kV fault level at the switchboard */
    function add(k, n, l1, l2, zh, a, iD) { if (n > 0) { var cb = cable20(iD, ikC); F.push({ k: k, n: n, l1: l1, l2: l2, zh: zh, a: a, iD: iD, cbl: cb, cable: cb.txt }); } }
    if (db) add('db', db.feeders, 'building', '20 kV board', '楼宇开关柜', 1250, I20(db.mva * 1000));
    else add('tx', el.txTotal, fmt(el.txSize) + ' kVA', 'MV/LV TX', '中/低压变', 630, I20(el.txSize));
    if (el.chTx) add('ch', el.chTx.total, fmt(el.chTx.kva) + ' kVA', '20/6.6 kV TX', '冷机变', 630, I20(el.chTx.kva));
    if (el.genV === 'MV' && !db) add('gen', el.genTotal, fmt(el.genSize) + ' kWe', 'generator', '发电机', 630, I20(el.genSize / 0.8));
    if (el.bess) { var nb = Math.max(1, ceil(el.bess.mw / 18)); add('bess', nb, fmt(el.bess.mw / nb, 1) + ' MW', 'BESS', '储能', 630, I20(el.bess.mw / nb * 1000 / 0.95)); }
    if (hv.kv > 20) add('st', 2, '500 kVA', 'station TX', '站用变', 630, I20(500));
    var dyn = (gi.aiKW || 0) > 0.5 * R.cap.itKW && (gi.swing || 0) >= 30;   /* synchronised GPU load swings: SVG instead of switched capacitor steps (reference BoQ: 20 + 10 Mvar SVG per transformer) */
    if (ht) (gi.capStepList || []).forEach(function (st) { var ia = I20(st * 1000) * 1.43; add('cap', ht.total, fmtN(st) + ' Mvar', dyn ? 'SVG' : 'capacitor', dyn ? 'SVG动态无功' : '电容器', pick([630, 1250, 2000], ia), ia); });
    var nF = F.reduce(function (a, x) { return a + x.n; }, 0), spares = Math.max(1, ceil(nF * 0.15));
    add('sp', spares, 'spare', 'equipped', '备用', 630, I20(el.txSize));
    F[F.length - 1].cable = '';
    var ties = mv.boards - 1, inc = ht ? mv.boards : hv.circ;   /* bus-section breakers between all adjacent sections, normally open and interlocked: a section can be picked up after an HV/MV transformer outage (N-1) without running the transformers in parallel */
    return { feeders: F, nF: nF, spares: spares, ties: ties, incomers: inc, vt: mv.boards, panels: inc + mv.boards + 2 * ties + nF + spares, mvdb: db, ikC: ikC, dyn: dyn };
  }
  /* --------------------------------------------------------------- BOQ */
  function boq(p, R) {
    var B = [], el = R.el, me = R.me, sp = R.sp, c = R.cap;
    function add(id, qty, unit, rating, note, noteZh, unitZh) { var e = find(DB.equipment, id); B.push({ id: id, sys: e ? e.sys : '', en: e ? e.en : id, zh: e ? e.zh : id, qty: qty, unit: unit, unitZh: unitZh || unit, rating: rating || '', note: note || '', noteZh: noteZh || note || '' }); }
    var fr = el.feedsPerRack, sp0 = R.stdP, hp0 = R.hdP, integ = function (pl) { return !!(pl && ((pl.cat === 'AI' && pl.kw >= 100) || pl.id === 'OCP-ORV3')); }, rpN = function (r) { return r ? fr * r[2] : 0; };
    var taps = c.stdR * fr * Math.max(1, el.rStd[2]) + (c.hdR ? c.hdR * fr * (el.rHd && el.rHd[2] ? el.rHd[2] : ceil(c.hd / 43)) : 0);
    var hv = el.hv, mvB = hv.mv.boards;
    var mp = mvPlan(R), fl = mp.feeders.filter(function (x) { return x.k !== 'sp'; });
    add('EL-01', mp.panels, 'panels', '24 kV | ' + fmt(hv.mv.busA) + ' A | ' + hv.mv.ik + ' kA' + (hv.kv > 20 ? ' (' + hv.name + ' substation)' : ''),
      mvB + ' section(s): ' + mp.incomers + ' incomers, ' + mp.vt + ' bus VT, ' + mp.ties + ' bus sections, ' + mp.nF + ' feeders (' + fl.map(function (x) { return x.n + ' ' + (x.k === 'db' ? 'to building boards' : x.l1 + ' ' + x.l2); }).join(', ') + '), ' + mp.spares + ' equipped spares',
      mvB + '段：' + mp.incomers + '路进线、' + mp.vt + '面母线PT、' + mp.ties + '处分段、' + mp.nF + '回馈线（' + fl.map(function (x) { return x.n + '回' + x.zh; }).join('、') + '）、' + mp.spares + '面备用', '面');
    if (mp.mvdb) add('EL-01', mp.mvdb.n * mp.mvdb.panels, 'panels', '24 kV | ' + fmt(mp.mvdb.busA) + ' A | ' + mp.mvdb.ik + ' kA (building boards)',
      mp.mvdb.n + ' building 20 kV switchboards, main-tie-main: 2 incomers, bus section, 2 bus VT, ' + mp.mvdb.txPer + ' transformer feeders' + (mp.mvdb.genPer ? ', ' + mp.mvdb.genPer + ' generator incomers' : '') + ', 1 spare each (≤ ' + fmt(mp.mvdb.mva, 1) + ' MVA per board)',
      mp.mvdb.n + '套楼宇20 kV开关柜（双进线+分段）：每套2路进线、分段、2面PT、' + mp.mvdb.txPer + '回变压器馈线' + (mp.mvdb.genPer ? '、' + mp.mvdb.genPer + '路发电机进线' : '') + '、1面备用', '面');
    if (hv.kv > 20) {
      var bays = hv.bays.lineBays + hv.ht.total + (hv.ibt ? hv.ibt.total * 2 + hv.ugc.n * 2 + 1 : 0) + (hv.sect ? 4 : (p.tier >= 3 ? 2 : 1));
      add('EL-24', bays, 'bays', hv.name + ' (Ur ' + hv.ur + ' kV) | ' + hv.ik + ' kA | ' + fmt(hv.busA) + ' A', hv.circ + ' line + ' + (hv.ibt ? hv.ibt.total + ' interbus (EHV + GITET 150 kV) + 2 × ' + hv.ugc.n + ' cable-link (GITET feeders, campus incomers) + GITET coupler + ' : '') + hv.ht.total + ' transformer + coupler bays | ' + hv.scheme[0], hv.circ + '回线路+' + (hv.ibt ? hv.ibt.total + '个联络变间隔（超高压及GITET 150 kV）+2×' + hv.ugc.n + '个电缆联络间隔（GITET出线、园区进线）+GITET母联+' : '') + hv.ht.total + '个主变间隔+母联 | ' + hv.scheme[1], '个间隔');
      if (hv.ibt) add('EL-25', hv.ibt.total, 'no.', hv.ibt.mva + ' MVA ' + hv.ibt.ratio, 'Interbus transformers (single-phase banks)', '联络变压器（单相组）', '台');
      add('EL-25', hv.ht.total, 'no.', hv.ht.mva + ' MVA ' + hv.ht.ratio + ' (' + hv.ht.lab + ')' + ' | uk ' + hv.ht.uk + ' %', (hv.ht.split ? 'Split-winding, ' : '') + 'ONAN ' + hv.ht.onan + ' / ONAF ' + hv.ht.mva + ' MVA', (hv.ht.split ? '分裂绕组，' : '') + 'ONAN ' + hv.ht.onan + '/ONAF ' + hv.ht.mva + ' MVA', '台');
      add('EL-26', hv.ht.total * hv.ht.wind, 'no.', '40 Ω | 300 A | 10 s', hv.ht.wind > 1 ? 'One per 20 kV winding (two-winding LV units), with earthing transformer' : 'One per HV/MV transformer (20 kV neutral or earthing transformer)', hv.ht.wind > 1 ? '每个20 kV绕组一台（双低压绕组主变），配接地变' : '每台主变一台（20 kV中性点或接地变）', '台');
      if (R.gimp && R.gimp.capPerTx > 0) add('EL-17', hv.ht.total, 'banks', fmt(R.gimp.capPerTx, 1) + ' Mvar 20 kV (' + R.gimp.capSteps + ')', (mp.dyn ? 'Dynamic compensation (SVG) per HV/MV transformer — follows the GPU load swings and keeps PF ≥ 0.95 at the connection point' : 'Capacitor bank per HV/MV transformer — compensates the transformer reactive consumption (PF ≥ 0.95 at the connection point)'), '每台主变一组20 kV电容器——补偿主变无功消耗（接入点功率因数≥0.95）', '组');
      add('EL-27', 1, 'lot', 'IEC 61850 SAS | ' + bays + ' bays | 87L + 21 per circuit, 87T / 64REF per transformer, 87B + 50BF', 'Protection, control & automation; gateway IEC 60870-5-104 to PLN; DFR, revenue metering main + check', '保护、控制及自动化；IEC 60870-5-104网关接PLN；故障录波、主/校核关口计量', '套');
      add('EL-28', 2, 'systems', '110 V DC (≥ 400 Ah class) + 48 V DC (≥ 200 Ah class), 8 h, duplicated', 'Batteries (NiCd or LFP), chargers and DC boards; capacity by IEEE 1115', '蓄电池（镍镉或磷酸铁锂）、充电器及直流屏；容量按IEEE 1115', '套');
      if (R.gimp && R.gimp.reactor > 0) add('EL-24', 1, 'bay', 'Shunt reactor ≈ ' + fmt(Math.ceil(R.gimp.reactor)) + ' MVAr (150 kV bay or 20 kV bus)', 'Cable charging at light load: keeps the power factor within 0.9 leading (grid impact study)', '轻载时电缆充电：保持功率因数在超前0.9以内（电网影响研究）', '间隔');
    }
    add('EL-02', el.txTotal, 'no.', el.txSize + ' kVA', el.txLabel + ' | uk ' + el.lv.uk + ' %');
    if (el.chTx) {
      add('EL-02', el.chTx.total, 'no.', fmt(el.chTx.kva) + ' kVA 20/6.6 kV', 'MV/MV for the 6.6 kV chillers (' + el.chTx.n + ' + ' + el.chTx.r + ', ≤ 80 % loading)', '6.6 kV冷机用中压/中压变压器（' + el.chTx.n + '+' + el.chTx.r + '，负载率≤80%）', '台');
      add('EL-01', el.chTx.total + (me.chN + me.chR) + 1, 'panels', '7.2 kV | 25 kA', '6.6 kV chiller switchboard: ' + el.chTx.total + ' incomers, ' + (me.chN + me.chR) + ' chiller feeders, bus section', '6.6 kV冷机配电：' + el.chTx.total + '路进线、' + (me.chN + me.chR) + '路冷机馈线、分段', '面');
    }
    add('EL-03', el.txTotal, 'line-ups', fmt(el.lv.acb) + ' A | ' + el.lv.icw + ' kA', 'One per transformer', '每台变压器一组', '组');
    add('EL-04', el.genTotal, 'no.', el.genSize + ' kWe', el.genLabel + ', COP/DCC | ' + (el.genV === 'MV' ? '20 kV paralleled plant' : '400 V'), el.genLabel + '，持续功率 | ' + (el.genV === 'MV' ? '20 kV并机' : '400 V'), '台');
    if (el.genTotal > 1) add('EL-05', Math.max(1, ceil(el.genTotal / 10)), 'systems', '', 'Redundant controllers');
    add('EL-06', el.tanks, 'tanks', el.tankSize + ' m³', fmt(el.fuelL / 1000, 0) + ' m³ total, ' + p.fuelH + ' h');
    add('EL-07', Math.max(2, Math.round(el.txTotal / 2)), 'no.', '1,600–3,200 A', 'Mechanical boards');
    add('EL-09', el.upsTotal, 'systems', el.upsSize + ' kW', el.upsLabel);
    add(p.battery === 'LI' ? 'EL-10' : 'EL-11', Math.round(el.battKWh), 'kWh', p.upsMin + ' min', 'EOL sizing');
    if (el.bess) add('EL-23', el.bess.containers, 'containers', fmt(el.bess.mw, 1) + ' MW / ' + fmt(el.bess.mwh, 1) + ' MWh', 'LFP, ' + el.bess.h + ' h');
    if (el.useBusway) add('EL-13', el.busways, 'runs', el.bwA + ' A' + (el.bwHdA && el.bwHdA !== el.bwA ? ' / HD ' + el.bwHdA + ' A' : ''), el.rows + ' rows × ' + fr + ' (A/B) | ≈ ' + fmt(taps, 0) + ' tap-off units (1 per rack per feed, more for HD racks)', el.rows + '排 × ' + fr + '（A/B）· 约' + fmt(taps, 0) + '个插接箱（每柜每路1个，高密度机柜更多）', '条');
    else add('EL-12', el.pdus, 'no.', '150 kVA', 'A/B pairs', 'A/B成对', '台');
    if (el.rpdus) add('EL-14', el.rpdus, 'no.', el.rStd[0] + (el.rHd && el.rHd[2] && el.rHd[0] !== el.rStd[0] ? ' | HD: ' + el.rHd[0] : ''),
      fmt(c.stdR, 0) + ' standard racks × ' + rpN(el.rStd) + (el.rStd[2] ? '' : ' (power shelves)') + (c.hdR ? ' + ' + fmt(c.hdR, 0) + ' HD racks × ' + rpN(el.rHd) + (el.rHd && !el.rHd[2] ? ' (OEM power shelves fed by busway tap-offs)' : '') : '') + ' — A + B feeds',
      fmt(c.stdR, 0) + '个标准机柜 × ' + rpN(el.rStd) + (el.rStd[2] ? '' : '（电源架）') + (c.hdR ? ' + ' + fmt(c.hdR, 0) + '个高密度机柜 × ' + rpN(el.rHd) + (el.rHd && !el.rHd[2] ? '（OEM电源架，由母线插接箱供电）' : '') : '') + '——A+B双路', '条');
    if (R.gimp && R.gimp.ahf) add('EL-17', Math.max(1, Math.round(el.txTotal / 2)), 'no.', '300 A', 'TDD est. ' + fmt(R.gimp.tddNo, 1) + ' % without filters vs Grid Code limit ' + fmt(R.gimp.tddLimit, 1) + ' %', '无滤波估算TDD ' + fmt(R.gimp.tddNo, 1) + '%，电网规范限值' + fmt(R.gimp.tddLimit, 1) + '%');
    add('EL-18', 1, 'lot', '≤ 1 Ω', 'Mesh-BN + TMGB/TGB');
    add('EL-19', 1, 'lot', 'LPL I/II', 'SPD Type 1+2/2/3');
    add('EL-21', Math.round(c.itKW), 'kW', 'Rack + portable', 'Rental for L4/L5');
    if (me.cracN) add('ME-09', me.cracN + me.cracR, 'no.', me.cracSize + ' kW', redLabel(me.cracN, me.cracR));
    if (me.chN && R.cool.airTech === 'WCCH') add('ME-01', me.chN + me.chR, 'no.', fmt(me.chSize, 0) + ' kW | ' + (el.chV === 'MV' ? '6.6 kV' : (el.lvV || 400) + ' V'), me.chLabel);
    if (me.chN && R.cool.airTech === 'ACCH') add('ME-02', me.chN + me.chR, 'no.', fmt(me.chSize, 0) + ' kW', me.chLabel);
    if (me.ctN) add('ME-03', me.ctN + me.ctR, 'cells', fmt(me.rejKW / me.ctN, 0) + ' kW', redLabel(me.ctN, me.ctR));
    if (me.pumps) add('ME-04', me.pumps, 'no.', '', 'CHW' + (R.cool.airTech === 'WCCH' ? ' + CW' : ''));
    if (me.tesM3) add('ME-06', Math.max(1, ceil(me.tesM3 / 400)), 'tanks', fmt(me.tesM3, 0) + ' m³ total', fmt(me.tesS / 60, 1) + ' min');
    if (me.term) add(me.term.id, me.term.n + me.term.r, 'no.', (me.term.cap || me.term.size) + ' kW', redLabel(me.term.n, me.term.r, 'term') + (me.term.cap && me.term.cap !== me.term.size ? ' | server ΔT ' + fmt(me.cp.airDT, 0) + ' K' : ''), redLabel(me.term.n, me.term.r) + (me.term.cap && me.term.cap !== me.term.size ? ' | 服务器温差' + fmt(me.cp.airDT, 0) + ' K' : ''));
    if (me.rdhx) add('ME-11', me.rdhx, 'no.', '≈ ' + fmt(c.hd, 0) + ' kW racks', 'Rear-door HX on high-density racks');
    if (me.iecN) add('ME-14', me.iecN + me.iecR, 'modules', '400 kW', redLabel(me.iecN, me.iecR));
    if (me.cduN) add('ME-12', me.cduN + me.cduR, 'no.', me.cduSize + ' kW', redLabel(me.cduN, me.cduR));
    if (me.dcN) add('ME-15', me.dcN + me.dcR, 'no.', '1,500 kW', redLabel(me.dcN, me.dcR));
    if (me.tanks) add('ME-13', me.tanks, 'tanks', '100 kW', '');
    add('ME-16', 1, 'lot', '', 'Dual headers / ring');
    if (R.cool.airTech === 'WCCH') add('ME-17', 1, 'lot', '', 'CoC 4–6');
    add('ME-18', 1, 'lot', '+5–15 Pa', '');
    if (integ(sp0)) add('IT-01', c.stdR, 'positions', sp0.u + 'U ' + sp0.w + '×' + sp0.d + ' mm', 'Standard rack positions: ' + sp0.en + ', ' + fmt(c.sd, 1) + ' kW — racks arrive integrated with the IT (rack-level integration)', '标准机柜位：' + sp0.zh + '，' + fmt(c.sd, 1) + ' kW——机柜随IT整柜集成到货', '个机柜位');
    else add('IT-01', c.stdR, 'cabinets', p.rackU + 'U ' + p.rackW + '×' + p.rackD + ' mm', 'Standard racks: ' + sp0.en + ', ' + fmt(c.sd, 1) + ' kW — facility supply', '标准机柜：' + sp0.zh + '，' + fmt(c.sd, 1) + ' kW——设施供货', '个机柜');
    if (c.hdR) add('IT-01', c.hdR, integ(hp0) ? 'positions' : 'cabinets', hp0.u + 'U ' + hp0.w + '×' + hp0.d + ' mm',
      integ(hp0) ? 'High-density rack positions: integrated cabinet arrives with the IT system (' + fmt(c.hd, 0) + ' kW)' : 'High-density cabinets: ' + fmt(c.hd, 0) + ' kW — facility supply',
      integ(hp0) ? '高密度机柜位：集成机柜随IT系统到货（' + fmt(c.hd, 0) + ' kW）' : '高密度机柜：' + fmt(c.hd, 0) + ' kW——设施供货', integ(hp0) ? '个机柜位' : '个机柜');
    if (c.hdR && hp0.gpu) { var spr = hp0.spr || 1, nsys = Math.max(1, ceil(c.hdR * spr - 1e-9)), gps = Math.round(hp0.gpu / spr);
      add('IT-08', nsys, 'systems', hp0.en, gps + ' GPUs per system | ' + fmt(c.hdR * hp0.gpu, 0) + ' GPUs inside the ' + fmt(c.hdR, 0) + ' HD racks above — IT scope, reference (not additional racks)',
        '每系统' + gps + '颗GPU | 位于上述' + fmt(c.hdR, 0) + '个高密度机柜内，共' + fmt(c.hdR * hp0.gpu, 0) + '颗GPU——IT范围，仅供参考（非额外机柜）', '套'); }
    add('IT-02', Math.max(1, ceil(el.rows / 2)), 'pods', R.cool.tech === 'DLC' ? 'HAC' : 'HAC/CAC', '');
    add('IT-03', 1, 'lot', 'OS2 + OM4/OM5', 'MPO trunks');
    add('IT-10', p.tier >= 3 ? 2 : 1, 'rooms', '', p.tier >= 3 ? 'Diverse entries' : '');
    add('FP-01', 1, 'system', 'Addressable', '');
    add('FP-02', R.fs.asd, 'detectors', 'Class A', '');
    if (R.fs.gasZones) add('FP-03', R.fs.gasZones, 'zones', fmt(R.fs.agentKg, 0) + ' kg HFC-227ea eq.', '≤ 800 m² per zone');
    add('FP-05', Math.max(1, sp.halls), 'zones', 'Double interlock', '');
    add('FP-07', 1, 'lot', '± 1 m', '');
    if (p.battery === 'LI' || el.bess) add('FP-08', el.upsTotal + (el.bess ? el.bess.containers : 0), 'rooms/containers', '', 'NFPA 855');
    add('SC-01', R.fs.readers, 'doors', 'Card + biometric', '');
    add('SC-02', R.fs.cams, 'cameras', '4–8 MP', '90 days');
    add('SC-03', 1, 'lot', '≥ 2.4 m', '');
    add('SC-04', Math.max(1, sp.halls > 2 ? 2 : 1), 'no.', '', '');
    add('MC-01', R.fs.bmsPts, 'points', 'BACnet/IP', '');
    add('MC-02', R.fs.meters, 'meters', 'Class A / 0.5S', '');
    add('MC-03', 1, 'system', '', '');
    add('MC-06', 1, 'system', 'PUE cat. ' + p.pueCat, 'Heat, water and KPI meters with reporting software; quantities on the Performance KPIs page', '热量表、水表、指标用电能表及报告软件，数量见性能指标页', '套');
    add('CS-01', Math.round(sp.gfa), 'm² GFA', sp.floorLoad + ' kN/m²', p.floors + ' floor(s)');
    if (sp.raised) add('CS-02', Math.round(sp.ws), 'm²', '600 × 600', '');
    add('CS-07', p.floors > 1 ? 1 : 0, 'lift', '≥ 3,000 kg', '');
    return B.filter(function (b) { return b.qty > 0; });
  }

  function similar(p, itMW) {
    if (!DB.references) return [];
    return DB.references.map(function (r) {
      var mw = r.kind === 'arch' ? (r.input.itMW || (r.input.racks || 0) * 0.009) : (r.mw || 0);
      var d = Math.abs(Math.log((mw || 0.1) / Math.max(itMW, 0.1))) + (r.type === p.type ? 0 : 0.8) + (r.kind === 'real' && r.country !== 'ID' ? 0.3 : 0);
      return { r: r, d: d };
    }).sort(function (a, b) { return a.d - b.d; }).slice(0, 4).map(function (x) { return x.r; });
  }

  g.DCEngine = { assess: assess, defaults: defaults, fmt: fmt, redLabel: redLabel, txBlocks: txBlocks, suBlocks: suBlocks, find: find, mvPlan: mvPlan, gpuDist: gpuDist, cable20: cable20, capacity: capacity, coolingMatrix: coolingMatrix,
                 loc: loc, plat: plat, redundancy: redundancy, ID_CAPEX: ID_CAPEX, BESS_USD_KWH: BESS_USD_KWH, K: K,
                 KV: KV, KV_GRID: KV_GRID, kvRule: kvRule, kvName: kvName, connection: connection, connAssess: connAssess, HT_STD: HT_STD, htUk: htUk,
                 COOLDEF: COOLDEF, coolParams: coolParams, coolModel: coolModel, gridImpact: gridImpact, GRID_CODE: GRID_CODE, REF_STUDIES: REF_STUDIES, PLN_STDS: PLN_STDS, TDD_TBL: TDD_TBL, THDV_LIM: THDV_LIM, CLEAR_MS: CLEAR_MS, tddLimitOf: tddLimitOf, hEff: hEff, CABLE_C: CABLE_C };
})(typeof window !== 'undefined' ? window : globalThis);
