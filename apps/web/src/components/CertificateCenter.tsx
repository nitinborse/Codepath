import { useEffect, useState } from 'react'
import { javascriptExercises } from '../data/javascriptExercises'
import { webCourses } from '../data/webCourseExercises'
import { supabase } from '../lib/supabase'

interface JavaScriptProgressRecord {
  exercise_id: string
  is_solved: boolean
  solved_at: string | null
}

interface WebProgressRecord {
  course_slug: 'html' | 'css'
  exercise_id: string
  is_solved: boolean
  solved_at: string | null
}

interface CourseCompletion {
  slug: 'javascript' | 'html' | 'css'
  title: string
  solved: number
  total: number
  completedAt: string | null
}

interface CertificateCenterProps {
  displayName: string
  userId: string
  onBack: () => void
}

const courseIds = {
  javascript: new Set(javascriptExercises.map(({ id }) => id)),
  html: new Set(webCourses.html.exercises.map(({ id }) => id)),
  css: new Set(webCourses.css.exercises.map(({ id }) => id)),
}

function getCourseCompletion(
  slug: CourseCompletion['slug'],
  title: string,
  activeIds: Set<string>,
  records: Array<{ exercise_id: string; is_solved: boolean; solved_at: string | null }>
): CourseCompletion {
  const solvedRecords = records.filter(({ exercise_id, is_solved }) => activeIds.has(exercise_id) && is_solved)
  const solvedIds = new Set(solvedRecords.map(({ exercise_id }) => exercise_id))
  const timestamps = solvedRecords.map(({ solved_at }) => {
    if (!solved_at || !Number.isFinite(Date.parse(solved_at))) {
      throw new Error(`The saved ${title} completion date is missing or invalid.`)
    }
    return Date.parse(solved_at)
  })

  return {
    slug,
    title,
    solved: solvedIds.size,
    total: activeIds.size,
    completedAt: solvedIds.size === activeIds.size && timestamps.length === activeIds.size
      ? new Date(Math.max(...timestamps)).toISOString()
      : null,
  }
}

export function CertificateCenter({ displayName, userId, onBack }: CertificateCenterProps) {
  const [completions, setCompletions] = useState<CourseCompletion[]>([])
  const [selectedCertificate, setSelectedCertificate] = useState<CourseCompletion | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function loadCompletions() {
      setIsLoading(true)
      setError('')
      try {
        const [javascriptResult, webResult] = await Promise.all([
          supabase
            .from('javascript_exercise_progress')
            .select('exercise_id, is_solved, solved_at')
            .eq('user_id', userId)
            .returns<JavaScriptProgressRecord[]>(),
          supabase
            .from('web_course_exercise_progress')
            .select('course_slug, exercise_id, is_solved, solved_at')
            .eq('user_id', userId)
            .returns<WebProgressRecord[]>(),
        ])
        if (javascriptResult.error) throw new Error(`Could not load JavaScript completion: ${javascriptResult.error.message}`)
        if (webResult.error) throw new Error(`Could not load HTML/CSS completion: ${webResult.error.message}`)

        const result = [
          getCourseCompletion('javascript', 'JavaScript Foundations', courseIds.javascript, javascriptResult.data),
          getCourseCompletion('html', 'HTML Foundations', courseIds.html, webResult.data.filter(({ course_slug }) => course_slug === 'html')),
          getCourseCompletion('css', 'CSS Foundations', courseIds.css, webResult.data.filter(({ course_slug }) => course_slug === 'css')),
        ]
        if (active) setCompletions(result)
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load course completion.')
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadCompletions()
    return () => {
      active = false
    }
  }, [userId])

  return (
    <section className="recognition-page certificate-page">
      <header className="recognition-heading certificate-toolbar">
        <div>
          <p className="eyebrow">YOUR ACHIEVEMENTS</p>
          <h1>Course certificates</h1>
          <p className="muted">Complete every assessed question in a course to earn its certificate.</p>
        </div>
        <button className="secondary-button" onClick={onBack} type="button">← Learning space</button>
      </header>

      {isLoading && <p className="status">Checking your course completion…</p>}
      {error && <p className="feedback error" role="alert">{error}</p>}
      {!isLoading && !error && !selectedCertificate && (
        <div className="certificate-course-grid">
          {completions.map((course) => {
            const isComplete = course.completedAt !== null
            const percentage = Math.round(course.solved / course.total * 100)
            return (
              <article className="certificate-course-card" key={course.slug}>
                <span className={isComplete ? 'certificate-status complete' : 'certificate-status'}>
                  {isComplete ? 'Certificate earned' : 'In progress'}
                </span>
                <h2>{course.title}</h2>
                <p>{course.solved} of {course.total} questions solved</p>
                <div className="learning-progress-track" role="progressbar" aria-label={`${course.title} completion`} aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100}>
                  <span style={{ width: `${percentage}%` }} />
                </div>
                {isComplete ? (
                  <button className="primary-button" onClick={() => setSelectedCertificate(course)} type="button">
                    View certificate
                  </button>
                ) : (
                  <p className="muted">Solve every question with all public tests or rubric checks passing to unlock your certificate.</p>
                )}
              </article>
            )
          })}
        </div>
      )}

      {!isLoading && !error && selectedCertificate && selectedCertificate.completedAt && (
        <>
          <div className="certificate-actions">
            <button className="secondary-button" onClick={() => setSelectedCertificate(null)} type="button">← All certificates</button>
            <button className="primary-button" onClick={() => window.print()} type="button">Print or save as PDF</button>
          </div>
          <article className="certificate-sheet certificate-print-target">
            <div className="certificate-frame">
              <p className="certificate-platform">CODEPATH · PROGRAMMING LMS</p>
              <div className="certificate-emblem" aria-hidden="true">&lt;/&gt;</div>
              <p className="certificate-kicker">CERTIFICATE OF COMPLETION</p>
              <h2>Presented to</h2>
              <p className="certificate-student-name">{displayName}</p>
              <p className="certificate-copy">
                for successfully completing the assessed learning path in
              </p>
              <h3>{selectedCertificate.title}</h3>
              <p className="certificate-copy">
                demonstrating persistence, practice, and growing skill through {selectedCertificate.total} course questions.
              </p>
              <div className="certificate-signoff">
                <div>
                  <strong>{new Date(selectedCertificate.completedAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}</strong>
                  <span>Completion date</span>
                </div>
                <div>
                  <strong>CODEPATH</strong>
                  <span>Learning platform</span>
                </div>
              </div>
              <p className="certificate-id">
                Certificate reference · {selectedCertificate.slug.toUpperCase()}-{selectedCertificate.completedAt.slice(0, 10).replace(/-/g, '')}-{userId.slice(0, 8).toUpperCase()}
              </p>
            </div>
          </article>
        </>
      )}
    </section>
  )
}
