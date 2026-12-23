/**
 * The two values a scroll moves on the UI thread, with no React re-render:
 * the filters row under a page's header, and the bottom bar.
 */
import React, { createContext, useContext, useMemo } from 'react'
import { useSharedValue } from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'

export interface NavVisibility {
  /** 0 = the filters row is open, 1 = folded; animated by the scroll. */
  navHidden: SharedValue<number>
  /** Where the bottom bar should be; the bar animates itself there. */
  barHidden: SharedValue<boolean>
}

const NavVisibilityContext = createContext<NavVisibility | null>(null)

export function NavVisibilityProvider({ children }: { children: React.ReactNode }) {
  const navHidden = useSharedValue(0)
  const barHidden = useSharedValue(false)

  const value = useMemo(() => ({ navHidden, barHidden }), [navHidden, barHidden])

  return (
    <NavVisibilityContext.Provider value={value}>
      {children}
    </NavVisibilityContext.Provider>
  )
}

export function useNavVisibility(): NavVisibility {
  const ctx = useContext(NavVisibilityContext)
  if (!ctx) throw new Error('useNavVisibility must be inside NavVisibilityProvider')
  return ctx
}

export function useOptionalNavVisibility(): NavVisibility | null {
  return useContext(NavVisibilityContext)
}
