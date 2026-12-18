begin;
create table public.study_events(
 owner uuid not null references auth.users(id) on delete cascade,
 id uuid not null,
 device uuid not null,
 seq bigint not null check(seq>0),
 position bigint generated always as identity,
 occurred timestamptz not null check(isfinite(occurred)),
 received timestamptz not null default clock_timestamp(),
 body jsonb not null check(jsonb_typeof(body)='object' and octet_length(body::text)<=65536),
 primary key(owner,id), unique(owner,device,seq), unique(owner,position)
);
alter table public.study_events enable row level security;
revoke all on public.study_events from public,anon,authenticated;
grant select on public.study_events to authenticated;
create policy read_mine on public.study_events for select to authenticated using(owner=(select auth.uid()));
-- Serialize per owner before allocating positions so late commits cannot be skipped.
create function public.append_study(batch jsonb) returns setof uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); e jsonb; k uuid;
begin
 if u is null or jsonb_typeof(batch) is distinct from 'array' or jsonb_array_length(batch)>40 or octet_length(batch::text)>512000 then raise exception 'Invalid batch'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 for e in select value from jsonb_array_elements(batch) loop
 k:=(e->>'id')::uuid;
 insert into public.study_events(owner,id,device,seq,occurred,body)
 values(u,k,(e->>'device')::uuid,(e->>'seq')::bigint,(e->>'occurred')::timestamptz,e->'body')
 on conflict(owner,id) do nothing;
 if not found and not exists(select from public.study_events where owner=u and id=k and device=(e->>'device')::uuid and seq=(e->>'seq')::bigint and occurred=(e->>'occurred')::timestamptz and body=e->'body') then raise exception 'Conflicting retransmission'; end if;
 return next k;
 end loop;
end $$;
revoke all on function public.append_study(jsonb) from public,anon;
grant execute on function public.append_study(jsonb) to authenticated;
commit;
