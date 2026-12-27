import React, { useState } from 'react'
import { StyleSheet, Text, View, type AccessibilityActionEvent } from 'react-native'
import MultiSlider from '@ptomasroos/react-native-multi-slider'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { createShadow } from '../../../../constants/shadows'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import type { Range } from '../../model/filters'
import { rangeLabel, type Measure } from '../../model/ranges'
import type { SliderScale } from '../../model/section'
import { rowStyles } from './rowStyles'

const THUMB = 26
const TRACK = 4
const HEIGHT = 34

type Ends = readonly [low: number, high: number]

/** An end left at the slider's own end asks for nothing. */
function rangeOf([low, high]: Ends, { min, max }: SliderScale): Range | undefined {
  if (low <= min && high >= max) return undefined
  return [low <= min ? null : low, high >= max ? null : high]
}

interface SliderRowProps {
  name: string
  measure: Measure
  scale: SliderScale
  value: Range | undefined
  onChange: (value: Range | undefined) => void
}

/** From one number to another, by two thumbs. The words follow the finger, and the filter changes when it lifts. */
export function SliderRow({ name, measure, scale, value, onChange }: SliderRowProps) {
  const { min, max, step } = scale
  const chosen: Ends = [Math.max(min, value?.[0] ?? min), Math.min(max, value?.[1] ?? max)]
  const [dragged, setDragged] = useState<Ends | null>(null)
  const [width, setWidth] = useState(0)
  const ends = dragged ?? chosen
  const range = rangeOf(ends, scale)
  const words = range ? rangeLabel(range, measure) : T.all

  const finish = ([low, high]: number[]) => {
    setDragged(null)
    onChange(rangeOf([low, high], scale))
  }
  const nudge = (end: 0 | 1) => ({ nativeEvent }: AccessibilityActionEvent) => {
    const by = nativeEvent.actionName === 'increment' ? step : -step
    // A range that was tapped ends between two steps.
    const next = Math.min(max, Math.max(min, Math.round((ends[end] + by) / step) * step))
    if (end === 0 ? next < ends[1] : next > ends[0]) finish(end === 0 ? [next, ends[1]] : [ends[0], next])
  }

  return (
    <View style={rowStyles.block} testID={`browse-slider-${measure}`}>
      <View style={s.head}>
        <Text style={rowStyles.name} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {name}
        </Text>
        <Text style={[rowStyles.value, rowStyles.valueOn]} maxFontSizeMultiplier={CardSystem.maxFontScale} testID={`browse-slider-${measure}-words`}>
          {words}
        </Text>
      </View>
      <View style={s.slider} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
        {width > 0 && (
          <MultiSlider
            values={[...ends]}
            min={min}
            max={max}
            step={step}
            sliderLength={width - THUMB}
            snapped
            allowOverlap={false}
            onValuesChange={([low, high]) => setDragged([low, high])}
            onValuesChangeFinish={finish}
            customMarker={Thumb}
            containerStyle={s.track}
            trackStyle={s.line}
            selectedStyle={s.lineOn}
            unselectedStyle={s.lineOff}
          />
        )}
        <View style={s.readers} pointerEvents="none">
          <EndReader name={T.from(name)} now={ends[0]} scale={scale} onAction={nudge(0)} />
          <EndReader name={T.to(name)} now={ends[1]} scale={scale} onAction={nudge(1)} />
        </View>
      </View>
    </View>
  )
}

const Thumb = () => <View style={s.thumb} />

interface EndReaderProps {
  name: string
  now: number
  scale: SliderScale
  onAction: (event: AccessibilityActionEvent) => void
}

/** One end of the slider for a screen reader, which cannot drag a thumb. */
const EndReader = ({ name, now, scale: { min, max }, onAction }: EndReaderProps) => (
  <View
    style={s.reader}
    accessible
    accessibilityRole="adjustable"
    accessibilityLabel={name}
    accessibilityValue={{ min, max, now }}
    accessibilityActions={STEPS}
    onAccessibilityAction={onAction}
  />
)
const STEPS = [{ name: 'increment' }, { name: 'decrement' }]

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  slider: { height: HEIGHT, marginTop: 6, alignItems: 'center', justifyContent: 'center' },
  track: { height: HEIGHT },
  line: { height: TRACK, borderRadius: TRACK / 2 },
  lineOn: { backgroundColor: Colors.primaryStrong },
  lineOff: { backgroundColor: Colors.homeEdge },
  thumb: {
    width: THUMB,
    height: THUMB,
    marginTop: TRACK,
    borderRadius: THUMB / 2,
    borderWidth: 3,
    borderColor: Colors.primaryStrong,
    backgroundColor: Colors.white,
    ...createShadow({ color: Colors.barShadow, offsetY: 2, opacity: 0.2, radius: 3, elevation: 3 }),
  },
  readers: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  reader: { flex: 1 },
})
