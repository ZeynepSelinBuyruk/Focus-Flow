import { addDays, startOfDay } from '../insights/days'
import { getCurrent } from './current'
import { db, distractionReasons, type Distraction, type Session, type Subject } from './db'

const MINUTE = 60_000
const DAYS = 84

const subjects: Subject[] = [
  { id: 'algorithms', name: 'Algorithms' },
  { id: 'linear-algebra', name: 'Linear algebra' },
  { id: 'operating-systems', name: 'Operating systems' },
  { id: 'english', name: 'English' },
]

/** Start hour, planned minutes and how easily attention drifts (1 is average). */
const slots = [
  { hour: 9, minutes: 50, drift: 0.6, chance: 0.75 },
  { hour: 11, minutes: 25, drift: 0.7, chance: 0.5 },
  { hour: 14, minutes: 50, drift: 1.7, chance: 0.45 },
  { hour: 16, minutes: 25, drift: 1.4, chance: 0.4 },
  { hour: 20, minutes: 50, drift: 1, chance: 0.55 },
]

const notes = ['Finished the exercise set.', 'Went back over last week.', 'Slow start, better at the end.']

/** Small seeded generator (mulberry32), so the sample looks the same every time. */
function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Twelve weeks of made-up sessions that end yesterday. */
export function sampleSessions(now: number): Session[] {
  const random = seededRandom(7)
  const today = startOfDay(now)
  const sessions: Session[] = []

  for (let day = DAYS; day >= 1; day--) {
    const date = addDays(today, -day)
    const weekend = [0, 6].includes(new Date(date).getDay())

    slots.forEach((slot, index) => {
      // The first slot of yesterday is always there: it tells how old the sample is.
      const always = day === 1 && index === 0
      if (random() > slot.chance * (weekend ? 0.45 : 1) && !always) return

      const startedAt = new Date(date).setHours(slot.hour, Math.floor(random() * 40))
      const plannedMs = slot.minutes * MINUTE
      const length = random() < 0.15 ? Math.round(plannedMs * (0.5 + random() * 0.4)) : plannedMs

      // Attention drifts more often the longer the session lasts.
      const distractions: Distraction[] = []
      for (let minute = 3; minute * MINUTE < length; minute++) {
        if (random() < 0.0017 * minute * slot.drift) {
          const reason = random() < 0.2 ? null : distractionReasons[Math.floor(random() ** 1.6 * 4)]
          distractions.push({ atMs: minute * MINUTE, reason: reason ?? null })
        }
      }

      const rating = Math.round(5.6 - distractions.length * 0.5 - slot.drift * 1.2 + random() * 0.8)
      sessions.push({
        id: `sample-${day}-${index}`,
        subjectId: subjects[Math.floor(random() ** 1.4 * subjects.length)]!.id,
        startedAt,
        plannedMs,
        endedAt: startedAt + length,
        pauses: [],
        distractions,
        rating: random() < 0.1 ? null : Math.min(Math.max(rating, 1), 5),
        note: random() < 0.12 ? notes[Math.floor(random() * notes.length)]! : '',
      })
    })
  }
  return sessions
}

/** Fills the demo database, and refreshes it once the sample is no longer up to date. */
export function prepareSample(now: number): Promise<void> {
  return db.transaction('rw', db.subjects, db.sessions, db.current, async () => {
    if (await getCurrent()) return
    const newest = await db.sessions.orderBy('startedAt').last()
    if (newest && newest.startedAt >= addDays(startOfDay(now), -1)) return

    await Promise.all([db.subjects.clear(), db.sessions.clear()])
    await db.subjects.bulkAdd(subjects)
    await db.sessions.bulkAdd(sampleSessions(now))
  })
}
