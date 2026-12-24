import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import type { IconName } from '../../model/detailPage.types'
import { detailText } from './detailTokens'

export interface ChipProps {
  label: string
  icon?: IconName
  /** On the brand's ground: the one that stands out among its neighbours. */
  isStrong?: boolean
}

/** A short word about the ad in its own capsule. */
export function Chip({ label, icon, isStrong = false }: ChipProps) {
  return (
    <View style={[s.chip, isStrong && s.strong]}>
      {icon ? <Ionicons name={icon} size={14} color={Colors.primaryStrong} /> : null}
      <Text style={isStrong ? detailText.link : detailText.muted} maxFontSizeMultiplier={CardSystem.maxFontScale}>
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
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.cardDivider,
    backgroundColor: Colors.cardSoftSurface,
  },
  strong: { backgroundColor: Colors.cardMintSurface },
})
