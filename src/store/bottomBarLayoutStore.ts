import { create } from 'zustand'

interface BottomBarLayoutState {
  /** Measured `bottomPad + layout.height` of the currently visible `GlassBottomBarShell` (0 when absent/hidden). */
  measuredBottomBarTop: number
  setMeasuredBottomBarTop: (top: number) => void
}

export const useBottomBarLayoutStore = create<BottomBarLayoutState>((set) => ({
  measuredBottomBarTop: 0,
  setMeasuredBottomBarTop: (top) =>
    set((state) => (state.measuredBottomBarTop === top ? state : { measuredBottomBarTop: top })),
}))
