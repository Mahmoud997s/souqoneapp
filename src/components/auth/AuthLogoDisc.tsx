import React, { type ComponentProps } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { GlassSurface } from '../navigation/GlassSurface'

type IoniconName = ComponentProps<typeof Ionicons>['name']

export interface AuthLogoDiscProps {
  variant: 'logo' | 'icon'
  size: number
  imageSize?: number
  icon?: IoniconName
  tone?: 'brand' | 'success'
  accessibilityLabel?: string
  testID?: string
}

const AUTH_LOGO_RING_ASSET = require('../../../assets/images/auth-logo-ring.png')
const DISC_WASH_OPACITY = 0.78
/** Ratio yielding ~38pt icon inside a 72x72 rounded-square tile (Addendum F1). */
const ICON_TILE_ICON_RATIO = 0.53

/**
 * Shared glass emblem for auth screens (D-419 Item 3 & Addendum A1b):
 * - `variant="logo"`: circular glass disc (92pt regular / 72pt compact / 96pt tall) framing
 *   `assets/images/auth-logo-ring.png` (76pt / 58pt / 80pt) with thin 1.5 border and very light shadow.
 * - `variant="icon"`: rounded glass tile for forgot/reset/verify and success states.
 */
export function AuthLogoDisc({
  variant,
  size,
  imageSize,
  icon,
  tone = 'brand',
  accessibilityLabel,
  testID = 'auth-logo-disc',
}: AuthLogoDiscProps) {
  const isLogo = variant === 'logo'
  const borderRadius = isLogo ? size / 2 : Radius.lg
  const resolvedImageSize = imageSize ?? Math.round(size * 0.826)
  const iconColor = tone === 'success' ? Colors.emerald : Colors.primaryStrong
  const washColor = tone === 'success' ? Colors.emeraldBg : isLogo ? Colors.white : Colors.paleMint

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
            borderWidth: isLogo ? 1.5 : 1,
            borderColor: tone === 'success' ? Colors.emeraldBorder : Colors.border,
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
