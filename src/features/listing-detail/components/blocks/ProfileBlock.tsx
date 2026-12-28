import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { VerifiedBadge } from '../../../../components/ui/VerifiedBadge'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import type { OperatorProfile } from '../../model/detailPage.types'
import { detailFrame, DETAIL, detailText } from '../parts/detailTokens'

const AVATAR = 96

/** The person's photo, or a figure in its place. */
export function ProfilePicture({ imageUrl }: Pick<OperatorProfile, 'imageUrl'>) {
  if (imageUrl) {
    return <Image source={{ uri: imageUrl }} style={s.photo} contentFit="cover" testID="detail-profile-photo" accessibilityLabel="الصورة الشخصية" />
  }
  return (
    <View style={[s.photo, s.noPhoto]}>
      <Ionicons name="person" size={40} color={Colors.primaryStrong} />
    </View>
  )
}

export interface ProfileFrameProps {
  testID: string
  picture: React.ReactNode
  /** A notice stands above: the card is not drawn over the cover, and leaves the picture its room. */
  isUnderNotice?: boolean
  children: React.ReactNode
}

/** The card of a person, with a picture on its top edge. It stands over the cover unless a notice is between them. */
export function ProfileFrame({ testID, picture, isUnderNotice, children }: ProfileFrameProps) {
  return (
    <View style={[s.card, isUnderNotice ? s.underNotice : s.overCover]} testID={testID}>
      <View style={s.avatar}>{picture}</View>
      {children}
    </View>
  )
}

/** Who the page is about. */
export function ProfileBlock({ profile, isUnderNotice }: { profile: OperatorProfile; isUnderNotice: boolean }) {
  const { name, imageUrl, isVerified, isOnline, role, stats, place } = profile
  const picture = (
    <>
      <ProfilePicture imageUrl={imageUrl} />
      {isOnline ? <View style={s.online} testID="detail-profile-online" /> : null}
    </>
  )
  return (
    <ProfileFrame testID="detail-profile" picture={picture} isUnderNotice={isUnderNotice}>
      <View style={s.nameRow}>
        <Text style={s.name} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {name}
        </Text>
        {isVerified ? <VerifiedBadge size={16} /> : null}
      </View>
      <Text style={detailText.muted}>
        {role}
        {isOnline ? <Text style={s.onlineWords}> • متصل الآن</Text> : null}
      </Text>
      {stats.length > 0 ? (
        <View style={s.stats}>
          {stats.map(({ label, value }) => (
            <View key={label} style={s.stat} accessible accessibilityLabel={`${value} ${label}`}>
              <Text style={s.number} maxFontSizeMultiplier={CardSystem.maxFontScale}>
                {value}
              </Text>
              <Text style={detailText.muted}>{label}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {place ? (
        <View style={s.place}>
          <Ionicons name="location-outline" size={13} color={Colors.primary} />
          <Text style={detailText.strong}>{place}</Text>
        </View>
      ) : null}
    </ProfileFrame>
  )
}

const s = StyleSheet.create({
  card: {
    ...detailFrame,
    alignItems: 'center',
    gap: 6,
  },
  overCover: { marginTop: -(DETAIL.cardGap + DETAIL.coverOverlap) },
  // The picture rises half of itself above the card.
  underNotice: { marginTop: AVATAR / 2 },
  avatar: { marginTop: -(DETAIL.cardPadding + AVATAR / 2) },
  photo: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, borderWidth: 4, borderColor: Colors.white },
  noPhoto: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.cardMintSurface },
  online: {
    position: 'absolute',
    bottom: 6,
    end: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.white,
    backgroundColor: Colors.primaryStrong,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { ...detailText.title, ...Typography.heading.heavy, textAlign: 'center' },
  onlineWords: { color: Colors.primaryStrong },
  stats: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    paddingVertical: DETAIL.inner,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.cardDivider,
  },
  stat: { flex: 1, alignItems: 'center' },
  number: { ...detailText.title, ...Typography.heading.heavy, textAlign: 'center' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 4 },
})
