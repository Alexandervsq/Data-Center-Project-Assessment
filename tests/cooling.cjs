// Hydraulic continuity in the actual 3D path data. No browser or user files.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.window=global;
for(const [,path] of fs.readFileSync('index.html','utf8').matchAll(/<script src="(assets\/(?:data\/(?:eq-|kb-)|js\/(?:engine|propose|layout|sim3d-))[^?]+)\?/g)){
  vm.runInThisContext(fs.readFileSync(path,'utf8'),{filename:path});
}
const key=p=>p.map(v=>Math.round(v*1e5)).join('/');
function circuit(paths,fluid,reverse=false){
  const m=new Map();
  for(const q of paths.filter(p=>p.fluid===fluid)){
    const a=q.pts.map(key);if(reverse)a.reverse();
    for(let i=1;i<a.length;i++){
      if(!m.has(a[i-1]))m.set(a[i-1],new Set());
      m.get(a[i-1]).add(a[i]);
    }
  }
  return function reachable(ports,targets,role){
    const queue=ports.map(key),seen=new Set(queue);
    for(const src of queue)for(const dst of m.get(src)||[]){
      if(!seen.has(dst)){seen.add(dst);queue.push(dst);}
    }
    for(const t of targets)assert.ok(seen.has(key(t)),role+' cannot reach '+key(t));
  };
}
function test(id,opt){
  const input=structuredClone(DCDB.references.find(q=>q.id===id).input);
  const ctx=DCPropose.resolve(input),plan=DCLayout.designPlan(ctx,opt),s=DC3DSite.build(ctx,plan),G=plan.G;
  const info=s.cooling||[],allRacks=info.flatMap(a=>a.racks);
  assert.deepEqual(s.meta.coolingIssues,[],id);
  assert.equal(allRacks.length,G.hdR);
  assert.equal(info.flatMap(a=>a.cdus).length,G.cduT);
  assert.equal(info.flatMap(a=>a.banks.flatMap(p=>p.units)).length,s.n.dry||0);
  for(const a of info){
    const prefix=id+' B'+(a.mod+1),paths=s.paths.filter(p=>p.mod===a.mod);
    const endpoints=a.banks.flatMap(b=>b.units);
    const racks=s.cabinets.filter(q=>q.hd&&q.mod===a.mod);
    const bySlot=new Map(racks.map(q=>[key([q.x+(q.face==='e'?.08:G.rd-.08),q.y+G.rh-.16,q.z+.32*G.rw]),q]));
    const seen=new Set();
    for(const r of a.racks){
      const slot=bySlot.get(key(r.feed));
      assert.ok(slot,prefix+' missing slot: '+key(r.feed));
      assert.equal(slot.f,r.f);assert.equal(slot.face,r.face);
      assert.ok(!seen.has(slot.index),prefix+' duplicate branch');seen.add(slot.index);
      // Check physical continuity through the mirrored cabinet transformation too.
      if(slot.number===1||slot.number===2){
        const detail=DC3DRack.select(s,slot);
        const tubes=detail.model.paths.filter(p=>p.id===r.id);
        if(detail.model.tech==='DLC'&&detail.tray){
          const fixed=tubes.filter(p=>!p.tray),moving=tubes.filter(p=>p.tray);
          const fit=p=>key([p[0]+detail.side*detail.model.stroke,p[1],p[2]]);
          assert.ok(moving.some(p=>fixed.some(q=>fit(p.pts[0])===key(q.pts.at(-1)))),prefix+' installed tray inlet');
          assert.ok(moving.some(p=>fixed.some(q=>fit(p.pts.at(-1))===key(q.pts[0]))),prefix+' installed tray return');
        }
        assert.ok(tubes.some(p=>key(p.pts[0])===key(r.feed)),prefix+' inlet');
        assert.ok(tubes.some(p=>key(p.pts.at(-1))===key(r.back)),prefix+' return');
      }
    }
    assert.equal(seen.size,racks.length);
    if(!G.liq)continue;
    for(const j of [0,1]){
      const dc=endpoints.map(p=>p[j]),fw=a.cdus.map(c=>c.fw[j]),it=a.cdus.map(c=>c.tcs[j]),rk=a.racks.map(r=>j?r.back:r.feed);
      const name=j?'return':'supply';
      circuit(paths,j?'fwr':'fws',!!j)(dc,fw,prefix+' dry cooler to CDU '+name);
      circuit(paths,j?'fwr':'fws',!j)(fw,dc,prefix+' CDU to dry cooler '+name);
      circuit(paths,j?'tcr':'tcs',!!j)(it,rk,prefix+' CDU to rack '+name);
      circuit(paths,j?'tcr':'tcs',!j)(rk,it,prefix+' rack to CDU '+name);
      for(const c of a.cdus)assert.ok(paths.some(p=>p.gr===s.gid.fw&&key(j?p.pts.at(-1):p.pts[0])===key(c.fw[j])));
    }
    const points=new Map();
    for(const p of paths)if(p.fluid==='fws'||p.fluid==='fwr')for(const v of p.pts){
      const h=key(v);if(!points.has(h))points.set(h,new Set());
      points.get(h).add(p.L);
    }
    for(const b of a.banks)for(const pair of b.units)for(const p of pair)
      assert.deepEqual(points.get(key(p)),new Set([b.roof?'roof':'site']));
  }
  console.log('PASS',id,plan.b+'×'+plan.n,s.n.dry||0,'dry coolers',G.cduT,'CDUs',allRacks.length,'rack port pairs');
}
for(const id of ['A05','A06','A07','A08','A09','A10'])test(id);
test('A07',{b:2,n:3});
