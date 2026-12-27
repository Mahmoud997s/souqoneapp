import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, { LinearTransition } from 'react-native-reanimated'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { BROWSE } from '../../browseTokens'
import { rowStyles } from './rowStyles'

const { sheet: SHEET } = BROWSE
const SLIDE = LinearTransition.duration(150)

interface SwitchRowProps {
  testID: string
  name: string
  /** What it does, under its name. */
  note?: string
  isOn: boolean
  /** Its answer is on the way. */
  isBusy?: boolean
  onPress: () => void
}

/** A filter that is only on or off. */
export function SwitchRow({ testID, name, note, isOn, isBusy = false, onPress }: SwitchRowProps) {
  return (
    <Pressable
      testID={testID}
      style={s.row}
      onPress={onPress}
      disabled={isBusy}
      accessibilityRole="switch"
      accessibilityLabel={note ? `${name}، ${note}` : name}
      accessibilityState={{ checked: isOn, busy: isBusy }}
    >
      <View style={s.words}>
        <Text style={rowStyles.name} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {name}
        </Text>
        {note && (
          <Text style={s.note} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {note}
          </Text>
        )}
      </View>
      {isBusy ? (
        <ActivityIndicator size="small" color={Colors.primaryStrong} />
      ) : (
        <View style={[s.track, isOn && s.trackOn]}>
          <Animated.View layout={SLIDE} style={s.thumb} />
        </View>
      )}
    </Pressable>
  )
}

const { switch: SWITCH } = SHEET
const s = StyleSheet.create({
  row: {
    minHeight: SHEET.switchRow,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardDivider,
  },
  words: { flexShrink: 1 },
  note: { ...SHEET.note, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
  track: {
    width: SWITCH.width,
    height: SWITCH.height,
    padding: (SWITCH.height - SWITCH.thumb) / 2,
    alignItems: 'flex-start',
    borderRadius: SWITCH.height / 2,
    backgroundColor: Colors.browseSwitchOff,
  },
  trackOn: { alignItems: 'flex-end', backgroundColor: Colors.primaryStrong },
  thumb: { width: SWITCH.thumb, height: SWITCH.thumb, borderRadius: SWITCH.thumb / 2, backgroundColor: Colors.white },
})
