import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { createShadow } from '../../constants/shadows'
import { WHITE_BAR } from '../../constants/whiteBar'
import { PressHaptics } from '../../utils/pressHaptics'
import { unreadNumber } from '../../utils/unreadNumber'

type IconName = React.ComponentProps<typeof Ionicons>['name']

interface WhiteBarTabProps {
  id: string
  label: string
  icon: IconName
  restIcon: IconName
  selected: boolean
  unread: number
  onPress: () => void
}

/** One tab: its icon alone at rest; selected, a mint pill with the filled icon over the tab's name. */
export function WhiteBarTab({ id, label, icon, restIcon, selected, unread, onPress }: WhiteBarTabProps) {
  const count = unreadNumber(unread)
  return (
    <Pressable
      testID={`tab-${id}`}
      onPress={onPress}
      onPressIn={PressHaptics.tab}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={unread > 0 ? `${label}، ${count} غير مقروءة` : label}
      style={({ pressed }) => [s.tab, selected && s.tabSelected, pressed && s.pressed]}
    >
      {selected ? <View style={s.pill} /> : null}
      <View>
        <Ionicons name={selected ? icon : restIcon} size={24} color={selected ? Colors.primaryStrong : Colors.barIcon} />
        {unread > 0 ? (
          <View style={s.badge} testID={`tab-${id}-badge`}>
            <Text style={s.badgeText} numberOfLines={1}>
              {count}
            </Text>
          </View>
        ) : null}
      </View>
      {selected ? <BarLabel>{label}</BarLabel> : null}
    </Pressable>
  )
}

/** The add button: a round one that rises above the bar, over its name. */
export function WhiteBarAddButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      testID="tab-add"
      // A section's form opener takes its own argument, never the press event.
      onPress={() => onPress()}
      onPressIn={PressHaptics.primary}
      hitSlop={{ top: WHITE_BAR.addRise }}
      accessibilityRole="button"
      accessibilityLabel="أضف إعلان"
      style={s.tab}
    >
      {({ pressed }) => (
        <>
          <View style={[s.add, pressed && s.pressed]}>
            <Ionicons name="add" size={28} color={Colors.white} />
          </View>
          <BarLabel>أضف</BarLabel>
        </>
      )}
    </Pressable>
  )
}

/** One line in a slot of fixed size, so a larger system font grows it only a little. */
function BarLabel({ children }: { children: string }) {
  return (
    <Text style={s.label} numberOfLines={1} maxFontSizeMultiplier={1.15}>
      {children}
    </Text>
  )
}

const s = StyleSheet.create({
  tab: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Lifts the icon to leave its name room.
  tabSelected: { paddingBottom: 18 },
  pressed: { transform: [{ scale: 0.95 }] },
  pill: {
    position: 'absolute',
    top: 7,
    bottom: 7,
    start: 4,
    end: 4,
    borderRadius: 17,
    backgroundColor: Colors.cardMintSurface,
  },
  label: {
    position: 'absolute',
    bottom: 11,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 11,
    lineHeight: 16,
    color: Colors.primaryStrong,
    writingDirection: 'rtl',
  },
  add: {
    position: 'absolute',
    top: -WHITE_BAR.addRise,
    width: WHITE_BAR.addSize,
    height: WHITE_BAR.addSize,
    borderRadius: WHITE_BAR.addSize / 2,
    borderWidth: 4,
    borderColor: Colors.white,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
    ...createShadow({ color: Colors.primaryStrong, offsetY: 6, opacity: 0.28, radius: 7, elevation: 4, tintAndroid: true }),
  },
  badge: {
    position: 'absolute',
    top: -6,
    end: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: Colors.white,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 10,
    lineHeight: 13,
    color: Colors.white,
    textAlign: 'center',
  },
})
