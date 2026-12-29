// Run node tests/fire.cjs. Only public fixtures are read.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.window=global;
global.TC={lib:{F:(n,d=0)=>n.toFixed(d),t:p=>p[0]}};
for(const [,path] of fs.readFileSync('index.html','utf8').matchAll(/<script src="(assets\/(?:data\/(?:eq-|kb-|tc-common|tc-calc)|js\/(?:engine|propose|connect))[^?]+)\?/g)){
  vm.runInThisContext(fs.readFileSync(path,'utf8'),{filename:path});
}
const db=DCDB,fire=db.fire,C=TCX.CALC;
const equip=db.equipment.filter(e=>e.sys==='FP');
assert.equal(equip.length,12);
for(let i=1;i<=12;i++){
  const id='FP-'+String(i).padStart(2,'0'),e=equip.find(q=>q.id===id);
  assert.ok(e?.en&&e.zh&&e.fn.length===2&&e.ty.length===2&&e.tpg.length&&e.t.length&&e.std.length,id);
  for(const row of e.tpg)assert.ok(row.length===4&&row.every(Boolean),JSON.stringify(row));
  for(const k of e.fireSources)assert.ok(fire.names[k]&&(!fire.src[k]||fire.src[k].startsWith('https://')),id);
}
for(const [label,detail,keys] of fire.review){
  assert.ok(label[0]&&label[1]&&detail[0]&&detail[1]);
  for(const k of keys)assert.ok(fire.names[k],k);
}
for(const k of ['control','manual','pump','standpipe','mcp','asd','gas','dc','yard']){
  const st=db.standards.find(s=>s.a==='FIRE'&&s.c===fire.names[k]);
  assert.ok(st,k);
  if(['control','manual','yard'].includes(k))assert.ok(st.docs.some(d=>d[1]===fire.src[k]));
  if(['gas','mcp','dc','asd'].includes(k))assert.equal(fire.src[k],undefined);
}
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b);
approx(fire.yard.volume,68.4);
approx(fire.delivered(45,40),108);
assert.equal(fire.delivered(-5,40),null);
approx(fire.quantity(1,100,7.5,20).kg,100/0.13716*7.5/92.5);
approx(fire.quantity(1,1,7.5,10).s,0.13203);
approx(fire.quantity(1,1,7.5,30).s,0.14229);
approx(fire.quantity(2,100,5,20).kg,100/0.07188*5/95);
for(const v of [[0,1,7,20],[1,0,7,20],[1,1,100,20],[1,1,0,20],[1,1,7,99],[2,1,NaN,20]])assert.equal(fire.quantity(...v),null);
assert.equal(C.agent.a.cc,undefined);
assert.equal(C.agent.i.some(v=>v[0]==='hz'),false);
for(const id of ['A05','A07','A08','A12']){
  const ref=db.references.find(r=>r.id===id).input, snapshot=JSON.stringify(ref);
  for(const choice of [undefined,'AUTO','PRE','EXTRA']){
    const input=structuredClone(ref);
    if(choice) input.hallProtection=choice;
    const ctx=DCPropose.resolve(input),r=ctx.R, gas=choice==='EXTRA'||(choice!=='PRE'&&id==='A05');
    assert.equal(r.fs.protectionMode,gas?'EXTRA':'PRE',id);
    assert.equal(r.fs.agentKg>0,gas);
    approx(r.fs.agentKg,gas?r.fs.vol*0.5911423234257886:0);
    assert.equal(r.fs.gasZones>0,gas);
    assert.equal(r.boq.some(x=>x.id==='FP-03'),gas);
    for(const n of ['01','02','05','06','09','10','11','12'])assert.equal(r.boq.filter(x=>x.id==='FP-'+n&&x.sys==='FP').length,1);
    for(const key of ['asd','agent','yardWater']){
      const calc=C[key],v=Object.fromEntries(calc.i.map(x=>[x[0],x[6](ctx)]));
      const rows=calc.f(v,ctx);
      assert.doesNotMatch(JSON.stringify(rows),/normally occupied space allowed|NOAEL|83\.6|undefined|NaN|可用于经常有人场所/);
      if(key==='asd')assert.equal(+rows[2][2],r.fs.asd);
      if(key==='yardWater')assert.equal(rows[1][2],'68.40 m³');
      if(key==='agent'){
        approx(calc.a.v.f(v),v.v);
        assert.match(rows.at(-1)[2][0],/No occupancy/);
      }
    }
  }
  assert.equal(JSON.stringify(ref),snapshot);
}
console.log('PASS · 12 fire equipment sheets, bilingual sources, 16 hall cases, water and agent calculations');
