import React from 'react'
import { StyleSheet, View } from 'react-native'
import { GlassFaceTokens } from '../../constants/topBarTokens'
import { GlassSurface } from './GlassSurface'
import type { GlassSupport } from './glassCapability'

export interface GlassFaceProps {
  support: GlassSupport
  radius: number
  testID?: string
}

/**
 * The one face of the brand header's controls: an ice backing with its rim and
 * shadow from GlassFaceTokens, under liquid glass where the phone has it.
 * Where it does not, the face alone is drawn: at this backing a blur of the
 * smooth surface behind it would look the same and cost a blur view per control.
 */
export const GlassFace = React.memo(function GlassFace({ support, radius, testID = 'glass-face' }: GlassFaceProps) {
  return (
    <View testID={testID} pointerEvents="none" style={[s.face, { borderRadius: radius }]}>
      {support.kind === 'liquid' ? (
        <GlassSurface testID={`${testID}-glass`} support={support} noBorder borderRadius={radius} />
      ) : null}
    </View>
  )
})

const s = StyleSheet.create({
  face: {
    ...StyleSheet.absoluteFill,
    backgroundColor: GlassFaceTokens.backing,
    borderWidth: GlassFaceTokens.borderWidth,
    borderColor: GlassFaceTokens.borderColor,
    boxShadow: GlassFaceTokens.shadow,
  },
})
