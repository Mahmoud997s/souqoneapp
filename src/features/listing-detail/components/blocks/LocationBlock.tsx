import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg'
import { Colors } from '../../../../constants/colors'
import { openDirections } from '../../../../utils/openDirections'
import type { Place } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { detailText } from '../parts/detailTokens'

const TILE_HEIGHT = 120
const GRID = 24

/** A drawn map that opens the real one: no map is loaded with the page. */
function MapTile({ latitude, longitude }: NonNullable<Place['point']>) {
  return (
    <Pressable
      testID="btn-detail-directions"
      style={({ pressed }) => [s.tile, pressed && s.pressed]}
      onPress={() => openDirections(latitude, longitude)}
      accessibilityRole="button"
      accessibilityLabel="فتح الموقع في الخرائط"
    >
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <Pattern id="detail-map-grid" width={GRID} height={GRID} patternUnits="userSpaceOnUse">
            <Path d={`M ${GRID} 0 L 0 0 0 ${GRID}`} fill="none" stroke={Colors.homeEdge} strokeWidth={1} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#detail-map-grid)" />
      </Svg>
      <View style={s.pin}>
        <Ionicons name="location" size={20} color={Colors.white} />
      </View>
      <Text style={s.open}>فتح الموقع في الخرائط</Text>
    </Pressable>
  )
}

export function LocationBlock({ place }: { place: Place }) {
  return (
    <BlockCard testID="detail-location" title="الموقع" aside={place.text || undefined}>
      {place.point ? <MapTile {...place.point} /> : null}
    </BlockCard>
  )
}

const s = StyleSheet.create({
  tile: {
    height: TILE_HEIGHT,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.cardSoftSurface,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pressed: { opacity: 0.8 },
  pin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  open: { ...detailText.strong, paddingHorizontal: 12, borderRadius: 100, backgroundColor: Colors.white, overflow: 'hidden' },
})
