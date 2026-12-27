import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import { PRICE_ON_REQUEST } from '../../../../utils/numberFormat'
import type { IconName, Summary, SummaryPrice } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { Chip } from '../parts/Chip'
import { detailText } from '../parts/detailTokens'
import { countAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'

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

function RangeEnd({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View>
      <Text style={detailText.muted} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {label}
      </Text>
      <Text style={s.price} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {value}
        {unit ? <Text style={s.unit}>{` ${unit}`}</Text> : null}
      </Text>
    </View>
  )
}

function Price({ text, range }: SummaryPrice) {
  if (!range) {
    return (
      <Text style={s.price} maxFontSizeMultiplier={CardSystem.maxFontScale} testID="detail-price">
        {text}
      </Text>
    )
  }
  // A screen reader hears the range as one sentence.
  return (
    <View style={s.range} testID="detail-price" accessible accessibilityLabel={text}>
      <RangeEnd label="من" value={range.from} />
      <View style={s.dash} />
      <RangeEnd label="إلى" value={range.to} unit={range.unit} />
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
        <Price {...price} />
        {/* With no price there is nothing to describe or to bargain over. */}
        {price.text === PRICE_ON_REQUEST ? null : (
          <View style={s.wrap}>
            {price.isNegotiable ? <Chip label="قابل للتفاوض" /> : null}
            {price.range ? (
              <Text style={detailText.muted} maxFontSizeMultiplier={CardSystem.maxFontScale}>
                {price.caption}
              </Text>
            ) : (
              <Chip label={price.caption} />
            )}
          </View>
        )}
      </View>
      <View style={s.footer}>
        <Meta icon="location-outline" text={place} isPlace />
        <View style={s.wrap}>
          <Meta icon="time-outline" text={postedAt} />
          <Meta icon="eye-outline" text={countAr(views, COUNT_WORDS.view)} />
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
  range: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  dash: { width: 20, height: 2, borderRadius: 1, marginBottom: 12, backgroundColor: Colors.primarySoft32 },
  unit: { ...Typography.body.bold },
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
