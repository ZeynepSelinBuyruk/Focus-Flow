import type { Distraction } from '../data/db'
import { plural } from './format'

/** A session as a line, with a notch at every distraction. */
export function SessionStrip({ focusedMs, distractions }: { focusedMs: number; distractions: Distraction[] }) {
  return (
    <div className="strip" role="img" aria-label={plural(distractions.length, 'distraction')}>
      {distractions.map(({ atMs }, index) => (
        <i key={index} style={{ left: `${Math.min(atMs / Math.max(focusedMs, 1), 1) * 100}%` }} />
      ))}
    </div>
  )
}
