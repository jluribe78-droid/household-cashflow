create schema if not exists private;
revoke all on schema private from public;

create table private.budget_owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid unique not null references auth.users(id) on delete cascade
);

alter table private.budget_owner enable row level security;


create function private.is_budget_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.budget_owner where user_id = (select auth.uid())
  )
$$;
revoke all on function private.is_budget_owner() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_budget_owner() to authenticated;

create table public.household_budget (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision >= 1),
  budget jsonb not null check (jsonb_typeof(budget) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.household_budget enable row level security;
revoke all on public.household_budget from public, anon, authenticated;
grant select on public.household_budget to authenticated;
grant insert (budget), update (budget) on public.household_budget to authenticated;

create policy budget_read on public.household_budget for select to authenticated
using ((select auth.uid()) = owner_id and (select private.is_budget_owner()));
create policy budget_create on public.household_budget for insert to authenticated
with check ((select auth.uid()) = owner_id and (select private.is_budget_owner()));
create policy budget_update on public.household_budget for update to authenticated
using ((select auth.uid()) = owner_id and (select private.is_budget_owner()))
with check ((select auth.uid()) = owner_id and (select private.is_budget_owner()));

create function private.advance_budget_revision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.advance_budget_revision() from public;
create trigger advance_budget_revision before update on public.household_budget
for each row execute function private.advance_budget_revision();
