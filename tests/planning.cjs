// Run from the website root with node tests/planning.cjs. No network or user data.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.window=global;
for(const [,path] of fs.readFileSync('index.html','utf8').matchAll(/<script src="(assets\/(?:data\/(?:eq-|kb-)|js\/(?:engine|propose|connect))[^?]+)\?/g)){
  vm.runInThisContext(fs.readFileSync(path,'utf8'),{filename:path});
}
const DB=DCDB, ref=id=>DB.references.find(r=>r.id===id);
function resolve(id,extra={}){
  const input=structuredClone(ref(id).input);
  input.ov={...input.ov};
  for(const [key,val] of Object.entries(extra)){input[key]=val;input.ov[key]=true;}
  return DCPropose.resolve(input);
}
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<Math.max(1e-6,Math.abs(b)*1e-9),a+' ≠ '+b);
for(const [i,t] of DB.idTariffs.entries()){
  near(t.lwbp,i===2?996.74:1035.78);
  near(t.eff,i===2?996.74:1122.10);
}
assert.equal(DB.tariffBasis(20,20).id,'I3TM');
assert.equal(DB.tariffBasis(150,20).id,'B3TM');
assert.equal(DB.tariffBasis(150,30).id,'I4TT');
for(const r of DB.references.filter(r=>r.kind==='arch')){
  const {p,R}=resolve(r.id);
  for(const v of [R.cap.itMW,R.opex.energy,R.opex.total,R.capex.total,R.eff.pue,R.tariffUSD])assert.ok(v>0&&Number.isFinite(v),r.id);
  near(R.tariffUSD,p.tariffIDR/p.fx);
  const x=resolve(r.id,{tariffIDR:1573.62,fx:16788});
  near(x.p.tariffIDR,1573.62);
  near(x.R.tariffUSD,1573.62/16788);
  near(x.R.opex.bessSave,0);
}
const b=resolve('A01',{bessOn:true,bessMW:.25,bessH:1});
assert.equal(b.R.el.vclass,'TM');
near(-b.R.opex.bessSave,250*365*1035.78*(1.4-1/.87)/b.p.fx);
const jc=resolve('A12');
near(jc.R.cap.itMW,ref('R31').mw);
assert.equal(jc.p.fuelH,48);
assert.equal(jc.R.fs.gasZones,0);
assert.equal(jc.p.cooling,'WCCH');
for(const p of DB.platforms){
  if(p.su)near(p.su.racks*p.gpu,p.su.gpus);
  assert.ok(p.kw>0&&p.kwPeak>=p.kw,p.id);
}
const byId=id=>DB.platforms.find(p=>p.id===id);
assert.equal(byId('NV-B300A').su.racks,18);
assert.equal(byId('NV-B300A').su.gpus,576);
assert.equal(byId('NV-B300L').u,42);
assert.equal(byId('NV-B300L').spr,8);
assert.equal(byId('NV-B300L').su,undefined);
assert.equal(byId('NV-VR').gpu,72);
assert.ok(DB.tiers.every(t=>!('avail' in t)));
// Owner's rule (23 Dec 2026): a standard links only to its free official document, never to a page that sells it.
const shops=/https?:\/\/[^'"\s]*(?:\biso\.org\/|webstore\.iec\.ch|iteh\.ai|standards\.ieee\.org|pesta\.bsn\.go\.id|webstore\.ansi\.org|techstreet\.com|shopulstandards\.com|accuristech\.com|knowledge\.bsigroup\.com)[^'"\s]*/i;
for(const [,path] of fs.readFileSync('index.html','utf8').matchAll(/<script src="(assets\/[^?"]+)/g)){
  const hit=fs.readFileSync(path,'utf8').match(shops);
  assert.ok(!hit,path+' links to a page that sells standards: '+(hit&&hit[0]));
}
console.log('PASS · tariffs, BESS, owner overrides, reference study, rack and cluster data');
