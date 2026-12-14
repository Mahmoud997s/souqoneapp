import React from 'react'
import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { BrandHeaderTokens } from '../../constants/topBarTokens'
import { GlassSurface, type AnimatedRadiusStyle } from './GlassSurface'
import type { GlassSupport } from './glassCapability'

export interface BrandGlassFaceProps {
  support: GlassSupport
  /** Fixed corner radius; a control that morphs passes `radiusStyle` instead. */
  radius?: number
  radiusStyle?: AnimatedRadiusStyle
  borderWidth?: number
  borderColor?: string
  testID?: string
}

/**
 * The one face of every control on the brand header (prototype `.sq-header`
 * controls): ice at 88% with a white rim, a top highlight and a soft teal
 * shadow, under liquid glass where the phone has it. Where it does not, the
 * face alone is drawn: at 88% ice a blur of the smooth fill behind it would
 * look the same and cost a blur view per control.
 */
export const BrandGlassFace = React.memo(function BrandGlassFace({
  support,
  radius,
  radiusStyle,
  borderWidth,
  borderColor,
  testID = 'brand-glass-face',
}: BrandGlassFaceProps) {
  return (
    <Animated.View
      testID={testID}
      pointerEvents="none"
      style={[
        s.face,
        radius !== undefined && { borderRadius: radius },
        borderWidth !== undefined && { borderWidth },
        borderColor !== undefined && { borderColor },
        radiusStyle,
      ]}
    >
      {support.kind === 'liquid' ? (
        <GlassSurface testID={`${testID}-glass`} support={support} noBorder borderRadius={radius} radiusStyle={radiusStyle} />
      ) : null}
    </Animated.View>
  )
})

const s = StyleSheet.create({
  face: {
    ...StyleSheet.absoluteFill,
    backgroundColor: BrandHeaderTokens.controlBacking,
    borderWidth: BrandHeaderTokens.controlBorderWidth,
    borderColor: BrandHeaderTokens.controlBorderColor,
    boxShadow: BrandHeaderTokens.controlShadow,
  },
})
