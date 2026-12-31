import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { Choice } from '../form/types'
import type { ChoiceProps } from './ChoiceCards'

interface TilesProps extends Omit<ChoiceProps, 'value'> {
  /** One chosen value, or the list of them where several may be. */
  value: string | readonly string[]
  columns: number
  /** A last tile that opens the rest of the list. */
  more?: { label: string; onPress: () => void }
}

/** Choices in a grid: a picture, an icon or a colour over its word, or the word alone. */
export function Tiles({ name, options, value, onSelect, hasError, columns, more }: TilesProps) {
  const width = { width: `${100 / columns}%` as const }
  return (
    <View style={s.grid}>
      {options.map((option) => (
        <View key={option.value} style={[s.cell, width]}>
          <Tile name={name} option={option} isOn={typeof value === 'string' ? option.value === value : value.includes(option.value)} hasError={hasError} onSelect={onSelect} />
        </View>
      ))}
      {more ? (
        <View style={[s.cell, width]}>
          <Pressable testID={`more-${name}`} accessibilityRole="button" onPress={more.onPress} style={s.tile}>
            <Ionicons name="chevron-down" size={18} color={Colors.textMuted} />
            <Text style={s.word}>{more.label}</Text>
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
  return (
    <Pressable
      testID={`choice-${name}-${option.value}`}
      accessibilityRole="button"
      accessibilityLabel={option.label}
      accessibilityState={{ selected: isOn }}
      onPress={() => onSelect(option.value)}
      style={[s.tile, isOn && s.tileOn, hasError && s.tileError]}
    >
      {option.image ? <Image source={option.image} style={s.image} resizeMode="contain" /> : null}
      {option.icon ? <Ionicons name={option.icon} size={22} color={isOn ? Colors.primaryStrong : Colors.textMuted} /> : null}
      {option.hex ? (
        <View style={[s.swatch, { backgroundColor: option.hex }, isOn && s.swatchOn]} />
      ) : null}
      <Text style={[s.word, isOn && s.wordOn]} numberOfLines={2}>
        {option.label}
      </Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -Spacing.space1, rowGap: Spacing.space2 },
  cell: { paddingHorizontal: Spacing.space1 },
  tile: {
    flexGrow: 1,
    minHeight: Spacing.touch,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space1,
    paddingVertical: Spacing.space2,
    paddingHorizontal: Spacing.space1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  tileOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.paleMint },
  tileError: { borderColor: Colors.error },
  image: { width: '100%', height: 40 },
  swatch: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: Colors.neutralBorder },
  swatchOn: { borderWidth: 3, borderColor: Colors.primaryStrong },
  word: { ...Typography.small.bold, color: Colors.text, textAlign: 'center' },
  wordOn: { color: Colors.primaryStrong },
})
