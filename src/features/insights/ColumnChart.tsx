import { useState } from 'react'

export interface Column {
  label: string
  /** Null leaves the place empty, because there is too little data. */
  value: number | null
  /** What the value is based on, shown with it. */
  detail?: string
}

interface Props {
  title: string
  columns: Column[]
  /** Values for the lines behind the columns, from 0 to the top. */
  ticks: number[]
  format: (value: number) => string
  formatTick?: (value: number) => string
  /** Show every nth label, for charts with many columns. */
  labelEvery?: number
  /** Column headings of the table. */
  heading: [string, string]
}

export function ColumnChart(props: Props) {
  const { title, columns, ticks, format, formatTick = format, labelEvery = 1, heading } = props
  const [active, setActive] = useState<number>()
  const top = ticks.at(-1) || 1
  const shown = active === undefined ? undefined : columns[active]
  const describe = (column: Column) => (column.value === null ? 'not enough data' : format(column.value))

  return (
    <div>
      {/* The table below holds the same numbers for keyboards and screen readers. */}
      <div className="chart" aria-hidden="true" onPointerLeave={() => setActive(undefined)}>
        <div className="chart-ticks">
          {ticks.map((tick) => (
            <span key={tick} style={{ bottom: `${(tick / top) * 100}%` }}>
              {formatTick(tick)}
            </span>
          ))}
        </div>
        <div className="chart-plot">
          {ticks.map((tick) => (
            <hr key={tick} style={{ bottom: `${(tick / top) * 100}%` }} />
          ))}
          {columns.map((column, index) => (
            <div
              key={column.label}
              className="chart-column"
              data-active={index === active || undefined}
              onPointerEnter={() => setActive(index)}
            >
              <i style={{ height: `${((column.value ?? 0) / top) * 100}%` }} />
              <span>{index % labelEvery === 0 && column.label}</span>
            </div>
          ))}
          {shown && active !== undefined && (
            <div
              className="tooltip"
              style={{
                left: `${((active + 0.5) / columns.length) * 100}%`,
                translate: `${-((active + 0.5) / columns.length) * 100}% 0`,
              }}
            >
              <strong>{describe(shown)}</strong> {shown.label}
              {shown.detail && <span>{shown.detail}</span>}
            </div>
          )}
        </div>
      </div>
      <details>
        <summary>Show as table</summary>
        <table>
          <caption className="visually-hidden">{title}</caption>
          <thead>
            <tr>
              <th scope="col">{heading[0]}</th>
              <th scope="col">{heading[1]}</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((column) => (
              <tr key={column.label}>
                <th scope="row">{column.label}</th>
                <td>
                  {describe(column)}
                  {column.detail && <span className="hint"> ({column.detail})</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
