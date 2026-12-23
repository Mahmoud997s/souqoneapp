import { useCallback, useRef, useState } from 'react'
import { homeLocationKey } from '../hooks/homeFeedKeys'
import { readPhonePoint, type PhonePoint } from './phoneLocation'

export type PhonePointStatus = 'idle' | 'reading' | 'found' | 'failed'

/** The phone's place while the app is open. It is never saved. */
export function usePhonePoint() {
  const [point, setPoint] = useState<PhonePoint | null>(null)
  const [status, setStatus] = useState<PhonePointStatus>('idle')
  const [hasRead, setHasRead] = useState(false)
  const readAt = useRef(0)

  /** Gives the place it found. A reading that fails leaves the last one in use. */
  const read = useCallback(async (maxAge: number) => {
    setStatus('reading')
    const found = await readPhonePoint(maxAge)
    readAt.current = Date.now()
    setHasRead(true)
    setStatus(found ? 'found' : 'failed')
    if (found) {
      // The same kilometre is the same place: the home has nothing new to ask for.
      setPoint((last) => (last && homeLocationKey(last) === homeLocationKey(found) ? last : found))
    }
    return found
  }, [])
  const age = useCallback(() => Date.now() - readAt.current, [])
  return { point, status, hasRead, read, age }
}
