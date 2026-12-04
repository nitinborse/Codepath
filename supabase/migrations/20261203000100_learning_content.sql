create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create index courses_published_order_idx on public.courses (is_published, sort_order);

create table public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  slug text not null,
  title text not null,
  description text not null default '',
  sort_order integer not null default 0,
  unique (course_id, slug)
);

create index course_modules_course_order_idx on public.course_modules (course_id, sort_order);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.course_modules (id) on delete cascade,
  slug text not null,
  title text not null,
  summary text not null,
  sort_order integer not null default 0,
  estimated_minutes integer not null default 10 check (estimated_minutes between 1 and 240),
  xp_reward integer not null default 10 check (xp_reward between 0 and 1000),
  is_published boolean not null default false,
  unique (module_id, slug)
);

create index lessons_module_order_idx on public.lessons (module_id, sort_order);

create table public.lesson_content (
  lesson_id uuid primary key references public.lessons (id) on delete cascade,
  content_markdown text not null,
  code_examples jsonb not null default '[]'::jsonb check (jsonb_typeof(code_examples) = 'array'),
  updated_at timestamptz not null default now()
);

create table public.algorithms (
  id text primary key,
  title text not null,
  category text not null check (category in ('searching', 'sorting', 'data-structure')),
  description text not null,
  pseudocode text not null,
  time_complexity text not null,
  space_complexity text not null
);

create table public.lesson_algorithms (
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  algorithm_id text not null references public.algorithms (id) on delete cascade,
  sort_order integer not null default 0,
  primary key (lesson_id, algorithm_id)
);

create table public.learning_paths (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  is_published boolean not null default false,
  sort_order integer not null default 0
);

create table public.learning_path_courses (
  path_id uuid not null references public.learning_paths (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  sort_order integer not null,
  primary key (path_id, course_id),
  unique (path_id, sort_order)
);

create table public.problems (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description_markdown text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  function_name text not null,
  starter_code text not null,
  time_limit_ms integer not null default 1000 check (time_limit_ms between 100 and 10000),
  memory_limit_mb integer not null default 64 check (memory_limit_mb between 16 and 512),
  xp_reward integer not null default 20 check (xp_reward between 0 and 1000),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create index problems_published_difficulty_idx on public.problems (is_published, difficulty);

create table public.problem_test_cases (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  input jsonb not null check (jsonb_typeof(input) = 'array'),
  expected_output jsonb not null,
  is_hidden boolean not null default false,
  sort_order integer not null default 0
);

create index problem_test_cases_problem_order_idx
  on public.problem_test_cases (problem_id, is_hidden, sort_order);

create table public.student_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'completed')),
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  started_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id),
  check ((status = 'completed') = (completed_at is not null))
);

create index student_progress_lesson_idx on public.student_progress (lesson_id, status);

alter table public.courses enable row level security;
alter table public.course_modules enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_content enable row level security;
alter table public.algorithms enable row level security;
alter table public.lesson_algorithms enable row level security;
alter table public.learning_paths enable row level security;
alter table public.learning_path_courses enable row level security;
alter table public.problems enable row level security;
alter table public.problem_test_cases enable row level security;
alter table public.student_progress enable row level security;

create policy courses_select_published_or_admin
  on public.courses for select
  to authenticated
  using (is_published or (select public.has_role('administrator')));

create policy course_modules_select_visible_course
  on public.course_modules for select
  to authenticated
  using (
    (select public.has_role('administrator'))
    or exists (
      select 1 from public.courses
      where courses.id = course_modules.course_id and courses.is_published
    )
  );

create policy lessons_select_visible_course
  on public.lessons for select
  to authenticated
  using (
    (select public.has_role('administrator'))
    or (
      is_published
      and exists (
        select 1
        from public.course_modules
        join public.courses on courses.id = course_modules.course_id
        where course_modules.id = lessons.module_id and courses.is_published
      )
    )
  );

create policy lesson_content_select_visible_course
  on public.lesson_content for select
  to authenticated
  using (
    (select public.has_role('administrator'))
    or exists (
      select 1
      from public.lessons
      join public.course_modules on course_modules.id = lessons.module_id
      join public.courses on courses.id = course_modules.course_id
      where lessons.id = lesson_content.lesson_id
        and lessons.is_published
        and courses.is_published
    )
  );

create policy algorithms_select_authenticated
  on public.algorithms for select
  to authenticated
  using (true);

create policy lesson_algorithms_select_visible_course
  on public.lesson_algorithms for select
  to authenticated
  using (
    (select public.has_role('administrator'))
    or exists (
      select 1
      from public.lessons
      join public.course_modules on course_modules.id = lessons.module_id
      join public.courses on courses.id = course_modules.course_id
      where lessons.id = lesson_algorithms.lesson_id
        and lessons.is_published
        and courses.is_published
    )
  );

create policy learning_paths_select_published_or_admin
  on public.learning_paths for select
  to authenticated
  using (is_published or (select public.has_role('administrator')));

create policy learning_path_courses_select_published_path
  on public.learning_path_courses for select
  to authenticated
  using (
    (select public.has_role('administrator'))
    or exists (
      select 1
      from public.learning_paths
      join public.courses on courses.id = learning_path_courses.course_id
      where learning_paths.id = learning_path_courses.path_id
        and learning_paths.is_published
        and courses.is_published
    )
  );

create policy problems_select_published_or_admin
  on public.problems for select
  to authenticated
  using (is_published or (select public.has_role('administrator')));

create policy student_progress_select_self_or_admin
  on public.student_progress for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role('administrator')));
