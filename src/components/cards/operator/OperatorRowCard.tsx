import React from 'react'
import {
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type GestureResponderEvent,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import Animated from 'react-native-reanimated'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { CardSystem, getHomeStandardCardWidth } from '../../../constants/cardSystem'
import { useListingContact } from '../../../hooks/listing-detail/useListingContact'
import { useFavoriteToggle } from '../../../hooks/listing-detail/useFavoriteToggle'
import { useAuthStore } from '../../../store/authStore'
import { isOwnListing } from '../../../utils/isOwnListing'
import { getOperatorTypeLabel, getEquipmentTypeLabel } from '../../../utils/equipment-mappers'
import { formatExperienceYears } from '../../../utils/listing-detail/mapOperatorDetail'
import { PRICE_ON_REQUEST, formatPriceAmount } from '../../../utils/numberFormat'
import { CardAvatar } from '../../ui/CardAvatar'
import { CardMintShine } from '../../ui/CardMintShine'
import { VerifiedBadge } from '../../ui/VerifiedBadge'
import { useHeartPulse } from '../../ui/motion/useHeartPulse'
import { useCardPressFeedback } from '../../ui/cardPressFeedback'
import { buildOperatorChips } from './buildOperatorChips'
import { operatorAvailabilityLabel } from '../../../constants/operators'
import type { OperatorCardProps } from '../OperatorCard'

/** Pill text line height plus its padding and border: one pill row tall. */
const PILL_LINE_HEIGHT = 16
const PILL_PAD_V = 2
const PILL_ROW_HEIGHT = PILL_LINE_HEIGHT + PILL_PAD_V * 2 + 2
const PILL_LINE_HEIGHT_STRIP = 14
const PILL_ROW_HEIGHT_STRIP = PILL_LINE_HEIGHT_STRIP + PILL_PAD_V * 2 + 2
const AVATAR_SIZE = 40
const AVATAR_SIZE_STRIP = 36
/** Width of one card in the home's "مشغلين معدات" slider (approved preview). */
export const OPERATOR_STRIP_CARD_WIDTH = 268
/** Room the top row leaves at its end for the round favourite button (26) and its gap. */
const HEART_ROOM = 34

/**
 * OperatorRowCard
 * The v2 operator card (Dec 13, approved preview): one full-width row with the avatar,
 * name, rating and wilaya, the price at the row's end, mint pills, then the contact
 * buttons. It draws only when the card look is 'v2' (behind the smart home flag);
 * OperatorCard picks it, so every place that shows an operator gets the same card.
 *
 * Owner mode (actionMenu / ownerActions) hides the heart and the contact buttons and
 * shows the owner's actions instead, as the legacy card does.
 */
export function OperatorRowCard({
  item,
  onPress,
  maxChips = 3,
  actionMenu,
  ownerActions,
  fullWidth = true,
  layout = 'row',
}: OperatorCardProps) {
  const isStrip = layout === 'strip'
  const pressFeedback = useCardPressFeedback()
  const operatorId = String(item.id || '')
  const name = item.sellerName || item.title || 'مشغل في سوق ون'
  const avatarUrl = item.profileImageUrl || item.sellerAvatarUrl
  const isVerified = Boolean(item.isVerified)
  const isOnline = item.isOnline === true
  const isAvailableForWork = item.isAvailableForWork
  const wilaya = item.governorate || 'سلطنة عمان'

  const averageRating = item.averageRating ?? 0
  const reviewCount = item.reviewCount ?? 0
  const hasRating = averageRating > 0

  const experienceYears = item.experienceYears ?? 0
  const { chips } = buildOperatorChips({
    operatorTypeLabel: item.operatorType ? getOperatorTypeLabel(item.operatorType) : null,
    experienceText: experienceYears > 0 ? formatExperienceYears(experienceYears) : null,
    hasCertifications: (item.certificationCount ?? 0) > 0,
    equipmentTags: (item.equipmentTypes ?? []).map((t) => getEquipmentTypeLabel(t)),
    maxChips,
  })

  // The mapper names the period (يوم / ساعة) in priceLabel; with no rate it writes the
  // "on request" text into priceText.
  const rate = item.price ?? 0
  const ratePeriod = item.priceLabel
  const hasRate = rate > 0 && Boolean(ratePeriod)
  const priceAmount = hasRate ? formatPriceAmount(rate, item.currency) : null
  const priceFallback = item.priceText || PRICE_ON_REQUEST
  const priceA11y = hasRate ? `${priceAmount} / ${ratePeriod}` : priceFallback

  const isOwnerMode = Boolean(actionMenu || ownerActions)
  // The viewer's own operator ad in a public list (home, operators page, search): the API
  // refuses contact with your own ad, so the card shows no heart and no contact buttons,
  // as ListingCardBase does for every other own listing.
  const userId = useAuthStore((st) => st.user?.id)
  const isOwn = !isOwnerMode && isOwnListing(item, userId)
  const showPublicActions = !isOwnerMode && !isOwn
  const contact = useListingContact('OPERATOR_LISTING', operatorId, `/equipment/operators/${operatorId}`, name, {
    toastErrors: true,
  })
  const fav = useFavoriteToggle('OPERATOR_LISTING', operatorId, Boolean(item.isFavorite), {
    redirectPath: `/equipment/operators/${operatorId}`,
    title: name,
  })
  const heart = useHeartPulse()
  const toggleFavorite = () => {
    fav.toggle()
    heart.pulse(!fav.isFavorite)
  }

  const stop = (handler: () => void) => (e: GestureResponderEvent) => {
    e.stopPropagation?.()
    handler()
  }
  const isWhatsappEnabled = Boolean(item.whatsappEnabled)

  // In the strip the wage sits at the start of the buttons row, amount over period,
  // so the name keeps the whole top line.
  const priceNode = (
    <View style={[s.priceBox, isStrip && s.priceBoxStrip]} testID="operator-row-price">
      {hasRate ? (
        isStrip ? (
          <>
            <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={[s.priceAmount, s.priceAmountStrip]} numberOfLines={1}>
              {priceAmount}
            </Text>
            <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={[s.pricePeriod, s.pricePeriodStrip]} numberOfLines={1}>
              {`/ ${ratePeriod}`}
            </Text>
          </>
        ) : (
          <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.priceLine} numberOfLines={1}>
            <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.priceAmount}>{priceAmount}</Text>
            <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.pricePeriod}>{` / ${ratePeriod}`}</Text>
          </Text>
        )
      ) : (
        <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={[s.priceOnRequest, isStrip && s.priceOnRequestStrip]} numberOfLines={1}>
          {priceFallback}
        </Text>
      )}
    </View>
  )

  return (
    <TouchableOpacity
      style={[s.card, isStrip ? s.cardStrip : fullWidth ? s.cardFull : s.cardFixed]}
      onPress={onPress}
      {...pressFeedback}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel={`${name}، ${wilaya}، ${priceA11y}`}
      testID="operator-row-card"
    >
      <View style={[s.corner, isStrip && s.cornerStrip]}>
        {isOwnerMode
          ? actionMenu
          : showPublicActions && (
            <TouchableOpacity
              testID="operator-row-favorite"
              style={CardSystem.styles.glassActionButton}
              onPress={stop(toggleFavorite)}
              {...pressFeedback}
              activeOpacity={0.8}
              hitSlop={9}
              accessibilityRole="button"
              accessibilityLabel={fav.isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
              accessibilityState={{ selected: fav.isFavorite }}
            >
              <Animated.View style={heart.style}>
                <Ionicons
                  name={fav.isFavorite ? 'heart' : 'heart-outline'}
                  size={16}
                  color={fav.isFavorite ? Colors.error : Colors.primary}
                />
              </Animated.View>
            </TouchableOpacity>
          )}
      </View>

      <View style={[s.topRow, isStrip && s.topRowStrip]} testID="operator-row-top">
        <View style={isStrip ? s.avatarWrapStrip : s.avatarWrap}>
          <CardAvatar
            name={name}
            uri={avatarUrl}
            size={isStrip ? AVATAR_SIZE_STRIP : AVATAR_SIZE}
            testIDPrefix="operator-row-avatar"
          />
          {isVerified && (
            <View style={s.verifiedWrap} testID="operator-row-verified">
              <VerifiedBadge size={14} variant="pure" />
            </View>
          )}
        </View>

        <View style={s.identity}>
          <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={[s.name, isStrip && s.nameStrip]} numberOfLines={1}>
            {name}
          </Text>
          <View style={s.subLine}>
            {hasRating && (
              <>
                <Ionicons name="star" size={11} color={Colors.warning} />
                <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={[s.subText, isStrip && s.subTextStrip]} testID="operator-row-rating">
                  {averageRating.toFixed(1)}
                  {reviewCount > 0 ? ` (${reviewCount})` : ''}
                </Text>
                <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.separator}>·</Text>
              </>
            )}
            <Ionicons name="location-outline" size={11} color={Colors.textMuted} />
            <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={[s.subText, isStrip && s.subTextStrip]} numberOfLines={1} testID="operator-row-wilaya">
              {wilaya}
            </Text>
          </View>
        </View>

        {!isStrip && priceNode}
      </View>

      {(isOnline || isAvailableForWork !== undefined || chips.length > 0) && (
        <View style={[s.pillRow, isStrip && s.pillRowStrip]} testID="operator-row-pills">
          {isOnline && (
            <View style={[s.pill, isStrip && s.pillStrip, s.pillOnline]} testID="operator-row-online">
              <LinearGradient
                pointerEvents="none"
                colors={[Colors.primarySoft22, Colors.paleMintAlpha55]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={s.onlineDot} />
              <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={[s.pillText, isStrip && s.pillTextStrip]}>متصل الآن</Text>
            </View>
          )}
          {isAvailableForWork !== undefined && (
            <View
              style={[s.pill, isStrip && s.pillStrip, isAvailableForWork ? CardSystem.styles.pillMint : CardSystem.styles.pillNeutral]}
              testID={isAvailableForWork ? 'operator-row-available' : 'operator-row-unavailable'}
            >
              <Text
                maxFontSizeMultiplier={CardSystem.maxFontScale}
                style={[s.pillText, isStrip && s.pillTextStrip, !isAvailableForWork && s.pillTextNeutral]}
                numberOfLines={1}
              >
                {operatorAvailabilityLabel(isAvailableForWork)}
              </Text>
            </View>
          )}
          {chips.map((chip) => (
            <View
              key={chip.key}
              style={[s.pill, isStrip && s.pillStrip, CardSystem.styles.pillMint]}
              testID={`operator-row-pill-${chip.key}`}
            >
              <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={[s.pillText, isStrip && s.pillTextStrip]} numberOfLines={1}>
                {chip.label}
              </Text>
            </View>
          ))}
        </View>
      )}

      {(showPublicActions || isStrip) && (
        <View style={[s.actions, isStrip && s.actionsStrip]} testID="operator-row-actions">
          {isStrip && priceNode}
          {showPublicActions && (
            <>
              <TouchableOpacity
                testID="operator-row-call"
                style={[s.callBtn, isStrip && s.actionBtnStrip]}
                onPress={stop(contact.call)}
                {...pressFeedback}
                activeOpacity={0.8}
                hitSlop={5}
                accessibilityRole="button"
                accessibilityLabel="اتصال بالمشغل"
              >
                <View pointerEvents="none" style={s.callHighlight} />
                <Ionicons name="call" size={isStrip ? 13 : 14} color={Colors.white} />
                <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={[s.callText, isStrip && s.actionTextStrip]}>اتصال</Text>
              </TouchableOpacity>
              <View style={[s.softWrap, isStrip && s.softWrapStrip]}>
                {isWhatsappEnabled ? (
                  <TouchableOpacity
                    testID="operator-row-whatsapp"
                    style={[s.softBtn, isStrip && s.actionBtnStrip]}
                    onPress={stop(contact.whatsApp)}
                    {...pressFeedback}
                    activeOpacity={0.8}
                    hitSlop={5}
                    accessibilityRole="button"
                    accessibilityLabel="تواصل عبر واتساب"
                  >
                    <CardMintShine />
                    <Ionicons name="logo-whatsapp" size={isStrip ? 13 : 14} color={Colors.primary} />
                    <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={[s.softText, isStrip && s.actionTextStrip]}>واتساب</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    testID="operator-row-chat"
                    style={[s.softBtn, isStrip && s.actionBtnStrip]}
                    onPress={stop(contact.chat)}
                    {...pressFeedback}
                    activeOpacity={0.8}
                    hitSlop={5}
                    accessibilityRole="button"
                    accessibilityLabel="محادثة المشغل"
                  >
                    <CardMintShine />
                    <Ionicons name="chatbubble-ellipses-outline" size={isStrip ? 13 : 14} color={Colors.primary} />
                    <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={[s.softText, isStrip && s.actionTextStrip]}>محادثة</Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          )}
        </View>
      )}

      {ownerActions && (
        <View testID="operator-card-owner-actions" style={s.ownerActions}>
          {ownerActions}
        </View>
      )}
    </TouchableOpacity>
  )
}

const ACTION_HEIGHT = 34
const ACTION_RADIUS = 12

const s = StyleSheet.create({
  card: {
    position: 'relative',
    backgroundColor: CardSystem.glass.cardSolidBg,
    borderRadius: CardSystem.radius.outer,
    paddingVertical: 10,
    paddingHorizontal: CardSystem.padding.dense,
    ...CardSystem.styles.border,
    ...CardSystem.styles.softShadow,
    marginBottom: Spacing.space3,
  },
  cardFull: { width: '100%' },
  cardFixed: {
    width: getHomeStandardCardWidth(Dimensions.get('window').width),
    alignSelf: 'flex-start',
  },
  // Same corner as the listing cards' favourite button: `right` lands on the physical
  // left under the app's forced RTL.
  corner: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: CardSystem.gap.primary,
    paddingEnd: HEART_ROOM,
  },
  avatarWrap: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
  },
  verifiedWrap: {
    position: 'absolute',
    bottom: -2,
    right: -2,
  },
  identity: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  subLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 0,
  },
  subText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 10.5,
    lineHeight: 15,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
    flexShrink: 1,
  },
  separator: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 10.5,
    lineHeight: 15,
    color: Colors.separatorDot,
  },
  priceBox: {
    flexShrink: 0,
  },
  priceLine: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  priceAmount: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14,
    color: Colors.primary,
  },
  pricePeriod: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 10.5,
    color: Colors.textMuted,
  },
  priceOnRequest: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 20,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  // One line of pills: a pill that does not fit wraps to a second line the row hides,
  // so no pill is cut mid-word (same rule as the listing cards' pill row).
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 3.5,
    marginTop: 9,
    height: PILL_ROW_HEIGHT,
    overflow: 'hidden',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: PILL_PAD_V,
    borderRadius: CardSystem.radius.softPill,
    flexShrink: 0,
    maxWidth: '100%',
  },
  pillOnline: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.primarySoft32,
  },
  onlineDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.primary,
  },
  pillText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: PILL_LINE_HEIGHT,
    color: Colors.primary,
    writingDirection: 'rtl',
  },
  pillTextNeutral: {
    color: Colors.textMuted,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: CardSystem.gap.primary,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  callBtn: {
    flex: 1,
    height: ACTION_HEIGHT,
    borderRadius: ACTION_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.primary,
    // No outer shadow (Dec 13 review): the hairline highlight inside carries the depth.
    overflow: 'hidden',
  },
  callHighlight: {
    position: 'absolute',
    top: 0,
    left: ACTION_RADIUS / 2,
    right: ACTION_RADIUS / 2,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.whiteAlpha45,
  },
  callText: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 11.5,
    lineHeight: 15,
    color: Colors.white,
    writingDirection: 'rtl',
  },
  // Holds the soft button's width and white base; no outer shadow (Dec 13 review).
  softWrap: {
    flex: 1,
    borderRadius: ACTION_RADIUS,
    backgroundColor: Colors.white,
  },
  softBtn: {
    height: ACTION_HEIGHT,
    borderRadius: ACTION_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: Colors.primarySoft28,
    overflow: 'hidden',
  },
  softText: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 11.5,
    lineHeight: 15,
    color: Colors.primary,
    writingDirection: 'rtl',
  },
  ownerActions: {
    marginTop: Spacing.space2,
  },
  // ── 'strip': the home's "مشغلين معدات" slider card (approved preview, Dec 13) ──
  cardStrip: {
    width: OPERATOR_STRIP_CARD_WIDTH,
    // Fills the slider's height, so the buttons rows of all its cards line up.
    flexGrow: 1,
    padding: 10,
    marginBottom: 0,
  },
  cornerStrip: { top: 9, right: 9 },
  topRowStrip: { gap: 7, paddingEnd: 32 },
  avatarWrapStrip: { width: AVATAR_SIZE_STRIP, height: AVATAR_SIZE_STRIP },
  nameStrip: { fontFamily: 'Almarai_800ExtraBold', fontSize: 12.5, lineHeight: 17 },
  subTextStrip: { fontFamily: 'Almarai_400Regular', fontSize: 10, lineHeight: 14 },
  pillRowStrip: { marginTop: 8, marginBottom: 9, height: PILL_ROW_HEIGHT_STRIP },
  pillStrip: { paddingHorizontal: 6 },
  pillTextStrip: { fontFamily: 'Almarai_400Regular', fontSize: 10, lineHeight: PILL_LINE_HEIGHT_STRIP },
  // The buttons row sits at the card's bottom, so cards of one slider line up.
  actionsStrip: { marginTop: 'auto', paddingTop: 8, gap: 6 },
  priceBoxStrip: { justifyContent: 'center', paddingEnd: 2 },
  priceAmountStrip: {
    fontFamily: 'Almarai_800ExtraBold',
    lineHeight: 16,
    fontSize: 13,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  pricePeriodStrip: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 9.5,
    lineHeight: 12,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  priceOnRequestStrip: { fontFamily: 'Almarai_700Bold', fontSize: 10.5, lineHeight: 14 },
  actionBtnStrip: { height: 30, borderRadius: 11 },
  softWrapStrip: { borderRadius: 11 },
  actionTextStrip: { fontFamily: 'Almarai_800ExtraBold', fontSize: 11, lineHeight: 15 },
})
