function showPage() {
  if (location.hash === '#rules') history.replaceState(null, '', '#portal/handbook');
  const handbook = location.hash === '#portal/handbook';
  const id = handbook ? 'portal' : location.hash.slice(1);
  const page = document.getElementById(id);
  const current = page?.matches('.page') ? page : document.getElementById('home');
  document.querySelectorAll('.page').forEach(el => el.classList.toggle('active', el === current));
  if (handbook) panel('portal', 'handbook');
  else if (id === 'portal' && document.querySelector('#portalbody .handbook-content')) {
    panel('portal', 'overview');
  }
  window.scrollTo(0, 0);
}
function go(id) {
  location.hash = id;
  showPage();
}
window.addEventListener('hashchange', showPage);
function zoom(el){document.getElementById('large').src=el.src;document.getElementById('photo').showModal()}const platforms="<a class=\"btn secondary\" target=\"_blank\" rel=\"noopener\" href=\"https://hub.truckyapp.com/company/17351\">Trucky \u2197</a><a class=\"btn secondary\" target=\"_blank\" rel=\"noopener\" href=\"https://trucksbook.eu/company/185417\">TrucksBook \u2197</a><a class=\"btn secondary\" target=\"_blank\" rel=\"noopener\" href=\"https://truckersmp.com/vtc/68493\">TruckersMP \u2197</a><a class=\"btn secondary\" target=\"_blank\" rel=\"noopener\" href=\"https://vtc.haulmp.com/Exeter\">HaulMP \u2197</a><a class=\"btn secondary\" target=\"_blank\" rel=\"noopener\" href=\"https://discord.gg/BExCCFY2c\">Discord \u2197</a>";let state={apps:[],drivers:[],events:[],news:[],profile:{},attendance:[]};try{Object.assign(state,JSON.parse(localStorage.getItem('hwh-v3')||'{}'))}catch(e){}
function save(){try{localStorage.setItem('hwh-v3',JSON.stringify(state))}catch(e){alert('Storage unavailable. Changes will be lost on reload.')}}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const card=(t,v)=>`<div class="card"><div><h3>${t}</h3><span class="stat">${v}</span></div></div>`;const empty=t=>`<p class="notice">${t}</p>`;const statuses=['Awaiting review','Interview','Accepted','Rejected','Probation','Active driver'];function changeApp(i,k,v){state.apps[i][k]=v;save();panel('management','recruit')}
function promote(i){let a=state.apps[i];if(!(a.status==='Accepted' && !state.drivers.some(d=>d.app===i)))return;if(!state.drivers.some(d=>d.app===i))state.drivers.push({app:i,name:a.driver,rank:'Probationary driver',game:a.sim});a.status='Probation';save();panel('management','recruit')}
function add(kind,form){let o=Object.fromEntries(new FormData(form));state[kind].push(o);save();panel('management',kind);return false}
function attend(i){state.attendance=state.attendance.includes(i)?state.attendance.filter(x=>x!==i):[...state.attendance,i];save();panel('portal','events')}
function panel(p,k){
  if (p === 'portal' && k !== 'handbook' && location.hash === '#portal/handbook') {
    history.replaceState(null, '', '#portal');
  }
  if (p === 'portal' && k === 'handbook') {
    document.getElementById('portalbody').replaceChildren(
      document.getElementById('handbook').content.cloneNode(true)
    );
    return;
  }
  let m=p==='management',h='';
if(k==='overview'){h='<h3>'+ (m?'Company overview':'Welcome to your driver hub')+'</h3><div class="cards">'+(m?card('Applications',state.apps.length)+card('Demo drivers',state.drivers.length)+card('Upcoming events',state.events.length):card('Personal mileage','—')+card('Personal jobs','—')+card('Convoys joined',state.attendance.length))+'</div>'+empty(m?'Trucky company snapshot · ETS2 · 12 December 2026: 9,808 km, 7 jobs, rank #660. Not live.':'Personal Trucky account not connected. Company totals are not personal mileage.');}
if(k==='recruit'){h='<h3>Application pipeline</h3>'+ (state.apps.map((a,i)=>`<div class="entry"><h3>${esc(a.driver)}</h3><p>${esc(a.discord)} · ${esc(a.sim)}<br>${esc(a.reason)}</p><label>Status</label><select onchange="changeApp(${i},'status',this.value)">${statuses.map(x=>`<option ${a.status===x?'selected':''}>${x}</option>`).join('')}</select><label>Interview date</label><input type="datetime-local" value="${esc(a.interview)}" onchange="changeApp(${i},'interview',this.value)"><label>Staff notes</label><textarea onchange="changeApp(${i},'notes',this.value)">${esc(a.notes)}</textarea><button ${(a.status==='Accepted' && !state.drivers.some(d=>d.app===i))?'':'disabled'} onclick="promote(${i})">Start onboarding</button></div>`).join('')||empty('No applications. Submit a fictional application from Recruitment.'));}
if(k==='drivers'){h='<h3>Driver roster</h3>'+(state.drivers.map((d,i)=>`<div class="entry"><b>${esc(d.name)}</b><p>${esc(d.game)}</p><label>Rank</label><select onchange="state.drivers[${i}].rank=this.value;save()">${['Probationary driver','Driver','Senior driver'].map(x=>`<option ${d.rank===x?'selected':''}>${x}</option>`).join('')}</select></div>`).join('')||empty('No demo drivers onboarded.'));}
if(k==='profile'){h=`<h3>My profile</h3><form onsubmit="state.profile=Object.fromEntries(new FormData(this));save();panel('portal','profile');return false"><label>Display name</label><input name="name" value="${esc(state.profile.name)}"><label>Truck name</label><input name="truck" value="${esc(state.profile.truck)}"><label>Trucky profile URL</label><input name="trucky" value="${esc(state.profile.trucky)}"><button>Save local profile</button></form>`;}
if(k==='jobs')h='<h3>Delivery history</h3>'+empty('No personal job records available until authorised Trucky connection.')+platforms;
if(k==='events'){h='<h3>Convoy calendar</h3>'+(m?`<form onsubmit="return add('events',this)"><label>Event name</label><input name="title" required><label>Date and time (UK)</label><input name="date" type="datetime-local" required><label>Simulator</label><select name="game"><option>ETS2</option><option>ATS</option></select><label>Route</label><input name="route" required><button>Create demo convoy</button></form>`:'')+(state.events.map((e,i)=>`<div class="entry"><b>${esc(e.title)}</b><p>${esc(e.date)} UK · ${esc(e.game)} · ${esc(e.route)}</p>${m?'<span class="muted">Demo event</span>':`<button onclick="attend(${i})">${state.attendance.includes(i)?'Cancel RSVP':'Join convoy'}</button>`}</div>`).join('')||empty('No demo convoys scheduled.'));}
if(k==='news'){h='<h3>Company announcements</h3>'+(m?`<form onsubmit="return add('news',this)"><label>Title</label><input name="title" required><label>Message</label><textarea name="message" required></textarea><button>Publish locally</button></form>`:'')+(state.news.map(n=>`<div class="entry"><b>${esc(n.title)}</b><p>${esc(n.message)}</p></div>`).join('')||empty('No announcements yet.'));}
if(k==='livery')h='<h3>Driver resources</h3>'+empty('Livery downloads require company approval and supplied files. No files have been added.');
if(k==='roles')h='<h3>Proposed permission structure</h3><p>Owner / Director — full administration</p><p>Recruitment Manager — applications, interviews and onboarding</p><p>Event Manager — convoys</p><p>Driver — personal dashboard</p>'+empty('These roles are proposed; access restrictions are not enforced in this demo.');
if(k==='links')h='<h3>External platforms</h3>'+platforms+empty('Links only. No API or Discord authentication connected.');document.getElementById(p+'body').innerHTML=h;}document.getElementById('application').onsubmit=e=>{e.preventDefault();state.apps.push({...Object.fromEntries(new FormData(e.target)),status:'Awaiting review'});save();e.target.reset();document.getElementById('result').textContent='Demo application added in this browser. Open Management HQ → Recruitment.';panel('management','recruit')};
if (location.hash !== '#portal/handbook') panel('portal','overview');
panel('management','overview');
showPage();
document.querySelector('#application fieldset').disabled = false;
