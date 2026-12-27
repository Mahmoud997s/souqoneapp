import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Typography } from '../../constants/typography'
import { PressHaptics } from '../../utils/pressHaptics'

const CIRCLE = 44
const ICON = 20
const END_ICON = 16

/** What the phone's place is doing for the page. */
export type GpsState = 'idle' | 'inUse' | 'locating' | 'blocked' | 'off' | 'notFound' | 'outside'

/** What leads out of each state that stopped the phone's place. */
const WAY_OUT: Partial<Record<GpsState, 'settings' | 'retry'>> = {
  blocked: 'settings',
  off: 'settings',
  notFound: 'retry',
  outside: 'retry',
}

export interface GpsRowTexts<State extends GpsState> {
  title: string
  states: Record<State, string>
  openSettings: string
  retry: string
}

interface GpsRowProps<State extends GpsState> {
  testID: string
  /** With the words of every state the page can be in. */
  texts: GpsRowTexts<State>
  state: State
  onLocate: () => void
  onOpenSettings: () => void
}

/** "My current location": one row in every state. It is pressed whole, or says what is wrong beside the button that fixes it. */
export function GpsRow<State extends GpsState>({ testID, texts, state, onLocate, onOpenSettings }: GpsRowProps<State>) {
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
        accessibilityLabel={`${texts.title}، ${texts.states[state]}`}
        accessibilityState={{ selected: state === 'inUse', busy: isLocating }}
        testID={testID}
      >
        <RowBody title={texts.title} text={texts.states[state]} isWrong={false} />
        {isLocating ? (
          <ActivityIndicator size="small" color={Colors.primaryStrong} />
        ) : (
          <Ionicons
            name={state === 'inUse' ? 'checkmark' : 'chevron-back'}
            size={END_ICON}
            color={state === 'inUse' ? Colors.primaryStrong : Colors.cardSecondary}
          />
        )}
      </Pressable>
    )
  }
  return (
    <View style={s.row} testID={testID}>
      <RowBody title={texts.title} text={texts.states[state]} isWrong />
      <Pressable
        style={({ pressed }) => [s.action, pressed && s.actionPressed]}
        onPress={wayOut === 'settings' ? onOpenSettings : onLocate}
        onPressIn={PressHaptics.button}
        hitSlop={4}
        accessibilityRole="button"
        testID={`${testID}-action`}
      >
        <Text style={s.actionText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {wayOut === 'settings' ? texts.openSettings : texts.retry}
        </Text>
      </Pressable>
    </View>
  )
}

function RowBody({ title, text, isWrong }: { title: string; text: string; isWrong: boolean }) {
  return (
    <>
      <View style={[s.circle, isWrong && s.circleWrong]}>
        {isWrong ? (
          <MaterialCommunityIcons name="map-marker-off-outline" size={ICON} color={Colors.error} />
        ) : (
          <Ionicons name="location-outline" size={ICON} color={Colors.primaryStrong} />
        )}
      </View>
      <View style={s.words} accessibilityRole={isWrong ? 'alert' : undefined}>
        <Text style={s.title} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {title}
        </Text>
        <Text style={[s.text, isWrong && s.textWrong]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {text}
        </Text>
      </View>
    </>
  )
}

const s = StyleSheet.create({
  row: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  pressed: { backgroundColor: Colors.cardSoftSurface },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardMintSurface,
  },
  circleWrong: { backgroundColor: Colors.dangerBg },
  words: { flex: 1, minWidth: 0 },
  title: {
    ...Typography.body.heavy,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  text: {
    ...Typography.small.regular,
    color: Colors.cardSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  textWrong: { color: Colors.dangerDeep },
  action: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Colors.primaryStrong,
  },
  actionPressed: { opacity: 0.8 },
  actionText: { ...Typography.label.bold, color: Colors.white },
})
