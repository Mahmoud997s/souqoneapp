import React, { useId, useMemo } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg'
import { BrandFillTokens, type BrandFillEdge } from '../../constants/gradients'

/** Where the two waves sit on a brand surface. */
export type BrandWavesLayout =
  /** One full-width band of the given height on the bottom edge (the header). */
  | { kind: 'band'; height: number }
  /** The drawing stretched over the whole box (the browse bar). */
  | { kind: 'full' }
  /**
   * Two copies at the box's height and the bar's proportions (`ratio` x height), pulled
   * `offset` x height outward, so only the light band shows at one end and the bright
   * corner at the other (the small pieces: icon squares).
   */
  | { kind: 'ends'; ratio: number; offset: number }

/** The header: one band, full width x 50, on its bottom edge (prototype `.sq-teal-fill`). */
export const HEADER_WAVES: BrandWavesLayout = { kind: 'band', height: 50 }
/** The browse bar: the drawing over the whole bar. */
export const BAR_WAVES: BrandWavesLayout = { kind: 'full' }
/** The categories icon squares: the bar's proportions (360 / 44), 1.1 x height outward. */
export const ICON_WAVES: BrandWavesLayout = { kind: 'ends', ratio: 8.2, offset: 1.1 }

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

/** The waves placed per layout (physical left and right, as the prototype draws them). */
function Waves({ layout, width, height }: { layout: BrandWavesLayout; width: number; height: number }) {
  if (layout.kind === 'band') {
    return (
      <View style={[s.band, { height: layout.height }]}>
        <BrandWaves width={width} height={layout.height} />
      </View>
    )
  }
  if (layout.kind === 'full') return <BrandWaves width={width} height={height} />
  // Both copies are the whole drawing; the box clips each to its own end. Mirrored by the
  // app's RTL or not, one shows the drawing's left end at the left and the other its right end.
  const w = height * layout.ratio
  const out = -height * layout.offset
  return (
    <>
      <View style={[s.copy, { width: w, height, left: out }]}>
        <BrandWaves width={w} height={height} />
      </View>
      <View style={[s.copy, { width: w, height, right: out }]}>
        <BrandWaves width={w} height={height} />
      </View>
    </>
  )
}

export interface BrandFillProps {
  width: number
  height: number
  waves: BrandWavesLayout
  radius?: number
  /** A rim and its shadows for a small piece (BrandFillTokens.edges). */
  edge?: BrandFillEdge
  style?: StyleProp<ViewStyle>
  /** Drawn over the fill (a glyph, a label). */
  children?: React.ReactNode
  testID?: string
}

/**
 * The smart home's one brand colour surface: the browse button's gradient with
 * its two waves, as one static layer. It draws once and never animates; a parent
 * moves or fades it.
 */
export const BrandFill = React.memo(function BrandFill({
  width,
  height,
  waves,
  radius = 0,
  edge,
  style,
  children,
  testID = 'brand-fill',
}: BrandFillProps) {
  const { start, end } = useMemo(() => gradientPoints(BrandFillTokens.angleDeg, width, height), [width, height])
  const rim = edge ? BrandFillTokens.edges[edge] : null
  return (
    <View
      testID={testID}
      pointerEvents={children ? 'box-none' : 'none'}
      style={[{ width, height, borderRadius: radius }, rim && { boxShadow: rim.outer }, style]}
    >
      <View style={[s.clip, { borderRadius: radius }]} pointerEvents="none">
        <LinearGradient
          colors={BrandFillTokens.bar}
          locations={BrandFillTokens.locations}
          start={start}
          end={end}
          style={StyleSheet.absoluteFill}
        />
        <Waves layout={waves} width={width} height={height} />
      </View>
      {rim ? (
        <View
          testID={`${testID}-edge`}
          pointerEvents="none"
          style={[
            s.clip,
            { borderRadius: radius, borderWidth: rim.borderWidth, borderColor: rim.borderColor, boxShadow: rim.inner },
          ]}
        />
      ) : null}
      {children}
    </View>
  )
})

const s = StyleSheet.create({
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  band: { position: 'absolute', start: 0, end: 0, bottom: 0 },
  copy: { position: 'absolute', top: 0 },
})
