import React, { useCallback, useId, useMemo, useState } from 'react'
import { I18nManager, Platform, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Defs, LinearGradient as SvgGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg'
import { BrandFillTokens, type BrandFillEdge } from '../../constants/gradients'

/** Where the two waves sit on a brand surface. */
export type BrandWavesLayout =
  /** One full-width band of the given height on the bottom edge (the header). */
  | { kind: 'band'; height: number }
  /** The drawing stretched over the whole box (the browse bar). */
  | { kind: 'full' }
  /**
   * Two copies at the box's height and the bar's proportions (`ratio` x height), pulled
   * outward by `left` and `right` x height on the screen's left and right, so only the
   * light band shows at one end and the bright corner at the other (the small pieces).
   */
  | { kind: 'ends'; ratio: number; left: number; right: number }

/** The header: one band, full width x 50, on its bottom edge (prototype `.sq-teal-fill`). */
export const HEADER_WAVES: BrandWavesLayout = { kind: 'band', height: 50 }
/** The browse bar: the drawing over the whole bar. */
export const BAR_WAVES: BrandWavesLayout = { kind: 'full' }
/** The categories icon squares: the bar's proportions (360 / 44), 1.1 x height outward. */
export const ICON_WAVES: BrandWavesLayout = { kind: 'ends', ratio: 8.2, left: 1.1, right: 1.1 }
/** The bottom bar's marble pieces: laid across the width (17.5 x height), 2.2 and 2 x height outward. */
export const MARBLE_WAVES: BrandWavesLayout = { kind: 'ends', ratio: 17.5, left: 2.2, right: 2 }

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
  // Both copies are the whole drawing; the box clips each to its own end, so the copy on the
  // screen's left shows the drawing's left end and the other its right end. The app's RTL turns
  // the `left` style into the screen's right, so the two offsets swap with it.
  const w = height * layout.ratio
  const toLeft = -height * layout.left
  const toRight = -height * layout.right
  const rtl = I18nManager.isRTL
  return (
    <>
      <View style={[s.copy, { width: w, height, left: rtl ? toRight : toLeft }]}>
        <BrandWaves width={w} height={height} />
      </View>
      <View style={[s.copy, { width: w, height, right: rtl ? toLeft : toRight }]}>
        <BrandWaves width={w} height={height} />
      </View>
    </>
  )
}

/** The marble's glass sheen: one static drawing over the fill (prototype `--hc-glass-sheen`). */
const MarbleSheen = React.memo(function MarbleSheen({ width, height }: { width: number; height: number }) {
  const id = useId().replace(/[^A-Za-z0-9_-]/g, '')
  const m = BrandFillTokens.marble
  return (
    <View style={[StyleSheet.absoluteFill, { opacity: m.sheenOpacity }]} pointerEvents="none">
      <Svg width={width} height={height}>
        <Defs>
          <SvgGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1">
            {m.sheenTop.map(([offset, opacity]) => (
              <Stop key={offset} offset={String(offset)} stopColor={m.sheenColor} stopOpacity={opacity} />
            ))}
          </SvgGradient>
          {m.sheenGlows.map((g, i) => (
            <RadialGradient key={i} id={`${id}g${i}`} cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} fx={g.cx} fy={g.cy}>
              <Stop offset="0" stopColor={m.sheenColor} stopOpacity={g.opacity} />
              <Stop offset={String(g.end)} stopColor={m.sheenColor} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {/* CSS paints its first layer on top, so the glows go down first and the top light last. */}
        {m.sheenGlows.map((_, i) => (
          <Rect key={i} width={width} height={height} fill={`url(#${id}g${m.sheenGlows.length - 1 - i})`} />
        ))}
        <Rect width={width} height={height} fill={`url(#${id}t)`} />
      </Svg>
    </View>
  )
})

/** `bar`: the browse button's own fill at full strength. `marble`: the bottom bar's marble glass. */
export type BrandFillTone = 'bar' | 'marble'

export interface BrandFillProps {
  /** Leave out to take the width the parent gives (measured once, then again only if it changes). */
  width?: number
  height: number
  waves: BrandWavesLayout
  tone?: BrandFillTone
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
 * its two waves, as one static layer, or the same drawing as marble glass. It
 * draws once and never animates; a parent moves or fades it.
 */
export const BrandFill = React.memo(function BrandFill({
  width,
  height,
  waves,
  tone = 'bar',
  radius = 0,
  edge,
  style,
  children,
  testID = 'brand-fill',
}: BrandFillProps) {
  const [measured, setMeasured] = useState(0)
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width
    setMeasured((prev) => (Math.abs(prev - w) < 0.5 ? prev : w))
  }, [])
  const w = width ?? measured
  const { start, end } = useMemo(() => gradientPoints(BrandFillTokens.angleDeg, w, height), [w, height])
  const rim = edge ? BrandFillTokens.edges[edge] : null
  const marble = tone === 'marble'
  return (
    <View
      testID={testID}
      pointerEvents={children ? 'box-none' : 'none'}
      onLayout={width == null ? onLayout : undefined}
      style={[{ width, height, borderRadius: radius }, rim && { boxShadow: rim.outer }, style]}
    >
      {w > 0 ? (
        <View style={[s.clip, { borderRadius: radius }]} pointerEvents="none">
          <View
            style={[StyleSheet.absoluteFill, marble && { opacity: BrandFillTokens.marble.opacity }]}
            // One layer at 88%, not the fill and the waves each at 88% (Android fades children one by one).
            needsOffscreenAlphaCompositing={marble && Platform.OS === 'android'}
            renderToHardwareTextureAndroid={marble}
          >
            <LinearGradient
              colors={marble ? BrandFillTokens.marble.colors : BrandFillTokens.bar}
              locations={BrandFillTokens.locations}
              start={start}
              end={end}
              style={StyleSheet.absoluteFill}
            />
            <Waves layout={waves} width={w} height={height} />
          </View>
          {marble ? <MarbleSheen width={w} height={height} /> : null}
        </View>
      ) : null}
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
