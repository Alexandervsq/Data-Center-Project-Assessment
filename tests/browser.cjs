// Optional end-to-end regression test. Run with Playwright available and a local Chromium
// browser. Set BROWSER_CHANNEL=msedge for Edge. Only a disposable local profile is used.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

async function check(browser,locale,width){
  const page=await browser.newPage({reducedMotion:'reduce',viewport:{width,height:920}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const click=selector=>page.locator(selector).first().evaluate(e=>e.click());
  const tab=id=>click('#tabs [data-view="'+id+'"]');
  const step=id=>click('#aSide [data-sub="'+id+'"]');
  const input=(selector,value)=>page.locator(selector).fill(value);
  const dirty=()=>page.locator('#tabs .dirty[data-view=assess]').count();
  try{
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href+'#home');
    await click('[data-lang='+locale+']');
    await tab('equip');
    for(const id of ['EL-09','FP-12']){
      await input('#eqQ',id);
      assert.equal(await page.locator('.libitem.on').getAttribute('data-eq'),id);
      assert.ok((await page.locator('#eqDetail').textContent()).includes(id));
      assert.equal(new URL(page.url()).hash,'#equip/'+id);
    }
    await input('#eqQ','no item matches this');
    assert.equal(await page.locator('#eqDetail,#tpgCsv').count(),0);
    await click('[data-clear-search=eq]');
    assert.equal(await page.locator('.libitem').count(),await page.evaluate(()=>DCDB.equipment.length));
    for(const [view,id] of [['gloss','glQ'],['std','stdQ']]){
      await tab(view);
      await input('#'+id,'unmatched search 401');
      assert.equal(await page.locator('#view-'+view+' tbody tr').count(),0);
      await click('#view-'+view+' [data-clear-search]');
      assert.ok(await page.locator('#view-'+view+' tbody tr').count()>10);
    }
    await tab('assess');await step('library');
    await input('#refQ','r31');
    assert.equal(await page.locator('#libBody [data-sub^="ref/"]').count(),1);
    await page.locator('#libBody [data-sub="ref/R31"]').press('Enter');
    assert.equal(await page.locator('#aPage [href="#sim/DC/A12"]').count(),1);
    await step('projects');
    await click('#aPage [data-act=newproj]');
    await click('#aSide [data-act=savews]');
    await page.evaluate(()=>{
      const name=document.querySelector('#in-name');
      name.value='Draft test';name.dispatchEvent(new Event('input',{bubbles:true}));
      document.querySelector('.tab[data-view=gloss]').click();
    });
    assert.equal(await page.locator('#mSave').count(),1);
    await click('#mSave');
    await page.waitForTimeout(230); // Wait past the deferred visual refresh.
    assert.equal(await dirty(),0);
    await page.reload();
    assert.equal(await page.evaluate(()=>DCApp.activeName()),'Draft test');
    await tab('assess');await step('in1');
    await input('#in-name','Pending change');
    await page.reload();
    assert.equal(await page.evaluate(()=>DCApp.activeName()),'Pending change');
    assert.equal(await dirty(),1);
    await page.evaluate(()=>{
      const put=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k==='dcpa_db')throw new DOMException('Storage full','QuotaExceededError');
        return put.call(this,k,v);
      };
    });
    await tab('about');await click('#mSave');
    assert.equal(await dirty(),1);assert.equal(await page.locator('#view-assess.on').count(),1);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.dcpa_db).projects[0].name),'Draft test');
    assert.deepEqual(errors,[]);
    console.log('PASS',locale,width,'filters, navigation, drafts and failed saves');
  }finally{await page.close();}
}

(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||undefined});
  try{
    await check(browser,'en',1440);
    await check(browser,'zh',390);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
