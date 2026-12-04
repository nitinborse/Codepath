import { randomBytes } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createClient, type User } from '@supabase/supabase-js'

const demoAccounts = [
  { email: 'student1@lms.test', displayName: 'Shubham Suralkar', role: 'student' },
  { email: 'student2@lms.test', displayName: 'Deepak Patil', role: 'student' },
  { email: 'teacher1@lms.test', displayName: 'Nitin Borse', role: 'teacher' },
  { email: 'teacher2@lms.test', displayName: 'Sharda Bari', role: 'teacher' },
  { email: 'admin1@lms.test', displayName: 'Nitin Borse', role: 'administrator' },
  { email: 'admin2@lms.test', displayName: 'Riley Administrator', role: 'administrator' },
] as const

function requireEnvironmentValue(name: string) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`${name} is required to seed local demo accounts.`)
  }
  return value
}

const supabase = createClient(
  process.env.SUPABASE_URL ?? 'http://localhost:8001',
  requireEnvironmentValue('SUPABASE_SERVICE_ROLE_KEY'),
  { auth: { autoRefreshToken: false, persistSession: false } }
)

const existingUsers: User[] = []
let page = 1

while (true) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 })
  if (error) throw new Error(`Could not list local Auth users: ${error.message}`)

  existingUsers.push(...data.users)
  if (data.users.length < 1000) break
  page += 1
}

const credentials: string[] = [
  'Local LMS demo accounts',
  'Passwords are for this local development instance only.',
  '',
]
const userIds = new Map<string, string>()
const outputDirectory = resolve(process.cwd(), '..', '..', '.local')
const credentialsPath = resolve(outputDirectory, 'demo-accounts.txt')

function saveCredentials() {
  mkdirSync(outputDirectory, { recursive: true })
  writeFileSync(credentialsPath, `${credentials.join('\n')}\n`, { mode: 0o600 })
}

for (const account of demoAccounts) {
  const password = process.env.DEMO_ACCOUNT_PASSWORD || randomBytes(24).toString('base64url')
  const existingUser = existingUsers.find((user) => user.email === account.email)

  const { data, error } = existingUser
    ? await supabase.auth.admin.updateUserById(existingUser.id, {
        email_confirm: true,
        password,
        user_metadata: { display_name: account.displayName },
      })
    : await supabase.auth.admin.createUser({
        email: account.email,
        email_confirm: true,
        password,
        user_metadata: { display_name: account.displayName },
      })

  if (error) throw new Error(`Could not provision ${account.email}: ${error.message}`)
  const user = data.user
  if (!user) throw new Error(`Auth did not return a user for ${account.email}.`)
  userIds.set(account.email, user.id)
  credentials.push(`${account.role}\t${account.email}\t${password}`)
  saveCredentials()

  const { error: profileError } = await supabase.from('profiles').upsert({
    id: user.id,
    display_name: account.displayName,
  })
  if (profileError) throw new Error(`Could not provision profile for ${account.email}: ${profileError.message}`)

  const { error: clearRolesError } = await supabase
    .from('profile_roles')
    .delete()
    .eq('user_id', user.id)
  if (clearRolesError) throw new Error(`Could not reset roles for ${account.email}: ${clearRolesError.message}`)

  const { error: assignRoleError } = await supabase.from('profile_roles').insert({
    user_id: user.id,
    role_id: account.role,
  })
  if (assignRoleError) throw new Error(`Could not assign ${account.role} to ${account.email}: ${assignRoleError.message}`)
}

const firstTeacherId = userIds.get('teacher1@lms.test')
const secondTeacherId = userIds.get('teacher2@lms.test')
const firstStudentId = userIds.get('student1@lms.test')
const secondStudentId = userIds.get('student2@lms.test')

if (!firstTeacherId || !secondTeacherId || !firstStudentId || !secondStudentId) {
  throw new Error('Demo teacher and student accounts are required before creating classrooms.')
}

const classroomSeeds = [
  {
    id: '70000000-0000-4000-8000-000000000001',
    teacher_id: firstTeacherId,
    name: 'Foundations A',
    invite_code: 'LMS-DEMO-A',
  },
  {
    id: '70000000-0000-4000-8000-000000000002',
    teacher_id: secondTeacherId,
    name: 'Foundations B',
    invite_code: 'LMS-DEMO-B',
  },
]

const { error: classroomsError } = await supabase
  .from('classrooms')
  .upsert(classroomSeeds, { onConflict: 'id' })
if (classroomsError) throw new Error(`Could not create demo classrooms: ${classroomsError.message}`)

const { error: membershipsError } = await supabase.from('classroom_students').upsert([
  {
    classroom_id: '70000000-0000-4000-8000-000000000001',
    student_id: firstStudentId,
  },
  {
    classroom_id: '70000000-0000-4000-8000-000000000002',
    student_id: secondStudentId,
  },
], { onConflict: 'classroom_id,student_id' })
if (membershipsError) throw new Error(`Could not enroll demo students: ${membershipsError.message}`)

const { error: assignmentsError } = await supabase.from('classroom_courses').upsert([
  { classroom_id: classroomSeeds[0].id, course_id: '10000000-0000-4000-8000-000000000001' },
  { classroom_id: classroomSeeds[0].id, course_id: '10000000-0000-4000-8000-000000000002' },
  { classroom_id: classroomSeeds[1].id, course_id: '10000000-0000-4000-8000-000000000001' },
  { classroom_id: classroomSeeds[1].id, course_id: '10000000-0000-4000-8000-000000000003' },
], { onConflict: 'classroom_id,course_id' })
if (assignmentsError) throw new Error(`Could not assign courses to demo classrooms: ${assignmentsError.message}`)

console.log(`Created or refreshed six local demo accounts. Credentials saved to ${credentialsPath}`)
