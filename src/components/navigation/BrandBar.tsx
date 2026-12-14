import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BrandHeaderFill, BrandHeaderRow, BrandStatusBar, headerFoldedHeight, headerRowTop } from './BrandHeader'

export interface BrandBarProps {
  /** The leading control (back). */
  start?: React.ReactNode
  /** The middle: a search field or a title. */
  center?: React.ReactNode
  /** The end controls (share, favourite, bell, menu). */
  end?: React.ReactNode
  /** False when a parent places the bar itself (the messages header with its tabs under it). */
  floating?: boolean
  testID: string
}

/** Height of a page's BrandBar; place the page's content (and pull-to-refresh) under it. */
export function useBrandBarHeight(): number {
  return headerFoldedHeight(useSafeAreaInsets().top)
}

/**
 * The home header's folded state as a page's own header (details, messages,
 * chat room): the same brand fill, edge, row and glass controls, one row high.
 * Place the page's content at useBrandBarHeight().
 */
export const BrandBar = React.memo(function BrandBar({ start, center, end, floating = true, testID }: BrandBarProps) {
  const insets = useSafeAreaInsets()
  const height = headerFoldedHeight(insets.top)
  return (
    <View style={[floating && s.floating, { height }]} testID={testID} pointerEvents="box-none">
      <BrandStatusBar />
      <BrandHeaderFill insetTop={insets.top} height={height} testID={`${testID}-fill`} />
      <BrandHeaderRow top={headerRowTop(insets.top)} start={start} center={center} end={end} />
    </View>
  )
})

const s = StyleSheet.create({
  floating: { position: 'absolute', top: 0, start: 0, end: 0, zIndex: 50 },
})
