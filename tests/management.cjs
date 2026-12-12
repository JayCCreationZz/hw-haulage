// Run against a local static server with Playwright and Chromium installed.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'});
  try {
    for (const width of [320,390,768,1440]){
      const p=await browser.newPage({viewport:{width,height:840}});
      p.setDefaultTimeout(3000);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.on('dialog',d=>d.accept());
      const click=name=>p.getByRole('button',{name,exact:true}).click();
      const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflow');
      const section=k=>p.click('[data-section="'+k+'"]');
      const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hwh-v3')));
      await p.goto((process.argv[2]||'http://127.0.0.1:8042/')+'#management');
      await p.waitForSelector('.metric');
      await fit();
      for (const btn of await p.locator('#management aside button').all()){
        await btn.click();
        await p.waitForSelector('#managementbody h3');
        await fit();
      }
      await section('overview');
      for (const name of ['Example One','Example Two']){
        await click('New demo application');
        await p.fill('#app-driver',name);
        await p.fill('#app-discord','demo');
        await p.fill('#app-reason','<b>Fictional</b>');
        await p.click('#application button');
        await p.click('nav a[href="#management"]');
        await fit();
      }
      await section('recruit');
      await p.fill('#hq-search','HW-0001');
      await p.selectOption('#hq-stage','Awaiting review');
      await click('View record');
      await fit();
      assert((await p.innerText('#managementbody')).includes('<b>Fictional</b>'));
      await p.fill('[name=officer]','Demo Officer');
      await p.fill('[name=notes]','Demo notes');
      await click('Start review');
      assert.equal(await p.inputValue('[name=notes]'),'Demo notes');
      await p.fill('[name=interview]','2025-05-01T13:00');
      await click('Schedule interview');
      await click('Accept application');
      await click('Start induction');
      await p.fill('[name=start]','2025-05-02');
      await p.fill('[name=end]','2025-05-01');
      await click('Start probation');
      assert.equal((await state()).drivers.length,0);
      await p.fill('[name=end]','2099-05-16');
      await click('Start probation');
      assert.equal(await p.locator('[data-action=approve]').count(),0);
      await p.reload();
      await section('probation');
      await click('View record');
      await p.fill('[name=end]','2025-05-16');
      await click('Update dates');
      await click('Approve completion');
      await section('drivers');
      await fit();
      assert.equal((await state()).drivers.length,1);
      assert.equal((await state()).drivers[0].rank,'Driver');
      await section('recruit');
      await p.fill('#hq-search','Example Two');
      await click('View record');
      await click('Start review');
      await click('Reject application');
      assert.equal((await state()).apps[1].status,'Rejected');
      await section('activity');
      assert((await p.innerText('#managementbody')).includes('Probation approved'));
      await fit();
      await p.evaluate(()=>localStorage.setItem('hwh-v3',JSON.stringify({apps:[{driver:'Legacy',status:'Interview',notes:'Retain'}]})));
      await p.reload();
      await section('recruit');
      await click('View record');
      assert.equal(await p.inputValue('[name=notes]'),'Retain');
      assert.deepEqual(errors,[]);
      console.log(width,'passed');
      await p.close();
    }
  } finally { await browser.close(); }
})();
