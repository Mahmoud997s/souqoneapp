import React, { useId, useMemo } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg'
import { BrandFillTokens } from '../../constants/gradients'

/** Where the two waves sit on a brand surface. */
export type BrandWavesLayout =
  /** One full-width band of the given height on the bottom edge (the header). */
  { kind: 'band'; height: number }

/** The header: one band, full width x 50, on its bottom edge (prototype `.sq-teal-fill`). */
export const HEADER_WAVES: BrandWavesLayout = { kind: 'band', height: 50 }

/**
 * The CSS angle's gradient line for a box, as LinearGradient start and end
 * points: the same corners the browser paints, whatever the box's shape.
 */
export function gradientPoints(angleDeg: number, width: number, height: number) {
  const a = (angleDeg * Math.PI) / 180
  const dx = Math.sin(a)
  const dy = -Math.cos(a)
  const half = (Math.abs(width * dx) + Math.abs(height * dy)) / 2
  const hx = width > 0 ? (dx * half) / width : 0
  const hy = height > 0 ? (dy * half) / height : 0
  return { start: { x: 0.5 - hx, y: 0.5 - hy }, end: { x: 0.5 + hx, y: 0.5 + hy } }
}

/** The browse button's two waves (one static drawing, stretched to the box it is given). */
const BrandWaves = React.memo(function BrandWaves({ width, height }: { width: number; height: number }) {
  // Gradient ids are per drawing, so two drawings on one screen never share a fill.
  const id = useId().replace(/[^A-Za-z0-9_-]/g, '')
  const w = BrandFillTokens.waves
  return (
    <Svg width={width} height={height} viewBox={w.viewBox} preserveAspectRatio="none">
      <Defs>
        <SvgGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={w.leftColors[0]} />
          <Stop offset="1" stopColor={w.leftColors[1]} />
        </SvgGradient>
        <SvgGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1">
          {w.rightColors.map((c, i) => (
            <Stop key={c} offset={String(w.rightOffsets[i])} stopColor={c} />
          ))}
        </SvgGradient>
      </Defs>
      <Path d={w.leftPath} fill={`url(#${id}l)`} fillOpacity={w.leftOpacity} />
      <Path d={w.strokePath} fill="none" stroke={w.strokeColor} strokeOpacity={w.strokeOpacity} strokeWidth={w.strokeWidth} />
      <Path d={w.rightPath} fill={`url(#${id}r)`} />
    </Svg>
  )
})

export interface BrandFillProps {
  width: number
  height: number
  waves: BrandWavesLayout
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * The smart home's one brand colour surface: the browse button's gradient with
 * its two waves, as one static layer. It draws once and never animates; a parent
 * moves or fades it.
 */
export const BrandFill = React.memo(function BrandFill({ width, height, waves, style, testID = 'brand-fill' }: BrandFillProps) {
  const { start, end } = useMemo(() => gradientPoints(BrandFillTokens.angleDeg, width, height), [width, height])
  return (
    <View testID={testID} pointerEvents="none" style={[s.box, { width, height }, style]}>
      <LinearGradient
        colors={BrandFillTokens.bar}
        locations={BrandFillTokens.locations}
        start={start}
        end={end}
        style={StyleSheet.absoluteFill}
      />
      <View style={[s.band, { height: waves.height }]}>
        <BrandWaves width={width} height={waves.height} />
      </View>
    </View>
  )
})

const s = StyleSheet.create({
  box: { overflow: 'hidden' },
  band: { position: 'absolute', start: 0, end: 0, bottom: 0 },
})
