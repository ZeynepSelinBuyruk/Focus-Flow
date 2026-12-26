import { db, type Subject } from './db'

const normalize = (name: string) => name.trim().toLocaleLowerCase()

export function listSubjects(): Promise<Subject[]> {
  return db.subjects.toArray().then((subjects) => subjects.sort((a, b) => a.name.localeCompare(b.name)))
}

async function findByName(name: string): Promise<Subject | undefined> {
  return (await db.subjects.toArray()).find((subject) => normalize(subject.name) === normalize(name))
}

/** Returns the subject with this name and creates it if it is new. */
export async function findOrCreateSubject(name: string): Promise<Subject> {
  const existing = await findByName(name)
  if (existing) return existing

  const subject = { id: crypto.randomUUID(), name: name.trim() }
  await db.subjects.add(subject)
  return subject
}

/** Returns false if another subject already has this name. */
export function renameSubject(id: string, name: string): Promise<boolean> {
  return db.transaction('rw', db.subjects, async () => {
    const existing = await findByName(name)
    if (existing && existing.id !== id) return false
    await db.subjects.update(id, { name: name.trim() })
    return true
  })
}

/** The subjects of the latest sessions, newest first. */
export async function recentSubjects(limit: number): Promise<Subject[]> {
  const ids = new Set<string>()
  await db.sessions
    .orderBy('startedAt')
    .reverse()
    .until(() => ids.size >= limit)
    .each((session) => ids.add(session.subjectId))
  const subjects = await db.subjects.bulkGet([...ids])
  return subjects.filter((subject) => subject !== undefined)
}
