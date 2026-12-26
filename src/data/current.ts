import { endTimer, elapsedMs, focusedMs, isOver, isPaused, pauseTimer, resumeTimer, startTimer } from '../timer/timer'
import { CURRENT, db, type Current, type DistractionReason } from './db'
import { findOrCreateSubject } from './subjects'

type Focus = Extract<Current, { stage: 'focus' }>

export function getCurrent(): Promise<Current | undefined> {
  return db.current.get(CURRENT)
}

export function startFocus(subjectName: string, plannedMs: number, now: number): Promise<void> {
  return db.transaction('rw', db.current, db.subjects, async () => {
    const current = await getCurrent()
    // Another tab may have started a session already.
    if (current && current.stage !== 'break') return

    const subject = await findOrCreateSubject(subjectName)
    await db.current.put(
      { stage: 'focus', subjectId: subject.id, timer: startTimer(plannedMs, now), distractions: [] },
      CURRENT,
    )
  })
}

function changeFocus(change: (focus: Focus) => Focus): Promise<void> {
  return db.transaction('rw', db.current, async () => {
    const current = await getCurrent()
    if (current?.stage === 'focus') await db.current.put(change(current), CURRENT)
  })
}

export function pauseFocus(now: number): Promise<void> {
  return changeFocus((focus) => ({ ...focus, timer: pauseTimer(focus.timer, now) }))
}

export function resumeFocus(now: number): Promise<void> {
  return changeFocus((focus) => ({ ...focus, timer: resumeTimer(focus.timer, now) }))
}

export function addDistraction(now: number): Promise<void> {
  return changeFocus((focus) =>
    isPaused(focus.timer) || isOver(focus.timer, now)
      ? focus
      : { ...focus, distractions: [...focus.distractions, { atMs: elapsedMs(focus.timer, now), reason: null }] },
  )
}

export function setLastReason(reason: DistractionReason): Promise<void> {
  return changeFocus((focus) => ({
    ...focus,
    distractions: focus.distractions.map((distraction, index) =>
      index === focus.distractions.length - 1 ? { ...distraction, reason } : distraction,
    ),
  }))
}

export function undoDistraction(): Promise<void> {
  return changeFocus((focus) => ({ ...focus, distractions: focus.distractions.slice(0, -1) }))
}

/** Returns true only to the tab that ended the session, so only one of them plays a sound. */
export function endFocus(now: number): Promise<boolean> {
  return db.transaction('rw', db.current, async () => {
    const current = await getCurrent()
    if (current?.stage !== 'focus') return false

    const { subjectId, timer, distractions } = current
    await db.current.put({ stage: 'review', subjectId, result: endTimer(timer, now), distractions }, CURRENT)
    return true
  })
}

export function saveReview(review: { rating: number | null; note: string }): Promise<void> {
  return db.transaction('rw', db.current, db.sessions, async () => {
    const current = await getCurrent()
    if (current?.stage !== 'review') return

    await db.sessions.add({
      id: crypto.randomUUID(),
      subjectId: current.subjectId,
      ...current.result,
      distractions: current.distractions,
      rating: review.rating,
      note: review.note.trim(),
    })
    await db.current.delete(CURRENT)
  })
}

export function discardReview(): Promise<void> {
  return db.transaction('rw', db.current, async () => {
    if ((await getCurrent())?.stage === 'review') await db.current.delete(CURRENT)
  })
}

const MINUTE = 60_000

/** A longer break after a longer session. */
export function breakMinutes(result: Parameters<typeof focusedMs>[0]): number {
  return focusedMs(result) >= 40 * MINUTE ? 10 : 5
}

export function startBreak(minutes: number, now: number): Promise<void> {
  return db.transaction('rw', db.current, async () => {
    if (await getCurrent()) return
    await db.current.put({ stage: 'break', timer: startTimer(minutes * MINUTE, now) }, CURRENT)
  })
}

/** Returns true only to the tab that ended the break. */
export function endBreak(): Promise<boolean> {
  return db.transaction('rw', db.current, async () => {
    if ((await getCurrent())?.stage !== 'break') return false
    await db.current.delete(CURRENT)
    return true
  })
}
