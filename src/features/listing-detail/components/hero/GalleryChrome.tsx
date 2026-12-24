import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import { physicalRowDirection } from '../../../../utils/physicalDirection'
import { DETAIL } from '../parts/detailTokens'

const TOP_SCRIM = [Colors.scrimDark45, Colors.transparent] as const
const BOTTOM_SCRIM = [Colors.transparent, Colors.scrimDark40] as const

/** Keeps the header's buttons and the photo count readable over a light photo. */
export function GalleryScrims() {
  return (
    <>
      <LinearGradient colors={TOP_SCRIM} style={[s.scrim, s.top]} pointerEvents="none" />
      <LinearGradient colors={BOTTOM_SCRIM} style={[s.scrim, s.bottom]} pointerEvents="none" />
    </>
  )
}

interface ArrowProps {
  testID: string
  label: string
  icon: React.ComponentProps<typeof Ionicons>['name']
  onPress: () => void
}

function Arrow({ testID, label, icon, onPress }: ArrowProps) {
  return (
    <Pressable testID={testID} style={s.arrow} onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name={icon} size={18} color={Colors.white} />
    </Pressable>
  )
}

export interface GalleryControlsProps {
  count: number
  active: number
  onMove: (index: number) => void
  onOpen: () => void
}

/** The arrows at the sides and, at the foot, the dots and the count that opens the photos. */
export function GalleryControls({ count, active, onMove, onOpen }: GalleryControlsProps) {
  const rtlFlow = { flexDirection: physicalRowDirection() }
  const move = (by: number) => onMove((active + by + count) % count)
  return (
    <>
      {count > 1 ? (
        <View style={[s.arrows, rtlFlow]} pointerEvents="box-none">
          <Arrow testID="gallery-previous" label="الصورة السابقة" icon="chevron-forward" onPress={() => move(-1)} />
          <Arrow testID="gallery-next" label="الصورة التالية" icon="chevron-back" onPress={() => move(1)} />
        </View>
      ) : null}
      <View style={[s.foot, rtlFlow]} pointerEvents="box-none">
        <View style={[s.dots, rtlFlow]} pointerEvents="none">
          {count > 1
            ? Array.from({ length: count }, (_, i) => <View key={i} style={[s.dot, i === active && s.dotActive]} />)
            : null}
        </View>
        <Pressable
          testID="gallery-counter"
          style={s.counter}
          onPress={onOpen}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`عرض الصور، ${active + 1} من ${count}`}
        >
          <Ionicons name="images-outline" size={13} color={Colors.white} />
          <Text style={s.counterText}>
            {active + 1} / {count}
          </Text>
        </Pressable>
      </View>
    </>
  )
}

const s = StyleSheet.create({
  scrim: { position: 'absolute', start: 0, end: 0 },
  top: { top: 0, height: 96 },
  bottom: { bottom: 0, height: 80 },
  arrows: { position: 'absolute', top: '50%', marginTop: -16, start: 12, end: 12, justifyContent: 'space-between' },
  arrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.scrimDark40,
  },
  foot: {
    position: 'absolute',
    bottom: DETAIL.inner,
    start: DETAIL.pageSide,
    end: DETAIL.pageSide,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dots: { alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.whiteAlpha50 },
  dotActive: { width: 20, backgroundColor: Colors.white },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 100,
    backgroundColor: Colors.scrimDark45,
  },
  counterText: { ...Typography.tiny.bold, color: Colors.white },
})
