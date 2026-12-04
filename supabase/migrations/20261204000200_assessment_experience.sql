create table public.live_quiz_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id) on delete restrict,
  course_slug text not null check (course_slug in ('javascript', 'html', 'css')),
  question_ids text[] not null check (cardinality(question_ids) between 3 and 20),
  status text not null default 'waiting' check (status in ('waiting', 'running', 'completed')),
  current_question integer not null default 0 check (current_question >= 0),
  question_started_at timestamptz,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index live_quiz_rooms_classroom_created_idx
  on public.live_quiz_rooms (classroom_id, created_at desc);

create table public.live_quiz_participants (
  room_id uuid not null references public.live_quiz_rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  display_name text not null,
  score integer not null default 0 check (score >= 0),
  answered_questions integer not null default 0 check (answered_questions >= 0),
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create index live_quiz_participants_room_score_idx
  on public.live_quiz_participants (room_id, score desc, joined_at);

create table public.live_quiz_answers (
  room_id uuid not null,
  user_id uuid not null,
  question_number integer not null check (question_number > 0),
  is_correct boolean not null,
  points_earned integer not null check (points_earned >= 0),
  answered_at timestamptz not null default now(),
  primary key (room_id, user_id, question_number),
  foreign key (room_id, user_id)
    references public.live_quiz_participants (room_id, user_id) on delete cascade
);

alter table public.live_quiz_rooms enable row level security;
alter table public.live_quiz_participants enable row level security;
alter table public.live_quiz_answers enable row level security;

create policy live_quiz_rooms_select_classroom_members
  on public.live_quiz_rooms for select
  to authenticated
  using ((select public.can_view_classroom(classroom_id)));

create policy live_quiz_participants_select_classroom_members
  on public.live_quiz_participants for select
  to authenticated
  using (
    exists (
      select 1
      from public.live_quiz_rooms as room
      where room.id = room_id
        and (select public.can_view_classroom(room.classroom_id))
    )
  );

revoke all on table public.live_quiz_rooms from anon, authenticated;
revoke all on table public.live_quiz_participants from anon, authenticated;
revoke all on table public.live_quiz_answers from anon, authenticated;
grant select on table public.live_quiz_rooms, public.live_quiz_participants to authenticated;

create function public.create_live_quiz_room(
  p_classroom_id uuid,
  p_course_slug text,
  p_question_ids text[]
)
returns public.live_quiz_rooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := auth.uid();
  generated_code text;
  created_room public.live_quiz_rooms;
begin
  if actor_id is null or not public.has_role('teacher') then
    raise exception 'Only teachers can host a live quiz.'
      using errcode = '42501';
  end if;

  if p_classroom_id is null
    or not exists (
      select 1
      from public.classrooms as classroom
      where classroom.id = p_classroom_id
        and classroom.teacher_id = actor_id
    ) then
    raise exception 'Choose a classroom you teach.'
      using errcode = '42501';
  end if;

  if p_course_slug is null
    or p_course_slug not in ('javascript', 'html', 'css')
    or p_question_ids is null
    or cardinality(p_question_ids) not between 3 and 20
    or cardinality(p_question_ids) <> (
      select count(distinct question_id)
      from unnest(p_question_ids) as question_list(question_id)
    ) then
    raise exception 'Choose a course and between 3 and 20 unique course questions.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from unnest(p_question_ids) as question_list(question_id)
    where case p_course_slug
      when 'javascript' then
        question_id !~ '^js-[0-9]{3}-[A-Za-z][A-Za-z0-9]*$'
        or case
          when question_id ~ '^js-[0-9]{3}-[A-Za-z][A-Za-z0-9]*$'
            then substring(question_id from 4 for 3)::integer not between 1 and 250
          else false
        end
      when 'html' then
        question_id !~ '^html-[0-9]{3}-[a-z0-9-]+$'
        or case
          when question_id ~ '^html-[0-9]{3}-[a-z0-9-]+$'
            then split_part(question_id, '-', 2)::integer not between 1 and 200
          else false
        end
      else
        question_id !~ '^css-[0-9]{3}-[a-z0-9-]+$'
        or case
          when question_id ~ '^css-[0-9]{3}-[a-z0-9-]+$'
            then split_part(question_id, '-', 2)::integer not between 1 and 200
          else false
        end
    end
  ) then
    raise exception 'Every quiz question must come from the selected course.'
      using errcode = '22023';
  end if;

  loop
    generated_code := upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 6));
    begin
      insert into public.live_quiz_rooms (
        room_code,
        classroom_id,
        teacher_id,
        course_slug,
        question_ids
      )
      values (
        generated_code,
        p_classroom_id,
        actor_id,
        p_course_slug,
        p_question_ids
      )
      returning * into created_room;
      return created_room;
    exception when unique_violation then
      continue;
    end;
  end loop;
end;
$$;

create function public.join_live_quiz_room(p_room_code text)
returns public.live_quiz_rooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := auth.uid();
  target_room public.live_quiz_rooms;
  learner_name text;
begin
  if actor_id is null or not public.has_role('student') then
    raise exception 'Only enrolled students can join a live quiz.'
      using errcode = '42501';
  end if;

  select room.* into target_room
  from public.live_quiz_rooms as room
  where room.room_code = upper(trim(p_room_code))
    and room.status <> 'completed';

  if not found then
    raise exception 'That quiz room is not open. Check the code with your teacher.'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.classroom_students as membership
    where membership.classroom_id = target_room.classroom_id
      and membership.student_id = actor_id
  ) then
    raise exception 'You are not enrolled in this quiz classroom.'
      using errcode = '42501';
  end if;

  select profile.display_name into learner_name
  from public.profiles as profile
  where profile.id = actor_id;

  insert into public.live_quiz_participants (room_id, user_id, display_name)
  values (target_room.id, actor_id, coalesce(learner_name, 'Student'))
  on conflict (room_id, user_id) do update
    set display_name = excluded.display_name;

  return target_room;
end;
$$;

create function public.start_live_quiz_room(p_room_id uuid)
returns public.live_quiz_rooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_room public.live_quiz_rooms;
begin
  select room.* into target_room
  from public.live_quiz_rooms as room
  where room.id = p_room_id
  for update;

  if not found or target_room.teacher_id <> auth.uid() or not public.has_role('teacher') then
    raise exception 'Only the teacher hosting this quiz can start it.'
      using errcode = '42501';
  end if;
  if target_room.status <> 'waiting' then
    raise exception 'This quiz has already started or ended.'
      using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.live_quiz_participants as participant
    where participant.room_id = target_room.id
  ) then
    raise exception 'At least one student must join before the quiz starts.'
      using errcode = '22023';
  end if;

  update public.live_quiz_rooms
  set status = 'running',
      current_question = 1,
      question_started_at = now()
  where id = target_room.id
  returning * into target_room;

  return target_room;
end;
$$;

create function public.advance_live_quiz_room(p_room_id uuid)
returns public.live_quiz_rooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_room public.live_quiz_rooms;
begin
  select room.* into target_room
  from public.live_quiz_rooms as room
  where room.id = p_room_id
  for update;

  if not found or target_room.teacher_id <> auth.uid() or not public.has_role('teacher') then
    raise exception 'Only the teacher hosting this quiz can advance it.'
      using errcode = '42501';
  end if;
  if target_room.status <> 'running' then
    raise exception 'Only a running quiz can advance.'
      using errcode = '22023';
  end if;

  if target_room.current_question >= cardinality(target_room.question_ids) then
    update public.live_quiz_rooms
    set status = 'completed',
        completed_at = now(),
        question_started_at = null
    where id = target_room.id
    returning * into target_room;
  else
    update public.live_quiz_rooms
    set current_question = current_question + 1,
        question_started_at = now()
    where id = target_room.id
    returning * into target_room;
  end if;

  return target_room;
end;
$$;

create function public.submit_live_quiz_answer(
  p_room_id uuid,
  p_question_number integer,
  p_is_correct boolean
)
returns table (
  accepted boolean,
  points_earned integer,
  total_score integer,
  answered_questions integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := auth.uid();
  target_room public.live_quiz_rooms;
  elapsed_seconds integer;
  earned_points integer;
  saved_answer public.live_quiz_answers;
  updated_participant public.live_quiz_participants;
begin
  if actor_id is null or not public.has_role('student') then
    raise exception 'Only students can submit a quiz answer.'
      using errcode = '42501';
  end if;

  select room.* into target_room
  from public.live_quiz_rooms as room
  where room.id = p_room_id
  for update;

  if not found or target_room.status <> 'running'
    or p_question_number <> target_room.current_question
    or target_room.question_started_at is null then
    raise exception 'This question is no longer accepting answers.'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.live_quiz_participants as participant
    where participant.room_id = target_room.id
      and participant.user_id = actor_id
  ) then
    raise exception 'Join the classroom quiz before answering.'
      using errcode = '42501';
  end if;

  elapsed_seconds := greatest(0, floor(extract(epoch from (now() - target_room.question_started_at)))::integer);
  if elapsed_seconds > 30 then
    raise exception 'Time is up for this question.'
      using errcode = '22023';
  end if;
  earned_points := case
    when p_is_correct then 1000 + greatest(0, 30 - elapsed_seconds) * 10
    else 0
  end;

  insert into public.live_quiz_answers (
    room_id, user_id, question_number, is_correct, points_earned
  )
  values (
    target_room.id, actor_id, p_question_number, p_is_correct, earned_points
  )
  on conflict (room_id, user_id, question_number) do nothing
  returning * into saved_answer;

  if not found then
    select participant.* into updated_participant
    from public.live_quiz_participants as participant
    where participant.room_id = target_room.id
      and participant.user_id = actor_id;
    return query
      select false, 0, updated_participant.score, updated_participant.answered_questions;
    return;
  end if;

  update public.live_quiz_participants as participant
  set score = participant.score + earned_points,
      answered_questions = participant.answered_questions + 1
  where participant.room_id = target_room.id
    and participant.user_id = actor_id
  returning participant.* into updated_participant;

  return query
    select true, earned_points, updated_participant.score, updated_participant.answered_questions;
end;
$$;

create function public.get_course_leaderboards()
returns table (
  course_slug text,
  course_title text,
  leaderboard_rank bigint,
  display_name text,
  questions_solved bigint,
  total_questions bigint,
  is_current_user boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.has_role('student') then
    raise exception 'Only signed-in students can view course leaderboards.'
      using errcode = '42501';
  end if;

  return query
  with courses(slug, title, total) as (
    values
      ('javascript'::text, 'JavaScript'::text, 250::bigint),
      ('html'::text, 'HTML'::text, 200::bigint),
      ('css'::text, 'CSS'::text, 200::bigint)
  ),
  students as (
    select profile.id as user_id, profile.display_name
    from public.profiles as profile
    join public.profile_roles as profile_role
      on profile_role.user_id = profile.id
      and profile_role.role_id = 'student'
  ),
  solved as (
    select progress.user_id, 'javascript'::text as course_slug
    from public.javascript_exercise_progress as progress
    where progress.is_solved
      and progress.exercise_id ~ '^js-[0-9]{3}-[A-Za-z][A-Za-z0-9]*$'
      and substring(progress.exercise_id from 4 for 3)::integer between 1 and 250
    union all
    select progress.user_id, progress.course_slug
    from public.web_course_exercise_progress as progress
    where progress.is_solved
      and progress.course_slug in ('html', 'css')
      and progress.exercise_id ~ '^(html|css)-[0-9]{3}-[a-z0-9-]+$'
      and split_part(progress.exercise_id, '-', 2)::integer between 1 and 200
      and (
        progress.course_slug = 'css'
        or split_part(progress.exercise_id, '-', 2)::integer <= 3
        or progress.exercise_id like '%-v2'
      )
  ),
  counts as (
    select solved.user_id, solved.course_slug, count(*)::bigint as questions_solved
    from solved
    group by solved.user_id, solved.course_slug
  ),
  ranked as (
    select
      courses.slug,
      courses.title,
      courses.total,
      students.user_id,
      students.display_name,
      coalesce(counts.questions_solved, 0)::bigint as questions_solved,
      dense_rank() over (
        partition by courses.slug
        order by coalesce(counts.questions_solved, 0) desc
      ) as leaderboard_rank
    from courses
    cross join students
    left join counts
      on counts.user_id = students.user_id
      and counts.course_slug = courses.slug
  )
  select
    ranked.slug,
    ranked.title,
    ranked.leaderboard_rank,
    ranked.display_name,
    ranked.questions_solved,
    ranked.total,
    ranked.user_id = auth.uid()
  from ranked
  order by ranked.slug, ranked.leaderboard_rank, ranked.display_name;
end;
$$;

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
        and substring(progress.exercise_id from 4 for 3)::integer between 1 and 250
      union all
      select progress.user_id
      from public.web_course_exercise_progress as progress
      where progress.is_solved
        and progress.course_slug in ('html', 'css')
        and progress.exercise_id ~ '^(html|css)-[0-9]{3}-[a-z0-9-]+$'
        and split_part(progress.exercise_id, '-', 2)::integer between 1 and 200
        and (
          progress.course_slug = 'css'
          or split_part(progress.exercise_id, '-', 2)::integer <= 3
          or progress.exercise_id like '%-v2'
        )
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

revoke all on function public.create_live_quiz_room(uuid, text, text[]) from public, anon;
revoke all on function public.join_live_quiz_room(text) from public, anon;
revoke all on function public.start_live_quiz_room(uuid) from public, anon;
revoke all on function public.advance_live_quiz_room(uuid) from public, anon;
revoke all on function public.submit_live_quiz_answer(uuid, integer, boolean) from public, anon;
revoke all on function public.get_course_leaderboards() from public, anon;
revoke all on function public.get_student_leaderboard() from public, anon;
grant execute on function public.create_live_quiz_room(uuid, text, text[]) to authenticated;
grant execute on function public.join_live_quiz_room(text) to authenticated;
grant execute on function public.start_live_quiz_room(uuid) to authenticated;
grant execute on function public.advance_live_quiz_room(uuid) to authenticated;
grant execute on function public.submit_live_quiz_answer(uuid, integer, boolean) to authenticated;
grant execute on function public.get_course_leaderboards() to authenticated;
grant execute on function public.get_student_leaderboard() to authenticated;
