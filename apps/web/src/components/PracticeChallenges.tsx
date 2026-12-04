import { useEffect, useRef, useState } from 'react'
import { javascriptExercises, type JavaScriptExercise } from '../data/javascriptExercises'
import { getJavaScriptTopic } from '../data/javascriptTopics'
import { supabase } from '../lib/supabase'

interface TestResult {
  passed: boolean
  actual: string
  expected: string
}

interface RunnerResult {
  cases: TestResult[]
  logs: string[]
}

interface RunnerMessage {
  type: 'runner-result'
  error?: string
  result?: RunnerResult
}

interface ExerciseProgressRecord {
  user_id: string
  exercise_id: string
  attempt_count: number
  is_solved: boolean
  last_passed: boolean
  first_attempt_at: string
  last_attempt_at: string
  solved_at: string | null
}

function isExerciseProgressRecord(value: unknown): value is ExerciseProgressRecord {
  return typeof value === 'object' && value !== null &&
    'user_id' in value && typeof value.user_id === 'string' &&
    'exercise_id' in value && typeof value.exercise_id === 'string' &&
    'attempt_count' in value && typeof value.attempt_count === 'number' &&
    'is_solved' in value && typeof value.is_solved === 'boolean' &&
    'last_passed' in value && typeof value.last_passed === 'boolean' &&
    'first_attempt_at' in value && typeof value.first_attempt_at === 'string' &&
    'last_attempt_at' in value && typeof value.last_attempt_at === 'string' &&
    'solved_at' in value && (typeof value.solved_at === 'string' || value.solved_at === null)
}

interface PracticeChallengesProps {
  userId: string
  onBack: () => void
}

const activeExerciseIds = new Set(javascriptExercises.map(({ id }) => id))

const workerSource = `
self.onmessage = ({ data }) => {
  const logs = [];
  const format = (value) => {
    try {
      const serialized = JSON.stringify(value);
      return serialized === undefined ? String(value) : serialized;
    } catch {
      return '[unserializable value]';
    }
  };
  const safeConsole = {
    log: (...values) => {
      if (logs.length < 30) {
        logs.push(values.map((value) => typeof value === 'string' ? value : format(value)).join(' ').slice(0, 500));
      }
    }
  };

  try {
    const source = data.code + '\\n; return typeof ' + data.functionName
      + ' === "function" ? ' + data.functionName + ' : null;';
    const getSolution = new Function('console', source);
    const solution = getSolution(safeConsole);
    if (typeof solution !== 'function') {
      throw new Error('Define the required ' + data.functionName + ' function.');
    }

    const cases = data.tests.map((test) => {
      try {
        const beforeLogCount = logs.length;
        const actual = solution(...test.input);
        const newLogs = logs.slice(beforeLogCount);
        const hasConsoleOutput = newLogs.length > 0;
        const actualValue = data.outputMode === 'console' && hasConsoleOutput
          ? newLogs.join('\\n')
          : data.outputMode === 'console' && actual !== undefined
            ? actual
            : actual === undefined && hasConsoleOutput
              ? newLogs.join('\\n')
              : actual;
        const actualText = format(actualValue);
        const expectedText = format(test.expected);
        const actualComparable = typeof actualValue === 'string' ? actualValue : format(actualValue);
        const expectedComparable = typeof test.expected === 'string' ? test.expected : expectedText;
        const passed = typeof actualValue === 'number' && typeof test.expected === 'number'
          ? Number.isFinite(actualValue) && Number.isFinite(test.expected)
            && Math.abs(actualValue - test.expected) <= 1e-9 * Math.max(1, Math.abs(test.expected))
          : actualComparable === expectedComparable;
        return { actual: actualText, expected: expectedText, passed };
      } catch (error) {
        return {
          actual: error instanceof Error ? error.message : 'Execution failed',
          expected: format(test.expected),
          passed: false
        };
      }
    });
    self.postMessage({ type: 'complete', cases, logs });
  } catch (error) {
    self.postMessage({
      type: 'error',
      error: error instanceof Error ? error.message : 'Could not run this solution.',
      logs
    });
  }
};
`

const runnerDocument = `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'; img-src data:; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<script>
const workerSource = ${JSON.stringify(workerSource)};
let activeWorker = null;
window.addEventListener('message', (event) => {
  if (event.source !== parent || !event.data || event.data.type !== 'run') return;
  if (activeWorker) activeWorker.terminate();

  const url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
  const worker = new Worker(url);
  URL.revokeObjectURL(url);
  activeWorker = worker;

  const timeout = setTimeout(() => {
    if (activeWorker !== worker) return;
    worker.terminate();
    activeWorker = null;
    parent.postMessage({ type: 'runner-result', error: 'Execution timed out after 1.5 seconds.' }, '*');
  }, 1500);

  worker.onmessage = (workerEvent) => {
    if (activeWorker !== worker) return;
    clearTimeout(timeout);
    worker.terminate();
    activeWorker = null;
    const message = workerEvent.data;
    if (message.type === 'error') {
      parent.postMessage({ type: 'runner-result', error: message.error, result: { cases: [], logs: message.logs || [] } }, '*');
    } else {
      parent.postMessage({ type: 'runner-result', result: message }, '*');
    }
  };
  worker.onerror = () => {
    if (activeWorker !== worker) return;
    clearTimeout(timeout);
    worker.terminate();
    activeWorker = null;
    parent.postMessage({ type: 'runner-result', error: 'The browser worker could not run this code.' }, '*');
  };
  worker.postMessage(event.data);
});
</script>`

function isRunnerMessage(value: unknown): value is RunnerMessage {
  if (typeof value !== 'object' || value === null || !('type' in value) || value.type !== 'runner-result') {
    return false
  }
  if ('error' in value && typeof value.error !== 'string') return false
  if (!('result' in value) || value.result === undefined) return true
  if (typeof value.result !== 'object' || value.result === null) return false
  return 'cases' in value.result && Array.isArray(value.result.cases) &&
    value.result.cases.every((test) =>
      typeof test === 'object' && test !== null &&
      'passed' in test && typeof test.passed === 'boolean' &&
      'actual' in test && typeof test.actual === 'string' &&
      'expected' in test && typeof test.expected === 'string'
    ) &&
    'logs' in value.result && Array.isArray(value.result.logs) &&
    value.result.logs.every((line) => typeof line === 'string')
}

function getFirstUnsolvedBatchStart(records: ExerciseProgressRecord[]): number {
  const solvedIds = new Set(records.filter(({ is_solved }) => is_solved).map(({ exercise_id }) => exercise_id))
  const firstUnsolvedIndex = javascriptExercises.findIndex(({ id }) => !solvedIds.has(id))
  return firstUnsolvedIndex === -1
    ? javascriptExercises.length
    : Math.floor(firstUnsolvedIndex / 3) * 3
}

export function PracticeChallenges({ userId, onBack }: PracticeChallengesProps) {
  const [selectedExercise, setSelectedExercise] = useState<JavaScriptExercise | null>(null)
  const [testCases, setTestCases] = useState<JavaScriptExercise['tests']>([])
  const [code, setCode] = useState('')
  const [results, setResults] = useState<RunnerResult | null>(null)
  const [error, setError] = useState('')
  const [progressRecords, setProgressRecords] = useState<ExerciseProgressRecord[]>([])
  const [batchStart, setBatchStart] = useState(0)
  const [isProgressLoading, setIsProgressLoading] = useState(true)
  const [progressLoadFailed, setProgressLoadFailed] = useState(false)
  const [progressReloadCount, setProgressReloadCount] = useState(0)
  const [isSavingAttempt, setIsSavingAttempt] = useState(false)
  const [isRunning, setIsRunning] = useState(false)
  const [runnerReady, setRunnerReady] = useState(false)
  const progressRecordsRef = useRef<ExerciseProgressRecord[]>([])
  const frameRef = useRef<HTMLIFrameElement>(null)
  const timerRef = useRef<number | null>(null)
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
        const { data, error: progressError } = await supabase
          .from('javascript_exercise_progress')
          .select('user_id, exercise_id, attempt_count, is_solved, last_passed, first_attempt_at, last_attempt_at, solved_at')
          .eq('user_id', userId)
          .order('exercise_id')
          .returns<ExerciseProgressRecord[]>()
        if (progressError) throw new Error(`Could not load stored progress: ${progressError.message}`)
        if (active) {
          const currentRecords = data.filter(({ exercise_id }) => activeExerciseIds.has(exercise_id))
          progressRecordsRef.current = currentRecords
          setProgressRecords(currentRecords)
          setBatchStart(getFirstUnsolvedBatchStart(currentRecords))
        }
      } catch (loadError) {
        if (active) {
          setProgressLoadFailed(true)
          setError(loadError instanceof Error ? loadError.message : 'Could not load stored progress.')
        }
      } finally {
        if (active) setIsProgressLoading(false)
      }
    }

    void loadProgress()
    return () => {
      active = false
    }
  }, [progressReloadCount, userId])

  useEffect(() => {
    const handleMessage = (event: MessageEvent<unknown>) => {
      if (event.source !== frameRef.current?.contentWindow || !isRunnerMessage(event.data)) return
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      timerRef.current = null
      setIsRunning(false)
      setResults(event.data.error ? null : event.data.result ?? null)
      setError(event.data.error ?? '')
      if (selectedExercise) {
        const cases = event.data.result?.cases ?? []
        const passed = !event.data.error &&
          cases.length === testCases.length &&
          cases.every((test) => test.passed)
        void recordAttempt(selectedExercise.id, passed).then((record) => {
          if (passed && record?.is_solved) scheduleAutoAdvance(selectedExercise, record)
        })
      }
    }
    window.addEventListener('message', handleMessage)
    return () => {
      window.removeEventListener('message', handleMessage)
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [selectedExercise, testCases])

  function cancelAutoAdvance() {
    if (autoAdvanceTimerRef.current !== null) window.clearTimeout(autoAdvanceTimerRef.current)
    if (autoAdvanceIntervalRef.current !== null) window.clearInterval(autoAdvanceIntervalRef.current)
    autoAdvanceTimerRef.current = null
    autoAdvanceIntervalRef.current = null
    setAutoAdvanceIn(null)
  }

  function scheduleAutoAdvance(exercise: JavaScriptExercise, updatedRecord: ExerciseProgressRecord) {
    cancelAutoAdvance()
    const updatedRecords = [
      ...progressRecordsRef.current.filter(({ exercise_id }) => exercise_id !== exercise.id),
      updatedRecord,
    ]
    const solved = new Set(updatedRecords.filter(({ is_solved }) => is_solved).map(({ exercise_id }) => exercise_id))
    const firstUnsolvedBatchStart = getFirstUnsolvedBatchStart(updatedRecords)
    const currentIndex = exercise.questionNumber - 1
    const accessibleEnd = Math.min(javascriptExercises.length - 1, firstUnsolvedBatchStart + 2)
    let nextIndex = javascriptExercises.findIndex(
      (candidate, index) => index > currentIndex && index <= accessibleEnd && !solved.has(candidate.id)
    )

    if (nextIndex === -1) nextIndex = javascriptExercises.findIndex(({ id }) => !solved.has(id))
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
      selectExercise(javascriptExercises[nextIndex])
    }, 5000)
  }

  async function recordAttempt(exerciseId: string, passed: boolean): Promise<ExerciseProgressRecord | null> {
    setIsSavingAttempt(true)
    try {
      const { data, error: recordError } = await supabase
        .rpc('record_javascript_exercise_attempt', {
          p_exercise_id: exerciseId,
          p_passed: passed,
        })
      if (recordError) throw new Error(`Could not save this attempt: ${recordError.message}`)
      const returned = Array.isArray(data) ? data[0] : data
      if (!isExerciseProgressRecord(returned)) throw new Error('The saved attempt record was not returned.')
      const updatedRecord = returned
      const updatedRecords = [
        ...progressRecordsRef.current.filter(({ exercise_id }) => exercise_id !== exerciseId),
        updatedRecord,
      ]
      progressRecordsRef.current = updatedRecords
      setProgressRecords(updatedRecords)
      return updatedRecord
    } catch (recordError) {
      setError(recordError instanceof Error ? recordError.message : 'Could not save this attempt.')
      return null
    } finally {
      setIsSavingAttempt(false)
    }
  }

  function selectExercise(exercise: JavaScriptExercise) {
    cancelAutoAdvance()
    setSelectedExercise(exercise)
    setCode(exercise.starterCode)
    setTestCases(exercise.tests)
    setResults(null)
    setError('')
  }

  function navigateToQuestion(questionIndex: number) {
    cancelAutoAdvance()
    setBatchStart(Math.floor(questionIndex / 3) * 3)
    selectExercise(javascriptExercises[questionIndex])
  }

  function runCode() {
    if (
      !selectedExercise ||
      !frameRef.current?.contentWindow ||
      !runnerReady ||
      !testCases.length ||
      isProgressLoading ||
      progressLoadFailed ||
      isSavingAttempt
    ) return
    if (!/^[A-Za-z_$][\w$]*$/.test(selectedExercise.functionName)) {
      setError('This challenge has an invalid function name.')
      return
    }

    setError('')
    setResults(null)
    setIsRunning(true)
    frameRef.current.contentWindow.postMessage({
      type: 'run',
      code,
      functionName: selectedExercise.functionName,
      outputMode: selectedExercise.outputMode,
      tests: testCases.map(({ input, expected }) => ({ input, expected })),
    }, '*')

    timerRef.current = window.setTimeout(() => {
      setIsRunning(false)
      setError('The practice runner did not respond. Please try again.')
      if (selectedExercise) void recordAttempt(selectedExercise.id, false)
    }, 2500)
  }

  const solvedIds = new Set(
    progressRecords.filter(({ is_solved }) => is_solved).map(({ exercise_id }) => exercise_id)
  )
  const solvedCount = javascriptExercises.filter(({ id }) => solvedIds.has(id)).length
  const attemptCount = progressRecords.reduce((total, record) => total + record.attempt_count, 0)
  const batchExercises = javascriptExercises.slice(batchStart, batchStart + 3)
  const canAdvanceBatch = batchExercises.length > 0 && batchExercises.every(({ id }) => solvedIds.has(id))
  const hasNextBatch = batchStart + 3 < javascriptExercises.length
  const selectedTopic = selectedExercise ? getJavaScriptTopic(selectedExercise.questionNumber) : undefined
  const selectedIndex = selectedExercise ? selectedExercise.questionNumber - 1 : -1
  const unlockedBatchStart = getFirstUnsolvedBatchStart(progressRecords)
  const lastUnlockedIndex = Math.min(javascriptExercises.length - 1, unlockedBatchStart + 2)
  const canGoToPrevious = selectedIndex > 0
  const canGoToNext = selectedIndex >= 0 && selectedIndex < lastUnlockedIndex

  return (
    <section className="practice-page">
      <div className="practice-navigation">
        <button className="back-button" disabled={isRunning || isSavingAttempt} onClick={selectedExercise ? () => {
          cancelAutoAdvance()
          setSelectedExercise(null)
          setResults(null)
          setError('')
        } : onBack}>
          ← {selectedExercise ? 'Question set' : 'Back to learning path'}
        </button>
        {selectedExercise && (
          <button className="secondary-button" disabled={isRunning || isSavingAttempt} onClick={onBack} type="button">
            Learning path
          </button>
        )}
      </div>
      <header className="practice-heading">
        <p className="eyebrow">
          {selectedExercise
            ? `${selectedExercise.topic.toUpperCase()} · QUESTION ${selectedExercise.questionNumber} · ${selectedExercise.difficulty.toUpperCase()}`
            : 'JAVASCRIPT PRACTICE'}
        </p>
        <h1>{selectedExercise?.title ?? 'JavaScript questions'}</h1>
        <p className="muted">
          {javascriptExercises.length} small coding questions. Learn one idea, solve three, then move to the next set.
        </p>
      </header>

      <p className="practice-notice" role="note">
        Attempts and solved progress are saved to your student record. Solved status uses public tests in your
        browser, so it is practice feedback—not a trusted grade. Your code is not saved and no XP is awarded.
      </p>

      {isProgressLoading && <p className="status">Loading your saved practice progress…</p>}
      {error && <p className="feedback error" role="alert">{error}</p>}
      {progressLoadFailed && (
        <button className="secondary-button retry-progress" onClick={() => setProgressReloadCount((count) => count + 1)}>
          Retry loading progress
        </button>
      )}

      {!selectedExercise && !isProgressLoading && !progressLoadFailed && (
        <>
          <div className="practice-progress">
            <strong>{solvedCount} / {javascriptExercises.length} solved · {attemptCount} attempts</strong>
            <span>
              {batchExercises.length
                ? solvedCount === javascriptExercises.length
                  ? `You completed all ${javascriptExercises.length} JavaScript questions!`
                  : hasNextBatch
                    ? `Showing questions ${batchStart + 1}–${batchStart + batchExercises.length}. Solve all ${batchExercises.length}, then choose Next set.`
                    : `Showing the final question ${batchStart + 1}. Solve it to complete the course.`
                : `You completed all ${javascriptExercises.length} JavaScript questions!`}
            </span>
          </div>
          <div className="practice-challenge-list">
            {batchExercises.map((exercise) => (
              <button
                className="practice-challenge-card"
                key={exercise.id}
                onClick={() => selectExercise(exercise)}
              >
                <span className="practice-topic">{exercise.topic} · Question {exercise.questionNumber}</span>
                <strong>{exercise.title}</strong>
                <span className="practice-card-footer">
                  <span className={`practice-difficulty ${exercise.difficulty.toLowerCase()}`}>{exercise.difficulty}</span>
                  <span>{solvedIds.has(exercise.id) ? 'Solved ✓' : 'Solve challenge →'}</span>
                </span>
              </button>
            ))}
          </div>
          {hasNextBatch && (
            <div className="practice-next-row">
              <button
                className="primary-button"
                disabled={!canAdvanceBatch}
                onClick={() => setBatchStart((current) => current + 3)}
                type="button"
              >
                Next set: questions {batchStart + 4}–{Math.min(batchStart + 6, javascriptExercises.length)} →
              </button>
              {!canAdvanceBatch && <span className="muted">Solve every question in this set to continue.</span>}
            </div>
          )}
        </>
      )}

      {selectedExercise && (
        <div className="practice-layout">
          <div className="practice-description markdown-content">
            {selectedTopic && (
              <aside className="practice-topic-guide">
                <strong>{selectedTopic.title} · Quick idea</strong>
                <p>{selectedTopic.quickGuide}</p>
              </aside>
            )}
            <p>{selectedExercise.prompt}</p>
            <h2>Public examples</h2>
            {testCases.map((testCase, index) => (
              <div className="practice-example" key={testCase.id}>
                <strong>Example {index + 1}</strong>
                <code>Input: {JSON.stringify(testCase.input)}</code>
                <code>Expected: {JSON.stringify(testCase.expected)}</code>
              </div>
            ))}
          </div>

          <div className="practice-editor-panel">
            <label className="editor-label" htmlFor="solution-editor">Your JavaScript solution</label>
            <textarea
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              className="code-editor"
              id="solution-editor"
              onChange={(event) => {
                cancelAutoAdvance()
                setCode(event.target.value)
                setResults(null)
              }}
              spellCheck={false}
              value={code}
            />
            <div className="practice-run-row">
              <button
                className="primary-button"
                disabled={!runnerReady || isRunning || isSavingAttempt || isProgressLoading || progressLoadFailed || !testCases.length}
                onClick={runCode}
                type="button"
              >
                {isRunning ? 'Running…' : isSavingAttempt ? 'Saving attempt…' : 'Run public tests'}
              </button>
              <span className="muted">Runs in a sandboxed browser worker</span>
            </div>
            <div className="challenge-question-navigation">
              <button
                className="secondary-button"
                disabled={!canGoToPrevious || isRunning || isSavingAttempt}
                onClick={() => navigateToQuestion(selectedIndex - 1)}
                type="button"
              >
                ← Previous question
              </button>
              <span>Question {selectedIndex + 1} of {javascriptExercises.length}</span>
              <button
                className="secondary-button"
                disabled={!canGoToNext || isRunning || isSavingAttempt}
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

            {results && (
              <section className="practice-results" aria-live="polite">
                <h2>{results.cases.every((test) => test.passed) ? 'All public examples passed' : 'Some examples failed'}</h2>
                {results.cases.map((test, index) => (
                  <p className={test.passed ? 'practice-test passed' : 'practice-test failed'} key={index}>
                    {test.passed ? 'PASS' : 'FAIL'} · Example {index + 1}
                    {!test.passed && ` · Expected ${test.expected}, received ${test.actual}`}
                  </p>
                ))}
                {results.cases.length > 0 && results.cases.every((test) => test.passed) &&
                  selectedExercise && solvedIds.has(selectedExercise.id) && (
                  <p className="practice-test passed">
                    Question solved. Progress saved to your student record; return to the set to continue.
                  </p>
                )}
                {results.logs.length > 0 && (
                  <pre className="practice-console">{results.logs.join('\n')}</pre>
                )}
              </section>
            )}
          </div>
        </div>
      )}

      <iframe
        aria-hidden="true"
        className="practice-runner-frame"
        onLoad={() => setRunnerReady(true)}
        ref={frameRef}
        sandbox="allow-scripts"
        srcDoc={runnerDocument}
        title="Isolated JavaScript practice runner"
      />
    </section>
  )
}
