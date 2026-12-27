import React from 'react'
import Svg, { Circle, Path } from 'react-native-svg'
import { BROWSE } from '../../browseTokens'

const { buttonIcon: SIZE } = BROWSE.search

/** Two sliders, as the prototype draws them. The icon set has three. */
export function FilterIcon({ color }: { color: string }) {
  return (
    <Svg width={SIZE} height={SIZE} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round">
      <Path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
      <Circle cx={16} cy={7} r={2.5} />
      <Circle cx={8} cy={17} r={2.5} />
    </Svg>
  )
}
