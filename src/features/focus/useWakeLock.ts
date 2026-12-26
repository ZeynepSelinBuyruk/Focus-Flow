import { useEffect } from 'react'

/** Keeps the screen on while `active`, in browsers that support it. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return

    let lock: WakeLockSentinel | undefined
    let stopped = false

    const request = async () => {
      if (document.hidden) return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (stopped) await next.release()
        else lock = next
      } catch {
        // Refused, for example on low battery. The timer works without it.
      }
    }

    void request()
    // The browser drops the lock when the page is hidden.
    document.addEventListener('visibilitychange', request)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [active])
}
