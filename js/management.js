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
      <div class="hq-head">${action('drivers','Manage drivers',true)}${action('media','Review media',true)}</div>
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

  const routes={
    drivers:'#management/drivers',media:'#management/media',
    links:'#management/integrations',performance:'#management/performance'
  };
  const route=()=>Object.keys(routes).find(key=>routes[key]===location.hash);
  const duties=['Driver Manager','Media Manager'];

  function team(role){
    const names=state.drivers.filter(d=>d.duties?.includes(role)).map(d=>esc(d.name));
    return `<small>Assigned staff · ${names.join(', ')||'Unassigned'}</small>`;
  }

  function drivers(){
    body.innerHTML=`<h3>Driver Manager</h3><div id="driver-team">${team(duties[0])}</div>
      <div class="fields">
        <label>Search roster<input id="roster-query" type="search" placeholder="Driver or reference"></label>
        <label>Show<select id="roster-type"><option>All drivers</option>${options(['On probation','Active',...duties])}</select></label>
      </div>
      <small>Demo roles are separate from rank. Assigning a role does not grant account access.</small>
      <div id="roster-list"></div>`;
    const search=body.querySelector('#roster-query');
    const group=body.querySelector('#roster-type');
    function update(){
      const rows=state.drivers.map((d,i)=>{
        const a=state.apps[d.app];
        const trial=a?.status===stages[5];
        const term=search.value.trim().toLowerCase();
        if(![d.name,a?.ref].some(v=>String(v||'').toLowerCase().includes(term))) return '';
        if(group.value!=='All drivers' && group.value!==(trial?'On probation':'Active')
            && !d.duties?.includes(group.value)) return '';
        return `<div class="entry">
          <div class="hq-head"><b>${esc(d.name)}</b><span class="badge">${trial?'On probation':'Active'}</span></div>
          <small>${esc(d.game)} · ${esc(a?.ref)}</small>
          ${PerformanceDesk.summary(d)}
          ${a?openButton(d.app):''}
          <button class="secondary" data-report="${i}">Driver performance</button>
          ${trial?`<p>Probationary driver · Review ${esc(ukDate(a.end))}</p>`:
            `<label>Rank<select data-rank="${i}">${options([...new Set([d.rank,...ranks])],d.rank)}</select></label>`}
          <fieldset class="duties"><legend>Demo staff roles</legend>
          ${duties.map(role=>`<label><input type="checkbox" data-duty="${i}" value="${role}"
            ${d.duties?.includes(role)?'checked':''}> ${role}</label>`).join('')}
          </fieldset></div>`;
      }).join('');
      body.querySelector('#roster-list').innerHTML=rows || (state.drivers.length
        ? empty('No drivers match these filters.')
        : empty('Drivers appear here when probation starts.')+action('recruit','Open recruitment'));
    }
    search.oninput=group.onchange=update;
    body.querySelector('#roster-list').addEventListener('duties-changed',()=>{
      body.querySelector('#driver-team').innerHTML=team(duties[0]);
      if(duties.includes(group.value)) update();
    });
    update();
  }

  function media(){
    const photos=[...document.querySelectorAll('#fleet .card')].map(card=>{
      const img=card.querySelector('img');
      return {src:img.getAttribute('src'),title:card.querySelector('h3').textContent};
    });
    const statuses=['Unreviewed','In review','Approved','Changes requested'];
    const details=photo=>state.media?.[photo.src]||{caption:photo.title,status:statuses[0]};
    body.innerHTML=`<h3>Media Manager</h3>${team(duties[1])}
      <p>Review fleet photographs and record driver credits. Changes stay in this browser. Approval does not publish to the website.</p>
      <label>Review status<select id="media-filter"><option>All photos</option>${options(statuses)}</select></label>
      <div id="media-content"></div>`;
    const filter=body.querySelector('#media-filter');
    const content=body.querySelector('#media-content');
    function list(message=''){
      const cards=photos.map((photo,i)=>{
        const item=details(photo);
        if(filter.value!=='All photos' && item.status!==filter.value) return '';
        return `<article class="card"><img src="${photo.src}" alt="${esc(photo.title)}">
          <div><span class="badge">${esc(item.status)}</span>
          <h4>${esc(item.caption)}</h4><small>Driver · ${esc(item.credit||'Uncredited')}</small>
          <button type="button" data-photo="${i}">Review photo ${i+1}</button></div></article>`;
      }).join('');
      content.innerHTML=`<p role="status">${esc(message)}</p><div class="media-grid">${cards||empty('No photos at this stage.')}</div>`;
      content.querySelectorAll('[data-photo]').forEach(btn=>btn.onclick=()=>edit(photos[btn.dataset.photo]));
    }
    function edit(photo){
      const item=details(photo);
      filter.disabled=true;
      content.innerHTML=`<form class="entry media-editor">
        <img src="${photo.src}" alt="${esc(photo.title)}">
        <label>Caption<input name="caption" maxlength="120" required value="${esc(item.caption)}"></label>
        <label>Driver credit<input name="credit" maxlength="80" value="${esc(item.credit)}" placeholder="Leave blank if unknown"></label>
        <label>Decision<select name="decision">${options(statuses,item.status)}</select></label>
        <label>Review notes<textarea name="notes" rows="3" maxlength="600">${esc(item.notes)}</textarea></label>
        <button>Save review</button><button type="button" class="secondary">Cancel</button>
      </form>`;
      const form=content.querySelector('form');
      form.scrollIntoView({block:'start'});
      form.querySelector('.secondary').onclick=()=>{filter.disabled=false;list()};
      form.elements.caption.oninput=e=>e.target.setCustomValidity(e.target.value.trim()?'':'Enter a caption.');
      form.onsubmit=e=>{
        e.preventDefault();
        const data=new FormData(form);
        const caption=data.get('caption').trim();
        if(!caption) return;
        const status=data.get('decision');
        state.media??={};
        state.media[photo.src]={caption,status,credit:data.get('credit').trim(),notes:data.get('notes').trim()};
        state.mediaHistory??=[];
        state.mediaHistory.push({time:new Date().toISOString(),text:photo.title+' · '+status});
        save();
        filter.disabled=false;
        list('Review saved locally · '+status);
        content.scrollIntoView({block:'start'});
      };
    }
    filter.onchange=()=>list();
    list();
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
    if(e.target.matches('[data-duty]')){
      const d=state.drivers[e.target.dataset.duty];
      const duties=new Set(d.duties||[]);
      const role=e.target.value;
      if(e.target.checked) duties.add(role);
      else duties.delete(role);
      d.duties=[...duties];
      const a=state.apps[d.app];
      if(a) log(a,(e.target.checked?'Assigned ':'Removed ')+role);
      save();
      e.target.dispatchEvent(new Event('duties-changed',{bubbles:true}));
      return;
    }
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
    if(['media','events','news','drivers','recruit','probation'].includes(key)) return panel('management',key);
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
    const hash=routes[key];
    if(hash && location.hash!==hash) history.replaceState(null,'',hash);
    else if(!hash && route()) history.replaceState(null,'','#management');
    section=key;
    if(!keep) query=filter='';
    document.querySelectorAll('#management [data-section]').forEach(btn=>{
      if(btn.dataset.section===key) btn.setAttribute('aria-current','page');
      else btn.removeAttribute('aria-current');
    });
    if(key==='overview') body.innerHTML=overview();
    else if(key==='recruit'||key==='probation') list();
    else if(key==='links'){
      renderIntegrations(body);
    }
    else if(key==='performance'){
      PerformanceDesk.show();
    }
    else if(key==='drivers') drivers();
    else if(key==='media') media();
    else if(key==='activity') body.innerHTML='<h3>Management activity</h3><p>Local demo history · Editable browser data</p>'+timeline([...state.apps,{ref:'Media Manager',history:state.mediaHistory||[]}]);
    else return false;
    return true;
  }
  return {init,render,route};
})();
