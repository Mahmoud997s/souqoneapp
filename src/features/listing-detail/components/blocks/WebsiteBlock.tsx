import React from 'react'
import { Linking, Pressable, StyleSheet, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import { toastService } from '../../../../store/toastStore'
import type { Website } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { detailText } from '../parts/detailTokens'

function reportUnopened() {
  toastService.show({ kind: 'error', title: 'تعذر فتح الرابط' })
}

/** The provider's own site, opened outside the app. */
export function WebsiteBlock({ website: { url, displayUrl } }: { website: Website }) {
  const open = () => Linking.openURL(url).catch(reportUnopened)
  return (
    <Pressable
      testID="btn-detail-website"
      style={({ pressed }) => pressed && s.pressed}
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel={`زيارة الموقع الإلكتروني ${displayUrl}`}
    >
      <BlockCard
        testID="detail-website"
        title="الموقع الإلكتروني"
        icon="globe-outline"
        aside={<Ionicons name="open-outline" size={16} color={Colors.cardSecondary} />}
      >
        <Text style={s.address} numberOfLines={1}>
          {displayUrl}
        </Text>
      </BlockCard>
    </Pressable>
  )
}

const s = StyleSheet.create({
  // A web address reads left to right.
  address: { ...detailText.link, writingDirection: 'ltr', textAlign: 'right' },
  pressed: { opacity: 0.7 },
})
