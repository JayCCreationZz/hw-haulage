const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  try{
    for(const width of [320,390,768,1440]){
      const p=await b.newPage({viewport:{width,height:844}});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(3000);
      const section=k=>p.click('[data-section="'+k+'"]');
      const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await p.goto((process.argv[2]||'http://127.0.0.1:8042/')+'#management/drivers');
      await p.waitForSelector('#roster-list');
      await p.evaluate(()=>localStorage.setItem('hwh-v3',JSON.stringify({
        drivers:[{name:'Sample',app:0,rank:'Driver',game:'ETS2'}],
        apps:[{ref:'HW-0001',history:[],status:'Active driver'}]
      })));
      await p.reload();
      await p.fill('#roster-query','0001');
      await p.check('[value="Driver Manager"][data-duty]');
      await p.check('[value="Media Manager"][data-duty]');
      await p.selectOption('#roster-type','Driver Manager');
      await fit();
      await p.click('[value="Driver Manager"][data-duty]');
      assert.match(await p.innerText('#roster-list'),/No drivers/);
      await section('media');
      assert.match(await p.innerText('#managementbody'),/Assigned staff · Sample/);
      assert.equal(await p.locator('[data-photo]').count(),9);
      await fit();
      await p.click('[data-photo="0"]');
      await p.fill('[name=caption]','Sample photo');
      await p.fill('[name=credit]','Driver <b>Example</b>');
      await p.selectOption('[name=decision]','Approved');
      await fit();
      await p.click('.media-editor button');
      await p.reload();
      await p.selectOption('#media-filter','Approved');
      assert.equal(await p.locator('[data-photo]').count(),1);
      assert.match(await p.innerText('#media-content'),/Driver <b>Example<\/b>/);
      assert(!((await p.textContent('#fleet')).includes('Sample photo')));
      await section('activity');
      assert.match(await p.innerText('#managementbody'),/Approved/);
      await section('roles');
      await p.click('#managementbody button');
      assert(await p.isChecked('[value="Media Manager"][data-duty]'));
      assert.equal(await p.inputValue('[data-rank]'),'Driver');
      assert.deepEqual(errors,[]);
      console.log(width,'manager checks passed');
      await p.close();
    }
  }finally{await b.close()}
})();
