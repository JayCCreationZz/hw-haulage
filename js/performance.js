// Browser-only delivery reports. Examples are kept outside the roster and storage.
const PerformanceDesk = (() => {
  const body = document.getElementById('managementbody');
  const games = ['ETS2','ATS'];
  const currencies = ['GBP','EUR','USD'];
  const categories = ['Fuel','Tolls','Repairs','Other'];
  const offences = ['Speeding','Collision','Red light','Fatigue','Wrong way','Other'];
  const statuses = ['In progress','Completed'];
  const examples = [
    {name:'Example driver A',rank:'Fictional example',deliveries:[
      {game:'ETS2',route:'Exeter → Bristol',date:'2026-12-12',status:'In progress',miles:62.5,
        currency:'GBP',costs:[8500,0,0,0],incidents:[{type:'Speeding',fine:5000,note:'Approach to the depot'}]},
      {game:'ETS2',route:'Plymouth → Exeter',date:'2026-12-10',status:'Completed',miles:46,
        currency:'GBP',costs:[6300,250,0,0],incidents:[]}
    ]},
    {name:'Example driver B',rank:'Fictional example',deliveries:[
      {game:'ATS',route:'Portland → Seattle',date:'2026-12-09',status:'Completed',miles:175,
        currency:'USD',costs:[12150,500,1800,0],incidents:[]}
    ]}
  ];
  const today = () => new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/London'});
  const miles = n => n.toLocaleString('en-GB',{maximumFractionDigits:2})+' mi';
  const money = (n,currency) => (n/100).toLocaleString('en-GB',{style:'currency',currency});
  const sum = nums => nums.reduce((a,b)=>a+b,0);
  const fines = job => sum(job.incidents.map(x=>x.fine));
  const cost = job => sum(job.costs)+fines(job);
  const options = (values,current) => values.map(x=>
    `<option ${current===x?'selected':''}>${esc(x)}</option>`).join('');
  let selectedDriver, driverIndex, game='', status='', month='';
  const drivers = () => [...state.drivers,...examples];
  const driver = () => drivers()[driverIndex];
  const sample = () => examples.includes(driver());

  function totals(jobs){
    if(!jobs.length) return ['—','—','—'];
    const amounts = currencies.filter(c=>jobs.some(j=>j.currency===c)).map(c=>
      money(sum(jobs.filter(j=>j.currency===c).map(cost)),c));
    return [miles(sum(jobs.map(j=>j.miles))),sum(jobs.map(j=>j.incidents.length)),amounts.join(' · ')];
  }

  function summary(d){
    if(!d.deliveries?.length) return '<small>No deliveries recorded</small>';
    const [distance,count,amount]=totals(d.deliveries);
    return `<p>${distance} · Infractions: ${count} · Costs: ${amount}</p>`;
  }

  function select(i){
    driverIndex=i;
    selectedDriver=driver();
    game=status=month='';
  }

  function show(){
    driverIndex=drivers().indexOf(selectedDriver);
    if(driverIndex<0 || (sample() && state.drivers.length && !document.getElementById("performance"))) select(0);
    body.innerHTML=`<div id="performance">
      <div class="hq-head"><h3>Driver performance</h3><span class="badge">Manual data · Trucky not connected</span></div>
      <div class="fields">
        <label>Driver<select id="report-driver">${drivers().map((d,i)=>
          `<option value="${i}" ${i===driverIndex?'selected':''}>${esc(d.name)} · ${esc(state.apps[d.app]?.ref || d.rank)}</option>`
        ).join('')}</select></label>
        <label>Simulator<select id="report-game"><option value="">All games</option>${options(games,game)}</select></label>
        <label>Delivery status<select id="report-status"><option value="">All deliveries</option>${options(statuses,status)}</select></label>
        <label>Start month<input id="report-month" type="month" value="${esc(month)}"></label>
      </div>
      <div id="report-results" aria-live="polite"></div></div>`;
    const field = id=>document.getElementById('report-'+id);
    field('driver').onchange=e=>{select(Number(e.target.value));show()};
    for(const id of ['game','status','month']) field(id).onchange=()=>{
      game=field('game').value;
      status=field('status').value;
      month=field('month').value;
      report();
    };
    report();
  }

  function report(){
    const d=driver();
    const history=(d.deliveries||[]).map((job,i)=>({job,i})).reverse()
      .filter(({job:j})=>(!game||game===j.game)&&(!status||status===j.status)&&j.date.startsWith(month))
      .sort((a,b)=>b.job.date.localeCompare(a.job.date));
    const jobs=history.map(r=>r.job);
    const values=[jobs.length,...totals(jobs)];
    document.getElementById('report-results').innerHTML=`
      <div class="hq-head"><div><h3>${esc(d.name)}</h3><small>${esc(d.rank)}</small></div>
        <button data-job="new">Record delivery</button></div>
      ${sample()?'<p class="notice">Fictional example. Changes reset on refresh. Onboard a demo driver in Recruitment to keep local records.</p>':''}
      <div class="metrics">${['Deliveries','Distance','Infractions','Total costs'].map((label,i)=>
        `<div class="metric">${label}<strong>${esc(values[i])}</strong></div>`).join('')}</div>
      <small>Totals include miles and costs recorded so far for matching jobs. Fines are included once. Currencies stay separate.</small>
      <div class="hq-head"><h3>Delivery history</h3>
        ${game||status||month?'<button class="secondary" id="clear-report">Clear filters</button>':''}</div>
      ${history.map(({job,i})=>delivery(job,i)).join('')||empty('No matching deliveries.')}
    `;
    const results=document.getElementById('report-results');
    results.querySelectorAll('[data-job]').forEach(btn=>btn.onclick=()=>edit(btn.dataset.job));
    const clear=document.getElementById('clear-report');
    if(clear) clear.onclick=()=>{select(driverIndex);show()};
  }

  function delivery(j,i){
    return `<article class="entry">
      <div class="hq-head"><div><b>${esc(j.route)}</b>
        <small>${esc(j.game)} · ${esc(j.date.split('-').reverse().join('/'))}</small></div>
        <span class="badge">${esc(j.status)}</span></div>
      <div class="hq-head"><p>${miles(j.miles)} · Infractions: ${j.incidents.length} · ${money(cost(j),j.currency)}</p>
        <button class="secondary" data-job="${i}">Update delivery</button></div>
      <details><summary>Costs and infractions</summary>
        <dl>${[...categories,'Fines'].map((c,k)=>
          `<div><dt>${c}</dt><dd>${money([...j.costs,fines(j)][k],j.currency)}</dd></div>`).join('')}</dl>
        ${j.incidents.map(x=>`<p><b>${esc(x.type)}</b> · ${money(x.fine,j.currency)}<br>${esc(x.note)}</p>`).join('')||'<p>No infractions recorded.</p>'}
        ${j.updated?`<small>Last edited · ${new Date(j.updated).toLocaleString('en-GB',{timeZone:'Europe/London'})} UK</small>`:''}
      </details></article>`;
  }

  const amountField=(label,value=0)=>`<label>${label}
    <input type="number" name="${label}" value="${value/100}" required min="0" max="99999999" step="0.01"></label>`;

  function edit(key){
    const d=driver();
    const fresh=key==='new';
    const job=fresh?{date:today(),game:game || (games.includes(d.game) ? d.game : 'ETS2'),
      currency:'GBP',costs:[],incidents:[]}:d.deliveries[key];
    const root=document.getElementById('performance');
    root.innerHTML=`<h3 tabindex="-1">${fresh?'Record':'Update'} delivery · ${esc(d.name)}</h3>
      <small>${sample()?'Fictional example · Resets on refresh':'Manual demo entry · Stored on this browser'}</small>
      <form class="entry" autocomplete="off">
        <label>Route<input required name="route" maxlength="120" placeholder="Exeter → Bristol" value="${esc(job.route)}"></label>
        <div class="fields">
          <label>Start date<input type="date" name="date" max="${today()}" value="${esc(job.date)}" required></label>
          <label>Simulator<select name="game">${options(games,job.game)}</select></label>
          <label>Status<select name="status">${options(statuses,job.status)}</select></label>
          <label>Miles driven so far<input type="number" name="miles" required min="0" max="999999" step="0.01" value="${esc(job.miles)}"></label>
        </div>
        <h4>Delivery costs</h4>
        <label>Currency for all costs and fines<select name="currency">${options(currencies,job.currency)}</select></label>
        <div class="fields">${categories.map((c,i)=>amountField(c,job.costs[i])).join('')}</div>
        <h4>Infractions</h4>
        <div id="incident-list"></div>
        <button type="button" id="add-incident" class="secondary">Add infraction</button>
        <p id="job-total" aria-live="polite"></p>
        <button>Save delivery</button>
        <button type="button" id="cancel-job" class="secondary">Cancel</button>
      </form>`;
    root.querySelector('h3').focus();
    const form=root.querySelector('form');
    const list=form.querySelector('#incident-list');
    const cents=input=>Math.round(Number(input.value)*100);
    function read(){
      const fields=form.elements;
      return {
        route:fields.route.value.trim(),date:fields.date.value,game:fields.game.value,
        miles:Number(fields.miles.value),status:fields.status.value,currency:fields.currency.value,
        costs:categories.map(c=>cents(fields[c])),
        incidents:[...list.children].map(row=>({
          type:row.querySelector('select').value,
          fine:cents(row.querySelector('input')),
          note:row.querySelector('textarea').value.trim()
        }))
      };
    }
    function recalculate(){
      const j=read();
      form.querySelector('#job-total').textContent='Total including fines · '+money(cost(j),j.currency);
    }
    function incident(x={}){
      const row=document.createElement('fieldset');
      row.innerHTML=`<div class="fields">
        <label>Infraction<select>${options(offences,x.type)}</select></label>${amountField('Fine',x.fine)}
        </div><label>Details<textarea maxlength="500" rows="2">${esc(x.note)}</textarea></label>
        <button type="button" class="secondary">Remove infraction</button>`;
      row.querySelector('button').onclick=()=>{row.remove();recalculate()};
      list.append(row);
    }
    job.incidents.forEach(incident);
    form.querySelector('#add-incident').onclick=()=>{incident();list.lastChild.querySelector('select').focus()};
    form.querySelector('#cancel-job').onclick=show;
    form.oninput=recalculate;
    recalculate();
    form.elements.route.oninput=e=>e.target.setCustomValidity(e.target.value.trim()?'':'Enter a route.');
    form.onsubmit=e=>{
      e.preventDefault();
      const data=read();
      if(!data.route) return;
      data.updated=new Date().toISOString();
      d.deliveries ??= [];
      if(fresh) d.deliveries.push(data);
      else d.deliveries[key]=data;
      if(!sample()){
        const a=state.apps[d.app];
        if(a) a.history.push({time:data.updated,text:(fresh?'Recorded':'Updated')+' delivery · '+data.route+' · '+miles(data.miles)+' · '+money(cost(data),data.currency)+' · Infractions: '+data.incidents.length});
        save();
      }
      select(driverIndex);
      show();
      document.getElementById('report-driver').focus();
    };
  }
  return {show,select,summary};
})();
