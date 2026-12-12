import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {handle} from '../supabase/functions/trucky/receiver.mjs';
import {normalise} from '../supabase/functions/trucky/normalise.mjs';

const db=new PGlite();
const users=[1,2,3].map(n=>'00000000-0000-0000-0000-00000000000'+n);
await db.exec(`
 create role anon; create role authenticated; create role service_role;
 create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as
 $$ select current_setting('test.account',true)::uuid $$;
 insert into auth.users values ('${users[0]}'),('${users[1]}'),('${users[2]}');
`);
await db.exec(await readFile('../supabase/migrations/20261212000100_trucky.sql','utf8'));
await db.exec(`
 insert into hw_private.permissions values ('${users[0]}','delivery.read.own'),('${users[1]}','delivery.read.company');
 insert into hw_private.drivers values ('11','${users[0]}','Driver A'),('22',null,'Driver B');
 set role anon;
`);
const report=async()=> (await db.query('select public.hw_report() as jobs')).rows[0].jobs;
await assert.rejects(report,/permission denied/);
const map={company:'fixtureCompany',driver:'driver.id',distance:'actual',fixedUnit:'km',
  infractions:'count',currency:'money',scale:'major',costs:{fuel:'fuel'}};
const env={HW_FIELD_MAP:JSON.stringify(map),HW_WEBHOOK_SECRET:'x'.repeat(40),
  SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'fixture'};
const request=(body,secret=env.HW_WEBHOOK_SECRET)=>new Request('https://example.invalid',{method:'POST',
  headers:{'x-hw-secret':secret,'Content-Type':'application/json'},body:JSON.stringify(body)});
const created={event:'job_created',data:{id:1,fixtureCompany:17351,driver:{id:11},planned_distance:99}};
const completed={type:'job_completed',data:{...created.data,actual:160.9344,count:0,money:'GBP',fuel:12.34}};
assert.equal(normalise(created,map).miles,null);
assert.equal(normalise(created,map).infractions,null);
assert.equal((await handle(request(created,'wrong'),env)).status,401);
assert.equal((await handle(request(created),{})).status,503);
assert.equal((await handle(request({...created,data:{...created.data,fixtureCompany:7}}),env)).status,422);
assert.equal((await handle(request({...completed,data:{...completed.data,actual:-1}}),env)).status,422);
await db.exec('reset role; set role service_role');
async function post(body){
  const response=await handle(request(body),env,async(url,opts)=>{
    const {payload}=JSON.parse(opts.body);
    await db.query('select public.hw_ingest($1::jsonb)',[JSON.stringify(payload)]);
    return {ok:true};
  });
  assert.equal(response.status,204);
}
await post(created);
await post(completed);
await post(completed);
await post(created);
const second={...created,data:{...created.data,id:2,driver:{id:22}}};
await post(second);
await post({...created,data:{...created.data,id:3,driver:{id:33}}});
const as=async i=>db.exec(`reset role;set role authenticated;set test.account='${users[i]}'`);
await as(0);
await assert.rejects(db.query('select * from hw_private.jobs'),/permission denied/);
await assert.rejects(db.query("select public.hw_ingest('{}')"),/permission denied/);
const mine=await report();
assert.equal(mine.length,1);
assert.equal(mine[0].stage,'job_completed');
assert.equal(mine[0].miles,100);
assert.deepEqual(mine[0].costs,{fuel:1234});
await as(1);
assert.equal((await report()).length,2);
await as(2);
await assert.rejects(report,/Access not granted/);
await db.exec('reset role;set role service_role');
await post({...second,event:'job_deleted'});
await post(second);
await as(1);
assert.equal((await report()).length,1);
await db.close();
console.log('Webhook, mapping, replay, deletion, grants and driver isolation passed');
