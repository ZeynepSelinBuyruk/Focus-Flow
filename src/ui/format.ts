const MINUTE = 60_000

/** 24:59, or 1:30:00 for an hour and a half. */
export function clock(ms: number): string {
  const seconds = Math.ceil(ms / 1000)
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60].map((part) => String(part).padStart(2, '0'))
  const hours = Math.floor(seconds / 3600)
  return hours > 0 ? `${hours}:${parts.join(':')}` : parts.join(':')
}

/** 45 min, 2 h, 2 h 5 min. */
export function duration(ms: number): string {
  const total = Math.round(ms / MINUTE)
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  if (hours === 0) return `${minutes} min`
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('en-GB', options)
  return (time: number) => format.format(time)
}

export const timeOfDay = formatter({ hour: '2-digit', minute: '2-digit' })
export const shortDate = formatter({ day: 'numeric', month: 'short' })
export const weekdayName = formatter({ weekday: 'short' })
export const longDate = formatter({ weekday: 'long', day: 'numeric', month: 'long' })
