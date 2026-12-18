begin;
create table public.study_devices(
 owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
 device uuid not null,
 subscription jsonb not null check (jsonb_typeof(subscription)='object' and octet_length(subscription::text)<=8192 and subscription->>'endpoint' like 'https://%'),
 zone text not null check(length(zone) between 1 and 64),
 reminder text not null check(reminder ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
 quiet_start text not null check(quiet_start ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
 quiet_end text not null check(quiet_end ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
 snooze timestamptz,primary key(owner,device));
alter table public.study_devices enable row level security;
revoke all on public.study_devices from anon,public;
grant select,insert,update,delete on public.study_devices to authenticated;
create policy devices_mine on public.study_devices for all to authenticated using(owner=(select auth.uid())) with check(owner=(select auth.uid()));
create table public.dispatch_log(
 owner uuid not null,device uuid not null,slot text not null,
 sent timestamptz default now(),primary key(owner,device,slot),
 foreign key(owner,device) references public.study_devices on delete cascade);
alter table public.dispatch_log enable row level security;
revoke all on public.dispatch_log from public,anon,authenticated;
create index dispatch_expiry on public.dispatch_log(sent);
create table public.tutor_usage(
 owner uuid not null references auth.users(id) on delete cascade,
 day date not null,used integer not null check(used between 1 and 10),
 primary key(owner,day));
alter table public.tutor_usage enable row level security;
revoke all on public.tutor_usage from public,anon,authenticated;
create function public.claim_turn(learner uuid) returns boolean language sql set search_path='' as $$
with inserted as (
insert into public.tutor_usage(owner,day,used) values(learner,(now() at time zone 'UTC')::date,1)
on conflict(owner,day) do update set used=public.tutor_usage.used+1 where public.tutor_usage.used<10 returning used)
select exists(select from inserted)
$$;
revoke all on function public.claim_turn(uuid) from public,anon,authenticated;
grant execute on function public.claim_turn(uuid) to service_role;
grant all on public.study_devices,public.dispatch_log,public.tutor_usage to service_role;
commit;
