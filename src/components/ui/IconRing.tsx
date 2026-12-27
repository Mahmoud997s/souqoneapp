import React from 'react'
import { StyleSheet, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { Colors } from '../../constants/colors'
import { gradientPoints } from '../../utils/gradientPoints'

const EDGE_COLORS = [Colors.homeSky, Colors.primary, Colors.primaryStrong] as const
const EDGE_ANGLE = 215
const WHITE = 2.5

interface IconRingProps {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name']
  size: number
  iconSize: number
  /** How thick the coloured edge is. */
  edge: number
  /** Filled with the brand's colour, for the one that is chosen. */
  isSelected?: boolean
}

/** A round icon in the app's blue edge, with a white line between the two. */
export function IconRing({ icon, size, iconSize, edge, isSelected = false }: IconRingProps) {
  const { start, end } = gradientPoints(EDGE_ANGLE, size, size)
  const round = { borderRadius: size / 2 }
  return (
    <LinearGradient colors={EDGE_COLORS} start={start} end={end} style={[round, { width: size, height: size, padding: edge }]}>
      <View style={[s.inside, round, isSelected && s.selected]}>
        <MaterialCommunityIcons name={icon} size={iconSize} color={isSelected ? Colors.white : Colors.primaryStrong} />
      </View>
    </LinearGradient>
  )
}

const s = StyleSheet.create({
  inside: {
    flex: 1,
    borderWidth: WHITE,
    borderColor: Colors.white,
    backgroundColor: Colors.cardMintSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: Colors.primaryStrong },
})
