import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { Choice } from '../form/types'
import type { ChoiceProps } from './ChoiceCards'
import { chosenShadow, FIELD_EDGE, look } from './look'
import { Tick } from './Tick'

interface TilesProps extends ChoiceProps {
  columns: number
  /** A last tile that opens the rest of the list. */
  more?: { label: string; onPress: () => void }
}

/**
 * Choices in a grid. What a choice carries decides how it is drawn: a colour as a round swatch,
 * a picture in a tinted card, and an icon or a word alone filled when chosen.
 */
export function Tiles({ name, options, value, onSelect, hasError, columns, more }: TilesProps) {
  const isSwatches = options.some((option) => option.hex)
  const cell = [isSwatches ? s.swatchCell : s.cell, { width: `${100 / columns}%` as const }]
  return (
    <View style={isSwatches ? s.swatches : s.grid}>
      {options.map((option) => (
        <View key={option.value} style={cell}>
          <Tile name={name} option={option} isOn={option.value === value} hasError={hasError} onSelect={onSelect} />
        </View>
      ))}
      {more ? (
        <View style={cell}>
          <Pressable testID={`more-${name}`} accessibilityRole="button" onPress={more.onPress} style={[s.tile, s.row]}>
            <Text style={s.word}>{more.label}</Text>
            <Ionicons name="chevron-down" size={14} color={Colors.cardTitle} />
          </Pressable>
        </View>
      ) : null}
    </View>
  )
}

interface TileProps {
  name: string
  option: Choice
  isOn: boolean
  hasError?: boolean
  onSelect: (value: string) => void
}

function Tile({ name, option, isOn, hasError, onSelect }: TileProps) {
  const isPicture = Boolean(option.image)
  const isFilled = isOn && !isPicture && !option.hex
  const lookOf = () => {
    if (option.hex) return s.bare
    return [s.tile, option.icon ? s.iconTile : null, isFilled && s.filled, isOn && isPicture && s.tinted, hasError && look.wrong]
  }
  return (
    <Pressable
      testID={`choice-${name}-${option.value}`}
      accessibilityRole="button"
      accessibilityLabel={option.label}
      accessibilityState={{ selected: isOn }}
      onPress={() => onSelect(option.value)}
      style={lookOf()}
    >
      {isOn && isPicture ? <Tick size={17} /> : null}
      {option.image ? <Image source={option.image} style={s.image} resizeMode="contain" /> : null}
      {option.icon ? <Ionicons name={option.icon} size={22} color={isFilled ? Colors.white : Colors.cardBody} /> : null}
      {option.hex ? <Swatch hex={option.hex} isOn={isOn} /> : null}
      <Text
        style={[option.hex ? s.swatchWord : s.word, isOn && s.wordOn, isFilled && s.wordFilled, isOn && option.hex && s.swatchWordOn]}
        numberOfLines={2}
      >
        {option.label}
      </Text>
    </Pressable>
  )
}

/** A light colour takes a dark mark. */
const isLight = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))
  return 0.299 * r + 0.587 * g + 0.114 * b > 160
}

function Swatch({ hex, isOn }: { hex: string; isOn: boolean }) {
  return (
    <View style={[s.swatch, { backgroundColor: hex }, isOn && s.swatchOn]}>
      {isOn ? <Ionicons name="checkmark" size={18} color={isLight(hex) ? Colors.cardTitle : Colors.white} /> : null}
    </View>
  )
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -Spacing.space1, rowGap: Spacing.space2 },
  cell: { paddingHorizontal: Spacing.space1 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -1, rowGap: 6 },
  swatchCell: { paddingHorizontal: 1 },
  tile: {
    flexGrow: 1,
    minHeight: Spacing.touch,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 6,
    paddingHorizontal: Spacing.space1,
    borderRadius: Radius.lg,
    borderWidth: FIELD_EDGE,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  row: { flexDirection: 'row', gap: Spacing.space1 },
  iconTile: { minHeight: 72 },
  filled: { borderColor: Colors.primaryStrong, backgroundColor: Colors.primaryStrong, ...chosenShadow },
  tinted: { borderColor: Colors.primaryStrong, backgroundColor: Colors.formTint },
  bare: { alignItems: 'center', gap: 3, minHeight: 54 },
  image: { width: '100%', height: 44 },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.neutralBorder,
  },
  swatchOn: { boxShadow: `0px 0px 0px 2px ${Colors.white}, 0px 0px 0px 4px ${Colors.primaryStrong}` },
  word: { ...Typography.small.bold, color: Colors.cardTitle, textAlign: 'center' },
  wordOn: { ...Typography.small.heavy, color: Colors.primaryStrong },
  wordFilled: { color: Colors.white },
  swatchWord: { ...Typography.micro.regular, color: Colors.cardSecondary, textAlign: 'center' },
  swatchWordOn: { ...Typography.micro.heavy, color: Colors.cardTitle },
})
