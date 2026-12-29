// From the website root, run node tests/scene.cjs. No DOM, GPU or live projects needed.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.window=global;
for(const [,path] of fs.readFileSync('index.html','utf8').matchAll(/<script src="(assets\/(?:data\/(?:eq-|kb-)|js\/(?:engine|propose|layout|sim3d-))[^?]+)\?/g)){
  vm.runInThisContext(fs.readFileSync(path,'utf8'),{filename:path});
}
function check(r){
  const ctx=DCPropose.resolve(JSON.parse(JSON.stringify(r.input)));
  const plan=DCLayout.designPlan(ctx),s=DC3DSite.build(ctx,plan);
  const fanFloors=new Set();
  for(const buf of Object.values(s.ch)){
    const stride=buf.s/4;
    for(let i=0;i<buf.n*stride;i+=stride){
      if(!Number.isFinite(buf.f[i]+buf.f[i+1]+buf.f[i+2]))throw Error(r.id+' invalid position in '+buf.type);
      // Catch interchanged height and depth, even when the misplaced vertices are off-screen.
      if(buf.L==='int' && (buf.type==='main'||buf.type==='fan')){
        const attr=i*4+(buf.type==='main'?36:24);
        if(buf.u8[attr]===DC3DGeo.KI.crah){
          const f=buf.u8[attr+1],base=f*plan.H;
          assert.ok(buf.f[i+1]>=base-.06&&buf.f[i+1]<=base+plan.H,r.id+' cooling equipment outside level '+f);
          if(buf.type==='fan'&&buf.u8[attr+2]===1)fanFloors.add(f);
        }
      }
    }
  }
  if(r.id==='A07')assert.equal(fanFloors.size,plan.n);
  assert.ok(DC3DGeo.KIND.length<=DC3DGL.NK);
  assert.ok(DC3DRack.info.u<=DC3DRack.info.uMax);
  assert.equal(s.cabinets.length,ctx.R.cap.racks);
  assert.equal(s.cabinets.filter(q=>q.hd).length,ctx.R.cap.hdR);
  assert.ok(s.cabinets.every(q=>q.index>=0&&q.mod>=0&&q.mod<plan.b&&q.f>=0&&q.f<plan.n));
  assert.ok(s.meta.roomList.every(q=>q.box[3]>q.box[0] && q.box[5]>q.box[2] && q.f<plan.n));
  const groups=s.groups.map(g=>g.name);
  console.log(r.id,plan.b+'×'+plan.n,plan.G.cool.tech,plan.G.air,ctx.p.hdPlat,s.nv,s.paths.length,s.meta.stops.length);
  assert.equal((s.n.rack||0)+(s.n.gpurack||0),ctx.R.cap.racks);
  assert.ok(s.meta.stops.every(x=>x.t.every(Number.isFinite)));
  assert.equal(s.meta.stops.filter(x=>x.id==='floor').length,plan.b*plan.n);
  const room=s.meta.stops.find(x=>x.id==='noc');
  assert.ok(room && room.f===0 && room.t[1]+room.d*Math.sin(room.pit)<3.87);
  assert.ok(Object.values(s.ch).some(x=>x.L==='nocLid' && x.n>0));
  // The fire control room is enclosed, ground level and independent of the NOC.
  const fire=s.fire, alarm=s.meta.stops.find(q=>q.id==='fireRoom');
  assert.ok(fire && fire.facp && alarm);
  assert.ok(fire.room[0]>room.t[0] && fire.facp[2]>room.t[2]);
  assert.ok(alarm.t[2]+alarm.d*Math.cos(alarm.pit)<fire.room[5]);
  assert.equal(Object.keys(fire.levels).length,plan.b*plan.n);
  assert.equal(fire.buildings,plan.b);
  assert.equal(fire.storeys,plan.n);
  assert.ok(s.meta.stops.some(q=>q.id==='zoneMap'&&q.mod===-1));
  assert.deepEqual(fire.ring[0],fire.ring.at(-1));
  assert.ok(fire.hydrants.length===s.n.hydrant && fire.hydrants.length>0);
  assert.ok(fire.hydrants.some(pt=>pt===fire.yard[1]));
  const pumpCam=s.meta.stops.find(q=>q.id==='pump');
  assert.ok(pumpCam.t[2]+pumpCam.d*Math.cos(pumpCam.pit)<fire.pump[0][2]+2.76);
  for(const [num,z] of Object.entries(fire.levels)){
    const hasGas=!!(ctx.R.fs.gasZones && z.head);
    const options=DC3DFire.options(z), active=mode=>DC3DFire.describe(mode,z).groups;
    const pick=n=>s.paths.filter(q=>q.L==='fireZone'+num && groups[q.gr]===n);
    assert.ok(z.calls.length>=2 && z.callWire[0]===z.calls[0]);
    assert.deepEqual(pick('mcp')[0].pts.at(-1),pick('alarm')[0].pts[0]);
    assert.deepEqual(pick('alarm')[0].pts.at(-1),fire.facp);
    assert.deepEqual(pick('hoseWater').at(-1).pts.at(-1),z.hose.at(-1));
    assert.deepEqual(active('normal'),['vesda']);
    assert.ok(z.footprint.every(Number.isFinite));
    for(const mode of options){
      const panel=DC3DFire.status(mode,z);
      assert.equal(panel.zone,'B'+(z.b+1)+' F'+(z.f+1));
      assert.equal(panel.pump,['trip','hose','hydrant'].includes(mode));
      assert.equal(panel.outside,mode==='hydrant');
      assert.equal(panel.warning,['manual','trip','warn','gas'].includes(mode));
      assert.equal(panel.valve,mode==='trip');
      assert.equal(panel.delay,mode==='warn');
      assert.equal(panel.agent,mode==='gas');
      assert.equal(panel.gasFitted,hasGas);
    }
    if(!hasGas)assert.equal(DC3DFire.status('gas',z).mode,'normal');
    for(const id of ['manual','low','alert','warn']){
      assert.ok(!active(id).some(n=>['spray','fireW','agent','gasTrip','hoseWater','yardWater'].includes(n)));
    }
    for(const id of ['alert','manual','low','trip','hose','hydrant'])assert.ok(!active(id).includes('agentEvent'));
    assert.equal(active('warn').includes('agentEvent'),hasGas);
    assert.equal(active('gas').includes('agentEvent'),hasGas);
    if(hasGas)assert.deepEqual(pick('agentEvent')[0].pts.at(-1),pick('alarm')[0].pts[0]);
    assert.equal(options.includes('gas'),hasGas);
    assert.equal(options.includes('warn'),hasGas);
    assert.equal(options.includes('trip'),!!z.head);
    assert.equal(pick('agent').length>0,hasGas);
    assert.equal(pick('fireW').length>0,!!z.head);
    assert.ok(pick('notice').length>=2);
    if(z.head){
      const flow=pick('fireW');
      assert.equal(flow.length,3);
      for(let j=1;j<flow.length;j++)assert.deepEqual(flow[j-1].pts.at(-1),flow[j].pts[0]);
      assert.deepEqual(flow.at(-1).pts.at(-1),z.head);
      assert.deepEqual(s.emit.find(e=>e.L==='fireZone'+num&&e.type==='spray').heads,[z.head]);
      assert.ok(z.halls[0].branches[0].sprinklers.includes(z.head));
      assert.ok(active('trip').includes('spray')&&!active('trip').includes('agent'));
      for(const hall of z.halls)for(const row of hall.branches)assert.deepEqual(row.air.at(-1),hall.detector);
    }
    if(hasGas){
      assert.deepEqual(pick('agent')[0].pts[0],z.agent.cylinders);
      assert.deepEqual(pick('agent')[0].pts.at(-1),z.agent.outlet);
      assert.ok(active('gas').includes('agent')&&!active('gas').includes('spray'));
      assert.ok(active('warn').includes('notice'));
    }else assert.ok(!active('gas').includes('agent'));
  }
  assert.ok(!s.emit.some(e=>groups[e.gr]==='agent' && e.type==='cloud'));
  for(const id of ['fireW','yardWater','hoseWater','smoke','alarm','notice','spray','agent','gasTrip','valveTrip'])
    if(s.gid[id]!=null)assert.equal(s.groups[s.gid[id]].idle,false);
  assert.equal(s.actors.filter(x=>x.L==='site' && x.type==='operator').length,3);
  assert.equal(s.actors.filter(x=>x.type==='inspector').length,s.meta.stops.filter(x=>x.id==='inspection').length);
  assert.ok(s.paths.every(p=>p.pts.every(q=>q.length===3 && q.every(Number.isFinite))));
  assert.ok(s.paths.every(p=>p.gr<DC3DGL.NG));
  for(const stop of s.meta.stops.filter(s=>s.id==='hall')){
    const groupsHere=s.paths.filter(p=>p.mod===stop.mod && p.f===stop.f).map(p=>groups[p.gr]);
    for(const key of ['fibre','fibre2','fireW','vesda','bus'])assert.ok(groupsHere.includes(key),r.id+' B'+stop.mod+' L'+stop.f+' missing '+key);
    assert.ok(s.emit.some(e=>e.mod===stop.mod && e.f===stop.f && groups[e.gr]==='air'));
  }
  // Air arrows follow continuous, correctly oriented routes in every hall.
  const cold=s.emit.filter(e=>groups[e.gr]==='air'&&e.method);
  const warm=s.emit.filter(e=>groups[e.gr]==='returnAir'&&e.method);
  assert.equal(cold.length,plan.G.halls);assert.equal(warm.length,cold.length);
  for(const [i,src] of cold.entries()){
    const dst=warm[i];
    assert.equal(src.type,'wind');assert.equal(dst.type,'wind');
    assert.equal(src.mod,dst.mod);assert.equal(src.f,dst.f);
    assert.equal(src.paths.length,dst.paths.length);assert.ok(src.paths.length);
    for(const [n,p] of src.paths.entries()){
      const z=dst.paths[n];
      assert.deepEqual(p.pts.at(-1),z.pts[0],r.id+' air path discontinuity');
      for(const pt of p.pts.concat(z.pts)){
        assert.ok(pt.every(Number.isFinite));
        assert.ok(pt[1]>=src.f*plan.H-.2 && pt[1]<(src.f+1)*plan.H,r.id+' misplaced air');
      }
      const sign=p.side?-1:1;
      assert.ok((p.pts.at(-1)[0]-p.face)*sign>0 && (p.face-p.pts.at(-2)[0])*sign>0);
      assert.ok((z.pts[1][0]-p.face)*sign>plan.G.rd);
      if(src.method==='wall'&&p.unit){
        assert.ok(p.pts[0][2]>p.unit[2]&&z.pts.at(-1)[2]<p.unit[2]-1);
      }
    }
  }
  assert.ok(s.emit.every(e=>groups[e.gr]!=='warm'||e.type==='wind'));
  for(const hall of s.meta.stops.filter(v=>v.id==='hall')){
    for(const id of ['supply','aisle','hotAisle','airReturn']){
      const point=s.meta.stops.find(v=>v.id===id&&v.mod===hall.mod&&v.f===hall.f);
      assert.ok(point && point.t[1]+point.d*Math.sin(point.pit)<(hall.f+1)*plan.H-.25,r.id+' air camera '+id);
    }
  }
  assert.equal(s.paths.filter(p=>groups[p.gr]==='fibre').length,s.paths.filter(p=>groups[p.gr]==='fibre2').length);
  assert.ok(s.paths.every(p=>p.L!=='section'));
  const exhibit=s.paths.map(p=>groups[p.gr]), filter=DCFlowLayers.create();
  filter.available(s);
  for(const key of groups)assert.ok(DCFlowLayers.byName[key],key+' missing from layer controls');
  for(const layer of filter.list()){
    filter.set([layer.id]);
    assert.deepEqual(filter.selected(),[layer.id]);
    for(const key of groups)assert.equal(filter.allows(key),layer.groups.includes(key));
  }
  filter.set([]); assert.ok(groups.every(key=>!filter.allows(key)));
  filter.toggle('power');filter.toggle('air');assert.deepEqual(filter.selected(),['power','air']);
  filter.set(null);assert.ok(groups.every(key=>filter.allows(key)));
  for(const a of s.actors.filter(a=>/^(worker|inspector|operator|person)$/.test(a.type)))
    assert.ok(Math.max(...a.col)-Math.min(...a.col)>61,'uniform needs colour');
  assert.ok(s.picks.every(p=>p.b.every(Number.isFinite) && p.k!=null && p.m!=null));
  for(const key of ['pln','txlv','lvups','bus','gen','fuel','fibre','fibre2','mon','fireW','alarm','vesda'])assert.ok(exhibit.includes(key),key);
  assert.equal(exhibit.includes('cw'),plan.G.air==='WCCH');
  assert.equal(exhibit.includes('chw'),['WCCH','ACCH'].includes(plan.G.air));
  assert.equal(exhibit.includes('tcs'),plan.G.liq);
  assert.equal(exhibit.includes('fw'),plan.G.liq);
  if(r.id==='A05')assert.ok(exhibit.includes('rdhx')&&!exhibit.includes('tcs'));
  assert.ok(!s.paths.some(p=>['air','returnAir'].includes(groups[p.gr])),r.id+' air should not look like piping');
  assert.ok(filter.list().some(l=>l.id==='heat'));
  for(const face of ['w','e']){
    const slot=s.cabinets.find(q=>q.hd&&q.face===face)||s.cabinets.find(q=>q.face===face);
    if(!slot)continue;
    const rack=DC3DRack.select(s,slot),model=rack.model;
    for(const key of rack.buffers){
      const b=s.ch[key];
      for(let i=0;i<b.n;i++){
        const v=i*b.s/4;
        assert.ok(Number.isFinite(b.f[v]+b.f[v+1]+b.f[v+2]));
      }
    }
    assert.ok(model.paths.every(p=>p.pts.every(q=>q.length===3&&q.every(Number.isFinite))));
    assert.ok(model.circuits.bus&&model.circuits.fibre&&model.circuits.fibre2);
    if(model.gb&&rack.tray)assert.deepEqual(model.counts,{cpu:2,gpu:4,cooled:6});
    if(model.tech==='RDHX')assert.ok(model.circuits.rdhx&&!model.circuits.tcs);
    if(model.tech==='DLC'&&rack.tray)assert.ok(model.circuits.tcs&&model.marks.channels);
    if(model.tech==='AIR')assert.equal(model.counts.cooled,0);
    if(rack.tray)assert.ok(model.marks.cpu.p[0]*(rack.side)<(rack.tray[0]-.1*rack.side)*rack.side);
  }
  assert.ok(s.emit.filter(e=>e.type==='plume').every(e=>e.n>0));
  if(r.id==='A07'){
    for(const q of s.meta.stops.filter(q=>q.id==='hall')){
      assert.ok(s.cabinets.some(c=>c.mod===q.mod&&c.f===q.f&&c.hd));
      for(const nm of ['tcs','fw'])assert.ok(s.paths.some(p=>groups[p.gr]===nm&&p.mod===q.mod&&(p.f===q.f||p.L==='span')));
    }
  }
  assert.equal(s.cabinets.filter(c=>c.hd).length,plan.G.hdR);
  if(plan.G.liq&&plan.G.hdR)assert.equal(s.n.cdu,plan.G.cduT);
  if(r.id==='A12'){
    assert.equal(ctx.R.fs.gasZones,0);
    assert.equal(ctx.p.fuelH,48);assert.equal(ctx.R.cap.itMW,22);assert.equal(plan.G.air,'WCCH');
  }
}
for(const path of fs.readFileSync('index.html','utf8').matchAll(/<script src="(assets\/[^?]+\.js)\?/g)){
  new vm.Script(fs.readFileSync(path[1],'utf8'),{filename:path[1]});
}
for(const r of DCDB.references.filter(r=>r.kind==='arch'))check(r);
for(const [role,mesh] of Object.entries(DC3DGeo.ACT())){
  const vertex=new Float32Array(mesh.v);
  assert.ok(mesh.n>0 && mesh.n<65536 && mesh.ix.every(i=>i<mesh.n),role);
  for(let i=0;i<vertex.length;i+=6){
    assert.ok(Number.isFinite(vertex[i]+vertex[i+1]+vertex[i+2]+vertex[i+5]),role);
  }
}
const edge=DCDB.references.find(r=>r.id==='A01');
for(const cooling of ['DX','IEC']){
  check({id:cooling,input:{...edge.input,cooling,ov:{cooling:true}}});
}
const ai=DCDB.references.find(r=>r.id==='A08');
check({id:'Vera Rubin',input:{...ai.input,hdPlat:'NV-VR',ov:{hdPlat:true}}});
assert.equal(DC3DRack.info.plat.id,'NV-VR');
assert.equal(DC3DRack.info.mods.find(m=>m.t[0].includes('110 kW')).u,3);

// Build every intake against the same campus. The 230 kV option has its own cable entry,
// independent of the Indonesian 275 kV interbus example.
const columns=[20,70,150,230,275,500];
assert.deepEqual(DCStation.cols,columns);
assert.ok(DCStation.matrix.every(row=>row.cells.length===columns.length&&row.cells.every(x=>x.length===2&&x.every(Boolean))));
assert.ok(DCStation.cases.every(c=>c.refs.every(k=>DCStation.sources[k])));
assert.ok(DCStation.allParts.every(p=>p.refs.every(k=>DCStation.sources[k])));
assert.ok(DCDB.standards.some(r=>r.station&&r.c.includes('7/2024')&&r.docs.some(d=>d[1].includes('2024'))));
const original=DCDB.references.find(r=>r.id==='A05').input;
const saved=JSON.stringify(original);
for(const hvKV of columns){
  const ctx=DCPropose.resolve({...JSON.parse(saved),hvKV}), h=ctx.R.el.hv;
  const q=DCStation.schedule(ctx.R,DCEngine.mvPlan(ctx.R));
  const scene=DC3DSite.build(ctx,DCLayout.designPlan(ctx)), ids=new Set(scene.meta.stops.map(s=>s.id));
  const present=(key,on=true)=>assert.equal(ids.has(key),on,hvKV+' kV '+key);
  assert.equal(q.kv,hvKV);
  assert.equal(scene.meta.kv,hvKV);
  assert.equal(q.layout.ur,h.ur);
  assert.equal(q.chain.startsWith(hvKV+' kV'),true);
  assert.ok(Number.isFinite(q.totalCB)&&q.panels>0);
  assert.ok(scene.paths.every(p=>p.pts.every(pt=>pt.length===3&&pt.every(Number.isFinite))));
  for(const name of ['grid','mv'])present(name);
  for(const name of ['breaker','meter','termination'])present(name,hvKV===20);
  for(const name of ['gis','drive','primary','windings','oil','relay','earthing','auxiliary'])present(name,hvKV>20);
  present('intakeMV',hvKV===20);
  present('gisHall',hvKV>20);
  present('gis150',!!h.ibt);
  assert.ok(DCStation.parts(hvKV).some(x=>x.id==='roomMV'));
  assert.equal(DCStation.parts(hvKV).some(x=>x.id==='roomGIS'),hvKV>20);
  assert.ok(q.layout.refs.includes(hvKV>20?'indoor':'airMV'));
  const mainRoom=scene.stationRooms.find(r=>r.id===(hvKV===20?'intakeMV':'gisHall'));
  assert.ok(mainRoom&&mainRoom.kv===hvKV);
  if(hvKV>20){
    assert.ok(mainRoom.ports.some(p=>p[0]===mainRoom.b[0]),hvKV+' missing incoming wall interface');
    assert.ok(mainRoom.ports.some(p=>p[0]===mainRoom.b[3]),hvKV+' missing outgoing wall interface');
  }
  for(const room of scene.stationRooms.filter(x=>x.id)){
    assert.equal(Object.keys(room.sides).length,5);
    const layers=Object.values(room.sides);
    assert.ok(layers.every(L=>scene.picks.some(pk=>pk.L===L&&pk.entry===room.id&&pk.m===7)));
    const local=room.id==='gisHall'?['gis','drive',...(h.bays.diam?['diameter']:[])]:
      room.id==='intakeMV'?['termination','meter','breaker']:[];
    for(const id of [room.id,...local]){
      const p=scene.meta.stops.find(t=>t.id===id),d=p.d*Math.cos(p.pit);
      const eye=[p.t[0]+d*Math.sin(p.yaw),p.t[1]+p.d*Math.sin(p.pit),p.t[2]+d*Math.cos(p.yaw)];
      assert.ok(eye.every((v,i)=>v>room.b[i]+.36&&v<room.b[i+3]-.4),hvKV+' kV '+id+' camera outside room');
    }
  }
  const mv=scene.stationRooms.find(r=>r.id==='mv').b;
  for(const p of scene.paths.filter(q=>scene.groups[q.gr].name==='mon')){
    assert.ok(!p.pts.some(v=>v[0]>mv[0]+3&&v[0]<mv[3]-3&&v[2]>mv[2]&&v[2]<mv[5]&&v[1]>.3),'monitor cable in switchroom aisle');
  }
  present('cableBay',hvKV===230);
  present('terminal',hvKV!==20&&hvKV!==230);
  present('diameter',!!h.bays.diam);
  present('interbus',hvKV>=275);
  if(hvKV===230){
    assert.equal(q.buses,2);assert.equal(q.couplers,1);assert.equal(q.linkCircuits,0);
    assert.ok(!DCStation.parts(230).some(x=>['trap','ibt','diam'].includes(x.id)));
    assert.ok(!q.chain.includes('150 kV'));
  }
  if(h.bays.diam)assert.equal(q.primaryCB,h.bays.diam*3);
  if(hvKV>20){
    const core=scene.paths.filter(p=>p.L==='txCore');
    assert.deepEqual([...new Set(core.map(p=>scene.groups[p.gr].name))].sort(),['mvring','pln','warm']);
    const oil=core.filter(p=>scene.groups[p.gr].name==='warm');
    assert.deepEqual(oil[0].pts.at(-1),oil[1].pts[0]);
    assert.deepEqual(oil[1].pts.at(-1),oil[0].pts[0]);
    assert.ok(Object.values(scene.ch).some(b=>b.L==='earthView'&&b.n>0));
    assert.ok(scene.actors.some(a=>a.type==='operator'&&a.L==='int'));
  }
}
assert.equal(JSON.stringify(original),saved);
console.log('PASS · six substation cases, switchgear schedules, intake cameras and transformer circuits');
