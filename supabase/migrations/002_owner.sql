begin;
revoke execute on function public.append_study(jsonb) from authenticated;
create function public.append_owned(expected uuid,batch jsonb) returns setof uuid
language plpgsql security definer set search_path='' as $$
begin
 if expected is null or expected is distinct from auth.uid() then raise exception 'Account changed'; end if;
 return query select public.append_study(batch);
end $$;
revoke all on function public.append_owned(uuid,jsonb) from public,anon;
grant execute on function public.append_owned(uuid,jsonb) to authenticated;
commit;
