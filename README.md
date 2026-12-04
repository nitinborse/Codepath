# Programming LMS

An independent, self-hosted programming and data-structures learning platform.
The Supabase checkout and the LMS application are kept in separate directories.

For a data-preserving Ubuntu Docker migration, follow
[the Ubuntu Docker migration guide](UBUNTU-DOCKER-MIGRATION.md).

## Local Windows setup

Prerequisites: Windows 11, Node.js 22.12 or newer in the 22.x line, pnpm 12,
WSL2 with Ubuntu, and Docker Desktop configured to use the WSL2 Linux engine.

```powershell
Set-Location D:\project\programming-lms
Copy-Item .env.example .env
corepack enable
pnpm install
```

Keep PostgreSQL's bind-mounted data on WSL's Linux filesystem (not under
`/mnt/d`), so PostgreSQL can set file ownership and permissions. Bootstrap the
official self-hosted Supabase setup into the WSL home directory:

```powershell
wsl.exe -d Ubuntu -- bash -lc "cd ~ && sh /mnt/d/project/supabase/docker/setup.sh --skip-deps --project-dir supabase-local --yes"
```

Configure local auth redirects and email confirmation, then start the official
Compose stack:

```powershell
wsl.exe -d Ubuntu -- bash -lc "sed -i 's|^SITE_URL=.*|SITE_URL=http://localhost:5173|' ~/supabase-local/.env && sed -i 's|^ENABLE_EMAIL_AUTOCONFIRM=.*|ENABLE_EMAIL_AUTOCONFIRM=true|' ~/supabase-local/.env && cd ~/supabase-local && sh run.sh start"
```

Configure the web app with the local API URL and anon key. This command reads
only the public anon key from the WSL setup file and does not print it:

```powershell
$anonLine = wsl.exe -d Ubuntu -- bash -lc "grep '^ANON_KEY=' ~/supabase-local/.env"
$anonKey = $anonLine -replace '^ANON_KEY=', ''
$appEnv = "VITE_SUPABASE_URL=http://localhost:8001`r`nVITE_SUPABASE_ANON_KEY=$anonKey`r`n"
[System.IO.File]::WriteAllText("$PWD\.env", $appEnv, [System.Text.UTF8Encoding]::new($false))
Remove-Variable anonLine, anonKey, appEnv
```

Never put the service-role/secret key in `.env` values prefixed with `VITE_`.
Email auto-confirm is for local development only; keep it disabled in a
deployed environment.

Apply the migrations in order, then load the development curriculum:

```powershell
wsl.exe -d Ubuntu -- bash -lc "docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /mnt/d/project/programming-lms/supabase/migrations/20261203000000_identity.sql"
wsl.exe -d Ubuntu -- bash -lc "docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /mnt/d/project/programming-lms/supabase/migrations/20261203000100_learning_content.sql"
wsl.exe -d Ubuntu -- bash -lc "docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /mnt/d/project/programming-lms/supabase/migrations/20261203000200_classrooms.sql"
wsl.exe -d Ubuntu -- bash -lc "docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /mnt/d/project/programming-lms/supabase/migrations/20261203000300_public_problem_examples.sql"
wsl.exe -d Ubuntu -- bash -lc "docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /mnt/d/project/programming-lms/supabase/migrations/20261203000400_javascript_exercise_progress.sql"
wsl.exe -d Ubuntu -- bash -lc "docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /mnt/d/project/programming-lms/supabase/migrations/20261203000500_limit_javascript_practice_to_25.sql"
wsl.exe -d Ubuntu -- bash -lc "docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /mnt/d/project/programming-lms/supabase/migrations/20261203000600_student_learning_leaderboard.sql"
wsl.exe -d Ubuntu -- bash -lc "docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /mnt/d/project/programming-lms/supabase/migrations/20261203000700_expand_javascript_practice_to_100.sql"
wsl.exe -d Ubuntu -- bash -lc "docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /mnt/d/project/programming-lms/supabase/migrations/20261203000800_html_css_course_practice.sql"
wsl.exe -d Ubuntu -- bash -lc "docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /mnt/d/project/programming-lms/supabase/migrations/20261204000100_expand_javascript_practice_to_250.sql"
wsl.exe -d Ubuntu -- bash -lc "docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /mnt/d/project/programming-lms/supabase/migrations/20261204000200_assessment_experience.sql"
wsl.exe -d Ubuntu -- bash -lc "docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /mnt/d/project/programming-lms/supabase/seed.sql"
```

Alternatively, open Supabase Studio at `http://localhost:8001/` (use the
dashboard username and password from the private WSL `.env`) and run the
migrations in order, followed by `seed.sql`, in its SQL editor.

Create the six local demo accounts (two students, two teachers, two
administrators) using the service-role key from the private WSL `.env`. This
provisions their demo classrooms and writes their passwords only to the ignored
`.local/demo-accounts.txt` file. By default, the seeder generates a separate
random password for each account. Set `DEMO_ACCOUNT_PASSWORD` before seeding to
use one shared password for local demos only; never use shared demo passwords
in a deployed environment. Re-running the seeder resets those passwords, so
read the file locally after seeding:

```powershell
$serviceLine = wsl.exe -d Ubuntu -- bash -lc "grep '^SERVICE_ROLE_KEY=' ~/supabase-local/.env"
$env:SUPABASE_SERVICE_ROLE_KEY = $serviceLine -replace '^SERVICE_ROLE_KEY=', ''
pnpm --filter @programming-lms/api seed:demo-accounts
Remove-Item Env:\SUPABASE_SERVICE_ROLE_KEY
Remove-Variable serviceLine
```

Never put the service-role/secret key in `.env` values prefixed with `VITE_`.
For local development, start the applications in separate PowerShell windows.
The Vite development server is available only on this PC:

```powershell
pnpm dev:web
pnpm dev:api
```

The web app is served at `http://localhost:5173`; the API health endpoint is at
`http://localhost:3001/health`. See
[the architecture and delivery plan](docs/architecture.md) for the schema,
trust boundaries, and implementation sequence.

### Access from another device on trusted Wi-Fi

Do not expose the Vite development server to other devices: it serves individual
source modules and development tooling. For Wi-Fi access, build the app and use
Vite's preview server, which serves the bundled production output without source
maps. The browser still downloads the app's JavaScript bundle and public
configuration; frontend code and public keys cannot be made secret.

Both devices must be on the same trusted Wi-Fi network. Find this PC's current
Wi-Fi IPv4 address in PowerShell:

```powershell
(Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias 'Wi-Fi' |
  Where-Object { $_.IPAddress -notlike '169.254*' } |
  Select-Object -First 1 -ExpandProperty IPAddress)
```

Use that address below in place of `10.1.90.95` if it changes. Configure
Supabase's public/auth URLs and the app's public API URL to use the LAN address.
The app's anon key remains the same; never use the service-role key in the web
app:

```powershell
$lanIp = (Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias 'Wi-Fi' |
  Where-Object { $_.IPAddress -notlike '169.254*' } |
  Select-Object -First 1 -ExpandProperty IPAddress)
wsl.exe -d Ubuntu -- bash -lc "cd ~/supabase-local && sed -i 's|^SUPABASE_PUBLIC_URL=.*|SUPABASE_PUBLIC_URL=http://$lanIp`:8001|' .env && sed -i 's|^API_EXTERNAL_URL=.*|API_EXTERNAL_URL=http://$lanIp`:8001/auth/v1|' .env && sed -i 's|^SITE_URL=.*|SITE_URL=http://$lanIp`:5173|' .env && sed -i 's|^ADDITIONAL_REDIRECT_URLS=.*|ADDITIONAL_REDIRECT_URLS=http://localhost:5173/**,http://$lanIp`:5173/**|' .env && sh run.sh recreate"
$anonLine = wsl.exe -d Ubuntu -- bash -lc "grep '^ANON_KEY=' ~/supabase-local/.env"
$anonKey = $anonLine -replace '^ANON_KEY=', ''
$appEnv = "VITE_SUPABASE_URL=http://$lanIp`:8001`r`nVITE_SUPABASE_ANON_KEY=$anonKey`r`n"
[System.IO.File]::WriteAllText("$PWD\.env", $appEnv, [System.Text.UTF8Encoding]::new($false))
Remove-Variable anonLine, anonKey, appEnv

pnpm build
pnpm serve:web
```

The production preview is available at
`http://<this-PC's-Wi-Fi-IP>:5173`. Rebuild and restart `pnpm serve:web` after
changing `.env` (stop it with `Ctrl+C` first).
In Windows Settings, mark the Wi-Fi network **Private only if it is trusted**.
Then, from an elevated PowerShell, allow only the LMS ports from your current
Wi-Fi subnet; substitute your subnet if it differs:

```powershell
New-NetFirewallRule -DisplayName "Programming LMS on trusted Wi-Fi" `
  -Direction Inbound -Action Allow -Protocol TCP -LocalPort 5173,8001 `
  -RemoteAddress 10.1.90.0/23 -Profile Private
```

Open `http://<this-PC's-Wi-Fi-IP>:5173` on the other device and sign in with a
local LMS account. The host PC must keep the preview server and Supabase running.
This local setup uses demo accounts and may use email auto-confirm; do not use
it on public Wi-Fi or expose it to the internet.

## Implemented foundation

- React sign-up/sign-in and student course/lesson dashboard, with teacher
  classroom-progress and administrator account/course overview dashboards.
- Eleven Supabase migrations for identities, learning content, classrooms, and
  their row-level access policies, plus seeded local curriculum.
- Six generated local accounts and demo classroom assignments; passwords are
  saved only to the ignored local credentials file.
- Interactive binary-search visualization and written algorithm lessons.
- JavaScript challenge editor that runs student code in a sandboxed browser
  worker against public examples, with 250 progressive exercises grouped into
  a beginner path covering Console, Variables, Data Types, Strings, Operators,
  Conditions, Functions, Arrays, Loops, and Objects. Variable questions ask
  students to create and update `const` and `let` values. Console exercises
  accept printed output or a returned value; other exercises check returned
  values and accept printed output when no value is returned.
  Students see three questions at a time; solving all three unlocks the next
  set. Previous/next controls navigate individual questions, and a passing
  solution advances after five seconds unless the student stays. Each challenge
  has public examples. Attempts and completion are stored in Supabase and shown
  to the assigned teacher. Results are browser-checked practice, not trusted grades;
  code is not stored, and there is no server submission, hidden-test
  evaluation, or XP award.
- HTML and CSS courses at `/courses/html` and `/courses/css`, each with 200
  beginner exercises across 20 topics. HTML/CSS code updates an isolated,
  script-free live preview; HTML tags must be balanced before scoring, and CSS
  rubric checks inspect the student's own rules and rendered styles. Each
  question has a 10-point rubric. The HTML path starts with three H1-only
  exercises, then combines H1 and H2, and progressively adds each topic to
  integrated page-building challenges. Students get previous/next navigation
  and a five-second auto-advance after a perfect rubric. Revised HTML questions
  use new IDs so older progress remains stored without falsely marking the new
  challenge solved. Source code is not saved, and marks are practice feedback
  rather than official grades.
- Dedicated `/leaderboard`, `/certificates`, and `/quiz` pages provide
  course-specific standings, printable completion certificates, and
  teacher-hosted live quiz rooms. Certificates unlock when every current
  question in a course is solved. Quiz questions are selected only from the
  chosen course's existing question bank; each round is timed and the room
  scoreboard updates live. Quiz points are for practice and fun, not grades.
- The student dashboard combines the ordered path, beginner definitions and
  examples, and per-topic progress. Optional
  written lessons expand in the same learning space; searching/sorting and
  data-structure courses are hidden from students for now.
- Fastify API health endpoint; the API does not execute student code.

Use `pnpm typecheck` and `pnpm build` to validate the workspace. See
[the architecture and delivery plan](docs/architecture.md) for the remaining
milestones and trust boundaries.
