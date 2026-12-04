import { useEffect, useMemo, useRef, useState } from 'react'
import {
  cssPreviewHtml,
  webCourses,
  type RubricCheck,
  type RubricCriterion,
  type WebCourseExercise,
  type WebCourseSlug,
} from '../data/webCourseExercises'
import { validateCssSyntax, validateHtmlMarkup } from '../data/webCodeValidation'
import { supabase } from '../lib/supabase'

interface WebProgressRecord {
  user_id: string
  course_slug: WebCourseSlug
  exercise_id: string
  attempt_count: number
  is_solved: boolean
  last_score: number
  best_score: number
  first_attempt_at: string
  last_attempt_at: string
  solved_at: string | null
}

interface RubricResult {
  criterion: RubricCriterion
  passed: boolean
}

interface WebCoursePracticeProps {
  courseSlug: WebCourseSlug
  userId: string
}

const maxSourceLength = 20_000
const previewStyles = `
  * { box-sizing: border-box; }
  body { margin: 0; padding: 18px; color: #1f2937; background: #f8fafc; font: 14px/1.5 system-ui, sans-serif; }
  .card { width: 100%; max-width: 420px; margin: 0 auto; padding: 12px; border: 0 solid #94a3b8; border-style: none; border-width: 0; border-radius: 0; background-color: white; box-shadow: none; }
  .badge { display: inline-block; margin-bottom: 12px; padding: 4px 8px; border-radius: 999px; background: #e2e8f0; color: #334155; font-size: 10px; font-weight: 700; }
  .title { margin: 0 0 10px; color: #111827; font-size: 16px; font-weight: 400; text-align: left; }
  .copy { margin: 0 0 14px; color: #475569; }
  .button { padding: 8px 12px; border: 0; border-radius: 4px; background-color: #334155; color: white; cursor: pointer; }
  .row { display: block; margin-top: 16px; }
  .item { display: inline-block; padding: 5px 8px; background: #e2e8f0; }
  .grid { display: block; margin-top: 12px; }
  .tile { display: inline-block; padding: 8px; background: #e2e8f0; }
`

function isWebProgressRecord(value: unknown): value is WebProgressRecord {
  return typeof value === 'object' && value !== null &&
    'user_id' in value && typeof value.user_id === 'string' &&
    'course_slug' in value && (value.course_slug === 'html' || value.course_slug === 'css') &&
    'exercise_id' in value && typeof value.exercise_id === 'string' &&
    'attempt_count' in value && typeof value.attempt_count === 'number' &&
    'is_solved' in value && typeof value.is_solved === 'boolean' &&
    'last_score' in value && typeof value.last_score === 'number' &&
    'best_score' in value && typeof value.best_score === 'number' &&
    'first_attempt_at' in value && typeof value.first_attempt_at === 'string' &&
    'last_attempt_at' in value && typeof value.last_attempt_at === 'string' &&
    'solved_at' in value && (typeof value.solved_at === 'string' || value.solved_at === null)
}

function getFirstUnsolvedBatchStart(exercises: WebCourseExercise[], records: WebProgressRecord[]): number {
  const solvedIds = new Set(records.filter(({ is_solved }) => is_solved).map(({ exercise_id }) => exercise_id))
  const firstUnsolved = exercises.findIndex(({ id }) => !solvedIds.has(id))
  return firstUnsolved === -1 ? exercises.length : Math.floor(firstUnsolved / 3) * 3
}

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

function normalizeCss(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

function getExpectedComputedValue(document: Document, property: string, value: string): string {
  if (property.startsWith('--')) return normalizeCss(value)
  const probe = document.createElement('span')
  if (property === 'border-width') probe.style.setProperty('border-style', 'solid')
  probe.style.setProperty(property, value)
  document.body.append(probe)
  const view = document.defaultView
  const normalized = view?.getComputedStyle(probe).getPropertyValue(property).trim() ?? ''
  probe.remove()
  return normalized
}

function cssRuleMatches(
  document: Document,
  selector: string,
  property?: string,
  expected?: string,
  mediaCondition?: string
): boolean {
  const expectedValue = expected === undefined ? undefined : normalizeCss(expected)
  const expectedSelector = normalizeCss(selector)
  const expectedMedia = mediaCondition ? normalizeCss(mediaCondition) : undefined

  function searchRules(rules: CSSRuleList, activeMedia?: string): boolean {
    for (const rule of Array.from(rules)) {
      if (rule.type === 1) {
        const styleRule = rule as CSSStyleRule
        const selectors = styleRule.selectorText.split(',').map(normalizeCss)
        const isInRequestedMedia = expectedMedia === undefined
          ? activeMedia === undefined
          : activeMedia === expectedMedia
        if (
          isInRequestedMedia &&
          selectors.includes(expectedSelector) &&
          (property === undefined ||
            (expectedValue !== undefined &&
              normalizeCss(styleRule.style.getPropertyValue(property)) === expectedValue))
        ) return true
      } else if (rule.type === 4) {
        const mediaRule = rule as CSSMediaRule
        if (searchRules(mediaRule.cssRules, normalizeCss(mediaRule.conditionText))) return true
      }
    }
    return false
  }

  const studentStyles = document.getElementById('student-css') as HTMLStyleElement | null
  return Boolean(studentStyles?.sheet && searchRules(studentStyles.sheet.cssRules))
}

function evaluateCheck(document: Document, check: RubricCheck): boolean {
  if (check.kind === 'all') return check.checks.length > 0 && check.checks.every((item) => evaluateCheck(document, item))
  const element = document.querySelector(check.selector)
  if (check.kind === 'element') return Boolean(element)
  if (check.kind === 'text') {
    return Boolean(element?.textContent && normalizeText(element.textContent).includes(check.expected))
  }
  if (check.kind === 'attribute') return element?.getAttribute(check.name) === check.expected
  if (check.kind === 'style') {
    if (!element) return false
    const view = document.defaultView
    if (!view) return false
    const actual = view.getComputedStyle(element).getPropertyValue(check.property).trim()
    const expected = getExpectedComputedValue(document, check.property, check.expected)
    return check.property.startsWith('--')
      ? normalizeCss(actual) === expected
      : actual === expected
  }
  if (check.kind === 'rule-exists') {
    return cssRuleMatches(document, check.selector, undefined, undefined, check.media)
  }
  if (check.kind === 'rule') {
    return cssRuleMatches(document, check.selector, check.property, check.expected)
  }
  return cssRuleMatches(document, check.selector, check.property, check.expected, check.media)
}

function buildPreviewDocument(html: string, css: string): string {
  const policy = "default-src 'none'; script-src 'none'; connect-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'none'"
  const safeCss = css.replace(/</g, '\\3C ')
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><style>${previewStyles}</style><style id="student-css">${safeCss}</style></head><body>${html}</body></html>`
}

export function WebCoursePractice({ courseSlug, userId }: WebCoursePracticeProps) {
  const course = webCourses[courseSlug]
  const [selectedExercise, setSelectedExercise] = useState<WebCourseExercise | null>(null)
  const [isPracticeOpen, setIsPracticeOpen] = useState(false)
  const [progressRecords, setProgressRecords] = useState<WebProgressRecord[]>([])
  const [isProgressLoading, setIsProgressLoading] = useState(true)
  const [progressLoadFailed, setProgressLoadFailed] = useState(false)
  const [progressReloadCount, setProgressReloadCount] = useState(0)
  const [batchStart, setBatchStart] = useState(0)
  const [code, setCode] = useState('')
  const [rubricResults, setRubricResults] = useState<RubricResult[] | null>(null)
  const [isPreviewReady, setIsPreviewReady] = useState(false)
  const [previewDocument, setPreviewDocument] = useState(() => buildPreviewDocument('', ''))
  const [previewError, setPreviewError] = useState('')
  const [error, setError] = useState('')
  const [isChecking, setIsChecking] = useState(false)
  const [isSavingAttempt, setIsSavingAttempt] = useState(false)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const rubricRunRef = useRef(false)
  const progressRecordsRef = useRef<WebProgressRecord[]>([])
  const autoAdvanceTimerRef = useRef<number | null>(null)
  const autoAdvanceIntervalRef = useRef<number | null>(null)
  const [autoAdvanceIn, setAutoAdvanceIn] = useState<number | null>(null)

  useEffect(() => () => {
    if (autoAdvanceTimerRef.current !== null) window.clearTimeout(autoAdvanceTimerRef.current)
    if (autoAdvanceIntervalRef.current !== null) window.clearInterval(autoAdvanceIntervalRef.current)
  }, [])

  useEffect(() => {
    let active = true
    async function loadProgress() {
      setIsProgressLoading(true)
      setProgressLoadFailed(false)
      setError('')
      try {
        const { data, error: loadError } = await supabase
          .from('web_course_exercise_progress')
          .select('user_id, course_slug, exercise_id, attempt_count, is_solved, last_score, best_score, first_attempt_at, last_attempt_at, solved_at')
          .eq('user_id', userId)
          .eq('course_slug', courseSlug)
          .order('exercise_id')
          .returns<WebProgressRecord[]>()
        if (loadError) throw new Error(`Could not load ${course.title} progress: ${loadError.message}`)
        const exercises = new Set(course.exercises.map(({ id }) => id))
        const currentRecords = data.filter(({ exercise_id }) => exercises.has(exercise_id))
        if (active) {
          progressRecordsRef.current = currentRecords
          setProgressRecords(currentRecords)
          setBatchStart(getFirstUnsolvedBatchStart(course.exercises, currentRecords))
        }
      } catch (loadError) {
        if (active) {
          setProgressLoadFailed(true)
          setError(loadError instanceof Error ? loadError.message : `Could not load ${course.title} progress.`)
        }
      } finally {
        if (active) setIsProgressLoading(false)
      }
    }

    void loadProgress()
    return () => {
      active = false
    }
  }, [course, courseSlug, progressReloadCount, userId])

  const previewHtml = courseSlug === 'html' ? code : cssPreviewHtml
  const previewCss = courseSlug === 'css' ? code : ''

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (code.length > maxSourceLength) {
        setPreviewError(`Keep the editor content under ${maxSourceLength.toLocaleString()} characters to preview it safely.`)
        setPreviewDocument(buildPreviewDocument('', ''))
        setIsPreviewReady(false)
        return
      }
      setPreviewError('')
      setIsPreviewReady(false)
      setPreviewDocument(buildPreviewDocument(previewHtml, previewCss))
    }, 180)
    return () => window.clearTimeout(timer)
  }, [code, previewCss, previewHtml])

  const solvedIds = useMemo(
    () => new Set(progressRecords.filter(({ is_solved }) => is_solved).map(({ exercise_id }) => exercise_id)),
    [progressRecords]
  )
  const batchExercises = course.exercises.slice(batchStart, batchStart + 3)
  const canAdvanceBatch = batchExercises.length > 0 && batchExercises.every(({ id }) => solvedIds.has(id))
  const hasNextBatch = batchStart + 3 < course.exercises.length
  const selectedIndex = selectedExercise ? course.exercises.findIndex(({ id }) => id === selectedExercise.id) : -1
  const unlockedBatchStart = getFirstUnsolvedBatchStart(course.exercises, progressRecords)
  const lastUnlockedIndex = Math.min(course.exercises.length - 1, unlockedBatchStart + 2)
  const canGoToPrevious = selectedIndex > 0
  const canGoToNext = selectedIndex >= 0 && selectedIndex < lastUnlockedIndex
  const solvedCount = solvedIds.size
  const attemptCount = progressRecords.reduce((sum, record) => sum + record.attempt_count, 0)
  const attemptedCount = progressRecords.length
  const averageBestScore = attemptedCount
    ? (progressRecords.reduce((sum, record) => sum + record.best_score, 0) / attemptedCount).toFixed(1)
    : '—'
  const rubricScore = rubricResults?.reduce(
    (sum, result) => sum + (result.passed ? result.criterion.points : 0),
    0
  )

  function selectExercise(exercise: WebCourseExercise) {
    cancelAutoAdvance()
    setSelectedExercise(exercise)
    setCode(exercise.starterCode)
    setRubricResults(null)
    setError('')
    setPreviewError('')
  }

  function cancelAutoAdvance() {
    if (autoAdvanceTimerRef.current !== null) window.clearTimeout(autoAdvanceTimerRef.current)
    if (autoAdvanceIntervalRef.current !== null) window.clearInterval(autoAdvanceIntervalRef.current)
    autoAdvanceTimerRef.current = null
    autoAdvanceIntervalRef.current = null
    setAutoAdvanceIn(null)
  }

  function scheduleAutoAdvance(exercise: WebCourseExercise, updatedRecord: WebProgressRecord) {
    cancelAutoAdvance()
    const updatedRecords = [
      ...progressRecordsRef.current.filter(({ exercise_id }) => exercise_id !== exercise.id),
      updatedRecord,
    ]
    const solved = new Set(updatedRecords.filter(({ is_solved }) => is_solved).map(({ exercise_id }) => exercise_id))
    const firstUnsolvedBatchStart = getFirstUnsolvedBatchStart(course.exercises, updatedRecords)
    const currentIndex = course.exercises.findIndex(({ id }) => id === exercise.id)
    const accessibleEnd = Math.min(course.exercises.length - 1, firstUnsolvedBatchStart + 2)
    let nextIndex = course.exercises.findIndex(
      (candidate, index) => index > currentIndex && index <= accessibleEnd && !solved.has(candidate.id)
    )

    if (nextIndex === -1) nextIndex = course.exercises.findIndex(({ id }) => !solved.has(id))
    if (nextIndex < 0 || nextIndex > accessibleEnd) return

    setAutoAdvanceIn(5)
    autoAdvanceIntervalRef.current = window.setInterval(() => {
      setAutoAdvanceIn((remaining) => remaining === null || remaining <= 1 ? null : remaining - 1)
    }, 1000)
    autoAdvanceTimerRef.current = window.setTimeout(() => {
      autoAdvanceTimerRef.current = null
      if (autoAdvanceIntervalRef.current !== null) window.clearInterval(autoAdvanceIntervalRef.current)
      autoAdvanceIntervalRef.current = null
      setAutoAdvanceIn(null)
      setBatchStart(Math.floor(nextIndex / 3) * 3)
      selectExercise(course.exercises[nextIndex])
    }, 5000)
  }

  function navigateToQuestion(questionIndex: number) {
    cancelAutoAdvance()
    setBatchStart(Math.floor(questionIndex / 3) * 3)
    selectExercise(course.exercises[questionIndex])
  }

  async function saveAttempt(exercise: WebCourseExercise, score: number): Promise<WebProgressRecord | null> {
    setIsSavingAttempt(true)
    try {
      const { data, error: saveError } = await supabase.rpc('record_web_course_exercise_attempt', {
        p_course_slug: courseSlug,
        p_exercise_id: exercise.id,
        p_score: score,
      })
      if (saveError) throw new Error(`Could not save this practice mark: ${saveError.message}`)
      const returned = Array.isArray(data) ? data[0] : data
      if (!isWebProgressRecord(returned)) throw new Error('The saved practice record was not returned.')
      const updatedRecords = [
        ...progressRecordsRef.current.filter(({ exercise_id }) => exercise_id !== exercise.id),
        returned,
      ]
      progressRecordsRef.current = updatedRecords
      setProgressRecords(updatedRecords)
      return returned
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this practice mark.')
      return null
    } finally {
      setIsSavingAttempt(false)
    }
  }

  async function runRubric() {
    if (!selectedExercise || !isPreviewReady || previewError || isChecking || isSavingAttempt || rubricRunRef.current) return
    const document = frameRef.current?.contentDocument
    if (!document) {
      setError('The preview is not ready yet. Wait for it to finish loading, then try again.')
      return
    }

    rubricRunRef.current = true
    setError('')
    setIsChecking(true)
    try {
      const sourceValidation = courseSlug === 'html'
        ? validateHtmlMarkup(code)
        : validateCssSyntax(code)
      if (!sourceValidation.valid) {
        const results = selectedExercise.rubric.map((criterion) => ({ criterion, passed: false }))
        setRubricResults(results)
        await saveAttempt(selectedExercise, 0)
        setError(
          `${courseSlug === 'html' ? 'HTML' : 'CSS'} needs a syntax fix before rubric checks can pass: ${sourceValidation.message ?? 'check your code.'}`
        )
        return
      }

      const results = selectedExercise.rubric.map((criterion) => ({
        criterion,
        passed: evaluateCheck(document, criterion.check),
      }))
      const score = results.reduce((sum, result) => sum + (result.passed ? result.criterion.points : 0), 0)
      setRubricResults(results)
      const savedRecord = await saveAttempt(selectedExercise, score)
      if (score === 10 && savedRecord?.is_solved) scheduleAutoAdvance(selectedExercise, savedRecord)
    } catch (checkError) {
      setError(checkError instanceof Error ? checkError.message : 'Could not check the rubric.')
    } finally {
      rubricRunRef.current = false
      setIsChecking(false)
    }
  }

  return (
    <section className="web-course-page">
      <header className="web-course-heading">
        <div>
          <p className="eyebrow">{courseSlug.toUpperCase()} COURSE</p>
          <h1>{selectedExercise?.title ?? course.title}</h1>
          <p className="muted">
            {selectedExercise
              ? `Question ${selectedExercise.questionNumber} of ${course.exercises.length} · ${selectedExercise.topic}`
              : `Learn the basics, build a small page, and practice one step at a time.`}
          </p>
        </div>
        {selectedExercise ? (
          <button
            className="secondary-button"
            disabled={isChecking || isSavingAttempt}
            onClick={() => {
              cancelAutoAdvance()
              setSelectedExercise(null)
              setRubricResults(null)
              setError('')
            }}
            type="button"
          >
            ← Question set
          </button>
        ) : isPracticeOpen ? (
          <button className="secondary-button" onClick={() => {
            cancelAutoAdvance()
            setIsPracticeOpen(false)
          }} type="button">
            ← Course overview
          </button>
        ) : (
          <button className="primary-button" onClick={() => setIsPracticeOpen(true)} type="button">
            {solvedCount ? 'Continue practice' : 'Start practice'}
          </button>
        )}
      </header>

      <p className="practice-notice" role="note">
        Your code runs only in a script-free, sandboxed preview. Rubric marks are saved as practice feedback, not official grades.
      </p>

      <div className="web-course-stats">
        <article className="stat-card">
          <span className="stat-number">{isProgressLoading ? '…' : `${solvedCount}/200`}</span>
          <span className="stat-label">Questions solved</span>
        </article>
        <article className="stat-card">
          <span className="stat-number">{isProgressLoading ? '…' : attemptCount}</span>
          <span className="stat-label">Practice attempts</span>
        </article>
        <article className="stat-card">
          <span className="stat-number">{isProgressLoading ? '…' : `${averageBestScore}/10`}</span>
          <span className="stat-label">Average best practice mark</span>
        </article>
      </div>

      {isProgressLoading && <p className="status">Loading your saved course progress…</p>}
      {error && <p className="feedback error" role="alert">{error}</p>}
      {progressLoadFailed && (
        <button className="secondary-button retry-progress" onClick={() => setProgressReloadCount((count) => count + 1)}>
          Retry loading progress
        </button>
      )}

      {!isPracticeOpen && !selectedExercise && !isProgressLoading && !progressLoadFailed && (
        <section className="learning-section" aria-labelledby="web-course-topics">
          <div className="content-heading">
            <div>
              <p className="eyebrow">LEARN AND PRACTICE</p>
              <h2 id="web-course-topics">Your {courseSlug.toUpperCase()} learning path</h2>
            </div>
            <span className="course-progress">20 topics · 10 questions each</span>
          </div>
          <div className="web-course-topic-grid">
            {course.topics.map((topic, index) => {
              const topicExercises = course.exercises.filter(
                ({ questionNumber }) => questionNumber >= topic.firstQuestion && questionNumber <= topic.lastQuestion
              )
              const topicSolved = topicExercises.filter(({ id }) => solvedIds.has(id)).length
              return (
                <details className="web-course-topic" key={`${topic.title}-${topic.firstQuestion}`}>
                  <summary>
                    <span><strong>{String(index + 1).padStart(2, '0')} · {topic.title}</strong><small>Questions {topic.firstQuestion}–{topic.lastQuestion} · {topicSolved}/10 solved</small></span>
                    <span aria-hidden="true">⌄</span>
                  </summary>
                  <p>{topic.definition}</p>
                  <pre className="learning-example"><code>{topic.example}</code></pre>
                </details>
              )
            })}
          </div>
        </section>
      )}

      {isPracticeOpen && !selectedExercise && !isProgressLoading && !progressLoadFailed && (
        <section className="web-course-set" aria-labelledby="web-course-set-title">
          <div className="content-heading">
            <div>
              <p className="eyebrow">PRACTICE QUESTIONS</p>
              <h2 id="web-course-set-title">{courseSlug.toUpperCase()} questions</h2>
            </div>
            <span className="course-progress">{course.exercises.length} questions · 3 at a time</span>
          </div>
          <div className="practice-progress">
            <strong>{solvedCount} / {course.exercises.length} solved · {attemptCount} attempts</strong>
            <span>
              {batchExercises.length
                ? solvedCount === course.exercises.length
                  ? `You completed all ${course.exercises.length} questions!`
                  : hasNextBatch
                    ? `Showing questions ${batchStart + 1}–${batchStart + batchExercises.length}. Solve all ${batchExercises.length}, then choose Next set.`
                    : `Showing the final question ${batchStart + 1}. Solve it to complete the course.`
                : `You completed all ${course.exercises.length} questions!`}
            </span>
          </div>
          <div className="practice-challenge-list">
            {batchExercises.map((exercise) => {
              const progress = progressRecords.find(({ exercise_id }) => exercise_id === exercise.id)
              return (
                <button className="practice-challenge-card" key={exercise.id} onClick={() => selectExercise(exercise)}>
                  <span className="practice-topic">{exercise.topic} · Question {exercise.questionNumber}</span>
                  <strong>{exercise.title}</strong>
                  <span className="practice-card-footer">
                    <span className="practice-difficulty beginner">Beginner</span>
                    <span>{solvedIds.has(exercise.id) ? 'Solved ✓' : 'Solve challenge →'}</span>
                  </span>
                  {progress && <small className="web-challenge-mark">{progress.attempt_count} attempts · best {progress.best_score}/10</small>}
                </button>
              )
            })}
          </div>
          {hasNextBatch && (
            <div className="practice-next-row">
              <button
                className="primary-button"
                disabled={!canAdvanceBatch}
                onClick={() => setBatchStart((current) => current + 3)}
                type="button"
              >
                Next set: questions {batchStart + 4}–{Math.min(batchStart + 6, course.exercises.length)} →
              </button>
              {!canAdvanceBatch && <span className="muted">Solve every question in this set to continue.</span>}
            </div>
          )}
        </section>
      )}

      {selectedExercise && (
        <section className="web-challenge" aria-labelledby="web-challenge-title">
          <div className="web-challenge-instructions">
            <p className="practice-topic">{selectedExercise.topic} · Question {selectedExercise.questionNumber}</p>
            <h2 id="web-challenge-title">{selectedExercise.title}</h2>
            <p>{selectedExercise.prompt}</p>
          </div>
          <div className="web-challenge-layout">
            <div className="web-editor-card">
              <label className="editor-label" htmlFor="web-course-editor">
                Your {courseSlug.toUpperCase()} code
              </label>
              <textarea
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                className="code-editor web-code-editor"
                id="web-course-editor"
                onChange={(event) => {
                  cancelAutoAdvance()
                  setCode(event.target.value)
                  setRubricResults(null)
                  setError('')
                }}
                spellCheck={false}
                value={code}
              />
              <p className="web-editor-hint">
                {courseSlug === 'html' ? 'Write HTML body content. The preview supplies the page wrapper.' : 'Write CSS rules for the elements shown in the preview.'}
              </p>
              <h3>10-point practice rubric</h3>
              <ul className="web-rubric-list">
                {selectedExercise.rubric.map((criterion) => {
                  const result = rubricResults?.find(({ criterion: current }) => current.id === criterion.id)
                  return (
                    <li className={result ? result.passed ? 'rubric-passed' : 'rubric-failed' : undefined} key={criterion.id}>
                      <span>{result ? result.passed ? '✓' : '○' : '·'} {criterion.label}</span>
                      <strong>{criterion.points} pts</strong>
                    </li>
                  )
                })}
              </ul>
              <div className="practice-run-row">
                <button
                  className="primary-button"
                  disabled={!isPreviewReady || Boolean(previewError) || isChecking || isSavingAttempt || isProgressLoading || progressLoadFailed}
                  onClick={() => void runRubric()}
                  type="button"
                >
                  {isChecking ? 'Checking…' : isSavingAttempt ? 'Saving mark…' : 'Run rubric checks'}
                </button>
                <span className="muted">HTML/CSS only · no scripts or network</span>
              </div>
              <div className="challenge-question-navigation">
                <button
                  className="secondary-button"
                  disabled={!canGoToPrevious || isChecking || isSavingAttempt}
                  onClick={() => navigateToQuestion(selectedIndex - 1)}
                  type="button"
                >
                  ← Previous question
                </button>
                <span>Question {selectedIndex + 1} of {course.exercises.length}</span>
                <button
                  className="secondary-button"
                  disabled={!canGoToNext || isChecking || isSavingAttempt}
                  onClick={() => navigateToQuestion(selectedIndex + 1)}
                  type="button"
                >
                  Next question →
                </button>
              </div>
              {autoAdvanceIn !== null && (
                <p className="auto-advance-note" role="status">
                  Correct! Moving to the next question in {autoAdvanceIn} seconds.
                  <button className="text-button" onClick={cancelAutoAdvance} type="button">Stay here</button>
                </p>
              )}
              {rubricResults && rubricScore !== undefined && (
                <div className={rubricScore === 10 ? 'web-score success' : 'web-score'} aria-live="polite">
                  <strong>{rubricScore}/10 practice marks</strong>
                  <span>{rubricScore === 10 ? 'All rubric checks passed. Progress saved.' : 'Improve the unchecked rubric items, then run them again.'}</span>
                </div>
              )}
            </div>
            <div className="web-preview-card">
              <div className="web-preview-heading">
                <h3>Live preview</h3>
                <span>{isPreviewReady ? 'Updated' : 'Updating…'}</span>
              </div>
              {previewError && <p className="feedback error" role="alert">{previewError}</p>}
              <iframe
                className="web-preview-frame"
                onLoad={() => setIsPreviewReady(true)}
                ref={frameRef}
                sandbox="allow-same-origin"
                srcDoc={previewDocument}
                title={`${courseSlug.toUpperCase()} live preview`}
              />
            </div>
          </div>
        </section>
      )}
    </section>
  )
}
