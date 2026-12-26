import { describe, expect, it } from 'vitest'
import type { Session } from '../data/db'
import { distractionsByMinute, ratingByPartOfDay } from './attention'
import { startOfWeek } from './days'
import { focusBetween, focusPerHour, focusPerPeriod, focusPerSubject } from './focus-time'
import { medianFocusMinutes, suggestLength } from './suggestion'

const minutes = (n: number) => n * 60_000

/** A session on Monday 5 January 2026, unless told otherwise. */
function session(options: {
  day?: number
  hour?: number
  minute?: number
  length?: number
  distractedAt?: number[]
  rating?: number | null
  subjectId?: string
}): Session {
  const { day = 5, hour = 10, minute = 0, length = 25, distractedAt = [], rating = null, subjectId = 'a' } = options
  const startedAt = new Date(2026, 0, day, hour, minute).getTime()
  return {
    id: crypto.randomUUID(),
    subjectId,
    startedAt,
    plannedMs: minutes(length),
    endedAt: startedAt + minutes(length),
    pauses: [],
    distractions: distractedAt.map((at) => ({ atMs: minutes(at), reason: null })),
    rating,
    note: '',
  }
}

const day = (n: number) => new Date(2026, 0, n).getTime()

describe('focus time', () => {
  const overMidnight = session({ hour: 23, minute: 40, length: 50 })

  it('splits a session that runs past midnight', () => {
    expect(focusPerPeriod([overMidnight], day(5), 1, 2)).toEqual([
      { from: day(5), ms: minutes(20) },
      { from: day(6), ms: minutes(30) },
    ])
    expect(focusBetween([overMidnight], day(6), day(7))).toBe(minutes(30))
  })

  it('puts each part in its own weekday and hour', () => {
    const week = focusPerHour([overMidnight], day(1))
    expect(week[0]![23]).toBe(minutes(20))
    expect(week[1]![0]).toBe(minutes(30))
  })

  it('leaves out pauses', () => {
    const paused = { ...session({ length: 60 }), pauses: [{ from: day(5) + minutes(610), to: day(5) + minutes(630) }] }
    expect(focusBetween([paused], day(5), day(6))).toBe(minutes(40))
  })

  it('adds up subjects, longest first', () => {
    const sessions = [session({}), session({ subjectId: 'b', length: 50 }), session({ day: 1, subjectId: 'a' })]
    expect(focusPerSubject(sessions, day(5))).toEqual([
      { subjectId: 'b', ms: minutes(50) },
      { subjectId: 'a', ms: minutes(25) },
    ])
  })

  it('starts the week on Monday', () => {
    expect(startOfWeek(new Date(2026, 0, 11, 15).getTime())).toBe(day(5))
    expect(startOfWeek(day(5))).toBe(day(5))
  })
})

describe('attention', () => {
  it('averages ratings by part of the day and skips small samples', () => {
    const parts = ratingByPartOfDay([
      session({ hour: 9, rating: 5 }), session({ hour: 10, rating: 4 }), session({ hour: 11, rating: 3 }),
      session({ hour: 11, rating: null }), session({ hour: 14, rating: 1 }),
    ])
    expect(parts.find((part) => part.name === 'Morning')).toMatchObject({ sessions: 3, rating: 4 })
    expect(parts.find((part) => part.name === 'Afternoon')).toMatchObject({ sessions: 1, rating: null })
  })

  it('compares distractions with the sessions that lasted that long', () => {
    const short = [1, 2, 3].map(() => session({ length: 10 }))
    const long = [1, 2, 3].map(() => session({ length: 15, distractedAt: [12] }))
    const bins = distractionsByMinute([...short, ...long])
    expect(bins.map((bin) => bin.sessions)).toEqual([6, 6, 3])
    expect(bins[2]).toMatchObject({ fromMinute: 10, perSession: 1 })
  })
})

describe('suggested length', () => {
  it('finds the minute by which half of the sessions had a distraction', () => {
    const sessions = [10, 20, 30, 40].map((at) => session({ length: 50, distractedAt: [at + 5, at] }))
    expect(medianFocusMinutes(sessions)).toBe(20)
  })

  it('counts sessions without distractions for as long as they lasted', () => {
    // Worked out by hand: 1 -> 4/5 at 10, the session of 15 minutes leaves,
    // -> 4/5 * 2/3 = 0.53 at 20, -> 0.53 * 1/2 = 0.27 at 30.
    const sessions = [
      session({ length: 50, distractedAt: [10] }),
      session({ length: 15 }),
      session({ length: 50, distractedAt: [20] }),
      session({ length: 50, distractedAt: [30] }),
      session({ length: 50 }),
    ]
    expect(medianFocusMinutes(sessions)).toBe(30)
  })

  it('is not given before there are enough sessions', () => {
    expect(suggestLength([session({}), session({})])).toEqual({ kind: 'not-enough', missing: 6 })
  })

  it('is rounded down to five minutes', () => {
    const sessions = Array.from({ length: 8 }, () => session({ length: 50, distractedAt: [33] }))
    expect(suggestLength(sessions)).toEqual({ kind: 'drifts', minutes: 30, driftsAfter: 33 })
  })

  it('stays between 10 and 60 minutes', () => {
    const early = Array.from({ length: 8 }, () => session({ distractedAt: [2] }))
    expect(suggestLength(early)).toMatchObject({ minutes: 10 })
    const long = Array.from({ length: 8 }, () => session({ length: 90 }))
    expect(suggestLength(long)).toEqual({ kind: 'steady', minutes: 60 })
  })

  it('goes a little longer when attention rarely drifts', () => {
    const sessions = Array.from({ length: 8 }, () => session({ length: 25 }))
    expect(suggestLength(sessions)).toEqual({ kind: 'steady', minutes: 30 })
  })
})
