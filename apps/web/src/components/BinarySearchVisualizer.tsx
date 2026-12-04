import { useEffect, useMemo, useState } from 'react'
import { binarySearchEvents } from '@programming-lms/algorithms'

interface BinarySearchVisualizerProps {
  pseudocode: string
  timeComplexity: string
  spaceComplexity: string
}

export function BinarySearchVisualizer({
  pseudocode,
  timeComplexity,
  spaceComplexity,
}: BinarySearchVisualizerProps) {
  const [valuesInput, setValuesInput] = useState('2, 5, 8, 12, 16, 23, 38')
  const [targetInput, setTargetInput] = useState('16')
  const [speed, setSpeed] = useState(700)
  const [events, setEvents] = useState(() => binarySearchEvents([2, 5, 8, 12, 16, 23, 38], 16))
  const [step, setStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [error, setError] = useState('')

  const values = useMemo(
    () => valuesInput.trim() ? valuesInput.split(',').map((value) => Number(value.trim())) : [],
    [valuesInput]
  )
  const event = events[step]

  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setInterval(() => {
      setStep((current) => Math.min(current + 1, events.length - 1))
    }, speed)
    return () => window.clearInterval(timer)
  }, [events.length, isPlaying, speed])

  useEffect(() => {
    if (step === events.length - 1) setIsPlaying(false)
  }, [events.length, step])

  function runSearch() {
    const parsedValues = valuesInput.trim()
      ? valuesInput.split(',').map((value) => Number(value.trim()))
      : []
    const target = Number(targetInput)

    if (parsedValues.some((value) => !Number.isFinite(value))) {
      setError('Enter a comma-separated list of finite numbers.')
      return
    }
    if (parsedValues.some((value, index) => index > 0 && value < parsedValues[index - 1])) {
      setError('Binary search needs values sorted from smallest to largest.')
      return
    }
    if (!targetInput.trim() || !Number.isFinite(target)) {
      setError('Enter a finite target value.')
      return
    }

    setError('')
    setEvents(binarySearchEvents(parsedValues, target))
    setStep(0)
    setIsPlaying(false)
  }

  function togglePlayback() {
    if (isPlaying) {
      setIsPlaying(false)
      return
    }
    if (step === events.length - 1) setStep(0)
    setIsPlaying(true)
  }

  return (
    <section className="visualizer" aria-labelledby="visualizer-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">INTERACTIVE ALGORITHM</p>
          <h2 id="visualizer-title">Binary Search</h2>
        </div>
        <span className="complexity-pill">Time {timeComplexity} · Space {spaceComplexity}</span>
      </div>

      <div className="visualizer-inputs">
        <label>
          Sorted values
          <input
            aria-label="Sorted values"
            onChange={(inputEvent) => setValuesInput(inputEvent.target.value)}
            value={valuesInput}
          />
        </label>
        <label className="target-field">
          Target
          <input
            aria-label="Target value"
            onChange={(inputEvent) => setTargetInput(inputEvent.target.value)}
            type="number"
            value={targetInput}
          />
        </label>
        <button className="secondary-button run-search" onClick={runSearch}>Run search</button>
      </div>

      {error && <p className="feedback error" role="alert">{error}</p>}

      <div className="array-board" aria-label="Array search visualization">
        {values.map((value, index) => {
          const discarded = index < event.low || index > event.high
          const active = event.middle === index
          return (
            <div className={`array-cell${active ? ' active' : ''}${discarded ? ' discarded' : ''}`} key={`${index}-${value}`}>
              <span className="array-index">{index}</span>
              <span className="array-value">{value}</span>
              <span className="array-role">
                {index === event.low && 'LOW'}
                {index === event.high && 'HIGH'}
                {active && 'MID'}
              </span>
            </div>
          )
        })}
        {!values.length && <p className="empty-array">Empty array</p>}
      </div>

      <div className="playback-controls">
        <button className="secondary-button" disabled={step === 0} onClick={() => setStep(step - 1)}>Previous</button>
        <button aria-pressed={isPlaying} className="primary-button play-button" onClick={togglePlayback}>
          {isPlaying ? 'Pause' : step === events.length - 1 ? 'Replay' : 'Play'}
        </button>
        <button
          className="secondary-button"
          disabled={step === events.length - 1}
          onClick={() => {
            setIsPlaying(false)
            setStep(Math.min(step + 1, events.length - 1))
          }}
        >
          Next step
        </button>
        <button
          className="text-button restart-button"
          onClick={() => {
            setIsPlaying(false)
            setStep(0)
          }}
        >
          Restart
        </button>
        <label className="speed-control">
          Speed
          <select onChange={(inputEvent) => setSpeed(Number(inputEvent.target.value))} value={speed}>
            <option value={1200}>Slow</option>
            <option value={700}>Normal</option>
            <option value={300}>Fast</option>
          </select>
        </label>
      </div>

      <div className="step-explanation" aria-live="polite">
        <div className="step-counter">STEP {step + 1} / {events.length}</div>
        <p>{event.explanation}</p>
        <div className="variables">
          <span>low <strong>{event.low}</strong></span>
          <span>high <strong>{event.high}</strong></span>
          <span>mid <strong>{event.middle ?? '—'}</strong></span>
          <span>comparison <strong>{event.value === null ? '—' : `${event.value} ${event.value === event.target ? '=' : event.value < event.target ? '<' : '>'} ${event.target}`}</strong></span>
          {event.resultIndex !== null && <span>result <strong>{event.resultIndex}</strong></span>}
        </div>
      </div>

      <details className="pseudocode">
        <summary>View pseudocode</summary>
        <pre>{pseudocode}</pre>
      </details>
    </section>
  )
}
