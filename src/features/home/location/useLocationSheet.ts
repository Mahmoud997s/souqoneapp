import { useEffect, useState } from 'react'

/** The explainer opens this long after the first open of the home. */
export const HOME_LOCATION_INTRO_DELAY_MS = 1200

export type HomeLocationSheetMode = 'intro' | 'chooser' | null

/** What the place's sheet shows. A reader the home has not explained itself to gets the explainer, unless the sheet is open. */
export function useLocationSheet(isIntroDue: boolean) {
  const [sheet, setSheet] = useState<HomeLocationSheetMode>(null)
  useEffect(() => {
    if (!isIntroDue) return
    const timer = setTimeout(() => setSheet((open) => open ?? 'intro'), HOME_LOCATION_INTRO_DELAY_MS)
    return () => clearTimeout(timer)
  }, [isIntroDue])
  return [sheet, setSheet] as const
}
