import React from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { Image } from 'expo-image'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'
import { AppName } from './AppName'

const RING = require('../../../assets/images/auth-logo-ring.png')
const RING_SIZE = 101
/** On a screen shorter than this the emblem is smaller, so the page under it still fits. */
const SHORT_SCREEN = 750
const RING_SIZE_SHORT = 72
const NAME_GAP = 13

/** The whole logo: the emblem, the name under it, and the line that says what the app is. */
export function BrandStack({ tagline }: { tagline: string }) {
  const isShort = useWindowDimensions().height < SHORT_SCREEN
  const ring = isShort ? RING_SIZE_SHORT : RING_SIZE
  return (
    <View style={s.stack}>
      <View style={[s.ring, { width: ring, height: ring, borderRadius: ring / 2 }]}>
        <Image testID="brand-emblem" source={RING} style={StyleSheet.absoluteFill} contentFit="contain" />
      </View>
      <View style={{ marginTop: isShort ? Spacing.space2 : NAME_GAP }}>
        <AppName />
      </View>
      <Text style={s.tagline} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {tagline}
      </Text>
    </View>
  )
}

const s = StyleSheet.create({
  stack: { alignItems: 'center' },
  ring: { backgroundColor: Colors.white },
  tagline: {
    marginTop: 6,
    ...Typography.small.bold,
    color: Colors.primaryDeep,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
})
