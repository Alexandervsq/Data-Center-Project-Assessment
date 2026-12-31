/* Project Technology Simulation — the meters of ISO/IEC 30134 in the 3D model (2026-12).
   For every meter of DCKPI.meters(): its place on the campus, the camera stop that shows it, the equipment it reads and one
   sentence on what the reading is for. Also the KPI tiles with the letters of their formula, the side panel, and a weather
   station on the roof. The host (sim3d.js) draws the letters, moves the camera and handles the clicks in the model.
   Public: window.DC3DKpi = { points, values, panel }. */
(function (g) {
  'use strict';
  var TC = g.TC, Q = g.DCKPI, SITE = g.DC3DSite, GE = g.DC3DGeo;
  if (!TC || !TC.lib || !Q || !SITE || !GE) return;
  var L = TC.lib, te = L.te, F = L.F, LM = GE.LM;

  // Each stop belongs to a modelled instrument. Its name, explanation and flows follow the same meter ID.
  var AT = {
    grid: { k: 'sub mvsg cable', w: 'pln mvring', n: ['PLN supply', 'PLN进线'],
      t:['Current and voltage transformers feed the revenue meter in the relay room. Record imports on every incomer and separate exports and shared loads. Power goes through the switchgear to the transformers.',
         '电流、电压互感器将测量信号送至继保室结算表。逐路记录购电，分列上网电量及共用负荷。主电流经开关设备送至变压器。'],
      mv:['The sealed kWh meter takes signals from the current and voltage transformers. The outgoing breaker feeds the customer switchroom. Record imported energy separately from exports.',
          '加封电度表接收电流、电压互感器信号。出线断路器向用户配电室供电。购入和上网电量分开计量。'] },
    gen: { k:'gen ldb', n:['Generator output','发电机输出'],
      t:['The standby alternator feeds an output breaker. On transfer, the switchboard supplies the protected loads. Record electricity delivered to the site separately from load-bank tests and diesel input.',
         '备用发电机接至出口断路器。切换后由配电柜向受保护负荷供电。供给站内的电量、负载箱试验电量和柴油消耗分别记录。'] },
    pv: { k:'lv cable', w:'solar', n:['Solar output','光伏输出'],
      t:['One canopy string illustrates the path from DC modules to an inverter and AC meter. Allocate only the electricity used on site. Exclude exports and check that renewable attributes are retained.',
         '以一组车棚光伏组件为例，直流电经逆变器接至交流表。仅统计站内自用电量，扣除上网电量并核实绿电环境权益归属。'] },
    bess: { k:'bess', w:'bess', n:['Battery storage','储能'],
      t:['The converter charges from AC and returns AC when discharging. Read both directions. Loss equals charge minus discharge minus the increase in stored energy over the same period. Do not count discharge as new generation.',
         '变流器从交流侧取电充电，放电时向交流侧送电。双向计量。损耗等于同期充电量减放电量，再减储能增量。放电不重复计入发电。'] },
    ups: { k:'ups batt', w:'lvups bus', n:['UPS output','UPS输出'],
      t: ['The UPS supplies protected AC to the IT distribution. For category 1, use only the IT share of its output. Downstream electrical losses remain included.', 'UPS向IT配电系统提供受保护的交流电。类别1取UPS输出中供给IT的部分，含下游配电损耗。'] },
    dist: { k: 'busway pdu cable', w: 'bus',
      t: ['The end feed measures energy entering a row. Breaker taps supply the racks. For category 2, verify the outgoing IT circuits. An upstream reading alone includes busway losses.', '始端箱测量进入该列的电量，带断路器的插接箱向机柜供电。类别2需核实IT出线计量点，单看始端表会计入母线损耗。'],
      alt: ['The floor PDU supplies protected branches to the racks. Category 2 uses the IT outputs, excluding unrelated loads and upstream losses.', '列头配电柜经带保护的支路为机柜供电。类别2统计IT出线，不含无关负荷及上游损耗。'] },
    rpdu: { k: 'rack gpurack rackdoor rackopen pdu busway', w: 'bus',
      t: ['Rack PDU outlets feed the server power supplies. For category 3, sum the kWh delivered to the IT inputs on every feed. Check for non-IT loads and strip losses.', '机架PDU插座连接服务器电源。类别3汇总各路送达IT输入端的电量，核对非IT负荷与配电条损耗。'],
      alt: ['AC feeds enter the rack power shelves. Rectifiers supply a DC busbar, then the compute and switch trays. For category 3, verify the IT input boundary before using shelf telemetry.', '交流电进入机架电源架，经整流送到直流母排，再供计算与交换托盘。类别3采用电源架遥测前须核实IT设备输入边界。'] },
    cool: { k:'lv chiller pump cwp tower crah cdu dry', w:'txlv chw cw refr', n:['Cooling electricity','制冷用电'],
      t:['The cooling switchboard supplies motor drives and equipment. Add the electrical kWh of the operating cooling units, pumps, fans and controls once. Include dedicated feeds in other rooms.', '冷却配电柜向驱动器和设备供电。汇总运行中制冷机组、水泵、风机和控制系统的电量，计入其他房间的专用回路，避免重复。'] },
    heat: { k:'pipes pump cdu crah tcs manifold', w:'chw fw tcs', n:['Heat removed','排出热量'],
      t:['The flow sensor and paired supply and return probes feed a thermal integrator. It accumulates mass flow × fluid heat capacity × temperature rise over time. Count each heat path once, including separate liquid loops.', '流量计与配对供回水温度探头接至热量积算仪。将质量流量、流体比热容与温升的乘积按时间积分。独立液冷环路也要计入，每条热路径仅统计一次。'],
      air:['The air sensors measure flow, temperature and humidity. Use mass flow times the return-to-supply enthalpy difference over time. A temperature difference alone misses latent heat.', '传感器测量风量、温度和湿度。将质量流量与回风、送风焓差的乘积按时间积分。只用温差会漏计潜热。'] },
    water: { k:'makeup wtreat', w:'mkp', n:['Water intake','总进水'],
      t:['Add each external supply once, including collected rainwater. Divide the total m³ by the IT MWh over the same period. Buried water routes are shown at grade.', '各路外部进水（含收集雨水）只计一次。总进水量（m³）除以同期IT电量（MWh）。埋管投影至地表。'] },
    makeup: { k:'tower wtreat makeup dry cwp', w:'mkp cw', n:['Make-up and discharge','补水与排污'],
      t:['Blue supplies treated make-up water. Orange follows discharge to the drain. Check both volumes against evaporation and other losses. The inlet already includes make-up water.', '蓝线为处理后的补水，橙线为排污至排水口。对照蒸发量与其他损失核查两项水量。总进水已包含补水。'],
      t2:['Dry coolers recirculate fluid in a closed loop. The fill connection is normally isolated. Check any recurring additions for service use or leakage. There is no normal tower blowdown.', '干冷器在闭式环路中循环冷却液。补水接口通常隔离，若频繁补水应核查检修用水或泄漏。无冷却塔常规排污。'] },
    reuse: {k:'wtreat makeup',w:'mkp',n:['Reuse export','外送回用水'],
      t:['Use the export meter only for eligible non-industrial reuse outside the site in WUE category 2. Internal recirculation and ordinary discharge do not qualify.', 'WUE类别2仅抵扣经计量且符合条件的场外非工业回用水量。场内循环及一般排水不可抵扣。'] },
    erf: { k:'phe pipes pump', w:'recovery', n:['Heat export','外送热量'],
      t:['The exchanger transfers heat into a separate customer circuit. The boundary meter integrates flow and the supply and return temperature difference. Confirm useful external use before reporting ERF.', '换热器将热量传递给独立用户环路。边界热量表按流量和供回水温差积分。报告ERF前须确认场外有效利用量。'] },
    fuel: { k:'fuel gen', n:['Generator fuel','发电机燃油'],
      t:['This meter records transfers from bulk storage to day tanks. Reconcile opening stock, deliveries, return flows and closing stock before converting fuel burned to emissions. K contributes to CUE category 2.', '本表记录从储罐送至日用油箱的油量。核对期初库存、进油、回油及期末库存后按实际燃油消耗折算排放。K用于CUE类别2。'] },
    refr: { k:'chiller crah', w:'refr', n:['Refrigerant log','制冷剂台账'],
      t:['Record mass added and recovered by unit and refrigerant type. Reconcile the service log with stock and equipment charge changes before converting estimated releases to CO₂e. A top-up alone does not measure a leak.', '按设备和制冷剂品种记录加注与回收质量，核对库存和设备充注量变化，估算实际排放量后折算CO₂e。加注量不能直接代表泄漏量。'] },
    wx: { k:'office', n:['Weather station','气象站'],
      t:['The shielded sensor and logger record outdoor temperature and humidity. Compare cooling performance at similar ambient conditions. Check roof exhaust and sun exposure before using the readings.', '带防辐射罩的传感器和记录仪采集室外温湿度。在相近环境条件下比较制冷性能，使用数据前应核实屋面排风与日晒影响。'] }
  };

  function set(s) { var o = {}; (s || '').split(' ').forEach(function (k) { if (k) o[k] = 1; }); return o; }
  function points(S, c, B, LV, selected) {
    var R=c.R, out=[], views=S.meterViews||{}, keys=Object.keys(views);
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
      var list=(S.instruments||[]).filter(function(a){return a.id===r.id;});
      var instr=list.find(function(a){return a.b===B&&a.f===LV;})||list.find(function(a){return a.b===B;})||list[0];
      if(instr){
        var dry=r.id==='makeup'&&!instr.details.wet;
        out.push({id:r.id,pt:r.pt,n:r.n,dev:r.dev,it:r.use==='it',name:dry?r.name:q.n,
          text:r.id==='grid'&&instr.details.room==='intakeMV'?q.mv:dry?q.t2:r.id==='heat'&&!instr.details.water?q.air:q.t,p:instr.p,f:instr.f,m:LM[instr.L]||LM.site,cam:instr.cam,
          roof:instr.L==='roof',k:set(q.k),w:set(q.w),instrument:instr,placements:list,calc:calc});
        return;
      }
    });
    return out;
  }

  // A letter can cover balancing and diagnostic instruments as well as primary readings.
  function usedBy(kpi,point){
    if(kpi.id==='WUE_1'&&point.pt==='H')return point.id==='water';
    if(point.id==='bess')return false;
    return kpi.l.indexOf(point.pt)>=0;
  }
  /* KPI tiles: value, formula in the letters of the points, letters it needs */
  function values(c) {
    var k = Q.compute(c.R), X = { 1: 'C', 2: 'D', 3: 'E' }[k.cat], out = [
      { id: 'PUE', v: F(k.pue, 2), f: ['(A + B) ÷ ' + X, '（A + B）÷ ' + X], l: 'AB' + X, t: ['Here A is imported electricity and B is on-site generation used by the facility. Storage discharge is excluded.', '本模型A为购电，B为站内发电自用量，不重复累加储能放电。'] },
      { id: 'CER', v: F(k.cer, 2), f: ['G ÷ F', 'G ÷ F'], l: 'FG', t: ['Heat removed divided by the electricity used to remove it.', '排出热量除以制冷用电。'] },
      { id: 'WUE_1', v: F(k.wue1, 2), u: 'm³/MWh', f: ['H ÷ ' + X, 'H ÷ ' + X], l: 'H' + X, t: ['Water taken in divided by the IT energy.', '进水量除以IT电量。'] },
      { id: 'CUE_1', v: F(k.cue1, 2), u: 'kg CO₂/kWh', f: ['A × grid factor ÷ ' + X, 'A × 电网因子 ÷ ' + X], l: 'A' + X, t: ['CO₂ of the grid electricity divided by the IT energy.', '电网用电的CO₂排放除以IT电量。'] },
      { id: 'CUE_2', v: F(k.cue2, 2), u: 'kg CO₂e/kWh', f: ['(A × grid factor + K) ÷ ' + X, '（A × 电网因子 + K）÷ ' + X], l: 'AK' + X, t: ['Adds generator fuel and refrigerant leaks.', '另计发电机燃油及冷媒泄漏。'] },
      { id: 'REF', v: F(k.ref, 2), f: ['renewable energy ÷ (A + B)', '可再生能源 ÷（A + B）'], l: 'AB', t: ['Eligible renewable energy divided by total energy. Count each claim once.', '符合条件的可再生能源除以总能耗，同一份权益只计一次。'] }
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
    if(p.instrument){
      var where=p.instrument;
      if(where.b>=0&&p.placements.length>1){
        out+='<select class="tc3-meter-place" data-kpi-unit aria-label="'+te(['Meter location','测点位置'])+'">'+p.placements.map(function(site,i){
          return '<option value="'+i+'"'+(site===where?' selected':'')+'>'+te(['Building ','楼栋 '])+(site.b+1)+(site.L==='int'?te([' · Floor ',' · 楼层 '])+(site.f+1):'')+'</option>';
        }).join('')+'</select>';
      }
      if(p.id==='grid'){
        out+='<b>'+where.details.kv+' kV · '+te(where.details.room==='relay'?['Relay room','继保室']:['Metering cubicle','计量柜'])+'</b>';
        out+='<small>'+te(['Site imports, estimate','全场购电估算'])+' · '+F(k.gridMWh)+' '+te(['MWh/year','MWh/年'])+'</small>';
      }
      if(p.id==='gen')out+='<b>'+te(['Standby · AC output','备用 · 交流输出'])+'</b>';
      if(p.id==='bess')out+='<b>'+te(['AC in ⇄ converter ⇄ battery','交流侧 ⇄ 变流器 ⇄ 电池'])+'</b>';
      if(p.id==='pv')out+='<b>'+F(k.kwp)+' kWp · '+te(['Estimated site use','预计自用'])+' '+F(k.pvUsed,1)+' '+te(['MWh/year','MWh/年'])+'</b>';
      if(p.id==='erf')out+='<b>ERF '+F(k.erf,2)+' · '+te(['Reuse target','回收目标'])+' '+F(k.reuse,1)+' '+te(['MWh/year','MWh/年'])+'</b>';
      if(p.id==='fuel')out+='<b>'+te(['Estimated site test emissions','全场试机排放估算'])+' · '+F(k.genT,1)+' t CO₂/'+te(['year','年'])+'</b>';
      if(p.id==='water'||p.id==='reuse')out+='<b>'+te(['Site estimate','全场估算'])+' · '+F(k.water*(p.id==='reuse'?k.wrf:1),1)+' '+te(['m³/year','m³/年'])+'</b>';
      if(p.id==='makeup')out+='<b>'+te(['H · Submeter only','H · 仅作分表'])+'</b>';
      if(p.id==='cool'||p.id==='heat'){
        out+='<b>'+te(['Site estimate','全场估算'])+' · '+F(p.id==='heat'?k.heat:k.eCool)+' '+te(p.id==='heat'?['MWh thermal/year','MWh热量/年']:['MWh electric/year','MWh电量/年'])+'</b>';
      }
      if(p.id==='refr')out+='<b>'+te(['Site estimate','全场估算'])+' · '+F(k.refT,1)+' t CO₂e/'+te(['year','年'])+'</b>';
    }
    out+='<span>'+te(p.text)+'</span>';
    if(p.id==='grid')out+='<button type="button" data-kp3="ups">'+te(['C · UPS output','C · UPS输出'])+' →</button>';
    if(p.id==='gen'||p.id==='fuel')out+='<button type="button" data-kp3="'+(p.id==='gen'?'fuel':'gen')+'">'+te(p.id==='gen'?['K · Fuel transfer','K · 燃油输送']:['B · Generator output','B · 发电机输出'])+' →</button>';
    if(p.id==='bess')out+='<a class="tc3-meter-ref" target="_blank" rel="noopener" href="https://www.energy.gov/cmei/femp/articles/battery-energy-storage-system-evaluation-method">DOE · '+te(['Storage evaluation','储能评估'])+' ↗</a>';
    if(p.id==='grid'||p.id==='ups')out+='<a class="tc3-meter-ref" target="_blank" rel="noopener" href="https://betterbuildingssolutioncenter.energy.gov/sites/default/files/attachments/Data_Center_Metering_and_Resource_Guide.pdf#page=7">DOE · '+te(['Metering guide','计量指南'])+' ↗</a>';
    if(p.id==='makeup'||p.id==='reuse')out+='<button type="button" data-kp3="water">'+te(['View site inlet','查看总进水'])+' →</button>';
    if(p.id==='makeup'&&p.instrument&&p.instrument.details.wet)out+='<a class="tc3-meter-ref" href="https://www.energy.gov/cmei/femp/best-management-practice-10-cooling-tower-management" target="_blank" rel="noopener">DOE · '+te(['Cooling water balance','冷却水平衡'])+' ↗</a>';
    if(p.id==='heat'||p.id==='cool'){
      out+='<small>CER = G ÷ F = '+F(k.cer,2)+'</small><button type="button" data-kp3="'+(p.id==='heat'?'cool':'heat')+'">'+te(p.id==='heat'?['F · Cooling power','F · 制冷用电']:['G · Thermal measurement','G · 热量计量'])+' →</button>';
      if(p.id==='heat')out+='<a class="tc3-meter-ref" target="_blank" rel="noopener" href="https://www.energy.gov/sites/default/files/2025-09/femp_mv_5_0_data-center-addendum_092025.pdf#page=44">DOE · '+te(['Metering guidance','计量指南'])+' ↗</a>';
    }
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
        var on = p.id === st.id, off = kv && !usedBy(kv,p);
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
    // Cup rotor, shielded outdoor sensor, and the logger facing the service strip.
    var plant=g.DCPlant;
    S.cyl(x+.7,y+2.68,z,.02,.32,o(G));
    S.cyl(x+.7,y+2.985,z,.049,.085,o(G));
    for(var j=0;j<3;j++){
      var a=j*Math.PI*2/3,cx=x+.7+.218*Math.cos(a),cz=z+.218*Math.sin(a);
      plant.rod(S,[x+.7,y+3.03,z],[cx,y+3.03,cz],.009,o(G));
      S.cyl(cx,y+2.978,cz,.064,.104,o([52,70,85]));
    }
    S.cyl(x,y+3.17,z,.023,.15,o(G));
    S.box(x-.32,y+3.291,z-.013,x+.358,y+3.314,z+.013,o(G));
    S.box(x+.126,y+3.225,z-.013,x+.338,y+3.393,z+.013,o([224,92,60]));
    S.cyl(x-.7,y+2.169,z,.047,.509,o(G));
    S.box(x-.232,y+1.105,z-.259,x+.232,y+1.717,z-.045,o(W));
    S.box(x-.219,y+1.123,z-.274,x+.219,y+1.694,z-.258,o(G));
    plant.sign(S,x,y+1.415,z-.278,.31,.408,8,171,'roof','office',f);
    S.box(x+.166,y+1.54,z-.282,x+.192,y+1.575,z-.268,o([81,227,189],{m:GE.M.glow}));
    S.pipe([[x-.7,y+2.18,z],[x-.7,y+2.59,z],[x-.062,y+2.59,z],[x-.062,y+1.61,z],[x-.062,y+1.61,z-.09]],.014,o([51,72,89]));
    S.pick([x - .95, y, z - .4, x + .98, y + 3.45, z + .4], 'office', f, 'roof');
    S.picks[S.picks.length-1].tip=['Weather station — local outdoor temperature, humidity and wind. Check the exposure before comparing sites.', '气象站 — 记录室外温湿度与风速。跨站点比较前须核实传感器安装环境。'];
    S.mod = m0;
    S.meta.wx = [x, y, z, f];
    S.instruments.push({id:'wx',b:0,f:f,L:'roof',kind:'office',p:[x,y+3.42,z],
      cam:{t:[x,y+1.902,z],d:4.23,yaw:Math.PI-.335,pit:.149,f:-1,fov:1.026,local:true},
      targets:[[x,y+1.415,z-.282],[x-.7,y+2.325,z-.176]],details:{display:171}});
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

  g.DC3DKpi = { points: points, values: values, panel: panel, usedBy: usedBy };
})(window);
