import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { CardAvatar } from '../../../../components/ui/CardAvatar'
import { VerifiedBadge } from '../../../../components/ui/VerifiedBadge'
import { Colors } from '../../../../constants/colors'
import { Spacing } from '../../../../constants/spacing'
import type { SellerView } from '../../../../types/listingDetail.types'
import { BlockCard } from '../parts/BlockCard'
import { TextButton } from '../parts/TextButton'
import { detailText } from '../parts/detailTokens'

/** The seller's number on the page: asked for by the reader, one ad at a time. */
export interface PhoneReveal {
  /** Undefined until it was asked for, null when the ad carries none. */
  number: string | null | undefined
  isReading: boolean
  isGuest: boolean
  onReveal: () => void
  onCall: () => void
}

function PhoneRow({ number, isReading, isGuest, onReveal, onCall }: PhoneReveal) {
  return (
    <View style={s.phoneRow}>
      <Text style={detailText.muted}>رقم التواصل</Text>
      {isReading ? (
        <ActivityIndicator size="small" color={Colors.primaryStrong} testID="detail-phone-reading" />
      ) : number ? (
        <TextButton testID="btn-call-revealed" label={number} icon="call-outline" onPress={onCall} />
      ) : number === null ? (
        <Text style={detailText.muted}>غير متاح</Text>
      ) : (
        <TextButton testID="btn-reveal-phone" label={isGuest ? 'سجّل الدخول لعرض الرقم' : 'اعرض الرقم'} onPress={onReveal} />
      )}
    </View>
  )
}

export interface SellerBlockProps {
  seller: SellerView
  /** Null on an ad that takes no new contact. */
  phone: PhoneReveal | null
}

export function SellerBlock({ seller, phone }: SellerBlockProps) {
  const router = useRouter()
  const openProfile = () => router.push({ pathname: '/profile/[userId]', params: { userId: seller.id } })

  return (
    <BlockCard testID="detail-seller">
      <Pressable
        testID="btn-seller-profile"
        style={({ pressed }) => [s.seller, pressed && s.pressed]}
        onPress={openProfile}
        accessibilityRole="button"
        accessibilityLabel={`ملف البائع ${seller.name}${seller.isVerified ? '، موثق' : ''}`}
      >
        <CardAvatar name={seller.name} uri={seller.avatarUrl} size={44} testIDPrefix="detail-seller-avatar" />
        <View style={s.who}>
          <View style={s.nameRow}>
            <Text style={s.name} numberOfLines={1}>
              {seller.name}
            </Text>
            {seller.isVerified ? <VerifiedBadge size={16} /> : null}
          </View>
          {seller.memberSinceLabel ? <Text style={detailText.muted}>{seller.memberSinceLabel}</Text> : null}
        </View>
        <View style={s.ads}>
          <Text style={detailText.strong}>الإعلانات</Text>
        </View>
      </Pressable>
      {phone ? <PhoneRow {...phone} /> : null}
    </BlockCard>
  )
}

const s = StyleSheet.create({
  seller: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: Spacing.touch },
  pressed: { opacity: 0.7 },
  who: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { flexShrink: 1, ...detailText.title },
  ads: { paddingHorizontal: 14, paddingVertical: 4, borderRadius: 100, backgroundColor: Colors.cardSoftSurface },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.cardDivider,
  },
})
