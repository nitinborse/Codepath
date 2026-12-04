# Programming LMS: architecture and delivery plan

## Product and first milestone

Build an original, responsive programming-learning platform. The first
end-to-end milestone is:

1. A student creates an account and signs in.
2. The student opens a JavaScript lesson and steps through a binary-search
   visualization.
3. The student edits and submits a JavaScript challenge.
4. An isolated worker evaluates public and hidden test cases.
5. Trusted server-side logic records the result and awards XP.
6. A teacher sees the student's progress.

The milestone is intentionally narrower than the eventual feature list. Lessons,
challenge evaluation, XP, and teacher reporting must use persisted records; do
not mark the milestone complete with static demo state or mock evaluation.

## Technology and trust-boundary decisions

| Area | Decision | Rationale |
| --- | --- | --- |
| Web | React, TypeScript, Vite, custom CSS | Small, fast client app with a distinct design system. |
| Editor | Monaco in the programming playground; native text inputs only for auth forms | Add the editor when the playground is implemented, not to the foundation bundle. |
| API | Node.js 22, TypeScript, Fastify REST | Matches the inspected local Node 22.18 runtime and supports a modular API. |
| Realtime | Supabase Realtime for database-backed updates; WebSocket endpoints only where app-level messaging is needed | Avoid duplicating database change delivery. |
| Persistence/auth | Self-hosted Supabase: PostgreSQL, Auth, PostgREST, Realtime, Storage, RLS | One local, self-hosted platform for identity and application data. |
| Client access | Supabase publishable/anon key with the user's JWT and RLS | The browser is an untrusted client. |
| Trusted actions | Fastify validates user JWTs; server-only credentials are restricted to trusted services | Awarding XP and changing roles must not be possible through client-supplied values. |
| Code evaluation | Separate worker service with isolated, short-lived execution containers/processes | Never run submitted code in the API, web server, or database containers. Enforce time, memory, process, and network limits. |
| Job coordination | PostgreSQL-backed execution jobs with bounded worker claims | Avoid adding a separate broker for the initial target capacity; measure before adding one. |
| Visualization | Shared event types and algorithm generators; UI replays structured events | One reusable playback engine can render different algorithms without per-algorithm animation code. |
| HTML/CSS/JS preview | Sandboxed iframe, separated from challenge execution | Preview code remains in the browser and receives no application credentials. |
| Testing | Unit tests for deterministic logic, integration tests against local Supabase, then measured 30-submission load test | Capacity is a target to verify, not a scalability claim. |

Use the official Supabase self-hosted Docker configuration from the sibling
upstream checkout at `D:\project\supabase\docker`. The active setup lives at
`~/supabase-local` in WSL so PostgreSQL data stays on a Linux filesystem; it
does not place LMS source files in the Supabase repository. Do not copy
application modules into Supabase's monorepo.

## Repository structure

```text
programming-lms/
  apps/
    web/                  React/Vite student, teacher, and admin interfaces
    api/                  Fastify REST API and trusted business operations
    execution-worker/     isolated challenge execution (later phase)
  packages/
    shared/               shared domain and API contracts
    algorithms/           event-producing algorithm implementations
    visualizer/           reusable event playback and rendering
    gamification/         trusted XP/level/achievement rules
  supabase/
    migrations/           versioned PostgreSQL schema and RLS
    seed.sql              development-only learning content
  docs/
    architecture.md       this architecture, ERD, setup, and checklist
```

The current workspace includes `apps/web`, `apps/api`, the algorithms package,
and nine migrations. Other modules are introduced when their phase begins.

## Database design

Auth identities are owned by `auth.users`. `profiles` stores learner-facing
identity fields and is created by a database trigger. `roles` is a controlled
catalog; `profile_roles` is the many-to-many assignment. Account metadata from
the browser is never used to assign a role. New sign-ups receive only the
`student` role. Teacher and administrator role grants are reserved for a
trusted administrative path.

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : identifies
  PROFILES ||--o{ PROFILE_ROLES : has
  ROLES ||--o{ PROFILE_ROLES : assigns
  PROFILES ||--o{ CLASSROOM_STUDENTS : enrolls
  CLASSROOMS ||--o{ CLASSROOM_STUDENTS : contains
  PROFILES ||--o{ CLASSROOMS : teaches
  COURSES ||--o{ COURSE_MODULES : contains
  COURSE_MODULES ||--o{ LESSONS : contains
  LESSONS ||--o{ LESSON_CONTENT : explains
  LEARNING_PATHS ||--o{ PATH_COURSES : orders
  COURSES ||--o{ PATH_COURSES : included
  LESSONS ||--o{ STUDENT_PROGRESS : tracks
  PROFILES ||--o{ STUDENT_PROGRESS : completes
  PROFILES ||--o{ STUDENT_SKILLS : develops
  PROFILES ||--o{ STUDENT_XP : earns
  PROFILES ||--o{ STUDENT_LEVELS : reaches
  PROFILES ||--o{ STUDENT_BADGES : unlocks
  PROFILES ||--o{ STUDENT_ACHIEVEMENTS : earns
  PROFILES ||--o{ STUDENT_STREAKS : maintains
  PROBLEMS ||--o{ PROBLEM_TEST_CASES : evaluates
  PROFILES ||--o{ SUBMISSIONS : submits
  PROBLEMS ||--o{ SUBMISSIONS : receives
  SUBMISSIONS ||--o{ SUBMISSION_RESULTS : produces
  SUBMISSIONS ||--o| EXECUTION_JOBS : queues
  CLASSROOMS ||--o{ ASSIGNMENTS : assigns
  ASSIGNMENTS ||--o{ ASSESSMENTS : contains
  ASSESSMENTS ||--o{ ASSESSMENT_QUESTIONS : asks
  PROBLEMS ||--o{ ASSESSMENT_QUESTIONS : references
  COMPETITIONS ||--o{ COMPETITION_PARTICIPANTS : includes
  PROFILES ||--o{ COMPETITION_PARTICIPANTS : joins
  PROFILES ||--o{ AUDIT_LOGS : acts
```

Planned tables, introduced with their consuming phase:

| Domain | Entities |
| --- | --- |
| Identity and access | `profiles`, `roles`, `profile_roles`, `classrooms`, `classroom_students` |
| Curriculum | `courses`, `course_modules`, `lessons`, `lesson_content`, `learning_paths`, `path_courses`, `programming_topics`, `algorithms` |
| Challenges | `problems`, `problem_test_cases`, `submissions`, `submission_results`, `execution_jobs` |
| Teaching and assessment | `assignments`, `assessments`, `assessment_questions` |
| Progress and rewards | `student_progress`, `student_skills`, `student_xp`, `student_levels`, `student_badges`, `student_achievements`, `student_streaks`, `leaderboards` |
| Competitions and operations | `competitions`, `competition_participants`, `audit_logs` |

All tables will use explicit foreign keys, appropriate uniqueness/check
constraints, indexes for filtering and foreign-key joins, and RLS. Raw student records are private to the student unless a teacher has a
relationship through an assigned classroom; administrators have explicitly
scoped administrative access. The student-only leaderboard RPC returns just
display names and aggregate lesson/question counts, not raw progress rows.
Hidden test-case data is never selectable by student clients. XP,
achievement grants, role assignment, and final evaluation outcomes are written
only by trusted server-side code or protected database functions.

The identity, learning-content, classroom, public-example access, JavaScript
practice progress, student leaderboard, and HTML/CSS course-practice migrations
are implemented. The student leaderboard includes solved questions from all
three browser-practice courses, then completed lessons. HTML/CSS attempts store
scores and completion only; student source code is not persisted. Submission
and execution tables remain deferred until their owning feature work, and
hidden tests remain inaccessible to student clients.

## API and evaluation flow

1. The browser sends the Supabase access token to the API.
2. Fastify verifies the token and derives the actor ID and role from trusted
   records; it ignores role/XP values supplied by the request body.
3. Challenge submissions create a persisted job referencing a problem version.
4. A bounded worker claims jobs, loads hidden tests from a server-only path, and
   runs student code in an isolated environment with network disabled and strict
   CPU, memory, process-count, and wall-clock limits.
5. The worker stores a result summary, not hidden test inputs or expected
   outputs, in student-readable records.
6. A trusted transaction records progress and idempotently grants XP only for
   the configured achievement event.

Worker image hardening and execution policies are release blockers for enabling
untrusted code submission. The API will not expose an endpoint that runs code
in-process.

The current JavaScript browser practice runner executes public examples in a
sandboxed iframe and disposable Web Worker, with network connections blocked
by the iframe's Content Security Policy and a short execution timeout. HTML
and CSS practice uses a separate sandboxed, script-free iframe for preview and
client-side rubric checks. HTML source tags are checked for balanced nesting
before the browser's automatic markup repair can affect the rubric, and CSS
selectors are checked against the student's own stylesheet. The preview
Content Security Policy blocks external
resources and network access. Attempts, marks, and client-reported completion
are stored in Supabase and visible to the assigned teacher. A student-only RPC
exposes aggregate progress for the school-wide leaderboard. These results are
untrusted practice feedback, not grades. Code, hidden tests, and XP are not
exposed through these features. Browser-only practice does not replace the
isolated server worker required for graded challenges.

## Local Windows development

1. Install Node.js 22.12+ (22.x), pnpm 12, WSL2/Ubuntu, and Docker Desktop.
2. Configure Docker Desktop to use its WSL2 Linux engine and enable Ubuntu
   integration. The current machine has Node 22.18, pnpm 12, and Docker
   Desktop available.
3. In PowerShell, install app dependencies:

   ```powershell
   Set-Location D:\project\programming-lms
   Copy-Item .env.example .env
   corepack enable
   pnpm install
   ```

4. Bootstrap the official self-hosted Docker setup into the WSL home directory.
   Keep Postgres bind-mounted data on WSL's Linux filesystem rather than under
   `/mnt/d`, which does not provide the POSIX ownership/permission behavior
   Postgres requires:

   ```powershell
   wsl.exe -d Ubuntu -- bash -lc "cd ~ && sh /mnt/d/project/supabase/docker/setup.sh --skip-deps --project-dir supabase-local --yes"
   ```

5. Configure the local redirect URL, enable email auto-confirm for local
   development only, and start the official stack:

   ```powershell
   wsl.exe -d Ubuntu -- bash -lc "sed -i 's|^SITE_URL=.*|SITE_URL=http://localhost:5173|' ~/supabase-local/.env && sed -i 's|^ENABLE_EMAIL_AUTOCONFIRM=.*|ENABLE_EMAIL_AUTOCONFIRM=true|' ~/supabase-local/.env && cd ~/supabase-local && sh run.sh start"
   ```

6. Put only the local API URL and anon key in the Vite environment; keep
   service-role/secret keys server-side and out of `VITE_*` variables.
7. Apply the files in `supabase/migrations/` in filename order, then
   apply `supabase/seed.sql` for local learning content. To provision the six
   local demo accounts and classrooms, run
   `pnpm --filter @programming-lms/api seed:demo-accounts` with
   `SUPABASE_SERVICE_ROLE_KEY` set from the private WSL `.env`. Random passwords
   are generated by default and stored in the ignored `.local/demo-accounts.txt`.
   Set `DEMO_ACCOUNT_PASSWORD` only for local demos when a shared password is
   needed; seeding again rotates generated passwords or reapplies that override.
   Run `pnpm dev:web` and `pnpm dev:api` in separate PowerShell windows for
   local development; Vite development mode listens only on `127.0.0.1`.
   For trusted Wi-Fi access, build with `pnpm build` and use `pnpm serve:web`,
   which serves the bundled app on port 5173 without source maps. Do not expose
   the Vite development server to the network. The production JavaScript bundle
   and public Supabase anon key remain visible to browsers by design; never put
   secrets in client code or `VITE_*` variables.
   Use `pnpm typecheck` before completing a phase.

The official setup script creates local secrets in `~/supabase-local/.env`.
Keep that file private and do not copy any service-role/secret key into the LMS
web environment.

## Supabase integration and access control

- Supabase Auth establishes identity; database triggers create the profile and
  default student role in the same trusted database boundary.
- The browser uses only the publishable/anon key, user session, and RLS.
- `profiles` and role records have RLS from their first migration. Users may
  read/update only their own allowed profile fields; clients cannot write roles.
- Teacher-to-student access will be based on classroom membership and assigned
  courses, not a global teacher role alone.
- The leaderboard RPC is limited to authenticated students and exposes only
  aggregate progress counts and display names; raw progress tables retain their
  existing row-level policies.
- The API verifies bearer JWTs and checks role/relationship records for trusted
  mutations. Administrative grants are audit-logged.
- Secrets are loaded from local environment files or a secret manager on
  deployment. Never commit secrets, expose service-role keys, or trust client
  `user_metadata` as an authorization source.
- Realtime subscriptions are filtered by RLS and used only for records the
  current user can access.

## Incremental implementation checklist

- [x] Deliver architecture, technology decisions, repository layout, ERD,
      Windows setup, Supabase plan, and phase sequence.
- [x] Phase 1A — App workspace, Supabase sign-up/sign-in, profile and default
      student-role trigger, initial RLS policies; verified against local Auth.
- [ ] Phase 1B — Fastify JWT verification, role-aware authorization, and
      automated integration coverage.
- [x] Phase 2 foundation — Persisted course/lesson content, learning paths,
      student learning-path dashboard, teacher classroom-progress overview,
      administrator account/course overview, and an inline school-wide student
      leaderboard. The student path includes topic definitions, examples, and
      per-topic progress; optional written lessons expand in the same space.
      Lesson completion and trusted progress writes remain incomplete.
- [ ] Phase 3 — A JavaScript challenge editor runs code in a sandboxed browser
      worker against public examples for 250 progressive beginner questions.
      The path starts with Console, Variables, and Data Types, then teaches
      Strings, Operators, Conditions, Functions, Arrays, Loops, and Objects.
      Variable questions explicitly create and update values. Three questions
      appear at a time; solving a set unlocks the next. Attempt and solve
      summaries persist in Supabase and are visible to assigned teachers; the
      student leaderboard shows aggregate counts only. Results use client-side
      public tests, not trusted grading. HTML and CSS each have a separate
      200-question course at `/courses/html` and `/courses/css`, with sandboxed
      live preview, 10-point browser rubric checks, gated three-question sets,
      saved practice marks, and teacher-visible progress. Server grading,
      hidden-test evaluation, saved code submissions, and history remain.
- [ ] Phase 4 — Binary-search event generator and playback controls are
      implemented; sorting, data-structure, and graph generators remain.
- [ ] Phase 5 — Gamification: server-authoritative XP, levels, streaks, badges,
      and missions. The current leaderboard reflects practice progress, not XP.
- [ ] Phase 6 — Classroom schema and read-only teacher/admin overview pages are
      implemented; management, assignments, assessment, competitions, reports,
      and audited administration remain.
- [ ] Phase 7 — Production readiness: security review, backups/restore drill,
      observability, load testing, deployment, and recovery documentation.
- [ ] First end-to-end milestone: login → JavaScript lesson → binary search
      animation → challenge submission → isolated evaluation → XP → teacher
      progress view, verified with real local database records.

Each phase adds only the schema and UI it needs, with focused tests before the
next phase. The 30-concurrent-submission target will be measured after the
isolated worker exists; no capacity or scalability claim is made before then.
