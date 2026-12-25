-- Run as the database owner. The API has no data access until the server policy is installed.
create table if not exists public.pq_store(
  id text primary key,
  rev integer not null default 1,
  data jsonb not null,
  expires bigint
);
create index if not exists pq_expiry on public.pq_store(expires) where expires is not null;
alter table public.pq_store enable row level security;

-- A room and both memberships commit together, or the whole transition rolls back.
-- Revision zero is an insert. Missing data deletes the row at that revision.
create or replace function public.pq_commit(writes jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare item jsonb;
begin
  for item in select value from jsonb_array_elements(writes) order by value->>'id'
  loop
    if not (item ? 'data') then
      delete from public.pq_store where id=item->>'id' and rev=(item->>'rev')::integer;
    elsif (item->>'rev')::integer=0 then
      insert into public.pq_store(id,data,expires) values(item->>'id',item->'data',(item->>'expires')::bigint)
      on conflict do nothing;
    else
      update public.pq_store set data=item->'data',rev=rev+1,expires=(item->>'expires')::bigint
        where id=item->>'id' and rev=(item->>'rev')::integer;
    end if;
    if not found then raise exception 'stale' using errcode='40001'; end if;
  end loop;
  return true;
exception when serialization_failure then return false;
end $$;
revoke all on function public.pq_commit(jsonb) from public;
