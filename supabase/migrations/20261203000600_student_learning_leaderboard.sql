create function public.get_student_leaderboard()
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
      and substring(progress.exercise_id from 4 for 3)::integer between 1 and 25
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
