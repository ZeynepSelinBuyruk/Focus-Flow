import { useState } from 'react'
import { duration } from '../../ui/format'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`

/** Focus time by weekday and hour. A stronger color means more time. */
export function Heatmap({ week }: { week: number[][] }) {
  const [active, setActive] = useState<{ day: number; hour: number }>()
  const most = Math.max(...week.flat())

  // Hours that are never used are left out at both ends.
  const used = week[0]!.map((_, hour) => hour).filter((hour) => week.some((day) => day[hour]! > 0))
  const first = Math.min(used[0] ?? 9, 9)
  const last = Math.max(used.at(-1) ?? 17, 17)
  const hours = Array.from({ length: last - first + 1 }, (_, index) => first + index)

  return (
    <div>
      <table className="heatmap" onPointerLeave={() => setActive(undefined)}>
        <caption className="visually-hidden">Focus time by weekday and hour</caption>
        <thead>
          <tr>
            <td />
            {hours.map((hour) => (
              <th key={hour} scope="col">
                <span className="visually-hidden">{hourLabel(hour)}</span>
                <span aria-hidden="true">{hour % 3 === 0 && hour}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weekdays.map((name, day) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {hours.map((hour) => {
                const ms = week[day]![hour]!
                return (
                  <td
                    key={hour}
                    style={{ '--level': `${most > 0 && ms > 0 ? 12 + (ms / most) * 88 : 0}%` }}
                    onPointerEnter={() => setActive({ day, hour })}
                  >
                    <span className="visually-hidden">{ms > 0 ? duration(ms) : 'none'}</span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint" aria-hidden="true">
        {active
          ? `${weekdays[active.day]} ${hourLabel(active.hour)}: ${duration(week[active.day]![active.hour]!)}`
          : `Most in one hour: ${duration(most)}`}
      </p>
    </div>
  )
}
