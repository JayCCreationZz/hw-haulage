// Demo records stay in the existing hwh-v3 browser store.
const HQ = (() => {
  const body = document.getElementById('managementbody');
  const stages = ['Awaiting review','Under review','Interview scheduled','Accepted',
    'Driver induction','Probation','Active driver','Rejected'];
  const ranks = ['Driver','Senior driver'];
  let section, query = '', filter = '';
  const today = () => new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/London'});
  const ukDate = value => value ? value.split('T')[0].split('-').reverse().join('/') +
    (value.includes('T') ? ' · '+value.slice(11,16) : '') : 'Unscheduled';
  const roster = i => state.drivers.find(d => d.app === i);
  const options = (items, selected) => items.map(x =>
    `<option ${x===selected?'selected':''}>${esc(x)}</option>`).join('');
  const action = (key,label,secondary=false) =>
    `<button type="button" data-action="${key}" class="${secondary?'secondary':''}">${label}</button>`;
  const openButton = i => action('open-'+i,'View record',true);
  const status = a => `<span class="badge">${esc(a.status)}</span>`;
  const log = (a,text) => a.history.push({time:new Date().toISOString(),text});
  const due = a => a.status==='Probation' && a.end && a.end<=today();

  function init(){
    let changed = false;
    state.apps.forEach((a,i)=>{
      if (!a.ref) {
        a.ref = 'HW-'+String(i+1).padStart(4,'0');
        a.history = [];
        if (a.status==='Interview') a.status = a.interview ? stages[2] : stages[1];
        log(a,'Imported from V3.1 · '+a.status);
        changed = true;
      }
    });
    if(changed) save();
    document.getElementById('application').onsubmit = e=>{
      e.preventDefault();
      const form=e.target;
      const a=Object.fromEntries(new FormData(form));
      for(const key of Object.keys(a)) a[key]=a[key].trim();
      const result=document.getElementById('result');
      if(!a.driver || !a.discord || !a.reason){
        result.textContent='Enter a driver name, Discord username and reason.';
        return;
      }
      a.ref='HW-'+String(state.apps.length+1).padStart(4,'0');
      a.status=stages[0];
      a.history=[];
      log(a,'Application submitted · Awaiting review');
      state.apps.push(a);
      save();
      form.reset();
      result.textContent='Demo reference '+a.ref+' · Awaiting review. Track this record in Management HQ → Recruitment.';
      panel('management','overview');
    };
  }

  function timeline(apps){
    const entries=apps.flatMap(a=>a.history.map(event=>({...event,ref:a.ref})))
      .sort((x,y)=>y.time.localeCompare(x.time));
    return entries.length ? `<ol class="activity">${entries.map(e=>
      `<li><small>${esc(e.ref)} · ${new Date(e.time).toLocaleString('en-GB',{timeZone:'Europe/London'})} UK</small>${esc(e.text)}</li>`
    ).join('')}</ol>` : empty('No management activity in this browser yet.');
  }

  function row(a,i){
    const detail = a.status===stages[5] ?
      (a.end ? (due(a)?'Review due · ':'Ends ')+ukDate(a.end) : 'Set probation dates') :
      a.status===stages[2] ? ukDate(a.interview)+' UK' : a.officer || 'Unassigned';
    return `<div class="row hq-head"><div><b>${esc(a.driver)}</b>
      <small>${esc(a.ref)} · ${esc(a.sim)} · ${esc(detail)}</small></div>
      ${status(a)}${openButton(i)}</div>`;
  }

  function overview(){
    const apps=state.apps;
    const count = s=>apps.filter(a=>a.status===s).length;
    const metrics=[['Applications',apps.length,'recruit'],['Awaiting review',count(stages[0]),'waiting'],
      ['On probation',count(stages[5]),'probation'],['Drivers on roster',state.drivers.length,'drivers']];
    const tasks=apps.map((a,i)=>({a,i})).filter(({a})=>![stages[6],stages[7]].includes(a.status))
      .sort((x,y)=>Number(!!due(y.a))-Number(!!due(x.a)) || y.i-x.i);
    return `<h3>Company overview</h3><div class="metrics">${metrics.map(([title,n,key])=>
      `<button class="metric" data-action="${key}">${title}<strong>${n}</strong></button>`).join('')}</div>
      <div class="entry hq-head"><div><h3>Driver performance</h3>
      <small>Miles, infractions and delivery costs · Local records</small></div>
      <button onclick="panel('management','performance')">View deliveries</button></div>
      <div class="entry"><div class="hq-head"><h3>Recruitment desk</h3>${action('recruit','All applications',true)}</div>
      <p>${count(stages[2])} interviews scheduled · ${apps.filter(due).length} probation reviews due</p>
      ${tasks.slice(0,5).map(({a,i})=>row(a,i)).join('') || '<p>No open applications. Try the workflow with a fictional driver.</p>'}
      ${action('apply','New demo application')}</div>
      <div class="entry"><h3>Company operations</h3><p>${state.events.length} saved convoys · ${state.news.length} announcements</p>
      ${action('events','Manage convoys',true)}${action('news','Announcements',true)}</div>
      ${empty('Historical Trucky snapshot · ETS2 · 12 December 2026 · 9,808 km · 7 jobs · real mileage rank #660')}`;
  }

  function list(){
    const probation=section==='probation';
    body.innerHTML=`<div class="hq-head"><h3>${probation?'Probation reviews':'Recruitment centre'}</h3>
      ${probation?'':action('apply','New demo application')}</div>
      <div class="fields"><label>Search records<input type="search" id="hq-search" placeholder="Name, reference or officer" value="${esc(query)}"></label>
      ${probation?'':`<label>Stage<select id="hq-stage"><option value="">All stages</option>${options(stages,filter)}</select></label>`}</div>
      <div id="hq-results" aria-live="polite"></div>`;
    function update(){
      const items=state.apps.map((a,i)=>({a,i})).reverse().filter(({a})=>
        (probation ? a.status===stages[5] : !filter || a.status===filter) &&
        [a.driver,a.discord,a.ref,a.officer].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
      document.getElementById('hq-results').innerHTML=items.length ?
        items.map(({a,i})=>row(a,i)).join('') : empty(probation?'No matching drivers on probation.':'No matching applications.');
    }
    document.getElementById('hq-search').oninput=e=>{query=e.target.value;update()};
    if(!probation) document.getElementById('hq-stage').onchange=e=>{filter=e.target.value;update()};
    update();
  }

  function drivers(){
    return '<h3>Driver roster</h3>' + (state.drivers.map((d,i)=>{
      const a=state.apps[d.app];
      const trial=a?.status===stages[5];
      return `<div class="entry"><div class="hq-head"><b>${esc(d.name)}</b>${a?openButton(state.apps.indexOf(a)):''}</div>
        <small>${esc(d.game)} · ${esc(a?.ref)}</small>
        ${PerformanceDesk.summary(d)}
        <button class="secondary" data-report="${i}">Driver performance</button>
        ${trial?'Probationary driver · Awaiting approval':`<label>Rank<select data-rank="${i}">${options([...new Set([d.rank,...ranks])],d.rank)}</select></label>`}</div>`;
    }).join('') || empty('Drivers appear here when probation starts.'));
  }
  function workflow(a){
    const stage=stages.indexOf(a.status);
    if(stage===0) return action('review','Start review');
    if(stage===1 || stage===2) return `<form id="interview"><label>Interview date and time (UK)
      <input name="interview" type="datetime-local" required value="${esc(a.interview)}"></label>
      <button>${stage===1?'Schedule interview':'Reschedule interview'}</button></form>
      ${action('accept','Accept application')}${action('reject','Reject application',true)}`;
    if(stage===3) return action('induct','Start induction');
    if(stage===4 || stage===5) return `<form id="trial">
      <div class="fields"><label>Probation start<input type="date" required name="start" max="${today()}" value="${esc(a.start||today())}"></label>
      <label>Probation end<input type="date" required name="end" value="${esc(a.end)}"></label></div>
      <small>Choose dates at management discretion. The proposed two-week trial awaits confirmation.</small>
      <button>${stage===4?'Start probation':'Update dates'}</button></form>
      ${due(a)?action('approve','Approve completion'):stage===5?'<p>Approval opens on the recorded end date (UK).</p>':''}`;
    return stage===6?'<p>Probation complete · Active driver</p>':'<p>Application closed</p>';
  }

  let selected;
  function record(i,message=''){
    selected=i;
    const a=state.apps[i];
    const decision=a.status==='Rejected'?'Thank you for applying. We cannot offer you a place on this occasion.':
      stages.indexOf(a.status)>=3?'Welcome to HW Haulage! Your application has been accepted. Please arrange induction with recruitment.':'';
    body.innerHTML=`${action('back','← Back',true)}
      <div class="entry"><div class="hq-head"><h3>${esc(a.driver)}</h3>${status(a)}</div>
      <small>${esc(a.ref)} · ${esc(a.sim)} · Discord · ${esc(a.discord)}</small>
      <p>${esc(a.reason)}</p><small>Trucky · ${esc(a.trucky||'—')}<br>TrucksBook · ${esc(a.trucksbook||'—')}</small>
      ${a.interview?`<p>Interview · ${esc(ukDate(a.interview))} UK</p>`:''}
      <form id="assignment"><label>Recruitment officer<input name="officer" maxlength="80" value="${esc(a.officer)}"></label>
      <label>Staff notes<textarea name="notes" rows="3" maxlength="3000">${esc(a.notes)}</textarea></label>
      <button class="secondary">Save details</button></form></div>
      <div class="entry"><h3>Next steps</h3>${workflow(a)}
      <p role="status" id="hq-message">${esc(message)}</p>
      ${decision?`<label>Decision template · unsent<textarea rows="4" readonly>Hi ${esc(a.driver)}, ${decision} Reference ${esc(a.ref)}.</textarea></label>`:''}</div>
      <h3>Record history</h3>${timeline([a])}`;
  }

  function commit(a,description,next){
    const assignment = document.getElementById('assignment');
    if (assignment) {
      const details = new FormData(assignment);
      a.officer = details.get('officer').trim();
      a.notes = details.get('notes').trim();
    }
    if(next!==undefined) a.status=stages[next];
    log(a,description);
    save();
    record(selected,description);
  }

  body.addEventListener('submit',e=>{
    const form=e.target;
    if(!['assignment','trial','interview'].includes(form.id)) return;
    e.preventDefault();
    const a=state.apps[selected];
    const data=Object.fromEntries(new FormData(form));
    if(form.id==='assignment'){
      commit(a,'Details saved · '+(data.officer.trim()||'Unassigned'));
    }else if(form.id==='interview'){
      a.interview=data.interview;
      commit(a,'Interview scheduled · '+ukDate(a.interview)+' UK',2);
    }else{
      if(data.end<data.start){
        document.getElementById('hq-message').textContent='End date must be on or after the start date.';
        return;
      }
      a.start=data.start;
      a.end=data.end;
      if(!roster(selected)) state.drivers.push({app:selected,name:a.driver,game:a.sim,rank:'Probationary driver'});
      commit(a,'Probation · '+ukDate(a.start)+' – '+ukDate(a.end),5);
    }
  });
  body.addEventListener('change',e=>{
    if(!e.target.matches('[data-rank]')) return;
    const d=state.drivers[e.target.dataset.rank];
    d.rank=e.target.value;
    if(state.apps[d.app]) log(state.apps[d.app],'Rank changed to '+d.rank);
    save();
  });

  body.addEventListener('click',e=>{
    if(e.target.matches('[data-report]')){
      PerformanceDesk.select(Number(e.target.dataset.report));
      return panel('management','performance');
    }
    const key=e.target.closest('[data-action]')?.dataset.action;
    if(!key) return;
    if(key==='apply') return go('recruitment');
    if(key==='waiting'){
      panel('management','recruit');
      filter=stages[0];
      return list();
    }
    if(['events','news','drivers','recruit','probation'].includes(key)) return panel('management',key);
    if(key.startsWith('open-')){
      record(Number(key.slice(5)));
      body.scrollIntoView({block:'start'});
      return;
    }
    if(key==='back') return render(section,true);
    const a=state.apps[selected];
    if(key==='approve' && due(a)){
      const d=roster(selected);
      if(d) d.rank='Driver';
      else state.drivers.push({app:selected,name:a.driver,game:a.sim,rank:'Driver'});
      commit(a,'Probation approved · Active driver',6);
    }
    const transitions={review:1,accept:3,reject:7,induct:4};
    if(Object.hasOwn(transitions,key)){
      if(key==='reject' && !confirm('Reject this demo application? This closes the record.')) return;
      commit(a,stages[transitions[key]],transitions[key]);
    }
  });

  function render(key,keep=false){
    if (key !== 'links' && location.hash === '#management/integrations') history.replaceState(null,'','#management');
    if (key !== 'performance' && location.hash === '#management/performance') {
      history.replaceState(null,'','#management');
    }
    section=key;
    if(!keep) query=filter='';
    document.querySelectorAll('#management [data-section]').forEach(btn=>{
      if(btn.dataset.section===key) btn.setAttribute('aria-current','page');
      else btn.removeAttribute('aria-current');
    });
    if(key==='overview') body.innerHTML=overview();
    else if(key==='recruit'||key==='probation') list();
    else if(key==='links'){
      history.replaceState(null,'','#management/integrations');
      renderIntegrations(body);
    }
    else if(key==='performance'){
      history.replaceState(null,'','#management/performance');
      PerformanceDesk.show();
    }
    else if(key==='drivers') body.innerHTML=drivers();
    else if(key==='activity') body.innerHTML='<h3>Management activity</h3><p>Local demo history · Editable browser data</p>'+timeline(state.apps);
    else return false;
    return true;
  }
  return {init,render};
})();
