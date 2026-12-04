begin;

create temporary table javascript_exercise_progress_id_map (
  old_exercise_id text primary key,
  new_exercise_id text not null
) on commit drop;

insert into javascript_exercise_progress_id_map (old_exercise_id, new_exercise_id)
values
  ('js-004-makeWelcome', 'js-006-makeWelcome'),
  ('js-005-yearsToMonths', 'js-007-yearsToMonths'),
  ('js-006-rectangleArea', 'js-008-rectangleArea'),
  ('js-007-makeFullName', 'js-033-makeFullName'),
  ('js-008-getValueType', 'js-016-getValueType'),
  ('js-009-countCharacters', 'js-024-countCharacters'),
  ('js-010-makeUppercase', 'js-025-makeUppercase'),
  ('js-011-containsText', 'js-026-containsText'),
  ('js-012-valueAsText', 'js-022-valueAsText'),
  ('js-013-addNumbers', 'js-034-addNumbers'),
  ('js-014-multiplyNumbers', 'js-035-multiplyNumbers'),
  ('js-015-findRemainder', 'js-036-findRemainder'),
  ('js-016-isEven', 'js-044-isEven'),
  ('js-017-canVote', 'js-049-canVote'),
  ('js-018-isPositive', 'js-045-isPositive'),
  ('js-019-hasPassingScore', 'js-050-hasPassingScore'),
  ('js-020-dayType', 'js-051-dayType'),
  ('js-021-doubleNumber', 'js-061-doubleNumber'),
  ('js-022-productLabel', 'js-062-productLabel'),
  ('js-023-addTax', 'js-043-addTax'),
  ('js-024-sumToN', 'js-086-sumToN'),
  ('js-025-countdown', 'js-087-countdown');

insert into public.javascript_exercise_progress as current_progress (
  user_id,
  exercise_id,
  attempt_count,
  is_solved,
  last_passed,
  first_attempt_at,
  last_attempt_at,
  solved_at
)
select
  progress.user_id,
  id_map.new_exercise_id,
  progress.attempt_count,
  progress.is_solved,
  progress.last_passed,
  progress.first_attempt_at,
  progress.last_attempt_at,
  progress.solved_at
from public.javascript_exercise_progress as progress
join javascript_exercise_progress_id_map as id_map
  on id_map.old_exercise_id = progress.exercise_id
on conflict (user_id, exercise_id) do update
set attempt_count = current_progress.attempt_count + excluded.attempt_count,
    is_solved = current_progress.is_solved or excluded.is_solved,
    last_passed = case
      when excluded.last_attempt_at >= current_progress.last_attempt_at
        then excluded.last_passed
      else current_progress.last_passed
    end,
    first_attempt_at = least(current_progress.first_attempt_at, excluded.first_attempt_at),
    last_attempt_at = greatest(current_progress.last_attempt_at, excluded.last_attempt_at),
    solved_at = case
      when current_progress.is_solved or excluded.is_solved
        then coalesce(current_progress.solved_at, excluded.solved_at)
      else null
    end;

delete from public.javascript_exercise_progress as progress
using javascript_exercise_progress_id_map as id_map
where progress.exercise_id = id_map.old_exercise_id;

create or replace function public.record_javascript_exercise_attempt(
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
    select progress.user_id, count(*)::bigint as questions_solved
    from public.javascript_exercise_progress as progress
    where progress.is_solved
      and progress.exercise_id ~ '^js-[0-9]{3}-[A-Za-z][A-Za-z0-9]*$'
      and substring(progress.exercise_id from 4 for 3)::integer between 1 and 100
    group by progress.user_id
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

revoke all on function public.get_student_leaderboard() from public, anon;
grant execute on function public.get_student_leaderboard() to authenticated;

commit;
