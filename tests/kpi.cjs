// Public fixtures only. Run node tests/kpi.cjs from the website root.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.window=global;
global.L=global.Lt=(a,b)=>a;
global.esc=String;
for(const [,path] of fs.readFileSync('index.html','utf8').matchAll(/<script src="(assets\/(?:data\/(?:eq-|kb-)|js\/(?:engine|propose|connect|kpi))[^?]+)\?/g))
  vm.runInThisContext(fs.readFileSync(path,'utf8'),{filename:path});
const Q=DCKPI,near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-7,a+' != '+b);
const calc=v=>Q.calc({...Q.V0,...v});
assert.deepEqual(DCISO.parts.map(x=>x.n),[1,2,3,4,5,6,7,8,9]);
for(const p of DCISO.parts){
  assert.ok(DCDB.standards.some(q=>q.c.startsWith('ISO/IEC 30134-'+p.n+':')&&q.kpi));
  assert.ok(p.en&&p.zh&&p.here.length===2);
}
assert.ok(calc({}).full);
for(const [from,to,days,full] of [
  ['2024-01-01','2024-12-30',365,false],
  ['2024-01-01','2024-12-31',366,true],
  ['2024-02-29','2025-02-28',366,true],
  ['2023-03-01','2024-02-28',365,false],
  ['2024-03-01','2025-02-28',365,true],
  ['2027-11-05','2028-11-04',366,true],
  ['2029-01-01','2029-01-01',1,false]
]){
  const o=calc({from,to});
  assert.equal(o.err,null);assert.equal(o.days,days);assert.equal(o.full,full);
}
for(const v of [{from:'2023-02-29'},{from:'2030-01-04',to:'2030-01-03'},{to:'2031-01-01'},{cat:4},{grid:''},{gen:null},{th:200,x:''},{exp:-3},{it:0},{it:1e12},{exp:2e9},{win:'-2'},{cool:'garbage'}])assert.ok(calc(v).err,JSON.stringify(v));
const k=calc({grid:126000,gen:4000,exp:2000,th:5000,x:.4,it:100000,heat:85000,cool:20000,
  win:160,wout:15,rain:5,industrial:4,ewif:.3,ef:.79,ren:70000,reuse:7000,fuel:38,oth:.01});
near(k.edc,130000);near(k.pue,1.30);near(k.cer,4.25);near(k.wue1,1.60);near(k.wue2,1.45);near(k.wue3,1.75);
near(k.cue1,(126000*.79+38*DCISO.EF.diesel)/100000);near(k.cue2,k.cue1+.0001);
near(k.ref,70/130);near(k.erf,7/130);near(k.ere,1.23);
assert.equal(calc({}).wue3,null);assert.equal(calc({win:4,wout:5}).wue2,null);
assert.equal(calc({ewif:0,win:3,industrial:4}).wue3,null);
assert.equal(calc({win:'',wout:0}).wue1,null);assert.equal(calc({win:0,wout:0}).wue2,0);
assert.equal(calc({fuel:''}).cue1,null);assert.equal(calc({oth:''}).cue2,null);
assert.equal(calc({ren:''}).ref,null);assert.equal(calc({ren:1e11}).ref,1);
assert.equal(calc({cool:0}).cer,null);assert.equal(calc({heat:0}).cer,0);
assert.equal(calc({reuse:3e10}).erf,null);assert.equal(calc({cool:1e9}).cer,null);
for(const r of DCDB.references.filter(q=>q.kind==='arch')){
  const before=JSON.stringify(r.input);
  for(const cat of [1,2,3]){
    const ctx=DCPropose.resolve({...structuredClone(r.input),pueCat:cat,ov:{...r.input.ov,pueCat:true}}),R=ctx.R,k=Q.compute(R);
    near(k.pue,k.edc/k.eit);near(k.pue,k.at(k.occ));near(k.eit+k.eCool+k.eLoss+k.eMisc,k.edc);
    near(k.water,R.me.waterDay*365);near(k.wue1,k.water/k.eit);
    assert.ok(k.cue2>=k.cue1&&k.wue2<=k.wue1&&k.ref<=1);
    const m=Q.meters(R,k);assert.equal(m.filter(q=>q.use==='it').length,1);
    assert.equal(m.find(q=>q.use==='it').pt,' CDE'[cat]);
    for(const q of m)assert.ok(q.n>0&&q.name[1]&&q.dev[1],r.id+' '+q.id);
    assert.ok(!/undefined|NaN|Infinity/.test(JSON.stringify(Q.csvRows(R))),r.id);
  }
  assert.equal(JSON.stringify(r.input),before);
}
console.log('PASS ISO/IEC 30134 Parts 1–9, three metering categories, calendar periods, balances and missing data');
