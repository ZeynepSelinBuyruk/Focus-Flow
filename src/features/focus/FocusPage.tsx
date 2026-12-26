import { useLiveQuery } from 'dexie-react-hooks'
import { getCurrent } from '../../data/current'
import { db } from '../../data/db'
import { BreakTimer } from './BreakTimer'
import { FocusTimer } from './FocusTimer'
import { ReviewForm } from './ReviewForm'
import { StartForm } from './StartForm'

export function FocusPage() {
  const state = useLiveQuery(async () => {
    const current = await getCurrent()
    const subject = current && current.stage !== 'break' ? await db.subjects.get(current.subjectId) : undefined
    return { current, subject: subject?.name ?? '' }
  })
  if (!state) return null

  const { current, subject } = state
  switch (current?.stage) {
    case 'focus':
      return <FocusTimer focus={current} subject={subject} />
    case 'review':
      return <ReviewForm review={current} subject={subject} />
    case 'break':
      return <BreakTimer timer={current.timer} />
    default:
      return <StartForm />
  }
}
