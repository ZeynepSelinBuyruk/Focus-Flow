import { useEffect } from 'react'
import { addDistraction, endFocus, pauseFocus, resumeFocus, setLastReason, undoDistraction } from '../../data/current'
import { distractionReasons, type Current } from '../../data/db'
import { elapsedMs, isOver, isPaused } from '../../timer/timer'
import { clock, plural } from '../../ui/format'
import { useNow } from '../../ui/useNow'
import { alertUser } from './alerts'
import { Dial } from './Dial'
import { useWakeLock } from './useWakeLock'

interface Props {
  focus: Extract<Current, { stage: 'focus' }>
  subject: string
}

export function FocusTimer({ focus, subject }: Props) {
  const { timer, distractions } = focus
  const now = useNow()
  const paused = isPaused(timer)
  const over = isOver(timer, now)
  const elapsed = elapsedMs(timer, now)
  const last = distractions.at(-1)

  useWakeLock(!paused)

  useEffect(() => {
    if (!over) return
    void endFocus(Date.now()).then((ended) => {
      if (ended) alertUser(`${subject}: session finished`)
    })
  }, [over, subject])

  useEffect(() => {
    document.title = `${paused ? 'Paused' : clock(timer.plannedMs - elapsed)} · ${subject}`
    return () => {
      document.title = 'Focus-Flow'
    }
  }, [paused, timer.plannedMs, elapsed, subject])

  return (
    <section className="session" aria-label="Focus session">
      <h1>{subject}</h1>
      <Dial plannedMs={timer.plannedMs} elapsedMs={elapsed} distractions={distractions}>
        <span className="hint">{paused ? 'Paused' : plural(distractions.length, 'distraction')}</span>
      </Dial>

      <button
        type="button"
        className="button primary large"
        disabled={paused}
        onClick={() => void addDistraction(Date.now())}
      >
        I got distracted
      </button>

      <div className="reasons">
        {last ? (
          <>
            <p className="hint">
              What was it?{' '}
              <button type="button" className="link" onClick={() => void undoDistraction()}>
                Undo
              </button>
            </p>
            <div className="chips" role="group" aria-label="Reason for the last distraction">
              {distractionReasons.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  className="chip"
                  aria-pressed={last.reason === reason}
                  onClick={() => void setLastReason(reason)}
                >
                  {reason}
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="hint">Tap when your mind wanders. The timer keeps going.</p>
        )}
      </div>

      <div className="row">
        <button
          type="button"
          className="button"
          onClick={() => void (paused ? resumeFocus(Date.now()) : pauseFocus(Date.now()))}
        >
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button type="button" className="button quiet" onClick={() => void endFocus(Date.now())}>
          End early
        </button>
      </div>
    </section>
  )
}
