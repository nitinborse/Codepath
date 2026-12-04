import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { javascriptExercises, type JavaScriptExercise } from '../data/javascriptExercises'
import { webCourses, type WebCourseExercise } from '../data/webCourseExercises'
import { supabase } from '../lib/supabase'

type QuizCourse = 'javascript' | 'html' | 'css'
type QuizRole = 'student' | 'teacher'

interface ClassroomRecord {
  id: string
  name: string
}

interface LiveQuizRoom {
  id: string
  room_code: string
  classroom_id: string
  teacher_id: string
  course_slug: QuizCourse
  question_ids: string[]
  status: 'waiting' | 'running' | 'completed'
  current_question: number
  question_started_at: string | null
  created_at: string
  completed_at: string | null
}

interface ParticipantRecord {
  room_id: string
  user_id: string
  display_name: string
  score: number
  answered_questions: number
  joined_at: string
}

interface QuizOption {
  id: string
  label: string
}

interface QuizQuestion {
  title: string
  prompt: string
  options: QuizOption[]
  correctOptionId: string
}

interface LiveQuizArenaProps {
  displayName: string
  role: QuizRole
  userId: string
  onBack: () => void
}

const quizDurationSeconds = 30

function isRoom(value: unknown): value is LiveQuizRoom {
  return typeof value === 'object' && value !== null &&
    'id' in value && typeof value.id === 'string' &&
    'room_code' in value && typeof value.room_code === 'string' &&
    'classroom_id' in value && typeof value.classroom_id === 'string' &&
    'teacher_id' in value && typeof value.teacher_id === 'string' &&
    'course_slug' in value && (value.course_slug === 'javascript' || value.course_slug === 'html' || value.course_slug === 'css') &&
    'question_ids' in value && Array.isArray(value.question_ids) && value.question_ids.every((id) => typeof id === 'string') &&
    'status' in value && (value.status === 'waiting' || value.status === 'running' || value.status === 'completed') &&
    'current_question' in value && typeof value.current_question === 'number' &&
    'question_started_at' in value && (typeof value.question_started_at === 'string' || value.question_started_at === null) &&
    'created_at' in value && typeof value.created_at === 'string' &&
    'completed_at' in value && (typeof value.completed_at === 'string' || value.completed_at === null)
}

function isParticipant(value: unknown): value is ParticipantRecord {
  return typeof value === 'object' && value !== null &&
    'room_id' in value && typeof value.room_id === 'string' &&
    'user_id' in value && typeof value.user_id === 'string' &&
    'display_name' in value && typeof value.display_name === 'string' &&
    'score' in value && typeof value.score === 'number' &&
    'answered_questions' in value && typeof value.answered_questions === 'number' &&
    'joined_at' in value && typeof value.joined_at === 'string'
}

function extractRoom(value: unknown): LiveQuizRoom {
  const record = Array.isArray(value) ? value[0] : value
  if (!isRoom(record)) throw new Error('The quiz room response was invalid.')
  return record
}

function serializeAnswer(value: unknown): string {
  if (value === undefined) return 'undefined'
  return JSON.stringify(value) ?? String(value)
}

function formatAnswer(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value)
  return serializeAnswer(value)
}

function deterministicShuffle<T>(items: T[], seed: string): T[] {
  const shuffled = [...items]
  let state = 0
  for (const character of seed) state = (state * 31 + character.charCodeAt(0)) >>> 0
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    state = (state * 1664525 + 1013904223) >>> 0
    const target = state % (index + 1)
    ;[shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]]
  }
  return shuffled
}

function makeChoices(correct: unknown, distractors: unknown[], seed: string): { options: QuizOption[]; correctOptionId: string } {
  const correctOptionId = serializeAnswer(correct)
  const values = [correct, ...distractors]
  const unique = new Map<string, unknown>()
  for (const value of values) {
    const id = serializeAnswer(value)
    if (!unique.has(id)) unique.set(id, value)
    if (unique.size === 4) break
  }
  const options = deterministicShuffle(
    [...unique.entries()].map(([id, value]) => ({ id, label: formatAnswer(value) })),
    seed,
  )
  return { options, correctOptionId }
}

function buildJavaScriptQuizQuestion(exercise: JavaScriptExercise): QuizQuestion {
  const test = exercise.tests[0]
  const correct = test.expected
  const distractors = javascriptExercises
    .flatMap(({ tests }) => tests.map(({ expected }) => expected))
    .filter((expected) => serializeAnswer(expected) !== serializeAnswer(correct))
  const { options, correctOptionId } = makeChoices(correct, distractors, exercise.id)
  return {
    title: exercise.title,
    prompt: `From this course question, what should the exercise produce for input ${serializeAnswer(test.input)}?`,
    options,
    correctOptionId,
  }
}

function buildWebQuizQuestion(exercise: WebCourseExercise, course: 'html' | 'css'): QuizQuestion {
  const correct = exercise.rubric[0]?.label ?? exercise.prompt
  const distractors = webCourses[course].exercises
    .filter(({ id }) => id !== exercise.id)
    .map(({ rubric }) => rubric[0]?.label)
    .filter((label): label is string => Boolean(label && label !== correct))
  const { options, correctOptionId } = makeChoices(correct, distractors, exercise.id)
  return {
    title: exercise.title,
    prompt: 'Using this course question, which rubric target is checked first?',
    options,
    correctOptionId,
  }
}

function getQuizQuestion(room: LiveQuizRoom): QuizQuestion | null {
  const questionId = room.question_ids[room.current_question - 1]
  if (!questionId) return null
  if (room.course_slug === 'javascript') {
    const exercise = javascriptExercises.find(({ id }) => id === questionId)
    return exercise ? buildJavaScriptQuizQuestion(exercise) : null
  }
  const exercise = webCourses[room.course_slug].exercises.find(({ id }) => id === questionId)
  return exercise ? buildWebQuizQuestion(exercise, room.course_slug) : null
}

function getQuestionPool(course: QuizCourse): Array<JavaScriptExercise | WebCourseExercise> {
  if (course === 'javascript') return javascriptExercises
  return webCourses[course].exercises
}

function pickQuestionIds(course: QuizCourse, count: number, seed: string): string[] {
  return deterministicShuffle(getQuestionPool(course).map(({ id }) => id), seed).slice(0, count)
}

function getCourseTitle(course: QuizCourse): string {
  return course === 'javascript' ? 'JavaScript' : course.toUpperCase()
}

export function LiveQuizArena({ displayName, role, userId, onBack }: LiveQuizArenaProps) {
  const [classrooms, setClassrooms] = useState<ClassroomRecord[]>([])
  const [classroomId, setClassroomId] = useState('')
  const [course, setCourse] = useState<QuizCourse>('javascript')
  const [questionCount, setQuestionCount] = useState(10)
  const [roomCodeInput, setRoomCodeInput] = useState('')
  const [activeRoom, setActiveRoom] = useState<LiveQuizRoom | null>(null)
  const [participants, setParticipants] = useState<ParticipantRecord[]>([])
  const [selectedOption, setSelectedOption] = useState('')
  const [isLoading, setIsLoading] = useState(role === 'teacher')
  const [isWorking, setIsWorking] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (role !== 'teacher') return
    let active = true
    async function loadClassrooms() {
      setIsLoading(true)
      setError('')
      try {
        const { data, error: loadError } = await supabase
          .from('classrooms')
          .select('id, name')
          .eq('teacher_id', userId)
          .order('name')
          .returns<ClassroomRecord[]>()
        if (loadError) throw new Error(`Could not load your classrooms: ${loadError.message}`)
        if (active) {
          setClassrooms(data)
          setClassroomId((current) => current || data[0]?.id || '')
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load your classrooms.')
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadClassrooms()
    return () => {
      active = false
    }
  }, [role, userId])

  useEffect(() => {
    if (!activeRoom) return
    const roomId = activeRoom.id
    let active = true
    async function refreshRoom() {
      try {
        const [roomResult, participantsResult] = await Promise.all([
          supabase
            .from('live_quiz_rooms')
            .select('id, room_code, classroom_id, teacher_id, course_slug, question_ids, status, current_question, question_started_at, created_at, completed_at')
            .eq('id', roomId)
            .single(),
          supabase
            .from('live_quiz_participants')
            .select('room_id, user_id, display_name, score, answered_questions, joined_at')
            .eq('room_id', roomId)
            .order('score', { ascending: false })
            .order('joined_at'),
        ])
        if (roomResult.error) throw new Error(`Could not refresh the quiz room: ${roomResult.error.message}`)
        if (participantsResult.error) throw new Error(`Could not refresh the player list: ${participantsResult.error.message}`)
        if (!isRoom(roomResult.data) || !participantsResult.data.every(isParticipant)) {
          throw new Error('The quiz room returned invalid live data.')
        }
        if (active) {
          setActiveRoom(roomResult.data)
          setParticipants(participantsResult.data)
        }
      } catch (refreshError) {
        if (active) setError(refreshError instanceof Error ? refreshError.message : 'Could not refresh the quiz room.')
      }
    }

    void refreshRoom()
    const interval = window.setInterval(() => void refreshRoom(), 1500)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [activeRoom?.id])

  useEffect(() => {
    if (!activeRoom || activeRoom.status !== 'running') return
    setSelectedOption('')
    setMessage('')
  }, [activeRoom?.id, activeRoom?.current_question, activeRoom?.status])

  useEffect(() => {
    if (!activeRoom?.question_started_at || activeRoom.status !== 'running') return
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [activeRoom?.question_started_at, activeRoom?.status])

  const currentQuestion = useMemo(() => activeRoom ? getQuizQuestion(activeRoom) : null, [activeRoom])
  const currentPlayer = participants.find(({ user_id }) => user_id === userId)
  const hasAnswered = Boolean(activeRoom && currentPlayer && currentPlayer.answered_questions >= activeRoom.current_question)
  const answeredCount = activeRoom
    ? participants.filter(({ answered_questions }) => answered_questions >= activeRoom.current_question).length
    : 0
  const secondsRemaining = activeRoom?.question_started_at
    ? Math.max(0, quizDurationSeconds - Math.floor((now - Date.parse(activeRoom.question_started_at)) / 1000))
    : quizDurationSeconds
  const classroomName = classrooms.find(({ id }) => id === activeRoom?.classroom_id)?.name

  async function createRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!classroomId) return
    setIsWorking(true)
    setError('')
    setMessage('')
    try {
      const questionIds = pickQuestionIds(course, questionCount, `${userId}-${Date.now()}`)
      const { data, error: createError } = await supabase.rpc('create_live_quiz_room', {
        p_classroom_id: classroomId,
        p_course_slug: course,
        p_question_ids: questionIds,
      })
      if (createError) throw new Error(`Could not create the quiz room: ${createError.message}`)
      setActiveRoom(extractRoom(data))
      setParticipants([])
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Could not create the quiz room.')
    } finally {
      setIsWorking(false)
    }
  }

  async function joinRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsWorking(true)
    setError('')
    setMessage('')
    try {
      const { data, error: joinError } = await supabase.rpc('join_live_quiz_room', {
        p_room_code: roomCodeInput.trim().toUpperCase(),
      })
      if (joinError) throw new Error(joinError.message)
      setActiveRoom(extractRoom(data))
      setSelectedOption('')
    } catch (joinError) {
      setError(joinError instanceof Error ? joinError.message : 'Could not join this quiz room.')
    } finally {
      setIsWorking(false)
    }
  }

  async function updateRoom(action: 'start_live_quiz_room' | 'advance_live_quiz_room') {
    if (!activeRoom) return
    setIsWorking(true)
    setError('')
    setMessage('')
    try {
      const { data, error: actionError } = await supabase.rpc(action, { p_room_id: activeRoom.id })
      if (actionError) throw new Error(actionError.message)
      setActiveRoom(extractRoom(data))
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Could not update the quiz room.')
    } finally {
      setIsWorking(false)
    }
  }

  async function submitAnswer() {
    if (!activeRoom || !currentQuestion || !selectedOption || hasAnswered || secondsRemaining === 0) return
    setIsWorking(true)
    setError('')
    setMessage('')
    try {
      const { data, error: submitError } = await supabase.rpc('submit_live_quiz_answer', {
        p_room_id: activeRoom.id,
        p_question_number: activeRoom.current_question,
        p_is_correct: selectedOption === currentQuestion.correctOptionId,
      })
      if (submitError) throw new Error(submitError.message)
      const record = Array.isArray(data) ? data[0] : data
      if (typeof record !== 'object' || record === null || !('accepted' in record) || typeof record.accepted !== 'boolean') {
        throw new Error('The quiz answer response was invalid.')
      }
      setMessage(record.accepted ? 'Answer locked in. Watch the live standings.' : 'Your answer was already recorded.')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not submit your answer.')
    } finally {
      setIsWorking(false)
    }
  }

  function leaveRoom() {
    setActiveRoom(null)
    setParticipants([])
    setSelectedOption('')
    setMessage('')
    setError('')
  }

  return (
    <section className="quiz-arena">
      <header className="recognition-heading">
        <div>
          <p className="eyebrow">CODEPATH CLASS COMPETITION</p>
          <h1>Live quiz arena</h1>
          <p className="muted">
            {role === 'teacher'
              ? `${displayName}, host a class race using questions from a selected course. Scores are for practice and fun, not grades.`
              : 'Join a teacher-hosted race using questions from the selected course. Scores are for practice and fun, not grades.'}
          </p>
        </div>
        <button className="secondary-button" onClick={onBack} type="button">← Learning space</button>
      </header>

      {error && <p className="feedback error" role="alert">{error}</p>}
      {message && <p className="feedback success" role="status">{message}</p>}

      {!activeRoom && role === 'teacher' && (
        <section className="quiz-setup-card">
          <div>
            <p className="eyebrow">HOST A SESSION</p>
            <h2>Choose your classroom and course</h2>
            <p className="muted">Students in your classroom join with a short room code. Each round is drawn from the existing course questions.</p>
          </div>
          {isLoading ? <p className="status">Loading your classrooms…</p> : classrooms.length === 0 ? (
            <p className="notice">You need a classroom before you can host a live quiz.</p>
          ) : (
            <form className="quiz-setup-form" onSubmit={(event) => void createRoom(event)}>
              <label>
                Classroom
                <select value={classroomId} onChange={(event) => setClassroomId(event.target.value)} required>
                  {classrooms.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <label>
                Course question bank
                <select value={course} onChange={(event) => setCourse(event.target.value as QuizCourse)}>
                  <option value="javascript">JavaScript</option>
                  <option value="html">HTML</option>
                  <option value="css">CSS</option>
                </select>
              </label>
              <label>
                Questions in this session
                <select value={questionCount} onChange={(event) => setQuestionCount(Number(event.target.value))}>
                  <option value={5}>5 questions · quick match</option>
                  <option value={10}>10 questions · standard</option>
                  <option value={15}>15 questions · full round</option>
                </select>
              </label>
              <button className="primary-button" disabled={isWorking} type="submit">
                {isWorking ? 'Creating room…' : 'Create live room'}
              </button>
            </form>
          )}
        </section>
      )}

      {!activeRoom && role === 'student' && (
        <section className="quiz-setup-card quiz-join-card">
          <div>
            <p className="eyebrow">JOIN YOUR CLASS</p>
            <h2>Enter the room code</h2>
            <p className="muted">Ask your teacher for the code. You must be enrolled in that classroom to join.</p>
          </div>
          <form className="quiz-join-form" onSubmit={(event) => void joinRoom(event)}>
            <label htmlFor="quiz-room-code">Room code</label>
            <input
              autoCapitalize="characters"
              autoComplete="off"
              id="quiz-room-code"
              maxLength={6}
              onChange={(event) => setRoomCodeInput(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              pattern="[A-Z0-9]{6}"
              placeholder="ABC123"
              required
              value={roomCodeInput}
            />
            <button className="primary-button" disabled={isWorking || roomCodeInput.length !== 6} type="submit">
              {isWorking ? 'Joining…' : 'Join quiz'}
            </button>
          </form>
        </section>
      )}

      {activeRoom && (
        <div className="quiz-room-layout">
          <section className="quiz-main-card">
            <div className="quiz-room-topline">
              <div>
                <p className="eyebrow">{getCourseTitle(activeRoom.course_slug)} · {classroomName ?? 'Classroom quiz'}</p>
                <h2>{activeRoom.status === 'waiting' ? 'Waiting room' : activeRoom.status === 'completed' ? 'Quiz complete' : `Question ${activeRoom.current_question} of ${activeRoom.question_ids.length}`}</h2>
              </div>
              <span className={`quiz-status-badge ${activeRoom.status}`}>{activeRoom.status}</span>
            </div>

            {activeRoom.status === 'waiting' && (
              <div className="quiz-lobby">
                <p className="quiz-room-code">{activeRoom.room_code}</p>
                <p className="muted">
                  {role === 'teacher'
                    ? 'Share this code with enrolled students. Start when everyone is ready.'
                    : 'You are in. Keep this page open while your teacher gets ready.'}
                </p>
                {role === 'teacher' && (
                  <button
                    className="primary-button"
                    disabled={isWorking || participants.length === 0}
                    onClick={() => void updateRoom('start_live_quiz_room')}
                    type="button"
                  >
                    {isWorking ? 'Starting…' : `Start quiz with ${participants.length} ${participants.length === 1 ? 'player' : 'players'}`}
                  </button>
                )}
              </div>
            )}

            {activeRoom.status === 'running' && currentQuestion && (
              <div className="quiz-question-card">
                <div className="quiz-timer">
                  <span>Time left</span>
                  <strong className={secondsRemaining <= 5 ? 'urgent' : undefined}>{secondsRemaining}s</strong>
                </div>
                <p className="quiz-question-title">{currentQuestion.title}</p>
                <p className="quiz-question-prompt">{currentQuestion.prompt}</p>
                {role === 'student' ? (
                  <>
                    <div className="quiz-option-list">
                      {currentQuestion.options.map((option, index) => (
                        <button
                          aria-pressed={selectedOption === option.id}
                          className={selectedOption === option.id ? 'quiz-option selected' : 'quiz-option'}
                          disabled={hasAnswered || secondsRemaining === 0 || isWorking}
                          key={`${index}-${option.id}`}
                          onClick={() => setSelectedOption(option.id)}
                          type="button"
                        >
                          <span>{String.fromCharCode(65 + index)}</span>
                          <code>{option.label}</code>
                        </button>
                      ))}
                    </div>
                    <button
                      className="primary-button"
                      disabled={!selectedOption || hasAnswered || secondsRemaining === 0 || isWorking}
                      onClick={() => void submitAnswer()}
                      type="button"
                    >
                      {hasAnswered ? 'Answer submitted' : isWorking ? 'Submitting…' : 'Lock in answer'}
                    </button>
                  </>
                ) : (
                  <p className="notice">Students answered: {answeredCount} / {participants.length}. Advance when the class is ready.</p>
                )}
              </div>
            )}

            {activeRoom.status === 'completed' && (
              <div className="quiz-finish-message">
                <span aria-hidden="true">🏆</span>
                <h3>Great work, everyone!</h3>
                <p>Review the class standings and celebrate the progress.</p>
              </div>
            )}

            {role === 'teacher' && activeRoom.status === 'running' && (
              <button
                className="primary-button quiz-advance-button"
                disabled={isWorking}
                onClick={() => void updateRoom('advance_live_quiz_room')}
                type="button"
              >
                {isWorking ? 'Updating…' : activeRoom.current_question === activeRoom.question_ids.length ? 'Finish quiz' : 'Next question →'}
              </button>
            )}
          </section>

          <aside className="quiz-scoreboard">
            <div className="quiz-scoreboard-heading">
              <div>
                <p className="eyebrow">LIVE STANDINGS</p>
                <h2>{participants.length} players</h2>
              </div>
              {activeRoom.status === 'waiting' && <span className="live-indicator">● LIVE</span>}
            </div>
            {participants.length === 0 ? (
              <p className="muted">Waiting for classmates to join…</p>
            ) : (
              <ol className="quiz-player-list">
                {participants.map((participant, index) => (
                  <li className={participant.user_id === userId ? 'quiz-player current-player' : 'quiz-player'} key={participant.user_id}>
                    <span className="quiz-player-rank">{index + 1}</span>
                    <span className="quiz-player-name">
                      <strong>{participant.display_name}{participant.user_id === userId ? ' (you)' : ''}</strong>
                      {activeRoom.status === 'running' && (
                        <small>
                          {participant.answered_questions >= activeRoom.current_question ? 'Answered' : 'Thinking…'}
                        </small>
                      )}
                    </span>
                    <span className="quiz-player-score">{participant.score.toLocaleString()}</span>
                  </li>
                ))}
              </ol>
            )}
            {activeRoom.status === 'completed' && (
              <button className="secondary-button" onClick={leaveRoom} type="button">Leave results</button>
            )}
          </aside>
        </div>
      )}
    </section>
  )
}
