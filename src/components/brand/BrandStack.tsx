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
/** On a short screen, over a form, the emblem and the name give their room to the fields. */
const RING_SIZE_OVER_FORM = 60
const NAME_OVER_FORM = { width: 84, height: 24 }
const NAME_GAP = 13

interface BrandStackProps {
  /** The line that says what the app is. */
  tagline?: string
  /** True over a form, where a short screen needs the room. */
  overForm?: boolean
}

/** The whole logo: the emblem and the name under it. */
export function BrandStack({ tagline, overForm = false }: BrandStackProps) {
  const isShort = useWindowDimensions().height < SHORT_SCREEN
  const shortRing = overForm ? RING_SIZE_OVER_FORM : RING_SIZE_SHORT
  const ring = isShort ? shortRing : RING_SIZE
  const name = isShort && overForm ? NAME_OVER_FORM : undefined
  return (
    <View style={s.stack}>
      <View style={[s.ring, { width: ring, height: ring, borderRadius: ring / 2 }]}>
        <Image testID="brand-emblem" source={RING} style={StyleSheet.absoluteFill} contentFit="contain" />
      </View>
      <View style={{ marginTop: isShort ? Spacing.space2 : NAME_GAP }}>
        <AppName {...name} />
      </View>
      {tagline ? (
        <Text style={s.tagline} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {tagline}
        </Text>
      ) : null}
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
