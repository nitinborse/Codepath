import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { AdminHome } from './components/AdminHome'
import { CertificateCenter } from './components/CertificateCenter'
import { LeaderboardPage } from './components/LeaderboardPage'
import { LessonView } from './components/LessonView'
import { LiveQuizArena } from './components/LiveQuizArena'
import { StudentHome } from './components/StudentHome'
import { TeacherHome } from './components/TeacherHome'
import type { AppRole } from './data/learning'
import { supabase } from './lib/supabase'

const PracticeChallenges = lazy(() =>
  import('./components/PracticeChallenges').then(({ PracticeChallenges: component }) => ({ default: component }))
)
const WebCoursePractice = lazy(() =>
  import('./components/WebCoursePractice').then(({ WebCoursePractice: component }) => ({ default: component }))
)

type CourseSlug = 'javascript' | 'html' | 'css'
type WorkspaceTool = 'leaderboard' | 'certificates' | 'quiz'

const courseNavigation: Array<{ slug: CourseSlug; label: string }> = [
  { slug: 'javascript', label: 'JavaScript' },
  { slug: 'html', label: 'HTML' },
  { slug: 'css', label: 'CSS' },
]

function getCourseSlug(pathname: string): CourseSlug | null {
  const match = /^\/courses\/(javascript|html|css)\/?$/.exec(pathname)
  const slug = match?.[1]
  return slug === 'javascript' || slug === 'html' || slug === 'css' ? slug : null
}

function getWorkspaceTool(pathname: string): WorkspaceTool | null {
  const match = /^\/(leaderboard|certificates|quiz)\/?$/.exec(pathname)
  const tool = match?.[1]
  return tool === 'leaderboard' || tool === 'certificates' || tool === 'quiz' ? tool : null
}

export function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAccountLoading, setIsAccountLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSigningUp, setIsSigningUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [accountName, setAccountName] = useState('')
  const [role, setRole] = useState<AppRole | null>(null)
  const [courseSlug, setCourseSlug] = useState<CourseSlug>(() =>
    typeof window === 'undefined' ? 'javascript' : getCourseSlug(window.location.pathname) ?? 'javascript'
  )
  const [activeTool, setActiveTool] = useState<WorkspaceTool | null>(() =>
    typeof window === 'undefined' ? null : getWorkspaceTool(window.location.pathname)
  )
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null)
  const [isPracticeOpen, setIsPracticeOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    void supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return
        if (sessionError) setError(sessionError.message)
        setSession(data.session)
      })
      .catch((sessionError: unknown) => {
        if (active) setError(sessionError instanceof Error ? sessionError.message : 'Could not load session.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session) {
      setAccountName('')
      setRole(null)
      setIsAccountLoading(false)
      return
    }

    let active = true
    setIsAccountLoading(true)
    setError('')

    void Promise.all([
      supabase
        .from('profiles')
        .select('display_name')
        .eq('id', session.user.id)
        .single()
        .returns<{ display_name: string }>(),
      supabase
        .from('profile_roles')
        .select('role_id')
        .eq('user_id', session.user.id)
        .returns<{ role_id: AppRole }[]>(),
    ])
      .then(([profileResult, rolesResult]) => {
        if (profileResult.error) throw new Error(`Could not load profile: ${profileResult.error.message}`)
        if (rolesResult.error) throw new Error(`Could not load account roles: ${rolesResult.error.message}`)

        const accountRole = (['administrator', 'teacher', 'student'] as const).find((candidate) =>
          rolesResult.data.some(({ role_id }) => role_id === candidate)
        )
        if (!accountRole) throw new Error('This account does not have an assigned LMS role.')

        if (active) {
          setAccountName(profileResult.data.display_name)
          setRole(accountRole)
        }
      })
      .catch((accountError: unknown) => {
        if (active) setError(accountError instanceof Error ? accountError.message : 'Could not load account details.')
      })
      .finally(() => {
        if (active) setIsAccountLoading(false)
      })

    return () => {
      active = false
    }
  }, [session])

  useEffect(() => {
    function syncCourseRoute() {
      const currentCourse = getCourseSlug(window.location.pathname)
      const currentTool = getWorkspaceTool(window.location.pathname)
      if (currentCourse) {
        setCourseSlug(currentCourse)
        setActiveTool(null)
      } else if (currentTool) {
        setActiveTool(currentTool)
      } else if (session && role === 'student') {
        window.history.replaceState(null, '', '/courses/javascript')
        setCourseSlug('javascript')
        setActiveTool(null)
      } else {
        setCourseSlug('javascript')
        setActiveTool(null)
      }
      setActiveLessonId(null)
      setIsPracticeOpen(false)
    }

    if (
      session && role === 'student' &&
      !getCourseSlug(window.location.pathname) &&
      !getWorkspaceTool(window.location.pathname)
    ) {
      window.history.replaceState(null, '', '/courses/javascript')
      setCourseSlug('javascript')
      setActiveTool(null)
    }
    window.addEventListener('popstate', syncCourseRoute)
    return () => window.removeEventListener('popstate', syncCourseRoute)
  }, [role, session])

  function navigateToCourse(nextCourse: CourseSlug) {
    const nextPath = `/courses/${nextCourse}`
    if (window.location.pathname !== nextPath) window.history.pushState(null, '', nextPath)
    setCourseSlug(nextCourse)
    setActiveTool(null)
    setActiveLessonId(null)
    setIsPracticeOpen(false)
  }

  function navigateToTool(tool: WorkspaceTool) {
    const nextPath = `/${tool}`
    if (window.location.pathname !== nextPath) window.history.pushState(null, '', nextPath)
    setActiveTool(tool)
    setActiveLessonId(null)
    setIsPracticeOpen(false)
  }

  function navigateHome() {
    const nextPath = role === 'student' ? '/courses/javascript' : '/'
    if (window.location.pathname !== nextPath) window.history.pushState(null, '', nextPath)
    setCourseSlug('javascript')
    setActiveTool(null)
    setActiveLessonId(null)
    setIsPracticeOpen(false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setIsSubmitting(true)

    try {
      if (isSigningUp) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: displayName } },
        })

        if (signUpError) throw signUpError
        if (!data.session) setMessage('Account created. Check your email to confirm before signing in.')
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        if (signInError) throw signInError
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Authentication failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleSignOut() {
    setError('')
    try {
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) setError(signOutError.message)
      else {
        setActiveLessonId(null)
        setIsPracticeOpen(false)
        setEmail('')
        setPassword('')
      }
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : 'Could not sign out.')
    }
  }

  if (isLoading) {
    return <main className="shell"><p className="status">Loading your session…</p></main>
  }

  // Presentation-only page title for the topbar.
  let pageTitle = 'Learning space'
  let pageSubtitle = 'Continue where you left off.'
  if (role === 'student') {
    if (activeTool === 'leaderboard') {
      pageTitle = 'Leaderboard'
      pageSubtitle = 'Celebrate steady progress across your courses.'
    } else if (activeTool === 'certificates') {
      pageTitle = 'Certificates'
      pageSubtitle = 'Complete every assessed question to earn a certificate.'
    } else if (activeTool === 'quiz') {
      pageTitle = 'Live quiz arena'
      pageSubtitle = 'Host or join a class race drawn from course questions.'
    } else if (courseSlug === 'javascript') {
      pageTitle = activeLessonId ? 'Lesson' : 'Learning space'
      pageSubtitle = 'Pick up where you left off and keep building.'
    } else {
      pageTitle = `${courseSlug.charAt(0).toUpperCase() + courseSlug.slice(1)} Foundations`
      pageSubtitle = 'Build one step at a time.'
    }
  } else if (role === 'teacher') {
    pageTitle = activeTool === 'quiz' ? 'Live quiz arena' : 'Teacher workspace'
    pageSubtitle = 'Guide your classroom and review student progress.'
  } else if (role === 'administrator') {
    pageTitle = 'Platform administration'
    pageSubtitle = 'Manage accounts and platform content.'
  }

  return (
    <main className={session ? 'shell workspace-shell' : 'shell'}>
      {session ? (
        <div className="workspace-shell">
          <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Navigation">
            <div className="sidebar-inner">
              <div className="sidebar-brand">
                <span className="brand-mark" aria-hidden="true">&lt;/&gt;</span>
                CODEPATH
              </div>
              <nav className="sidebar-nav">
                {role === 'student' && (
                  <div className="sidebar-section">
                    <span className="sidebar-section-label">Learn</span>
                    {courseNavigation.map(({ slug, label }) => (
                      <button
                        className={`sidebar-item ${activeTool === null && courseSlug === slug ? 'active' : ''}`}
                        key={slug}
                        onClick={() => navigateToCourse(slug)}
                        type="button"
                      >
                        <svg className="sidebar-icon course-icon" viewBox="0 0 24 24" aria-hidden="true">
                          {slug === 'javascript' ? (
                            <><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><text x="5.4" y="15.5">JS</text></>
                          ) : slug === 'html' ? (
                            <><path d="M5 3h14l-1.3 15L12 21l-5.7-3L5 3z" /><path d="M8.5 7h7l-.4 4.5H9.1l.4 3.3 2.5.8 2.5-.8.1-1.5" /></>
                          ) : (
                            <><path d="M5 3h14l-1.3 15L12 21l-5.7-3L5 3z" /><path d="M8.5 7h7M8.8 10.5h6.4l-.4 3.8-2.8.9-2.7-.9" /></>
                          )}
                        </svg>
                        {label}
                      </button>
                    ))}
                    <button className={`sidebar-item ${activeTool === 'leaderboard' ? 'active' : ''}`} onClick={() => navigateToTool('leaderboard')} type="button">
                      <svg className="sidebar-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5m0 14h16M8 15v-4m4 4V7m4 8v-6m4 6V4" /></svg>
                      Leaderboard
                    </button>
                    <button className={`sidebar-item ${activeTool === 'certificates' ? 'active' : ''}`} onClick={() => navigateToTool('certificates')} type="button">
                      <svg className="sidebar-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5" /><path d="m8.5 13-1 8 4.5-2.5 4.5 2.5-1-8" /></svg>
                      Certificates
                    </button>
                    <button className={`sidebar-item ${activeTool === 'quiz' ? 'active' : ''}`} onClick={() => navigateToTool('quiz')} type="button">
                      <svg className="sidebar-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 4.4 1.6c-1 .9-1.9 1.2-1.9 2.6M12 17h.01" /></svg>
                      Quiz arena
                    </button>
                  </div>
                )}
              </nav>
              <div className="sidebar-divider" aria-hidden="true" />
              <footer className="sidebar-footer">
                <div className="sidebar-profile">
                  <div className="avatar">{accountName ? accountName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() : '?'}</div>
                  <div className="sidebar-profile-name">
                    <span>{accountName}</span>
                    <span className="sidebar-profile-role">{role}</span>
                  </div>
                </div>
                <button className="sidebar-signout" onClick={handleSignOut} type="button">
                  <svg className="sidebar-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></svg>
                  Sign out
                </button>
              </footer>
            </div>
          </aside>
          <div className="workspace-body">
            <header className="topbar">
              <div className="topbar-left">
                <button className="mobile-menu-button" aria-label="Toggle navigation" onClick={() => setSidebarOpen(!sidebarOpen)} type="button">
                  <svg className="sidebar-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
                </button>
                <div className="topbar-brand">
                  <span className="brand-mark" aria-hidden="true">&lt;/&gt;</span>
                  <span>CODEPATH</span>
                </div>
                <div>
                  <h1 className="topbar-title">{pageTitle}</h1>
                  <p className="topbar-subtitle">{pageSubtitle}</p>
                </div>
              </div>
              <div className="topbar-center">
                <div className="topbar-search">
                  <svg className="sidebar-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5" /><path d="m16 16 4 4" /></svg>
                  <input placeholder="Search…" />
                </div>
              </div>
              <div className="topbar-actions">
                <button className="topbar-button" aria-label="Notifications" type="button">
                  <svg className="sidebar-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 8-3 10h18c0-2-3-3-3-10M10 22h4" /></svg>
                </button>
                <button className="topbar-button" aria-label="Help" type="button">
                  <svg className="sidebar-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 4.4 1.6c-1 .9-1.9 1.2-1.9 2.6M12 17h.01" /></svg>
                </button>
                <div className="topbar-avatar">{accountName ? accountName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() : '?'}</div>
              </div>
            </header>
            <div className="workspace-main">
              {isAccountLoading && <p className="status">Loading your learning space…</p>}
              {error && <p className="feedback error account-error" role="alert">{error}</p>}
          {!isAccountLoading && role === 'student' && (
            activeTool === 'leaderboard' ? (
              <LeaderboardPage onBack={navigateHome} />
            ) : activeTool === 'certificates' ? (
              <CertificateCenter displayName={accountName} userId={session.user.id} onBack={navigateHome} />
            ) : activeTool === 'quiz' ? (
              <LiveQuizArena displayName={accountName} role="student" userId={session.user.id} onBack={navigateHome} />
            ) : courseSlug !== 'javascript' ? (
              <Suspense fallback={<p className="status">Loading {courseSlug.toUpperCase()} course…</p>}>
                <WebCoursePractice courseSlug={courseSlug} key={courseSlug} userId={session.user.id} />
              </Suspense>
            ) : activeLessonId ? (
              <LessonView lessonId={activeLessonId} onBack={() => setActiveLessonId(null)} />
            ) : isPracticeOpen ? (
              <Suspense fallback={<p className="status">Loading JavaScript practice…</p>}>
                <PracticeChallenges onBack={() => setIsPracticeOpen(false)} userId={session.user.id} />
              </Suspense>
            ) : (
              <StudentHome
                displayName={accountName}
                onOpenCertificates={() => navigateToTool('certificates')}
                onOpenLeaderboard={() => navigateToTool('leaderboard')}
                onOpenPractice={() => setIsPracticeOpen(true)}
                onOpenLesson={setActiveLessonId}
                onOpenQuiz={() => navigateToTool('quiz')}
                userId={session.user.id}
              />
            )
          )}
          {!isAccountLoading && role === 'teacher' && (
            activeTool === 'quiz' ? (
              <LiveQuizArena displayName={accountName} role="teacher" userId={session.user.id} onBack={navigateHome} />
            ) : (
              <TeacherHome displayName={accountName} onOpenQuiz={() => navigateToTool('quiz')} userId={session.user.id} />
            )
          )}
          {!isAccountLoading && role === 'administrator' && <AdminHome displayName={accountName} />}
            </div>
          </div>
        </div>
      ) : (
        <>
          <header className="brand">
            <span className="brand-mark" aria-hidden="true">&lt;/&gt;</span>
            <span>CODEPATH</span>
          </header>

          <section className="panel" aria-labelledby="form-title">
          <p className="eyebrow">LEARN BY BUILDING</p>
          <h1 id="form-title">{isSigningUp ? 'Start your journey' : 'Welcome back'}</h1>
          <p className="muted">
            {isSigningUp ? 'Create a student account to begin.' : 'Sign in to continue learning.'}
          </p>

          <form onSubmit={handleSubmit}>
            {isSigningUp && (
              <label>
                Display name
                <input
                  autoComplete="name"
                  maxLength={80}
                  onChange={(event) => setDisplayName(event.target.value)}
                  required
                  value={displayName}
                />
              </label>
            )}
            <label>
              Email
              <input
                autoComplete="email"
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </label>
            <label>
              Password
              <input
                autoComplete={isSigningUp ? 'new-password' : 'current-password'}
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </label>
            {error && <p className="feedback error" role="alert">{error}</p>}
            {message && <p className="feedback success" role="status">{message}</p>}
            <button className="primary-button" disabled={isSubmitting} type="submit">
              {isSubmitting ? 'Please wait…' : isSigningUp ? 'Create student account' : 'Sign in'}
            </button>
          </form>

          <button
            className="text-button"
            onClick={() => {
              setIsSigningUp(!isSigningUp)
              setError('')
              setMessage('')
            }}
            type="button"
          >
            {isSigningUp ? 'Already have an account? Sign in' : 'New here? Create an account'}
          </button>
        </section>
        </>
      )}
      {!session && <footer>Built for curious minds and persistent problem-solvers.</footer>}
    </main>
  )
}
