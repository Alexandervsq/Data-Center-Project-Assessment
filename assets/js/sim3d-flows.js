/* Display filters for the campus. The selected layers never change a load,
   energise a standby source or trigger a suppression discharge. */
(function(g){
  'use strict';
  // Equipment that stays bright while its process is chosen; the rest of the plant is dimmed (site v4.3).
  var KINDS={power:'sub cable mvsg tx lv gen fuel ldb bess ups batt busway pdu earth',water:'chiller pump cwp tower tes pipes makeup wtreat phe crah',
    liquid:'cdu manifold tcs dry gpurack leak rackopen',air:'crah aisle rack gpurack hallfloor rackopen',heat:'crah aisle rack gpurack rackopen tower dry chiller',refrigerant:'chiller crah',
    network:'mmr fibre mda rack gpurack',fire:'fire agent vesda sprk fap hydrant',control:'noc access cctv gate fence mantrap fap'};
  var layers=[
    ['power','Electricity','电力','#f4ad34','pln mvring txlv solar lvups bess bus upsbat gen fuel exhaust',
     'grid intakeMV cableBay terminal linegear termination breaker meter gisHall gis diameter drive interbus gis150 primary windings mv tx ups ports','Utility → transformers → UPS → racks. Generator on standby.','市电 → 变压器 → UPS → 机柜。发电机待机。'],
    ['water','Circulating water','循环水','#23bbf1','chw cw tes phe recovery mkp',
     'chiller pumps coil reject','Blue supply • coral return • heat leaves through the condenser.','蓝色供水，橙红色回水。热量由冷凝器排出。'],
    ['liquid','Rack coolant','机柜冷却液','#00d8c0','fw tcs rdhx',
     'drybank waterPump exchange distribution manifold','Facility water and rack coolant exchange heat across the CDU plates.','设施水和机柜冷却液经CDU板片换热，两个回路相互隔离。'],
    ['air','Cold air','冷风送风','#73c8ff','air',
     'supply aisle hall','Blue waves follow supply air into the servers. Arrows show direction only.','蓝色波纹表示送风进入服务器。箭头仅示意方向。'],
    ['heat','Hot air & heat','热风与散热','#f5876b','returnAir plume warm',
     'hotAisle airReturn coil reject','Orange waves follow server exhaust back to the coil. Outdoor air carries heat away separately.','橙色波纹表示服务器热风回到盘管。室外空气独立带走热量。'],
    ['refrigerant','Refrigerant','制冷剂','#65b692','refr',
     'chiller reject coil','Evaporator → compressor → condenser → expansion device → evaporator.','蒸发器 → 压缩机 → 冷凝器 → 节流元件 → 蒸发器。'],
    ['network','Fibre & MMR','光纤与互联室','#ac80ff','fibre fibre2',
     'mmr switch hall','Wired connection • violet inbound, pink outbound.','有线连接，紫色入站，粉色出站。'],
    ['fire','Fire protection','消防','#fd536f','vesda alarm mcp notice smoke agent spray fireW yardWater hoseWater release valveTrip supervise sense gasTrip agentEvent',
     'heads sample callPoint fireRoom pump yardHydrant valve','Air sampling operates continuously. Suppression is on standby during normal operation.','持续采样，正常运行时灭火系统待机。'],
    ['control','Controls & access','监控与门禁','#88cf65','sec mon',
     'gate control relay noc','Access events and equipment readings go to the indoor control room.','门禁事件和设备读数传送至室内监控中心。']
  ].map(function(a){return {id:a[0],label:a.slice(1,3),color:a[3],groups:a[4].split(' '),route:a[5].split(' '),hint:a.slice(6),kinds:(KINDS[a[0]]||'').split(' ')};});
  var byName={},byId={};
  layers.forEach(function(l){byId[l.id]=l;l.groups.forEach(function(n){byName[n]=l.id;});});
  function create(){
    var active=null, present=[], all={}, mapping={};
    function set(keys){
      active=keys===null?null:keys.filter(function(k,i){return byId[k]&&keys.indexOf(k)===i;});
      if(active && active.length===layers.length)active=null;
      mapping={};layers.forEach(function(l){mapping[l.id]=active===null||active.indexOf(l.id)>=0;});
    }
    function available(scene){
      all={};scene.paths.concat(scene.emit).forEach(function(p){all[byName[scene.groups[p.gr].name]]=true;});
      present=layers.filter(function(l){return all[l.id];});
      if(active && active.length && !active.some(function(k){return all[k];}))set(null);
    }
    set(null);
    return {
      set:set,available:available,
      list:function(){return present;},
      selected:function(){return present.filter(function(l){return mapping[l.id];}).map(function(l){return l.id;});},
      allows:function(name){return !!mapping[byName[name]];},
      filtered:function(){return active!==null;},
      toggle:function(key){
        var next=present.filter(function(l){return mapping[l.id]!== (l.id===key);}).map(function(l){return l.id;});
        set(next.length===present.length?null:next);
      }
    };
  }
  g.DCFlowLayers={layers:layers,byName:byName,byId:byId,create:create};
})(window);
