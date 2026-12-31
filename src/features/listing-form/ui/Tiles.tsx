import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { FormTypography, Typography } from '../../../constants/typography'
import type { Choice } from '../form/types'
import { ChoiceButton } from './ChoiceButton'
import type { ChoiceProps } from './ChoiceButton'
import { chosenShadow, FIELD_EDGE, look } from './look'
import { Tick } from './Tick'

interface TilesProps extends Omit<ChoiceProps, 'value'> {
  /** One chosen value, or the list of them where several may be. */
  value: string | readonly string[]
  columns: number
  /** The tall tiles of a section's categories, their drawings in the brand's colour. */
  isCategory?: boolean
  /** A last tile that opens the rest of the list. */
  more?: { label: string; onPress: () => void }
}

/**
 * Choices in a grid. What a choice carries decides how it is drawn: a colour as a round swatch,
 * a picture in a tinted card, and an icon or a word alone filled when chosen.
 */
export function Tiles({ name, options, value, onSelect, hasError, columns, isCategory, more }: TilesProps) {
  const isSwatches = options.some((option) => option.hex)
  const cell = [isSwatches ? s.swatchCell : s.cell, { width: `${100 / columns}%` as const }]
  return (
    <View style={isSwatches ? s.swatches : s.grid}>
      {options.map((option) => (
        <View key={option.value} style={cell}>
          <Tile
            name={name}
            option={option}
            isOn={typeof value === 'string' ? option.value === value : value.includes(option.value)}
            hasError={hasError}
            isCategory={isCategory}
            onSelect={onSelect}
          />
        </View>
      ))}
      {more ? (
        <View style={cell}>
          <Pressable testID={`more-${name}`} accessibilityRole="button" onPress={more.onPress} style={[s.tile, s.wordTile, s.row]}>
            <Text style={s.choiceWord}>{more.label}</Text>
            <FormIcon name="down" size={14} color={Colors.cardTitle} />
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
  isCategory?: boolean
  onSelect: (value: string) => void
}

function Tile({ name, option, isOn, hasError, isCategory, onSelect }: TileProps) {
  const isPicture = Boolean(option.image)
  const isFilled = isOn && !isPicture && !option.hex
  // A word alone, such as a year, is a shorter tile with larger words than one that carries a drawing.
  const isWord = !isPicture && !option.icon && !option.hex
  const lookOf = () => {
    if (option.hex) return s.bare
    return [
      s.tile,
      option.icon ? s.iconTile : null,
      isCategory && s.categoryTile,
      isPicture && s.pictureTile,
      isWord && s.wordTile,
      isFilled && s.filled,
      isFilled && isWord && chosenShadow,
      isOn && isPicture && s.tinted,
      hasError && look.wrong,
    ]
  }
  return (
    <ChoiceButton name={name} value={option.value} isOn={isOn} onSelect={onSelect} accessibilityLabel={option.label} style={lookOf()}>
      {isOn && isPicture ? <Tick size={17} /> : null}
      {option.image ? <Image source={option.image} style={s.image} resizeMode="contain" /> : null}
      {option.icon ? <FormIcon name={option.icon} size={22} color={iconInk(isFilled, isCategory)} /> : null}
      {option.hex ? <Swatch hex={option.hex} isOn={isOn} /> : null}
      <Text
        style={[
          option.hex ? s.swatchWord : isWord ? s.choiceWord : s.word,
          option.icon && s.bodyInk,
          isCategory && s.categoryWord,
          isOn && !isWord && s.wordOn,
          isFilled && s.wordFilled,
          isOn && option.hex && s.swatchWordOn,
        ]}
        numberOfLines={2}
      >
        {option.label}
      </Text>
    </ChoiceButton>
  )
}

const iconInk = (isFilled: boolean, isCategory: boolean | undefined) => {
  if (isFilled) return Colors.white
  return isCategory ? Colors.primaryStrong : Colors.cardBody
}

/** A light colour takes a dark mark. */
const isLight = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))
  return 0.299 * r + 0.587 * g + 0.114 * b > 160
}

function Swatch({ hex, isOn }: { hex: string; isOn: boolean }) {
  return (
    <View style={[s.swatch, { backgroundColor: hex }, isOn && s.swatchOn]}>
      {isOn ? <FormIcon name="check" size={16} stroke={3} color={isLight(hex) ? Colors.cardTitle : Colors.white} /> : null}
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
  categoryTile: { minHeight: 92, gap: 6, paddingVertical: Spacing.space2, borderRadius: 18 },
  categoryWord: { ...FormTypography.caption.bold },
  filled: { borderColor: Colors.primaryStrong, backgroundColor: Colors.primaryStrong },
  wordTile: { borderRadius: 14, borderWidth: 1.2 },
  pictureTile: { paddingTop: 8, paddingHorizontal: 6 },
  choiceWord: { ...FormTypography.choice.bold, color: Colors.cardTitle, textAlign: 'center' },
  bodyInk: { color: Colors.cardBody },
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
    borderColor: Colors.formSwatchEdge,
  },
  swatchOn: { boxShadow: `0px 0px 0px 2px ${Colors.white}, 0px 0px 0px 4px ${Colors.primaryStrong}` },
  word: { ...Typography.small.bold, color: Colors.cardTitle, textAlign: 'center' },
  wordOn: { ...Typography.small.heavy, color: Colors.primaryStrong },
  wordFilled: { color: Colors.white },
  swatchWord: { ...FormTypography.swatch.regular, color: Colors.cardSecondary, textAlign: 'center' },
  swatchWordOn: { ...FormTypography.swatch.heavy, color: Colors.cardTitle },
})
