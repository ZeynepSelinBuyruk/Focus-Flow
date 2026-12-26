import type { Session } from '../data/db'
import { focusIntervals } from '../timer/timer'
import { addDays, startOfDay, weekday } from './days'

interface Slice {
  subjectId: string
  /** Falls in one clock hour from here on. */
  from: number
  ms: number
}

/**
 * Cuts sessions at every full hour. A session that runs past midnight then
 * counts for both days, and each hour gets only the time that was spent in it.
 */
export function sliceByHour(sessions: Session[]): Slice[] {
  const slices: Slice[] = []
  for (const session of sessions) {
    for (const interval of focusIntervals(session)) {
      let from = interval.from
      while (from < interval.to) {
        const to = Math.min(new Date(from).setMinutes(60, 0, 0), interval.to)
        slices.push({ subjectId: session.subjectId, from, ms: to - from })
        from = to
      }
    }
  }
  return slices
}

const sum = (slices: Slice[]) => slices.reduce((total, slice) => total + slice.ms, 0)

/** Focus time from `from` up to, but not including, `to`. */
export function focusBetween(sessions: Session[], from: number, to: number): number {
  return sum(sliceByHour(sessions).filter((slice) => slice.from >= from && slice.from < to))
}

export interface Period {
  from: number
  ms: number
}

/** Focus time in `count` periods of `days` days each. The first one starts at `from`. */
export function focusPerPeriod(sessions: Session[], from: number, days: number, count: number): Period[] {
  const slices = sliceByHour(sessions)
  return Array.from({ length: count }, (_, index) => {
    const start = addDays(startOfDay(from), index * days)
    const end = addDays(start, days)
    return { from: start, ms: sum(slices.filter((slice) => slice.from >= start && slice.from < end)) }
  })
}

/** Focus time per subject, longest first. */
export function focusPerSubject(sessions: Session[], from: number): { subjectId: string; ms: number }[] {
  const totals = new Map<string, number>()
  for (const slice of sliceByHour(sessions)) {
    if (slice.from >= from) totals.set(slice.subjectId, (totals.get(slice.subjectId) ?? 0) + slice.ms)
  }
  return [...totals].map(([subjectId, ms]) => ({ subjectId, ms })).sort((a, b) => b.ms - a.ms)
}

/** Focus time as `[weekday][hour]`, with Monday first. */
export function focusPerHour(sessions: Session[], from: number): number[][] {
  const week = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0))
  for (const slice of sliceByHour(sessions)) {
    if (slice.from >= from) week[weekday(slice.from)]![new Date(slice.from).getHours()]! += slice.ms
  }
  return week
}
