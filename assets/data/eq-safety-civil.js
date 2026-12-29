/* Fire Protection, Security, Monitoring & Control, Civil/Structural/Architectural */
(function (g) {
  var D = g.DCDB || (g.DCDB = { systems: [], equipment: [] });
  var BID = 'By Bidder / 投标人填写';
  D.equipment.push(

  /* ============================ FIRE PROTECTION ============================ */
  { id: 'FP-01', sys: 'FP', cls: 'M', en: 'Addressable Fire Alarm & Detection System', zh: '可寻址火灾自动报警系统',
    fireSources:['building','manual','control','fm'],
    fn:['Locates alarms, warns occupants and reports alarm, supervisory and fault conditions to the fire control room.','定位火警、通知人员，将报警、监管和故障信号送至消防控制室。'],
    ty:['Addressable panels with monitored loops, isolators, notification circuits and supervised secondary power.','可寻址主机配监视回路、隔离模块、警报回路和受监视备用电源。'],
    s:[['Document pathway class, fault isolation, circuit loading, voltage drop and network survivability by function.','记录各功能所需线路等级、故障隔离、回路负荷、压降与网络生存能力。'],
       ['Distinguish manual alarms from releasing stations. Verify the approved matrix for warning, egress, smoke control, door release and power interfaces.','区分手动报警及灭火启动。核查警报、疏散、防排烟、门禁及电源接口的联动矩阵。'],
       ['Calculate standby and alarm loads for the required periods, including sounders, strobes, controls and battery derating. Separate NOC monitoring from release control.','按监视与报警时长核算声光警报、控制负荷和电池降额。运行中心监视与灭火释放控制分离。']],
    tpg: [
      ['Manufacturer / panel model', '制造商 / 主机型号', '-', BID],
      ['Approvals', '认证', '-', 'EN 54 / UL 864 / GB 4717 (CCCF)'],
      ['Loops per panel / devices per loop', '每台回路数 / 每回路设备数', 'no.', BID],
      ['Loop wiring class', '回路接线等级', '-', BID],
      ['Panel networking / redundancy', '主机联网 / 冗余', '-', BID],
      ['Standby / alarm duty and capacity','备用 / 报警时间及容量','h / min / Ah', BID],
      ['Event log capacity', '事件记录容量', 'events', BID],
      ['BMS interface', 'BMS接口', '-', BID]
    ],
    std: ['NFPA 72', 'NFPA 75', 'NFPA 76', 'EN 54', 'GB 50116', 'GB 4717', 'SNI 03-3985'],
    t: [['100% device test, cause-and-effect matrix verification, battery capacity test.', '设备100%测试、联动矩阵验证、电池容量测试。']] },

  { id: 'FP-02', sys: 'FP', cls: 'M', en: 'Aspirating Smoke Detection (ASD / VESDA-type)', zh: '吸气式感烟火灾探测（极早期）',
    fireSources:['asd','fm'],
    fn:['Draws air to a smoke sensor for early warning in high-airflow or concealed areas.','将空气抽至感烟元件，在高风量或隐蔽区域提供早期预警。'],
    ty:['Aspirator, filter, sampling pipework and supervised airflow. Model the actual network with the approved detector design tool.','吸气泵、过滤器、采样管及气流监测。用认可的探测器设计工具模拟实际管网。'],
    s:[['Map ceiling, void, containment and return-air paths. Verify sensitivity at sampling ports under expected dilution.','标明顶棚、夹层、封闭通道及回风路径。按预期稀释条件验证采样点灵敏度。'],
       ['Document thresholds, pipe balance, hole diameters, response time, blockage and fan faults. Test representative fan operating states.','记录阈值、管网平衡、孔径、响应时间、堵塞和风机故障。测试代表性风机运行状态。']],
    tpg: [
      ['Sensitivity range', '灵敏度范围', '%obs/m', BID],
      ['Classification', '等级', '-', BID],
      ['Calculated / tested transport time', '计算 / 实测传输时间', 's', BID],
      ['Pipe length / number of pipes', '采样管长度 / 数量', 'm / no.', BID],
      ['Airflow monitoring', '气流监测', '-', BID],
      ['Filter life', '过滤器寿命', 'years', BID]
    ],
    std: ['ISO 7240-20', 'EN 54-20', 'NFPA 72', 'BS 6266', 'GB 50116', 'GB 15631'],
    t: [['Smoke and transport-time tests from the farthest sampling hole.', '从最远采样孔进行烟雾及传输时间测试。']] },

  { id: 'FP-03', sys: 'FP', cls: 'M', en: 'Clean-Agent Gaseous Suppression (Halocarbon)', zh: '洁净气体灭火系统（卤代烃类）',
    fireSources:['gas','fm','hfc','fk'],
    fn:['Supplemental protection for a defined enclosure where risk analysis permits total flooding. Coordinate required water protection separately.','对经风险评估可全淹没的特定防护区提供补充保护。另行协调所需的水灭火保护。'],
    ty:['Approved agent, listed cylinder bank, manifold, release controls, supervised distribution, nozzles and pressure relief as determined by design.','经许可的灭火剂、认证瓶组、集流管、释放控制、受监视管网、喷嘴及经计算的泄压设施。'],
    s:[['Confirm fuel and electrical hazard, agent approval and environmental restrictions. Verify net volumes including connected voids, altitude and temperature range.','确认可燃物及带电危险、灭火剂许可与环保限制。核查净容积、连通夹层、海拔及温度范围。'],
       ['Verify minimum and maximum concentrations, pipe flow, nozzle coverage, discharge time and retention. Test enclosure leakage and check pressure limits and acoustic risk.','核对最低和最高浓度、管网流量、喷嘴覆盖、喷放与保持时间。测试围护泄漏并核查压力与声学风险。'],
       ['Assess occupancy, exposure duration, warnings, accessible escape, delays, manual controls, interlocks, ventilation and re-entry before approval.','批准前评估人员、暴露时间、警报、无障碍疏散、延时、手动控制、联锁、通风及再进入。']],
    tpg: [
      ['Agent type', '灭火剂类型', '-', BID],
      ['Minimum / maximum concentration', '最低 / 最高浓度', '%', BID],
      ['Discharge time', '喷放时间', 's', BID],
      ['Hold (soaking) time', '浸渍时间', 'min', BID],
      ['Cylinder storage pressure', '储存压力', 'bar', BID],
      ['Nozzle type / acoustic data', '喷嘴类型 / 声学资料', '-', BID],
      ['Approvals', '认证', '-', BID],
      ['Reserve agent', '备用灭火剂', '-', BID]
    ],
    std: ['NFPA 2001', 'ISO 14520', 'EN 15004', 'GB 50370', 'GB 50263'],
    t: [['Door-fan integrity test, pipe pressure test, simulated release (no agent) with cause & effect.', '门风扇密闭测试、管道压力试验、模拟释放（不喷药）及联动验证。']] },

  { id: 'FP-04', sys: 'FP', cls: 'S', en: 'Inert Gas Suppression (IG-541 / IG-55)', zh: '惰性气体灭火系统（IG-541 / IG-55）',
    fireSources:['gas','ig','fm'],
    fn:['Inert gas reduces oxygen in a defined enclosure. Assess exposure and evacuation before selecting the agent.','惰性气体降低指定防护区的氧浓度。选型前评估人员暴露与疏散。'],
    ty:['High-pressure cylinders and manifold with pressure controls, dedicated pipework, nozzles and pressure relief.','高压瓶组及集流管配压力控制、专用管道、喷嘴及泄压装置。'],
    s:[['Calculate quantity and oxygen conditions by the selected gas method. Halocarbon mass equations do not apply. Verify pipe pressure, acoustic effects, relief paths and retention.','按所选气体计算用量与氧浓度，不能套用卤代烃公式。验证管压、声学影响、泄压路径及保持时间。'],
       ['Review exposure at local altitude, warning, egress, discharge controls and safe re-entry.','核对当地海拔下的暴露、警报、疏散、喷放控制和安全再进入。']],
    tpg: [
      ['Agent', '灭火剂', '-', 'IG-541 or IG-55'],
      ['Design concentration', '设计浓度', '%', BID],
      ['Discharge criterion and time', '喷放判据及时间', 's', BID],
      ['Storage pressure', '储存压力', 'bar', BID],
      ['Cylinder room area', '钢瓶间面积', 'm²', BID]
    ],
    std: ['NFPA 2001', 'ISO 14520', 'GB 50370'],
    t: [['Integrity test and pipe network pressure test.', '密闭性测试及管网压力试验。']] },

  { id: 'FP-05', sys: 'FP', cls: 'M', en: 'Pre-Action Sprinkler System (Double Interlock)', zh: '预作用自动喷水灭火系统（双连锁）',
    fireSources:['fm','valve','building'],
    fn:['In this example a listed controller admits water only after fire detection and loss of supervisory gas pressure. Water exits open sprinklers.','此示例中认证控制器在火灾探测及监视气压下降两个条件均满足时允许进水。水从开启的喷头流出。'],
    ty:['Supervised isolation, check and preaction valves, release trim, air or nitrogen, low pressure switch, waterflow indication, drains and test points.','受监视的隔离阀、止回阀和预作用阀、释放组件、空气或氮气、低压开关、水流指示、排水及测试点。'],
    s:[['Select a listed assembly and verify the release matrix, independent fault states, valve supervision and water delivery to the remote test point.','选用认证组件并校验释放矩阵、独立故障状态、阀位监视和最远试验点到水时间。'],
       ['Check occupancy hazard, design area and density, clearances at containment and cable trays, drainability, corrosion control and hydraulic losses.','核对危险等级、作用面积、强度、封闭通道及桥架净空、排水、防腐与水力损失。']],
    tpg: [
      ['System type', '系统类型', '-', 'Double-interlock pre-action'],
      ['Design density / area', '设计喷水强度 / 作用面积', 'mm/min / m²', BID],
      ['Sprinkler type / temperature', '喷头类型 / 温度', '- / °C', BID],
      ['Supervisory gas', '监督气体', '-', BID],
      ['Max. water delivery time', '最大出水时间', 's', BID],
      ['Valve approvals', '阀门认证', '-', BID]
    ],
    std: ['NFPA 13', 'NFPA 75', 'EN 12845', 'GB 50084', 'SNI 3989'],
    t: [['Test detection only, low pressure only and the combined trip. Verify hydrostatic integrity, delivery time, waterflow and restoration per approved plan.','分别测试仅探测、仅低压及组合开阀，按批准计划验证水压、到水时间、水流与复位。']] },

  { id:'FP-06', sys:'FP', cls:'S', en:'Fire Pump Set & Water Storage', zh:'消防泵组与储水设施',
    fireSources:['pump','yard','standpipe'],
    fn:['Supplies firefighting demand from the verified source to the distribution main. A pressure maintenance pump compensates for small losses.','由核实水源向消防干管提供消防流量。稳压泵补偿小量损失。'],
    ty:['The example shows a reservoir, suction header, electric duty pump, diesel standby, jockey pump, controllers, discharge checks, isolation and test provisions.','示例含水池、吸水总管、电动主泵、柴油备用泵、稳压泵、控制柜、出水止回、隔离及试验设施。'],
    s:[['Calculate remote residual pressure, static head and losses for each required simultaneous demand. Verify supply reliability, driver power, suction conditions and pump curves.','按所需同时用水工况计算最不利点余压、静扬程与损失。核查供水可靠性、动力、吸入条件与泵曲线。'],
       ['Check usable volume, duration, refill reliability, level alarms and maintenance isolation. A single hydrant demand cannot establish tank capacity.','核实有效容积、持续时间、补水可靠性、液位报警及检修隔离。不能仅凭消火栓工况确定水池容量。']],
    tpg: [
      ['Rated flow / pressure', '额定流量 / 压力', 'L/s / bar', 'Per hydraulic calc.'],
      ['Duty / standby / pressure maintenance','主泵 / 备用泵 / 稳压泵','-',BID],
      ['Controller, driver and listing','控制器、驱动与认证','-',BID],
      ['Usable storage / refill rate','有效储量 / 补水流量','m³ / L/s',BID]
    ],
    std:['SNI 6570:2023','NFPA 20','NFPA 22','NFPA 25','GB 50974','GB 6245'],
    t:[['Test automatic start, pump duty points, standby operation, status, alarms and supply under the approved acceptance procedure.','按批准验收方案测试自启、泵工况、备用运行、状态、报警及供水。']] },

  { id: 'FP-07', sys: 'FP', cls: 'S', en: 'Water Leak Detection System', zh: '漏水检测系统',
    fn: ['Locates water/coolant leaks under raised floors, around CRAHs, CDUs, pipe routes and liquid-cooled racks.', '定位架空地板下、精密空调、CDU、管道路由及液冷机柜周边的漏水/漏液点。'],
    fireSources:['fm'],
    ty:['Sensing cable or point sensors compatible with the actual liquid. Provide fault supervision and a zone map.','采用与实际液体相容的感应线或点式探头，配故障监视及分区图。'],
    s:[['Coordinate leak alarms with the BMS. Check redundancy and safe thermal response before proposing automatic cooling isolation. Keep leak controls independent of fire-water isolation.','漏液报警与楼控协调。自动隔离冷却前验证冗余及安全热响应。漏液控制与消防水隔离独立。']],
    tpg: [
      ['Max. cable length per controller', '每台控制器最大线缆长度', 'm', BID],
      ['Location accuracy', '定位精度', 'm', BID],
      ['Detection response', '探测响应', 's', BID],
      ['Interface', '接口', '-', BID]
    ],
    std: ['GB 50174', 'FM DS 5-32'],
    t: [['Wet test at multiple points; location accuracy verification.', '多点湿测；定位精度验证。']] },

  { id: 'FP-08', sys: 'FP', cls: 'S', en: 'Li-ion Battery Room Protection (Off-Gas Detection)', zh: '锂电池室防护（电解液气体探测）',
    fireSources:['battery','experience','fm'],
    fn:['Monitors battery hazards. Gas detection may provide warning, but the event sequence and warning time vary.','监测电池危险。气体探测可能提供预警，事件顺序和提前量不固定。'],
    ty:['Select gas species and sensor locations by cell chemistry, tested failure behaviour, enclosure geometry and airflow.','根据电芯类型、试验失效特性、围护结构与气流选择探测气体及传感器位置。'],
    s:[['Review propagation and explosion hazards, separation, ventilation, emergency response and firefighting access. Check UL 9540A evidence against the installed configuration.','评估蔓延、爆炸、分隔、通风、应急响应及消防通道。核实UL 9540A试验与实际配置的一致性。'],
       ['Verify alarm, isolation and ventilation logic as an integrated design. Gas suppression alone does not establish thermal runaway control.','综合校核报警、隔离与通风逻辑。不能仅凭气体灭火认定热失控受控。']],
    tpg: [
      ['Detection target / range','探测对象 / 量程','-',BID],
      ['Response under tested conditions','试验条件下响应','s',BID],
      ['Approved cause and effect / interfaces','批准的联动逻辑 / 接口','-',BID]
    ],
    std: ['NFPA 855', 'NFPA 68/69', 'UL 9540A'],
    t: [['Sensor bump test and cause-and-effect verification.', '传感器标定测试及联动验证。']] },

  { id: 'FP-09', sys: 'FP', cls: 'S', en: 'Portable Extinguishers, EPO & Fire Safety Signage', zh: '手提灭火器、紧急断电（EPO）及消防标识',
    fireSources:['extinguisher','building'],
    fn:['Supports escape and initial response by trained personnel. Assess the need for emergency power isolation separately.','支持疏散及受训人员初期处置。另行评估紧急断电需求。'],
    ty:['Hazard-rated extinguishers, visible escape signs and identified emergency controls where applicable.','按危险选择灭火器，设置清晰疏散标识及适用的应急控制装置。'],
    s:[['Verify fire rating and suitability for energised equipment, travel routes, accessibility and confined-space risks. Check consequences for critical and life-safety circuits before approving isolation.','核查灭火等级、带电设备适用性、行走路线、可达性和受限空间风险。批准断电前评估对关键及生命安全回路的影响。']],
    tpg: [
      ['Extinguisher type / rating', '灭火器类型 / 级别', '-', BID],
      ['Max. travel distance', '最大保护距离', 'm', BID],
      ['EPO protection', 'EPO防护', '-', BID]
    ],
    std: ['NFPA 10', 'NFPA 70 Art. 645', 'GB 50140'],
    t: [['Inspection and tagging.', '检查并挂牌。']] },

  { id:'FP-10',sys:'FP',cls:'S',en:'Manual Call Points & Occupant Notification',zh:'手动火灾报警按钮与人员警报',
    fireSources:['manual','mcp','building'],
    fn:['A manual call point (MCP) initiates a fire alarm. Sounders, strobes or voice systems warn occupants under the approved matrix.','手动报警按钮发起火警，按批准的联动矩阵通过声光或语音警报通知人员。'],
    ty:['Addressable MCPs, monitored circuits and audible and visual notification devices.','可寻址手报、受监视回路及声光警报器。'],
    s:[['Map required exits, actual walking distances, accessible mounting and visibility. Check the 60 m provision and applicable exceptions in Permen PU 26/2008.','核对规定出口、实际行走距离、无障碍安装及可见性。核查印尼公共工程部26/2008号令的60 m条款及适用例外。'],
       ['Distinguish MCPs from agent release and abort stations. Account for equipment noise, hearing protection, obstructions and emergency power.','区分手报与灭火启动及停止装置。计及设备噪声、听力防护、遮挡及应急电源。']],
    tpg:[['Call point type / quantity by floor','手报类型 / 各层数量','-',BID],['Longest verified travel route','核实的最远行走路线','m',BID],['Sound / visual coverage study','声光覆盖校核','-',BID],['Circuit current / voltage drop','回路电流 / 压降','A / V',BID]],
    std:['Permen PU 26/2008 §5.7.1.4.7','SNI 03-3985','ISO 7240-11','NFPA 72'],
    t:[['Witness alarm identification, indication, notification coverage and circuit fault monitoring. Verify absence of unintended release.','见证报警识别、显示、警报覆盖和线路故障监视，验证无误释放。']] },

  { id:'FP-11',sys:'FP',cls:'M',en:'Fire Control Room & Emergency Communications',zh:'消防控制室与应急通信',
    fireSources:['control','building','dc'],
    fn:['Dedicated incident coordination with zone displays, alarm controls, emergency telephone and fire service information. The NOC receives status.','独立应急指挥，配置分区显示、报警控制、消防电话和消防队资料。运行中心接收状态。'],
    ty:['Indoor example near the entrance with alarm panel, plans, communications, pump indications and smoke control status.','入口附近室内示例，设置火警主机、图纸、通信、水泵指示及防排烟状态。'],
    s:[['Verify required access from two directions, protection of the room and routes, separation, ventilation, lighting, emergency power and operations staffing.','核对双向通道、房间及通道防护、分隔、通风、照明、应急供电与值守。'],
       ['Coordinate all buildings and floors. Provide current plans, zone and valve maps, event records and approved procedures.','协调各楼各层。配备现行图纸、分区及阀门图、事件记录与批准程序。']],
    tpg:[['Room location and access routes','位置及通道','-',BID],['Separation / backup power','防火分隔 / 备用电源','-',BID],['Panel / communications schedule','主机 / 通信清单','-',BID],['Smoke control and water interfaces','防排烟及水系统接口','-',BID]],
    std:['PP 16/2021 Art. 31','Permen PU 26/2008 §6.9','SNI 03-3985','NFPA 72'],
    t:[['Test indications by building, communications, emergency power, failover and incident response with the operator and fire service.','与运营及消防部门按楼测试状态显示、通信、应急电源、切换及响应。']] },

  { id:'FP-12',sys:'FP',cls:'M',en:'Yard Hydrants, Standpipes & Fire Brigade Inlets',zh:'室外消火栓、立管与消防水泵接合器',
    fireSources:['yard','standpipe','pump'],
    fn:['Provides external firefighting outlets, landing hose valves and inlets for supplementary fire brigade supply.','提供室外消防取水、楼层消火栓阀及消防队补水接合器。'],
    ty:['Sectionalised ring main, hydrants, wet standpipes, landing valves and marked fire department connections with backflow protection.','分段环网、消火栓、湿式立管、楼层阀及带防回流措施和标识的接合器。'],
    s:[['Map public and private hydrants, fire appliance routes and unobstructed reach. Check the 50 m access provision against actual paths.','标明市政及自有消火栓、消防车通道与无障碍可达范围。按实际路径校核50 m条款。'],
       ['Evaluate remote outlet pressure and flow, zoning, simultaneous demands, elevation and friction. Separate wet risers from downstream dry preaction pipework.','评估最不利点压力流量、分区、同时用水、高差与摩阻。湿式立管与预作用阀后干管分开。']],
    tpg:[['Hydrant / outlet / inlet locations','室外栓 / 楼层栓 / 接合器位置','-',BID],['Connection type / pressure zone','接口类型 / 压力分区','-',BID],['Hydrant demand / residual pressure','室外栓流量 / 剩余压力','L/s / bar',BID],['Standpipe demand / remote pressure','立管流量 / 最不利点压力','L/s / bar',BID]],
    std:['Permen PU 26/2008 §2.3.5','SNI 03-1745','NFPA 14','NFPA 24','NFPA 25'],
    t:[['Verify isolation and supervision, flushing, pressure tests, flow at remote outlets and fire brigade access.','验证隔离与监视、冲洗、试压、最不利点出水及消防队通行。']] },

  /* ================================ SECURITY ================================ */
  { id: 'SC-01', sys: 'SC', cls: 'M', en: 'Access Control System (Card + Biometric)', zh: '门禁系统（卡+生物识别）',
    fn: ['Controls and logs every entry through layered zones (site → building → data hall → cage/rack) with multi-factor authentication.', '通过分层区域（场地→建筑→机房→笼位/机柜）控制并记录每一次进入，采用多因素认证。'],
    ty: ['Encrypted smart cards (DESFire EV3 / SEOS), face/palm-vein biometrics, anti-passback, rack-level e-locks.', '加密智能卡（DESFire EV3/SEOS）、人脸/掌静脉识别、防反潜回、机柜级电子锁。'],
    s: [['Two-factor (card + biometric/PIN) at white space and critical plant rooms; anti-passback and two-person rule where required.', '机房及关键设备间采用双因素（卡+生物识别/PIN）；必要时防反潜回及双人规则。'],
        ['Fail-secure locks for security perimeters, fail-safe release on fire alarm for egress doors (per code).', '安全周界采用断电闭锁，疏散门在火警时断电释放（按规范）。'],
        ['Controller redundancy, offline card database, 72 h battery backup; integration with CCTV (event video).', '控制器冗余，离线卡库，72 h电池备份；与CCTV联动（事件录像）。']],
    tpg: [
      ['Card technology', '卡技术', '-', 'MIFARE DESFire EV3 / HID SEOS'],
      ['Biometric type / FAR', '生物识别类型 / 误识率', '- / %', 'Face or palm vein / ≤ 0.0001'],
      ['Controller capacity (doors / cardholders)', '控制器容量(门 / 持卡人)', 'no.', BID],
      ['Offline operation', '离线运行', '-', 'Full decision at controller'],
      ['Standby power', '备用电源', 'h', '≥ 4 (controller), UPS-backed'],
      ['Standards / grade', '标准 / 等级', '-', 'EN 60839-11-1 Grade 3 / UL 294'],
      ['Event log retention', '事件记录保存', 'months', '≥ 12']
    ],
    std: ['EN 60839-11-1', 'UL 294', 'ISO/IEC 27001 A.7', 'GB 50396', 'GB/T 37078'],
    t: [['Door-by-door functional test, anti-passback test, fire-alarm release test.', '逐门功能测试、防反潜回测试、火警释放测试。']] },

  { id: 'SC-02', sys: 'SC', cls: 'M', en: 'IP Video Surveillance (CCTV)', zh: 'IP视频监控系统（CCTV）',
    fn: ['Records all entries, aisles, perimeter and critical plant with video analytics; supports investigations and compliance audits.', '记录所有出入口、通道、周界及关键设备，并具备视频分析，支持调查及合规审计。'],
    ty: ['4–8 MP IP cameras, H.265, 25 fps, IR/starlight, 90-day retention on RAID storage; VMS with failover.', '4–8 MP网络摄像机，H.265，25 fps，红外/星光，RAID存储保存90天；VMS具备故障切换。'],
    s: [['Full coverage of every white-space aisle, all doors (both sides) and the perimeter with no blind spots.', '全覆盖每条机房通道、所有门（两侧）及周界，无盲区。'],
        ['Recording retention ≥ 90 days (or per customer/regulatory requirement); redundant recording servers.', '录像保存≥90天（或按客户/法规要求）；冗余录像服务器。']],
    tpg: [
      ['Camera resolution', '摄像机分辨率', 'MP', '≥ 4 (8 at perimeter)'],
      ['Frame rate / compression', '帧率 / 压缩', 'fps / -', '25 / H.265'],
      ['Low-light sensitivity', '低照度', 'lux', '≤ 0.005 (colour)'],
      ['Retention period', '存储时间', 'days', '≥ 90'],
      ['Storage redundancy', '存储冗余', '-', 'RAID 6 + N+1 recorders'],
      ['Interoperability', '互操作性', '-', 'ONVIF Profile S / T'],
      ['Cybersecurity', '网络安全', '-', 'Signed firmware, TLS, 802.1X']
    ],
    std: ['IEC 62676', 'EN 62676-4', 'GB 50395', 'GB/T 28181'],
    t: [['Camera field-of-view verification against coverage drawings; retention test.', '按覆盖图验证摄像机视场；存储时间测试。']] },

  { id: 'SC-03', sys: 'SC', cls: 'S', en: 'Perimeter Fence & Intrusion Detection (PIDS)', zh: '周界围栏及入侵探测系统',
    fn: ['First line of defence: anti-climb fence with detection (fence sensors, microwave/radar), lighting and CCTV verification.', '第一道防线：防攀爬围栏配探测（围栏传感器、微波/雷达）、照明及视频复核。'],
    ty: ['2.4–3.0 m high-security mesh fence, zone length ≤ 100 m, PTZ/thermal camera tracking.', '2.4–3.0 m高安全网格围栏，防区长度≤100 m，PTZ/热成像跟踪。'],
    s: [['Detection probability ≥ 95% with nuisance alarm rate ≤ 1 per zone per month.', '探测率≥95%，误报率≤每防区每月1次。']],
    tpg: [
      ['Fence height / type', '围栏高度 / 类型', 'm', '≥ 2.4 / anti-climb 358 mesh'],
      ['Detection technology', '探测技术', '-', 'Fence sensor + radar/microwave'],
      ['Zone length', '防区长度', 'm', '≤ 100'],
      ['Probability of detection', '探测概率', '%', '≥ 95']
    ],
    std: ['ASTM F2781', 'LPS 1175', 'GB 50348'],
    t: [['Walk/climb tests per zone.', '逐防区行走/攀爬测试。']] },

  { id: 'SC-04', sys: 'SC', cls: 'S', en: 'Security Mantrap / Interlock Portal & Turnstiles', zh: '防尾随门（互锁通道）及闸机',
    fn: ['Prevents tailgating into secure zones — only one authenticated person passes at a time.', '防止尾随进入安全区域——每次仅允许一名已认证人员通过。'],
    ty: ['Two-door interlocked portal with weight/3D-vision single-person detection; full-height turnstiles at site entry.', '双门互锁通道，配重量/三维视觉单人检测；场地入口设全高转闸。'],
    s: [['Interlock: second door cannot open until the first is closed and single occupancy verified.', '互锁：第一道门关闭并确认单人后第二道门方可开启。']],
    tpg: [
      ['Detection method', '检测方式', '-', '3D vision / weight'],
      ['Throughput', '通行能力', 'persons/min', BID],
      ['Bullet / forced-entry rating (if req.)', '防弹 / 防破坏等级(如需)', '-', 'EN 1063 BR4 / EN 1627 RC3'],
      ['Emergency egress', '紧急疏散', '-', 'Fail-safe on fire alarm']
    ],
    std: ['EN 16005', 'EN 1627', 'UL 325'],
    t: [['Tailgate/piggyback test; emergency release test.', '尾随/背负测试；紧急释放测试。']] },

  { id: 'SC-05', sys: 'SC', cls: 'S', en: 'Crash-Rated Vehicle Barriers & Bollards', zh: '防冲撞车辆拦阻装置及防撞柱',
    fn: ['Stops hostile vehicles at the stand-off perimeter, protecting building façade and critical yards.', '在安全距离周界拦截恶意车辆，保护建筑外立面及关键场地。'],
    ty: ['Fixed/retractable bollards and road blockers, ASTM F2656 M30/M50 or IWA 14-1 rating.', '固定/升降防撞柱及路障机，ASTM F2656 M30/M50或IWA 14-1等级。'],
    s: [['Crash rating selected from threat assessment and available stand-off distance (≥ 30 m preferred).', '根据威胁评估及可用安全距离（优选≥30 m）选择防撞等级。']],
    tpg: [
      ['Crash rating', '防撞等级', '-', 'ASTM F2656 M30 P1 (min.)'],
      ['Operating cycle time (retractable)', '升降时间', 's', '≤ 5 (EFO ≤ 2)'],
      ['Clear opening', '净开口', 'm', BID]
    ],
    std: ['ASTM F2656', 'IWA 14-1', 'PAS 68'],
    t: [['Operational test and emergency fast operation (EFO) test.', '运行测试及紧急快速升起测试。']] },

  /* =========================== MONITORING & CONTROL ========================== */
  { id: 'MC-01', sys: 'MC', cls: 'M', en: 'Building Management System (BMS)', zh: '楼宇自控系统（BMS）',
    fn: ['Monitors and controls mechanical plant (chillers, pumps, CRAHs, ventilation), fuel, water, leak detection and alarms.', '监控机械设备（冷机、水泵、精密空调、通风）、燃油、给水、漏水检测及报警。'],
    ty: ['BACnet/IP DDC controllers, redundant servers, 3,000–50,000 points; dedicated mechanical PLCs for chiller plant.', 'BACnet/IP DDC控制器，冗余服务器，3,000–50,000点位；冷站采用专用PLC。'],
    s: [['No single controller failure shall cause loss of cooling — distributed control with fail-safe (last-state/default) outputs.', '任何单个控制器故障不得导致失冷——分布式控制，输出具备故障安全（保持/默认）状态。'],
        ['Redundant servers (hot standby), historian ≥ 2 years at 1-min resolution, time sync (NTP).', '冗余服务器（热备），历史数据1分钟分辨率保存≥2年，NTP时钟同步。'],
        ['Cybersecurity: segregated OT network, role-based access, IEC 62443 practices.', '网络安全：独立OT网络、基于角色的访问、遵循IEC 62443。']],
    tpg: [
      ['Platform / manufacturer', '平台 / 制造商', '-', BID],
      ['Protocol', '协议', '-', 'BACnet/IP (ISO 16484-5), Modbus'],
      ['Server redundancy', '服务器冗余', '-', 'Hot-standby'],
      ['Critical alarm latency', '关键报警延迟', 's', '≤ 2'],
      ['Data retention', '数据保存', 'years', '≥ 2 (1-min)'],
      ['Controller BTL listing', '控制器BTL认证', '-', 'Required'],
      ['Cybersecurity standard', '网络安全标准', '-', 'IEC 62443-3-3 SL2']
    ],
    std: ['ISO 16484', 'ASHRAE 135 (BACnet)', 'IEC 62443', 'GB 50339', 'GB/T 50314'],
    t: [['Point-to-point checkout (100%), sequence-of-operation tests, failover test.', '逐点检查（100%）、运行程序测试、故障切换测试。']] },

  { id: 'MC-02', sys: 'MC', cls: 'M', en: 'Electrical Power Monitoring System (EPMS)', zh: '电力监控系统（EPMS）',
    fn: ['High-resolution monitoring of the power chain — power quality, sequence of events, breaker status, energy and PUE metering.', '对供电链进行高分辨率监测——电能质量、事件顺序、断路器状态、能耗及PUE计量。'],
    ty: ['Class A PQ meters at incomers, class 0.5S meters at feeders, GPS/PTP time-sync, 1 ms SOE.', '进线设A级电能质量表，馈线0.5S级表计，GPS/PTP对时，1 ms事件顺序记录。'],
    s: [['Metering hierarchy sufficient to calculate PUE to ISO/IEC 30134-2:2026, category 2 (PDU or busway output) or category 3 (rack PDU). The KPI meters and reports are specified in MC-06.', '计量层级应足以按ISO/IEC 30134-2:2026计算类别2（PDU或母线输出端）或类别3（机架PDU处）的PUE。指标用表计及报告要求见MC-06。'],
        ['Waveform capture on events for root-cause analysis.', '事件时捕获波形以用于根因分析。']],
    tpg: [
      ['Incomer meter class', '进线表计等级', '-', 'IEC 61000-4-30 Class A'],
      ['Feeder meter accuracy', '馈线表计精度', '-', 'Class 0.5S'],
      ['SOE resolution', '事件顺序分辨率', 'ms', '≤ 1'],
      ['Time synchronisation', '对时方式', '-', 'PTP (IEEE 1588) / GPS'],
      ['PUE measurement category', 'PUE测量类别', '-', '2 or 3 (ISO/IEC 30134-2:2026)'],
      ['Data retention', '数据保存', 'years', '≥ 3']
    ],
    std: ['IEC 61000-4-30', 'IEC 62053-22', 'IEC 61850', 'ISO/IEC 30134-2:2026', 'GB/T 32127'],
    t: [['Metering accuracy verification; SOE time-stamp test.', '计量精度验证；事件时间戳测试。']] },

  { id: 'MC-03', sys: 'MC', cls: 'M', en: 'Data Center Infrastructure Management (DCIM)', zh: '数据中心基础设施管理（DCIM）',
    fn: ['Single source of truth for assets, space, power and cooling capacity, connectivity and change management; dashboards for KPIs (PUE, CER, WUE, CUE, REF, ERF).', '资产、空间、电力与制冷容量、连接及变更管理的统一数据源；KPI仪表盘（PUE、CER、WUE、CUE、REF、ERF）。'],
    ty: ['Software platform integrating BMS, EPMS, rPDU, sensors; 3D floor models, capacity forecasting, APIs.', '集成BMS、EPMS、rPDU、传感器的软件平台；3D楼层模型、容量预测、API。'],
    s: [['Power-chain capacity modelling down to rPDU outlet with stranded-capacity reports.', '供电链容量建模至rPDU插口，并提供搁浅容量报告。'],
        ['Open APIs (REST/Redfish) and integration with ITSM/CMDB.', '开放API（REST/Redfish）并与ITSM/CMDB集成。']],
    tpg: [
      ['Modules included', '包含模块', '-', 'Asset, capacity, power, environmental, change, reporting'],
      ['Number of monitored devices / points', '监控设备 / 点位数', 'no.', BID],
      ['Integration protocols', '集成协议', '-', 'SNMP, Modbus, BACnet, Redfish, REST'],
      ['KPI reporting', 'KPI报表', '-', 'PUE, CER, WUE, CUE, REF, ERF, ITEUsv per ISO/IEC 30134'],
      ['Deployment', '部署方式', '-', 'On-premise, redundant']
    ],
    std: ['ISO/IEC 30134 series', 'ISO/IEC 22237-6', 'EN 50600-4'],
    t: [['Data accuracy audit and user acceptance tests.', '数据准确性审核及用户验收测试。']] },

  { id: 'MC-04', sys: 'MC', cls: 'S', en: 'Environmental Monitoring Sensors', zh: '环境监测传感器',
    fn: ['Measure rack inlet temperature, humidity and differential pressure to verify ASHRAE compliance and optimise cooling.', '测量机柜进风温度、湿度及压差，以验证是否符合ASHRAE要求并优化制冷。'],
    ty: ['Three temperature sensors per rack front (top/middle/bottom) at end and every 3rd rack; ΔP sensors per aisle.', '在列端及每隔3个机柜的正面设3个温度传感器（上/中/下）；每条通道设压差传感器。'],
    s: [['Wired or wireless sensors with ≥ 5-year battery life; data to DCIM/BMS.', '有线或无线传感器，电池寿命≥5年；数据接入DCIM/BMS。']],
    tpg: [
      ['Temperature accuracy', '温度精度', '°C', '± 0.3'],
      ['Humidity accuracy', '湿度精度', '%RH', '± 2'],
      ['Differential pressure accuracy', '压差精度', 'Pa', '± 1'],
      ['Sampling interval', '采样间隔', 's', '≤ 60']
    ],
    std: ['ASHRAE TC 9.9', 'GB 50174'],
    t: [['Calibration certificates; spot-check against reference instrument.', '校准证书；用标准仪器抽检。']] },

  { id: 'MC-05', sys: 'MC', cls: 'S', en: 'NOC / Control Room Video Wall & Workstations', zh: 'NOC监控中心大屏及工作站',
    fn: ['24/7 operations centre displaying BMS, EPMS, DCIM, security and network status.', '7×24运维中心，显示BMS、EPMS、DCIM、安防及网络状态。'],
    ty: ['LCD/LED video wall 3×3 – 4×6, redundant workstations on UPS, ergonomic consoles.', 'LCD/LED拼接大屏3×3–4×6，UPS供电的冗余工作站，人体工学操作台。'],
    s: [['Control room powered from critical UPS with independent cooling.', '控制室由关键UPS供电并配独立制冷。']],
    tpg: [
      ['Video wall size / resolution', '大屏尺寸 / 分辨率', '-', BID],
      ['Operator consoles', '操作台数量', 'no.', 'Per staffing plan'],
      ['Power source', '电源', '-', 'Critical UPS (A/B)']
    ],
    std: ['ISO 11064', 'GB 50174'],
    t: [['Display and failover test.', '显示及故障切换测试。']] },

  { id: 'MC-06', sys: 'MC', cls: 'M', en: 'KPI Metering & Reporting System (ISO/IEC 30134)', zh: '指标计量与报告系统（ISO/IEC 30134）',
    fn: ['Collects electricity, heat, water, fuel and server readings at fixed measuring points and calculates PUE, CER, WUE, CUE, REF, ERF and ITEUsv every month on a rolling 12 months.', '在固定测点采集电量、热量、水量、燃油及服务器读数，按滚动12个月逐月计算PUE、CER、WUE、CUE、REF、ERF及ITEUsv。'],
    ty: ['kWh meters class 0.5S at incomers and generators and class 1 at the IT points, heat meters EN 1434 class 2, water meters ISO 4064 class 2, weather station, reporting software with a protected archive.', '进线及发电机电能表0.5S级、IT测点电能表1级、热量表EN 1434 2级、水表ISO 4064 2级、气象站，以及带受保护存档的报告软件。'],
    s: [
      ['Show the data center boundary and every measuring point on a drawing. Give each meter a number and keep the list with the reports.', '以图纸标明数据中心边界及全部测点，每块表计编号，清单与报告一并保存。'],
      ['Read the IT energy at one category: UPS output (1), PDU or busway (2), rack PDU (3). New sites: 2 or 3.', 'IT电量按单一类别计量：UPS输出端（1）、PDU或母线输出端（2）、机架PDU（3）；新建采用2或3。'],
      ['Use true-RMS kWh meters to IEC 62052 and IEC 62053. ISO/IEC 30134-2:2026 accepts class 2; this specification asks for class 1 or better.', '采用符合IEC 62052及IEC 62053的真有效值电能表。ISO/IEC 30134-2:2026允许2级，本规范要求1级或更高。'],
      ['Meter every generator, solar inverter and battery system, and any exported electricity that is deducted.', '每台发电机、光伏逆变器及储能系统的输出均须计量。外送电量经计量后方可扣除。'],
      ['Use heat meters for bought chilled water, hot water or steam, and for heat exported at the boundary.', '外购冷冻水、热水或蒸汽采用热量表计量；外送热量在离开边界处计量。'],
      ['Measure the heat in the cooling loops and the electricity of all cooling equipment for a complete CER.', '实测制冷环路的热量及全部制冷设备的用电量，使CER涵盖整个制冷链。'],
      ['Meter the water intake, tower make-up, blowdown and the water passed on for reuse.', '计量总进水、冷却塔补水、排污及外送回用水。'],
      ['Log the fuel of every generator run, every refrigerant top-up and every retired renewable energy certificate.', '记录每次发电机运行油耗、每次冷媒加注量及每笔绿证注销。'],
      ['Read all meters at intervals of 15 min or less from one time source. Mark every gap and every estimated value.', '全部表计以同一时钟源、不超过15 min的间隔读数；数据缺口及估算值均须标注。'],
      ['Label values that cover less than 12 months as interim (iPUE, iCER, iWUE, iCUE).', '周期不足12个月的数值须标注为阶段性数值（iPUE、iCER、iWUE、iCUE）。'],
      ['Every report states the site, boundary, value, category and end date. Values do not rank data centers.', '每份报告须写明数据中心、边界、数值、类别及截止日期；数值不得用于数据中心排名。']
    ],
    tpg: [
      { g: ['General', '总体'] },
      ['Software manufacturer / version', '软件制造商 / 版本', '-', BID],
      ['KPIs calculated', '计算指标', '-', 'PUE, iPUE, pPUE, CER, WUE, CUE, REF, ERF, ITEUsv'],
      ['PUE category / IT measuring point', 'PUE类别 / IT计量位置', '-', '2 (PDU, busway) or 3 (rack PDU)'],
      { g: ['Meters', '表计'] },
      ['kWh meters at incomers, generators, solar and storage', '进线、发电机、光伏及储能电能表', 'class', '0.5S (IEC 62053-22)'],
      ['kWh meters at the IT measuring point', 'IT测点电能表', 'class', '1 or better (IEC 62053-21)'],
      ['kWh meters on the cooling supplies', '制冷配电回路电能表', 'class', '1 or better (IEC 62053-21)'],
      ['Heat meters', '热量表', 'class', '2 (EN 1434)'],
      ['Water meters', '水表', 'class', '2 (ISO 4064)'],
      ['Weather station: temperature / humidity', '气象站：温度 / 湿度', 'K / % RH', '± 0.2 / ± 2'],
      { g: ['Data', '数据'] },
      ['Reading interval', '读数间隔', 'min', '≤ 15'],
      ['Clock deviation between meters', '表计间时钟偏差', 's', '≤ 1 (NTP / PTP)'],
      ['Data completeness over 12 months', '12个月数据完整率', '%', '≥ 99'],
      ['Local buffer after a network failure', '网络中断时本地缓存', 'days', '≥ 30'],
      ['Monthly totals kept for', '月度累计值保存年限', 'years', '≥ 10'],
      ['Interfaces', '接口', '-', 'Modbus TCP, BACnet/IP, SNMPv3, REST'],
      ['Uncertainty of the yearly PUE', '全年PUE不确定度', '%', BID],
      { g: ['Guaranteed KPIs (values on the project’s KPI page)', '指标保证值（数值见项目性能指标页）'] },
      ['Designed PUE at 100 / 75 / 50 / 25 % IT load', '设计PUE，IT负载100/75/50/25%', '-', 'Project value / 按项目'],
      ['Yearly CER / design-day CPR', '全年CER / 设计日CPR', 'kWh/kWh | kW/kW', 'Project value / 按项目'],
      ['Yearly WUE, category 1', '全年WUE，类别1', 'm³/MWh', 'Project value / 按项目']
    ],
    std: ['ISO/IEC 30134-1', 'ISO/IEC 30134-2:2026', 'ISO/IEC 30134-3', 'ISO/IEC 30134-5', 'ISO/IEC 30134-6', 'ISO/IEC 30134-7', 'ISO/IEC 30134-8', 'ISO/IEC 30134-9', 'ISO/IEC 22237-3', 'IEC 62052', 'IEC 62053', 'EN 1434', 'ISO 4064'],
    t: [['Check every meter on site: number, location, CT ratio, direction and unit.', '现场逐块核对表计：编号、位置、CT变比、方向及单位。'],
        ['Compare the sum of the sub-meters with the incomers: deviation ≤ 2 %.', '分表之和与进线表比对，偏差≤2%。'],
        ['Load-bank test at 25, 50, 75 and 100 % IT load. Record the iPUE and the outdoor conditions at each step.', '在IT负载25%、50%、75%及100%下进行假负载试验，记录各档iPUE及室外工况。'],
        ['Recalculate one month of KPIs by hand from the raw readings.', '以原始读数人工复算一个月的指标。']] },

  /* ====================== CIVIL, STRUCTURAL & ARCHITECTURAL ===================== */
  { id: 'CS-01', sys: 'CS', cls: 'M', en: 'Structural Frame & Floor Loading', zh: '结构框架及楼面荷载',
    fn: ['Carries heavy IT racks, UPS/batteries, plant and rooftop equipment; resists seismic and wind actions with an elevated importance factor.', '承载重型IT机柜、UPS/电池、设备及屋面设备；以较高重要性系数抵抗地震与风荷载。'],
    ty: ['White space 12–15 kN/m² (traditional), 20–25 kN/m² (AI/high density); battery rooms 15–25 kN/m²; clear height 4.5–6 m.', '机房12–15 kN/m²（传统），20–25 kN/m²（AI/高密度）；电池室15–25 kN/m²；净高4.5–6 m。'],
    s: [
      ['Importance / risk category III–IV per owner resilience target (e.g. Ie = 1.25–1.5).', '按业主韧性目标确定重要性/风险类别III–IV（如Ie = 1.25–1.5）。'],
      ['Floor deflection ≤ L/360 under rack loads; slab-on-grade preferred for heavy AI racks.', '机柜荷载下楼板挠度≤L/360；重型AI机柜优先采用地面板。'],
      ['Overhead support grid (unistrut/strut) designed for busway, trays, containment and piping (≥ 1.5–2.5 kN/m²).', '吊顶支撑格栅（C型钢）按母线、桥架、封闭及管道荷载设计（≥1.5–2.5 kN/m²）。'],
      ['Seismic restraint of all non-structural components (racks, cable trays, piping) in seismic regions.', '地震区所有非结构构件（机柜、桥架、管道）均设抗震约束。']
    ],
    tpg: [
      ['Design live load — white space', '设计活荷载——机房', 'kN/m²', '≥ 15 (≥ 20 for AI)'],
      ['Design live load — UPS / battery rooms', '设计活荷载——UPS/电池室', 'kN/m²', '≥ 20'],
      ['Design live load — plant rooms / roof plant', '设计活荷载——设备间/屋面设备', 'kN/m²', '≥ 10 / ≥ 7.5 + equipment'],
      ['Ceiling suspended load (services)', '吊挂荷载(机电)', 'kN/m²', '≥ 1.5'],
      ['Clear height (slab to soffit) — white space', '净高(板面至梁底)——机房', 'm', '≥ 4.5 (5.5–6 with overhead services)'],
      ['Seismic importance factor', '抗震重要性系数', '-', '1.25 – 1.5'],
      ['Floor flatness (for rolling racks)', '地面平整度(机柜推运)', 'FF/FL', '≥ 35 / 25'],
      ['Design working life', '设计使用年限', 'years', '50']
    ],
    std: ['ASCE 7', 'IBC', 'Eurocode 1 / 8', 'GB 50009', 'GB 50011', 'SNI 1726:2019', 'SNI 1727:2020', 'SNI 2847:2019'],
    t: [['Concrete cube/cylinder tests, floor flatness survey, structural inspection records.', '混凝土试块试验、地面平整度测量、结构检查记录。']] },

  { id: 'CS-02', sys: 'CS', cls: 'M', en: 'Raised Access Floor', zh: '防静电架空地板',
    fn: ['Elevated floor providing an under-floor air plenum and/or cable/pipe space. Modern hyperscale/AI halls often use slab-on-grade with overhead services instead.', '架空地板提供地板下送风静压箱和/或线缆/管道空间。现代超大规模/AI机房常采用无地板+上走线方式。'],
    ty: ['600 × 600 mm steel cement-filled or calcium-sulphate panels, 600–1,000 mm height, 30–60% perforated tiles.', '600×600 mm钢制填充水泥或硫酸钙地板，高度600–1,000 mm，开孔率30–60%的通风地板。'],
    s: [['Panels static-dissipative (resistance 2.5 × 10⁴ – 1 × 10⁹ Ω) and bonded to earth via pedestals/stringers.', '地板为静电耗散型（电阻2.5×10⁴–1×10⁹ Ω），通过支架/横梁接地。'],
        ['Concentrated load and rolling load to suit rack installation routes; seismic pedestals where needed.', '集中荷载及滚动荷载满足机柜搬运路径；必要时采用抗震支架。']],
    tpg: [
      ['Panel size / type', '板块尺寸 / 类型', 'mm / -', '600 × 600 / steel cement-filled'],
      ['Finished floor height', '完成面高度', 'mm', '600 – 1,000'],
      ['Concentrated load (deflection ≤ 2 mm)', '集中荷载(挠度≤2 mm)', 'kN', '≥ 4.5 (≥ 6.7 heavy duty)'],
      ['Uniform distributed load', '均布荷载', 'kN/m²', '≥ 23'],
      ['Rolling load (10 passes)', '滚动荷载(10次)', 'kN', '≥ 4.5'],
      ['Electrical resistance', '电阻', 'Ω', '2.5 × 10⁴ – 1 × 10⁹'],
      ['Perforated tile open area', '通风地板开孔率', '%', '25 – 56 (with dampers)'],
      ['Fire rating', '燃烧性能', '-', 'Class A1 / A (non-combustible)']
    ],
    std: ['CISCA', 'EN 12825', 'GB/T 36340', 'GB 50174', 'SJ/T 10796'],
    t: [['Load test certificate; electrical resistance measurement; level survey.', '荷载测试证书；电阻测量；标高测量。']] },

  { id: 'CS-03', sys: 'CS', cls: 'S', en: 'Building Envelope, Roof & Waterproofing', zh: '建筑围护、屋面及防水',
    fn: ['Keeps water, dust and heat out; supports rooftop plant; resists wind uplift and severe weather.', '防止雨水、灰尘和热量侵入；承载屋面设备；抵抗风揭及恶劣天气。'],
    ty: ['Insulated metal panels or precast concrete; single-ply or built-up roof with 25-year warranty.', '保温金属板或预制混凝土；单层或多层屋面防水，质保25年。'],
    s: [['No roof penetrations or water-bearing services directly above white space; secondary roof drainage.', '机房正上方不设屋面穿洞及含水管线；设置溢流排水。'],
        ['Ground-floor level above 100-year (500-year for Tier IV) flood level plus freeboard.', '首层标高高于百年一遇（Tier IV为五百年一遇）洪水位并留超高。']],
    tpg: [
      ['Roof wind uplift rating', '屋面抗风揭等级', '-', 'FM 1-90 or per wind study'],
      ['Wall / roof U-value', '墙体 / 屋面传热系数', 'W/m²K', 'Per energy code'],
      ['Waterproofing warranty', '防水质保', 'years', '≥ 20'],
      ['Finished floor level vs. design flood', '室内地坪相对设计洪水位', 'm', '≥ +0.5 above 100-yr flood']
    ],
    std: ['FM Global DS 1-28', 'ASCE 24', 'GB 50345', 'GB 50207'],
    t: [['Flood/water test of roof; air-tightness test of white space.', '屋面蓄水/淋水试验；机房气密性测试。']] },

  { id: 'CS-04', sys: 'CS', cls: 'S', en: 'Fire-Rated Walls, Doors & Fire Stopping', zh: '防火墙、防火门及防火封堵',
    fn: ['Compartmentalises data halls, electrical/battery rooms and generator rooms to limit fire spread (key to Tier IV compartmentalisation).', '对数据机房、电气/电池室及发电机房进行防火分隔，限制火灾蔓延（Tier IV分区隔离的关键）。'],
    ty: ['2-h walls between data halls and plant rooms; 1.5–2 h doors; listed penetration seals.', '机房与设备间之间2 h防火墙；1.5–2 h防火门；经认证的穿越封堵。'],
    s: [['Fire-resistance ratings per NFPA 75 / local code; A and B system paths in separate fire compartments for Tier IV.', '耐火等级按NFPA 75/当地规范；Tier IV的A、B路系统位于不同防火分区。'],
        ['All penetrations sealed with tested systems (UL/EN 1366-3) and labelled.', '所有穿越孔洞采用经测试的封堵系统（UL/EN 1366-3）并标识。']],
    tpg: [
      ['Wall fire rating (data hall ↔ plant)', '墙体耐火(机房↔设备间)', 'h', '≥ 2'],
      ['Door fire rating', '防火门耐火', 'h', '1.5 – 2'],
      ['Penetration seal standard', '封堵标准', '-', 'UL 1479 / EN 1366-3'],
      ['Door size for equipment', '设备搬运门尺寸', 'm', '≥ 1.5 × 2.7 (≥ 2.4 × 3.0 loading)']
    ],
    std: ['NFPA 75', 'NFPA 80', 'NFPA 101', 'GB 50016', 'GB 12955'],
    t: [['Inspection of each penetration; door hardware tests.', '逐处检查穿越封堵；门五金测试。']] },

  { id: 'CS-05', sys: 'CS', cls: 'S', en: 'Architectural Finishes for Critical Spaces', zh: '关键空间建筑装饰',
    fn: ['Dust-free, static-safe, light-reflective finishes that support cleanliness (ISO 14644 Class 8) and operations.', '无尘、防静电、高反光的装饰面，满足洁净度（ISO 14644 8级）与运维要求。'],
    ty: ['Sealed/epoxy floors, dust-free painted walls, white ceilings, no carpets or combustible finishes.', '封闭剂/环氧地坪，防尘涂料墙面，白色顶棚，不使用地毯或可燃装饰。'],
    s: [['All slabs sealed before raised floor installation; non-shedding finishes.', '架空地板安装前所有楼板均做封闭处理；不起尘饰面。']],
    tpg: [
      ['Floor finish (slab)', '地面做法', '-', 'Epoxy / dust sealer, anti-static'],
      ['Wall finish', '墙面做法', '-', 'Low-VOC dust-free paint'],
      ['Ceiling reflectance', '顶棚反射率', '%', '≥ 80'],
      ['Combustibility', '燃烧性能', '-', 'Class A (GB 8624 A)']
    ],
    std: ['ISO 14644-1', 'GB 50174', 'GB 50222'],
    t: [['Particle count after cleaning (pre-commissioning).', '清洁后粒子计数（调试前）。']] },

  { id: 'CS-06', sys: 'CS', cls: 'S', en: 'Equipment Yards, Hardstands & Fuel Bunds', zh: '室外设备场地、硬化地坪及油罐防火堤',
    fn: ['External plant areas for generators, transformers, chillers/cooling towers and fuel tanks, with access roads for maintenance and replacement.', '用于发电机、变压器、冷机/冷却塔及油罐的室外设备区，设检修及更换用道路。'],
    ty: ['Reinforced concrete hardstands, acoustic screens, bunds ≥ 110%, crane access routes.', '钢筋混凝土硬化地坪、隔声屏、防火堤≥110%、吊车通道。'],
    s: [['Separation distances between generator exhausts and air intakes (avoid recirculation); prevailing wind study.', '发电机排气口与进风口保持距离（避免回流）；进行主导风向研究。']],
    tpg: [
      ['Hardstand load capacity', '硬化地坪承载力', 'kN/m²', 'Per equipment + crane outrigger loads'],
      ['Bund capacity', '防火堤容量', '% of largest tank', '≥ 110'],
      ['Acoustic limit at boundary (night)', '边界噪声限值(夜间)', 'dB(A)', 'Per local regulation'],
      ['Access road width / turning radius', '道路宽度 / 转弯半径', 'm', '≥ 6 / ≥ 12']
    ],
    std: ['NFPA 30', 'GB 50016', 'GB 12348', 'Local environmental regulation'],
    t: [['Plate load tests; bund water-tightness test.', '平板荷载试验；防火堤闭水试验。']] },

  { id: 'CS-07', sys: 'CS', cls: 'S', en: 'Loading Dock, Freight Lift & Staging Area', zh: '装卸平台、货梯及设备预置区',
    fn: ['Safe delivery of heavy, tall IT racks (pre-integrated up to 1,800 kg) from truck to data hall; staging/burn-in before installation.', '将重型、高大的IT机柜（预集成可达1,800 kg）从货车安全运至机房；安装前在预置区开箱/老化测试。'],
    ty: ['Dock leveller 1.2 m, freight lift ≥ 3,000–5,000 kg with 2.5 × 3.5 m car, 3 m door height, ramp ≤ 1:12.', '装卸平台调节板1.2 m，货梯≥3,000–5,000 kg、轿厢2.5×3.5 m，门高3 m，坡道≤1:12。'],
    s: [['Continuous route from dock to white space with no steps, door clearances ≥ 2.7–3.0 m high.', '从装卸平台到机房的连续无台阶路线，门洞净高≥2.7–3.0 m。']],
    tpg: [
      ['Freight lift capacity', '货梯载重', 'kg', '≥ 3,000 (5,000 for AI)'],
      ['Lift car internal size', '轿厢内部尺寸', 'm', '≥ 2.5 × 3.5 × 3.0'],
      ['Dock leveller capacity', '调节板承载', 'kg', '≥ 6,000'],
      ['Route clear height', '路线净高', 'm', '≥ 2.7']
    ],
    std: ['EN 81-20', 'GB 7588', 'BICSI 002'],
    t: [['Lift load test and route trial with dummy rack.', '货梯载荷试验及模拟机柜通行测试。']] }
  );
})(typeof window !== 'undefined' ? window : globalThis);
