/* Fire protection study. No executable release logic. Distinguish adopted requirements,
 * illustrative planning allowances and product-specific calculation examples. */
(function(g){
  'use strict';
  var D=g.DCDB, PU='https://pelayanan.jakarta.go.id/download/regulasi/peraturan-menteri-pekerjaan-umum-nomor-26-prt-m-2008-tentang-persyaratan-teknis-sistem-proteksi-kebakaran-pada-bangunan-gedung-dan-lingkungan.pdf', ISO='https://www.iso.org/standard/',
    NFPA='https://www.nfpa.org/for-professionals/codes-and-standards/list-of-codes-and-standards',
    SKKNI='https://skkni-api.kemnaker.go.id/v1/public/documents/73eaa390-558e-4f51-8679-68704b704dcb/download#page=34';
  var src={
    building:'https://peraturan.go.id/files/pp16-2021bt.pdf#page=25',
    yard:PU+'#page=36',manual:PU+'#page=198',control:PU+'#page=237',
    pump:'https://ciptakarya.pu.go.id/berita-detail?13715=',
    standpipe:'https://www.nfpa.org/news-blogs-and-articles/blogs/2021/11/19/standpipe-system-design-and-calculations',
    gas:ISO+'79444.html',mcp:ISO+'55319.html',asd:ISO+'50806.html',dc:ISO+'82250.html',
    fm:'https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?isGated=false&itemId=%7B2D62FBAB-83CA-4B26-A447-72D7EF6D574D%7D#page=18',
    valve:'https://www.vikinggroupinc.com/sites/default/files/documents/Preaction%20System%20Manual.pdf#page=18',
    battery:'https://www.ul.com/services/ul-9540a-test-method',
    experience:'https://www.usfa.fema.gov/blog/responding-to-fires-that-include-energy-storage-systems-are-a-new-and-evolving-hazard/',
    extinguisher:'https://www.osha.gov/etools/evacuation-plans-procedures/emergency-standards/portable-extinguishers/about',
    ig:ISO+'55351.html',
    hfc:'https://prod-edam.honeywell.com/content/dam/honeywell-edam/hbt/en-us/documents/manuals-and-guides/user-manuals/HSN-MNL-H2-R4-HFC-227EA-CLEAN-AGENT-SYSTEM-MANUAL.pdf#page=33',
    fk:'https://prod-edam.honeywell.com/content/dam/honeywell-edam/hbt/en-us/documents/manuals-and-guides/user-manuals/HSN-MNL-F2-R4-FK-5-1-12-CLEAN-AGENT-SYSTEM-MANUAL.pdf#page=35'
  };
  var names={
    building:'PP 16/2021 • Art. 31',yard:'Permen PU 26/2008 • §2.3.5',manual:'Permen PU 26/2008 • §5.7.1.4.7',
    control:'Permen PU 26/2008 • §6.9',pump:'SNI 6570:2023',standpipe:'NFPA 14',
    gas:'ISO 14520-1:2023',mcp:'ISO 7240-11',asd:'ISO 7240-20',dc:'ISO/IEC 22237-6:2024',
    fm:'FM DS 5-32',valve:'Viking • Preaction',battery:'UL 9540A',hfc:'Honeywell • HFC-227ea',fk:'Honeywell • FK-5-1-12',
    experience:'USFA • ESS',extinguisher:'OSHA • Extinguishers',ig:'ISO 14520-15 • IG-541'
  };
  function standard(k,r,en,zh,url){
    var c=names[k]||k;
    var st=D.standards.find(function(x){return x.c===c;});
    if(!st){st={c:c,r:r,a:'FIRE'};D.standards.push(st);}
    Object.assign(st,{en:en,zh:zh,url:url||src[k]||NFPA,src:c});
  }
  standard('building','ID','Building fire safety, active and passive measures, smoke control and fire control facilities. Confirm scope by building classification and size.','建筑消防安全、主动与被动防护、防排烟及消防控制设施。按建筑分类和规模核实适用范围。');
  standard('yard','ID','Fire appliance access and yard hydrant supply. Check public hydrant coverage, actual unobstructed routes and the local fire service brief.','消防车通道及室外消火栓供水。核查市政消火栓覆盖、实际无障碍路线和当地消防部门要求。');
  standard('manual','ID','Manual alarm points by exits. Check the actual path of travel, permitted exceptions, visibility and access.','出口附近的手动报警按钮。核对实际行走距离、例外条件、可见性和可达性。');
  standard('control','ID','Fire control room access, separation, ventilation, communications and response information. Confirm local adoption.','消防控制室入口、防火分隔、通风、通信及应急资料。核实当地采用要求。');
  standard('pump','ID','Installation of stationary fire pumps. Confirm the adopted edition with BSN and the authority.','固定消防泵安装。向印尼国家标准局及主管部门核实采用版本。');
  standard('SNI 03-3985 / SNI 03-1745','ID','Detection and fire alarms / standpipe and hose systems. Kemnaker references these families. Confirm current editions with BSN.','火灾探测与报警 / 立管及消防水带系统。印尼人力部文件引用这些系列，现行版本请核对BSN。',SKKNI);
  standard('SNI 3989','ID','Automatic sprinkler systems. Determine the applicable part, edition, hazard and water demand for this building with BSN and the authority.','自动喷水灭火系统。与印尼国家标准局及主管部门核实适用分册、版本、危险等级及用水量。',PU+'#page=151');
  standard('dc','INT','Data centre protection against physical events, including internal fire. Coordinate fire safety and physical access.','数据中心物理安全，包括内部火灾。协调消防与门禁。');
  standard('mcp','INT','Manual call point product requirements and tests. Local installation rules govern positions.','手动火灾报警按钮产品要求及试验。安装位置按当地规范核实。');
  standard('asd','INT','Aspirating smoke detector performance and tests. Validate the installed sampling network separately.','吸气式感烟探测器性能与试验。另行验证现场采样管网。');
  standard('gas','INT','Gaseous systems. Apply the appropriate agent-specific part and review enclosure integrity, exposure and pressure relief.','气体灭火系统。采用相应灭火剂分册，校核围护结构完整性、人员暴露和泄压。');
  standard('ig','INT','Agent-specific physical properties and system design for IG-541. Check the current edition and oxygen exposure in the protected space.','IG-541物理性质和系统设计。核对现行版本与防护区内的氧浓度及人员暴露。');
  standard('fm','INT','Data centre property protection guidance for equipment rooms, water protection and supplemental clean agents. Check insurer requirements.','数据中心设备间、水灭火及补充洁净气体财产防损指南。核对保险方要求。');
  standard('NFPA 72','US','Fire alarms and signalling. Separate alarm, supervisory and trouble events.','火灾报警与信号。区分火警、监管和故障信号。');
  standard('NFPA 13','US','Automatic sprinkler installations, including preaction arrangements.','自动喷水灭火系统安装，包括预作用系统。');
  standard('standpipe','US','Standpipes and hose connections. Check remote outlet demand and pressure zones.','立管与水带接口。校核最不利点流量及压力分区。');
  standard('NFPA 20 / 22 / 24','US','Stationary fire pumps, fire water tanks and private service mains.','固定消防泵、消防水池及专用消防管网。');
  standard('NFPA 10 / 25','US','Portable extinguishers and inspection, testing and maintenance of water-based protection.','手提灭火器与水灭火系统检查、测试和维护。');
  standard('battery','US','A test method for thermal runaway propagation in energy storage. Check the tested configuration and separate installation requirements.','储能热失控蔓延试验方法。核对试验配置及安装要求。');
  D.standards.forEach(function(s){if(s.a==='FIRE'&&!s.url&&s.r==='US')s.url=NFPA;});
  D.glossary.push(
    ['MCP','手动报警按钮','Manual call point used to report a fire. The agent release station is a separate control.','手动发出火警的装置。气体灭火手动启动装置另设。'],
    ['FACP','火灾报警控制器','Fire alarm control panel that identifies the event and zone, then executes the approved response matrix.','识别事件和分区并执行批准联动矩阵的控制器。'],
    ['FDC','消防水泵接合器','Fire department connection for an external firefighting water supply to a building system.','向建筑消防管网补充供水的消防队接口。'],
    ['Jockey pump','稳压泵','Maintains normal pressure against small losses. The main fire pump supplies firefighting demand.','补偿小量损失以维持管网压力。消防流量由消防主泵提供。'],
    ['Clean agent','洁净灭火剂','Electrically nonconductive agent with no residue after evaporation. Exposure, evacuation, room leakage and equipment risk still require evaluation.','蒸发后不留残余且不导电的灭火剂。仍需评估暴露、疏散、房间泄漏及设备风险。']
  );
  // Halocarbon example from the manuals linked above. Input limits in the UI bound a
  // sensitivity study only. Neither a concentration selection nor an occupancy calculation.
  function quantity(ag,V,C,T){
    if((ag!==1&&ag!==2)||![V,C,T].every(Number.isFinite)||V<=0||C<=0||C>=100||T<10||T>30)return null;
    var s=ag===1 ? 0.1269+0.0005*T : 0.0664+0.000274*T;
    return {s:s,kg:V/s*C/(100-C)};
  }
  // Permen PU 26/2008 §2.3.5.4, yard hydrant only. No inference about total storage.
  function delivered(q,minutes){
    if(!Number.isFinite(q)||!Number.isFinite(minutes)||q<=0||minutes<=0)return null;
    return q*minutes*60/1000;
  }
  var yard={flow:38,bar:3.5,minutes:30};
  yard.volume=delivered(yard.flow,yard.minutes);
  D.fire={src:src,names:names,quantity:quantity,yard:yard,delivered:delivered,
    zoneArea:800,studyHeight:4.5,plantArea:2000,
    scope:['Study examples only. Have the fire engineer, local authority (Damkar) and insurer confirm the adopted codes, hazard classification and acceptance tests for this site.','仅供方案研究。请消防工程师、当地消防主管部门（Damkar）及保险方确认当地采用规范、危险等级及验收试验。'],
    review:[
      [['Compartments & escape','防火分区与疏散'],['Map rated walls and doors, cable penetrations, smoke paths, protected stairs, emergency lighting, exit capacity and fire appliance access. Test door release without compromising egress.','标出防火墙和门、线缆穿越、防排烟路径、疏散楼梯、应急照明、出口容量及消防车通道。验证门禁释放且不妨碍疏散。'],['building','dc']],
      [['Detection & alarm','探测与报警'],['Map ceiling, return-air and void sampling to real airflow. Test sensitivity and transport time. Check manual call points near required exits and the 60 m travel provision with its exceptions. A manual fire alarm and an agent release are distinct inputs.','按实际气流布置顶棚、回风及夹层采样点。测试灵敏度与传输时间。核查出口附近手报及60 m行走距离条款和例外。手动火警与灭火剂释放分别输入。'],['manual','mcp','asd']],
      [['Fire control room','消防控制室'],['Review two directions of access, fire separation, backup power, ventilation, plans, telephone, alarm zone display and pump and smoke-control status. The NOC receives a copy of events.','核查两个方向的通道、防火分隔、备用电源、通风、图纸、电话、火警分区显示、水泵及防排烟状态。运行中心接收事件副本。'],['control']],
      [['Hall & containment','机房与封闭通道'],['Check obstructions above and below containment. In this double-interlock example detection and loss of air pressure admit water. Only open heads discharge. Prove delivery time and test faults separately.','核查封闭通道上下的遮挡。双联锁示例中探测信号与失压同时满足时进水，仅开启的喷头喷水。验证到水时间并逐项测试故障。'],['valve','fm']],
      [['MMR & electrical rooms','互联室与电气间'],['Review each enclosure and energised hazard separately. For supplemental gas verify agent approval, release logic, warnings, egress, exposure, dampers, venting, noise, leakage, retention and safe re-entry. Evaluate outdoor transformers separately.','逐间评估围护及带电危险。补充气体系统核查许可、释放逻辑、警报、疏散、暴露、风阀、泄压、噪声、泄漏、保持及安全再进入。室外变压器另行评估。'],['gas','fm']],
      [['Fire water & access','消防供水与通道'],['Check available public hydrants and the 50 m unobstructed reach from fire appliance routes. Trace the ring, valves, inlets and risers. Establish simultaneous demands, residual pressures, elevation and friction losses, usable storage, refill and pump curves.','核对市政消火栓和消防车通道50 m无障碍可达范围。检查环网、阀门、接合器及立管。确定同时用水、剩余压力、高差、摩阻、有效储量、补水和水泵曲线。'],['yard','pump','standpipe']],
      [['Batteries & storage','电池与储能'],['Assess the installed chemistry, separation, gas hazards, ventilation, propagation, explosion risk and response plan. Review representative test evidence for lithium systems. Clean agent alone cannot establish control of thermal runaway.','按实际化学体系评估分隔、气体危险、通风、蔓延、爆炸风险及应急预案。锂电系统须审查代表性试验资料。不能仅凭洁净灭火剂认定热失控受控。'],['battery','fm']]
    ]};
})(window);
