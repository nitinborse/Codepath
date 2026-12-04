export type BinarySearchEventKind =
  | 'start'
  | 'inspect'
  | 'discard-left'
  | 'discard-right'
  | 'found'
  | 'not-found'

export interface BinarySearchEvent {
  kind: BinarySearchEventKind
  low: number
  high: number
  middle: number | null
  value: number | null
  target: number
  resultIndex: number | null
  explanation: string
}

export function binarySearchEvents(values: readonly number[], target: number): BinarySearchEvent[] {
  const events: BinarySearchEvent[] = []
  let low = 0
  let high = values.length - 1

  events.push({
    kind: 'start',
    low,
    high,
    middle: null,
    value: null,
    target,
    resultIndex: null,
    explanation: values.length
      ? `Start with the full sorted range, from index 0 to ${high}.`
      : 'The array is empty, so there is no index to inspect.',
  })

  while (low <= high) {
    const middle = Math.floor(low + (high - low) / 2)
    const value = values[middle]

    events.push({
      kind: 'inspect',
      low,
      high,
      middle,
      value,
      target,
      resultIndex: null,
      explanation: `Inspect index ${middle}: compare ${value} with target ${target}.`,
    })

    if (value === target) {
      events.push({
        kind: 'found',
        low,
        high,
        middle,
        value,
        target,
        resultIndex: middle,
        explanation: `The target equals ${value}, so it is found at index ${middle}.`,
      })
      return events
    }

    if (value < target) {
      low = middle + 1
      events.push({
        kind: 'discard-left',
        low,
        high,
        middle,
        value,
        target,
        resultIndex: null,
        explanation: `${value} is smaller than ${target}; discard this index and everything to its left.`,
      })
    } else {
      high = middle - 1
      events.push({
        kind: 'discard-right',
        low,
        high,
        middle,
        value,
        target,
        resultIndex: null,
        explanation: `${value} is larger than ${target}; discard this index and everything to its right.`,
      })
    }
  }

  events.push({
    kind: 'not-found',
    low,
    high,
    middle: null,
    value: null,
    target,
    resultIndex: -1,
    explanation: 'The remaining range is empty, so the target is not in the array.',
  })

  return events
}
