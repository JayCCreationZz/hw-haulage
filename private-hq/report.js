import {createClient} from '@supabase/supabase-js';
const authClient=createClient(PROJECT_URL,PUBLISHABLE_KEY,{
  auth:{flowType:'pkce',storageKey:'hw-report',storage:sessionStorage,detectSessionInUrl:false}
});
const el=id=>document.getElementById(id);
const status=text=>{el('status').textContent=text};
const callback=location.origin+location.pathname;
const code=new URL(location.href).searchParams.get('code');
history.replaceState(null,'',callback);
let rows=[],generation=0;
function clear(){
  generation++;
  rows=[];
  el('records').replaceChildren();
  el('driver').replaceChildren();
  el('reports').hidden=true;
}
function add(parent,tag,text){
  const node=document.createElement(tag);
  if(text!=null) node.textContent=text;
  parent.append(node);
  return node;
}
function render(){
  const root=el('records');
  root.replaceChildren();
  const jobs=rows.filter(j=>j.driver_id===el('driver').value);
  const total=field=>jobs.every(j=>j[field]!=null)
    ? Number(jobs.reduce((n,j)=>n+Number(j[field]),0).toFixed(2)) : 'Unavailable';
  add(root,'p',jobs.length+' deliveries · Miles: '+total('miles')+' · Infractions: '+total('infractions'));
  for(const job of jobs){
    const card=add(root,'article');
    card.className='entry';
    add(card,'h3',job.route||'Job '+job.id);
    add(card,'small',[job.game,job.stage==='job_completed'?'Completed':'Started',
      'Received '+new Date(job.received_at).toLocaleString('en-GB',{timeZone:'Europe/London'})+' UK'].filter(Boolean).join(' · '));
    add(card,'p','Miles: '+(job.miles??'Unavailable')+' · Infractions: '+(job.infractions??'Unavailable'));
    const money=n=>(n/100).toLocaleString('en-GB',{style:'currency',currency:job.currency});
    const costs=['fuel','tolls','repairs','fines','other'];
    add(card,'p',costs.map(k=>k+': '+(job.costs?.[k]==null?'Unavailable':money(job.costs[k]))).join(' · '));
    if(costs.every(k=>job.costs?.[k]!=null))
      add(card,'strong','Total costs '+money(costs.reduce((n,k)=>n+job.costs[k],0)));
  }
}
async function refresh(){
  const previous=el('driver').value;
  clear();
  const ticket=generation;
  status('Checking report permission…');
  const {data,error}=await authClient.rpc('hw_report');
  if(ticket!==generation) return;
  if(error||!Array.isArray(data)) return status('Report unavailable. Check your company permissions and connection.');
  if(!data.length) return status('No linked deliveries available.');
  rows=data;
  const drivers=new Map(rows.map(j=>[j.driver_id,j.display_name]));
  for(const [id,name] of drivers) add(el('driver'),'option',name+' · '+id).value=id;
  if(drivers.has(previous)) el('driver').value=previous;
  el('reports').hidden=false;
  status('Stored webhook records · Latest 500 accessible deliveries. Refresh to check for new events.');
  render();
}
el('driver').onchange=render;
el('refresh').onclick=refresh;
el('login').onclick=async()=>{
  const {error}=await authClient.auth.signInWithOAuth({provider:'discord',options:{redirectTo:callback}});
  if(error) status('Discord sign-in unavailable.');
};
function signedOut(){
  clear();
  el('controls').hidden=false;
  el('session').hidden=true;
  status('Sign in to check your company permissions.');
}
el('logout').onclick=async()=>{
  signedOut();
  await authClient.auth.signOut({scope:'local'});
  sessionStorage.removeItem('hw-report');
};
authClient.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT') signedOut()});
async function start(){
  if(code){
    const {error}=await authClient.auth.exchangeCodeForSession(code);
    if(error){signedOut();status('Sign-in expired. Please try again.');return}
  }
  const {data}=await authClient.auth.getSession();
  if(!data.session) return signedOut();
  el('session').hidden=false;
  await refresh();
}
start().catch(()=>{signedOut();status('Unable to connect to the report service.')});
