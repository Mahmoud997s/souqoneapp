import React, { useMemo } from 'react'
import type { SharedValue } from 'react-native-reanimated'
import { Colors } from '../../../constants/colors'
import { gradientPoints } from '../../../utils/gradientPoints'
import { LightSweep, type Light } from './LightSweep'

/** The side it goes to. This word is all there is to change. */
const TOWARDS = 'right'
const LEAN = 110
/** At the light's sides, and in its middle. */
const WHITE = [Colors.barFadeEnd, Colors.whiteAlpha35] as const

interface PhotoGlowProps {
  /** How far the light has gone, from 0 to 1. */
  progress: SharedValue<number>
  /** Of the photo, whose box has to clip what is outside it. */
  width: number
  height: number
  /** White, unless it passes over something that is no photo. The first lets everything through. */
  colors?: readonly [side: string, middle: string]
  testID: string
}

/** The light that passes over a photo from time to time: soft at both sides, and leaning. */
export function PhotoGlow({ progress, width, height, colors = WHITE, testID }: PhotoGlowProps) {
  const [side, middle] = colors
  const light = useMemo<Light>(
    () => ({
      colors: [side, middle, side],
      stops: [0.22, 0.5, 0.78],
      ...gradientPoints(LEAN, width, height),
    }),
    [side, middle, width, height],
  )
  return <LightSweep testID={testID} light={light} progress={progress} towards={TOWARDS} width={width} />
}
