import { useCallback, useEffect, useMemo, useRef } from 'react'
import type { LayoutChangeEvent } from 'react-native'
import type { FlashListRef } from '@shopify/flash-list'
import { runOnJS, useAnimatedScrollHandler, useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated'
import { useOptionalNavVisibility } from '../../../context/NavVisibilityContext'
import { useAppReducedMotion } from '../../../hooks/useAppReducedMotion'
import { restoreNavAtTop, showNav, stepNavVisibility } from '../../../hooks/useScrollAwareNav'
import { BROWSE } from '../browseTokens'
import type { BrowseRow } from '../model/section'

/** The pinned header and the quick filters under it. */
const COVER = BROWSE.pinned.height + BROWSE.quick.height
/** Between them and what stands under them. */
const UNDER_COVER = { circles: 4, results: 8 }
/** However low the page's first lines stand, the header takes this much of a scroll to come in. */
const SHORTEST_HEAD = 40
/** The quick filters come in this early. */
const QUICK_FROM = { atMost: 56, beforeHeadEnd: 4 }
/** The page's first lines fade from here. */
const FADE_FROM = 4
/** A scroll that stops between the page's two looks goes on to the nearer one after this long. */
const SETTLE = { afterMs: 160, slack: 2 }

/** Where the header has come in fully, and the circles stand right under it. */
export function headEnd(circlesTop: number): number {
  'worklet'
  return Math.max(SHORTEST_HEAD, circlesTop - COVER - UNDER_COVER.circles)
}

const clamp = (value: number) => {
  'worklet'
  return Math.min(1, Math.max(0, value))
}

/** How much of the pinned header shows, from 0 to 1. */
export function headerShare(y: number, end: number): number {
  'worklet'
  return clamp((y - end * 0.3) / (end * 0.6))
}

/** How much of the page's first lines is left, from 1 to 0. */
export function headShare(y: number, end: number): number {
  'worklet'
  return 1 - clamp((y - FADE_FROM) / (end * 0.6))
}

/** Where a scroll that stopped here goes on to, or null where it may rest. */
export function settlePoint(y: number, end: number): number | null {
  if (y <= SETTLE.slack || y >= end - SETTLE.slack) return null
  return y < end / 2 ? 0 : end
}

/** What the page's parts read while it scrolls, on the UI thread. */
export interface BrowseScrollValues {
  scrollY: SharedValue<number>
  header: SharedValue<number>
  head: SharedValue<number>
  quickShown: SharedValue<boolean>
  /** Where the search in the page's first lines ends. */
  searchBottom: SharedValue<number>
  /** The search in the page's first lines is on the screen. */
  searchShown: SharedValue<boolean>
  /** The circles and the pictures under them are. */
  picturesShown: SharedValue<boolean>
}

/** The page's scroll: its two headers, the quick filters and the bottom bar. All of it moves without drawing the page again. */
export function useBrowseScroll(listRef: React.RefObject<FlashListRef<BrowseRow> | null>) {
  const nav = useOptionalNavVisibility()
  const isStill = useAppReducedMotion()
  const scrollY = useSharedValue(0)
  const lastY = useSharedValue(0)
  const circlesTop = useSharedValue(0)
  const resultsTop = useSharedValue(0)
  const searchBottom = useSharedValue(0)

  const end = useDerivedValue(() => headEnd(circlesTop.value))
  const header = useDerivedValue(() => headerShare(scrollY.value, end.value))
  const head = useDerivedValue(() => headShare(scrollY.value, end.value))
  const quickShown = useDerivedValue(() => scrollY.value > Math.min(QUICK_FROM.atMost, end.value - QUICK_FROM.beforeHeadEnd))
  const searchShown = useDerivedValue(() => head.value > 0)
  const picturesShown = useDerivedValue(() => scrollY.value < resultsTop.value - COVER)
  const values = useMemo<BrowseScrollValues>(
    () => ({ scrollY, header, head, quickShown, searchBottom, searchShown, picturesShown }),
    [scrollY, header, head, quickShown, searchBottom, searchShown, picturesShown],
  )

  const onHeadLayout = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    circlesTop.value = nativeEvent.layout.height
  }, [circlesTop])
  const onSearchLayout = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    searchBottom.value = nativeEvent.layout.y + nativeEvent.layout.height - BROWSE.top.searchAfter
  }, [searchBottom])
  const onResultsLayout = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    resultsTop.value = nativeEvent.layout.y
  }, [resultsTop])

  const settling = useRef<ReturnType<typeof setTimeout>>(undefined)
  const stopSettling = useCallback(() => clearTimeout(settling.current), [])
  useEffect(() => stopSettling, [stopSettling])
  const settle = useCallback(() => {
    stopSettling()
    settling.current = setTimeout(() => {
      const offset = settlePoint(scrollY.value, end.value)
      if (offset !== null) listRef.current?.scrollToOffset({ offset, animated: !isStill })
    }, SETTLE.afterMs)
  }, [stopSettling, scrollY, end, listRef, isStill])

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y
      if (nav) stepNavVisibility(nav, event, lastY)
    },
    onBeginDrag: () => runOnJS(stopSettling)(),
    onEndDrag: () => runOnJS(settle)(),
    onMomentumBegin: () => runOnJS(stopSettling)(),
    onMomentumEnd: (event) => {
      if (nav) restoreNavAtTop(nav, event.contentOffset.y)
      runOnJS(settle)()
    },
  })

  const scrollToTop = useCallback(() => listRef.current?.scrollToOffset({ offset: 0, animated: !isStill }), [listRef, isStill])
  /** New results start under the header, wherever the reader was in the old ones. */
  const showResults = useCallback(() => {
    if (nav) showNav(nav)
    const offset = resultsTop.value - COVER - UNDER_COVER.results
    if (scrollY.value > offset) listRef.current?.scrollToOffset({ offset, animated: false })
  }, [nav, resultsTop, scrollY, listRef])

  return { values, onScroll, onHeadLayout, onSearchLayout, onResultsLayout, scrollToTop, showResults }
}
