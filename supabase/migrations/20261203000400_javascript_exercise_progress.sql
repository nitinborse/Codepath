create table public.javascript_exercise_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  exercise_id text not null,
  attempt_count integer not null default 0 check (attempt_count >= 0),
  is_solved boolean not null default false,
  last_passed boolean not null default false,
  first_attempt_at timestamptz not null default now(),
  last_attempt_at timestamptz not null default now(),
  solved_at timestamptz,
  primary key (user_id, exercise_id),
  check (is_solved = (solved_at is not null))
);

alter table public.javascript_exercise_progress enable row level security;

create policy javascript_exercise_progress_select_self_or_staff
  on public.javascript_exercise_progress for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.has_role('administrator'))
    or (
      (select public.has_role('teacher'))
      and (select public.can_view_classroom_student(user_id))
    )
  );

revoke all on table public.javascript_exercise_progress from anon, authenticated;
grant select on table public.javascript_exercise_progress to authenticated;

create function public.record_javascript_exercise_attempt(
  p_exercise_id text,
  p_passed boolean
)
returns public.javascript_exercise_progress
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := auth.uid();
  question_number integer;
  saved_progress public.javascript_exercise_progress;
begin
  if actor_id is null or not public.has_role('student') then
    raise exception 'Only signed-in students can record JavaScript practice attempts.'
      using errcode = '42501';
  end if;

  if p_passed is null
    or p_exercise_id !~ '^js-[0-9]{3}-[A-Za-z][A-Za-z0-9]*$' then
    raise exception 'Invalid JavaScript exercise attempt.'
      using errcode = '22023';
  end if;

  question_number := substring(p_exercise_id from 4 for 3)::integer;
  if question_number < 1 or question_number > 100 then
    raise exception 'Unknown JavaScript exercise.'
      using errcode = '22023';
  end if;

  insert into public.javascript_exercise_progress as current_progress (
      user_id,
      exercise_id,
      attempt_count,
      is_solved,
      last_passed,
      solved_at
    )
    values (
      actor_id,
      p_exercise_id,
      1,
      p_passed,
      p_passed,
      case when p_passed then now() else null end
    )
    on conflict (user_id, exercise_id) do update
      set attempt_count = current_progress.attempt_count + 1,
          is_solved = current_progress.is_solved or excluded.is_solved,
          last_passed = excluded.last_passed,
          last_attempt_at = now(),
          solved_at = case
            when excluded.is_solved then coalesce(current_progress.solved_at, now())
            else current_progress.solved_at
          end
    returning current_progress.* into saved_progress;

  return saved_progress;
end;
$$;

revoke all on function public.record_javascript_exercise_attempt(text, boolean) from public, anon;
grant execute on function public.record_javascript_exercise_attempt(text, boolean) to authenticated;
