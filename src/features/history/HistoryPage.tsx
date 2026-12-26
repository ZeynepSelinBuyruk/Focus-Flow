import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db, type Session } from '../../data/db'
import { startOfDay } from '../../insights/days'
import { focusedMs } from '../../timer/timer'
import { duration, longDate, plural, timeOfDay } from '../../ui/format'
import { SessionStrip } from '../../ui/SessionStrip'
import { EditSession } from './EditSession'

const PAGE = 30

async function loadPage(limit: number) {
  const [sessions, total, subjects] = await Promise.all([
    db.sessions.orderBy('startedAt').reverse().limit(limit).toArray(),
    db.sessions.count(),
    db.subjects.toArray(),
  ])
  return {
    total,
    days: Map.groupBy(sessions, (session) => startOfDay(session.startedAt)),
    subjects: new Map(subjects.map((subject) => [subject.id, subject.name])),
  }
}

export function HistoryPage() {
  const [limit, setLimit] = useState(PAGE)
  const [editing, setEditing] = useState<Session>()
  const page = useLiveQuery(() => loadPage(limit), [limit])
  if (!page) return null

  return (
    <div className="stack">
      <h1>History</h1>
      {page.total === 0 && (
        <p className="card">
          Your finished sessions will be listed here. <a href="#/focus">Start the first one</a>
        </p>
      )}

      {[...page.days].map(([day, sessions]) => (
        <section key={day} className="stack-small">
          <h2>{longDate(day)}</h2>
          <ul className="card sessions">
            {sessions.map((session) => (
              <li key={session.id}>
                <button type="button" className="session-row" onClick={() => setEditing(session)}>
                  <span className="session-time">{timeOfDay(session.startedAt)}</span>
                  <span className="session-main">
                    <strong>{page.subjects.get(session.subjectId)}</strong>
                    <span className="hint">
                      {duration(focusedMs(session))}, {plural(session.distractions.length, 'distraction')}
                      {session.rating && `, rated ${session.rating}/5`}
                    </span>
                    <SessionStrip focusedMs={focusedMs(session)} distractions={session.distractions} />
                    {session.note && <span className="session-note">{session.note}</span>}
                  </span>
                  <span className="session-edit">Edit</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {page.total > limit && (
        <button type="button" className="button" onClick={() => setLimit(limit + PAGE)}>
          Show older sessions
        </button>
      )}

      {editing && (
        <EditSession
          key={editing.id}
          session={editing}
          subject={page.subjects.get(editing.subjectId) ?? ''}
          onClose={() => setEditing(undefined)}
        />
      )}
    </div>
  )
}
