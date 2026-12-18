create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select current_setting('app.uid',true)::uuid$$;
grant usage on schema auth to authenticated;
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
\ir supabase/migrations/001_events.sql
set role authenticated;
set app.uid='00000000-0000-0000-0000-000000000001';
do $$
declare b jsonb:='[{"id":"10000000-0000-0000-0000-000000000001","device":"20000000-0000-0000-0000-000000000001","seq":1,"occurred":"2026-01-01T00:00:00Z","body":{"g":3}}]';
begin
perform append_study(b);
perform append_study(b);
if (select count(*) from study_events)<>1 then raise exception 'duplicate';end if;
begin
perform append_study(jsonb_set(b,'{0,body,g}','4'));
raise exception 'accepted change';
exception when raise_exception then if sqlerrm <> 'Conflicting retransmission' then raise; end if; end;
end $$;
set app.uid='00000000-0000-0000-0000-000000000002';
do $$begin
if exists(select from study_events) then raise exception 'leaked records'; end if;
begin delete from study_events; raise exception 'could delete';exception when insufficient_privilege then null;end;
begin update study_events set seq=2; raise exception 'could update';exception when insufficient_privilege then null;end;
begin insert into study_events default values; raise exception 'could insert';exception when insufficient_privilege then null;end;
end $$;
reset role;
\ir supabase/migrations/002_owner.sql
set role authenticated;
do $$begin
begin perform append_owned('00000000-0000-0000-0000-000000000001','[]'); raise exception 'owner bypass';
exception when raise_exception then if sqlerrm <> 'Account changed' then raise;end if;end;
begin perform append_study('[]');raise exception 'old RPC exposed';exception when insufficient_privilege then null;end;
perform append_owned(auth.uid(),'[]');
end $$;
reset role;
create role service_role bypassrls;
\ir supabase/migrations/003_optional.sql
set role authenticated;
insert into study_devices(device,subscription,zone,reminder,quiet_start,quiet_end) values('10000000-0000-0000-0000-000000000002','{"endpoint":"https://example.invalid/a"}','Europe/Istanbul','18:00','22:00','08:00');
set app.uid='00000000-0000-0000-0000-000000000001';
do $$begin
if exists(select from study_devices) then raise exception 'push leak';end if;
begin perform claim_turn(auth.uid()); raise exception 'quota bypass';exception when insufficient_privilege then null;end;
begin insert into study_devices(owner,device,subscription,zone,reminder,quiet_start,quiet_end) values('00000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','{"endpoint":"https://example.invalid/a"}','Europe/Istanbul','18:00','22:00','08:00');raise exception 'foreign subscription';exception when insufficient_privilege then null;end;
end $$;
set role service_role;
do $$begin
for n in 1..11 loop
if claim_turn('00000000-0000-0000-0000-000000000001') is distinct from (n<=10) then raise exception 'cap error';end if;
end loop;
end $$;
