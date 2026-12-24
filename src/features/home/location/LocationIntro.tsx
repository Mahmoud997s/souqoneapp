import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
import { StateButton } from '../../../components/states/StateButton'
import { STATE } from '../../../components/states/stateTokens'
import { HOME } from '../homeTokens'
import { HOME_LOCATION_TEXTS as T } from './homeLocationTexts'

interface LocationIntroProps {
  onLocate: () => void
  onPick: () => void
  onLater: () => void
}

/** Why the home asks where the reader is, before the phone's own question. */
export function LocationIntro({ onLocate, onPick, onLater }: LocationIntroProps) {
  return (
    <View testID="home-location-intro">
      <Text style={s.why} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {T.introBody}
      </Text>
      <View style={s.ways}>
        <StateButton label={T.useMyLocation} icon="location-outline" onPress={onLocate} testID="home-location-use" />
        <StateButton label={T.pickMyself} icon="list-outline" look="soft" onPress={onPick} testID="home-location-pick" />
      </View>
      <Pressable style={s.later} onPress={onLater} accessibilityRole="button" testID="home-location-later">
        <Text style={s.laterText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {T.later}
        </Text>
      </Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  why: {
    ...STATE.text,
    color: Colors.cardSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  ways: { flexDirection: 'row', gap: 8, marginTop: 20 },
  later: { minHeight: 44, marginTop: 4, alignItems: 'center', justifyContent: 'center' },
  laterText: { ...Typography.label.bold, color: Colors.cardSecondary },
})
