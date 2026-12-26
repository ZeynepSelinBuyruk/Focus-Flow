import type { ReactNode } from 'react'
import type { Distraction } from '../../data/db'
import { clock } from '../../ui/format'

const RADIUS = 130
const LENGTH = 2 * Math.PI * RADIUS

interface Props {
  plannedMs: number
  elapsedMs: number
  distractions?: Distraction[]
  children?: ReactNode
}

/** The ring fills up as time passes and gets a notch at every distraction. */
export function Dial({ plannedMs, elapsedMs, distractions = [], children }: Props) {
  return (
    <div className="dial">
      <svg viewBox="-150 -150 300 300" aria-hidden="true">
        <g transform="rotate(-90)">
          <circle className="dial-track" r={RADIUS} />
          <circle
            className="dial-progress"
            r={RADIUS}
            strokeDasharray={LENGTH}
            strokeDashoffset={LENGTH * (1 - elapsedMs / plannedMs)}
          />
          {distractions.map(({ atMs }, index) => (
            <line
              key={index}
              className="dial-notch"
              x1={RADIUS - 13}
              x2={RADIUS + 13}
              transform={`rotate(${(atMs / plannedMs) * 360})`}
            />
          ))}
        </g>
      </svg>
      <div className="dial-text">
        <span className="dial-time" role="timer">
          {clock(plannedMs - elapsedMs)}
        </span>
        {children}
      </div>
    </div>
  )
}
