create table public.roles (
  id text primary key check (id in ('student', 'teacher', 'administrator')),
  name text not null unique
);

insert into public.roles (id, name)
values
  ('student', 'Student'),
  ('teacher', 'Teacher'),
  ('administrator', 'Administrator');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profile_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role_id text not null references public.roles (id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

create index profile_roles_role_id_idx on public.profile_roles (role_id);

create function public.has_role(required_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profile_roles
    where user_id = (select auth.uid())
      and role_id = required_role
  );
$$;

revoke all on function public.has_role(text) from public;
grant execute on function public.has_role(text) to authenticated;

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_name text;
begin
  requested_name := nullif(
    left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 80),
    ''
  );

  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(requested_name, nullif(left(split_part(coalesce(new.email, ''), '@', 1), 80), ''), 'Student')
  );

  insert into public.profile_roles (user_id, role_id)
  values (new.id, 'student');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.roles enable row level security;
alter table public.profiles enable row level security;
alter table public.profile_roles enable row level security;

create policy roles_select_authenticated
  on public.roles for select
  to authenticated
  using (true);

create policy profiles_select_self_or_admin
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.has_role('administrator')));

create policy profiles_update_self_or_admin
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) or (select public.has_role('administrator')))
  with check (id = (select auth.uid()) or (select public.has_role('administrator')));

create policy profile_roles_select_self_or_admin
  on public.profile_roles for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role('administrator')));
