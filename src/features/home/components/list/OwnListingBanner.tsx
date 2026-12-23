import React, { memo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { detailRoute } from '../../../../navigation/listingRoutes'
import { getListingLocationText } from '../../../../utils/listingLocation'
import type { HomeFeedListing } from '../../api/homeFeedTypes'
import { HOME } from '../../homeTokens'
import { mapHomeCard } from '../../utils/homeCardMapping'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'

const { radius, padding, icon, title, titleLine, text, textLine, after } = HOME.ownListing
const HIT_SLOP = 8

/** "إعلانك اتنشر": the listing the user has just published, to them alone, over the parts of the page. */
export const OwnListingBanner = memo(function OwnListingBanner({ listing }: { listing: HomeFeedListing }) {
  const item = mapHomeCard(listing.entityType, listing.card)
  if (!item) return null
  const about = [item.title, getListingLocationText(item)].filter(Boolean).join(' • ')
  return (
    <View style={s.place} testID="home-row-own">
      <View style={s.banner}>
        <View style={s.icon}>
          <Ionicons name="checkmark" size={20} color={Colors.white} />
        </View>
        <View style={s.words}>
          <Text style={s.title} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {HOME_FEED_TEXTS.ownPublished}
          </Text>
          <Text style={s.text} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {about}
          </Text>
        </View>
        <Pressable
          testID="home-own-open"
          style={s.open}
          onPress={() => router.push(detailRoute(item.contactEntityType, item.id))}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel={`${HOME_FEED_TEXTS.ownOpen}: ${item.title}`}
        >
          <Text style={s.openText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {HOME_FEED_TEXTS.ownOpen}
          </Text>
        </Pressable>
      </View>
    </View>
  )
})

const s = StyleSheet.create({
  place: { paddingHorizontal: HOME.side, paddingBottom: after },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: Colors.cardTeal32,
    backgroundColor: Colors.cardMintSurface,
  },
  icon: {
    width: icon,
    height: icon,
    borderRadius: icon / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryStrong,
  },
  words: { flex: 1 },
  title: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: title,
    lineHeight: titleLine,
    color: Colors.primaryStrong,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  text: {
    fontFamily: 'Almarai_400Regular',
    fontSize: text,
    lineHeight: textLine,
    color: Colors.cardBody,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  open: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: CardSystem.radius.badge,
    borderWidth: 1,
    borderColor: Colors.cardTeal32,
    backgroundColor: Colors.white,
  },
  openText: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 11.5,
    lineHeight: 17,
    color: Colors.primaryStrong,
    writingDirection: 'rtl',
  },
})
