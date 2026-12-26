import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createBackup, deleteEverything, parseBackup, restoreBackup } from './backup'
import {
  addDistraction, breakMinutes, discardReview, endBreak, endFocus, getCurrent, pauseFocus, resumeFocus, saveReview,
  setLastReason, startBreak, startFocus, undoDistraction,
} from './current'
import { db } from './db'
import { prepareSample, sampleSessions } from './sample'
import { findOrCreateSubject, recentSubjects, renameSubject } from './subjects'

const minutes = (n: number) => n * 60_000
const start = new Date(2026, 0, 5, 10).getTime()
const at = (n: number) => start + minutes(n)

async function recordSession(subject: string, from: number, length = minutes(25)) {
  await startFocus(subject, length, from)
  await endFocus(from + length)
  await saveReview({ rating: 4, note: '' })
}

beforeEach(deleteEverything)

describe('a session from start to finish', () => {
  it('is saved with its distractions, rating and note', async () => {
    await startFocus('Algorithms', minutes(25), start)
    await addDistraction(at(6))
    await setLastReason('phone')
    await pauseFocus(at(10))
    await resumeFocus(at(15))
    await addDistraction(at(20))
    expect(await endFocus(at(30))).toBe(true)
    await saveReview({ rating: 3, note: '  Graphs  ' })

    const [session] = await db.sessions.toArray()
    expect(session).toMatchObject({
      startedAt: start,
      endedAt: at(30),
      pauses: [{ from: at(10), to: at(15) }],
      // The second one is counted in focus time, without the pause.
      distractions: [{ atMs: minutes(6), reason: 'phone' }, { atMs: minutes(15), reason: null }],
      rating: 3,
      note: 'Graphs',
    })
    expect(await getCurrent()).toBeUndefined()
  })

  it('does not record distractions while paused, and can undo one', async () => {
    await startFocus('Algorithms', minutes(25), start)
    await addDistraction(at(1))
    await pauseFocus(at(2))
    await addDistraction(at(3))
    expect(await getCurrent()).toMatchObject({ distractions: [{ atMs: minutes(1) }] })
    await undoDistraction()
    expect(await getCurrent()).toMatchObject({ distractions: [] })
  })

  it('ends only once when two tabs notice the end', async () => {
    await startFocus('Algorithms', minutes(25), start)
    expect(await Promise.all([endFocus(at(25)), endFocus(at(25))])).toEqual([true, false])
  })

  it('does not replace a session that is already running', async () => {
    await startFocus('Algorithms', minutes(25), start)
    await startFocus('English', minutes(50), at(1))
    expect(await getCurrent()).toMatchObject({ timer: { plannedMs: minutes(25) } })
    expect(await db.subjects.count()).toBe(1)
  })

  it('can be thrown away', async () => {
    await startFocus('Algorithms', minutes(25), start)
    await endFocus(at(2))
    await discardReview()
    expect(await db.sessions.count()).toBe(0)
    expect(await getCurrent()).toBeUndefined()
  })
})

describe('breaks', () => {
  it('are longer after a long session', () => {
    expect(breakMinutes({ startedAt: start, endedAt: at(25), pauses: [] })).toBe(5)
    expect(breakMinutes({ startedAt: start, endedAt: at(50), pauses: [] })).toBe(10)
  })

  it('can be cut short by a new session', async () => {
    await startBreak(5, start)
    await startFocus('Algorithms', minutes(25), at(1))
    expect(await endBreak()).toBe(false)
    expect(await getCurrent()).toMatchObject({ stage: 'focus' })
  })
})

describe('subjects', () => {
  it('are matched without regard to case and spaces', async () => {
    const first = await findOrCreateSubject('Linear algebra')
    expect(await findOrCreateSubject(' linear ALGEBRA ')).toEqual(first)
  })

  it('cannot take the name of another subject', async () => {
    const algorithms = await findOrCreateSubject('Algorithms')
    await findOrCreateSubject('English')
    expect(await renameSubject(algorithms.id, 'english')).toBe(false)
    expect(await renameSubject(algorithms.id, 'algorithms')).toBe(true)
  })

  it('are listed by when they were last used', async () => {
    await recordSession('Algorithms', at(0))
    await recordSession('English', at(60))
    await recordSession('Algorithms', at(120))
    expect((await recentSubjects(5)).map((subject) => subject.name)).toEqual(['Algorithms', 'English'])
    expect((await recentSubjects(1)).map((subject) => subject.name)).toEqual(['Algorithms'])
  })
})

describe('backup', () => {
  it('brings back exactly what was exported', async () => {
    await recordSession('Algorithms', at(0))
    await recordSession('English', at(60))
    const before = { subjects: await db.subjects.toArray(), sessions: await db.sessions.toArray() }
    const file = await createBackup(new Date(start))

    await deleteEverything()
    expect(await restoreBackup(file)).toBe(2)
    expect({ subjects: await db.subjects.toArray(), sessions: await db.sessions.toArray() }).toEqual(before)
  })

  it('does not create duplicates when it is restored twice', async () => {
    await recordSession('Algorithms', at(0))
    const file = await createBackup(new Date(start))
    await restoreBackup(file)
    expect(await db.sessions.count()).toBe(1)
    expect(await db.subjects.count()).toBe(1)
  })

  it('joins subjects that have the same name on both devices', async () => {
    await recordSession('Algorithms', at(0))
    const file = await createBackup(new Date(start))
    await deleteEverything()

    const here = await findOrCreateSubject('algorithms')
    await restoreBackup(file)
    expect(await db.subjects.count()).toBe(1)
    expect((await db.sessions.toArray())[0]?.subjectId).toBe(here.id)
  })

  it('refuses files that are not a valid backup', async () => {
    await recordSession('Algorithms', at(0))
    const backup = JSON.parse(await createBackup(new Date(start)))
    const changed = (change: object) => JSON.stringify({ ...backup, sessions: [{ ...backup.sessions[0], ...change }] })

    expect(() => parseBackup('hello')).toThrow('not a Focus-Flow backup')
    expect(() => parseBackup('{}')).toThrow('not a Focus-Flow backup')
    expect(() => parseBackup(JSON.stringify({ ...backup, version: 2 }))).toThrow('newer version')
    expect(() => parseBackup(changed({ endedAt: start - 1 }))).toThrow('damaged')
    expect(() => parseBackup(changed({ rating: 9 }))).toThrow('damaged')
    expect(() => parseBackup(changed({ subjectId: 'unknown' }))).toThrow('damaged')
    expect(() => parseBackup(changed({ pauses: [{ from: start, to: null }] }))).toThrow('damaged')
  })
})

describe('sample data', () => {
  it('is always the same and never in the future', () => {
    const sample = sampleSessions(start)
    expect(sample).toEqual(sampleSessions(start))
    expect(sample.length).toBeGreaterThan(100)
    expect(sample.every((session) => session.endedAt < start)).toBe(true)
  })

  it('is refreshed when it is old, but not during a session', async () => {
    await prepareSample(start)
    const first = await db.sessions.count()
    await prepareSample(start)
    expect(await db.sessions.count()).toBe(first)

    const later = start + 7 * 24 * minutes(60)
    await startFocus('Algorithms', minutes(25), later)
    await prepareSample(later)
    expect((await db.sessions.orderBy('startedAt').last())!.startedAt).toBeLessThan(start)

    await endFocus(later)
    await discardReview()
    await prepareSample(later)
    expect((await db.sessions.orderBy('startedAt').last())!.startedAt).toBeGreaterThan(start)
  })
})
