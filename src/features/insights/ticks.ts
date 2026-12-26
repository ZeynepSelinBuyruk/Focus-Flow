const HOUR = 3_600_000

/** Steps of equal size from 0 to at least `max`, four at most. */
function ticks(max: number, sizes: number[]): number[] {
  const step = sizes.find((size) => max / size <= 4) ?? Math.ceil(max / 4)
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step)
}

export function hourTicks(maxMs: number): number[] {
  return ticks(Math.max(maxMs / HOUR, 1), [0.5, 1, 2, 5, 10, 20, 50]).map((hours) => hours * HOUR)
}

export function countTicks(max: number): number[] {
  return ticks(Math.max(max, 0.1), [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10])
}
