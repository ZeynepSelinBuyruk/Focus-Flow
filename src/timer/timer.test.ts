import { describe, expect, it } from 'vitest'
import {
  elapsedMs, endTimer, focusedMs, focusIntervals, isOver, isPaused, pauseTimer, remainingMs, resumeTimer, startTimer,
} from './timer'

const minutes = (n: number) => n * 60_000
const start = new Date(2026, 0, 5, 23, 50).getTime()
const at = (n: number) => start + minutes(n)

describe('timer', () => {
  it('works out the remaining time from the clock, however long nobody looked', () => {
    const timer = startTimer(minutes(25), start)
    expect(remainingMs(timer, at(10))).toBe(minutes(15))
    expect(remainingMs(timer, at(24))).toBe(minutes(1))
  })

  it('stops at the planned time', () => {
    const timer = startTimer(minutes(25), start)
    expect(elapsedMs(timer, at(90))).toBe(minutes(25))
    expect(isOver(timer, at(90))).toBe(true)
  })

  it('does not run while paused', () => {
    const paused = pauseTimer(startTimer(minutes(25), start), at(5))
    expect(isPaused(paused)).toBe(true)
    expect(remainingMs(paused, at(60))).toBe(minutes(20))

    const resumed = resumeTimer(paused, at(60))
    expect(isPaused(resumed)).toBe(false)
    expect(remainingMs(resumed, at(70))).toBe(minutes(10))
  })

  it('ignores a second pause and a pause after the end', () => {
    const paused = pauseTimer(startTimer(minutes(25), start), at(5))
    expect(pauseTimer(paused, at(6))).toBe(paused)

    const over = startTimer(minutes(25), start)
    expect(pauseTimer(over, at(30))).toBe(over)
  })

  it('does not go negative when the clock moves back', () => {
    expect(elapsedMs(startTimer(minutes(25), start), at(-3))).toBe(0)
  })
})

describe('ending a timer', () => {
  it('uses the current time when it is ended early', () => {
    const result = endTimer(startTimer(minutes(25), start), at(12))
    expect(result.endedAt).toBe(at(12))
    expect(focusedMs(result)).toBe(minutes(12))
  })

  it('uses the moment the time ran out when nobody noticed it', () => {
    let timer = pauseTimer(startTimer(minutes(25), start), at(5))
    timer = resumeTimer(timer, at(15))
    const result = endTimer(timer, at(300))
    expect(result.endedAt).toBe(at(35))
    expect(focusedMs(result)).toBe(minutes(25))
  })

  it('leaves out a pause that never ended', () => {
    const result = endTimer(pauseTimer(startTimer(minutes(25), start), at(8)), at(40))
    expect(result.endedAt).toBe(at(8))
    expect(result.pauses).toEqual([])
  })

  it('lists the stretches between pauses', () => {
    let timer = pauseTimer(startTimer(minutes(25), start), at(5))
    timer = resumeTimer(timer, at(7))
    expect(focusIntervals(endTimer(timer, at(20)))).toEqual([
      { from: at(0), to: at(5) },
      { from: at(7), to: at(20) },
    ])
  })
})
