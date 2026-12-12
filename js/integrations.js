// Set only after the separate reports deployment and OAuth checks pass.
const reportsURL = '';

function renderIntegrations(root) {
  root.innerHTML = `
    <h3>Company integrations</h3>
    <div class="entry">
      <div class="hq-head"><h4>Trucky · HW Haulage #17351</h4><span class="badge">No live feed</span></div>
      <p>Job starts and completions can be received through a company webhook. Actual distance, infractions and costs need confirmed fields.</p>
      <button type="button" id="try-import">Test a fictional delivery</button>
      <div id="import-result" role="status"></div>
    </div>
    <div class="entry">
      <h4>Private driver reports</h4>
      <p>Discord sign-in identifies a user. A separate company permission determines which driver reports they can open.</p>
      <div id="report-link"></div>
    </div>
    <h3>External platforms</h3>${platforms}`;
  const link=root.querySelector('#report-link');
  if (reportsURL && new URL(reportsURL).protocol==='https:') {
    const a=document.createElement('a');
    a.className='btn';
    a.href=reportsURL;
    a.textContent='Open private reports';
    link.append(a);
  } else link.textContent='Supabase and Discord are awaiting setup.';
  root.querySelector('#try-import').onclick=async()=>{
    const result=root.querySelector('#import-result');
    try {
      const {normalise}=await import('../supabase/functions/trucky/normalise.mjs');
      const demo={event:'job_completed',data:{id:101,company:17351,driver:7,
        actual:160.9344,offences:1,fuel:45,fines:20}};
      const job=normalise(demo,{company:'company',driver:'driver',distance:'actual',
        fixedUnit:'km',infractions:'offences',fixedCurrency:'GBP',scale:'major',
        costs:{fuel:'fuel',fines:'fines'}});
      result.textContent='Fictional test · '+job.miles+' miles · Infractions: '+job.infractions+
        ' · Fuel £'+job.costs.fuel/100+' · Fines £'+job.costs.fines/100+
        '. Tested locally. No provider contacted or record saved.';
    } catch {
      result.textContent='Test unavailable. Open the hosted version and try again.';
    }
  };
}
