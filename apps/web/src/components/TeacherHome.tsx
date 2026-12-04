import { useEffect, useState } from 'react'
import {
  getJavaScriptQuestionNumber,
  getJavaScriptTopic,
  javascriptQuestionCount,
  javascriptTopics,
} from '../data/javascriptTopics'
import { webCourses } from '../data/webCourseExercises'
import { supabase } from '../lib/supabase'

interface TeacherHomeProps {
  displayName: string
  userId: string
  onOpenQuiz: () => void
}

interface ClassroomRecord {
  id: string
  name: string
}

interface MembershipRecord {
  classroom_id: string
  student_id: string
}

interface ProfileRecord {
  id: string
  display_name: string
}

interface ProgressRecord {
  user_id: string
  status: string
}

interface JavaScriptProgressRecord {
  user_id: string
  exercise_id: string
  attempt_count: number
  is_solved: boolean
  last_attempt_at: string
}

interface WebCourseProgressRecord {
  user_id: string
  course_slug: 'html' | 'css'
  exercise_id: string
  attempt_count: number
  is_solved: boolean
  best_score: number
}

interface ClassroomCourseRecord {
  classroom_id: string
  course_id: string
}

interface CourseRecord {
  id: string
  title: string
}

interface ClassroomOverview extends ClassroomRecord {
  courses: string[]
  students: Array<{
    id: string
    displayName: string
    completedLessons: number
    solvedQuestions: number
    attempts: number
    htmlSolvedQuestions: number
    cssSolvedQuestions: number
    webAttempts: number
    htmlAverageBestScore: number | null
    cssAverageBestScore: number | null
    topicProgress: Array<{ title: string; solved: number; attempts: number }>
  }>
}

const activeHtmlExerciseIds = new Set(webCourses.html.exercises.map(({ id }) => id))

export function TeacherHome({ displayName, userId, onOpenQuiz }: TeacherHomeProps) {
  const [classrooms, setClassrooms] = useState<ClassroomOverview[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadClassrooms() {
      try {
        const { data: classroomRows, error: classroomsError } = await supabase
          .from('classrooms')
          .select('id, name')
          .eq('teacher_id', userId)
          .returns<ClassroomRecord[]>()
        if (classroomsError) throw new Error(`Could not load classrooms: ${classroomsError.message}`)

        if (!classroomRows.length) {
          if (active) setClassrooms([])
          return
        }

        const classroomIds = classroomRows.map(({ id }) => id)
        const [{ data: memberships, error: membershipsError }, { data: assignedCourses, error: assignedCoursesError }] =
          await Promise.all([
            supabase
              .from('classroom_students')
              .select('classroom_id, student_id')
              .in('classroom_id', classroomIds)
              .returns<MembershipRecord[]>(),
            supabase
              .from('classroom_courses')
              .select('classroom_id, course_id')
              .in('classroom_id', classroomIds)
              .returns<ClassroomCourseRecord[]>(),
          ])
        if (membershipsError) throw new Error(`Could not load classroom students: ${membershipsError.message}`)
        if (assignedCoursesError) throw new Error(`Could not load course assignments: ${assignedCoursesError.message}`)

        const studentIds = [...new Set(memberships.map(({ student_id }) => student_id))]
        const courseIds = [...new Set(assignedCourses.map(({ course_id }) => course_id))]
        const [profilesResult, progressResult, practiceResult, webPracticeResult, coursesResult] = await Promise.all([
          studentIds.length
            ? supabase
                .from('profiles')
                .select('id, display_name')
                .in('id', studentIds)
                .returns<ProfileRecord[]>()
            : Promise.resolve({ data: [] as ProfileRecord[], error: null }),
          studentIds.length
            ? supabase
                .from('student_progress')
                .select('user_id, status')
                .in('user_id', studentIds)
                .returns<ProgressRecord[]>()
            : Promise.resolve({ data: [] as ProgressRecord[], error: null }),
          studentIds.length
            ? supabase
                .from('javascript_exercise_progress')
                .select('user_id, exercise_id, attempt_count, is_solved, last_attempt_at')
                .in('user_id', studentIds)
                .returns<JavaScriptProgressRecord[]>()
            : Promise.resolve({ data: [] as JavaScriptProgressRecord[], error: null }),
          studentIds.length
            ? supabase
                .from('web_course_exercise_progress')
                .select('user_id, course_slug, exercise_id, attempt_count, is_solved, best_score')
                .in('user_id', studentIds)
                .returns<WebCourseProgressRecord[]>()
            : Promise.resolve({ data: [] as WebCourseProgressRecord[], error: null }),
          courseIds.length
            ? supabase
                .from('courses')
                .select('id, title')
                .in('id', courseIds)
                .returns<CourseRecord[]>()
            : Promise.resolve({ data: [] as CourseRecord[], error: null }),
        ])
        if (profilesResult.error) throw new Error(`Could not load student profiles: ${profilesResult.error.message}`)
        if (progressResult.error) throw new Error(`Could not load student progress: ${progressResult.error.message}`)
        if (practiceResult.error) throw new Error(`Could not load JavaScript practice records: ${practiceResult.error.message}`)
        if (webPracticeResult.error) throw new Error(`Could not load HTML/CSS practice records: ${webPracticeResult.error.message}`)
        if (coursesResult.error) throw new Error(`Could not load assigned courses: ${coursesResult.error.message}`)

        const completedByStudent = new Map<string, number>()
        for (const progress of progressResult.data) {
          if (progress.status === 'completed') {
            completedByStudent.set(progress.user_id, (completedByStudent.get(progress.user_id) ?? 0) + 1)
          }
        }

        const practiceByStudent = new Map<string, JavaScriptProgressRecord[]>()
        for (const progress of practiceResult.data) {
          if (getJavaScriptQuestionNumber(progress.exercise_id) === undefined) continue
          const studentPractice = practiceByStudent.get(progress.user_id) ?? []
          studentPractice.push(progress)
          practiceByStudent.set(progress.user_id, studentPractice)
        }

        const webPracticeByStudent = new Map<string, WebCourseProgressRecord[]>()
        for (const progress of webPracticeResult.data) {
          if (progress.course_slug === 'html' && !activeHtmlExerciseIds.has(progress.exercise_id)) continue
          const questionNumber = Number(/^((?:html|css))-(\d{3})-/.exec(progress.exercise_id)?.[2])
          if (!Number.isInteger(questionNumber) || questionNumber < 1 || questionNumber > 200) continue
          const studentPractice = webPracticeByStudent.get(progress.user_id) ?? []
          studentPractice.push(progress)
          webPracticeByStudent.set(progress.user_id, studentPractice)
        }

        const result = classroomRows.map((classroom) => ({
          ...classroom,
          courses: assignedCourses
            .filter((assignment) => assignment.classroom_id === classroom.id)
            .map((assignment) => coursesResult.data.find((course) => course.id === assignment.course_id)?.title)
            .filter((title): title is string => Boolean(title)),
          students: memberships
            .filter((membership) => membership.classroom_id === classroom.id)
            .map((membership) => {
              const profile = profilesResult.data.find(({ id }) => id === membership.student_id)
              const practice = practiceByStudent.get(membership.student_id) ?? []
              const webPractice = webPracticeByStudent.get(membership.student_id) ?? []
              const htmlPractice = webPractice.filter(({ course_slug }) => course_slug === 'html')
              const cssPractice = webPractice.filter(({ course_slug }) => course_slug === 'css')
              const topicProgress = javascriptTopics.flatMap((topic) => {
                const topicRecords = practice.filter(({ exercise_id }) => {
                  const questionNumber = getJavaScriptQuestionNumber(exercise_id)
                  return questionNumber !== undefined &&
                    getJavaScriptTopic(questionNumber)?.title === topic.title
                })
                return topicRecords.length
                  ? [{
                      title: topic.title,
                      solved: topicRecords.filter(({ is_solved }) => is_solved).length,
                      attempts: topicRecords.reduce((sum, record) => sum + record.attempt_count, 0),
                    }]
                  : []
              })
              return {
                id: membership.student_id,
                displayName: profile?.display_name ?? 'Student profile unavailable',
                completedLessons: completedByStudent.get(membership.student_id) ?? 0,
                solvedQuestions: practice.filter(({ is_solved }) => is_solved).length,
                attempts: practice.reduce((sum, record) => sum + record.attempt_count, 0),
                htmlSolvedQuestions: htmlPractice.filter(({ is_solved }) => is_solved).length,
                cssSolvedQuestions: cssPractice.filter(({ is_solved }) => is_solved).length,
                webAttempts: webPractice.reduce((sum, record) => sum + record.attempt_count, 0),
                htmlAverageBestScore: htmlPractice.length
                  ? htmlPractice.reduce((sum, record) => sum + record.best_score, 0) / htmlPractice.length
                  : null,
                cssAverageBestScore: cssPractice.length
                  ? cssPractice.reduce((sum, record) => sum + record.best_score, 0) / cssPractice.length
                  : null,
                topicProgress,
              }
            }),
        }))

        if (active) setClassrooms(result)
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load teacher dashboard.')
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadClassrooms()
    return () => {
      active = false
    }
  }, [userId])

  const studentCount = classrooms.reduce((total, classroom) => total + classroom.students.length, 0)
  const solvedQuestionCount = classrooms.reduce(
    (total, classroom) => total + classroom.students.reduce((sum, student) => sum + student.solvedQuestions, 0),
    0
  )

  return (
    <section className="staff-home">
      <header className="welcome-row">
        <div>
          <p className="eyebrow">TEACHER WORKSPACE</p>
          <h1>Welcome, {displayName}</h1>
          <p className="muted">See each student’s profile, lesson progress, and JavaScript, HTML, and CSS practice record.</p>
        </div>
        <button className="primary-button" onClick={onOpenQuiz} type="button">Host a live quiz</button>
      </header>

      <div className="learning-stats">
        <article className="stat-card">
          <span className="stat-number">{classrooms.length}</span>
          <span className="stat-label">Your classrooms</span>
        </article>
        <article className="stat-card">
          <span className="stat-number">{studentCount}</span>
          <span className="stat-label">Enrolled students</span>
        </article>
        <article className="stat-card">
          <span className="stat-number">{solvedQuestionCount}</span>
          <span className="stat-label">JavaScript questions solved</span>
        </article>
        <article className="stat-card">
          <span className="stat-number">{classrooms.reduce((sum, item) => sum + item.courses.length, 0)}</span>
          <span className="stat-label">Course assignments</span>
        </article>
      </div>

      {isLoading && <p className="status">Loading your classrooms…</p>}
      {error && <p className="feedback error" role="alert">{error}</p>}
      {!isLoading && !error && !classrooms.length && (
        <p className="notice">No classrooms are assigned to this teacher account.</p>
      )}

      <div className="staff-grid">
        {classrooms.map((classroom) => (
          <article className="course-card" key={classroom.id}>
            <div className="course-card-header">
              <span className="course-difficulty">CLASSROOM</span>
              <span className="course-progress">{classroom.students.length} students</span>
            </div>
            <h3>{classroom.name}</h3>
            <p className="course-description">
              Courses: {classroom.courses.length ? classroom.courses.join(', ') : 'None assigned'}
            </p>
            <div className="student-list">
              {classroom.students.map((student) => (
                <div className="student-row" key={student.id}>
                  <span className="student-avatar" aria-hidden="true">
                    {student.displayName.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="teacher-student-details">
                    <span className="student-name">{student.displayName}</span>
                    <small>
                      {student.completedLessons} lessons · {student.solvedQuestions}/{javascriptQuestionCount} questions · {student.attempts} attempts
                    </small>
                    <small>
                      HTML {student.htmlSolvedQuestions}/200 · best avg {student.htmlAverageBestScore?.toFixed(1) ?? '—'}/10 · CSS {student.cssSolvedQuestions}/200 · best avg {student.cssAverageBestScore?.toFixed(1) ?? '—'}/10 · {student.webAttempts} web practice attempts
                    </small>
                    {student.topicProgress.length > 0 && (
                      <span className="teacher-topic-progress">
                        {student.topicProgress.map((topic) => (
                          <span key={topic.title}>{topic.title}: {topic.solved} solved / {topic.attempts} attempts</span>
                        ))}
                      </span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
