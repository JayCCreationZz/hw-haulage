-- No direct browser access, including authenticated Supabase users.
create schema if not exists hw_private;
revoke all on schema hw_private from public, anon, authenticated;
create table hw_private.permissions (
  account uuid references auth.users(id) on delete cascade,
  permission text check (permission in ('delivery.read.company','delivery.read.own')),
  primary key(account, permission)
);
create table hw_private.drivers (
  trucky_id text primary key,
  account uuid unique references auth.users(id) on delete set null,
  display_name text not null check (length(display_name) between 1 and 80)
);
create table hw_private.jobs (
  id text primary key,
  driver_id text not null,
  stage text not null check (stage in ('job_created','job_completed','job_cancelled','job_deleted')),
  route text,
  game text,
  miles numeric,
  infractions integer,
  currency text,
  costs jsonb,
  received_at timestamptz not null default now()
);
create table hw_private.audit (
  recorded_at timestamptz not null default now(),
  actor uuid,
  operation text not null,
  job text
);
alter table hw_private.permissions enable row level security;
alter table hw_private.drivers enable row level security;
alter table hw_private.jobs enable row level security;
alter table hw_private.audit enable row level security;

create function public.hw_ingest(payload jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  insert into hw_private.jobs as j(id,driver_id,stage,route,game,miles,infractions,currency,costs)
  values (payload->>'id',payload->>'driver',payload->>'stage',payload->>'route',
    payload->>'game',(payload->>'miles')::numeric,(payload->>'infractions')::integer,
    payload->>'currency',nullif(payload->'costs','null'::jsonb))
  on conflict (id) do update set
    stage=excluded.stage, received_at=now(),
    route=case when excluded.stage!='job_deleted' then coalesce(excluded.route,j.route) end,
    game=case when excluded.stage!='job_deleted' then coalesce(excluded.game,j.game) end,
    miles=excluded.miles, infractions=excluded.infractions,
    currency=excluded.currency, costs=excluded.costs
  where j.driver_id=excluded.driver_id and j.stage<>excluded.stage
    and (j.stage='job_created' or excluded.stage='job_deleted');
  if not found then return false; end if;
  insert into hw_private.audit(operation,job) values(payload->>'stage',payload->>'id');
  return true;
end $$;
revoke all on function public.hw_ingest(jsonb) from public,anon,authenticated;
grant execute on function public.hw_ingest(jsonb) to service_role;

create function public.hw_report() returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  actor_id uuid := auth.uid();
  company boolean;
begin
  select exists(select from hw_private.permissions where account=actor_id
    and permission='delivery.read.company') into company;
  if not company and not exists(select from hw_private.permissions where account=actor_id
    and permission='delivery.read.own') then
    raise insufficient_privilege using message='Access not granted';
  end if;
  insert into hw_private.audit(actor,operation) values(actor_id,'delivery.read');
  return (select coalesce(jsonb_agg(to_jsonb(r) order by r.received_at desc),'[]'::jsonb)
    from (select j.*,d.display_name from hw_private.jobs j
      join hw_private.drivers d on d.trucky_id=j.driver_id
      where j.stage in ('job_created','job_completed') and (company or d.account=actor_id)
      order by j.received_at desc limit 500) r);
end $$;
revoke all on function public.hw_report() from public,anon;
grant execute on function public.hw_report() to authenticated;
