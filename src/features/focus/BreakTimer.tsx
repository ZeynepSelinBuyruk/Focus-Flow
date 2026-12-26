import { useEffect } from 'react'
import { endBreak } from '../../data/current'
import { elapsedMs, isOver, type Timer } from '../../timer/timer'
import { clock } from '../../ui/format'
import { useNow } from '../../ui/useNow'
import { alertUser } from './alerts'
import { Dial } from './Dial'

export function BreakTimer({ timer }: { timer: Timer }) {
  const now = useNow()
  const over = isOver(timer, now)
  const elapsed = elapsedMs(timer, now)

  useEffect(() => {
    if (!over) return
    void endBreak().then((ended) => {
      if (ended) alertUser('Your break is over')
    })
  }, [over])

  useEffect(() => {
    document.title = `${clock(timer.plannedMs - elapsed)} · Break`
    return () => {
      document.title = 'Focus-Flow'
    }
  }, [timer.plannedMs, elapsed])

  return (
    <section className="session" aria-label="Break">
      <h1>Take a break</h1>
      <Dial plannedMs={timer.plannedMs} elapsedMs={elapsed} />
      <p className="hint">Stand up, look out of the window, drink some water.</p>
      <button type="button" className="button" onClick={() => void endBreak()}>
        End break
      </button>
    </section>
  )
}
