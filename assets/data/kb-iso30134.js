/* ISO/IEC 30134: key performance indicators (KPIs) for data centres (site v4.6).
   One library feeds the KPI page of the assessment, the equipment list and guarantees, the simulation, the reports, the knowledge
   base, the standards list and the glossary. The calculations are in assets/js/kpi.js.
   Every text here is our own summary: formulas, limits and clause numbers only, no text, table or figure of a standard is copied.
   Basis: Parts 1, 2 (2016 and 2026) and 3 were read in full. Parts 4 to 9 were read as the publisher's preview pages, completed from
   Part 2:2026, Delegated Regulation (EU) 2024/1364 and published course notes; b:'p' marks those parts.
   "X_Y" in a text prints as X with the subscript Y (DCKPI.sub). Public: window.DCISO. */
(function (g) {
  'use strict';
  var D = g.DCDB, ITEH = 'https://standards.iteh.ai/catalog/standards/iso/';

  /* ------------------------------------------------------------------ the nine parts */
  var parts = [
    { n: 1, sym: '', b: 'f', en: 'Overview and general requirements', zh: '概述与通用要求', ed: '2016 + Amd 1:2018', st: ['A new edition is being drafted', '新版正在编制'],
      url: ITEH + '61e2676f-3543-424c-8d90-9acb6f642667/iso-iec-30134-1-2016', amd: ITEH + '59be6e35-d588-4a63-ae7e-48488a21004d/iso-iec-30134-1-2016-amd-1-2018',
      ask: ['What must every KPI of the series contain?', '本系列每项指标必须包含什么？'], f: ['–', '–'], unit: '–', ideal: ['–', '–'],
      count: [['A KPI has a boundary, a formula, measuring points, a measuring period and a way to report it.', '每项指标须有边界、公式、测点、测量周期及报告方式。'],
              ['The boundary covers space and function. It usually follows the site perimeter and is reported with the value.', '边界包括空间与功能两方面，通常以场地红线为界，并随数值一并报告。'],
              ['Equipment falls into four groups: IT and network, power, environmental control, and security and safety.', '设备分为四组：IT与网络、供电、环境控制、安防与安全。']],
      rep: [['Give a number with its unit and follow its trend over time.', '给出带单位的数值，并跟踪其变化趋势。'],
            ['State the availability target and the climate as well. Redundancy and hot weather both raise the energy KPIs.', '同时说明可用性目标及气候条件。冗余和高温都会使能耗指标升高。']],
      not: [['The series sets no limits or targets. Those belong in the contract or in local rules.', '本系列不规定限值或目标值，应由合同或当地法规确定。'],
            ['Do not merge the KPIs into one score, and do not rank data centers by them.', '不得将各指标合成单一评分，也不得用于数据中心排名。']],
      here: ['Sets the boundary, the wording and the limits of use on every KPI page of this site.', '本站各指标页面的边界、表述及使用限制均以此为依据。'] },

    { n: 2, sym: 'PUE', b: 'f', en: 'Power usage effectiveness', zh: '电能使用效率', ed: '2026 (2nd edition)', edz: '2026（第2版）', st: ['Published in January 2026. Replaces the 2016 edition', '2026年1月发布，取代2016年版'],
      url: ITEH + '395d636d-f37b-43e7-962b-5297532fcddc/iso-iec-30134-2-2026', old: ITEH + 'e91dbb75-46cb-48b7-a8d8-41b3bca973c7/iso-iec-30134-2-2016',
      ask: ['How much energy does the building use for each kWh of IT?', '每1 kWh的IT能耗，整个设施用电多少？'], f: ['PUE = E_DC ÷ E_IT', 'PUE = E_DC ÷ E_IT'], unit: '–', ideal: ['falls towards 1.0', '越接近1.0越好'],
      count: [['E_IT: servers, storage, network, the consoles that run them, and everything inside the racks, including rack PDUs, fans, pumps and controllers.', 'E_IT：服务器、存储、网络、运维这些设备的控制台，以及机柜内的一切设备，包括机架PDU、风扇、水泵及控制器。'],
              ['E_DC: E_IT plus losses in transformers, switchgear, UPS and cables, cooling, lighting, lifts, security, fire systems, and the IT that only runs the building.', 'E_DC：E_IT加上变压器、开关设备、UPS及线路损耗，制冷、照明、电梯、安防、消防，以及仅用于楼宇运行的IT设备。'],
              ['Electricity made on site counts at its measured output in kWh. Exported electricity is left out only if it is metered.', '现场发电按实测输出电量（kWh）计入。外送电量只有经计量后方可扣除。'],
              ['Chilled water, hot water or steam bought from outside counts as heat (kWh) × the supplier’s electricity factor, or 0.4 if the factor is unknown.', '外购冷冻水、热水或蒸汽按热量（kWh）×供应商的电力折算系数计入，系数未知时取0.4。'],
              ['Outside air, natural water and fuel do not need to be measured for PUE.', '室外空气、天然水源及燃料无须为PUE计量。']],
      cat: [[1, ['Basic', '基本'], ['E_IT at the UPS output', 'E_IT在UPS输出端计量']], [2, ['Intermediate', '中级'], ['E_IT at the output of the PDUs or busway', 'E_IT在PDU或母线输出端计量']], [3, ['Advanced', '高级'], ['E_IT at the IT equipment: rack PDU, socket or the device itself', 'E_IT在IT设备输入端计量：机架PDU、插座或设备自身']]],
      meas: [['Use true-RMS kWh meters to IEC 62052 and IEC 62053, accuracy class 2 or better. Class 1 is recommended.', '采用符合IEC 62052、IEC 62053的真有效值电能表，准确度2级或更高，建议1级。'],
             ['New, modernised and upgraded sites must have kWh meters. An existing site without them may log kW automatically at least every 5 minutes, and then reports category 1.', '新建、改造及升级的数据中心必须装设电能表。无电能表的既有数据中心可自动记录功率（kW），间隔不超过5分钟，此时按类别1报告。'],
             ['Measure both energies over the same 12 months without a gap. Record them every month on a rolling 12 months.', '两项电量须覆盖同一连续12个月，并按滚动12个月每月记录。']],
      rep: [['Give the site and its boundary, the value, the category as a subscript and the last day of the 12 months. Round to 0.01 or finer.', '写明数据中心及其边界、数值、以下标表示的类别及12个月的截止日期，数值至少保留两位小数。'],
            ['A public report also names the organisation and the country or region.', '公开报告还须注明机构名称及所在国家或地区。'],
            ['Keep ready: E_DC, E_IT, the dates, the meter accuracy, the size of the computer, telecom and control rooms, the altitude, and the lowest, highest and average temperature and humidity.', '备查资料：E_DC、E_IT、起止日期、电表准确度、机房/进线间/控制室面积、海拔，以及期间最低、最高及平均温湿度。']],
      ex: ['PUE₂ (2030-12-31) = 1.38', 'PUE₂ (2030-12-31) = 1.38'],
      not: [['PUE and its variants must not be used to compare data centers.', 'PUE及其派生指标不得用于比较不同数据中心。'],
            ['PUE says nothing about useful IT work, water, renewable energy or generator efficiency.', 'PUE不反映IT的有效产出、用水、可再生能源或发电机效率。']],
      der: [['iPUE', ['Interim: a period shorter than 12 months', '阶段性：周期不足12个月']], ['pPUE', ['Partial: (E_sub + E_IT) ÷ E_IT for one sub-system with its own meters. Estimates are not accepted', '局部：单一子系统的(E_sub + E_IT) ÷ E_IT，须单独计量，不接受估算值']],
            ['dPUE', ['Designed: predicted from weather, occupancy and IT load, before operation or before a change', '设计：在投运或改造前，依据气象、上架率及IT负载预测']], ['mPUE', ['Mixed use: a data center that shares a building. Not for colocation, hosting or hyperscale', '混合用途：与其他功能共用建筑的数据中心；不适用于托管、主机服务及超大规模']],
            ['DCiE', ['1 ÷ PUE, as a percentage', '1 ÷ PUE，以百分数表示']]],
      here: ['Every PUE before operation is a dPUE. The KPI page gives it at 25, 50, 75 and 100 % IT load, by category, with the meters each category needs.', '投运前的PUE均为dPUE。指标页给出25%、50%、75%、100% IT负载下的数值、各类别数值及所需表计。'] },

    { n: 3, sym: 'REF', b: 'f', en: 'Renewable energy factor', zh: '可再生能源系数', ed: '2016 + Amd 1:2018', st: null,
      url: ITEH + '07124914-8012-4fc5-87d3-ddfe3500ad0d/iso-iec-30134-3-2016', amd: ITEH + 'f2f3f70c-43f1-45cc-a23e-512e3ac66e87/iso-iec-30134-3-2016-amd-1-2018',
      ask: ['What share of the energy is renewable, with proof?', '有凭证的可再生能源占总能耗的比例是多少？'], f: ['REF = E_ren ÷ E_DC', 'REF = E_ren ÷ E_DC'], unit: '–', ideal: ['rises towards 1.0', '越接近1.0越好'],
      count: [['On-site renewable energy, if the site keeps and retires its certificates.', '现场可再生能源发电，且其绿证由数据中心持有并注销。'], ['Certificates bought and retired for the data center.', '为数据中心购买并注销的绿证。'],
              ['The renewable share of the utility supply, if the utility confirms it in writing for the same period.', '电网供电中的可再生部分，须由供电企业就同一周期出具书面证明。'],
              ['Certificates sold to others and energy beyond the site’s own need do not count, so REF never exceeds 1.00.', '已出售给他人的绿证及超出自用的发电量不计入，因此REF最高为1.00。']],
      meas: [['Meter the renewable energy and E_DC in kWh over the same year.', '在同一年度内以kWh计量可再生能源及E_DC。']],
      rep: [['Give the boundary, the value, the end date, who issued the certificates and how much was generated on site.', '写明边界、数值、截止日期、绿证签发机构及现场发电量。']],
      ex: ['REF (2030-12-31) = 0.50', 'REF (2030-12-31) = 0.50'],
      not: [['The annex on national certificate schemes has no entry for Indonesia. Agree the proof for PLN certificates (REC) with your verifier.', '标准附录所列各国绿证机制不含印尼，PLN绿证（REC）的证明方式须与核查机构约定。']],
      here: ['The renewable share in input step 4 sets REF. On-site solar counts first, and PLN certificates cover the rest.', '第4步的可再生能源占比决定REF：先计现场光伏，其余由PLN绿证补足。'] },

    { n: 4, sym: 'ITEE_sv', b: 'p', en: 'IT equipment energy efficiency for servers', zh: '服务器IT设备能效', ed: '2017 + Amd 1:2025', st: null,
      url: ITEH + '565913f0-d790-4718-bc50-99cd34f05cda/iso-iec-30134-4-2017', amd: ITEH + 'f24dcdf1-abc1-46da-968f-9abaa4310709/iso-iec-30134-4-2017-amd-1-2025',
      ask: ['How much computing can the installed servers do per kW?', '已安装服务器每kW可提供多少计算能力？'], f: ['ITEE_sv = Σ SMPE ÷ Σ SMPO', 'ITEE_sv = Σ SMPE ÷ Σ SMPO'], unit: ['score/kW', '分/kW'], ideal: ['higher is better', '越高越好'],
      count: [['SMPE is a server’s best benchmark score. SMPO is its power in kW at that score. Add up all servers in the group.', 'SMPE为服务器的最高基准测试得分，SMPO为该得分下的功率（kW），按服务器组求和。'], ['Use one benchmark for a group and never mix benchmarks. Repeat runs should agree within 5 %.', '同一组服务器采用同一基准测试，不得混用；重复测试偏差不超过5%。']],
      meas: [['Take the scores from the maker’s published results or from your own test.', '得分取自厂家公布结果或自行测试。']],
      rep: [['Name the benchmark with the value, for example ITEEsv(SERT).', '数值须注明基准测试名称，例如ITEEsv(SERT)。']],
      ex: ['ITEEsv(SERT) = benchmark score per kW', 'ITEEsv(SERT) = 每kW得分'],
      not: [['Use it to plan your own server purchases, not to compare sites or to set rules.', '用于规划自身服务器采购，不用于比较数据中心或制定法规。']],
      here: ['Comes from the server purchase. Enter it in step 4 once the servers are chosen.', '来自服务器采购，选定服务器后在第4步输入。'] },

    { n: 5, sym: 'ITEU_sv', b: 'p', en: 'IT equipment utilization for servers', zh: '服务器IT设备利用率', ed: '2017 + Amd 1:2025', st: null,
      url: ITEH + '4f9116b0-5fbb-4e53-b4d7-659c2b7d2434/iso-iec-30134-5-2017', amd: ITEH + '6513c125-dcb6-485b-afa7-8fa9ebb10ada/iso-iec-30134-5-2017-amd-1-2025',
      ask: ['How busy are the servers?', '服务器的平均利用率是多少？'], f: ['ITEU_sv = Σ CUS ÷ N', 'ITEU_sv = Σ CUS ÷ N'], unit: '%', ideal: ['higher is better', '越高越好'],
      count: [['CUS is the average CPU use of one server, N the number of servers switched on. Servers that are off do not count.', 'CUS为单台服务器的平均CPU利用率，N为开机服务器数量；关机的服务器不计入。'], ['Servers that compute mainly on GPUs or other accelerators are outside this part.', '主要由GPU等加速器计算的服务器不在本部分范围内。']],
      meas: [['Read CPU use at intervals from 1 minute to 1 hour and average it over the year. Give the peak too.', '按1分钟至1小时的间隔读取CPU利用率并计算全年平均值，同时给出峰值。']],
      rep: [['Give the yearly average and the peak as percentages.', '以百分数给出年平均值及峰值。']],
      ex: ['ITEUsv (2030-12-31) = 35 %', 'ITEUsv (2030-12-31) = 35%'],
      not: [['Busy servers behind a high PUE can waste less than idle servers behind a low PUE. Read both together.', '利用率高而PUE偏高，仍可能比PUE低但服务器空转更省能，两者须结合判断。']],
      here: ['Measured by the IT operator once the servers run. Enter it in step 4 when it is known.', '由IT运营方在服务器运行后测得，获得数据后在第4步输入。'] },

    { n: 6, sym: 'ERF', b: 'p', en: 'Energy reuse factor', zh: '能源再利用系数', ed: '2021', st: ['Under revision', '修订中'],
      url: ITEH + 'c50a1633-8d00-4480-a5f4-c1729b0e5cf5/iso-iec-30134-6-2021',
      ask: ['How much of the energy is used again outside the site?', '有多少能量在场外被再次利用？'], f: ['ERF = E_reuse ÷ E_DC', 'ERF = E_reuse ÷ E_DC'], unit: '–', ideal: ['rises towards 1.0', '越接近1.0越好'],
      count: [['Heat or other energy that someone outside the data center boundary uses.', '由数据中心边界以外的用户使用的热量或其他能量。'], ['Heat used again inside the boundary is not counted here. It lowers PUE instead.', '边界内的热量再利用不计入ERF，其效果体现为PUE降低。']],
      meas: [['Meter the energy where it crosses the boundary, in kWh, over the same 12 months.', '在边界交接点以kWh计量，周期为同一12个月。']],
      rep: [['Report it beside PUE. Part 2 (clause 5.1) makes this mandatory when electricity is used to export heat.', '与PUE并列报告；若为外送热量而耗电，第2部分（5.1）规定必须报告。']],
      ex: ['PUE₂ (2030-12-31) = 1.38, ERF = 0.06', 'PUE₂ (2030-12-31) = 1.38，ERF = 0.06'],
      not: [['Do not subtract the reused energy from PUE. ERE = (1 − ERF) × PUE is a separate figure from The Green Grid.', '不得从PUE中扣除再利用能量。ERE = (1 − ERF) × PUE是The Green Grid提出的另一项指标。']],
      here: ['Zero by default, because the lowland tropics have little demand for low-grade heat. Nearby industry, drying or desalination can change that.', '默认为零，因为热带低地对低品位热的需求很小。邻近工业、烘干或海水淡化可改变这一情况。'] },

    { n: 7, sym: 'CER', b: 'p', en: 'Cooling efficiency ratio', zh: '制冷效率比', ed: '2023', st: null,
      url: ITEH + 'ae2695c0-cda5-47c8-8a5e-8b581c699095/iso-iec-30134-7-2023',
      ask: ['How much heat is removed for each kWh of cooling electricity?', '制冷系统每耗1 kWh电可带走多少热量？'], f: ['CER = Q_removed ÷ E_cooling', 'CER = Q_removed ÷ E_cooling'], unit: 'kWh/kWh', ideal: ['higher is better', '越高越好'],
      count: [['E_cooling covers the whole chain: chillers, pumps, towers or dry coolers, CDUs and the air units in the halls.', 'E_cooling涵盖整个制冷链：冷机、水泵、冷却塔或干冷器、CDU及机房空调末端。'], ['Cooling driven by heat, such as absorption chillers, is outside this part.', '由热能驱动的制冷（如吸收式冷机）不在本部分范围内。']],
      meas: [['Measure the heat in the cooling fluid, from flow and temperature difference. Data-sheet values are not enough.', '在冷却介质中以流量及温差实测热量，不能仅用设备样本数据。'], ['Cover 12 months. Use the same boundary as for PUE.', '覆盖12个月，边界与PUE一致。']],
      rep: [['Give the boundary, the value, the end date and the cooling conditions.', '写明边界、数值、截止日期及制冷工况。']],
      ex: ['CER (2030-12-31) = 3.6', 'CER (2030-12-31) = 3.6'],
      der: [['CPR', ['Heat ÷ power at one moment (kW/kW). State the time and the conditions', '某一时刻的热量÷功率（kW/kW），须注明时间及工况']], ['CEF', ['1 ÷ CER. pCEF is the share of one sub-system', '1 ÷ CER；pCEF为单一子系统的数值']], ['iCER', ['Interim: a period shorter than 12 months', '阶段性：周期不足12个月']]],
      not: [['A chiller’s COP is not the CER. The CER also includes pumps, towers and fans.', '冷机COP不等于CER，CER还包括水泵、冷却塔及风机。']],
      here: ['Calculated from the cooling technology, the climate and the load. The design-day value is given as CPR.', '根据制冷技术、气候及负载计算，设计日数值以CPR给出。'] },

    { n: 8, sym: 'CUE', b: 'p', en: 'Carbon usage effectiveness', zh: '碳使用效率', ed: '2022', st: null,
      url: ITEH + '083a98a3-5db5-403d-a668-1ba35f9c488c/iso-iec-30134-8-2022',
      ask: ['How much CO₂ does operation cause for each kWh of IT?', '每1 kWh的IT能耗，运行产生多少二氧化碳？'], f: ['CUE = C_DC ÷ E_IT', 'CUE = C_DC ÷ E_IT'], unit: 'kg CO₂e/kWh', ideal: ['falls towards 0', '越接近0越好'],
      count: [['C_DC is the CO₂ from running the site. Construction and equipment manufacture are not included.', 'C_DC为运行阶段的二氧化碳排放，不含建造及设备制造。']],
      cat: [[1, ['Basic', '基本'], ['CO₂ from electricity only: the grid and electricity made on site', '仅计电力产生的CO₂：电网供电及现场发电']], [2, ['Intermediate', '中级'], ['Adds every other energy supply and emission source as CO₂e, such as fuel for generator tests and refrigerant leaks', '另计其他全部供能及排放源（以CO₂e计），如发电机试验用油及冷媒泄漏']], [3, ['Advanced', '高级'], ['Reserved for future use', '预留，暂未规定']]],
      meas: [['Add up at least 12 months, over the same period as E_IT.', '至少累计12个月，周期与E_IT一致。'], ['Take the emission factors as the normative Annex C requires, and name the source.', '排放因子按规范性附录C选取，并注明来源。']],
      rep: [['Give the category as a subscript, the end date and the unit.', '以下标注明类别，并写明截止日期及单位。']],
      ex: ['CUE₁ (2030-12-31) = 1.09 kg CO₂/kWh', 'CUE₁ (2030-12-31) = 1.09 kg CO₂/kWh'],
      der: [['iCUE | pCUE | dCUE', ['Interim, partial and designed values, as for PUE', '阶段性、局部及设计值，含义同PUE']]],
      not: [['A certificate does not change the electricity that reaches the site. This website therefore gives the value with the grid factor and, beside it, the value after certificates.', '绿证并不改变实际供入场地的电力，因此本站同时给出按电网因子计算的数值及计入绿证后的数值。']],
      here: ['Uses the national grid factor of 0.79 unless you change it. The regional factor is shown beside it.', '默认采用全国电网因子0.79，可修改；旁边同时给出区域因子。'] },

    { n: 9, sym: 'WUE', b: 'p', en: 'Water usage effectiveness', zh: '水使用效率', ed: '2022', st: ['Under revision', '修订中'],
      url: ITEH + '3ab1c7b3-2184-4fea-918f-477af63dc940/iso-iec-30134-9-2022',
      ask: ['How much water does operation use for each kWh of IT?', '每1 kWh的IT能耗，运行用水多少？'], f: ['WUE = (I_w − O_w) ÷ E_IT', 'WUE = (I_w − O_w) ÷ E_IT'], unit: 'm³/MWh = L/kWh', ideal: ['falls towards 0', '越接近0越好'],
      count: [['I_w is the water that enters the site in a year. O_w is the water that leaves it for reuse, as far as the category allows.', 'I_w为全年进入数据中心的水量，O_w为按所属类别允许扣除的外送回用水量。']],
      cat: [[1, ['Basic', '基本'], ['All water entering counts as used, rainwater included', '全部进水量计为用水，含雨水']], [2, ['Intermediate', '中级'], ['Deducts metered water passed on for non-industrial reuse outside the site', '扣除经计量、送往场外作非工业回用的水量']],
            [3, ['Advanced', '高级'], ['Adds the water used to generate the electricity and credits rainwater and industrial reuse. Also needs the local water stress level and the land sealed by the site', '另计发电用水，并抵扣雨水及工业回用；还须给出当地水资源压力等级及场地硬化面积']]],
      meas: [['Add up at least 12 months of water and IT energy over the same period.', '水量与IT电量须在同一周期内至少累计12个月。'], ['Category 3 needs the electricity supplier’s water factor (EWIF, m³/MWh). Without it, report category 1 or 2.', '类别3须取得供电企业的发电用水系数（EWIF，m³/MWh）；无该数据时按类别1或2报告。']],
      rep: [['Give the category as a subscript, the end date and the unit.', '以下标注明类别，并写明截止日期及单位。']],
      ex: ['WUE₁ (2030-12-31) = 1.90 m³/MWh', 'WUE₁ (2030-12-31) = 1.90 m³/MWh'],
      der: [['peakWUE', ['Water use in the hour of full design load', '满设计负荷小时的用水量']], ['qWUE', ['One water quality only, such as drinking water', '仅计某一水质，如饮用水']], ['WRF', ['Share of the supplied water passed on for reuse, 0 to 1', '供水中外送回用的比例，0至1']], ['iWUE | pWUE | dWUE', ['Interim, partial and designed values, as for PUE', '阶段性、局部及设计值，含义同PUE']]],
      not: [['Evaporative cooling lowers PUE and raises WUE. Read the two together, above all where water is scarce.', '蒸发冷却会降低PUE但提高WUE，两者须结合判断，缺水地区尤须如此。']],
      here: ['Calculated from the cooling technology and the climate. The share passed on for reuse and the supplier’s water factor are inputs in step 4.', '根据制冷技术及气候计算；回用比例及供电企业的发电用水系数在第4步输入。'] }
  ];

  /* --------------------------------------------- what changed between the two editions of Part 2 */
  var changes = [
    [['Meters', '计量'], ['Watt meters that report energy, or kWh meters', '可报告电量的功率表，或电能表'], ['kWh meters are mandatory for new, modernised and upgraded sites. Logging kW at least every 5 min is allowed at existing sites only, as category 1', '新建、改造及升级数据中心必须装设电能表；仅既有数据中心可按不超过5 min的间隔记录功率，并按类别1报告']],
    [['Choice of category', '类别选择'], ['By PUE value: above 1.50 any category, 1.20–1.50 category 2 or 3, 1.20 and below category 3', '按PUE数值：大于1.50任一类别；1.20–1.50为类别2或3；1.20及以下为类别3'], ['By type of site: existing 1 or better, new and colocation 2 or better, control of power to the socket 3. A PUE of 1.15 or lower needs category 2 or 3', '按数据中心类型：既有为1或更高，新建及托管为2或更高，管理至插座供电的为3；PUE不高于1.15时须为类别2或3']],
    [['Recording', '记录'], ['Twelve months, no reading interval set', '周期12个月，未规定读数间隔'], ['Both energies at least every month, on a rolling 12 months', '两项电量至少每月记录，按滚动12个月计算']],
    [['On-site generation', '现场发电'], ['Metered output should be counted. Fuel for absorption chillers counted at a factor of 0.35', '经计量的发电量宜计入；吸收式冷机用燃料按系数0.35计入'], ['Output must be measured in kWh. Fuel does not need to be measured', '发电量必须以kWh计量，燃料无须计量']],
    [['Exported heat', '外送热量'], ['Not covered', '未涉及'], ['Electricity used to export heat stays in E_DC, and ERF must be reported with PUE', '用于外送热量的电量保留在E_DC内，且ERF须与PUE一并报告']],
    [['Missing data', '数据缺失'], ['–', '–'], ['If a required energy is not measured, the result is a derivative (iPUE, pPUE, mPUE or dPUE) and not a PUE', '必需的能量未计量时，结果只能作为派生指标（iPUE、pPUE、mPUE或dPUE）报告，不得称为PUE']],
    [['Shared buildings', '共用建筑'], ['Subtract the other uses, or report a partial PUE', '扣除其他用途的能耗，或报告局部PUE'], ['mPUE added, with rules for sharing out the common energy', '新增mPUE及公共能耗分摊规则']]
  ];

  /* ------------------------------------------------ rules at a glance: [topic, must / should, rule, part, clause, second source] */
  var rules = [
    ['PUE', 1, ['E_DC and E_IT cover the same 12 months without a gap', 'E_DC与E_IT覆盖同一连续12个月'], 2, '6.1.3'],
    ['PUE', 0, ['Record both every month, on a rolling 12 months', '两项电量每月记录，按滚动12个月计算'], 2, '6.1.3'],
    ['PUE', 1, ['kWh meters to IEC 62052 / 62053, class 2 or better. Class 1 is recommended', '电能表符合IEC 62052/62053，准确度2级或更高，建议1级'], 2, '6.1.4'],
    ['PUE', 1, ['New, modernised and upgraded sites use kWh meters', '新建、改造及升级数据中心采用电能表'], 2, '6.1.4'],
    ['PUE', 1, ['kW logging, at least every 5 min, is for existing sites only and gives category 1', '按不超过5 min间隔记录功率仅限既有数据中心，且只能按类别1报告'], 2, '6.1.4'],
    ['PUE', 1, ['On-site generation counts at its measured output in kWh', '现场发电按实测输出电量计入'], 2, '6.1.2'],
    ['PUE', 1, ['Exported electricity is deducted only if metered in kWh', '外送电量经计量后方可扣除'], 2, '5.1'],
    ['PUE', 1, ['Bought chilled water, hot water and steam: heat meter × supplier’s factor, or 0.4 if unknown', '外购冷冻水、热水及蒸汽：热量表读数×供应商系数，未知时取0.4'], 2, '5.2'],
    ['PUE', 1, ['Colocation, hosting and hyperscale count all shared and support spaces', '托管、主机服务及超大规模须计入全部公共及辅助空间'], 2, '5.2'],
    ['PUE', 1, ['If a required energy is not measured, report a derivative and not a PUE', '必需的能量未计量时，只能报告派生指标'], 2, '5.2'],
    ['PUE', 0, ['Category 2 or better for new, modernised and colocation sites. Category 3 where the site controls power to the socket', '新建、改造及托管数据中心为类别2或更高；管理至插座供电的为类别3'], 2, '8.2.1'],
    ['PUE', 0, ['A PUE of 1.15 or lower is measured at category 2 or 3', 'PUE不高于1.15时按类别2或3计量'], 2, '8.2.1'],
    ['PUE', 1, ['Report the site and boundary, value, category and end date. Round to 0.01 or finer', '报告数据中心及边界、数值、类别及截止日期，至少保留两位小数'], 2, '8.1'],
    ['PUE', 1, ['Never compare data centers by PUE or its variants', '不得以PUE或其派生指标比较数据中心'], 2, '4'],
    ['pPUE', 1, ['Each sub-system has its own kWh meters. Estimates are not accepted', '各子系统单独装设电能表，不接受估算'], 2, '9.3.3'],
    ['REF', 1, ['Only renewable energy whose certificates are retired for the site counts. Maximum 1.00', '仅计入绿证已为本数据中心注销的可再生能源，最高1.00'], 3, '5'],
    ['ITEE_sv', 1, ['One benchmark per server group', '每个服务器组采用同一基准测试'], 4, '–'],
    ['ITEU_sv', 1, ['CPU use read every 1 min to 1 h, averaged over the year', 'CPU利用率按1 min至1 h间隔读取，取全年平均'], 5, '–'],
    ['ERF', 1, ['Meter reused energy where it crosses the boundary, and report ERF beside PUE', '在离开边界处计量再利用能量，ERF与PUE并列报告'], 6, '6', '30134-2, 5.1'],
    ['CER', 1, ['Measure the heat in the cooling fluid. Count all cooling electricity', '在冷却介质中实测热量，并计入全部制冷用电'], 7, '–'],
    ['CUE', 1, ['At least 12 months, same period as E_IT, factors per Annex C', '至少12个月，周期与E_IT一致，因子按附录C'], 8, '6.2.1'],
    ['WUE', 1, ['At least 12 months of water and IT energy over the same period', '水量与IT电量在同一周期内至少12个月'], 9, '6.2.1'],
    ['WUE', 1, ['Category 3 also needs local water stress and land sealed by the site', '类别3还须给出当地水资源压力及场地硬化面积'], 9, '6.2.2']
  ];

  /* ---------------------------------------- what to install for each KPI: [KPI, measuring point, device, equipment ids] */
  var install = [
    ['PUE', ['Utility incomers, generator outputs, solar output, battery storage', '市电进线、发电机输出、光伏输出、储能'], ['kWh meters, class 0.5S', '电能表，0.5S级'], ['MC-02', 'EL-04', 'EL-23']],
    ['PUE₁', ['UPS outputs', 'UPS输出端'], ['kWh meters in or behind the UPS', 'UPS内置或其后的电能表'], ['EL-09']],
    ['PUE₂', ['PDU outputs or busway end feeds', 'PDU输出或母线始端箱'], ['kWh meter per output', '每路输出一块电能表'], ['EL-12', 'EL-13']],
    ['PUE₃', ['Rack PDU inlets or sockets', '机架PDU进线或插座'], ['metered rack PDUs, class 1', '计量型机架PDU，1级'], ['EL-14']],
    ['CER', ['Chilled-water and warm-water loops, all cooling feeders', '冷冻水及温水环路、全部制冷配电回路'], ['heat meters to EN 1434 plus kWh meters', '符合EN 1434的热量表及电能表'], ['ME-23', 'ME-01', 'ME-12']],
    ['WUE', ['Water intake, tower make-up and blowdown, reused water out', '总进水、冷却塔补水及排污、外送回用水'], ['pulse water meters', '脉冲水表'], ['ME-23', 'ME-03', 'ME-19']],
    ['CUE', ['Generator fuel lines, refrigerant log', '发电机燃油管路、冷媒台账'], ['fuel meters, leak detection', '燃油流量计、泄漏检测'], ['EL-06', 'ME-23']],
    ['REF', ['Solar inverter output, certificate register', '光伏逆变器输出、绿证台账'], ['kWh meter, retirement statements', '电能表、绿证注销证明'], ['MC-02']],
    ['ERF', ['Heat export heat exchanger', '外送热量换热站'], ['heat meter at the boundary', '边界处热量表'], ['ME-23', 'ME-05']],
    ['ITEE_sv | ITEU_sv', ['Servers', '服务器'], ['benchmark results, CPU readings', '基准测试结果、CPU利用率读数'], ['IT-07', 'MC-03']]
  ];

  /* ------------------------------------------------ the EU reporting scheme, as a reference only */
  var eu = {
    c: 'Delegated Regulation (EU) 2024/1364', url: 'https://eur-lex.europa.eu/eli/reg_del/2024/1364/2024-05-17/eng',
    en: 'Data centers in the EU with 500 kW or more of installed IT power report their KPIs every year. It is not an Indonesian rule. It matters when a tenant or lender asks for the same figures.',
    zh: '欧盟境内IT装机功率达500 kW及以上的数据中心须每年报告指标。该规定不适用于印尼，但租户或贷款方要求提供同类数据时具有参考价值。',
    rows: [[['Reported ratios', '报告指标'], ['PUE, WUE, ERF and REF, from yearly totals in kWh and m³', 'PUE、WUE、ERF及REF，依据年度总量（kWh、m³）']],
           [['IT energy', 'IT电量'], ['At the UPS output (category 1). Without a UPS, at the PDUs', '在UPS输出端计量（类别1）；无UPS时在PDU处计量']],
           [['Water', '用水'], ['Water entering the site by WUE category 2, or category 1 if that is not possible', '进水量按WUE类别2计量，不具备条件时按类别1']],
           [['Renewable energy', '可再生能源'], ['Certificates, power purchase contracts and on-site generation are given apart', '绿证、购电协议及现场发电分别列出']],
           [['Also reported', '其他报告内容'], ['Waste-heat temperature, intake air set-point, refrigerant types, cooling degree days above 21 °C', '余热温度、进风设定温度、冷媒种类、以21 °C为基准的制冷度日数']],
           [['Records', '记录'], ['Keep the list of measuring points and devices for 10 years', '测点及设备清单保存10年']]]
  };

  /* --------------------------------------------------- related documents of the same committee (SC 39) */
  var related = [
    ['ISO/IEC 22237-1:2021', 'd8e39813-91b3-4ce4-9674-d3dab56cf27e/iso-iec-22237-1-2021', ['Data centre facilities: general concepts, availability and protection classes, granularity levels', '数据中心设施：总则、可用性及防护等级、计量细化等级']],
    ['ISO/IEC 22237-3:2021', 'cd3e32db-4d33-46de-bfa0-009af783596e/iso-iec-22237-3-2021', ['Power distribution, including the three metering levels that PUE categories use', '供配电，含PUE类别所对应的三级计量']],
    ['ISO/IEC 22237-4:2021', '9f4fa8e5-dbb1-49fa-b466-4e8211860429/iso-iec-22237-4-2021', ['Environmental control: temperature, humidity and their monitoring', '环境控制：温湿度及其监测']],
    ['ISO/IEC TS 22237-30:2022', '6b2efe68-393e-46a7-863f-19ce96bb9bff/iso-iec-ts-22237-30-2022', ['Earthquake risk and impact analysis for data centres', '数据中心地震风险与影响分析']],
    ['ISO/IEC TS 22237-31:2026', '59d306fc-218f-4d73-b4b3-983dd0d92aed/iso-iec-ts-22237-31-2026', ['KPIs for resilience, to be read beside the energy KPIs', '韧性关键指标，可与能耗指标配合使用']],
    ['ISO/IEC TS 8236-1:2025', 'fa5c0856-ef68-4c6e-aa49-d3a215308422/iso-iec-ts-8236-1-2025', ['Forecasting of IT equipment, an input to dPUE', 'IT设备预测，作为dPUE的输入']],
    ['ISO/IEC TS 8236-2:2025', 'f083966d-a881-4e5e-8310-f75679c39430/iso-iec-ts-8236-2-2025', ['Forecasting of the facility, an input to dPUE', '设施预测，作为dPUE的输入']],
    ['ISO/IEC TR 23050:2019', 'c63753f7-53c8-477f-9a70-424e0a4e3124/iso-iec-tr-23050-2019', ['Effect of energy storage and exported electricity on the KPIs', '储能及外送电量对指标的影响']],
    ['ISO/IEC TR 30133:2023', '513d6b58-c7d7-4912-92ed-8c2bdab4b22a/iso-iec-tr-30133-2023', ['Practices for resource-efficient data centres', '资源高效型数据中心实践']],
    ['ISO/IEC 21836:2020', 'e6e463e2-3edd-4d6a-9edb-28b3ba16225d/iso-iec-21836-2020', ['Server energy effectiveness metric', '服务器能效指标']],
    ['ISO/IEC 23544:2021', 'aa4d1fa3-e32a-4b57-a477-4b6331af87ef/iso-iec-23544-2021', ['Application platform energy effectiveness (APEE)', '应用平台能效（APEE）']]
  ].map(function (r) { return { c: r[0], url: ITEH + r[1], d: r[2] }; });

  /* ------------------------------------------------- grid emission factors by PLN system, kg CO₂e/kWh
     Bank Indonesia, Panduan Hijau 2026, table 8 (quoting ESDM data of 2019, combined margin). The guide uses the national
     0.79 as the default and the regional factor for large companies and detailed reports. */
  var EF = { nat: 0.79, src: 'https://www.bi.go.id/id/fungsi-utama/stabilitas-sistem-keuangan/Keuangan-Hijau/Documents/Buku_Panduan_Hijau-2026.pdf', diesel: 2.673,
    sys: [['Jawa–Madura–Bali (Jamali)', 0.87, 'JK JB BT JT YO JI BA'], ['Sumatera', 0.94, 'AC SU SB RI JA SS BE LA'], ['Batam–Tanjung Pinang', 0.82, 'KR'], ['Bangka', 0.89, 'BB'], ['Lombok', 1.61, 'NB'], ['Timor', 0.69, 'NT'],
          ['Khatulistiwa', 1.63, 'KB'], ['Barito', 1.31, 'KT KS'], ['Mahakam', 1.14, 'KI'], ['Tarakan', 0.48, 'KU'], ['Sulutgo', 0.78, 'SA GO'], ['Palapas–Palu', 0.54, 'ST'], ['Sulselbar', 0.95, 'SR SN'], ['Kendari', 1.02, 'SG'],
          ['Ambon', 0.66, 'MA'], ['Ternate–Tidore', 0.48, 'MU'], ['Jayapura', 0.51, 'PA'], ['Manokwari', 0.56, 'PB'], ['Sorong', 0.56, 'PD'], ['Nabire', 0.52, 'PT'], ['Merauke', 0.55, 'PS']] };
  function regionEF(prov) { var r = EF.sys.filter(function (s) { return (' ' + s[2] + ' ').indexOf(' ' + prov + ' ') >= 0; })[0]; return r ? { sys: r[0], ef: r[1] } : null; }

  /* ----------------------------------------------------- standards list (appended: reports print the first entries) */
  var S = { 1: ['Rules every KPI follows: boundary, formula, measuring points, period and report. Sets no limits.', '各项指标的共同规则：边界、公式、测点、周期及报告。不规定限值。'],
    2: ['PUE = total energy ÷ IT energy over 12 months, in three measuring categories, with iPUE, pPUE, mPUE and dPUE. kWh meters are mandatory for new sites.', 'PUE=总能耗÷IT能耗，周期12个月，分三个计量类别，并规定iPUE、pPUE、mPUE及dPUE。新建数据中心必须装设电能表。'],
    3: ['REF = renewable energy with retired certificates ÷ total energy. Maximum 1.00.', 'REF=绿证已注销的可再生能源÷总能耗，最高1.00。'],
    4: ['ITEEsv = benchmark score of the servers ÷ their power in kW.', 'ITEEsv=服务器基准测试得分÷对应功率（kW）。'],
    5: ['ITEUsv = average CPU use of the running servers over a year.', 'ITEUsv=运行中服务器的全年平均CPU利用率。'],
    6: ['ERF = energy reused outside the site ÷ total energy. Reported beside PUE.', 'ERF=场外再利用能量÷总能耗，与PUE并列报告。'],
    7: ['CER = heat removed ÷ electricity used for cooling over 12 months. CPR is the value at one moment.', 'CER=12个月内带走的热量÷制冷用电量；CPR为某一时刻的数值。'],
    8: ['CUE = CO₂ from operation ÷ IT energy. Category 1 counts electricity, category 2 all sources.', 'CUE=运行二氧化碳排放÷IT能耗；类别1仅计电力，类别2计全部排放源。'],
    9: ['WUE = water used ÷ IT energy (m³/MWh = L/kWh), in three categories.', 'WUE=用水量÷IT能耗（m³/MWh = L/kWh），分三个类别。'] };
  parts.forEach(function (p) {
    D.standards.push({ c: 'ISO/IEC 30134-' + p.n + ':' + p.ed.replace(' (2nd edition)', ''), r: 'INT', a: 'ENERGY', kpi: true, en: S[p.n][0] + (p.st && p.n !== 2 ? ' ' + p.st[0] + '.' : (p.n === 2 ? ' Replaces the 2016 edition.' : '')), zh: S[p.n][1] + (p.st && p.n !== 2 ? p.st[1] + '。' : (p.n === 2 ? '取代2016年版。' : '')), url: p.url, src: 'iTeh Standards' });
  });
  related.forEach(function (r) { D.standards.push({ c: r.c, r: 'INT', a: /22237/.test(r.c) ? 'DESIGN' : 'ENERGY', kpi: true, en: r.d[0] + '.', zh: r.d[1] + '。', url: r.url, src: 'iTeh Standards' }); });
  [['IEC 62052 / IEC 62053 series', 'ELEC', 'Electricity meters: general requirements and accuracy classes. Class 2 is the minimum for PUE.', '电能表：通用要求及准确度等级。PUE计量至少为2级。'],
   ['EN 1434 series', 'MECH', 'Heat meters. Used for bought chilled water, for CER and for exported heat.', '热量表。用于外购冷冻水、CER及外送热量的计量。'],
   ['ISO 4064 / OIML R 49', 'MECH', 'Water meters for cold drinking water and hot water. Used for WUE.', '饮用冷水及热水水表，用于WUE计量。']]
    .forEach(function (r) { D.standards.push({ c: r[0], r: 'INT', a: r[1], kpi: true, en: r[2], zh: r[3] }); });

  /* --------------------------------------------------------------------------- glossary */
  var gl = [
    ['CER', '制冷效率比', 'Cooling Efficiency Ratio (ISO/IEC 30134-7) = heat removed ÷ electricity used for cooling, over a year.', '制冷效率比（ISO/IEC 30134-7）=全年带走的热量÷制冷用电量。'],
    ['CPR', '制冷性能比', 'Cooling Performance Ratio = heat load ÷ cooling power at one moment (kW/kW).', '某一时刻的热负荷÷制冷功率（kW/kW）。'],
    ['CUE', '碳使用效率', 'Carbon Usage Effectiveness (ISO/IEC 30134-8) = CO₂ from operation ÷ IT energy, kg per kWh.', '碳使用效率（ISO/IEC 30134-8）=运行二氧化碳排放÷IT能耗，kg/kWh。'],
    ['Data center boundary', '数据中心边界', 'The line, in space and function, that decides what a KPI counts. It is reported with every value.', '决定指标统计范围的空间与功能界线，须随数值一并报告。'],
    ['DCiE', '数据中心基础设施效率', 'Data Center Infrastructure Efficiency = 1 ÷ PUE, as a percentage.', '数据中心基础设施效率=1÷PUE，以百分数表示。'],
    ['E_DC', '数据中心总能耗', 'Total data center energy over 12 months, measured at the boundary and at on-site generation.', '数据中心12个月总能耗，在边界及现场发电处计量。'],
    ['E_IT', 'IT设备能耗', 'Energy used by the IT equipment over 12 months, measured at the point the category sets.', 'IT设备12个月能耗，在相应类别规定的位置计量。'],
    ['Emission factor', '排放因子', 'CO₂ released for each kWh of electricity or litre of fuel.', '每kWh电量或每升燃料对应的二氧化碳排放量。'],
    ['ERE', '能源再利用效率', 'Energy Reuse Effectiveness = (1 − ERF) × PUE. A figure of The Green Grid.', '能源再利用效率=(1 − ERF) × PUE，由The Green Grid提出。'],
    ['ERF', '能源再利用系数', 'Energy Reuse Factor (ISO/IEC 30134-6) = energy reused outside the site ÷ total energy.', '能源再利用系数（ISO/IEC 30134-6）=场外再利用能量÷总能耗。'],
    ['EWIF', '发电用水系数', 'Energy Water Intensity Factor: water used to generate one MWh of electricity (m³/MWh).', '每发1 MWh电所用的水量（m³/MWh）。'],
    ['iPUE | pPUE | dPUE | mPUE', '阶段性/局部/设计/混合用途PUE', 'PUE variants: interim (under 12 months), partial (one sub-system), designed (predicted) and mixed use (shared building).', 'PUE派生指标：阶段性（不足12个月）、局部（单一子系统）、设计（预测值）及混合用途（共用建筑）。'],
    ['ITEEsv', '服务器IT设备能效', 'IT Equipment Energy Efficiency for servers (ISO/IEC 30134-4) = benchmark score ÷ power in kW.', '服务器IT设备能效（ISO/IEC 30134-4）=基准测试得分÷功率（kW）。'],
    ['ITEUsv', '服务器IT设备利用率', 'IT Equipment Utilization for servers (ISO/IEC 30134-5) = average CPU use over a year.', '服务器IT设备利用率（ISO/IEC 30134-5）=全年平均CPU利用率。'],
    ['KPI', '关键性能指标', 'Key Performance Indicator. For data centers the ISO/IEC 30134 series defines them.', '关键性能指标；数据中心的指标由ISO/IEC 30134系列规定。'],
    ['PUE', '电能使用效率', 'Power Usage Effectiveness (ISO/IEC 30134-2:2026) = total energy ÷ IT energy over 12 months. The ideal is 1.0.', '电能使用效率（ISO/IEC 30134-2:2026）=12个月总能耗÷IT能耗，理想值为1.0。'],
    ['PUE category', 'PUE类别', 'Where the IT energy is measured: 1 at the UPS output, 2 at the PDU or busway output, 3 at the IT equipment.', 'IT能耗的计量位置：1为UPS输出端，2为PDU或母线输出端，3为IT设备输入端。'],
    ['REC', '可再生能源证书（绿证）', 'Renewable Energy Certificate: proof that one MWh came from a renewable source. It counts in REF once retired.', '证明1 MWh电量来自可再生能源的凭证，注销后方可计入REF。'],
    ['REF', '可再生能源系数', 'Renewable Energy Factor (ISO/IEC 30134-3) = renewable energy with retired certificates ÷ total energy.', '可再生能源系数（ISO/IEC 30134-3）=绿证已注销的可再生能源÷总能耗。'],
    ['WRF', '水回用系数', 'Water Reuse Factor = water passed on for reuse ÷ water supplied, 0 to 1.', '水回用系数=外送回用水量÷供水量，0至1。'],
    ['WUE', '水使用效率', 'Water Usage Effectiveness (ISO/IEC 30134-9) = water used ÷ IT energy, m³ per MWh or litres per kWh.', '水使用效率（ISO/IEC 30134-9）=用水量÷IT能耗，m³/MWh或L/kWh。']
  ];
  gl.forEach(function (t) { var i = -1; D.glossary.forEach(function (x, k) { if (x[0] === t[0]) i = k; }); if (i >= 0) D.glossary[i] = t; else D.glossary.push(t); });
  D.glossary.sort(function (a, b) { var x = a[0].toLowerCase(), y = b[0].toLowerCase(); return x < y ? -1 : (x > y ? 1 : 0); });

  /* ------------------------------------------- KPI rows in the guarantee tables (TPG) of the equipment that is measured */
  var BID = 'By Bidder / 投标人填写', G = { g: ['KPI metering (ISO/IEC 30134)', '指标计量（ISO/IEC 30134）'] };
  var CHILL = [['Heat meter on the chilled-water side', '冷冻水侧热量表', 'class', '2 (EN 1434)'], ['kWh meter of the unit', '机组电能表', 'class', '0.5S (IEC 62053-22)'], ['Refrigerant charge', '冷媒充注量', 'kg', BID], ['Refrigerant loss per year', '冷媒年泄漏率', '%', '≤ 2']];
  var FAN = [['Fan energy reading per unit', '单台风机电量读数', 'kWh', 'fan controller or meter, on the BMS']];
  var tpg = {
    'EL-04': [['kWh meter at the generator output', '发电机输出端电能表', 'class', '0.5S (IEC 62053-22)'], ['Fuel and energy logged for every run', '每次运行记录油耗及电量', '-', 'Required / 需要']],
    'EL-06': [['Fuel meters, supply and return', '供油及回油流量计', '%', '± 1']],
    'EL-09': [['Output energy meter (PUE category 1 point)', '输出电能计量（PUE类别1测点）', 'class', '1 or better (IEC 62053-21)'], ['Energy reading on the network', '电量读数联网', '-', 'kWh over Modbus TCP or SNMPv3']],
    'EL-12': [['Output energy meter after the transformer (PUE category 2 point)', '变压器后输出电能计量（PUE类别2测点）', 'class', '1 or better (IEC 62053-21)']],
    'EL-13': [['Energy meter at the end feed (PUE category 2 point)', '始端箱电能表（PUE类别2测点）', 'class', '1 or better (IEC 62053-21)']],
    'EL-14': [['Inlet energy meter (PUE category 3 point)', '进线电能计量（PUE类别3测点）', 'class', '1 (IEC 62053-21)'], ['Energy reading interval', '电量读数间隔', 'min', '≤ 15']],
    'EL-23': [['kWh meters for charge and discharge', '充电与放电分别计量的电能表', 'class', '0.5S (IEC 62053-22)']],
    'ME-01': CHILL, 'ME-02': CHILL, 'ME-21': CHILL,
    'ME-03': [['Make-up and blowdown water meters', '补水及排污水表', 'class', '2 (ISO 4064)'], ['Fan energy reading', '风机电量读数', 'kWh', 'VFD or meter, on the BMS']],
    'ME-05': [['Heat meter at the boundary if heat is sold (ERF)', '外售热量时边界处热量表（ERF）', 'class', '2 (EN 1434)']],
    'ME-07': FAN, 'ME-08': FAN,
    'ME-09': [['kWh meter of the unit', '机组电能表', 'class', '1 or better (IEC 62053-21)'], ['Refrigerant charge', '冷媒充注量', 'kg', BID], ['Refrigerant loss per year', '冷媒年泄漏率', '%', '≤ 5']],
    'ME-12': [['Heat meter on the warm-water loop', '温水环路热量表', 'class', '2 (EN 1434)'], ['Pump energy reading (counts as cooling, not as IT)', '水泵电量读数（计入制冷而非IT）', 'kWh', 'on the BMS']],
    'ME-14': [['Water meter of the unit', '机组水表', 'class', '2 (ISO 4064)']],
    'ME-19': [['Meters at the site intake and at the reuse outlet', '总进水及回用外送水表', 'class', '2 (ISO 4064)']],
    'IT-07': [['SERT score per kW (ITEEsv)', 'SERT得分/kW（ITEEsv）', 'score/kW', BID], ['CPU use readable by the DCIM (ITEUsv)', 'DCIM可读取CPU利用率（ITEUsv）', '-', 'Redfish or operating-system agent']]
  };
  var STDS = { 'EL-04': '2:2026', 'EL-06': '8', 'EL-09': '2:2026', 'EL-12': '2:2026', 'EL-13': '2:2026', 'EL-14': '2:2026', 'EL-23': '2:2026', 'ME-01': '7', 'ME-02': '7', 'ME-21': '7', 'ME-03': '9', 'ME-05': '6', 'ME-07': '7', 'ME-08': '7', 'ME-09': '7', 'ME-12': '7', 'ME-14': '9', 'ME-19': '9', 'IT-07': '4' };
  D.equipment.forEach(function (e) {
    if (tpg[e.id]) { e.tpg.push(G); tpg[e.id].forEach(function (r) { e.tpg.push(r); }); e.std.push('ISO/IEC 30134-' + STDS[e.id]); }
    if (e.id === 'ME-23') { var i = e.std.indexOf('ISO/IEC 30134-2'); if (i >= 0) e.std.splice(i, 1, 'ISO/IEC 30134-7', 'ISO/IEC 30134-9'); }
  });

  g.DCISO = { parts: parts, changes: changes, rules: rules, install: install, eu: eu, related: related, EF: EF, regionEF: regionEF };
})(window);
