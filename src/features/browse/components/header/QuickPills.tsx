import React from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, { type SharedValue } from 'react-native-reanimated'
import { useDropBar } from '../../../../components/ui/motion/useDropBar'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { createShadow } from '../../../../constants/shadows'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'
import type { Pill } from '../../model/pills'

const { quick: QUICK, pinned: PINNED, touch: TOUCH } = BROWSE

interface QuickPillsProps {
  pills: readonly Pill[]
  isShown: SharedValue<boolean>
  onOpen: (key: Pill['key']) => void
  onClear: (key: Pill['key']) => void
}

/** The section's quick filters, sliding down under the pinned header once the page scrolls. */
export const QuickPills = React.memo(function QuickPills({ pills, isShown, onOpen, onClear }: QuickPillsProps) {
  const style = useDropBar(isShown, QUICK)
  return (
    <Animated.View style={[s.bar, style]} testID="browse-quick-filters">
      <ScrollView
        horizontal
        testID="browse-quick-strip"
        style={s.strip}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.row}
      >
        {pills.map((pill) => (
          <QuickPill key={pill.key} pill={pill} onOpen={onOpen} onClear={onClear} />
        ))}
      </ScrollView>
    </Animated.View>
  )
})

function QuickPill({ pill, onOpen, onClear }: { pill: Pill } & Pick<QuickPillsProps, 'onOpen' | 'onClear'>) {
  const { key, name, value, isSwitch } = pill
  const isOn = value !== null
  const hasCross = isOn && !isSwitch
  return (
    <View style={[s.pill, isOn && s.pillOn]}>
      <Pressable
        testID={`browse-pill-${key}`}
        style={[s.open, hasCross && s.openOn]}
        onPress={() => onOpen(key)}
        hitSlop={TOUCH.quick}
        accessibilityRole="button"
        accessibilityLabel={hasCross ? `${name}، ${value}` : name}
        accessibilityState={{ selected: isOn }}
      >
        <Text style={[s.text, isOn && s.textOn]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {value ?? name}
        </Text>
        {!isOn && !isSwitch && <Ionicons name="chevron-down" size={12} color={Colors.cardSecondary} />}
      </Pressable>
      {hasCross && (
        <Pressable
          testID={`browse-pill-${key}-clear`}
          style={s.clear}
          onPress={() => onClear(key)}
          hitSlop={TOUCH.quick}
          accessibilityRole="button"
          accessibilityLabel={T.takeOff(name)}
        >
          <Ionicons name="close" size={14} color={Colors.white} />
        </Pressable>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: PINNED.height,
    start: 0,
    end: 0,
    height: QUICK.height,
    backgroundColor: Colors.cardMintSurface,
    ...createShadow({ color: Colors.barShadow, offsetY: 6, opacity: 0.08, radius: 6, elevation: 3 }),
  },
  strip: { height: QUICK.strip, flexGrow: 0, flexShrink: 0 },
  row: { gap: QUICK.gap, paddingHorizontal: BROWSE.side, paddingTop: (QUICK.height - QUICK.pill) / 2 },
  pill: {
    height: QUICK.pill,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: QUICK.pill / 2,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
  pillOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.primaryStrong },
  open: { height: '100%', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: QUICK.side },
  openOn: { paddingEnd: 4 },
  clear: { height: '100%', justifyContent: 'center', paddingStart: 6, paddingEnd: 12 },
  text: { ...QUICK.text, color: Colors.cardBody, writingDirection: 'rtl' },
  textOn: { color: Colors.white },
})
