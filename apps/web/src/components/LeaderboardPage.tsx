import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

type LeaderboardCourse = 'javascript' | 'html' | 'css'

interface LeaderboardRecord {
  course_slug: LeaderboardCourse
  course_title: string
  leaderboard_rank: number
  display_name: string
  questions_solved: number
  total_questions: number
  is_current_user: boolean
}

const courses: LeaderboardCourse[] = ['javascript', 'html', 'css']

function isLeaderboardRecord(value: unknown): value is LeaderboardRecord {
  return typeof value === 'object' && value !== null &&
    'course_slug' in value && (value.course_slug === 'javascript' || value.course_slug === 'html' || value.course_slug === 'css') &&
    'course_title' in value && typeof value.course_title === 'string' &&
    'leaderboard_rank' in value && typeof value.leaderboard_rank === 'number' &&
    'display_name' in value && typeof value.display_name === 'string' &&
    'questions_solved' in value && typeof value.questions_solved === 'number' &&
    'total_questions' in value && typeof value.total_questions === 'number' &&
    'is_current_user' in value && typeof value.is_current_user === 'boolean'
}

interface LeaderboardPageProps {
  onBack: () => void
}

export function LeaderboardPage({ onBack }: LeaderboardPageProps) {
  const [records, setRecords] = useState<LeaderboardRecord[]>([])
  const [selectedCourse, setSelectedCourse] = useState<LeaderboardCourse>('javascript')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function loadLeaderboard() {
      setIsLoading(true)
      setError('')
      try {
        const { data, error: loadError } = await supabase.rpc('get_course_leaderboards')
        if (loadError) throw new Error(`Could not load course leaderboards: ${loadError.message}`)
        if (!Array.isArray(data) || !data.every(isLeaderboardRecord)) {
          throw new Error('The course leaderboard returned invalid data.')
        }
        if (active) setRecords(data)
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load course leaderboards.')
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadLeaderboard()
    return () => {
      active = false
    }
  }, [])

  const selectedRecords = records.filter(({ course_slug }) => course_slug === selectedCourse)
  const currentStudent = selectedRecords.find(({ is_current_user }) => is_current_user)

  return (
    <section className="recognition-page">
      <header className="recognition-heading">
        <div>
          <p className="eyebrow">LEARNER COMMUNITY</p>
          <h1>Course leaderboards</h1>
          <p className="muted">Celebrate steady progress across the courses you are learning.</p>
        </div>
        <button className="secondary-button" onClick={onBack} type="button">← Learning space</button>
      </header>

      <div className="leaderboard-course-tabs" aria-label="Choose a course leaderboard">
        {courses.map((courseSlug) => (
          <button
            aria-pressed={selectedCourse === courseSlug}
            className={selectedCourse === courseSlug ? 'course-route-link active' : 'course-route-link'}
            key={courseSlug}
            onClick={() => setSelectedCourse(courseSlug)}
            type="button"
          >
            {courseSlug === 'javascript' ? 'JavaScript' : courseSlug.toUpperCase()}
          </button>
        ))}
      </div>

      {isLoading && <p className="status">Loading course standings…</p>}
      {error && <p className="feedback error" role="alert">{error}</p>}
      {!isLoading && !error && currentStudent && (
        <div className="leaderboard-summary">
          <strong>Your {selectedRecords[0]?.course_title} standing</strong>
          <span>Rank #{currentStudent.leaderboard_rank}</span>
          <span>{currentStudent.questions_solved} / {currentStudent.total_questions} solved</span>
        </div>
      )}
      {!isLoading && !error && selectedRecords.length === 0 && (
        <p className="notice">No student standings are available yet.</p>
      )}
      {!isLoading && !error && selectedRecords.length > 0 && (
        <>
          <p className="leaderboard-note">
            Rankings use solved practice questions only. Browser-based results are for learning and friendly competition, not official grades.
          </p>
          <div className="leaderboard-table-wrap">
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Student</th>
                  <th scope="col">Questions solved</th>
                  <th scope="col">Course progress</th>
                </tr>
              </thead>
              <tbody>
                {selectedRecords.map((student) => {
                  const percentage = Math.round(student.questions_solved / student.total_questions * 100)
                  return (
                    <tr className={student.is_current_user ? 'leaderboard-self' : undefined} key={`${selectedCourse}-${student.leaderboard_rank}-${student.display_name}`}>
                      <td>#{student.leaderboard_rank}</td>
                      <td>{student.display_name}{student.is_current_user ? ' (you)' : ''}</td>
                      <td>{student.questions_solved} / {student.total_questions}</td>
                      <td>
                        <div className="leaderboard-progress">
                          <span>{percentage}%</span>
                          <span className="learning-progress-track" role="progressbar" aria-label={`${student.display_name} course progress`} aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100}>
                            <span style={{ width: `${percentage}%` }} />
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}
