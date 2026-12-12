import { normalise } from './normalise.mjs';

export async function handle(request,env,send) {
  const reply=status=>new Response(null,{status});
  if (request.method!=='POST') return reply(405);
  const {HW_WEBHOOK_SECRET:secret,HW_FIELD_MAP:map,SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:key}=env;
  if (!secret || secret.length<32 || !map || !url || !key) return reply(503);
  if (request.headers.get('x-hw-secret')!==secret) return reply(401);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415);
  let job;
  try {
    const decoder=new TextDecoder();
    let raw='', size=0;
    for await (const chunk of request.body) {
      if ((size+=chunk.length)>131072) return reply(413);
      raw+=decoder.decode(chunk,{stream:true});
    }
    job=normalise(JSON.parse(raw+decoder.decode()),JSON.parse(map));
  } catch {return reply(422)}
  if (!job) return reply(204);
  try {
    const result=await send(url+'/rest/v1/rpc/hw_ingest',{
      method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({payload:job}),signal:AbortSignal.timeout(8000)
    });
    return reply(result.ok?204:503);
  } catch {return reply(503)}
}
