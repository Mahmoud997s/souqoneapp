import React, { type ComponentProps } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { GlassSurface } from '../navigation/GlassSurface'

type IoniconName = ComponentProps<typeof Ionicons>['name']

export interface AuthLogoDiscProps {
  variant: 'logo' | 'icon' | 'glassDisc'
  size: number
  imageSize?: number
  icon?: IoniconName
  tone?: 'brand' | 'success'
  children?: React.ReactNode
  accessibilityLabel?: string
  testID?: string
}

const AUTH_LOGO_RING_ASSET = require('../../../assets/images/auth-logo-ring.png')
const DISC_WASH_OPACITY = 0.78
/** Ratio yielding ~38pt icon inside a 72x72 rounded-square tile (Addendum F1). */
const ICON_TILE_ICON_RATIO = 0.53

/**
 * Shared glass emblem for auth, splash, and onboarding screens (D-419 Item 3 & D-421 B2):
 * - `variant="logo"`: circular glass disc framing `assets/images/auth-logo-ring.png`.
 * - `variant="icon"`: rounded-square glass tile for forgot/reset/verify and success states.
 * - `variant="glassDisc"`: circular glass disc with light-teal border framing custom children (onboarding).
 */
export function AuthLogoDisc({
  variant,
  size,
  imageSize,
  icon,
  tone = 'brand',
  children,
  accessibilityLabel,
  testID = 'auth-logo-disc',
}: AuthLogoDiscProps) {
  const isLogo = variant === 'logo'
  const isGlassDisc = variant === 'glassDisc'
  const isCircular = isLogo || isGlassDisc
  const borderRadius = isCircular ? size / 2 : Radius.lg
  const resolvedImageSize = imageSize ?? Math.round(size * 0.826)
  const iconColor = tone === 'success' ? Colors.emerald : Colors.primaryStrong
  const washColor = isCircular ? Colors.white : tone === 'success' ? Colors.emeraldBg : Colors.paleMint
  const borderColor = isGlassDisc
    ? Colors.primaryBorderLight
    : tone === 'success'
    ? Colors.emeraldBorder
    : Colors.border

  return (
    <View
      testID={testID}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={isLogo ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      style={[
        s.shadowWrap,
        {
          width: size,
          height: size,
          borderRadius,
        },
      ]}
    >
      <View
        style={[
          s.disc,
          {
            width: size,
            height: size,
            borderRadius,
            borderWidth: isCircular ? 1.5 : 1,
            borderColor,
          },
        ]}
      >
        <GlassSurface
          testID={`${testID}-surface`}
          variant="surface"
          borderRadius={borderRadius}
          washColor={washColor}
          washOpacity={DISC_WASH_OPACITY}
          noBorder
        />
        {isLogo ? (
          <Image
            testID={`${testID}-image`}
            source={AUTH_LOGO_RING_ASSET}
            style={{ width: resolvedImageSize, height: resolvedImageSize }}
            contentFit="contain"
          />
        ) : isGlassDisc ? (
          children
        ) : icon ? (
          <Ionicons name={icon} size={Math.round(size * ICON_TILE_ICON_RATIO)} color={iconColor} />
        ) : null}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  shadowWrap: {
    alignSelf: 'center',
    ...Platform.select({
      ios: {
        shadowColor: Colors.primaryDark,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: { elevation: 2 },
    }),
  },
  disc: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.transparent,
  },
})
