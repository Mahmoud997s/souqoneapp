import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import type { IconName } from '../../model/detailPage.types'
import { detailText } from './detailTokens'

/** A short word about the ad in its own capsule. */
export function Chip({ label, icon }: { label: string; icon?: IconName }) {
  return (
    <View style={s.chip}>
      {icon ? <Ionicons name={icon} size={14} color={Colors.primaryStrong} /> : null}
      <Text style={detailText.muted} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {label}
      </Text>
    </View>
  )
}

const s = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: Colors.cardDivider,
    backgroundColor: Colors.cardSoftSurface,
  },
})
