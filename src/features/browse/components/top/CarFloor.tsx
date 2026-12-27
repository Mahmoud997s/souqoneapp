import React, { memo } from 'react'
import { StyleSheet } from 'react-native'
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg'
import { Colors } from '../../../../constants/colors'
import { BROWSE } from '../../browseTokens'

const { width: TILE } = BROWSE.visual.photo
const REST = { id: 'floor', top: 48, height: 11, side: 8, middle: 0.3, half: { at: 0.6, opacity: 0.1 }, color: Colors.browseFloor }
const CHOSEN = { id: 'floor-on', top: 47, height: 14, side: 4, middle: 0.55, half: { at: 0.62, opacity: 0.22 }, color: Colors.primaryStrong }

/** The soft shadow a picture stands on, larger and in the brand's colour under the chosen one. */
export const CarFloor = memo(function CarFloor({ isOn }: { isOn: boolean }) {
  const { id, top, height, side, middle, half, color } = isOn ? CHOSEN : REST
  const width = TILE - 2 * side
  return (
    <Svg width={width} height={height} style={[s.floor, { top, start: side }]}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset={0} stopColor={color} stopOpacity={middle} />
          <Stop offset={half.at} stopColor={color} stopOpacity={half.opacity} />
          <Stop offset={1} stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width / 2} cy={height / 2} rx={width / 2} ry={height / 2} fill={`url(#${id})`} />
    </Svg>
  )
})

const s = StyleSheet.create({ floor: { position: 'absolute' } })
