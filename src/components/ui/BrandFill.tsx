import React, { useId, useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg'
import { BrandFillTokens } from '../../constants/gradients'
import { gradientPoints } from '../../utils/gradientPoints'

const WAVES_H = 50

/** The two waves: one static drawing, stretched to the box it is given. */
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

/** The brand header's colour surface: its gradient, with the two waves along the bottom edge. It draws once and never animates. */
export const BrandFill = React.memo(function BrandFill({ width, height }: { width: number; height: number }) {
  const { start, end } = useMemo(() => gradientPoints(BrandFillTokens.angleDeg, width, height), [width, height])
  return (
    <View testID="brand-fill" pointerEvents="none" style={{ width, height }}>
      <LinearGradient
        colors={BrandFillTokens.bar}
        locations={BrandFillTokens.locations}
        start={start}
        end={end}
        style={StyleSheet.absoluteFill}
      />
      <View style={s.waves}>
        <BrandWaves width={width} height={WAVES_H} />
      </View>
    </View>
  )
})

const s = StyleSheet.create({
  waves: { position: 'absolute', start: 0, end: 0, bottom: 0, height: WAVES_H },
})
