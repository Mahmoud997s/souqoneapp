import React from 'react'
import Svg, { Circle, Path } from 'react-native-svg'

/** Two sliders, as the prototype draws them. The icon set has three. */
export function FilterIcon({ color, size }: { color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round">
      <Path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
      <Circle cx={16} cy={7} r={2.5} />
      <Circle cx={8} cy={17} r={2.5} />
    </Svg>
  )
}
