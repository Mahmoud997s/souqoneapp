import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { PressHaptics } from '../../../../utils/pressHaptics'
import { unreadNumber } from '../../../../utils/unreadNumber'
import { HOME } from '../../homeTokens'
import { HOME_LOCATION_TEXTS } from '../../location/homeLocationTexts'
import { HomeWordmark } from './HomeWordmark'

const LOGO = require('../../../../../assets/images/auth-logo-ring.png')
/** The place's line is 20 high; a finger needs 44. */
const PLACE_HIT_SLOP = { top: 12, bottom: 12, left: 8, right: 8 }

interface HomeHeaderProps {
  place: string
  /** The number on the bell; none at zero. */
  unread: number
  onPlacePress: () => void
  onSearchPress: () => void
  onBellPress: () => void
}

/** The top of the home's page: the logo and the name over the place, then search and the bell. It scrolls away with the page. */
export const HomeHeader = React.memo(function HomeHeader({
  place,
  unread,
  onPlacePress,
  onSearchPress,
  onBellPress,
}: HomeHeaderProps) {
  return (
    <View style={s.header} testID="home-header">
      <View style={s.brand}>
        <Image source={LOGO} style={s.logo} contentFit="contain" accessible={false} />
        <View style={s.names}>
          <HomeWordmark />
          <Pressable
            testID="home-place"
            style={s.place}
            onPress={onPlacePress}
            onPressIn={PressHaptics.button}
            hitSlop={PLACE_HIT_SLOP}
            accessibilityRole="button"
            accessibilityLabel={HOME_LOCATION_TEXTS.button(place)}
          >
            <Ionicons name="location-outline" size={HOME.header.pin} color={Colors.primaryStrong} />
            <Text style={s.placeText} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {place}
            </Text>
            <Ionicons name="chevron-down" size={HOME.header.chevron} color={Colors.cardBody} />
          </Pressable>
        </View>
      </View>
      <View style={s.buttons}>
        <RoundButton testID="home-search" icon="search-outline" label="البحث" onPress={onSearchPress} />
        <RoundButton
          testID="home-bell"
          icon="notifications-outline"
          label={unread > 0 ? `الإشعارات، ${unreadNumber(unread)} غير مقروءة` : 'الإشعارات'}
          onPress={onBellPress}
        >
          {unread > 0 ? <BellNumber count={unread} /> : null}
        </RoundButton>
      </View>
    </View>
  )
})

interface RoundButtonProps {
  testID: string
  icon: React.ComponentProps<typeof Ionicons>['name']
  label: string
  onPress: () => void
  children?: React.ReactNode
}

function RoundButton({ testID, icon, label, onPress, children }: RoundButtonProps) {
  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [s.button, pressed && s.pressed]}
      onPress={onPress}
      onPressIn={PressHaptics.button}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={HOME.header.buttonIcon} color={Colors.cardTitle} />
      {children}
    </Pressable>
  )
}

function BellNumber({ count }: { count: number }) {
  return (
    <View style={s.numberPlace} pointerEvents="none">
      <View style={s.number} testID="home-bell-number">
        <Text style={s.numberText} allowFontScaling={false}>
          {unreadNumber(count)}
        </Text>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: HOME.header.gap,
    paddingHorizontal: HOME.side,
    paddingTop: HOME.header.top,
    paddingBottom: HOME.header.bottom,
  },
  brand: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: HOME.header.nameGap },
  logo: { width: HOME.header.logo, height: HOME.header.logo },
  names: { flex: 1, minWidth: 0, alignItems: 'flex-start' },
  place: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: HOME.header.placeGap },
  placeText: {
    flexShrink: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: HOME.header.placeText,
    lineHeight: HOME.header.placeLine,
    color: Colors.cardBody,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: HOME.header.buttonGap },
  button: {
    width: HOME.header.button,
    height: HOME.header.button,
    borderRadius: HOME.header.button / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
  pressed: { transform: [{ scale: 0.95 }] },
  // Wider than any number, so one and "99+" both stand on the same point of the bell.
  numberPlace: { position: 'absolute', top: 5, start: -4, width: 40, alignItems: 'center' },
  number: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 3,
    borderWidth: 2,
    borderColor: Colors.white,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 10,
    lineHeight: 14,
    color: Colors.white,
    textAlign: 'center',
    writingDirection: 'ltr',
  },
})
