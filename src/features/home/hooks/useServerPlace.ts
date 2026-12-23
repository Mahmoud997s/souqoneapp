import { useEffect, useRef } from 'react'
import type { HomeFeedLocation } from '../api/homeFeedTypes'

/** The header would name them the same. */
export function isSamePlace(a: HomeFeedLocation, b: HomeFeedLocation): boolean {
  return (
    a.source === b.source &&
    a.wilayaId === b.wilayaId &&
    a.governorateId === b.governorateId &&
    a.wilayaName === b.wilayaName &&
    a.governorateName === b.governorateName
  )
}

/** Tells the screen where the server ranked the feed for, only when that place changes. */
export function useServerPlace(location: HomeFeedLocation | null, onChange: (location: HomeFeedLocation) => void) {
  const told = useRef<HomeFeedLocation | null>(null)
  useEffect(() => {
    if (!location || (told.current && isSamePlace(told.current, location))) return
    told.current = location
    onChange(location)
  }, [location, onChange])
}
