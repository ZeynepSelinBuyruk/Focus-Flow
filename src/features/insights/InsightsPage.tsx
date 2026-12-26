import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ReactNode } from 'react'
import { db } from '../../data/db'
import { distractionsByMinute, MIN_SAMPLE, ratingByPartOfDay } from '../../insights/attention'
import { addDays, startOfDay, startOfWeek } from '../../insights/days'
import { focusBetween, focusPerHour, focusPerPeriod, focusPerSubject } from '../../insights/focus-time'
import { suggestLength, type Suggestion } from '../../insights/suggestion'
import { duration, plural, shortDate, weekdayName } from '../../ui/format'
import { ColumnChart } from './ColumnChart'
import { Heatmap } from './Heatmap'
import { countTicks, hourTicks } from './ticks'

const HOUR = 3_600_000

const ranges = [
  { name: '7 days', days: 7 },
  { name: '30 days', days: 30 },
  { name: '12 weeks', days: 84 },
]
type Range = (typeof ranges)[number]

/** The first day of a range that ends today. Twelve weeks are whole weeks, with this one as the last. */
function rangeStart(range: Range, now: number): number {
  return range.days === 84 ? addDays(startOfWeek(now), -77) : addDays(startOfDay(now), 1 - range.days)
}

function suggestionText(suggestion: Suggestion): { value: string; text: string } {
  switch (suggestion.kind) {
    case 'not-enough':
      return {
        value: `${plural(suggestion.missing, 'session')} to go`,
        text: 'After that, Focus-Flow can suggest a length that suits you.',
      }
    case 'drifts':
      return {
        value: `${suggestion.minutes} min`,
        text: `In half of your sessions, your attention first drifts within ${Math.round(suggestion.driftsAfter)} minutes. The suggestion stays between 10 and 60 minutes.`,
      }
    case 'steady':
      return {
        value: `${suggestion.minutes} min`,
        text: 'Most of your sessions end before your attention drifts, so you can try longer ones.',
      }
  }
}

function Panel(props: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="card panel">
      <div>
        <h2>{props.title}</h2>
        {props.note && <p className="hint">{props.note}</p>}
      </div>
      {props.children}
    </section>
  )
}

export function InsightsPage() {
  const [range, setRange] = useState(ranges[1]!)
  const [now] = useState(Date.now)
  const data = useLiveQuery(async () => ({
    // One day more, for sessions that began before midnight.
    sessions: await db.sessions.where('startedAt').aboveOrEqual(addDays(rangeStart(ranges[2]!, now), -1)).toArray(),
    subjects: new Map((await db.subjects.toArray()).map((subject) => [subject.id, subject.name])),
  }))
  if (!data) return null

  const { sessions, subjects } = data
  if (sessions.length === 0) {
    return (
      <div className="stack">
        <h1>Insights</h1>
        <div className="card stack-small">
          <p>After your first sessions, this page shows when you focus best and for how long.</p>
          <p>
            <a href="#/focus">Start a session</a> or <a href="?demo#/insights">look around with sample data</a>.
          </p>
        </div>
      </div>
    )
  }

  const from = rangeStart(range, now)
  const inRange = sessions.filter((session) => session.startedAt >= from)
  const total = focusBetween(sessions, from, addDays(startOfDay(now), 1))
  const distractions = inRange.reduce((sum, session) => sum + session.distractions.length, 0)

  const weekly = range.days === 84
  const periods = weekly ? focusPerPeriod(sessions, from, 7, 12) : focusPerPeriod(sessions, from, 1, range.days)
  const perSubject = focusPerSubject(sessions, from)
  const parts = ratingByPartOfDay(inRange).filter((part) => part.sessions > 0)
  const bins = distractionsByMinute(inRange)
  const suggestion = suggestionText(suggestLength(sessions))

  return (
    <div className="stack">
      <h1>Insights</h1>

      <section className="card suggestion">
        <h2>Your session length</h2>
        <strong>{suggestion.value}</strong>
        <p className="muted">{suggestion.text}</p>
        <p className="hint">Based on the last 12 weeks.</p>
      </section>

      <fieldset>
        <legend className="visually-hidden">Period</legend>
        <div className="segments">
          {ranges.map((option) => (
            <label key={option.name}>
              <input type="radio" name="range" checked={option === range} onChange={() => setRange(option)} />
              <span>{option.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <dl className="card figures">
        <div>
          <dt>Focus time</dt>
          <dd>{duration(total)}</dd>
        </div>
        <div>
          <dt>Sessions</dt>
          <dd>{inRange.length}</dd>
        </div>
        <div>
          <dt>Distractions per hour</dt>
          <dd>{total > 0 ? (distractions / (total / HOUR)).toFixed(1) : '0'}</dd>
        </div>
      </dl>

      {inRange.length === 0 ? (
        <p className="card">No sessions in this period.</p>
      ) : (
        <div className="panels">
          <Panel title={weekly ? 'Focus time per week' : 'Focus time per day'}>
            <ColumnChart
              title={weekly ? 'Focus time per week' : 'Focus time per day'}
              heading={[weekly ? 'Week of' : 'Day', 'Focus time']}
              columns={periods.map((period) => ({
                label: range.days === 7 ? weekdayName(period.from) : shortDate(period.from),
                value: period.ms,
              }))}
              ticks={hourTicks(Math.max(...periods.map((period) => period.ms)))}
              format={duration}
              formatTick={(ms) => `${ms / HOUR} h`}
              labelEvery={range.days === 30 ? 7 : weekly ? 3 : 1}
            />
          </Panel>

          <Panel title="Subjects">
            <ul className="bars">
              {perSubject.map(({ subjectId, ms }) => (
                <li key={subjectId}>
                  <span>{subjects.get(subjectId)}</span>
                  <span className="muted">{duration(ms)}</span>
                  <i style={{ width: `${(ms / perSubject[0]!.ms) * 100}%` }} />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="When you study" note="Focus time by weekday and hour">
            <Heatmap week={focusPerHour(sessions, from)} />
          </Panel>

          <Panel title="When you focus best" note="Your average rating, by the time a session started">
            <ColumnChart
              title="Average rating by time of day"
              heading={['Time of day', 'Average rating']}
              columns={parts.map((part) => ({
                label: part.name,
                value: part.rating,
                detail: `${part.hours}, ${plural(part.sessions, 'rated session')}`,
              }))}
              ticks={[0, 1, 2, 3, 4, 5]}
              format={(rating) => rating.toFixed(1)}
              formatTick={String}
            />
          </Panel>

          <Panel
            title="When your attention drifts"
            note="Distractions per session in each five minutes. Only sessions that lasted that long count."
          >
            {bins.length > 0 ? (
              <ColumnChart
                title="Distractions by minute of the session"
                heading={['Minute', 'Distractions per session']}
                columns={bins.map((bin) => ({
                  label: `${bin.fromMinute}–${bin.toMinute}`,
                  value: bin.perSession,
                  detail: plural(bin.sessions, 'session'),
                }))}
                ticks={countTicks(Math.max(...bins.map((bin) => bin.perSession)))}
                format={(value) => value.toFixed(2)}
                formatTick={(value) => String(Number(value.toFixed(2)))}
                labelEvery={bins.length > 6 ? 2 : 1}
              />
            ) : (
              <p className="muted">This needs at least {MIN_SAMPLE} sessions in the period.</p>
            )}
          </Panel>
        </div>
      )}
    </div>
  )
}
