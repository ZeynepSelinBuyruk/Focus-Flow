import { db, distractionReasons, type Distraction, type Session, type Subject } from './db'

interface Backup {
  app: 'focus-flow'
  version: 1
  exportedAt: string
  subjects: Subject[]
  sessions: Session[]
}

/** The message is shown to the user. */
export class BackupError extends Error {}

export async function createBackup(now: Date): Promise<string> {
  const backup: Backup = {
    app: 'focus-flow',
    version: 1,
    exportedAt: now.toISOString(),
    subjects: await db.subjects.toArray(),
    sessions: await db.sessions.orderBy('startedAt').toArray(),
  }
  return JSON.stringify(backup, null, 2)
}

type Json = Record<string, unknown>

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null
const isText = (value: unknown): value is string => typeof value === 'string'
const isId = (value: unknown): value is string => isText(value) && value !== ''
const isTime = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0

function isSubject(value: unknown): value is Subject {
  return isObject(value) && isId(value.id) && isText(value.name) && value.name.trim() !== ''
}

function isDistraction(value: unknown): value is Distraction {
  return (
    isObject(value) &&
    isTime(value.atMs) &&
    (value.reason === null || distractionReasons.some((reason) => reason === value.reason))
  )
}

/** Pauses have to be in order and inside the session. */
function arePauses(value: unknown, startedAt: number, endedAt: number): boolean {
  if (!Array.isArray(value)) return false
  let last = startedAt
  for (const pause of value) {
    if (!isObject(pause) || !isTime(pause.from) || !isTime(pause.to)) return false
    if (pause.from < last || pause.to < pause.from || pause.to > endedAt) return false
    last = pause.to
  }
  return true
}

function isSession(value: unknown): value is Session {
  return (
    isObject(value) &&
    isId(value.id) &&
    isId(value.subjectId) &&
    isTime(value.startedAt) &&
    isTime(value.endedAt) &&
    value.endedAt >= value.startedAt &&
    isTime(value.plannedMs) &&
    arePauses(value.pauses, value.startedAt, value.endedAt) &&
    Array.isArray(value.distractions) &&
    value.distractions.every(isDistraction) &&
    (value.rating === null || [1, 2, 3, 4, 5].some((rating) => rating === value.rating)) &&
    isText(value.note)
  )
}

export function parseBackup(text: string): Pick<Backup, 'subjects' | 'sessions'> {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new BackupError('This file is not a Focus-Flow backup.')
  }
  if (!isObject(data) || data.app !== 'focus-flow') throw new BackupError('This file is not a Focus-Flow backup.')
  if (data.version !== 1) throw new BackupError('This backup was made by a newer version of Focus-Flow.')

  const { subjects, sessions } = data
  if (!Array.isArray(subjects) || !subjects.every(isSubject) || !Array.isArray(sessions) || !sessions.every(isSession)) {
    throw new BackupError('This backup is damaged. Nothing was changed.')
  }
  const known = new Set(subjects.map((subject) => subject.id))
  if (!sessions.every((session) => known.has(session.subjectId))) {
    throw new BackupError('This backup is damaged. Nothing was changed.')
  }
  return { subjects, sessions }
}

/**
 * Adds a backup to what is already here. Sessions keep their id, so restoring
 * the same file twice does not create duplicates. A subject that exists under
 * the same name is reused.
 */
export async function restoreBackup(text: string): Promise<number> {
  const { subjects, sessions } = parseBackup(text)

  await db.transaction('rw', db.subjects, db.sessions, async () => {
    const existing = await db.subjects.toArray()
    const byName = new Map(existing.map((subject) => [subject.name.toLocaleLowerCase(), subject.id]))
    const idFor = new Map<string, string>()

    for (const subject of subjects) {
      const name = subject.name.trim()
      const sameName = byName.get(name.toLocaleLowerCase())
      idFor.set(subject.id, sameName ?? subject.id)
      if (!sameName) {
        await db.subjects.put({ id: subject.id, name })
        byName.set(name.toLocaleLowerCase(), subject.id)
      }
    }
    await db.sessions.bulkPut(
      sessions.map((session) => ({ ...session, subjectId: idFor.get(session.subjectId) ?? session.subjectId })),
    )
  })
  return sessions.length
}

export function deleteEverything(): Promise<void> {
  return db.transaction('rw', db.subjects, db.sessions, db.current, async () => {
    await Promise.all([db.subjects.clear(), db.sessions.clear(), db.current.clear()])
  })
}
