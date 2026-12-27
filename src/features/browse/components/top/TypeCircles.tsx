import React, { memo } from 'react'
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'
import { IconRing } from '../../../../components/ui/IconRing'
import { PhotoGlow } from '../../../../components/ui/motion/PhotoGlow'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { createShadow } from '../../../../constants/shadows'
import { Fonts } from '../../../../constants/typography'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'
import { circleFit } from '../../model/circleFit'
import { isSameValue } from '../../model/filterRules'
import type { ChoiceKey, Filters } from '../../model/filters'
import type { Circle, CircleLink } from '../../model/section'
import { LinkBadge } from './LinkBadge'

const { circles: CIRCLES } = BROWSE
const ALL_ICON = 'view-grid'

interface TypeCirclesProps {
  options: readonly Circle[]
  /** Stands last, and leads to another section. */
  link?: CircleLink
  filters: Filters
  /** How far the light over the circles has gone. */
  glow: SharedValue<number>
  /** On, or off when it is on already. */
  onToggle: (key: ChoiceKey, value: string) => void
  /** Takes off whatever the circles set. */
  onAll: () => void
}

/** The section's main choices, as circles. A chosen one, tapped again, is off. */
export const TypeCircles = memo(function TypeCircles({ options, link, filters, glow, onToggle, onAll }: TypeCirclesProps) {
  const { gap, size, icon: iconSize } = circleFit(options.length + (link ? 2 : 1), useWindowDimensions().width)
  const shape = { size, iconSize, glow }
  const isAll = options.every(({ key }) => filters[key] === undefined)
  return (
    <View style={[s.row, { gap }]} testID="browse-circles">
      <RoundChoice {...shape} id="all" label={T.all} icon={ALL_ICON} isOn={isAll} onPress={onAll} />
      {options.map(({ key, value, label, icon }) => (
        <RoundChoice
          key={value}
          {...shape}
          id={value}
          label={label}
          icon={icon}
          isOn={isSameValue(filters[key], value)}
          onPress={() => onToggle(key, value)}
        />
      ))}
      {link && <RoundChoice {...shape} id={link.value} label={link.label} icon={link.icon} isLink onPress={link.open} />}
    </View>
  )
})

interface RoundChoiceProps extends Pick<Circle, 'label' | 'icon'> {
  id: string
  size: number
  iconSize: number
  glow: SharedValue<number>
  isOn?: boolean
  isLink?: boolean
  onPress: () => void
}

function RoundChoice({ id, label, icon, size, iconSize, glow, isOn = false, isLink = false, onPress }: RoundChoiceProps) {
  const round = { width: size, height: size, borderRadius: size / 2 }
  return (
    <Pressable
      testID={`browse-circle-${id}`}
      style={({ pressed }) => [s.choice, { width: size }, pressed && s.pressed]}
      onPress={onPress}
      accessibilityRole={isLink ? 'link' : 'button'}
      accessibilityLabel={label}
      accessibilityState={isLink ? undefined : { selected: isOn }}
    >
      <View style={[round, isOn && s.raised]}>
        <View style={[round, s.clip]}>
          <IconRing icon={icon} size={size} iconSize={iconSize} edge={CIRCLES.edge} isSelected={isOn} />
          <PhotoGlow testID="browse-circle-glow" progress={glow} width={size} height={size} />
        </View>
        {isLink && <LinkBadge />}
      </View>
      <Text style={[s.label, isOn && s.labelOn]} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {label}
      </Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingTop: CIRCLES.top,
    paddingHorizontal: BROWSE.side,
    paddingBottom: CIRCLES.after,
  },
  choice: { alignItems: 'center', gap: CIRCLES.labelGap },
  pressed: { transform: [{ scale: 0.95 }] },
  clip: { overflow: 'hidden' },
  raised: createShadow({ color: Colors.primaryStrong, offsetY: 5, opacity: 0.35, radius: 5, elevation: 4, tintAndroid: true }),
  label: { ...CIRCLES.label, color: Colors.cardTitle, textAlign: 'center', writingDirection: 'rtl' },
  labelOn: { fontFamily: Fonts.heavy, color: Colors.primaryStrong },
})
