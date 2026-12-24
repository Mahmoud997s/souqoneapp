import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import { formatNumberWestern } from '../../../../utils/numberFormat'
import type { IconName, Summary } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { Chip } from '../parts/Chip'
import { detailText } from '../parts/detailTokens'

function Meta({ icon, text, isPlace = false }: { icon: IconName; text: string; isPlace?: boolean }) {
  if (!text) return null
  return (
    <View style={s.meta}>
      <Ionicons name={icon} size={13} color={isPlace ? Colors.primary : Colors.cardSecondary} />
      <Text style={isPlace ? s.placeText : s.metaText} maxFontSizeMultiplier={CardSystem.maxFontScale} numberOfLines={1}>
        {text}
      </Text>
    </View>
  )
}

export function SummaryBlock({ summary }: { summary: Summary }) {
  const { tags, title, price, place, postedAt, views } = summary
  return (
    <BlockCard testID="detail-summary">
      {tags.length > 0 ? (
        <View style={s.wrap}>
          {tags.map(({ label, icon }) => (
            <Chip key={label} label={label} icon={icon} isStrong={icon !== undefined} />
          ))}
        </View>
      ) : null}
      <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {title}
      </Text>
      <View style={s.priceRow}>
        <Text style={s.price} maxFontSizeMultiplier={CardSystem.maxFontScale} testID="detail-price">
          {price.text}
        </Text>
        <View style={s.wrap}>
          {price.isNegotiable ? <Chip label="قابل للتفاوض" /> : null}
          <Chip label={price.caption} />
        </View>
      </View>
      <View style={s.footer}>
        <Meta icon="location-outline" text={place} isPlace />
        <View style={s.wrap}>
          <Meta icon="time-outline" text={postedAt} />
          <Meta icon="eye-outline" text={`${formatNumberWestern(views)} مشاهدة`} />
        </View>
      </View>
    </BlockCard>
  )
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  title: { ...detailText.title, ...Typography.heading.heavy },
  priceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  price: { ...detailText.title, ...Typography.headline.heavy, color: Colors.primaryStrong },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.cardDivider,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  metaText: { ...detailText.muted, flexShrink: 1 },
  placeText: { ...detailText.strong, flexShrink: 1 },
})
