const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'});
  try {
    for(const width of [320,390,768,1440]){
      const p=await browser.newPage({viewport:{width,height:844}});
      p.setDefaultTimeout(3000);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflow');
      const click=name=>p.getByRole('button',{name,exact:true}).click();
      const metrics=()=>p.locator('#performance .metric strong').allTextContents();
      const field=name=>p.locator('#performance [name="'+name+'"]');
      const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hwh-v3')));
      await p.goto((process.argv[2]||'http://127.0.0.1:8042/')+'#management/performance');
      await p.waitForSelector('#performance');
      assert.deepEqual(await metrics(),['2','108.5 mi','1','£200.50']);
      await fit();
      await p.selectOption('#report-status','In progress');
      assert.deepEqual(await metrics(),['1','62.5 mi','1','£135.00']);
      await click('Update delivery');
      await field('miles').fill('64');
      await click('Save delivery');
      assert.equal(await saved(),null);
      await p.evaluate(()=>localStorage.setItem('hwh-v3',JSON.stringify({
        drivers:[{name:'Alex',app:0,rank:'Driver',game:'ETS2'},{name:'Alex',app:1,rank:'Driver',game:'ATS'}],
        apps:[{ref:'HW-0001',history:[]},{ref:'HW-0002',history:[]}]
      })));
      await p.reload();
      await click('Driver management');
      await p.locator('[data-report="1"]').click();
      assert.equal(await p.inputValue('#report-driver'),'1');
      await click('Record delivery');
      assert.equal(await field('game').inputValue(),'ATS');
      await field('route').fill('A <b>test</b>');
      await field('date').fill('2025-01-20');
      await field('miles').fill('123.5');
      await field('Fuel').fill('35.32');
      await field('Tolls').fill('2.50');
      await field('currency').selectOption('USD');
      await click('Add infraction');
      await field('Fine').fill('50');
      await click('Add infraction');
      await field('Fine').last().fill('5.55');
      await fit();
      await click('Save delivery');
      assert.deepEqual(await metrics(),['1','123.5 mi','2','US$93.37']);
      await p.click('#performance summary');
      assert.equal(await p.locator('#performance article b b').count(),0);
      await fit();
      await click('Update delivery');
      await p.locator('#incident-list button').last().click();
      await field('status').selectOption('Completed');
      await field('miles').fill('130');
      await click('Save delivery');
      assert.deepEqual(await metrics(),['1','130 mi','1','US$87.82']);
      await click('Record delivery');
      await field('route').fill('Test job');
      await field('date').fill('2025-02-20');
      await field('miles').fill('2');
      await field('Fuel').fill('12');
      await click('Save delivery');
      assert.deepEqual(await metrics(),['2','132 mi','1','£12.00 · US$87.82']);
      await p.fill('#report-month','2025-01');
      assert.equal((await metrics())[0],'1');
      await p.selectOption('#report-game','ETS2');
      assert.equal((await metrics())[0],'0');
      await p.reload();
      await p.selectOption('#report-driver','1');
      assert.equal((await metrics())[1],'132 mi');
      const data=await saved();
      assert.equal(data.drivers[0].deliveries,undefined);
      assert.equal(data.drivers[1].deliveries.length,2);
      assert.equal(data.apps[1].history.length,3);
      assert.deepEqual(errors,[]);
      console.log(width,'passed');
      await p.close();
    }
  } finally {await browser.close()}
})();
