import { useCallback, useMemo, useRef } from 'react'
import type { LayoutChangeEvent } from 'react-native'
import type { FlashListRef } from '@shopify/flash-list'
import { runOnJS, useAnimatedScrollHandler, useDerivedValue, useSharedValue } from 'react-native-reanimated'
import { useOptionalNavVisibility } from '../../../context/NavVisibilityContext'
import { restoreNavAtTop, stepNavVisibility } from '../../../hooks/useScrollAwareNav'
import type { TextTypography } from '../../../constants/typography'
import { HOME } from '../homeTokens'
import type { HomeRow } from '../utils/buildHomeRows'

/** Pages let go at the top come back once the reader is this many screens from where they were. */
const LOAD_PREVIOUS_SCREENS = 2
/** This close to the top counts as the top. */
const TOP = 4
const NO_ROW = -1
const gridRowHeight = ({ height, label }: { height: number; label: TextTypography }) => height + HOME.grid.labelTop + label.lineHeight
/** From the banners to the end of the header. Larger letters make it longer, and the banners then only stop later. */
const BELOW_BANNERS =
  HOME.banner.dotsTop +
  HOME.banner.dot +
  HOME.banner.after +
  gridRowHeight(HOME.grid.large) +
  HOME.grid.rowGap +
  gridRowHeight(HOME.grid.small) +
  HOME.grid.after

/** The reader is near the pages let go at the top. */
export function isNearGap(y: number, viewHeight: number, gapEnd: number): boolean {
  'worklet'
  return y <= gapEnd + viewHeight * LOAD_PREVIOUS_SCREENS
}

/** A part of the page that ends here still shows under the bar. */
function isPartShown(y: number, partEnd: number): boolean {
  'worklet'
  return y < partEnd - HOME.stickyBar.height
}

/** The scroll that puts the first ad just under the bar. */
function firstAdOffset(filtersEnd: number): number {
  return filtersEnd - HOME.stickyBar.height - HOME.stickyBar.beforeFeed
}

interface HomeScrollOptions {
  listRef: React.RefObject<FlashListRef<HomeRow> | null>
  rows: readonly HomeRow[]
  /** The empty room the list leaves at its end for the bottom bar. */
  bottomSpace: number
  loadPrevious: () => void
  onMoveStart: () => void
  onRest: () => void
}

/** The home's scroll: when the sections stick to the top, the bottom bar, and how long the page is. All of it moves without drawing the page again. */
export function useHomeScroll({ listRef, rows, bottomSpace, loadPrevious, onMoveStart, onRest }: HomeScrollOptions) {
  const nav = useOptionalNavVisibility()
  const scrollY = useSharedValue(0)
  const lastY = useSharedValue(0)

  // Where the page's parts end. The rows count from the end of the header.
  const headerHeight = useSharedValue(0)
  const gapEnd = useSharedValue(NO_ROW)
  const picksEnd = useSharedValue(NO_ROW)
  const askedAtGap = useSharedValue(NO_ROW)
  /** Keeps the page long enough for the first ad to stay under the bar, however few ads the section has. */
  const footerRoom = useSharedValue(0)

  const onHeaderLayout = useCallback(
    ({ nativeEvent }: LayoutChangeEvent) => {
      headerHeight.value = nativeEvent.layout.height
    },
    [headerHeight],
  )

  const filtersIndex = useMemo(() => rows.findIndex(({ type }) => type === 'filters'), [rows])
  const gapIndex = useMemo(() => rows.findIndex(({ type }) => type === 'gap'), [rows])
  const picksIndex = useMemo(() => rows.findIndex((row) => row.type === 'strip' && row.strip === 'quickPicks'), [rows])
  // The list calls this each time it settles its rows, also while it scrolls, and they seldom move.
  const measured = useRef('')
  const measureRows = useCallback(() => {
    const list = listRef.current
    if (!list) return
    const endOf = (index: number) => {
      const place = list.getLayout(index)
      return place ? place.y + place.height : NO_ROW
    }
    const filters = endOf(filtersIndex)
    const gap = endOf(gapIndex)
    const picks = endOf(picksIndex)
    const room = Math.max(0, firstAdOffset(filters) + list.getWindowSize().height - endOf(rows.length - 1) - bottomSpace)
    const places = `${filters} ${gap} ${picks} ${room}`
    if (places === measured.current) return
    measured.current = places
    gapEnd.value = gap
    picksEnd.value = picks
    footerRoom.value = room
  }, [listRef, rows.length, filtersIndex, gapIndex, picksIndex, bottomSpace, gapEnd, picksEnd, footerRoom])

  const categoriesShown = useDerivedValue(() => scrollY.value > HOME.stickyBar.categoriesFrom)

  const picksShown = useDerivedValue(
    () => picksEnd.value !== NO_ROW && isPartShown(scrollY.value, headerHeight.value + picksEnd.value),
  )
  // The sections' pictures are the last thing in the header, and the banners stand on them.
  const tilesShown = useDerivedValue(() => isPartShown(scrollY.value, headerHeight.value - HOME.grid.after))
  const bannersShown = useDerivedValue(() => isPartShown(scrollY.value, headerHeight.value - BELOW_BANNERS))

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      const y = event.contentOffset.y
      scrollY.value = y
      if (nav) stepNavVisibility(nav, event, lastY)
      const gap = gapEnd.value
      if (gap === NO_ROW || gap === askedAtGap.value) return
      if (isNearGap(y, event.layoutMeasurement.height, headerHeight.value + gap)) {
        askedAtGap.value = gap
        runOnJS(loadPrevious)()
      }
    },
    onBeginDrag: () => runOnJS(onMoveStart)(),
    onEndDrag: () => runOnJS(onRest)(),
    onMomentumBegin: () => runOnJS(onMoveStart)(),
    onMomentumEnd: (event) => {
      if (nav) restoreNavAtTop(nav, event.contentOffset.y)
      runOnJS(onRest)()
    },
  })

  const scrollToTop = useCallback(() => listRef.current?.scrollToOffset({ offset: 0, animated: true }), [listRef])
  const isAtTop = useCallback(() => scrollY.value <= TOP, [scrollY])

  /** Until the next section's rows are measured, the page must not get shorter than the reader's place in it. */
  const holdPlace = useCallback(() => {
    measured.current = ''
    footerRoom.value = listRef.current?.getWindowSize().height ?? 0
  }, [listRef, footerRoom])

  return {
    scrollY,
    footerRoom,
    categoriesShown,
    picksShown,
    bannersShown,
    tilesShown,
    onScroll,
    onHeaderLayout,
    measureRows,
    holdPlace,
    scrollToTop,
    isAtTop,
  }
}
