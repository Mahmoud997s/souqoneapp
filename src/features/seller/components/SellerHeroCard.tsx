import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { AppButton } from '../../../components/ui/AppButton'
import { RatingStars } from '../../../components/ui/RatingStars'
import { StatStrip } from '../../../components/ui/StatStrip'
import { VerifiedBadge } from '../../../components/ui/VerifiedBadge'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { PublicProfile } from '../../../types/profile.types'
import { countAr } from '../../../utils/countAr'
import { COUNT_WORDS } from '../../../utils/countWords'
import { formatLocation } from '../../../utils/mappers'
import { resolveUploadUrl } from '../../../utils/uploadUrl'
import { sellerTotals } from '../model/seller'

interface SellerActions {
  onEdit: () => void
  onChat: () => void
  onCall: (phone: string) => void
  onWhatsApp: (phone: string) => void
  onReviews: () => void
  onRate: () => void
}

interface SellerHeroCardProps extends SellerActions {
  profile: PublicProfile
  /** None until it is known who is looking. */
  viewer?: 'owner' | 'visitor'
}

/** Who the seller is, what they show, and how a visitor reaches and rates them. */
export const SellerHeroCard = React.memo(function SellerHeroCard({
  profile,
  viewer,
  onEdit,
  onChat,
  onCall,
  onWhatsApp,
  onReviews,
  onRate,
}: SellerHeroCardProps) {
  const name = profile.displayName ?? profile.username ?? 'مستخدم'
  const avatar = resolveUploadUrl(profile.avatarUrl)
  const location = formatLocation(profile)
  const { ads, sections } = sellerTotals(profile._count)
  const rating = profile.reviewCount ? profile.averageRating : null
  const phone = profile.phone?.trim()
  const whatsApp = profile.whatsapp?.trim()

  return (
    <View style={s.card} testID="public-profile-hero">
      <View style={s.person}>
        <View style={s.avatar}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={s.photo} contentFit="cover" accessibilityLabel="الصورة الشخصية" />
          ) : (
            <Text style={s.letter}>{name.charAt(0)}</Text>
          )}
        </View>
        <View style={s.who}>
          <View style={s.line}>
            <Text style={s.name} numberOfLines={1}>
              {name}
            </Text>
            {profile.isVerified ? <VerifiedBadge testID="public-profile-verified" size={16} /> : null}
          </View>
          {location ? (
            <View style={s.line}>
              <Ionicons name="location-outline" size={12} color={Colors.cardSecondary} />
              <Text style={s.sub} numberOfLines={1}>
                {location}
              </Text>
            </View>
          ) : null}
          {rating ? (
            <Pressable
              testID="public-profile-rating-row"
              style={s.line}
              onPress={onReviews}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`التقييم ${rating.toFixed(1)} من 5 بناءً على ${countAr(profile.reviewCount ?? 0, COUNT_WORDS.review)}`}
            >
              <RatingStars rating={rating} size={12} />
              <Text style={s.sub}>{`${rating.toFixed(1)} (${countAr(profile.reviewCount ?? 0, COUNT_WORDS.review)})`}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {profile.bio ? (
        <Text style={s.bio} numberOfLines={3}>
          {profile.bio}
        </Text>
      ) : null}

      <StatStrip
        testID="public-profile-stats"
        items={[
          { testID: 'public-profile-active-count', value: ads, label: 'إعلان نشط' },
          { testID: 'public-profile-section-count', value: sections, label: 'أقسام' },
          { testID: 'public-profile-join-year', value: profile.createdAt ? new Date(profile.createdAt).getFullYear() : '—', label: 'عضو منذ' },
        ]}
      />

      {viewer === 'owner' ? (
        <AppButton testID="public-profile-action" title="تعديل ملفي الشخصي" icon="create-outline" iconFirst onPress={onEdit} />
      ) : null}

      {viewer === 'visitor' && ads > 0 ? (
        <View style={s.contact} testID="public-profile-contact-row">
          <AppButton
            testID="public-profile-chat-btn"
            title="راسله"
            icon="chatbubble-ellipses-outline"
            iconFirst
            onPress={onChat}
            style={s.action}
          />
          {phone ? (
            <AppButton
              testID="public-profile-call-btn"
              variant="soft"
              title="اتصال"
              icon="call-outline"
              onPress={() => onCall(phone)}
              style={s.action}
            />
          ) : null}
          {whatsApp ? (
            <AppButton
              testID="public-profile-whatsapp-btn"
              variant="soft"
              title="واتساب"
              icon="logo-whatsapp"
              onPress={() => onWhatsApp(whatsApp)}
              style={s.action}
            />
          ) : null}
        </View>
      ) : null}

      {viewer === 'visitor' ? (
        <Pressable testID="public-profile-rate-btn" style={s.rate} onPress={onRate} accessibilityRole="button">
          <Ionicons name="star-outline" size={14} color={Colors.primaryStrong} />
          <Text style={s.rateText}>تقييم البائع</Text>
        </Pressable>
      ) : null}
    </View>
  )
})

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
  who: { flex: 1, alignItems: 'flex-start' },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space1 },
  name: { flexShrink: 1, ...Typography.title.heavy, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  sub: { flexShrink: 1, ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
  bio: { ...Typography.label.regular, color: Colors.cardBody, textAlign: 'left', writingDirection: 'rtl' },
  contact: { flexDirection: 'row', gap: Spacing.space2 },
  action: { flex: 1 },
  rate: { minHeight: Spacing.touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.space1 },
  rateText: { ...Typography.label.bold, color: Colors.primaryStrong, writingDirection: 'rtl' },
})
