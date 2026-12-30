import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { AppButton } from '../ui/AppButton'
import { VerifiedBadge } from '../ui/VerifiedBadge'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'
import { countAr } from '../../utils/countAr'
import { COUNT_WORDS } from '../../utils/countWords'

interface ProfileHeroCardProps {
  displayName: string
  handle: string
  avatarUrl: string | null
  firstLetter: string
  isVerified?: boolean
  locationName: string
  listingsCount: number | string
  favoritesCount: number | string
  /** None until someone has rated this account. */
  averageRating: number | null
  reviewCount: number
  onEdit: () => void
  onListings: () => void
  onFavorites: () => void
  onReviews: () => void
  onPublicProfile: () => void
}

function Stat({ value, label, onPress, testID }: { value: number | string; label: string; onPress: () => void; testID: string }) {
  return (
    <Pressable
      testID={testID}
      style={s.stat}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${value}`}
    >
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  )
}

/** Who is signed in, the three numbers of the account, and the two ways to see to it. */
export function ProfileHeroCard({
  displayName,
  handle,
  avatarUrl,
  firstLetter,
  isVerified,
  locationName,
  listingsCount,
  favoritesCount,
  averageRating,
  reviewCount,
  onEdit,
  onListings,
  onFavorites,
  onReviews,
  onPublicProfile,
}: ProfileHeroCardProps) {
  return (
    <View style={s.card}>
      <View style={s.person}>
        <Pressable style={s.avatar} onPress={onEdit} accessibilityRole="button" accessibilityLabel="تعديل الصورة">
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={s.photo} contentFit="cover" />
          ) : (
            <Text style={s.letter}>{firstLetter}</Text>
          )}
        </Pressable>
        <View style={s.who}>
          <View style={s.line}>
            <Text style={s.name} numberOfLines={1}>
              {displayName}
            </Text>
            {isVerified ? <VerifiedBadge size={16} /> : null}
          </View>
          <View style={s.line}>
            {handle ? (
              <Text style={s.sub} numberOfLines={1}>
                {locationName ? `${handle} ·` : handle}
              </Text>
            ) : null}
            {locationName ? (
              <>
                <Ionicons name="location-outline" size={12} color={Colors.cardSecondary} />
                <Text style={[s.sub, s.place]} numberOfLines={1}>
                  {locationName}
                </Text>
              </>
            ) : null}
          </View>
        </View>
      </View>

      <View style={s.stats}>
        <Stat testID="profile-stat-listings" value={listingsCount} label="إعلاناتي" onPress={onListings} />
        <View style={s.statDivider} />
        <Stat testID="profile-stat-favorites" value={favoritesCount} label="المفضلة" onPress={onFavorites} />
        <View style={s.statDivider} />
        <Stat
          testID="profile-stat-reviews"
          value={averageRating === null ? '—' : averageRating.toFixed(1)}
          label={reviewCount > 0 ? countAr(reviewCount, COUNT_WORDS.review) : 'لا توجد تقييمات'}
          onPress={onReviews}
        />
      </View>

      <View style={s.actions}>
        <AppButton variant="soft" size="sm" icon="create-outline" title="تعديل ملفي" onPress={onEdit} style={s.action} />
        <AppButton
          variant="soft"
          size="sm"
          icon="storefront-outline"
          title="صفحتي كبائع"
          onPress={onPublicProfile}
          style={s.action}
        />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    borderRadius: Radius.lg,
    padding: Spacing.space4,
    gap: Spacing.space3,
  },
  person: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space3 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.cardMintSurface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photo: { width: 56, height: 56 },
  letter: { ...Typography.large.heavy, color: Colors.primaryStrong },
  who: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space1 },
  name: { flexShrink: 1, ...Typography.title.heavy, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  sub: { ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
  place: { flexShrink: 1 },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardSoftSurface,
    borderWidth: 1,
    borderColor: Colors.cardDivider,
    borderRadius: Radius.md,
    paddingVertical: Spacing.space2,
  },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { ...Typography.lead.heavy, color: Colors.primaryStrong, textAlign: 'center' },
  statLabel: { ...Typography.tiny.bold, color: Colors.cardSecondary, textAlign: 'center', writingDirection: 'rtl' },
  statDivider: { width: 1, alignSelf: 'stretch', backgroundColor: Colors.homeEdge },
  actions: { flexDirection: 'row', gap: Spacing.space2 },
  action: { flex: 1 },
})
