import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { startFocus } from '../../data/current'
import { db } from '../../data/db'
import { recentSubjects } from '../../data/subjects'
import { addDays, startOfDay } from '../../insights/days'
import { focusBetween } from '../../insights/focus-time'
import { suggestLength } from '../../insights/suggestion'
import { duration, plural } from '../../ui/format'
import { prepareSound } from './alerts'

const MINUTE = 60_000
const CUSTOM = 'custom'
const DAYS_FOR_SUGGESTION = 84

function loadOverview() {
  const today = startOfDay(Date.now())
  return db.sessions
    .where('startedAt')
    .aboveOrEqual(addDays(today, -DAYS_FOR_SUGGESTION))
    .toArray()
    .then((sessions) => ({
      today: focusBetween(sessions, today, addDays(today, 1)),
      count: sessions.filter((session) => session.startedAt >= today).length,
      suggestion: suggestLength(sessions),
    }))
}

export function StartForm() {
  const recent = useLiveQuery(() => recentSubjects(4))
  const overview = useLiveQuery(loadOverview)
  const [typed, setTyped] = useState<string>()
  const [length, setLength] = useState('25')
  const [customMinutes, setCustomMinutes] = useState('40')

  if (!recent || !overview) return null

  const subject = typed ?? recent[0]?.name ?? ''
  const { suggestion } = overview
  const suggested = suggestion.kind === 'not-enough' ? undefined : suggestion.minutes
  const lengths = [...new Set([25, 50, ...(suggested ? [suggested] : [])])].sort((a, b) => a - b)

  return (
    <form
      className="start"
      onSubmit={(event) => {
        event.preventDefault()
        prepareSound()
        const minutes = Number(length === CUSTOM ? customMinutes : length)
        void startFocus(subject, minutes * MINUTE, Date.now())
      }}
    >
      <h1>Ready to focus?</h1>

      <div className="stack-small">
        <label className="field">
          Subject
          <input
            required
            pattern=".*\S.*"
            maxLength={60}
            autoComplete="off"
            placeholder="What are you working on?"
            value={subject}
            onChange={(event) => setTyped(event.target.value)}
          />
        </label>
        {recent.length > 1 && (
          <div className="chips" role="group" aria-label="Recent subjects">
            {recent.map(({ id, name }) => (
              <button key={id} type="button" className="chip" aria-pressed={name === subject} onClick={() => setTyped(name)}>
                {name}
              </button>
            ))}
          </div>
        )}
      </div>

      <fieldset>
        <legend>Length</legend>
        <div className="segments">
          {[...lengths.map(String), CUSTOM].map((option) => (
            <label key={option}>
              <input
                type="radio"
                name="length"
                checked={length === option}
                onChange={() => setLength(option)}
              />
              <span>
                {option === CUSTOM ? 'Custom' : `${option} min`}
                {option === String(suggested) && <small>suggested</small>}
              </span>
            </label>
          ))}
        </div>
        {length === CUSTOM && (
          <label className="field inline">
            Minutes
            <input
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={180}
              value={customMinutes}
              onChange={(event) => setCustomMinutes(event.target.value)}
            />
          </label>
        )}
      </fieldset>

      <button className="button primary large">Start</button>

      <p className="hint center">
        {overview.count > 0
          ? `Today: ${duration(overview.today)} in ${plural(overview.count, 'session')}`
          : 'No sessions yet today'}
      </p>
    </form>
  )
}
