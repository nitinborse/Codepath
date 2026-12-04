create table public.classrooms (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles (id) on delete restrict,
  name text not null,
  invite_code text not null unique,
  created_at timestamptz not null default now(),
  unique (teacher_id, name)
);

create index classrooms_teacher_idx on public.classrooms (teacher_id);

create table public.classroom_students (
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (classroom_id, student_id)
);

create index classroom_students_student_idx on public.classroom_students (student_id);

create table public.classroom_courses (
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (classroom_id, course_id)
);

create index classroom_courses_course_idx on public.classroom_courses (course_id);

create function public.can_view_classroom(target_classroom_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.classrooms
    where classrooms.id = target_classroom_id
      and (
        classrooms.teacher_id = (select auth.uid())
        or exists (
          select 1
          from public.classroom_students
          where classroom_students.classroom_id = classrooms.id
            and classroom_students.student_id = (select auth.uid())
        )
      )
  );
$$;

create function public.can_view_classroom_student(target_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.classroom_students
    join public.classrooms on classrooms.id = classroom_students.classroom_id
    where classroom_students.student_id = target_student_id
      and classrooms.teacher_id = (select auth.uid())
  );
$$;

revoke all on function public.can_view_classroom_student(uuid) from public;
grant execute on function public.can_view_classroom_student(uuid) to authenticated;
revoke all on function public.can_view_classroom(uuid) from public;
grant execute on function public.can_view_classroom(uuid) to authenticated;

alter table public.classrooms enable row level security;
alter table public.classroom_students enable row level security;
alter table public.classroom_courses enable row level security;

create policy classrooms_select_member_or_admin
  on public.classrooms for select
  to authenticated
  using (
    (select public.has_role('administrator'))
    or (select public.can_view_classroom(id))
  );

create policy classroom_students_select_member_or_admin
  on public.classroom_students for select
  to authenticated
  using (
    student_id = (select auth.uid())
    or (select public.has_role('administrator'))
    or (
      (select public.has_role('teacher'))
      and (select public.can_view_classroom(classroom_id))
    )
  );

create policy classroom_courses_select_member_or_admin
  on public.classroom_courses for select
  to authenticated
  using (
    (select public.has_role('administrator'))
    or (select public.can_view_classroom(classroom_id))
  );

create policy profiles_select_assigned_students
  on public.profiles for select
  to authenticated
  using (
    (select public.has_role('teacher'))
    and (select public.can_view_classroom_student(id))
  );

create policy student_progress_select_assigned_students
  on public.student_progress for select
  to authenticated
  using (
    (select public.has_role('teacher'))
    and (select public.can_view_classroom_student(user_id))
  );
