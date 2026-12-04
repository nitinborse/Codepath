create table public.web_course_exercise_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  course_slug text not null check (course_slug in ('html', 'css')),
  exercise_id text not null,
  attempt_count integer not null default 0 check (attempt_count >= 0),
  is_solved boolean not null default false,
  last_score integer not null default 0 check (last_score between 0 and 10),
  best_score integer not null default 0 check (best_score between 0 and 10),
  first_attempt_at timestamptz not null default now(),
  last_attempt_at timestamptz not null default now(),
  solved_at timestamptz,
  primary key (user_id, course_slug, exercise_id),
  check (exercise_id ~ '^(html|css)-[0-9]{3}-[a-z0-9-]+$'),
  check (split_part(exercise_id, '-', 1) = course_slug),
  check (split_part(exercise_id, '-', 2)::integer between 1 and 200),
  check (is_solved = (solved_at is not null))
);

create index web_course_exercise_progress_course_student_idx
  on public.web_course_exercise_progress (course_slug, user_id);

alter table public.web_course_exercise_progress enable row level security;

create policy web_course_exercise_progress_select_self_or_staff
  on public.web_course_exercise_progress for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.has_role('administrator'))
    or (
      (select public.has_role('teacher'))
      and (select public.can_view_classroom_student(user_id))
    )
  );

revoke all on table public.web_course_exercise_progress from anon, authenticated;
grant select on table public.web_course_exercise_progress to authenticated;

create function public.record_web_course_exercise_attempt(
  p_course_slug text,
  p_exercise_id text,
  p_score integer
)
returns public.web_course_exercise_progress
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := auth.uid();
  question_number integer;
  saved_progress public.web_course_exercise_progress;
begin
  if actor_id is null or not public.has_role('student') then
    raise exception 'Only signed-in students can record HTML or CSS practice attempts.'
      using errcode = '42501';
  end if;

  if p_course_slug is null
    or p_course_slug not in ('html', 'css')
    or p_exercise_id is null
    or p_score is null
    or p_score < 0
    or p_score > 10
    or p_exercise_id !~ '^(html|css)-[0-9]{3}-[a-z0-9-]+$'
    or split_part(p_exercise_id, '-', 1) <> p_course_slug then
    raise exception 'Invalid HTML/CSS practice attempt.'
      using errcode = '22023';
  end if;

  question_number := split_part(p_exercise_id, '-', 2)::integer;
  if question_number < 1 or question_number > 200 then
    raise exception 'Unknown HTML/CSS exercise.'
      using errcode = '22023';
  end if;

  insert into public.web_course_exercise_progress as current_progress (
    user_id,
    course_slug,
    exercise_id,
    attempt_count,
    is_solved,
    last_score,
    best_score,
    solved_at
  )
  values (
    actor_id,
    p_course_slug,
    p_exercise_id,
    1,
    p_score = 10,
    p_score,
    p_score,
    case when p_score = 10 then now() else null end
  )
  on conflict (user_id, course_slug, exercise_id) do update
    set attempt_count = current_progress.attempt_count + 1,
        is_solved = current_progress.is_solved or excluded.is_solved,
        last_score = excluded.last_score,
        best_score = greatest(current_progress.best_score, excluded.best_score),
        last_attempt_at = now(),
        solved_at = case
          when excluded.is_solved then coalesce(current_progress.solved_at, now())
          else current_progress.solved_at
        end
  returning current_progress.* into saved_progress;

  return saved_progress;
end;
$$;

revoke all on function public.record_web_course_exercise_attempt(text, text, integer) from public, anon;
grant execute on function public.record_web_course_exercise_attempt(text, text, integer) to authenticated;

create or replace function public.get_student_leaderboard()
returns table (
  leaderboard_rank bigint,
  display_name text,
  lessons_completed bigint,
  questions_solved bigint,
  is_current_user boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.has_role('student') then
    raise exception 'Only signed-in students can view the student leaderboard.'
      using errcode = '42501';
  end if;

  return query
  with lesson_totals as (
    select progress.user_id, count(*)::bigint as lessons_completed
    from public.student_progress as progress
    where progress.status = 'completed'
    group by progress.user_id
  ),
  question_totals as (
    select solved_progress.user_id, count(*)::bigint as questions_solved
    from (
      select progress.user_id
      from public.javascript_exercise_progress as progress
      where progress.is_solved
        and progress.exercise_id ~ '^js-[0-9]{3}-[A-Za-z][A-Za-z0-9]*$'
        and substring(progress.exercise_id from 4 for 3)::integer between 1 and 100
      union all
      select progress.user_id
      from public.web_course_exercise_progress as progress
      where progress.is_solved
        and progress.course_slug in ('html', 'css')
        and progress.exercise_id ~ '^(html|css)-[0-9]{3}-[a-z0-9-]+$'
        and split_part(progress.exercise_id, '-', 2)::integer between 1 and 200
    ) as solved_progress
    group by solved_progress.user_id
  ),
  student_totals as (
    select
      profile.id as user_id,
      profile.display_name,
      coalesce(lesson_totals.lessons_completed, 0)::bigint as lessons_completed,
      coalesce(question_totals.questions_solved, 0)::bigint as questions_solved
    from public.profiles as profile
    join public.profile_roles as profile_role
      on profile_role.user_id = profile.id
      and profile_role.role_id = 'student'
    left join lesson_totals on lesson_totals.user_id = profile.id
    left join question_totals on question_totals.user_id = profile.id
  )
  select
    dense_rank() over (
      order by student_totals.questions_solved desc, student_totals.lessons_completed desc
    ) as leaderboard_rank,
    student_totals.display_name,
    student_totals.lessons_completed,
    student_totals.questions_solved,
    student_totals.user_id = auth.uid() as is_current_user
  from student_totals
  order by
    student_totals.questions_solved desc,
    student_totals.lessons_completed desc,
    student_totals.display_name;
end;
$$;
