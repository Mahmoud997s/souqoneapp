import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { Colors } from '../../../../constants/colors'
import { detailText } from '../parts/detailTokens'

const HEIGHT = 230
const GROUND = [Colors.cardMintSurface, Colors.page] as const

/** Someone asking to buy or rent has no photo to show, and the page says so. */
export function RequestHero({ label }: { label: string }) {
  return (
    <LinearGradient colors={GROUND} style={s.hero} testID="detail-request-hero">
      <View style={s.tile}>
        <Ionicons name="image-outline" size={30} color={Colors.primaryStrong} />
      </View>
      <Text style={detailText.muted}>{label}</Text>
    </LinearGradient>
  )
}

const s = StyleSheet.create({
  hero: { height: HEIGHT, alignItems: 'center', justifyContent: 'center', gap: 8 },
  tile: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
