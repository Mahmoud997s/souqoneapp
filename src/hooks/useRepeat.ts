import { useCallback, useEffect, useMemo, useRef } from 'react'

/** Does something again and again on one timer, from the moment it is asked to until it is stopped. */
export function useRepeat(run: () => void, everyMs: number) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const stop = useCallback(() => clearTimeout(timer.current), [])
  const startIn = useCallback(
    (firstMs: number) => {
      const next = () => {
        timer.current = setTimeout(next, everyMs)
        run()
      }
      stop()
      timer.current = setTimeout(next, firstMs)
    },
    [run, everyMs, stop],
  )
  useEffect(() => stop, [stop])
  return useMemo(() => ({ startIn, stop }), [startIn, stop])
}
