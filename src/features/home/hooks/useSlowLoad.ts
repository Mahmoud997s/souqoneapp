import { useEffect, useState } from 'react'

/** Plan 6.3 "نت بطيء": true once a load has run longer than `afterMs`. */
export const SLOW_LOAD_MS = 6000

export function useSlowLoad(loading: boolean, afterMs: number = SLOW_LOAD_MS): boolean {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!loading) {
      setSlow(false)
      return
    }
    const t = setTimeout(() => setSlow(true), afterMs)
    return () => clearTimeout(t)
  }, [loading, afterMs])
  return slow
}
