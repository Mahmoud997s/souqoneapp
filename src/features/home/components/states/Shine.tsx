import React, { useEffect } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { cancelAnimation, Easing, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import { LightSweep, type Light } from '../../../../components/ui/motion/LightSweep'
import { Colors } from '../../../../constants/colors'
import { useAppReducedMotion } from '../../../../utils/listing-detail/useAppReducedMotion'

const SWEEP = { duration: 1500, easing: Easing.inOut(Easing.ease) }
const LIGHT: Light = {
  colors: [Colors.barFadeEnd, Colors.whiteAlpha75, Colors.barFadeEnd],
  stops: [0.3, 0.5, 0.7],
  start: { x: 0, y: 0.45 },
  end: { x: 1, y: 0.55 },
}

/** One light that crosses everything loading inside it, from right to left, on the UI thread. None with reduced motion. */
export function Shine({ children }: { children: React.ReactNode }) {
  const isStill = useAppReducedMotion()
  return (
    <View style={s.box}>
      {children}
      {!isStill && <MovingLight />}
    </View>
  )
}

function MovingLight() {
  const { width } = useWindowDimensions()
  const progress = useSharedValue(0)
  useEffect(() => {
    progress.value = withRepeat(withTiming(1, SWEEP), -1)
    return () => cancelAnimation(progress)
  }, [progress])
  return <LightSweep testID="home-shine" light={LIGHT} progress={progress} towards="left" width={width} />
}

const s = StyleSheet.create({ box: { overflow: 'hidden' } })
