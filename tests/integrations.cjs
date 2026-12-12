// Build private-hq with the example project URL and a dummy publishable key first.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  try{
    for(const width of [320,1440]){
      const p=await b.newPage({viewport:{width,height:850}});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(4000);
      await p.goto('http://127.0.0.1:8042/#management/integrations');
      await p.click('#try-import');
      await p.getByText(/100 miles/).waitFor();
      assert.equal(await p.evaluate(()=>localStorage.length),0);
      await p.click('[data-section=performance]');
      await p.waitForSelector('#performance');
      await p.click('[data-section=links]');
      await p.waitForSelector('#try-import');
      await p.route('https://example.supabase.co/**',async route=>{
        const path=new URL(route.request().url()).pathname;
        const mock=path==='/rest/v1/rpc/hw_report' ? [{
          id:'1',display_name:'Example',driver_id:'7',route:'Exeter → Bristol',
          miles:100,infractions:null,stage:'job_completed',received_at:'2026-01-01T12:00Z'
        }] : {};
        await route.fulfill({json:mock,headers:{'access-control-allow-origin':'*'}});
      });
      await p.goto('http://127.0.0.1:8042/private-hq/dist/');
      await p.waitForSelector('#login');
      await p.evaluate(()=>sessionStorage.setItem('hw-report',JSON.stringify({
        access_token:'fixture',refresh_token:'fixture',expires_at:Math.floor(Date.now()/1000)+3600,
        user:{id:'fixture'}
      })));
      await p.reload();
      await p.waitForSelector('#records article');
      assert.match(await p.innerText('#records'),/Infractions: Unavailable/);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await p.click('#logout');
      await p.waitForSelector('#login');
      assert.equal(await p.locator('#records article').count(),0);
      assert.deepEqual(errors,[]);
      console.log(width,'public fixture and mocked private reports passed');
      await p.close();
    }
  }finally{await b.close()}
})();
