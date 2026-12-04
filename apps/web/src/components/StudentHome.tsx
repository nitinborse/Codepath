import { useEffect, useState } from 'react'
import {
  getJavaScriptQuestionNumber,
  getJavaScriptTopic,
  javascriptQuestionCount,
  javascriptTopics,
} from '../data/javascriptTopics'
import { fetchStudentCourses, type StudentCourse } from '../data/learning'
import { supabase } from '../lib/supabase'

interface StudentHomeProps {
  displayName: string
  userId: string
  onOpenPractice: () => void
  onOpenLesson: (lessonId: string) => void
  onOpenLeaderboard: () => void
  onOpenCertificates: () => void
  onOpenQuiz: () => void
}

interface PracticeProgressRecord {
  exercise_id: string
  attempt_count: number
  is_solved: boolean
}

interface LeaderboardRecord {
  leaderboard_rank: number
  display_name: string
  lessons_completed: number
  questions_solved: number
  is_current_user: boolean
}

function isLeaderboardRecord(value: unknown): value is LeaderboardRecord {
  return typeof value === 'object' && value !== null &&
    'leaderboard_rank' in value && typeof value.leaderboard_rank === 'number' &&
    'display_name' in value && typeof value.display_name === 'string' &&
    'lessons_completed' in value && typeof value.lessons_completed === 'number' &&
    'questions_solved' in value && typeof value.questions_solved === 'number' &&
    'is_current_user' in value && typeof value.is_current_user === 'boolean'
}

export function StudentHome({
  displayName,
  userId,
  onOpenPractice,
  onOpenLesson,
  onOpenLeaderboard,
  onOpenCertificates,
  onOpenQuiz,
}: StudentHomeProps) {
  const [courses, setCourses] = useState<StudentCourse[]>([])
  const [isLoadingLessons, setIsLoadingLessons] = useState(true)
  const [lessonsError, setLessonsError] = useState('')
  const [practiceRecords, setPracticeRecords] = useState<PracticeProgressRecord[]>([])
  const [isLoadingPractice, setIsLoadingPractice] = useState(true)
  const [practiceError, setPracticeError] = useState('')
  const [leaderboard, setLeaderboard] = useState<LeaderboardRecord[]>([])
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(true)
  const [leaderboardError, setLeaderboardError] = useState('')

  useEffect(() => {
    let active = true
    setCourses([])
    setIsLoadingLessons(true)
    setLessonsError('')
    void fetchStudentCourses(userId)
      .then((result) => {
        if (active) setCourses(result)
      })
      .catch((loadError: unknown) => {
        if (active) setLessonsError(loadError instanceof Error ? loadError.message : 'Could not load lesson progress.')
      })
      .finally(() => {
        if (active) setIsLoadingLessons(false)
      })

    return () => {
      active = false
    }
  }, [userId])

  useEffect(() => {
    let active = true
    setPracticeRecords([])
    setIsLoadingPractice(true)
    setPracticeError('')
    async function loadPracticeProgress() {
      try {
        const { data, error } = await supabase
          .from('javascript_exercise_progress')
          .select('exercise_id, attempt_count, is_solved')
          .eq('user_id', userId)
          .returns<PracticeProgressRecord[]>()
        if (error) throw new Error(`Could not load practice progress: ${error.message}`)
        if (active) {
          setPracticeRecords(data.filter(({ exercise_id }) => getJavaScriptQuestionNumber(exercise_id) !== undefined))
        }
      } catch (loadError) {
        if (active) setPracticeError(loadError instanceof Error ? loadError.message : 'Could not load practice progress.')
      } finally {
        if (active) setIsLoadingPractice(false)
      }
    }

    void loadPracticeProgress()
    return () => {
      active = false
    }
  }, [userId])

  useEffect(() => {
    let active = true
    setLeaderboard([])
    setIsLoadingLeaderboard(true)
    setLeaderboardError('')
    async function loadLeaderboard() {
      try {
        const { data, error } = await supabase.rpc('get_student_leaderboard')
        if (error) throw new Error(`Could not load the student leaderboard: ${error.message}`)
        if (!Array.isArray(data) || !data.every(isLeaderboardRecord)) {
          throw new Error('The student leaderboard returned invalid data.')
        }
        if (active) setLeaderboard(data)
      } catch (loadError) {
        if (active) {
          setLeaderboardError(
            loadError instanceof Error ? loadError.message : 'Could not load the student leaderboard.'
          )
        }
      } finally {
        if (active) setIsLoadingLeaderboard(false)
      }
    }

    void loadLeaderboard()
    return () => {
      active = false
    }
  }, [userId])

  const lessons = courses.flatMap((course) => course.modules.flatMap((module) => module.lessons))
  const completedLessons = lessons.filter((lesson) => lesson.completed).length
  const solvedQuestions = practiceRecords.filter(({ is_solved }) => is_solved).length
  const attempts = practiceRecords.reduce((total, record) => total + record.attempt_count, 0)
  const currentStanding = leaderboard.find(({ is_current_user }) => is_current_user)

  return (
    <section className="learning-home">
      <header className="welcome-row">
        <div>
          <p className="eyebrow">YOUR LEARNING SPACE</p>
          <h1>Welcome, {displayName}</h1>
          <p className="muted">Learn each idea, see an example, then practice it step by step.</p>
        </div>
        <div className="welcome-actions">
          <button className="primary-button" onClick={onOpenPractice} type="button">
            {solvedQuestions ? 'Continue JavaScript practice' : 'Start JavaScript practice'}
          </button>
          <button className="secondary-button" onClick={onOpenLeaderboard} type="button">Leaderboards</button>
          <button className="secondary-button" onClick={onOpenCertificates} type="button">Certificates</button>
          <button className="secondary-button" onClick={onOpenQuiz} type="button">Live quiz arena</button>
        </div>
      </header>

      <div className="learning-stats">
        <article className="stat-card">
          <span className="stat-number">{isLoadingPractice ? '…' : `${solvedQuestions}/${javascriptQuestionCount}`}</span>
          <span className="stat-label">JavaScript questions solved</span>
        </article>
        <article className="stat-card">
          <span className="stat-number">{isLoadingLessons ? '…' : `${completedLessons}/${lessons.length}`}</span>
          <span className="stat-label">Written lessons completed</span>
        </article>
        <article className="stat-card">
          <span className="stat-number">
            {isLoadingLeaderboard ? '…' : currentStanding ? `#${currentStanding.leaderboard_rank}` : '—'}
          </span>
          <span className="stat-label">School leaderboard rank</span>
        </article>
      </div>

      {practiceError && <p className="feedback error" role="alert">{practiceError}</p>}
      {lessonsError && <p className="feedback error" role="alert">{lessonsError}</p>}
      {leaderboardError && <p className="feedback error" role="alert">{leaderboardError}</p>}

      <section className="learning-section" aria-labelledby="learning-path-title">
        <div className="content-heading">
          <div>
            <p className="eyebrow">LEARN AND PRACTICE</p>
            <h2 id="learning-path-title">Your JavaScript path</h2>
          </div>
          <span className="course-progress">{javascriptQuestionCount} short questions · 3 at a time</span>
        </div>

        <div className="learning-path-grid">
          {javascriptTopics.map((topic, index) => {
            const topicQuestionCount = topic.lastQuestion - topic.firstQuestion + 1
            const topicSolved = practiceRecords.filter(({ exercise_id, is_solved }) => {
              const questionNumber = getJavaScriptQuestionNumber(exercise_id)
              return is_solved && questionNumber !== undefined &&
                getJavaScriptTopic(questionNumber)?.title === topic.title
            }).length
            const progressPercent = topicQuestionCount ? topicSolved / topicQuestionCount * 100 : 0

            return (
              <article className="learning-path-card" key={topic.title}>
                <div className="learning-topic-heading">
                  <span className="learning-path-step">STEP {index + 1}</span>
                  <span className="course-progress">
                    Questions {topic.firstQuestion}–{topic.lastQuestion}
                  </span>
                </div>
                <h3>{topic.title}</h3>
                <h4>Definition</h4>
                <p>{topic.definition}</p>
                <h4>What to remember</h4>
                <p>{topic.quickGuide}</p>
                <pre className="learning-example"><code>{topic.example}</code></pre>
                <div className="learning-topic-progress">
                  <span>{topicSolved} of {topicQuestionCount} solved</span>
                  <div
                    className="learning-progress-track"
                    role="progressbar"
                    aria-label={`${topic.title} questions solved`}
                    aria-valuemax={topicQuestionCount}
                    aria-valuenow={topicSolved}
                  >
                    <span style={{ width: `${progressPercent}%` }} />
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <details className="supplemental-lessons">
        <summary>Optional written lessons</summary>
        {isLoadingLessons && <p className="status">Loading written lessons…</p>}
        {!isLoadingLessons && !lessonsError && lessons.length === 0 && (
          <p className="notice">No written lessons are available yet.</p>
        )}
        {!lessonsError && courses.map((course) => (
          <div className="supplemental-course" key={course.id}>
            {course.modules.map((module) => (
              <section className="module-section" key={module.id}>
                <h3>{module.title}</h3>
                {module.lessons.map((lesson) => (
                  <button
                    className="lesson-link"
                    key={lesson.id}
                    onClick={() => onOpenLesson(lesson.id)}
                  >
                    <span className={`lesson-indicator${lesson.completed ? ' complete' : ''}`} aria-hidden="true">
                      {lesson.completed ? '✓' : '›'}
                    </span>
                    <span className="lesson-link-copy">
                      <strong>{lesson.title}</strong>
                      <small>{lesson.summary}</small>
                    </span>
                    <span className="lesson-arrow" aria-hidden="true">→</span>
                  </button>
                ))}
              </section>
            ))}
          </div>
        ))}
      </details>

      {attempts > 0 && <p className="learning-attempt-note">{attempts} practice attempts saved to your record.</p>}
    </section>
  )
}
