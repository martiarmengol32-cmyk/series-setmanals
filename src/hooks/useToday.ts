import { useEffect, useState } from 'react'
import { toDayString } from '../lib/week'

/** Today's local date. Refreshes when the app comes back to the foreground or the day changes. */
export function useToday(): string {
  const [today, setToday] = useState(() => toDayString(new Date()))
  useEffect(() => {
    const refresh = () => setToday(toDayString(new Date()))
    const timer = setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return today
}
