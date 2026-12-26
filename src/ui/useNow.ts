import { useEffect, useState } from 'react'

/** The current time, updated a few times per second so the clock never skips one. */
export function useNow(): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const update = () => setNow(Date.now())
    const interval = setInterval(update, 250)
    // Browsers slow intervals down in hidden tabs, so catch up as soon as the tab is visible.
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return now
}
