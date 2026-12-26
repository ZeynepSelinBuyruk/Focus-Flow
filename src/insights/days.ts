export function startOfDay(time: number): number {
  return new Date(time).setHours(0, 0, 0, 0)
}

/** Moves by calendar days, so it stays at the same clock time when daylight saving starts or ends. */
export function addDays(time: number, days: number): number {
  const date = new Date(time)
  return date.setDate(date.getDate() + days)
}

/** 0 is Monday. */
export function weekday(time: number): number {
  return (new Date(time).getDay() + 6) % 7
}

export function startOfWeek(time: number): number {
  return addDays(startOfDay(time), -weekday(time))
}
