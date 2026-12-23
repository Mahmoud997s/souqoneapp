import React, { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import { Colors } from '../../../../constants/colors'
import { useAppReducedMotion } from '../../../../utils/listing-detail/useAppReducedMotion'
import { HOME } from '../../homeTokens'
import { ART_BOX, StateArt, type StateArtKind } from './StateArt'

const RISE = -5
const HALF_FLOAT = { duration: 1800, easing: Easing.inOut(Easing.ease) }

export type StateIcon = React.ComponentProps<typeof MaterialCommunityIcons>['name']

interface FloatingArtProps {
  kind: StateArtKind
  /** Drawn on the card: the section that has nothing. */
  icon?: StateIcon
}

/** The drawing of a state over its soft oval. It floats a little, except the torn card, and stands still with reduced motion. */
export function FloatingArt({ kind, icon }: FloatingArtProps) {
  const isStill = useAppReducedMotion() || kind === 'server'
  const rise = useSharedValue(0)
  useEffect(() => {
    if (isStill) return
    rise.value = withRepeat(withTiming(RISE, HALF_FLOAT), -1, true)
    return () => {
      cancelAnimation(rise)
      rise.value = 0
    }
  }, [isStill, rise])
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: rise.value }] }))
  return (
    <View style={s.art} testID={`home-art-${kind}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={s.oval} />
      <Animated.View style={style}>
        <StateArt kind={kind} width={WIDTH} />
        {icon && (
          <View style={s.icon}>
            <MaterialCommunityIcons name={icon} size={ICON} color={Colors.primaryStrong} />
          </View>
        )}
      </Animated.View>
    </View>
  )
}

const WIDTH = HOME.state.art
const SCALE = WIDTH / ART_BOX.width
const HEIGHT = ART_BOX.height * SCALE
const ICON = 32 * SCALE

const s = StyleSheet.create({
  art: { width: WIDTH, height: HEIGHT },
  oval: {
    position: 'absolute',
    top: HEIGHT * 0.04,
    bottom: 0,
    start: WIDTH * 0.1,
    end: WIDTH * 0.1,
    borderRadius: WIDTH,
    backgroundColor: Colors.cardMintSurface,
  },
  // In the middle of the card's picture.
  icon: { position: 'absolute', top: 49 * SCALE, left: 104 * SCALE, opacity: 0.6 },
})
