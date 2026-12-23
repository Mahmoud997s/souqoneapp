import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { PressHaptics } from '../../../utils/pressHaptics'
import { HOME } from '../homeTokens'
import { GPS_STATE_TEXTS, type GpsState } from './gpsState'
import { HOME_LOCATION_TEXTS as T } from './homeLocationTexts'

const { row: ROW, action: ACTION } = HOME.placeSheet

/** What leads out of each state that stopped the phone's place. */
const WAY_OUT: Partial<Record<GpsState, 'settings' | 'retry'>> = {
  blocked: 'settings',
  off: 'settings',
  notFound: 'retry',
  outside: 'retry',
}

interface GpsRowProps {
  state: GpsState
  onLocate: () => void
  onOpenSettings: () => void
}

/** "My current location": one row in every state. It is pressed whole, or says what is wrong beside the button that fixes it. */
export function GpsRow({ state, onLocate, onOpenSettings }: GpsRowProps) {
  const wayOut = WAY_OUT[state]
  if (!wayOut) {
    const isLocating = state === 'locating'
    return (
      <Pressable
        style={({ pressed }) => [s.row, pressed && s.pressed]}
        onPress={onLocate}
        onPressIn={PressHaptics.button}
        disabled={isLocating}
        accessibilityRole="button"
        accessibilityLabel={`${T.gps}، ${GPS_STATE_TEXTS[state]}`}
        accessibilityState={{ selected: state === 'inUse', busy: isLocating }}
        testID="home-location-gps"
      >
        <RowBody state={state} isWrong={false} />
        {isLocating ? (
          <ActivityIndicator size="small" color={Colors.primaryStrong} />
        ) : (
          <Ionicons
            name={state === 'inUse' ? 'checkmark' : 'chevron-back'}
            size={ROW.end}
            color={state === 'inUse' ? Colors.primaryStrong : Colors.cardSecondary}
          />
        )}
      </Pressable>
    )
  }
  return (
    <View style={s.row} testID="home-location-gps">
      <RowBody state={state} isWrong />
      <Pressable
        style={({ pressed }) => [s.action, pressed && s.actionPressed]}
        onPress={wayOut === 'settings' ? onOpenSettings : onLocate}
        onPressIn={PressHaptics.button}
        hitSlop={4}
        accessibilityRole="button"
        testID="home-location-gps-action"
      >
        <Text style={s.actionText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {wayOut === 'settings' ? T.openSettings : T.retry}
        </Text>
      </Pressable>
    </View>
  )
}

function RowBody({ state, isWrong }: { state: GpsState; isWrong: boolean }) {
  return (
    <>
      <View style={[s.circle, isWrong && s.circleWrong]}>
        {isWrong ? (
          <MaterialCommunityIcons name="map-marker-off-outline" size={ROW.icon} color={Colors.error} />
        ) : (
          <Ionicons name="location-outline" size={ROW.icon} color={Colors.primaryStrong} />
        )}
      </View>
      <View style={s.words} accessibilityRole={isWrong ? 'alert' : undefined}>
        <Text style={s.title} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {T.gps}
        </Text>
        <Text style={[s.text, isWrong && s.textWrong]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {GPS_STATE_TEXTS[state]}
        </Text>
      </View>
    </>
  )
}

const s = StyleSheet.create({
  row: {
    minHeight: ROW.height,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ROW.gap,
    paddingHorizontal: ROW.paddingX,
    borderRadius: ROW.radius,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  pressed: { backgroundColor: Colors.cardSoftSurface },
  circle: {
    width: ROW.circle,
    height: ROW.circle,
    borderRadius: ROW.circle / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardMintSurface,
  },
  circleWrong: { backgroundColor: Colors.dangerBg },
  words: { flex: 1, minWidth: 0 },
  title: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: ROW.title,
    lineHeight: ROW.line,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  text: {
    fontFamily: 'Almarai_400Regular',
    fontSize: ROW.text,
    lineHeight: ROW.line,
    color: Colors.cardSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  textWrong: { color: Colors.dangerDeep },
  action: {
    minHeight: ACTION.height,
    justifyContent: 'center',
    paddingHorizontal: ACTION.paddingX,
    borderRadius: ACTION.radius,
    backgroundColor: Colors.primaryStrong,
  },
  actionPressed: { opacity: 0.8 },
  actionText: { fontFamily: 'Almarai_700Bold', fontSize: ACTION.text, lineHeight: ACTION.textLine, color: Colors.white },
})
