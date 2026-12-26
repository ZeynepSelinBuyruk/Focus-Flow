/**
 * The timer never counts down. It stores when things happened, and everything
 * else is calculated from those moments and the current time. That keeps it
 * correct after a reload, in a background tab and after the device slept.
 *
 * All times are milliseconds since the epoch.
 */

/** A pause that is still going on has no end yet. */
export interface OpenPause {
  from: number
  to: number | null
}

export interface Pause {
  from: number
  to: number
}

export interface Timer {
  startedAt: number
  plannedMs: number
  pauses: OpenPause[]
}

/** The part of a timer that is known once it has ended. */
export interface TimerResult {
  startedAt: number
  plannedMs: number
  endedAt: number
  pauses: Pause[]
}

export function startTimer(plannedMs: number, now: number): Timer {
  return { startedAt: now, plannedMs, pauses: [] }
}

function openPause(timer: Timer): OpenPause | undefined {
  return timer.pauses.find((pause) => pause.to === null)
}

export function isPaused(timer: Timer): boolean {
  return openPause(timer) !== undefined
}

/** Time spent running, without pauses. Never more than what was planned. */
export function elapsedMs(timer: Timer, now: number): number {
  const paused = timer.pauses.reduce((sum, pause) => sum + ((pause.to ?? now) - pause.from), 0)
  return Math.min(Math.max(now - timer.startedAt - paused, 0), timer.plannedMs)
}

export function remainingMs(timer: Timer, now: number): number {
  return timer.plannedMs - elapsedMs(timer, now)
}

export function isOver(timer: Timer, now: number): boolean {
  return remainingMs(timer, now) === 0
}

export function pauseTimer(timer: Timer, now: number): Timer {
  if (isPaused(timer) || isOver(timer, now)) return timer
  return { ...timer, pauses: [...timer.pauses, { from: now, to: null }] }
}

export function resumeTimer(timer: Timer, now: number): Timer {
  return {
    ...timer,
    pauses: timer.pauses.map((pause) => (pause.to === null ? { ...pause, to: now } : pause)),
  }
}

/**
 * Ends the timer. The end is not always `now`:
 * - if the planned time ran out earlier, for example while the device slept,
 *   it is the moment the time ran out;
 * - if the timer is paused, it is the moment the pause began.
 */
export function endTimer(timer: Timer, now: number): TimerResult {
  const pauses = timer.pauses.filter((pause): pause is Pause => pause.to !== null)
  const pausedMs = pauses.reduce((sum, pause) => sum + (pause.to - pause.from), 0)
  const plannedEnd = timer.startedAt + timer.plannedMs + pausedMs

  return {
    startedAt: timer.startedAt,
    plannedMs: timer.plannedMs,
    endedAt: Math.min(openPause(timer)?.from ?? now, plannedEnd),
    pauses,
  }
}

/** The stretches between pauses. */
export function focusIntervals(result: Pick<TimerResult, 'startedAt' | 'endedAt' | 'pauses'>): Pause[] {
  const intervals: Pause[] = []
  let from = result.startedAt
  for (const pause of result.pauses) {
    intervals.push({ from, to: pause.from })
    from = pause.to
  }
  intervals.push({ from, to: result.endedAt })
  return intervals.filter((interval) => interval.to > interval.from)
}

export function focusedMs(result: Pick<TimerResult, 'startedAt' | 'endedAt' | 'pauses'>): number {
  return focusIntervals(result).reduce((sum, interval) => sum + (interval.to - interval.from), 0)
}
