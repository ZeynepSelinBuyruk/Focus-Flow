import Dexie, { type EntityTable, type Table } from 'dexie'
import type { Timer, TimerResult } from '../timer/timer'
import { isDemo } from './demo'

export const distractionReasons = ['phone', 'thought', 'noise', 'other'] as const
export type DistractionReason = (typeof distractionReasons)[number]

export interface Distraction {
  /** Focus time that had passed, without pauses. */
  atMs: number
  reason: DistractionReason | null
}

export interface Subject {
  id: string
  name: string
}

export interface Session extends TimerResult {
  id: string
  subjectId: string
  distractions: Distraction[]
  /** 1 (scattered) to 5 (fully focused), or null if it was not rated. */
  rating: number | null
  note: string
}

/**
 * What is happening right now. It lives in the database and not in the page,
 * so it survives a reload and every open tab shows the same thing.
 */
export type Current =
  | { stage: 'focus'; subjectId: string; timer: Timer; distractions: Distraction[] }
  | { stage: 'review'; subjectId: string; result: TimerResult; distractions: Distraction[] }
  | { stage: 'break'; timer: Timer }

/** The key of the only row in the `current` table. */
export const CURRENT = 'current'

class FocusFlowDatabase extends Dexie {
  subjects!: EntityTable<Subject, 'id'>
  sessions!: EntityTable<Session, 'id'>
  current!: Table<Current, string>

  constructor(name: string) {
    super(name)
    this.version(1).stores({
      subjects: 'id',
      sessions: 'id, startedAt, subjectId',
      current: '',
    })
  }
}

// Sample data has a database of its own, so it can never mix with real sessions.
export const db = new FocusFlowDatabase(isDemo ? 'focus-flow-demo' : 'focus-flow')
