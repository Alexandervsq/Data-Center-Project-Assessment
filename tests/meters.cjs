// Run from website/ with node tests/meters.cjs. Exercise actual opaque scene meshes,
// including walls without pick boxes. No WebGL, account or saved projects required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.window=global;
for(const [,path] of fs.readFileSync('index.html','utf8').matchAll(/<script src="(assets\/(?:data\/(?:eq-|kb-)|js\/(?:engine|propose|layout|sim3d-|kpi))[^?]+)\?/g)){
  vm.runInThisContext(fs.readFileSync(path,'utf8'),{filename:path});
}
const refs=DCDB.references.filter(r=>r.kind==='arch');
global.document={addEventListener(){}};
global.esc=String;
global.TC={lib:{te:a=>a[0],F:DCEngine.fmt}};
vm.runInThisContext(fs.readFileSync('assets/js/sim3d-kpi.js','utf8'));
const eye=c=>[c.t[0]+c.d*Math.sin(c.yaw)*Math.cos(c.pit),c.t[1]+c.d*Math.sin(c.pit),c.t[2]+c.d*Math.cos(c.yaw)*Math.cos(c.pit)];
const sub=(a,b)=>a.map((n,i)=>n-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=DC3DGeo.cross;
function crosses(a,b,c,o,d){
  const u=sub(b,a),v=sub(c,a),h=cross(d,v),det=dot(u,h);
  if(Math.abs(det)<1e-10)return false;
  const q=sub(o,a),s=dot(q,h)/det;
  if(s<0||s>1)return false;
  const z=cross(q,u),t=dot(d,z)/det;
  if(t<0||s+t>1)return false;
  const r=dot(v,z)/det;
  return r>0.001&&r<.999;
}
function sightline(s,cam,targets,name,rack,display=182){
  const o=eye(cam),rays=targets.map(t=>sub(t,o));
  const low=o.map((v,i)=>Math.min(v,...targets.map(t=>t[i]))-.006),high=o.map((v,i)=>Math.max(v,...targets.map(t=>t[i]))+.006);
  let found=false;
  for(const buf of Object.values(s.ch)){
    if(cam.f<0&&buf.L==='hallLid'||cam.f>=0&&buf.L==='roof'||buf.type!=='main'||buf.tr||!['int','hallLid','site','casework','span','utilityMain','roof','plantRoom','relayLid'].includes(buf.L)&&!buf.L.startsWith('sg')||buf.L==='casework'&&!rack)continue;
    const {ix,u8,f}=buf,xyz=i=>[f[i],f[i+1],f[i+2]];
    triangles:for(let t=0;t<buf.ni;t+=3){
      const i=ix[t]*10,j=ix[t+1]*10,k=ix[t+2]*10;
      for(let a=0;a<3;a++)if(f[i+a]<low[a]&&f[j+a]<low[a]&&f[k+a]<low[a]||f[i+a]>high[a]&&f[j+a]>high[a]&&f[k+a]>high[a])continue triangles;
      const byte=i*4;
      if(cam.f>=0&&u8[byte+37]>cam.f)continue;
      if(rack&&(u8[byte+39]&4))continue; // Selected cabinet replaces the low-detail rack skin.
      if(u8[byte+38]===display)found=true;
      for(const d of rays)assert.ok(!crosses(xyz(i),xyz(j),xyz(k),o,d),name+' blocked by '+buf.L+' '+DC3DGeo.KIND[u8[byte+36]]+' '+xyz(i));
    }
  }
  // Each meter should have a real physical instrument in front of its camera.
  assert.ok(found,name+' missing instrument');
}
let count=0,instruments=0;
function check(r){
  const ctx=DCPropose.resolve(structuredClone(r.input)),plan=DCLayout.designPlan(ctx),s=DC3DSite.build(ctx,plan);
  const {el}=ctx.R, it=DCKPI.meters(ctx.R).filter(q=>q.use==='it');
  assert.equal(it.length,1);
  const water=DC3DKpi.points(s,ctx,0,0).filter(q=>q.pt==='H');
  const WUE=DC3DKpi.values(ctx).find(q=>q.id==='WUE_1');
  assert.deepEqual(water.filter(q=>DC3DKpi.usedBy(WUE,q)).map(q=>q.id),['water']);
  assert.equal(s.services.intake.length,water.find(q=>q.id==='water').n);
  assert.ok(water.every(q=>q.instrument&&q.instrument.kind!=='fire'));
  assert.equal(s.services.branches.length,plan.b);
  const meters=DCKPI.meters(ctx.R), pts=DC3DKpi.points(s,ctx,0,0);
  assert.deepEqual(pts.map(p=>p.id),meters.map(p=>p.id),r.id+' all scheduled meters reachable');
  for(const id of ['grid','gen','pv','bess','ups','heat','cool','refr','water','makeup','reuse','erf','fuel','wx']){
    const planned=meters.find(p=>p.id===id), view=pts.find(p=>p.id===id);
    assert.equal(!!view,!!planned,r.id+' '+id+' meter schedule');
    if(view)assert.ok(view.instrument,r.id+' '+id+' mounted');
  }
  assert.equal(pts.find(q=>q.id==='grid').instrument.details.room,s.meta.kv===20?'intakeMV':'relay');
  assert.equal(!!s.gid.solar,ctx.p.pvKWp>0);
  assert.equal(!!s.gid.recovery,ctx.p.erfPct>0);
  const pue=DC3DKpi.values(ctx).find(q=>q.id==='PUE');
  assert.ok(pts.every(q=>q.id!=='bess'||!DC3DKpi.usedBy(pue,q)));
  assert.ok(pts.every(q=>q.cam.local),r.id+' every meter has a validated local view');
  if(plan.G.air==='ACCH'){
    assert.equal(s.services.evaporators.length,(ctx.R.me.chN||0)+(ctx.R.me.chR||0));
    for(const ev of s.services.evaporators){
      assert.ok(ev.inlet[0][1]>ev.outlet.at(-1)[1]);
      assert.ok(ev.inlet.every(pt=>pt.every(Number.isFinite)));
      assert.ok(ev.outlet.every(pt=>pt.every(Number.isFinite)));
    }
  }
  const wet=ctx.R.me.ctN||ctx.R.me.iecN;
  assert.equal(!!s.services.reuse,ctx.p.waterReuse>0);
  for(const u of s.instruments){
    sightline(s,u.cam,u.targets,r.id+' '+u.b+' '+u.id,false,u.details.display||190);
    instruments+=u.targets.length;
    if(u.id==='makeup')assert.equal(u.details.wet,!!wet);
  }
  for(const b of s.services.branches){
    assert.equal(b.feed[0],b.source);assert.equal(b.feed.at(-1),b.service[0]);
    if(!wet)assert.equal(b.branches.length,0);
    for(const q of b.branches){
      assert.ok(q.supply[0][1]>0&&q.drain.at(-1)[1]>0);
      assert.notDeepEqual(q.supply.at(-1),q.drain[0]);
    }
  }
  assert.equal(Object.keys(s.meterViews).filter(k=>!k.endsWith('-alt')).length,new Set(s.cabinets.map(q=>q.mod+'-'+q.f)).size);
  for(const [key,at] of Object.entries(s.meterViews)){
    const label=r.id+' '+key, pts=DC3DKpi.points(s,ctx,at.b,at.f,key);
    const D=pts.find(q=>q.id==='dist'),E=pts.find(q=>q.id==='rpdu');
    assert.equal(D.location,at);assert.equal(E.location,at);
    assert.equal(at.bus,el.useBusway);assert.equal(at.feeds,el.feedsPerRack);
    assert.equal(D.n,el.useBusway?el.busways:el.pdus);
    assert.equal(D.f,at.slot.f);assert.equal(E.f,at.slot.f);
    assert.ok(pts.every(q=>q.p.concat(q.cam.t,[q.cam.d,q.cam.pit,q.cam.yaw]).every(Number.isFinite)));
    const rack=DC3DRack.select(s,at.slot,true);
    assert.equal(rack.shelf,at.shelf);assert.equal(rack.feeds,at.feeds);
    const marks=rack.model.marks;
    assert.equal(!!marks.meterB,at.feeds===2);
    assert.equal(!!marks.dcbar,at.shelf);
    const displays=[marks.meterA,marks.meterB].filter(Boolean).map(o=>o.p);
    assert.equal(at.dist.targets.length,at.feeds);assert.equal(displays.length,at.feeds);
    assert.ok(D.cam.d<plan.G.ENDA&&E.cam.d<plan.G.HOT);
    sightline(s,D.cam,at.dist.targets,label+' D',false);
    sightline(s,E.cam,displays,label+' E',true);
    count+=at.feeds*2;
  }
  console.log(r.id,plan.b+'×'+plan.n,el.useBusway?'busway':'PDU',el.feedsPerRack,'feeds',Object.keys(s.meterViews).length,'locations');
  return el;
}
for(const r of refs)check(r);
const edge=refs[0].input;
for(const tier of [1,3]){
  const el=check({id:'Edge '+tier,input:{...edge,dens:5,hdShare:0,tier,ov:{dens:true,hdShare:true,tier:true}}});
  assert.equal(el.useBusway,false);assert.equal(el.feedsPerRack,tier===1?1:2);
}
check({id:'Extra floor',input:{...refs[6].input,floors:3,ov:{floors:true}}});
for(const example of [edge,refs[6].input]){
  check({id:'Optional services',input:{...example,pvKWp:46,erfPct:8,waterReuse:5,ov:{pvKWp:true,erfPct:true,waterReuse:true}}});
}
for(const cooling of ['DX','IEC']){
  check({id:cooling,input:{...edge,cooling,waterReuse:10,ov:{cooling:true,waterReuse:true}}});
}
console.log('PASS',count,'clear distribution and rack instrument sightlines');
console.log('PASS',instruments,'clear utility instruments');
