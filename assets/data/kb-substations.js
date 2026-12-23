/* Substations by connection voltage (site v4.3). One library feeds the 3D campus, the Project Assessment, the equipment list,
   the knowledge base and the standards list. Published technical scopes are kept separate from design choices, worked examples
   and unconfirmed citations. The 500 kV reference is abstracted from a reviewed customer GIS substation design (Java, 2026):
   component types and ratings only, no project names, drawings or prices. Public: window.DCStation. */
(function(g){
  'use strict';
  var D=g.DCDB;
  var sources={
    limits:['Grid Code · Tables 2–3, pp. 27–28','https://jdih.esdm.go.id/common/dokumen-external/PM%20ESDM%20No%2020%20Tahun%202020.pdf#page=28'],
    rup:['Kepmen ESDM 188.K/TL.03/MEM.L/2025','https://jdih.esdm.go.id/dokumen/view?id=2584'],
    g300:['Hitachi Energy · ELK-14 300 kV','https://www.hitachienergy.com/products-and-solutions/high-voltage-switchgear-and-breakers/gas-insulated-switchgear/gis-for-72-5-1200-kv/econiq-gis-elk-14-300-kv'],
    arrest:['IEC 60099-4','https://webstore.iec.ch/en/publication/735'],
    earth:['IEEE Std 80','https://standards.ieee.org/ieee/80/4089/'],
    fire:['USBR · FIST 4-1A','https://www.usbr.gov/power/data/fist/FIST_4-1A_%285-2024%29.pdf#page=190'],
    dc:['USBR · FIST 4-1B','https://www.usbr.gov/power/data/fist/FIST_4-1B_%2801-2026%29.pdf#page=49'],
    id:['ESDM · Permen 20/2020','https://jdih.esdm.go.id/dokumen/view?id=2120'],
    tariff:['Permen ESDM 7/2024 · Art. 3(c–d), pp. 4–5','https://jdih.esdm.go.id/common/dokumen-external/Permen%20ESDM%20No%207%20Tahun%202024.pdf#page=4'],
    induction:['USBR · Transformer principles','https://www.usbr.gov/tsc/techreferences/mands/mands-pdfs/Trnsfrmr.pdf#page=23'],
    grid:['Grid Code · CCA1 2.3.2–2.3.7, pp. 63–67','https://jdih.esdm.go.id/common/dokumen-external/PM%20ESDM%20No%2020%20Tahun%202020.pdf#page=63'],
    other:['Grid Code · 275/150 kV, p. 469','https://jdih.esdm.go.id/common/dokumen-external/PM%20ESDM%20No%2020%20Tahun%202020.pdf#page=469'],
    pln:['PLN · 70/20 kV, p. 19','https://web.pln.co.id/statics/uploads/2021/10/materi-diseminasi-2021-2030-publik.pdf#page=19'],
    plan:['PLN · IBT 500/150 & 275/150 kV, p. 42','https://web.pln.co.id/statics/uploads/2017/05/BUKU_1_RUPTL_2015_2024.pdf#page=42'],
    sg:['SP Group · App. 17.5–17.6','https://www.spgroup.com.sg/dam/jcr%3A66289889-80d2-4559-a479-a804d5323f19/How%20to%20Apply%20for%20Electricity%20Connection%20-%20Nov%2026.pdf#page=91'],
    mv:['Siemens · NXAIR S 24 kV','https://cache.industry.siemens.com/dl/files/481/109972481/att_1290483/v1/NXAirS_24kV_medium_voltage_switchgear_up_to_31.5kA_EN_2023.pdf#page=24'],
    gis:['Siemens Energy · GIS 72.5–550 kV','https://assets.siemens-energy.com/dam/a1651504-1468-482f-b02b-b0820124012b/Gas-insulated-switchgear-72-550kV-EN-pdf_Original%20file.pdf#page=4'],
    indoor:['Hitachi Energy · GIS locations','https://www.hitachienergy.com/products-and-solutions/substations/gis-substations'],
    airMV:['Siemens · indoor NXAIR M, p. 11','https://cache.industry.siemens.com/dl/files/288/109972288/att_1289673/v1/ha_25.75_NXAIR_M_en.pdf?download=true#page=11'],
    gisHV:['Hitachi Energy · ELK-3','https://www.hitachienergy.com/us/en/products-and-solutions/high-voltage-switchgear-and-breakers/gas-insulated-switchgear/gis-for-72-5-1200-kv/gis-elk-3-up-to-550-kv'],
    gisMV:['Hitachi Energy · IGA ≤170 kV','https://www.hitachienergy.com/content/dam/documents/external/application_guide_iga_1hc0151157_ad_en.pdf#page=11'],
    mvSpec:['IEC 62271-200','https://webstore.iec.ch/en/publication/96236'],
    gisSpec:['IEC 62271-203','https://webstore.iec.ch/en/publication/65853'],
    cb:['IEC 62271-100','https://webstore.iec.ch/en/publication/62785'],
    es:['IEC 62271-102','https://webstore.iec.ch/en/publication/27712'],
    ins:['IEC 60071-1','https://webstore.iec.ch/en/publication/59657'],
    ct:['IEC 61869-1','https://webstore.iec.ch/en/publication/34049'],
    tx:['IEC 60076-1','https://webstore.iec.ch/en/publication/588'],
    station:['IEC 61936-1','https://webstore.iec.ch/en/publication/64490'],
    sas:['IEC 61850','https://iec61850.dvl.iec.ch/what-is-61850/'],
    k2:['ESDM · Permen 10/2021 electrical safety','https://jdih.esdm.go.id/storage/document/Permen%20ESDM%20Nomor%2010%20Tahun%202021%20tentang%20Keselamatan%20Ketenagalistrikan.pdf'],
    slo:['ESDM · SLO FAQ (2024)','https://gatrik.esdm.go.id/assets/uploads/download_index/files/81afd-faq-slo-07082024.pdf'],
    sni:['ESDM · Permen 7/2021 mandatory SNI','https://jdih.esdm.go.id/storage/document/Permen%20ESDM%20No.%207%20Tahun%202021.pdf'],
    row:['ESDM · Permen 13/2025 right-of-way','https://peraturan.bpk.go.id/Details/328930/permen-esdm-no-13-tahun-2025'],
    rus:['USDA RUS Bulletin 1724E-300','https://www.rd.usda.gov/files/UEP_Bulletin_1724E-300.pdf'],
    ref:['Reviewed 500 kV GIS design (2026)','']
  };
  var cases=[
    [20,24,'Distribution intake','中压配电进线','Cable → incomer → metered bus → 20 kV feeders','电缆 → 进线柜 → 计量母线 → 20 kV馈线',
     'The illustration uses indoor, air-insulated, metal-enclosed switchgear. Separate the incoming cable and earth switch, vacuum breaker, current sensors, bus VT, metering and feeder panels. A tie can divide supply sections. No upstream HV transformer is counted here.',
     '本例采用户内空气绝缘金属封闭开关柜。区分进线电缆与接地开关、真空断路器、电流互感器、母线电压互感器、计量柜及馈线柜。母联可分隔供电段，本级不计上级高压主变。',
     'Coordinate feeder and incomer overcurrent and earth-fault protection. Confirm ownership of the revenue meter, supply capacity and neutral treatment.',
     '核对进线与馈线过流、接地故障保护的配合，确认结算计量权属、供电容量和中性点接地方式。','mv mvSpec airMV ct id tariff'],
    [70,72.5,'Regional high-voltage intake','地区高压进线','Line bays → 70 kV bus → 70/20 kV → MV bus','进线间隔 → 70 kV母线 → 70/20 kV → 中压母线',
     'PLN planning documents include 70/20 kV. The cited Grid Code table uses 66/20 kV. Obtain the actual nominal voltage, maximum system voltage and transformer ratio before selecting equipment. A compact GIS is shown.',
     'PLN规划资料列有70/20 kV，而引用的电网规范保护表采用66/20 kV。选型前须确认实际标称电压、系统最高电压和变比。图示为紧凑型GIS。',
     'Check the cable termination, arresters and insulation coordination. Confirm line protection, transformer protection and bus differential zones with the network owner.',
     '核对电缆终端、避雷器及绝缘配合，与电网方确认线路保护、变压器保护和母差保护范围。','pln grid limits gis gisMV ins'],
    [150,170,'Transmission intake','输电侧进线','Line bays → 150 kV buses → 150/20 kV → MV sections','进线间隔 → 150 kV母线 → 150/20 kV → 中压分段',
     'The campus example uses indoor GIS, a control cubicle at each bay, a coupler or bus section, oil-filled transformers with tap control and separate 20 kV switchboards. The utility study sets the bus arrangement and fault rating.',
     '园区示例采用户内GIS、间隔就地控制柜、母联或分段、带调压装置的油浸式变压器和独立20 kV配电柜。母线接线及故障耐受等级以接入研究为准。',
     'Review line, transformer differential and earth-fault functions, bus zones, GIS breaker failure, revenue metering and telemetry against the applicable regional annex.',
     '按适用地区附录核对线路保护、变压器差动与接地保护、母线分区、GIS失灵保护、结算计量及遥测。','grid gisMV gisSpec tx tariff induction'],
    [230,245,'Private / international study','专用电网或海外方案','230 kV cable → GIS → customer transformer → MV','230 kV电缆 → GIS → 用户变压器 → 中压',
     'SP Group describes approved 230 kV feeder and feeder–transformer connections in Singapore. The downstream 20 kV winding here is a campus assumption. Confirm the network operator and point of supply for an Indonesian private network.',
     '新加坡SP集团列有需批准的230 kV馈线及馈线变压器接线。本模型低压侧20 kV为园区假设。印尼私营电网项目须另行确认电网运营方及供电点。',
     'The Singapore feeder example uses Main 1 and Main 2 differential and distance functions, optical signalling, intertripping and remote interlocks. Agree the local scheme independently.',
     '新加坡馈线示例采用主一、主二差动与距离保护、光纤信号、联跳和远端闭锁。本地接线须另行确认。','sg gis gisSpec induction'],
    [275,300,'EHV interconnection','超高压接入','275 kV → 275/150 kV IBT → 150/20 kV → MV','275 kV → 275/150 kV联变 → 150/20 kV → 中压',
     'The model adds an interbus transformer bank and a 150 kV transfer circuit to the campus. Review both ends of that circuit, switchgear classes, station-service supply and oil containment.',
     '模型增加联络变压器组及至园区的150 kV输电回路。核对回路两端间隔、开关设备电压等级、站用电和事故油收集设施。',
     'Confirm the applicable regional Grid Code, protection duplication, line communications, transformer thermal and mechanical protection, and cable charging.',
     '确认地区电网规范、保护双重化、线路通信、变压器温度与非电量保护及电缆充电功率。','other plan g300 gisSpec station'],
    [500,550,'EHV GIS station','超高压GIS变电站','500 kV → 500/150 kV IBT → 150/20 kV → MV','500 kV → 500/150 kV联变 → 150/20 kV → 中压',
     'A breaker-and-a-half diameter uses three breakers between two buses. Two circuit take-offs share the centre breaker. Line gantries with surge arresters, voltage transformers and line traps, gas-insulated lines to the GIS hall, interbus banks behind fire walls and a two-storey control block form distinct parts of the station.',
     '一个半断路器接线每串在两条母线之间设三台断路器，两回引出线共用中间断路器。设有带避雷器、电压互感器及阻波器的进线构架，至GIS室的气体绝缘线路，防火墙分隔的联络变压器组，以及两层控制楼。',
     'For Java–Madura–Bali, review Grid Code CCA1 2.3.2–2.3.7 for transformer, bus, diameter, breaker-failure and transfer-trip protection. Verify independent DC supplies and optical paths.',
     '爪哇、马都拉及巴厘地区按电网规范CCA1 2.3.2至2.3.7复核变压器、母线、串、失灵及远方跳闸保护，核实独立直流电源及光路。','grid plan gisHV gisSpec ref']
  ].map(function(v){return {kv:v[0],ur:v[1],name:v.slice(2,4),route:v.slice(4,6),plant:v.slice(6,8),check:v.slice(8,10),refs:v[10].split(' ').concat(v[0]>20?['indoor']:[])};});
  function get(kv){return cases.find(function(c){return c.kv===Number(kv);});}

  /* Typical dimensions for the 3D model (metres). Bay width per breaker position, hall width and crane height, gantry height,
     phase spacing at the gantry, arrester and CVT heights, conductors per phase. Indicative values from GIS brochures and the
     reviewed 500 kV design (GIS hall roof +13.2 m, crane rail above). Not design inputs. */
  var KIT={
    20:{bay:.8,hallW:0,hallH:0,gantry:0,ph:0,sa:.6,cvt:0,lt:0,cond:1,tower:12},
    70:{bay:1.1,hallW:13.6,hallH:8,gantry:11,ph:2.2,sa:1.0,cvt:1.6,lt:0,cond:1,tower:30},
    150:{bay:1.8,hallW:14,hallH:10.5,gantry:15,ph:3.3,sa:1.9,cvt:2.6,lt:1,cond:2,tower:40},
    230:{bay:2.4,hallW:16,hallH:12,gantry:19,ph:4.5,sa:2.6,cvt:3.4,lt:1,cond:2,tower:46},
    275:{bay:2.6,hallW:17,hallH:12.5,gantry:21,ph:5,sa:2.9,cvt:3.8,lt:1,cond:2,tower:48},
    500:{bay:4.4,hallW:18,hallH:16,gantry:27,ph:8.5,sa:4.4,cvt:5.2,lt:1,cond:4,tower:55}
  };
  function kit(kv){var k=[20,70,150,230,275,500].filter(function(v){return v<=Number(kv);}).pop()||20;return KIT[k];}

  /* What each substation contains, by voltage. Columns 20 | 70 | 150 | 230 | 275 | 500 kV. Typical scope from the cited
     sources and PLN practice; the Project Assessment shows the values calculated for the design. */
  var COLS=[20,70,150,230,275,500];
  // International example. Cable entry and a 230/20 kV transformer distinguish it from the 275 kV interconnection.
  var intl230=[
    ['Private or international network study','专网或国际电网研究'],
    ['230 kV cable circuits, sealing ends and sheath bonding','230 kV电缆、终端与护层接地'],
    ['Double bus with coupler in this example','本例采用双母线带母联'],
    ['245 kV class indoor GIS','245 kV级户内GIS'],
    ['Size for approved load, fault current and clearing time','按照核准负荷、短路电流和切除时间选型'],
    ['Interlocked disconnectors and cable earth switches','带联锁的隔离与电缆接地开关'],
    ['CT and VT cores for separate protection and metering duties','保护与计量分设CT及VT回路'],
    ['Coordinate cable and GIS surge protection','协调电缆与GIS的过电压保护'],
    ['Optical protection channels and intertrips','光纤保护通道及联跳'],
    ['230/20 kV customer transformer in the campus model','园区模型采用230/20 kV用户主变'],
    ['SP Group example uses Main 1 and Main 2 feeder protection','新加坡SP案例采用主一、主二馈线保护'],
    ['Station gateway and operator interface','站控网关与操作员界面'],
    ['Separate trip supplies and charger circuits to be agreed','核对独立跳闸电源和充电回路'],
    ['Cable entrance, GIS, operator and relay spaces','电缆入口、GIS、站控与继保空间'],
    ['Cable duct banks, bonding, earthing and transformer oil containment','电缆排管、等电位联结、接地与主变储油设施']
  ];
  var matrix=[
    ['Role in Indonesia','在印尼的作用',
     [['PLN medium-voltage service (TM customer)','PLN中压供电（TM用户）'],['Regional HV, mainly legacy Java networks','地区高压，主要为爪哇既有电网'],['Main PLN HV transmission (GI)','PLN主要高压输电（GI）'],['Regional EHV interconnection','区域超高压互联'],['Java–Bali EHV backbone (GITET)','爪哇–巴厘超高压骨干（GITET）']],'limits pln plan'],
    ['Supply into the site','进入场地的供电',
     [['2 × 20 kV cable feeders from a PLN switching substation (Gardu Hubung)','由PLN开闭所（Gardu Hubung）引入2回20 kV电缆'],['2 circuits, overhead or cable','2回，架空或电缆'],['2–4 circuits, usually overhead, twin conductors','2–4回，多为架空，双分裂导线'],['Double-circuit overhead line','同塔双回架空线'],['2–4 overhead circuits, quad-bundle conductors with fibre earth wire (OPGW)','2–4回架空线，四分裂导线及光纤复合地线（OPGW）']],'id grid ref'],
    ['Busbar arrangement','母线接线',
     [['Single bus, two sections + coupler','单母线分段+母联'],['Single bus or sectionalised bus','单母线或单母线分段'],['Double bus + coupler; sectionalised when large','双母线+母联，大型时分段'],['Double bus, or breaker-and-a-half','双母线或一个半断路器'],['Breaker-and-a-half: 3 breakers per diameter','一个半断路器：每串3台断路器']],'grid ref'],
    ['Switchgear','开关设备',
     [['24 kV metal-enclosed cubicles','24 kV金属封闭开关柜'],['72.5 kV compact GIS (or AIS)','72.5 kV紧凑型GIS（或敞开式）'],['170 kV GIS indoors','170 kV户内GIS'],['300 kV class GIS','300 kV级GIS'],['550 kV GIS with gas-insulated lines (GIL) to the gantries','550 kV GIS，经气体绝缘线路（GIL）接至构架']],'mvSpec gisSpec gis gisHV ref'],
    ['Circuit breaker examples','断路器示例',
     [['Vacuum, 630–2,500 A, 25 kA','真空，630–2,500 A，25 kA'],['SF6, 1,250–2,500 A, 31.5 kA','SF6，1,250–2,500 A，31.5 kA'],['SF6, 2,000–3,150 A, 40 kA','SF6，2,000–3,150 A，40 kA'],['SF6, 3,150 A, 40–50 kA','SF6，3,150 A，40–50 kA'],['SF6, 4,000 A, 50 kA / 1 s','SF6，4,000 A，50 kA / 1 s']],'cb ref'],
    ['Isolation & earthing','隔离与接地',
     [['Withdrawable truck or switch + earthing switch','手车或开关+接地开关'],['Disconnectors + maintenance earthing switches','隔离开关+检修接地开关'],['Disconnectors + maintenance earthing switches per bay','每间隔隔离开关+检修接地开关'],['Disconnectors, earthing switches; fast earthing on lines','隔离开关、接地开关；线路侧快速接地'],['Disconnectors both sides of each breaker, maintenance and high-speed earthing switches','每台断路器两侧隔离开关，检修及快速接地开关']],'es ref'],
    ['Instrument transformers','互感器',
     [['CT 2–3 cores (5P20, 0.2S), bus VT','CT 2–3个铁芯（5P20、0.2S），母线VT'],['CT 3–4 cores, bus VT, line CVT','CT 3–4个铁芯，母线VT，线路CVT'],['CT 4 cores, bus VT, CVT on each line','CT 4个铁芯，母线VT，每回线路CVT'],['CT with transient classes, CVT per line','含暂态级CT，每回线路CVT'],['CT 5 cores (TPX / TPY / 5P20 / 0.2S), VT 500/√3 / 0.1/√3 kV, CVT per line and bank','CT 5个铁芯（TPX/TPY/5P20/0.2S），VT 500/√3 / 0.1/√3 kV，每回线路及变压器组CVT']],'ct ref'],
    ['Overvoltage protection','过电压保护',
     [['Arresters at cable ends and the VT cubicle','电缆终端及PT柜避雷器'],['Arresters at line entries and transformers','进线及变压器避雷器'],['Arresters at line entries and transformer terminals','进线及变压器端子避雷器'],['As 150 kV, plus the insulation study at GIS interfaces','同150 kV，另按绝缘研究校核GIS接口'],['Arresters (20 kA class) at lines and banks; lightning masts or shield wires','线路及变压器组避雷器（20 kA级）；避雷针或避雷线']],'arrest ins ref'],
    ['Communications & teleprotection','通信与远方保护',
     [['PLN SCADA via the distribution network where required','按需经配网接入PLN SCADA'],['Fibre for line differential','线路差动用光纤'],['OPGW + SDH teleprotection; line traps where carrier is used','OPGW+SDH远方保护；使用载波时设阻波器'],['OPGW + SDH, digital teleprotection, carrier backup','OPGW+SDH、数字远方保护、载波备用'],['OPGW + SDH (STM-4), digital teleprotection (87L, 21, transfer trip), power-line carrier with line traps as backup','OPGW+SDH（STM-4），数字远方保护（87L、21、远跳），载波及阻波器备用']],'sas grid ref'],
    ['Transformers','变压器',
     [['None upstream; customer MV/LV only','无上级主变，仅用户中/低压变压器'],['70/20 kV, typically 30 MVA','70/20 kV，典型30 MVA'],['150/20 kV, 30–60 MVA (larger on campuses)','150/20 kV，30–60 MVA（园区可更大）'],['275/150 kV interbus + 150/20 kV','275/150 kV联络变+150/20 kV'],['500/150 kV interbus banks (often single-phase units + spare) + 150/20 kV','500/150 kV联络变压器组（常为单相+备用相）+150/20 kV']],'pln plan tx ref'],
    ['Protection','继电保护',
     [['Overcurrent and earth fault (50/51, 50N/51N)','过流及接地（50/51、50N/51N）'],['Line distance or differential, transformer differential, bus zone','线路距离或差动、变压器差动、母线保护'],['As 70 kV, plus breaker failure and duplicated line protection','同70 kV，另设失灵保护及线路双重化'],['Duplicated main protection, busbar and breaker failure','主保护双重化、母线及失灵保护'],['Duplicated main protection (87L + 21, 25, 67N, auto-reclose), breaker failure per breaker, duplicated busbar protection, fault recorder and locator','主保护双重化（87L+21、25、67N、重合闸），每台断路器失灵保护，母线保护双重化，故障录波及测距']],'grid sas ref'],
    ['Control & SCADA','控制与SCADA',
     [['Local panels; RTU where PLN requires','就地控制；按PLN要求设RTU'],['Bay controllers, IEC 61850 automation, gateway to PLN dispatch','间隔控制器、IEC 61850自动化、至PLN调度网关'],['Bay controllers, IEC 61850 automation, gateway to PLN dispatch','间隔控制器、IEC 61850自动化、至PLN调度网关'],['As 150 kV, with redundant servers and HMIs','同150 kV，冗余服务器及人机界面'],['Bay controller per breaker, redundant servers, HMIs, GPS clock, gateways to PLN dispatch','每台断路器设间隔控制器，冗余服务器、人机界面、GPS时钟、至PLN调度网关']],'sas ref'],
    ['DC & auxiliary power','直流及站用电',
     [['Trip battery for the breakers','断路器跳闸蓄电池'],['110 V DC, 48 V DC, station transformer','110 V直流、48 V直流、站用变'],['110 V DC ×2, 48 V DC ×2 (8 h), station transformers, diesel backup','110 V直流×2、48 V直流×2（8 h）、站用变、柴油备用'],['As 150 kV','同150 kV'],['110 V DC ×2, 48 V DC ×2, 400/230 V boards A/B, 2 station transformers 20/0.4 kV, diesel set with transfer switch, UPS for automation servers','110 V直流×2、48 V直流×2、400/230 V A/B段、2台20/0.4 kV站用变、柴油机及自动切换、自动化服务器UPS']],'dc ref'],
    ['Buildings','建筑物',
     [['PLN switching substation building + customer MV room','PLN开闭所建筑+用户中压室'],['GIS room + control room','GIS室+控制室'],['GIS hall with crane + control building','带行车的GIS室+控制楼'],['GIS hall + control building','GIS室+控制楼'],['GIS hall with crane, two-storey control block, genset house, pump house, guard post, hazardous-waste store','带行车的GIS室、两层控制楼、发电机房、水泵房、门卫室、危废库']],'station ref'],
    ['Yard & civil works','场地与土建',
     [['Cable trenches, earthing','电缆沟、接地'],['Gantry, foundations, earthing grid, oil pits','构架、基础、接地网、油坑'],['Gantries, foundations, earthing grid, oil pits and fire walls, cable ducts, roads, drainage, fence','构架、基础、接地网、油坑及防火墙、电缆沟、道路、排水、围栏'],['As 150 kV','同150 kV'],['Gantries ≈ 27 m, CVT, arrester and transformer foundations, earthing grid with rods, oil pits with an oil tank, fire walls, cable ducts, roads, drainage, fences, lighting and CCTV','约27 m构架，CVT、避雷器及变压器基础，带接地极的接地网，事故油池及油罐，防火墙，电缆沟，道路，排水，围栏，照明及监控']],'earth fire station ref']
  ].map(function(r,i){
    var data=r[2].slice(),refs=r[3].split(' ');
    data.splice(3,0,intl230[i]);
    if(refs.indexOf('sg')<0)refs.push('sg');
    return {name:r.slice(0,2),cells:data,refs:refs};
  });

  /* The reviewed 500 kV customer GIS substation, abstracted. Training example only: none of these figures is an input to an
     owner's capacity, budget or switch list. */
  var illustration={lines:4,diam:5,buses:2,banks:3,mva:630,ratio:'500/220/20 kV',aux:'2 × 630 kVA · 20/0.4 kV',
    primary:'4,000 A · 50 kA / 1 s',secondary:'110 V DC · 48 V DC · 400/230 V AC'};
  var ref500=[
    ['Lines','线路','4 overhead circuits on two routes, quad-bundle conductors (4 × Dove) with OPGW','两条路径4回架空线，四分裂导线（4 × Dove）及OPGW'],
    ['Diameters','串','5 breaker-and-a-half diameters between bus A and bus B, three positions kept for the future','A、B母线间5个一个半断路器串，预留3个间隔'],
    ['Switching','开关','4,000 A, 50 kA / 1 s breakers and disconnectors; maintenance earthing switches; a high-speed earthing switch on each line','4,000 A、50 kA / 1 s断路器及隔离开关；检修接地开关；每回线路快速接地开关'],
    ['Measurement','测量','CTs with 5 cores (2,000–4,000/1 A: TPX, TPY, 5P20, 0.2S metering), bus VTs 500/√3 / 0.1/√3 kV, CVTs on lines and banks','5个铁芯CT（2,000–4,000/1 A：TPX、TPY、5P20、0.2S计量），母线VT 500/√3 / 0.1/√3 kV，线路及变压器组CVT'],
    ['Links','连接','Gas-insulated lines (4,000 A) from the GIS hall to outdoor bushings; arresters 20 kA','GIS室至户外套管的气体绝缘线路（4,000 A）；避雷器20 kA'],
    ['Transformers','变压器','3 interbus banks 630 MVA 500/220/20 kV with a 20 kV tertiary, neutral CT, fire walls, oil pits and an oil tank','3组630 MVA 500/220/20 kV联络变压器（带20 kV第三绕组）、中性点CT、防火墙、事故油池及油罐'],
    ['Protection','保护','Per line MPU-1 and MPU-2 (87L, 21, 25, 67N), auto-reclose; per breaker failure protection and a bay controller; two busbar protections per bus; duplicated bank protection with backup overcurrent; fault recorder, fault locator, revenue meters','每回线路MPU-1、MPU-2（87L、21、25、67N）及重合闸；每台断路器失灵保护及间隔控制器；每段母线两套母线保护；变压器组保护双重化及后备过流；故障录波、测距、结算电表'],
    ['Telecom','通信','SDH multiplexers (STM-4), digital teleprotection and transfer trip over fibre, power-line carrier with line traps and line matching units as backup, Layer-3 switches and a router to PLN dispatch','SDH复用设备（STM-4），经光纤的数字远方保护及远跳，载波、阻波器及结合滤波器备用，三层交换机及至PLN调度路由器'],
    ['Auxiliary power','站用电','20 kV incomer from a PLN switching substation, 2 × 630 kVA 20/0.4 kV station transformers, 400/230 V boards A/B with essential sections, diesel set and transfer switch, 110 V DC and 48 V DC systems A/B, UPS A/B for servers and HMIs','PLN开闭所20 kV进线，2 × 630 kVA 20/0.4 kV站用变，带重要负荷段的400/230 V A/B配电盘，柴油机及切换开关，110 V与48 V直流A/B系统，服务器及人机界面UPS A/B'],
    ['Buildings','建筑','GIS hall ≈ 114 m long with a folding door, roof +13.2 m; two-storey control block with relay & control, AC/DC, telecom and 20 kV rooms; a customer bay kiosk; genset house, pump house and water tank, guard post, hazardous-waste store','GIS室长约114 m，折叠门，屋面+13.2 m；两层控制楼含继电保护及控制室、交直流室、通信室及20 kV室；用户间隔小室；发电机房、泵房及水池、门卫室、危废库'],
    ['Site works','场地','Earthing grid with rods and test pits, cable ducts, roads and drainage, BRC and precast fences, lighting and CCTV poles, bio septic tank','带接地极及测试井的接地网、电缆沟、道路及排水、BRC及预制围栏、照明及监控杆、生物化粪池']
  ];

  var parts=[
    // id, equipment, applies from kV, names, duty, references and camera stop
    ['roomMV','EL-15',20,'Indoor MV switchroom','户内中压开关室','This example uses indoor air-insulated switchgear in metal enclosures, with cable trenches and separate metering. Verify the internal arc classification, accessible sides, pressure relief and equipment clearances with the manufacturer.','本例采用户内空气绝缘金属封闭开关柜，设电缆沟及独立计量。应与厂家核实内部电弧等级、可接近侧、泄压措施与设备净距。','airMV mvSpec','mv'],
    ['roomGIS','EL-24',70,'GIS building and wall entries','GIS建筑及穿墙接口','Gas insulation describes the equipment. GIS can be indoors, outdoors or underground. The study encloses the bays and provides a maintenance crane, wall entries and a separate relay room. Confirm access, ventilation, gas management and lifting duties for the actual site.','气体绝缘是设备特征，GIS可设于户内、户外或地下。本例间隔位于室内，设检修起重机、穿墙接口及独立继保室。实际项目需核实通行、通风、气体管理及起吊要求。','indoor gisHV gisSpec','gisHall'],
    ['entry','EL-15',20,'Incoming connection','进线接口','Trace the cable sealing ends or overhead gantry to the point of connection. Check phasing, route diversity, sheath bonding and the utility boundary.','追踪电缆终端或架空进线构架到接入点，核对相序、路由独立性、护层接地和产权界面。','station ins','grid'],
    ['cableEnd','EL-15',20,'Cable terminations & screens','电缆终端与屏蔽层','The conductor enters its termination through stress control and insulation. Cable screens follow a separate bonding design. Check earthing, induced voltage and sectionalisation.','导体经过应力控制及绝缘进入电缆终端。屏蔽层按独立接地方案连接，核查接地、感应电压与分段方式。','ins station sg','cableBay'],
    ['surge','EL-29',20,'Surge protection & insulation','过电压保护与绝缘','A surge arrester diverts overvoltage to earth. It is a shunt device. Its location and rating follow insulation coordination.','避雷器并联于带电端和大地之间，泄放过电压。安装位置和额定值由绝缘配合确定。','ins arrest station','entry'],
    ['breaker','EL-30',20,'Circuit breaker · CB','断路器','Breaks rated load and fault current on a protection command. Check interrupting and making duty separately from bus withstand.','接到保护指令后开断额定负荷电流和故障电流。分别校核开断、关合能力和母线耐受能力。','cb','breaker'],
    ['earthSwitch','EL-30',20,'Isolation & earthing · DS / ES','隔离及接地开关','The disconnector isolates a circuit. An interlocked earthing switch grounds an isolated section. A withdrawable MV module may provide isolation by position.','隔离开关隔离回路，联锁接地开关将隔离段接地。中压手车可通过位置实现隔离。','es mvSpec','breaker'],
    ['measure','EL-31',20,'CT, VT & revenue meter','电流、电压互感器及结算计量','Current transformers sense line current. A VT or CVT samples voltage in parallel. Trace separate meter and protection secondary circuits.','电流互感器监测线路电流，电压互感器或电容式电压互感器并联采样电压。计量与保护二次回路分开。','ct grid','meter'],
    ['bay','EL-24',70,'GIS bays & bus ducts','GIS间隔及母线筒','Sealed compartments carry the phases between termination, switches and buses. Check gas compartments, density monitoring, partitions and local controls.','密封气室将三相导体连接至终端、开关和母线。核查气室、密度监测、隔板及就地控制。','gisSpec gisMV gisHV','gis'],
    ['gil','EL-24',275,'Gas-insulated lines & bushings','气体绝缘线路及套管','With an indoor GIS, gas-insulated lines carry each circuit to outdoor SF6/air bushings at the line gantry or to the transformer bushings.','GIS户内布置时，气体绝缘线路将各回路引至进线构架处的SF6/空气套管或变压器套管。','gisSpec ref','gis'],
    ['diam','EL-24',275,'Breaker-and-a-half strings','一个半断路器串','Each diameter has three breakers and up to two circuit connections. The centre breaker belongs to both circuit protection zones.','每串三台断路器，最多引出两回。中间断路器属于两个回路的保护区。','grid other ref','diameter'],
    ['hses','EL-30',275,'High-speed earthing switch','快速接地开关','On EHV line entries a fault-making earthing switch earths an isolated line safely, including trapped and induced charge, before work.','超高压进线设关合故障电流能力的快速接地开关，在检修前安全接地已隔离线路，包括残余及感应电荷。','es ref','grid'],
    ['trap','EL-34',150,'Line trap & carrier coupling','阻波器与载波耦合','A line trap blocks the carrier frequency towards the station; the CVT also serves as coupling capacitor and a line matching unit connects the carrier terminal. Carrier is a backup path to fibre teleprotection.','阻波器阻断载波信号进入站内；CVT兼作耦合电容器，结合滤波器连接载波机。载波作为光纤远方保护的备用通道。','grid ref','grid'],
    ['fibre','EL-34',70,'OPGW, SDH & teleprotection','光纤地线、SDH及远方保护','Optical fibres in the overhead earth wire end at an ODF. SDH multiplexers carry line differential, distance-scheme and direct transfer-trip signals and SCADA to the dispatch centre.','架空地线中的光纤接至光纤配线架。SDH复用设备传输线路差动、距离保护配合及直接远跳信号，以及至调度中心的SCADA信息。','sas grid ref','relay'],
    ['ibt','EL-25',275,'Interbus bank & HV link','联络变压器及高压联络线','Step down to 150 kV at the EHV station. Large banks are often three single-phase units with a spare unit on site. Separate cable bays at the sending and receiving ends feed the campus transformer bus.','在超高压站降至150 kV。大容量变压器组常由三台单相变压器组成，并在站内设备用相。送端和受端分别设置电缆间隔，向园区主变母线供电。','other plan tx ref','interbus'],
    ['main','EL-25',70,'Main transformer','主变压器','Bushings connect the windings. Radiators carry heat from the oil. Tap control regulates voltage. Monitor oil, winding temperature and mechanical protection.','套管引出绕组，散热器带走油中热量，分接装置调压。监测油、绕组温度及非电量保护。','grid tx','primary'],
    ['winding','EL-25',70,'Core, windings & cooling','铁芯、绕组与冷却','In the two-winding example, magnetic flux links the primary and secondary. Oil moves heat to radiators. Air carries it away. The drawing groups many turns into each band.','双绕组示例中，磁通耦合一次与二次绕组。绝缘油将热量送至散热器，再由空气带走。每条色带代表多匝。','induction tx','windings'],
    ['neutral','EL-26',70,'MV neutral & fault return','中压中性点与故障回路','Choose a winding neutral or a grounding transformer and resistor where required. Coordinate with the earth-fault study.','根据系统接地方案选用绕组中性点或接地变压器及电阻器，配合接地故障研究。','grid station','primary'],
    ['board','EL-01',20,'MV distribution','中压配电','The protected bus feeds building boards or transformers. Separate incomers, VT panels, ties, risers, outgoing circuits and spares.','受保护母线向楼宇开关柜或变压器供电。区分进线、PT、母联、提升、出线及备用柜。','mvSpec mv','mv'],
    ['control','EL-27',20,'Relays & station automation','保护及站控','Protection IEDs evaluate current and voltage and issue trip commands. A gateway reports measurements, status, alarms and events to operators.','保护装置根据电流和电压发出跳闸指令。网关向运行人员上传测量值、状态、告警及事件。','grid sas sg','relay'],
    ['aux','EL-32',20,'Station service & DC','站用电及直流','AC auxiliary supply feeds chargers, ventilation and HVAC. Batteries support protection and trip coils during an outage. Confirm the separate telecommunications supply and UPS load.','交流站用电为充电机、通风和空调供电。停电时蓄电池支持保护及跳闸线圈。核实独立通信电源及UPS负荷。','station grid dc','auxiliary'],
    ['aux20','EL-32',150,'20 kV station service & standby diesel','20 kV站用电及备用柴油机','A 20 kV incomer, a VT cubicle and breaker-fed auxiliary cubicles supply two 20/0.4 kV station transformers. A diesel set backs the essential 400/230 V section through a transfer switch.','20 kV进线柜、PT柜及断路器出线柜向两台20/0.4 kV站用变供电。柴油发电机经切换开关为400/230 V重要负荷段备用。','dc ref','auxiliary'],
    ['bond','EL-18',20,'Earthing & cable trenches','接地网及电缆沟','Bond the structures, enclosures and fences as designed. Review step and touch potential, earth grid continuity, cable segregation and sealed penetrations.','按设计连接构架、外壳及围栏。复核跨步电压、接触电压、接地网连续性、电缆分隔和孔洞封堵。','station earth','earthing'],
    ['shield','EL-19',70,'Lightning masts & shield wires','避雷针及避雷线','Masts or overhead shield wires above the gantries protect the yard and buildings from direct strikes. Bond them to the earthing grid.','构架上方的避雷针或避雷线防止直击雷，并与接地网可靠连接。','station earth','earthing'],
    ['contain','EL-33',70,'Oil containment & fire separation','事故油收集与防火分隔','The illustration uses individual bunds, separation walls, an oil collection route and a supervised deluge branch. Confirm the fire strategy and containment volume for the site.','图示采用独立贮油坑、防火隔墙、集油通道和受监控的雨淋支路。须按场地复核消防策略及容积。','station fire','bund'],
    ['bldg','EL-35',70,'GIS hall & control building','GIS室及控制楼','The GIS hall has an overhead crane and a wide door for maintenance. The control building holds the relay & control room, AC/DC room, telecom room and battery rooms, with fire detection and ventilation by room.','GIS室设桥式起重机及检修大门。控制楼内设继电保护及控制室、交直流室、通信室及蓄电池室，按房间设置火灾探测及通风。','station ref','relay'],
    ['yard','EL-35',20,'Fence, roads, lighting & CCTV','围栏、道路、照明及监控','A guarded gate, inner and outer fences, roads for transformer delivery, drainage, area lighting and pole cameras secure and serve the yard.','门卫、内外围栏、可运输变压器的道路、排水、场地照明及立杆摄像机，保障站区安全与运维。','station ref','earthing'],
    ['water','EL-35',150,'Water, drainage & hazardous waste','给排水及危废','A ground water tank and pump house, sub-drainage, a septic tank and a store for hazardous waste such as used oil and batteries complete the station.','地下水池及泵房、地下排水、化粪池以及废油、废电池等危险废物库。','station ref','auxiliary']
  ].map(function(a){return {id:a[0],eq:a[1],min:a[2],name:a.slice(3,5),duty:a.slice(5,7),refs:a[7].split(' '),view:a[8]};});
  function forKV(kv){
    return parts.filter(function(p){
      if(+kv===230&&['trap','fibre'].indexOf(p.id)>=0)return false;
      return p.min<=kv;
    });
  }

  // The counts below describe electrical positions. HV circuit terminations,
  // breaker positions and MV panels are deliberately different units.
  function schedule(R,mp){
    var h=R.el.hv, kv=h.kv, e=!!h.ibt, d=h.bays.diam||0, dbl=/Double|双母线/.test(h.scheme&&h.scheme[0]);
    var nLine=kv===20?0:h.bays.lineBays, nTx=e?h.ibt.total:h.ht?h.ht.total:0;
    var lines=nLine+nTx, links=e&&h.ugc?h.ugc.n:0;
    var couplers=kv===20||d?0:h.sect?4:dbl?1:0;
    var primaryCB=d?d*3:lines+couplers;
    var source=e?h.ibt.total+links+1:0, campus=e?links+(h.ht?h.ht.total:0)+(h.sect?4:1):0;
    var sub={kv:kv,layout:get(kv),lineEnds:nLine,txEnds:nTx,diam:d,buses:kv===20?1:d||dbl?2:1,
      positions:lines,spare:d?d*2-lines:0,primaryCB:primaryCB,couplers:couplers,
      sending:source,receiving:campus,totalCB:primaryCB+source+campus,linkCircuits:links,
      sections:h.mv.boards,panels:mp.panels,incomers:mp.incomers,vt:mp.vt,ties:mp.ties,
      feeders:mp.nF,spares:mp.spares,buildingPanels:mp.mvdb?mp.mvdb.n*mp.mvdb.panels:0,
      aux:kv>20?2:0,
      chain:[kv].concat(e?[150]:[]).concat(kv>20?[20]:[]).map(function(n){return n+' kV';}).concat([(R.el.lvV||400)+' V','UPS','IT']).join(' → ')};
    sub.limits=[];
    if(h.bays.iLine>h.bays.lineA||h.mv.i>h.mv.busA||R.el.mva*1000/(Math.sqrt(3)*kv)>h.busA)
      sub.limits.push(['Calculated current exceeds a displayed rating. Split the load or review the bus and feeder design.','计算电流超过所示额定值，须分配负荷或复核母线和馈线设计。']);
    if(h.pccIk>h.ik||h.pccIk1>h.ik||mp.ikC>h.mv.ik)
      sub.limits.push(['Prospective fault duty exceeds the indicated rating. Obtain a revised study and equipment selection.','预期短路电流超出所示额定值，须更新短路计算及选型。']);
    if(kv===70)sub.limits.push(['Verify 66 or 70 kV service and insulation level with the utility.','向电网方确认66或70 kV供电及绝缘水平。']);
    if(kv===230)sub.limits.push(['Confirm the private operator and voltage. Singapore requirements are a comparison only.','须确认私营运营商与接入电压。新加坡接入要求仅供比较。']);
    return sub;
  }
  var standards=[
    ['Permen ESDM 20/2020 · Grid Code','ID','Connection studies, network performance and regional annexes. Confirm which system and voltage apply.','接入研究、电网性能及地区附录。核实适用系统及电压。','id'],
    ['Permen ESDM 7/2024 · Art. 3(c–d)','ID','Tariff categories in the 2024 text. B-3 covers business above 200 kVA at medium or high voltage. Industrial I-3/TM is above 200 and below 30,000 kVA. I-4/TT starts at 30,000 kVA. Confirm the contracted category, current amendments and service voltage with PLN.','2024年条文中的电价类别。B-3适用于超过200 kVA的中压或高压商业用户。工业I-3/TM为超过200且低于30,000 kVA，I-4/TT从30,000 kVA起。请向PLN核实合同类别、最新修订及供电电压。','tariff'],
    ['Permen ESDM 20/2020 · CC 3.2','ID','Java–Madura–Bali Tables 2–3 distinguish normal ranges from maximum voltages. The 66, 150, 275 and 500 kV rows show maxima of 72.5, 170, 300 and 550 kV.','爪哇、马都拉及巴厘地区表2与3区分正常范围及最高电压。66、150、275、500 kV对应最高电压72.5、170、300、550 kV。','limits'],
    ['Permen ESDM 20/2020 · CCA1 2.3','ID','Transformer protection and Table 8 exceptions, bus differential, diameter, breaker failure and remote trip. Check the regional annex and winding connection.','变压器保护及表8例外、母差、串保护、失灵及远跳。须核对地区附录和绕组接线。','grid'],
    ['Kepmen ESDM 188.K/TL.03/MEM.L/2025','ID','Approval of PLN RUPTL 2025–2034. Planning context. Request current point-of-connection availability from PLN.','批准PLN 2025至2034年供电规划。接入点可用性须向PLN另行确认。','rup'],
    ['Permen ESDM 10/2021 · Electrical safety (K2)','ID','Every installation in operation needs an operating-worthiness certificate (SLO) after inspection; new installations first obtain an installation identity number (NIDI). Covers substations and customer HV/MV installations.','运行中的电力装置须经检验取得运行合格证（SLO）；新装置须先取得装置识别号（NIDI）。适用于变电站及用户高/中压装置。','k2'],
    ['Permen ESDM 12/2021 · SLO validity','ID','The Ministry FAQ attributes SLO validity periods to this regulation, e.g. 10 years for transmission, distribution and HV/MV consumer installations. Verify against the regulation text.','能矿部问答将SLO有效期归于本条例，如输电、配电及高/中压用户装置10年。须以条例原文核实。','slo'],
    ['Permen ESDM 7/2021 · Mandatory SNI','ID','Makes SNI mandatory for electrical installation systems and products, including SNI 0225:2020 PUIL 2020 for installations up to 1 kV such as station-service boards and buildings.','规定电力装置系统及产品强制执行SNI，包括适用于1 kV及以下装置（如站用电配电盘及建筑）的SNI 0225:2020 PUIL 2020。','sni'],
    ['Permen ESDM 13/2025 · Transmission right-of-way','ID','Clearances under SUTT/SUTET lines and compensation for land, buildings and crops below them. Replaced Permen ESDM 13/2021. Check line routes into the substation.','高压/超高压线路下方的安全距离及对土地、建筑和作物的补偿。取代能矿部2021年第13号令。须核查进站线路路径。','row'],
    ['IEC 61936-1','INT','AC power installations above 1 kV, including substation layout, protection and earthing.','1 kV以上交流电力装置，包括变电站布局、保护及接地。','station'],
    ['IEC 62271-200','INT','Metal-enclosed AC switchgear above 1 kV up to and including 52 kV, including the 24 kV class.','1 kV以上至52 kV（含）交流金属封闭开关设备，包括24 kV级。','mvSpec'],
    ['IEC 62271-203','INT','Gas-insulated metal-enclosed AC switchgear above 52 kV. Applies to the transmission GIS shown.','52 kV以上交流气体绝缘金属封闭开关设备。用于图示输电GIS。','gisSpec'],
    ['IEC 62271-100','INT','Alternating-current circuit breakers.','交流断路器。','cb'],
    ['IEC 62271-102','INT','Alternating-current disconnectors and earthing switches.','交流隔离开关和接地开关。','es'],
    ['IEC 60099-4','INT','Metal-oxide surge arresters without gaps for AC systems.','交流系统用无间隙金属氧化物避雷器。','arrest'],
    ['IEC 60071-1','INT','Insulation coordination and selection of withstand levels.','绝缘配合及耐受水平选择。','ins'],
    ['IEC 61869-1','INT','General requirements for instrument transformers, including current and voltage measurement.','互感器通用要求，包括电流、电压测量。','ct'],
    ['IEC 61850','INT','Communication networks and systems for power utility automation.','电力自动化通信网络和系统。','sas'],
    ['IEEE Std 80','US','Safety in AC substation grounding: step and touch voltage, grid design and soil resistivity.','交流变电站接地安全：跨步及接触电压、接地网设计及土壤电阻率。','earth'],
    ['USDA RUS Bulletin 1724E-300','US','Design guide for air-insulated substations up to 345 kV: site, bus arrangements, structures, equipment, grounding, protection and control.','345 kV及以下敞开式变电站设计指南：场地、母线接线、构架、设备、接地、保护及控制。','rus'],
    ['SP Group · App. 17.5–17.6','SG','Singapore customer 230 kV feeder and feeder–transformer connections. Utility requirements subject to approval, for comparison in Indonesia.','新加坡用户230 kV馈线及馈线变压器接线。须经当地电网方批准，在印尼仅供比较。','sg']
  ];
  standards.forEach(function(s){var src=sources[s[4]];D.standards.push({c:s[0],r:s[1],a:'ELEC',en:s[2],zh:s[3],url:src&&src[1]||'',src:src&&src[0]||'',station:true});});
  // Older assessment records cite these PLN documents. Keep the citations findable and flag the unavailable
  // controlled copies instead of deriving settings from them.
  [['SPLN T6.001:2013','Standard voltages','标准电压'],['SPLN D5.004-1:2012','Power quality','电能质量'],
   ['SPLN T3.007-2:2016','Transformer specification','变压器规范'],['SPLN T3.013-1:2024','Transformer monitoring','变压器监测'],
   ['SPLN T4.001:2021','Fire prevention','防火'],['SPLN T5.002:2021','Line protection','线路保护'],['SPLN T5.012:2020','Substation earthing','变电站接地'],
   ['PLN Kepdir 0520-2.K/DIR/2014','Maintenance guide books for substation primary equipment (breakers, disconnectors, CT, VT/CVT, arresters, transformers, GIS)','变电站一次设备维护导则（断路器、隔离开关、CT、VT/CVT、避雷器、变压器、GIS）'],
   ['PLN Buku 4 (2010)','Construction standard for distribution substations and switching substations (Gardu Hubung) at 20 kV','20 kV配电站及开闭所（Gardu Hubung）施工标准']]
  .forEach(function(s){D.standards.push({c:s[0],r:'ID',a:'ELEC',station:true,unchecked:true,
    en:s[1]+'. Project citation. Ask PLN for the current controlled edition and applicability.',
    zh:s[2]+'。项目引用。请向PLN索取现行受控版本并确认适用性。'});});

  // Component records supplement the existing packages EL-01 and EL-24…28.
  // Each TPG asks for project values rather than inventing procurement ratings.
  function equipment(no,name,ty,checks,test,fields){
    var id='EL-'+no, matching=parts.filter(function(p){return p.eq===id;}), refs=[];
    matching.forEach(function(p){p.refs.forEach(function(r){if(refs.indexOf(r)<0)refs.push(r);});});
    D.equipment.push({id:id,sys:'EL',cls:'S',en:name[0],zh:name[1],fn:[0,1].map(function(i){
        return matching.map(function(p){return p.duty[i];}).join(' ');}),
      ty:ty,s:checks,t:[test],std:refs.map(function(k){return sources[k][0];}).filter(function(s){return /^IEC|^IEEE/.test(s);}),
      tpg:[['Location, voltage & drawing reference','位置、电压及图纸编号','—','Approved SLD / 批准的单线图']].concat(fields.map(function(a){
        return [a[0],a[1],a[2]||'—','By study and supplier / 计算及供方确认'];})),refs:refs});
  }
  equipment(29,['Line terminations & surge arresters','进线终端及避雷器'],
    ['Cable or overhead interface. Arrester duty depends on system grounding and transients.','电缆或架空接口。避雷器选型取决于系统接地与暂态过电压。'],
    [['Confirm cable, bushing and enclosure interface dimensions with the equipment suppliers.','与供方核对电缆、套管及外壳接口尺寸。'],
     ['Check arrester residual voltage, temporary overvoltage capability and lead length against the insulation study.','依据绝缘配合研究核对残压、暂态过电压能力和引线长度。']],
    ['Verify type-test evidence, insulation coordination and bonding records.','核查型式试验证明、绝缘配合与接地记录。'],
    [['Continuous operating voltage','持续运行电压','kV'],['Nominal discharge current','标称放电电流','kA'],['Protective level','保护水平','kV']]);
  equipment(30,['Switching module · CB, DS & ES','开关单元 · 断路器、隔离及接地开关'],
    ['MV withdrawable vacuum breaker or HV GIS switching compartment, with interlocks appropriate to the arrangement.','按方案采用中压手车式真空断路器或高压GIS开关气室，并设置相应联锁。'],
    [['Identify circuit and bus arrangement, operating mechanism, position feedback and trip supplies.','明确回路及母线接线、操动机构、位置反馈和跳闸电源。'],
     ['Schedule breaking current, making current and short-time withstand with their distinct units and durations.','分别列出开断电流、关合电流、短时耐受电流及其单位与持续时间。']],
    ['Request switching and interlock test reports, contact resistance and timing records.','索取开关联锁试验报告、回路电阻及动作时间记录。'],
    [['Continuous current','额定电流','A'],['Short-circuit breaking current','短路开断电流','kA rms'],['Making current','关合电流','kA peak'],['Short-time duty','短时耐受','kA / s'],['Control supply','控制电源','V DC']]);
  equipment(31,['Instrument transformers & revenue metering','互感器与结算计量'],
    ['CT cores and VT windings for settlement, indication and protection. The operator sets the metering class.','计量、显示及保护用CT铁芯和VT绕组。结算精度由运营方确定。'],
    [['Separate metering and protection burdens. Check CT saturation against through faults.','分开核算计量与保护负荷，按穿越性故障复核CT饱和。'],
     ['Agree meter ownership, sealing, time reference and communications at the connection point.','确认接入点电表权属、封印、时钟源和通信方式。']],
    ['Review ratio, polarity, accuracy and end-to-end measurement records.','复核变比、极性、准确度和端到端计量记录。'],
    [['CT ratio and cores','CT变比及铁芯','A/A'],['VT or CVT ratio','VT或CVT变比','kV/V'],['Accuracy and burden','准确级与负荷','class / VA'],['Test and meter interface','试验及计量接口']]);
  equipment(32,['Station-service AC, chargers & UPS','站用交流、充电装置及UPS'],
    ['Station transformer or external LV service, auxiliary distribution, chargers and critical AC loads. DC boards are covered by EL-28.','站用变或外部低压电源、辅助配电、充电机及重要交流负荷。直流盘另见EL-28。'],
    [['Identify independent sources, transfer interlocks, essential loads and common failure points.','确认独立电源、切换联锁、重要负荷和共因故障点。'],
     ['Verify battery duty cycle, communications loads, ventilation and charger recovery with the DC schedule.','按直流负荷表复核蓄电池负荷曲线、通信负载、通风及充电恢复。']],
    ['Check source transfer, DC alarms and autonomy test records.','核对电源切换、直流告警与备用时间试验记录。'],
    [['AC voltage and capacity','交流电压和容量','V / kVA'],['Charger and UPS ratings','充电机及UPS容量','A / kVA'],['Autonomy by duty','按负荷计算的备用时间','h']]);
  equipment(33,['Transformer bund, fire barrier & drainage','主变贮油坑、防火墙及排油设施'],
    ['Containment and suppression depend on oil inventory, local rules, drainage and the approved fire strategy.','按油量、当地规定、排水条件和批准的消防方案确定围护及灭火设施。'],
    [['Confirm retained oil, rainfall and firefighting water volumes and the controlled drainage route.','复核泄油量、降雨量及消防水量，确认受控排水路线。'],
     ['Identify separation, barrier rating, detection, alarm interfaces and any water-spray demand.','明确防火间距、防火分隔等级、探测报警接口及水喷雾需求。']],
    ['Review bund integrity, oil separator inspection and the approved cause-and-effect matrix.','复核贮油坑完整性、油水分离设施检查记录及批准的消防联动矩阵。'],
    [['Oil and retained volume','油量及收集容积','m³'],['Barrier performance','防火分隔性能','min'],['Suppression demand where used','灭火用水量（如采用）','L/s']]);
  equipment(34,['Substation telecom & teleprotection (OPGW, SDH, carrier)','变电站通信及远方保护（OPGW、SDH、载波）'],
    ['Fibre in the overhead earth wire or cable to an ODF, SDH multiplexers, digital teleprotection, carrier terminals with line traps and coupling, routers to the dispatch centre, 48 V DC supply.','架空地线或光缆至光纤配线架，SDH复用设备，数字远方保护，载波机及阻波器、耦合设备，至调度中心路由器，48 V直流电源。'],
    [['Duplicate the protection paths over separate fibres or routes; agree channel delay and asymmetry limits for line differential.','保护通道采用不同光纤或路径双重化；与对端确认线路差动通道延时及不对称限值。'],
     ['Match carrier frequency, line trap rating and coupling with the remote end where carrier is kept as backup.','保留载波备用时，与对端统一载波频率、阻波器额定值及耦合方式。']],
    ['Review end-to-end teleprotection tests, channel monitoring and dispatch communication acceptance.','复核端到端远方保护试验、通道监视及调度通信验收记录。'],
    [['Fibre count and route','光纤芯数及路由','—'],['SDH level and interfaces','SDH等级及接口','STM-n'],['Teleprotection commands','远方保护命令','—'],['Line trap rating','阻波器额定值','A / mH']]);
  equipment(35,['Substation buildings, yard & site services','变电站建筑、场地及配套设施'],
    ['GIS hall with crane, control building rooms, genset and pump houses, guard post, hazardous-waste store, fences, roads, drainage, lighting and CCTV.','带行车的GIS室、控制楼各房间、发电机房及泵房、门卫室、危废库、围栏、道路、排水、照明及监控。'],
    [['Size the GIS hall for the crane hook height, bay extension and the heaviest shipping unit; keep a delivery road to every transformer.','按行车吊钩高度、间隔扩建及最重运输单元确定GIS室尺寸，并保留至各主变的运输道路。'],
     ['Separate relay, telecom, AC/DC and battery rooms with their own ventilation and fire detection; keep the yard drainage and oil routes apart.','继电保护、通信、交直流及蓄电池室分别设置通风及火灾探测；场地排水与排油路线分开。']],
    ['Check building handover, crane load test, earthing measurements and security commissioning records.','核查建筑移交、行车载荷试验、接地测量及安防调试记录。'],
    [['GIS hall size and crane','GIS室尺寸及行车','m / t'],['Control building rooms','控制楼房间','—'],['Site area and fence','站区面积及围栏','m² / m']]);
  D.substations=cases;
  g.DCStation={cases:cases,get:get,parts:forKV,allParts:parts,sources:sources,schedule:schedule,illustration:illustration,
    kit:kit,KIT:KIT,matrix:matrix,cols:COLS,ref500:ref500};
})(window);
