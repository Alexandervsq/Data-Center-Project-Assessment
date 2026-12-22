// From the website root, run node tests/scene.cjs. No DOM, GPU or live projects needed.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.window=global;
for(const [,path] of fs.readFileSync('index.html','utf8').matchAll(/<script src="(assets\/(?:data\/(?:eq-|kb-)|js\/(?:engine|propose|layout|sim3d-))[^?]+)\?/g)){
  vm.runInThisContext(fs.readFileSync(path,'utf8'),{filename:path});
}
function check(r){
  const ctx=DCPropose.resolve(JSON.parse(JSON.stringify(r.input)));
  const plan=DCLayout.designPlan(ctx),s=DC3DSite.build(ctx,plan);
  for(const buf of Object.values(s.ch)){
    const stride=buf.s/4;
    for(let i=0;i<buf.n*stride;i+=stride){
      if(!Number.isFinite(buf.f[i]+buf.f[i+1]+buf.f[i+2]))throw Error(r.id+' invalid position in '+buf.type);
    }
  }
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
  assert.equal(s.actors.filter(x=>x.L==='site' && x.type==='operator').length,3);
  assert.equal(s.actors.filter(x=>x.type==='inspector').length,s.meta.stops.filter(x=>x.id==='inspection').length);
  assert.ok(s.paths.every(p=>p.pts.every(q=>q.length===3 && q.every(Number.isFinite))));
  assert.ok(s.paths.every(p=>p.gr<DC3DGL.NG));
  for(const stop of s.meta.stops.filter(s=>s.id==='hall')){
    const groupsHere=s.paths.filter(p=>p.mod===stop.mod && p.f===stop.f).map(p=>groups[p.gr]);
    for(const key of ['fibre','fibre2','fireW','vesda','bus'])assert.ok(groupsHere.includes(key),r.id+' B'+stop.mod+' L'+stop.f+' missing '+key);
    assert.ok(s.emit.some(e=>e.mod===stop.mod && e.f===stop.f && groups[e.gr]==='air'));
  }
  assert.equal(s.emit.filter(e=>groups[e.gr]==='air').length,plan.G.halls);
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
  assert.equal(s.emit.filter(e=>groups[e.gr]==='returnAir').length,plan.G.halls);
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
