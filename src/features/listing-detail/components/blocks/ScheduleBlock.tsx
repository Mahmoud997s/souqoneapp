import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import type { Schedule } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { Chip } from '../parts/Chip'
import { detailText } from '../parts/detailTokens'

/** The days a service works, today's on its own ground. The hours are Oman's. */
export function ScheduleBlock({ schedule: { rows, isOpenNow } }: { schedule: Schedule }) {
  const state =
    isOpenNow === null ? null : (
      <Chip label={isOpenNow ? 'مفتوح الآن' : 'مغلق الآن'} isStrong={isOpenNow} />
    )
  return (
    <BlockCard testID="detail-schedule" title="أوقات العمل" aside={state}>
      <View>
        {rows.map(({ day, hours, isToday }) => (
          <View key={day} style={[s.row, isToday && s.today]} accessible accessibilityLabel={`${day}: ${hours}`}>
            <Text style={isToday ? detailText.strong : detailText.muted} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {day}
            </Text>
            <Text style={isToday ? detailText.strong : detailText.muted} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {hours}
            </Text>
          </View>
        ))}
      </View>
      <Text style={detailText.muted}>حسب توقيت سلطنة عُمان</Text>
    </BlockCard>
  )
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  today: { backgroundColor: Colors.cardMintSurface },
})
