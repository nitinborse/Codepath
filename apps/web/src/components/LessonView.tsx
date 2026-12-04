import { lazy, Suspense, useEffect, useState } from 'react'
import { fetchLessonDetails, type LessonDetails } from '../data/learning'
import { BinarySearchVisualizer } from './BinarySearchVisualizer'

const ReactMarkdown = lazy(() => import('react-markdown'))

interface LessonViewProps {
  lessonId: string
  onBack: () => void
}

export function LessonView({ lessonId, onBack }: LessonViewProps) {
  const [lesson, setLesson] = useState<LessonDetails | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setError('')
    void fetchLessonDetails(lessonId)
      .then((result) => {
        if (active) setLesson(result)
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load this lesson.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [lessonId])

  return (
    <section className="lesson-view">
      <button className="back-button" onClick={onBack}>← Back to courses</button>
      {isLoading && <p className="status">Loading lesson…</p>}
      {error && <p className="feedback error" role="alert">{error}</p>}
      {lesson && (
        <>
          <header className="lesson-heading">
            <p className="eyebrow">LESSON · {lesson.estimated_minutes} MIN · {lesson.xp_reward} XP</p>
            <h1>{lesson.title}</h1>
            <p className="muted">{lesson.summary}</p>
          </header>

          <article className="lesson-content markdown-content">
            <Suspense fallback={<p className="status">Loading lesson content…</p>}>
              <ReactMarkdown>{lesson.content_markdown}</ReactMarkdown>
            </Suspense>
          </article>

          {lesson.algorithm?.id === 'binary-search' && (
            <BinarySearchVisualizer
              pseudocode={lesson.algorithm.pseudocode}
              spaceComplexity={lesson.algorithm.space_complexity}
              timeComplexity={lesson.algorithm.time_complexity}
            />
          )}
        </>
      )}
    </section>
  )
}
