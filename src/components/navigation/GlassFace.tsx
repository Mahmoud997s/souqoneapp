import React from 'react'
import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { GlassFaceTokens, type GlassFacePreset } from '../../constants/topBarTokens'
import { GlassSurface, type AnimatedRadiusStyle } from './GlassSurface'
import type { GlassSupport } from './glassCapability'

export interface GlassFaceProps {
  support: GlassSupport
  /** Which surface it sits on: the brand fill (header) or a light card. */
  preset?: GlassFacePreset
  /** False for a small control that sits on another glass face: the face alone, no second glass. */
  glass?: boolean
  /** Fixed corner radius; a control that morphs passes `radiusStyle` instead. */
  radius?: number
  radiusStyle?: AnimatedRadiusStyle
  borderWidth?: number
  borderColor?: string
  testID?: string
}

/**
 * The one face of the smart home's controls: an ice backing with its rim and
 * shadow from GlassFaceTokens, under liquid glass where the phone has it.
 * Where it does not, the face alone is drawn: at this backing a blur of the
 * smooth surface behind it would look the same and cost a blur view per control.
 */
export const GlassFace = React.memo(function GlassFace({
  support,
  preset = 'onBrand',
  glass = true,
  radius,
  radiusStyle,
  borderWidth,
  borderColor,
  testID = 'glass-face',
}: GlassFaceProps) {
  return (
    <Animated.View
      testID={testID}
      pointerEvents="none"
      style={[
        s.face,
        s[preset],
        radius !== undefined && { borderRadius: radius },
        borderWidth !== undefined && { borderWidth },
        borderColor !== undefined && { borderColor },
        radiusStyle,
      ]}
    >
      {glass && support.kind === 'liquid' ? (
        <GlassSurface testID={`${testID}-glass`} support={support} noBorder borderRadius={radius} radiusStyle={radiusStyle} />
      ) : null}
    </Animated.View>
  )
})

const face = (p: GlassFacePreset) => ({
  backgroundColor: GlassFaceTokens[p].backing,
  borderWidth: GlassFaceTokens[p].borderWidth,
  borderColor: GlassFaceTokens[p].borderColor,
  boxShadow: GlassFaceTokens[p].shadow,
})

const s = StyleSheet.create({
  face: StyleSheet.absoluteFill,
  onBrand: face('onBrand'),
  onLight: face('onLight'),
})
