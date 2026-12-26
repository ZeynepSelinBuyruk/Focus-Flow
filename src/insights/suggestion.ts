import type { Session } from '../data/db'
import { focusedMs } from '../timer/timer'

const MINUTE = 60_000

export const SESSIONS_NEEDED = 8
const SHORTEST = 10
const LONGEST = 60

export type Suggestion =
  | { kind: 'not-enough'; missing: number }
  /** In half of the sessions, attention first drifts after `driftsAfter` minutes. */
  | { kind: 'drifts'; minutes: number; driftsAfter: number }
  /** Most sessions end before attention drifts, so there is room for longer ones. */
  | { kind: 'steady'; minutes: number }

const clampToFive = (minutes: number) => Math.min(Math.max(Math.floor(minutes / 5) * 5, SHORTEST), LONGEST)

/**
 * The minute by which attention has drifted in half of the sessions, or null
 * if that point is never reached.
 *
 * A 25-minute session without distractions does not say when attention would
 * have drifted, only that it took longer than 25 minutes. Leaving such
 * sessions out would make the result too low. The Kaplan-Meier estimate counts
 * them for as long as they lasted: at every first distraction, the share that
 * is still focused shrinks by the part of the running sessions it happened in.
 */
export function medianFocusMinutes(sessions: Session[]): number | null {
  const spans = sessions
    .map((session) => {
      const first = session.distractions.length > 0 ? Math.min(...session.distractions.map(({ atMs }) => atMs)) : null
      return { ms: first ?? focusedMs(session), drifted: first !== null }
    })
    .sort((a, b) => a.ms - b.ms || Number(b.drifted) - Number(a.drifted))

  let focused = 1
  for (const [index, span] of spans.entries()) {
    if (!span.drifted) continue
    focused *= 1 - 1 / (spans.length - index)
    // Rounding errors can leave exactly one half slightly above it.
    if (focused <= 0.5 + 1e-9) return span.ms / MINUTE
  }
  return null
}

export function suggestLength(sessions: Session[]): Suggestion {
  if (sessions.length < SESSIONS_NEEDED) return { kind: 'not-enough', missing: SESSIONS_NEEDED - sessions.length }

  const driftsAfter = medianFocusMinutes(sessions)
  if (driftsAfter !== null) return { kind: 'drifts', minutes: clampToFive(driftsAfter), driftsAfter }

  const planned = sessions.map((session) => session.plannedMs / MINUTE).sort((a, b) => a - b)
  return { kind: 'steady', minutes: clampToFive(planned[Math.floor(planned.length / 2)]! + 5) }
}
