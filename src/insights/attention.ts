import type { Session } from '../data/db'
import { focusedMs } from '../timer/timer'

const MINUTE = 60_000

const partsOfDay = [
  { name: 'Night', hours: '00–06', until: 6 },
  { name: 'Morning', hours: '06–12', until: 12 },
  { name: 'Afternoon', hours: '12–18', until: 18 },
  { name: 'Evening', hours: '18–24', until: 24 },
]

/** Fewer sessions than this say little, so the result is left out. */
export const MIN_SAMPLE = 3

export interface PartOfDay {
  name: string
  hours: string
  sessions: number
  /** Null when there are too few rated sessions. */
  rating: number | null
}

/** Average focus rating by the time of day a session started. */
export function ratingByPartOfDay(sessions: Session[]): PartOfDay[] {
  return partsOfDay.map(({ name, hours, until }) => {
    const ratings = sessions
      .filter((session) => {
        const hour = new Date(session.startedAt).getHours()
        return hour >= until - 6 && hour < until
      })
      .flatMap((session) => session.rating ?? [])
    const average = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
    return { name, hours, sessions: ratings.length, rating: ratings.length >= MIN_SAMPLE ? average : null }
  })
}

export interface DistractionBin {
  fromMinute: number
  toMinute: number
  /** Sessions that were still running in this part. */
  sessions: number
  perSession: number
}

/**
 * How often attention drifts in each five-minute part of a session. Few
 * sessions last long, so counting distractions alone would make late minutes
 * look calm. Each count is divided by the sessions that got that far.
 */
export function distractionsByMinute(sessions: Session[]): DistractionBin[] {
  const bins: DistractionBin[] = []
  for (let from = 0; ; from += 5) {
    const reached = sessions.filter((session) => focusedMs(session) > from * MINUTE)
    if (reached.length < MIN_SAMPLE) return bins

    const count = reached
      .flatMap((session) => session.distractions)
      .filter(({ atMs }) => atMs >= from * MINUTE && atMs < (from + 5) * MINUTE).length
    bins.push({ fromMinute: from, toMinute: from + 5, sessions: reached.length, perSession: count / reached.length })
  }
}
